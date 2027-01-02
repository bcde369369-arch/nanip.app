import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/core/mysteries.js';
import { CITIES } from '../js/core/earthAtlas.js';

test('there are 108 numbered mystery slots, each with a valid form and a unique id', () => {
  assert.equal(M.MYSTERIES.length, M.MYSTERY_COUNT);
  assert.equal(new Set(M.MYSTERIES.map(m => m.id)).size, M.MYSTERY_COUNT);
  for (const m of M.MYSTERIES) assert.ok(M.isForm(m.form), `slot ${m.no}`);
});

test('the first mystery is 천원귀결, a power; 칠혼기록경 is kept apart as one of them', () => {
  assert.equal(M.MYSTERIES[0].name, '천원귀결');
  assert.equal(M.MYSTERIES[0].form, 'power');
  assert.equal(M.RECORD.name, '칠혼기록경');
  assert.ok(M.catalogLines().some(line => line.includes('칠혼기록경')));
});

test('the scatter is the same for the same world, and every place is a real city', () => {
  const a = M.scatter(77);
  assert.deepEqual(a, M.scatter(77));
  assert.equal(a.length, M.MYSTERIES.filter(m => m.written).length);
  for (const p of a) {
    assert.ok(CITIES.some(c => c.id === p.city));
    assert.ok(['treasure', 'held'].includes(p.where));
  }
});

test('different worlds scatter the mysteries differently', () => {
  assert.notDeepEqual(M.scatter(1), M.scatter(2));
});
