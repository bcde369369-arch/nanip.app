# 난입 (NANIP) — `https://nanip.app`

> **소설을 읽지 마라. 소설 속으로 난입하라.**  
> *ENTER THE STORY. CHANGE YOUR DESTINY.*

**난입(NANIP)**은 생성형 AI, 독립 TRPG 게임 엔진, 살아 있는 세계관 시뮬레이션, 장기 기억(RAG/인과 그래프)을 결합한 **AI 소설 난입형 TRPG 플랫폼**입니다.

## 현재 라이브 상태 (MVP v0.3 · `https://nanip.app`)
- **공식 세계관 도시괴전기**: 산불 속으로 딸 수정을 찾으러 간 아버지가 일곱 영혼을 묶는 경전을 연 이야기. 이능력 도감 4,990만 가지. 천사·악마·인간·방관의 길과 9개의 결말
- **통합 6대 능력치 (`PWR/AGI/VIT/ARC/SNS/INF`)** + 5대 기원(무림·판타지·로봇·외계인·현대인) 11종 클래스
- **🎲 D20 주사위 판정 엔진**: 선택지 + 자유 행동 입력 → 능력치 보정 + D20 vs DC → 대성공/성공/실패/대실패 분기
- **PWA 지원**: 커스텀 앱 아이콘, 오프라인 캐싱(`sw.js`), 홈 화면 설치
- **AI 연동**: 무료 스토리 엔진 / BYOK(Gemini·OpenAI) / Cloudflare Pages Function(`/api/turn`)

## 프로젝트 문서 (`docs/`)
- [PROJECT_VISION.md](./docs/PROJECT_VISION.md) — 서비스 비전 및 3대 축(ORIGINAL / STUDIO / CREATOR)
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) — 현재 코드 분석 & NANIP Core Engine 아키텍처
- [DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) — Firestore 중심 데이터 모델 및 평행 세계 격리
- [ENGINE_SPEC.md](./docs/ENGINE_SPEC.md) — 5대 두뇌(World/Story/Character/Game/Memory) 인터페이스 & 1턴 파이프라인
- [ALGORITHM_SPEC.md](./docs/ALGORITHM_SPEC.md) — 10대 핵심 알고리즘 우선순위 및 설계
- [STORY_DNA_SPEC.md](./docs/STORY_DNA_SPEC.md) — 소설 자동 게임화(Story DNA Engine) 명세
- [AI_PROMPT_SPEC.md](./docs/AI_PROMPT_SPEC.md) — AI Gateway, 프롬프트 구조, JSON/Zod 검증
- [SECURITY_SPEC.md](./docs/SECURITY_SPEC.md) — 보안, 인젝션 방어, 비용 최적화
- [DEVELOPMENT_ROADMAP.md](./docs/DEVELOPMENT_ROADMAP.md) — Phase 0 ~ Phase 6 단계별 실행 계획
- [TEST_PLAN.md](./docs/TEST_PLAN.md) — 100턴 일관성 검증 및 자동화 테스트 계획
- [DEVELOPMENT_STATUS.md](./docs/DEVELOPMENT_STATUS.md) — 현재 구현 현황 및 갭 분석
- [CHANGELOG.md](./docs/CHANGELOG.md) — 변경 이력
