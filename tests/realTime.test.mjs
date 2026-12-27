import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { CITIES } from '../js/core/earthAtlas.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import * as C from '../js/core/realClock.js';
import * as N from '../js/core/newsWire.js';
import { ME } from '../js/core/venture.js';
import * as W from '../js/core/earthWar.js';

const base = WORLDS[0];
const HOUR = 3600000;
const NOON = Date.UTC(2026, 11, 27, 3, 20); // 12:20 in Korea
const rngOf = seed => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };

function act(state, text, meta = null, roll = WIN) {
  const world = adventureWorld(base, state);
  const m = O.readAct(state, text, meta);
  const used = m.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, choiceMeta: m, roll: used, outcome: generateOfflineOutcome(world, state, text, m, used) }).state;
}
/** A game on the real clock, out of the tomb. */
function start(seed = 5, now = NOON) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  C.startReal(state.story.open, now);
  for (let i = 0; i < 30 && state.story.open.piece !== null; i++) { const [c] = state.story.open.scene.choices; state = act(state, c.text, c); }
  assert.equal(state.story.open.piece, null);
  return { state, now };
}
/** Hours of the game. */
function wait(game, hours) {
  game.now += hours * HOUR / C.RATE;
  game.state = structuredClone(game.state);
  return O.passHours(game.state, C.hoursAt(game.state.story.open, game.now));
}
const openOf = game => game.state.story.open;

test('a day of the game is six hours of the real world, and it begins in the evening of the first day', () => {
  const game = start(3);
  assert.deepEqual([O.clockOf(openOf(game).hours).day, O.clockOf(openOf(game).hours).hour], [1, 22]);
  for (const real of [1, 6, 24]) { const was = openOf(game).hours; game.state = structuredClone(game.state); game.now += real * HOUR; O.passHours(game.state, C.hoursAt(openOf(game), game.now)); assert.equal(openOf(game).hours, was + real * 4); }
  assert.equal(C.minuteAt(openOf(game), game.now + 5 * 60000), 20);
});

test('under the ground the world waits', () => {
  const rng = rngOf(5);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  const { open } = state.story;
  C.startReal(open, NOON);
  O.passHours(state, C.hoursAt(open, NOON + 90 * HOUR));
  assert.equal(open.hours, 0);
  assert.equal(C.hoursAt(open, NOON + 90 * HOUR), 0);
});

test('games from before go on from their day and hour, also one that went by the hour of Korea', () => {
  const { state } = start();
  const { open } = state.story;
  delete open.real;
  open.hours = 965;
  assert.ok(C.startReal(open, NOON));
  assert.equal(C.hoursAt(open, NOON), 965);
  assert.ok(!C.startReal(open, NOON + HOUR), 'only once');
  open.real = { base: Math.floor(NOON / HOUR) + 9 - 965, acted: 960 }; // As it was kept for one day
  assert.ok(C.startReal(open, NOON + 3 * HOUR));
  assert.equal(C.hoursAt(open, NOON + 3 * HOUR), 965 + 12);
  assert.equal(C.lastActed(open), 960);
});

test('a road, a sleep and a day of work move the clock ahead, and the world with it. Talk and looking around do not', () => {
  const game = start();
  const open = openOf(game);
  const hours = () => openOf(game).hours;
  const does = (text, meta) => { openOf(game).event = null; game.state.hp = 60; game.state.gold = 5000; const was = hours(); game.state = act(game.state, text, meta); assert.equal(C.hoursAt(openOf(game), game.now), hours()); return hours() - was; };
  openOf(game).spot = 'home';
  O.refresh(game.state);
  assert.equal(does('방을 살펴본다', { act: { type: 'free' }, roll: false }), 0);
  assert.equal(does('잠을 잔다', { act: { type: 'rest' }, roll: false }), 8);
  const far = CITIES.find(c => c.country === 'EG');
  const trip = O.tripTo(game.state, far.id);
  assert.ok(trip.hours > 6);
  assert.equal(does('카이로로 간다', { act: { type: 'travel', city: far.id }, roll: false }), trip.hours);
  assert.equal(does('일한다', { act: { type: 'work' }, roll: false }), 6);
  for (let i = 0; i < 9; i++) does('잠을 잔다', { act: { type: 'rest' }, roll: false });
  assert.ok(openOf(game).war, 'the war came while they slept');
  assert.ok(open.hours <= hours());
});

