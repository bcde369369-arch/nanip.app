import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { ART_GRADES, HEART_ARTS } from '../js/core/heartArts.js';
import { FEELINGS, MAKERS } from '../js/core/artMakers.js';
import { BOOK_PRICES } from '../js/core/bookTrade.js';
import * as E from '../js/core/engraving.js';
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
/** Most weeks the back room is empty. This is a week with at least so many books of 심법 in it. */
const stocked = (state, count = 1) => { const { open } = state.story; for (open.seed = 1; E.goodsAt(open.seed, 'seomun', E.periodOf(open)).length < count;) open.seed += 1; O.refresh(state); return state; };
/** Somebody standing at the stall of 서문시장, with two books on it. */
function atMarket(seed = 5, gold = 5000000) {
  const rng = rngOf(seed);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  Object.assign(state.story.open, { spot: 'seomun', event: null, quiet: 9, hours: 40 });
  state.gold = gold;
  state.story.trade = { heard: "dusik" };
  return stocked(state, 2);
}
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const artOf = id => HEART_ARTS.find(a => a.id === id);
const clean = s => { s.story.open.event = null; s.story.open.quiet = 9; return s; };

test('every art has somebody who made it and three memories', () => {
  for (const art of HEART_ARTS) {
    const maker = E.makerOf(art);
    assert.ok(FEELINGS[maker.feeling] && maker.lost, art.name);
    assert.ok(maker.memories.every(m => m && m.length > 30), art.name);
    const at = E.memoryStages(art);
    assert.ok(at[0] < at[1] && at[1] < at[2] && at[2] === art.stages, art.name);
  }
  assert.equal(MAKERS.length, 48);
  for (const m of MAKERS) assert.ok(HEART_ARTS.some(a => E.makerOf(a).name === m.name), m.name);
});

test('memories come one after the other, and the last one eases every heart', () => {
  const art = HEART_ARTS.find(a => a.grade === 'mid' && E.makerOf(a).feeling === 'grudge');
  assert.equal(E.nextMemory(art, 1), null);
  assert.deepEqual([0, 1, 2].map(seen => E.nextMemory(art, art.stages, seen).by), [0, FEELINGS.grudge.second, FEELINGS.grudge.last]);
  assert.equal(E.nextMemory(art, art.stages, 3), null);
  for (const f of Object.values(FEELINGS)) assert.ok(f.last > 0 && f.second + f.last > 0);
});

test('a memory comes up in the game once, also in a game from before there were any', () => {
  let state = atMarket();
  const art = HEART_ARTS.find(a => a.grade === 'low' && a.fill === '말없이 앉아 숨을 고를 때 찬다');
  state.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [art.id]: { n: 2, points: 0 } } };
  state.mp = 10;
  const next = turn(state, O.plainChoice('기다린다', 'wait'));
  assert.match(said(next), /새겨진 기억 1\/3/);
  assert.equal(H.memoriesOf(next, art), 1);
  assert.ok(next.log.some(l => l.text?.includes(E.makerOf(art).first)));
  assert.doesNotMatch(said(turn(clean(structuredClone(next)), O.plainChoice('기다린다', 'wait'))), /새겨진 기억/);
});

test('the stall is mostly empty, the same for the same days, sells no art for a single heir, and nothing twice', () => {
  let all = 0;
  for (let seed = 1; seed <= 400; seed++) for (const period of [0, 1, 7]) {
    const goods = E.goodsAt(seed, 'seomun', period);
    assert.deepEqual(goods, E.goodsAt(seed, 'seomun', period));
    assert.equal(new Set(goods.map(g => g.id)).size, goods.length);
    all += goods.length;
    assert.ok(goods.every(g => g.price > 0 && !['peak', 'sole'].includes(artOf(g.id).grade) && g.price >= 10000));
  }
  assert.ok(all > 0 && all / 1200 < 0.3, 'less than one in three weeks');
});

test('buying takes the money, brings the art and leaves an empty book', () => {
  const state = atMarket();
  const { art, price } = O.stallHere(state).goods[0];
  const meta = O.dealAt(state, 'buy', art.id);
  const next = turn(state, meta);
  assert.equal(next.gold, state.gold - price);
  assert.ok(next.story.hearts.known.includes(art.id));
  assert.match(said(next), new RegExp(`새 심법: ${art.name}`));
  assert.ok(next.log.some(l => l.text?.includes('책은 빈 종이가 되어 있다')));
  assert.equal(E.stallOf(clean(next), O.spotOf(next.story.open, 'seomun')).goods.some(g => g.art.id === art.id), false);
  assert.equal(O.dealAt({ ...state, gold: 0 }, 'buy', art.id), null);
});

