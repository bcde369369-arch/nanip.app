# NANIP Development Status (As of 2026-12-23)

## 1. 현재 단계
- **Phase 0 (프로젝트 분석 및 아키텍처 설계)**: 문서화 완료 → 개발자 승인 대기 중
- **라이브 배포 상태**: `https://nanip.app` (Cloudflare Pages 자동 배포 + PWA 활성화 완료)

## 2. 기능 구현 현황표 (Implemented vs Not Yet Implemented)

| 영역 | 기능 | 현재 상태 | 비고 |
| :--- | :--- | :---: | :--- |
| **인프라/PWA** | GitHub 연동, Cloudflare Pages (`nanip.app`), SSL, PWA 아이콘 & Service Worker | **완료** | 라이브 운영 중 (`sw.js` v3) |
| **UI/UX** | 미니멀 럭셔리 다크 골드 에디토리얼 UI, D20 히어로 아트워크, 캐릭터 생성 모달 | **완료 (MVP)** | Vanilla ESM + CSS |
| **Game Brain** | 통합 6대 능력치(`PWR/AGI/VIT/ARC/SNS/INF`), 5대 기원 11클래스, D20 주사위 판정 | **부분 완료** | 전투/스킬/경험치/레벨업/골드/상점 미구현 |
| **AI Gateway** | Gemini/OpenAI 호출, `/api/turn` Cloudflare Function | **부분 완료** | Claude 어댑터, Zod 검증, 재시도/폴백, 비용 계측 미구현 |
| **World Brain** | 4개 세계관 프로토타입 (각 NPC 2명, 고정 2~3비트) | **초기 프로토타입** | 5지역 이동, 시간/경제/세력/오프라인 시뮬레이션 미구현 |
| **Character Brain** | NPC 신뢰도 바 | **초기 프로토타입** | Utility AI, GOAP, 감정, 정보 격리(`knownFacts`) 미구현 |
| **Story Brain** | 원작 이탈률 게이지, 외전 로그 복사 | **초기 프로토타입** | Causal Graph, Butterfly, Dynamic Quest, 반복 방지 미구현 |
| **Memory Brain** | LocalStorage 최근 로그 저장 | **미구현** | 9종 기억, RAG 벡터 검색, 모순 탐지 미구현 |
| **DB/Auth/Security** | 브라우저 `localStorage` 단독 저장 | **미구현** | Firebase Auth, Firestore 평행 세계 격리, 서버 권위 판정, Idempotency 미구현 |
| **STUDIO / CREATOR** | Story DNA 소설 분석, 유저 세계관 제작기 | **미구현** | Phase 5 예정 |

## 3. 식별된 주요 기술 위험 & 대응 전략
1. **클라이언트 측 판정 위변조**: 현재 `js/engine.js`가 브라우저에서 실행됨 → Phase 1에서 핵심 엔진을 순수 모듈로 분리하고 서버(`/api/turn` 또는 Cloud Functions) 권위 판정으로 이전.
2. **장기 플레이 시 토큰 비용 폭증**: 전체 로그 전달 방식은 30턴 이후 비용/품질 저하 발생 → Phase 3에서 Context Budget(상한 2,000토큰) + RAG 상위 5개 기억 검색 필수 도입.
3. **오버엔지니어링 위험**: 15개 패키지를 한 번에 쪼개면 초기 개발 속도가 급감 → Phase 1~2는 `packages/core-engine` 중심의 모듈화(내부 폴더 분리)로 빠르게 검증 후 복잡도에 따라 분리.
4. **현재 Vanilla JS → React/TS 전환 타이밍**: 현재 라이브 `nanip.app`을 깨지 않기 위해, Phase 1에서는 먼저 TypeScript 기반 `Core Engine + 테스트`를 구축하고 웹 앱 마이그레이션을 안전하게 병행.
