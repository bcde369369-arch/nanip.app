import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/core/beastCycle.js';
import { CITIES } from '../js/core/earthAtlas.js';

test('the 108 beasts wake one game month apart, starting on day 1', () => {
  assert.equal(B.wakeDay(0), 1);
  for (let k = 1; k < B.BEASTS_TOTAL; k++) assert.equal(B.wakeDay(k) - B.wakeDay(k - 1), B.MONTH_DAYS);
  assert.ok(B.BEASTS.length <= B.BEASTS_TOTAL);
  assert.equal(new Set(B.BEASTS.map(b => b.id)).size, B.BEASTS.length);
});

test('a beast is sealed in a real atlas city, the same for the same world seed', () => {
  for (let k = 0; k < B.BEASTS_TOTAL; k++) {
    const city = B.sealCity(12345, k);
    assert.ok(CITIES.includes(city), `beast ${k}`);
    assert.equal(B.sealCity(12345, k).id, city.id);
  }
});

test('a beast beyond the written list does not wake yet', () => {
  assert.equal(B.wake(1, B.BEASTS.length), null);
});

test('growth stays within the level cap and a dead beast never comes back', () => {
  let beast = B.wake(7, 0);
  for (let day = 1; day <= 1000 && beast.alive; day++) {
    const r = B.beastDay(7, beast, day);
    assert.ok(r.beast.level <= B.MAX_LEVEL && r.beast.level >= beast.level);
    beast = r.beast;
  }
  if (!beast.alive) {
    const again = B.beastDay(7, beast, 2000);
    assert.equal(again.beast.alive, false);
    assert.deepEqual(again.news, []);
  }
});

test('the same seed and day always give the same news', () => {
  const a = B.beastDay(99, B.wake(99, 0), 5);
  const b = B.beastDay(99, B.wake(99, 0), 5);
  assert.deepEqual(a, b);
});

test('a strong hunter kills, a weak one only wounds', () => {
  const beast = { ...B.wake(3, 0), level: 4 };
  assert.equal(B.hunt(beast, 40).outcome, 'killed');
  const weak = B.hunt(beast, 10);
  assert.equal(weak.outcome, 'wounded');
  assert.equal(weak.beast.alive, true);
  assert.equal(weak.beast.wounds, 1);
  assert.equal(B.hunt({ ...beast, alive: false }, 99).outcome, 'gone');
});
