# 변경 기록

[English](CHANGELOG.md)

## Unreleased

- G30: main push와 pull request는 workflow를 시작하지 않는다. 사람이 `gh workflow run ci.yml -R min-0-max/soksak-plugin-gamedev --ref main`으로 검사를 실행하고, release는 `release.yml`을 통해 그 검사를 실행한다.
- G29: main push는 검사만 실행한다. 사람이 `gh workflow run release.yml -R min-0-max/soksak-plugin-gamedev --ref main`으로 release를 시작한다.
- G28: claude와 codex program을 시작하는 시험은 CI의 `make test`가 아니라 `make check-cli-sessions`에서 실행한다.
- G27: checkout에 `origin/main`이 없는 첫 push에서 pre-push hook이 모든 commit을 검사한다.
- G19: `@soksak/plugin-api`와 `@soksak/window-check`는 `maker` 필드를 가진 core v0.0.61에서 온다.
- G26: `engines.soksak` 범위는 `^0.0.61`이다. core `0.0.60`이 `plugin.json`의 `maker` member를 거부하고, `0.0.61`이 이를 읽는 첫 core release이기 때문이다.
- G24: window check의 install fixture가 registry build의 GitHub releases API를 kit github-stub으로 제공한다. import에는 kit 0.0.20이 필요하며, plugin pin은 release 때 0.0.20으로 올라간다.
- G22: `make check-app`은 검사 file을 work folder 아래의 일회용 HOME 폴더로 실행한다. 검사는 HOME이 사용자의 home 폴더이면 실행을 거부하기 때문이다.
- G22: `make check-app`은 SOK와 같은 bundle에 있는 mygo application을 SOKSAK_APP=mygo와 SOKSAK_BINARY_MYGO로 실행한다. window 검사는 이 변수가 이름 붙인 application을 열고, 변수가 없으면 실패하기 때문이다.
- G23: package.json의 repository 필드는 registry가 요구하는 https://github.com/min-0-max/soksak-plugin-gamedev 형식이다.

## 0.0.1

- G22: gamedev plugin에 group 나열의 window 검사(e2e)와, 검사 release를 일회용 설정 폴더에 설치하는 make 목표 check-app이 생겼다.
- G21: CI와 release workflow가 build-machine skip 줄을 가져서, build machine이 plugin에 없는 job을 건너뛴다.
- G20: manifest 테스트가 maker 필드를 선언하는 연결된 series plugin API에 대해 통과한다. 고정 버전 올림은 G19로 보류한다.
- F1250-6: `plugin.json`이 `maker`를 `soksak`으로 선언한다. 배포 조직의 publisher다.
- 저장소를 추가합니다. 고정된 상류 원본, 라이선스와 고지, 그룹 계약, 체크리스트(G1)를 포함합니다.
- 릴리스 빌드를 추가합니다. 고정된 스킬 80개를 바이트 단위로 메이커 폴더에 복사하고 그룹 모듈을 씁니다(G2, G3).
- 릴리스 파일 검사를 내보내는 코어 플러그인 API 태그 v0.0.60을 고정하고, 매니페스트와 담긴 스킬 각각을 검사합니다(G4, G5).
- 메이커 폴더로 시작한 세션의 격리 테스트와 릴리스의 패키지 테스트를 추가합니다(G6, G7).
- 이 저장소가 실행하지 않는 moai 복사본 CI 워크플로를 제거합니다(G8).
- 상류 저장소의 최신 릴리스 태그 v2.0.0을 고정합니다. main branch의 commit 고정을 대체합니다(G9).
- 단일 에이전트를 혼 일곱으로 바꿉니다. 각 혼은 라우터와 자기 작업의 스킬을 미리 싣고, 담기지 않은 스킬 이름이 있으면 빌드가 거부합니다(G10, 진행 중).
- 그룹 객체에 프로젝트 폴더 .gamedev/, 변수 GAMEDEV_PLUGIN, 규칙 두 줄을 추가하고(G11), 라우터가 가리키는 스킬 이름을 모두 검사합니다(G12).
- 빌드가 쓰기 전에 고정된 릴리스의 상류 검증기를 실행하며, 검증기 출력과 함께 빌드를 거부합니다(G13).
- macOS에서 Go 도구 체인 없이 검사를 실행하는 CI 워크플로와, 태그가 없을 때 package.json의 버전을 릴리스하는 릴리스 워크플로를 추가합니다(G16).
- 그룹의 skill listing을 기록합니다. 담긴 skill이 listing 예산을 넘으므로 각 혼이 skill을 미리 불러옵니다(G14, 진행 중).
- 워크플로 테스트가 시스템 ruby 대신 yaml 패키지 2.9.1로 워크플로를 읽습니다(G18).
- 일회용 폴더에서 혼 세션을 하나 실행하는 make check-session을 추가합니다. 사람이 만든 토큰이 없으면 시작하지 않습니다(G15, 진행 중).
