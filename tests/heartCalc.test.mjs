import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit, settleGift } from '../js/core/turnPipeline.js';
import { weighAction } from '../js/core/contest.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { ART_GRADES, HEART_ARTS } from '../js/core/heartArts.js';
import { FORMS, formCost, formsOf } from '../js/core/forms.js';
import { limitOf, strainOf, vesselOf } from '../js/core/heartRules.js';
import { getSkillBonus } from '../js/core/skillBrain.js';
import * as O from '../js/core/openWorld.js';
import * as C from '../js/core/heartCalc.js';

const artOf = grade => C.typicalArt(grade);

test('the calculator says the same as a real game', () => {
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) {
    const meta = state.choices[0];
    const now = adventureWorld(WORLDS[0], state);
    const roll = meta.roll === false ? null : { outcome: 'success', outcomeLabel: '성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
    state = executeTurnCommit(state, now, { turnId: `t${state.turn}`, actionText: meta.text, roll, outcome: generateOfflineOutcome(now, state, meta.text, meta, roll), choiceMeta: meta }).state;
    while (bindingStatus(state)) state = autoMeeting(state, rng);
  }
  state.story.open.event = null;
  O.refresh(state);
  state.story.open.companions = [];
  const gift = state.skills.find(s => s.gift);
  Object.assign(gift, { when: 'known', mpCost: 12, uses: 0, power: 'inner' }); // Its moment does not count here, and the price is that of the middle rank
  for (const grade of Object.keys(ART_GRADES)) for (const form of FORMS.keys()) for (const over of [0.5, 1.3]) {
    const art = artOf(grade);
    const stored = Math.round((limitOf(art) || 60000) * over);
    const n = Math.min(4, art.stages);
    Object.assign(state, { mp: 20, maxMp: 100 });
    state.stats.VIT = 9;
    state.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [art.id]: { n, points: 0 } }, stored, forms: 4, beyond: art.id };
    const cost = formCost(state, gift, formsOf(state).open[form]);
    const real = weighAction(adventureWorld(WORLDS[0], state), state, '힘', { skillId: gift.id, stat: gift.stat, dc: 13, tag: 'fight', path: gift.path, skillBonus: getSkillBonus(gift), form });
    const rank = 'middle';
    const got = C.reckon({ artId: art.id, n, stored, vit: 9, form, rank, energy: gift.path, key: gift.stat, stat: state.stats[gift.stat], dc: 13, mp: 20, maxMp: 100 });
    assert.equal(got.bonus - got.parts.find(p => p.label === '이능력').by, real.bonus + Math.floor((state.stats[gift.stat] - 10) / 2) - getSkillBonus(gift), `${grade} ${form}`);
    assert.equal(got.cost, cost);
    assert.equal(got.strain, strainOf(state, cost)?.chance || 0);
    assert.equal(got.backlash, vesselOf(state).risk);
  }
});

test('whatever is typed, the answer makes sense', () => {
  for (const odd of [{}, { artId: 'nothing', n: 99, stored: -5 }, { artId: artOf('low').id, n: 99, stored: 1e9, vit: 'x', form: 77, rank: '?', mp: 900, maxMp: 1 }, { artId: artOf('sole').id, n: '12', stored: '5000000' }]) {
    const r = C.reckon(odd);
    assert.ok(r.chance >= 0.05 && r.chance <= 0.95 && r.cost >= 1 && r.uses >= 0);
    assert.ok([r.strain, r.backlash].every(p => p >= 0 && p <= 1));
    if (r.art) assert.ok(r.given.n <= r.art.stages);
  }
  assert.equal(C.reckon({ mp: 0 }).canPay, false);
  assert.ok(C.reckon({ mp: 1 }).canPay && C.reckon({ mp: 1 }).isHollow);
});

test('a deeper art wins with the same form, and a form not open yet is said to be so', () => {
  const low = artOf('low'), sole = artOf('sole');
  const a = C.reckon({ artId: low.id, n: low.stages, vit: 16 });
  const b = C.reckon({ artId: sole.id, n: sole.stages, vit: 16 });
  assert.ok(b.chance > a.chance && b.cost < a.cost);
  assert.equal(C.reckon({ artId: low.id, n: 5, form: 3 }).isOpen, false);
  assert.equal(C.reckon({ artId: sole.id, n: 7, form: 3 }).isOpen, true);
});

test('the tables come from the rules', () => {
  const grades = C.gradeTable();
  assert.equal(grades.length, 6);
  assert.deepEqual(grades[1].limit, [2000, 2000]);
  assert.deepEqual(grades.map(g => g.strength[1]), [-1, 1, 2, 3, 4, 5], 'every grade is stronger than the one before');
  assert.equal(grades[5].limit, null);
  assert.ok(grades[0].strain > grades[1].strain && grades[1].strain > grades[5].strain);
  assert.equal(grades[5].stages, HEART_ARTS.find(a => a.grade === 'sole').stages);
  const over = C.overTable();
  assert.deepEqual(over.map(o => o.severity), ['hurt', 'hurt', 'burst', 'burst', 'fall', 'fall']);
  assert.ok(over.every((o, i) => !i || o.risk >= over[i - 1].risk));
});
