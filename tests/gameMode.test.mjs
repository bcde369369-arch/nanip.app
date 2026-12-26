import test from 'node:test';
import assert from 'node:assert/strict';
import { modeOf, outlineOf } from '../js/gameMode.js';
import { loadLiveScenario } from '../js/scenarioStore.js';
import { extractScenario } from '../js/core/scenario.js';
import { WORLDS } from '../js/worlds.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const world = WORLDS[0];
const scenario = extractScenario(world);
const document = (version, value) => ({ fields: { version: { integerValue: String(version) }, updatedAt: { timestampValue: '2026-12-26T00:00:00Z' }, scenarioJson: { stringValue: JSON.stringify(value) } } });

test('the mode is what the site has, and unknown when the site does not answer', async () => {
  assert.equal(modeOf(await loadLiveScenario(world, async () => null)), 'free');
  assert.equal(modeOf(await loadLiveScenario(world, async () => document(3, scenario))), 'fixed');
  const unsure = await loadLiveScenario(world, async () => { throw new Error('offline'); });
  assert.equal(modeOf(unsure), '');
  assert.equal(unsure.version, 3, 'visitors still get the last one seen');
  assert.equal(modeOf(await loadLiveScenario(world, async () => document(4, null))), 'free');
});

test('a scenario is told in a few words', () => {
  assert.match(outlineOf(scenario), /^\d+막 · 장면 \d+개$/);
});
