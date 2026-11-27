// Checks the skill names that the router of the built maker folder names in its code spans (docs/features.md G12). A name that is not
// a carried skill must be one that the router states is not ours, with its reason in FOREIGN; every other name must be a folder of
// plugin/.claude/skills/. The router's paths skills/<category>/<name>/ name the upstream layout, and a session loads a skill by its name.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const SKILLS = new URL("plugin/.claude/skills/", root);
const carried = readFileSync(new URL("release/skills.txt", root), "utf8").trim().split("\n");

// The names that the router names as skills of other publishers or of the Roblox Studio built-ins. The router states that they are
// not loaded from this plugin; each entry gives the place of the router that states it.
const FOREIGN = {
  "unity-cli": "Unity official skills, SKILL.md section 4 (vendor tools)",
  "unity-pipeline": "Unity official skills, SKILL.md section 4 (vendor tools)",
  "create-2d-physics": "Unity official skills, SKILL.md section 4 (vendor tools)",
  "initialize-ai-navigation": "Unity official skills, SKILL.md section 4 (vendor tools)",
  "roblox-get-started": "Roblox Studio agent plugin, SKILL.md section 4 (vendor tools)",
  "unreal-mcp": "Epic Unreal plugin, SKILL.md section 4 (vendor tools)",
  "game-studio": "OpenAI game-studio plugin, SKILL.md section 4 (vendor tools)",
  "phaser-2d-game": "OpenAI game-studio plugin, SKILL.md section 4 (vendor tools)",
  "three-webgl-game": "OpenAI game-studio plugin, SKILL.md section 4 (vendor tools)",
  "react-three-fiber-game": "OpenAI game-studio plugin, SKILL.md section 4 (vendor tools)",
  "rbx-perf-profiling": "Roblox Studio built-in, routing-table.md (no Roblox profiling skill)",
  "rbx-scene-analysis": "Roblox Studio built-in, routing-table.md (Studio MCP data)",
};

// The text of the router: its SKILL.md and each file of its references/ folder.
function routerText() {
  const folder = new URL("router/", SKILLS);
  const files = [new URL("SKILL.md", folder), ...readdirSync(new URL("references/", folder)).map((name) => new URL(`references/${name}`, folder))];
  return files.map((file) => readFileSync(file, "utf8")).join("\n");
}

// The code spans that are kebab-case skill-like names.
function namesInRouter() {
  const spans = [...routerText().matchAll(/`([^`\n]+)`/g)].map((match) => match[1]);
  return [...new Set(spans.filter((span) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(span)))].sort();
}

test("every name the router names is a carried skill, or a foreign name the router states is not loaded from this plugin", () => {
  const names = namesInRouter();
  const missing = names.filter((name) => !carried.includes(name) && !(name in FOREIGN));
  assert.deepEqual(missing, [], `the router names skills that are neither carried nor foreign: ${missing.join(", ")}`);
});

test("every carried skill that the router names is a folder of plugin/.claude/skills/", () => {
  for (const name of namesInRouter().filter((item) => carried.includes(item))) {
    assert.ok(readdirSync(SKILLS).includes(name), `${name} is named by the router but is not a folder`);
  }
});

test("the foreign list holds only names that the router names, so an entry the router drops is removed", () => {
  const names = namesInRouter();
  assert.deepEqual(Object.keys(FOREIGN).filter((name) => !names.includes(name)), []);
});
