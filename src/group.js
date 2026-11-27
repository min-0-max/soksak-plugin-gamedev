// The gamedev group of the agents.makers interface (agents docs/spec/makers.md). The release build writes maker/gamedev.js: this
// text, then the constant DATA with the agents of the group, then group(), which returns groupFrom(DATA). The agents plugin imports
// that one module and calls group() for each connected item. Core grants the page of the providing plugin only the contributed
// module file (core docs/spec/plugins.md), so the built module imports nothing.

// The maker folder of the release, relative to the installed folder of the plugin: a session loads it with --plugin-dir and --add-dir.
const PLUGIN = "plugin";

// The project folder of the design notes, plans and handoffs of the souls (docs/group.md#group-object).
const FOLDERS = [".gamedev/"];
// GAMEDEV_PLUGIN names the maker folder, which a soul uses to name a skill file of the maker folder.
const VARIABLES = { GAMEDEV_PLUGIN: "{plugin}" };
// The location rule and the routing rule that the room appends to each soul prompt.
const RULES = [
  "Write the design notes, plans and handoffs of the gamedev souls only under .gamedev/.",
  "Start each game-development task with the router skill and load the skills it chooses by their names.",
];

// Builds the group object from a data module namespace with the member agents.
export function groupFrom(index) {
  if (!isObject(index)) fail("module", "must export agents");
  const unknown = Object.keys(index).find((key) => key !== "agents");
  if (unknown !== undefined) fail(unknown, "is not a member of the data module");
  const agents = checkAgents(index);
  return Object.freeze({
    id: "gamedev",
    name: "gamedev",
    plugin: PLUGIN,
    clis: ["claude"],
    agents,
    variables: Object.freeze({ ...VARIABLES }),
    folders: Object.freeze([...FOLDERS]),
    rules: Object.freeze([...RULES]),
  });
}

function fail(field, reason) {
  throw new Error(`maker/gamedev.js: ${field} ${reason}`);
}

// Each agent names its definition file in the maker folder under .claude/agents/; the agent model is kept when present.
function checkAgents(index) {
  if (!Array.isArray(index.agents)) fail("agents", "must be an array");
  return index.agents.map((agent, i) => {
    const field = `agents[${i}]`;
    if (!isObject(agent)) fail(field, "must be an object");
    if (typeof agent.name !== "string" || agent.name === "") fail(`${field}.name`, "must be a non-empty string");
    if (typeof agent.path !== "string" || !agent.path.startsWith(".claude/agents/") || !agent.path.endsWith(".md") || !hasPlainSegments(agent.path)) {
      fail(`${field}.path`, `${String(agent.path)} is not a Markdown file under .claude/agents/ of the maker folder`);
    }
    if (agent.cli !== "claude") fail(`${field}.cli`, "must be claude");
    if (agent.model !== undefined && (typeof agent.model !== "string" || agent.model === "")) {
      fail(`${field}.model`, "must be a non-empty string when present");
    }
    return agent.model === undefined
      ? { name: agent.name, path: agent.path, cli: agent.cli }
      : { name: agent.name, path: agent.path, cli: agent.cli, model: agent.model };
  });
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A path is relative, has no empty, . or .. segment and no leading slash.
function hasPlainSegments(value) {
  return !value.startsWith("/") && value.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
}
