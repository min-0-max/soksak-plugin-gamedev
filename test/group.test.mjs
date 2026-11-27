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

test("the group object has the exact members of docs/group.md#group-object, with the project folder, the variable and the two rules", () => {
  const group = groupFrom(index());
  assert.deepEqual(JSON.parse(JSON.stringify(group)), {
    id: "gamedev",
    name: "gamedev",
    plugin: "plugin",
    clis: ["claude"],
    agents: [{ name: "gamedev", path: AGENT, cli: "claude" }],
    variables: { GAMEDEV_PLUGIN: "{plugin}" },
    folders: [".gamedev/"],
    rules: [
      "Write the design notes, plans and handoffs of the gamedev souls only under .gamedev/.",
      "Start each game-development task with the router skill and load the skills it chooses by their names.",
    ],
  });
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
