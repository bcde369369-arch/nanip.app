import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as C from '../js/core/sectClash.js';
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
import { battleOdds } from '../js/core/livingFactions.js';
import * as M from '../js/core/sectMuster.js';
import { MUSTER_ENDS, MUSTER_WORDS } from '../js/core/musterStory.js';
import { musterTrial } from '../js/core/musterTrial.js';
import { openDirective } from '../js/core/openDirective.js';

/** 마교 is the player's; the clash or war of these two is on. */
function fight(kind, a, b, more) {
  const s = master('magyo', more);
  const { open } = s.story;
  for (const id of [a, b]) if (H.SECTS[id] && id !== 'magyo') H.revealSect(s, id, 5);
  powersOf(open, O.powerIds(open));
  Object.assign(open.powers, { wars: [], tense: [] });
  if (kind === 'clash') open.sects.clash = { now: { id: `${a}|${b}`, day: 10 }, last: 5, done: {} };
  else open.powers.wars.push({ a, b, since: 10, city: 'KR2' });
  O.refresh(s);
  return s;
}
const gather = s => turn(s, { tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'muster', id: 'magyo' }, text: '모은다.' });
const send = (s, how, side) => { const t = gather(s); const way = t.story.open.event.ways.findIndex(w => w.how === how && (!side || w.march.side === side)); assert.ok(way >= 0, `${how} ${side}`); const w = t.story.open.event.ways[way]; return turn(t, { tag: 'open', act: { type: 'event' }, text: w.text, way, path: w.path, roll: false }); };
const settle = (s, fx = {}) => { const n = structuredClone(s); const r = M.settleMuster(n, { verdict: { kind: 'open', act: { type: 'wait' }, fx }, powerIds: O.powerIds }); return { s: n, ...r }; };
const rep = (s, id) => s.factions.find(f => f.id === id)?.rep;

test('every way has its words, and nothing is asked when there is no fight', () => {
  assert.ok(Object.entries(MUSTER_WORDS).every(([k, w]) => (k === 'ask' ? w.length > 40 : w.length === 2)) && Object.values(MUSTER_ENDS).every(w => w.length > 30));
  const s = master();
  s.story.open.powers.wars = [];
  assert.equal(M.canMuster(s.story.open, 'magyo'), false);
  assert.deepEqual(M.musterChoices(s, { safe: true }), []);
  const t = fight('clash', 'light', 'yeok');
  assert.ok(t.story.open.scene.choices.some(c => c.act.type === 'muster'));
  assert.deepEqual(M.musterChoices(t, { safe: false, faction: null }), []);
  const { event } = gather(t).story.open;
  assert.equal(event.type, 'sectMuster');
  assert.doesNotMatch(JSON.stringify(event), /undefined|NaN|\{\w(:|\})/);
});

test('those who are sent change the odds of a clash, and make it easier for the player', () => {
  const s = fight('clash', 'light', 'yeok');
  const before = M.clashOdds(s.story.open, 'light|yeok', 'light');
  const t = send(s, 'side', 'light');
  assert.equal(rule(t).order.kind, 'march');
  assert.ok(M.clashOdds(t.story.open, 'light|yeok', 'light') > before);
  const dc = (x, how) => C.clashEvent(x.story.open).ways.find(w => w.how === how).dc;
  assert.equal(dc(t, 'a'), dc(s, 'a') - M.MUSTER.EASIER);
  assert.equal(dc(t, 'b'), dc(s, 'b'));
  assert.equal(dc(send(s, 'guard'), 'rescue'), dc(s, 'rescue') - M.MUSTER.GUARD_EASIER);
  assert.match(M.musterDirective(t), /마교/);
  assert.match(openDirective(adventureWorld(WORLDS[0], t), t, { kind: 'open', act: { type: 'wait' }, fx: {} }, null), /싸움터에 나가 있다/);
});

test('they come home when the clash is over, with what came of it', () => {
  const t = send(fight('clash', 'light', 'yeok'), 'side', 'light');
  assert.equal(settle(t).text, '');
  const end = won => { const s = structuredClone(t); Object.assign(s.story.open.sects.clash, { now: null, done: { 'light|yeok': { how: 'alone', won, lost: won === 'light' ? 'yeok' : 'light', day: 12 } } }); return settle(s); };
  const good = end('light');
  const bad = end('yeok');
  assert.equal(rule(good.s).order, null);
  assert.equal(rule(good.s).loyal, 60 + M.MUSTER.LOYAL.likes);
  assert.equal(rule(bad.s).loyal, 60 + M.MUSTER.LOYAL.likes + M.MUSTER.LOYAL.lost);
  assert.ok(rep(good.s, 'light') > rep(bad.s, 'light') && rep(good.s, 'yeok') < 0);
  assert.ok(good.s.story.open.powers.f.magyo.power > bad.s.story.open.powers.f.magyo.power);
  assert.match(good.text, /귀환/);
});

