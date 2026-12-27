import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { openDirective } from '../js/core/openDirective.js';
import { CLASH_LOSE, CLASHES, TRACES } from '../js/core/clashStory.js';
import * as C from '../js/core/sectClash.js';
import * as H from '../js/core/hiddenSects.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 25, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function game(seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot: 'soup', piece: null, event: null, quiet: 9, hours: 240, sects: {} });
  O.refresh(state);
  return state;
}
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
const known = (s, id) => { s.story.open.sects[id] = { signs: 0, day: 0, met: 0, last: 0, step: 0, rest: 0, took: false, learnt: false, end: null }; H.revealSect(s, id, 5); return s; };
const seen = (s, id) => { s.story.open.sects[id] = { signs: 1, day: 5, known: 0 }; return s; };
/** 마교 is known, of 오독교 only one sign was seen, and today they meet. */
function clash(id = 'magyo|odok') {
  const [a, b] = id.split('|');
  const s = seen(known(game(), a), b);
  s.story.open.sects.clash = { now: { id, day: 9 }, last: 0, done: {} };
  const e = C.clashEvent(s.story.open);
  s.story.open.event = { ...e, foe: { ...e.foe, id: 'event-foe', trust: 5, isAlive: true }, tries: 0 };
  O.refresh(s);
  return s;
}
const pick = (s, i) => s.story.open.scene.choices[i];
const rep = (s, id) => s.factions.find(f => f.id === id)?.rep;
const said = s => s.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';

test('every pair has all its words, every sect meets at least two others, and no sign gives a name away', () => {
  const count = {};
  for (const [id, c] of Object.entries(CLASHES)) {
    const pair = id.split('|');
    assert.equal(pair.length, 2);
    for (const x of pair) { assert.ok(H.SECTS[x], x); count[x] = (count[x] || 0) + 1; }
    for (const key of ['a', 'b', 'rescue', 'truce', 'watch']) assert.ok(c[key].length === 2 && c[key].every(Boolean), `${id} ${key}`);
    assert.ok(H.SECT_IDS.every(x => !c.omen.includes(H.SECTS[x].name)));
    assert.ok(c.a[0].includes(H.SECTS[pair[0]].name) && c.b[0].includes(H.SECTS[pair[1]].name), id);
  }
  for (const id of H.SECT_IDS) { assert.ok(count[id] >= 2, id); assert.ok(TRACES[id]); }
  assert.doesNotMatch(JSON.stringify([CLASHES, CLASH_LOSE, TRACES]), /자살|바티칸|가톨릭|교황|성당|십자가|백야행|동주/);
});

test('two sects meet only when one has been known for a while, those of whom signs were seen first, once each', () => {
  const s = known(game(), 'magyo');
  const { open } = s.story;
  assert.deepEqual(C.pairsReady(open), ['magyo|odok', 'bingung|magyo']);
  open.sects.magyo.known = 11;
  assert.deepEqual(C.pairsReady(open), [], 'a name learned today is not enough');
  open.sects.magyo.known = 5;
  seen(s, 'odok');
  assert.deepEqual(C.pairsReady(open), ['magyo|odok']);
  open.sects.clash = { now: null, last: 5, done: { 'magyo|odok': { how: 'watch', day: 5 } } };
  assert.deepEqual(C.pairsReady(open), ['bingung|magyo']);
  open.sects.clash.done = {};
  open.sects.magyo.end = 'broken';
  assert.deepEqual(C.pairsReady(open), []);
});

test('a sign comes first, and nothing breaks out on the same day', () => {
  const s = seen(known(game(), 'magyo'), 'odok');
  const verdict = { kind: 'open', act: { type: 'rest' }, fx: {}, success: true };
  let now = null;
  let text = '';
  for (let t = 1; t < 60 && !now; t++) {
    const next = structuredClone(s);
    text = C.settleClash({ ...s, turn: t }, next, { verdict, powerIds: O.powerIds }).text;
    if (C.clashNow(next.story.open)) now = next;
  }
  assert.match(text, /화환이 두 줄/);
  const { open } = now.story;
  assert.equal(C.isClashing(open, 0), false);
  open.hours += 24;
  assert.equal(C.isClashing(open, 0), true);
  assert.equal(C.isClashing(open, 0.99), false);
  const status = C.clashStatus(open);
  assert.match(status.now, /마교와 이름 모를 무리가 곧 부딪친다/);
  const world = adventureWorld(WORLDS[0], now);
  const words = openDirective(world, now, O.judgeOpen(world, now, '기다린다', O.plainChoice('기다린다', 'wait'), null), null);
  assert.match(words, /다른 무리와 곧 부딪치려 한다/);
  assert.doesNotMatch(words, /오독교/);
});