test('asking for the story lowers the price, once; a refusal does not', () => {
  const state = atMarket();
  const { art, price } = O.stallHere(state).goods[1];
  const heard = clean(turn(state, O.dealAt(state, 'ask', art.id)));
  const item = O.stallHere(heard).goods.find(g => g.art.id === art.id);
  assert.ok(item.price < price && item.heard);
  assert.equal(O.dealAt(heard, 'ask', art.id), null);
  assert.equal(O.dealAt(heard, 'buy', art.id).path, null);
  const not = clean(turn(state, O.dealAt(state, 'ask', art.id), LOSS));
  assert.equal(O.stallHere(not).goods.find(g => g.art.id === art.id).price, price);
});

test('stealing brings the art and trouble; caught, the stall shuts until the goods change', () => {
  const state = atMarket();
  const { art } = O.stallHere(state).goods[0];
  const heat = state.story.open.heat;
  const got = turn(state, O.dealAt(state, 'steal', art.id));
  assert.ok(got.story.hearts.known.includes(art.id) && got.gold === state.gold && got.story.open.heat > heat);
  const caught = clean(turn(state, O.dealAt(state, 'steal', art.id), LOSS));
  assert.ok(!caught.story.hearts.known.includes(art.id));
  assert.equal(O.stallHere(caught).closed, 'shut');
  assert.equal(O.dealAt(caught, 'buy', art.id), null);
  caught.story.open.hours += 24 * E.MARKET.DAYS;
  assert.equal(O.stallHere(caught).closed, '');
});

test('an engraving that is given away is gone with all that was reached, and the only one never comes back', () => {
  const state = atMarket();
  const [main, high] = ['low', 'high'].map(grade => HEART_ARTS.find(a => a.grade === grade));
  state.story.hearts = { main: main.id, known: [main.id, high.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [high.id]: { n: 4, points: 1 } }, memories: { [high.id]: 1 } };
  assert.equal(O.dealAt(state, 'sell', main.id), null); // Not the one in use
  const next = turn(state, O.dealAt(state, 'sell', high.id));
  assert.ok(next.gold > state.gold);
  assert.deepEqual([next.story.hearts.known, next.story.hearts.stages[high.id], next.story.hearts.memories[high.id]], [[main.id], undefined, undefined]);
  assert.ok(E.isTaken(next, high.id));
});

test('what is sold for never pays for buying it again', () => {
  for (let seed = 1; seed <= 400; seed++) for (const { id, price } of E.goodsAt(seed, 'seomun', 3)) assert.ok(price * E.MARKET.HEARD * E.MARKET.FRIEND > BOOK_PRICES[artOf(id).grade] * E.MARKET.SELL);
});

test('the only one left lying on the stall is bought by somebody else', () => {
  let found = null;
  const state = atMarket();
  for (let seed = 1; !found && seed < 5000; seed++) {
    state.story.open.seed = seed;
    const only = O.stallHere(state)?.goods.find(g => E.isOnly(g.art));
    if (only) found = { state, only };
  }
  const seen = clean(turn(found.state, O.plainChoice('기다린다', 'wait')));
  seen.story.open.hours += 24 * E.MARKET.DAYS;
  const later = turn(seen, O.plainChoice('기다린다', 'wait'));
  assert.ok(E.isTaken(later, found.only.art.id));
  assert.match(said(later), /다른 사람에게 새겨졌다/);
});

test('there is no stall elsewhere, for an enemy of the market, or in the middle of something', () => {
  const state = atMarket();
  assert.ok(O.stallHere(state));
  const away = structuredClone(state); away.story.open.spot = 'temple';
  assert.equal(O.stallHere(away), null);
  const foe = structuredClone(state); foe.factions.find(f => f.id === 'market').rep = -40;
  assert.equal(O.stallHere(foe).closed, 'foe');
  const busy = structuredClone(state); busy.story.open.event = { type: 'creature' };
  assert.equal(O.stallHere(busy), null);
  assert.ok(Object.keys(ART_GRADES).length === 5 && H.heartDirective(state).length);
});
