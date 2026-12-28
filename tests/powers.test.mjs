import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { newAdventure, newOpenGame, adventureWorld } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, settleGift } from '../js/core/turnPipeline.js';
import { actOnSoul, bindingActions, awakeServants, bindingDirective, bindingStatus, callingOf, canCall, drainOf, drink, meetInScene, setAwake, settleCalling, settleFallen } from '../js/core/soulBinding.js';
import { depthBonus, formCost, formsOf, openForms, pressOf, strengthOf } from '../js/core/forms.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import * as P from '../js/core/powers.js';
import * as B from '../js/core/servantBody.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fresh = (seed, how = 'sip') => {
  const rng = rngOf(seed);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const first = createCampaignState(world, '', cls, { ...cls.stats });
  return { world, first, state: settleGift(drink(first, how, () => 0.3), world) };
};
/** One new game for each kind of first ability. */
const games = {};
for (let seed = 7919; Object.keys(games).length < 6; seed += 7919) { const g = fresh(seed); games[g.state.skills[0].kind] ??= g; }
const labels = s => s.log.flatMap(l => (l.deltas || []).map(d => d.label)).join(' | ');
const NEEDS = { martial: 'inner', body: 'inner', magic: 'mana', psychic: 'mana', summon: 'ghost', exorcism: 'ghost' };
const commit = ({ state, world }, meta, mpDelta) => executeTurnCommit(state, adventureWorld(WORLDS[0], state), {
  turnId: `t${state.turn}`, actionText: '힘을 쓴다.', skillId: meta.skillId, choiceMeta: meta, roll: null,
  outcome: { narrative: '', hpDelta: 0, mpDelta, goldDelta: 0, xpGain: 0, divergenceDelta: 0 } }).state;

test('a new game has 귀력 100 and nothing else', () => {
  const { first } = games.magic;
  assert.deepEqual(P.powerRows(first).map(r => [r.name, r.now, r.max]), [['귀력', 100, 100], ['공력', 0, 0], ['마력', 0, 0]]);
  assert.ok(P.powerRows(first)[1].note && !P.powerRows(first)[0].note);
});

test('the first ability opens the power it needs, and can be used at once', () => {
  for (const [kind, { state }] of Object.entries(games)) {
    const [gift] = state.skills;
    assert.equal(P.powerOf(gift), NEEDS[kind]);
    const opened = P.opened(state);
    assert.deepEqual(opened, NEEDS[kind] === 'ghost' ? ['ghost'] : P.POWER_IDS.filter(id => id === 'ghost' || id === NEEDS[kind]));
    if (NEEDS[kind] !== 'ghost') { assert.equal(P.amountOf(state, NEEDS[kind]).now, 50); assert.match(labels(state), new RegExp(`${P.powerName(gift)}이 열림 · 50`)); }
    assert.ok(P.canPay(state, gift, formCost(state, gift, null)));
    const others = ['공력', '마력', '귀력'].filter(n => n !== P.powerName(gift)).join('|');
    assert.doesNotMatch(gift.whenText + gift.priceText, new RegExp(others));
  }
});

test('using an ability takes from its own power only', () => {
  for (const [kind, game] of Object.entries(games)) {
    const [gift] = game.state.skills;
    gift.price = {};
    gift.rank = 'low'; // A greater one would also eat 귀력 (잠식)
    game.state.powers.ghost.now = 60;
    const next = commit(game, { skillId: gift.id, mpCost: 10, stat: gift.stat }, -10);
    for (const id of P.POWER_IDS) {
      const by = P.amountOf(next, id).now - P.amountOf(game.state, id).now;
      if (id === NEEDS[kind]) assert.ok(by >= -10 && by < 0, `${kind} ${id} ${by}`); else assert.ok(by >= 0, `${kind} ${id} ${by}`);
    }
  }
});

test('a heart art gives strength and savings to 공력 abilities only', () => {
  const art = HEART_ARTS.find(a => a.grade === 'high');
  for (const [kind, { state: s }] of Object.entries(games)) {
    const state = structuredClone(s);
    const [gift] = state.skills;
    const isInner = NEEDS[kind] === 'inner';
    assert.equal(pressOf(state, { skillId: gift.id }).some(r => r.label === '심법 없음'), isInner);
    state.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [art.id]: { n: art.stages, points: 0 } } };
    assert.ok(depthBonus(state) > 0);
    assert.equal(strengthOf(state, gift) > 0, isInner);
    assert.equal(formCost(state, { ...gift, mpCost: 20 }, null) < 20, isInner);
  }
});

