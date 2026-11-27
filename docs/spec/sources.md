# Sources and licenses

[한국어](sources.ko.md)

This plugin carries the skills of one upstream repository, `gamedev-skills/awesome-gamedev-agent-skills`, pinned in `release/upstream.json` by the release tag `v2.0.0`, its codeload address and the sha256 of its release file. The release file is licensed under the Apache License 2.0; its text is `LICENSE` and its attribution is `NOTICE`, and the release build copies both into the maker folder as `plugin/LICENSE` and `plugin/NOTICE`.

## What is carried

- Every folder `skills/<category>/<skill>/` that holds a `SKILL.md`, and the folder `router/`. Each folder is copied byte for byte into `plugin/.claude/skills/<skill>/`, with its `references/`, `scripts/`, `assets/` and `agents/` subfolders, so the texts of the skills that name these paths keep working.
- The set of carried skills is the list `release/skills.txt`. The release build refuses a source whose skill set differs from that list.
- The upstream links to other repositories are not carried. The upstream repository holds the skills in its own tree, so no link resolves to a second source.

## What is authored here

- `agents/<soul>.md`, the seven souls of the group ([souls](../group.md#souls)). The upstream repository defines no agent of Claude Code; its `agents/openai.yaml` files are Codex interface metadata for each skill and are carried with their skill unchanged. Each soul preloads the router and the skills of its work through its frontmatter `skills`. The soul files are the only text of this plugin that is not copied from upstream.

## Validation

The release build runs the upstream validator `scripts/validate-skills.py` of the release file with `python3 -I -B` in the extracted folder, before it writes anything. The validator checks the skill frontmatter, the routing table, the marketplace bundles and the local links of the release file. A failing validator refuses the build and its output is part of the error. The test fixture copies that validator so that the refusal path runs the real checks. The copied file `test/fixtures/upstream-release/gamedev-fixture/scripts/validate-skills.py` is the upstream `scripts/validate-skills.py` of the pinned tag, unchanged, and keeps the upstream license (Apache-2.0, `LICENSE`).

## Rule

A fork of an upstream file is not taken. The release build copies each file unchanged; a change of an upstream file requires a new pin and a checklist item that names the reason. A skill that conflicts with a skill of another plugin or the project is excluded from the list with a checklist item, not renamed.

## Excluded

- The upstream `evals/`, `tests/`, `scripts/` and `.github/` folders of the repository, which check the upstream catalog and are not skills.
- The upstream `CONTRIBUTING.md`, `CHANGELOG.md` and `docs/` folders, which describe the upstream project.
- The sponsor banners of the upstream README, which are not part of any skill.
