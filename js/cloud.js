import { checkCloudRevision, CloudSaveError } from './core/cloudSync.js';

// Public Firebase web app identifiers. Firestore rules enforce ownership.
const cfg = {
  "projectId": "nanip-43895",
  "appId": "1:452916509098:web:69f35cbd625411eea513d3",
  "storageBucket": "nanip-43895.firebasestorage.app",
  "apiKey": "AIzaSyBTxh5UveEjYQUu4CavaBjOZ3L3H5T8nXE",
  "authDomain": "nanip-43895.firebaseapp.com",
  "messagingSenderId": "452916509098",
  "measurementId": "G-T9P8FBKVV4",
  "projectNumber": "452916509098",
  "version": "2"
};
let appInstance = null;
let authInstance = null;
let dbInstance = null;
let fsMod = null;
let authMod = null;
let currentUser = null;

export function getCloudUser() {
  return currentUser;
}

export async function initFirebaseCloud(onAuthChanged) {
  try {
    const appMod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js');
    authMod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js');
    fsMod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js');

    appInstance = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(cfg);
    authInstance = authMod.getAuth(appInstance);
    dbInstance = fsMod.getFirestore(appInstance);

    authMod.onAuthStateChanged(authInstance, (user) => {
      currentUser = user || null;
      if (typeof onAuthChanged === 'function') onAuthChanged(currentUser);
    });

    return { enabled: true };
  } catch (err) {
    return { enabled: false, reason: `Firebase 초기화 실패: ${err.message}` };
  }
}

export async function signInWithGoogleCloud() {
  if (!authInstance || !authMod) {
    throw new Error('클라우드 연결을 준비 중입니다. 잠시 후 다시 시도해 주세요.');
  }
  const provider = new authMod.GoogleAuthProvider();
  const cred = await authMod.signInWithPopup(authInstance, provider);
  currentUser = cred.user;
  return currentUser;
}

export async function signOutCloud() {
  if (authInstance && authMod) {
    await authMod.signOut(authInstance);
  }
  currentUser = null;
}

export const CLOUD_SLOTS = [1, 2, 3];

// The main save uses the world id. Separate saves sit beside it, so the same Firestore rules cover both.
function campaignRef(uid, worldId, slot) {
  return fsMod.doc(dbInstance, 'users', uid, 'campaigns', slot ? `${worldId}~${slot}` : worldId);
}

/** Writes one save and returns its new revision. saveId lets a later save recognise this one as its own. */
export async function pushCampaign(state, saveId) {
  if (!fsMod || !currentUser) throw new Error('클라우드에 연결되지 않았습니다.');
  const uid = currentUser.uid;
  const { _cloud: link, ...snapshot } = state;
  const ref = campaignRef(uid, state.worldId, link?.slot);
  const turn = snapshot.turn;
  const stateJson = JSON.stringify({ ...snapshot, _saveId: saveId, _slotKey: link?.key });
  if (new TextEncoder().encode(stateJson).length >= 900000) {
    throw new CloudSaveError('rejected', '클라우드 저장 용량을 초과했습니다.');
  }
  return fsMod.runTransaction(dbInstance, async tx => {
    const doc = await tx.get(ref);
    const revision = checkCloudRevision({ turn, _cloud: link }, uid, doc.data());
    tx.set(ref, { revision, turn, updatedAt: fsMod.serverTimestamp(), stateJson });
    return revision;
  });
}

export async function peekCampaign(worldId, slot) {
  const snap = await fsMod.getDocFromServer(campaignRef(currentUser.uid, worldId, slot));
  return snap.exists() ? snap.data() : null;
}

function parseSave(data, worldId) {
  const { _saveId, _slotKey, ...state } = JSON.parse(data.stateJson);
  if (state.worldId !== worldId || state.turn !== data.turn || !Array.isArray(state.log)) {
    throw new Error('기록을 확인할 수 없습니다.');
  }
  return { state, key: _slotKey };
}

