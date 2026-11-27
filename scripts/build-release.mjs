#!/usr/bin/env node
// Builds the maker folder of the gamedev group from the gamedev-skills/awesome-gamedev-agent-skills release file pinned in
// release/upstream.json:
//   plugin/.claude/skills/<skill>/            each skill of release/skills.txt, copied with every file it holds, unchanged
//   plugin/.claude/agents/gamedev/<soul>.md   each soul of agents/, copied unchanged after its skills are checked
//   plugin/.claude-plugin/plugin.json         the manifest that --plugin-dir reads
//   plugin/LICENSE, plugin/NOTICE             the license and the notice of the release file
//   maker/gamedev.js                          the group module: src/group.js, the DATA of the souls, then group(); it imports nothing
// The release file must equal its sha256 pin before anything is extracted. Every check runs before the first write, so a refused
// build writes no file. The build reads no other network address.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FOLDER = ".claude/skills";
const AGENT_FOLDER = ".claude/agents/gamedev";
// The souls of the group in the order of the table of docs/group.md#souls; the first soul is the leader of a new group.
export const SOULS = [
  "game-director",
  "gameplay-programmer",
  "level-designer",
  "technical-artist",
  "ui-designer",
  "audio-designer",
  "release-engineer",
];
// A subagent loads the full content of at most this many distinct preloaded skills (docs/spec/sources.md, agents of Claude Code).
const PRELOAD_LIMIT = 32;

