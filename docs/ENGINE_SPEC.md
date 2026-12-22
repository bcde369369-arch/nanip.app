# NANIP Core Engine Specification

## 1. 5대 두뇌 모듈 인터페이스

### 1) World Brain (`packages/world-brain`)
- **책임**: 세계 상태 전이(World State Machine), 게임 시간·계절(Time), 물가·수급(Economy), 세력 영향력(Faction), 지역 이동(Geography), 자원 재생(Ecology).
- **오프라인 시간 경과**: AI 호출 없이 경과 틱(`elapsedTicks`)만큼 결정론적 시뮬레이션으로 NPC 이동·경제·세력 변화를 일괄 계산.

### 2) Game Brain (`packages/game-brain`)
- **책임**: D20 판정(Dice), 전투(Battle), 경험치·레벨업(Growth), 스킬(Skill), 인벤토리·골드(Inventory), 전리품(Reward), 동적 난이도(Difficulty), `RuleSet` 적용.
- **불변 규칙**: 모든 수치 변경은 `StatePatch`로 생성·검증되며 AI 출력이 직접 수치를 덮어쓸 수 없다.

### 3) Character Brain (`packages/character-brain`)
- **책임**: NPC 자율 행동(Utility AI + GOAP), 감정·성격 가중치, 관계망(호감도/신뢰도/적대감), **지식 격리(`knownFacts`)**.
- **정보 격리 규칙**: NPC는 `knownFacts`에 없는 플레이어의 비밀이나 타 지역 사건을 알지 못한다.

### 4) Story Brain (`packages/story-brain`)
- **책임**: 인과 그래프(Causal Graph), 원작 운명 변화(Fate Engine), 나비효과(Butterfly Engine), 동적 사건/퀘스트(Event/Quest), 복선·긴장도(Plot), 반복 방지(Infinite Story).
- **설계 원칙**: 무작위 사건 대신 `원인 사건 → 조건 충족 → 결과 사건` 연쇄를 우선 채택.

### 5) Memory Brain (`packages/memory-brain`)
- **책임**: 9종 기억 분류 저장, 하이브리드 검색(벡터 + 키워드 + 중요도 + 시간 가중치), 설정 모순 탐지(Consistency Engine: 예 — 사망한 NPC 재등장 차단), 문맥 예산 최적화(Context Engine).

---

## 2. 1턴 처리 파이프라인 (17단계)

```text
[1] 사용자 입력 수신 (actionText, turnId/idempotencyKey)
[2] 인증·캠페인 소유권 확인 및 중복 turnId 검사
[3] 행동 의도 분석 (룰 기반 파서 우선 → 복잡할 때만 경량 AI)
[4] 현재 세계 상태 + 캐릭터 + 현재 위치 NPC 로드
[5] Memory Brain: 관련 기억 topK + 미해결 복선 + 원작 예고 검색
[6] Rule/Constraint Engine: 행동 가능 여부 검증 (사망 NPC 대화, 없는 아이템 사용 등 차단)
[7] Difficulty Engine: 판정 능력치(PWR/AGI/VIT/ARC/SNS/INF) 및 목표 DC 결정
[8] Game Brain: D20 주사위 굴림 + 전투/스킬/아이템 계산
[9] 행동 결과(대성공/성공/실패/대실패) 및 수치 StatePatch 확정
[10] Character Brain: 현장 NPC 반응 및 타 지역 주요 NPC 자율 틱 계산
[11] Story Brain: 인과 그래프 기반 사건 후보 생성 (Fate / Butterfly / Quest)
[12] Consistency Engine: 세계관·사망자·지식 격리 모순 검증
[13] 최종 StatePatch 확정 (HP/MP/XP/골드/인벤토리/관계/원작 이탈률)
[14] AI Gateway: 확정된 결과 + 문맥만으로 소설형 서사 및 추천 선택지 JSON 생성
[15] Zod 스키마 검증 + 모순 최종 필터 (실패 시 재시도 또는 폴백 모델)
[16] DB 트랜잭션 저장 (Turn + Event + State + Memory 인덱싱)
[17] 클라이언트에 판정 카드 + 서사 + 갱신된 상태 반환
```