test('forms of magic and spirits open with practice, without a heart art', () => {
  const state = structuredClone(games.magic.state);
  const [gift] = state.skills;
  state.story.hearts = { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [], tries: 0 };
  assert.equal(formsOf(state).next.more, 5);
  for (const [uses, count] of [[4, 1], [5, 2], [15, 3], [40, 4]]) {
    gift.uses = uses;
    openForms(state);
    assert.equal(formsOf(state).open.length, count);
  }
  assert.ok(formsOf(state).open.every(f => !f.isShallow) && !formsOf(state).next);
  const martial = structuredClone(games.martial.state);
  martial.story.hearts = structuredClone(state.story.hearts);
  martial.story.hearts.forms = 1;
  martial.skills[0].uses = 99;
  openForms(martial);
  assert.equal(formsOf(martial).open.length, 1);
});

test('souls are held with 귀력, and a servant is called with it whatever it can do', () => {
  const s = structuredClone(games.martial.state);
  s.story.open.event = null;
  meetInScene(s, { soul: true });
  assert.match(bindingActions(s).find(a => a.id === 'bind').hint, /귀력 -/);
  const bound = actOnSoul(s, 'bind', () => 0.99).state;
  assert.ok(bound.powers.ghost.now < s.powers.ghost.now && bound.mp === s.mp);
  const [servant] = bound.story.souls.servants;
  assert.ok(!servant.awake && !bound.skills.some(k => k.servant), 'waits in the book until it is called');
  const out = setAwake(bound, servant.id, true);
  const back = setAwake(setAwake(out, servant.id, false), servant.id, true);
  for (const state of [out, back]) assert.equal(P.powerOf(state.skills.find(k => k.servant)), 'ghost');
  s.powers.ghost.now = 50;
  assert.equal(actOnSoul(s, 'release').state.powers.ghost.now, 60);
  const size = bindingStatus(s).soul.size;
  if (bindingActions(s).some(a => a.id === 'absorb')) { const eaten = actOnSoul(s, 'absorb').state; assert.ok(eaten.powers.ghost.max > 100 && eaten.powers.ghost.now === eaten.powers.ghost.max && eaten.maxMp === s.maxMp, size); }
});

test('a level and a rest reach only what is open', () => {
  const { state } = structuredClone({ state: games.exorcism.state });
  P.levelPowers(state);
  assert.deepEqual([state.powers.ghost.max, state.maxMp, state.powers.mana.max], [110, 0, 0]);
  P.changePower(state, 'ghost', -40);
  assert.deepEqual(P.fillPowers(state, 15).map(d => d.label), ['귀력 +15']);
  assert.equal(P.changePower(state, 'mana', 20), 0);
  assert.ok(P.openPower(state, 'mana') && !P.openPower(state, 'mana'));
});

test('an older game keeps its 공력 and gets the other two', () => {
  const old = structuredClone(games.magic.state);
  delete old.powers;
  delete old.skills[0].power;
  Object.assign(old, { mp: 61, maxMp: 95 });
  const next = P.withPowers(old);
  assert.ok(next !== old && !old.powers);
  assert.deepEqual([next.mp, next.maxMp, next.powers.ghost.now, next.powers.mana.now], [61, 95, 100, 50]);
  assert.equal(P.withPowers(next), next);
});

test('a fixed story still has one power', () => {
  const world = newAdventure(WORLDS[0], () => 0.37);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', () => 0.3), world);
  assert.ok(!state.powers && state.mp > 0 && !P.powerRows(state) && !state.skills[0].power);
  assert.equal(P.withPowers(state), state);
});

test('the AI is told which power is missing', () => {
  assert.match(P.powerDirective(games.martial.state), /아직 마력이 없으니/);
  assert.match(P.powerDirective(games.summon.state), /공력과 마력이 없으니/);
});

/** A game with servants of these sizes, all called. */
const withServants = (...sizes) => {
  let s = structuredClone(games.martial.state);
  s.story.souls.servants = sizes.map(([size, loyal], i) => ({ id: `s${i}`, name: `혼${i}`, size, loyal: Boolean(loyal), awake: false, lv: 11, story: '', skill: { ...s.skills[0], gift: false, name: `힘${i}` } }));
  for (const { id } of s.story.souls.servants) s = setAwake(s, id, true);
  return s;
};

test('귀력 runs down by the hour, faster for bigger souls and half for a loyal one', () => {
  assert.deepEqual(['wisp', 'grudge', 'great', 'king', 'god'].map(size => drainOf({ size, lv: 11 })), [5, 8, 12, 16, 20]);
  assert.equal(drainOf({ size: 'god', lv: 11, loyal: true }), 10);
  const s = withServants(['wisp'], ['great', true]);
  assert.deepEqual(callingOf(s), { perHour: 11, hours: Math.floor(s.powers.ghost.now / 11), isLow: false });
  const was = s.powers.ghost.now;
  assert.match(settleCalling(s, { hours: 2 })[0].label, /귀력 -22 · 종을 불러 둔 2시간/);
  assert.equal(s.powers.ghost.now, was - 22);
  assert.deepEqual(settleCalling(s, { hours: 9, isAway: true }), [], 'nothing in sleep or on a long road');
  assert.deepEqual(settleCalling(s, { hours: 0 }), []);
});