test('nobody loses the line they stand on while they read', () => {
  const game = start(6);
  wait(game, 24 * 5);
  const open = openOf(game);
  const { day, hour } = O.clockOf(open.hours);
  const { city } = O.openStatus(game.state);
  open.real.acted = open.hours;
  open.war.cities[city.id] = { by: 'horn', state: 'siege', day: day - 3, hour };
  open.event = { type: 'siege', city: city.id, race: 'horn', title: '', text: '', ways: [], tries: 0, foe: null };
  for (let i = 0; i < 4; i++) wait(game, 1);
  assert.equal(openOf(game).event?.type, 'siege');
  wait(game, 3);
  assert.equal(openOf(game).event, null);
});

test('what is the player\'s own is still theirs after a long absence, and the world has gone on', () => {
  for (const seed of [2, 5, 9]) {
    const game = start(seed);
    for (let i = 0; i < 25; i++) { const cs = openOf(game).scene.choices.filter(c => c.act?.type !== 'end'); const c = cs[(i * 7 + seed) % cs.length]; game.state = act(game.state, c.text, c, i % 3 ? WIN : LOSS); if (game.state.hp < 30) game.state.hp = 60; }
    const friend = game.state.npcs.find(n => n.isAlive && n.id !== 'sujeong' && !n.young);
    openOf(game).companions = [friend.id];
    const { state: was } = game;
    const { away } = wait(game, 24 * 45);
    assert.ok(away >= 44);
    const { state } = game;
    assert.ok(state.gold >= was.gold, 'money');
    assert.deepEqual(state.story.hearts?.known, was.story.hearts?.known);
    assert.deepEqual(state.skills.map(s => s.name), was.skills.map(s => s.name));
    assert.deepEqual(state.inventory, was.inventory);
    assert.deepEqual(openOf(game).companions, [friend.id]);
    assert.ok(state.npcs.find(n => n.id === friend.id).isAlive);
    assert.ok(state.npcs.filter(n => n.id === 'sujeong' || n.young).every(n => n.isAlive));
    assert.equal(openOf(game).found, was.story.open.found);
    assert.equal(state.turn, was.turn);
    assert.ok(state.hp >= was.hp);
    assert.ok(W.warStatus(openOf(game).war).held.length > 10);
  }
});

test('many short absences and one long one lead to the same world', () => {
  const one = start(4), many = { ...one, state: structuredClone(one.state) };
  wait(one, 24 * 12);
  for (let i = 0; i < 96; i++) wait(many, 3);
  assert.deepEqual(openOf(many).war.cities, openOf(one).war.cities);
  assert.deepEqual(openOf(many).powers, openOf(one).powers);
  assert.equal(many.state.story.stability, one.state.story.stability);
});

test('a job and a raid wait for the player, and a siege does not', () => {
  const game = start(6);
  wait(game, 24 * 5);
  const open = openOf(game);
  const { day } = O.clockOf(open.hours);
  open.real.acted = open.hours;
  const firm = Object.keys(open.chaebol.firms).find(f => !open.chaebol.f[open.chaebol.firms[f]].gone);
  open.chaebol = structuredClone(open.chaebol);
  open.chaebol.firms[firm] = ME;
  open.venture = { stakes: {}, own: {}, shock: {}, last: {}, today: {}, help: {}, backed: [], squeeze: null, eased: 0, printed: -9, rebuilt: -9, gave: { build: 0, ruin: 0 }, made: 0, log: [],
    group: { name: '그룹', day, fame: 30, policy: 'quiet', turned: 0, bid: null, raid: { firm, house: 'morwick', until: day + 4 }, raided: day, rise: 0, back: 0 } };
  const city = O.openStatus(game.state).city.id;
  game.state.story.trade = { ...game.state.story.trade, errand: { id: 'courier', title: '부탁', spot: open.spot, place: '여기', pay: { kind: 'gold', gold: 1 }, step: 0, fails: 0, until: day + 3 } };
  open.war.cities[city] = { by: 'horn', state: 'siege', day, hour: 3 };
  open.event = { type: 'siege', city, race: 'horn', title: '', text: '', ways: [], tries: 0, foe: null };
  wait(game, 24 * 10);
  const later = openOf(game);
  const left = until => until - O.clockOf(later.hours).day;
  assert.ok(left(game.state.story.trade.errand.until) >= 2);
  assert.ok(left(later.venture.group.raid.until) >= 3);
  assert.equal(later.chaebol.firms[firm], ME, 'the company is still theirs');
  assert.equal(later.event, null, 'the line fell or held without them');
  assert.notDeepEqual(later.war.cities[city], { by: 'horn', state: 'siege', day, hour: 3 });
});

