const STORAGE_KEY = 'nanip_ai_settings_v1';

export function loadAISettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { mode: 'demo', provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' };
    return { mode: 'demo', provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash', ...JSON.parse(raw) };
  } catch {
    return { mode: 'demo', provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' };
  }
}

export function saveAISettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function buildSystemPrompt(world, state) {
  const npcText = state.npcs.map(n => `${n.name}(${n.role}, 신뢰도 ${n.trust}/100)`).join(', ');
  return `당신은 AI 인터랙티브 소설 텍스트 RPG 플랫폼 '난입(NANIP)'의 마스터 스토리텔러입니다.
세계관: ${world.title}
배경: ${world.premise}
원작 예고: ${state.currentOmen}
플레이어: ${state.playerName} (신분: ${state.roleName})
현재 상태: 턴 ${state.turn}/${world.maxTurns}, 체력 ${state.hp}/100, ${world.mpLabel} ${state.mp}/100, 원작 이탈률 ${state.divergence}%
주요 인물: ${npcText}
소지품: ${state.inventory.join(', ') || '없음'}

규칙:
1. 몰입감 있는 한국어 웹소설 문체로 2~4문단(공백 포함 250~450자) 작성하세요.
2. 플레이어의 선택/자유행동을 충실히 반영해 원작의 전개를 바꾸세요.
3. 반드시 아래 JSON 형식으로만 응답하세요 (마크다운 코드블록 금지):
{
  "narrative": "서사 텍스트",
  "hpDelta": -10에서 10 사이 정수,
  "mpDelta": -15에서 10 사이 정수,
  "divergenceDelta": 5에서 25 사이 정수,
  "npcTrustDelta": [{"id": "${state.npcs[0].id}", "delta": -10에서 20 사이 정수}],
  "newItem": "새로 얻은 아이템명 또는 빈 문자열",
  "omen": "다음 원작 타임라인 예고 한 줄",
  "choices": [
    {"text": "선택지 1", "hint": "짧은 힌트"},
    {"text": "선택지 2", "hint": "짧은 힌트"},
    {"text": "선택지 3", "hint": "짧은 힌트"}
  ],
  "isEnding": ${state.turn >= world.maxTurns ? 'true' : 'false'},
  "endingTitle": "엔딩일 때만 칭호 (아니면 빈 문자열)"
}`;
}

function parseAIJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('JSON 파싱 실패');
  return JSON.parse(match[0]);
}

export async function requestAITurn(world, state, userAction, settings) {
  const historySummary = state.log
    .slice(-6)
    .map(entry => `${entry.type === 'player' ? '플레이어' : '서사'}: ${entry.text}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt(world, state);
  const userPrompt = `[최근 전개]\n${historySummary}\n\n[플레이어의 이번 난입 행동]\n${userAction}\n\n위 행동에 대한 다음 장면을 JSON으로 생성하세요.`;

  // 1) Server proxy mode (Cloudflare Pages Function /api/turn)
  if (settings.mode === 'server') {
    const res = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemPrompt, userPrompt })
    });
    if (!res.ok) throw new Error(`서버 AI 오류 (${res.status})`);
    const data = await res.json();
    return parseAIJson(data.text);
  }

  // 2) Direct Gemini API (BYOK)
  if (settings.mode === 'byok' && settings.provider === 'gemini' && settings.apiKey) {
    const model = settings.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.9,
          responseMimeType: 'application/json'
        }
      })
    });
    if (!res.ok) throw new Error(`Gemini API 오류 (${res.status})`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini 응답이 비어 있습니다.');
    return parseAIJson(text);
  }

  // 3) Direct OpenAI API (BYOK)
  if (settings.mode === 'byok' && settings.provider === 'openai' && settings.apiKey) {
    const model = settings.model || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`OpenAI API 오류 (${res.status})`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenAI 응답이 비어 있습니다.');
    return parseAIJson(text);
  }

  return null;
}
