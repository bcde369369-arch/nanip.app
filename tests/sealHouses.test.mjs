import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/core/sealHouses.js';
import * as T from '../js/core/sealStory.js';
import { SCHOOLS } from '../js/core/nineSchools.js';
import { getCity } from '../js/core/earthAtlas.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { weighAction } from '../js/core/contest.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import { openDirective } from '../js/core/openDirective.js';
import { adventureWorld } from '../js/core/adventure.js';
import { WORLDS } from '../js/worlds.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3].map(number => watchTrial({ number, days: 60 }));
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1;
function at(id, more = {}) {
  const state = structuredClone(worlds[0].state);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 0, finale: null });
  open.war.cities = {};
  open.clans.hunt = null;
  Object.assign(open.seals, { met: { bongma: 1, haegeum: 1 }, pact: null, locks: [], opened: 0, last: 0, broken: 0, hunt: 0, case: null, next: 9999, door: 30, rest: 0, ...more });
  for (const f of state.factions) if (H.SEAL_IDS.includes(f.id)) f.rep = 0;
  open.spot = H.sealSeat(id);
  state.story.bond = 60;
  state.gold = 3000;
  O.refresh(state);
  return state;
}
const spotIn = state => O.spotOf(state.story.open, state.story.open.spot);
const offer = (state, how, test = () => true) => H.sealChoices(state, spotIn(state)).find(c => c.act.how === how && test(c.act));
const world = adventureWorld(WORLDS.find(w => w.id === 'seven-souls'), worlds[0].state);
let turn = 0;
const run = (state, c) => {
  const roll = c.roll ? { outcome: 'success', total: 25, dc: 10, d20: 18, stat: c.stat, modifier: 0 } : null;
  return executeTurnCommit(state, world, { turnId: `s-${turn++}`, actionText: c.text, roll, outcome: generateOfflineOutcome(world, state, c.text, c, roll), choiceMeta: c });
};
const repOf = (state, id) => state.factions.find(f => f.id === id).rep;

test('both begin to look for the player, quarrel over shut things, and the door under the sea moves', () => {
  for (const { state, open, wire } of worlds) {
    assert.ok(open.seals.since >= H.SEAL.FROM);
    assert.ok(open.seals.n >= 3 && open.seals.n <= 10, `${open.seals.n}`);
    for (const id of H.SEAL_IDS) assert.ok(open.made.some(m => m.id === H.sealSeat(id)) && !open.powers.f[id]);
    assert.ok(open.seals.door >= 0 && open.seals.door < H.SEAL.FULL);
    assert.ok(wire.some(l => l.k === 'school' && l.t.includes('도장이 갈라졌다')));
    assert.ok(H.sealStatus(state).list.length === 2);
  }
});

test('a door that is full opens once, wakes the named beasts and falls back', () => {
  const state = at('haegeum', { door: 99.9 });
  const day = dayOf(state.story.open);
  let opened = null;
  for (let d = day; d < day + 40 && !opened; d++) opened = H.sealDay(state, d).news.find(n => n.t === T.SEAL_WORDS.door);
  assert.ok(opened);
  assert.equal(state.story.open.seals.doors, 1);
});

test('a lock is opened for a memory and shut again to get it back', () => {
  const state = at('haegeum');
  const wide = state.powers.ghost.max;
  const act = offer(state, 'open', a => a.paid === 'day');
  let after = run(state, act).state;
  const { seals } = after.story.open;
  assert.equal(seals.locks.length, 1);
  assert.equal(after.powers.ghost.max, wide + H.SEAL.WIDER);
  assert.ok(after.story.bond < 60);
  assert.ok(!H.sealChoices(after, spotIn(after)).some(c => c.act.how === 'open'), 'one at a time');
  assert.ok(openDirective(world, after, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null).includes('잃은 기억'));
  const bond = after.story.bond;
  after.story.open.event = null;
  after.story.open.spot = H.sealSeat('bongma');
  O.refresh(after);
  after.gold = 2000;
  after = run(after, offer(after, 'close')).state;
  assert.equal(after.story.open.seals.locks.length, 0);
  assert.equal(after.powers.ghost.max, wide);
  assert.ok(after.story.bond > bond - 3);
  assert.equal(H.sealStatus(after).lines.length, 1, 'what was read stays read');
});

test('every price is taken from what is there, and all seven locks have a line', () => {
  const state = at('haegeum');
  for (let i = 0; i < H.SEAL.LOCKS; i++) { assert.ok(offer(state, 'open')); H.sealAfter(state, { open: 'body' }, 1); }
  assert.equal(state.story.open.seals.locks.length, T.BOOK_LINES.length);
  assert.equal(offer(state, 'open'), undefined);
  assert.ok(Object.values(state.stats).every(v => v >= 1));
});

