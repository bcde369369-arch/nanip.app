import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { applyStoryTurn, createStoryState, getStoryEpilogue } from '../js/core/storyArc.js';

const world = URBAN_CHRONICLE;
const finished = fates => ({ story: { ...createStoryState(), ending: 'window', fates: Object.fromEntries(Object.entries(fates).map(([npc, to]) => [npc, { to }])) } });
const errorsOf = change => { const s = extractScenario(world); change(s); return checkScenario(s, world).errors.map(e => e.at); };

test('A text about two characters appears only when both lives fit, after both have been told', () => {
  const both = finished({ mujin: 'good', liena: 'good' });
  const [link] = getStoryEpilogue(world, both).links;
  assert.deepEqual(link.who, ['mujin', 'liena']);
  assert.equal(getStoryEpilogue(world, finished({ mujin: 'good' })).links.length, 0);
  assert.equal(getStoryEpilogue(world, both).number, getStoryEpilogue({ ...world, story: { ...world.story, links: [] } }, both).number);

  const { sceneText } = applyStoryTurn(both, world, { kind: 'final', ending: world.story.endings.window, endingKey: 'window' });
  const at = text => sceneText.indexOf(text);
  assert.ok(at(world.story.fates.mujin.good) < at(world.story.fates.liena.good) && at(world.story.fates.liena.good) < at(link.text));
  assert.ok(at(link.text) < at(world.story.fates.dohyun.middle));
});

test('An unchanged life can be part of a link', () => {
  const texts = getStoryEpilogue(world, finished({ taekang: 'good' })).links.map(l => l.text);
  assert.ok(texts.some(t => t.includes('물그릇')));
});

test('Links and the needs of the best ending are checked, and older scenarios get the usual ones', () => {
  assert.deepEqual(errorsOf(s => { s.links[0].text = ''; }), ['links']);
  assert.deepEqual(errorsOf(s => { s.links[0].who[1] = { ...s.links[0].who[0], to: 'bad' }; }), ['links']);
  assert.deepEqual(errorsOf(s => { s.links[0].who[1].npc = 'seoa'; }), ['links']);
  assert.deepEqual(errorsOf(s => { s.trueEnding.bond = NaN; }), ['endings']);
  assert.deepEqual(errorsOf(s => { s.trueEnding.stability = 101; }), ['endings']);
  assert.deepEqual(errorsOf(s => { s.links = []; }), []);
  const old = extractScenario(world);
  delete old.links;
  delete old.trueEnding;
  const { scenario, errors } = checkScenario(old, world);
  assert.deepEqual([errors, scenario.links, scenario.trueEnding], [[], world.story.links, world.story.trueEnding]);
  assert.deepEqual(applyScenario(world, old).story.trueEnding, world.story.trueEnding);
});
