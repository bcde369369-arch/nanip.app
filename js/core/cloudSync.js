// Cloud Sync: decides when a campaign is pushed, retried or held back. No Firebase or DOM here.
//
// state._cloud = { uid, revision, turn, pending }
//   revision/turn: the last cloud save this copy is known to descend from
//   pending: ids of pushes whose result we never learned. Copies of the state carry them along,
//            so if the cloud holds one of these ids, that save is our own and not a conflict.

const RETRY_DELAYS_MS = [5000, 15000, 45000, 120000];
const PUSH_TIMEOUT_MS = 20000;
const MAX_PENDING = 20;

export class CloudSaveError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // 'conflict' | 'rejected'
  }
}

function readSaveId(remote) {
  try {
    return JSON.parse(remote.stateJson)._saveId;
  } catch {
    return undefined;
  }
}

function isOwnSave(link, remote) {
  if (link.revision === remote.revision) return true;
  const id = link.pending?.length && remote.revision > link.revision ? readSaveId(remote) : null;
  return Boolean(id && link.pending.includes(id));
}

/** Returns the revision to write, or throws when writing would replace a save we do not descend from. */
export function checkCloudRevision(state, uid, remote) {
  const link = state._cloud;
  if (remote && (link?.uid !== uid || !isOwnSave(link, remote) || state.turn < remote.turn)) {
    throw new CloudSaveError('conflict', '클라우드에 다른 기록이 있어 덮어쓰지 않았습니다.');
  }
  if (!remote && link?.revision) {
    throw new CloudSaveError('conflict', '클라우드에서 원래 기록을 찾지 못했습니다.');
  }
  return (remote?.revision || 0) + 1;
}

function classify(err) {
  if (err?.kind) return err.kind;
  if (err?.code === 'permission-denied' || err?.code === 'unauthenticated') return 'rejected';
  return 'retry';
}

/**
 * push(state, saveId) -> Promise<revision>   peek(worldId) -> Promise<{revision, turn, stateJson} | null>
 * persist(state): stores state._cloud on this device   onStatus({kind, message, manual})
 */
export function createCloudSync({
  getUser, getState, push, peek, persist, onStatus,
  newId = () => crypto.randomUUID(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = id => clearTimeout(id)
}) {
  let running = null;
  let queued = false;
  let retryTimer = null;
  let failures = 0;

  const isLinked = state => Boolean(state && getUser() && state._cloud?.uid === getUser().uid);
  const report = (kind, message = '', manual = false) => onStatus({ kind, message, manual });

  function cancelRetry() {
    if (retryTimer !== null) clearTimer(retryTimer);
    retryTimer = null;
  }

  function withTimeout(promise) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimer(() => reject(new Error('응답 시간 초과')), PUSH_TIMEOUT_MS);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimer(timer));
  }

  // The player may have moved on during the push. Update every live copy that descends from it.
  function updateDescendants(game, saveId, change) {
    const current = getState();
    for (const state of new Set([game, current])) {
      if (state?._cloud?.pending?.includes(saveId)) state._cloud = change(state._cloud);
    }
    persist(current?._cloud && current.worldId === game.worldId ? current : game);
  }

  async function pushOnce(manual) {
    const game = getState();
    const uid = getUser().uid;
    const saveId = newId();
    const link = game._cloud || { uid, revision: 0 };
    game._cloud = { ...link, pending: [...(link.pending || []), saveId].slice(-MAX_PENDING) };
    persist(game);
    const turn = game.turn;
    report('saving', '', manual);
    try {
      const revision = await withTimeout(push(game, saveId));
      updateDescendants(game, saveId, () => ({ uid, revision, turn, pending: [] }));
      failures = 0;
      if (isLinked(getState())) report('saved', '', manual);
    } catch (err) {
      const kind = classify(err);
      if (kind !== 'retry') {
        // Definitely not written, so this id can never show up in the cloud
        updateDescendants(game, saveId, old => {
          const pending = old.pending.filter(id => id !== saveId);
          return old.revision || pending.length ? { ...old, pending } : undefined; // The first save never linked
        });
      } else {
        const delay = RETRY_DELAYS_MS[failures++];
        if (delay) retryTimer = setTimer(() => { retryTimer = null; request(); }, delay);
      }
      if (manual || isLinked(getState())) report(kind, err.kind ? err.message : '', manual);
    }
  }

  /** Saves the current game. Only a manual request may link a game to the account for the first time. */
  function request({ manual = false } = {}) {
    const state = getState();
    if (!state || !getUser()) return Promise.resolve();
    if (state._cloud && !isLinked(state)) {
      if (manual) report('rejected', '이 게임은 다른 계정에 연결되어 있습니다.', true);
      return Promise.resolve();
    }
    if (!state._cloud && !manual) return Promise.resolve();
    if (manual) failures = 0;
    if (running) {
      queued = true;
      return running;
    }
    cancelRetry();
    running = pushOnce(manual).finally(() => {
      running = null;
      if (queued) {
        queued = false;
        if (retryTimer === null) return request();
      }
    });
    return running;
  }

  /** Call after sign-in, on entering a game, and when the network returns. */
  async function resume() {
    const state = getState();
    cancelRetry();
    if (!isLinked(state)) {
      report('idle');
      return;
    }
    failures = 0;
    const link = state._cloud;
    if (running || link.pending?.length || link.turn !== state.turn) return request();
    try {
      const remote = await peek(state.worldId);
      if (getState() !== state || state._cloud !== link || running) return;
      checkCloudRevision(state, link.uid, remote);
      report('saved');
    } catch (err) {
      if (getState() !== state || state._cloud !== link || running) return;
      const kind = classify(err);
      report(kind === 'retry' ? 'unknown' : kind, err.kind ? err.message : '');
    }
  }

  return { request, resume, settled: () => running || Promise.resolve() };
}
