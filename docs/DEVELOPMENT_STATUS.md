# NANIP Development Status · 2026-12-25

코드 기준 v7.2.0 + Nano Banana 3 초상화 우선 적용. 테스트는 모의 API를 사용한다. 실제 생성은 NEXT_TASK.md 참조.

AI 턴 결과 검증(js/core/outcomeValidator.js) 적용. 클라우드 저장 재시도와 충돌 감지(js/core/cloudSync.js) 적용. 세계관별 클라우드 보관함 3칸 적용. 공식 세계관은 도시괴전기 하나이며 js/core/storyArc.js가 막, 갈래, 결말을 진행한다. 관리자 페이지의 시나리오 편집기로 이야기를 바꿀 수 있다. 결말은 조연의 앞날과 세상의 모습에 따라 조합되고 결말 도감에 모인다. 편집기의 결말 엔진이 조합 수와 확률을 계산한다. 편집기에서 조건이 있는 큰 결말을 추가할 수 있다. 결말 확률 맞춤, 결말까지 가는 길, 이어지는 뒷이야기가 있다. 시나리오 편집에서 서재의 집필 도구를 모두 쓴다. 서재와 출판은 지금 관리자에게만 보인다. 기술은 이야기 속에서 얻는다. 상대가 있는 행동은 능력치 대결로 판정한다. 앞에서 알아낸 약점이 다음 대결에 남고, 필살기 ‘운명의 세 문양’이 있다(js/core/fateReels.js). 아깝게 지면 대가를 치르고 이길 수 있고(js/core/closeCall.js), 큰 싸움 세 곳은 세 합 대결이다(js/core/duel.js). 공식 작품은 사용자의 새 도시괴전기이다. 삽화가 있는 프롤로그를 읽고(js/prologue.js, assets/prologue) 첫 주사위로 이능력을 얻은 뒤, 판마다 다른 모험(js/core/adventure.js)이 시작된다. AI가 장면과 선택지 문장을 쓰고 엔진이 뼈대와 결과를 정한다. 고정된 5막 14장면(js/core/sevenSouls.js)은 옛 저장과 시나리오 편집기에 쓴다. 영혼 일곱을 주사위로 만나 능력을 얻는 이능력 도감이 있다(js/core/soulBook.js, soulEngine.js, js/soulPanel.js). 소설을 끝까지 읽어 인물, 세력, 능력을 작품 도감에 담고, 다른 사람의 소설은 새로 바꾼 것만 글쓰기에 쓴다(js/core/workBook.js, js/workPanel.js). 페르소나와 작품 도감은 Google 계정으로 기기끼리 맞춘다(js/core/librarySync.js). 새 판은 프롤로그 뒤 지구 전체를 무대로 하는 열린 세상으로 이어진다(js/core/openWorld.js, earthAtlas.js, earthStory.js, js/earthPanel.js). 실제 AI로 여러 턴을 확인했다. 페르소나 창고(js/core/personaVault.js)에서 고른 인물, 세력, 능력을 소설과 게임에 불러온다. 페르소나 엔진(js/core/personaEngine.js)이 완성도, 관계, 비슷한 말, 어울리는 조합을 계산하고 게임에서 겪은 일을 인물에게 남긴다. 닮음 검사(js/core/likeness.js)가 바꾼 설정을 원작과 견준다. 문체 엔진(js/core/styleEngine.js)이 장면마다 쓰는 법을 뽑아 집필에 쓰고, 정한 금액 안에서 소설을 읽는다(js/core/budgetRead.js). 창고는 작품별 책장으로 열린다. 재벌의 암투에 끼어드는 일, 비밀, 원한은 js/core/intrigue.js가 정한다. 플레이어의 주식, 작은 회사, 재건과 파멸에 대는 돈은 js/core/venture.js가 정한다. 숨은 일곱 세력(마교, 혈교, 북해빙궁, 성전의 빛, 역성단, 오독교, 남만야수궁)의 흔적, 유혹, 근거지, 끝은 js/core/hiddenSects.js가 정하고 글은 sectStory.js에 있다. 숨은 세력 충돌(js/core/sectClash.js) 적용. 두 엔진의 돌려 보기(js/core/sectTrial.js) 적용. 세력의 주인(js/core/sectRule.js) 적용. 재벌이 되는 길(js/core/ownHouse.js) 적용. 남겨 둘 사람(js/core/sectKeeper.js) 적용. 내 세력 참전(js/core/sectMuster.js) 적용. 재벌 동맹(js/core/houseAlly.js) 적용. 세력 연합(js/core/sectLeague.js) 적용. 자동 테스트 837개 통과. 판정은 아직 브라우저에서 실행되며 서버 권위 판정은 구현하지 않았다. 작품 도감의 정리한 파일 불러오기(js/core/workFile.js) 적용. 다크호러 기본 문체와 어둠의 세기(js/core/houseStyle.js) 적용. 써 둔 장면의 다크호러 글(js/core/darkScenes.js) 적용. 현실 6시간에 하루가 가는 세계 시계(js/core/realClock.js)와 속보창(js/newsPanel.js, js/core/newsWire.js) 적용. 상태창의 익힌 것(js/core/learned.js, js/learnedPanel.js) 적용. 일곱 하인의 체력과 해제(js/core/servantBody.js, js/core/soulBinding.js) 적용. 영혼 흡수 레벨업(js/core/soulDrink.js) 적용. 사람마다 자기만의 세계이며 공동 세계와 알림은 구현하지 않았다.

## 개발 우선순위 제안
관리자 페이지의 로드맵 100에서 단계별 완료 조건과 참고 자료를 확인한다. 기존 기능을 확장하는 과제이며 제안 순서는 출시 약속이 아니다. 원격 자동 동기화는 지원하지 않는다.

