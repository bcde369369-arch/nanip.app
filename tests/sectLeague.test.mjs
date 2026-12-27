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
import * as M from '../js/core/sectMuster.js';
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
import * as L from '../js/core/sectLeague.js';
import { LEAGUE_ENDS, LEAGUE_NEWS, LEAGUE_WORDS } from '../js/core/leagueStory.js';
import { leagueTrial } from '../js/core/leagueTrial.js';

const D = s => Math.floor((22 + s.story.open.hours) / 24) + 1;
/** The player owns all of these; the first is 마교. */
function owner(ids = ['magyo', 'light', 'hyeolgyo'], more = {}) {
  const s = master('magyo');
  const { open } = s.story;
  open.hours += 6; // Early in a day, so that none goes by unseen
  for (const id of ids.filter(x => x !== 'magyo')) { H.revealSect(s, id, 5); Object.assign(open.sects[id], { end: 'mine', step: 3, rule: structuredClone(rule(s)) }); }
  powersOf(open, O.powerIds(open));
  Object.assign(open.powers, { wars: [], tense: [] });
  open.sects.clash = { now: null, last: D(s), done: {} };
  open.sects.league = more.none ? null : { ids, harmony: 50, day: D(s), rest: D(s), fight: null, ...more };
  O.refresh(s);
  return s;
}
const league = s => s.story.open.sects.league;
const table = s => turn(s, { tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'league' }, text: '부른다.' });
const say = (s, how) => { const t = table(s); const { event } = t.story.open; assert.equal(event?.type, 'sectLeague'); const way = event.ways.findIndex(w => w.how === how); assert.ok(way >= 0, how); const w = event.ways[way]; return turn(t, { tag: 'open', act: { type: 'event' }, text: w.text, way, path: w.path, roll: !w.easy, stat: w.stat, dc: w.dc }); };
const pass = (s, days) => { const n = structuredClone(s); n.story.open.hours += 24 * days; return { s: n, ...L.settleLeague(n, { verdict: { kind: 'open', act: { type: 'wait' }, fx: {} } }) }; };

test('two or more who follow the player can be bound together, and only in a safe place', () => {
  assert.ok(Object.values(LEAGUE_WORDS).every(w => w.length > 1) && Object.values({ ...LEAGUE_NEWS, ...LEAGUE_ENDS }).every(w => w.length > 20));
  assert.deepEqual(L.leagueChoices(owner(['magyo'], { none: true }), { safe: true }), []);
  const s = owner(undefined, { none: true });
  assert.equal(L.leagueChoices(s, { safe: true }).length, 1);
  assert.deepEqual(L.leagueChoices(s, { safe: false }), []);
  const t = say(s, 'found');
  assert.deepEqual([...league(t).ids].sort(), ['hyeolgyo', 'light', 'magyo']);
  assert.equal(league(t).harmony, L.LEAGUE.START);
  rule(s).loyal = 30;
  rule(s, 'light').loyal = 30;
  assert.deepEqual(L.leagueChoices(s, { safe: true }), []);
});

test('bad blood makes it harder, and the words of every table are whole', () => {
  const dc = ids => L.leagueEvent(owner(ids, { none: true })).ways[0].dc;
  assert.equal(dc(['magyo', 'light', 'hyeolgyo']), L.LEAGUE.DC);
  assert.equal(dc(['magyo', 'light', 'yeok']), L.LEAGUE.DC + L.LEAGUE.BAD_DC);
  for (const s of [owner(undefined, { none: true }), owner(), owner(['magyo', 'light', 'yeok'], { fight: { a: 'light', b: 'yeok', day: 12 } })]) assert.doesNotMatch(JSON.stringify([L.leagueEvent(s), L.leagueWords(s), L.leagueDirective(s)]), /undefined|NaN|\{\w+(:|\})/);
});

test('a league goes to a fight as one, and brings more than its parts', () => {
  const s = owner();
  const { open } = s.story;
  H.revealSect(s, 'odok', 5); H.revealSect(s, 'yeok', 5);
  powersOf(open, O.powerIds(open));
  open.sects.clash = { now: { id: 'odok|yeok', day: D(s) }, last: 1, done: {} };
  const t = gather(s);
  const { ways } = t.story.open.event;
  const odds = how => Number(/→ (\d+)%/.exec(ways.find(w => w.how === how).note)[1]);
  assert.ok(odds('all') > odds('side'));
  const sent = send(s, 'all');
  const side = rule(sent).order.side;
  for (const id of ['magyo', 'light', 'hyeolgyo']) assert.equal(rule(sent, id).order.side, side);
  const plain = ['magyo', 'light', 'hyeolgyo'].reduce((sum, id) => sum + sent.story.open.powers.f[id].power * M.MUSTER.HELP, 0);
  assert.ok(M.helpFor(sent.story.open, 'clash', 'odok|yeok', side) > plain);
  Object.assign(sent.story.open.sects.clash, { now: null, done: { 'odok|yeok': { how: 'alone', won: side, lost: side === 'odok' ? 'yeok' : 'odok', day: D(sent) } } });
  const was = league(sent).harmony;
  const home = settle(sent);
  assert.equal(league(home.s).harmony, was + L.LEAGUE.HARMONY.won);
  assert.equal((home.text.match(/──/g) || []).length, 2);
  assert.ok(['magyo', 'light', 'hyeolgyo'].every(id => rule(home.s, id).order === null));
});

