// Checks the seven souls of the group with literal expectations: the table of docs/group.md#souls, the frontmatter of each definition
// (name, description, skills), the skills that each names, and the agents that the built group module lists.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const carried = read("release/skills.txt").trim().split("\n");
const GENRES = ["platformer", "roguelike", "rpg", "fps-shooter", "tower-defense", "card-game", "visual-novel", "survival-crafting", "puzzle"];

// The order of the table of docs/group.md#souls, with each soul's preloaded skills.
const SOULS = [
  ["game-director", ["router", "game-docs", "prototype-fast", "game-jam", ...GENRES]],
  ["gameplay-programmer", ["router", "input-systems", "physics-tuning", "game-ai", "save-systems", "camera-systems", "procedural-gen"]],
  ["level-designer", ["router", "level-design", "procedural-gen", ...GENRES]],
  ["technical-artist", ["router", "create-game-assets", "shader-programming", "game-feel"]],
  ["ui-designer", ["router", "game-ui-ux", "input-systems"]],
  ["audio-designer", ["router", "audio-design"]],
  ["release-engineer", ["router", "performance-optimization", "steam-publish", "itch-publish"]],
];

// Reads the frontmatter block: the scalar fields and the block list of skills.
function frontmatter(text) {
  const lines = text.split("\n");
  assert.equal(lines[0], "---", "the definition has no frontmatter");
  const end = lines.indexOf("---", 1);
  assert.ok(end > 0, "the frontmatter is not closed");
  const block = lines.slice(1, end);
  const field = (key) => {
    const line = block.find((item) => item.startsWith(`${key}:`));
    return line === undefined ? undefined : line.slice(key.length + 1).trim();
  };
  const at = block.indexOf("skills:");
  const skills = at < 0 ? [] : block.slice(at + 1).filter((item) => item.startsWith("  - ")).map((item) => item.slice(4).trim());
  return { name: field("name"), description: field("description"), skills };
}

test("agents/ holds exactly the seven soul definitions of the table", () => {
  const files = readdirSync(new URL("agents/", root)).sort();
  assert.deepEqual(files, SOULS.map(([soul]) => `${soul}.md`).sort());
});

test("each soul definition names itself, has a description, and preloads exactly the skills of the table", () => {
  for (const [soul, skills] of SOULS) {
    const definition = frontmatter(read(`agents/${soul}.md`));
    assert.equal(definition.name, soul);
    assert.ok(definition.description && definition.description.length > 0, `${soul} has no description`);
    assert.doesNotMatch(definition.description, /[<>]/, `${soul} description has an angle bracket`);
    assert.deepEqual(definition.skills, skills, `${soul} skills`);
  }
});

test("each soul definition preloads the router first, and every skill it names is a carried skill", () => {
  for (const [soul] of SOULS) {
    const { skills } = frontmatter(read(`agents/${soul}.md`));
    assert.equal(skills[0], "router", `${soul} does not start with the router`);
    for (const skill of skills) assert.ok(carried.includes(skill), `${soul} names ${skill}, which is not carried`);
  }
});

test("no soul preloads more than the 32 distinct skills that a subagent loads at its start", () => {
  for (const [soul] of SOULS) assert.ok(new Set(frontmatter(read(`agents/${soul}.md`)).skills).size <= 32, soul);
});

test("the built group lists the seven souls in the order of the table, game-director first, each with the claude CLI", async () => {
  const module = pathToFileURL(new URL("maker/gamedev.js", root).pathname).href;
  assert.ok(existsSync(new URL("maker/gamedev.js", root)), "maker/gamedev.js is not built");
  const { group } = await import(module);
  const built = await group();
  assert.deepEqual(built.agents, SOULS.map(([soul]) => ({ name: soul, path: `.claude/agents/gamedev/${soul}.md`, cli: "claude" })));
  assert.equal(built.agents[0].name, "game-director");
});

test("the built maker folder holds each soul definition unchanged under .claude/agents/gamedev/", () => {
  for (const [soul] of SOULS) {
    assert.equal(read(`plugin/.claude/agents/gamedev/${soul}.md`), read(`agents/${soul}.md`), soul);
  }
});
