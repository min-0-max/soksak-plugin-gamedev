# gamedev 그룹

[English](group.md)

gamedev 그룹은 이 플러그인이 `agents` 플러그인의 확장점 `agents.makers`에 기여하는 메이커 그룹입니다([메이커 그룹](https://github.com/min-0-max/soksak-plugin-agents/blob/main/docs/spec/makers.md)). 그룹은 [원본과 라이선스](spec/sources.ko.md)의 게임 개발 스킬을 실행합니다.

## 메이커 폴더

릴리스 빌드는 메이커 폴더 `plugin/`을 씁니다. 그룹의 세션은 `--plugin-dir`과 `--add-dir`로 이 폴더를 읽으므로 스킬이 자기 이름(`godot-2d-movement`, `router`)으로 로드되며, 프로젝트에는 스킬 사본이 생기지 않습니다. 빌드는 `scripts/build-release.mjs`(`make build`)이며, `release/upstream.json`의 고정값을 읽고 sha256이 다른 원본 릴리스 파일를 거부합니다. 빌드는 다음을 씁니다.

- `plugin/.claude/skills/<skill>/`: `release/skills.txt`의 스킬마다 한 폴더이며, 담긴 모든 파일을 그대로 복사합니다.
- `plugin/.claude/agents/gamedev/<soul>.md`: `agents/<soul>.md`의 혼 정의입니다.
- `plugin/.claude-plugin/plugin.json`: `--plugin-dir`이 읽는 매니페스트, 그리고 `plugin/LICENSE`, `plugin/NOTICE`.
- `maker/gamedev.js`: `plugin.json`이 기여하는 그룹 모듈입니다. 소스 `src/group.js`에 그룹 데이터를 붙인 파일 하나이며 import가 없습니다. 코어는 제공 페이지에 기여 모듈 파일 하나만 허용하기 때문입니다.

플러그인 폴더에는 훅, 바이너리, 설정 파일이 없습니다. 그룹은 시작할 때 어떤 프로그램도 실행하지 않습니다.

## 그룹 객체

`maker/gamedev.js`는 `group()`을 내보내며, 다음 값을 반환합니다.

- `id`와 `name`: `gamedev`.
- `plugin`: `plugin`, 이 플러그인의 설치 폴더 기준 메이커 폴더입니다.
- `clis`: `claude`만 해당합니다. 스킬 파일이 Claude Code 스킬 구조를 사용하기 때문입니다.
- `agents`: [혼](#혼)의 혼 일곱을 표의 순서로 담습니다. 각 혼의 `path`는 `.claude/agents/gamedev/<soul>.md`, `cli`는 `claude`입니다. 첫 혼 `game-director`가 새 group의 leader입니다.
- `variables`: `{"GAMEDEV_PLUGIN": "{plugin}"}`. 메이커 폴더의 절대 경로이며, 혼은 이 값으로 메이커 폴더의 skill 파일을 가리킵니다.
- `folders`: `[".gamedev/"]`. 혼의 설계 노트, 계획, 인계 문서를 두는 폴더입니다. 요청이 지정한 게임 파일은 세션이 하는 작업이며, 요청이 지정한 위치에 씁니다.
- `rules`: `Write the design notes, plans and handoffs of the gamedev souls only under .gamedev/.`와 `Start each game-development task with the router skill and load the skills it chooses by their names.`

`agents` 외의 데이터 멤버는 `maker/gamedev.js`를 이름으로 든 오류로 거부합니다. 메이커 폴더의 `.claude/agents/` 밖 경로나 `..` 세그먼트가 있는 경로는 `agents[0].path` 같은 필드 이름을 든 오류로 거부합니다.

## 스킬 로드

에이전트 플러그인은 메이커 폴더의 `--add-dir`을 넘기므로, Claude Code는 메이커 폴더의 `.claude/skills/`를 프로젝트 스킬로 읽습니다. 스킬 이름은 폴더의 기본 이름이므로 세션은 `router`, `godot-2d-movement` 등 `release/skills.txt`의 이름을 그대로 나열합니다. 그룹에는 플러그인 네임스페이스가 없으며, 메이커 폴더 없이 시작한 프로젝트에는 영향이 없습니다. 라우터는 스킬을 상류 경로 `skills/<category>/<name>/`로 가리키며, 이 경로는 상류 구조를 가리킬 뿐이고 세션은 스킬을 기본 이름으로 로드합니다. `test/router.test.mjs`는 라우터가 가리키는 모든 스킬 이름이 담긴 스킬이거나, 라우터가 이 플러그인에서 로드하지 않는다고 밝힌 외부 이름인지 확인합니다.

## 혼

upstream release에는 skill만 있고 agent가 없으므로, 이 플러그인이 혼을 `agents/<soul>.md`에 씁니다. 각 혼은 frontmatter `skills`에 세션이 미리 불러오는 skill을 적습니다. router와 자기 일의 skill입니다. engine skill은 미리 불러오지 않습니다. router가 프로젝트 파일로 engine 하나를 고르면, 세션이 그 skill을 이름으로 불러옵니다.

| 혼 | 일 | 미리 불러오는 skill |
|---|---|---|
| `game-director` | 설계 문서, 범위, 제외 목록, 혼 사이의 작업 분배 | `router`, `game-docs`, `prototype-fast`, `game-jam`, 장르 skill |
| `gameplay-programmer` | 게임의 engine 코드 | `router`, `input-systems`, `physics-tuning`, `game-ai`, `save-systems`, `camera-systems`, `procedural-gen` |
| `level-designer` | 레벨과 그 수치, 진입 조건, 진행 속도 | `router`, `level-design`, `procedural-gen`, 장르 skill |
| `technical-artist` | 아트 자원, shader, 타격과 움직임의 손맛 | `router`, `create-game-assets`, `shader-programming`, `game-feel` |
| `ui-designer` | HUD, 메뉴, 입력 focus | `router`, `game-ui-ux`, `input-systems` |
| `audio-designer` | bus, 음악, 효과음 | `router`, `audio-design` |
| `release-engineer` | build와 그 크기와 속도, store 업로드 | `router`, `performance-optimization`, `steam-publish`, `itch-publish` |

장르 skill은 `platformer`, `roguelike`, `rpg`, `fps-shooter`, `tower-defense`, `card-game`, `visual-novel`, `survival-crafting`, `puzzle`입니다. `skills` 목록에 옮겨 온 skill이 아닌 이름이 있으면 build는 그 파일과 이름을 적어 거부합니다.
