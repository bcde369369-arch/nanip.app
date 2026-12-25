import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import { contestDirective, contestSummary, marginOf, oddsLabel, rollAction, successChance, weighAction } from '../js/core/contest.js';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const JEOKGAK = 2; // The first gate, where the beast stands in the way
const at = (scene, w = world) => { const s = createCampaignState(w, '', cls, { ...cls.stats }); openStoryScene(s, w, scene); return s; };
const pick = (state, path) => state.choices.find(c => c.path === path);
/** The same world with the beast's strength set so the two sides differ by `gap`. */
const withGap = gap => {
  const scenario = extractScenario(world);
  scenario.npcStats = { ...scenario.npcStats, jeokgak: { ...scenario.npcStats.jeokgak, PWR: 12 - gap } };
  scenario.acts[0].scenes[JEOKGAK].choices[0].dc = 13;
  return applyScenario(world, scenario);
};
const chanceAt = gap => {
  const w = withGap(gap);
  const s = at(JEOKGAK, w);
  s.stats.PWR = 12;
  return weighAction(w, s, '', pick(s, 'demon')).chance;
};

test('The chance follows the distance between the two abilities', () => {
  assert.deepEqual([8, 4, 0, -4, -8].map(chanceAt), [0.7, 0.6, 0.5, 0.4, 0.3]);
  assert.equal(successChance(50, 11), 0.95);
  assert.equal(successChance(-50, 11), 0.05);
});

test('The shown chance is exactly what the dice give', () => {
  for (const scene of [1, 2, 5, 9]) {
    const s = at(scene);
    for (const choice of s.choices) {
      let won = 0;
      for (let d = 0; d < 20; d++) if (rollAction(world, s, choice.text, choice, () => (d + 0.5) / 20).outcome.includes('success')) won++;
      assert.equal(won / 20, weighAction(world, s, choice.text, choice).chance, `${scene} ${choice.text}`);
    }
  }
});

test('Wounds, trust, a second try and the situation tip the scale, and each is named', () => {
  const s = at(1);
  const talk = pick(s, 'human');
  const base = weighAction(world, s, talk.text, talk);
  assert.equal(base.contest.name, '윤태강');
  assert.deepEqual(base.contest.reasons, [{ label: '유리한 상황', by: 2 }]);
  s.hp = 10;
  s.story.tries = 1;
  s.npcs.find(n => n.id === 'taekang').trust = 80;
  const now = weighAction(world, s, talk.text, talk);
  assert.deepEqual(now.contest.reasons.map(r => [r.label, r.by]), [['유리한 상황', 2], ['쌓인 신뢰', 2], ['부상', -2], ['두 번째 시도', 1]]);
  assert.equal(now.bonus, 3);
  assert.match(oddsLabel(world, s, talk.text, talk), /^윤태강 · 영향력 대 감각 · 성공 \d+%$/);
});

test('Without an opponent the fixed difficulty still decides', () => {
  const s = at(0);
  for (const choice of s.choices) {
    const w = weighAction(world, s, choice.text, choice);
    assert.equal(w.contest, null);
    assert.equal(w.dc, choice.dc);
  }
  const last = at(12);
  assert.ok(last.choices.every(c => !weighAction(world, last, c.text, c).contest));
});

test('Own words are against whoever is named, and skills against who the scene puts in the way', () => {
  const s = at(JEOKGAK);
  assert.equal(weighAction(world, s, '적각을 힘으로 제압한다', null).contest.name, '적각');
  assert.equal(weighAction(world, s, '주위를 살핀다', null).contest, null);
  assert.equal(weighAction(world, s, '세라엘을 공격한다', null).contest, null, 'not in this scene');
  const skill = { stat: 'PWR', dc: 13, tag: 'fight', skillId: 'forbidden-art', path: 'demon', skillBonus: 4 };
  const used = weighAction(world, s, '', skill);
  assert.equal(used.contest.name, '적각');
  assert.deepEqual(used.contest.reasons, [{ label: '기술', by: 4 }]);
});

test('A crushing defeat hurts more than a narrow one, whatever the AI says', () => {
  const s = at(JEOKGAK);
  s.stats.PWR = 10;
  const fight = pick(s, 'demon');
  const cost = die => {
    const roll = rollAction(world, s, fight.text, fight, () => (die - 0.5) / 20);
    const outcome = generateOfflineOutcome(world, s, fight.text, fight, roll);
    const ai = validateAIOutcome(world, s, fight.text, fight, roll, { narrative: '글', hpDelta: 5 });
    assert.equal(ai.hpDelta, outcome.hpDelta);
    return [marginOf(roll), outcome.hpDelta];
  };
  const dc = weighAction(world, s, fight.text, fight);
  const needed = dc.dc - dc.bonus;
  const [near, far] = [cost(needed - 1), cost(2)];
  assert.equal(near[0], 'narrow');
  assert.equal(far[0], 'crushed');
  assert.ok(far[1] < near[1] && near[1] < 0);
});

test('The record and the AI both learn how the contest went', () => {
  const s = at(JEOKGAK);
  const fight = pick(s, 'demon');
  const roll = rollAction(world, s, fight.text, fight, () => 0.1);
  assert.match(contestSummary(roll), /^나 무력 9 대 적각 무력 18 · 유리한 상황 \+2$/);
  assert.match(contestDirective(roll), /크게 밀렸다/);
  assert.equal(contestDirective(rollAction(world, at(0), '', at(0).choices[0], () => 0.5)), '');
  const { state } = executeTurnCommit(s, world, { turnId: 'c', actionText: fight.text, roll, outcome: generateOfflineOutcome(world, s, fight.text, fight, roll), choiceMeta: fight });
  assert.equal(state.log.find(l => l.type === 'dice').roll.contest.name, '적각');
});

test('A game begun before contests keeps its fixed difficulties', () => {
  const s = at(JEOKGAK);
  delete s.story.contests;
  const fight = pick(s, 'demon');
  assert.equal(weighAction(world, s, fight.text, fight).contest, null);
});

test('Scenarios carry opponents and abilities, check them, and older ones get the world\'s own', () => {
  const own = extractScenario(world);
  const checked = checkScenario(own, world);
  assert.deepEqual(checked.errors, []);
  assert.deepEqual(checked.scenario, own);

  const older = structuredClone(own);
  delete older.npcStats;
  for (const a of older.acts) for (const s of a.scenes) for (const c of s.choices) delete c.foe;
  older.acts[0].scenes[JEOKGAK].choices[0].dc = 18;
  const filled = applyScenario(world, older);
  assert.deepEqual([filled.story.acts[0].scenes[JEOKGAK].choices[0].foe, filled.story.acts[0].scenes[JEOKGAK].choices[0].dc], ['jeokgak', 11]);
  assert.equal(filled.npcs.find(n => n.id === 'jeokgak').stats.PWR, 18);
  older.acts[0].scenes[JEOKGAK].npcs = [];
  assert.equal(checkScenario(older, world).scenario.acts[0].scenes[JEOKGAK].choices[0].foe, null);

  const broken = structuredClone(own);
  broken.npcStats.serael.PWR = 99;
  broken.acts[0].scenes[0].choices[0].foe = 'serael';
  assert.deepEqual(checkScenario(broken, world).errors.map(e => e.at), ['scene:0:0', 'cast']);
});
