# AI Gateway & Prompt Specification

## 1. AI Gateway 아키텍처 (`packages/ai-gateway`)
특정 AI 벤더에 종속되지 않도록 공통 `AIProviderAdapter` 인터페이스를 둔다.

- **지원 어댑터**: `GeminiAdapter` (기본), `OpenAIAdapter`, `ClaudeAdapter`, `LocalAdapter` (확장)
- **작업별 모델 티어링 (비용 최적화)**:
  - **경량 모델** (`gemini-2.5-flash` / `gpt-4o-mini`): 일반 턴 서사, 기억 요약, 의도 보조 분류
  - **고성능 모델** (`gemini-2.5-pro` / `claude-sonnet`): 주요 보스·분기점 서사, Story DNA 소설 분석, 복잡한 반전 설계
- **안정성 기능**: 요청 타임아웃(15s), 지수 백오프 재시도(최대 2회), 장애 시 보조 프로바이더 자동 폴백, Zod 스키마 검증 실패 시 자동 JSON 보정 재요청.

## 2. 프롬프트 설계 원칙
1. **시스템 지시와 유저 데이터 완전 분리**: 플레이어 자유 입력, 소설 원문, NPC 대사는 명시적 데이터 블록(`<player_action>`, `<world_context>`)으로 감싸 프롬프트 인젝션을 차단한다.
2. **엔진 확정 결과 주입**: AI는 주사위 결과(`roll`), 수치 변화(`statePatch`), 금지 제약(`constraints`: 예 — 사망한 NPC 목록)을 **절대 변경 불가 사실**로 전달받아 소설 문장으로만 연출한다.
3. **프롬프트 버전 관리**: 모든 프롬프트 템플릿은 `promptVersion` (예: `dm-turn-v1.0`)을 기록해 `aiUsage` 및 회귀 테스트와 연결한다.

## 3. 출력 스키마 (Zod 검증 대상)
```json
{
  "narrative": "2~4문단 한국어 웹소설 서사",
  "npcDialogues": [{ "npcId": "string", "line": "string", "emotion": "string" }],
  "suggestedChoices": [
    { "text": "추천 행동", "stat": "PWR|AGI|VIT|ARC|SNS|INF", "dc": 13, "hint": "짧은 힌트" }
  ],
  "memorySummary": "장기 기억 저장용 1문장 요약",
  "newForeshadow": "선택적 복선 문장 또는 빈 문자열"
}
```
*(주의: HP/MP/골드/경험치/아이템 수치는 AI 응답에서 직접 수정하지 않고 Game Brain이 선행 확정한다.)*
