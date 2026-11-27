// Checks the pin of the upstream release with literal values: the release tag, its codeload address and the sha256 of its release file
// (docs/spec/sources.md). The release build reads the same file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const pin = JSON.parse(readFileSync(new URL("../release/upstream.json", import.meta.url), "utf8"));

test("the pin names the release tag v2.0.0, the latest release of the upstream repository", () => {
  assert.deepEqual(Object.keys(pin).sort(), ["license", "repository", "sha256", "tag", "url"]);
  assert.equal(pin.repository, "gamedev-skills/awesome-gamedev-agent-skills");
  assert.equal(pin.tag, "v2.0.0");
  assert.equal(pin.license, "Apache-2.0");
});

test("the pin holds the codeload address of the tag and the sha256 of that release file", () => {
  assert.equal(pin.url, "https://codeload.github.com/gamedev-skills/awesome-gamedev-agent-skills/tar.gz/refs/tags/v2.0.0");
  assert.equal(pin.sha256, "9bfdfafe98251cd19220f09e6218dad53e03aae22dc710b7655f7d4e890010bb");
});
