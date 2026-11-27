// Checks the group module with literal expectations: the group object that src/group.js builds from the data module, and the refusals
// of the group contract (docs/group.md, agents docs/spec/makers.md).
import assert from "node:assert/strict";
import test from "node:test";
import { groupFrom } from "../src/group.js";

const AGENT = ".claude/agents/gamedev.md";

function index(overrides = {}) {
  return { agents: [{ name: "gamedev", path: AGENT, cli: "claude" }], ...overrides };
}

test("the group lists its one agent with its path in the maker folder and the claude CLI", () => {
  assert.deepEqual(groupFrom(index()).agents, [{ name: "gamedev", path: AGENT, cli: "claude" }]);
});

test("the group declares the gamedev identity, the maker folder, the claude-only CLI, and no variables, folders or rules", () => {
  const group = groupFrom(index());
  assert.deepEqual(Object.keys(group).sort(), ["agents", "clis", "folders", "id", "name", "plugin", "rules", "variables"]);
  assert.equal(group.id, "gamedev");
  assert.equal(group.name, "gamedev");
  assert.equal(group.plugin, "plugin");
  assert.deepEqual(group.clis, ["claude"]);
  assert.deepEqual(group.variables, {});
  assert.deepEqual(group.folders, []);
  assert.deepEqual(group.rules, []);
});

test("the group object is frozen, so a caller cannot change the group it receives", () => {
  assert.equal(Object.isFrozen(groupFrom(index())), true);
});

test("the group refuses a data member other than agents, and names the member and the module", () => {
  assert.throws(() => groupFrom(index({ skills: [] })), /maker\/gamedev\.js: skills is not a member of the data module/);
  assert.throws(() => groupFrom(index({ files: [] })), /maker\/gamedev\.js: files is not a member of the data module/);
});

test("the group refuses an agent path outside .claude/agents of the maker folder, and names the agent field", () => {
  for (const path of [".gamedev/agent.md", ".claude/agents/../gamedev.md", "/abs/.claude/agents/gamedev.md", ".claude/agents/gamedev.txt", ".claude/skills/router/SKILL.md"]) {
    assert.throws(() => groupFrom(index({ agents: [{ name: "gamedev", path, cli: "claude" }] })), /agents\[0\]\.path .* is not a Markdown file under \.claude\/agents\/ of the maker folder/, path);
  }
});

test("the group refuses an agent whose cli is not claude", () => {
  assert.throws(() => groupFrom(index({ agents: [{ name: "gamedev", path: AGENT, cli: "codex" }] })), /agents\[0\]\.cli must be claude/);
});

test("the group refuses an agent model that is not a non-empty string, and names the field", () => {
  assert.throws(() => groupFrom(index({ agents: [{ name: "gamedev", path: AGENT, cli: "claude", model: 5 }] })), /agents\[0\]\.model/);
});

test("the group refuses an agent without a name", () => {
  assert.throws(() => groupFrom(index({ agents: [{ name: "", path: AGENT, cli: "claude" }] })), /agents\[0\]\.name/);
});

test("the group has no port member, because the gamedev group serves no web page", () => {
  assert.equal(JSON.stringify(groupFrom(index())).includes('"port"'), false);
});
