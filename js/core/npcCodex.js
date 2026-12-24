// NANIP Permanent NPC & Faction Codex Engine (v4.2.0)
// Stores ultra-detailed 9-field character profiles, factions, and compressed portrait images in IndexedDB.

const CODEX_DB_NAME = 'nanip_codex_db_v1';
const CODEX_STORE = 'codex';
const CODEX_KEY = 'main_codex';
const CODEX_LS_FALLBACK = 'nanip_codex_fallback_v1';

export function createEmptyCodex() {
  return { characters: [], factions: [] };
}

function normalizeCodex(raw) {
  return {
    characters: Array.isArray(raw?.characters) ? raw.characters : [],
    factions: Array.isArray(raw?.factions) ? raw.factions : []
  };
}

function openCodexDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(CODEX_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CODEX_STORE)) db.createObjectStore(CODEX_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCodex() {
  try {
    const db = await openCodexDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(CODEX_STORE, 'readonly');
      const req = tx.objectStore(CODEX_STORE).get(CODEX_KEY);
      req.onsuccess = () => resolve(normalizeCodex(req.result));
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      if (typeof localStorage === 'undefined') return createEmptyCodex();
      const raw = localStorage.getItem(CODEX_LS_FALLBACK);
      return raw ? normalizeCodex(JSON.parse(raw)) : createEmptyCodex();
    } catch {
      return createEmptyCodex();
    }
  }
}

export async function saveCodex(codex) {
  const clean = normalizeCodex(codex);
  try {
    const db = await openCodexDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CODEX_STORE, 'readwrite');
      tx.objectStore(CODEX_STORE).put(clean, CODEX_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CODEX_LS_FALLBACK, JSON.stringify(clean));
      }
    } catch {}
  }
  return clean;
}

function pickRicher(prevVal, nextVal) {
  const a = String(prevVal || '').trim();
  const b = String(nextVal || '').trim();
  return b.length >= a.length ? b : a;
}

export function upsertCodexCharacter(codex, input = {}) {
  const c = normalizeCodex(codex);
  const name = String(input.name || '').trim();
  if (!name) return c;
  const now = new Date().toISOString();
  const idx = c.characters.findIndex(x => x.id === input.id || x.name === name);
  if (idx >= 0) {
    const prev = c.characters[idx];
    c.characters[idx] = {
      ...prev,
      role: pickRicher(prev.role, input.role) || '주요 등장인물',
      faction: pickRicher(prev.faction, input.faction) || '무소속',
      appearance: pickRicher(prev.appearance, input.appearance),
      personality: pickRicher(prev.personality, input.personality),
      speechStyle: pickRicher(prev.speechStyle, input.speechStyle),
      sampleQuote: pickRicher(prev.sampleQuote, input.sampleQuote),
      ability: pickRicher(prev.ability, input.ability),
      goal: pickRicher(prev.goal, input.goal),
      secret: pickRicher(prev.secret, input.secret),
      sourceTitle: prev.sourceTitle || input.sourceTitle || '직접 등록',
      portraitDataUrl: input.portraitDataUrl || prev.portraitDataUrl || '',
      updatedAt: now
    };
  } else {
    c.characters.unshift({
      id: input.id || `codex-ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      role: String(input.role || '주요 등장인물').trim(),
      faction: String(input.faction || '무소속').trim(),
      appearance: String(input.appearance || '').trim(),
      personality: String(input.personality || '').trim(),
      speechStyle: String(input.speechStyle || '').trim(),
      sampleQuote: String(input.sampleQuote || '').trim(),
      ability: String(input.ability || '').trim(),
      goal: String(input.goal || '').trim(),
      secret: String(input.secret || '').trim(),
      sourceTitle: String(input.sourceTitle || '직접 등록').trim(),
      favorite: Boolean(input.favorite),
      portraitDataUrl: String(input.portraitDataUrl || ''),
      createdAt: now,
      updatedAt: now
    });
  }
  c.characters = c.characters.slice(0, 250);
  return c;
}

export function upsertCodexFaction(codex, input = {}) {
  const c = normalizeCodex(codex);
  const name = String(typeof input === 'string' ? input : (input.name || '')).trim();
  if (!name) return c;
  const obj = typeof input === 'string' ? { name } : input;
  const now = new Date().toISOString();
  const idx = c.factions.findIndex(x => x.id === obj.id || x.name === name);
  if (idx >= 0) {
    const prev = c.factions[idx];
    c.factions[idx] = {
      ...prev,
      alignment: pickRicher(prev.alignment, obj.alignment) || '중립',
      territory: pickRicher(prev.territory, obj.territory),
      doctrine: pickRicher(prev.doctrine, obj.doctrine),
      summary: pickRicher(prev.summary, obj.summary),
      sourceTitle: prev.sourceTitle || obj.sourceTitle || '직접 등록',
      portraitDataUrl: obj.portraitDataUrl || prev.portraitDataUrl || '',
      updatedAt: now
    };
  } else {
    c.factions.unshift({
      id: obj.id || `codex-fac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      alignment: String(obj.alignment || '중립').trim(),
      territory: String(obj.territory || '').trim(),
      doctrine: String(obj.doctrine || '').trim(),
      summary: String(obj.summary || '').trim(),
      sourceTitle: String(obj.sourceTitle || '직접 등록').trim(),
      favorite: Boolean(obj.favorite),
      portraitDataUrl: String(obj.portraitDataUrl || ''),
      createdAt: now,
      updatedAt: now
    });
  }
  c.factions = c.factions.slice(0, 120);
  return c;
}

