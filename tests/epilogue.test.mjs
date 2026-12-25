import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { rollD20Check } from '../js/core/gameBrain.js';
import { addMissingFates, applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { getScene, getStoryEpilogue, getStoryStatus, supportingCast } from '../js/core/storyArc.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit } from '../js/core/turnPipeline.js';
import { collectEpilogue, loadCollection, renderCollection } from '../js/storyCollection.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
let turnNo = 0;
function act(state, choice, rng = 0.9, w = world) {
  state.hp = state.maxHp;
  const roll = rollD20Check(state.stats, choice.stat, choice.dc, () => rng);
  const outcome = generateOfflineOutcome(w, state, choice.text, choice, roll);
  return executeTurnCommit(state, w, { turnId: `e${++turnNo}`, actionText: choice.text, roll, outcome, choiceMeta: choice }).state;
}
const start = (w = world) => createCampaignState(w, '', cls, { ...cls.stats });
/** paths: scene index -> path; everything else follows `usual`. */
function play(paths, usual = 'human', finalPath = 'human', w = world) {
  let s = start(w);
  while (!getScene(w, s.story).isFinale) {
    const wanted = paths[s.story.scene] || usual;
    s = act(s, s.choices.find(c => c.path === wanted) || s.choices.find(c => c.path), 0.9, w);
  }
  return act(s, s.choices.find(c => c.path === finalPath), 0.9, w);
}
const fatesOf = (s, w = world) => Object.fromEntries(getStoryEpilogue(w, s).cast.map(c => [c.id, c.to]));

test('Every supporting character has three fates and choices that lead to both good and bad', () => {
  const choices = world.story.acts.flatMap(a => a.scenes.flatMap(s => s.choices));
  assert.equal(supportingCast(world).length, 7);
  for (const npc of supportingCast(world)) {
    for (const to of ['good', 'middle', 'bad']) assert.ok(world.story.fates[npc.id][to], npc.name);
    for (const to of ['good', 'bad']) assert.ok(choices.some(c => c.fate?.npc === npc.id && c.fate.to === to), `${npc.name} ${to}`);
  }
});

test('Only a choice that worked changes a fate, and the later choice replaces the earlier one', () => {
  const s = start();
  s.story.scene = 1;
  s.choices = world.story.acts[0].scenes[1].choices;
  const angel = s.choices.find(c => c.path === 'angel');
  assert.deepEqual(act(s, angel, 0.05).story.fates, {});
  const saved = act(s, angel);
  assert.equal(saved.story.fates.taekang.to, 'good');
  assert.deepEqual(getStoryStatus(world, saved).remembers, ['윤태강']);
  const left = act(saved, world.story.acts[0].scenes[2].choices.find(c => c.path === 'watcher'));
  assert.deepEqual(left.story.fates.taekang, { to: 'bad', scene: '첫 번째 문', choice: '괴수가 군중을 향한 틈에 몸을 숨기고 지나간다.' });
});

test('The ending combines the main ending, seven fates and the city, and names the choices behind it', () => {
  const ended = play({ 1: 'angel', 3: 'demon', 4: 'watcher', 7: 'angel' });
  const epilogue = getStoryEpilogue(world, ended);
  assert.equal(epilogue.title, ended.endingTitle);
  assert.deepEqual(fatesOf(ended), { taekang: 'good', mujin: 'bad', liena: 'bad', dohyun: 'good', serael: 'good', belok: 'good', jeokgak: 'middle' });
  assert.equal(epilogue.cast.find(c => c.id === 'mujin').cause.scene, '손끝의 바람');
  assert.equal(epilogue.cast.find(c => c.id === 'jeokgak').cause, null);
  const last = ended.log.at(-1).text;
  for (const c of epilogue.cast) assert.ok(last.includes(c.text), c.name);
  assert.ok(last.includes(epilogue.city.text));
  assert.deepEqual(getStoryEpilogue(world, JSON.parse(JSON.stringify(ended))), epilogue);
});

test('Each combination has its own number between 1 and 59,049', () => {
  const numbers = new Set();
  const cast = supportingCast(world);
  for (const ending of Object.keys(world.story.endings)) {
    for (let code = 0; code < 3 ** cast.length; code++) {
      const fates = {};
      cast.forEach((npc, i) => {
        const to = ['good', 'middle', 'bad'][Math.floor(code / 3 ** i) % 3];
        if (to !== 'middle') fates[npc.id] = { to, scene: 's', choice: 'c' };
      });
      for (const stability of [100, 50, 49, 25, 24, 0]) numbers.add(getStoryEpilogue(world, { story: { ending, fates, stability } }).number);
    }
  }
  assert.equal(numbers.size, 59049);
  assert.deepEqual([Math.min(...numbers), Math.max(...numbers)], [1, 59049]);
});

test('There is no epilogue while playing, after a death, or for games that ended before fates existed', () => {
  assert.equal(getStoryEpilogue(world, start()), null);
  assert.equal(getStoryEpilogue(world, { story: { scene: 12, stability: 50 } }), null);
  assert.equal(getStoryEpilogue(world, {}), null);
});

function olderScenario() {
  const s = extractScenario(world);
  delete s.fates;
  delete s.city;
  for (const a of s.acts) for (const c of a.scenes.flatMap(x => x.choices)) delete c.fate;
  return s;
}

test('Scenarios and running games from before this feature still play to a full ending', () => {
  const old = olderScenario();
  old.acts[0].scenes[1].choices.find(c => c.path === 'angel').text = '고쳐 쓴 선택지';
  const { scenario, errors } = checkScenario(old, world);
  assert.deepEqual(errors, []);
  assert.deepEqual(scenario.fates, world.story.fates);
  assert.deepEqual(scenario.acts[0].scenes[1].choices.find(c => c.path === 'angel').fate, { npc: 'taekang', to: 'good' });

  const w = applyScenario(world, old);
  let s = start(w);
  s.scenario = old;
  delete s.story.fates;
  while (!getScene(w, s.story).isFinale) s = act(s, s.choices.find(c => c.path === 'angel') || s.choices[0], 0.9, w);
  s = act(s, s.choices.find(c => c.path === 'human'), 0.9, w);
  assert.equal(fatesOf(s, w).taekang, 'good');

  let quiet = start();
  delete quiet.story.fates;
  quiet.story.scene = 12;
  quiet.choices = world.story.finale.choices.map(c => ({ ...c, tag: 'story_final' }));
  quiet = act(quiet, quiet.choices.find(c => c.path === 'watcher'));
  assert.ok(Object.values(fatesOf(quiet)).every(to => to === 'middle'));
});

test('The editor data is checked: fates need text, and only supporting characters can be chosen', () => {
  const at = change => { const s = extractScenario(world); change(s); return checkScenario(s, world).errors.map(e => e.at); };
  assert.deepEqual(at(s => { s.fates.liena.bad = ' '; }), ['fates']);
  assert.deepEqual(at(s => { s.city.good = ''; }), ['fates']);
  assert.deepEqual(at(s => { s.acts[0].scenes[0].choices[0].fate = { npc: 'seoa', to: 'good' }; }), ['scene:0:0']);
  assert.deepEqual(at(s => { s.acts[0].scenes[0].choices[0].fate = { npc: 'liena', to: 'best' }; }), ['scene:0:0']);
  assert.equal(addMissingFates(null, world), null);
});

test('The collection fills up without duplicates and hides what has not been seen', t => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  t.after(() => { delete globalThis.localStorage; });
  const first = getStoryEpilogue(world, play({}));
  collectEpilogue(world.id, first);
  collectEpilogue(world.id, first);
  collectEpilogue(world.id, getStoryEpilogue(world, play({ 4: 'angel' }, 'human', 'watcher')));
  const seen = loadCollection(world.id);
  assert.deepEqual([seen.endings.length, seen.numbers.length, seen.fates.length], [2, 2, 8]);
  const html = renderCollection(world, x => x);
  assert.ok(html.includes(world.story.endings.window.title) && html.includes(world.story.fates.liena.good));
  assert.ok(!html.includes(world.story.endings.contract.title) && !html.includes(world.story.fates.belok.bad));
});
