// Studio Persistence: LocalStorage + Optional Firestore Published Worlds

import { hydrateWorld } from './core/storyDna.js';
import { libraryChanged, noteGone } from './libraryStore.js?v=1.0.0';

const STUDIO_STORAGE_KEY = 'nanip_published_worlds_v1';

export function loadPublishedWorlds() {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map(hydrateWorld) : [];
  } catch {
    return [];
  }
}

export function savePublishedWorld(worldObj) {
  const list = loadPublishedWorlds().filter(w => w.id !== worldObj.id);
  // Strip non-serializable opening function before JSON stringify
  const { opening, ...serializable } = worldObj;
  list.unshift(serializable);
  localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(list));
  return hydrateWorld(serializable);
}

export function deletePublishedWorld(worldId) {
  const list = loadPublishedWorlds()
    .filter(w => w.id !== worldId)
    .map(({ opening, ...rest }) => rest);
  localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(list));
}

// Persona Memory Vault (remembers extracted Story DNA across sessions)
const PERSONA_MEMORY_KEY = 'nanip_persona_memory_v1';
export const MAX_PERSONAS = 30;

/** Writes the newest personas. When the browser has no room, the oldest go first. */
function keepPersonas(list) {
  let next = list.slice(0, MAX_PERSONAS);
  for (;;) {
    try {
      localStorage.setItem(PERSONA_MEMORY_KEY, JSON.stringify(next));
      return next;
    } catch (err) {
      if (next.length < 2) throw err;
      next = next.slice(0, -1);
    }
  }
}

export const personaStamp = persona => persona.savedAt || 1;

/** Keeps a persona as it came from the account, without marking it as edited here. */
export function putPersona(persona) {
  const next = [persona, ...loadSavedPersonas().filter(p => p.memoryId !== persona.memoryId)].sort((a, b) => personaStamp(b) - personaStamp(a));
  localStorage.setItem(PERSONA_MEMORY_KEY, JSON.stringify(next.slice(0, MAX_PERSONAS)));
}

export function dropPersona(memoryId) {
  localStorage.setItem(PERSONA_MEMORY_KEY, JSON.stringify(loadSavedPersonas().filter(p => p.memoryId !== memoryId)));
}

export function loadSavedPersonas() {
  try {
    const raw = localStorage.getItem(PERSONA_MEMORY_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function savePersonaToMemory(persona, titleHint = '') {
  if (!persona || !persona.label || persona.label.startsWith('미추출')) return null;
  const cleanTitle = (titleHint || persona.sourceTitle || persona.protagonist?.name || '기억된 페르소나').trim();
  const id = persona.memoryId || `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    ...persona,
    memoryId: id,
    sourceTitle: cleanTitle,
    savedAt: Date.now()
  };
  const before = loadSavedPersonas();
  const replaced = p => p.memoryId !== id && p.sourceTitle === cleanTitle;
  keepPersonas([entry, ...before.filter(p => p.memoryId !== id && !replaced(p))]);
  noteGone(before.filter(replaced).map(p => p.memoryId));
  libraryChanged();
  return entry;
}

export function deleteSavedPersona(memoryId) {
  dropPersona(memoryId);
  noteGone([memoryId]);
  libraryChanged();
  return loadSavedPersonas();
}

export function exportPersonaVaultJson() {
  const list = loadSavedPersonas();
  return JSON.stringify({
    format: 'NANIP_PERSONA_VAULT_V1',
    exportedAt: new Date().toISOString(),
    count: list.length,
    personas: list
  }, null, 2);
}

export function importPersonaVaultJson(jsonText) {
  const parsed = JSON.parse(String(jsonText || '{}'));
  const incoming = Array.isArray(parsed?.personas)
    ? parsed.personas
    : Array.isArray(parsed)
    ? parsed
    : [];
  if (!incoming.length) {
    throw new Error('가져올 유효한 페르소나 데이터가 없습니다.');
  }
  const existing = loadSavedPersonas();
  const merged = [...existing];
  let added = 0;
  for (const item of incoming) {
    if (!item || !item.label) continue;
    const id = item.memoryId || `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const title = (item.sourceTitle || item.label || '가져온 페르소나').trim();
    const existsIdx = merged.findIndex(p => p.memoryId === id || p.sourceTitle === title);
    const normalized = { ...item, memoryId: id, sourceTitle: title, savedAt: Date.now() };
    if (existsIdx >= 0) {
      if (merged[existsIdx].memoryId !== id) noteGone([merged[existsIdx].memoryId]);
      merged[existsIdx] = normalized;
    }
    else merged.unshift(normalized);
    added += 1;
  }
  const final = keepPersonas(merged);
  libraryChanged();
  return { added, total: final.length, personas: final };
}
