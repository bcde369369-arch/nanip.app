// Story DNA, Author Persona, Draft Writer & Book Cover Engine (NANIP 서재)
import { publicPersona } from './workBook.js?v=1.8.0';
import { mergeCraft } from './styleEngine.js?v=1.0.0';

export const PERSONA_PRESETS = [
  { id: 'dark-fantasy', name: '다크 판타지 서사', tone: '웅장하고 서늘한 비극미, 치밀한 세계관 묘사' },
  { id: 'classic-murim', name: '정통 무협 비장미', tone: '강호의 의협과 살기, 날카로운 초식 묘사' },
  { id: 'cyber-noir', name: '사이버펑크 하드보일드', tone: '건조하고 속도감 있는 네온 도시 느와르' },
  { id: 'romance-court', name: '로맨스 섬세한 감성', tone: '인물 간 미묘한 감정선과 화려한 궁정 분위기' },
  { id: 'multiverse-twist', name: '멀티버스·회귀 사이다', tone: '시원한 전개와 원작을 비트는 통쾌한 반전' }
];

export const COVER_PALETTES = [
  { id: 'obsidian-gold', name: '옵시디언 골드', bg1: '#1a1528', bg2: '#09080f', accent: '#dfc08a', glow: '#9d6bff' },
  { id: 'crimson-blood', name: '크림슨 블러드', bg1: '#2d0f18', bg2: '#0c070a', accent: '#f43f5e', glow: '#fb923c' },
  { id: 'emerald-jade', name: '에메랄드 비취', bg1: '#0d2622', bg2: '#070f0e', accent: '#34d399', glow: '#dfc08a' },
  { id: 'neon-cyber', name: '네온 사이버', bg1: '#0e1d36', bg2: '#070b14', accent: '#38bdf8', glow: '#c084fc' },
  { id: 'rose-velvet', name: '로즈 벨벳', bg1: '#2e1226', bg2: '#0f080e', accent: '#f472b6', glow: '#f3dfb6' },
  { id: 'deep-cosmos', name: '딥 스페이스', bg1: '#141136', bg2: '#060612', accent: '#a78bfa', glow: '#38bdf8' }
];

export const COVER_EMBLEMS = [
  { id: 'd20', name: 'D20 차원문' },
  { id: 'sword', name: '검과 달' },
  { id: 'core', name: '사이버 코어' },
  { id: 'crown', name: '고대 왕관' },
  { id: 'compass', name: '성좌 나침반' }
];

const GENRE_RULES = [
  { id: 'murim', label: 'MARTIAL ARTS', regex: /무림|강호|검기|내공|혈교|화산|객잔|장문인|마교|문파/ },
  { id: 'apocalypse', label: 'APOCALYPSE', regex: /좀비|감염|멸망|생존|지하철|아포칼립스|방사능|폐허|봉쇄/ },
  { id: 'fantasy', label: 'FANTASY', regex: /마법|성녀|마왕|기사|드래곤|제국|왕국|마탑|용사|던전/ },
  { id: 'fantasy', label: 'SCI-FI', regex: /우주|로봇|안드로이드|외계|함선|사이버|인공지능|궤도|행성/ },
  { id: 'fantasy', label: 'ROMANCE', regex: /공작|황태자|약혼|파혼|영애|무도회|로맨스|사랑|궁정/ }
];

