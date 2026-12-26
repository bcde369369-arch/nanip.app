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
import { LETTERS, NEWS_OF } from '../js/core/livingWords.js';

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

test('people change by themselves, and first there is a sign', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    const game = pass(outside(seed), 20);
    const { lives, wraiths = [] } = game.state.story.open;
    for (const e of lives.log) kinds.add(e.kind);
    for (const e of lives.log.filter(e => ['grown', 'awakened', 'turned', 'missing'].includes(e.kind))) {
      const want = { grown: 'hope', awakened: 'hope', turned: 'grudge' }[e.kind];
      assert.ok(lives.log.some(x => x.id === e.id && (want ? x.kind === `sign-${want}` : /^sign-(fear|despair)$/.test(x.kind)) && e.day - x.day >= L.SIGN_DAYS), `${e.name} ${e.kind}`);
    }
    assert.ok(lives.dead <= 3 && wraiths.length <= lives.dead);
    assert.equal(person(game, 'jisu').isAlive, true);
    assert.ok(!wraiths.some(w => w.of === 'jisu') && life(game, 'jisu').is !== 'turned');
    assert.equal(lives.people[O.DAUGHTER], undefined, 'nothing here ever touches the child');
    assert.ok(game.state.npcs.some(n => n.isAlive && !n.away && n.id !== 'jisu'));
  }
  for (const kind of ['sign-fear', 'sign-hope', 'grown', 'fled', 'missing', 'sighted']) assert.ok(kinds.has(kind), kind);
});

test('the same game always goes the same way', () => {
  const run = () => pass(outside(3), 8).state.story.open.lives;
  assert.deepEqual(run(), run());
});

test('listening to the end holds somebody back, a failed try does not', () => {
  const troubled = with_(outside(2), open => { open.spot = 'soup'; open.lives = { people: {}, log: [], dead: 0 }; L.feel(open, { id: 'malsun' }, 0); Object.assign(open.lives.people.malsun, { fear: 90, hope: 10, sign: { kind: 'despair', day: 1 } }); });
  const choice = troubled.state.choices.find(c => c.act.comfort);
  assert.ok(choice?.roll && choice.act.who === 'malsun');
  assert.equal(O.readAct(troubled.state, '박말순에게 말을 건다').act.comfort, true, 'typed words count as well');
  const good = pick(troubled, choice);
  assert.equal(life(good, 'malsun').sign, null);
  assert.ok(person(good, 'malsun').trust > person(troubled, 'malsun').trust);
  assert.equal(life(pick(troubled, choice, 'lose'), 'malsun').sign.kind, 'despair');
});

test('somebody missing can be found and brought home', () => {
  const lost = with_(outside(2), (open, state) => {
    open.spot = 'soup'; open.met.push('hayun'); open.lives = { people: {}, log: [], dead: 0 };
    L.feel(open, { id: 'hayun' }, 0);
    Object.assign(open.lives.people.hayun, { is: 'missing', since: 2, seenAt: 3, city: O.spotOf(open, 'soup').city });
    state.npcs.find(n => n.id === 'hayun').away = { spot: 'ridge' };
  });
  assert.equal(person(lost, 'hayun').locationId, 'ridge');
  assert.ok(O.openStatus(lost.state).rumours.some(r => r.name === '정하윤'));
  const there = pick(lost, lost.state.choices.find(c => c.act.type === 'go' && c.act.spot === 'ridge'));
  const quiet = with_(there, open => { open.event = null; });
  const home = pick(quiet, quiet.state.choices.find(c => c.act.comfort));
  assert.equal(person(home, 'hayun').away, undefined);
  assert.equal(life(home, 'hayun').is, 'back');
});

test('the shadow of one who was not found can be let go', () => {
  let game = with_(outside(2), (open, state) => {
    open.spot = 'soup';
    const npc = state.npcs.find(n => n.id === 'hayun');
    npc.isAlive = false;
    open.wraiths = [L.wraithOf(npc, O.spotOf(open, 'soup').city)];
  });
  game = pick(game, game.state.choices.find(c => c.act.type === 'hunt'));
  assert.equal(game.state.story.open.event.wraith, true);
  const { gold } = game.state;
  const after = pick(game, game.state.choices[0]);
  assert.deepEqual(after.state.story.open.wraiths, []);
  assert.equal(after.state.gold, gold, 'nobody is paid for this');
});

test('old saves and the AI brief go along with it', () => {
  const old = with_(outside(4), open => { delete open.lives; delete open.wraiths; });
  const game = pass(old, 3);
  assert.ok(game.state.story.open.lives);
  const told = with_(game, (open, state) => { const npc = state.npcs.find(n => n.id === 'dusik'); if (!open.met.includes('dusik')) open.met.push('dusik'); L.feel(open, npc, 0); Object.assign(open.lives.people.dusik, { is: 'missing' }); npc.away = { spot: null }; });
  assert.ok(O.openStatus(told.state).lives.some(l => l.name === '곽두식' && l.isWorry && l.now.includes('실종')));
  const verdict = O.judgeOpen(worldOf(told.state), told.state, '기다린다', null, null);
  assert.ok(buildStoryDirective(worldOf(told.state), told.state, '기다린다', null, null).includes('곽두식 — 실종') || verdict.kind === 'open');
});

test('every person of the story has a voice for every mood', () => {
  for (const p of PEOPLE) for (const mood of ['fear', 'despair', 'grudge', 'hope']) assert.ok(LETTERS[p.id]?.[mood]?.startsWith('“'), `${p.id} ${mood}`);
  const all = JSON.stringify([LETTERS, NEWS_OF]);
  assert.ok(!/자살|목숨을 끊|죽고 싶|뛰어내/.test(all));
});
