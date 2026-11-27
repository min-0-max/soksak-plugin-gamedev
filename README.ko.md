# gamedev 플러그인

[English](README.md)

gamedev 플러그인은 [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)의 게임 개발 스킬을 `agents` 플러그인의 gamedev 메이커 그룹으로 제공합니다. 플러그인 형식은 코어 명세(`docs/spec/plugins.md`)에 정의되어 있습니다.

```sh
make install                                # 복제 후 한 번: 고정된 의존성
make test                                   # 고정된 원본으로 plugin/과 maker/를 만든 뒤 테스트를 실행 (PATH에 claude CLI 필요)
make check                                  # 고정된 kit 릴리스의 문서와 명령 검사
make pack OUT=<folder>                      # 플러그인 릴리스
```

그룹은 스킬 80개(게임 개발 스킬 79개와 라우터)와 에이전트 하나를 담습니다. 원본, 라이선스, 변경 규칙은 [docs/spec/sources.ko.md](docs/spec/sources.ko.md)에 있습니다. 그룹 계약은 [docs/group.ko.md](docs/group.ko.md), 체크리스트는 [docs/features.ko.md](docs/features.ko.md)에 있습니다.
