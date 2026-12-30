import { retrieveRelevantMemories } from './core/memoryBrain.js';
import { formatWorldTime, getWorldLocations, getLocationById } from './core/worldBrain.js?v=2.0.0';
import { getNpcsAtLocation } from './core/characterBrain.js?v=2.0.0';
import { buildStoryDirective, getScene, judgeStoryTurn, sceneToWrite } from './core/storyArc.js?v=1.148.0';
import { aiTrouble } from './core/aiTrouble.js?v=1.1.0';
import { isOpen, spotOf, spotsIn } from './core/openWorld.js?v=1.130.0';
import { DARK_DEFAULT, HOUSE_STYLE, darkCheck, darknessDirective, darknessOf, isBrief, lighter } from './core/houseStyle.js?v=1.3.0';
import { foeToTell, isChildHere, peopleAt, placeToTell, sceneKinds } from './core/openDirective.js?v=1.132.0';
import { contestDirective } from './core/contest.js?v=1.141.0';
import { duelDirective } from './core/duel.js?v=1.139.0';
import { priceDirective } from './core/closeCall.js?v=1.139.0';
import { PROSE_RULE, conditionInWords, resultInWords, stripGameNotes } from './core/plainProse.js?v=1.2.0';
import { fortuneDirective, reelDirective } from './core/fateReels.js?v=1.8.0';
import { TENSION_CURVES, buildProseCraftDirective } from './core/storyBible.js?v=4.0.0';
import { buildHumanizerPromptDirective } from './core/humanizerEngine.js?v=3.6.0';
import { evaluateGameDestiny, buildDestinyPromptDirective } from './core/destinyEngine.js?v=3.8.0';
import { withoutSource } from './core/workBook.js?v=1.8.0';
import { callYou, checkText, closeSpeech, dropEcho, dropOrders, isPoor, planInWords, planScene, rememberScene, settleStyle, wishesFor } from './core/writingEngine.js?v=1.7.0';
import { FLOW_AFTER, flowInWords, freshIdeas, ideasInWords, keepFlow, planFlow } from './core/sceneFlow.js?v=1.2.0';
import { fightInWords, hurtField, keepFight, planFight, voiceInFight, woundsInWords } from './core/fightFlow.js?v=1.0.0';
import { TALE_END, TALE_ENDS, TALE_FIELD, TALE_STEPS, ASKER, beatOf, isNameless, keepTale, pastInWords, planTale, taleIdeas, taleIdeasInWords, taleInWords } from './core/askTales.js?v=1.1.0';
import { GRIP_AFTER, GRIP_PLAN, gripCheck, gripLength, mendBreaks } from './core/grip.js?v=1.5.0';
import { compareStyle, craftPrompt, hasCraft, lineBreakRule, numbersFor, settleBreaks, splitLong } from './core/styleEngine.js?v=1.4.0';
import { wonOf } from './core/budgetRead.js?v=1.5.0';
import { getAdminToken } from './clairvoyance.js?v=1.5.0';
import { buildPortraitPrompt } from './core/npcCodex.js?v=4.10.0';
import { resolvePowerStage, buildCombatChoreographyDirective } from './core/powerScale.js?v=7.2.0';

const STORAGE_KEY = 'nanip_ai_settings_v3';

export const AI_MODEL_CATALOG = {
  gemini: [
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (고성능 추천)' },
    { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro (최상급 창작·분석)' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (초고속)' }
  ],
  openai: [
    { id: 'gpt-5', label: 'ChatGPT GPT-5 (최신 플래그십)' },
    { id: 'gpt-5-mini', label: 'ChatGPT GPT-5 Mini (고속 추천)' },
    { id: 'gpt-4.1', label: 'ChatGPT GPT-4.1' },
    { id: 'gpt-4o', label: 'ChatGPT GPT-4o' },
    { id: 'gpt-4o-mini', label: 'ChatGPT GPT-4o Mini (초고속)' }
  ],
  claude: [
    { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (웹소설 문체 추천)' },
    { id: 'claude-opus-4-6', label: 'Claude Opus 4.6 (최상급 서사)' },
    { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 (초고속)' }
  ]
};

export function loadAISettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { mode: 'server', tier: 'hybrid', provider: 'gemini', model: 'gemini-3.5-flash', customModel: '', apiKey: '' };
    }
    return {
      mode: 'server',
      tier: 'hybrid',
      provider: 'gemini',
      model: 'gemini-3.5-flash',
      customModel: '',
      apiKey: '',
      ...JSON.parse(raw)
    };
  } catch {
    return { mode: 'server', tier: 'hybrid', provider: 'gemini', model: 'gemini-3.5-flash', customModel: '', apiKey: '' };
  }
}

export function saveAISettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

/** The same JSON with what models get wrong put right: bare quotation marks in dialogue, line breaks, names of fields without their quotation marks. */
function mendJson(json) {
  let out = '';
  let inside = false;
  const within = []; // '{' or '[' around the present place
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (!inside) {
      const key = within.at(-1) === '{' && /[{,]\s*$/.test(out.slice(-40)) && json.slice(i, i + 60).match(/^-?\s*"?([A-Za-z_]\w*)"?\s*:/);
      if (key) { out += `"${key[1]}":`; i += key[0].length - 1; continue; }
      if (c === ',' && /^\s*[}\]]/.test(json.slice(i + 1, i + 60))) continue; // a comma after the last item
      if (c === '{' || c === '[') within.push(c);
      else if (c === '}' || c === ']') within.pop();
      inside = c === '"';
      out += c;
    }
    else if (c === '\\') { out += c + (json[i + 1] ?? ''); i++; }
    else if (c === '\n' || c === '\r' || c === '\t') out += { '\n': '\\n', '\r': '', '\t': ' ' }[c];
    else if (c !== '"') out += c;
    else if ((within.at(-1) === '{' ? /^\s*(?:[}:]|,\s*(?:-?\s*"?[A-Za-z_]\w*"?\s*:|})|$)/ : /^\s*(?:\]|,\s*["{[\]\dtfn-]|$)/).test(json.slice(i + 1, i + 80))) { inside = false; out += c; }
    else out += '\\"';
  }
  return out;
}

export function parseAIJson(text) {
  const cleaned = String(text || '').replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('JSON 파싱 실패');
  try { return JSON.parse(match[0]); } catch { return JSON.parse(mendJson(match[0])); }
}