// listSkillFolders returns the upstream folders that hold a SKILL.md: router/ and the folders skills/<category>/<skill>/, keyed by skill name.
function listSkillFolders(source) {
  const found = new Map();
  if (existsSync(join(source, "router", "SKILL.md"))) found.set("router", join(source, "router"));
  const skillsRoot = join(source, "skills");
  for (const category of readdirSync(skillsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    for (const entry of readdirSync(join(skillsRoot, category.name), { withFileTypes: true }).filter((item) => item.isDirectory())) {
      const folder = join(skillsRoot, category.name, entry.name);
      if (!existsSync(join(folder, "SKILL.md"))) continue;
      if (found.has(entry.name)) throw new Error(`skill ${entry.name} is in two folders of the release file`);
      found.set(entry.name, folder);
    }
  }
  return found;
}

// frontmatterOf returns the lines between the two --- lines of a Markdown file, or an error that names the file when it has none.
function frontmatterOf(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  const end = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  if (end < 0) throw new Error(`${file} has no frontmatter`);
  return lines.slice(1, end);
}

// frontmatterName returns the name of a skill frontmatter.
function frontmatterName(file) {
  const line = frontmatterOf(file).find((item) => item.startsWith("name:"));
  if (line === undefined) throw new Error(`${file} has no name in its frontmatter`);
  return line.slice("name:".length).trim();
}

// readSoul checks one soul definition and returns its name and the skills it preloads. The frontmatter holds name, description and a
// block list of skills; every skill must be a carried skill, and the router comes first.
function readSoul(file, soul, carried) {
  const block = frontmatterOf(file);
  const name = block.find((item) => item.startsWith("name:"))?.slice("name:".length).trim();
  if (name !== soul) throw new Error(`${file}: name ${name} must equal ${soul}`);
  const description = block.find((item) => item.startsWith("description:"))?.slice("description:".length).trim();
  if (!description) throw new Error(`${file}: description is missing`);
  const at = block.indexOf("skills:");
  if (at < 0) throw new Error(`${file}: skills is missing`);
  const skills = block.slice(at + 1).filter((item) => item.startsWith("  - ")).map((item) => item.slice(4).trim());
  if (skills.length === 0) throw new Error(`${file}: skills lists no skill`);
  for (const skill of skills) {
    if (!carried.includes(skill)) throw new Error(`${file}: skill ${skill} is not a carried skill`);
  }
  if (skills[0] !== "router") throw new Error(`${file}: the first skill must be router, found ${skills[0]}`);
  if (new Set(skills).size > PRELOAD_LIMIT) throw new Error(`${file}: preloads more than ${PRELOAD_LIMIT} distinct skills`);
  return skills;
}

// buildRelease checks the release file and writes the maker folder under out. skills is the list of skill names the source must hold;
// it defaults to release/skills.txt. agentsDir holds the soul definitions; it defaults to agents/.
export function buildRelease({ releaseFile, sha256, version, out, skills, agentsDir = join(ROOT, "agents") }) {
  if (typeof version !== "string" || version === "") throw new Error("buildRelease requires the release version");
  const list = skills ?? readFileSync(join(ROOT, "release", "skills.txt"), "utf8").trim().split("\n");
  if (new Set(list).size !== list.length) throw new Error("the skill list repeats a name");
  const digest = createHash("sha256").update(readFileSync(releaseFile)).digest("hex");
  if (digest !== sha256) throw new Error(`release file sha256 ${digest} does not match the pinned ${sha256}: ${releaseFile}`);

  const soulFiles = readdirSync(agentsDir).filter((item) => item.endsWith(".md")).sort();
  const expectedFiles = SOULS.map((soul) => `${soul}.md`).sort();
  if (JSON.stringify(soulFiles) !== JSON.stringify(expectedFiles)) {
    throw new Error(`${agentsDir} must hold exactly the souls ${expectedFiles.join(", ")}, found ${soulFiles.join(", ")}`);
  }
  for (const soul of SOULS) readSoul(join(agentsDir, `${soul}.md`), soul, list);

  const work = mkdtempSync(join(tmpdir(), "gamedev-release-"));
  try {
    execFileSync("tar", ["-xzpf", releaseFile, "-C", work]);
    const top = readdirSync(work);
    if (top.length !== 1) throw new Error(`release file must hold one top folder, found: ${top.join(", ")}`);
    const source = join(work, top[0]);
    for (const required of ["LICENSE", "NOTICE"]) {
      if (!existsSync(join(source, required))) throw new Error(`release file holds no ${required} at its top: ${releaseFile}`);
    }

    // The upstream validator checks the skills, the routing table, the marketplace and the links of the release file. It is read first
    // and run in the extracted folder with python3 -I -B (no import path and no bytecode cache), so it writes nothing outside that folder.
    const validator = join(source, "scripts", "validate-skills.py");
    if (!existsSync(validator)) throw new Error(`release file holds no scripts/validate-skills.py: ${releaseFile}`);
    readFileSync(validator, "utf8");
    const validation = spawnSync("python3", ["-I", "-B", validator], { cwd: source, encoding: "utf8" });
    if (validation.error) throw new Error(`python3 did not start the upstream validator: ${validation.error.message}`);
    if (validation.status !== 0) throw new Error(`the upstream validator refused the release file:\n${validation.stdout}${validation.stderr}`);

    const folders = listSkillFolders(source);
    const extra = [...folders.keys()].filter((name) => !list.includes(name));
    if (extra.length > 0) throw new Error(`the source holds skills outside the list: ${extra.join(", ")}`);
    const missing = list.filter((name) => !folders.has(name));
    if (missing.length > 0) throw new Error(`the source holds no skill of the list: ${missing.join(", ")}`);
    for (const name of list) {
      const named = frontmatterName(join(folders.get(name), "SKILL.md"));
      if (named !== name) throw new Error(`skill folder ${name} has frontmatter name ${named}`);
    }

    // The generated folders of an earlier build are removed after every check passed, so no definition of an earlier build stays.
    rmSync(join(out, "plugin"), { recursive: true, force: true });
    rmSync(join(out, "maker"), { recursive: true, force: true });
    const maker = join(out, "plugin");
    for (const skill of list) {
      cpSync(folders.get(skill), join(maker, SKILL_FOLDER, skill), { recursive: true, verbatimSymlinks: true });
    }
    mkdirSync(join(maker, AGENT_FOLDER), { recursive: true });
    for (const soul of SOULS) {
      cpSync(join(agentsDir, `${soul}.md`), join(maker, AGENT_FOLDER, `${soul}.md`));
    }
    mkdirSync(join(maker, ".claude-plugin"), { recursive: true });
    writeFileSync(join(maker, ".claude-plugin", "plugin.json"), `${JSON.stringify({
      name: "gamedev",
      description: "The game-development skills of awesome-gamedev-agent-skills, loaded by the gamedev maker group.",
      license: "Apache-2.0",
    }, null, 2)}\n`);
    cpSync(join(source, "LICENSE"), join(maker, "LICENSE"));
    cpSync(join(source, "NOTICE"), join(maker, "NOTICE"));

    const agents = SOULS.map((soul) => ({ name: soul, path: `${AGENT_FOLDER}/${soul}.md`, cli: "claude" }));
    const data = `const DATA = ${JSON.stringify({ agents }, null, 2)};\n`;
    const moduleText = `${data}\n${readFileSync(join(ROOT, "src", "group.js"), "utf8")}\n// Returns the group object of the data that the release build wrote.\nexport async function group() {\n  return groupFrom(DATA);\n}\n`;
    mkdirSync(join(out, "maker"), { recursive: true });
    writeFileSync(join(out, "maker", "gamedev.js"), moduleText);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith("--") || argv[i + 1] === undefined) throw new Error("usage: build-release.mjs [--release-file <file>] [--out <folder>]");
    args[argv[i].slice(2)] = argv[i + 1];
  }
  return args;
}

async function main(argv) {
  const args = parseArgs(argv);
  const pin = JSON.parse(readFileSync(join(ROOT, "release", "upstream.json"), "utf8"));
  let releaseFile = args["release-file"];
  if (!releaseFile) {
    const response = await fetch(pin.url);
    if (!response.ok) throw new Error(`fetch ${pin.url}: HTTP ${response.status}`);
    const folder = mkdtempSync(join(tmpdir(), "gamedev-release-file-"));
    releaseFile = join(folder, basename(pin.url));
    writeFileSync(releaseFile, Buffer.from(await response.arrayBuffer()));
  }
  buildRelease({ releaseFile, sha256: pin.sha256, version: pin.tag, out: args.out ?? ROOT });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
