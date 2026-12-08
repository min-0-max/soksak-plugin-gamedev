# gamedev plugin

[한국어](README.ko.md)

gamedev plugin: the game-development skills of [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) as the gamedev maker group of the `agents` plugin. The plugin format is defined in the soksak core specification (`docs/spec/plugins.md`).

```sh
make install                                # once after cloning: the locked dependencies
make test                                   # builds plugin/ and maker/ from the pinned source, then runs the tests (needs the claude CLI on PATH)
make check                                  # document and command checks of the pinned kit release
make pack OUT=<folder>                      # the plugin release
```

The group carries 80 skills (79 game-development skills and the router) and one agent. The source, its license and the rule for changes are in [docs/spec/sources.md](docs/spec/sources.md). The group contract is in [docs/group.md](docs/group.md). The checklist is [docs/features.md](docs/features.md).

## Release

A push to `main` and a pull request run no workflow: a person runs the checks of `.github/workflows/ci.yml` with `gh workflow run ci.yml -R min-0-max/soksak-plugin-gamedev --ref main`, and a release runs them through `release.yml`. A person starts a release after verifying it locally with `gh workflow run release.yml -R min-0-max/soksak-plugin-gamedev --ref main`; the run runs the same checks, and the release gate of the kit releases the version that `package.json` declares only when the remote has no tag of it.
