import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as C from '../js/core/chaebol.js';
import * as I from '../js/core/intrigue.js';
import * as O from '../js/core/openWorld.js';
import * as V from '../js/core/venture.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
/** Ten days in, a rich player, and one takeover under way. */
function at(gold = 100000, seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  const { open } = state.story;
  Object.assign(open, { spot: 'dongseong', piece: null, event: null, quiet: 9, hours: 12 + 24 * 9, step: 5 });
  C.chaebolDay(open, 3);
  Object.assign(open.chaebol, { bids: [{ by: 'greyhorn', from: 'manjo', firm: 'manjo-0', day: 10 }], debts: [], quarrel: null, ill: null });
  open.war ||= { cities: {}, marks: { savior: 0, conqueror: 0, watcher: 0 }, called: null, saved: [], left: [], homes: {}, start: 2, lost: 0 };
  state.gold = gold;
  O.refresh(state);
  return state;
}
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; O.refresh(s); return s; };
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return calm(executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state);
};
const act = (s, how, id, roll) => { const choice = O.houseChoice(s, `v-${how}`, id); assert.ok(choice, `${how} ${id}`); return turn(s, choice, roll); };
const no = (s, how, id) => assert.equal(O.houseChoice(s, `v-${how}`, id), null, `${how} ${id}`);
const tools = { gauge() {}, badge() {}, tell() {} };

test('shares are bought and sold at the price shown, less the fee', () => {
  const s = at();
  const price = V.priceOf(s.story.open, 'manjo-0');
  const bought = act(s, 'buy', 'manjo-0:10000');
  const { n, paid } = bought.story.open.venture.stakes['manjo-0'];
  assert.equal(n, Math.floor(10000 / price));
  assert.equal(s.gold - bought.gold, paid);
  const now = V.priceOf(bought.story.open, 'manjo-0');
  const half = act(bought, 'half', 'manjo-0');
  assert.equal(half.story.open.venture.stakes['manjo-0'].n, n - Math.floor(n / 2));
  const sold = act(bought, 'sell', 'manjo-0');
  assert.equal(sold.gold - bought.gold, Math.floor(n * now * (1 - V.MARKET.FEE)));
  assert.equal(sold.story.open.venture.stakes['manjo-0'], undefined);
});

test('no more than one has, no more than the limit, nothing made up', () => {
  no(at(500), 'buy', 'manjo-0:1000');
  let s = at();
  for (const id of ['manjo-0:7', 'manjo-0:-5000', 'nobody-0:1000', 'manjo-0', '']) no(s, 'buy', id);
  no(s, 'sell', 'manjo-0');
  for (let i = 0; i < 3; i++) s = act(s, 'buy', 'manjo-0:10000');
  assert.equal(O.houseChoice(s, 'v-buy', 'manjo-0:10000'), null);
  const forged = turn(s, { ...O.plainChoice('판다', 'wait'), act: { type: 'venture', how: 'sell', id: 'novaren-0' } });
  assert.equal(forged.gold, s.gold);
});

test('a price moves only with the houses: the same world gives the same price, whoever holds the shares', () => {
  const run = holds => { const open = { seed: 9, hours: 0, piece: null, war: { cities: {} } }; const st = { gold: 0, story: { open } }; for (let day = 3; day < 25; day++) { V.ventureDay(st, day, C.chaebolDay(open, day), tools); if (holds && day === 5) open.venture.stakes = { 'manjo-0': { n: 10, paid: 100 } }; } return Object.keys(C.FIRMS).map(f => V.priceOf(open, f)); };
  assert.deepEqual(run(false), run(true));
});

