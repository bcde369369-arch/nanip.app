import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { buildStoryDirective } from '../js/core/storyArc.js';
import { weighAction } from '../js/core/contest.js';
import { drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import { strainOf } from '../js/core/heartRules.js';
import { reckon } from '../js/core/heartCalc.js';
import * as D from '../js/core/duel.js';
import * as F from '../js/core/forms.js';
import * as O from '../js/core/openWorld.js';
import * as P from '../js/core/pour.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'PWR', d20: 15, modifier: 0, total: 15, dc: 10 };
function game(now = 100) {
  let seed = 5;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot: 'dongseong', piece: null, event: null, quiet: 9, hours: 40 });
  Object.assign(state.skills.find(s => s.gift), { power: 'inner', kind: 'martial', name: '바람 검기', mpCost: 10, price: {}, when: 'known', uses: 0 });
  const art = HEART_ARTS.find(a => a.grade === 'mid');
  state.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, forms: 2, stages: { [art.id]: { n: 2, points: 0 } } };
  Object.assign(state, { mp: now, maxMp: 100 });
  O.refresh(state);
  return state;
}
const gift = s => s.skills.find(k => k.gift);
const meta = (s, more = {}) => ({ stat: 'PWR', dc: 13, tag: 'fight', skillId: gift(s).id, skillBonus: 3, mpCost: F.formCost(s, gift(s), F.formsOf(s).open[more.form || 0]), ...more });
const worldOf = s => adventureWorld(WORLDS[0], s);
const bonus = (s, more) => weighAction(worldOf(s), s, '힘을 쓴다', meta(s, more)).bonus;
const turn = (s, m, roll = WIN) => executeTurnCommit(s, worldOf(s), { turnId: `t${s.turn}`, actionText: '힘을 쓴다', roll, skillId: m.skillId, outcome: generateOfflineOutcome(worldOf(s), s, '힘을 쓴다', m, roll), choiceMeta: m }).state;
const said = s => s.log.filter(l => l.type === 'system').at(-1).deltas.map(d => d.label).join(' | ');

test('more power hits harder, but the price grows faster than the gain', () => {
  const s = game();
  const once = bonus(s);
  assert.equal(bonus(s, { load: 'twice' }), once + 2);
  assert.equal(bonus(s, { load: 'all' }), once + 5);
  assert.ok(P.LOADS.twice.times > 2);
  assert.deepEqual([24, 25, 49, 50, 80].map(now => P.pour(10, now, 'all').by), [0, 3, 3, 4, 5]);
  assert.ok(!P.pour(10, 24, 'all').canUse && !P.pour(10, 21, 'twice').canUse && P.pour(10, 22, 'twice').canUse);
});

test('more power also softens a failure, and a hollow form does not', () => {
  const s = game();
  assert.deepEqual([F.guarded(s, meta(s), -12), F.guarded(s, meta(s, { load: 'twice' }), -12), F.guarded(s, meta(s, { load: 'all' }), -12)], [-12, -6, -6]);
  assert.equal(F.guarded(game(1), meta(s), -12), -12);
});

test('the engine takes the price of what was poured, whatever the button said', () => {
  const s = game();
  const cost = F.formCost(s, gift(s));
  assert.ok(turn(s, meta(s, { load: 'twice', mpCost: 1 })).mp <= 100 - Math.round(cost * 2.2) + 12);
  const all = turn(s, meta(s, { load: 'all', mpCost: 1 }));
  assert.ok(all.mp <= 12, `${all.mp}`);
  assert.match(all.log.at(-2)?.text + all.log.map(l => l.text).join(), /남은 것을 바닥까지/);
});

test('with too little left a form is a shadow: weaker, empty afterwards, dangerous, and it teaches nothing', () => {
  const s = game();
  const cost = F.formCost(s, gift(s));
  const low = game(Math.ceil(cost / 2));
  const less = game(1);
  assert.equal(bonus(low), bonus(s) + P.HOLLOW.half);
  assert.equal(bonus(less), bonus(s) + P.HOLLOW.less);
  assert.equal(F.payOf(game(0), gift(s), null).canUse, false);
  assert.ok(strainOf(low, cost).chance > strainOf(game(cost), cost).chance);
  const after = turn(low, meta(low));
  assert.ok(!gift(after).formUses);
  assert.match(buildStoryDirective(worldOf(low), low, '힘을 쓴다', meta(low), WIN), /빈 껍데기/);
});

