import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/core/mysteries.js';

test('강신무권 starts as a scroll in a real city, with nobody holding it', () => {
  const s = M.ilinStart(5);
  assert.equal(s.holder, null);
  assert.equal(s.scroll, true);
  assert.ok(s.city);
});

test('only someone who has broken a thing without feeling can take it', () => {
  const s = M.ilinStart(5);
  assert.equal(M.claimIlin(s, { id: 'a', punched: false }).holder, null);
  assert.equal(M.claimIlin(s, { id: 'a', punched: true }).holder, 'a');
});

test('when the holder dies the art falls as a scroll again, one generation on', () => {
  const held = M.claimIlin(M.ilinStart(5), { id: 'a', punched: true });
  const fell = M.holderDies(5, held);
  assert.equal(fell.holder, null);
  assert.equal(fell.scroll, true);
  assert.equal(fell.gen, 2);
  assert.deepEqual(M.holderDies(5, fell), fell);
});
