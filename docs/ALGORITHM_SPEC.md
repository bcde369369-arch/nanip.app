# NANIP Algorithm Specification & Priority

## 1. 핵심 10대 알고리즘 구현 우선순위

| 순위 | 알고리즘 | 담당 두뇌 | 적용 단계 | 핵심 역할 |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **World State Machine** | World Brain | Phase 1 | 세계·지역·NPC의 확정적 상태 전이 관리 |
| **2** | **D20 & RuleSet Engine** | Game Brain | Phase 1 (기초 완료) | `D20 + 능력치 보정 + 숙련` vs `DC`, 전투/성장/인벤토리 |
| **3** | **Constraint Validation** | Memory Brain | Phase 2 | 사망 NPC 재등장 차단, 미보유 아이템/불가능 이동 차단 |
| **4** | **RAG + Hybrid Memory Search** | Memory Brain | Phase 3 | 벡터 + 키워드 + 중요도 + 시간 감쇠 기반 문맥 검색 |
| **5** | **Causal Graph** | Story Brain | Phase 3 | 사건 간 원인(`causeIds`)–결과(`effectIds`) 그래프 연결 |
| **6** | **Utility AI** | Character Brain | Phase 3 | NPC의 욕망·감정·위험도 기반 매 턴 행동 점수화 |
| **7** | **Event Scheduler** | World Brain | Phase 3~4 | 게임 시간·지연 턴 기반 예약 사건 및 오프라인 경과 처리 |
| **8** | **GOAP (Goal-Oriented Action Planning)** | Character Brain | Phase 4 | 주요 NPC의 다단계 장기 목표 달성 계획 수립 |
| **9** | **Knowledge Graph & Narrative Planning** | Story/Memory | Phase 4 | 인물·세력 관계망 + 긴장도 곡선(평온→갈등→절정→해소) |
| **10** | **Story DNA Extraction** | Story DNA | Phase 5 | 소설 원문 → 구조화 세계관/타임라인/스냅샷 자동 변환 |

---

## 2. 주요 알고리즘 핵심 수식 / 규칙

### A. D20 행동 판정 (Game Brain)
- `modifier = floor((stat - 10) / 2)`
- `total = D20(1~20) + modifier + proficiencyBonus + itemBonus`
- `NAT 20` = 크리티컬 대성공 / `NAT 1` = 크리티컬 대실패 / `total >= DC` = 성공 / 미만 = 실패

### B. 기억 우선순위 점수 (Memory Brain)
- `score = 0.45 * semanticSimilarity + 0.25 * importance + 0.15 * recencyDecay + 0.15 * entityOverlap`
- 영구 기억(`permanent`)과 미해결 복선(`foreshadow`)은 감쇠(`recencyDecay`) 하한선 보장.

### C. 나비효과 트리거 조건 (Butterfly Engine)
- 모든 작은 행동이 폭주하지 않도록 4중 게이트 적용:
  1. `impactScore >= threshold`
  2. `delayTurns` 경과 (시간 지연)
  3. 관련 NPC/세력의 `worldCondition` 충족
  4. `cooldown` 및 유사 사건 중복 방지 검사 통과

### D. 운명 이탈 지표 (Fate Engine)
- `divergenceDelta = canonEventWeight * changeSeverity` (0~100% 누적 + 주요 분기점 스냅샷 기록)