test('events move prices the way the page says, and the jump calms down', () => {
  const s = at();
  const { open } = s.story;
  V.ventureDay(s, 11, [], tools);
  const before = V.priceOf(open, 'manjo-0');
  V.ventureDay(s, 12, [{ kind: 'won', a: 'greyhorn', b: 'manjo', firm: 'manjo-0' }], tools);
  const high = V.priceOf(open, 'manjo-0');
  assert.ok(high > before * 1.25);
  for (let day = 13; day < 40; day++) V.ventureDay(s, day, [], tools);
  assert.ok(Math.abs(V.priceOf(open, 'manjo-0') - before) < before * 0.05);
  for (const kind of Object.keys(C.CHAEBOL_NEWS)) assert.ok(V.MOVES[kind], kind);
});

test('reading the signs pays better than buying blindly', () => {
  const sums = { good: [], blind: [] };
  for (let seed = 1; seed <= 120; seed++) {
    const open = { seed, hours: 0, piece: null, war: { cities: {} } };
    const st = { gold: 0, story: { open } };
    const wait = [];
    for (let day = 3; day <= 24; day++) {
      V.ventureDay(st, day, C.chaebolDay(open, day), tools);
      for (const w of wait.filter(w => w.day === day)) sums[w.how].push(V.priceOf(open, w.firm) * (1 - V.MARKET.FEE) / w.price - 1);
      if (day > 22) continue;
      for (const b of open.chaebol.bids) if (b.day === day && C.oddsOf(open.chaebol, b.by, b.from) > 0.6) wait.push({ how: 'good', day: day + 2, firm: b.firm, price: V.priceOf(open, b.firm) });
      const firm = Object.keys(C.FIRMS)[(seed * 7 + day) % 24];
      wait.push({ how: 'blind', day: day + 2, firm, price: V.priceOf(open, firm) });
    }
  }
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(mean(sums.good) > 0.05, `${mean(sums.good)}`);
  assert.ok(mean(sums.blind) < 0, `${mean(sums.blind)}`);
});

test('a company brings money every day, is one of its kind, and is sold for less', () => {
  let s = act(at(), 'own', 'store');
  assert.equal(100000 - s.gold, V.TRADES.store.price);
  no(s, 'own', 'store');
  const { gold } = s;
  V.ventureDay(s, 11, [], tools);
  assert.equal(s.gold - gold, V.TRADES.store.day);
  s = act(act(s, 'own', 'press'), 'own', 'clinic');
  no(s, 'own', 'guard');
  const sold = act(s, 'drop', 'store');
  assert.equal(sold.gold - s.gold, V.TRADES.store.price * V.OWN.RESALE);
});

test('each company does what it promises', () => {
  const s = at(200000);
  s.story.open.venture = { ...structuredClone(act(s, 'own', 'press').story.open.venture) };
  const { open } = s.story;
  const { city } = O.spotOf(open, open.spot);
  Object.assign(open.venture.own, { clinic: { city, day: 9, shut: 0 }, rescue: { city, day: 9, shut: 0 }, guard: { city, day: 9, shut: 0 } });
  open.heat = 3;
  let calmed = 0;
  V.ventureDay(s, 12, [], { ...tools, gauge: (key, label, by) => { calmed += by; } });
  assert.equal(open.heat, 2);
  assert.equal(calmed, 1);
  assert.equal(V.holdHelp(open, city), V.OWN.RESCUE);
  assert.equal(V.guardHelp(open), V.OWN.GUARD);
  open.war.cities[city] = { by: 'legion', state: 'held', day: 12 };
  assert.equal(V.guardHelp(open), 0, 'closed while the city is held');
  delete open.war.cities[city];
  const { fame } = open.chaebol.f.novaren;
  const printed = act(calm(s), 'print', 'novaren');
  assert.equal(printed.story.open.chaebol.f.novaren.fame, fame - V.OWN.PRINT_FAME);
  assert.equal(I.grudgeOf(printed.story.open, 'novaren'), V.OWN.PRINT_GRUDGE);
  no(printed, 'print', 'manjo');
});