test('one of one\'s own can be drawn into a clash, and remembers where the master stood', () => {
  const s = fight('clash', 'magyo', 'odok');
  assert.ok(M.fightsFor(s.story.open, 'magyo')[0].isOwn);
  const settled = how => { const n = structuredClone(s); const event = C.clashEvent(n.story.open); const way = event.ways.find(w => w.how === how); const fx = C.judgeClash(event, { way, path: way.path, success: true }); C.settleClash(s, n, { verdict: { kind: 'open', act: { type: 'event' }, fx, success: true }, powerIds: O.powerIds }); return rule(n).loyal - 60; };
  assert.equal(settled('a'), C.OWN.side);
  assert.equal(settled('b'), C.OWN.against);
  assert.equal(settled('watch'), C.OWN.watch);
  const back = send(s, 'back');
  assert.equal(C.clashNow(back.story.open), null);
  assert.equal(rule(back).loyal, 60 + M.MUSTER.LOYAL.back);
  assert.equal(rule(back).order, null);
});

test('a name that is not known is not given away', () => {
  const s = fight('clash', 'magyo', 'odok');
  s.story.open.sects.odok.known = 0;
  s.factions = s.factions.filter(f => f.id !== 'odok');
  assert.doesNotMatch(JSON.stringify(gather(s).story.open.event.ways.map(w => [w.text, w.win, w.note])), /오독교/);
});

test('two sects of one master do not clash, and one that is lost is no longer a side', () => {
  const s = fight('clash', 'magyo', 'odok');
  s.story.open.sects.clash = { now: null, last: 0, done: {} };
  assert.ok(C.pairsReady(s.story.open).includes('magyo|odok'));
  s.story.open.sects.odok.end = 'mine';
  s.story.open.sects.odok.rule = structuredClone(rule(s));
  assert.ok(!C.pairsReady(s.story.open).includes('magyo|odok'));
  rule(s, 'odok').over = 'lost';
  assert.ok(!C.pairsReady(s.story.open).includes('magyo|odok'));
});

test('in a war their power counts in every battle, for a few days', () => {
  const s = fight('war', 'agency', 'cult');
  const { open } = s.story;
  assert.ok(battleOdds(open, open.powers.wars[0], 'agency', 40) > battleOdds(open, open.powers.wars[0], 'agency'));
  assert.ok(Math.abs(battleOdds(open, open.powers.wars[0], 'agency', 10, 5) + battleOdds(open, open.powers.wars[0], 'cult', 5, 10) - 1) < 1e-9);
  const t = send(s, 'side', 'agency');
  assert.ok(M.helpFor(t.story.open, 'war', 'agency|cult', 'agency') > 0);
  M.musterDay(t.story.open, [{ kind: 'battle', a: 'agency', b: 'cult' }, { kind: 'battle', a: 'agency', b: 'cult' }, { kind: 'plot', a: 'clan', b: 'corp' }]);
  assert.equal(rule(t).order.won, 2);
  t.story.open.hours += 24 * M.MUSTER.WAR_DAYS;
  const home = settle(t);
  assert.equal(rule(home.s).order, null);
  assert.ok(home.deltas.some(d => /승리/.test(d.label)));
});

test('a war of one\'s own can be ended by a word, unless the other side is far stronger', () => {
  const s = fight('war', 'magyo', 'clan');
  Object.assign(s.story.open.powers.f.clan, { power: 40 });
  Object.assign(s.story.open.powers.f.magyo, { power: 50 });
  const t = send(s, 'peace');
  assert.equal(t.story.open.powers.wars.length, 0);
  s.story.open.powers.f.clan.power = 90;
  assert.ok(!gather(s).story.open.event.ways.some(w => w.how === 'peace'));
});

test('the messenger brings the map too, and is silent for a while after a no', () => {
  const s = fight('war', 'agency', 'cult');
  const t = call(s);
  const map = turn(t, wayOf(t, 'muster'));
  assert.equal(map.story.open.event.type, 'sectMuster');
  const no = send(fight('clash', 'light', 'yeok'), 'stay');
  no.story.open.event = null;
  assert.deepEqual(M.musterChoices(no, { safe: true }), []);
  assert.equal(rule(no).order, null);
});

test('a trial is the same each time, and what suits a sect keeps it', () => {
  const run = (leader, sect = 'magyo') => musterTrial({ number: 2, leader, sect });
  assert.deepEqual(run('side'), run('side'));
  assert.equal(run('stay').counts.sent, 0);
  assert.ok(!run('side').over && run('guard').over);
  assert.ok(!run('peace', 'bingung').over);
  assert.doesNotMatch(JSON.stringify(run('own').log), /undefined|NaN/);
});
