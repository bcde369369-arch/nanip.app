// NANIP 6-Axis Emergent Multi-Ending & Butterfly Destiny Engine (v3.5.0)
// 6 World Fates x 6 Protagonist Karmas x 5 Faction Outcomes x 10 NPC Fate Patterns x 4 Divergence Tiers x 4 Secret Tolls
// = 28,800+ unique emergent endings computed deterministically (0 AI cost).

export const TOTAL_ENDING_COMBINATIONS = 28800;

export const WORLD_FATES = [
  { id: 'salvation', label: '구원·황금기', titleAdj: '새벽이 밝아오는', desc: '균열이 봉합되고 새로운 평화와 재건의 시대가 열림' },
  { id: 'empire', label: '패권 제국', titleAdj: '철권으로 통일된', desc: '강력한 패권 세력이 질서를 강제하며 제국의 시대가 도래함' },
  { id: 'chaos', label: '혼돈·붕괴', titleAdj: '잿더미로 무너진', desc: '기존 질서가 완전히 붕괴되고 각자도생의 난세가 펼쳐짐' },
  { id: 'abyss', label: '심연·외신 강림', titleAdj: '심연이 삼켜버린', desc: '인간의 이해를 넘어선 외신과 어둠이 세계의 법칙을 뒤바꿈' },
  { id: 'rebirth', label: '신세계 창조', titleAdj: '새롭게 쓰여진', desc: '원작의 법칙 자체가 폐기되고 완전히 새로운 차원이 탄생함' },
  { id: 'shadow', label: '그림자 지배', titleAdj: '장막 뒤에서 조종되는', desc: '겉은 평온하지만 보이지 않는 암흑 세력이 모든 역사를 지배함' }
];

export const PROTAGONIST_KARMAS = [
  { id: 'hero', label: '성인·영웅', titleRole: '전설의 수호자', desc: '수많은 이들을 구원하고 역사에 빛나는 이름으로 남음' },
  { id: 'tyrant', label: '냉혈 패왕', titleRole: '피의 패왕', desc: '무력과 공포로 모든 적을 굴복시키고 정상에 군림함' },
  { id: 'wanderer', label: '고독한 방랑자', titleRole: '이름 없는 방랑자', desc: '모든 영광과 원한을 뒤로하고 바람처럼 사라짐' },
  { id: 'corrupted', label: '마도·타락', titleRole: '심연의 화신', desc: '금기의 힘에 손을 대고 인간성을 벗어난 존재로 변모함' },
  { id: 'martyr', label: '비극적 순교', titleRole: '잊히지 않을 희생자', desc: '자신을 불태워 대가를 치르고 남은 이들에게 미래를 맡김' },
  { id: 'ascended', label: '초월·신격화', titleRole: '차원의 초월자', desc: '필멸의 한계를 넘어 세계의 새로운 신화로 등극함' }
];

export const DIVERGENCE_TIERS = [
  { id: 'canon', label: '원작 수호 (0~25%)', desc: '원작의 큰 흐름을 지킨 채 미세한 여운만 남김' },
  { id: 'rift', label: '미세 균열 (26~55%)', desc: '원작의 핵심 비극 일부가 비틀리며 새로운 분기가 열림' },
  { id: 'overturn', label: '대격변 전복 (56~85%)', desc: '원작의 결말이 완전히 뒤집히고 예언이 무너짐' },
  { id: 'mythos', label: '완전 신화 창조 (86~100%)', desc: '원작의 흔적조차 사라진 완전히 새로운 전설이 탄생함' }
];

export const SECRET_TOLLS = [
  { id: 'sealed', label: '진실 봉인', desc: '위험한 진실을 어둠 속에 영원히 묻고 대가를 감당함' },
  { id: 'revealed', label: '세계 폭로', desc: '숨겨진 흑막과 진실을 만천하에 드러내 역사를 뒤흔듦' },
  { id: 'madness', label: '이성 붕괴', desc: '알아서는 안 될 심연의 진실을 마주하고 이성이 금 감' },
  { id: 'legacy', label: '다음 세대의 유산', desc: '남겨진 단서와 의지가 다음 세대의 주인공에게 계승됨' }
];

function computeEndingNumber(wIdx, kIdx, fIdx, npcPatternIdx, dIdx, sIdx) {
  const num =
    ((wIdx % 6) * 4800) +
    ((kIdx % 6) * 800) +
    ((fIdx % 5) * 160) +
    ((npcPatternIdx % 10) * 16) +
    ((dIdx % 4) * 4) +
    (sIdx % 4) + 1;
  return Math.max(1, Math.min(TOTAL_ENDING_COMBINATIONS, num));
}