async function invokeGateway({ systemPrompt, userPrompt, jsonMode = true, task = 'turn', settings }) {
  if (!settings || settings.mode === 'demo') return null;

  // 1) Server Mode (Cloudflare Pages Secrets) with automatic pages.dev ICN failover on HKG/edge 502
  if (settings.mode === 'server') {
    const BACKUP_TURN_URL = 'https://nanip-app.pages.dev/api/turn';
    const callEndpoint = (url, tierOverride) =>
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          userPrompt,
          jsonMode,
          task,
          tier: tierOverride || settings.tier || 'hybrid',
          provider: 'auto',
          adminToken: getAdminToken() || undefined
        })
      });

    let res;
    try {
      res = await callEndpoint('/api/turn');
    } catch {
      res = { ok: false, status: 502 };
    }
    const reasonOf = async answer => (await answer.json?.().catch(() => null))?.error || `서버 AI 오류 (${answer.status})`;
    let reason = res.ok ? '' : await reasonOf(res);
    for (const tier of [undefined, 'fast']) {
      // The other address has the same key, so it cannot help when the provider refuses the key
      if (res.ok || ![500, 502, 503, 504].includes(res.status) || aiTrouble(reason).stop) break;
      const next = await callEndpoint(BACKUP_TURN_URL, tier).catch(() => null);
      if (!next) break; // out of reach: the first reason stays
      res = next;
      if (!res.ok) reason = await reasonOf(res);
    }
    if (!res.ok) throw new Error(aiTrouble(reason).text);
    return await res.json();
  }

  // 2) BYOK Mode (Gemini / ChatGPT / Claude via stateless /api/turn relay to avoid Claude CORS)
  if (settings.mode === 'byok' && settings.apiKey) {
    const provider = settings.provider || 'gemini';
    const effectiveModel = (settings.customModel || '').trim() || settings.model || AI_MODEL_CATALOG[provider]?.[0]?.id;

    try {
      const res = await fetch('/api/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          userPrompt,
          jsonMode,
          task,
          provider,
          model: effectiveModel,
          userApiKey: settings.apiKey
        })
      });
      if (res.ok) return await res.json();
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `AI 오류 (${res.status})`);
    } catch (proxyErr) {
      // Fallback to direct browser call for Gemini/OpenAI when running static local file without /api/turn
      if (provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(effectiveModel)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;
        const generationConfig = { temperature: jsonMode ? 0.72 : 0.92 };
        if (jsonMode) generationConfig.responseMimeType = 'application/json';
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig
          })
        });
        if (!res.ok) throw new Error(`Gemini 오류 (${res.status})`);
        const data = await res.json();
        return { text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '', modelUsed: effectiveModel };
      }
      if (provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${settings.apiKey}`
          },
          body: JSON.stringify({
            model: effectiveModel,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ]
          })
        });
        if (!res.ok) throw new Error(`OpenAI 오류 (${res.status})`);
        const data = await res.json();
        return { text: data?.choices?.[0]?.message?.content || '', modelUsed: effectiveModel };
      }
      throw proxyErr;
    }
  }

  return null;
}

export const TRPG_NARRATIVE_LENGTHS = {
  novel: {
    label: '📖 표준 소설형 (1,000~1,500자)',
    spec: '공백 포함 1,000~1,500자 (최소 900자 이상, 8~12문단, 문단 사이 \\n\\n 줄바꿈)'
  },
  epic: {
    label: '🔥 장편 몰입형 (2,000~3,000자)',
    spec: '공백 포함 2,000~3,000자 (최소 1,800자 이상, 14~20문단, 문단 사이 \\n\\n 줄바꿈)'
  },
  fast: {
    label: '⚡ 쾌속 진행형 (450~650자)',
    spec: '공백 포함 450~650자 (4~5문단, 문단 사이 \\n\\n 줄바꿈)'
  }
};

const RESULT_CRAFT = `2. [⚔️ 판정 결과 4단 고밀도 연출 규칙 (요약 금지)]:
   - (1단계) 행동·기술·기운이 격돌하는 찰나의 보법, 타격감, 통증, 주변 환경의 변화를 오감(Show, Don't Tell)으로 생생하게 묘사하세요.
   - (2단계) 주사위가 '대성공/성공'이면 압도적 돌파와 전리품/판도 변화를, '실패/대실패'면 실질적인 역풍·부상·적의 구체적 반격 모션을 영화처럼 펼쳐내세요.
   - (3단계) 현장 NPC들이 각자의 고유 말투와 감정을 살려 최소 3~5회 이상 대사 티키타카를 주고받게 하세요.
   - (4단계) 마지막 문단은 다음 선택을 누르지 않고는 못 배길 강렬한 위기·반전·절단신공으로 마무리하세요.`;

// No numbered steps here, because the model copied them into the story
const AUTHORED_CRAFT = `2. 행동의 순간은 오감으로 생생하게 그리고, 성공이면 무엇이 달라졌는지, 실패면 무엇을 잃거나 다쳤는지 분명히 보여 주세요. 그 자리에 있는 인물은 자기 말투로 말하게 하고, 끝은 다음이 궁금해지게 맺으세요. 순서 표시나 소제목 없이 이어지는 글로 쓰세요.`;

/** What the AI adds in the open world. Everything with a number is the engine's. */
const OPEN_FIELDS = wantsPlace => `${wantsPlace ? '  "place": "이곳이 어떤 곳인지 두 문장",\n' : ''}  "people": [{"name": "새로 나온 사람의 이름", "role": "하는 일", "voice": "말투", "goal": "바라는 것"}],
  "ideas": [{"text": "이어서 해 볼 행동 한 문장", "path": "human"}],
  "newItem": "새로 얻은 물건 이름 또는 빈 문자열"`;

function buildSystemPrompt(world, state, roll, userAction = '', narrativeLength = 'novel', choiceMeta = null, gameStyle = '') {
  const locations = getWorldLocations(world);
  const loc = getLocationById(locations, state.locationId);
  const localNpcs = world.story && state.story
    ? state.npcs.filter(n => n.isAlive && getScene(world, state.story).npcs.includes(n.id))
    : getNpcsAtLocation(state.npcs || [], state.locationId);
  const deadNpcs = (state.npcs || []).filter(n => !n.isAlive).map(n => n.name);
  const npcText = localNpcs.map(n => {
    const voicePart = n.voice ? `, 말투:${n.voice}` : '';
    const secretPart = n.secret && !world.story ? `, 숨긴비밀:${n.secret}` : '';
    return `${n.name}(${n.faction || n.role}, 신뢰도 ${n.trust}/100, 목표:${n.goal}${voicePart}${secretPart})`;
  }).join(', ') || '현재 현장 NPC 없음';
  const npcVoiceRule = localNpcs.some(n => n.voice)
    ? '\n[🎭 현장 NPC 고유 말투 엄수] 위 NPC들이 대사할 때는 반드시 각자의 지정된 성격·말투·말버릇을 그대로 살려 연기하세요.' + (world.story ? '' : ' 숨긴 비밀은 태도나 뉘앙스로만 미묘하게 암시하세요.')
    : '';
  // An authored story has its own endings, so the generic ending forecast would contradict it
  const destinyRule = world.story && state.story
    ? `${buildStoryDirective(world, state, userAction, choiceMeta, roll)}\n${contestDirective(roll)}\n${[duelDirective(roll), priceDirective(roll), reelDirective(roll?.charge), fortuneDirective(roll)].filter(Boolean).join('\n')}`
    : buildDestinyPromptDirective(evaluateGameDestiny(state, world));
  const playerStage = Number(state.powerStage) || Math.min(100, 12 + ((state.level || 1) - 1) * 4);
  const playerRealmInfo = resolvePowerStage(playerStage, `${world.genreLabel || ''} ${state.originName || ''} ${state.roleName || ''}`);
  const authored = Boolean(world.story && state.story);
  const oppStages = authored ? [] : localNpcs.map(n => Number(n.powerStage) || 0).filter(Boolean);
  const combatChoreoRule = buildCombatChoreographyDirective(playerStage, oppStages);
  const statText = Object.entries(state.stats || {}).map(([k, v]) => `${k}:${v}`).join(', ');
  const topMems = retrieveRelevantMemories(state.memories || [], {
    queryText: userAction,
    locationId: state.locationId,
    currentTurn: state.turn,
    topK: 5
  });
  const memoryText = topMems.map(m => `- ${authored ? m.summary.replace(/^\[T\d+\]\s*|\s*→[^→]*$/g, '') : m.summary}`).join('\n') || '- 아직 기록된 장기 기억 없음';
  const diceText = authored ? resultInWords(roll) : roll
    ? `판정 능력치: ${roll.statName}(${roll.statKey}), D20=${roll.d20}, 보정=${roll.mod >= 0 ? '+' + roll.mod : roll.mod}, 합계=${roll.total} vs 목표 DC ${roll.dc} => 결과: ${roll.outcomeLabel}`
    : '판정 없음';
  const ep = withoutSource(world.extractedPersona) || {};
  const styleText = ep.styleGuide
    ? `\n원작 문체 페르소나 DNA: ${ep.styleGuide}` +
      (Array.isArray(ep.styleRules) && ep.styleRules.length ? `\n작가 문체 복제 규칙: ${ep.styleRules.join(' / ')}` : '') +
      (ep.samplePassages?.length
        ? `\n[원작 문체 레퍼런스 문단 — 문장 길이·줄바꿈·어미 호흡을 그대로 재현하세요]\n${ep.samplePassages[0].slice(0, 380)}`
        : ep.sampleLines?.length
        ? `\n문체 레퍼런스 문장: "${ep.sampleLines.join('" / "')}"`
        : '') + craftPrompt(ep, userAction, { samples: 1 })
    : '';
  const coming = authored ? sceneToWrite(world, state, judgeStoryTurn(world, state, userAction, choiceMeta, roll)) : null;
  const roams = authored && isOpen(state);
  const wantsPlace = roams && !state.story.open.finale && placeToTell(state, judgeStoryTurn(world, state, userAction, choiceMeta, roll));
  // Everyday things pass quickly; the great moments get the room
  const grips = roams && !state.story.open.finale ? gripLength(narrativeLength, Boolean(roll)) : null;
  const lenSpec = grips ? `공백 포함 ${grips[0]}~${grips[1]}자 (문단 사이 \\n\\n 줄바꿈)` : (TRPG_NARRATIVE_LENGTHS[narrativeLength] || TRPG_NARRATIVE_LENGTHS.novel).spec;
  return `당신은 AI 인터랙티브 소설 텍스트 RPG 플랫폼 '난입(NANIP)'의 던전 마스터(DM)입니다.
세계관: ${world.title}${styleText}${!authored && ep.worldRules ? `\n세계관 규칙(어기지 마세요): ${ep.worldRules}` : ''}
현재 지역: ${loc.name} (${loc.desc})
현재 시간: ${state.worldTime ? formatWorldTime(state.worldTime) : '1일차 · 심야'}
원작 예고: ${state.currentOmen}
${authored ? `주인공: ${state.playerName} (지난 삶: ${state.roleName}). 몸 상태: ${conditionInWords(state)}` : `플레이어: ${state.playerName} (기원: ${state.originName || '이방인'} / 직업: ${state.roleName} / Lv.${state.level || 1} / 경지: ${playerRealmInfo.badge} / 골드 ${state.gold || 0}G)
통합 6대 능력치: ${statText}
현재 상태: 턴 ${state.turn}, 체력 ${state.hp}/${state.maxHp || 100}, ${world.mpLabel} ${state.mp}/${state.maxMp || 100}, 원작 이탈률 ${state.divergence}%`}
현장 NPC: ${npcText}${npcVoiceRule}${destinyRule}${combatChoreoRule}
절대 재등장 금지(사망 NPC): ${deadNpcs.join(', ') || '없음'}
관련 장기 기억(Memory Brain):
${memoryText}
소지품: ${state.inventory.join(', ') || '없음'}
${authored ? '이번 행동의 결과 (절대 변경 불가):' : '이번 턴 D20 주사위 판정 결과 (절대 변경 불가):'}
${diceText}${gameStyle}

규칙:
${authored ? `0. ${PROSE_RULE}\n` : ''}1. 몰입감 있는 한국어 상업 웹소설 문체로 반드시 **${lenSpec}** 분량으로 ${grips ? '작성하세요. 요약하지 말고 장면으로 보여 주되, 채우려고 늘리지 마세요.' : '풍성하고 길게 작성하세요. 절대 2~3문단으로 짧게 요약하거나 성급하게 끊지 마세요!'}
${authored ? AUTHORED_CRAFT : RESULT_CRAFT}
3. 사망 NPC는 절대 등장시키지 마세요. 현장 NPC는 현재 지역에서 일어난 일만 알고 있습니다.
4. 반드시 아래 JSON 형식으로만 응답하세요 (마크다운 코드블록 금지, narrative 안의 줄바꿈은 \\n\\n 사용):
{${grips ? `\n  ${GRIP_PLAN}` : ''}${world.before ? `\n  ${world.before}` : ''}
  "narrative": "서사 텍스트",
${world.after ? `  ${world.after}\n` : ''}${roams ? OPEN_FIELDS(wantsPlace) : `  "hpDelta": -20에서 10 사이 정수,
  "mpDelta": -15에서 10 사이 정수,
  "xpGain": 15에서 60 사이 정수,
  "goldDelta": 0에서 50 사이 정수,
  "divergenceDelta": 3에서 20 사이 정수,
  "npcTrustDelta": [{"id": "${localNpcs[0]?.id || state.npcs[0]?.id || ''}", "delta": -10에서 15 사이 정수}],
  "newItem": "새로 얻은 아이템명 또는 빈 문자열",
  "omen": "다음 원작 타임라인 예고 한 줄",
  ${authored && world.story.plan ? `${coming?.isNew ? '"nextScene": "다음 장면 본문",\n  ' : ''}${coming ? `"nextChoices": {${coming.choices.map(c => `"${c.path}": "새로 쓴 선택지 문장"`).join(', ')}},\n  ` : ''}"choices": [],` : `"choices": [
    {"text": "선택지 1", "hint": "무력(PWR) DC 14", "stat": "PWR", "dc": 14},
    {"text": "선택지 2", "hint": "이능(ARC) DC 14", "stat": "ARC", "dc": 14},
    {"text": "선택지 3", "hint": "영향력(INF) DC 13", "stat": "INF", "dc": 13}
  ],`}
  "isEnding": false,
  "endingTitle": ""`}
}`;
}

// Said last, because a sample in another tense and with few words pulls the whole answer along
const gameStyleCheck = (least, sentence) => `

[쓰기 전에 확인]
- 시제: 본보기 글이 과거형이어도 서술은 모두 현재형 ‘~다’로 쓴다. ‘했다’가 아니라 ‘한다’.
${least ? `- 분량: 문장을 ${Math.ceil(least / Math.max(12, sentence))}개 넘게 써서 ${least}자를 꼭 넘긴다. 본보기 글보다 훨씬 길다. 움직임, 소리, 상대의 반응을 더 잘게 나누어 쓴다.\n` : ''}- 문단: 한 덩어리로 쓰지 말고 문단 사이마다 \\n\\n을 넣는다.
- 부르는 말: 문체가 1인칭이어도 서술에 ‘나’를 쓰지 않는다. 속말도 ‘당신’의 생각으로 전한다.
- 본보기 글에 나온 비유와 표현은 다시 쓰지 않는다. 비유가 필요하면 이 장면의 물건으로 새로 만든다.
- 대사: 그 자리에 있는 사람의 말은 풀어서 전하지 말고 큰따옴표 안에 그 사람의 말투로 직접 쓴다. 대사는 줄을 따로 쓴다.`;

// What an answer looks like when the AI did not want to tell the scene
const wasRefused = err => /SAFETY|PROHIBITED|BLOCKLIST|RECITATION|OTHER|JSON/i.test(err?.message || '');

/** options.style: what the author sent out; without it the game's own style speaks. options.darkness: what the player chose.
 * options.mix: how much of each flavour of telling the author wants. options.likes: what the player liked.
 * The answer carries writing: { ways, due, faults, isAgain, keep }; keep is what the game remembers of it. */
export async function requestAITurn(world, state, userAction, settings, roll = null, options = {}) {
  const historySummary = state.log
    .filter(e => e.type === 'player' || e.type === 'narrator')
    .slice(-6)
    .map(entry => `${entry.type === 'player' ? '플레이어' : '서사'}: ${world.story ? stripGameNotes(entry.text) : entry.text}`)
    .join('\n');

  const narrativeLength = options.narrativeLength || 'novel';
  // The style, for the kind of scene this turn is. A style that has nothing for it leaves the scene to the game's own
  const verdict = world.story && isOpen(state) ? judgeStoryTurn(world, state, userAction, options.choiceMeta, roll) : null;
  const kinds = verdict ? sceneKinds(state, verdict, userAction) : [];
  const style = options.style && kinds.some(k => options.style.scenes[k]) ? options.style : HOUSE_STYLE;
  const toldAs = kinds.length ? craftPrompt({ craft: state.story.open.finale ? style : settleStyle(style) }, '', { kinds, samples: 1 }) : '';
  const withChild = kinds.length > 0 && isChildHere(state);
  const level = kinds.length ? darknessOf(options.darkness || DARK_DEFAULT, { kinds, isChildHere: withChild, foe: state.story.open.event?.type }) : null;
  const numbers = toldAs && style.scenes[kinds.find(k => style.scenes[k])].numbers;
  // In the open world a turn is written to be read on: what must happen in it is said last
  const isWon = roll ? /success/.test(roll.outcome) : true;
  const isHard = ['battle', 'horror'].includes(kinds[0]); // These say themselves what a scene of theirs must hold
  const grips = kinds.length && !state.story.open.finale ? { hasPeople: kinds.includes('talk') || Boolean(state.story.open.event?.foe) || getScene(world, state.story).npcs.length > 0, length: gripLength(narrativeLength, Boolean(roll)) } : null;
  // The place is the one the player comes to, not the one that was left
  const open = grips && { ...state.story.open, spot: verdict.fx?.made?.id || verdict.fx?.spot || state.story.open.spot };
  const near = grips ? peopleAt(world, state, verdict) : [];
  if (grips && (verdict.fx?.spot || verdict.fx?.made)) grips.hasPeople = near.length > 0 || Boolean(state.story.open.event?.foe);
  // A story of several turns goes on, unless something greater happens
  const tale = grips && planTale({ open, turn: state.turn, text: userAction, people: near, isWon, isBusy: kinds[0] === 'battle' || withChild || Boolean(open.event || verdict.fx?.event || verdict.reveal) || (open.fight && state.turn - open.fight.turn === 1) });
  const beat = beatOf(tale);
  const plan = grips && planScene({
    guide: world.story.plan?.first?.demon ? world.story.voiceName : '',
    hasTale: Boolean(tale), open, turn: state.turn, turnsTold: state.log.filter(e => e.type === 'narrator').length, kinds, numbers, mix: options.mix, likes: options.likes, isChildHere: withChild,
    where: open.piece !== null ? 'below' : grips.hasPeople ? 'person' : 'alone'
  });
  const voices = grips?.hasPeople ? near.filter(n => n.voice).slice(0, 3) : open && open.piece !== null ? [{ name: world.story.plan?.first?.demon ? world.story.voiceName : '머릿속 음성', voice: world.story.voice.voice }] : [];
  // Where the story goes: what this scene has to give, what has worn out, and what is known already
  const flow = grips && planFlow({
    hasTale: Boolean(tale), open, turn: state.turn, text: userAction, isHard, scenes: state.log.filter(e => e.type === 'narrator').map(e => e.text),
    where: open.piece !== null ? 'below' : grips.hasPeople ? 'person' : 'alone',
    names: [...state.npcs.map(n => n.name), state.playerName],
    near: open.piece !== null ? [] : spotsIn(open, spotOf(open, open.spot).city).filter(s => !s.isNest && s.id !== 'tomb' && s.id !== open.spot).map(s => s.name).slice(state.turn % 3),
    isRevealed: Boolean(verdict.reveal), isPaid: plan.due?.step === 'reason'
  });
  // A fight: which exchange this is, what the other one is like, and what stays broken afterwards
  const fight = grips && kinds[0] === 'battle' && !withChild ? planFight({ open: state.story.open, turn: state.turn, foe: foeToTell(state, verdict), isWon, isOver: Boolean(verdict.fx?.eventEnd || verdict.act?.type === 'fight'), hits: verdict.act?.type === 'fight' || !options.choiceMeta?.path || options.choiceMeta.path === 'demon' }) : null;
  const hurts = grips ? woundsInWords(open, state.turn, fight ? [...near, fight.foe] : near) : '';
  // The result the scene is written from is told in the same darkness
  const seenAt = dark => (kinds.length ? { ...state, story: { ...state.story, open: { ...state.story.open, dark } } } : state);
  const systemAt = dark => buildSystemPrompt(toldAs ? { ...world, hasStyle: true, before: tale?.shape ? TALE_FIELD : isNameless(tale) ? ASKER : '', after: grips ? [beat === 'pay' && TALE_END, FLOW_AFTER, fight && hurtField(fight), plan.canLeave && GRIP_AFTER].filter(Boolean).join('\n  ') : '' } : world, seenAt(dark), roll, userAction, narrativeLength, options.choiceMeta, toldAs && toldAs + darknessDirective(dark, { isChildHere: withChild, isShort: isBrief(kinds, state.story.open.event?.type), isCalm: !roll && !state.story.open.event && kinds[0] !== 'battle' }));
  const userAt = dark => `[최근 전개]\n${historySummary}\n\n[플레이어의 이번 난입 행동]\n${userAction}\n\n위 행동에 대한 다음 장면을 지정된 분량과 ${world.story ? '' : '4단 '}연출 규칙에 맞춰 JSON으로 ${grips ? '쓰세요' : '풍성하게 생성하세요'}.${toldAs ? gameStyleCheck(grips ? 0 : !roll ? 800 : { epic: 2000, fast: 500 }[narrativeLength] || 1200, (numbers?.sentence || 28) + 1) + (style === HOUSE_STYLE && (!grips || isHard) ? darkCheck(dark, kinds, isWon, !grips, fight ? { hasWound: !isWon || fight.hits } : null) : '') : ''}${grips ? gripCheck(state, { ...grips, hasPeople: grips.hasPeople || flow.gain === 'meet' || Boolean(tale), isFight: Boolean(fight), ways: [fight && fightInWords(fight), taleInWords(tale), beat !== 'back' && !fight && pastInWords(open, near), hurts, flowInWords(flow), planInWords(plan), ideasInWords(flow), taleIdeasInWords(tale)].filter(Boolean).join('\n'), opening: plan.opening, aside: plan.aside, steps: TALE_STEPS[beat], ending: TALE_ENDS[beat], isPaid: plan.due?.step === 'reason', voices: fight ? voices.map(v => ({ ...v, voice: voiceInFight(v.voice) })) : voices, isWon }) : ''}`;

  const tell = async (dark, wish = '') => {
    const res = await invokeGateway({ systemPrompt: systemAt(dark), userPrompt: userAt(dark) + wish, jsonMode: true, task: 'turn', settings });
    return res?.text ? parseAIJson(res.text) : null;
  };
  let answer;
  let toldAt = level;
  try {
    answer = await tell(level);
  } catch (err) {
    // A scene the AI would not tell is told once more, a step lighter, so that the game goes on
    if (!lighter(level) || !wasRefused(err)) throw err;
    toldAt = lighter(level);
    answer = await tell(toldAt);
  }
  if (!answer) return null;
  const before = state.log.filter(e => e.type === 'narrator').slice(-3).map(e => e.text).join('\n\n\n');
  const settle = told => {
    if (typeof told?.narrative !== 'string') return null;
    let text = grips ? callYou(dropOrders(closeSpeech(mendBreaks(told.narrative)), [...plan.ways, ...(open.wounds || []).map(w => ({ say: w.text }))])) : told.narrative;
    if (grips) text = dropEcho(text, before);
    if (numbers) text = splitLong(settleBreaks(text, numbers), numbers);
    return { ...told, narrative: text, ...(grips ? { ideas: taleIdeas(tale, freshIdeas(told.ideas, flow.worn)) } : {}), faults: grips ? checkText(text, { before, length: grips.length, ways: plan.ways, needsTalk: !isHard && (grips.hasPeople || open.piece !== null || flow.gain === 'meet'), isRevealed: Boolean(verdict.reveal) }) : [] };
  };
  let best = settle(answer);
  let isAgain = false;
  if (grips && best && isPoor(best.faults)) {
    // Told once more, and only then: a second telling costs as much as the first. Whatever goes wrong with it, the first one stands
    isAgain = true;
    const next = await tell(toldAt, wishesFor(best.faults)).then(settle, () => null);
    if (next && next.faults.length < best.faults.length) best = next;
  }
  if (!best) return answer;
  // For the game's own records: what the scene was told with, and what the check without an AI says
  const { faults, ...told } = best;
  return grips ? { ...told, writing: { ...plan, gain: flow.gain, tale: tale && { beat, who: tale.tale?.who || tale.who || tale.done?.who || null, shape: tale.shape?.id || null, pick: tale.pick || null }, worn: flow.worn, fight: fight && { round: fight.round, phase: fight.phase, kind: fight.foe.kind }, isAgain, faults, keep: { ...rememberScene(open, state.turn, plan, best.left), ...keepTale(open, state.turn, tale, best), ...keepFlow(open, state.turn, flow, best.fact), ...keepFight(open, state.turn, fight, { hurt: best.hurt, text: best.narrative }) } } } : told;
}

export function buildWholeBookExcerpt(rawText, maxChars = 32000) {
  const text = (rawText || '').trim();
  if (!text) return { excerpt: '', coverageLabel: '원고 없음', isFull: true };
  if (text.length <= maxChars) {
    return {
      excerpt: text,
      coverageLabel: `전권 100% 정독 분석 (${text.length.toLocaleString()}자)`,
      isFull: true
    };
  }

  const segments = 8;
  const segLen = Math.floor(maxChars / segments);
  const parts = [];
  for (let i = 0; i < segments; i++) {
    const ratio = i / (segments - 1);
    const maxStart = Math.max(0, text.length - segLen);
    const start = Math.floor(maxStart * ratio);
    const label = i === 0 ? '초반(0%)' : i === segments - 1 ? '후반(100%)' : `${Math.round(ratio * 100)}% 구간`;
    parts.push(`[${label}]\n${text.slice(start, start + segLen)}`);
  }

  return {
    excerpt: parts.join('\n\n...\n\n'),
    coverageLabel: `전권 8구간 균등 분석 (${maxChars.toLocaleString()}자 / 전체 ${text.length.toLocaleString()}자)`,
    isFull: false
  };
}

export async function requestAIStoryDnaExtraction(rawText, settings) {
  const text = (rawText || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (!text) return null;
  const { excerpt, coverageLabel } = buildWholeBookExcerpt(text, 18000);

  const systemPrompt = `당신은 웹소설 Story DNA 정밀 설정집 분석기입니다. 제공된 소설 원고를 정독하고 실제 고유명사(주인공, 등장인물, 세력, 지역), 능력 체계, 고유 용어, 문체 특징을 매우 구체적이고 정확하게 추출하세요. 동사·형용사·대명사를 인물이나 세력으로 오인식하지 마세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "genreTheme": "fantasy 또는 murim 또는 apocalypse",
  "genreLabel": "MARTIAL ARTS 또는 FANTASY 또는 OMNIVERSE 또는 APOCALYPSE 또는 ROMANCE 또는 SCI-FI",
  "pov": "1인칭 또는 3인칭",
  "mood": "분위기 키워드 (예: 비장·무협 · 다크·긴장감)",
  "styleGuide": "원고 문체의 호흡·어조·서술 특징 1문장 요약",
  "writingTraits": ["문체·묘사 특징 1", "대사·호흡 특징 2", "분위기·전개 특징 3"],
  "styleRules": ["작가 고유 집필 습관 1 (예: 문단은 1~2문장으로 짧게 줄바꿈)", "습관 2 (예: 감정 설명 대신 행동·감각 묘사 우선)", "습관 3 (예: 어미·대사 지문 리듬 특징)"],
  "worldRules": "이 소설의 능력 체계(무공/마법/시스템/경지 등)와 세계관 핵심 법칙 3~5문장",
  "glossary": ["고유 용어 1: 뜻", "고유 용어 2: 뜻", "고유 용어 3: 뜻"],
  "protagonist": {
    "name": "주인공 실제 이름",
    "title": "별호/신분/직업",
    "appearance": "외형·체격·눈빛·복장·무기·풍기는 분위기 아주 구체적 묘사 2~4문장. 어떤 장면에서 드러났는지 포함",
    "personality": "겉성격과 내면·행동 습관·감정선 아주 구체적 묘사 2~4문장. 어떤 장면에서 드러났는지 포함",
    "speechStyle": "주인공의 고유 말투·어미·말버릇",
    "sampleQuote": "원작 느낌을 살린 주인공 대표 대사 1줄",
    "ability": "주력 무공/마법/전투 스타일 구체적 설명",
    "motivation": "주인공의 핵심 목표 또는 동기 1줄",
    "secret": "숨긴 비밀·트라우마·약점 1줄"
  },
  "premise": "누가 무엇을 바라고 무엇이 막는 이야기인지 이름을 넣어 구체적으로 2~3문장",
  "originalFate": "원작의 핵심 위기 및 타임라인 경고 1문장",
  "regions": ["실제 등장 지역 최대 5개"],
  "factions": [
    {
      "name": "세력명",
      "alignment": "정파/사파/중립/적대/광신 중 택1",
      "territory": "주요 거점·영토",
      "doctrine": "핵심 교리·규율·상징",
      "summary": "이 세력의 목적·전투력·분위기 아주 구체적 묘사 2~4문장. 어떤 장면에서 드러났는지 포함"
    }
  ],
  "npcs": [
    {
      "name": "실제 인물 이름",
      "rank": "주연 / 조연 / 적 / 단역 중 하나",
      "role": "직위/직업/역할",
      "faction": "소속 세력",
      "appearance": "외형·인상·복장·특징 구체적 묘사 2~4문장. 어떤 장면에서 드러났는지 포함",
      "personality": "겉성격 vs 속내·행동 습관 구체적 묘사 2~4문장. 어떤 장면에서 드러났는지 포함",
      "speechStyle": "고유 말투·어미·말버릇",
      "sampleQuote": "이 캐릭터 특유의 대표 대사 1줄",
      "ability": "주력 능력·무공·특기",
      "goal": "핵심 욕망 또는 목표 1줄",
      "secret": "숨긴 비밀·약점·서브텍스트 1줄"
    }
  ],
  "skills": [
    {"name": "이름이 있는 무공·무기·마법·이능력·영물·신조", "kind": "무공 / 무기 / 마법 / 이능력 / 영물 / 신조·교리 / 도구 중 하나", "effect": "효과 2문장", "owner": "쓰는 인물", "faction": "이어 온 세력"}
  ],
  "initialChoices": [
    {"text": "원작 상황에 맞는 구체적 난입 선택지 1", "hint": "영향력(INF) DC 12", "tag": "trust", "stat": "INF", "dc": 12},
    {"text": "원작 상황에 맞는 구체적 난입 선택지 2", "hint": "감각(SNS) DC 13", "tag": "investigate", "stat": "SNS", "dc": 13},
    {"text": "원작 상황에 맞는 구체적 난입 선택지 3", "hint": "무력(PWR) DC 14", "tag": "fight", "stat": "PWR", "dc": 14}
  ]
}`;

  const userPrompt = `[소설 원고 발췌]\n${excerpt}`;
  const look = () => invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'dna', settings });
  let res = await look();
  if (!res?.text) return null;
  let parsed;
  try { parsed = parseAIJson(res.text); } catch {
    res = await look(); // the answer broke off or was mixed up: one more try
    parsed = parseAIJson(res?.text);
  }
  return { ...parsed, _coverageLabel: coverageLabel, _modelUsed: res.modelUsed || '' };
}

export const ACT_BLUEPRINTS_10K = [
  {
    actNo: 1,
    totalActs: 4,
    label: '1막 · 도입·발단',
    instruction: '배경의 오감각 묘사, 주인공의 현재 상황과 목표, 불길한 징조와 첫 조우를 깊이 있게 전개하세요. 아직 사건을 끝내지 말고 긴장을 끌어올리며 다음 막으로 넘기세요.'
  },
  {
    actNo: 2,
    totalActs: 4,
    label: '2막 · 전개·대치·전초전',
    instruction: '등장인물 간의 팽팽한 대사 티키타카, 단서·음모 파악, 적대 세력과의 첫 대치 및 전초전(탐색 공방)을 구체적으로 묘사하세요. 아직 결말을 내지 마세요.'
  },
  {
    actNo: 3,
    totalActs: 4,
    label: '3막 · 본격 격전·초식 공방',
    instruction: '본격적인 격전과 위기를 한 합 한 합 슬로우 모션처럼 세밀하게 전개하세요. 보법·거리·기운/마력 응집·무기 궤적·파열음·회피·부상·거친 호흡·심리전을 절대 요약하지 말고 극대화해 묘사하세요.'
  },
  {
    actNo: 4,
    totalActs: 4,
    label: '4막 · 결착·반전·절단신공',
    instruction: '결정적 반전과 필살기/기지로 전투나 위기를 극적으로 결착 짓고, 여파와 대가, 그리고 다음 화를 누르지 않고는 못 배기는 강렬한 절단신공(클리프행어)으로 회차를 마무리하세요.'
  },
  {
    actNo: 5,
    totalActs: 5,
    label: '보너스 막 · 여파·새 떡밥',
    instruction: '직전 결착의 여파를 수습하는 인물들의 대사·심리 변화, 숨겨진 진실의 단서, 그리고 더 거대한 다음 위기를 암시하는 소름 돋는 엔딩 훅으로 분량을 풍성하게 완성하세요.'
  }
];

export async function requestAIDraftPrologue(draftInput, settings, options = {}) {
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const styleStrength = options.styleStrength || 'strong';
  const passages = Array.isArray(persona.samplePassages) && persona.samplePassages.length
    ? `\n\n[원작 문체 Few-shot 레퍼런스 문단 — 사건/내용은 절대 베끼지 말고, 문장 길이·줄바꿈 빈도·어미(~했다/~였다)·비유·대사 호흡만 이 문단들과 똑같이 복제하세요]\n${persona.samplePassages.map((p, i) => `--- 샘플 ${i + 1} ---\n${p}`).join('\n')}`
    : persona.sampleLines?.length
    ? `\n참고 원고 문장 샘플:\n- ${persona.sampleLines.join('\n- ')}`
    : '';
  const traits = Array.isArray(persona.writingTraits) && persona.writingTraits.length
    ? `\n문체 핵심 특징: ${persona.writingTraits.join(' / ')}`
    : '';
  const styleRules = Array.isArray(persona.styleRules) && persona.styleRules.length
    ? `\n작가 고유 문체 복제 규칙:\n- ${persona.styleRules.join('\n- ')}`
    : '';
  const fusionHint = Array.isArray(persona.fusionRecipe) && persona.fusionRecipe.length
    ? `\n[AI 최적 시너지 역할 배분]\n${persona.fusionRecipe.map(r => `- ${r.role}: ${r.adopted}`).join('\n')}`
    : '';
  const worldRules = persona.worldRules
    ? `\n세계관 능력 체계: ${persona.worldRules}`
    : '';
  const glossary = Array.isArray(persona.glossary) && persona.glossary.length
    ? `\n세계관 고유 용어: ${persona.glossary.join(', ')}`
    : '';

  const strongStyleDirective = styleStrength === 'strong'
    ? `\n[고강도 문체 복제 지침]\n- ${passages ? '레퍼런스 문단' : hasCraft(persona) ? '[문체]에 적힌 방식과 본보기 글' : '위에 적은 문체 특징'}의 문장 길이, 줄바꿈 리듬, 대사 비중, 어미를 따르되 문장은 새로 쓰세요.\n- 뻔한 AI 상투어("순간 정적이 흘렀다", "~인 듯했다", "마치 ~처럼", "알 수 없는 기운", "심장이 두근거렸다", 설명적 요약 문장) 사용을 엄격히 금지합니다.\n- 감정을 설명하지 말고 행동·시선·소리·질감 등 감각 묘사와 짧은 대사로 보여주세요.`
    : `\n[자연스러운 문체 참고 지침]\n- 원작의 분위기와 시점을 자연스럽게 살리면서 가독성 좋게 집필하세요.`;

  // Opt-in memory injection (only included when user explicitly selected them)
  const injectLines = [];
  if (options.includeProtagonist && persona.protagonist?.name) {
    const pr = persona.protagonist;
    injectLines.push(
      `- [주인공 투입] ${pr.name} (${pr.title || '주인공'}) | 말투: ${pr.speechStyle || '원작 어조'} | 능력: ${pr.ability || '특기'} | 동기: ${pr.motivation || ''}`
    );
  }
  if (Array.isArray(options.selectedFactions) && options.selectedFactions.length) {
    for (const f of options.selectedFactions) {
      if (typeof f === 'string') injectLines.push(`- [세력 투입] ${f}`);
      else injectLines.push(`- [세력 투입] ${f.name} (${f.alignment || '세력'}): ${f.summary || ''}`);
    }
  }
  if (Array.isArray(options.selectedNpcs) && options.selectedNpcs.length) {
    for (const n of options.selectedNpcs) {
      injectLines.push(
        `- [인물 투입] ${n.name} (${n.role || '인물'} · ${n.faction || '무소속'}) | 성격: ${n.personality || ''} | 목표: ${n.goal || ''}`
      );
    }
  }
  if (options.authorNote) {
    injectLines.push(`- [✍️ 작가 직접 집필 지시 & 필수 대사 — 최우선 반영] ${options.authorNote}`);
  }
  if (options.sceneDirective) {
    injectLines.push(`- [장면 연출 지시] ${options.sceneDirective}`);
  }
  if (options.originalAdapt && injectLines.length) {
    injectLines.push('- [각색 규칙] 투입된 인물·세력에서는 흔한 역할만 가져오세요. 이름, 성격, 말투, 사연, 관계, 능력은 모두 새로 만들어 원작이 떠오르지 않게 쓰세요.');
  }

  const injectBlock = injectLines.length
    ? `\n\n[사용자가 이번 장면에 투입 요청한 기억 설정 — 반드시 자연스럽게 등장시키세요]\n${injectLines.join('\n')}`
    : '';

  const memoryLines = [];
  if (options.longFormContext) {
    memoryLines.push(options.longFormContext);
  }
  if (Array.isArray(options.storyMemory?.summaries) && options.storyMemory.summaries.length) {
    memoryLines.push(`[지금까지의 핵심 전개 기억]\n- ${options.storyMemory.summaries.join('\n- ')}`);
  }
  if (Array.isArray(options.storyMemory?.foreshadowing) && options.storyMemory.foreshadowing.length) {
    memoryLines.push(`[미해결 복선 — 자연스럽게 암시하거나 회수하세요]\n- ${options.storyMemory.foreshadowing.join('\n- ')}`);
  }
  const memoryBlock = memoryLines.length ? `\n\n${memoryLines.join('\n\n')}` : '';

  const isContinue = options.mode === 'continue' && (draftInput.prologue || '').trim().length > 0;
  const chapterLabel = options.chapterTitle || `제${options.chapterNumber || 1}화`;
  const lengthMode = options.draftLength || 'standard';
  const actPlan = options.actPlan || null;
  const lengthSpec =
    actPlan
      ? {
          label: '공백 포함 2,600~3,400자 (최소 2,400자 이상, 18~26문단)',
          detail: `[연쇄 집필 ${actPlan.label}] ${actPlan.instruction} 절대로 짧게 요약하거나 일찍 끝내지 마세요.`
        }
      : lengthMode === 'long'
      ? { label: '공백 포함 3,800~5,000자 (최소 3,500자 이상, 20~30문단)', detail: '장면 전환, 대화 티키타카, 심리·감각·전투 공방 묘사를 아끼지 말고 상업 연재 웹소설 1화 분량으로 아주 길고 풍성하게 집필하세요. 절대로 요약하거나 일찍 끝내지 마세요.' }
      : lengthMode === 'scene'
      ? { label: `공백 포함 ${options.sceneLength}자`, detail: '게임의 한 칸에 들어갈 글입니다. 이 길이를 넘기지 말고, 소개에 적힌 [지금 쓰는 글]만 완결되게 쓰세요.' }
      : lengthMode === 'short'
      ? { label: '공백 포함 900~1,300자 (6~9문단)', detail: '밀도 있고 속도감 있게 한 장면을 완성하세요.' }
      : { label: '공백 포함 2,200~3,000자 (최소 2,000자 이상, 14~20문단)', detail: '도입 → 탐색/대화 → 갈등 심화 → 클라이맥스·절단신공까지 충분한 호흡과 대사, 감각 묘사를 담아 상업 웹소설 1화답게 풍성하게 집필하세요.' };

  const combatDetailRule = `\n[⚔️ 고밀도 전투 · 액션 · 대치 연출 규칙 (요약 절대 금지)]\n- "치열하게 싸웠다", "수십 합을 겨뤘다", "금세 제압했다" 같은 요약 문장을 절대 쓰지 마세요.\n- 전투·대치 장면에서는 반드시 (1) 보법과 거리 재기 → (2) 내공·마력·기운의 응집과 파동 → (3) 무기·초식·마법의 궤적과 파열음 → (4) 상대의 방어·회피·반격·지형 활용 → (5) 타격감·부상·거친 호흡·심리전까지 한 합 한 합 영화처럼 구체적으로 묘사하세요.`;

  const tensionSpec = TENSION_CURVES[options.tensionCurve] || TENSION_CURVES.wave;
  const causalAndTensionRule = `\n[📈 긴장감 곡선 (${tensionSpec.label}) & 🔗 인과관계 추론 규칙]\n- ${tensionSpec.directive}\n- 이전 화의 사건과 인물들의 욕망이 이번 화의 선택과 갈등으로 논리적 인과관계를 이루며 자연스럽게 이어지게 설계하세요.`;
  const proseCraftRule = buildProseCraftDirective({
    cliffhangerStyle: options.cliffhangerStyle || 'twist',
    povCharacter: options.povCharacter || '',
    showDontTell: options.showDontTell !== false,
    actNo: actPlan?.actNo || 0,
    lastChapterEnding: !isContinue ? (options.lastChapterEnding || '') : ''
  });
  const humanizerRule = buildHumanizerPromptDirective({
    ...(options.authorImprint || {}),
    chapterCostNote: options.chapterCostNote || ''
  });
  const studioDestinyRule = options.studioDestiny ? buildDestinyPromptDirective(options.studioDestiny) : '';

  const beatRule = `\n[프로 웹소설 2단계 집필 구조 & 분량 엄수]\n- 목표 분량: **${lengthSpec.label}**. ${lengthSpec.detail}\n- 집필 전 내부적으로 장면 목표 → 인물 간 대사와 갈등·위기 상승 → 몰입감 있는 엔딩 훅을 설계한 뒤 본문으로 풀어내세요.\n- [인물 생존 · 상태 장부]에 '사망'으로 기록된 인물은 절대 살려서 재등장시키지 마세요.${causalAndTensionRule}${proseCraftRule}${humanizerRule}${studioDestinyRule}${persona.craft?.scenes?.battle ? '\n[전투] "치열하게 싸웠다"처럼 요약하지 말고 한 합씩 보여 주세요. 쓰는 방식은 [문체]의 전투 장면을 따르세요.' : combatDetailRule}`;
  // Which scene is written decides which part of the style is told
  const about = [options.sceneDirective, options.authorNote, actPlan?.label, actPlan?.instruction, isContinue ? draftInput.prologue.trim().slice(-1200) : ''].filter(Boolean).join('\n');
  const whole = !actPlan && lengthMode !== 'scene' && lengthMode !== 'short';
  const systemPrompt = (isContinue
    ? `당신은 한국어 상업 웹소설 베스트셀러 작가입니다. 제공된 기존 본문(${chapterLabel})의 흐름과 장편 기억장부, 원작 문체 페르소나 DNA를 완벽히 이어받아 다음 장면을 **${lengthSpec.label}** 분량으로 깊이 있고 풍성하게 집필하세요. 앞 내용을 반복하지 말고 마크다운이나 설명 없이 소설 본문만 출력하세요.`
    : `당신은 한국어 상업 웹소설 베스트셀러 작가입니다. 장편 기억장부와 원작 문체 페르소나 DNA, 레퍼런스 문단의 필체를 그대로 재현하여 ${chapterLabel} 본문을 **${lengthSpec.label}** 분량으로 깊이 있고 풍성하게 작성하세요. 마크다운이나 설명 없이 소설 본문만 출력하세요.`) + beatRule + strongStyleDirective + lineBreakRule(persona);

  const prevContext = isContinue
    ? `\n\n[기존 본문 마지막 부분 — 이 바로 뒤를 이어 쓰세요]\n${draftInput.prologue.trim().slice(-1500)}`
    : '';

  const userPrompt = `제목: ${draftInput.title}
추출된 문체 페르소나 DNA: ${persona.styleGuide || draftInput.personaTone || '몰입감 있는 웹소설 문체'}${traits}${styleRules}${fusionHint}${worldRules}${glossary}${passages}${craftPrompt(persona, about, { whole, samples: 2 })}
시점: ${draftInput.pov}
장르: ${draftInput.genreLabel}
소개: ${draftInput.premise}
주요 지역: ${(draftInput.regions || []).join(', ')}
주요 등장인물: ${(draftInput.npcs || []).map(n => `${n.name}(${n.role})`).join(', ')}
원작 타임라인 경고: ${draftInput.originalFate}${memoryBlock}${injectBlock}${prevContext}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  const text = res?.text ? res.text.trim() : null;
  return text && hasCraft(persona) ? fitToStyle(text, numbersFor(persona, about, whole), draftInput, settings) : text;
}

