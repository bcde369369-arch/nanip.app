# 두 컴퓨터에서 난입 개발하기

노트북 최초 설정은 Git을 설치하고 GitHub에 로그인한 뒤 원하는 상위 폴더에서 실행한다. 기존 27.난입 폴더가 있다면 먼저 저장소와 로컬 변경을 확인한다.

    git clone -b develop https://github.com/bcde369369-arch/nanip.app.git 27.난입
    cd 27.난입

두 PC에서 각자 27.난입을 연다. 한 기기에서 작업을 마치고 푸시한 뒤 다른 기기에서 시작한다. 아래 명령은 저장소 루트 기준이다.

1. 시작할 때 git status -sb로 미저장 변경을 확인한다. 깨끗하면 git switch develop 후 git pull --ff-only origin develop을 실행한다. 분기되면 강제 덮어쓰기 없이 변경을 비교한다.
2. AGENTS.md, docs/HANDOVER.md, docs/NEXT_TASK.md를 읽는다. 종료 전 다음 작업과 진행 기록을 갱신하고 Node 24에서 node --test --test-isolation=none tests/*.test.mjs를 실행한다.
3. git add로 변경한 파일만 지정한다. git diff --cached 검토 후 git commit -m "변경 요약" 및 git push origin develop을 실행한다. 다른 기기에 로컬 세이브, 로그인, API 키와 대화는 전달되지 않는다.
4. 한 단계가 끝나고 테스트가 모두 통과하면 git push origin HEAD:develop HEAD:main으로 바로 운영에 배포한다. 미완성이거나 테스트가 실패하면 develop에만 푸시한다. 자세한 규칙은 AGENTS.md 4장을 따른다. develop도 호스팅 설정에 따라 미리보기 배포가 생길 수 있다.

## 2026-12-25

v7.2.0에서 시작했다. 인물·세력 초상화 기본 모델과 대체 경로 테스트를 추가했다. 기존 게임 수치와 저장 형식은 유지했다. 서버 키나 사용자 원고는 저장소에 넣지 않는다.

## 현재 작업

토큰이 끊겨도 이어갈 수 있도록 단계마다 갱신한다. 규칙은 AGENTS.md 4장을 따른다.

- 도구: Claude
- 목표: AI 턴 결과의 골드·XP·체력·신뢰도·아이템·선택지 검증 (NEXT_TASK 2번)
- 끝낸 단계: 재현. goldDelta "30"이면 120골드가 12030, "abc"면 NaN, 신뢰도 "5"면 30이 100이 된다.
- 다음 한 단계: js/core/outcomeValidator.js를 만들고 js/app.js handleAction의 AI 경로에 연결한 뒤 테스트를 추가한다.
- 고치는 파일: js/core/outcomeValidator.js, js/core/turnPipeline.js, js/engine.js, js/app.js, index.html, sw.js, tests/outcomeValidator.test.mjs, docs
- 테스트 상태: 47 / 47 통과

## 인계 기록

순서와 규칙은 AGENTS.md 4장을 따른다. 최신 기록을 맨 위에 추가한다.

양식:

    ### 날짜 · 보낸 도구 → 받는 도구
    - 브랜치:
    - 끝낸 일:
    - 남은 일:
    - 테스트: 통과 수 / 전체 수, 실패 내용
    - 주의할 점:

### 2026-12-25 · Claude → 다음 도구
- 브랜치: develop (de39d7a에서 시작)
- 끝낸 일: 도구가 예고 없이 멈춰도 이어받는 규칙, 현재 작업 칸, 인계 양식을 추가했다. 앱 코드는 바꾸지 않았다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 47 / 47 통과
- 주의할 점: 실제 AI 호출과 라이브 사이트는 확인하지 않았다.