## 2026-12-23 기록 (이하 과거 버전)

## 1. 현재 단계
- **Phase 0 (프로젝트 분석 및 아키텍처 설계)**: 완료
- **Phase 1 (Core Engine 5대 두뇌 + 5지역/10 NPC + 100턴 검증)**: 완료
- **Phase 2 (액티브 스킬/숙련도 + 전술 전투 + 동적 퀘스트/세력 평판 + Firebase 클라우드 동기화)**: 완료
- **Phase 5 프리뷰 (`📚 서재` 5단계 출판 스튜디오 + 표지 디자이너 + AI 집필 + D20 투척 애니메이션)**: **완료 및 라이브 배포 (`v0.9.0`)**
- **라이브 배포 상태**: `https://nanip.app` (Cloudflare Pages 자동 배포 + PWA v8)

## 2. 기능 구현 현황표 (Implemented vs Not Yet Implemented)

| 영역 | 기능 | 현재 상태 | 비고 |
| :--- | :--- | :---: | :--- |
| **인프라/PWA** | GitHub 연동, Cloudflare Pages (`nanip.app`), SSL, PWA 아이콘 & Service Worker | **완료** | 라이브 운영 중 (`sw.js` v5) |
| **UI/UX** | 미니멀 럭셔리 다크 골드 에디토리얼 UI, D20 히어로 아트워크, 캐릭터 생성 모달 | **완료 (MVP)** | Vanilla ESM + CSS |
| **Game Brain** | 통합 6대 능력치, 5대 기원 11클래스, D20 판정, 레벨/XP, 골드/상점, 소비 아이템, **액티브 스킬 10종 & 숙련도(Lv.1~5), 전술 교전, 턴 Idempotency** | **Phase 2 완료** | `js/core/gameBrain.js`, `skillBrain.js` |
| **AI Gateway** | Gemini/OpenAI 호출, `/api/turn`, **Memory Brain 상위 5개 기억 및 사망 NPC 제약 주입** | **부분 완료** | Claude 어댑터, 서버 Zod 검증, 비용 계측 예정 |
| **World Brain** | **도시괴전기 5개 지역 이동, 시간(새벽/낮/황혼/심야), 안전 휴식, 지역 물가** | **Phase 1 완료** | `js/core/worldBrain.js` · 오프라인 경과/경제 심화 예정 |
| **Character Brain** | **도시괴전기 8명 NPC, 위치별 현장 표시, 지식 격리(`knownFacts`), 사망자 차단, 자율 이동 틱** | **Phase 1 완료** | `js/core/characterBrain.js` · GOAP/감정 모델 예정 |
| **Story/Quest** | 원작 이탈률, 100턴 연속 탐험, **동적 퀘스트 4종(자동 추적·보상), 4대 세력 평판**, 외전 로그 복사 | **Phase 2 완료** | `js/core/questBrain.js`, `turnPipeline.js` |
| **Memory Brain** | **인과 기억 저장 + 하이브리드 Top-K 검색(`retrieveRelevantMemories`)** | **Phase 1 완료** | `js/core/memoryBrain.js` · 벡터 DB 연동 예정 |
| **테스트/품질** | **자동 단위 테스트 + 100턴 연속 시뮬레이션 (`tests/coreEngine.test.mjs`)** | **9/9 통과** | 서재 5단계 · 표지 SVG · Story DNA · 스킬 · 퀘스트 · 100턴 |
| **DB/Auth/Cloud** | **Firebase Google 로그인 + Firestore 평행 세계 & `publishedWorlds` 동기화(`js/cloud.js`) + `firestore.rules`** | **연동 준비 완료** | Firebase 웹 설정 JSON 등록 시 즉시 활성화 |
| **STUDIO / CREATOR** | **NANIP STUDIO 세계관 집필·Story DNA 자동 분석·로비 출판·공유 코드(`NANIP1:...`)·외전 소설집 HTML/PDF 출판** | **MVP 완료** | `js/core/storyDna.js`, `js/studio.js` |

## 3. 식별된 주요 기술 위험 & 대응 전략
1. **클라이언트 측 판정 위변조**: 현재 `js/engine.js`가 브라우저에서 실행됨 → Phase 1에서 핵심 엔진을 순수 모듈로 분리하고 서버(`/api/turn` 또는 Cloud Functions) 권위 판정으로 이전.
2. **장기 플레이 시 토큰 비용 폭증**: 전체 로그 전달 방식은 30턴 이후 비용/품질 저하 발생 → Phase 3에서 Context Budget(상한 2,000토큰) + RAG 상위 5개 기억 검색 필수 도입.
3. **오버엔지니어링 위험**: 15개 패키지를 한 번에 쪼개면 초기 개발 속도가 급감 → Phase 1~2는 `packages/core-engine` 중심의 모듈화(내부 폴더 분리)로 빠르게 검증 후 복잡도에 따라 분리.
4. **현재 Vanilla JS → React/TS 전환 타이밍**: 현재 라이브 `nanip.app`을 깨지 않기 위해, Phase 1에서는 먼저 TypeScript 기반 `Core Engine + 테스트`를 구축하고 웹 앱 마이그레이션을 안전하게 병행.

## 2026-12-25 · 클라우드 저장
- nanip-43895 기본 DB를 서울에 생성했다. users/{uid}/campaigns/{worldId} 소유자 규칙을 적용했다.
- Google 로그인 및 nanip.app, www.nanip.app 승인 확인. 모의 저장·복원 검증 완료. 실제 두 기기 확인은 남아 있다. 관리자 통계와 로드맵은 로컬 저장을 유지한다.
