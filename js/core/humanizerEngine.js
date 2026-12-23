// NANIP Humanizer, Anti-AI Detector & Author Style Imprinting Engine (v3.0.0)
// Pure deterministic analysis + prompt builders (0 external dependencies).

const IMPRINT_STORAGE_KEY = 'nanip_author_imprint_v1';

export const DEFAULT_AI_SMELL_PATTERNS = [
  '순간 정적이 흘렀다',
  '알 수 없는 기운',
  '형언할 수 없는',
  '날카롭게 빛났다',
  '그의 눈빛이',
  '입꼬리가 올라갔다',
  '눈동자가 흔들렸다',
  '심장이 두근거렸다',
  '그럼에도 불구하고',
  '하는 것이었다',
  '인 듯했다',
  '마치 ~처럼',
  '묘한 긴장감이'
];

export function createDefaultAuthorImprint() {
  return {
    bannedWords: [],
    signatureSamples: [],
    costAndStakes: true,
    subtextMode: true
  };
}

export function loadAuthorImprint() {
  try {
    if (typeof localStorage === 'undefined') return createDefaultAuthorImprint();
    const raw = localStorage.getItem(IMPRINT_STORAGE_KEY);
    if (!raw) return createDefaultAuthorImprint();
    const p = JSON.parse(raw);
    return {
      bannedWords: Array.isArray(p.bannedWords) ? p.bannedWords.filter(Boolean).slice(0, 30) : [],
      signatureSamples: Array.isArray(p.signatureSamples) ? p.signatureSamples.filter(Boolean).slice(0, 3) : [],
      costAndStakes: p.costAndStakes !== false,
      subtextMode: p.subtextMode !== false
    };
  } catch {
    return createDefaultAuthorImprint();
  }
}

export function saveAuthorImprint(imprint) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(IMPRINT_STORAGE_KEY, JSON.stringify({
      bannedWords: (imprint?.bannedWords || []).slice(0, 30),
      signatureSamples: (imprint?.signatureSamples || []).slice(0, 3),
      costAndStakes: imprint?.costAndStakes !== false,
      subtextMode: imprint?.subtextMode !== false
    }));
  } catch {}
}

function splitKoreanSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?…。！？])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 3);
}