test('each form is practised by itself, and gets cheaper and stronger', () => {
  let s = game();
  const before = F.formCost(s, gift(s), F.formsOf(s).open[1]);
  for (let i = 0; i < 8; i++) { s = turn(s, meta(s, { form: 1 })); s.mp = 100; s.maxMp = 100; s.story.open.event = null; s.hp = s.maxHp; if (i === 2) assert.match(said(s), /익숙/); }
  assert.deepEqual([P.usesOf(gift(s), 0), P.usesOf(gift(s), 1)], [0, 8]);
  assert.equal(P.masteryOf(gift(s), 1).name, '능숙');
  assert.equal(P.masteryOf(gift(s), 0).name, '입문');
  assert.ok(F.formCost(s, gift(s), F.formsOf(s).open[1]) < before);
  assert.ok(F.pressOf(s, meta(s, { form: 1 })).some(p => p.label === '숙련' && p.by === 1));
});

test('uses from before forms were counted belong to the first form', () => {
  assert.equal(P.masteryOf({ uses: 9 }, 0).name, '능숙');
  assert.equal(P.masteryOf({ uses: 9 }, 2).name, '입문');
  const skill = { uses: 9 };
  P.practiseForm({ uses: 9 }, skill, 2);
  assert.deepEqual(skill.formUses, [9, 0, 1, 0]);
});

/** A duel against somebody with the ability in hand. */
function duelOf(now) {
  const s = game(now);
  const foe = worldOf(s).npcs.find(n => n.stats);
  return D.startDuel(worldOf(s), s, '맞선다', { tag: 'open', act: { type: 'fight', who: foe.id }, roll: true, stat: 'PWR', dc: 13, path: 'demon', foe: foe.id, duel: 'press' });
}

test('unfolded in a duel a form lasts as many exchanges as there is power for', () => {
  const cost = F.formCost(game(), gift(game()));
  let s = duelOf(cost * 2 + 1);
  const plain = D.stanceChance(worldOf(s), s, 'hold');
  s = D.setHold(s, 0);
  assert.equal(F.holdOf(s).left, 2);
  assert.ok(D.stanceChance(worldOf(s), s, 'hold') > plain);
  const first = D.playExchange(worldOf(s), s, 'hold', () => 0.5);
  assert.equal(first.state.mp, cost + 1);
  assert.equal(first.round.held.cost, cost);
  first.state.story.duel.rounds = [{ mine: 'hold', theirs: 'press', by: 4, d20: 1, total: 1, dc: 9, won: !first.round.won }];
  const second = D.playExchange(worldOf(s), first.state, 'hold', () => 0.5);
  assert.ok(second.round.held.isOut && !second.state.story.duel.hold && second.state.mp === 1);
  assert.equal(D.heldNow(second.state), null);
  assert.equal(D.setHold(second.state, 0), second.state);
});

test('a duel fought with it is told, counted once and not paid twice', () => {
  let s = D.setHold(duelOf(100), 0);
  const { actionText, meta: m } = s.story.duel;
  let roll = null;
  while (!roll) ({ state: s, roll } = D.playExchange(worldOf(s), s, 'hold', () => 0.5));
  assert.match(D.duelDirective(roll), /‘바람 검기’의 힘을 펼치고/);
  assert.match(D.duelLines(roll)[0], /공력 -/);
  const left = s.mp;
  const after = executeTurnCommit(s, worldOf(s), { turnId: 'd', actionText, roll, outcome: generateOfflineOutcome(worldOf(s), s, actionText, m, roll), choiceMeta: m }).state;
  assert.ok(after.mp >= left);
  assert.equal(P.usesOf(gift(after)), 1);
  assert.match(said(after), /대결에 쓴 공력 -/);
});

