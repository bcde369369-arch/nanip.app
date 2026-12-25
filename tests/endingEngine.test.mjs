import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { adviseScenario, findReachable, possibleCombinations, simulatePlays, suggestFates } from '../js/core/endingEngine.js';

const world = URBAN_CHRONICLE;
const edited = change => { const s = extractScenario(world); change(s); return s; };
const unlink = s => { for (const act of s.acts) for (const scene of act.scenes) for (const c of scene.choices) c.fate = null; };
/** Acts 1 to 3 shortened, so that walking every mix stays quick. */
const short = change => edited(s => { s.acts = [s.acts[0], s.acts[1]]; change?.(s); });

/** Plain enumeration of the same rules, to check the fast one against. */
async function countSlowly(w) {
  const { applyStoryTurn, cityState, createStoryState, getScene, judgeStoryTurn } = await import('../js/core/storyArc.js');
  const total = w.story.acts.flatMap(a => a.scenes).length;
  const roll = ok => ({ outcome: ok ? 'success' : 'fail' });
  const key = s => JSON.stringify([s.scene, s.tries, s.stability, s.bond, ['angel', 'demon', 'watcher'].map(p => Math.min(3, s.paths[p])), Object.keys(s.fates).sort().map(k => k + s.fates[k].to)]);
  const seen = new Set();
  const found = new Set();
  const todo = [createStoryState()];
  while (todo.length) {
    const story = todo.pop();
    if (seen.has(key(story))) continue;
    seen.add(key(story));
    const { choices, isFinale } = getScene(w, story);
    for (const choice of choices) for (const ok of [true, false]) {
      if (!isFinale) {
        const state = structuredClone({ story, stats: {}, npcs: [] });
        applyStoryTurn(state, w, judgeStoryTurn(w, { story }, choice.text, choice, roll(ok)));
        todo.push(state.story);
        continue;
      }
      for (let stability = story.stability; stability >= 0; stability--) {
        const verdict = judgeStoryTurn(w, { story: { ...story, stability } }, choice.text, choice, roll(ok));
        if (verdict.kind === 'final') found.add(JSON.stringify([verdict.endingKey, cityState(stability), Object.keys(story.fates).sort().map(k => k + story.fates[k].to)]));
      }
    }
  }
  assert.equal(total > 0, true);
  return found.size;
}

test('The fast count of combinations equals a plain walk through every game', async () => {
  const w = applyScenario(world, short(s => { s.acts[0].scenes.length = 2; s.acts[1].scenes.length = 2; }));
  const fast = findReachable(w);
  assert.equal(fast.exact, true);
  assert.equal(fast.combinations, await countSlowly(w));
});

test('The count stays right with added endings, including ones that ask for a low bond', async () => {
  const none = { path: null, success: null, minStability: null, maxStability: null, minBond: null, maxBond: null, fates: {} };
  const extra = (no, when) => ({ no, title: `추가 ${no}`, text: '글', when: { ...none, ...when } });
  for (const extraEndings of [
    [extra(1, { path: 'human', success: true, fates: { taekang: 'good' } }), extra(3, { minStability: 55, fates: { mujin: 'middle' } })],
    [extra(1, { maxBond: 30 }), extra(2, { maxBond: 45, minStability: 61, maxStability: 64 })]
  ]) {
    const { scenario, errors } = checkScenario(short(s => { s.acts[0].scenes.length = 2; s.acts[1].scenes.length = 2; s.extraEndings = extraEndings; }), world);
    assert.deepEqual(errors.filter(e => e.at !== 'intro'), []);
    const w = applyScenario(world, scenario);
    const fast = findReachable(w);
    assert.equal(fast.combinations, await countSlowly(w));
    assert.ok(extraEndings.every(e => fast.endings.includes(`extra-${e.no}`)));
  }
});

