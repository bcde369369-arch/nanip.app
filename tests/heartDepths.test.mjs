import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { isTurningPoint } from '../js/core/storyArc.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import { pressOf, strengthOf } from '../js/core/forms.js';
import { isThin } from '../js/core/matchup.js';
import { reckon } from '../js/core/heartCalc.js';
import * as D from '../js/core/heartDepths.js';
import * as O from '../js/core/openWorld.js';
import * as H from '../js/core/heartRules.js';

const base = WORLDS[0];
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const told = state => state.log.slice(-6).filter(l => l.type === 'narrator').map(l => l.text).join('\n');
const artOf = grade => HEART_ARTS.find(a => a.grade === grade && a.fill === '말없이 앉아 숨을 고를 때 찬다') || HEART_ARTS.find(a => a.grade === grade);

function turn(state, meta, roll = WIN) {
  const world = adventureWorld(base, state);
  const r = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: r, outcome: generateOfflineOutcome(world, state, meta.text, meta, r), choiceMeta: meta }).state;
}
const start = (() => {
  const rng = rngOf(7);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  return state;
})();
/** A game with this art learned to the end and filled to a part of its limit. */
function filled(grade, part = 1, more = {}) {
  const state = structuredClone(start);
  const art = grade && artOf(grade);
  state.story.hearts = art ? { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [art.id]: { n: art.stages, points: 0 } }, stored: (H.limitOf(art) || 60000) * part, ...more }
    : { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [], tries: 0, ...more };
  Object.assign(state, { mp: 100, maxMp: 200, hp: state.maxHp });
  state.stats.VIT = 20;
  state.story.open.event = null;
  return { state, art };
}
const gift = (state, rank) => Object.assign(state.skills.find(s => s.gift), { power: 'inner', kind: 'martial', rank, price: {}, mpCost: 10 });
const use = (state, rank) => { const skill = gift(state, rank); const meta = { text: '힘을 쓴다', stat: skill.stat, dc: 13, tag: 'fight', skillId: skill.id, skillBonus: 3, mpCost: 10 }; return turn(state, { ...O.readAct(state, meta.text, meta), text: meta.text }, LOSS); };

test('only a full art of the upper grades, learned to the end, can change', () => {
  for (const [grade, can] of [['low', false], ['mid', false], ['high', true], ['peak', true], ['sole', false]]) assert.equal(!H.changeChoice(filled(grade).state).blocked, can, grade);
  assert.match(H.changeChoice(filled('high', 0.9).state).blocked, /가득/);
  const { state, art } = filled('high');
  state.story.hearts.stages[art.id].n = 5;
  assert.match(H.changeChoice(state).blocked, /익혀야/);
  assert.ok(H.changeChoice(start).blocked);
});

test('a change is a great moment, doubles the room, and takes the way the player has walked', () => {
  for (const [path, check] of [['angel', s => D.changeSum(s, H.mainArt(s)).fill === 20], ['demon', s => pressOf(s, { skillId: gift(s, 'low').id }).some(r => r.label === '변성' && r.by === 1)], ['watcher', s => H.savingNow(s, H.mainArt(s)) === H.savingOf(H.mainArt(s)) + 4]]) {
    const { state, art } = filled('high');
    state.story.paths = { angel: 1, demon: 1, watcher: 1, human: 9, [path]: 5 };
    const choice = H.changeChoice(state);
    assert.ok(isTurningPoint(adventureWorld(base, state), state, choice));
    const next = turn(state, choice);
    assert.equal(H.vesselOf(next).limit, H.limitOf(art) * 2);
    assert.equal(H.vesselOf(next).stored, H.limitOf(art));
    assert.ok(check(next), path);
    assert.match(said(next), /1번째 변성/);
    assert.ok(H.changeChoice(next).blocked, 'it has to be filled again');
    assert.match(H.heartDirective(next), new RegExp(D.CHANGES[path].name));
  }
});

test('a failed change hurts and spills a little, and every change is harder', () => {
  const { state, art } = filled('peak');
  const next = turn(state, H.changeChoice(state), LOSS);
  assert.ok(next.hp < state.hp && next.hp > 0);
  assert.equal(H.vesselOf(next).stored, 57000);
  assert.equal(D.changesOf(next, art).length, 0);
  const dcs = [0, 1, 2, 3, 9].map(n => D.changeDc({ story: { hearts: { changes: { [art.id]: Array(n).fill('angel') } } } }, art));
  assert.deepEqual(dcs, [15, 17, 19, 21, 21]);
  const many = { story: { hearts: { changes: { [art.id]: Array(6).fill('demon') } } } };
  assert.equal(D.changeSum(many, art).by, 2, 'the strength does not grow without end');
  assert.equal(H.limitIn(many, art), 60000 * 64, 'the room does');
});

test('changing to another art and back keeps what it became', () => {
  const { state, art } = filled('high', 1);
  const other = artOf('low');
  state.story.hearts.known.push(other.id);
  state.story.hearts.changes = { [art.id]: ['angel'] };
  const back = H.changeArt(H.changeArt(state, other.id), art.id);
  assert.equal(H.vesselOf(back).limit, 60000);
});

test('the lowest art stands still in a fight, the others give a little back', () => {
  for (const [grade, by] of [['low', 0], ['mid', 3], ['peak', 5]]) {
    const { state } = filled(grade, 0.1);
    state.story.open.event = { type: 'creature', title: '종이 이빨', text: '', foe: { id: 'event-foe', name: '종이 이빨', stats: { PWR: 10 } }, habit: 'press', ways: [{ path: 'demon', stat: 'PWR', dc: 13, text: '부순다.', win: '이겼다.', lose: '졌다.' }] };
    const next = turn(state, { text: '부순다.', tag: 'open', act: { type: 'event', way: 0 }, roll: true, path: 'demon', stat: 'PWR', dc: 13, foe: null, duel: null }, LOSS);
    assert.equal(/싸우는 동안에도/.test(said(next)), by > 0, grade);
    if (by) assert.match(said(next), new RegExp(`공력 \\+${by} · 싸우는`));
  }
});

