// NANIP Permanent NPC & Faction Codex Engine (v4.5.0)
// Stores ultra-detailed 9-field character profiles, unified 100-stage ranks & 6 stats, factions, and compressed portrait images in IndexedDB.
import { inferRoleStats100, resolvePowerStage, formatUnifiedStatsCompact, computePowerGapRule } from './powerScale.js?v=4.6.0';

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
    const nextRole = pickRicher(prev.role, input.role) || '주요 등장인물';
    const nextAbility = pickRicher(prev.ability, input.ability);
    const inferred = inferRoleStats100(nextRole, input.powerStage || prev.powerStage || 0, `${nextAbility} ${input.appearance || ''}`);
    c.characters[idx] = {
      ...prev,
      role: nextRole,
      faction: pickRicher(prev.faction, input.faction) || '무소속',
      appearance: pickRicher(prev.appearance, input.appearance),
      personality: pickRicher(prev.personality, input.personality),
      speechStyle: pickRicher(prev.speechStyle, input.speechStyle),
      sampleQuote: pickRicher(prev.sampleQuote, input.sampleQuote),
      ability: nextAbility,
      goal: pickRicher(prev.goal, input.goal),
      secret: pickRicher(prev.secret, input.secret),
      powerStage: inferred.powerStage,
      stats6: input.stats6 || prev.stats6 || inferred.stats6,
      sourceTitle: prev.sourceTitle || input.sourceTitle || '직접 등록',
      portraitDataUrl: input.portraitDataUrl || prev.portraitDataUrl || '',
      updatedAt: now
    };
  } else {
    const roleStr = String(input.role || '주요 등장인물').trim();
    const abilityStr = String(input.ability || '').trim();
    const inferred = inferRoleStats100(roleStr, input.powerStage || 0, `${abilityStr} ${input.appearance || ''}`);
    c.characters.unshift({
      id: input.id || `codex-ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      role: roleStr,
      faction: String(input.faction || '무소속').trim(),
      appearance: String(input.appearance || '').trim(),
      personality: String(input.personality || '').trim(),
      speechStyle: String(input.speechStyle || '').trim(),
      sampleQuote: String(input.sampleQuote || '').trim(),
      ability: abilityStr,
      goal: String(input.goal || '').trim(),
      secret: String(input.secret || '').trim(),
      powerStage: inferred.powerStage,
      stats6: input.stats6 || inferred.stats6,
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
  const charLines = list.map(c => {
    const sc = inferRoleStats100(c.role, c.powerStage || 0, c.ability || '');
    const stageInfo = resolvePowerStage(c.powerStage || sc.powerStage, `${c.role} ${c.ability || ''}`);
    const statLine = formatUnifiedStatsCompact(c.stats6 || sc.stats6);
    return `- ${c.name} (${c.role}/${c.faction}) [${stageInfo.badge} | ${statLine}]: 외형[${c.appearance || '원작 기반'}] / 성격[${c.personality || '기본'}] / 말투[${c.speechStyle || '기본'}]${c.secret ? ` / 속내[${c.secret}]` : ''}`;
  });
  const stages = list.map(c => c.powerStage || inferRoleStats100(c.role).powerStage);
  const gapRule = stages.length >= 2 ? computePowerGapRule(Math.max(...stages), Math.min(...stages)) : { directive: '' };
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
    (relLines.length ? `\n[🕸️ 캐스팅 인물 관계망]\n${relLines.join('\n')}` : '') +
    (gapRule.directive ? `\n${gapRule.directive}` : '');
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

function escSvg(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function relationEdgeColor(relType = '') {
  if (/원수|배신/.test(relType)) return '#f87171';
  if (/혈맹|동료/.test(relType)) return '#34d399';
  if (/연인|애증/.test(relType)) return '#f472b6';
  if (/사제|주종/.test(relType)) return '#fbbf24';
  return '#a78bfa';
}

// Visual Relationship Graph SVG (v4.4.0)
export function renderCodexRelationGraphSvg(characters = [], width = 660, height = 380) {
  const list = (characters || []).slice(0, 12);
  if (!list.length) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="160" viewBox="0 0 ${width} 160"><rect width="100%" height="100%" rx="12" fill="rgba(255,255,255,0.03)"/><text x="${width / 2}" y="86" text-anchor="middle" fill="#9ca3af" font-size="14" font-family="sans-serif">도감에 등록된 캐릭터가 없습니다.</text></svg>`;
  }

  const cx = width / 2;
  const cy = height / 2;
  const rx = Math.min(width * 0.36, 230);
  const ry = Math.min(height * 0.34, 130);
  const posByName = new Map();
  const nodes = list.map((c, idx) => {
    const angle = (-Math.PI / 2) + (idx * Math.PI * 2) / Math.max(1, list.length);
    const x = list.length === 1 ? cx : cx + Math.cos(angle) * rx;
    const y = list.length === 1 ? cy : cy + Math.sin(angle) * ry;
    const node = { c, x, y, idx };
    posByName.set(c.name, node);
    return node;
  });

  const edges = [];
  const seen = new Set();
  for (const n of nodes) {
    for (const r of (n.c.relations || [])) {
      const target = posByName.get(r.targetName);
      if (!target) continue;
      const key = [n.c.name, target.c.name].sort().join('::');
      if (seen.has(key)) continue;
      seen.add(key);
      const color = relationEdgeColor(r.type);
      const mx = (n.x + target.x) / 2;
      const my = (n.y + target.y) / 2;
      edges.push(
        `<line x1="${n.x.toFixed(1)}" y1="${n.y.toFixed(1)}" x2="${target.x.toFixed(1)}" y2="${target.y.toFixed(1)}" stroke="${color}" stroke-width="2" stroke-opacity="0.8"/>` +
        `<rect x="${(mx - 36).toFixed(1)}" y="${(my - 10).toFixed(1)}" width="72" height="18" rx="9" fill="#14131c" stroke="${color}" stroke-opacity="0.7"/>` +
        `<text x="${mx.toFixed(1)}" y="${(my + 3).toFixed(1)}" text-anchor="middle" fill="${color}" font-size="9.5" font-family="sans-serif">${escSvg(r.type)}</text>`
      );
    }
  }

  const defs = nodes
    .filter(n => n.c.portraitDataUrl)
    .map(n => `<clipPath id="cp_${n.idx}"><circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="24"/></clipPath>`)
    .join('');

  const nodeMarkup = nodes.map(n => {
    const avatar = n.c.portraitDataUrl
      ? `<image href="${escSvg(n.c.portraitDataUrl)}" x="${(n.x - 24).toFixed(1)}" y="${(n.y - 24).toFixed(1)}" width="48" height="48" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp_${n.idx})"/>`
      : `<text x="${n.x.toFixed(1)}" y="${(n.y + 6).toFixed(1)}" text-anchor="middle" fill="#f7e29c" font-size="16" font-weight="700" font-family="sans-serif">${escSvg(n.c.name.slice(0, 1))}</text>`;
    return `
      <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="25" fill="#1a1728" stroke="#dfc08a" stroke-width="2"/>
      ${avatar}
      <text x="${n.x.toFixed(1)}" y="${(n.y + 39).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="700" font-family="sans-serif">${escSvg(n.c.name)}</text>
      <text x="${n.x.toFixed(1)}" y="${(n.y + 52).toFixed(1)}" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">${escSvg((n.c.role || '').slice(0, 12))}</text>
    `;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ${width} ${height}" style="display:block; background:radial-gradient(circle at center, rgba(157,107,255,0.1), rgba(12,11,16,0.95)); border-radius:12px; border:1px solid rgba(255,255,255,0.12);">
  <defs>${defs}</defs>
  ${edges.join('\n')}
  ${nodeMarkup}
</svg>`;
}

// Official Character Profile Card Poster SVG (v4.4.0)
export function renderCharacterProfileCardSvg(c = {}) {
  const name = escSvg(c.name || '이름 없는 인물');
  const role = escSvg(`${c.role || '주요 인물'} · ${c.faction || '무소속'}`);
  const quote = escSvg((c.sampleQuote || '운명을 바꾸는 단 하나의 변수.').slice(0, 44));
  const app = escSvg((c.appearance || '원작 설정 기반').slice(0, 52));
  const per = escSvg((c.personality || '입체적 성격').slice(0, 52));
  const sp = escSvg((c.speechStyle || '고유 말투').slice(0, 52));
  const ab = escSvg((c.ability || '고유 능력').slice(0, 52));
  const sec = escSvg((c.secret || '숨겨진 속내').slice(0, 52));
  const portrait = c.portraitDataUrl
    ? `<defs><clipPath id="cardPort"><rect x="190" y="96" width="220" height="220" rx="22"/></clipPath></defs>
       <image href="${escSvg(c.portraitDataUrl)}" x="190" y="96" width="220" height="220" preserveAspectRatio="xMidYMid slice" clip-path="url(#cardPort)"/>
       <rect x="190" y="96" width="220" height="220" rx="22" fill="none" stroke="#dfc08a" stroke-width="2.5"/>`
    : `<rect x="190" y="96" width="220" height="220" rx="22" fill="#1a1728" stroke="#dfc08a" stroke-width="2.5"/>
       <text x="300" y="228" text-anchor="middle" fill="#f7e29c" font-size="84" font-weight="800" font-family="serif">${escSvg((c.name || 'N').slice(0, 1))}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="820" viewBox="0 0 600 820">
  <rect width="600" height="820" fill="#0b0d17"/>
  <rect x="20" y="20" width="560" height="780" rx="18" fill="#12111d" stroke="#dfc08a" stroke-width="2" stroke-opacity="0.6"/>
  <text x="300" y="64" text-anchor="middle" fill="#dfc08a" font-size="14" letter-spacing="4" font-family="serif">NANIP OFFICIAL CHARACTER PROFILE</text>
  ${portrait}
  <text x="300" y="366" text-anchor="middle" fill="#ffffff" font-size="32" font-weight="800" font-family="serif">${name}</text>
  <text x="300" y="396" text-anchor="middle" fill="#c4b5fd" font-size="15" font-family="sans-serif">${role}</text>
  <text x="300" y="438" text-anchor="middle" fill="#f7e29c" font-size="15" font-style="italic" font-family="serif">“${quote}”</text>
  <line x1="70" y1="462" x2="530" y2="462" stroke="#dfc08a" stroke-opacity="0.3"/>
  <text x="64" y="504" fill="#dfc08a" font-size="13" font-weight="700" font-family="sans-serif">👤 외형</text>
  <text x="135" y="504" fill="#e5e7eb" font-size="13" font-family="sans-serif">${app}</text>
  <text x="64" y="546" fill="#dfc08a" font-size="13" font-weight="700" font-family="sans-serif">🧠 성격</text>
  <text x="135" y="546" fill="#e5e7eb" font-size="13" font-family="sans-serif">${per}</text>
  <text x="64" y="588" fill="#dfc08a" font-size="13" font-weight="700" font-family="sans-serif">🗣️ 말투</text>
  <text x="135" y="588" fill="#e5e7eb" font-size="13" font-family="sans-serif">${sp}</text>
  <text x="64" y="630" fill="#dfc08a" font-size="13" font-weight="700" font-family="sans-serif">⚔️ 능력</text>
  <text x="135" y="630" fill="#e5e7eb" font-size="13" font-family="sans-serif">${ab}</text>
  <text x="64" y="672" fill="#c4b5fd" font-size="13" font-weight="700" font-family="sans-serif">🎭 비밀</text>
  <text x="135" y="672" fill="#e5e7eb" font-size="13" font-family="sans-serif">${sec}</text>
  <text x="300" y="762" text-anchor="middle" fill="#6b7280" font-size="12" font-family="sans-serif">NANIP Permanent Character Codex · https://nanip.app</text>
</svg>`;
}
