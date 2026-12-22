// Story DNA Engine: Novel Text Parser -> Structured Playable NANIP World & E-Book Publisher

const GENRE_RULES = [
  { id: 'murim', label: 'MARTIAL ARTS', regex: /무림|강호|검기|내공|혈교|화산|객잔|장문인|마교|문파/ },
  { id: 'apocalypse', label: 'APOCALYPSE', regex: /좀비|감염|멸망|생존|지하철|아포칼립스|방사능|폐허|봉쇄/ },
  { id: 'fantasy', label: 'FANTASY', regex: /마법|성녀|마왕|기사|드래곤|제국|왕국|마탑|용사|던전/ },
  { id: 'fantasy', label: 'SCI-FI', regex: /우주|로봇|안드로이드|외계|함선|사이버|인공지능|궤도|행성/ },
  { id: 'fantasy', label: 'ROMANCE', regex: /공작|황태자|약혼|파혼|영애|무도회|로맨스|사랑|궁정/ }
];

export function analyzeNovelText(rawText) {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      genreTheme: 'fantasy',
      genreLabel: 'ORIGINAL',
      premise: '',
      originalFate: '원작 타임라인: 머지않아 이 세계의 운명을 가를 중대한 사건이 발생합니다.',
      regions: ['중심 광장', '비밀 회랑', '경계 지대'],
      npcs: [
        { name: '원작 주인공', role: '이야기의 중심 인물' },
        { name: '수수께끼 조력자', role: '비밀을 아는 자' }
      ],
      initialChoices: [
        { text: '주변 상황을 살피며 원작의 첫 단서를 찾는다.', hint: '감각(SNS) DC 12', tag: 'investigate', stat: 'SNS', dc: 12 },
        { text: '눈앞의 핵심 인물에게 말을 걸어 동맹을 시도한다.', hint: '영향력(INF) DC 13', tag: 'trust', stat: 'INF', dc: 13 },
        { text: '다가오는 위기에 정면으로 맞서 변수를 만든다.', hint: '무력(PWR) DC 13', tag: 'fight', stat: 'PWR', dc: 13 }
      ]
    };
  }

  // 1. Genre detection
  let matched = { id: 'fantasy', label: 'ORIGINAL' };
  for (const rule of GENRE_RULES) {
    if (rule.regex.test(text)) {
      matched = rule;
      break;
    }
  }

  // 2. Premise extraction (first 1~2 sentences)
  const sentences = text.split(/(?<=[.!?。\n])\s*/).filter(Boolean);
  const premise = sentences.slice(0, 2).join(' ').slice(0, 170);

  // 3. Character extraction (heuristic from Korean honorifics / role suffixes / quotes)
  const foundNames = new Set();
  const rolePatterns = text.matchAll(/([가-힣]{2,4})(?:이|가|은|는|의|에게)?\s*(?:공작|성녀|기사|장문인|교주|대장|박사|기관사|마법사|황자|소녀|청년|선배|팀장)/g);
  for (const m of rolePatterns) {
    if (m[1] && m[1].length >= 2) foundNames.add(m[1]);
  }
  const speakerPatterns = text.matchAll(/([가-힣]{2,3})(?:이|가|은|는)\s*(?:말했다|외쳤다|속삭였다|웃었다|돌아보았다|물었다|바라보았다)/g);
  for (const m of speakerPatterns) {
    if (m[1] && !/그녀|사람|모두|누군|당신|우리|자신/.test(m[1])) foundNames.add(m[1]);
  }

  const npcList = Array.from(foundNames).slice(0, 4).map((name, idx) => ({
    name,
    role: idx === 0 ? '원작 핵심 인물' : '주요 등장인물'
  }));
  if (npcList.length === 0) {
    npcList.push(
      { name: '원작 주인공', role: '이야기의 중심 인물' },
      { name: '운명의 목격자', role: '사건의 열쇠를 쥔 인물' }
    );
  }

  // 4. Region extraction
  const regionSet = new Set();
  const locMatches = text.matchAll(/([가-힣A-Za-z0-9\-]{2,8}(?:성|탑|객잔|광장|시장|역|숲|마을|궁|연구소|정거장|도시|회랑|성소))/g);
  for (const m of locMatches) {
    if (m[1]) regionSet.add(m[1]);
  }
  const regions = Array.from(regionSet).slice(0, 5);
  if (regions.length < 2) {
    regions.push('이야기의 시작점', '숨겨진 경계 구역', '운명의 결전지');
  }

  const originalFate = `원작 타임라인: ${regions[0]}에서 ${npcList[0].name}을(를) 둘러싼 비극적 전환점이 곧 시작된다.`;

  return {
    genreTheme: matched.id,
    genreLabel: matched.label,
    premise,
    originalFate,
    regions: Array.from(new Set(regions)).slice(0, 5),
    npcs: npcList,
    initialChoices: [
      { text: `${npcList[0].name}에게 다가올 원작의 위기를 경고하고 설득한다.`, hint: '영향력(INF) DC 12', tag: 'trust', stat: 'INF', dc: 12 },
      { text: `${regions[0]} 주변의 숨겨진 단서와 배후를 정밀 조사한다.`, hint: '감각(SNS) DC 13', tag: 'investigate', stat: 'SNS', dc: 13 },
      { text: '이능이나 무력을 펼쳐 원작의 첫 사건을 정면으로 뒤튼다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 }
    ]
  };
}

