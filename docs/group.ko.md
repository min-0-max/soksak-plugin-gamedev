# gamedev 그룹

[English](group.md)

gamedev 그룹은 이 플러그인이 `agents` 플러그인의 확장점 `agents.makers`에 기여하는 메이커 그룹입니다([메이커 그룹](https://github.com/min-0-max/soksak-plugin-agents/blob/main/docs/spec/makers.md)). 그룹은 [원본과 라이선스](spec/sources.ko.md)의 게임 개발 스킬을 실행합니다.

## 메이커 폴더

릴리스 빌드는 메이커 폴더 `plugin/`을 씁니다. 그룹의 세션은 `--plugin-dir`과 `--add-dir`로 이 폴더를 읽으므로 스킬이 자기 이름(`godot-2d-movement`, `router`)으로 로드되며, 프로젝트에는 스킬 사본이 생기지 않습니다. 빌드는 `scripts/build-release.mjs`(`make build`)이며, `release/upstream.json`의 고정값을 읽고 sha256이 다른 원본 릴리스 파일를 거부합니다. 빌드는 다음을 씁니다.

- `plugin/.claude/skills/<skill>/`: `release/skills.txt`의 스킬마다 한 폴더이며, 담긴 모든 파일을 그대로 복사합니다.
- `plugin/.claude/agents/gamedev.md`: `agents/gamedev.md`의 에이전트 정의입니다.
- `plugin/.claude-plugin/plugin.json`: `--plugin-dir`이 읽는 매니페스트, 그리고 `plugin/LICENSE`, `plugin/NOTICE`.
- `maker/gamedev.js`: `plugin.json`이 기여하는 그룹 모듈입니다. 소스 `src/group.js`에 그룹 데이터를 붙인 파일 하나이며 import가 없습니다. 코어는 제공 페이지에 기여 모듈 파일 하나만 허용하기 때문입니다.

플러그인 폴더에는 훅, 바이너리, 설정 파일이 없습니다. 그룹은 시작할 때 어떤 프로그램도 실행하지 않습니다.

## 그룹 객체

`maker/gamedev.js`는 `group()`을 내보내며, 다음 값을 반환합니다.

- `id`와 `name`: `gamedev`.
- `plugin`: `plugin`, 이 플러그인의 설치 폴더 기준 메이커 폴더입니다.
- `clis`: `claude`만 해당합니다. 스킬 파일이 Claude Code 스킬 구조를 사용하기 때문입니다.
- `agents`: 항목 하나, `gamedev`이며 `path`는 `.claude/agents/gamedev.md`, `cli`는 `claude`입니다.
- `variables`: 빈 객체입니다.
- `folders`: 빈 목록입니다. 그룹 자체는 프로젝트에 파일을 쓰지 않으며, 스킬은 요청이 이름 붙인 파일만 씁니다.
- `rules`: 빈 목록입니다.

`agents` 외의 데이터 멤버는 `maker/gamedev.js`를 이름으로 든 오류로 거부합니다. 메이커 폴더의 `.claude/agents/` 밖 경로나 `..` 세그먼트가 있는 경로는 `agents[0].path` 같은 필드 이름을 든 오류로 거부합니다.

## 스킬 로드

에이전트 플러그인은 메이커 폴더의 `--add-dir`을 넘기므로, Claude Code는 메이커 폴더의 `.claude/skills/`를 프로젝트 스킬로 읽습니다. 스킬 이름은 폴더의 기본 이름이므로 세션은 `router`, `godot-2d-movement` 등 `release/skills.txt`의 이름을 그대로 나열합니다. 그룹에는 플러그인 네임스페이스가 없으며, 메이커 폴더 없이 시작한 프로젝트에는 영향이 없습니다.
