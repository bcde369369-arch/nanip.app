import test from 'node:test';
import assert from 'node:assert/strict';
import { preValidateAction } from '../js/core/turnPipeline.js';

test('a dead person cannot be spoken to, but a choice the game offers about them can be taken', () => {
  const state = { npcs: [{ name: '이강토', isAlive: false }] };
  assert.equal(preValidateAction(state, '이강토에게 말을 건다.').ok, false);
  assert.equal(preValidateAction(state, '이강토의 그림자가 나타난 곳으로 간다.', true).ok, true);
});
