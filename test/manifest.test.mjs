// Checks plugin.json with the validation of the core plugin specification (@soksak/plugin-api validateManifest), and the release
// files of package.json with validateReleaseFiles, as the application validates them when it installs the release.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateManifest, validateReleaseFiles } from "@soksak/plugin-api";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("plugin.json"));
const pkg = JSON.parse(read("package.json"));

test("plugin.json satisfies the manifest format of the core plugin specification", () => {
  assert.equal(validateManifest(manifest), manifest);
});

test("plugin.json names the agents plugin as its only dependency", () => {
  assert.deepEqual(manifest.dependencies, { "@soksak/plugin-agents": ">=0.0.5" });
});

test("plugin.json contributes one gamedev group to agents.makers, with its module inside the plugin", () => {
  assert.deepEqual(Object.keys(manifest.contributes), ["agents.makers"]);
  const items = manifest.contributes["agents.makers"];
  assert.equal(items.length, 1);
  assert.deepEqual(Object.keys(items[0]).sort(), ["id", "module", "name", "range"]);
  assert.equal(items[0].id, "gamedev");
  assert.equal(items[0].name, "gamedev");
  assert.equal(items[0].range, "^0.0.1");
  assert.equal(items[0].module, "maker/gamedev.js");
});

test("plugin.json extends no extension point and declares no surface, program or setting", () => {
  for (const member of ["extends", "surface", "programs", "settings", "sections", "sidebars"]) {
    assert.equal(manifest[member], undefined, `plugin.json declares ${member}`);
  }
});

test("the release lists plugin.json, the maker folder maker and the maker folder plugin, and no other file", () => {
  assert.deepEqual(pkg.files, ["plugin.json", "maker", "plugin"]);
  assert.deepEqual(validateReleaseFiles(pkg), ["plugin.json", "maker", "plugin"]);
});
