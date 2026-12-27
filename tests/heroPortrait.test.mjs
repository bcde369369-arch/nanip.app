import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PORTRAITS, portraitOf } from '../js/core/heroPortrait.js';

const state = (hp, marks = {}, called = null) => ({ hp, maxHp: 200, story: { open: { war: { marks: { savior: 0, conqueror: 0, watcher: 0, ...marks }, called } } } });
const idOf = (...given) => portraitOf(state(...given)).id;

test('the face follows the way he has gone once the world has a name for it', () => {
  assert.equal(idOf(200), 'calm');
  assert.equal(idOf(200, { savior: 4 }, 'savior'), 'calm');
  for (const way of ['savior', 'conqueror', 'watcher']) {
    assert.equal(idOf(200, { [way]: 5 }, way), way);
    assert.ok(portraitOf(state(200, { [way]: 5 }, way)).called);
  }
});

test('wounds are seen before anything else, measured by the full health', () => {
  assert.equal(idOf(101), 'calm');
  assert.equal(idOf(100), 'hurt');
  assert.equal(idOf(41), 'hurt');
  assert.equal(idOf(40), 'fading');
  assert.equal(idOf(0, { savior: 9 }, 'savior'), 'fading');
  assert.equal(portraitOf(state(90, { savior: 9 }, 'savior')).called, '막아선 사람');
});

test('there is no picture for other stories, old saves without a war still have one, and every file is there', () => {
  assert.equal(portraitOf({ hp: 10, story: {} }), null);
  assert.equal(portraitOf(null), null);
  assert.equal(portraitOf({ hp: 100, maxHp: 100, story: { open: {} } }).id, 'calm');
  for (const id of Object.keys(PORTRAITS)) assert.ok(existsSync(new URL(`../assets/hero/${id}.webp`, import.meta.url)), id);
});
