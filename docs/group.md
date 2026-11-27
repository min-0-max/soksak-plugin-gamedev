# gamedev group

[한국어](group.ko.md)

The gamedev group is the maker group that this plugin contributes to the extension point `agents.makers` of the agents plugin ([maker groups](https://github.com/min-0-max/soksak-plugin-agents/blob/main/docs/spec/makers.md)). The group runs the game-development skills of [sources and licenses](spec/sources.md).

## Maker folder

The release build writes `plugin/`, the maker folder. A session of the group loads it with `--plugin-dir` and `--add-dir`, so the skills load under their own names (`godot-2d-movement`, `router`) and no project receives a copy of a skill. The build is `scripts/build-release.mjs` (`make build`). It reads the pin in `release/upstream.json`, refuses a release file whose sha256 differs from the pin, and writes:

- `plugin/.claude/skills/<skill>/`, one folder per skill of `release/skills.txt`, copied unchanged with every file it holds.
- `plugin/.claude/agents/gamedev.md`, the agent definition of `agents/gamedev.md`.
- `plugin/.claude-plugin/plugin.json`, the manifest that `--plugin-dir` reads, and `plugin/LICENSE` and `plugin/NOTICE`.
- `maker/gamedev.js`, the group module that `plugin.json` contributes: the source `src/group.js` with the data of the group, one file with no import, because core grants a provider page only the contributed module file.

The plugin folder holds no hook, no binary and no settings file, because the group runs no program at its start.

## Group object

`maker/gamedev.js` exports `group()`, which returns:

- `id` and `name`: `gamedev`.
- `plugin`: `plugin`, the maker folder relative to the installed folder of this plugin.
- `clis`: `claude` only, because the skill files use the Claude Code skill layout.
- `agents`: one entry, `gamedev`, with `path` `.claude/agents/gamedev.md` and `cli` `claude`.
- `variables`: an empty object.
- `folders`: an empty list, because the group writes no file into a project by itself; the skills write only the files that a request names.
- `rules`: an empty list.

A data member other than `agents` is refused with an error that names `maker/gamedev.js`. An agent path outside `.claude/agents/` of the maker folder, or a path with a `..` segment, is refused with an error that names the field, such as `agents[0].path`.

## Skill loading

The agents plugin passes `--add-dir` of the maker folder, so Claude Code reads `.claude/skills/` of the maker folder as project skills. The skill names are the bare folder names, so a session lists `router`, `godot-2d-movement` and the other names of `release/skills.txt`. The group has no plugin namespace, and it has no effect on a project that starts without the maker folder.