export function evaluateGameDestiny(state = {}, world = {}, sim10k = null) {
  const div = Math.max(0, Math.min(100, Number(state.divergence) || 0));
  const npcs = Array.isArray(state.npcs) ? state.npcs : [];
  const aliveNpcs = npcs.filter(n => n.isAlive);
  const deadNpcs = npcs.filter(n => !n.isAlive);
  const loyalNpcs = aliveNpcs.filter(n => (n.trust || 0) >= 65);
  const hostileNpcs = aliveNpcs.filter(n => (n.trust || 0) <= 30);

  const memText = (state.memories || []).map(m => m.summary || '').join(' ');
  const isCosmicHit = /외신|심연|광기|금서|인식|별의|공허|촉수/.test(memText + ' ' + (world.genreLabel || ''));
  const isShadowHit = /암살|암시장|거래|배신|음모|밀수|그림자/.test(memText);
  const isCombatHit = /처단|학살|복수|격전|파괴|전쟁/.test(memText);
  const world10kDead = Number(sim10k?.deadCount) || 0;
  const world10kVendetta = Number(sim10k?.vendettaCount) || 0;

  // 1. World Fate (0..5) — coupled with Living World 10K carnage & vendettas
  let wIdx = 0;
  if (isCosmicHit && div >= 45) wIdx = 3; // 심연·외신 강림
  else if (deadNpcs.length >= 3 || (state.hp || 100) <= 20 || world10kDead >= 40) wIdx = 2; // 혼돈·붕괴
  else if (div >= 80 && loyalNpcs.length >= 1) wIdx = 4; // 신세계 창조
  else if (isShadowHit) wIdx = 5; // 그림자 지배
  else if (isCombatHit || hostileNpcs.length >= 2 || world10kVendetta >= 25) wIdx = 1; // 패권 제국
  else wIdx = 0; // 구원·황금기

  // 2. Protagonist Karma (0..5)
  let kIdx = 0;
  if (isCosmicHit && deadNpcs.length >= 1) kIdx = 3; // 마도·타락
  else if ((state.hp || 100) <= 25 && loyalNpcs.length >= 1) kIdx = 4; // 비극적 순교
  else if ((state.level || 1) >= 4 && div >= 70) kIdx = 5; // 초월·신격화
  else if (deadNpcs.length >= 2 || hostileNpcs.length >= 2) kIdx = 1; // 냉혈 패왕
  else if (loyalNpcs.length === 0 && (state.turn || 0) >= 3) kIdx = 2; // 고독한 방랑자
  else kIdx = 0; // 성인·영웅

  // 3. Dominant Faction (0..4)
  const repEntries = Object.entries(state.factionRep || {}).sort((a, b) => b[1] - a[1]);
  const dominantFaction = repEntries[0]?.[0] || (world.factions?.[0]?.name || world.factions?.[0] || '자유 세력');
  const fIdx = Math.abs(dominantFaction.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 5;

  // 4. NPC Fate Pattern (0..9)
  const npcPatternIdx = Math.min(9, (deadNpcs.length * 3) + (loyalNpcs.length * 2) + hostileNpcs.length) % 10;
  const npcFateSummary = deadNpcs.length > 0
    ? `사망 ${deadNpcs.length}명(${deadNpcs.slice(0, 2).map(n => n.name).join(', ')}) · 신뢰 동료 ${loyalNpcs.length}명`
    : loyalNpcs.length > 0
    ? `끝까지 함께한 동료 ${loyalNpcs.map(n => n.name).slice(0, 2).join(', ')}`
    : '홀로 걷는 고독한 여정';

  // 5. Divergence Tier (0..3)
  const dIdx = div >= 86 ? 3 : div >= 56 ? 2 : div >= 26 ? 1 : 0;

  // 6. Secret Toll (0..3)
  const sIdx = isCosmicHit ? 2 : div >= 65 ? 1 : deadNpcs.length >= 2 ? 3 : 0;

  const worldFate = WORLD_FATES[wIdx];
  const karma = PROTAGONIST_KARMAS[kIdx];
  const divergenceTier = DIVERGENCE_TIERS[dIdx];
  const secretToll = SECRET_TOLLS[sIdx];
  const endingNumber = computeEndingNumber(wIdx, kIdx, fIdx, npcPatternIdx, dIdx, sIdx);
  const endingCode = `ENDING #${String(endingNumber).padStart(5, '0')}`;
  const endingTitle = `《${worldFate.titleAdj} ${dominantFaction}, ${karma.titleRole}》`;

  return {
    endingNumber,
    endingCode,
    endingTitle,
    totalPossible: TOTAL_ENDING_COMBINATIONS,
    axes: {
      worldFate,
      karma,
      dominantFaction,
      npcFateSummary,
      divergenceTier,
      secretToll,
      world10kPulse: sim10k ? `10K 세계: 사망 ${world10kDead} · 복수추적 ${world10kVendetta}` : ''
    },
    npcEpilogues: npcs.slice(0, 6).map(n => ({
      name: n.name,
      status: !n.isAlive ? '전사·비극' : (n.trust || 0) >= 65 ? '혈맹 동료' : (n.trust || 0) <= 30 ? '적대·배신' : '각자의 길'
    }))
  };
}

export function evaluateStudioDestiny(chapters = [], storyBible = null, draftInput = {}) {
  const fullText = (chapters || []).map(c => c.content || '').join('\n');
  const charStates = storyBible?.characterStates || [];
  const deadChars = charStates.filter(c => c.status === '사망');
  const aliveChars = charStates.filter(c => c.status !== '사망');
  const openClues = (storyBible?.foreshadowing || []).filter(f => !f.resolved);
  const resolvedClues = (storyBible?.foreshadowing || []).filter(f => f.resolved);

  const combined = `${draftInput.genreLabel || ''} ${draftInput.premise || ''} ${fullText.slice(-3000)}`;
  const isCosmic = /코즈믹|COSMIC|외신|심연|광기|이성|인식재해|금서/i.test(combined);
  const isDark = /복수|피|학살|마왕|배신|저주|죽음|파괴/.test(combined);
  const isShadow = /음모|암살|비밀|흑막|거래|길드/.test(combined);

  const wIdx = isCosmic ? 3 : deadChars.length >= 2 ? 2 : isShadow ? 5 : isDark ? 1 : chapters.length >= 5 ? 4 : 0;
  const kIdx = isCosmic ? 3 : deadChars.length >= 2 ? 4 : isDark ? 1 : aliveChars.length >= 3 ? 0 : 2;
  const dominantFaction = (draftInput.factions?.[0] && (typeof draftInput.factions[0] === 'string' ? draftInput.factions[0] : draftInput.factions[0].name)) || '운명의 세력';
  const fIdx = Math.abs(dominantFaction.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 5;
  const npcPatternIdx = (deadChars.length * 3 + aliveChars.length + openClues.length) % 10;
  const dIdx = Math.min(3, Math.floor(chapters.length / 3));
  const sIdx = isCosmic ? 2 : resolvedClues.length >= 2 ? 1 : openClues.length >= 2 ? 3 : 0;

  const worldFate = WORLD_FATES[wIdx];
  const karma = PROTAGONIST_KARMAS[kIdx];
  const divergenceTier = DIVERGENCE_TIERS[dIdx];
  const secretToll = SECRET_TOLLS[sIdx];
  const endingNumber = computeEndingNumber(wIdx, kIdx, fIdx, npcPatternIdx, dIdx, sIdx);
  const endingCode = `ENDING #${String(endingNumber).padStart(5, '0')}`;
  const endingTitle = `《${worldFate.titleAdj} 세계, ${karma.titleRole}》`;

  return {
    endingNumber,
    endingCode,
    endingTitle,
    totalPossible: TOTAL_ENDING_COMBINATIONS,
    axes: {
      worldFate,
      karma,
      dominantFaction,
      npcFateSummary: `생존 ${aliveChars.length}명 · 사망 ${deadChars.length}명 · 미해결 복선 ${openClues.length}개`,
      divergenceTier,
      secretToll
    }
  };
}

export function buildDestinyPromptDirective(destiny) {
  if (!destiny?.axes) return '';
  const a = destiny.axes;
  return (
    `\n[🌌 현재 수렴 중인 운명 궤적 (${destiny.endingCode} · 총 ${TOTAL_ENDING_COMBINATIONS.toLocaleString()}개 멀티 엔딩 중 자연 수렴)]\n` +
    `- 세계 운명 방향: ${a.worldFate.label} (${a.worldFate.desc})\n` +
    `- 주인공 업보 방향: ${a.karma.label} (${a.karma.desc})\n` +
    `- 주도 세력·인물 현황: ${a.dominantFaction} / ${a.npcFateSummary}\n` +
    `- 비밀의 귀결: ${a.secretToll.label} (${a.secretToll.desc})\n` +
    `- 연출 지침: 결말을 억지로 서두르거나 스포일러하지 말고, 지금 기울어진 운명 궤적의 징조·분위기·인물 태도 변화가 서사 속에 물 흐르듯 자연스럽게 스며들게 하세요.`
  );
}

// Butterfly Effect Shift Tracker (v3.6.0)
export function diffButterflyShift(prevDestiny, nextDestiny, momentLabel = '') {
  if (!prevDestiny?.axes || !nextDestiny?.axes) return null;
  const pa = prevDestiny.axes;
  const na = nextDestiny.axes;
  const changes = [];
  if (pa.worldFate.id !== na.worldFate.id) {
    changes.push(`세계 운명 '${pa.worldFate.label}' → '${na.worldFate.label}'`);
  }
  if (pa.karma.id !== na.karma.id) {
    changes.push(`주인공 업보 '${pa.karma.label}' → '${na.karma.label}'`);
  }
  if (pa.dominantFaction !== na.dominantFaction) {
    changes.push(`주도 세력 '${pa.dominantFaction}' → '${na.dominantFaction}'`);
  }
  if (pa.secretToll.id !== na.secretToll.id) {
    changes.push(`비밀 귀결 '${pa.secretToll.label}' → '${na.secretToll.label}'`);
  }
  if (!changes.length) return null;
  const tag = momentLabel ? `[${momentLabel}] ` : '';
  return `🦋 ${tag}${changes.join(' · ')} (${nextDestiny.endingCode})`;
}

// 3-Way What-If Parallel Branching Simulator (v3.6.0)
export function computeWhatIfBranches(destiny) {
  const dom = destiny?.axes?.dominantFaction || '운명의 세력';
  const fIdx = Math.abs(dom.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 5;
  const presets = [
    {
      kind: '✨ 구원·영웅 분기',
      wIdx: 0, kIdx: 0, npcIdx: 2, dIdx: 1, sIdx: 1,
      steerDirective: `[IF 평행 분기: 구원·영웅 루트] 동료와의 신뢰를 지키고 희생을 막으며, 세계의 진실을 밝혀 구원과 재건의 방향으로 서사를 자연스럽게 이끌어 주세요.`
    },
    {
      kind: '🩸 패왕·지배 분기',
      wIdx: 1, kIdx: 1, npcIdx: 6, dIdx: 2, sIdx: 0,
      steerDirective: `[IF 평행 분기: 냉혈 패왕 루트] 적대 세력을 무력으로 압도하고 타협 없는 결단으로 패권을 장악하는 비정하고 압도적인 전개로 이끌어 주세요.`
    },
    {
      kind: '👁️ 심연·코즈믹 분기',
      wIdx: 3, kIdx: 3, npcIdx: 8, dIdx: 3, sIdx: 2,
      steerDirective: `[IF 평행 분기: 심연·외신 루트] 금기의 진실과 심연의 힘에 손을 대며, 주인공의 이성이 서서히 침식되고 세계의 법칙이 기괴하게 뒤틀리는 전개로 이끌어 주세요.`
    }
  ];
  return presets.map(p => {
    const num = computeEndingNumber(p.wIdx, p.kIdx, fIdx, p.npcIdx, p.dIdx, p.sIdx);
    const wf = WORLD_FATES[p.wIdx];
    const km = PROTAGONIST_KARMAS[p.kIdx];
    return {
      kind: p.kind,
      endingNumber: num,
      endingCode: `ENDING #${String(num).padStart(5, '0')}`,
      endingTitle: `《${wf.titleAdj} ${dom}, ${km.titleRole}》`,
      summary: `${wf.label} · ${km.label}`,
      steerDirective: p.steerDirective
    };
  });
}

// Multiverse Ending Gallery Persistence (v3.6.0)
const ENDING_GALLERY_KEY = 'nanip_ending_gallery_v1';

export function loadEndingGallery() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(ENDING_GALLERY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveEndingToGallery(destiny, epilogueText = '', sourceTitle = '') {
  if (!destiny?.endingNumber) return loadEndingGallery();
  const list = loadEndingGallery().filter(item => item.endingNumber !== destiny.endingNumber);
  list.unshift({
    endingNumber: destiny.endingNumber,
    endingCode: destiny.endingCode,
    endingTitle: destiny.endingTitle,
    worldFate: destiny.axes?.worldFate?.label || '',
    karma: destiny.axes?.karma?.label || '',
    dominantFaction: destiny.axes?.dominantFaction || '',
    sourceTitle: sourceTitle || 'NANIP 평행 우주',
    epilogue: String(epilogueText || '').slice(0, 4000),
    savedAt: new Date().toISOString()
  });
  const trimmed = list.slice(0, 100);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ENDING_GALLERY_KEY, JSON.stringify(trimmed));
    }
  } catch {}
  return trimmed;
}

export function deleteEndingFromGallery(endingNumber) {
  const next = loadEndingGallery().filter(item => item.endingNumber !== Number(endingNumber));
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ENDING_GALLERY_KEY, JSON.stringify(next));
    }
  } catch {}
  return next;
}