/** One JSON answer for prompts made elsewhere. Null when AI is turned off. */
export async function requestAIJson({ systemPrompt, userPrompt }, settings, task = 'plan') {
  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task, settings });
  return res?.text ? parseAIJson(res.text) : null;
}

/** The same with its price: { answer, won }. answer is null when what came could not be read; it was paid for all the same. */
export async function requestAIMetered({ systemPrompt, userPrompt }, settings, task) {
  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task, settings });
  if (!res) throw new Error('AI 설정이 꺼져 있습니다.');
  let answer = null;
  try { answer = parseAIJson(res.text); } catch { /* broke off */ }
  return { answer, won: wonOf({ usage: res.usage, modelUsed: res.modelUsed, letters: [systemPrompt.length + userPrompt.length, (res.text || '').length] }) };
}

export function mergeStoryMemory(prev = { summaries: [], foreshadowing: [] }, update = {}) {
  const summaries = [...(prev.summaries || [])];
  const foreshadowing = [...(prev.foreshadowing || [])];
  if (update.summaryUpdate && typeof update.summaryUpdate === 'string') {
    const clean = update.summaryUpdate.trim();
    if (clean && !summaries.includes(clean)) summaries.push(clean);
  }
  if (Array.isArray(update.foreshadowing)) {
    for (const f of update.foreshadowing) {
      const clean = String(f || '').trim();
      if (clean && !foreshadowing.includes(clean)) foreshadowing.push(clean);
    }
  }
  return {
    summaries: summaries.slice(-6),
    foreshadowing: foreshadowing.slice(-6)
  };
}

