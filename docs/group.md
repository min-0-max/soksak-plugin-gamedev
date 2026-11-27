# gamedev group

[한국어](group.ko.md)

The gamedev group is the maker group that this plugin contributes to the extension point `agents.makers` of the agents plugin ([maker groups](https://github.com/min-0-max/soksak-plugin-agents/blob/main/docs/spec/makers.md)). The group runs the game-development skills of [sources and licenses](spec/sources.md).

## Maker folder

The release build writes `plugin/`, the maker folder. A session of the group loads it with `--plugin-dir` and `--add-dir`, so the skills load under their own names (`godot-2d-movement`, `router`) and no project receives a copy of a skill. The build is `scripts/build-release.mjs` (`make build`). It reads the pin in `release/upstream.json`, refuses a release file whose sha256 differs from the pin, and writes:

- `plugin/.claude/skills/<skill>/`, one folder per skill of `release/skills.txt`, copied unchanged with every file it holds.
- `plugin/.claude/agents/gamedev/<soul>.md`, the soul definitions of `agents/<soul>.md`.
- `plugin/.claude-plugin/plugin.json`, the manifest that `--plugin-dir` reads, and `plugin/LICENSE` and `plugin/NOTICE`.
- `maker/gamedev.js`, the group module that `plugin.json` contributes: the source `src/group.js` with the data of the group, one file with no import, because core grants a provider page only the contributed module file.

The plugin folder holds no hook, no binary and no settings file, because the group runs no program at its start.

## Group object

`maker/gamedev.js` exports `group()`, which returns:

- `id` and `name`: `gamedev`.
- `plugin`: `plugin`, the maker folder relative to the installed folder of this plugin.
- `clis`: `claude` only, because the skill files use the Claude Code skill layout.
- `agents`: the seven souls of [souls](#souls) in the order of the table, each with `path` `.claude/agents/gamedev/<soul>.md` and `cli` `claude`. The first soul, `game-director`, is the leader of a new group.
- `variables`: `{"GAMEDEV_PLUGIN": "{plugin}"}`, the absolute maker folder, which a soul uses to name a skill file of the maker folder.
- `folders`: `[".gamedev/"]`, the folder of the design notes, plans and handoffs of the souls. The game files that a request names are the work of the session and go where the request names them.
- `rules`: `Write the design notes, plans and handoffs of the gamedev souls only under .gamedev/.` and `Start each game-development task with the router skill and load the skills it chooses by their names.`

A data member other than `agents` is refused with an error that names `maker/gamedev.js`. An agent path outside `.claude/agents/` of the maker folder, or a path with a `..` segment, is refused with an error that names the field, such as `agents[0].path`.

## Skill loading

The agents plugin passes `--add-dir` of the maker folder, so Claude Code reads `.claude/skills/` of the maker folder as project skills. The skill names are the bare folder names, so a session lists `router`, `godot-2d-movement` and the other names of `release/skills.txt`. The group has no plugin namespace, and it has no effect on a project that starts without the maker folder. The router names its skills by the upstream paths `skills/<category>/<name>/`; those paths name the upstream layout, and a session loads a skill by its bare name. `test/router.test.mjs` checks that every skill name the router names is carried or is a foreign name that the router states is not loaded from this plugin.

## Souls

The upstream release holds skills and no agent, so this plugin writes the souls in `agents/<soul>.md`. Each soul names in its frontmatter `skills` the skills that its session preloads: the router and the skills of its work. The engine skills are not preloaded; the router chooses one engine from the project files, and the session loads its skills by their names.

| Soul | Work | Preloaded skills |
|---|---|---|
| `game-director` | the design document, the scope, the cut list and the split of the work among the souls | `router`, `game-docs`, `prototype-fast`, `game-jam` and the genre skills |
| `gameplay-programmer` | the engine code of the game | `router`, `input-systems`, `physics-tuning`, `game-ai`, `save-systems`, `camera-systems`, `procedural-gen` |
| `level-designer` | the levels, their metrics, gating and pacing | `router`, `level-design`, `procedural-gen` and the genre skills |
| `technical-artist` | the art assets, the shaders and the feel of hits and motion | `router`, `create-game-assets`, `shader-programming`, `game-feel` |
| `ui-designer` | the HUD, the menus and their input focus | `router`, `game-ui-ux`, `input-systems` |
| `audio-designer` | the buses, the music and the sound effects | `router`, `audio-design` |
| `release-engineer` | the builds, their size and speed, and the store uploads | `router`, `performance-optimization`, `steam-publish`, `itch-publish` |

The genre skills are `platformer`, `roguelike`, `rpg`, `fps-shooter`, `tower-defense`, `card-game`, `visual-novel`, `survival-crafting` and `puzzle`. A name in a `skills` list that is not a carried skill refuses the build with the file and the name.
