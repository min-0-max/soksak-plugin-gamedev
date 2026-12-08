# Changelog

[한국어](CHANGELOG.ko.md)

## Unreleased

- G30: A push to main and a pull request start no workflow; a person runs the checks with `gh workflow run ci.yml -R min-0-max/soksak-plugin-gamedev --ref main`, and a release runs them through `release.yml`.
- G29: A push to main runs only the checks; a person starts a release with `gh workflow run release.yml -R min-0-max/soksak-plugin-gamedev --ref main`.
- G28: The tests that start the claude and codex programs run in `make check-cli-sessions`, not in `make test` of CI.
- G27: The pre-push hook checks every commit of the first push, when the checkout has no `origin/main`.
- G19: `@soksak/plugin-api` and `@soksak/window-check` come from core v0.0.61, which has the `maker` field.
- G26: The `engines.soksak` range is `^0.0.61`, because core `0.0.60` refuses the `maker` member of `plugin.json` and `0.0.61` is the first core release that reads it.
- G24: The window check's install fixture serves the registry build's GitHub releases API from the kit github-stub, so the build reads no network. The import needs kit 0.0.20, which the plugin pin moves to at the release.
- G22: `make check-app` runs the check file with a disposable HOME folder under the work folder, because the check refuses to run while HOME is the home folder of the user.
- G22: `make check-app` runs the mygo application, the one in the sok bundle beside SOK, through SOKSAK_APP=mygo and SOKSAK_BINARY_MYGO, because the window checks open each application that these variables name and fail without them.
- G23: The package.json repository field is https://github.com/min-0-max/soksak-plugin-gamedev, the form that the registry requires.

## 0.0.1

- G22: The gamedev plugin has the window check of its group listing (e2e) and the make target check-app that installs the check releases into a disposable configuration directory.
- G21: The CI and release workflows carry the build-machine skip lines, so the build machine skips the jobs a plugin lacks.
- G20: The manifest test passes against the linked series plugin API, which declares the maker field; the pin bump stays held as G19.
- F1250-6: `plugin.json` declares `maker` as `soksak`, the publisher of the release organisation.
- Adds the repository: the pinned upstream source, its license and notice, the group contract and the checklist (G1).
- Adds the release build, which copies the 80 pinned skills unchanged into the maker folder and writes the group module (G2, G3).
- Pins the core plugin API at tag v0.0.60, which exports the release file check, and checks the manifest and each carried skill (G4, G5).
- Adds the isolation test of a session started with the maker folder, and the pack test of the release (G6, G7).
- Removes the CI workflow copied from moai, which this repository does not run (G8).
- Pins the release tag v2.0.0 of the upstream repository, the latest release, in place of a commit of its main branch (G9).
- Replaces the single agent with seven souls, each preloading the router and the skills of its work, and refuses a soul that names a skill that is not carried (G10, in progress).
- Adds the exact group object with the project folder .gamedev/, the variable GAMEDEV_PLUGIN and the two rules (G11), and checks each skill name the router names (G12).
- Runs the upstream validator of the pinned release before the build writes, and refuses the build with its output (G13).
- Adds the CI workflow of the checks on macOS without a Go toolchain, and the release workflow that releases the version of package.json when its tag is absent (G16).
- Records the skill listing of the group: the carried skills exceed the listing budget, so each soul preloads its skills (G14, in progress).
- The workflow test reads the workflows with the yaml package 2.9.1 instead of the system ruby (G18).
- Adds make check-session, which runs one soul session in disposable folders and refuses to start without the token that the person creates (G15, in progress).
