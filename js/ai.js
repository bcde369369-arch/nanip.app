import { retrieveRelevantMemories } from './core/memoryBrain.js';
import { formatWorldTime, getWorldLocations, getLocationById } from './core/worldBrain.js';
import { getNpcsAtLocation } from './core/characterBrain.js';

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

function buildSystemPrompt(world, state, roll, userAction = '') {
  const locations = getWorldLocations(world);
  const loc = getLocationById(locations, state.locationId);
  const localNpcs = getNpcsAtLocation(state.npcs || [], state.locationId);
  const deadNpcs = (state.npcs || []).filter(n => !n.isAlive).map(n => n.name);
  const npcText = localNpcs.map(n => `${n.name}(${n.faction || n.role}, 신뢰도 ${n.trust}/100, 목표:${n.goal})`).join(', ') || '현재 현장 NPC 없음';
  const statText = Object.entries(state.stats || {}).map(([k, v]) => `${k}:${v}`).join(', ');
  const topMems = retrieveRelevantMemories(state.memories || [], {
    queryText: userAction,
    locationId: state.locationId,
    currentTurn: state.turn,
    topK: 5
  });
  const memoryText = topMems.map(m => `- ${m.summary}`).join('\n') || '- 아직 기록된 장기 기억 없음';
  const diceText = roll
    ? `판정 능력치: ${roll.statName}(${roll.statKey}), D20=${roll.d20}, 보정=${roll.mod >= 0 ? '+' + roll.mod : roll.mod}, 합계=${roll.total} vs 목표 DC ${roll.dc} => 결과: ${roll.outcomeLabel}`
    : '판정 없음';
  const styleText = world.extractedPersona?.styleGuide
    ? `\n원작 문체 페르소나 DNA: ${world.extractedPersona.styleGuide}` +
      (world.extractedPersona.sampleLines?.length ? `\n문체 레퍼런스 문장: "${world.extractedPersona.sampleLines.join('" / "')}"` : '')
    : '';
  return `당신은 AI 인터랙티브 소설 텍스트 RPG 플랫폼 '난입(NANIP)'의 던전 마스터(DM)입니다.
세계관: ${world.title}${styleText}
현재 지역: ${loc.name} (${loc.desc})
현재 시간: ${state.worldTime ? formatWorldTime(state.worldTime) : '1일차 · 심야'}
원작 예고: ${state.currentOmen}
플레이어: ${state.playerName} (기원: ${state.originName || '이방인'} / 직업: ${state.roleName} / Lv.${state.level || 1} / 골드 ${state.gold || 0}G)
통합 6대 능력치: ${statText}
현재 상태: 턴 ${state.turn}, 체력 ${state.hp}/${state.maxHp || 100}, ${world.mpLabel} ${state.mp}/${state.maxMp || 100}, 원작 이탈률 ${state.divergence}%
현장 NPC: ${npcText}
절대 재등장 금지(사망 NPC): ${deadNpcs.join(', ') || '없음'}
관련 장기 기억(Memory Brain):
${memoryText}
소지품: ${state.inventory.join(', ') || '없음'}
이번 턴 D20 주사위 판정 결과 (절대 변경 불가):
${diceText}

규칙:
1. 몰입감 있는 한국어 웹소설 문체로 2~4문단(공백 포함 250~450자) 작성하세요.
2. 주사위가 '대성공'이면 기적적인 성과와 보상을, '실패/대실패'면 실질적인 위기나 역풍을 생생히 묘사하세요.
3. 사망 NPC는 절대 등장시키지 마세요. 현장 NPC는 현재 지역에서 일어난 일만 알고 있습니다.
4. 반드시 아래 JSON 형식으로만 응답하세요 (마크다운 코드블록 금지):
{
  "narrative": "서사 텍스트",
  "hpDelta": -20에서 10 사이 정수,
  "mpDelta": -15에서 10 사이 정수,
  "xpGain": 15에서 60 사이 정수,
  "goldDelta": 0에서 50 사이 정수,
  "divergenceDelta": 3에서 20 사이 정수,
  "npcTrustDelta": [{"id": "${localNpcs[0]?.id || state.npcs[0]?.id || ''}", "delta": -10에서 15 사이 정수}],
  "newItem": "새로 얻은 아이템명 또는 빈 문자열",
  "omen": "다음 원작 타임라인 예고 한 줄",
  "choices": [
    {"text": "선택지 1", "hint": "무력(PWR) DC 14", "stat": "PWR", "dc": 14},
    {"text": "선택지 2", "hint": "이능(ARC) DC 14", "stat": "ARC", "dc": 14},
    {"text": "선택지 3", "hint": "영향력(INF) DC 13", "stat": "INF", "dc": 13}
  ],
  "isEnding": false,
  "endingTitle": ""
}`;
}

function parseAIJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('JSON 파싱 실패');
  return JSON.parse(match[0]);
}

export async function requestAITurn(world, state, userAction, settings, roll = null) {
  const historySummary = state.log
    .filter(e => e.type === 'player' || e.type === 'narrator')
    .slice(-6)
    .map(entry => `${entry.type === 'player' ? '플레이어' : '서사'}: ${entry.text}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt(world, state, roll, userAction);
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

export async function requestAIDraftPrologue(draftInput, settings) {
  const samples = draftInput.extractedPersona?.sampleLines?.length
    ? `\n참고 원고 문장 샘플:\n- ${draftInput.extractedPersona.sampleLines.join('\n- ')}`
    : '';
  const systemPrompt = `당신은 한국어 웹소설 전문 작가입니다. 외부 원고에서 추출된 문체 페르소나 DNA와 세계관 기획을 충실히 재현하여 소설 1화 프롤로그(공백 포함 350~550자, 3~4문단)를 작성하세요. 마크다운이나 설명 없이 소설 본문만 출력하세요.`;
  const userPrompt = `제목: ${draftInput.title}
추출된 문체 페르소나 DNA: ${draftInput.extractedPersona?.styleGuide || draftInput.personaTone || '몰입감 있는 웹소설 문체'}${samples}
시점: ${draftInput.pov}
장르: ${draftInput.genreLabel}
소개: ${draftInput.premise}
주요 지역: ${(draftInput.regions || []).join(', ')}
주요 등장인물: ${(draftInput.npcs || []).map(n => `${n.name}(${n.role})`).join(', ')}
원작 타임라인 경고: ${draftInput.originalFate}`;

  if (settings.mode === 'server') {
    const res = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemPrompt, userPrompt })
    });
    if (!res.ok) throw new Error(`서버 AI 오류 (${res.status})`);
    const data = await res.json();
    return (data.text || '').trim();
  }

  if (settings.mode === 'byok' && settings.provider === 'gemini' && settings.apiKey) {
    const model = settings.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.92 }
      })
    });
    if (!res.ok) throw new Error(`Gemini 오류 (${res.status})`);
    const data = await res.json();
    return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
  }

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
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`OpenAI 오류 (${res.status})`);
    const data = await res.json();
    return (data?.choices?.[0]?.message?.content || '').trim();
  }

  return null;
}
