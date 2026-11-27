// Packs the plugin with pnpm pack and checks the packed release: it holds plugin.json, the maker folder maker/ and the maker folder
// plugin/, and no source, test or document file. The release file list is checked with validateReleaseFiles of @soksak/plugin-api.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { validateReleaseFiles } from "@soksak/plugin-api";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("the packed release holds plugin.json, the maker folder maker/ and the maker folder plugin/, and no source or test file", () => {
  const out = mkdtempSync(join(tmpdir(), "gamedev-pack-"));
  try {
    const packed = execFileSync("pnpm", ["--config.verify-deps-before-run=false", "pack", "--pack-destination", out], { cwd: root, encoding: "utf8" }).trim().split("\n").pop();
    const listing = execFileSync("tar", ["-tzf", packed], { encoding: "utf8" }).trim().split("\n");
    const files = listing.filter((entry) => !entry.endsWith("/"));
    assert.ok(files.includes("package/plugin.json"));
    assert.ok(files.includes("package/maker/gamedev.js"));
    assert.ok(files.includes("package/plugin/.claude/skills/router/SKILL.md"));
    assert.ok(files.includes("package/plugin/.claude/agents/gamedev/game-director.md"));
    assert.ok(files.includes("package/plugin/LICENSE"));
    assert.ok(files.includes("package/plugin/NOTICE"));
    const forbidden = files.filter((entry) => /^package\/(src|scripts|test|docs|release|agents|node_modules)\//.test(entry));
    assert.deepEqual(forbidden, [], "the release holds source or test files");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("the release file list of package.json passes the release file check of the core plugin specification", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.deepEqual(validateReleaseFiles(pkg), ["plugin.json", "maker", "plugin"]);
});
