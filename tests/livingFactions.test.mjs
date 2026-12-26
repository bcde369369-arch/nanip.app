import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { CITIES, COUNTRIES, findDestination, getCity, journey } from '../js/core/earthAtlas.js';
import { SPOTS, PEOPLE, TRUTHS, FACTION_IDS } from '../js/core/earthStory.js';
import { adventureWorld, newAdventure, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import * as O from '../js/core/openWorld.js';
import { buildStoryDirective, getStoryEpilogue } from '../js/core/storyArc.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { addFortune, rollAction } from '../js/core/contest.js';
import { bestStance, duelHabit, playExchange, startDuel } from '../js/core/duel.js';
import * as P from '../js/core/livingFactions.js';
import { FACTIONS } from '../js/core/earthStory.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const worldOf = state => adventureWorld(base, state);
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };

function start(seed) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  return { rng, state: settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world) };
}
/** One turn. `luck` is 'win', 'lose', or nothing for real dice. */
function act({ state, rng }, text, meta = null, luck = '', told = null) {
  const world = worldOf(state);
  if (!state.story.open.finale) meta = O.readAct(state, text, meta);
  let roll = null;
  if (meta.roll !== false) {
    if (luck) roll = luck === 'win' ? WIN : LOSS;
    else if (duelHabit(world, state, meta)) {
      let duel = startDuel(world, state, text, meta);
      while (!roll) { const next = playExchange(world, duel, bestStance(world, duel), rng); duel = next.state; roll = next.roll; }
      state = duel;
    } else roll = addFortune(world, state, meta, rollAction(world, state, text, meta, rng), rng);
  }
  const outcome = { ...generateOfflineOutcome(world, state, text, meta, roll), told };
  let next = executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome, choiceMeta: meta }).state;
  while (!next.isEnding && bindingStatus(next)) next = autoMeeting(next, rng);
  return { state: next, rng };
}
const say = (game, text, luck = 'win', told = null) => act(game, text, null, luck, told);
const pick = (game, choice, luck = 'win') => act(game, choice.text, choice, luck);
function outside(seed) {
  let game = start(seed);
  while (game.state.story.open.piece !== null) game = pick(game, game.state.choices[0]);
  return game;
}
const travel = (game, name, luck = 'win') => pick(game, O.tripChoice(game.state, findDestination(`${name}으로 간다`).city.id), luck);


const wait = game => { const next = say(game, '기다린다'); return next; };
/** Lets days go by with nothing in the way. */
function pass(game, days) {
  const until = O.clockOf(game.state.story.open.hours).day + days;
  while (O.clockOf(game.state.story.open.hours).day < until) {
    const state = structuredClone(game.state);
    Object.assign(state.story.open, { event: null, quiet: 9 });
    Object.assign(state, { hp: state.maxHp });
    game = wait({ ...game, state });
  }
  return game;
}
const person = (game, id) => game.state.npcs.find(n => n.id === id);
const with_ = (game, change) => { const state = structuredClone(game.state); Object.assign(state.story.open, { event: null, quiet: 9 }); change(state.story.open, state); O.refresh(state); state.choices = state.story.open.scene.choices; return { ...game, state }; };
const life = (game, id) => game.state.story.open.lives.people[id];


const ids = Object.keys(FACTIONS);
/** A game with a war in the city the player is in. */
const atWar = seed => with_(outside(seed), open => {
  const [a, b] = ids.filter(id => id !== O.truthOf(open).faction);
  open.spot = 'soup';
  P.powersOf(open, ids);
  open.powers.wars = [{ a, b, since: O.clockOf(open.hours).day, city: O.spotOf(open, 'soup').city }];
});
const step = (game, way) => { const there = pick(game, game.state.choices.find(c => c.act.feud)); assert.equal(there.state.story.open.event.type, 'feud'); return pick(there, there.state.choices[way]); };