export function mergePersonaIntoCodex(codex, persona = {}, sourceTitle = '') {
  let next = normalizeCodex(codex);
  const src = String(sourceTitle || persona.sourceTitle || persona.label || '추출된 소설').trim();
  let addedChars = 0;
  let addedFactions = 0;

  if (persona.protagonist?.name) {
    const p = persona.protagonist;
    next = upsertCodexCharacter(next, {
      name: p.name,
      role: p.title ? `주인공 (${p.title})` : '주인공',
      faction: (typeof persona.factions?.[0] === 'string' ? persona.factions[0] : persona.factions?.[0]?.name) || '무소속',
      appearance: p.appearance || '',
      personality: p.personality || p.motivation || '',
      speechStyle: p.speechStyle || '',
      sampleQuote: p.sampleQuote || '',
      ability: p.ability || '',
      goal: p.motivation || '',
      secret: p.secret || '',
      sourceTitle: src
    });
    addedChars += 1;
  }

  for (const n of (persona.npcs || [])) {
    if (!n?.name) continue;
    next = upsertCodexCharacter(next, {
      name: n.name,
      role: n.role || '주요 등장인물',
      faction: n.faction || '무소속',
      appearance: n.appearance || '',
      personality: n.personality || '',
      speechStyle: n.speechStyle || '',
      sampleQuote: n.sampleQuote || '',
      ability: n.ability || '',
      goal: n.goal || '',
      secret: n.secret || '',
      sourceTitle: src
    });
    addedChars += 1;
  }

  for (const f of (persona.factions || [])) {
    if (!f) continue;
    const obj = typeof f === 'string' ? { name: f } : f;
    if (!obj.name) continue;
    next = upsertCodexFaction(next, { ...obj, sourceTitle: src });
    addedFactions += 1;
  }

  return { codex: next, addedChars, addedFactions };
}

export const PORTRAIT_ART_STYLES = {
  webnovel: {
    label: '✨ 웹소설 반실사',
    prompt: 'High-quality Korean web-novel character portrait illustration (bust-up, dramatic cinematic lighting, painterly semi-realistic anime style, dark atmospheric background, no text, no watermark).'
  },
  murim: {
    label: '🖌️ 동양 무협 수묵화',
    prompt: 'Masterpiece East Asian martial arts (Murim) portrait, expressive sumi-e ink wash brush strokes with subtle gold leaf accents, misty mountain aura, dramatic rim lighting, no text.'
  },
  darkfantasy: {
    label: '⚔️ 다크 판타지 유화',
    prompt: 'Gritty dark fantasy classical oil painting portrait, Rembrandt chiaroscuro lighting, intricate weathered armor or robes, moody gothic atmosphere, highly detailed, no text.'
  },
  cosmic: {
    label: '👁️ 코즈믹 호러 기괴화',
    prompt: 'Lovecraftian cosmic horror portrait illustration, eerie eldritch astral glow, non-Euclidean shadow tendrils in background, unsettling surreal elegance, deep indigo and sickly violet palette, no text.'
  }
};

export const CODEX_RELATION_TYPES = [
  '⚔️ 원수',
  '🤝 혈맹·동료',
  '🎓 사제',
  '💘 연인·애증',
  '🩸 배신자',
  '👑 주종',
  '🕵️ 라이벌'
];

export function linkCodexRelation(codex, fromId, targetName, relType = '⚔️ 원수') {
  const c = normalizeCodex(codex);
  const cleanTarget = String(targetName || '').trim();
  if (!cleanTarget) return c;
  const src = c.characters.find(x => x.id === fromId);
  if (!src || src.name === cleanTarget) return c;
  if (!Array.isArray(src.relations)) src.relations = [];
  src.relations = src.relations.filter(r => r.targetName !== cleanTarget);
  src.relations.push({ targetName: cleanTarget, type: relType });

  // Reciprocal link if target also exists in Codex
  const dst = c.characters.find(x => x.name === cleanTarget);
  if (dst) {
    if (!Array.isArray(dst.relations)) dst.relations = [];
    dst.relations = dst.relations.filter(r => r.targetName !== src.name);
    dst.relations.push({ targetName: src.name, type: relType });
  }
  return c;
}

