import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudSync, checkCloudRevision } from '../js/core/cloudSync.js';
import { saveCloudLink, saveWorldState, loadWorldSave, onLocalSaveError } from '../js/engine.js';

const tick = () => new Promise(r => setImmediate(r));

// In-memory cloud with the same revision and turn rules as firestore.rules
function fakeCloud() {
  const cloud = { doc: null, slots: {}, mode: 'ok', writes: 0 };
  const at = slot => (slot ? cloud.slots[slot] || null : cloud.doc);
  cloud.push = async (state, saveId) => {
    const { _cloud, ...snapshot } = structuredClone(state);
    await tick();
    if (cloud.mode === 'offline') throw Object.assign(new Error('offline'), { code: 'unavailable' });
    if (cloud.mode === 'denied') throw Object.assign(new Error('denied'), { code: 'permission-denied' });
    if (cloud.gate) await cloud.gate;
    const remote = at(_cloud.slot);
    const revision = checkCloudRevision({ turn: snapshot.turn, _cloud }, 'me', remote);
    assert.equal(revision, (remote?.revision || 0) + 1);
    const doc = { revision, turn: snapshot.turn, stateJson: JSON.stringify({ ...snapshot, _saveId: saveId, _slotKey: _cloud.key }) };
    if (_cloud.slot) cloud.slots[_cloud.slot] = doc; else cloud.doc = doc;
    cloud.writes++;
    if (cloud.mode === 'lost-ack') throw Object.assign(new Error('timeout'), { code: 'deadline-exceeded' });
    return revision;
  };
  cloud.peek = async (worldId, slot) => { if (cloud.mode === 'offline') throw new Error('offline'); return at(slot); };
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

test('A new game can live in a slot and keeps saving there without touching the main save', async () => {
  const cloud = fakeCloud(); const d = device(cloud, { worldId: 'w', turn: 9 });
  await d.sync.request({ manual: true });
  const main = structuredClone(cloud.doc);
  d.state = { worldId: 'w', turn: 1 };
  await d.sync.saveToSlot(2);
  d.play(); await d.sync.request();
  assert.deepEqual([d.last(), cloud.slots[2].turn, cloud.slots[2].revision], ['saved', 2, 2]);
  assert.deepEqual(cloud.doc, main);
  await d.sync.resume();
  assert.equal(d.last(), 'saved');
});

test('A conflicting game moves to a slot, and an occupied slot is never replaced', async () => {
  const cloud = fakeCloud(); const pc = device(cloud);
  await pc.sync.request({ manual: true });
  const laptop = device(cloud, structuredClone(pc.state));
  pc.play(); await pc.sync.request();
  laptop.play(); await laptop.sync.request();
  assert.equal(laptop.last(), 'conflict');
  await laptop.sync.saveToSlot(1);
  assert.deepEqual([laptop.last(), cloud.slots[1].turn], ['saved', 2]);

  const kept = structuredClone(cloud.slots[1]); const link = structuredClone(pc.state._cloud);
  await pc.sync.saveToSlot(1);
  assert.equal(pc.last(), 'conflict');
  assert.deepEqual(cloud.slots[1], kept);
  assert.deepEqual(pc.state._cloud, link); // Goes back to its own save
  pc.play(); await pc.sync.request();
  assert.deepEqual([pc.last(), cloud.doc.turn], ['saved', 3]);
});

test('A slot that was emptied and reused is not overwritten by the game that lived there before', async () => {
  const cloud = fakeCloud(); const old = device(cloud); const other = device(cloud);
  await old.sync.saveToSlot(1);
  delete cloud.slots[1];
  await other.sync.saveToSlot(1);
  const kept = structuredClone(cloud.slots[1]);
  old.play(); await old.sync.request(); // Same slot, same revision number, different game
  assert.equal(old.last(), 'conflict');
  assert.deepEqual(cloud.slots[1], kept);
});

test('A lost reply while storing in a slot recovers, and deleting the slot unlinks the game', async () => {
  const cloud = fakeCloud(); const d = device(cloud);
  cloud.mode = 'lost-ack'; await d.sync.saveToSlot(3);
  cloud.mode = 'ok'; await d.fireRetry();
  assert.deepEqual([d.last(), cloud.slots[3].revision], ['saved', 2]);
  d.sync.unlink(2, d.state._cloud.key);
  assert.ok(d.state._cloud);
  delete cloud.slots[3];
  d.sync.unlink(3, d.state._cloud.key);
  assert.equal(d.state._cloud, undefined);
  d.play(); await d.sync.request();
  assert.deepEqual(cloud.slots, {});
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