test('a fixed story keeps its one price and knows nothing of this', () => {
  const s = { mp: 5, maxMp: 100, skills: [{ id: 'gift', gift: true, uses: 30, mpCost: 10 }], story: { path: [] } };
  assert.equal(F.formCost(s, s.skills[0], null), 10);
  assert.deepEqual(F.pressOf(s, { skillId: 'gift', load: 'all' }), []);
  assert.equal(F.holdOf(s), null);
});

test('the calculator asks the same rules', () => {
  const art = HEART_ARTS.find(a => a.grade === 'mid');
  const at = more => reckon({ artId: art.id, n: 5, mp: 100, maxMp: 100, ...more });
  assert.equal(at({ load: 'twice' }).bonus, at().bonus + 2);
  assert.ok(at({ uses: 18 }).cost < at().cost && at({ uses: 18 }).bonus === at().bonus + 2);
  assert.ok(at({ mp: 2 }).isHollow && at({ mp: 2 }).canPay);
  assert.ok(!at({ mp: 0 }).canPay);
});

/** The same duel with all four forms open, against a foe of one shape. */
function openDuel(now, shape) {
  const s = duelOf(now);
  s.maxMp = 200;
  s.story.hearts = { ...(s.story.hearts || {}), forms: 4 };
  s.story.open.event = { type: 'creature', shape, foe: {}, ways: [] };
  return s;
}

test('any open form can be unfolded, and what stands in front decides how well', () => {
  const s = openDuel(200, 'big');
  const all = [0, 1, 2, 3].map(i => F.holdOf(s, i));
  assert.deepEqual(all.map(h => h.match?.id || null), ['bad', null, 'good', null]);
  assert.ok(all[2].by > all[0].by && all[2].cost < all[3].cost);
  assert.ok(all.every(h => h.by >= 1 && h.by <= 9));
  assert.equal(F.holdOf(s, 7), null);
  assert.equal(D.setHold(s, 7), s);
  const on = D.setHold(s, 2);
  assert.equal(D.heldNow(on).form.id, 'heavy');
  assert.equal(D.heldNow(D.setHold(on, null)), null);
  assert.equal(on.mp, s.mp, 'choosing costs nothing');
});

test('a duel saved before the forms could be chosen goes on with the first form', () => {
  const s = duelOf(100);
  s.story.duel.hold = true;
  assert.equal(D.heldNow(s).form.id, 'base');
  s.story.duel.hold = false;
  assert.equal(D.heldNow(s), null);
});

test('the form can change between exchanges, and each one used is practised once', () => {
  let s = D.setHold(openDuel(200, 'big'), 2);
  const start = s.mp;
  const first = D.playExchange(worldOf(s), s, 'hold', () => 0.5);
  assert.equal(first.round.held.form, 'heavy');
  s = first.state;
  s.story.duel.rounds[0].won = true;
  s = D.setHold(s, 1);
  s.story.charge = null;
  let last = { state: s, roll: null };
  while (!last.roll) last = D.playExchange(worldOf(s), last.state, 'hold', () => 0.5);
  assert.equal(last.roll.duel[1].held.form, 'guard');
  assert.equal(start - last.state.mp, last.roll.duel.reduce((sum, r) => sum + r.held.cost, 0));
  const words = D.duelDirective(last.roll);
  assert.ok(words.includes(last.roll.duel[0].held.name) && words.includes(last.roll.duel[1].held.name) && words.includes('무게가 큰 몸을'));
  const after = structuredClone(last.state);
  F.settleMastery(last.state, after, {}, last.roll.duel.map(r => r.held.index));
  assert.deepEqual([0, 1, 2, 3].map(i => P.usesOf(gift(after), i)), [0, 1, 1, 0]);
});

test('guarding in the last exchange halves the wound of a lost duel', () => {
  const roll = form => ({ duel: [{ held: { form: 'guard' } }, form ? { held: { form } } : {}] });
  assert.equal(F.guarded(game(), {}, -12, roll('guard')), -6);
  assert.equal(F.guarded(game(), {}, -12, roll('heavy')), -12);
  assert.equal(F.guarded(game(), {}, -12, roll(null)), -12);
});
