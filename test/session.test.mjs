// Checks the soul session check of this repository (docs/features.md G15). The token of the live run is read from the macOS keychain
// item soksak-soul-check. The test reads a keychain item whose name is random and therefore absent, so it checks the refusal
// and its command without depending on whether the person stored the item.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { judgeSession, readToken } from "../scripts/check-session.mjs";

test("the session check refuses a missing keychain item and names the command that stores the token", () => {
  const service = `soksak-gamedev-missing-${randomUUID()}`;
  assert.throws(() => readToken(service, "tester"), (error) => {
    assert.match(error.message, new RegExp(`keychain item ${service} for account tester is missing`));
    assert.match(error.message, /claude setup-token/);
    assert.match(error.message, new RegExp(`security add-generic-password -a "tester" -s ${service} -w`));
    return true;
  });
});

test("the session check never reads the home folder of the person", () => {
  const source = readFileSync(new URL("../scripts/check-session.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(source, /homedir\(/, "the check names the home folder of the person");
  assert.doesNotMatch(source, /process\.env\.HOME/, "the check reads the home variable of the person");
});

const passing = {
  status: 0,
  skillCalls: ["router", "godot-2d-movement", "platformer"],
  written: ["player.gd"],
  created: ["player.gd"],
  configFiles: ["settings.json"],
  makerChanged: false,
};

test("a session passes only when it routes through the router and creates the requested file", () => {
  assert.deepEqual(judgeSession(passing), []);
});

test("a session without the requested file fails", () => {
  const problems = judgeSession({ ...passing, written: [], created: [] });
  assert.ok(problems.some((problem) => problem.includes("player.gd")), problems.join("; "));
});

test("a session that creates a file outside the requested files and .gamedev fails", () => {
  const problems = judgeSession({ ...passing, created: ["player.gd", "notes.txt"] });
  assert.ok(problems.some((problem) => problem.includes("notes.txt")), problems.join("; "));
});

test("a session may write its design notes under .gamedev", () => {
  assert.deepEqual(judgeSession({ ...passing, created: ["player.gd", ".gamedev/plan.md"] }), []);
});

test("the session check grants edit permission, since headless claude denies Write without it", () => {
  const source = readFileSync(new URL("../scripts/check-session.mjs", import.meta.url), "utf8");
  assert.match(source, /"--permission-mode", "acceptEdits"/);
});
