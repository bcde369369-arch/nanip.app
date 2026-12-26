// Keeps personas and work books the same on every device of one account. No Firebase, storage or DOM here.
//
// Every item carries a stamp (`at`) that changes with each edit. `base` remembers, per account, the stamp both sides had
// after the last sync, so an edit, a deletion and a new item can be told apart without trusting the devices' clocks.

/** What has to happen. local and index: { id: { kind, at } }; index is null when the account has nothing yet. */
export function planLibrary({ local, index, base = {}, gone = [], others = [], hold = () => false, maxPersonas = 30 }) {
  const plan = { push: [], pull: [], dropLocal: [], dropRemote: [], split: [], same: [] };
  const remote = index || {};
  const known = index ? base : {};
  const at = item => item?.at;
  // The device keeps only the newest personas; older ones stay in the account
  const personas = Object.entries({ ...remote, ...local }).filter(([, i]) => i.kind === 'persona').sort((a, b) => b[1].at - a[1].at);
  const kept = new Set(personas.slice(0, maxPersonas).map(([id]) => id));
  for (const id of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    if (hold(id)) continue;
    const l = at(local[id]);
    const r = at(remote[id]);
    const b = known[id];
    if (l === undefined) {
      if (gone.includes(id) && b === r) plan.dropRemote.push(id);
      else if (remote[id].kind !== 'persona' || kept.has(id)) plan.pull.push(id);
    } else if (r === undefined) {
      if (b === undefined ? others.includes(id) : false) continue; // belongs to another account used in this browser
      (b === l ? plan.dropLocal : plan.push).push(id);
    } else if (l === r) plan.same.push(id);
    else if (l === b) plan.pull.push(id);
    else if (r === b) plan.push.push(id);
    else if (local[id].kind === 'work') plan.split.push(id); // edited on both sides: keep both
    else (l > r ? plan.push : plan.pull).push(id);
  }
  return plan;
}

/**
 * local: { list() -> {id: {kind, at, title}}, read(id), put(kind, data) -> at, drop(id), split(id) }
 * link: { load() -> { base: {uid: {id: at}}, gone: [] }, save(link) }
 * cloud: { index() -> {id: {kind, at, title}} | null, read(id) -> {kind, data}, put(id, entry, data, expected), drop(id, expected) }
 */
export function createLibrarySync({ getUser, local, link, cloud, hold = () => false, onStatus = () => {}, onChanged = () => {}, maxPersonas }) {
  let running = null;
  let again = false;

  async function once(uid) {
    const here = () => getUser()?.uid === uid;
    const index = await cloud.index();
    const items = await local.list();
    if (!here()) return;
    const start = link.load();
    const others = Object.entries(start.base).filter(([id]) => id !== uid).flatMap(([, b]) => Object.keys(b));
    const plan = planLibrary({ local: items, index, base: start.base[uid], gone: start.gone, others, hold, maxPersonas });
    const remember = (id, at) => {
      const now = link.load();
      const mine = now.base[uid] ||= {};
      if (at === undefined) delete mine[id]; else mine[id] = at;
      link.save(now);
    };
    const forgive = id => { const now = link.load(); now.gone = now.gone.filter(x => x !== id); link.save(now); };
    if (!index) { const now = link.load(); now.base[uid] = {}; link.save(now); }
    for (const id of plan.same) remember(id, items[id].at);

    const problems = [];
    let changed = 0;
    const steps = [
      ...plan.split.map(id => async () => { if (hold(id)) return; await local.split(id); again = true; await take(id); }),
      ...plan.pull.map(id => () => take(id)),
      ...plan.push.map(id => async () => {
        const { data, ...entry } = await local.read(id) || {};
        if (!data) return;
        await cloud.put(id, entry, data, index?.[id]?.at);
        remember(id, entry.at);
      }),
      ...plan.dropLocal.map(id => async () => {
        if ((await local.list())[id]?.at !== items[id].at || hold(id)) return;
        await local.drop(id);
        remember(id);
        changed++;
      }),
      ...plan.dropRemote.map(id => async () => { await cloud.drop(id, index[id].at); remember(id); forgive(id); })
    ];
    async function take(id) {
      const found = await cloud.read(id);
      // Something may have been written here while it was on its way
      if (!found || !here() || hold(id) || (!plan.split.includes(id) && (await local.list())[id]?.at !== items[id]?.at)) return;
      remember(id, await local.put(found.kind, found.data));
      forgive(id);
      changed++;
    }
    for (const step of steps) {
      if (!here()) return;
      try { await step(); } catch (err) {
        if (err.kind === 'conflict') again = true; // another device was faster: look again
        else if (err.kind === 'item') problems.push(err.message);
        else { if (changed) onChanged(); throw err; }
      }
    }
    if (changed) onChanged();
    return problems;
  }

  function run() {
    if (!getUser()) { onStatus({ kind: 'signedOut' }); return Promise.resolve(); }
    if (running) { again = true; return running; }
    running = (async () => {
      onStatus({ kind: 'working' });
      try {
        let problems;
        for (let round = 0; round < 4; round++) {
          again = false;
          const user = getUser();
          if (!user) break;
          problems = await once(user.uid);
          if (!again) break;
        }
        if (!getUser()) onStatus({ kind: 'signedOut' });
        else onStatus(problems?.length ? { kind: 'partly', message: problems[0] } : { kind: 'done' });
      } catch (err) {
        onStatus({ kind: err?.code === 'permission-denied' ? 'refused' : 'failed' });
      } finally { running = null; }
    })();
    return running;
  }
  return { run };
}
