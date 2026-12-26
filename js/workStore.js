// Work books and the novels they were made from. The books follow the writer's own Google account; the novels stay in this browser.
// Neither is ever part of a backup, a share code or anything published.
import { libraryChanged, noteGone } from './libraryStore.js?v=1.0.0';

const DB = 'nanip_work_books_v1';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('works', { keyPath: 'id' }); req.result.createObjectStore('texts'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let opening = null;

async function run(stores, mode, act) {
  const db = await (opening ||= open().catch(err => { opening = null; throw err; }));
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = act(tx);
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const listWorks = async () => (await run(['works'], 'readonly', tx => tx.objectStore('works').getAll())).sort((a, b) => b.updatedAt - a.updatedAt);
/** Keeps a work as it came from the account. */
export const putWork = work => run(['works'], 'readwrite', tx => tx.objectStore('works').put(work));
/** Keeps an edited work. The stamp tells the other devices that it changed. */
export async function saveWork(work) {
  work.changedAt = Date.now();
  await putWork(work);
  libraryChanged();
}
export const workStamp = work => work.changedAt || work.updatedAt || 1;
export const listTexts = () => run(['texts'], 'readonly', tx => tx.objectStore('texts').getAllKeys());
export const loadText = async id => (await run(['texts'], 'readonly', tx => tx.objectStore('texts').get(id))) || '';
export const saveText = (id, text) => run(['texts'], 'readwrite', tx => tx.objectStore('texts').put(text, id));
export const dropWork = id => run(['works', 'texts'], 'readwrite', tx => { tx.objectStore('works').delete(id); tx.objectStore('texts').delete(id); });

export async function removeWork(id) {
  await dropWork(id);
  noteGone([id]);
  libraryChanged();
}
