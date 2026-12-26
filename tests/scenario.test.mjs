import test from 'node:test';
import assert from 'node:assert/strict';
import { STAT_DEFS } from '../js/worlds.js';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { rollD20Check } from '../js/core/gameBrain.js';
import { SCENARIO_PATHS, SCENARIO_STATS, applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { STORY_PATHS, canReachTrueEnding, getScene, buildStoryDirective } from '../js/core/storyArc.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit, openStoryScene } from '../js/core/turnPipeline.js';
import { loadLiveScenario } from '../js/scenarioStore.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const edit = change => { const s = extractScenario(world); change(s); return s; };
const errorsOf = change => checkScenario(edit(change), world).errors;

test('The built-in story passes its own checks and survives a round trip unchanged', () => {
  const scenario = extractScenario(world);
  const result = checkScenario(JSON.parse(JSON.stringify(scenario)), world);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.scenario, scenario);
  const applied = applyScenario(world, scenario);
  assert.equal(applied.opening('도윤', cls), world.opening('도윤', cls));
  assert.ok(world.opening('$&', cls).includes('$&.'));
  assert.deepEqual(SCENARIO_PATHS, Object.keys(STORY_PATHS));
  assert.deepEqual(SCENARIO_STATS, STAT_DEFS.map(s => s.key));
});

test('Broken scenarios are refused and the message points at the place to fix', () => {
  const at = change => errorsOf(change).map(e => e.at);
  assert.deepEqual(at(s => { s.acts[1].scenes[2].text = '  '; }), ['scene:1:2']);
  assert.deepEqual(at(s => { s.acts[0].scenes[0].choices[1].path = s.acts[0].scenes[0].choices[0].path; }), ['scene:0:0']);
  assert.deepEqual(at(s => { s.acts[0].scenes[0].choices[0].dc = 99; }), ['scene:0:0']);
  assert.deepEqual(at(s => { s.acts[0].scenes[0].loc = 'moon'; }), ['scene:0:0']);
  assert.deepEqual(at(s => { delete s.finale.choices[0].text; }), ['finale']);
  assert.deepEqual(at(s => { s.endings.wayHome.text = ''; }), ['endings']);
  assert.ok(at(s => { s.acts[2].scenes = []; }).includes('act:2'));
  assert.ok(errorsOf(s => { for (const a of s.acts) for (const c of a.scenes) c.choices = c.choices.filter(x => x.path !== 'demon'); }).some(e => /악마 결말/.test(e.message)));
  for (const junk of [null, 5, [], { acts: [null], finale: null }]) assert.ok(checkScenario(junk, world).errors.length);
});

test('Unknown fields are dropped', () => {
  const { scenario } = checkScenario(edit(s => { s.evil = 1; s.acts[0].scenes[0].choices[0].skillBonus = 50; s.endings.extra = { title: 'x', text: 'y' }; }), world);
  assert.ok(!JSON.stringify(scenario).includes('evil') && !JSON.stringify(scenario).includes('skillBonus') && !scenario.endings.extra);
});

test('The best ending must be reachable', () => {
  assert.equal(canReachTrueEnding(world), true);
  const noHuman = edit(s => { for (const a of s.acts) for (const c of a.scenes) c.choices = c.choices.filter(x => x.path !== 'human'); });
  assert.equal(canReachTrueEnding(applyScenario(world, noHuman)), false);
});

test('A game in progress keeps its scenario; a new game gets the new one', () => {
  const v2 = applyScenario(world, edit(s => { s.acts.unshift({ title: '전야', goal: '딸과 저녁을 먹는다', scenes: [{ ...structuredClone(s.acts[0].scenes[0]), title: '식탁' }] }); }));
  const old = createCampaignState(world, '', cls, { ...cls.stats });
  assert.equal(old.scenario, undefined);
  const fresh = JSON.parse(JSON.stringify(createCampaignState(v2, '', cls, { ...cls.stats })));
  assert.match(fresh.log[1].text, /1막 · 전야 : 식탁/);
  const own = applyScenario(world, fresh.scenario);
  const choice = fresh.choices[0];
  const roll = rollD20Check(fresh.stats, choice.stat, choice.dc, () => 0.99);
  const next = executeTurnCommit(fresh, own, { turnId: 'a', actionText: choice.text, roll, outcome: generateOfflineOutcome(own, fresh, choice.text, choice, roll), choiceMeta: choice }).state;
  assert.equal(getScene(own, next.story).title, '빈 방');
});

test('A preview can open any scene, and the finale offers all four paths', () => {
  const state = createCampaignState(world, '', cls, { ...cls.stats });
  openStoryScene(state, world, 10);
  assert.equal(state.locationId, 'namsan');
  assert.ok(!buildStoryDirective(world, state, '', null, null).includes('서아를 아직'));
  openStoryScene(state, world, 12);
  assert.deepEqual(state.choices.map(c => c.path), ['angel', 'demon', 'human', 'watcher']);
});

const documentOf = (version, scenario) => ({
  fields: {
    version: { integerValue: String(version) }, note: { stringValue: '메모' },
    updatedAt: { timestampValue: '2026-12-25T06:00:00Z' }, scenarioJson: { stringValue: JSON.stringify(scenario) }
  }
});

test('Visitors get the published scenario, then the last one seen when offline, and never a broken one', async t => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  t.after(() => { delete globalThis.localStorage; });
  const offline = async () => { throw new Error('offline'); };
  assert.deepEqual(await loadLiveScenario(world, offline), { version: 0, scenario: null, isUnsure: true });

  const live = await loadLiveScenario(world, async () => documentOf(3, edit(s => { s.title = '셋째'; })));
  assert.deepEqual([live.version, live.note, live.scenario.title, live.publishedAt], [3, '메모', '셋째', Date.UTC(2026, 11, 25, 6)]);
  assert.equal((await loadLiveScenario(world, offline)).scenario.title, '셋째');
  assert.deepEqual(await loadLiveScenario(world, async () => documentOf(4, { title: '망가짐' })), { version: 4, scenario: null });

  // Taken down: the built-in story comes back, also for someone who saw the published one and is now offline
  assert.deepEqual(await loadLiveScenario(world, async () => documentOf(5, null)), { version: 5, scenario: null });
  assert.deepEqual(await loadLiveScenario(world, offline), { version: 0, scenario: null, isUnsure: true });

  assert.deepEqual(await loadLiveScenario(world, async () => null), { version: 0, scenario: null });
  assert.deepEqual(await loadLiveScenario(world, offline), { version: 0, scenario: null, isUnsure: true });
});

test('The delete rule shown in the editor is the one in the rules file and the guide', async () => {
  const { readFile } = await import('node:fs/promises');
  const { DELETE_RULE } = await import('../js/scenarioEditor.js');
  for (const file of ['firestore.rules', 'docs/SCENARIO_EDITOR.md']) {
    assert.ok((await readFile(new URL(`../${file}`, import.meta.url), 'utf8')).includes(DELETE_RULE), file);
  }
});
