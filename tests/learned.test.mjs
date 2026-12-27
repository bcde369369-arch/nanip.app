import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import { SPELLS, SPELL_GRADES, CIRCLES, GRADE_CIRCLES, circleOf } from '../js/core/spells.js';
import { spellSkill } from '../js/core/magic.js';
import * as L from '../js/core/learned.js';
import * as O from '../js/core/openWorld.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function withGift(kind) {
  for (let seed = 7919; ; seed += 7919) {
    const world = newOpenGame(WORLDS[0], rngOf(seed));
    const cls = world.origins[0].classes[0];
    const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rngOf(seed)), world);
    if (state.skills.find(s => s.gift)?.kind !== kind) continue;
    Object.assign(state.story.open, { spot: 'home', piece: null, event: null, quiet: 9, hours: 40 });
    O.refresh(state);
    return state;
  }
}
const use = state => {
  const world = adventureWorld(WORLDS[0], state);
  Object.assign(state, { mp: state.maxMp, hp: state.maxHp });
  if (state.powers.mana.max) state.powers.mana.now = state.powers.mana.max;
  Object.assign(state.story.open, { event: null, quiet: 9 });
  state.story.souls.now = null;
  const choice = { text: '힘을 펼친다', act: { type: 'free' }, tag: 'open', path: null, foe: null, duel: null, skillId: 'gift' };
  const roll = { outcome: 'success', d20: 15, total: 20, dc: 10, mod: 0, statKey: 'ARC' };
  return executeTurnCommit(state, world, { turnId: `l${state.turn}`, actionText: choice.text, roll, skillId: 'gift', choiceMeta: choice, outcome: generateOfflineOutcome(world, state, choice.text, choice, roll) }).state;
};

test('the 성 go from the first to the twelfth by uses, and every form counts', () => {
  assert.deepEqual([0, 2, 3, 71, 72, 500].map(uses => L.starOf({ uses }).n), [1, 1, 2, 11, 12, 12]);
  assert.equal(L.starOf({ uses: 9, formUses: [5, 3, 0, 0] }).n, 3);
  assert.equal(L.starOf({ uses: 500 }).more, 0);
});

test('the circles begin where the books of each grade can be read', () => {
  assert.equal(circleOf(0), 0);
  assert.equal(circleOf(50), 1);
  assert.equal(circleOf(999), 9);
  SPELL_GRADES.forEach((g, i) => assert.equal(circleOf(Math.max(1, g.need)), GRADE_CIRCLES[i]));
  assert.ok(CIRCLES.every((c, i) => !i || c > CIRCLES[i - 1]));
});

test('everything stands in its own group, and a servant only among the servants', () => {
  const state = withGift('martial');
  const art = HEART_ARTS[0];
  state.story.hearts = Object.assign(state.story.hearts || {}, { known: [art.id], main: art.id });
  state.skills.push(spellSkill(SPELLS.find(s => s.grade === 1)), { id: 'servant-1', servant: 1, soul: true, kind: 'magic', name: '벼락', uses: 0 }, { id: 'plain', name: '응급 처치' });
  state.powers.mana = { now: 75, max: 75 };
  state.story.souls.servants = [{ id: 2, name: '잠든 이', size: 'wisp', awake: false, skill: { name: '속삭임', desc: '' } }, { id: 1, name: '무당', size: 'grudge', awake: true }];
  const l = L.learnedStatus(state);
  assert.deepEqual([l.martial.length, l.magic.length, l.other.length, l.hearts.length, l.awake], [1, 1, 0, 1, 1]);
  assert.deepEqual(l.servants.map(s => [s.name, s.skill.name]), [['무당', '벼락'], ['잠든 이', '속삭임']]);
  assert.deepEqual([l.circle.n, l.circle.next, l.magic[0].circle], [3, 90, 3]);
  assert.match(L.learnedDirective(state), /1성.*3서클/);
  assert.equal(L.learnedStatus({ skills: [], story: {} }), null);
});

test('summoning is a way of its own, told by the size of 귀력', () => {
  const state = withGift('summon');
  assert.deepEqual([L.learnedStatus(state).summon.length, L.learnedStatus(state).other.length], [1, 0]);
  const at = max => { const s = structuredClone(state); s.powers.ghost = { now: 0, max }; return s; };
  assert.deepEqual([90, 100, 129, 130, 450, 900].map(max => L.soulsOf(at(max))), [0, 1, 1, 2, 7, 7]);
  assert.equal(L.groupOf({ kind: 'exorcism' }), 'summon');
  assert.equal(L.groupOf({ kind: 'psychic' }), 'other');
  assert.match(L.learnedDirective(at(170)), /소환술 3혼/);
  for (let n = 1; n < L.SOULS.length; n++) { const r = L.learnedRise(at(L.SOULS[n - 1]), at(L.SOULS[n])); assert.equal(r.deltas.length, 1); assert.doesNotMatch(r.text, /undefined/); }
});

test('a scene and a badge come in the turn something rises, and only then', () => {
  let state = withGift('martial');
  const told = [];
  for (let i = 0; i < 8; i++) {
    state = use(state);
    told.push(state.log.some(l => l.turn === state.turn && /── .* \d+성 ──/.test(l.text || '')));
  }
  assert.equal(L.starOf(state.skills.find(s => s.gift)).n, 3);
  assert.deepEqual(told.map((t, i) => t && i + 1).filter(Boolean).slice(0, 2), [3, 8]);
  const after = structuredClone(state);
  after.powers.mana = { now: 0, max: 300 };
  const rise = L.learnedRise(state, after);
  assert.match(rise.deltas[0].label, /9서클/);
  assert.match(rise.text, /아홉 번째/);
  assert.deepEqual(L.learnedRise(after, after), { deltas: [], text: '' });
});
