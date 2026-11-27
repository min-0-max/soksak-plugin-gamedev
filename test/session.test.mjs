// Checks the soul session check of this repository (docs/features.md G15). The live run needs an authentication token of the
// person, so this test checks the refusal without one: the check stops before it starts a session, and it names the step.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("the session check refuses to start without CLAUDE_CODE_OAUTH_TOKEN and names the step that creates it", () => {
  const env = { PATH: process.env.PATH };
  delete env.CLAUDE_CODE_OAUTH_TOKEN;
  const run = spawnSync(process.execPath, [new URL("scripts/check-session.mjs", root).pathname], { env, encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /CLAUDE_CODE_OAUTH_TOKEN is not set/);
  assert.match(run.stderr, /claude setup-token/);
});
