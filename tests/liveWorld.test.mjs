import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { startReal } from '../js/core/realClock.js';
import { FIGURES, figureStatus, frontOf, legendsOf, settleFigures } from '../js/core/warFigures.js';
import { LINES, beatsOf, gaugeAt, spanOf } from '../js/core/frontLine.js';

const rngOf = seed => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
function start(seed = 5) {
  const rng = rngOf(seed);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { piece: null, event: null, step: 5 });
  startReal(state.story.open, Date.UTC(2026, 11, 27, 3, 20));
  return state;
}
const pass = (state, days, step) => { const from = state.story.open.hours; for (let h = step; h <= days * 24; h += step) O.passHours(state, from + h); return state; };

test('the same names fall, however often somebody looks in', () => {
  const often = pass(start(), 40, 1).story.open.legends;
  const once = pass(start(), 40, 40 * 24).story.open.legends;
  assert.deepEqual(often, once);
  assert.ok(often.dead.length > 20);
});

test('every people always has its leaders, a fallen one is replaced and nobody hunts the dead', () => {
  const { open } = pass(start(8), 120, 24).story;
  const all = open.legends;
  const alive = Object.values(all.champs).flat();
  for (const list of Object.values(all.champs)) assert.equal(list.length, FIGURES.CHAMPIONS);
  assert.equal(new Set(alive.map(c => c.id)).size, alive.length);
  assert.ok(all.owed.length <= FIGURES.OWED && all.owed.every(o => alive.some(c => c.id === o.champ)));
  assert.ok(all.dead.length <= FIGURES.DEAD);
  assert.ok(all.dead.some(x => x.s === 'foe') && all.dead.some(x => x.s === 'man'));
  const status = figureStatus(open);
  assert.ok(status.champs[0].took >= status.champs.at(-1).took);
  // Nobody of the player's own, and no child, is ever on the list
  assert.ok(!all.dead.some(x => /수정|윤대성|어린|소년|소녀|학생/.test(x.n + x.r)));
  const names = Object.values(all.fronts).map(f => f.avenger?.name).filter(Boolean);
  assert.equal(new Set(names).size, names.length, 'an avenger is in one place at a time');
});

test('the fight that is told ends as the war ends it', () => {
  const state = pass(start(3), 20, 24);
  const { open } = state.story;
  const now = open.hours;
  const fights = Object.keys(open.war.cities).map(id => ({ id, front: O.frontNow(state, id, now) })).filter(x => x.front);
  assert.ok(fights.length > 2);
  const said = new Map(fights.map(({ id, front }) => [id, { isWon: front.lean > 0, to: front.to, end: gaugeAt(open.seed, id, open.war.cities[id], front.lean, front.to) }]));
  for (const { isWon, end } of said.values()) assert.ok(isWon ? end > 65 : end < 35, `${end}`);
  let right = 0;
  for (const [id, f] of said) {
    O.passHours(state, Math.max(open.hours, Math.floor(f.to) + 1));
    if ((open.war.cities[id].state === 'saved') === f.isWon) right += 1;
  }
  assert.ok(right >= said.size - 1, `${right} of ${said.size}`); // The steadiness of the world may still move one
});

test('the lines come minute by minute, are the same for whoever looks later, and are whole', () => {
  const state = pass(start(3), 20, 24);
  const now = state.story.open.hours + 0.5;
  const whole = O.liveFeed(state, now - 4, now);
  assert.ok(whole.length > 30, `${whole.length}`);
  assert.ok(whole.every((x, i) => x.at <= now && (!i || x.at >= whole[i - 1].at)));
  assert.ok(!whole.some(x => /[{}]|undefined/.test(x.t)));
  const id = whole.findLast(x => x.k === 'front').c;
  const { open } = state.story;
  const front = O.frontNow(state, id, now);
  const at = open.war.cities[id];
  const { from, to } = spanOf(at);
  const all = beatsOf(open.seed, id, at, front, front.lean, from, to);
  const parts = [from, from + 9.7, from + 20.2, to].flatMap((x, i, l) => (i ? beatsOf(open.seed, id, at, front, front.lean, l[i - 1], x) : []));
  assert.deepEqual(all, parts);
  assert.ok(all.every((x, i) => !i || x.t !== all[i - 1].t));
});

test('no list of lines is walked through with a step that skips most of it', () => {
  for (const list of Object.values(LINES)) assert.ok(list.length % 11, `${list.length}`);
});

test('a game from before the names goes on, and the player can be the one who fells a leader', () => {
  const state = pass(start(4), 12, 24);
  const { open } = state.story;
  delete open.legends;
  const id = Object.keys(open.war.cities).find(x => open.war.cities[x].state === 'siege');
  const before = structuredClone(open);
  assert.ok(frontOf(open, id).champ.name);
  assert.deepEqual(open, before, 'looking changes nothing');
  let fell = 0;
  for (let day = 100; day < 130; day++) {
    settleFigures(open, { kind: 'besieged', city: id, by: 'horn' }, { day, hour: 3, minute: 1 });
    fell += settleFigures(open, { kind: 'held', city: id, by: 'horn' }, { day: day + 3, hour: 3, minute: 1 }, '윤대성').filter(x => /윤대성의 손에/.test(x.t)).length;
  }
  assert.ok(fell > 10 && fell < 27, `${fell}`);
  assert.ok(legendsOf(open).dead.at(-1).w.startsWith('윤대성'));
});
