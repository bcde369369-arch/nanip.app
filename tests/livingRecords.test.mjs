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
import * as L from '../js/core/livingPeople.js';
import * as P from '../js/core/livingFactions.js';
import * as R from '../js/core/livingRecords.js';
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


const end = game => with_(game, (open, state) => { state.story.ending = 'openHuman'; open.settled = { path: 'human', ok: true }; });
const epilogueOf = game => getStoryEpilogue(worldOf(game.state), end(game).state);
const lived = (seed, id, kinds, life = {}) => with_(outside(seed), (open, state) => {
  const npc = state.npcs.find(n => n.id === id);
  if (!open.met.includes(id)) open.met.push(id);
  L.feel(open, npc, 0);
  kinds.forEach((kind, i) => L.note(open, npc, i + 1, kind, '청산회'));
  Object.assign(open.lives.people[id], life);
  if (life.dead) npc.isAlive = false;
});

test('a life is written down day by day, together with what the player did', () => {
  const game = with_(lived(2, 'hayun', ['sign-despair', 'saved']), open => { open.mem.hayun = ['2일째 임시 대피소: 물을 나누어 주었다']; });
  const record = R.recordOf(game.state.story.open, person(game, 'hayun'));
  assert.deepEqual(record.map(e => [e.day, e.mine]), [[1, false], [2, true], [2, true]]);
  assert.ok(O.openStatus(game.state).lives.find(l => l.name === '정하윤').record.length === 3);
});

test('every kind of moment has words and right particles', () => {
  const open = pass(outside(3), 20).state.story.open;
  for (const { kind } of open.lives.log) assert.ok(R.RECORD_WORDS[kind], kind);
  const game = lived(2, 'hayun', Object.keys(R.RECORD_WORDS));
  for (const { text } of R.recordOf(game.state.story.open, person(game, 'hayun'))) assert.ok(!/[{}()]|undefined/.test(text), text);
  assert.ok(R.recordOf(lived(2, 'hayun', ['orphaned']).state.story.open, { id: 'hayun' })[0].text.includes('청산회가 무너졌다'));
});

test('what somebody lived through changes how it ends for them', () => {
  const textOf = game => epilogueOf(game).cast.find(c => c.id === 'hayun');
  const written = PEOPLE.find(p => p.id === 'hayun').after;
  assert.ok(written.includes(textOf(lived(2, 'hayun', [])).text));
  const saved = textOf(lived(2, 'hayun', ['saved']));
  assert.ok(written.some(w => saved.text.startsWith(w) && saved.text.length > w.length));
  const texts = [['dead', { is: 'dead', dead: true }], ['wraith', { is: 'wraith', dead: true }], ['released', { is: 'wraith', dead: true }], ['missing', { is: 'missing' }], ['turned', { is: 'turned' }]].map(([kind, life]) => {
    const c = textOf(lived(2, 'hayun', [kind], life));
    assert.ok(!written.includes(c.text) && !/[{}]/.test(c.text), c.text);
    if (kind !== 'turned') assert.equal(c.to, 'bad');
    return c.text;
  });
  assert.equal(new Set(texts).size, texts.length);
});

test('the chronicle tells of the world in order, and an ending can be read twice', () => {
  const game = pass(outside(5), 15);
  const one = epilogueOf(game);
  assert.ok(one.chronicle.length >= 2);
  assert.ok(one.chronicle.every((e, i) => e.text && !/[{}]|undefined/.test(e.text) && (!i || e.day >= one.chronicle[i - 1].day)));
  assert.deepEqual(epilogueOf(game), one);
  assert.ok(Number.isSafeInteger(one.number));
});

test('games from before the records still end', () => {
  const old = with_(outside(4), (open, state) => { delete open.lives; delete open.powers; open.met.push('malsun'); });
  const e = epilogueOf(old);
  assert.ok(e.cast.length && Array.isArray(e.chronicle));
  assert.ok(!O.openStatus(old.state).lives.length);
});

test('the hand of the player is written down as well', () => {
  const near = with_(outside(2), (open, state) => { open.spot = 'soup'; state.npcs.find(n => n.id === 'malsun').trust = 90; });
  const joined = say(near, '박말순에게 함께 가자고 한다');
  assert.ok(joined.state.story.open.lives.log.some(e => e.id === 'malsun' && e.kind === 'joined'));
  const killed = say(near, '박말순을 죽인다');
  assert.ok(killed.state.story.open.lives.log.some(e => e.id === 'malsun' && e.kind === 'killed'));
});