test('a house that wants the company says so first, and every answer ends it', () => {
  const make = () => { const s = act(at(), 'own', 'store'); s.story.open.venture.squeeze = { id: 'store', house: 'nujair', until: 12 }; return calm(s); };
  const s = make();
  assert.equal(s.story.open.scene.choices.filter(c => c.act?.how === 'squeeze').length, 3);
  assert.ok(O.openStatus(s).jobs.some(j => /매각 요구서/.test(j.title)));
  no(s, 'drop', 'store');
  const paid = act(s, 'squeeze', 'pay');
  assert.equal(s.gold - paid.gold, V.TRADES.store.price * V.OWN.SETTLE);
  const sold = act(s, 'squeeze', 'sell');
  assert.equal(sold.gold - s.gold, V.TRADES.store.price);
  assert.equal(sold.story.open.venture.own.store, undefined);
  assert.equal(act(s, 'squeeze', 'fight').story.open.venture.own.store.shut, 0);
  assert.ok(act(s, 'squeeze', 'fight', LOSS).story.open.venture.own.store.shut > 10);
  for (const end of [paid, sold]) assert.equal(end.story.open.venture.squeeze, null);
  const heard = [];
  V.ventureDay(s, 13, [], { ...tools, tell: title => heard.push(title) });
  assert.deepEqual(heard, ['점검 중']);
  const seen = new Set();
  for (let seed = 1; seed < 30; seed++) { const x = make(); x.story.open.seed = seed; x.story.open.venture.squeeze = null; V.ventureDay(x, 15, [], { ...tools, tell: title => seen.add(title) }); }
  assert.ok(seen.has('매각 요구서'));
});

test('money can hold a line or break it, and the world gives the player a name for it', () => {
  const s = at();
  const { open } = s.story;
  const id = 'FR0';
  open.war.cities[id] = { by: 'legion', state: 'siege', day: 10 };
  const kept = act(s, 'hold', id);
  const broken = act(s, 'break', id);
  assert.equal(V.holdHelp(kept.story.open, id), V.FUND.HOLD);
  assert.equal(V.holdHelp(broken.story.open, id), -V.FUND.HOLD);
  assert.ok(kept.story.open.war.marks.savior > broken.story.open.war.marks.savior);
  assert.ok(broken.story.open.war.marks.conqueror > kept.story.open.war.marks.conqueror);
  no(kept, 'break', id);
  no(s, 'hold', 'JP0');
  const home = O.spotOf(open, open.spot).city;
  open.war.cities[home] = { by: 'legion', state: 'siege', day: 10 };
  no(s, 'break', home);
});

test('money behind one side of a takeover helps it, and the other side remembers', () => {
  const s = at();
  const by = act(s, 'back', 'manjo-0:by');
  assert.equal(by.story.open.chaebol.bids[0].push, V.FUND.PUSH);
  assert.equal(I.grudgeOf(by.story.open, 'manjo'), V.FUND.GRUDGE);
  assert.equal(act(s, 'back', 'manjo-0:from').story.open.chaebol.bids[0].push, -V.FUND.PUSH);
  no(by, 'back', 'manjo-0:from');
});

test('rebuilding steadies the world once in two days', () => {
  const s = at();
  s.story.stability = 40;
  const built = act(s, 'build', 'home');
  assert.ok(built.story.stability >= 40 + V.FUND.STABLE);
  no(built, 'build', 'home');
});

test('a save from before the market goes on, and nothing changes for those who keep their money', () => {
  const s = at(1000);
  assert.equal(s.story.open.venture, undefined);
  assert.equal(O.housesHere(s).money.firms.length, 230);
  assert.equal(turn(s, O.plainChoice('기다린다', 'wait')).gold, 1000);
  s.story.open.event = { type: 'x', ways: [] };
  no(s, 'buy', 'manjo-0:1000');
  s.story.open.event = null;
  for (const t of Object.values(V.TRADES)) assert.ok(!/[{}]|undefined/.test(t.text));
});
