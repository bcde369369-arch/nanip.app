import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/core/legendWeapons.js';
import { CITIES } from '../js/core/earthAtlas.js';

test('108 legendary weapon slots with unique ids; 단심천혼 is the first written one', () => {
  assert.equal(W.WEAPONS.length, W.WEAPON_COUNT);
  assert.equal(new Set(W.WEAPONS.map(w => w.id)).size, W.WEAPON_COUNT);
  assert.equal(W.WEAPONS[0].name, '단심천혼');
  assert.equal(W.WEAPONS.filter(w => w.written).length, 1);
});

test('a weapon sleeps in a real city until a sincere heart wakes it', () => {
  const s = W.sleepWeapon(3, 1);
  assert.equal(s.awake, false);
  assert.ok(CITIES.some(c => c.id === s.city));
  assert.equal(W.awakenWeapon(s, { id: 'a', sincere: false }).awake, false);
  assert.equal(W.awakenWeapon(s, { id: 'a', sincere: true, copied: true }).awake, false);
  const woke = W.awakenWeapon(s, { id: 'a', sincere: true });
  assert.equal(woke.awake, true);
  assert.equal(woke.wielder, 'a');
});
