// IndexedDB Recent Books Shelf for NANIP Archive Reader
// Stores up to 8 recently opened books (.txt/.zip/.rar/.epub) for 1-click resume.

const READER_DB_NAME = 'nanip_reader_db_v1';
const READER_STORE = 'books';
const MAX_SHELF_BOOKS = 8;

function openReaderDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(READER_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(READER_STORE)) {
        db.createObjectStore(READER_STORE, { keyPath: 'title' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function saveBookToShelf(book) {
  if (!book || !book.title || !Array.isArray(book.chapters) || !book.chapters.length) return false;
  try {
    const db = await openReaderDb();
    const record = {
      title: book.title,
      format: book.format || 'TEXT',
      chapters: book.chapters,
      currentIndex: book.currentIndex || 0,
      pageIndex: book.pageIndex || 0,
      totalChapters: book.chapters.length,
      progressPct: Math.min(100, Math.round(((book.currentIndex + 1) / Math.max(1, book.chapters.length)) * 100)),
      updatedAt: Date.now()
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction(READER_STORE, 'readwrite');
      const store = tx.objectStore(READER_STORE);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Trim oldest beyond MAX_SHELF_BOOKS
    const all = await listShelfBooksInternal(db);
    if (all.length > MAX_SHELF_BOOKS) {
      const toDelete = all.slice(MAX_SHELF_BOOKS);
      await new Promise((resolve) => {
        const tx = db.transaction(READER_STORE, 'readwrite');
        const store = tx.objectStore(READER_STORE);
        for (const item of toDelete) store.delete(item.title);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    db.close();
    return true;
  } catch {
    return false;
  }
}

function listShelfBooksInternal(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(READER_STORE, 'readonly');
    const req = tx.objectStore(READER_STORE).getAll();
    req.onsuccess = () => {
      const list = (req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function listShelfBooks() {
  try {
    const db = await openReaderDb();
    const list = await listShelfBooksInternal(db);
    db.close();
    return list;
  } catch {
    return [];
  }
}

export async function deleteShelfBook(title) {
  try {
    const db = await openReaderDb();
    await new Promise((resolve) => {
      const tx = db.transaction(READER_STORE, 'readwrite');
      tx.objectStore(READER_STORE).delete(title);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {}
}

export function calculatePageCharBudget({ width = 1024, height = 768, fontSize = 17, lineHeight = 1.9, margin = 'normal', doubleSpread = false }) {
  const marginPx = margin === 'narrow' ? 28 : margin === 'wide' ? 96 : 56;
  const usableW = doubleSpread ? Math.max(240, (Math.min(width, 1180) - 70) / 2 - marginPx) : Math.max(240, Math.min(width, 720) - marginPx * 2);
  const usableH = Math.max(280, height - 110);
  const charsPerLine = Math.max(14, Math.floor(usableW / (fontSize * 0.96)));
  const linesPerPage = Math.max(8, Math.floor(usableH / (fontSize * lineHeight)));
  // Factor 0.72 accounts for Korean paragraph breaks and dialogue short lines
  return Math.max(180, Math.min(1100, Math.round(charsPerLine * linesPerPage * 0.72)));
}
