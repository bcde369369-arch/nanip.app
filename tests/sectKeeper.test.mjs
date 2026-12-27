import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink, setAwake } from '../js/core/soulBinding.js';
import * as H from '../js/core/hiddenSects.js';
import * as O from '../js/core/openWorld.js';
import { powersOf } from '../js/core/livingFactions.js';
import * as R from '../js/core/sectRule.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 25, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function game(seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot: 'soup', piece: null, event: null, quiet: 9, hours: 240, sects: {} });
  O.refresh(state);
  return state;
}
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
/** The master of a sect since yesterday. */
function master(id = 'magyo', more = {}, seed = 5) {
  const s = game(seed);
  s.story.open.sects[id] = { signs: 3, day: 5, known: 5, met: 1, last: 6, step: 3, rest: 0, took: false, learnt: false, end: 'mine' };
  H.revealSect(s, id, 5);
  s.story.open.sects[id].rule = { loyal: 60, day: 10, next: 10, idle: 10, order: null, sign: 0, fear: 0, tried: [], ...more };
  powersOf(s.story.open, O.powerIds(s.story.open));
  O.refresh(s);
  return s;
}
const rule = (s, id = 'magyo') => s.story.open.sects[id].rule;
const call = s => turn(s, O.openStatus(s) && ({ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'rule', id: 'magyo' }, text: '불러들인다.' }));
const wayOf = (s, how) => { const { ways } = s.story.open.event; const way = ways.findIndex(w => w.how === how); const w = ways[way]; return { tag: 'open', act: { type: 'event' }, text: w.text, way, path: w.path, roll: !w.easy, ...(w.easy ? {} : { stat: w.stat, dc: w.dc }), foe: null, duel: null }; };
const wait = { tag: 'open', act: { type: 'wait' }, text: '기다린다.', roll: false, path: null, foe: null, duel: null };
/** Lets hours go by, in a safe place with nothing going on. */
const later = (s, hours) => { s.story.open.hours += hours; s.story.open.quiet = 9; s.story.open.event = null; return turn(s, wait); };
import * as K from '../js/core/sectKeeper.js';
import { keeperTrial } from '../js/core/sectTrial.js';

/** A master who has met everybody, and has left `keeper` behind. */
const known = (more = {}) => { const s = master('magyo', more); s.story.open.met = s.npcs.filter(n => n.id !== 'sujeong').map(n => n.id); s.npcs.find(n => n.id === 'minjae').trust = 70; return s; };
const choose = s => turn(call(s), wayOf(call(s), 'keeper'));
const leave = (s, name) => { const t = choose(s); const way = t.story.open.event.ways.findIndex(w => w.keeper?.name === name); assert.ok(way >= 0, name); const w = t.story.open.event.ways[way]; return turn(t, { tag: 'open', act: { type: 'event' }, text: w.text, way, path: w.path, roll: false }); };
const minjae = s => s.npcs.find(n => n.id === 'minjae');

test('the one to stay is chosen from those who are trusted, never a child', () => {
  const s = known();
  s.npcs.find(n => n.id === 'sujeong').trust = 100;
  s.npcs.push({ id: 'kid', name: '김꼬마', role: '초등학생', trust: 99, isAlive: true, stats: {}, knownFacts: [], secret: '' });
  s.story.open.met.push('kid', 'sujeong');
  const list = K.candidates(s, 'magyo');
  assert.ok(list.some(c => c.id === 'minjae') && list.at(-1).kind === 'own');
  assert.ok(!list.some(c => ['kid', 'sujeong'].includes(c.id)));
  assert.ok(list.filter(c => c.kind === 'friend').every(c => c.trust >= K.KEEPER.TRUST));
  const { event } = choose(s).story.open;
  assert.equal(event.type, 'sectKeeper');
  assert.doesNotMatch(JSON.stringify(event), /undefined|NaN|\{\w+(:|\})/);
});

