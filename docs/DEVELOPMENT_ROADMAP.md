# NANIP Development Roadmap

## Phase 0 — 프로젝트 분석 및 아키텍처 설계 (완료 · 승인 대기)
- 현행 라이브 MVP(`https://nanip.app`) 코드베이스 및 갭 분석
- Core Engine 5대 두뇌, 17단계 턴 파이프라인, Firestore 스키마, AI Gateway, 보안/비용 설계
- 필수 프로젝트 문서 14종 구축 (`AGENTS.md`, `README.md`, `docs/*`)

## Phase 1 — 공식 세계관 1개 + 엔진 코어 & 서버 기반 TRPG 프로토타입
- `packages/` 순수 엔진 모듈 분리 (`shared-types`, `game-brain`, `world-brain`, `ai-gateway`) + Zod 검증 + Vitest 단위 테스트
- 공식 대표 세계관 1개 심화 확장: **주요 NPC 10명, 탐험 가능 지역 5개, 5대 기원 클래스**
- 턴 Idempotency + 서버 측 판정 API (`/api/turn` 고도화 또는 Firebase Functions) + 저장/복원

## Phase 2 — 정통 RPG 게임 시스템
- 전투 엔진(공격/방어/치명타/상태이상), 스킬 숙련도, 경험치·레벨업 곡선
- 인벤토리 아이템 실제 사용(회복/버프/열쇠), 골드·상점 거래, 기본 퀘스트 시스템
- Constraint Validation (사망 NPC 재등장 차단, 미보유 아이템 차단)

## Phase 3 — 살아 있는 게임 두뇌 (100턴 일관성 달성)
- Memory Brain: 9종 기억 분류, 하이브리드 검색(RAG), 요약 압축, 모순 탐지
- Character Brain: NPC 자율 행동(Utility AI) + 정보 격리(`knownFacts`)
- Story Brain: 인과 그래프(Causal Graph), 동적 사건 생성, 복선 회수, 스토리 반복 방지
- **마일스톤 게이트**: 100턴 연속 플레이 테스트 통과 (사망 NPC 재등장 0건, 수치 오류 0건)

## Phase 4 — 살아 움직이는 세계관 확장
- Fate Engine(원작 타임라인 재계산), Butterfly Engine(나비효과 4중 게이트)
- Multiverse Engine(평행 세계 격리), Economy & Faction 시뮬레이션, 오프라인 시간 경과 처리, GOAP, Infinite Story Engine

## Phase 5 — 창작 플랫폼 (NANIP STUDIO & CREATOR)
- Story DNA Engine (소설 업로드 → 등장인물/지역/타임라인/스냅샷 자동 추출)
- 작가 검토·편집기, 회차별 난입 지원, NANIP CREATOR(간편 설정 세계관 생성)

## Phase 6 — 글로벌 플랫폼 & 수익화
- 커뮤니티, 세계관 마켓플레이스, 창작자 수익 분배, 구독/AI 이용권, 다국어, 비용·성능 최적화