export function removeCodexRelation(codex, fromId, targetName) {
  const c = normalizeCodex(codex);
  const src = c.characters.find(x => x.id === fromId);
  if (src && Array.isArray(src.relations)) {
    src.relations = src.relations.filter(r => r.targetName !== targetName);
  }
  return c;
}

export function buildMultiCastSummonDirective(selectedChars = []) {
  const list = (selectedChars || []).filter(Boolean);
  if (!list.length) return '';
  const charLines = list.map(c =>
    `- ${c.name} (${c.role}/${c.faction}): 외형[${c.appearance || '원작 기반'}] / 성격[${c.personality || '기본'}] / 말투[${c.speechStyle || '기본'}]${c.secret ? ` / 속내[${c.secret}]` : ''}`
  );
  const relLines = [];
  const seenPairs = new Set();
  for (const c of list) {
    for (const r of (c.relations || [])) {
      const key = [c.name, r.targetName].sort().join('::');
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      relLines.push(`- ${c.name} ↔ ${r.targetName}: ${r.type} (두 인물이 마주칠 때 이 관계의 텐션과 서브텍스트를 대사에 녹이세요)`);
    }
  }
  return `[🎬 도감 일괄 캐스팅 (${list.length}명 등장)]\n${charLines.join('\n')}` +
    (relLines.length ? `\n[🕸️ 캐스팅 인물 관계망]\n${relLines.join('\n')}` : '');
}

export function buildPortraitPrompt(entry = {}, kind = 'character', artStyle = 'webnovel') {
  const styleSpec = PORTRAIT_ART_STYLES[artStyle] || PORTRAIT_ART_STYLES.webnovel;
  if (kind === 'faction') {
    const details = [
      entry.name ? `Faction emblem & stronghold for "${entry.name}"` : 'Dark fantasy faction crest',
      entry.alignment ? `Alignment: ${entry.alignment}` : '',
      entry.territory ? `Setting: ${entry.territory}` : '',
      entry.summary ? `Lore: ${entry.summary}` : ''
    ].filter(Boolean).join('. ');
    return `${styleSpec.prompt} Faction crest emblem & stronghold illustration. ${details}`;
  }
  const details = [
    entry.role ? `Role: ${entry.role}` : '',
    entry.faction && entry.faction !== '무소속' ? `Faction: ${entry.faction}` : '',
    entry.appearance ? `Appearance: ${entry.appearance}` : '',
    entry.personality ? `Vibe & expression: ${entry.personality}` : '',
    entry.ability ? `Aura / weapon: ${entry.ability}` : ''
  ].filter(Boolean).join('. ');
  return `${styleSpec.prompt} Character "${entry.name || 'Hero'}". ${details}`;
}

export function compressImageToDataUrl(source, maxSize = 256, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') return reject(new Error('Canvas unavailable'));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const side = Math.min(img.width, img.height);
      const sx = Math.floor((img.width - side) / 2);
      const sy = Math.floor((img.height - side) / 2);
      canvas.width = maxSize;
      canvas.height = maxSize;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
      try {
        resolve(canvas.toDataURL('image/webp', quality));
      } catch {
        resolve(canvas.toDataURL('image/jpeg', quality));
      }
    };
    img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
    if (typeof source === 'string') {
      img.src = source;
    } else {
      const reader = new FileReader();
      reader.onload = () => { img.src = reader.result; };
      reader.onerror = () => reject(new Error('파일 읽기 실패'));
      reader.readAsDataURL(source);
    }
  });
}

export function exportCodexJson(codex) {
  const c = normalizeCodex(codex);
  return JSON.stringify({
    format: 'NANIP_CODEX_V1',
    exportedAt: new Date().toISOString(),
    characterCount: c.characters.length,
    factionCount: c.factions.length,
    characters: c.characters,
    factions: c.factions
  }, null, 2);
}

export function importCodexJson(jsonText, currentCodex = createEmptyCodex()) {
  const parsed = JSON.parse(String(jsonText || '{}'));
  let next = normalizeCodex(currentCodex);
  let addedChars = 0;
  let addedFactions = 0;
  for (const ch of (parsed?.characters || [])) {
    if (!ch?.name) continue;
    next = upsertCodexCharacter(next, ch);
    addedChars += 1;
  }
  for (const fac of (parsed?.factions || [])) {
    if (!fac?.name) continue;
    next = upsertCodexFaction(next, fac);
    addedFactions += 1;
  }
  if (!addedChars && !addedFactions) {
    throw new Error('가져올 유효한 도감 데이터가 없습니다.');
  }
  return { codex: next, addedChars, addedFactions };
}
