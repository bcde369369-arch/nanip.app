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
