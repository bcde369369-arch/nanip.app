import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { weighAction } from '../js/core/contest.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import * as K from '../js/core/coloring.js';
import * as I from '../js/core/heirs.js';
import * as H from '../js/core/heartRules.js';
import * as O from '../js/core/openWorld.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function turn(state, meta, roll = WIN) {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
}
const artOf = grade => HEART_ARTS.find(a => a.grade === grade);
const rest = { text: '쉰다.', tag: 'open', act: { type: 'rest' }, roll: false };
function above(art = artOf('low'), more = {}) {
  const rng = rngOf(5);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  Object.assign(state.story.open, { spot: 'home', event: null, quiet: 9, hours: 40, war: null });
  state.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: {}, ...more };
  O.refresh(state);
  return state;
}
/** Sleeps until the next day has begun. */
function night(state) { for (let i = 0; i < 3; i++) { state.story.open.event = null; state.story.open.spot = 'home'; state = turn(state, rest); } return state; }
/** The breath has been heard of, and the player stands where it is. */
function called() {
  let state = above(artOf('low'), { memories: { [artOf('low').id]: 2 } });
  state.story.open.hours = (I.HEIR.FROM_DAY - 1) * 24;
  state = night(state);
  assert.ok(state.story.open.heir, 'word goes round');
  state.story.open.event = null;
  state.story.open.quiet = 9;
  state.story.open.spot = state.story.open.heir.spot;
  O.refresh(state);
  return state;
}
const heirChoice = state => state.story.open.scene.choices.find(c => c.act?.type === 'heir');

test('every art of a single heir has three trials, each with ways that can be told apart', () => {
  const sole = HEART_ARTS.filter(a => a.grade === 'sole');
  assert.equal(sole.length, 30);
  for (const art of sole) for (const step of [0, 1, 2]) {
    const trial = I.heirTrial(art, step);
    assert.equal(trial.ways.length, 3, art.name);
    assert.equal(new Set(trial.ways.map(w => w.path)).size, 3, trial.title);
    for (const w of trial.ways) assert.ok(w.text.endsWith('.') && w.win && w.lose && /^(PWR|AGI|VIT|ARC|SNS|INF)$/.test(w.stat) && w.dc >= 10, `${art.name} ${trial.title}`);
    assert.doesNotMatch(trial.text, /[{}]|undefined/);
  }
});

test('word comes only to somebody who has looked into the memories of an art', () => {
  const state = above();
  state.story.open.hours = 24 * 20;
  assert.equal(night(state).story.open.heir, undefined);
  const open = called().story.open;
  assert.ok(open.news.some(n => /일인전승/.test(n.text)));
});

test('three trials one after the other bring the art, and only one in a life', () => {
  let state = called();
  assert.match(heirChoice(state).note, /1\/3/);
  state = turn(state, heirChoice(state));
  const { art } = state.story.open.heir;
  for (const step of [0, 1, 2]) {
    assert.equal(state.story.open.event.type, 'heir');
    assert.equal(state.story.open.event.step, step);
    state = turn(state, state.choices[0]);
  }
  assert.equal(state.story.open.event?.type === 'heir', false);
  assert.ok(state.story.hearts.known.includes(art));
  assert.match(state.log.map(l => l.text || '').join('\n'), /── 일인전승 ──/);
  assert.equal(I.heirNow(state), null);
  assert.equal(I.heirDue(state, 90), false);
});

test('a failed trial closes for the day and keeps what was passed', () => {
  let state = called();
  state = turn(state, heirChoice(state));
  state = turn(state, state.choices[0]);
  state = turn(state, state.choices[0], LOSS);
  assert.equal(state.story.open.event.type, 'heir', 'one more try');
  state = turn(state, state.choices[0], LOSS);
  assert.equal(state.story.open.event, null);
  const { heir } = state.story.open;
  assert.equal(heir.step, 1);
  state.story.open.spot = heir.spot;
  O.refresh(state);
  assert.equal(heirChoice(state), undefined);
  state.story.open.hours += 24;
  O.refresh(state);
  assert.match(heirChoice(state).note, /2\/3/);
});

test('when nobody comes the breath is gone for good, and another is heard later', () => {
  let state = called();
  const first = state.story.open.heir.art;
  state.story.open.hours += I.HEIR.STAYS * 24;
  state = night(state);
  assert.ok(state.story.open.heir.over && state.story.hearts.gone.includes(first));
  state.story.open.hours += I.HEIR.REST * 24;
  state = night(state);
  assert.ok(!state.story.open.heir.over);
  assert.notEqual(state.story.open.heir.art, first);
});

test('a forged step into the trials does nothing where the breath is not', () => {
  const state = above();
  assert.equal(turn(state, { text: '숨소리를 따라간다', tag: 'open', act: { type: 'heir' }, roll: false }).story.open.event?.type === 'heir', false);
});

test('light arts never colour; deep ones lean towards what their maker felt', () => {
  assert.equal(K.colorOf(above(artOf('mid'), { color: 80 })), null);
  const state = above(artOf('sole'), { color: 65 });
  const color = K.colorOf(state);
  assert.equal(color.level, 2);
  assert.equal(K.colorPress(state, { path: color.lean })[0].by, 2);
  assert.equal(K.colorPress(state, { path: color.against })[0].by, -2);
  assert.deepEqual(K.colorPress(state, { path: null }), []);
  const world = adventureWorld(WORLDS[0], state);
  const chance = (s, path) => weighAction(world, s, '문을 연다.', { text: '문을 연다.', tag: 'open', act: { type: 'free' }, roll: true, stat: 'PWR', dc: 12, path }).chance;
  const plain = above(artOf('sole'));
  assert.ok(chance(state, color.lean) > chance(plain, color.lean) && chance(state, color.against) < chance(plain, color.against));
});

test('training colours, warm company and home wash it out', () => {
  let state = above(artOf('sole'), { color: 40 });
  const train = H.trainChoice(state);
  state = turn(state, train);
  assert.equal(state.story.hearts.color, 40 + K.COLOR.TRAIN * 2);
  const was = state.story.hearts.color;
  state.story.open.event = null;
  const minjae = state.npcs.find(n => n.id === 'minjae');
  minjae.trust = 90;
  state = turn(state, { text: '서민재와 이야기를 나눈다.', tag: 'open', act: { type: 'talk', who: 'minjae' }, roll: false });
  assert.ok(state.story.hearts.color <= was + K.COLOR.TALK);
  const now = state.story.hearts.color;
  state.story.open.event = null;
  state = turn(state, rest);
  assert.ok(state.story.hearts.color < now);
});

test('at the end a part of a day is lost, once, never in the middle of something', () => {
  let state = above(artOf('sole'), { color: 100 });
  state.story.bond = 50;
  const busy = structuredClone(state);
  busy.story.open.event = { type: 'creature' };
  assert.equal(K.losesDay(busy, { type: 'free' }), false);
  const { hours } = state.story.open;
  state = turn(state, { text: '창밖을 본다.', tag: 'open', act: { type: 'wait' }, roll: false });
  assert.ok(state.story.open.hours >= hours + K.COLOR.HOURS);
  assert.equal(state.story.hearts.color, K.COLOR.AFTER);
  assert.match(state.log.map(l => l.text || '').join('\n'), /남의 하루/);
  assert.equal(K.losesDay(state, { type: 'wait' }), false);
});

test('changing to another art halves the colour', () => {
  const [a, b] = [artOf('sole'), artOf('low')];
  const state = above(a, { known: [a.id, b.id], color: 80 });
  state.story.open.event = null;
  assert.equal(H.changeArt(state, b.id).story.hearts.color, 40);
});