test('from the upper grade on 공력 becomes another power that is open', () => {
  const { state } = filled('high');
  state.powers = { ghost: { now: 40, max: 100 }, mana: { now: 0, max: 0 } };
  const next = H.turnPower(state, 'ghost');
  assert.deepEqual([next.mp, next.powers.ghost.now], [80, 50]);
  assert.equal(H.turnPower(state, 'mana'), state);
  assert.equal(H.turnPower(filled('mid').state, 'ghost').mp, 100);
  state.mp = 19;
  assert.equal(H.turnPower(state, 'ghost'), state);
});

test('what has no body is out of reach until the art is deep enough', () => {
  const thin = { type: 'creature', thin: true, title: '우산을 쓴 이', text: '', foe: { stats: {} } };
  assert.ok(isThin(thin) && isThin({ type: 'creature', title: '우물의 원혼', text: '', foe: {} }));
  assert.ok(!isThin({ type: 'creature', title: '종이 이빨', text: '', foe: {} }) && !isThin(null) && !isThin({ type: 'reunion', thin: true, foe: null }));
  for (const [grade, by] of [['high', -2], ['peak', 1]]) {
    const { state } = filled(grade);
    const skill = gift(state, 'low');
    const before = strengthOf(state, skill);
    state.story.open.event = thin;
    assert.equal(strengthOf(state, skill) - before, by);
    assert.equal(strengthOf(state, { ...skill, power: 'mana' }), 0);
  }
});

test('a technique too great for the art eats 귀력 first and the body only when none is left', () => {
  const { state } = filled(null);
  state.powers.ghost = { now: 100, max: 100 };
  const held = use(structuredClone(state), 'legend');
  assert.match(said(held), /경전이 잠식을 대신 받음 · 귀력 -16/);
  assert.equal(D.eatenOf(held), 0);
  assert.match(told(held), /칠혼기록경 앞에서 멈춘다/);
  state.powers.ghost.now = 0;
  const bare = use(structuredClone(state), 'legend');
  assert.equal(D.eatenOf(bare), 8);
  const peak = filled('peak').state;
  assert.doesNotMatch(said(use(peak, 'legend')), /잠식/, 'an art that is deep enough holds it');
  assert.doesNotMatch(said(use(structuredClone(state), 'low')), /잠식/, 'a small one eats nothing');
});

test('잠식 shows itself, weakens, and at the end takes the body but not the life', () => {
  const { state } = filled(null, 1, { eaten: 46 });
  state.powers.ghost.now = 0;
  const half = use(structuredClone(state), 'legend');
  assert.match(told(half), /── 잠식 ──[\s\S]*반 박자 늦게/);
  assert.ok(pressOf(half, { skillId: half.skills.find(s => s.gift).id }).some(r => r.label === '잠식' && r.by === -1));
  state.story.hearts.eaten = 97;
  const lost = use(structuredClone(state), 'legend');
  assert.match(said(lost), /몸을 빼앗겼다/);
  assert.equal(lost.hp, 1);
  assert.ok(!lost.isEnding);
  assert.equal(D.eatenOf(lost), 60);
});

test('sleep takes 잠식 away', () => {
  const { state } = filled('low', 0.1, { eaten: 30 });
  const next = turn(state, { text: '여관에서 잔다', tag: 'open', act: { type: 'rest' }, roll: false, path: null, foe: null, duel: null });
  assert.equal(D.eatenOf(next), /잠식/.test(said(next)) ? 20 : 30);
  assert.ok([20, 30].includes(D.eatenOf(next)));
});

test('the deepest backflow warns twice, and only the third time does it kill', () => {
  const outcomes = [0, 1, 2].map(warned => {
    for (let i = 0; i < 200; i++) {
      const { state, art } = filled('low', 1.5, { warned });
      Object.assign(state, { turn: 100 + i });
      state.story.hearts.beyond = art.id;
      assert.equal(H.vesselOf(state).isDeadly, warned === 2);
      const next = use(state, 'low');
      if (/역류/.test(said(next))) return next;
    }
    return null;
  });
  assert.deepEqual(outcomes.map(s => s.isEnding), [false, false, true]);
  assert.equal(outcomes[1].story.hearts.warned, 2);
  assert.match(told(outcomes[1]), /돌아가지 못한다/);
  assert.equal(outcomes[2].hp, 0);
  const shallow = filled('low', 1.3, { warned: 2 }).state;
  assert.equal(H.vesselOf(shallow).isDeadly, false, 'less far is never deadly');
});

test('the calculator knows of all three', () => {
  const art = artOf('high');
  const plain = reckon({ artId: art.id, n: art.stages, stored: 60000, vit: 20, rank: 'legend' });
  const changed = reckon({ artId: art.id, n: art.stages, stored: 60000, vit: 20, rank: 'legend', change: 'demon' });
  assert.deepEqual([plain.vessel.limit, changed.vessel.limit], [30000, 60000]);
  assert.ok(changed.parts.some(p => p.label === '변성') && plain.eat === 2);
  assert.equal(reckon({ artId: artOf('low').id, change: 'demon' }).given.change, '');
  assert.ok(reckon({ artId: art.id, foe: 'thin' }).parts.some(p => /형체/.test(p.label) && p.by === -2));
});