test('with no 귀력 left everybody goes back to the book, keeps what was learned, and can be called again', () => {
  const s = withServants(['king'], ['wisp']);
  s.story.open.piece = null;
  s.skills.find(k => k.servant === 's0').uses = 7;
  const told = settleCalling(s, { hours: 30 });
  assert.match(told.at(-1).label, /귀력이 (다해|모자라) 종 2명이 경전으로 돌아가 잠듦/);
  assert.ok(!awakeServants(s).length && !s.skills.some(k => k.servant) && s.powers.ghost.now < drainOf({ size: 'wisp', lv: 11 }));
  assert.equal(s.story.souls.servants.length, 2);
  assert.match(bindingDirective(s), /모두 경전 안에 잠들어 있다/);
  assert.equal(setAwake(s, 's0', true), s, 'nothing to call with');
  assert.match(settleCalling(s, { hours: 8 })[0].label, /귀력 \+16/);
  s.powers.ghost.now = 60;
  assert.ok(canCall(s, s.story.souls.servants[0]));
  assert.equal(setAwake(s, 's0', true).skills.find(k => k.servant === 's0').uses, 7);
});

test('a turn takes 귀력 for its hours, and a night of rest fills it', () => {
  let s = withServants(['wisp']);
  s.story.open.event = null; s.story.open.piece = null; s.story.open.quiet = 9;
  s.powers.ghost.now = 60;
  const play = (state, text) => executeTurnCommit(state, adventureWorld(WORLDS[0], state), { turnId: `p${state.turn}`, actionText: text, roll: null, choiceMeta: { tag: 'custom' }, outcome: { narrative: '', hpDelta: 0, mpDelta: 0, goldDelta: 0, xpGain: 0, divergenceDelta: 0 } }).state;
  const next = play(s, '기다린다.');
  const hours = next.story.open.hours - s.story.open.hours;
  assert.ok(hours > 0);
  assert.equal(next.powers.ghost.now, 60 - 5 * hours);
});

test('a fixed story has no time limit on servants', () => {
  const world = newAdventure(WORLDS[0], () => 0.37);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', () => 0.3), world);
  assert.equal(callingOf(state), null);
  assert.deepEqual(settleCalling(state, { hours: 50 }), []);
});

test('a servant takes half of the wound and is hurt twice as much, falls for a day and mends in the scripture. Its power is the 귀력 of the hero', () => {
  let s = withServants(['wisp']);
  delete s.story.souls.servants[0].lv;
  Object.assign(s.story.open, { event: null, piece: null, quiet: 9 });
  const servant = () => s.story.souls.servants[0];
  Object.assign(s.skills.find(k => k.servant), { id: 'servant-s0', price: {}, priceText: '대가 없음' });
  const use = hpDelta => {
    const skill = s.skills.find(k => k.servant === 's0');
    s.powers.ghost.now = s.powers.ghost.max;
    s.story.open.event = null;
    s = executeTurnCommit(s, adventureWorld(WORLDS[0], s), { turnId: `w${s.turn}`, actionText: '종을 부른다.', roll: { outcome: 'fail', d20: 3, total: 3, dc: 12, mod: 0, statKey: 'ARC' }, skillId: skill.id, choiceMeta: { tag: 'open', act: { type: 'free' }, skillId: skill.id, mpCost: 9 }, outcome: { narrative: '', hpDelta, mpDelta: -9, goldDelta: 0, xpGain: 0, divergenceDelta: 0, npcTrustDelta: [], newItem: '', omen: '', choices: [], isEnding: false, endingTitle: '' } }).state;
  };
  const { hp } = s;
  use(-13);
  assert.deepEqual([hp - s.hp, B.bodyOf(s, servant()).hp], [7, 18]);
  assert.ok(s.powers.ghost.now <= s.powers.ghost.max - 9);
  s = setAwake(s, 's0', false);
  s.story.open.hours += 4;
  assert.equal(B.bodyOf(s, servant()).hp, 23);
  s = setAwake(s, 's0', true);
  assert.equal(servant().hp, 23);
  for (let i = 0; i < 5 && servant().awake; i++) { s.hp = s.maxHp; use(-12); }
  assert.ok(!servant().awake && servant().fell, 'it fell');
  assert.ok(s.log.some(l => /쓰러진 종/.test(l.text || '')));
  s.powers.ghost.now = s.powers.ghost.max;
  assert.equal(setAwake(s, 's0', true), s, 'not on the same day');
  s.story.open.hours += 24;
  s = setAwake(s, 's0', true);
  assert.deepEqual([servant().awake, servant().hp, servant().fell], [true, 30, undefined]);
});
