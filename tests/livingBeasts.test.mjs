import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/core/livingBeasts.js';
import { newWorld } from '../js/core/livingTrial.js';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { endFollows, toggleFollow } from '../js/core/follow.js';
import { startReal } from '../js/core/realClock.js';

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

const run = (seed, days, opts) => { const open = { seed }; const news = []; for (let d = 2; d <= days; d++) news.push(...B.beastDay(open, d, opts).map(n => ({ ...n, d }))); return { open, news }; };

test('beasts live, take names and cities, and the same world always goes the same way', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const { open, news } = run(seed * 7919, 240);
    assert.deepEqual(news, run(seed * 7919, 240).news);
    const s = B.beastStatus(open);
    assert.ok(s.count <= B.BEASTS.MOST && s.lords.length <= B.BEASTS.LORDS && s.named.length > 0);
    assert.equal(new Set(s.named.map(b => b.name)).size, s.named.length);
    assert.equal(new Set(s.lords.map(b => b.c)).size, s.lords.length);
    assert.ok(JSON.stringify(open.wilds).length < 14000);
    for (const n of news) { kinds.add(n.kind); assert.doesNotMatch(n.t, /undefined|\{/); }
  }
  for (const k of ['born', 'named', 'moved', 'ate', 'sign', 'lord', 'fell', 'lordFell']) assert.ok(kinds.has(k), k);
});

test('no city gets a lord without a sign two days before, and never where it is shut', () => {
  const { news } = run(5 * 7919, 300);
  for (const n of news.filter(x => x.kind === 'lord')) assert.ok(news.some(x => x.kind === 'sign' && x.id === n.id && x.c === n.c && x.d <= n.d - 2));
  assert.equal(run(5 * 7919, 300, { isShut: () => true }).news.filter(x => x.kind === 'lord').length, 0);
});

test('particles follow the name, not the quotation mark', () => {
  const { news } = run(7919, 200);
  const all = news.map(n => n.t).join('\n');
  assert.doesNotMatch(all, /종소리’이|전단’가|문 불’가|부케’이/);
});

test('one that beat the player lives on, grows, knows them again, and can be ended', () => {
  const open = { seed: 11 };
  const b = B.letLoose(open, 5, '종이 이빨', 'KR0');
  for (let d = 6; d < 200 && !b.name; d++) { B.beastDay(open, d); assert.ok(open.wilds.list.includes(b)); }
  assert.ok(b.name);
  const was = b.p;
  B.feedOn(open, b.id);
  assert.ok(b.p >= was && b.won === 2);
  assert.match(B.greeting(B.asBeast(b)), /기억|알아본다/);
  toggleFollow(open, { kind: 'name', name: b.name, role: '괴수' }, 100);
  assert.ok(B.endBeast(open, b.id, 201, '윤대성').t.includes(b.name));
  assert.equal(B.endBeast(open, b.id, 201, '윤대성'), null);
  endFollows(open);
  assert.equal(open.follow[0].end.d, 201);
});

test('the world hears of them while nobody plays', () => {
  const { state } = newWorld({ number: 3 });
  const { open } = state.story;
  startReal(open, Date.UTC(2026, 0, 1));
  O.passHours(state, open.hours + 24 * 30);
  assert.ok(open.wire.some(x => x.k === 'beast'));
});

/** A game where a lord sits in the city of the player. */
function withLord(more = {}) {
  const s = game();
  const { open } = s.story;
  B.beastDay(open, 10);
  const city = O.cityOf(open).id;
  open.wilds.list = [Object.assign(open.wilds.list[0], { name: '시험의 이름', named: 1, c: city, p: 80, lord: 9, ...more })];
  O.refresh(s);
  return s;
}
const meet = s => turn(s, s.story.open.scene.choices.find(c => c.act.type === 'hunt'));
const watch = s => s.story.open.scene.choices.find(c => c.path === 'watcher');

test('the lord of a city can be sought and ended: the city breathes, the reward is large, the news tells', () => {
  let s = meet(withLord());
  const { event } = s.story.open;
  assert.equal(event.title, '시험의 이름');
  assert.match(event.text, /이 도시의 주인/);
  const { gold } = s;
  s = turn(s, s.story.open.scene.choices.find(c => c.path === 'demon'));
  assert.equal(s.story.open.event, null);
  assert.equal(s.story.open.wilds.list.filter(b => b.name === '시험의 이름').length, 0);
  assert.equal(s.gold - gold, 195 * 4);
  assert.ok(s.story.open.wire.some(x => x.a === 'slain' && x.t.includes('시험의 이름')));
  assert.equal(s.story.open.cast?.beaten?.includes('wild-1') || false, false);
});

test('a lord that is not fought down only leaves for another city, and knows who did it', () => {
  let s = meet(withLord());
  const at = O.cityOf(s.story.open).id;
  const { gold } = s;
  s = turn(s, watch(s));
  const b = s.story.open.wilds.list.find(x => x.name === '시험의 이름');
  assert.ok(b && !b.lord && b.c !== at && b.p < 60 && b.won === 1);
  assert.equal(s.gold, gold);
  assert.ok(s.story.open.wire.some(x => x.t.includes('몰아냈다')));
});

test('one that wins grows and remembers, and what came out of a gate and won stays in the world', () => {
  let s = meet(withLord());
  for (let i = 0; i < 4 && s.story.open.event; i++) s = turn(s, watch(s), LOSS);
  const b = s.story.open.wilds.list.find(x => x.name === '시험의 이름');
  assert.ok(b.won === 1 && b.p > 85);
  s = game();
  const n = s.story.open.wilds?.list.length || 0;
  s.story.open.event = { type: 'creature', title: '종이 이빨', text: '', habit: 'feint', tries: 2, foe: null, ways: [{ path: 'watcher', stat: 'SNS', dc: 12, text: '본다', win: '갔다', lose: '들켰다' }] };
  O.refresh(s);
  for (let i = 0; i < 4 && s.story.open.event; i++) s = turn(s, watch(s), LOSS);
  const met = s.story.open.wilds.list.filter(x => x.won);
  assert.ok(met.length === 1 && s.story.open.wilds.list.length > n);
  assert.equal(B.asBeast(met[0]).kind, '종이 이빨');
});
