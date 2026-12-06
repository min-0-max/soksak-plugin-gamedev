import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";

const root = new URL("../", import.meta.url);
// The YAML 1.2 core schema of the yaml package reads the key `on` as a string, as GitHub does.
const workflow = (name) => parse(readFileSync(new URL(`.github/workflows/${name}`, root), "utf8"));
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

// A person starts the release (gh workflow run release.yml --ref main), and a push to main runs only ci.yml.
test("ci runs on a push to main and on pull requests, and is reusable by the release workflow", () => {
  const ci = workflow("ci.yml");
  assert.deepEqual(Object.keys(ci.on).sort(), ["pull_request", "push", "workflow_call"]);
  assert.deepEqual(ci.on.push, { branches: ["main"] });
  assert.match(readFileSync(new URL(".github/workflows/ci.yml", root), "utf8"), /github\.event_name == 'push' && github\.event\.before/, "the pushed range step must run only on a push or a pull request");
});

test("a person starts the release, which runs the checks, decides with sok-check release, and packs and publishes only from main", () => {
  const release = workflow("release.yml");
  assert.deepEqual(release.on, { workflow_dispatch: null }, "release.yml must start only on workflow_dispatch");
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

// The build machine reads the build-machine lines of a workflow and skips the job that a line names. A plugin is built and packed by its
// release workflow and runs only inside the application, so the CI workflow skips the build and both workflows skip the smoke run.
const lines = (name) => readFileSync(new URL(`.github/workflows/${name}`, root), "utf8").split("\n");
const SKIP_BUILD = "# build-machine: skip build reason=the release workflow builds and packs the plugin";
const SKIP_SMOKE = "# build-machine: skip smoke reason=a plugin runs only inside the application; the core window checks start it";

test("the CI workflow skips the build and the smoke run of the build machine", () => {
  assert.ok(lines("ci.yml").includes(SKIP_BUILD));
  assert.ok(lines("ci.yml").includes(SKIP_SMOKE));
});

test("the release workflow skips the smoke run of the build machine", () => {
  assert.ok(lines("release.yml").includes(SKIP_SMOKE));
});
