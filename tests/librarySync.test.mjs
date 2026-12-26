import test from 'node:test';
import assert from 'node:assert/strict';
import { createLibrarySync, planLibrary } from '../js/core/librarySync.js';

let clock = 1000;
const conflict = () => Object.assign(new Error('conflict'), { kind: 'conflict' });

function makeCloud() {
  const accounts = {};
  const of = uid => accounts[uid] ||= { index: null, items: {} };
  const copy = x => JSON.parse(JSON.stringify(x));
  return {
    of,
    client: user => ({
      index: async () => copy(of(user().uid).index),
      read: async id => copy(of(user().uid).items[id] || null),
      async put(id, entry, data, expected) {
        const a = of(user().uid);
        if (a.index?.[id]?.at !== expected) throw conflict();
        (a.index ||= {})[id] = entry;
        a.items[id] = copy({ kind: entry.kind, data });
      },
      async drop(id, expected) {
        const a = of(user().uid);
        if (a.index?.[id]?.at !== expected) throw conflict();
        delete a.index[id]; delete a.items[id];
      }
    })
  };
}

function makeDevice(cloud, uid, options = {}) {
  const d = { user: uid && { uid }, items: {}, link: { base: {}, gone: [] }, statuses: [], held: false };
  const kindOf = id => (id.startsWith('work-') ? 'work' : 'persona');
  d.sync = createLibrarySync({
    getUser: () => d.user, maxPersonas: options.maxPersonas,
    hold: id => d.held && id.startsWith('work-'),
    cloud: { ...cloud.client(() => d.user), ...options.cloud },
    link: { load: () => structuredClone(d.link), save: l => { d.link = structuredClone(l); } },
    onStatus: s => d.statuses.push(s.kind),
    local: {
      list: async () => Object.fromEntries(Object.entries(d.items).map(([id, x]) => [id, { kind: kindOf(id), at: x.at }])),
      read: async id => d.items[id] && { kind: kindOf(id), at: d.items[id].at, data: d.items[id] },
      put: async (_, data) => { d.items[data.id] = data; return data.at; },
      drop: async id => { delete d.items[id]; },
      split: async id => { d.items[`${id}-copy`] = { ...d.items[id], id: `${id}-copy` }; }
    }
  });
  d.edit = (id, text) => { d.items[id] = { id, text, at: ++clock }; };
  d.remove = id => { delete d.items[id]; if (Object.values(d.link.base).some(b => id in b)) d.link.gone.push(id); };
  d.texts = () => Object.fromEntries(Object.entries(d.items).map(([id, x]) => [id, x.text]).sort());
  return d;
}

test('What was extracted on the phone appears on the computer, and the other way round', async () => {
  const cloud = makeCloud();
  const phone = makeDevice(cloud, 'me'); const pc = makeDevice(cloud, 'me');
  phone.edit('pm-1', '페르소나'); phone.edit('work-1', '도감');
  pc.edit('pm-2', 'PC 것');
  await phone.sync.run(); await pc.sync.run(); await phone.sync.run();
  assert.deepEqual(phone.texts(), { 'pm-1': '페르소나', 'pm-2': 'PC 것', 'work-1': '도감' });
  assert.deepEqual(pc.texts(), phone.texts());
  assert.equal(pc.statuses.at(-1), 'done');
});

test('Edits and deletions reach the other device, and a deleted item does not come back', async () => {
  const cloud = makeCloud();
  const phone = makeDevice(cloud, 'me'); const pc = makeDevice(cloud, 'me');
  phone.edit('pm-1', '하나'); phone.edit('work-1', '둘');
  await phone.sync.run(); await pc.sync.run();
  pc.edit('work-1', '둘을 고침'); pc.remove('pm-1');
  await pc.sync.run(); await phone.sync.run(); await pc.sync.run();
  assert.deepEqual(phone.texts(), { 'work-1': '둘을 고침' });
  assert.deepEqual(pc.texts(), phone.texts());
  assert.deepEqual(pc.link.gone, []);
});