export async function requestAIPlotSuggestions(draftInput, settings, options = {}) {
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const currentText = (draftInput.prologue || '').trim().slice(-2000);
  const selectedNames = [
    options.includeProtagonist && persona.protagonist?.name ? `주인공:${persona.protagonist.name}` : '',
    ...(options.selectedFactions || []).map(f => `세력:${typeof f === 'string' ? f : f.name}`),
    ...(options.selectedNpcs || []).map(n => `인물:${n.name}`)
  ].filter(Boolean).join(', ');

  const systemPrompt = `당신은 베스트셀러 웹소설 공동작가이자 플롯 디렉터입니다. 현재 집필 중인 소설의 흐름을 분석하고, 앞 사건 1줄 요약과 미해결 복선, 그리고 다음으로 이어갈 수 있는 매력적인 전개 방향 3갈래(① 액션·충돌 ② 반전·음모 ③ 인물·심리)를 제안하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "summaryUpdate": "현재 본문 핵심 사건 1줄 요약",
  "foreshadowing": ["미해결 복선 또는 떡밥 1", "미해결 복선 2"],
  "branches": [
    {"type": "액션·충돌", "title": "전개 제목 (15자 이내)", "pitch": "구체적인 다음 장면 전개 방향 1~2문장", "hook": "독자를 붙잡을 긴장/반전 포인트 1줄"},
    {"type": "반전·음모", "title": "전개 제목 (15자 이내)", "pitch": "구체적인 다음 장면 전개 방향 1~2문장", "hook": "독자를 붙잡을 긴장/반전 포인트 1줄"},
    {"type": "인물·심리", "title": "전개 제목 (15자 이내)", "pitch": "구체적인 다음 장면 전개 방향 1~2문장", "hook": "독자를 붙잡을 긴장/반전 포인트 1줄"}
  ]
}`;

  const userPrompt = `제목: ${draftInput.title}
장르: ${draftInput.genreLabel} | 시점: ${draftInput.pov}
세계관 소개: ${draftInput.premise}
능력 체계: ${persona.worldRules || '일반'}
투입 선택된 설정: ${selectedNames || '없음'}
기존 기억 요약: ${(options.storyMemory?.summaries || []).join(' / ') || '없음'}
기존 미해결 복선: ${(options.storyMemory?.foreshadowing || []).join(' / ') || '없음'}
[현재까지 쓴 본문]
${currentText || '(아직 본문 없음 — 1화 오프닝 3갈래를 제안하세요)'}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

const REWRITE_MODE_PROMPTS = {
  tension: '긴장감·박진감·처절함을 2배로 끌어올리세요. 문장을 1~2줄의 날카롭고 속도감 있는 단문 호흡으로 다듬고, 서스펜스와 압박감을 극대화하세요.',
  dialogue: '인물들의 대사에 생동감과 개성(고유 말투, 숨은 의도, 날카로운 티키타카)을 불어넣고, 설명적인 지문을 줄여 대사 맛을 살리세요.',
  sensory: '추상 감정어("분노했다", "긴장됐다")를 제거하고 시각·청각·후각·촉각·신체 반응(Show, Don\'t Tell) 디테일로 2배 풍성하게 확장하세요.',
  tighten: '핵심 사건·대사·임팩트는 그대로 살리면서 중복 수식어, 늘어진 설명, 군더더기 문장을 과감히 압축해 웹소설 전개 속도를 확 끌어올리세요.',
  style: '사건과 의미는 유지하되, 원작 문체 페르소나 DNA와 레퍼런스 문단의 호흡·줄바꿈·어미 리듬에 맞춰 프로 작가 필체로 전면 퇴고하세요.'
};

/**
 * Holds a new draft against the measured style. Line breaks are set right at no cost; a draft whose sentences are far off
 * is written over once, and the closer one of the two stays.
 */
async function fitToStyle(text, numbers, draftInput, settings) {
  const draft = settleBreaks(text, numbers);
  const notes = compareStyle(numbers, draft);
  if (!notes.some(n => /^(?:문장이|짧게 끊는)/.test(n)) || draft.length > 7000) return draft;
  const again = await requestAIRewriteText(draft, 'style', draftInput, settings, { notes }).catch(() => null);
  if (!again || again.length < draft.length * 0.7) return draft;
  const second = settleBreaks(again, numbers);
  return compareStyle(numbers, second).length < notes.length ? second : draft;
}

export async function requestAIRewriteText(targetText, rewriteMode, draftInput, settings, extra = {}) {
  const text = (targetText || '').trim();
  if (!text) return null;
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const modeRule = REWRITE_MODE_PROMPTS[rewriteMode] || REWRITE_MODE_PROMPTS.style;
  const refPassage = persona.samplePassages?.[0]
    ? `\n[원작 문체 레퍼런스 문단]\n${persona.samplePassages[0].slice(0, 420)}`
    : '';
  const styleRules = Array.isArray(persona.styleRules) && persona.styleRules.length
    ? `\n작가 고유 문체 규칙: ${persona.styleRules.join(' / ')}`
    : '';
  const povRule = extra.povCharacter
    ? `\n- 시점 잠금(POV): 오직 '${extra.povCharacter}'의 시선 안에서만 서술하세요.`
    : '';
  const surroundHint = (extra.contextBefore || extra.contextAfter)
    ? `\n[앞뒤 문맥 참고 — 자연스럽게 이어지되 오직 [퇴고할 원문] 부분만 대체 출력하세요]\n앞 문맥: ${(extra.contextBefore || '(없음)').slice(-240)}\n뒤 문맥: ${(extra.contextAfter || '(없음)').slice(0, 240)}`
    : '';

  const systemPrompt = `당신은 베스트셀러 웹소설 수석 편집자입니다. 아래 편집 지침에 따라 [퇴고할 원문] 구간만 수준 높게 정밀 수술(퇴고)하세요.
- 편집 지침: ${modeRule}${povRule}
- 뻔한 AI 상투어("순간 정적이 흘렀다", "~인 듯했다", "마치 ~처럼") 금지.
- 원본의 사건과 인물은 유지하고, 마크다운이나 해설 없이 퇴고된 소설 본문만 출력하세요.`;

  const userPrompt = `시점: ${draftInput.pov} | 문체 DNA: ${persona.styleGuide || '웹소설 문체'}${styleRules}${refPassage}${craftPrompt(persona, text, { samples: 1 })}${extra.notes?.length ? `\n[세어 본 결과. 이것을 고치세요]\n- ${extra.notes.join('\n- ')}` : ''}${surroundHint}

[퇴고할 원문]
${text}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}