export function buildPublishedWorld(input) {
  const id = input.id || `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const title = (input.title || '이름 없는 세계관').trim();
  const author = (input.author || '익명 작가').trim();
  const theme = input.theme || 'fantasy';
  const genreLabel = (input.genreLabel || 'ORIGINAL').toUpperCase();
  const premise = (input.premise || '직접 집필한 오리지널 세계관입니다.').trim();
  const originalFate = (input.originalFate || '원작 타임라인: 머지않아 세계의 운명을 바꿀 사건이 터집니다.').trim();
  const prologue = (input.prologue || premise).trim();

  const regionNames = (input.regions || [])
    .map(r => r.trim())
    .filter(Boolean)
    .slice(0, 5);
  const finalRegions = regionNames.length ? regionNames : ['이야기의 시작점', '숨겨진 구역'];

  const locations = finalRegions.map((name, idx) => ({
    id: `${id}-loc-${idx}`,
    name,
    danger: Math.min(4, idx + 1),
    priceMultiplier: 1.0,
    safeRest: idx === 0 || idx === finalRegions.length - 1,
    neighbors: finalRegions
      .map((_, nIdx) => (nIdx !== idx ? `${id}-loc-${nIdx}` : null))
      .filter(Boolean),
    desc: idx === 0 ? premise : `${title}의 주요 무대인 ${name}. 원작의 비밀과 새로운 사건이 교차한다.`
  }));

  const rawNpcs = (input.npcs || []).filter(n => n && n.name && n.name.trim());
  const npcs = (rawNpcs.length ? rawNpcs : [{ name: '원작 주인공', role: '핵심 인물' }]).map((n, idx) => ({
    id: `${id}-npc-${idx}`,
    name: n.name.trim(),
    role: (n.role || '주요 등장인물').trim(),
    faction: (n.faction || author + ' 세계관').trim(),
    locationId: locations[idx % locations.length].id,
    trust: 30,
    isAlive: true,
    goal: (n.goal || '원작의 위기 극복').trim(),
    knownFacts: [originalFate]
  }));

  const initialChoices =
    Array.isArray(input.initialChoices) && input.initialChoices.length >= 2
      ? input.initialChoices
      : [
          { text: `${npcs[0].name}에게 말을 걸어 협력의 실마리를 찾는다.`, hint: '영향력(INF) DC 12', tag: 'trust', stat: 'INF', dc: 12 },
          { text: `${locations[0].name} 주변을 조사해 숨겨진 비밀을 파악한다.`, hint: '감각(SNS) DC 13', tag: 'investigate', stat: 'SNS', dc: 13 },
          { text: '전면에 나서 원작의 흐름을 정면으로 뒤흔든다.', hint: '무력(PWR) DC 14', tag: 'fight', stat: 'PWR', dc: 14 }
        ];

  return {
    id,
    isCustom: true,
    publishedAt: input.publishedAt || new Date().toISOString(),
    author,
    theme,
    genreLabel,
    title,
    premise,
    originalFate,
    prologue,
    mpLabel: '에너지',
    maxTurns: 100,
    locations,
    npcs,
    initialChoices,
    beats: [
      {
        omen: originalFate,
        events: {
          trust: `${npcs[0].name}이(가) 당신의 진심에 반응하며 원작과 다른 대화를 이어간다.`,
          investigate: `${locations[0].name}의 숨겨진 흔적을 발견했다! 원작에서는 드러나지 않았던 진실의 조각이다.`,
          fight: `당신의 과감한 개입으로 현장의 구도가 단숨에 뒤집힌다!`,
          magic: `당신의 이능이 ${title}의 법칙과 공명하며 새로운 변수를 만들어낸다.`,
          custom: `작가 ${author}의 세계관 속에 당신만의 발자국이 선명하게 새겨진다.`
        },
        choices: initialChoices
      }
    ]
  };
}

export function hydrateWorld(worldObj) {
  if (!worldObj || typeof worldObj.opening === 'function') return worldObj;
  return {
    ...worldObj,
    opening: (playerName, cls) =>
      `${worldObj.prologue || worldObj.premise}\n\n[난입 시작 · ${cls.origin} ${cls.name} ${playerName}]\n작가 ${worldObj.author || '익명'}의 세계 《${worldObj.title}》에 당신이 발을 들였다. 지금부터 이 이야기의 다음 페이지는 당신의 선택과 주사위가 써 내려간다.`
  };
}

export function encodeWorldShareCode(worldObj) {
  const payload = {
    v: 1,
    id: worldObj.id,
    title: worldObj.title,
    author: worldObj.author,
    theme: worldObj.theme,
    genreLabel: worldObj.genreLabel,
    premise: worldObj.premise,
    originalFate: worldObj.originalFate,
    prologue: worldObj.prologue,
    regions: (worldObj.locations || []).map(l => l.name),
    npcs: (worldObj.npcs || []).map(n => ({ name: n.name, role: n.role }))
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return 'NANIP1:' + btoa(binary);
}

export function decodeWorldShareCode(code) {
  const cleaned = (code || '').trim();
  if (!cleaned.startsWith('NANIP1:')) {
    throw new Error('올바른 NANIP 출판 코드(NANIP1:...)가 아닙니다.');
  }
  const b64 = cleaned.slice(7);
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const json = new TextDecoder().decode(bytes);
  const data = JSON.parse(json);
  return hydrateWorld(buildPublishedWorld(data));
}

export function exportPublishedNovelHtml(world, state) {
  const esc = (s) =>
    String(s || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  const dateStr = new Date().toLocaleDateString('ko-KR');
  const chapters = [];
  let sceneNum = 0;

  for (const entry of state.log || []) {
    if (entry.type === 'narrator') {
      sceneNum += 1;
      chapters.push(`<section class="scene"><div class="scene-no">SCENE ${sceneNum}</div><p>${esc(entry.text).replaceAll('\n', '<br />')}</p></section>`);
    } else if (entry.type === 'player') {
      chapters.push(`<div class="player-act">▶ ${esc(state.playerName)}의 선택: “${esc(entry.text)}”</div>`);
    } else if (entry.type === 'dice' && entry.roll) {
      const r = entry.roll;
      chapters.push(`<div class="dice-note">🎲 ${esc(r.statName)}(${r.statKey}) D20(${r.d20}) ${r.mod >= 0 ? '+' + r.mod : r.mod} = ${r.total} vs DC ${r.dc} — ${esc(r.outcomeLabel)}</div>`);
    }
  }

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>${esc(world.title)} — ${esc(state.playerName)}의 외전 소설집</title>
  <style>
    body { margin: 0; background: #0e0d12; color: #f3efe8; font-family: 'Noto Serif KR', Georgia, serif; line-height: 1.9; }
    .book { max-width: 760px; margin: 0 auto; padding: 48px 28px 80px; }
    .cover { text-align: center; padding: 56px 28px; border: 1px solid rgba(223,192,138,0.35); border-radius: 18px; background: radial-gradient(circle at top, rgba(157,107,255,0.16), rgba(14,13,18,0.96)); margin-bottom: 48px; }
    .eyebrow { font-family: sans-serif; font-size: 12px; letter-spacing: 0.22em; color: #dfc08a; margin-bottom: 14px; }
    h1 { font-size: 28px; margin: 0 0 12px; color: #fff; }
    .meta { font-family: sans-serif; font-size: 14px; color: #b8b2c4; margin-bottom: 24px; }
    .print-btn { font-family: sans-serif; padding: 10px 20px; border-radius: 999px; border: 1px solid #dfc08a; background: rgba(223,192,138,0.15); color: #f3dfb6; font-weight: 700; cursor: pointer; }
    .scene { margin-bottom: 26px; font-size: 17px; }
    .scene-no { font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; color: #dfc08a; margin-bottom: 6px; }
    .player-act { font-family: sans-serif; font-size: 14px; padding: 12px 16px; border-left: 3px solid #dfc08a; background: rgba(223,192,138,0.08); margin: 18px 0; border-radius: 0 10px 10px 0; }
    .dice-note { font-family: sans-serif; font-size: 12px; color: #c4a0ff; margin: -10px 0 16px 8px; }
    footer { text-align: center; font-family: sans-serif; font-size: 12px; color: #8e8999; margin-top: 56px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px; }
    @media print { body { background: #fff; color: #111; } .cover { border-color: #333; background: #fff; } h1, .scene-no { color: #111; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <article class="book">
    <header class="cover">
      <div class="eyebrow">NANIP.APP · PUBLISHED EDITION</div>
      <h1>${esc(world.title)}</h1>
      <div class="meta">
        주인공: ${esc(state.playerName)} (${esc(state.originName)} · ${esc(state.roleName)})<br />
        원작 이탈률 ${state.divergence}% · 총 ${state.turn}턴 · ${esc(state.endingTitle || '연재 중')} · ${dateStr}
      </div>
      <button class="print-btn" onclick="window.print()">🖨️ PDF로 인쇄 / 저장</button>
    </header>
    ${chapters.join('\n')}
    <footer>Published on NANIP (https://nanip.app) — 소설을 읽지 마라. 소설 속으로 난입하라.</footer>
  </article>
</body>
</html>`;
}