function escXml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getEmblemSvgPath(emblemId, accent, glow) {
  switch (emblemId) {
    case 'sword':
      return `
        <circle cx="150" cy="175" r="46" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.55" />
        <path d="M168 136 A36 36 0 1 0 168 214 A28 28 0 1 1 168 136 Z" fill="${glow}" opacity="0.45" />
        <line x1="150" y1="112" x2="150" y2="236" stroke="${accent}" stroke-width="3.2" stroke-linecap="round" />
        <line x1="130" y1="202" x2="170" y2="202" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
      `;
    case 'core':
      return `
        <polygon points="150,122 196,148 196,202 150,228 104,202 104,148" fill="none" stroke="${accent}" stroke-width="2" />
        <circle cx="150" cy="175" r="24" fill="${glow}" opacity="0.35" stroke="${accent}" stroke-width="2" />
        <circle cx="150" cy="175" r="8" fill="#ffffff" opacity="0.9" />
      `;
    case 'crown':
      return `
        <path d="M106 202 L116 146 L138 172 L150 134 L162 172 L184 146 L194 202 Z" fill="${glow}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.4" stroke-linejoin="round" />
        <line x1="106" y1="212" x2="194" y2="212" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" />
      `;
    case 'compass':
      return `
        <circle cx="150" cy="175" r="48" fill="none" stroke="${accent}" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.7" />
        <polygon points="150,118 162,163 207,175 162,187 150,232 138,187 93,175 138,163" fill="${glow}" fill-opacity="0.3" stroke="${accent}" stroke-width="2" />
        <circle cx="150" cy="175" r="6" fill="#ffffff" />
      `;
    case 'd20':
    default:
      return `
        <ellipse cx="150" cy="175" rx="64" ry="26" fill="none" stroke="${accent}" stroke-width="1.2" opacity="0.5" transform="rotate(-24 150 175)" />
        <ellipse cx="150" cy="175" rx="64" ry="26" fill="none" stroke="${accent}" stroke-width="1.2" opacity="0.5" transform="rotate(24 150 175)" />
        <polygon points="150,124 192,149 192,201 150,226 108,201 108,149" fill="${glow}" fill-opacity="0.22" stroke="${accent}" stroke-width="2.4" stroke-linejoin="round" />
        <polygon points="150,142 176,192 124,192" fill="none" stroke="${accent}" stroke-width="1.8" />
        <circle cx="150" cy="175" r="7" fill="#ffffff" opacity="0.9" />
      `;
  }
}