test('powers quarrel and ally by themselves, a war is always announced', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    const game = pass(outside(seed), 18);
    const { open } = game.state.story;
    const { powers } = open;
    for (const e of powers.log) kinds.add(e.kind);
    for (const w of powers.log.filter(e => e.kind === 'war')) assert.ok(powers.log.some(e => e.kind === 'tense' && [e.a, e.b].sort().join() === [w.a, w.b].sort().join() && w.day - e.day >= P.TENSE_DAYS));
    assert.equal(P.isGone(open, O.truthOf(open).faction), false, 'the ones behind it all are still there to be found');
    assert.ok(Object.values(powers.f).filter(f => f.gone).length <= 2);
    assert.ok(Object.values(powers.f).every(f => f.power >= 1 && f.power <= 100));
    assert.ok(powers.wars.length <= 2);
    for (const { text } of open.news) assert.ok(!/[{}]|undefined/.test(text), text);
  }
  for (const kind of ['plot', 'favour', 'tense', 'war', 'battle']) assert.ok(kinds.has(kind), kind);
});

test('the same game always goes the same way', () => {
  const run = () => pass(outside(3), 7).state.story.open.powers;
  assert.deepEqual(run(), run());
});

test('taking a side moves the balance and is remembered by both', () => {
  const game = atWar(2);
  const [{ a, b }] = game.state.story.open.powers.wars;
  for (const [way, won, lost] of [[0, a, b], [1, b, a]]) {
    const after = step(game, way);
    const power = (g, id) => g.state.story.open.powers.f[id].power;
    const rep = id => after.state.factions.find(f => f.id === id).rep;
    assert.ok(power(after, won) > power(game, won) && power(after, lost) < power(game, lost));
    assert.ok(rep(won) >= 15 && rep(lost) <= -15);
  }
});

test('a war can be ended at a table, or left alone', () => {
  const peace = step(atWar(2), 2);
  assert.deepEqual(peace.state.story.open.powers.wars, []);
  const { a, b } = atWar(2).state.story.open.powers.wars[0];
  assert.ok([a, b].every(id => peace.state.factions.find(f => f.id === id).rep > 0));
  const rescue = step(atWar(2), 3);
  assert.equal(rescue.state.story.open.powers.wars.length, 1);
  assert.ok(rescue.state.story.open.deeds.at(-1).good > 0);
});

test('a fallen power leaves its houses and its people to others', () => {
  let game = with_(outside(2), open => {
    const [a, b] = ids.filter(id => id !== O.truthOf(open).faction && id !== 'agency');
    P.powersOf(open, ids);
    open.powers.f[a].power = 100; open.powers.f[b].power = 13;
    open.powers.wars = [{ a, b, since: 1, city: O.spotOf(open, 'soup').city }];
    open.test = { a, b };
  });
  const { a, b } = game.state.story.open.test;
  for (let i = 0; i < 6 && !P.isGone(game.state.story.open, b); i++) { game = with_(game, open => { open.powers.f[b].power = 13; }); game = pass(game, 1); }
  const { open } = game.state.story;
  assert.equal(P.isGone(open, b), true);
  assert.equal(P.heirOf(open, b), a);
  for (const c of CITIES.slice(0, 120)) assert.ok(!O.spotsIn(open, c.id).some(s => s.faction === b), c.name);
  assert.ok(!game.state.npcs.some(n => n.isAlive && n.faction === FACTIONS[b].name && !n.id.startsWith('p-')));
  assert.ok(O.openStatus(game.state).powers.find(f => f.name === FACTIONS[b].name).isGone);
  assert.ok(buildStoryDirective(worldOf(game.state), game.state, '기다린다', null, null).includes(`${FACTIONS[b].name} — `));
});

test('the clues to the child are never lost in a war', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const game = pass(outside(seed), 15);
    for (const index of [0, 1, 2, 3, 4]) assert.ok(O.sourcesOf(game.state, index).length, `game ${seed}, clue ${index}`);
  }
});

test('an old save takes the powers in', () => {
  const old = with_(outside(4), open => { delete open.powers; });
  assert.deepEqual(O.openStatus(old.state).powers, []);
  assert.equal(O.openStatus(pass(old, 1).state).powers.length, ids.length);
});
