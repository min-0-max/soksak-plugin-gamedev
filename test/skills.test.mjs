// Checks each carried skill of the built maker folder with literal rules: the folder is listed in release/skills.txt, its SKILL.md
// frontmatter names the folder, and its description meets the skill standard (docs/features.md G5).
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const list = read("release/skills.txt").trim().split("\n");
const SKILLS = "plugin/.claude/skills";

// The frontmatter of a SKILL.md is the block between its first two lines of ---. The description is a YAML folded scalar (description: >),
// so its indicator is removed and its lines are joined with one space, which is the text the agent reads.
function frontmatter(text) {
  const lines = text.split("\n");
  assert.equal(lines[0], "---", "SKILL.md has no frontmatter");
  const end = lines.indexOf("---", 1);
  assert.ok(end > 0, "SKILL.md frontmatter is not closed");
  const block = lines.slice(1, end);
  const name = block.find((line) => line.startsWith("name:"));
  const start = block.findIndex((line) => line.startsWith("description:"));
  assert.ok(start >= 0, "SKILL.md has no description");
  const first = block[start].slice("description:".length).trim();
  const rest = block.slice(start + 1).filter((line) => /^\s/.test(line) || line === "");
  const body = first === ">" || first === "|" ? rest : [first, ...rest];
  return { name: name?.slice("name:".length).trim(), description: body.map((line) => line.trim()).filter((line) => line !== "").join(" ") };
}

test("release/skills.txt lists 80 skills, each once and sorted", () => {
  assert.equal(list.length, 80);
  assert.deepEqual(list, [...new Set(list)].sort());
});

test("the carried folder holds exactly the skills of the list", () => {
  assert.deepEqual(readdirSync(new URL(`${SKILLS}/`, root)).sort(), [...list].sort());
});

test("each carried skill has a SKILL.md whose frontmatter name equals its folder", () => {
  for (const name of list) {
    const path = `${SKILLS}/${name}/SKILL.md`;
    assert.ok(existsSync(new URL(path, root)), `${path} is missing`);
    assert.equal(frontmatter(read(path)).name, name, path);
  }
});

test("each carried skill has a description of 1 to 1024 characters with no angle bracket", () => {
  for (const name of list) {
    const { description } = frontmatter(read(`${SKILLS}/${name}/SKILL.md`));
    assert.ok(description.length >= 1 && description.length <= 1024, `${name}: description is ${description.length} characters`);
    assert.doesNotMatch(description, /[<>]/, `${name}: description has an angle bracket`);
  }
});

test("the agent of the group names the router skill, which every session loads first", () => {
  const agent = read("plugin/.claude/agents/gamedev.md");
  assert.match(agent, /`router` skill/);
  assert.ok(list.includes("router"));
});
