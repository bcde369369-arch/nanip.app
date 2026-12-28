import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame, planOpen, composeOpen } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';
import { VOICES } from '../js/core/adventureVoices.js';
import { TOMB, TOMB_ROOMS, VOICE_LINES, TOMB_AFTER } from '../js/core/tombStory.js';
import { LEAST_HP, TOMB_ROAD, tombNews } from '../js/core/tomb.js';
import { actOnSoul, bindingStatus, drink } from '../js/core/soulBinding.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'critical_fail', outcomeLabel: '대실패', d20: 1, total: 1 };
function start(seed = 3) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
}
function turn(state, text, luck = WIN, meta = null) {
  const world = adventureWorld(base, state);
  const read = O.readAct(state, text, meta);
  const roll = read.roll === false ? null : luck;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, read, roll), choiceMeta: read }).state;
}
const go = (state, path, luck) => { const c = state.choices.find(x => x.path === path) || state.choices[0]; return turn(state, c.text, luck, c); };
const room = state => state.story.open.event?.room;
const letGo = state => { let next = state; for (let i = 0; i < 9 && bindingStatus(next); i += 1) next = actOnSoul(next, 'release', rngOf(1)).state; return next; };
/** Plays down to a room, always well. */
function until(id, seed) { let s = start(seed); for (let i = 0; i < 12 && room(s) !== id; i += 1) s = letGo(go(s, 'human')); assert.equal(room(s), id); return s; }

test('every voice speaks in every room, and nothing is left unfilled', () => {
  for (const kind of Object.keys(VOICES)) {
    const world = composeOpen(base, planOpen(7, { kind, name: '시험의 힘' }));
    for (const id of TOMB_ROOMS) {
      assert.ok(VOICE_LINES[kind][id], `${kind} ${id}`);
      assert.doesNotMatch(world.story.rooms[id].text, /\{|undefined/);
    }
  }
  for (const r of Object.values(TOMB)) for (const w of r.ways) assert.ok(w.easy || (w.win && w.lose), w.text);
});

test('the road goes through every room once and ends under the sky', () => {
  let s = start();
  const seen = [];
  while (s.story.open.piece !== null) { seen.push(room(s) || 'opening'); s = letGo(go(s, 'human')); }
  assert.deepEqual(seen, TOMB_ROAD);
  assert.equal(s.story.open.spot, 'temple');
  assert.ok(s.level >= 2);
  assert.match(s.story.open.news.map(n => n.text).join(), /의경 두 명/);
  assert.match(s.log.map(l => l.text || '').join('\n'), /당신은 센다\. 하나/);
});

test('nobody is stuck and nobody dies down there, however badly it goes', () => {
  let s = start();
  let turns = 0;
  while (s.story.open.piece !== null) { s = letGo(go(s, 'demon', LOSS)); turns += 1; assert.ok(turns < 20 && s.hp >= LEAST_HP && !s.isEnding); }
  assert.equal(s.story.open.tomb.door, 'last');
  assert.match(s.log.map(l => l.text || '').join('\n'), /시계 자국/);
});

test('the same way does not tell the same failure twice', () => {
  let s = until('hall');
  s = go(s, 'human', LOSS);
  assert.equal(room(s), 'hall');
  s = go(s, 'human', LOSS);
  assert.equal(room(s), 'wake');
  assert.equal(s.log.map(l => l.text || '').join('\n').split('고개가 돌아간다').length, 2);
});

test('the man with the nail leaves a soul that waits for an answer', () => {
  const s = go(until('wake'), 'watcher');
  assert.equal(room(s), 'hand');
  assert.match(s.story.souls.now.soul.name, /열쇠 깎던 남자/);
  assert.match(s.story.souls.now.soul.look, /멋쩍게/);
});

test('how the last door was left is remembered by the world', () => {
  const keeper = s => s.factions.find(f => f.id === 'keeper').rep;
  const at = until('door');
  const [broken, kind] = [go(at, 'demon'), go(at, 'angel')];
  assert.ok(keeper(broken) < keeper(at) && keeper(kind) > keeper(at));
  for (const [s, path] of [[broken, 'demon'], [kind, 'angel']]) {
    assert.equal(s.story.open.tomb.door, path);
    const [after, text] = TOMB_AFTER[path][0];
    assert.equal(tombNews(s.story.open, s.story.open.tomb.day + after)[0].text, text);
    assert.equal(tombNews(s.story.open, s.story.open.tomb.day + 12)[0].big, true);
  }
});

test('something of the player\'s own is told to its end as well', () => {
  const s = turn(until('hall'), '석상에게 인사하고 지나간다');
  assert.equal(room(s), 'wake');
  assert.match(s.log.map(l => l.text || '').join('\n'), /나올 때 봐요/);
});

test('who knows the way may go straight up; a game from before keeps its two rooms', () => {
  const s = O.skipTomb(start());
  assert.equal(s.story.open.piece, null);
  assert.ok(s.level >= 2 && s.choices.length);
  let old = start();
  old.story.adventure = { ...old.story.adventure, v: 3 };
  assert.equal(O.skipTomb(old), old);
  let turns = 0;
  while (old.story.open.piece !== null) { old = letGo(go(old, 'human')); turns += 1; }
  assert.equal(turns, 2);
});

test('every new thing is told in one line, and only the first time', async () => {
  const { hintNow, isInTomb } = await import('../js/core/tomb.js');
  let s = until('wake');
  assert.ok(isInTomb(s) && hintNow(s).includes('세 합'));
  s = go(s, 'human');
  assert.match(hintNow(s), /경전은/);
  s = letGo(s);
  assert.equal(hintNow(s), TOMB.hand.hint);
  s = letGo(go(letGo(go(s, 'angel')), 'human'));
  assert.match(hintNow(s), /어디로든/);
  assert.equal(hintNow({ ...s, turn: s.turn + 5 }), '');
  for (const l of s.log) assert.doesNotMatch(l.text || '', /튜토리얼/);
});
