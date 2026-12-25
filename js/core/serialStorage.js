// Ultra-Long-Form Serial Storage: IndexedDB (hundreds of MB for 1,000+ chapters)
// + Automatic migration from legacy localStorage + Full JSON Backup/Restore

const DB_NAME = 'nanip_serial_db_v1';
const STORE_NAME = 'projects';
const ACTIVE_KEY = 'active_serial';
const LEGACY_LS_KEY = 'nanip_serial_draft_v1';

function openSerialDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function saveSerialProject(payload) {
  const data = { ...payload, updatedAt: Date.now(), schemaVersion: 2 };
  try {
    const db = await openSerialDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return { ok: true, backend: 'indexeddb' };
  } catch {
    try {
      localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(data));
      return { ok: true, backend: 'localstorage' };
    } catch {
      return { ok: false, backend: 'none' };
    }
  }
}

export async function loadSerialProject() {
  try {
    const db = await openSerialDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record?.chapters?.length) return record;
  } catch {}

  // Fallback / one-time migration from legacy localStorage draft
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.chapters?.length) {
        saveSerialProject(parsed).catch(() => {});
        return parsed;
      }
    }
  } catch {}
  return null;
}

export function serializeProjectBackup({ title = '난입 장편 원고', chapters = [], storyBible = null, persona = null, scenario }) {
  return JSON.stringify(
    {
      format: 'NANIP_SERIAL_BACKUP_V1',
      exportedAt: new Date().toISOString(),
      title,
      chapterCount: chapters.length,
      chapters,
      storyBible,
      persona,
      scenario
    },
    null,
    2
  );
}

export function parseProjectBackup(jsonStr) {
  const obj = JSON.parse(String(jsonStr || ''));
  if (!obj || !Array.isArray(obj.chapters) || !obj.chapters.length) {
    throw new Error('올바른 NANIP 장편 백업 파일(.json)이 아닙니다.');
  }
  return {
    title: obj.title || '',
    chapters: obj.chapters.map((c, idx) => ({
      title: String(c?.title || `제${idx + 1}화`),
      content: String(c?.content || '')
    })),
    storyBible: obj.storyBible || null,
    persona: obj.persona || null,
    scenario: obj.scenario || null
  };
}
