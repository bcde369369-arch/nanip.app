// Firebase Auth & Firestore Parallel-World Cloud Sync Adapter
// Works gracefully offline when Firebase web config is not configured yet.

const CONFIG_STORAGE_KEY = 'nanip_firebase_config_v1';

let appInstance = null;
let authInstance = null;
let dbInstance = null;
let fsMod = null;
let authMod = null;
let currentUser = null;

export function loadFirebaseConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFirebaseConfig(configObj) {
  if (!configObj) {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
    return;
  }
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(configObj));
}

export function getCloudUser() {
  return currentUser;
}

export async function initFirebaseCloud(onAuthChanged) {
  const cfg = loadFirebaseConfig();
  if (!cfg || !cfg.apiKey || !cfg.projectId) {
    return { enabled: false, reason: 'Firebase 설정 미등록 (로컬 자동 저장 모드)' };
  }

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
    throw new Error('먼저 Firebase 프로젝트 설정(JSON)을 저장해 주세요.');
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

export async function syncCampaignToCloud(state) {
  if (!dbInstance || !fsMod || !currentUser || !state?.worldId) return false;
  const docId = `${currentUser.uid}_${state.worldId}`;
  const ref = fsMod.doc(dbInstance, 'campaigns', docId);
  await fsMod.setDoc(
    ref,
    {
      ownerId: currentUser.uid,
      worldId: state.worldId,
      turn: state.turn,
      divergence: state.divergence,
      updatedAt: Date.now(),
      stateJson: JSON.stringify(state)
    },
    { merge: true }
  );
  return true;
}

export async function loadCampaignFromCloud(worldId) {
  if (!dbInstance || !fsMod || !currentUser) return null;
  const docId = `${currentUser.uid}_${worldId}`;
  const ref = fsMod.doc(dbInstance, 'campaigns', docId);
  const snap = await fsMod.getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return data?.stateJson ? JSON.parse(data.stateJson) : null;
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
