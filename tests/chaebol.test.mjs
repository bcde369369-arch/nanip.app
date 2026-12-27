import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core/chaebol.js';
import { runTrial } from '../js/core/livingTrial.js';
import { openDirective } from '../js/core/openDirective.js';
import { houseText, openStatus, trialAt } from '../js/core/openWorld.js';
import { getCity } from '../js/core/earthAtlas.js';

const R = C.CHAEBOL_RULES;
const live = (seed, days, world = {}, from = 1) => { const open = { seed }; const all = []; for (let d = from; d < from + days; d++) all.push(...C.chaebolDay(open, d, world).map(e => ({ ...e, day: d }))); return { open, all }; };
const many = (n, days, world) => Array.from({ length: n }, (_, i) => live(i * 7919 + 3, days, world));

test('ten houses in Korea and seven elsewhere, made up, each in a real city with three companies and a weakness', () => {
  assert.equal(C.HOUSES.filter(h => C.countryOf(h.city) === 'KR').length, 10);
  assert.equal(C.HOUSES.length, 17);
  assert.equal(Object.keys(C.FIRMS).length, 51);
  for (const key of ['id', 'name', 'head', 'trade', 'about']) assert.equal(new Set(C.HOUSES.map(h => h[key])).size, 17, key);
  assert.equal(new Set(C.HOUSES.flatMap(h => [h.head, ...h.heirs])).size, 51);
  for (const h of C.HOUSES) assert.ok(getCity(h.city) && C.WEAK[h.weak] && h.heirs.length === 2, h.id);
});

test('the same world lives the same, another one does not, and it survives being saved', () => {
  assert.deepEqual(live(5, 40).open, live(5, 40).open);
  assert.notDeepEqual(live(5, 40).open.chaebol.log, live(6, 40).open.chaebol.log);
  const half = live(5, 20).open;
  const again = JSON.parse(JSON.stringify(half));
  for (let d = 21; d < 41; d++) C.chaebolDay(again, d);
  assert.deepEqual(again.chaebol, live(5, 40).open.chaebol);
});

test('nothing moves in the first days, and looking changes nothing', () => {
  const { open, all } = live(9, R.START - 1);
  assert.equal(all.length, 0);
  assert.equal(C.chaebolStatus(open).length, C.HOUSES.length);
  assert.equal(open.chaebol, undefined);
});

test('an old game begins with nobody already in arrears', () => {
  for (let seed = 1; seed < 30; seed++) assert.ok(!live(seed, 3, {}, 70).all.some(e => e.kind === 'seized'));
});

test('every company always has one standing owner, and numbers stay in bounds', () => {
  for (const { open } of many(40, 90, { fell: 2, lost: c => c === 'CN1' })) {
    const c = open.chaebol;
    assert.equal(Object.keys(c.firms).length, 51);
    for (const owner of Object.values(c.firms)) assert.equal(c.f[owner].gone, null);
    for (const f of Object.values(c.f)) assert.ok(f.cash >= 0 && f.cash <= 120 && f.fame >= 1 && f.fame <= 100);
    const gone = wide => C.HOUSES.filter(h => Boolean(h.wide) === wide && c.f[h.id].gone).length;
    assert.ok(gone(true) <= R.MOST_FALLEN && gone(false) <= R.HOME_FALLEN);
    for (const h of C.chaebolStatus(open)) assert.equal(Boolean(h.gone), h.firms.length === 0);
  }
});

test('there is a sign before a takeover, a lost loan and a quarrel', () => {
  for (const { all } of many(40, 80)) for (const e of all) {
    const before = (kind, days, same) => all.some(x => x.kind === kind && x.day === e.day - days && same(x));
    if (e.kind === 'won') assert.ok(before('rumour', R.BID_DAYS, x => x.a === e.a && x.firm === e.firm));
    if (e.kind === 'seized') assert.ok(before('due', R.WARN_DAYS, x => x.a === e.a && x.b === e.b));
    if (e.kind === 'quarrel') assert.ok(before('ill', R.ILL_DAYS, x => x.a === e.a));
  }
});

test('a house whose city is lost loses its money, twice as fast when it staked all on it', () => {
  const drop = id => { const city = C.houseOf(id).city; const cash = world => live(4, 1, world, R.START).open.chaebol.f[id].cash; return cash({}) - cash({ lost: c => c === city }); };
  assert.ok(Math.abs(drop('novaren') - R.LOST_HOME) < 0.01);
  assert.ok(Math.abs(drop('manjo') - R.LOST_HOME * 2) < 0.01);
});

