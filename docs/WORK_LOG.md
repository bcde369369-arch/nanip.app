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
- 목표: 서재의 집필 기능을 모두 시나리오 편집에서 쓰기 (사용자가 하나도 빼지 말라고 정함)
- 끝낸 단계: 설계
- 다음 한 단계: js/core/scenarioChapters.js → app.js의 시나리오 모드(studioScenario) → 편집기 버튼 → 테스트
- 고치는 파일: 위 파일과 js/core/scenario.js, js/core/serialStorage.js, js/ai.js, js/scenarioEditor.js, index.html, tests/
- 설계: 서재 화면(#studioModal)을 그대로 쓴다. 시나리오의 글 하나를 서재의 ‘화’ 하나로 바꿔 넣고, 저장할 때 시나리오 수정본에 되돌려 쓴다. 서재에서 쓰던 소설 원고와는 저장 위치를 나눈다. AI는 글만 바꾸고 난이도와 점수는 바꾸지 않는다.
- 테스트 상태: 121 / 121 통과

## 인계 기록

순서와 규칙은 AGENTS.md 4장을 따른다. 최신 기록을 맨 위에 추가한다.

양식:

    ### 날짜 · 보낸 도구 → 받는 도구
    - 브랜치:
    - 끝낸 일:
    - 남은 일:
    - 테스트: 통과 수 / 전체 수, 실패 내용
    - 주의할 점:

### 2026-12-25 · Claude → 다음 도구 (결말 엔진 고도화)
- 브랜치: develop, main
- 끝낸 일: 두 인물의 앞날이 함께 맞을 때 나오는 ‘이어지는 뒷이야기’(story.links) 9개, 결말까지 가는 길(findRoute), 확률 맞춤(js/core/endingTuner.js). ‘집으로 가는 길’에 필요한 유대와 안정은 story.trueEnding으로 옮겨 편집기에서 바꾼다.
- 남은 일: 기본 이야기의 ‘집으로 가는 길’은 여전히 1% 미만이다. 바꿀지는 사용자가 정한다. 실제 사이트에서 올리기는 확인하지 않았다.
- 테스트: 121 / 121 통과. 편집기에서 길 보기, 방법 찾기, 적용, 이어지는 글 추가, 올리기를 모의 Firebase로 확인했다.
- 주의할 점: 이어지는 뒷이야기는 결말 번호에 들어가지 않는다. 가는 길은 모든 장면에서 성공하는 경우만 찾는다. 확률 맞춤의 값은 가상 플레이 600판으로 잰 추정치다.

### 2026-12-25 · Claude → 다음 도구 (결말 엔진 2단계)
- 브랜치: develop, main
- 끝낸 일: 편집기의 ‘추가 결말’에서 큰 결말을 12개까지 더 만들고 조건을 정한다. story.extraEndings를 위에서부터 확인해 처음 맞는 결말을 쓰고, 없으면 기본 9개다. 결말 점검, 도감, 결말 번호, AI 지시문도 추가 결말을 함께 다룬다.
- 남은 일: 관리자 계정으로 실제 사이트에서 올리기를 확인하지 않았다.
- 테스트: 112 / 112 통과. 관리자 화면에서 결말을 만들고 조건에 맞춰 미리 플레이하고 올리는 과정을 모의 Firebase로 확인했다.
- 주의할 점: 결말 목록이 필요하면 story.endings가 아니라 allEndings(world)를 쓴다. 추가 결말의 번호(no)는 바꾸거나 다시 쓰지 않는다. endingSerial이 마지막 번호를 기억한다.

### 2026-12-25 · Claude → 다음 도구 (결말 엔진 1단계)
- 브랜치: develop, main
- 끝낸 일: 시나리오 편집기에 ‘결말 엔진’을 추가했다. js/core/endingEngine.js가 연결 제안(suggestFates), 가능한 조합 수(findReachable), 가상 플레이(simulatePlays), 조언(adviseScenario)을 맡고, js/endingWorker.js가 화면과 따로 실행한다.
- 남은 일: 2단계로 큰 결말을 새로 추가하고 조건을 정하는 기능을 만든다.
- 테스트: 105 / 105 통과. 조합 수는 모든 게임을 하나씩 따라가는 느린 계산과 같은지 확인한다. 관리자 화면에서 제안 적용과 다시 계산하기를 확인했다.
- 주의할 점: 조합 수는 실패까지 넣어 기본 이야기가 54,717개다. 앞 기록의 42,098개는 성공만 센 값이다. 장면이 약 14개를 넘으면 정확한 수 대신 ‘최소’ 값을 보여 준다. 모듈 버전을 올릴 때 endingWorker.js의 import와 scenarioEditor.js의 Worker 주소도 함께 올린다.

### 2026-12-25 · Claude → 다음 도구 (조합형 결말)
- 브랜치: develop, main
- 끝낸 일: 큰 결말 9개에 조연 7명의 앞날(3가지)과 서울의 모습(3가지)을 조합한다. 번호는 1~59,049이고, 기본 이야기에서 실제로 도달하는 조합은 42,098개 이상이다(계산으로 확인). 결말 화면에 원인이 된 선택을 보여 주고, js/storyCollection.js가 결말 도감을 맡는다. 편집기에서 뒷이야기와 선택지의 영향을 고칠 수 있다.
- 남은 일: 결말 도감은 브라우저에만 저장한다. 클라우드 저장은 만들지 않았다.
- 테스트: 98 / 98 통과. PC와 휴대폰 화면에서 끝까지 플레이, 도감, 편집기 수정과 올리기(모의 Firebase)를 확인했다. 실제 AI로 결말까지 플레이하지는 않았다.
- 주의할 점: 선택지의 fate는 성공했을 때만 적용하고 나중 선택이 덮는다. fates가 없는 예전 시나리오는 addMissingFates가 채운다. 결말 번호는 endings와 npcs의 순서로 계산하므로, 순서를 바꾸면 이미 모은 번호의 뜻이 달라진다.

### 2026-12-25 · Claude → 다음 도구 (시나리오 저장을 Firebase로)
- 브랜치: develop, main
- 끝낸 일: 시나리오 저장을 Cloudflare KV에서 Firestore로 바꿨다. functions/api/scenario.js는 지웠다. 권한은 firestore.rules가 admins/{uid} 문서로 확인하고, 통신은 js/cloud.js, 불러오기는 js/scenarioStore.js가 맡는다.
- 남은 일: 사용자가 Firebase 콘솔에 규칙을 추가하고 관리자 계정을 등록해야 올리기가 된다. 순서는 docs/SCENARIO_EDITOR.md에 있다.
- 테스트: 90 / 90 통과. Firestore 에뮬레이터에서 규칙과 실제 SDK를, 모의 Firebase로 편집 화면을 확인했다. 실제 프로젝트에 올리기는 확인하지 않았다.
- 주의할 점: 실제 프로젝트의 규칙에는 저장소에 없는 내용이 있을 수 있다. firestore.rules 전체를 덮어쓰지 말고 필요한 부분만 추가한다. 플랫폼으로 넓힐 때 다른 작가의 작품은 publishedWorlds에 저장한다.

### 2026-12-25 · Claude → 다음 도구 (시나리오 편집기)
- 브랜치: develop, main
- 끝낸 일: 관리자 페이지에 도시괴전기 시나리오 편집기를 만들었다. 검사는 js/core/scenario.js, 화면은 js/scenarioEditor.js에 있다. 로비 제목은 ‘출판된 세계관’이다.
- 남은 일: 저장 방식은 바로 위 기록에서 Firebase로 바뀌었다.
- 테스트: 91 / 91 통과. wrangler 로컬 서버와 로컬 KV로 수정, 미리 플레이, 올리기, 방문자 반영을 확인했다. 실제 KV로는 확인하지 않았다.
- 주의할 점: 올린 시나리오가 있으면 코드의 기본 이야기보다 먼저 쓰이므로, 코드의 이야기 글을 고쳐도 사이트에 보이지 않는다.

### 2026-12-25 · Claude → 다음 도구 (로비 정리)
- 브랜치: develop, main
- 끝낸 일: 로비 작품 목록을 ‘출판된 나의 세계관’ 하나로 합치고 도시괴전기를 첫 작품으로 넣었다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 83 / 83 통과. PC와 폰 크기 화면에서 확인했다.

### 2026-12-25 · Claude → 다음 도구 (도시괴전기)
- 브랜치: develop, main
- 끝낸 일: 공식 세계관을 도시괴전기 하나로 바꿨다. 이야기 데이터는 js/core/urbanChronicle.js, 진행 규칙은 js/core/storyArc.js에 있다. 장면, 선택지, 네 갈래 점수, 결말은 엔진이 정하고 AI는 장면만 쓴다. world.story가 있는 세계관에서는 AI의 isEnding을 무시한다. 사용자 제작 세계관은 전과 같다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 83 / 83 통과. PC와 폰 크기 브라우저에서 시작부터 결말까지 진행했다. AI 응답은 모의 응답이다.
- 배포할 때: Cloudflare가 js 파일을 브라우저에 4시간 보관시킨다. js/core 파일을 바꾸면 그 파일을 불러오는 모든 import의 ?v= 번호도 올린다. Cloudflare의 success 표시 뒤에도 사이트 반영은 몇 분 늦을 수 있다.
- 주의할 점: 이전 4개 세계관의 저장 기록은 지우지 않았고 화면에서만 열 수 없다. 이전 세계관 데이터 중 2개는 엔진 테스트용으로 tests/fixtures/worlds.mjs에 있고, 나머지는 git 기록 54b23fe에 있다.

### 2026-12-25 · Claude → 다음 도구 (클라우드 보관함)
- 브랜치: develop, main
- 끝낸 일: 세계관마다 보관함 3칸을 추가했다. 문서 ID는 users/{uid}/campaigns/{worldId}~1~3이다. 기존 firestore.rules를 그대로 쓰므로 규칙 배포가 필요 없다. 게임은 _cloud.slot이 가리키는 칸에 계속 자동 저장한다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 72 / 72 통과. 모의 기기 두 대의 브라우저와 Firestore 에뮬레이터에서 확인했다.
- 주의할 점: 실제 Google 계정으로는 확인하지 않았다. _cloud.key는 비운 뒤 다시 쓴 칸을 구분하므로 지우지 않는다.

### 2026-12-25 · Claude → 다음 도구 (클라우드 저장)
- 브랜치: develop, main
- 끝낸 일: js/core/cloudSync.js가 저장, 재시도, 충돌 판단을 맡는다. js/cloud.js는 Firestore 통신만 한다. 저장마다 _saveId를 stateJson 안에 넣어 응답이 유실된 자기 저장을 알아본다. firestore.rules는 바꾸지 않았다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 68 / 68 통과. 모의 기기 두 대로 브라우저 확인, Firestore 에뮬레이터에서 실제 SDK와 규칙으로 확인했다.
- 주의할 점: 실제 Google 계정과 운영 DB로는 확인하지 않았다. 자동 저장은 턴이 끝날 때 실행되며 이동·휴식·구매만 한 변경은 다음 턴에 함께 저장된다.

### 2026-12-25 · Claude → 다음 도구 (AI 보상 검증)
- 브랜치: develop, main
- 끝낸 일: js/core/outcomeValidator.js를 추가했다. AI 턴 결과는 validateAIOutcome을 거친 뒤에만 executeTurnCommit에 전달한다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 58 / 58 통과. 로컬 브라우저에서 모의 AI 응답으로 한 턴을 진행했다.
- 주의할 점: 실제 AI 호출은 확인하지 않았다. AI가 보내는 수치 범위를 바꾸려면 js/ai.js 프롬프트와 AI_OUTCOME_LIMITS를 함께 고친다. AI의 isEnding: true는 어느 턴에서나 결말을 낼 수 있다. 사용자가 이대로 유지하기로 결정했으므로 바꾸지 않는다.

### 2026-12-25 · Claude → 다음 도구
- 브랜치: develop (de39d7a에서 시작)
- 끝낸 일: 도구가 예고 없이 멈춰도 이어받는 규칙, 현재 작업 칸, 인계 양식을 추가했다. 앱 코드는 바꾸지 않았다.
- 남은 일: docs/NEXT_TASK.md 참조.
- 테스트: 47 / 47 통과
- 주의할 점: 실제 AI 호출과 라이브 사이트는 확인하지 않았다.