export function analyzeHumanScore(text = '', bannedWords = []) {
  const raw = String(text || '').trim();
  if (!raw) {
    return {
      humanScore: 100,
      burstiness: 0,
      aiSmellHits: [],
      bannedHits: [],
      endingStreakCount: 0,
      verdict: '원고를 작성하면 인간미 지수를 실시간 분석합니다.'
    };
  }

  let score = 96;

  // 1. AI smell clichés & translationese
  const aiSmellHits = [];
  for (const pat of DEFAULT_AI_SMELL_PATTERNS) {
    if (pat === '마치 ~처럼') {
      const m = raw.match(/마치\s+[^\n.!?]{2,20}처럼/g);
      if (m?.length) {
        aiSmellHits.push({ pattern: '마치 ~처럼', count: m.length });
        score -= Math.min(12, m.length * 4);
      }
      continue;
    }
    const idxCount = raw.split(pat).length - 1;
    if (idxCount > 0) {
      aiSmellHits.push({ pattern: pat, count: idxCount });
      score -= Math.min(10, idxCount * 5);
    }
  }

  // 2. Author custom banned words
  const bannedHits = [];
  for (const w of (bannedWords || [])) {
    const clean = String(w || '').trim();
    if (!clean) continue;
    const cnt = raw.split(clean).length - 1;
    if (cnt > 0) {
      bannedHits.push({ word: clean, count: cnt });
      score -= Math.min(15, cnt * 7);
    }
  }

  // 3. Sentence-length burstiness (variance) & 3+ identical ending streaks
  const sentences = splitKoreanSentences(raw);
  let burstiness = 0;
  let endingStreakCount = 0;

  if (sentences.length >= 4) {
    const lens = sentences.map(s => s.length);
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
    const variance = lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length;
    burstiness = Math.round(Math.sqrt(variance) * 10) / 10;

    // Monotonous uniform sentence length feels robotic
    if (burstiness < 6.5) {
      score -= 10;
    } else if (burstiness >= 12) {
      score += 4;
    }

    let streak = 1;
    let prevEnd = '';
    for (const s of sentences) {
      const clean = s.replace(/["'”’\s.!?…]+$/g, '');
      const end2 = clean.slice(-2);
      if (end2 && end2 === prevEnd && /[다요지네]$/.test(end2)) {
        streak += 1;
        if (streak === 3) {
          endingStreakCount += 1;
          score -= 5;
        }
      } else {
        streak = 1;
        prevEnd = end2;
      }
    }
  }

  const finalScore = Math.max(15, Math.min(100, Math.round(score)));
  const verdict =
    finalScore >= 88
      ? '🏆 1티어 인간 작가 필체'
      : finalScore >= 74
      ? '✨ 자연스러운 웹소설 톤'
      : finalScore >= 58
      ? '⚠️ AI 냄새 감지 — De-AI 교정 추천'
      : '🚨 강한 AI 번역투·반복 감지 — 즉시 De-AI 교정 권장';

  return {
    humanScore: finalScore,
    burstiness,
    aiSmellHits,
    bannedHits,
    endingStreakCount,
    verdict
  };
}

export function buildHumanizerPromptDirective({
  bannedWords = [],
  signatureSamples = [],
  costAndStakes = true,
  subtextMode = true,
  chapterCostNote = ''
} = {}) {
  const parts = [];

  parts.push(
    `[🧬 인간 작가 문장 리듬(Burstiness) & 번역투 박멸 규칙]\n` +
    `- "~하는 것이었다", "그럼에도 불구하고", "그의 눈빛이 날카롭게 빛났다", "순간 정적이 흘렀다", "형언할 수 없는" 같은 AI 번역투·클리셰를 절대 쓰지 마세요.\n` +
    `- 같은 종결 어미("~였다. ~였다. ~였다.")가 3문장 연속 반복되지 않게 변주하고, 10자 안팎의 짧은 컷 문장과 40자 내외의 밀도 있는 문장을 불규칙하게 섞어 진짜 한국 작가의 호흡을 만드세요.`
  );

  if (costAndStakes) {
    const noteLine = String(chapterCostNote || '').trim()
      ? `\n- 작가 지정 이번 화 대가/악역 논리: ${String(chapterCostNote).trim()}`
      : '';
    parts.push(
      `[⚖️ 대가와 실패의 법칙 & 악역의 철학]\n` +
      `- 주인공에게 편의주의적인 손쉬운 승리를 주지 마세요. 승리하거나 돌파하더라도 반드시 대가(부상·신뢰 균열·비밀 노출·소중한 것의 손실·예상 밖 후폭풍)가 따르게 설계하세요.\n` +
      `- 적대 인물이나 악역도 단순한 1차원 악당이 아니라, 자기만의 정당한 신념과 절박한 논리를 가진 입체적 인간으로 묘사하세요.${noteLine}`
    );
  }

  if (subtextMode) {
    parts.push(
      `[🎭 서브텍스트(겉과 속의 어긋남) 심리전 규칙]\n` +
      `- 인물들이 속마음을 직설적으로 설명하게 두지 마세요. 겉으로는 태연하거나 예의 바르게 말하지만, 굳어지는 손끝·어긋나는 시선·짧은 침묵·모순된 행동으로 진짜 의도를 암시하세요.`
    );
  }

  const cleanBanned = (bannedWords || []).map(w => String(w || '').trim()).filter(Boolean);
  if (cleanBanned.length) {
    parts.push(
      `[🚫 작가 개인 금지어 사전 — 본문에 단 한 번도 사용 금지]\n- 금지 표현: ${cleanBanned.join(', ')}`
    );
  }

  const cleanSamples = (signatureSamples || []).map(s => String(s || '').trim()).filter(Boolean).slice(0, 3);
  if (cleanSamples.length) {
    parts.push(
      `[🧬 작가 본인 필체 각인 (Author Style Imprint) — 아래 작가의 실제 문장 호흡·어미·대사 톤을 최우선으로 체화해 쓰세요]\n` +
      cleanSamples.map((s, i) => `--- 내 필체 샘플 ${i + 1} ---\n${s.slice(0, 420)}`).join('\n')
    );
  }

  return `\n${parts.join('\n')}`;
}