test('those who hate a fight mind it less among the others', () => {
  const s = owner(['magyo', 'bingung', 'light']);
  const { open } = s.story;
  const order = { kind: 'march', day: D(s), fight: 'clash', ref: 'odok|yeok', a: 'odok', b: 'yeok', how: 'side', side: 'odok', foe: 'yeok', won: 0, lost: 0 };
  const after = more => { const n = structuredClone(s); rule(n, 'bingung').order = { ...order, ...more }; n.story.open.sects.clash.done = { 'odok|yeok': { how: 'alone', won: 'odok', lost: 'yeok', day: D(s) } }; return rule(settle(n).s, 'bingung').loyal - rule(s, 'bingung').loyal; };
  assert.equal(after({}), M.MUSTER.LOYAL.hates);
  assert.equal(after({ all: ['magyo', 'bingung'], boost: 1.2 }), Math.round(M.MUSTER.LOYAL.hates * L.LEAGUE.HATES));
  assert.ok(open.sects.league);
});

test('harmony wears off, a quarrel is a sign, and a league left alone breaks', () => {
  const calm = pass(owner(), 4).s;
  const bad = pass(owner(['magyo', 'light', 'yeok']), 4).s;
  assert.ok(league(bad).harmony < league(calm).harmony && league(calm).harmony < 50);
  const { s, text } = pass(owner(['magyo', 'light', 'yeok'], { harmony: 26 }), 2);
  assert.match(text, /뒤집힌 의자/);
  assert.deepEqual([league(s).fight.a, league(s).fight.b].sort(), ['light', 'yeok']);
  assert.deepEqual(L.matesOf(s.story.open, 'magyo'), []);
  const end = pass(s, L.LEAGUE.STAY);
  assert.equal(league(end.s), null);
  assert.equal(rule(end.s).loyal, 60 + L.LEAGUE.LOYALTY.broken);
  assert.deepEqual(L.leagueChoices(end.s, { safe: true }), []);
});

test('a quarrel is heard out, or one side is taken', () => {
  const s = owner(['magyo', 'light', 'yeok'], { harmony: 20, fight: { a: 'light', b: 'yeok', day: 0 } });
  league(s).fight.day = D(s);
  const peace = say(s, 'peace');
  assert.equal(league(peace).fight, null);
  assert.equal(league(peace).harmony, 20 + L.LEAGUE.HARMONY.peace);
  const side = say(s, 'a');
  assert.ok(rule(side, 'light').loyal > rule(side, 'yeok').loyal);
  assert.equal(league(say(s, 'end')), null);
  assert.deepEqual(L.judgeLeague(L.leagueEvent(s), { way: null, path: 'human', success: false }).league, { how: 'wait' });
});

test('a feast costs what it says, and a newcomer is let in', () => {
  const s = owner();
  s.gold = 100000;
  const t = say(s, 'feast');
  assert.equal(league(t).harmony, 50 + L.LEAGUE.HARMONY.feast);
  assert.ok(100000 - t.gold >= L.LEAGUE.FEAST * 3 - 2000 && t.gold < 100000);
  const more = owner(['magyo', 'light', 'hyeolgyo']);
  league(more).ids = ['magyo', 'light'];
  assert.ok(league(say(more, 'add')).ids.includes('hyeolgyo'));
});

test('sworn enemies bear each other while there is harmony', () => {
  const at = harmony => { const s = owner(['light', 'yeok', 'magyo'], { harmony }); for (const id of ['light', 'yeok', 'magyo']) rule(s, id).day = D(s); s.story.open.hours += 24; R.settleRule(s, s, { verdict: { kind: 'open', act: { type: 'wait' }, fx: {} }, powerIds: O.powerIds }); return rule(s, 'light').loyal; };
  assert.equal(at(70) - at(30), -R.RULE.ENEMIES);
});

test('one that is lost leaves a chair empty, and one alone is no league', () => {
  const s = owner();
  rule(s, 'light').over = 'lost';
  const t = pass(s, 0);
  assert.deepEqual(league(t.s).ids, ['magyo', 'hyeolgyo']);
  rule(t.s, 'hyeolgyo').over = 'lost';
  assert.equal(league(pass(t.s, 0).s), null);
  assert.equal(L.leagueAfter(t.s.story.open), '');
  assert.match(L.leagueAfter(s.story.open), /탁자/);
  assert.match(openDirective(adventureWorld(WORLDS[0], s), s, { kind: 'open', act: { type: 'wait' }, fx: {} }, null), /연합/);
});

test('a trial is the same each time, and care keeps sworn enemies together', () => {
  const run = (table, trio = 'sworn') => leagueTrial({ number: 1, days: 20, table, trio });
  assert.deepEqual(run('care'), run('care'));
  assert.equal(run('apart').counts.together, 0);
  assert.ok(run('care').counts.together > 0 && run('care').still >= run('apart').still);
  assert.doesNotMatch(JSON.stringify(run('loose').log), /undefined|NaN/);
});
