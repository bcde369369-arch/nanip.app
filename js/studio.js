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
