// What this device knows about the library in the Google account: what was the same after the last sync, and what was deleted here.
const KEY = 'nanip_library_sync_v1';
let listener = () => {};

export function loadLink() {
  try {
    const { base, gone } = JSON.parse(localStorage.getItem(KEY)) || {};
    return { base: base || {}, gone: Array.isArray(gone) ? gone : [] };
  } catch { return { base: {}, gone: [] }; }
}
export const saveLink = link => localStorage.setItem(KEY, JSON.stringify(link));

/** Remembers deletions of things the account also has, so they go away on the other devices too. */
export function noteGone(ids) {
  const link = loadLink();
  const known = ids.filter(id => Object.values(link.base).some(b => id in b));
  if (known.length) saveLink({ ...link, gone: [...new Set([...link.gone, ...known])] });
}

export const onLibraryChange = fn => { listener = fn; };
export const libraryChanged = () => listener();