/** Lists the main save (slot undefined) and every slot. `save` is null when a place is empty. */
export async function listCampaigns(worldId) {
  if (!currentUser) throw new Error('로그인이 필요합니다.');
  return Promise.all([undefined, ...CLOUD_SLOTS].map(async slot => {
    const data = await peekCampaign(worldId, slot);
    if (!data) return { slot, save: null };
    const common = { revision: data.revision, turn: data.turn, updatedAt: data.updatedAt?.toDate?.() || null };
    try {
      const { state, key } = parseSave(data, worldId);
      return { slot, save: { ...common, key, playerName: state.playerName || '' } };
    } catch {
      return { slot, save: { ...common, damaged: true } };
    }
  }));
}

export async function loadCampaignFromCloud(worldId, slot) {
  if (!currentUser) throw new Error('로그인이 필요합니다.');
  const uid = currentUser.uid;
  const data = await peekCampaign(worldId, slot);
  if (!data) return null;
  const { state, key } = parseSave(data, worldId);
  if (currentUser?.uid !== uid) throw new Error('기록을 확인할 수 없습니다.');
  const link = { uid, revision: data.revision, turn: data.turn, pending: [] };
  return { ...state, _cloud: slot ? { ...link, slot, key } : link };
}

/** Deletes a slot, but only if it still holds the save the player was looking at. */
export async function deleteCampaignSlot(worldId, slot, save) {
  if (!currentUser || !slot) throw new Error('삭제할 수 없습니다.');
  const ref = campaignRef(currentUser.uid, worldId, slot);
  await fsMod.runTransaction(dbInstance, async tx => {
    const data = (await tx.get(ref)).data();
    if (!data) return;
    const sameUse = save.damaged || JSON.parse(data.stateJson)._slotKey === save.key;
    if (data.revision !== save.revision || !sameUse) {
      throw new CloudSaveError('conflict', '그 사이 기록이 바뀌어 삭제하지 않았습니다.');
    }
    tx.delete(ref);
  });
}

// ----- Official scenario: worlds/{worldId} is what visitors play, worlds/{worldId}/versions/{n} keeps every version -----

const SCENARIO_TIMEOUT_MS = 4000;

/** Reads the published scenario over REST, so visitors do not wait for the Firebase SDK. Null when there is none. */
export async function fetchScenarioDocument(worldId) {
  const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/worlds/${worldId}?key=${cfg.apiKey}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(SCENARIO_TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`시나리오를 불러오지 못했습니다. (${res.status})`);
  return res.json();
}

/**
 * Publishes the next version. Only accounts listed in the admins collection pass the Firestore rules.
 * A null scenario takes the published one down: visitors get the built-in story, and the earlier versions stay.
 */
export async function publishScenario(worldId, { baseVersion, note, scenario }) {
  if (!fsMod || !currentUser) throw new Error('Google 로그인이 필요합니다.');
  const scenarioJson = JSON.stringify(scenario);
  if (new TextEncoder().encode(scenarioJson).length >= 900000) throw new CloudSaveError('rejected', '시나리오가 너무 깁니다.');
  const ref = fsMod.doc(dbInstance, 'worlds', worldId);
  return fsMod.runTransaction(dbInstance, async tx => {
    const current = (await tx.get(ref)).data()?.version || 0;
    if (current !== baseVersion) {
      throw Object.assign(new CloudSaveError('conflict', '다른 곳에서 먼저 올린 버전이 있습니다.'), { version: current });
    }
    const version = current + 1;
    const saved = { version, note, scenarioJson, updatedAt: fsMod.serverTimestamp() };
    tx.set(ref, saved);
    if (scenario) tx.set(fsMod.doc(ref, 'versions', String(version)), saved);
    return { version, note, publishedAt: Date.now() };
  });
}

/** Newest first. Rejects with permission-denied for accounts that may not publish. */
export async function listScenarioVersions(worldId, max = 30) {
  if (!fsMod || !currentUser) throw new Error('Google 로그인이 필요합니다.');
  const versions = fsMod.collection(dbInstance, 'worlds', worldId, 'versions');
  const snap = await fsMod.getDocsFromServer(fsMod.query(versions, fsMod.orderBy('version', 'desc'), fsMod.limit(max)));
  return snap.docs.map(d => d.data()).map(v => ({
    version: v.version, note: v.note, publishedAt: v.updatedAt.toMillis(), scenario: JSON.parse(v.scenarioJson)
  }));
}

