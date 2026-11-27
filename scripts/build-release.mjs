#!/usr/bin/env node
// Builds the maker folder of the gamedev group from the gamedev-skills/awesome-gamedev-agent-skills release file pinned in
// release/upstream.json:
//   plugin/.claude/skills/<skill>/   each skill of release/skills.txt, copied with every file it holds, unchanged
//   plugin/.claude/agents/gamedev.md the agent of agents/gamedev.md
//   plugin/.claude-plugin/plugin.json the manifest that --plugin-dir reads
//   plugin/LICENSE, plugin/NOTICE    the license and the notice of the release file
//   maker/gamedev.js                 the group module: src/group.js, the DATA of the agents, then group(); it imports nothing
// The release file must equal its sha256 pin before anything is extracted. Every check runs before the first write, so a refused build
// writes no file. The build reads no other network address.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_FOLDER = ".claude/skills";
const AGENT_FILE = `${SKILL_FOLDER.replace("skills", "agents")}/gamedev.md`;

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

// frontmatterName returns the name of the frontmatter of a SKILL.md, or an error that names the file when it has none.
function frontmatterName(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  if (lines[0] !== "---") throw new Error(`${file} has no frontmatter`);
  const end = lines.indexOf("---", 1);
  const line = end > 0 ? lines.slice(1, end).find((item) => item.startsWith("name:")) : undefined;
  if (line === undefined) throw new Error(`${file} has no name in its frontmatter`);
  return line.slice("name:".length).trim();
}

// agentName returns the name of the frontmatter of the agent definition, which names the group agent.
function agentName(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  const end = lines.indexOf("---", 1);
  const line = lines[0] === "---" && end > 0 ? lines.slice(1, end).find((item) => item.startsWith("name:")) : undefined;
  if (line === undefined) throw new Error(`${file}: the agent has no name in its frontmatter`);
  return line.slice("name:".length).trim();
}

// buildRelease checks the release file and writes the maker folder under out. skills is the list of skill names the source must hold;
// it defaults to release/skills.txt. agentFile defaults to agents/gamedev.md.
export function buildRelease({ releaseFile, sha256, version, out, skills, agentFile = join(ROOT, "agents", "gamedev.md") }) {
  if (typeof version !== "string" || version === "") throw new Error("buildRelease requires the release version");
  const list = skills ?? readFileSync(join(ROOT, "release", "skills.txt"), "utf8").trim().split("\n");
  if (new Set(list).size !== list.length) throw new Error("the skill list repeats a name");
  const digest = createHash("sha256").update(readFileSync(releaseFile)).digest("hex");
  if (digest !== sha256) throw new Error(`release file sha256 ${digest} does not match the pinned ${sha256}: ${releaseFile}`);

  const work = mkdtempSync(join(tmpdir(), "gamedev-release-"));
  try {
    execFileSync("tar", ["-xzpf", releaseFile, "-C", work]);
    const top = readdirSync(work);
    if (top.length !== 1) throw new Error(`release file must hold one top folder, found: ${top.join(", ")}`);
    const source = join(work, top[0]);
    for (const required of ["LICENSE", "NOTICE"]) {
      if (!existsSync(join(source, required))) throw new Error(`release file holds no ${required} at its top: ${releaseFile}`);
    }

    const folders = listSkillFolders(source);
    const extra = [...folders.keys()].filter((name) => !list.includes(name));
    if (extra.length > 0) throw new Error(`the source holds skills outside the list: ${extra.join(", ")}`);
    const missing = list.filter((name) => !folders.has(name));
    if (missing.length > 0) throw new Error(`the source holds no skill of the list: ${missing.join(", ")}`);
    for (const name of list) {
      const named = frontmatterName(join(folders.get(name), "SKILL.md"));
      if (named !== name) throw new Error(`skill folder ${name} has frontmatter name ${named}`);
    }

    const agent = readFileSync(agentFile, "utf8");
    const name = agentName(agentFile);
    const agents = [{ name, path: AGENT_FILE, cli: "claude" }];
    const moduleText = `const DATA = ${JSON.stringify({ agents: agents.map(({ name, path, cli }) => ({ name, path, cli })) }, null, 2)};\n\n${readFileSync(join(ROOT, "src", "group.js"), "utf8")}\n// Returns the group object of the data that the release build wrote.\nexport async function group() {\n  return groupFrom(DATA);\n}\n`;

    const maker = join(out, "plugin");
    for (const skill of list) {
      cpSync(folders.get(skill), join(maker, SKILL_FOLDER, skill), { recursive: true, verbatimSymlinks: true });
    }
    mkdirSync(join(maker, ".claude", "agents"), { recursive: true });
    writeFileSync(join(maker, AGENT_FILE), agent);
    mkdirSync(join(maker, ".claude-plugin"), { recursive: true });
    writeFileSync(join(maker, ".claude-plugin", "plugin.json"), `${JSON.stringify({
      name: "gamedev",
      description: "The game-development skills of awesome-gamedev-agent-skills, loaded by the gamedev maker group.",
      license: "Apache-2.0",
    }, null, 2)}\n`);
    cpSync(join(source, "LICENSE"), join(maker, "LICENSE"));
    cpSync(join(source, "NOTICE"), join(maker, "NOTICE"));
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
  buildRelease({ releaseFile, sha256: pin.sha256, version: pin.commit, out: args.out ?? ROOT });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