test('a friend leaves the road for the seat, and comes back when called', () => {
  const s = known();
  s.story.open.companions = ['minjae'];
  const t = leave(s, '서민재');
  assert.equal(rule(t).keeper.id, 'minjae');
  assert.deepEqual(t.story.open.companions, []);
  assert.equal(minjae(t).post, H.seatOf('magyo').id);
  assert.equal(minjae(t).locationId, H.seatOf('magyo').id);
  assert.match(O.openStatus(t).sects.list.find(x => x.id === 'magyo').next, /서민재.*맡고 있다/);
  assert.match(R.ruleDirective(t), /서민재/);
  t.story.open.hours += 24;
  const back = turn(call(t), wayOf(call(t), 'recall'));
  assert.equal(rule(back).keeper, null);
  assert.equal(minjae(back).post, undefined);
});

test('a keeper who hears nothing gives orders after their own bent', () => {
  const s = leave(known(), '서민재');
  const t = later(s, 24 * K.KEEPER.EVERY);
  assert.equal(rule(t).order.kind, 'gather');
  assert.equal(rule(t).order.by, '서민재');
  const quiet = known();
  assert.equal(rule(later(quiet, 24 * K.KEEPER.EVERY)).order, null);
});

test('no sect is taken without a sign, and a word brings the people back', () => {
  const s = leave(known(), '서민재');
  rule(s).keeper.hold = 97;
  const signed = later(s, 48);
  assert.ok(rule(signed).keeper.sign);
  assert.equal(rule(signed).over, undefined);
  const word = turn(call(signed), wayOf(call(signed), 'guard'));
  assert.ok(rule(word).keeper.hold < rule(signed).keeper.hold);
  const taken = later(signed, 24);
  assert.equal(rule(taken).over, 'taken');
  assert.equal(minjae(taken).post, undefined);
  assert.match(R.ruleAfter(taken.story.open, 'magyo'), /서민재/);
  assert.match(O.openStatus(taken).sects.list.find(x => x.id === 'magyo').now, /서민재/);
  assert.equal(R.ruledSects(taken.story.open).length, 0);
});

test('an order against their bent costs trust', () => {
  const s = leave(known(), '서민재');
  s.story.open.hours += 24;
  const had = minjae(s).trust;
  assert.equal(minjae(turn(call(s), wayOf(call(s), 'find'))).trust, had + K.KEEPER.AGAINST);
});

test('the seat is empty when the keeper is lost', () => {
  const s = leave(known(), '서민재');
  minjae(s).isAlive = false;
  const t = later(s, 1);
  assert.equal(rule(t).keeper, null);
  assert.equal(rule(t).loyal, rule(s).loyal + K.KEEPER.GONE);
});

test('a bound soul never takes a sect, is feared, and cannot be called while it minds it', () => {
  const s = known();
  s.story.souls.servants.push({ id: 'soul-x', name: '물귀신', size: 'grudge', awake: false, skill: { path: 'demon' } });
  const t = leave(s, '물귀신');
  assert.equal(t.story.souls.servants.at(-1).post, 'magyo');
  assert.equal(setAwake(t, 'soul-x', true), t);
  const old = later(t, 24 * 3);
  assert.equal(rule(old).keeper.hold, 0);
  const back = turn(call(old), wayOf(call(old), 'recall') || {});
  assert.equal(back.story.souls.servants.at(-1).post, undefined);
});

test('a trial is the same each time, and trust is worth something', () => {
  const run = (keeper, more) => keeperTrial({ number: 2, keeper, ...more });
  assert.deepEqual(run('close'), run('close'));
  assert.equal(run('own', { days: 40 }).over, 'taken');
  assert.notEqual(run('close').over, 'taken');
  assert.notEqual(run('soul').over, 'taken');
  assert.ok(run('close', { bent: 'strike' }).loyal <= K.KEEPER.CAP);
  assert.ok((run('close').lastDay ?? 99) >= run('none').lastDay);
  assert.doesNotMatch(JSON.stringify(run('far', { bent: 'gather' }).log), /undefined|NaN/);
});
