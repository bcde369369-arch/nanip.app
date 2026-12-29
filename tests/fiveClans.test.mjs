import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as C from '../js/core/fiveClans.js';
import { CLANS, CLAN_WORDS } from '../js/core/clanStory.js';
import { beastStatus } from '../js/core/livingBeasts.js';
import { newWorld } from '../js/core/livingTrial.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { isGone } from '../js/core/livingFactions.js';
import { powerMap, powerCard } from '../js/core/powerMap.js';
import { getCity } from '../js/core/earthAtlas.js';
import { openDirective } from '../js/core/openDirective.js';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld } from '../js/core/adventure.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3, 4].map(number => watchTrial({ number, days: 60 }));
/** A world where the player stands in the city of a hunt. */
function camp() {
  const { state } = structuredClone({ state: worlds[0].state });
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 0 });
  open.war.cities = {};
  open.clans.hunt = null;
  Object.assign(open.clans, { kept: [], past: [], met: {}, secret: {}, done: {}, gift: {}, rest: {} });
  open.wilds.list = [{ id: 'w900', k: 0, c: 'KR2', born: 2, p: 60, ate: 1, marks: [], won: 0, name: '검은 종', named: 9 }];
  open.clans.hunt = { b: 'w900', name: '검은 종', c: 'KR2', day: Math.floor((22 + open.hours) / 24) + 1, last: 0, in: { namgung: 40, tang: 70, zhuge: 50, hwangbo: 30, gold: 20, mo: 25 }, you: {} };
  open.spot = 'KR2:center';
  O.refresh(state);
  return state;
}
const day = state => Math.floor((22 + state.story.open.hours) / 24) + 1;
const repOf = (state, id) => state.factions.find(f => f.id === id).rep;

