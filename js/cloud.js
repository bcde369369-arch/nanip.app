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

export function checkCloudRevision(state, uid, remote) {
  const saved = state._cloud;
  if (remote && (saved?.uid !== uid || saved.revision !== remote.revision || state.turn < remote.turn)) {
    throw new Error('다른 저장 기록이 있습니다. 덮어쓰지 않았습니다. 클라우드 기록을 먼저 확인하세요.');
  }
  if (!remote && saved) throw new Error('원격 원본을 찾지 못했습니다. 로컬 기록을 유지합니다.');
  return (remote?.revision || 0) + 1;
}

function campaignRef(uid, worldId) {
  return fsMod.doc(dbInstance, 'users', uid, 'campaigns', worldId);
}

export async function syncCampaignToCloud(state) {
  if (!currentUser || !state?.worldId) throw new Error('로그인 후 세계관에 입장해 주세요.');
  const uid = currentUser.uid;
  const ref = campaignRef(uid, state.worldId);
  const { _cloud, ...snapshot } = state;
  const stateJson = JSON.stringify(snapshot);
  if (new TextEncoder().encode(stateJson).length > 900000) throw new Error('저장 용량을 초과했습니다. 로컬 기록은 유지됩니다.');
  const revision = await fsMod.runTransaction(dbInstance, async tx => {
    const doc = await tx.get(ref);
    const revision = checkCloudRevision({turn:snapshot.turn, _cloud}, uid, doc.data());
    tx.set(ref, { revision, turn:snapshot.turn, updatedAt:fsMod.serverTimestamp(), stateJson });
    return revision;
  });
  state._cloud = { uid, revision };
}

export async function loadCampaignFromCloud(worldId) {
  if (!currentUser) throw new Error('로그인이 필요합니다.');
  const uid = currentUser.uid;
  const snap = await fsMod.getDocFromServer(campaignRef(uid, worldId));
  if (!snap.exists()) return null;
  const data = snap.data();
  const state = JSON.parse(data.stateJson);
  if (currentUser?.uid !== uid || state?.worldId !== worldId || state.turn !== data.turn || !Array.isArray(state.log)) {
    throw new Error('기록을 확인할 수 없습니다.');
  }
  return { ...state, _cloud:{uid, revision:data.revision} };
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
