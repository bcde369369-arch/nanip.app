import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudSync, checkCloudRevision } from '../js/core/cloudSync.js';
import { saveCloudLink, saveWorldState, loadWorldSave, onLocalSaveError } from '../js/engine.js';

const tick = () => new Promise(r => setImmediate(r));

// In-memory cloud with the same revision and turn rules as firestore.rules
function fakeCloud() {
  const cloud = { doc: null, mode: 'ok', writes: 0 };
  cloud.push = async (state, saveId) => {
    const { _cloud, ...snapshot } = structuredClone(state);
    await tick();
    if (cloud.mode === 'offline') throw Object.assign(new Error('offline'), { code: 'unavailable' });
    if (cloud.mode === 'denied') throw Object.assign(new Error('denied'), { code: 'permission-denied' });
    if (cloud.gate) await cloud.gate;
    const revision = checkCloudRevision({ turn: snapshot.turn, _cloud }, 'me', cloud.doc);
    assert.equal(revision, (cloud.doc?.revision || 0) + 1);
    cloud.doc = { revision, turn: snapshot.turn, stateJson: JSON.stringify({ ...snapshot, _saveId: saveId }) };
    cloud.writes++;
    if (cloud.mode === 'lost-ack') throw Object.assign(new Error('timeout'), { code: 'deadline-exceeded' });
    return revision;
  };
  cloud.peek = async () => { if (cloud.mode === 'offline') throw new Error('offline'); return cloud.doc; };
  return cloud;
}

function device(cloud, state = { worldId: 'w', turn: 1, gold: 0 }) {
  const d = { state, user: { uid: 'me' }, statuses: [], timers: new Map(), disk: null };
  let n = 0;
  d.sync = createCloudSync({
    getUser: () => d.user, getState: () => d.state, push: cloud.push, peek: cloud.peek,
    persist: s => { d.disk = structuredClone(s); },
    onStatus: s => d.statuses.push(s.kind),
    setTimer: (fn, ms) => { d.timers.set(++n, { fn, ms }); return n; },
    clearTimer: id => d.timers.delete(id)
  });
  d.play = () => { d.state = structuredClone(d.state); d.state.turn++; };
  d.last = () => d.statuses.at(-1);
  d.fireRetry = async () => {
    const [[id, t]] = d.timers; d.timers.delete(id); t.fn(); await d.sync.settled();
  };
  return d;
}

test('A game is linked only by a manual save, then saved every turn', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  await d.sync.request();
  assert.equal(cloud.writes, 0);
  await d.sync.request({ manual: true });
  d.play(); await d.sync.request();
  assert.deepEqual([cloud.doc.turn, cloud.doc.revision, d.last()], [2, 2, 'saved']);
  assert.deepEqual(d.state._cloud, { uid: 'me', revision: 2, turn: 2, pending: [] });
  assert.equal(d.timers.size, 0);
});

test('Playing on while a save is in flight does not create a false conflict', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  let open; cloud.gate = new Promise(r => { open = r; });
  const saving = d.sync.request({ manual: true });
  d.play(); d.sync.request(); d.play(); d.sync.request();
  open(); await saving;
  assert.deepEqual([cloud.doc.turn, cloud.writes, d.last()], [3, 2, 'saved']);
  assert.ok(!d.statuses.includes('conflict'));
});

test('A save whose reply was lost is recognised as our own', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  cloud.mode = 'lost-ack';
  await d.sync.request({ manual: true });
  assert.equal(d.last(), 'retry');
  d.play(); await d.sync.request();
  cloud.mode = 'ok';
  const reloaded = device(cloud, structuredClone(d.disk)); // Browser closed and reopened
  reloaded.play();
  await reloaded.sync.resume();
  assert.deepEqual([cloud.doc.turn, reloaded.last()], [3, 'saved']);
});