test('five houses come out, quarrel over beasts and end each hunt one way, the same way every time', () => {
  assert.deepEqual(watchTrial({ number: 2, days: 60 }).open.clans, worlds[1].open.clans);
  const ways = new Set();
  for (const { open, state, wire } of worlds) {
    assert.equal(state.factions.filter(f => CLANS[f.id]).length, 6);
    assert.ok(open.clans.n >= 2 && open.clans.n <= 9, `${open.clans.n} hunts`);
    for (const p of open.clans.past) { ways.add(p.how); assert.ok(p.days <= C.CLAN.DAYS); }
    for (const x of wire.filter(l => l.k === 'clan')) assert.doesNotMatch(x.t, /undefined|\{|null/);
    for (const id of C.CLAN_IDS) assert.ok(!isGone(open, id) && open.powers.f[id]);
    assert.ok(JSON.stringify(open.clans).length < 9000);
    assert.equal(JSON.stringify(JSON.parse(JSON.stringify(open.clans))), JSON.stringify(open.clans));
  }
  assert.ok(ways.has('won'));
});

test('they have a seat, a colour, a sign on the map and a line in the directive, and the old seats stay where they were', () => {
  const { state } = worlds[0];
  const map = powerMap(state);
  for (const id of C.CLAN_IDS) {
    assert.equal(map.seats.filter(s => s.id === id && s.city.id === CLANS[id].city).length, 1);
    assert.equal(powerCard(state, map, id).name, CLANS[id].name);
    assert.ok(existsSync(`assets/map/${id}.svg`) || existsSync(`assets/map/${id}.webp`));
    assert.equal(O.spotOf(state.story.open, C.seatId(id)).name, CLANS[id].place);
  }
  const without = structuredClone(state);
  delete without.story.open.clans;
  assert.deepEqual(powerMap(without).seats, map.seats.filter(s => !CLANS[s.id]));
  const inCamp = camp();
  assert.match(openDirective(adventureWorld(WORLDS[0], inCamp), inCamp, { kind: 'open', act: { type: 'wait' }, fx: {} }, null), /여섯 가문의 천막/);
});

test('one side is helped, the others remember, and the one who gets there has its way', () => {
  const state = camp();
  const { open } = state.story;
  const choice = C.clanChoices(state, O.spotOf(open, open.spot))[0];
  assert.equal(choice.act.how, 'camp');
  const event = C.campEvent(state);
  assert.equal(event.ways.filter(w => w.clan).length, 6);
  assert.doesNotMatch(JSON.stringify(event), /undefined|\{b|\{c/);
  const way = event.ways.find(w => w.clan === 'tang');
  const before = C.CLAN_IDS.map(id => repOf(state, id));
  const { deltas, news } = C.clanAfter(state, C.judgeCamp(event, { way, success: true }).five, day(state));
  assert.equal(news[0].won, 'tang');
  assert.equal(open.clans.hunt, null);
  assert.equal(open.clans.kept[0].beast.name, '검은 종');
  assert.equal(beastStatus(open).named.length, 0);
  C.CLAN_IDS.forEach((id, i) => assert.ok(id === 'tang' ? repOf(state, id) > before[i] : repOf(state, id) < before[i]));
  assert.ok(deltas.length);
  assert.equal(C.clanChoices(state, O.spotOf(open, open.spot)).length, 0);
});

test('a failed step helps nobody, a trick halves them all, and the one who signs is paid', () => {
  const state = camp();
  const event = C.campEvent(state);
  const { hunt } = state.story.open.clans;
  C.clanAfter(state, C.judgeCamp(event, { way: event.ways.find(w => w.clan === 'namgung'), success: false }).five, day(state));
  assert.equal(hunt.in.namgung, 40 - C.CLAN.SLIP);
  assert.equal(C.clanChoices(state, O.spotOf(state.story.open, 'KR2:center')).length, 0, 'once a day');
  C.clanAfter(state, C.judgeCamp(event, { way: event.ways.find(w => w.trick), success: true }).five, day(state));
  assert.equal(hunt.in.tang, 35);
  assert.equal(C.judgeCamp(event, { way: event.ways.find(w => w.clan === 'gold'), success: true }).gold, C.CLAN.PAY);
  const taken = C.huntTaken(state, 'w900', day(state), 'slain');
  assert.match(taken.news.t, /여섯 가문보다 먼저/);
  assert.equal(state.story.open.clans.past[0].how, 'yours');
});

test('what was kept comes back larger, once, under its own name', () => {
  const state = camp();
  const { open } = state.story;
  C.winHunt(open, 100, 'zhuge');
  let back = null;
  for (let d = 101; d < 700 && !back; d++) { open.clans.last = d; back = C.clanDay(open, d, { here: 'KR2' }).find(n => n.a === 'lord'); }
  assert.ok(back);
  assert.equal(open.clans.kept.length, 0);
  assert.equal(open.wilds.list.find(b => b.name === '검은 종').p, 60 + C.CLAN.STRONGER);
  assert.ok(!open.wilds.fallen.some(b => b.n === '검은 종'));
});

test('a head is met, a secret seen, then kept or told; the gift comes once and never from those laid bare', () => {
  for (const id of C.CLAN_IDS) for (const end of ['keeps', 'tells']) {
    const state = camp();
    const { open } = state.story;
    open.spot = C.seatId(id);
    const spot = O.spotOf(open, open.spot);
    const f = state.factions.find(x => x.id === id);
    const step = how => { const r = C.judgeClan(state, { type: 'five', how, id }, true, spot); assert.ok(r.fx.five, how); C.clanAfter(state, r.fx.five, 50); assert.doesNotMatch(r.tell, /undefined|\{/); return r; };
    f.rep = 0;
    assert.ok(!C.judgeClan(state, { type: 'five', how: 'peek', id }, true, spot).fx.five, 'not before the head was met');
    step('meet');
    f.rep = C.CLAN.ASK;
    step('peek');
    f.rep = 30;
    const { power } = open.powers.f[id];
    step(end);
    if (end === 'tells') { assert.ok(f.rep < 0 && open.powers.f[id].power < power); f.rep = 90; assert.equal(C.clanChoices(state, spot).length, 0); continue; }
    const stats = { ...state.stats };
    f.rep = 60;
    const got = step('gift');
    assert.ok(got.fx.gold || Object.keys(stats).some(k => state.stats[k] > stats[k]) || Math.max(...Object.values(stats)) === 20);
    assert.ok(!C.clanChoices(state, spot).some(c => c.act.how === 'gift'));
  }
});

test('the texts are whole and none is said twice', () => {
  const all = [];
  for (const c of Object.values(CLANS)) all.push(c.about, c.desc, c.joins, ...c.works, c.ends, c.offer.win, c.offer.lose, c.meet, c.peek.win, c.peek.lose, c.keeps, c.tells, c.news, c.gift.text, c.ambush);
  for (const x of Object.values(CLAN_WORDS)) all.push(...(typeof x === 'string' ? [x] : Array.isArray(x) ? x : Object.values(x).flat()));
  assert.equal(new Set(all).size, all.length);
  for (const t of all) assert.ok(t && t.length > 15);
  assert.doesNotMatch(readFileSync('js/core/fiveClans.js', 'utf8'), /Math\.random|Date\.now|fetch\(/);
  assert.ok(existsSync('assets/news/clans.webp') && getCity(CLANS.tang.city).name === '청두');
});
