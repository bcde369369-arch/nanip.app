import test from 'node:test';
import assert from 'node:assert/strict';
import { SHELF } from '../js/core/shelfScenes.js';
import * as F from '../js/core/sceneShelf.js';
import { WORN } from '../js/core/grip.js';
import { checkText } from '../js/core/writingEngine.js';
import { readMix, wayById } from '../js/core/tellingWays.js';
import { asksOf, keepTale, planTale } from '../js/core/askTales.js';
import { taleDay } from '../js/core/tales.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import { adventureWorld } from '../js/core/adventure.js';
import { cityNamed } from '../js/core/earthAtlas.js';
import { WORLDS } from '../js/worlds.js';
import * as O from '../js/core/openWorld.js';

const base = watchTrial({ number: 2, days: 10 }).state;
const world = adventureWorld(WORLDS.find(w => w.id === 'seven-souls'), base);
/** The middle of a town where nobody the player knows is about. */
function quiet(more = {}) {
  const state = structuredClone(base);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, finale: null, quiet: 9, tale: null, fight: null, threads: [], companions: [], told: ['count', 'near', 'gift'], shelf: undefined, ...more });
  open.war.cities = {};
  open.spot = `${cityNamed('충주').id}:center`;
  state.gold = 9000;
  O.refresh(state);
  return state;
}
const REST = { tag: 'open', act: { type: 'wait' }, roll: false, path: null, foe: null, duel: null };
const act = a => ({ ...REST, act: a });
const take = (state, meta, roll = null, more) => F.takeFromShelf(world, state, '간다', meta, roll, more);

