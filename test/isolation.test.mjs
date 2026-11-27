// Starts claude the way the agents plugin starts a maker group: --plugin-dir and --add-dir name the maker folder plugin/. The
// session runs with a disposable HOME and CLAUDE_CONFIG_DIR in a temporary folder and a disposable project folder, so it never
// reads or writes the configuration of the person. The session init message lists the skills, the plugins and the agents it loaded
// before it makes any model request, so the test needs no credentials and reads no model answer (docs/features.md G6).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = dirname(fileURLToPath(import.meta.url));
const MAKER = join(root, "..", "plugin");
const LIST = readFileSync(join(root, "..", "release", "skills.txt"), "utf8").trim().split("\n");

// Lists every file under folder with its sha256, so a change of any byte or any new file shows in the comparison.
function digestTree(folder) {
  const entries = [];
  const walk = (path) => {
    for (const entry of readdirSync(join(folder, path), { withFileTypes: true })) {
      const next = path === "" ? entry.name : `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else entries.push(`${next} ${createHash("sha256").update(readFileSync(join(folder, next))).digest("hex")} ${statSync(join(folder, next)).mode & 0o777}`);
    }
  };
  walk("");
  return entries.sort();
}

// Starts one session in a sandbox and returns the init message of its stream, the exit status and the paths of the sandbox.
function startSession({ addDir = MAKER } = {}) {
  const sandbox = mkdtempSync(join(tmpdir(), "gamedev-isolation-"));
  const home = join(sandbox, "home");
  const config = join(sandbox, "config");
  const project = join(sandbox, "project");
  for (const folder of [home, config, project]) mkdirSync(folder, { recursive: true });
  const before = digestTree(MAKER);
  try {
    const run = spawnSync("claude", [
      "-p", "Reply with the single word ok.",
      "--output-format", "stream-json", "--verbose", "--max-turns", "1",
      "--plugin-dir", MAKER, "--add-dir", addDir,
    ], {
      cwd: project,
      env: { PATH: process.env.PATH, HOME: home, CLAUDE_CONFIG_DIR: config },
      encoding: "utf8",
      timeout: 120000,
      maxBuffer: 64 * 1024 * 1024,
    });
    assert.equal(run.error, undefined, `claude did not start: ${run.error?.message}`);
    const init = run.stdout.split("\n").filter(Boolean).map((line) => JSON.parse(line)).find((event) => event.type === "system" && event.subtype === "init");
    return { init, before, after: digestTree(MAKER), project: readdirSync(project), sandbox: { home, config, project } };
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

test("a session started with the maker folder lists every carried skill of release/skills.txt by its bare name", () => {
  const { init } = startSession();
  assert.ok(init, "the session wrote no init message");
  for (const name of LIST) assert.ok(init.skills.includes(name), `the session does not list ${name}`);
  assert.deepEqual(init.skills.filter((name) => name.startsWith("gamedev:")), [], "a skill is listed with a plugin namespace");
});

test("the session loads the gamedev plugin and its agent from the maker folder", () => {
  const { init } = startSession();
  assert.ok(init, "the session wrote no init message");
  const plugin = init.plugins.find((item) => item.name === "gamedev");
  assert.ok(plugin, "the session loads no gamedev plugin");
  assert.equal(plugin.path, MAKER, "the gamedev plugin is loaded from another folder than the maker folder");
  for (const soul of ["game-director", "gameplay-programmer", "level-designer", "technical-artist", "ui-designer", "audio-designer", "release-engineer"]) {
    assert.ok(init.agents.includes(soul), `the session lists no ${soul} agent`);
  }
});

test("the session writes nothing into the maker folder and creates no file in the project folder", () => {
  const { before, after, project } = startSession();
  assert.deepEqual(after, before, "the maker folder changed during the session");
  assert.deepEqual(project, [], "the session created a file in the project folder");
});

test("without --add-dir the session lists none of the carried skills, which shows the skills load from the maker folder", () => {
  const { init } = startSession({ addDir: join(root, "..", "release") });
  assert.ok(init, "the session wrote no init message");
  assert.equal(LIST.filter((name) => init.skills.includes(name)).length, 0, "a carried skill loaded without --add-dir of the maker folder");
});