test('Endings that need a low bond or stability are counted in full', async () => {
  for (const trueEnding of [{ bond: 45, stability: 40 }, { bond: 41, stability: 62 }, { bond: 0, stability: 0 }]) {
    const w = applyScenario(world, short(s => { s.acts[0].scenes.length = 2; s.acts[1].scenes.length = 2; s.trueEnding = trueEnding; }));
    assert.equal(findReachable(w).combinations, await countSlowly(w), JSON.stringify(trueEnding));
  }
});

test('Every ending, fate and city state of the built-in story can be reached', () => {
  const reach = findReachable(world);
  assert.equal(reach.exact, true);
  assert.deepEqual([reach.endings.length, reach.fates.length, reach.cities.length], [9, 21, 3]);
  assert.ok(reach.combinations > 40000 && reach.combinations < possibleCombinations(world));
  assert.equal(possibleCombinations(world), 59049);
});

test('Unlinked choices get suggestions that fit the scene and are valid; finished links are left alone', () => {
  const bare = edited(unlink);
  const all = suggestFates(bare, world);
  for (const { a, s, c, npc, to } of all) {
    const scene = bare.acts[a].scenes[s];
    assert.ok(scene.npcs.includes(npc) && npc !== 'seoa');
    assert.ok((to === 'good' ? ['angel', 'human'] : ['demon', 'watcher']).includes(scene.choices[c].path));
    scene.choices[c].fate = { npc, to };
  }
  assert.deepEqual(checkScenario(bare, world).errors, []);
  assert.equal(new Set(all.map(x => `${x.npc}:${x.to}`)).size, 14);
  assert.deepEqual(suggestFates(bare, world), []);

  const own = edited(() => {});
  for (const { a, s, c } of suggestFates(own, world)) assert.equal(own.acts[a].scenes[s].choices[c].fate, null);
});

test('A new scene with a character is linked at once, preferring a character the choice names', () => {
  const s = edited(x => {
    const scene = structuredClone(x.acts[1].scenes[1]);
    scene.npcs = ['liena', 'mujin'];
    scene.choices.forEach(c => { c.fate = null; });
    scene.choices.find(c => c.path === 'angel').text = '백무진을 업고 달린다.';
    x.acts[1].scenes.push(scene);
  });
  const mine = suggestFates(s, world).filter(x => x.a === 1 && x.s === 3);
  assert.deepEqual(mine.map(x => x.to), ['good', 'bad']);
  assert.equal(mine[0].npc, 'mujin');
  assert.match(mine[0].reason, /이름/);
});

test('Virtual plays are repeatable and add up', () => {
  const plays = simulatePlays(world, 100);
  assert.deepEqual(simulatePlays(world, 100), plays);
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sum(plays.endings) + plays.died, 100);
  assert.equal(sum(plays.cities), plays.finished);
  assert.equal(sum(plays.fates), plays.finished * 7);
});

test('Advice points at what nobody can see, and changes with the scenario', () => {
  const s = short(x => {
    for (const act of x.acts) for (const scene of act.scenes) for (const c of scene.choices) if (c.fate?.npc === 'mujin') c.fate = null;
  });
  const w = applyScenario(world, s);
  const advice = adviseScenario(w, findReachable(w), simulatePlays(w, 100));
  assert.ok(advice.some(x => x.at === 'scene:1:0' && /백무진의 좋은 쪽 뒷이야기는 아무도/.test(x.message)));
  assert.ok(advice.some(x => /벨로크의 나쁜 쪽/.test(x.message)));
  assert.ok(!advice.some(x => /리에나의 .* 아무도/.test(x.message)));
});

test('A very long story gets a lower bound and never a false claim', () => {
  const w = applyScenario(world, short());
  const exact = findReachable(w);
  const rough = findReachable(w, { maxPositions: 50 });
  assert.equal(rough.exact, false);
  assert.ok(rough.combinations <= exact.combinations);
  const claims = adviseScenario(w, { ...rough, endings: [], fates: [] }, simulatePlays(w, 50)).filter(x => /아무도 볼 수 없/.test(x.message));
  assert.ok(claims.every(x => /선택지를 하나 연결/.test(x.message)));
});