export function renderCoverSvg({
  title = '이름 없는 세계관',
  subtitle = 'ENTER THE STORY',
  author = '익명 작가',
  genreLabel = 'ORIGINAL',
  paletteId = 'obsidian-gold',
  emblemId = 'd20'
}) {
  const p = COVER_PALETTES.find(c => c.id === paletteId) || COVER_PALETTES[0];
  const uid = `cov_${paletteId}_${emblemId}`;
  const displayTitle = title.length > 18 ? title.slice(0, 18) + '…' : title;
  const displaySub = (subtitle || 'NANIP ORIGINAL EDITION').slice(0, 28);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="100%" height="100%" role="img" aria-label="${escXml(title)} 표지">
    <defs>
      <radialGradient id="${uid}_bg" cx="50%" cy="42%" r="68%">
        <stop offset="0%" stop-color="${p.bg1}" />
        <stop offset="100%" stop-color="${p.bg2}" />
      </radialGradient>
      <radialGradient id="${uid}_glow" cx="50%" cy="44%" r="36%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.42" />
        <stop offset="100%" stop-color="${p.glow}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="300" height="400" rx="14" fill="url(#${uid}_bg)" />
    <circle cx="150" cy="175" r="110" fill="url(#${uid}_glow)" />
    <rect x="14" y="14" width="272" height="372" rx="10" fill="none" stroke="${p.accent}" stroke-opacity="0.42" stroke-width="1.2" />
    <text x="150" y="46" text-anchor="middle" fill="${p.accent}" font-family="sans-serif" font-size="10" font-weight="700" letter-spacing="3">${escXml(genreLabel)}</text>
    ${getEmblemSvgPath(emblemId, p.accent, p.glow)}
    <line x1="70" y1="264" x2="230" y2="264" stroke="${p.accent}" stroke-opacity="0.4" stroke-width="1" />
    <text x="150" y="296" text-anchor="middle" fill="#f7f4ee" font-family="Georgia, serif" font-size="18" font-weight="700">${escXml(displayTitle)}</text>
    <text x="150" y="320" text-anchor="middle" fill="${p.accent}" font-family="sans-serif" font-size="10" opacity="0.88">${escXml(displaySub)}</text>
    <text x="150" y="364" text-anchor="middle" fill="#b7b2c2" font-family="sans-serif" font-size="11" letter-spacing="1">WRITTEN BY ${escXml(author)}</text>
  </svg>`;
}

const FACTION_BLACKLIST = new Set([
  '아파', '고파', '슬파', '돌파', '격파', '전파', '여파', '음파', '주파', '파파', '충격파', '전자파', '광파', '풍파', '한파', '열파',
  '비교', '설교', '종교', '학교', '외교', '수교', '포교', '교교', '친교', '절교', '국교', '선교', '주교', '조교',
  '판단', '결단', '중단', '절단', '수단', '극단', '집단', '일단', '단단', '명단', '계단', '무단', '부단', '중단', '전단', '후단',
  '주가', '추가', '허가', '불가', '평가', '물가', '대가', '작가', '국가', '가가', '자가', '타가', '전가', '참가', '증가', '휴가',
  '그들의', '우리의', '모든', '다른', '어떤', '이곳', '저곳', '사람', '세상', '본능', '기세', '목소리'
]);

const VALID_2CHAR_FACTIONS = new Set([
  '혈교', '마교', '정파', '사파', '개방', '당가', '마탑', '제국', '왕국', '길드', '협회', '상단', '연합', '함대', '문파', '신전', '성소'
]);

const CHAR_NON_NAMES = new Set([
  '그녀', '그들', '사람', '모두', '누군', '누구', '당신', '우리', '자신', '이곳', '저곳', '오늘', '내일', '지금',
  '하지만', '그러나', '그리고', '마침내', '결국', '순간', '본능', '기세', '목소리', '그림자', '바람', '불꽃', '연기',
  '하늘', '어둠', '소리', '마음', '가슴', '눈빛', '표정', '생각', '기억', '시간', '세상', '인간', '존재', '괴물',
  '선배', '후배', '스승', '제자', '아버지', '어머니', '형님', '누님', '아우', '동생', '친구', '동료', '적들',
  '아무', '무엇', '어디', '여기', '저기', '그것', '이것', '저것', '하나', '둘이', '모습', '얼굴', '손끝', '발걸음',
  '들어', '나와', '가서', '보고', '듣고', '알고', '모르', '있어', '없어', '하며', '하고', '되어', '보여', '들려', '열어', '잡아', '밀어', '꺼내'
]);

const VERB_PARTICLE_END_RE = /[을를은는이가의와과도만며고서자던할줄될적게지다요네라로에]$/;

export function extractFactionsAndCharacters(rawText) {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      factions: [],
      npcs: []
    };
  }

  // 1. Extract Factions with strict boundary & blacklist filtering
  const factionCounts = new Map();
  const factionRegex = /([가-힣A-Za-z0-9]{2,9}(?:파|교|세가|제국|왕국|기사단|마탑|길드|협회|상단|연합|함대|가문|연구소|군단|문파|신전|성소|조직)|(?:혈교|마교|정파|사파|개방|당가|마탑|제국|왕국|길드|협회|상단|연합|함대|문파|신전|성소))(?=\s|[.,!?"”']|의|은|는|이|가|을|를|에|에서|과|와|$)/g;
  for (const m of text.matchAll(factionRegex)) {
    const f = m[1].trim();
    if (FACTION_BLACKLIST.has(f)) continue;
    if (f.length === 2 && !VALID_2CHAR_FACTIONS.has(f)) continue;
    if (f.length >= 2 && f.length <= 10) {
      factionCounts.set(f, (factionCounts.get(f) || 0) + 1);
    }
  }
  const factions = [...factionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name]) => name);

  // 2. Extract Major Characters with strict verb/adjective/particle rejection
  const charMap = new Map();

  const addChar = (rawName, role, idx) => {
    const clean = (rawName || '').trim();
    if (clean.length < 2 || clean.length > 3) return;
    if (CHAR_NON_NAMES.has(clean)) return;
    if (VERB_PARTICLE_END_RE.test(clean)) return;
    if (factions.includes(clean)) return;
    const prev = charMap.get(clean);
    if (prev) {
      prev.count += 1;
      if (role && prev.role === '주요 등장인물') prev.role = role;
    } else {
      charMap.set(clean, { name: clean, role: role || '주요 등장인물', count: 1, firstIdx: idx ?? 0 });
    }
  };

  // Pattern A: "이름 + 직위/역할" (strict 2~3 char Korean name before title)
  const titleAfter = /(?:^|[\s"“'.,!?])([가-힣]{2,3})\s+(공작|성녀|기사단장|기사|장문인|소교주|교주|대장|사령관|박사|기관사|마법사|대현자|황녀|황자|황태자|마탑주|장로|도객|검객|선배|사형|사저|사숙|팀장|상인|해커|기록관)(?=\s|[.,!?"”']|이|가|은|는|을|를|의|에게|와|과|$)/g;
  for (const m of text.matchAll(titleAfter)) {
    addChar(m[1], m[2], m.index);
  }

  // Pattern B: "직위/역할 + 이름" (strip trailing Korean particles)
  const titleBefore = /(공작|성녀|기사단장|기사|장문인|소교주|교주|대장|사령관|박사|기관사|마법사|대현자|황녀|황자|황태자|마탑주|장로|도객|검객|선배|사형|사저|상인|해커|기록관)\s+([가-힣]{2,3}?)(?:이|가|은|는|을|를|의|에게|와|과)?(?=\s|[.,!?"”']|$)/g;
  for (const m of text.matchAll(titleBefore)) {
    addChar(m[2], m[1], m.index);
  }

  // Pattern C: Dialogue/action subject (2~3 char name + particle + speech verb)
  const speakerRe = /(?:^|[\s"“'.,!?])([가-힣]{2,3})(?:이|가|은|는)\s+(?:말했다|외쳤다|속삭였다|웃었다|돌아보았다|물었다|바라보았다|대답했다|소리쳤다|중얼거렸다|검을|칼을|눈을)/g;
  for (const m of text.matchAll(speakerRe)) {
    addChar(m[1], '주요 등장인물', m.index);
  }

  // Count total occurrences of each candidate name in the full text to filter one-off noise
  const isLongText = text.length > 350;
  const filteredCandidates = [...charMap.values()]
    .map(c => {
      const totalHits = (text.match(new RegExp(c.name, 'g')) || []).length;
      return { ...c, totalHits };
    })
    .filter(c => (isLongText ? c.totalHits >= 2 : c.totalHits >= 1))
    .sort((a, b) => b.totalHits - a.totalHits || b.count - a.count)
    .slice(0, 6);

  // Match each character to the nearest mentioned faction by actual distance in text
  const npcs = filteredCandidates.map(c => {
    let matchedFaction = factions.length ? factions[0] : '무소속';
    if (factions.length > 0) {
      let bestDist = Infinity;
      for (const f of factions) {
        let searchFrom = 0;
        while (true) {
          const pos = text.indexOf(f, searchFrom);
          if (pos === -1) break;
          const dist = Math.abs(pos - c.firstIdx);
          if (dist < bestDist) {
            bestDist = dist;
            matchedFaction = f;
          }
          searchFrom = pos + f.length;
        }
      }
      if (bestDist > 260) matchedFaction = '무소속';
    }
    return { name: c.name, role: c.role, faction: matchedFaction };
  });

  return {
    factions,
    npcs
  };
}

export function extractStylePassages(rawText, maxTotalChars = 900) {
  const clean = (rawText || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!clean) return [];

  // Split into non-empty blocks and skip short chapter titles / metadata lines
  const rawBlocks = clean
    .split(/\n{2,}|\n/)
    .map(b => b.trim())
    .filter(b => b.length >= 25 && !/^(?:제?\s*\d+\s*[화장권편부]|프롤로그|에필로그|목차|작가의\s*말|\*+|\-+|=+)/i.test(b));

  if (!rawBlocks.length) return [clean.slice(0, Math.min(350, maxTotalChars))];

  // Group 2~4 adjacent lines into natural ~240-320 char prose/dialogue passages
  const buildPassageAt = (startIdx) => {
    let out = '';
    for (let i = startIdx; i < rawBlocks.length && i < startIdx + 5; i++) {
      const next = out ? `${out}\n${rawBlocks[i]}` : rawBlocks[i];
      if (next.length > 340 && out.length >= 160) break;
      out = next;
    }
    return out.slice(0, 340).trim();
  };

  const candidates = [];
  const anchors = rawBlocks.length > 20
    ? [Math.floor(rawBlocks.length * 0.08), Math.floor(rawBlocks.length * 0.42), Math.floor(rawBlocks.length * 0.72)]
    : [0, Math.floor(rawBlocks.length * 0.5)];

  const seen = new Set();
  let total = 0;
  for (const idx of anchors) {
    const p = buildPassageAt(Math.max(0, Math.min(rawBlocks.length - 1, idx)));
    if (p.length < 40 || seen.has(p)) continue;
    if (total + p.length > maxTotalChars && candidates.length > 0) break;
    seen.add(p);
    candidates.push(p);
    total += p.length;
  }

  return candidates;
}

export function extractPersonaFromNovel(rawText) {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      label: '미추출 (기본 서사)',
      pov: '3인칭',
      pacing: '균형 잡힌 서사형',
      dialogueRatio: 25,
      dialogueStyle: '대사·묘사 균형형',
      mood: '몰입감 있는 웹소설 서사',
      sampleLines: [],
      styleGuide: '자연스럽고 몰입감 있는 한국어 웹소설 문체로 서술합니다.'
    };
  }

  // 1. POV detection
  const firstPersonHits = (text.match(/(?:나는|내가|나를|나의|내\s|나도)/g) || []).length;
  const pov = firstPersonHits >= 2 ? '1인칭' : '3인칭';

  // 2. Sentence pacing (average length)
  const sentences = text
    .split(/(?<=[.!?。\n])\s*/)
    .map(s => s.trim())
    .filter(s => s.length >= 6);
  const avgLen = sentences.length
    ? Math.round(sentences.reduce((acc, s) => acc + s.length, 0) / sentences.length)
    : 35;
  const pacing =
    avgLen < 32
      ? `속도감 있는 단문형 (평균 ${avgLen}자)`
      : avgLen <= 58
      ? `균형 잡힌 서사형 (평균 ${avgLen}자)`
      : `유려한 장문 묘사형 (평균 ${avgLen}자)`;

  // 3. Dialogue ratio
  const quoteMatches = text.match(/["“'][^"”'\n]{2,}["”']/g) || [];
  const quoteChars = quoteMatches.reduce((acc, q) => acc + q.length, 0);
  const dialogueRatio = Math.min(95, Math.round((quoteChars / Math.max(1, text.length)) * 100));
  const dialogueStyle =
    dialogueRatio >= 38
      ? `대사 중심 극적 전개 (${dialogueRatio}%)`
      : dialogueRatio >= 16
      ? `대사·묘사 균형형 (${dialogueRatio}%)`
      : `서사·묘사 중심 몰입형 (${dialogueRatio}%)`;

  // 4. Mood & vocabulary DNA
  const moods = [];
  if (/피|어둠|죽음|비극|저주|멸망|그림자|차가운/.test(text)) moods.push('다크·긴장감');
  if (/검기|내공|강호|혈교|살기|초식|객잔|무림/.test(text)) moods.push('비장·무협');
  if (/네온|로봇|AI|우주|함선|사이버|데이터|외계/.test(text)) moods.push('사이버·SF');
  if (/심장|미소|눈물|약혼|그녀|손끝|사랑|무도회/.test(text)) moods.push('서정·감성');
  if (/좀비|감염|생존|비상|지하철|폐허/.test(text)) moods.push('극한 생존');
  const mood = moods.length ? moods.slice(0, 2).join(' · ') : '정통 서사·몰입형';

  // 5. Representative sample lines & Few-shot style passages
  const sampleLines = sentences
    .filter(s => s.length >= 16 && s.length <= 95)
    .slice(0, 2);
  const samplePassages = extractStylePassages(text, 900);

  const label = `${mood} · ${pov}`;
  const styleGuide = `${pov} 시점, ${pacing}, ${dialogueStyle}, 분위기: ${mood}.`;
  const { factions, npcs } = extractFactionsAndCharacters(text);

  return {
    label,
    pov,
    pacing,
    dialogueRatio,
    dialogueStyle,
    mood,
    sampleLines,
    samplePassages,
    styleGuide,
    factions,
    npcs
  };
}

export function mergePersonasLocal(personas = [], customName = '') {
  const valid = (personas || []).filter(p => p && p.label && !p.label.startsWith('미추출'));
  if (!valid.length) return extractPersonaFromNovel('');
  if (valid.length === 1) return { ...valid[0] };

  const dedupeStrings = (arr, limit) => {
    const out = [];
    const seen = new Set();
    for (const item of arr) {
      const s = String(item || '').trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
      if (out.length >= limit) break;
    }
    return out;
  };

  // Interleave sample passages so every source book's rhythm is represented
  const passagePool = [];
  for (let round = 0; round < 3; round++) {
    for (const p of valid) {
      if (p.samplePassages?.[round]) passagePool.push(p.samplePassages[round]);
    }
  }
  const samplePassages = dedupeStrings(passagePool, 4);
  const sampleLines = dedupeStrings(valid.flatMap(p => p.sampleLines || []), 4);
  const writingTraits = dedupeStrings(valid.flatMap(p => p.writingTraits || []), 6);
  const styleRules = dedupeStrings(valid.flatMap(p => p.styleRules || []), 6);
  const glossary = dedupeStrings(valid.flatMap(p => p.glossary || []), 8);

  // Merge factions by name (prefer richer {name, alignment, summary} objects)
  const factionMap = new Map();
  for (const p of valid) {
    for (const f of p.factions || []) {
      const name = (typeof f === 'string' ? f : f?.name || '').trim();
      if (!name) continue;
      const existing = factionMap.get(name);
      if (!existing || (typeof existing === 'string' && typeof f !== 'string')) {
        factionMap.set(name, f);
      }
    }
  }
  const factions = [...factionMap.values()].slice(0, 10);

  // Primary protagonist from first book that has one; secondary protagonists preserved in NPCs
  const primaryProt = valid.find(p => p.protagonist?.name)?.protagonist || null;
  const npcMap = new Map();
  for (const p of valid) {
    if (p.protagonist?.name && primaryProt && p.protagonist.name !== primaryProt.name) {
      npcMap.set(p.protagonist.name, {
        name: p.protagonist.name,
        role: p.protagonist.title || '원작 주인공',
        faction: p.sourceTitle || '융합 원작',
        personality: p.protagonist.speechStyle || '',
        goal: p.protagonist.motivation || ''
      });
    }
    for (const n of p.npcs || []) {
      const name = (n?.name || '').trim();
      if (!name) continue;
      const existing = npcMap.get(name);
      if (!existing || (!existing.personality && n.personality)) {
        npcMap.set(name, n);
      }
    }
  }
  const npcs = [...npcMap.values()].slice(0, 12);

  const sourceBooks = dedupeStrings(
    valid.flatMap(p => (Array.isArray(p.sourceBooks) && p.sourceBooks.length ? p.sourceBooks : [p.sourceTitle || p.label])),
    8
  );
  const moods = dedupeStrings(valid.flatMap(p => String(p.mood || '').split('·').map(s => s.trim())), 3);
  const combinedMood = moods.join(' · ') || valid[0].mood;
  const worldRulesList = dedupeStrings(valid.map(p => p.worldRules), 3);
  const titleName = (customName || '').trim() || `👑 [융합 ${sourceBooks.length}권] ${sourceBooks.slice(0, 2).join(' + ')}`;

  return {
    ...valid[0],
    // Own only when every book is; unknown as soon as one is
    source: valid.every(p => p.source === 'own') ? 'own' : valid.every(p => p.source) ? 'safe' : undefined,
    memoryId: undefined,
    sourceTitle: titleName,
    sourceBooks,
    isFused: true,
    workId: undefined,
    book: undefined,
    craft: mergeCraft(valid),
    isAiExtracted: valid.some(p => p.isAiExtracted),
    mood: combinedMood,
    label: `[융합 ${sourceBooks.length}권] ${combinedMood} · ${valid[0].pov}`,
    coverageLabel: `다중 페르소나 융합 (${sourceBooks.length}권: ${sourceBooks.join(' + ')})`,
    styleGuide: valid.map(p => p.styleGuide).filter(Boolean).slice(0, 2).join(' / '),
    worldRules: worldRulesList.join(' / '),
    writingTraits,
    styleRules,
    glossary,
    protagonist: primaryProt,
    sampleLines,
    samplePassages,
    factions,
    npcs
  };
}

export function generateDraftPrologue({ extractedPersona, pov = '3인칭', title, premise, regions = [], npcs = [], originalFate }) {
  const loc = regions[0] || '운명의 중심지';
  const npc0 = npcs[0]?.name || '주인공';
  const npc0Role = npcs[0]?.role || '핵심 인물';
  const npc1 = npcs[1]?.name || '수수께끼의 감시자';
  const actualPov = extractedPersona?.pov || pov;
  const subject = actualPov === '1인칭' ? '나는' : '당신은';
  const moodTag = extractedPersona?.label || '오리지널 서사';

  return `어둠이 짙게 내려앉은 ${loc}. ${premise || `${title}의 세계는 이미 돌이킬 수 없는 균열 앞에 서 있었다.`}\n\n${subject} 차가운 공기를 들이마시며 눈앞의 광경을 마주했다. ${npc0Role} ${npc0}이(가) 결연한 눈빛으로 돌아서고, 그 너머 그림자 속에서 ${npc1}의 기척이 느껴진다.\n\n"이대로라면 원작의 비극은 피할 수 없어."\n\n[${moodTag}] ${originalFate || `${loc}에서 곧 거대한 사건이 시작된다.`} 이제 정해진 결말을 깨뜨릴 단 하나의 변수—바로 난입의 순간이 열렸다.`;
}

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

  let matched = { id: 'fantasy', label: 'ORIGINAL' };
  for (const rule of GENRE_RULES) {
    if (rule.regex.test(text)) {
      matched = rule;
      break;
    }
  }

  const sentences = text.split(/(?<=[.!?。\n])\s*/).filter(Boolean);
  const premise = sentences.slice(0, 2).join(' ').slice(0, 170);

  const { factions, npcs: npcList } = extractFactionsAndCharacters(text);

  const regionSet = new Set();
  const locMatches = text.matchAll(/([가-힣A-Za-z0-9\-]{2,8}(?:성|탑|객잔|광장|시장|역|숲|마을|궁|연구소|정거장|도시|회랑|성소))/g);
  for (const m of locMatches) {
    if (m[1]) regionSet.add(m[1]);
  }
  const regions = Array.from(regionSet).slice(0, 5);
  if (regions.length < 2) {
    regions.push('이야기의 시작점', '숨겨진 경계 구역', '운명의 결전지');
  }

  const originalFate = `원작 타임라인: ${regions[0]}에서 ${npcList[0]?.name || '주인공'}을(를) 둘러싼 비극적 전환점이 곧 시작된다.`;

  return {
    genreTheme: matched.id,
    genreLabel: matched.label,
    premise,
    originalFate,
    regions: Array.from(new Set(regions)).slice(0, 5),
    factions,
    npcs: npcList,
    initialChoices: [
      { text: `${npcList[0]?.name || '주인공'}에게 다가올 원작의 위기를 경고하고 설득한다.`, hint: '영향력(INF) DC 12', tag: 'trust', stat: 'INF', dc: 12 },
      { text: `${regions[0]} 주변의 숨겨진 단서와 배후를 정밀 조사한다.`, hint: '감각(SNS) DC 13', tag: 'investigate', stat: 'SNS', dc: 13 },
      { text: '이능이나 무력을 펼쳐 원작의 첫 사건을 정면으로 뒤튼다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 }
    ]
  };
}

export function buildPublishedWorld(input) {
  const id = input.id || `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const title = (input.title || '이름 없는 세계관').trim();
  const author = (input.author || '익명 작가').trim();
  const extractedPersona = publicPersona(input.extractedPersona) || { ...extractPersonaFromNovel(input.prologue || input.premise || ''), source: 'own' };
  const pov = input.pov || extractedPersona.pov || '3인칭';
  const theme = input.theme || 'fantasy';
  const genreLabel = (input.genreLabel || 'ORIGINAL').toUpperCase();
  const premise = (input.premise || '직접 집필한 오리지널 세계관입니다.').trim();
  const originalFate = (input.originalFate || '원작 타임라인: 머지않아 세계의 운명을 바꿀 사건이 터집니다.').trim();
  const prologue = (input.prologue || premise).trim();
  const cover = {
    paletteId: input.cover?.paletteId || 'obsidian-gold',
    emblemId: input.cover?.emblemId || 'd20',
    subtitle: (input.cover?.subtitle || 'ENTER THE STORY').trim()
  };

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

  const rawFactions = (input.factions || extractedPersona.factions || [])
    .map(f => (typeof f === 'string' ? f.trim() : String(f?.name || '').trim()))
    .filter(Boolean)
    .slice(0, 6);
  const factions = rawFactions.length ? rawFactions : [`${author} 세계관`];

  const rawNpcs = (input.npcs || []).filter(n => n && n.name && n.name.trim());
  const npcs = (rawNpcs.length ? rawNpcs : [{ name: '원작 주인공', role: '핵심 인물', faction: factions[0] }]).map((n, idx) => ({
    id: `${id}-npc-${idx}`,
    name: n.name.trim(),
    role: (n.role || '주요 등장인물').trim(),
    faction: (n.faction || factions[idx % factions.length] || author + ' 세계관').trim(),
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
    extractedPersona,
    pov,
    cover,
    theme,
    genreLabel,
    title,
    premise,
    originalFate,
    prologue,
    mpLabel: '에너지',
    maxTurns: 100,
    locations,
    factions,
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
    v: 2,
    id: worldObj.id,
    title: worldObj.title,
    author: worldObj.author,
    extractedPersona: publicPersona(worldObj.extractedPersona),
    pov: worldObj.pov,
    cover: worldObj.cover,
    theme: worldObj.theme,
    genreLabel: worldObj.genreLabel,
    premise: worldObj.premise,
    originalFate: worldObj.originalFate,
    prologue: worldObj.prologue,
    regions: (worldObj.locations || []).map(l => l.name),
    factions: worldObj.factions || [],
    npcs: (worldObj.npcs || []).map(n => ({ name: n.name, role: n.role, faction: n.faction }))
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
  const coverSvg = world.cover
    ? `<div style="max-width:240px; margin:0 auto 24px;">${renderCoverSvg({
        title: world.title,
        subtitle: world.cover.subtitle,
        author: world.author || state.playerName,
        genreLabel: world.genreLabel,
        paletteId: world.cover.paletteId,
        emblemId: world.cover.emblemId
      })}</div>`
    : '';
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
    .cover { text-align: center; padding: 44px 28px; border: 1px solid rgba(223,192,138,0.35); border-radius: 18px; background: radial-gradient(circle at top, rgba(157,107,255,0.16), rgba(14,13,18,0.96)); margin-bottom: 48px; }
    .eyebrow { font-family: sans-serif; font-size: 12px; letter-spacing: 0.22em; color: #dfc08a; margin-bottom: 14px; }
    h1 { font-size: 26px; margin: 0 0 12px; color: #fff; }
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
      ${coverSvg}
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