test('Offline saves retry with growing delays, then succeed with the newest turn', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  cloud.mode = 'offline';
  await d.sync.request({ manual: true });
  const delays = [];
  for (let i = 0; i < 4; i++) { delays.push([...d.timers.values()][0].ms); await d.fireRetry(); }
  assert.deepEqual(delays, [5000, 15000, 45000, 120000]);
  assert.equal(d.timers.size, 0);
  d.play(); cloud.mode = 'ok';
  await d.sync.resume(); // Network returned
  assert.deepEqual([cloud.doc.turn, d.last()], [2, 'saved']);
});

test('An older device never overwrites newer progress and is warned on opening', async () => {
  const cloud = fakeCloud(); const pc = device(cloud);
  await pc.sync.request({ manual: true });
  const laptop = device(cloud, structuredClone(pc.state));
  await laptop.sync.resume();
  assert.equal(laptop.last(), 'saved');
  assert.equal(cloud.writes, 1); // Just opening a game does not write
  pc.play(); await pc.sync.request();

  await laptop.sync.resume();
  assert.equal(laptop.last(), 'conflict');
  const before = structuredClone(cloud.doc);
  for (let i = 0; i < 5; i++) { laptop.play(); await laptop.sync.request(); }
  assert.equal(laptop.last(), 'conflict');
  assert.deepEqual(cloud.doc, before);
  assert.equal(laptop.timers.size, 0);
});

test('An offline device that reconnects after another device saved cannot overwrite it', async () => {
  const cloud = fakeCloud(); const a = device(cloud);
  await a.sync.request({ manual: true });
  const b = device(cloud, structuredClone(a.state));
  cloud.mode = 'offline';
  a.play(); a.play(); a.play(); await a.sync.request();
  cloud.mode = 'ok';
  b.play(); await b.sync.request();
  await a.fireRetry();
  assert.deepEqual([a.last(), cloud.doc.turn], ['conflict', 2]);
});

test('A new game in the same world does not replace the cloud save or stay linked', async () => {
  const cloud = fakeCloud(); const d = device(cloud, { worldId: 'w', turn: 9 });
  await d.sync.request({ manual: true });
  d.state = { worldId: 'w', turn: 1 };
  await d.sync.request({ manual: true });
  assert.deepEqual([d.last(), cloud.doc.turn, d.state._cloud], ['conflict', 9, undefined]);
});

test('Refused saves are reported without endless retries', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  await d.sync.request({ manual: true });
  cloud.mode = 'denied'; d.play(); await d.sync.request();
  assert.deepEqual([d.last(), d.timers.size, d.state._cloud.pending], ['rejected', 0, []]);
});

test('Another account is never written to, and a silent push times out into a retry', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  await d.sync.request({ manual: true });
  d.user = { uid: 'other' }; d.play();
  await d.sync.request(); await d.sync.request({ manual: true });
  assert.deepEqual([cloud.writes, d.last()], [1, 'rejected']);

  d.user = { uid: 'me' }; cloud.gate = new Promise(() => {});
  const saving = d.sync.request(); await tick(); await tick();
  assert.equal([...d.timers.values()][0].ms, 20000);
  [...d.timers.values()][0].fn(); await saving;
  assert.equal(d.last(), 'retry');
});

test('The cloud link is stored on this device without letting an old tab overwrite progress', () => {
  const store = new Map();
  let full = false;
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); store.set(k, v); }
  };
  try {
    const _cloud = { uid: 'me', revision: 1, turn: 1, pending: [] };
    saveWorldState({ worldId: 'w', turn: 1 });
    assert.equal(saveCloudLink({ worldId: 'w', turn: 1, _lastDestiny: { rendered: true }, _cloud }), true);
    assert.deepEqual(loadWorldSave('w')._cloud, _cloud);

    saveWorldState({ worldId: 'w', turn: 5 }); // Newer progress from another tab
    assert.equal(saveCloudLink({ worldId: 'w', turn: 1, _cloud }), false);
    assert.equal(loadWorldSave('w').turn, 5);

    let warned = 0;
    onLocalSaveError(() => warned++);
    full = true;
    assert.equal(saveWorldState({ worldId: 'w', turn: 6 }), false);
    assert.equal(warned, 1);
  } finally {
    delete globalThis.localStorage;
    onLocalSaveError(() => {});
  }
});
