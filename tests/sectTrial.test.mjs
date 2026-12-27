import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/core/sectTrial.js';
import { SECTS, SECT_RULES } from '../js/core/hiddenSects.js';

const NUMBERS = [1, 2, 3, 4];
const sum = (list, of) => list.reduce((a, x) => a + of(x), 0);
const players = Object.fromEntries(Object.keys(T.PLAYERS).map(kind => [kind, NUMBERS.map(number => T.sectTrial({ number, kind }))]));
const ways = Object.fromEntries(Object.keys(T.CLASH_WAYS).map(way => [way, NUMBERS.map(number => T.clashTrial({ number, way }))]));

test('the same number gives the same trial', () => {
  assert.deepEqual(T.sectTrial({ number: 3, kind: 'mine' }), players.mine[2]);
  assert.deepEqual(T.clashTrial({ number: 3, way: 'side' }), ways.side[2]);
});

test('the chance goes with the target as on the dice', () => {
  assert.equal(T.chanceAt(60, SECT_RULES.WAY_DC), 0.6);
  assert.equal(T.chanceAt(60, SECT_RULES.WAY_DC + 4), 0.4);
  assert.equal(T.chanceAt(80, SECT_RULES.WAY_DC), 0.8);
  assert.ok(T.chanceAt(40, 30) > 0 && T.chanceAt(80, 1) < 1);
});

test('only the one who takes pays, and only the one who takes has an easier hand to rule', () => {
  assert.ok(sum(players.mine, t => t.counts.took) > 0);
  assert.ok(sum(players.mine, t => t.bond) < 0);
  for (const kind of ['broken', 'turned', 'left']) for (const t of players[kind]) { assert.equal(t.counts.took, 0); assert.equal(t.bond, 0); }
  assert.ok(sum(players.broken, t => t.stability) > sum(players.left, t => t.stability));
  for (const t of players.left) assert.equal(t.counts.back, 0);
  for (const t of Object.values(players).flat()) { assert.ok(t.firstDay >= SECT_RULES.FROM); assert.ok(t.counts.ended <= t.known); assert.doesNotMatch(JSON.stringify(t.log), /undefined|NaN/); }
});

test('the last room follows what was done before', () => {
  const [none, learnt, took, weak, truce] = T.coreTargets();
  const base = SECT_RULES.CORE_DC;
  assert.deepEqual([none.broken, none.mine, none.turned], [base, base, base]);
  assert.equal(learnt.broken, base - 2);
  assert.deepEqual([took.broken, took.mine], [base + 2, base - 2]);
  assert.equal(weak.mine, base - 2);
  assert.deepEqual([truce.broken, truce.turned], [base, base - 2]);
  for (const id of Object.keys(SECTS)) assert.equal(T.coreTargets(id).length, 7);
});

test('every clash that is met or missed is told, and each way brings its own', () => {
  for (const t of Object.values(ways).flat()) {
    assert.ok(t.counts.met + t.counts.missed <= t.counts.signs);
    assert.ok(t.counts.won <= t.counts.met);
    assert.doesNotMatch(JSON.stringify(t.log), /undefined|NaN/);
  }
  assert.ok(ways.away.every(t => t.counts.met === 0) && sum(ways.away, t => t.counts.missed) > 0);
  assert.ok(sum(ways.side, t => t.down) < 0);
  assert.ok(sum(ways.truce, t => t.up) > sum(ways.rescue, t => t.up));
  assert.ok(sum(ways.watch, t => t.stability) < 0 && sum(ways.rescue, t => t.stability) > 0);
});

test('a better hand gets more done', () => {
  const won = skill => sum(NUMBERS, number => T.clashTrial({ number, way: 'truce', skill }).counts.won / 1);
  assert.ok(won(80) >= won(40));
});

test('every sect can be found: none is always crowded out by the others', () => {
  const found = new Set();
  for (let number = 101; number <= 124 && found.size < Object.keys(SECTS).length; number++) for (const id of Object.keys(T.sectTrial({ number, kind: 'left' }).first)) found.add(id);
  assert.equal(found.size, Object.keys(SECTS).length);
});