test('a kept house never falls, and one whose power is gone does', () => {
  for (const { open } of many(40, 120, { kept: id => id === 'novaren' })) assert.equal(open.chaebol.f.novaren.gone, null);
  const { open, all } = live(3, 5, { ends: id => id === 'novaren' });
  assert.ok(open.chaebol.f.novaren.gone);
  assert.equal(all.filter(e => e.kind === 'fall').length, 1);
});

test('no house wins every world', () => {
  const tops = {};
  for (let n = 1; n <= 24; n++) { const top = C.chaebolStatus(runTrial({ number: n, days: 40 }).state.story.open)[0].id; tops[top] = (tops[top] || 0) + 1; }
  assert.ok(Object.keys(tops).length >= 4, JSON.stringify(tops));
  assert.ok(Math.max(...Object.values(tops)) <= 14, JSON.stringify(tops));
});

test('every kind of news is told in whole words, and the hero keeps his own money', () => {
  const kinds = new Set();
  for (const { open, all } of many(60, 90, { lost: c => c === 'GB0' })) for (const e of all) {
    kinds.add(e.kind);
    const text = houseText(open, e, e.day);
    assert.ok(text && !/undefined|\{|\}|\s의\s|null/.test(text), `${e.kind}: ${text}`);
  }
  for (const kind of Object.keys(C.CHAEBOL_NEWS)) {
    assert.ok(kinds.has(kind), kind);
    for (const text of C.CHAEBOL_NEWS[kind]) assert.ok(!/\{\w:(?!(이다|이|은|을|과|도|으로)\})/.test(text), text);
  }
});

test('the AI is told whose city this is and not to invent a new owner', () => {
  const { state, world } = runTrial({ number: 2, days: 20 });
  trialAt(state, 'KR0');
  assert.equal(openStatus(state).city.name, '서울');
  const text = openDirective(world, state, { did: '걷는다', tell: '걷는다.', path: 'human', fx: {}, act: { text: '걷는다' }, kind: 'free' }, { text: '걷는다' });
  assert.match(text, /이 도시에는 노바렌 그룹의 본사가 있다/);
  assert.match(text, /지어내지 마라/);
  assert.match(text, /봉수대 방송그룹의 본사가 있다/);
});

test('houses fight only within their circle, and Korea is as lively as the world', () => {
  const n = { wide: 0, home: 0 };
  for (const { all } of many(30, 60)) for (const e of all) if (['rumour', 'deal', 'smear', 'probe', 'pact'].includes(e.kind)) {
    const [a, b] = [C.houseOf(e.a), C.houseOf(e.b)];
    assert.ok((a.wide && b.wide) || C.countryOf(a.city) === C.countryOf(b.city), `${e.a} ${e.b}`);
    n[a.wide && b.wide ? 'wide' : 'home'] += 1;
  }
  assert.ok(n.home > n.wide * 0.7 && n.home < n.wide * 1.4, JSON.stringify(n));
});

test('a game from before the nine houses lets them in and keeps what was there', () => {
  const { state } = runTrial({ number: 3, days: 20 });
  const { open } = state.story;
  const old = structuredClone(state);
  const c = old.story.open.chaebol;
  for (const h of C.HOUSES.filter(x => !x.wide)) { delete c.f[h.id]; h.firms.forEach((_, i) => delete c.firms[`${h.id}-${i}`]); for (const key of Object.keys(c.ties)) if (key.split('|').includes(h.id)) delete c.ties[key]; }
  for (const key of ['bids', 'debts']) c[key] = c[key].filter(x => Object.values(x).every(v => typeof v !== 'string' || !C.houseOf(v) || C.houseOf(v).wide));
  Object.assign(c, { quarrel: null, ill: null, pacts: [] });
  for (const id of Object.keys(c.firms)) if (!c.f[c.firms[id]]) c.firms[id] = 'manjo';
  const before = structuredClone(old);
  const next = C.withHouses(old);
  assert.deepEqual(old, before, 'the given state is untouched');
  assert.equal(C.withHouses(next), next);
  const now = next.story.open.chaebol;
  assert.equal(Object.keys(now.f).length, 17);
  for (const id of Object.keys(c.f)) assert.deepEqual(now.f[id], c.f[id]);
  for (const id of Object.keys(c.firms)) assert.equal(now.firms[id], c.firms[id]);
  assert.equal(C.chaebolStatus(old.story.open).length, 17, 'also before it was let in');
  assert.ok(now.debts.every(d => d.due > 20));
  for (let d = 30; d < 60; d++) C.chaebolDay(next.story.open, d);
  assert.ok(open.chaebol.log.length);
});
