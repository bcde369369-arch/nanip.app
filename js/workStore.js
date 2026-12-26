// Work books and the novels they were made from. Kept in this browser only: never uploaded, never in a backup or share code.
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
export const saveWork = work => run(['works'], 'readwrite', tx => tx.objectStore('works').put(work));
export const loadText = async id => (await run(['texts'], 'readonly', tx => tx.objectStore('texts').get(id))) || '';
export const saveText = (id, text) => run(['texts'], 'readwrite', tx => tx.objectStore('texts').put(text, id));
export const removeWork = id => run(['works', 'texts'], 'readwrite', tx => { tx.objectStore('works').delete(id); tx.objectStore('texts').delete(id); });