/** The rules refuse the version visitors are getting now. */
export async function deleteScenarioVersion(worldId, version) {
  if (!fsMod || !currentUser) throw new Error('Google 로그인이 필요합니다.');
  await fsMod.deleteDoc(fsMod.doc(dbInstance, 'worlds', worldId, 'versions', String(version)));
}

// ----- Library: personas and work books of one account, on all its devices -----
// The documents sit beside the campaigns, so the same Firestore rules let only the owner in. turn is not used.

const LIBRARY_MAX = 900000;
const libraryRef = (uid, id) => campaignRef(uid, id ? `~library~${encodeURIComponent(id)}` : '~library');

async function squeeze(text) {
  const size = value => new TextEncoder().encode(value).length;
  if (size(text) < LIBRARY_MAX) return text;
  if (typeof CompressionStream === 'function') {
    const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const packed = `gz:${btoa(binary)}`;
    if (packed.length < LIBRARY_MAX) return packed;
  }
  throw new CloudSaveError('item', '너무 커서 계정에 보관하지 못한 작품이 있습니다.');
}

async function unsqueeze(text) {
  if (!text.startsWith('gz:')) return text;
  const bytes = Uint8Array.from(atob(text.slice(3)), c => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

function libraryUid() {
  if (!fsMod || !currentUser) throw new Error('Google 로그인이 필요합니다.');
  return currentUser.uid;
}

/** { id: { kind, at, title } }, or null when nothing was ever kept. */
export async function readLibraryIndex() {
  const snap = await fsMod.getDocFromServer(libraryRef(libraryUid()));
  return snap.exists() ? JSON.parse(snap.data().stateJson).items : null;
}

export async function readLibraryItem(id) {
  const snap = await fsMod.getDocFromServer(libraryRef(libraryUid(), id));
  return snap.exists() ? JSON.parse(await unsqueeze(snap.data().stateJson)) : null;
}

/** The item and its line in the index change together, and only if no other device changed the item meanwhile. */
async function changeLibrary(id, expected, entry, itemJson) {
  const uid = libraryUid();
  const ref = libraryRef(uid, id);
  await fsMod.runTransaction(dbInstance, async tx => {
    const index = (await tx.get(libraryRef(uid))).data();
    const old = (await tx.get(ref)).data();
    const items = index ? JSON.parse(index.stateJson).items : {};
    if (items[id]?.at !== expected) throw new CloudSaveError('conflict', '다른 기기에서 먼저 바꿨습니다.');
    if (entry) items[id] = entry; else delete items[id];
    const save = (to, before, stateJson) => tx.set(to, { revision: (before?.revision || 0) + 1, turn: 0, updatedAt: fsMod.serverTimestamp(), stateJson });
    save(libraryRef(uid), index, JSON.stringify({ items }));
    if (entry) save(ref, old, itemJson); else tx.delete(ref);
  });
}

export const writeLibraryItem = async (id, entry, data, expected) => changeLibrary(id, expected, entry, await squeeze(JSON.stringify({ kind: entry.kind, data })));
export const dropLibraryItem = (id, expected) => changeLibrary(id, expected, null);

export async function publishWorldToCloud(worldObj) {
  if (!dbInstance || !fsMod || !currentUser || !worldObj?.id) return false;
  const { opening, ...serializable } = worldObj;
  const ref = fsMod.doc(dbInstance, 'publishedWorlds', worldObj.id);
  await fsMod.setDoc(
    ref,
    {
      ownerId: currentUser.uid,
      title: worldObj.title,
      author: worldObj.author || currentUser.displayName || '익명 작가',
      genreLabel: worldObj.genreLabel || 'ORIGINAL',
      updatedAt: Date.now(),
      worldJson: JSON.stringify(serializable)
    },
    { merge: true }
  );
  return true;
}
