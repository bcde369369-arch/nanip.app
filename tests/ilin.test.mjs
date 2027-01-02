import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../js/core/ilin.js';
import { CITIES } from '../js/core/earthAtlas.js';

test('there are 108 일인전승 slots with unique ids, and 강신무권 is the first written one', () => {
  assert.equal(I.ILIN.length, I.ILIN_COUNT);
  assert.equal(new Set(I.ILIN.map(a => a.id)).size, I.ILIN_COUNT);
  assert.equal(I.ILIN[0].name, '강신무권');
  assert.equal(I.ILIN[0].written, true);
  assert.equal(I.ILIN.filter(a => a.written).length, 1);
});

test('강신무권 starts as a 비급 in a real city, with nobody holding it', () => {
  const s = I.startIlin(5, 1);
  assert.equal(s.holder, null);
  assert.equal(s.scroll, true);
  assert.ok(CITIES.some(c => c.id === s.city));
});

test('only someone who meets the terms can take it', () => {
  const s = I.startIlin(5, 1);
  assert.equal(I.claimIlin(s, { id: 'a', punched: false }).holder, null);
  assert.equal(I.claimIlin(s, { id: 'a', punched: true }).holder, 'a');
});

test('when the holder dies it falls again as a 비급, one generation on, and one holder at a time', () => {
  const held = I.claimIlin(I.startIlin(5, 1), { id: 'a', punched: true });
  assert.equal(I.claimIlin(held, { id: 'b', punched: true }).holder, 'a');
  const fell = I.holderDiesIlin(5, held);
  assert.equal(fell.holder, null);
  assert.equal(fell.scroll, true);
  assert.equal(fell.gen, 2);
  assert.deepEqual(I.holderDiesIlin(5, fell), fell);
});