test('taking a side moves names and power, shows the unknown one, and weakens the house of the beaten', () => {
  const s = clash();
  assert.match(pick(s, 0).note, /마교 평판 \+20, 오독교 평판 -25/);
  const after = turn(s, pick(s, 0));
  const { open } = after.story;
  assert.equal(open.event, null);
  assert.equal(rep(after, 'magyo'), 20);
  assert.equal(rep(after, 'odok'), -25);
  assert.ok(open.sects.odok.known);
  assert.ok(open.powers.f.magyo.power > open.powers.f.odok.power);
  assert.match(said(after), /오독교의 근거지가 약해짐/);
  assert.equal(H.coreEvent(after, 'odok').ways[0].dc, H.SECT.CORE_DC - H.SECT.HELP);
  assert.equal(H.coreEvent(after, 'magyo').ways[0].dc, H.SECT.CORE_DC);
  assert.equal(C.clashNow(open), null);
  assert.match(C.clashStatus(open).past[0], /마교와 오독교 · 마교가 이겼다. 당신이 도왔다/);
});

test('peace makes both listen, saving people steadies the world, watching wears it down', () => {
  const s = clash();
  const truce = turn(s, pick(s, 3));
  assert.equal(rep(truce, 'odok'), 12);
  const turned = H.coreEvent(truce, 'odok').ways.find(w => w.end === 'turned');
  assert.equal(turned.dc, H.SECT.CORE_DC - H.SECT.HELP);
  const saved = turn(clash(), pick(clash(), 2));
  const watched = turn(clash(), pick(clash(), 4));
  assert.ok(saved.story.stability >= watched.story.stability + 5);
  for (const x of [truce, saved, watched]) assert.equal(H.isWeak(x.story.open, 'odok'), false);
});

test('lost twice, or never met, it ends without the player', () => {
  let s = clash();
  for (let i = 0; i < 4 && s.story.open.event; i++) { s.hp = s.maxHp; s = turn(s, pick(s, 0), LOSS); }
  const done = s.story.open.sects.clash.done['magyo|odok'];
  assert.equal(done.how, 'alone');
  assert.ok(H.isWeak(s.story.open, done.lost));
  const far = seen(known(game(), 'magyo'), 'odok');
  far.story.open.sects.clash = { now: { id: 'magyo|odok', day: 2 }, last: 0, done: {} };
  const next = structuredClone(far);
  C.settleClash(far, next, { verdict: { kind: 'open', act: { type: 'rest' }, fx: {}, success: true }, powerIds: O.powerIds });
  assert.equal(next.story.open.sects.clash.now, null);
  assert.match(next.story.open.news[0].text, /이상한 싸움이 있었다/);
  assert.doesNotMatch(next.story.open.news[0].text, /오독교|마교/);
});

test('a clash is called off when one of the two is no more', () => {
  const s = seen(known(game(), 'magyo'), 'odok');
  s.story.open.sects.clash = { now: { id: 'magyo|odok', day: 9 }, last: 0, done: {} };
  s.story.open.sects.magyo.end = 'turned';
  const next = structuredClone(s);
  C.settleClash(s, next, { verdict: { kind: 'open', act: { type: 'rest' }, fx: {}, success: true }, powerIds: O.powerIds });
  assert.equal(next.story.open.sects.clash.now, null);
  assert.deepEqual(next.story.open.sects.clash.done, {});
});

test('it breaks out in the street in a real game', () => {
  let found = false;
  for (let i = 0; i < 40 && !found; i++) {
    const s = seen(known(game(), 'magyo'), 'odok');
    s.turn = i;
    Object.assign(s.story.open, { quiet: 0, spot: 'KR0:center' });
    s.story.open.sects.clash = { now: { id: 'magyo|odok', day: 8 }, last: 0, done: {} };
    O.refresh(s);
    found = turn(s, { ...O.plainChoice('기다린다', 'wait') }).story.open.event?.type === 'clash';
  }
  assert.ok(found);
});
