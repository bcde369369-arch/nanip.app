import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { createCampaignState, executeTurnCommit, openStoryScene } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import { rollAction, contestDirective } from '../js/core/contest.js';
import { pullReels } from '../js/core/fateReels.js';
import { buildStoryDirective } from '../js/core/storyArc.js';
import { stripGameNotes } from '../js/core/plainProse.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const at = scene => { const s = createCampaignState(world, '', cls, { ...cls.stats }); openStoryScene(s, world, scene); return s; };
const raw = { narrative: '문이 열린다 (D20=3).', hpDelta: -15, mpDelta: -5, xpGain: 20, goldDelta: 0, divergenceDelta: 5 };

test('Game notes in brackets leave the text, other brackets stay', () => {
  assert.equal(stripGameNotes('신체인 기동(AGI)의 한계는 분명했고, 어긋난 순간(D20=3), 손이 미끄러졌다.'), '신체인 기동의 한계는 분명했고, 어긋난 순간, 손이 미끄러졌다.');
  assert.equal(stripGameNotes('서아(스무 살)가 웃는다. [DC 11] 문이 닫힌다.'), '서아(스무 살)가 웃는다. 문이 닫힌다.');
});

test('In a story the AI cannot take health on a success', () => {
  const s = at(5);
  const c = s.choices.find(x => x.path === 'human');
  const roll = { ...rollAction(world, at(4), '본다', at(4).choices.find(x => x.path === 'human'), () => 0.99) };
  const outcome = validateAIOutcome(world, s, c.text, c, roll, raw);
  assert.equal(outcome.hpDelta, 0);
  assert.equal(outcome.narrative, '문이 열린다.');
});

test('A finishing move costs its price once', () => {
  const start = at(4);
  start.story.resolve = 100;
  const s = pullReels(start, 1, () => 0.6);
  assert.equal(s.story.charge.path, 'human');
  const c = s.choices.find(x => x.path === 'human');
  const roll = rollAction(world, s, c.text, c, () => 0.3);
  const next = executeTurnCommit(s, world, { turnId: 'p1', actionText: c.text, roll, outcome: validateAIOutcome(world, s, c.text, c, roll, raw), choiceMeta: c }).state;
  assert.equal(next.hp, s.hp - 15);
});

test('The AI is not given the numbers of a contest', () => {
  const s = at(2);
  const c = s.choices.find(x => x.path === 'demon');
  assert.doesNotMatch(contestDirective(rollAction(world, s, c.text, c, () => 0.3)), /\d/);
});

test('Step marks from the instructions leave the text', () => {
  assert.equal(stripGameNotes('금이 갔다. (1단계) 그가 웃었다. (4단계)'), '금이 갔다. 그가 웃었다.');
});

test('Only the people of the scene are there, and the AI is told so', () => {
  let s = at(9);
  const near = () => s.npcs.filter(n => n.locationId === s.locationId).map(n => n.id).sort();
  assert.deepEqual(near(), ['jeokgak', 'mujin']);
  for (let i = 0; i < 3 && s.story.scene === 9; i++) {
    const c = s.choices.find(x => x.path === 'human');
    const roll = rollAction(world, s, c.text, c, () => 0.99);
    s = executeTurnCommit(s, world, { turnId: `n${i}`, actionText: c.text, roll, outcome: validateAIOutcome(world, s, c.text, c, roll, raw), choiceMeta: c }).state;
  }
  assert.deepEqual(near(), ['seoa']);
  assert.ok(!s.log.some(l => /세계 동향/.test(l.text || '')));
  const c = s.choices.find(x => x.path === 'human');
  assert.match(buildStoryDirective(world, s, c.text, c, { outcome: 'success' }), /이 자리에 있는 인물: 주인공, 서아\./);
});