test('every scene of the shelf reads well and is safe', () => {
  assert.ok(SHELF.length >= 40);
  assert.equal(new Set(SHELF.map(s => s.id)).size, SHELF.length);
  for (const s of SHELF) {
    const bad = checkText(s.text, { length: [250, 700] }).filter(f => !['silent'].includes(f));
    assert.deepEqual(bad, [], `${s.id}: ${bad}`);
    assert.ok(WORN.filter(w => s.text.includes(w)).length <= 1, s.id);
    assert.ok(!/수정이|딸|아이|소년|소녀|학생/.test(s.text), `${s.id}: no child`);
    assert.ok(s.ways.length === 2 && s.ways.every(wayById), s.id);
    assert.ok(!/\{n/.test(s.text) || s.when.friend || s.when.servant, `${s.id}: who is {n}?`);
    assert.ok(!/\{s/.test(s.text) || s.act === 'go', s.id);
    for (const k of Object.keys(s.when)) assert.ok(['by', 'at', 'night', 'hurt', 'abroad', 'back', 'won', 'alone', 'friend', 'servant'].includes(k), `${s.id}: ${k}`);
  }
  for (const by of ['버스', '기차', '비행기', '배']) assert.ok(SHELF.some(s => s.when.by?.includes(by)), by);
});

test('a road is told by a scene, and no fact of the rules is lost', () => {
  const state = quiet();
  const meta = act({ type: 'travel', city: cityNamed('원주').id });
  const got = take(state, meta);
  assert.ok(got, 'there is a scene');
  const plain = generateOfflineOutcome(world, state, '간다', meta, null).narrative;
  assert.ok(!/[{}]/.test(got.narrative));
  for (const line of plain.split(/(?<=[.다])\s+/)) assert.ok(got.narrative.includes(line.trim()), line);
  Object.assign(state.story.open, got.keep);
  const { state: next } = executeTurnCommit(state, world, { turnId: 't1', actionText: '간다', roll: null, outcome: { ...generateOfflineOutcome(world, state, '간다', meta, null), narrative: got.narrative }, choiceMeta: meta });
  assert.ok(next.log.some(e => e.text?.includes(got.narrative.slice(0, 40))));
  assert.deepEqual(next.story.open.shelf.seen, [got.id]);
  assert.equal(next.story.open.told.slice(-2).join(), got.ways.map(w => w.id).join());
});

test('none is told twice, and an AI has its turn after two in a row', () => {
  let state = quiet();
  const seen = [];
  const pattern = [];
  for (let i = 0; i < 9; i += 1) {
    const got = take(state, REST);
    pattern.push(got ? 1 : 0);
    if (got) { assert.ok(!seen.includes(got.id)); seen.push(got.id); Object.assign(state.story.open, got.keep); }
    state.story.open.threads = [];
    state.turn += 1;
  }
  assert.equal(seen.length, SHELF.filter(s => s.act === 'wait').length, 'then the shelf is empty');
  assert.deepEqual(pattern.slice(0, 4), [1, 1, 0, 1]);
  assert.equal(take(quiet(), REST, null, { mix: { shelf: 0 } }), null, 'the author may do without');
  assert.deepEqual(readMix({ shelf: 0 }).shelf, 0); assert.equal(readMix({ shelf: 1 }), null);
});

test('what only an AI can tell is left to it', () => {
  assert.ok(take(quiet(), REST));
  const no = [
    ['a roll', quiet(), REST, { outcome: 'success', d20: 12 }], ['words', quiet(), act({ type: 'free' })], ['the first scenes', quiet({ told: ['count'] }), REST],
    ['below', quiet({ piece: 0 }), REST], ['an event', quiet({ event: { type: 'creature', title: 'x', text: 'x', ways: [] } }), REST]
  ];
  const told = quiet(); const tale = { id: null, who: '박상구', spot: told.story.open.spot, beat: 1, last: told.turn, ra: '끝', rb: '끝' };
  told.story.open.tale = tale; no.push(['a story that runs here', told, REST]);
  const elsewhere = quiet({ tale: { ...tale, spot: 'far' } }); assert.ok(take(elsewhere, REST), 'one that waits somewhere else keeps nobody');
  const fought = quiet(); fought.story.open.fight = { turn: fought.turn - 1 }; no.push(['after a fight', fought, REST]);
  const due = quiet(); due.story.open.threads = [{ id: 'a', text: '문 앞의 젖은 우산 하나', spot: due.story.open.spot, below: false, born: due.turn - 6, last: due.turn - 6, step: 0 }]; no.push(['a thread that is due', due, REST]);
  for (const [name, state, meta, roll] of no) assert.equal(take(state, meta, roll || null), null, name);
});

test('scenes fit who is there and how it goes', () => {
  const alone = quiet();
  assert.ok(F.shelfFor(alone, { type: 'rest' }).every(s => !s.when.friend && !s.when.servant && !/[{}]/.test(s.text)));
  const who = alone.npcs.find(n => n.isAlive !== false && n.name.length > 1);
  const two = quiet(); two.story.open.companions = [who.id];
  const list = F.shelfFor(two, { type: 'rest' });
  assert.ok(list.some(s => s.when.friend && s.text.includes(who.name)));
  assert.ok(list.every(s => !s.when.alone));
  two.hp = Math.floor(two.maxHp * 0.3);
  assert.ok(F.shelfFor(two, { type: 'travel', city: cityNamed('원주').id }).some(s => s.when.hurt));
});

test('the news and the stories people ask one into keep apart', () => {
  const { open } = quiet().story;
  assert.ok(open.tales.list, 'the news has its own');
  const plan = planTale({ open, turn: 50, people: [] });
  assert.equal(plan.kind, 'start');
  Object.assign(open, keepTale(open, 50, plan, { asker: '주민 박상구' }));
  assert.ok(open.tale && Array.isArray(open.asks) && open.tales.list);
  const old = { ...structuredClone(open), asks: undefined, tales: [{ id: null, who: '해월', spot: 'x', turn: 1, pick: 'a', text: '끝' }] };
  assert.equal(asksOf(old).length, 1);
  taleDay(old, 12, {});
  assert.equal(old.asks[0].who, '해월'); assert.ok(old.tales.list);
});

const CRIT = d20 => ({ outcome: d20 === 20 ? 'crit_success' : 'crit_fail', d20, total: d20, dc: 12 });
const rolled = (won, extra = {}) => ({ outcome: won ? 'success' : 'fail', d20: won ? 15 : 5, total: won ? 15 : 5, dc: 12, ...extra });

test('small rolls are told as the dice fell, the great ones by an AI', () => {
  const look = { tag: 'open', act: { type: 'search' }, roll: true, path: 'human', stat: 'SNS', dc: 12, foe: null, duel: null };
  for (const won of [true, false]) {
    const got = take(quiet(), look, rolled(won));
    assert.ok(got, `search ${won}`);
    const scene = SHELF.find(s => s.id === got.id);
    assert.equal(scene.act, 'search'); assert.equal(scene.when.won, won);
    const plain = generateOfflineOutcome(world, quiet(), '간다', look, rolled(won)).narrative;
    assert.equal(got.narrative.includes(plain), won, 'a find stays as the rules said; that nothing was found is told by the scene');
  }
  for (const roll of [CRIT(20), CRIT(1), rolled(true, { fortune: { kind: 'mixed' } }), rolled(true, { price: 'blood' })]) assert.equal(take(quiet(), look, roll), null);
  assert.equal(take(quiet(), { ...look, path: 'demon' }, rolled(false)), null, 'not for a door that is broken in');
  for (const act of ['search', 'case']) for (const won of [true, false]) assert.ok(SHELF.some(s => s.act === act && s.when.won === won));
  assert.ok(SHELF.filter(s => ['search', 'case'].includes(s.act)).every(s => typeof s.when.won === 'boolean'));
});

test('the written words of a fight are told as they stand, once', () => {
  const state = quiet();
  const { open } = state.story;
  const tell = '방패 사이로 어깨를 밀어 넣는다. '.repeat(8);
  open.event = { type: 'creature', title: '재 늑대', foe: { name: '재 늑대' } };
  const verdict = { act: { type: 'event' }, fx: {}, tell: `재 늑대가 물러선다. ${tell}` };
  const code = F.writtenWords(state, verdict, rolled(true));
  assert.ok(code !== null);
  open.shelf = { seen: [], heard: [code], run: 0, turn: 0 };
  assert.equal(F.writtenWords(state, verdict, rolled(true)), null, 'heard before');
  open.event = { type: 'creature', title: '검은 개', foe: { name: '검은 개' } };
  assert.equal(F.writtenWords(state, { ...verdict, tell: `검은 개가 물러선다. ${tell}` }, rolled(true)), null, 'the same words about another');
  open.shelf = undefined;
  assert.equal(F.writtenWords(state, { ...verdict, tell: '짧다.' }, rolled(true)), null);
  assert.equal(F.writtenWords(state, verdict, CRIT(20)), null);
  assert.equal(F.writtenWords(state, { ...verdict, tell: `수정이가 본다. ${tell}` }, rolled(true)), null);
  open.event.type = 'boss';
  assert.equal(F.writtenWords(state, verdict, rolled(true)), null);
});
