import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, STAT_DEFS } from '../js/worlds.js';
import { rollD20Check } from '../js/core/gameBrain.js';
import { SCENARIO_PATHS, SCENARIO_STATS, applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { STORY_PATHS, canReachTrueEnding, getScene, buildStoryDirective } from '../js/core/storyArc.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit, openStoryScene } from '../js/core/turnPipeline.js';
import { onRequestGet, onRequestPost } from '../functions/api/scenario.js';

const world = WORLDS[0];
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

function fakeKV() {
  const data = new Map();
  return {
    get: async (k) => (data.has(k) ? JSON.parse(data.get(k).value) : null),
    put: async (k, value, o = {}) => { data.set(k, { value, metadata: o.metadata }); },
    list: async ({ prefix }) => ({ keys: [...data].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata })) })
  };
}
const post = async (env, body) => {
  const res = await onRequestPost({ env, request: new Request('https://x/api/scenario', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }) });
  return { status: res.status, ...(await res.json()) };
};
const get = async env => (await onRequestGet({ env })).json();

test('Only the admin password can publish, and refused writes change nothing', async () => {
  const env = { ADMIN_PASSWORD: 'pw', SCENARIO_KV: fakeKV() };
  const scenario = extractScenario(world);
  assert.equal((await post(env, { action: 'publish', password: 'no', scenario })).status, 401);
  assert.equal((await post(env, { action: 'history' })).status, 401);
  assert.equal((await post(env, 'not json')).status, 400);
  assert.equal((await post(env, { action: 'publish', password: 'pw', scenario: {} })).status, 400);
  assert.equal((await post({ SCENARIO_KV: env.SCENARIO_KV }, { action: 'publish', password: '', scenario })).status, 503);
  assert.equal((await post({ ADMIN_PASSWORD: 'pw' }, { action: 'publish', password: 'pw', scenario })).connected, false);
  assert.deepEqual(await get(env), { ok: true, version: 0, connected: true });
  assert.deepEqual(await get({}), { ok: true, version: 0, connected: false });
});

test('Publishing makes versions, detects a newer one, and any version can be read back', async () => {
  const env = { ADMIN_PASSWORD: 'pw', SCENARIO_KV: fakeKV() };
  const publish = (title, baseVersion) => post(env, { action: 'publish', password: 'pw', baseVersion, note: title, scenario: edit(s => { s.title = title; }) });
  assert.equal((await publish('첫째', 0)).version, 1);
  assert.equal((await publish('둘째', 1)).version, 2);
  const late = await publish('늦음', 1);
  assert.deepEqual([late.status, late.version], [409, 2]);
  assert.equal((await get(env)).scenario.title, '둘째');
  assert.deepEqual((await post(env, { action: 'history', password: 'pw' })).versions.map(v => v.note), ['둘째', '첫째']);
  assert.equal((await post(env, { action: 'version', password: 'pw', version: 1 })).scenario.title, '첫째');
  assert.equal((await post(env, { action: 'version', password: 'pw', version: 9 })).status, 404);
  // KV may still return the previous live value right after publishing
  assert.equal((await publish('셋째', 5)).version, 6);
});