const FUSION_ROLE_LABELS = {
  auto: '🤖 AI 자동 최적 배분',
  style: '⚔️ 문체·액션 호흡 담당',
  dialogue: '💬 대사·캐릭터 톤 담당',
  world: '🏛️ 세계관·세력·법칙 담당',
  atmosphere: '🕯️ 분위기·긴장감·공포감 담당'
};

export async function requestAIPersonaFusion(personas = [], settings, mixPlan = []) {
  if (!Array.isArray(personas) || personas.length < 2) return null;
  personas = personas.map(withoutSource);
  const planById = new Map((mixPlan || []).map(m => [m.memoryId, m]));
  const totalW = personas.reduce((acc, p) => acc + (Number(planById.get(p.memoryId)?.weight) || 50), 0) || 100;
  const profilesText = personas
    .map((p, idx) => {
      const passages = (p.samplePassages || p.sampleLines || []).slice(0, 2).join('\n');
      const m = planById.get(p.memoryId);
      const roleLabel = FUSION_ROLE_LABELS[m?.role] || FUSION_ROLE_LABELS.auto;
      const pct = Math.round(((Number(m?.weight) || 50) / totalW) * 100);
      return `[책 ${idx + 1}: ${p.sourceTitle || p.label} — 작가 지정 역할: ${roleLabel} / 반영 비중: ${pct}%]
- 시점: ${p.pov} | 호흡: ${p.pacing} | 분위기: ${p.mood}
- 문체 가이드: ${p.styleGuide || ''}
- 문체 특징: ${(p.writingTraits || []).join(', ')}
- 작가 습관: ${(p.styleRules || []).join(', ')}
- 세계관 법칙: ${p.worldRules || ''}
- 원작 문단 샘플:\n${passages}`;
    })
    .join('\n\n');

  const systemPrompt = `당신은 베스트셀러 웹소설 문체 페르소나 융합 디렉터입니다.
제공된 여러 책(예: 판타지, 무협, 공포 등)의 문체 DNA와 샘플을 정밀 비교하여, 각 책에서 가장 뛰어난 무기(예: ⚡ 호흡·액션 / 🕯️ 분위기·긴장감 / 💬 대사·캐릭터 / 🏰 세계관·스케일)를 스스로 진단하고 자동으로 최적의 역할을 배분하세요.
서로 다른 장르나 시점이 충돌하지 않도록 시점을 하나로 통일하고, 이질적인 능력 체계도 하나의 자연스러운 통합 법칙으로 교통정리하여 최상급 오리지널 '완전체 작가 페르소나'를 설계하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "pov": "1인칭 또는 3인칭 (이 조합에 가장 잘 어울리는 통일 시점)",
  "mood": "융합된 분위기 키워드 (예: 다크·괴담 무협 · 웅장한 판타지)",
  "synergySummary": "이 책들의 조합이 왜 최상의 시너지를 내는지 1문장 요약",
  "fusionRecipe": [
    {"book": "책 이름", "role": "자동 배정 역할 (예: ⚡ 호흡·액션)", "adopted": "이 책에서 채택한 핵심 강점 1줄"}
  ],
  "styleGuide": "각 책의 장점만 결합한 완전체 문체 핵심 가이드 1~2문장",
  "writingTraits": ["융합 문체 특징 1", "융합 문체 특징 2", "융합 문체 특징 3", "융합 문체 특징 4"],
  "styleRules": ["완전체 집필 규칙 1", "완전체 집필 규칙 2", "완전체 집필 규칙 3", "완전체 집필 규칙 4"],
  "worldRules": "서로 다른 장르의 능력 체계를 충돌 없이 하나로 통합한 세계관 핵심 법칙 1~2문장"
}`;

  const userPrompt = `[융합 대상 페르소나 ${personas.length}종]\n${profilesText}`;
  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'dna', settings });
  if (!res?.text) return null;
  const parsed = parseAIJson(res.text);
  return { ...parsed, _modelUsed: res.modelUsed || '' };
}

