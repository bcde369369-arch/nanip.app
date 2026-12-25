# 난입 개발 인수인계 · 2026-12-25

## 다시 시작할 위치

이 문서는 GitHub bcde369369-arch/nanip.app의 main, 49d0fe6(v7.2.0) 기준이다. Codex에서는 이 문서의 상위 저장소를 편집한다. 데스크톱에서는 바탕화면의 27.난입을 사용한다. 노트북에서는 같은 저장소의 develop을 사용한다. 최신 진행 상황은 WORK_LOG.md와 NEXT_TASK.md를 참조한다. 두 폴더의 변경은 자동으로 동기화되지 않는다. 작업 전 git status -sb와 git fetch origin으로 양쪽 진행 상황을 확인한다. 로컬 수정이 없을 때만 필요한 브랜치에서 git pull --ff-only로 갱신한다.

먼저 AGENTS.md를 읽는다. 기획은 PROJECT_VISION.md, 최근 변경은 CHANGELOG.md와 실제 코드에서 확인한다. README의 v0.3과 DEVELOPMENT_STATUS.md의 v0.9.0 표기는 과거 기록이다. 현재 index.html은 app.js v7.2.0을 불러오며 sw.js 캐시는 v98이다. 실제 운영 배포 버전은 별도 확인이 필요하다.

## 제품과 최근 작업

독자가 소설의 인물로 들어가 원작의 운명을 바꾸는 TRPG다. 선택의 결과가 이후 사건과 NPC의 기억에 남아야 한다. AI는 장면과 대사를 쓰고 게임 규칙이 판정과 수치를 결정한다. 원작 설정과 각 플레이어의 캠페인을 분리한다.

- v7.0.0에서 중국 귀신을 추가해 도감이 2,332종이 됐다.
- v7.1.0에서 경지 분포와 내공·서클 환산을 조정했다.
- v7.2.0에서 기초 전투력에 경지의 질, 체질·혈통, 장비, 컨디션을 반영하고 도감 내 순위와 라이벌을 연결했다. 다음 기능은 아직 확정되지 않았다.

## 코드와 데이터 흐름

| 기능 | 시작 지점 | 확인할 동작 |
|---|---|---|
| 화면과 조작 | index.html, styles.css, js/app.js의 handleAction | 행동 검증, 턴 ID 생성, D20, 연출, 화면 갱신 |
| 이야기 생성 | js/ai.js의 requestAITurn, functions/api/turn.js | 최근 대화 6개를 포함해 생성 요청. 실패하면 runDemoTurn으로 전환 |
| 판정과 저장 | js/core/gameBrain.js, js/engine.js의 applyTurnResult, js/core/turnPipeline.js의 executeTurnCommit | 동일 turnId 중복 차단, 상태 반영, 로컬 저장 |
| 세계와 인물 | js/worlds.js, js/core 아래 worldBrain, characterBrain, memoryBrain, livingWorld10k, destinyEngine | 지역, NPC, 기억, 소문, 엔딩 |
| 독서와 집필 | js/studio.js, js/core 아래 novelImporter, storyDna, storyBible, readerStorage, serialStorage | 원고 읽기, 설정 추출, 연재 초안과 독서 데이터 보관 |
| 전투력과 도감 | js/core/powerScale.js, bestiaryCatalog.js 및 개별 도감 모듈 | 경지 환산, 순위, 라이벌, 전투 시뮬레이션 |
| 온라인 기능 | js/cloud.js, firestore.rules, functions/api 아래 admin.js와 image.js | Google 로그인, 캠페인 동기화, 세계 공개, 관리자 및 이미지 기능 |

캠페인은 localStorage의 nanip_save_v3_ + 세계 ID에 저장한다. 독서 데이터와 연재 초안에는 IndexedDB를 사용한다. 로그인 시 Firestore campaigns에 사용자와 세계별로 stateJson을 저장한다. Git 복제에는 브라우저 저장 데이터가 포함되지 않는다. 로컬 주소와 nanip.app의 저장 공간도 다르므로 로컬에서 세이브가 보이지 않아도 원본을 초기화하지 않는다.

## 검증 결과와 재현

저장소 루트에서 Node.js v24.15.0으로 실행했다.

    node --test --test-isolation=none tests/coreEngine.test.mjs

40건 통과, 실패 및 건너뜀 0건. 100턴 일관성, 동일 턴 중복 보상 방지, 1만 NPC 시뮬레이션, 도감 2,332종, 전투력 역전과 라이벌 검사를 포함한다. Git 추적 JS 및 MJS 54개 파일도 node --check를 통과했다. 이 결과는 브라우저와 운영 서비스의 통합 검증을 대신하지 않는다.

## 이어서 할 일과 완료 기준

1. **AI 수치 반영 수정: 2026-12-25 완료 (js/core/outcomeValidator.js).** 아래는 당시 기록이다. js/ai.js의 프롬프트는 골드 0~50을 요청한다. requestAITurn은 JSON 파싱 후 결과를 반환하고 js/engine.js가 이를 outcome으로 전달한다. 로컬에서 네오강호 첫 클래스의 generateOfflineOutcome 결과를 복사해 goldDelta를 51로 바꾸고 executeTurnCommit에 전달하니 51골드가 증가했다. 실제 AI 호출 없이 재현했다. AI 서사와 엔진 보상을 분리하고 수치, 아이템, NPC 신뢰도 입력을 검증한다. 범위 초과, 문자열, 누락, 중복 턴에도 잘못된 보상이 없고 오프라인 보상이 유지되는지 테스트한다.
2. **저장 실패 안내: 2026-12-25 완료 (js/core/cloudSync.js), 실제 계정 두 기기 확인은 남음.** 아래는 당시 기록이다. handleAction에서 syncCampaignToCloud 실패를 빈 catch로 처리한다. 로컬 저장 성공과 클라우드 실패를 구분하고, 연결 복구 후 재시도해도 오래된 상태가 최신 턴을 덮어쓰지 않는지 두 기기에서 검증한다.
3. **화면과 운영 연동을 확인한다.** 별도 테스트 프로필에서 새 캠페인 → 자유 행동 → 새로고침 → 턴 복원 → 도감과 라이벌 표시를 확인한다. 테스트 계정에서만 로그인과 동기화를 검사한다. 안티그래비티의 12월 24일 v5.0.0 QA 기록에는 관리자 인증 단계에서 엔진 목록 확인이 중단된 이력이 있다. 현재 버전에서 재확인한다. 과거 대화 전체나 미공개 기획은 복원하지 못했다.
4. **배포 전 확인한다.** Cloudflare Pages의 배포 브랜치, 실제 서비스 버전, Firebase 설정, 관리자 및 선택한 AI 제공자 환경변수 설정 여부를 확인한다. 키 값은 문서나 Git에 남기지 않는다. 코드 변경 시 캐시 갱신 및 기존 저장 호환성을 확인하고 마일스톤마다 DEVELOPMENT_STATUS.md와 CHANGELOG.md를 함께 갱신한다.

인수인계 시점에는 앱 수정, 운영 계정 접근, 외부 API 호출을 통한 생성, 커밋, 푸시, 배포를 진행하지 않았다.
