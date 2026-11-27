// Checks the release build of the gamedev plugin on a fixture of the upstream layout (gamedev-skills/awesome-gamedev-agent-skills).
// The build checks the sha256 of the release file, copies each skill of the list unchanged into the maker folder, writes the agent,
// the plugin manifest, the license and notice, and the group module maker/gamedev.js (scripts/build-release.mjs).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { buildRelease } from "../scripts/build-release.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, "fixtures", "upstream-release", "gamedev-fixture");
const LIST = ["alpha", "beta", "router"];
const VERSION = "c6ca6c41c839b68319ffc08430b99ab768debc32";
const SOULS_FIXTURE = join(here, "fixtures", "souls");
const SOULS = ["game-director", "gameplay-programmer", "level-designer", "technical-artist", "ui-designer", "audio-designer", "release-engineer"];

// Packs a copy of the fixture under one top folder, as the codeload release file holds it, and returns the release file with its sha256.
function releaseFileOf(work, mutate = () => {}) {
  const parent = join(work, "src");
  mkdirSync(parent, { recursive: true });
  cpSync(FIXTURE, join(parent, "gamedev-fixture"), { recursive: true });
  mutate(join(parent, "gamedev-fixture"));
  const releaseFile = join(work, "gamedev-fixture.tar.gz");
  execFileSync("tar", ["-czf", releaseFile, "-C", parent, "gamedev-fixture"]);
  return { releaseFile, sha256: createHash("sha256").update(readFileSync(releaseFile)).digest("hex") };
}

