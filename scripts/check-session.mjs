// Runs one soul session of the maker folder in disposable HOME and CLAUDE_CONFIG_DIR folders and a Godot project, then checks the
// routing and the writes (docs/features.md G15). The session uses the token of CLAUDE_CODE_OAUTH_TOKEN, which the person creates with
// `claude setup-token`; no credential of the person's configuration folder is read or copied. The person's configuration folder is
// only hashed before and after, to prove that the session did not change it.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const MAKER = join(root, "plugin");
const REQUEST = "add a double jump to the player";
const ROUTE = ["router", "godot-2d-movement", "platformer"];

function fail(message) {
  process.stderr.write(`check-session: ${message}\n`);
  process.exit(1);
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

const token = process.env.CLAUDE_CODE_OAUTH_TOKEN;
if (!token) {
  fail("CLAUDE_CODE_OAUTH_TOKEN is not set. The person runs `claude setup-token` in a terminal and starts this check with the printed token as CLAUDE_CODE_OAUTH_TOKEN; no other credential is used.");
}
if (!existsSync(join(MAKER, ".claude", "agents", "gamedev", "game-director.md"))) fail("the maker folder is not built: run make build");

const personConfig = join(homedir(), ".claude");
const personBefore = digest(personConfig);
const makerBefore = digest(MAKER);

const sandbox = mkdtempSync(join(tmpdir(), "gamedev-session-"));
const home = join(sandbox, "home");
const config = join(sandbox, "config");
const project = join(sandbox, "project");
for (const folder of [home, config, project]) mkdirSync(folder, { recursive: true });
writeFileSync(join(project, "project.godot"), "config_version=5\n\n[application]\n\nconfig/name=\"check\"\n");
const projectBefore = listing(project);

let result;
try {
  const run = spawnSync("claude", [
    "-p", REQUEST, "--agent", "game-director",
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
  const events = run.stdout.split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const calls = events.filter((event) => event.type === "assistant").flatMap((event) => event.message.content.filter((part) => part.type === "tool_use"));
  const skillCalls = calls.filter((call) => call.name === "Skill").map((call) => call.input.skill);
  const written = calls.filter((call) => call.name === "Write" || call.name === "Edit").map((call) => relative(project, call.input.file_path));
  result = { status: run.status, events, skillCalls, written };
} finally {
  // The sandbox is removed on every path, including a failed start.
  rmSync(sandbox, { recursive: true, force: true });
}

const problems = [];
if (result.status !== 0) problems.push(`claude exited with status ${result.status}`);
const at = (name) => result.skillCalls?.indexOf(name) ?? -1;
if (at(ROUTE[0]) < 0) problems.push("the session did not call the router skill");
for (const skill of ROUTE.slice(1)) {
  if (at(skill) < 0) problems.push(`the session did not call ${skill}`);
  else if (at(ROUTE[0]) >= 0 && at(skill) < at(ROUTE[0])) problems.push(`${skill} was called before the router`);
}
if (digest(personConfig) !== personBefore) problems.push("the person's configuration folder changed");
if (digest(MAKER) !== makerBefore) problems.push("the maker folder changed");
const created = listing(project).filter((file) => !projectBefore.includes(file));
const outside = created.filter((file) => !file.startsWith(".gamedev/") && !(result.written ?? []).includes(file));
if (outside.length) problems.push(`the project holds files that were not requested: ${outside.join(", ")}`);

process.stdout.write(`skill calls: ${(result.skillCalls ?? []).join(" > ") || "none"}\n`);
process.stdout.write(`files created in the project: ${created.join(", ") || "none"}\n`);
if (problems.length) fail(problems.join("; "));
process.stdout.write("check-session passed\n");
