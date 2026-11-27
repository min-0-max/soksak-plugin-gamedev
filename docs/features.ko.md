# 기능

[English](features.md)

이 저장소의 체크리스트입니다. 상태는 `[ ]` 대기, `[~]` 진행, `[o]` 완료, `[!]` 보류, `[-]` 종료입니다. 각 항목은 입력, 동작, 기대 결과를 적으며, 완료 항목의 결과에는 Red와 Green 근거를 적습니다.

- [o] G1 — P0: 저장소는 원본을 커밋과 sha256으로 고정하고 라이선스와 고지를 담습니다. 입력: `release/upstream.json`, `LICENSE`, `NOTICE`. 동작: 고정값은 `gamedev-skills/awesome-gamedev-agent-skills`의 커밋과 릴리스 파일를 가리키며, 라이선스 파일은 상류 파일입니다. 기대: sha256이 고정값과 다른 릴리스 파일를 빌드가 거부하며, 메이커 폴더에 `LICENSE`와 `NOTICE`가 있습니다. 결과: `release/upstream.json`의 고정된 릴리스 파일이 빌드를 통과하며, `a release file whose sha256 differs from the pin is refused before anything is extracted` 테스트가 통과합니다. 빌드 테스트는 빌드가 없을 때 Red였고, 있을 때 10개 중 10개가 통과합니다.
- [o] G2 — P0: 릴리스 빌드는 `release/skills.txt`의 스킬을 정확히 `plugin/.claude/skills/`에 담으며, 각 파일은 바이트 단위로 같습니다. 입력: 고정된 릴리스 파일 또는 테스트의 상류 레이아웃 픽스처. 동작: 빌드가 스킬 폴더를 파일과 함께 복사하고 그룹 모듈을 씁니다. 기대: 담긴 집합이 목록과 같고, 각 파일이 원본과 같으며, 스킬 집합이 다른 원본은 쓰기 전에 거부됩니다. 결과: Red 실행에서 빌드 테스트 10개가 `scripts/build-release.mjs`의 `ERR_MODULE_NOT_FOUND`로 실패했습니다. 빌드가 생긴 뒤 10개 중 10개가 통과했고, 고정된 빌드는 스킬 80개와 그룹 모듈을 썼습니다.
- [o] G3 — P0: `maker/gamedev.js`의 그룹 객체는 agents.makers 그룹 계약을 따릅니다. 입력: 그룹 모듈의 데이터. 동작: `groupFrom`이 그룹 객체를 만들고, `agents` 외의 데이터 멤버, `.claude/agents/` 밖의 에이전트 경로, 문자열이 아닌 모델을 거부합니다. 기대: 객체는 [그룹](group.ko.md)의 값으로 `id`, `name`, `plugin`, `clis`, `agents`, `variables`, `folders`, `rules`를 가집니다. 결과: Red 실행에서 `src/group.js`의 `ERR_MODULE_NOT_FOUND`로 실패했고, 모듈이 생긴 뒤 그룹 테스트 9개 중 9개가 통과합니다.
- [ ] G4 — P0: `plugin.json`은 `@soksak/plugin-api`의 `validateManifest`를 통과하며, `package.json`은 릴리스 파일만 나열합니다. 입력: `plugin.json`과 `package.json`. 기대: 매니페스트가 코어 검증을 통과하고, 릴리스는 `plugin.json`, `maker`, `plugin`을 나열합니다.
- [ ] G5 — P0: 담긴 스킬은 모두 로드할 수 있습니다. `SKILL.md`의 frontmatter `name`이 폴더 이름과 같고, `description`은 1자 이상 1024자 이하이며 꺾쇠 괄호가 없습니다. 입력: `plugin/.claude/skills/`의 담긴 스킬. 기대: 80개(스킬 79개와 라우터)가 모두 통과하며, 에이전트 파일이 라우터 스킬을 이름으로 가리킵니다.
- [ ] G6 — P0: 에이전트 플러그인이 메이커 그룹을 시작하는 방식으로 시작한 세션은 스킬을 기본 이름으로 나열하고, 자기 폴더 밖에 아무것도 쓰지 않습니다. 입력: 메이커 폴더의 `--plugin-dir`과 `--add-dir`을 주고, 임시 폴더의 일회용 `HOME`과 `CLAUDE_CONFIG_DIR`, 일회용 프로젝트 폴더로 실행한 `claude`. 기대: 세션 init이 `release/skills.txt`의 모든 스킬을 기본 이름으로 나열하고, 메이커 폴더는 실행 전후 바이트가 같으며, 프로젝트 폴더에 새 파일이 없습니다.
- [ ] G7 — P1: `make pack`은 코어 플러그인 명세의 릴리스 검사를 통과하는 릴리스를 씁니다. 입력: 빌드된 메이커 폴더. 기대: 릴리스는 `plugin.json`, `maker/`, `plugin/`을 담으며 `validateReleaseFiles`가 파일 목록을 받아들입니다.