// Runs one case in its own work folder; the build output is written under out.
async function withBuild(run, mutate) {
  const work = mkdtempSync(join(tmpdir(), "gamedev-release-test-"));
  try {
    const { releaseFile, sha256 } = releaseFileOf(work, mutate);
    await run({ work, releaseFile, sha256, out: join(work, "out") });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function build({ releaseFile, sha256, out, skills = LIST, agentsDir = SOULS_FIXTURE }) {
  buildRelease({ releaseFile, sha256, version: VERSION, out, skills, agentsDir });
}

// Lists every file under folder, relative to it, with a slash between the parts.
function listFiles(folder, prefix = "") {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => {
    const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    return entry.isDirectory() ? listFiles(folder, path) : [path];
  });
}

test("the build copies each skill of the list into plugin/.claude/skills and no other folder", () => withBuild(({ releaseFile, sha256, out }) => {
  build({ releaseFile, sha256, out });
  assert.deepEqual(readdirSync(join(out, "plugin", ".claude", "skills")).sort(), LIST);
  assert.deepEqual(listFiles(join(out, "plugin", ".claude", "skills", "alpha")).sort(), ["SKILL.md", "agents/openai.yaml", "scripts/run.sh"]);
  assert.deepEqual(listFiles(join(out, "plugin", ".claude", "skills", "beta")).sort(), ["SKILL.md", "assets/data.json"]);
  assert.deepEqual(listFiles(join(out, "plugin", ".claude", "skills", "router")).sort(), ["SKILL.md", "references/routing-table.md"]);
}));

test("each carried file is byte-identical to its source file, and the execute bit of a script is kept", () => withBuild(({ releaseFile, sha256, out }) => {
  build({ releaseFile, sha256, out });
  const source = join(FIXTURE, "skills", "alpha-cat", "alpha");
  const copied = join(out, "plugin", ".claude", "skills", "alpha");
  assert.equal(readFileSync(join(copied, "scripts", "run.sh"), "utf8"), readFileSync(join(source, "scripts", "run.sh"), "utf8"));
  assert.equal(readFileSync(join(copied, "SKILL.md"), "utf8"), readFileSync(join(source, "SKILL.md"), "utf8"));
  assert.notEqual(statSync(join(copied, "scripts", "run.sh")).mode & 0o111, 0, "the script lost its execute bit");
}));

test("a source folder without SKILL.md, and folders outside skills and router, are not copied", () => withBuild(({ releaseFile, sha256, out }) => {
  build({ releaseFile, sha256, out });
  const skills = join(out, "plugin", ".claude", "skills");
  assert.equal(existsSync(join(skills, "empty")), false, "a folder without SKILL.md is copied");
  assert.equal(existsSync(join(out, "plugin", ".claude", "skills", "docs")), false);
  assert.equal(existsSync(join(out, "plugin", "docs")), false);
  assert.equal(existsSync(join(out, "plugin", "evals")), false);
}));

test("the build refuses a source whose skills differ from the list, and names the skill that is not listed", () => withBuild(({ releaseFile, sha256, out }) => {
  assert.throws(() => build({ releaseFile, sha256, out, skills: ["alpha", "router"] }), /beta/);
  assert.equal(existsSync(join(out, "plugin")), false, "a refused build wrote the maker folder");
}));

test("the build refuses a listed skill that the source does not hold, and names it", () => withBuild(({ releaseFile, sha256, out }) => {
  assert.throws(() => build({ releaseFile, sha256, out, skills: ["alpha", "beta", "router", "gone"] }), /gone/);
  assert.equal(existsSync(join(out, "plugin")), false);
}));

test("a skill whose frontmatter name differs from its folder is refused, and the error names the folder", () => withBuild(({ releaseFile, sha256, out }) => {
  const bad = (src) => writeFileSync(join(src, "skills", "beta-cat", "beta", "SKILL.md"), "---\nname: betas\ndescription: Wrong name.\n---\n");
  const work = mkdtempSync(join(tmpdir(), "gamedev-release-bad-"));
  try {
    const { releaseFile: file, sha256: digest } = releaseFileOf(work, bad);
    assert.throws(() => build({ releaseFile: file, sha256: digest, out }), /beta.*betas/);
    assert.equal(existsSync(join(out, "plugin")), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("a release file whose sha256 differs from the pin is refused before anything is extracted", () => withBuild(({ releaseFile, out }) => {
  assert.throws(() => build({ releaseFile, sha256: "0".repeat(64), out }), /sha256 .* does not match/);
  assert.equal(existsSync(out), false);
}));

test("the build writes the agent of the plugin, the plugin manifest of --plugin-dir, the license and the notice", () => withBuild(({ releaseFile, sha256, out }) => {
  build({ releaseFile, sha256, out });
  for (const soul of SOULS) {
    assert.equal(readFileSync(join(out, "plugin", ".claude", "agents", "gamedev", soul + ".md"), "utf8"), readFileSync(join(SOULS_FIXTURE, soul + ".md"), "utf8"), soul);
  }
  assert.deepEqual(JSON.parse(readFileSync(join(out, "plugin", ".claude-plugin", "plugin.json"), "utf8")), {
    name: "gamedev",
    description: "The game-development skills of awesome-gamedev-agent-skills, loaded by the gamedev maker group.",
    license: "Apache-2.0",
  });
  assert.equal(readFileSync(join(out, "plugin", "LICENSE"), "utf8"), "fixture Apache License 2.0 of the upstream\n");
  assert.equal(readFileSync(join(out, "plugin", "NOTICE"), "utf8"), "fixture notice of the upstream\n");
}));

test("maker/gamedev.js is one file with no import, and exports group()", async () => withBuild(async ({ releaseFile, sha256, out }) => {
  build({ releaseFile, sha256, out });
  const file = join(out, "maker", "gamedev.js");
  const source = readFileSync(file, "utf8");
  assert.doesNotMatch(source, /^\s*import\s/m, "the group module imports a module");
  assert.doesNotMatch(source, /import\(/, "the group module imports a module dynamically");
  const { group } = await import(pathToFileURL(file).href);
  const built = await group();
  assert.equal(built.id, "gamedev");
  assert.deepEqual(built.agents, SOULS.map((soul) => ({ name: soul, path: ".claude/agents/gamedev/" + soul + ".md", cli: "claude" })));
  assert.equal(built.plugin, "plugin");
  for (const agent of built.agents) assert.ok(existsSync(join(out, built.plugin, agent.path)), agent.path + " names no file");
}));

test("the build refuses a soul that names a skill that is not carried, and names the file and the skill", () => withBuild(({ releaseFile, sha256, out }) => {
  const agentsDir = join(out, "..", "bad-souls");
  mkdirSync(agentsDir, { recursive: true });
  for (const soul of SOULS) writeFileSync(join(agentsDir, soul + ".md"), readFileSync(join(SOULS_FIXTURE, soul + ".md"), "utf8"));
  writeFileSync(join(agentsDir, "ui-designer.md"), "---\nname: ui-designer\ndescription: Bad soul.\nskills:\n  - router\n  - not-a-skill\n---\n");
  assert.throws(() => buildRelease({ releaseFile, sha256, version: VERSION, out, skills: LIST, agentsDir }), /ui-designer\.md: skill not-a-skill is not a carried skill/);
  assert.equal(existsSync(join(out, "plugin")), false, "a refused build wrote the maker folder");
}));

test("the build runs the upstream validator and refuses a release file that the validator refuses, with its output", () => withBuild(({ releaseFile, sha256, out }) => {
  const bad = (src) => writeFileSync(join(src, "skills", "beta-cat", "beta", "SKILL.md"), "---\nname: beta\ndescription: Beta has an <angle> bracket.\n---\n\nBody.\n");
  const work = mkdtempSync(join(tmpdir(), "gamedev-validator-bad-"));
  try {
    const { releaseFile: file, sha256: digest } = releaseFileOf(work, bad);
    assert.throws(() => build({ releaseFile: file, sha256: digest, out }), /upstream validator refused.*beta.*angle brackets/s);
    assert.equal(existsSync(join(out, "plugin")), false, "a refused build wrote the maker folder");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("the build refuses a release file without scripts/validate-skills.py", () => withBuild(({ releaseFile, sha256, out }) => {
  const work = mkdtempSync(join(tmpdir(), "gamedev-validator-missing-"));
  try {
    const { releaseFile: file, sha256: digest } = releaseFileOf(work, (src) => rmSync(join(src, "scripts"), { recursive: true, force: true }));
    assert.throws(() => build({ releaseFile: file, sha256: digest, out }), /scripts\/validate-skills\.py/);
    assert.equal(existsSync(join(out, "plugin")), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("the build removes the maker folders of an earlier build, so no stale definition stays in the session", () => withBuild(({ releaseFile, sha256, out }) => {
  mkdirSync(join(out, "plugin", ".claude", "agents"), { recursive: true });
  writeFileSync(join(out, "plugin", ".claude", "agents", "gamedev.md"), "---\nname: gamedev\ndescription: Earlier agent.\n---\n");
  build({ releaseFile, sha256, out });
  assert.equal(existsSync(join(out, "plugin", ".claude", "agents", "gamedev.md")), false, "an earlier definition is still in the maker folder");
  assert.equal(existsSync(join(out, "plugin", ".claude", "agents", "gamedev", "game-director.md")), true);
}));

test("the build refuses a soul folder that does not hold exactly the seven souls", () => withBuild(({ releaseFile, sha256, out }) => {
  const agentsDir = join(out, "..", "few-souls");
  mkdirSync(agentsDir, { recursive: true });
  writeFileSync(join(agentsDir, "game-director.md"), readFileSync(join(SOULS_FIXTURE, "game-director.md"), "utf8"));
  assert.throws(() => buildRelease({ releaseFile, sha256, version: VERSION, out, skills: LIST, agentsDir }), /must hold exactly the souls/);
}));

test("the build writes no file outside the output folder, and refuses an empty version", () => withBuild(({ releaseFile, sha256, out }) => {
  assert.throws(() => buildRelease({ releaseFile, sha256, version: "", out, skills: LIST }), /release version/);
  assert.equal(existsSync(out), false);
}));
