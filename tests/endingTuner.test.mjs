import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { applyStoryTurn, createStoryState, judgeStoryTurn } from '../js/core/storyArc.js';
import { findRoute } from '../js/core/endingEngine.js';
import { tuneEnding } from '../js/core/endingTuner.js';

const world = URBAN_CHRONICLE;
const none = { path: null, success: null, minStability: null, maxStability: null, minBond: null, maxBond: null, fates: {} };
const edited = change => { const s = extractScenario(world); change?.(s); return s; };
const roll = ok => ({ outcome: ok ? 'success' : 'fail' });

/** Plays a route by the real rules and returns the ending it leads to. */
function follow(w, route) {
  const state = { story: createStoryState(), stats: {}, npcs: [] };
  for (const { a, s, c } of route.steps) {
    const choice = w.story.acts[a].scenes[s].choices[c];
    applyStoryTurn(state, w, judgeStoryTurn(w, state, choice.text, choice, roll(true)));
  }
  state.story.stability -= route.looks;
  const last = w.story.finale.choices.find(c => c.path === route.last.path);
  return judgeStoryTurn(w, state, last.text, last, roll(route.last.success)).endingKey;
}

test('Following a route really leads to that ending, for every built-in ending', () => {
  for (const key of Object.keys(world.story.endings)) {
    const route = findRoute(world, key);
    assert.equal(route.steps.length, 12, key);
    assert.equal(follow(world, route), key);
  }
});

test('Routes meet the conditions of added endings, also when stability has to drop', () => {
  const w = applyScenario(world, edited(s => {
    s.extraEndings = [
      { no: 1, title: 'a', text: 'a', when: { ...none, path: 'human', fates: { taekang: 'bad', mujin: 'good', liena: 'good', belok: 'middle', jeokgak: 'bad' } } },
      { no: 2, title: 'b', text: 'b', when: { ...none, path: 'watcher', maxStability: 10, minBond: 50 } },
      { no: 3, title: 'c', text: 'c', when: { ...none, path: 'human', fates: { taekang: 'bad', mujin: 'good', liena: 'good', belok: 'middle', jeokgak: 'bad' }, success: true } }
    ];
  }));
  assert.equal(follow(w, findRoute(w, 'extra-1')), 'extra-1');
  const low = findRoute(w, 'extra-2');
  assert.equal(follow(w, low), 'extra-2');
  assert.ok(low.looks > 0);
  assert.equal(findRoute(w, 'extra-3'), null); // Always hidden behind the first
});

test('The tuner brings the best ending closer to the goal with few changes, and its result can be published', () => {
  const steps = [];
  const result = tuneEnding(edited(), world, 'wayHome', 0.04, { runs: 600, onProgress: (done, total) => steps.push(done / total) });
  assert.ok(result.after > result.before && result.after < 0.09, `${result.before} -> ${result.after}`);
  assert.ok(result.changes.length >= 1 && result.changes.length <= 3, JSON.stringify(result.changes));
  assert.deepEqual(checkScenario(result.scenario, world).errors, []);
  assert.notDeepEqual(result.scenario.trueEnding, world.story.trueEnding);
  assert.ok(steps.every((x, i) => x <= 1 && x >= (steps[i - 1] || 0)) && steps.at(-1) === 1);
});

test('An ending that comes up too often is made rarer', () => {
  const result = tuneEnding(edited(), world, 'window', 0.07, { runs: 300 });
  assert.ok(result.after < result.before);
  assert.ok(result.changes.some(c => !('a' in c) && c.to > c.from));
});

test('Unknown endings are refused', () => {
  assert.throws(() => tuneEnding(edited(), world, 'nope', 0.1, { runs: 1 }));
});
