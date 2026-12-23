// Studio Persistence: LocalStorage + Optional Firestore Published Worlds

import { hydrateWorld } from './core/storyDna.js';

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
  const existing = loadSavedPersonas().filter(p => p.memoryId !== id && p.sourceTitle !== cleanTitle);
  const next = [entry, ...existing].slice(0, 12);
  localStorage.setItem(PERSONA_MEMORY_KEY, JSON.stringify(next));
  return entry;
}

export function deleteSavedPersona(memoryId) {
  const next = loadSavedPersonas().filter(p => p.memoryId !== memoryId);
  localStorage.setItem(PERSONA_MEMORY_KEY, JSON.stringify(next));
  return next;
}
