import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../js/core/tales.js';
import { TALES } from '../js/core/taleScenes.js';
import { RECORDS } from '../js/core/foundRecords.js';
import { newWorld } from '../js/core/livingTrial.js';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld } from '../js/core/adventure.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';
import { startReal } from '../js/core/realClock.js';

/** A world left alone for some days. `look(open)` after every six hours. */
function live(number, days, look = () => {}) {
  const { state } = newWorld({ number });
  const { open } = state.story;
  startReal(open, Date.UTC(2026, 0, 1));
  const from = open.hours;
  for (let h = 0; h <= days * 24; h += 6) { O.passHours(state, from + h); look(open); }
  return state;
}

test('every story is whole: seven scenes and its endings, four pieces and a place to find', () => {
  const ends = { siege: ['held', 'died', 'fled', 'lost'], beast: ['stays', 'gone', 'fell'], still: ['a', 'b'] };
  const all = Object.values(TALES).flat();
  assert.equal(new Set([...all, ...RECORDS].map(f => f.id)).size, all.length + RECORDS.length);
  for (const [kind, list] of Object.entries(TALES)) for (const f of list) {
    assert.equal(f.scenes.length, 7, f.id);
    assert.deepEqual(Object.keys(f.ends), ends[kind], f.id);
  }
  for (const r of RECORDS) { assert.equal(r.pieces.length, 4, r.id); assert.ok(r.visit.length > 80); assert.equal(r.to === 'sect', Boolean(r.sect), r.id); }
});

test('no child is harmed or afraid, nobody hurts themselves, and no real faith or war is named', () => {
  for (const file of ['taleScenes', 'foundRecords']) assert.doesNotMatch(fs.readFileSync(`js/core/${file}.js`, 'utf8').replace(/^\/\/.*$/gm, ''), /수정|아이가|아이를|아이들|아기|자살|목을 매|손목을 긋|성당|교황|나치|히틀러/);
});

test('stories go on without the player, are always the same in the same world, and read without a gap', () => {
  const told = new Map();
  const state = live(2, 40, open => { for (const t of T.toldBy(open, open.hours)) told.set(t.tale.i, t); });
  assert.deepEqual(live(2, 40).story.open.tales, state.story.open.tales);
  assert.deepEqual([...new Set([...told.values()].map(t => t.kind))].sort().filter(k => k !== 'beast'), ['record', 'siege', 'still']);
  assert.ok(told.size > 30 && state.story.open.tales.list.length <= T.TALE.KEEP);
  for (const t of told.values()) for (const s of t.scenes) {
    assert.ok(s.minute >= 0 && s.minute < 60 && s.hour >= 0 && s.hour < 24);
    for (const line of s.lines) assert.doesNotMatch(line, /undefined|[{}]|NaN/);
  }
});

test('a scene that was read never changes later, and comes only when its hour has come', () => {
  const read = new Map();
  live(3, 30, open => {
    for (const t of T.toldBy(open, open.hours)) for (const s of t.scenes) {
      assert.ok(s.at <= open.hours);
      const key = `${t.tale.i}-${s.n}`;
      if (read.has(key)) assert.deepEqual(s, read.get(key)); else read.set(key, s);
    }
  });
  assert.ok(read.size > 100);
});

test('how a siege ends is what the war did', () => {
  const ends = new Set();
  for (const n of [1, 2, 3]) live(n, 60, open => {
    for (const t of T.talesOf(open).filter(x => x.kind === 'siege' && x.end && open.hours - x.end.at < 6)) {
      const { state } = open.war.cities[t.c] || {};
      if (t.end.how === 'held') assert.notEqual(state, 'held', `${t.c} fell`); else assert.equal(state, 'held', `${t.c} stands`);
      if (t.end.how === 'died') assert.ok(open.legends.dead.some(d => d.n === t.v.k && d.c === t.c));
      ends.add(t.end.how);
    }
  });
  assert.ok(ends.has('held') && ends.has('died') && ends.size >= 3, [...ends].join());
});

test('nothing is told twice before a good part of the others was told', () => {
  for (const n of [1, 4]) {
    const last = {};
    let least = Infinity;
    const met = new Set();
    live(n, 60, open => { for (const t of T.talesOf(open)) { if (met.has(t.i)) continue; met.add(t.i); if (last[t.id] !== undefined) least = Math.min(least, t.at - last[t.id]); last[t.id] = t.at; } });
    assert.ok(least > 9 * 24, `${n}: ${least / 24} days`);
  }
});

test('a game that began before the stories has something to read at once', () => {
  const state = live(5, 20);
  const { open } = state.story;
  delete open.tales;
  O.passHours(state, open.hours + 0.5);
  const list = T.toldBy(open, open.hours);
  assert.ok(list.length >= 2 && list.some(t => t.kind === 'record'));
});

test('a found record can be followed once, and leaves what it told of', () => {
  for (const id of ['cctv', 'gate-log', 'lost']) {
    const state = live(7, 12);
    const { open } = state.story;
    open.event = null;
    const here = O.cityOf(open).id;
    open.tales.list = [{ i: 99, id: `r-${id}`, kind: 'record', c: here, v: { k: '한서', p: '도윤' }, at: open.hours - 40, gap: 10, end: { how: 'open', at: open.hours - 10 } }];
    O.refresh(state);
    const choice = open.scene.choices.find(c => c.text.includes('기록이 가리키는'));
    assert.ok(choice, id);
    const world = adventureWorld(WORLDS[0], state);
    const { state: after } = executeTurnCommit(state, world, { turnId: 'r1', actionText: choice.text, roll: null, outcome: generateOfflineOutcome(world, state, choice.text, choice, null), choiceMeta: choice });
    const now = after.story.open;
    assert.ok(now.tales.list[0].seen);
    assert.equal(T.openRecord(now), null);
    if (id === 'gate-log') assert.ok(now.event);
    if (id === 'cctv') assert.ok(now.sects?.magyo, 'a sign of the sect was seen');
    if (id === 'lost') assert.ok(after.gold > state.gold);
  }
});
