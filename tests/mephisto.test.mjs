import test from 'node:test';
import assert from 'node:assert/strict';
import { CORNERS, SIDES, about, axesOf, restOf, times, turn } from '../js/core/boneDie.js';
import { FATES, fateOf } from '../js/core/mephisto.js';

const near = (a, b) => a.every((n, i) => Math.abs(n - b[i]) < 1e-9);

test('the die has twenty sides, each number once, and opposite sides make 21', () => {
  assert.equal(CORNERS.length, 12);
  assert.deepEqual(SIDES.map(s => s.number).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
  for (const side of SIDES) {
    const other = SIDES.find(o => near(o.normal, side.normal.map(n => -n)));
    assert.equal(side.number + other.number, 21);
  }
});

test('whatever number was rolled looks straight at the viewer, upright and not mirrored', () => {
  for (let n = 1; n <= 20; n++) {
    const side = SIDES.find(s => s.number === n), m = restOf(n), { up, right } = axesOf(side);
    assert.ok(near(turn(m, side.normal), [0, 0, 1]), `${n} faces the viewer`);
    assert.ok(near(turn(m, up), [0, 1, 0]) && near(turn(m, right), [1, 0, 0]), `${n} is upright`);
    assert.ok(near(times(about([1, 2, 3], 0), m).flat(), m.flat()), 'at the end of the roll nothing is turned any more');
  }
});

test('every number has its face and words, and a bad number does no harm', () => {
  const key = n => fateOf(n).key;
  assert.deepEqual([1, 2, 10, 11, 19, 20].map(key), ['one', 'low', 'low', 'high', 'high', 'top']);
  for (const f of FATES) for (let i = 0; i <= 10; i++) assert.ok(f.words.includes(fateOf(f.from, i / 10).says));
  assert.equal(fateOf(undefined).number, 1);
  assert.equal(fateOf(99).number, 20);
});