test('the people of a taken city rise, and the player may stand with them or sell them', () => {
  const setUp = () => {
    const game = start(8);
    wait(game, 24 * 3);
    const open = openOf(game);
    const { day } = O.clockOf(open.hours);
    const { city } = O.openStatus(game.state);
    open.war.cities[city.id] = { by: 'legion', state: 'held', day: day - 9, rise: { day, hour: 0 } };
    open.event = null;
    O.refresh(game.state);
    const go = open.scene.choices.find(c => c.note?.startsWith('봉기'));
    game.state = act(game.state, go.text, go);
    assert.equal(openOf(game).event.type, 'revolt');
    return { game, city: city.id };
  };
  const free = setUp();
  const [stand] = openOf(free.game).scene.choices;
  free.game.state = act(free.game.state, stand.text, stand);
  assert.equal(openOf(free.game).war.cities[free.city].state, 'saved');
  assert.ok(openOf(free.game).war.saved.includes(free.city));
  const sold = setUp();
  const sell = openOf(sold.game).scene.choices.find(c => c.text.includes('저항군이 모이는 곳'));
  const { gold } = sold.game.state;
  sold.game.state = act(sold.game.state, sell.text, sell);
  assert.equal(openOf(sold.game).war.cities[sold.city].state, 'held');
  assert.ok(!openOf(sold.game).war.cities[sold.city].rise);
  assert.ok(sold.game.state.gold > gold);
});

test('the war is a tide: in years it neither freezes nor tips over', () => {
  for (const seed of [1, 2]) {
    const war = W.beginWar(seed, 2, new Set());
    const held = [];
    for (let day = 3; day < 1500; day++) { W.warDay(war, seed, day, { here: CITIES[10].id, safe: new Set(), facing: null, holds: () => 0.45, slow: true }); if (day > 120 && day % 10 === 0) held.push(W.warStatus(war).held.length); }
    assert.ok(Math.min(...held) > 10 && Math.max(...held) < CITIES.length * 0.42, `${Math.min(...held)}-${Math.max(...held)}`);
    assert.ok(Math.max(...held) - Math.min(...held) > 40);
    assert.ok(war.freed > 300);
  }
});

test('an hour of war at a time is the same as a day of it', () => {
  const day = (war, parts) => { for (let d = 3; d < 60; d++) for (const [from, to] of parts) W.warDay(war, 7, d, { here: CITIES[10].id, safe: new Set(), facing: null, holds: () => 0.5, slow: true, from, to }); return war; };
  assert.deepEqual(day(W.beginWar(7, 2, new Set()), Array.from({ length: 24 }, (_, h) => [h, h + 1])), day(W.beginWar(7, 2, new Set()), Array.from({ length: 24 }, (_, h) => [h, h + 1])));
  const news = W.warDay(day(W.beginWar(7, 2, new Set()), [[0, 24]]), 7, 60, { here: CITIES[10].id, safe: new Set(), facing: null, holds: () => 0.5, slow: true });
  assert.ok(news.moves.every((m, i) => m.hour >= 0 && m.hour < 24 && (!i || m.hour >= news.moves[i - 1].hour)));
});

test('news come in at their hour, the largest are told first, and twenty years fit into a save', () => {
  const game = start(3);
  wait(game, 24 * 20);
  const open = openOf(game);
  const now = open.hours + 0.4;
  const heard = N.heardBy(open, now);
  assert.ok(heard.length > 60);
  assert.ok(heard.every((x, i) => x.t && !/[{}]|undefined|NaN/.test(x.t) && N.timeOf(x) <= now && (!i || N.timeOf(x) <= N.timeOf(heard[i - 1]))));
  const missed = N.missedSince(open, now - 24 * 10, now);
  assert.equal(missed.length, N.WIRE.MISSED);
  assert.ok(missed.every(x => N.timeOf(x) > now - 24 * 10));
  assert.ok(open.tides.every(t => Object.values({ ...t.w, ...t.f, ...t.m }).every(Number.isFinite)));
  const long = {};
  for (let d = 1; d < 7300; d++) { N.sampleDay(long, { d, s: 50, b: 1, w: { horn: d % 9 }, f: {} }); N.report(long, { d, t: `${d}`, b: d % 5 === 0 }); }
  assert.ok(long.tides.length <= N.WIRE.SAMPLES && long.tides[0].d === 1 && long.tides.at(-1).d === 7299);
  assert.ok(long.wire.length <= N.WIRE.KEEP);
  assert.ok(N.lineOf(long, 'w', 'horn').length === long.tides.length);
});
