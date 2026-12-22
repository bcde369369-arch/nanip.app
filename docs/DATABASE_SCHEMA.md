# NANIP Database Schema (Firestore 기준)

## 1. 설계 원칙
1. **원작(Canon)과 플레이어 평행 세계(Campaign) 완전 분리**: 원작 데이터는 읽기 전용 스냅샷으로 유지하고, 플레이어별 변화는 `campaigns/{campaignId}` 하위 컬렉션에 격리 저장한다.
2. **이벤트 소싱 + 상태 스냅샷 병행**: `gameEvents`로 모든 인과 이력을 보존하고, `gameStates`에 최신 집계 상태를 캐싱해 Firestore 읽기 비용을 최소화한다.
3. **턴 멱등성(Idempotency)**: `gameTurns/{turnId}` 문서 ID를 클라이언트가 생성한 `turnId`로 고정하여 중복 요청 시 보상 이중 지급을 원천 차단한다.

---

## 2. 주요 컬렉션 구조

### A. 계정 및 운영
- `users/{userId}`: 프로필, 플랜, 일일 AI 토큰 사용량
- `subscriptions/{subId}`: 구독 등급, 만료일
- `aiUsage/{usageId}`: `userId`, `campaignId`, `provider`, `model`, `inputTokens`, `outputTokens`, `estimatedCostUsd`, `createdAt`
- `creatorProfiles/{userId}`: 창작자 정보, 공개 세계관 목록, 정산 상태

### B. 원작 세계관 (Canon — 불변/버전 관리)
- `worlds/{worldId}`: 메타정보(제목, 장르, 공개 여부, `latestVersion`, `ruleSetId`)
- `worlds/{worldId}/versions/{versionId}`: 원작 기본 설정, 능력 체계, 초기 타임라인
- `worlds/{worldId}/novels/{novelId}/chapters/{chapterId}`: STUDIO 등록 원문 회차
- `worlds/{worldId}/snapshots/{snapshotId}`: 회차별 초기 세계 상태 스냅샷 (Story DNA 출력물)
- `ruleSets/{ruleSetId}`: 통합 6대 능력치(`PWR/AGI/VIT/ARC/SNS/INF`) 및 장르별 커스텀 규칙

### C. 플레이어 평행 세계 (Campaign — 사용자별 격리)
- `campaigns/{campaignId}`: `ownerId`, `worldId`, `worldVersion`, `status`, `currentTurn`, `worldTime`, `divergenceScore`, `updatedAt`
- `campaigns/{campaignId}/members/{userId}`: 향후 멀티플레이 확장을 위한 참여자 권한 (`owner | player | spectator`)
- `campaigns/{campaignId}/gameStates/current`: 최신 집계 상태 (현재 위치, 날씨/계절, 활성 퀘스트, 경제 지수, 세력 영향력)
- `campaigns/{campaignId}/characters/{charId}`: 플레이어 캐릭터 (기원, 클래스, 6대 능력치, HP/MP, 레벨, XP, 골드, 스킬, 인벤토리)
- `campaigns/{campaignId}/npcs/{npcId}`:
  - 정체성(`name`, `race`, `job`, `locationId`, `factionId`, `isAlive`)
  - 심리(`personality`, `values`, `desires`, `fears`, `emotion`)
  - 목표(`longTermGoal`, `shortTermGoal`, `currentAction`)
  - 관계(`affinity`, `trust`, `hostility`), 지식(`knownFacts[]`, `secrets[]`) — **정보 격리 필수**
- `campaigns/{campaignId}/locations/{locId}`: 지역 상태, 안전도, 자원, 물가 배율
- `campaigns/{campaignId}/factions/{factionId}`: 세력 영향력, 플레이어 평판, 외교 관계
- `campaigns/{campaignId}/gameTurns/{turnId}`: `turnNumber`, `idempotencyKey`, `playerInput`, `diceRoll`, `statePatch`, `narrative`, `status`
- `campaigns/{campaignId}/gameEvents/{eventId}`: 인과 그래프 노드 (`causeEventIds[]`, `effectEventIds[]`, `canonEventId`, `importance`, `turnNumber`)
- `campaigns/{campaignId}/memories/{memoryId}`: 분류(`short | long | permanent | relationship | fate | foreshadow | npc`), `content`, `embedding`, `importance`, `decayScore`, `tags[]`
- `campaigns/{campaignId}/quests/{questId}`: 동적/숨겨진 퀘스트, 목표 조건, 보상, 상태

---

## 3. Firestore 비용 최적화 전략
- 1턴당 읽기 최소화: `gameStates/current` + `characters/main` + 현재 지역 NPC만 1차 로드, 장기 기억은 상위 `topK(5~8)`만 조회.
- 쓰기 배치: 1턴 확정 시 `runTransaction`으로 `gameTurns`, `gameStates/current`, `characters`, 변경된 `npcs`를 단일 원자적 트랜잭션으로 커밋.
