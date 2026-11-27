# 원본과 라이선스

[English](sources.md)

이 플러그인은 `gamedev-skills/awesome-gamedev-agent-skills` 상류 저장소 하나의 스킬을 담습니다. 상류 저장소는 `release/upstream.json`에 릴리스 태그 `v2.0.0`, codeload 주소와 원본 릴리스 파일의 sha256으로 고정되어 있습니다. 릴리스 파일은 Apache License 2.0이며, 라이선스 본문은 `LICENSE`, 저작자 표시는 `NOTICE`입니다. 릴리스 빌드는 두 파일을 메이커 폴더에 `plugin/LICENSE`, `plugin/NOTICE`로 복사합니다.

## 담는 것

- `skills/<category>/<skill>/` 아래에서 `SKILL.md`를 가진 모든 폴더와 `router/` 폴더. 각 폴더는 `references/`, `scripts/`, `assets/`, `agents/` 하위 폴더를 포함해 바이트 단위로 `plugin/.claude/skills/<skill>/`에 복사됩니다. 스킬 본문이 이 경로를 가리키므로 경로가 바뀌지 않습니다.
- 담는 스킬의 목록은 `release/skills.txt`입니다. 릴리스 빌드는 스킬 집합이 이 목록과 다른 원본을 거부합니다.
- 상류 저장소가 다른 저장소를 가리키는 링크는 담지 않습니다. 스킬 본문은 상류 저장소 안에 있으므로 두 번째 원본을 가리키는 링크가 없습니다.

## 이 저장소에서 작성하는 것

- `agents/<soul>.md`, 그룹의 혼 일곱입니다([혼](../group.ko.md)). 상류 저장소는 Claude Code 에이전트를 정의하지 않습니다. 각 스킬의 `agents/openai.yaml`은 Codex 인터페이스 메타데이터이므로 바꾸지 않고 함께 담습니다. 각 혼은 frontmatter `skills`로 라우터와 자기 작업의 스킬을 미리 싣습니다. 혼 파일은 상류에서 복사하지 않은 이 플러그인의 유일한 텍스트입니다.

## 검증

릴리스 빌드는 추출한 폴더에서 릴리스 파일의 상류 검증기 `scripts/validate-skills.py`를 `python3 -I -B`로 실행하며, 무엇이든 쓰기 전에 실행합니다. 검증기는 스킬 frontmatter, 라우팅 표, marketplace 묶음, 릴리스 파일의 로컬 링크를 검사합니다. 검증기가 실패하면 빌드를 거부하며 검증기의 출력이 오류에 포함됩니다. 테스트 픽스처는 그 검증기를 복사하여 거부 경로가 실제 검사를 거치게 합니다. 복사한 파일 `test/fixtures/upstream-release/gamedev-fixture/scripts/validate-skills.py`는 고정된 태그의 상류 `scripts/validate-skills.py`를 바꾸지 않은 것이며, 상류 라이선스(Apache-2.0, `LICENSE`)를 따릅니다.

## 규칙

상류 파일을 포크하지 않습니다. 릴리스 빌드는 각 파일을 그대로 복사합니다. 상류 파일을 바꾸려면 새 고정값과 이유를 적은 체크리스트 항목이 필요합니다. 다른 플러그인이나 프로젝트의 스킬과 충돌하는 스킬은 이름을 바꾸지 않고, 체크리스트 항목과 함께 목록에서 제외합니다.

## 제외한 것

- 상류 저장소의 `evals/`, `tests/`, `scripts/`, `.github/` 폴더. 상류 카탈로그를 검사하는 파일이며 스킬이 아닙니다.
- 상류 `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/` 파일. 상류 프로젝트를 설명합니다.
- 상류 README의 스폰서 배너. 어떤 스킬에도 속하지 않습니다.
