# NANIP System Architecture

## 1. 현행 코드베이스 분석 (As-Is · MVP v0.3)

| 파일 | 역할 | 현재 상태 | 한계 및 개선 과제 |
| :--- | :--- | :--- | :--- |
| `index.html`, `styles.css` | 다크 골드 에디토리얼 UI, 캐릭터 생성 모달, 스토리 뷰 | 라이브 배포 완료 | 상태가 커지면 Vanilla DOM 수동 조작의 유지보수 비용 증가 → Phase 1~2에서 React + TypeScript + Tailwind 전환 검토 |
| `js/worlds.js` | 4개 세계관, 통합 6대 능력치(`PWR/AGI/VIT/ARC/SNS/INF`), 5대 기원 11클래스 | 동작 중 | 하드코딩된 2~3개 고정 비트 구조 → 데이터 주도형 World Snapshot + 동적 이벤트/퀘스트로 전환 필요 |
| `js/engine.js` | D20 판정, 데모 턴 처리, LocalStorage 저장 | 동작 중 | 클라이언트 측 판정(위변조 가능), 턴 Idempotency 없음, 장기 기억/인과 그래프/NPC 자율 행동 미구현 |
| `js/ai.js`, `functions/api/turn.js` | Gemini/OpenAI 호출, JSON 파싱 | 동작 중 | Zod 스키마 검증 없음, 재시도/폴백/토큰·비용 로깅 없음, 프롬프트 버전 관리 미구현 |
| `manifest.webmanifest`, `sw.js`, `icons/*`, `assets/*` | PWA 설치, 오프라인 캐싱, 커스텀 아이콘 & TRPG 히어로 아트워크 | 라이브 완료 | 유지 |

---

## 2. 목표 아키텍처 (To-Be · NANIP Core Engine)

```text
NANIP PLATFORM (https://nanip.app)
├── Apps
│   ├── apps/web          (Frontend: 현재 Vanilla ESM → 점진적 React + TS + Tailwind)
│   └── apps/backend      (Cloudflare Workers/Pages Functions + Firebase Functions/Cloud Run)
├── Packages (Pure TypeScript, UI·AI 독립, 100% 단위 테스트 가능)
│   ├── shared-types      (공통 Zod 스키마 및 도메인 타입)
│   ├── rulesets          (통합 6대 능력치 + 장르별 RuleSet 어댑터)
│   ├── game-brain        (Dice, Battle, Growth, Skill, Inventory, Reward, Difficulty)
│   ├── world-brain       (World State Machine, Time, Economy, Faction, Geography, Ecology)
│   ├── character-brain   (NPC, Personality, Emotion, Relationship, Goal/GOAP, Utility AI)
│   ├── story-brain       (Causal Graph, Fate, Event, Quest, Plot, Butterfly, Infinite Story)
│   ├── memory-brain      (Short/Long/Permanent Memory, RAG, Knowledge Graph, Consistency)
│   ├── story-dna         (Novel Parser, Entity Extractor, Timeline/Snapshot Builder)
│   └── ai-gateway        (Provider Adapter: Gemini / OpenAI / Claude + Retry + Cost Guard)
└── Infrastructure
    ├── Cloudflare Pages  (정적 호스팅 + 엣지 프록시 + nanip.app 도메인)
    ├── Firebase Auth & Firestore (유저 인증, 평행 세계 데이터 격리, 이벤트 소싱)
    └── Vector Index      (장기 기억 하이브리드 검색)
```

## 3. 아키텍처 핵심 결정 (ADR)
1. **하이브리드 엔진 분리**: 모든 게임 수치(체력, 에너지, 골드, XP, 인벤토리, 주사위, 사망 여부)는 `game-brain` + `world-brain` 코드가 계산하며, AI는 제안(Intent/Narrative)만 수행한다.
2. **점진적 Strangler 마이그레이션**: 현재 `https://nanip.app` 라이브 서비스를 중단하지 않고, 먼저 `packages/` 순수 엔진 모듈과 테스트를 구축한 뒤 UI와 백엔드를 단계적으로 연결한다.
3. **스토리지 전략**: 원작(Canon) 데이터는 불변(`worlds/{worldId}/versions/{v}`), 플레이어별 진행은 독립 캠페인(`campaigns/{campaignId}`)으로 완전 격리하여 멀티버스(평행 세계)를 보장한다.