test('An edit wins over a deletion elsewhere, even when the clock of that device is behind', async () => {
  const cloud = makeCloud();
  const phone = makeDevice(cloud, 'me'); const pc = makeDevice(cloud, 'me');
  phone.edit('pm-1', '처음'); await phone.sync.run(); await pc.sync.run();
  phone.items['pm-1'] = { id: 'pm-1', text: '느린 시계로 고침', at: 5 };
  pc.remove('pm-1');
  await pc.sync.run(); await phone.sync.run(); await pc.sync.run();
  assert.equal(pc.texts()['pm-1'], '느린 시계로 고침');
  phone.items['pm-1'] = { id: 'pm-1', text: '또 고침', at: 3 };
  await phone.sync.run(); await pc.sync.run();
  assert.equal(pc.texts()['pm-1'], '또 고침');
});

test('A work book edited on two devices is kept twice', async () => {
  const cloud = makeCloud();
  const phone = makeDevice(cloud, 'me'); const pc = makeDevice(cloud, 'me');
  phone.edit('work-1', '처음'); await phone.sync.run(); await pc.sync.run();
  phone.edit('work-1', '휴대전화'); pc.edit('work-1', '컴퓨터');
  await phone.sync.run(); await pc.sync.run(); await phone.sync.run();
  assert.deepEqual(pc.texts(), { 'work-1': '휴대전화', 'work-1-copy': '컴퓨터' });
  assert.deepEqual(phone.texts(), pc.texts());
});

test('Another account in the same browser does not receive what belongs to the first one', async () => {
  const cloud = makeCloud();
  const pc = makeDevice(cloud, 'me');
  pc.edit('pm-1', '내 것'); await pc.sync.run();
  pc.user = { uid: 'guest' };
  await pc.sync.run();
  assert.equal(cloud.of('guest').index, null);
  assert.deepEqual(Object.keys(pc.items), ['pm-1']);
  pc.user = null; await pc.sync.run();
  assert.equal(pc.statuses.at(-1), 'signedOut');
});

test('A lost account copy never empties the device', async () => {
  const cloud = makeCloud();
  const pc = makeDevice(cloud, 'me');
  pc.edit('pm-1', '내 것'); await pc.sync.run();
  Object.assign(cloud.of('me'), { index: null, items: {} });
  await pc.sync.run();
  assert.deepEqual(pc.texts(), { 'pm-1': '내 것' });
  assert.ok(cloud.of('me').items['pm-1']);
});

test('A failure in between loses nothing and the next run finishes the work', async () => {
  const cloud = makeCloud();
  let broken = true;
  const phone = makeDevice(cloud, 'me');
  phone.edit('pm-1', '하나'); phone.edit('pm-2', '둘'); await phone.sync.run();
  const pc = makeDevice(cloud, 'me', { cloud: { read: async id => { if (broken && id === 'pm-2') throw new Error('끊김'); return structuredClone(cloud.of('me').items[id]); } } });
  await pc.sync.run();
  assert.equal(pc.statuses.at(-1), 'failed');
  broken = false; await pc.sync.run();
  assert.deepEqual(pc.texts(), phone.texts());
});

test('A book that is being read waits, and what is written during a download is kept', async () => {
  const cloud = makeCloud();
  const phone = makeDevice(cloud, 'me');
  phone.edit('work-1', '읽는 중'); phone.held = true; await phone.sync.run();
  assert.equal(cloud.of('me').index, null);
  phone.held = false; await phone.sync.run();
  const pc = makeDevice(cloud, 'me', { cloud: { read: async id => { const got = structuredClone(cloud.of('me').items[id]); if (pc.typing) { pc.edit(id, '방금 씀'); pc.typing = false; } return got; } } });
  await pc.sync.run();
  phone.edit('work-1', '휴대전화에서 고침'); await phone.sync.run();
  pc.typing = true; await pc.sync.run();
  assert.equal(pc.texts()['work-1'], '방금 씀');
  await pc.sync.run();
  assert.deepEqual(pc.texts(), { 'work-1': '휴대전화에서 고침', 'work-1-copy': '방금 씀' });
});

test('Only the newest personas are brought to the device, and the older ones stay in the account', () => {
  const index = Object.fromEntries([1, 2, 3, 4].map(n => [`pm-${n}`, { kind: 'persona', at: n }]));
  const plan = planLibrary({ local: { 'pm-4': { kind: 'persona', at: 4 } }, index, base: { 'pm-1': 1, 'pm-4': 4 }, maxPersonas: 3 });
  assert.deepEqual(plan.pull.sort(), ['pm-2', 'pm-3']);
  assert.deepEqual(plan.dropRemote, []);
});