test('a contract helps while it stands, pays when kept, and bites when broken', () => {
  let state = at('bongma');
  const day = dayOf(state.story.open);
  H.sealAfter(state, { sign: 'blood' }, day);
  assert.equal(H.pactHelp(state), null, 'only in a fight');
  state.story.open.event = { type: 'creature', title: 't', text: 't', tries: 0, ways: [], foe: null };
  assert.equal(H.pactHelp(state).by, 1);
  assert.equal(H.brokenBy(state, { path: 'demon', act: {} }), 'blood');
  assert.equal(H.brokenBy(state, { path: 'human', act: {} }), null);
  const kept = structuredClone(state), gold = kept.gold;
  H.sealDay(kept, day + T.CLAUSES.blood.days);
  assert.equal(kept.gold, gold + T.CLAUSES.blood.pay);
  assert.equal(kept.story.open.seals.pact, null);
  const rep = repOf(state, 'bongma'), ghost = state.powers.ghost.now;
  assert.ok(H.sealAfter(state, { broke: 'blood' }, day).texts.length);
  assert.equal(repOf(state, 'bongma'), rep + H.SEAL.BREAK);
  assert.ok(state.powers.ghost.now < ghost);
  state.story.open.hours += 72;
  assert.ok(H.isEnforced(state, 0));
  H.sealAfter(state, { yielded: true }, dayOf(state.story.open));
  assert.ok(!H.isEnforced(state, 0));
});

test('opening a lock under the contract that forbids it breaks the contract in the same turn', () => {
  const state = at('haegeum', { pact: { clause: 'lock', day: 60 } });
  state.story.open.seals.pact.day = dayOf(state.story.open);
  const { state: after } = run(state, offer(state, 'open'));
  assert.equal(after.story.open.seals.pact, null);
  assert.ok(after.story.open.seals.broken);
  assert.ok(JSON.stringify(after).includes('계약 위반'));
});

test('a quarrel can be settled for either house, taken by the player, or left', () => {
  for (const how of ['keep', 'open', 'own', 'leave']) {
    const state = at('bongma');
    const { open } = state.story;
    open.seals.case = { id: 'well', c: 'KR0', day: dayOf(open) };
    O.refresh(state);
    const go = run(state, offer(state, 'case')).state;
    assert.equal(go.story.open.event?.type, 'sealCase');
    const { event } = go.story.open;
    const way = event.ways.findIndex(w => (how === 'leave' ? w.leaves : w.how === how));
    const did = H.judgeCase(event, { way: event.ways[way], success: true });
    H.sealAfter(go, did.seal, dayOf(open));
    const { seals } = go.story.open;
    if (how === 'leave') { assert.ok(seals.case); continue; }
    assert.equal(seals.case, null);
    assert.equal(repOf(go, 'bongma') > 0, how === 'keep');
    assert.equal(repOf(go, 'haegeum') > 0, how === 'open');
    assert.equal(Boolean(did.loose), how === 'own');
  }
});

test('what is dragged out fights the player in the next turn', () => {
  const state = at('bongma');
  const { open } = state.story;
  open.seals.case = { id: 'mask', c: 'KR0', day: dayOf(open) };
  O.refresh(state);
  let now = run(state, offer(state, 'case')).state;
  const choice = now.story.open.scene.choices.find(c => c.path === 'demon');
  now = run(now, choice).state;
  const seen = now.story.open.event?.type === 'creature' && now.story.open.event.title === '웃는 탈';
  assert.ok(seen);
  assert.ok(now.story.open.scene.choices.length >= 2);
});

test('a key of the schools can be handed to the house that opens', () => {
  const state = at('haegeum');
  state.story.open.schools.keys = { ami: { d: 1, c: 'KR1', held: 1 } };
  const act = offer(state, 'key');
  assert.ok(act && act.text.includes(SCHOOLS.ami.key.thing));
  const before = repOf(state, 'ami');
  const after = run(state, act).state;
  assert.ok(after.story.open.seals.door > 40);
  assert.ok(repOf(after, 'ami') < before);
  assert.equal(offer(after, 'key'), undefined);
});

test('the texts are whole, name both houses in the right city, and stay within what is allowed', () => {
  const all = JSON.stringify(T);
  assert.ok(!/윤동주|백야행|M\.E\.C\.A|undefined|자살|혈통/.test(all));
  for (const h of Object.values(T.SEAL_HOUSES)) assert.ok(getCity(h.city));
  assert.equal(new Set(T.SEALED.map(x => x.id)).size, T.SEALED.length);
  for (const x of T.SEALED) for (const how of ['keep', 'open']) assert.ok(x[how].win.length > 60 && x[how].lose.length > 30, `${x.id} ${how}`);
});
