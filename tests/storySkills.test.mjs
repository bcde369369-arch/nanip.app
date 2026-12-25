import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { rollD20Check } from '../js/core/gameBrain.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { buildStoryDirective } from '../js/core/storyArc.js';
import { STORY_SKILLS, getSkillBonus } from '../js/core/skillBrain.js';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const start = () => createCampaignState(world, '', cls, { ...cls.stats });
let no = 0;
function act(state, meta, { good = true, text = meta.text, at = world } = {}) {
  const roll = rollD20Check(state.stats, meta.stat, meta.dc, () => (good ? 0.99 : 0));
  const outcome = generateOfflineOutcome(at, state, text, meta, roll);
  return executeTurnCommit({ ...state, hp: 100 }, at, { turnId: `k${no++}`, actionText: text, roll, outcome, skillId: meta.skillId, choiceMeta: meta }).state;
}
const pick = (state, path, options) => act(state, state.choices.find(c => c.path === path), options);
const at = scene => { const s = start(); openStoryScene(s, world, scene); return s; };
const use = skill => ({ text: skill.name, stat: skill.stat, dc: skill.dc, tag: skill.tag, skillId: skill.id, mpCost: skill.mpCost });
const ids = state => state.skills.map(s => s.id);

test('Every past begins without a skill and the first act never teaches one', () => {
  for (const c of world.origins.flatMap(o => o.classes)) assert.deepEqual(createCampaignState(world, '', c, { ...c.stats }).skills, []);
  let s = start();
  for (let i = 0; i < 3; i++) {
    assert.ok(s.choices.every(c => !c.hint.includes('새 기술')));
    s = pick(s, 'human');
  }
  assert.equal(s.story.scene, 3);
  assert.deepEqual(s.skills, []);
  assert.match(buildStoryDirective(world, s, '본다', { tag: 'explore' }, null), /아직 아무 기술도 모르는/);
});

test('The awakening teaches the skill of the chosen path', () => {
  for (const [path, id] of [['human', 'breath'], ['demon', 'forbidden-art'], ['angel', 'guarding-fist']]) {
    const before = at(3);
    assert.match(before.choices.find(c => c.path === path).hint, /새 기술/);
    const after = pick(before, path);
    assert.deepEqual(ids(after), [id]);
    assert.match(after.log.at(-1).text, /새 기술/);
    assert.match(buildStoryDirective(world, after, '본다', { tag: 'explore' }, null), /주인공이 익힌 기술/);
  }
});

test('A failed awakening teaches a weaker skill only when the story moves on', () => {
  let s = pick(at(3), 'human', { good: false });
  assert.deepEqual(s.skills, []);
  s = pick(s, 'human', { good: false });
  assert.deepEqual(ids(s), ['breath']);
  assert.equal(getSkillBonus(s.skills[0]), 3);
});

test('An own way through the awakening still teaches something', () => {
  const s = act(at(3), { stat: 'SNS', dc: 12 }, { text: '벽에 기대어 앉는다' });
  assert.deepEqual(ids(s), ['breath']);
});

test('The deals of the third act give their own skills, and a repeated one grows', () => {
  const s = pick(at(6), 'angel');
  assert.ok(ids(s).includes('closing-light'));
  const t = pick(s, 'demon');
  assert.ok(ids(t).includes('shadow-step'));
  const refused = pick(pick(at(6), 'human'), 'human').skills.find(k => k.id === 'asking-back');
  assert.equal(refused.level, 2);
});

test('Using a skill counts for its path but never picks a choice or an ending', () => {
  const s = pick(at(3), 'human');
  const after = act(s, use(s.skills[0]));
  assert.equal(after.story.paths.human, s.story.paths.human + 1);
  assert.equal(after.story.scene, s.story.scene + 1);
  assert.deepEqual(after.story.fates, s.story.fates);
  assert.ok(after.log.some(l => l.deltas?.some(d => d.label.endsWith(' -13')))); // Levelling up may refill it afterwards
  assert.ok(after.log.some(l => l.text?.includes(STORY_SKILLS[0].win)));
  const last = at(12);
  assert.equal(act(last, use(last.skills[0])).isEnding, false);
});

test('A game begun before this keeps its old skills and gains none', () => {
  const old = at(3);
  delete old.story.learnsSkills;
  old.skills = [{ id: 'crisis-negotiation', name: '위기 협상술', stat: 'INF', mpCost: 13, bonus: 4, dc: 13, level: 1, uses: 0 }];
  assert.deepEqual(ids(pick(old, 'human')), ['crisis-negotiation']);
});

test('Scenarios remember their skills, and older ones get them back', () => {
  const own = extractScenario(world);
  const { scenario, errors } = checkScenario(own, world);
  assert.deepEqual(errors, []);
  assert.deepEqual(scenario.acts, own.acts);
  const older = structuredClone(own);
  for (const a of older.acts) for (const s of a.scenes) for (const c of s.choices) delete c.skill;
  older.acts[1].scenes[0].text = '고친 글';
  assert.equal(applyScenario(world, older).story.acts[1].scenes[0].choices[0].skill, 'breath');
  assert.equal(checkScenario(older, world).scenario.acts[2].scenes[1].choices[0].skill, 'shadow-step');
  const none = structuredClone(own);
  for (const a of none.acts) for (const s of a.scenes) for (const c of s.choices) c.skill = null;
  none.acts[0].scenes[0].choices[0].skill = 'made-up';
  assert.ok(checkScenario(none, world).scenario.acts.every(a => a.scenes.every(s => s.choices.every(c => c.skill === null))));
});