export async function requestAIChapterMemorySync(chapterNo, chapterTitle, chapterText, bible, settings) {
  const text = (chapterText || '').trim();
  if (!text) return null;
  const openClues = (bible?.foreshadowing || []).filter(f => !f.resolved).map(f => f.text);

  const systemPrompt = `당신은 장편 웹소설 설정 감수자(Story Bible 기록관)입니다. 제공된 회차 본문을 읽고, 다음 화 집필 시 절대 잊어서는 안 될 핵심 사건 요약, 등장인물 상태 변화(생존/부상/실종/사망, 위치, 아이템, 관계), 새로 깔린 복선, 회수된 기존 복선, 세계 변화를 간결하고 정확하게 JSON으로 추출하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "summary": "이번 화 핵심 사건 1~2문장 요약",
  "characterUpdates": [
    {"name": "인물명", "status": "생존 또는 부상 또는 실종 또는 사망", "note": "위치·보유 아이템·관계 변화 1줄", "voice": "이 인물의 고유 말투 특징 (예: 단호한 반말, 차분한 존댓말)", "subtext": "숨겨진 속내나 욕망 1줄"}
  ],
  "newForeshadowing": ["새로 등장한 미해결 복선/떡밥"],
  "resolvedClues": ["이번 화에서 해결된 기존 복선 문구"],
  "worldChanges": ["세계/세력에 일어난 중요한 변화"]
}`;

  const userPrompt = `[회차 정보] ${chapterNo}화 (${chapterTitle})
[기존 미해결 복선 목록]
${openClues.length ? openClues.map(c => `- ${c}`).join('\n') : '없음'}

[이번 화 본문]
${text.slice(0, 6000)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAISelfReflectionPolish(draftText, draftInput, settings) {
  const text = (draftText || '').trim();
  if (!text) return null;
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const styleRules = Array.isArray(persona.styleRules) && persona.styleRules.length
    ? `\n작가 고유 문체 규칙: ${persona.styleRules.join(' / ')}`
    : '';
  const refPassage = persona.samplePassages?.[0]
    ? `\n[원작 문체 레퍼런스]\n${persona.samplePassages[0].slice(0, 380)}`
    : '';

  const systemPrompt = `당신은 대한민국 최정상급 웹소설 수석 편집자입니다. 아래 1차 초안을 (1) 사건 인과관계·개연성, (2) 긴장감과 전투·대사 생동감, (3) 원작 문체 페르소나 싱크로, (4) AI 상투어·중복 문장 제거 관점에서 스스로 비평한 뒤, 분량을 줄이지 말고 한 단계 더 날카롭고 몰입감 있는 최종 완성본으로 전면 퇴고하세요.
마크다운이나 비평 해설 없이 오직 최종 완성된 소설 본문만 출력하세요.`;

  const userPrompt = `제목: ${draftInput.title} | 시점: ${draftInput.pov}
문체 DNA: ${persona.styleGuide || '웹소설 문체'}${styleRules}${refPassage}${craftPrompt(persona, text, { whole: true, samples: 1 })}

[1차 초안 — 자가 비평 후 최종본으로 끌어올리세요]
${text.slice(0, 7500)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}

export async function requestAIConsistencyAudit(chapterText, bible, draftInput, settings) {
  const text = (chapterText || '').trim();
  if (!text) return null;
  const deadList = (bible?.characterStates || []).filter(c => c.status === '사망').map(c => c.name);
  const pins = (bible?.canonPins || []).join(' / ') || '없음';
  const recentSums = (bible?.chapterSummaries || []).slice(-6).map(s => `${s.chapterNo}화: ${s.summary}`).join('\n') || '없음';

  const systemPrompt = `당신은 장편 웹소설 설정 모순·개연성 전문 감수자입니다. 제공된 회차 본문을 장편 기억장부(Story Bible)와 비교해 개연성, 긴장감, 문체 밀도, 설정 일관성을 냉정하게 채점하고, 발견된 모순·캐릭터 붕괴·반복 표현과 구체적 수정안을 JSON으로 보고하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "overallScore": 0에서 100 사이 정수,
  "scores": {"causality": 0~100, "tension": 0~100, "style": 0~100, "consistency": 0~100},
  "issues": [
    {"severity": "error 또는 warn", "title": "문제 요약", "detail": "구체적 원인", "fix": "추천 수정 방향 1줄"}
  ],
  "strengths": ["잘 쓰인 장점 1", "장점 2"]
}`;

  const userPrompt = `[영구 고정 설정] ${pins}
[사망 인물 (재등장 금지)] ${deadList.join(', ') || '없음'}
[최근 회차 요약]
${recentSums}
[검수할 현재 화 본문]
${text.slice(0, 6500)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAIAutoFixFromAudit(chapterText, issues = [], draftInput, settings) {
  const text = (chapterText || '').trim();
  if (!text) return null;
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const issueLines = (issues || [])
    .map((it, idx) => `${idx + 1}. [${it.title}] ${it.detail}${it.fix ? ` -> 수정 지침: ${it.fix}` : ''}`)
    .join('\n');

  const systemPrompt = `당신은 대한민국 최정상급 웹소설 수석 편집자입니다. 아래 [검수 지적 사항]의 설정 모순, 공간 단절, AI 상투어, 문체 약점을 빠짐없이 해결하여 원문을 완성도 높게 수정하세요.
- 원래 사건의 핵심 흐름과 분량은 유지하거나 더 풍성하게 다듬으세요.
- 마크다운이나 설명 없이 수정된 소설 본문만 출력하세요.`;

  const userPrompt = `제목: ${draftInput.title} | 시점: ${draftInput.pov}
문체 DNA: ${persona.styleGuide || '웹소설 문체'}${craftPrompt(persona, text, { samples: 0 })}

[검수 지적 사항 — 모두 해결하세요]
${issueLines || '상투적 표현을 제거하고 문체 밀도와 개연성을 높이세요.'}

[원문]
${text.slice(0, 7500)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}

export async function requestAINextSentenceHints(chapterText, draftInput, settings) {
  const tail = (chapterText || '').trim().slice(-1200);
  const persona = withoutSource(draftInput.extractedPersona) || {};

  const systemPrompt = `당신은 웹소설 작가의 옆에서 막힌 문장을 뚫어주는 문체 코치입니다. 현재 글의 마지막 문장 바로 뒤에 자연스럽게 이어질 수 있는 매력적인 다음 문장/대사 후보 3가지를 JSON으로 제안하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "hints": [
    {"kind": "행동·묘사", "text": "감각적이고 생생한 행동·배경 묘사 1~2문장"},
    {"kind": "인물 대사", "text": "\\"캐릭터 성격이 살아있는 대사 1~2문장\\""},
    {"kind": "긴장·반전", "text": "분위기를 확 바꾸는 날카로운 긴장·반전 1~2문장"}
  ]
}`;

  const userPrompt = `시점: ${draftInput.pov} | 문체 DNA: ${persona.styleGuide || '웹소설 문체'}${craftPrompt(persona, tail, { samples: 1 })}
[현재 글 마지막 부분]
${tail || '(새 화의 첫 문장 3가지를 제안하세요)'}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAIBeatSheetPlan(draftInput, settings, options = {}) {
  const persona = withoutSource(draftInput.extractedPersona) || {};
  const tensionSpec = TENSION_CURVES[options.tensionCurve] || TENSION_CURVES.wave;

  const systemPrompt = `당신은 베스트셀러 웹소설 수석 플롯 설계자입니다. 이번 화를 집필하기 전, 작가가 검토하고 수정할 수 있도록 [1막 도입 → 2막 전개·대치 → 3막 본격 격전·위기 → 4막 결착·절단신공] 4막 설계도(Beat Sheet)를 구체적으로 설계하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "episodeTitle": "이번 화 추천 소제목 (15자 이내)",
  "foreshadowingToWeave": "이번 화에 자연스럽게 깔거나 회수할 핵심 복선 1줄",
  "acts": [
    {"actNo": 1, "label": "1막 · 도입·발단", "plan": "구체적인 장소·인물 행동·갈등의 시작 1~2문장"},
    {"actNo": 2, "label": "2막 · 전개·대치·전초전", "plan": "인물 대사 대립·단서·탐색 공방 1~2문장"},
    {"actNo": 3, "label": "3막 · 본격 격전·위기", "plan": "구체적 전투 공방·변수·절체절명의 위기 1~2문장"},
    {"actNo": 4, "label": "4막 · 결착·반전·절단신공", "plan": "필살기/반전 결착과 다음 화를 누르게 만드는 클리프행어 1~2문장"}
  ]
}`;

  const userPrompt = `제목: ${draftInput.title} | 회차: ${options.chapterTitle || `제${options.chapterNumber || 1}화`}
장르: ${draftInput.genreLabel} | 시점: ${draftInput.pov}
긴장감 곡선: ${tensionSpec.label}
작품 소개: ${draftInput.premise}
작가 직접 지시/메모: ${options.authorNote || options.sceneDirective || '없음'}
문체 DNA: ${persona.styleGuide || '웹소설 문체'}
${options.longFormContext || ''}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAIBetaReaders(chapterText, draftInput, settings) {
  const text = (chapterText || '').trim();
  if (!text) return null;

  const systemPrompt = `당신은 웹소설 연재 플랫폼(문피아·카카오페이지)의 각기 다른 성향을 가진 열혈 베타 독자 3명입니다. 제공된 회차 원고를 읽고 실제 독자처럼 솔직하고 구체적인 별점(1~5), 댓글, 최고의 몰입 포인트, 지루하거나 하차 위험이 있는 구간을 JSON으로 평가하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "avgRating": 4.3,
  "readers": [
    {"persona": "⚔️ 사이다·전투파 독자", "rating": 5, "comment": "실제 웹소설 댓글 스타일 솔직 반응 1~2문장", "dropoffRisk": "지루하거나 아쉬운 점 1줄 (없으면 '없음')"},
    {"persona": "🕵️ 설정·떡밥 추리파 독자", "rating": 4, "comment": "복선·개연성·세계관 관점 댓글 1~2문장", "dropoffRisk": "아쉬운 점 1줄"},
    {"persona": "💖 캐릭터·감정선파 독자", "rating": 4, "comment": "인물 매력·대사 맛·관계성 댓글 1~2문장", "dropoffRisk": "아쉬운 점 1줄"}
  ],
  "cliffhangerScore": 85,
  "nextEpisodeHookTip": "다음 화 클릭률을 더 높이기 위한 1줄 조언"
}`;

  const userPrompt = `작품: ${draftInput.title} (${draftInput.genreLabel})
[독자들이 읽을 현재 화 본문]
${text.slice(0, 7000)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAIDeAiPolish(targetText, humanReport, draftInput, settings, authorImprint = {}) {
  const text = (targetText || '').trim();
  if (!text) return null;
  const smellList = (humanReport?.aiSmellHits || []).map(h => `"${h.pattern}"(${h.count}회)`).join(', ') || '일반 AI 번역투·균일한 문장 호흡';
  const bannedList = (humanReport?.bannedHits || []).map(h => `"${h.word}"`).join(', ');
  const humanizerDir = buildHumanizerPromptDirective(authorImprint);
  const craft = craftPrompt(withoutSource(draftInput.extractedPersona), text, { samples: 0 });

  const systemPrompt = `당신은 대한민국 최정상급 웹소설 '인간미 교정(De-AI)' 전문 수석 편집자입니다.
아래 원고에서 AI 특유의 번역투, 상투적 감정 요약, 같은 종결 어미 연속 반복, 단조로운 문장 길이를 모두 제거하고, 실제 1티어 인간 웹소설 작가가 직접 쓴 듯한 날것의 구어체·불규칙한 단문/장문 호흡·서브텍스트로 전면 교정하세요.
- 사건·인물·분량은 유지하되 문장의 결만 완전히 사람답게 바꾸세요.
- 마크다운이나 해설 없이 교정된 소설 본문만 출력하세요.${humanizerDir}`;

  const userPrompt = `시점: ${draftInput.pov}${craft}
[감지된 AI 냄새] ${smellList}${bannedList ? `\n[감지된 작가 금지어 — 반드시 제거] ${bannedList}` : ''}
[어미 3연속 반복 구간] ${humanReport?.endingStreakCount || 0}곳 | 현재 문장 호흡 변화도: ${humanReport?.burstiness || 0}

[인간미 교정할 원문]
${text.slice(0, 6500)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}

export async function requestAIEmergentEpilogue(destiny, contextSummary, settings, options = {}) {
  if (!destiny?.axes) return null;
  const a = destiny.axes;
  const isMultiEra = options.multiEra !== false;
  const structure = isMultiEra
    ? `제공된 [6축 운명 조합]을 바탕으로 세상에 단 하나뿐인 **3시대 초장기 연대기 에필로그**를 아래 4개 소제목으로 깊이 있고 전율 돋게 집필하세요:
1. [10년 뒤 · 생존자들의 후일담]
2. [100년 뒤 · 역사서에 기록된 승자 세력과 진실]
3. [1,000년 뒤 · 왜곡되고 신격화된 전설과 신화]
4. [역사에 남은 마지막 한 줄]`
    : `제공된 [6축 운명 조합]을 바탕으로 세상에 단 하나뿐인 고유 결말 에필로그 연대기를 4개 소제목으로 나누어 깊이 있고 여운이 강하게 집필하세요:
1. [세계의 10년 뒤]
2. [주인공의 최후와 전설]
3. [주요 인물들의 후일담]
4. [역사에 남은 마지막 한 줄]`;

  const systemPrompt = `당신은 대한민국 최정상급 웹소설의 장대한 결말을 쓰는 에필로그 전담 작가입니다.
${structure}
마크다운 기호(#, **) 없이 깔끔한 소설 문체로만 출력하세요.`;

  const userPrompt = `고유 결말 코드: ${destiny.endingCode} — ${destiny.endingTitle}
세계 운명: ${a.worldFate.label} (${a.worldFate.desc})
주인공 업보: ${a.karma.label} (${a.karma.desc})
주도 세력: ${a.dominantFaction}
인물 생사·관계: ${a.npcFateSummary}
원작 이탈도: ${a.divergenceTier.label}
비밀의 귀결: ${a.secretToll.label} (${a.secretToll.desc})

[작품/플레이 핵심 기록]
${String(contextSummary || '').slice(0, 3500)}`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}

export async function requestAICodexPortrait(entry, kind = 'character', settings = {}, artStyle = 'webnovel') {
  const prompt = buildPortraitPrompt(entry, kind, artStyle);
  const payload = {
    prompt,
    ...(settings?.mode === 'byok' && settings?.provider === 'gemini' && settings?.apiKey
      ? { userApiKey: settings.apiKey }
      : { adminToken: getAdminToken() || undefined })
  };
  const endpoints = ['/api/image'];
  if (typeof window !== 'undefined' && window.location?.hostname === 'nanip.app') {
    endpoints.push('https://nanip-app.pages.dev/api/image');
  }
  let lastErr = null;
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.imageDataUrl) return data;
      lastErr = new Error(data?.error || `이미지 생성 오류 (${res.status})`);
      if (res.status === 403) break; // the other address says the same
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('AI 초상화 생성에 실패했습니다.');
}

export async function requestAICodexExpandLore(char, settings) {
  if (!char?.name) return null;
  const systemPrompt = `당신은 베스트셀러 웹소설 캐릭터 설정집 수석 작가입니다. 제공된 인물의 기본 정보를 바탕으로 소설에 당장 투입해도 살아 움직일 만큼 아주 구체적이고 입체적인 7항목 프로필을 JSON으로 완성하세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
  "appearance": "체격·눈빛·복장·무기·풍기는 아우라 구체적 묘사 1~2문장",
  "personality": "겉성격과 숨겨진 내면·행동 습관 입체 묘사 1~2문장",
  "speechStyle": "고유 말투·어미·말버릇 구체적 설명",
  "sampleQuote": "이 캐릭터의 매력이 폭발하는 대표 대사 1줄",
  "ability": "주력 무공/마법/전투 스타일 및 특기",
  "goal": "핵심 욕망과 최종 목표 1줄",
  "secret": "아무도 모르는 숨긴 비밀·트라우마·약점 1줄"
}`;
  const userPrompt = `이름: ${char.name} | 직업/역할: ${char.role || '미정'} | 세력: ${char.faction || '무소속'}
기존 메모: 외형(${char.appearance || '없음'}) / 성격(${char.personality || '없음'}) / 말투(${char.speechStyle || '없음'}) / 비밀(${char.secret || '없음'})`;

  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: true, task: 'turn', settings });
  if (!res?.text) return null;
  return parseAIJson(res.text);
}

export async function requestAICodexAudition(char, userLine, settings) {
  if (!char?.name) return null;
  const systemPrompt = `당신은 지금부터 '${char.name}' 그 자체로 완벽하게 빙의해 연기하는 배우입니다.
- 직업/세력: ${char.role || ''} / ${char.faction || ''}
- 외형: ${char.appearance || ''}
- 성격: ${char.personality || ''}
- 고유 말투: ${char.speechStyle || ''} (대표 대사 참고: ${char.sampleQuote || ''})
- 숨긴 비밀: ${char.secret || ''}
규칙: 반드시 이 캐릭터의 고유 말투와 성격 그대로, 짧은 행동 묘사(1문장) + 생생한 대사(2~3문장)로 즉석 답변하세요. 설명이나 메타 발언 금지.`;
  const userPrompt = `상대의 질문/말: "${userLine || '당신은 누구이며, 지금 무엇을 원하시오?'}"`;
  const res = await invokeGateway({ systemPrompt, userPrompt, jsonMode: false, task: 'draft', settings });
  return res?.text ? res.text.trim() : null;
}
