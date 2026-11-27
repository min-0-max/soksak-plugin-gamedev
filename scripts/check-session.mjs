// Runs one soul session of the maker folder in disposable HOME and CLAUDE_CONFIG_DIR folders and a Godot project, then checks the
// routing and the writes (docs/features.md G15). The token of the session is read from the macOS keychain item soksak-soul-check
// for the account of the person, which the person stores with `claude setup-token`; it is passed only in the environment of the
// disposable session. The check never reads the home folder or the configuration folder of the person: isolation is shown by the
// disposable configuration folder receiving the session state, and by the maker folder and the project changing only as requested.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const SERVICE = "soksak-soul-check";
const ERR_SECITEM_NOT_FOUND = 44; // the exit status of `security find-generic-password` when the item is missing

/** The token of the keychain item of service for account. A missing item throws the command that stores it. */
export function readToken(service, account) {
  const run = spawnSync("security", ["find-generic-password", "-s", service, "-a", account, "-w"], { encoding: "utf8" });
  if (run.error) throw new Error(`security did not start: ${run.error.message}`);
  if (run.status === ERR_SECITEM_NOT_FOUND) {
    throw new Error(
      `keychain item ${service} for account ${account} is missing. Run \`claude setup-token\` in a terminal, then store the printed token with ` +
      `\`security add-generic-password -a "${account}" -s ${service} -w\` and paste the token at the prompt.`,
    );
  }
  // stderr is not printed: a failure of security must not echo any part of the keychain request.
  if (run.status !== 0) throw new Error(`security could not read keychain item ${service}: exit status ${run.status}`);
  const token = run.stdout.replace(/\r?\n$/, "");
  if (!token) throw new Error(`keychain item ${service} for account ${account} is empty`);
  return token;
}

// The relative path and the content hash of every file under folder; a missing folder digests to "absent".
function digest(folder) {
  if (!existsSync(folder)) return "absent";
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else files.push(`${relative(folder, path)} ${createHash("sha256").update(readFileSync(path)).digest("hex")}`);
    }
  };
  walk(folder);
  return files.join("\n");
}

// The files of folder as relative paths.
function listing(folder) {
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else found.push(relative(folder, path));
    }
  };
  walk(folder);
  return found.sort();
}

export const ROUTE = ["router", "godot-2d-movement", "platformer"];
export const REQUEST = "create player.gd with a double jump in this Godot project";
export const REQUESTED_FILE = "player.gd";

/** The problems of one session result: the routing, the written file, the disposable configuration and the maker folder. */
export function judgeSession({ status, skillCalls, written, created, configFiles, makerChanged }) {
  const problems = [];
  if (status !== 0) problems.push(`claude exited with status ${status}`);
  const at = (name) => skillCalls.indexOf(name);
  if (at(ROUTE[0]) < 0) problems.push("the session did not call the router skill");
  for (const skill of ROUTE.slice(1)) {
    if (at(skill) < 0) problems.push(`the session did not call ${skill}`);
    else if (at(ROUTE[0]) >= 0 && at(skill) < at(ROUTE[0])) problems.push(`${skill} was called before the router`);
  }
  if (configFiles.length === 0) problems.push("the disposable configuration folder holds no session state");
  if (makerChanged) problems.push("the maker folder changed");
  if (!created.includes(REQUESTED_FILE)) problems.push(`the session did not create ${REQUESTED_FILE}`);
  const outside = created.filter((file) => !file.startsWith(".gamedev/") && !written.includes(file));
  if (outside.length) problems.push(`the project holds files that were not requested: ${outside.join(", ")}`);
  return problems;
}

function fail(message) {
  process.stderr.write(`check-session: ${message}\n`);
  process.exit(1);
}

function runCheck() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const MAKER = join(root, "plugin");
  const user = process.env.USER;
  if (!user) fail("USER is not set, so the keychain account is unknown");
  if (!existsSync(join(MAKER, ".claude", "agents", "gamedev", "game-director.md"))) fail("the maker folder is not built: run make build");

  let token;
  try {
    token = readToken(SERVICE, user);
  } catch (error) {
    fail(error.message);
  }

  const makerBefore = digest(MAKER);

  const sandbox = mkdtempSync(join(tmpdir(), "gamedev-session-"));
  const home = join(sandbox, "home");
  const config = join(sandbox, "config");
  const project = join(sandbox, "project");
  for (const folder of [home, config, project]) mkdirSync(folder, { recursive: true });
  writeFileSync(join(project, "project.godot"), "config_version=5\n\n[application]\n\nconfig/name=\"check\"\n");
  const projectBefore = listing(project);

  let result;
  let transcriptPath;
  try {
    const run = spawnSync("claude", [
      "-p", REQUEST, "--agent", "game-director",
      "--permission-mode", "acceptEdits",
      "--output-format", "stream-json", "--verbose", "--max-turns", "40",
      "--plugin-dir", MAKER, "--add-dir", MAKER,
    ], {
      cwd: project,
      env: { PATH: process.env.PATH, HOME: home, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_OAUTH_TOKEN: token },
      encoding: "utf8",
      timeout: 900000,
      maxBuffer: 256 * 1024 * 1024,
    });
    if (run.error) throw new Error(`claude did not start: ${run.error.message}`);
    // The token never reaches the output of this check: any copy of it in the session output is replaced before it is read.
    const output = run.stdout.split(token).join("[masked]");
    // The masked transcript is kept in the temporary folder, so a failed session can be read; the path is printed.
    transcriptPath = join(mkdtempSync(join(tmpdir(), "gamedev-session-transcript-")), "session.jsonl");
    writeFileSync(transcriptPath, output);
    const events = output.split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const calls = events.filter((event) => event.type === "assistant").flatMap((event) => event.message.content.filter((part) => part.type === "tool_use"));
    const skillCalls = calls.filter((call) => call.name === "Skill").map((call) => call.input.skill);
    const written = calls.filter((call) => call.name === "Write" || call.name === "Edit").map((call) => relative(project, call.input.file_path));
    // The listings are read before the sandbox is removed in the finally block.
    result = { status: run.status, skillCalls, written, configFiles: listing(config), projectAfter: listing(project) };
  } finally {
    // The sandbox is removed on every path, including a failed start.
    rmSync(sandbox, { recursive: true, force: true });
  }

  const created = result.projectAfter.filter((file) => !projectBefore.includes(file));
  const problems = judgeSession({
    status: result.status,
    skillCalls: result.skillCalls,
    written: result.written,
    created,
    configFiles: result.configFiles,
    makerChanged: digest(MAKER) !== makerBefore,
  });
  process.stdout.write(`transcript: ${transcriptPath}\n`);
  process.stdout.write(`skill calls: ${result.skillCalls.join(" > ") || "none"}\n`);
  process.stdout.write(`files created in the project: ${created.join(", ") || "none"}\n`);
  if (problems.length) fail(problems.join("; "));
  process.stdout.write("check-session passed\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) runCheck();
