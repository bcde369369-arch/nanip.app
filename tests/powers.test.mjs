import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { newAdventure, newOpenGame, adventureWorld } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, settleGift } from '../js/core/turnPipeline.js';
import { actOnSoul, bindingActions, bindingStatus, drink, meetInScene, setAwake } from '../js/core/soulBinding.js';
import { depthBonus, formCost, formsOf, openForms, pressOf, strengthOf } from '../js/core/forms.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import * as P from '../js/core/powers.js';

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
  const servant = bound.skills.find(k => k.servant);
  assert.equal(P.powerOf(servant), 'ghost');
  const back = setAwake(setAwake(bound, servant.servant, false), servant.servant, true);
  assert.equal(P.powerOf(back.skills.find(k => k.servant)), 'ghost');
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
