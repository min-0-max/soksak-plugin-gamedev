// Checks the GitHub workflows of this repository (docs/features.md G16). The files are parsed with the YAML loader of the system
// ruby, so the test reads the workflow as GitHub does and adds no dependency. The CI workflow runs the repository commands on
// macOS without a Go toolchain; the release workflow runs the checks, then releases the version of package.json when its tag is
// absent, and never releases on a pull request.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const workflow = (name) => {
  const text = readFileSync(new URL(`.github/workflows/${name}`, root), "utf8");
  const json = execFileSync("ruby", ["-ryaml", "-rjson", "-e", "puts YAML.load(STDIN.read).to_json"], { input: text, encoding: "utf8" });
  const parsed = JSON.parse(json);
  // YAML 1.1 reads the bare key `on` as the boolean true, and GitHub reads the same key as the trigger list, so the key is renamed back.
  if ("true" in parsed) {
    parsed.on = parsed.true;
    delete parsed.true;
  }
  return parsed;
};
const runs = (job) => job.steps.filter((step) => step.run !== undefined).map((step) => step.run);

test("ci runs install, test, check and the pushed-range check on macOS, and no Go toolchain", () => {
  const ci = workflow("ci.yml");
  const job = ci.jobs.test;
  assert.equal(job["runs-on"], "macos-15");
  assert.deepEqual(runs(job).slice(0, 3), ["make install", "make test", "make check"]);
  assert.match(runs(job)[3], /^make check-push RANGE=/);
  assert.ok(!job.steps.some((step) => String(step.uses ?? "").startsWith("actions/setup-go")), "ci.yml uses setup-go");
  assert.ok(!JSON.stringify(ci).includes("go test"), "ci.yml runs a Go command");
});

test("ci is reusable by the release workflow and runs on pull requests", () => {
  const ci = workflow("ci.yml");
  assert.deepEqual(Object.keys(ci.on).sort(), ["pull_request", "workflow_call"]);
});

test("release runs the checks, decides with sok-check release, and packs and publishes only from main", () => {
  const release = workflow("release.yml");
  assert.deepEqual(release.on, { push: { branches: ["main"] } });
  assert.equal(release.jobs.checks.uses, "./.github/workflows/ci.yml");
  assert.deepEqual(runs(release.jobs.gate), ["make install", "pnpm exec sok-check release package.json docs/features.md"]);
  assert.equal(release.jobs.release.needs, "gate");
  assert.match(release.jobs.release.if, /needs\.gate\.outputs\.release == 'true'/);
  assert.ok(runs(release.jobs.release).includes("make install"));
  assert.ok(runs(release.jobs.release).includes("make pack OUT=dist"));
  assert.equal(release.jobs.release.permissions.contents, "write");
  assert.equal(release.jobs.gate.permissions, undefined, "only the release job holds write access");
});

test("release requires the tag of the version to be absent and the commit to be the head of main", () => {
  const text = readFileSync(new URL(".github/workflows/release.yml", root), "utf8");
  assert.match(text, /git ls-remote --tags origin "refs\/tags\/v\$VERSION"/);
  assert.match(text, /test "\$head" = "\$GITHUB_SHA"/);
});

test("no workflow of this repository sets up Go", () => {
  for (const name of ["ci.yml", "release.yml"]) {
    assert.ok(!readFileSync(new URL(`.github/workflows/${name}`, root), "utf8").includes("setup-go"), `${name} sets up Go`);
  }
});
