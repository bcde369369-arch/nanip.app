import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, getCity, getCountry } from '../js/core/earthAtlas.js';
import * as W from '../js/core/earthWar.js';

const HERE = CITIES[10].id;
const run = (seed, days, more = {}) => {
  const safe = more.safe || new Set([HERE]);
  const war = W.beginWar(seed, 2, safe);
  const log = [];
  for (let day = 3; day <= days; day++) log.push(W.warDay(war, seed, day, { here: HERE, safe, facing: null, holds: () => 0.4, ...more }));
  return { war, log };
};

test('the four peoples come through in four parts of the world, never in Korea or a city the story needs', () => {
  for (let seed = 1; seed < 40; seed++) {
    const war = W.beginWar(seed, 2, new Set([HERE]));
    const homes = Object.values(war.homes).map(getCity);
    assert.equal(new Set(homes.map(c => getCountry(c.country).part)).size, 4);
    assert.ok(homes.every(c => c.country !== 'KR' && c.id !== HERE && W.isHeld(war, c.id)));
  }
});

test('the same seed gives the same war, it grows, and the earth is never lost altogether', () => {
  assert.deepEqual(run(7, 30).war, run(7, 30).war);
  const held = days => W.warStatus(run(7, days).war).held.length;
  assert.ok(held(6) < held(15) && held(15) < held(40));
  const long = W.warStatus(run(7, 300, { holds: () => 0 }).war);
  assert.ok(long.held.length <= CITIES.length * 0.4 + 12);
});

test('it comes to the player, cities of the story never fall, and nobody settles a line the player stands on', () => {
  const { war, log } = run(3, 40, { holds: () => 0 });
  assert.ok(log.filter(n => n.near === HERE).length >= 3);
  assert.ok(!W.isHeld(war, HERE));
  const one = W.beginWar(3, 2, new Set());
  one.cities[HERE] = { by: 'horn', state: 'siege', day: 3 };
  W.warDay(one, 3, 9, { here: HERE, safe: new Set(), facing: HERE, holds: () => 0 });
  assert.ok(W.isBesieged(one, HERE));
  assert.ok(W.warDay(one, 3, 10, { here: HERE, safe: new Set(), facing: null, holds: () => 0 }).hereFell);
});

test('what the player does decides the name, and it can change', () => {
  const war = W.beginWar(1, 2, new Set());
  assert.equal(W.calledNow(war), null);
  assert.equal(W.markWay(war, 'watcher', 4), null);
  assert.equal(W.markWay(war, 'watcher', 1).way, 'watcher');
  assert.equal(W.markWay(war, 'savior', 7), null, 'a small lead is not enough');
  assert.equal(W.markWay(war, 'savior', 1).way, 'savior');
  assert.equal(W.markWay(war, 'savior', 6).level, 2);
  assert.equal(W.markWay(war, 'conqueror', 17).way, 'conqueror');
});

test('turning away counts once, and only a city saved by the player is remembered as theirs', () => {
  const war = W.beginWar(1, 2, new Set());
  war.cities[HERE] = { by: 'legion', state: 'siege', day: 4 };
  assert.ok(W.turnedAway(war, HERE));
  assert.ok(!W.turnedAway(war, HERE));
  W.endSiege(war, HERE, true, 5, false);
  assert.deepEqual(war.saved, []);
  war.cities[HERE] = { by: 'legion', state: 'siege', day: 9 };
  W.endSiege(war, HERE, true, 9);
  assert.deepEqual(war.saved, [HERE]);
});

test('every people can be met on all the ways: hold, conquer, talk or lead out, and walk away', () => {
  for (const race of W.RACE_IDS) {
    const ways = W.siegeWays(race);
    assert.deepEqual(ways.map(w => w.path), ['angel', 'demon', 'human', 'watcher']);
    assert.equal(Boolean(ways[2].flee), !W.RACES[race].talks);
    assert.ok(ways[3].leave && ways[3].easy);
    for (const w of [...ways, ...W.patrolWays(race)]) assert.ok(w.text && w.win && typeof w.lose === 'string');
  }
});
