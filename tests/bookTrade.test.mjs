import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import { moneyText } from '../js/core/money.js';
import * as T from '../js/core/bookTrade.js';
import * as E from '../js/core/engraving.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
function at(spot, seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot, piece: null, event: null, quiet: 9, hours: 40 });
  O.refresh(state);
  return state;
}
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const told = state => state.log.filter(l => l.type === 'narrator' && l.turn === state.turn).map(l => l.text).join('\n');
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; return s; };
const talk = (who, text = '말을 건다.') => ({ text, tag: 'open', act: { type: 'talk', who, press: true }, roll: true, stat: 'INF', dc: 10, path: 'human', foe: null, duel: null });
const low = HEART_ARTS.filter(a => a.grade === 'low');
/** Most weeks the back room is empty. This is one with a book of 심법 in it. */
const stocked = state => { const { open } = state.story; for (open.seed = 1; !E.goodsAt(open.seed, 'seomun', E.periodOf(open)).length;) open.seed += 1; O.refresh(state); return state; };
const knowing = state => { state.story.trade = { heard: 'dusik' }; return state; };
const servant = (id, size) => ({ id, name: `혼 ${id}`, size, awake: false, loyal: false, story: '', skill: { name: '힘', mpCost: 5 } });

test('money is told in 억 and 만', () => {
  assert.deepEqual([79, 10000, 23000, -120500, 0, 1000000].map(moneyText), ['79만 원', '1억 원', '2억 3,000만 원', '-12억 500만 원', '0만 원', '100억 원']);
});

test('the back room is not there for somebody who does not know of it', () => {
  const state = stocked(at('seomun'));
  state.gold = 9999999;
  assert.ok(!T.knowsTrade(state));
  assert.equal(O.stallHere(state), null);
  assert.equal(O.dealAt(state, 'spell', 'm1'), null);
  assert.match(T.tradeDirective(state), /아직 그런 거래가 있는 줄 모른다/);
  for (const change of [s => knowing(s), s => { s.factions.find(f => f.id === 'market').rep = T.TRADE.REP; }, s => { s.story.magic = { books: [{ id: 'm1' }], taught: [], casts: 0, looks: 0 }; }, s => { s.story.hearts = { main: low[0].id, known: [low[0].id] }; }]) {
    const s = structuredClone(state); change(s);
    assert.ok(O.stallHere(s)?.goods.length);
  }
});

test('somebody who trusts the player tells of it, others know only tales', () => {
  const state = at('home');
  const who = state.npcs.find(n => n.isAlive && !n.young && !['sujeong', 'dusik'].includes(n.id) && (n.stats?.ARC || 0) < 14);
  who.trust = 5;
  const not = turn(state, talk(who.id, `${who.name}에게 무공서가 어디 있는지 묻는다.`));
  assert.ok(!T.knowsTrade(not));
  assert.match(told(not), /무공서요|가짜 영상|약장수/);
  who.trust = T.TRADE.TRUST;
  state.story.hearts = { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [who.id], tries: 0 };
  const yes = turn(state, talk(who.id));
  assert.ok(T.knowsTrade(yes));
  assert.match(said(yes), /뒷방을 알게 됨/);
  assert.doesNotMatch(said(turn(calm(yes), talk(who.id))), /뒷방을 알게 됨/);
});

test('things on the scale count, money fills up, and nothing false or missing passes', () => {
  const state = knowing(at('seomun'));
  state.gold = 500;
  state.story.trade.lumps = { 2: 2, 3: 1 };
  assert.equal(T.weighPay(state, 20000, []).short, 19500);
  assert.deepEqual([T.weighPay(state, 16200, ['lump:2:0', 'lump:2:1']).gold, T.weighPay(state, 16200, ['lump:2:0', 'lump:2:0']).short], [200, 7700]);
  assert.equal(T.weighPay(state, 100, ['lump:3:0']).gold, 0);
  assert.equal(T.weighPay(state, 100, ['lump:4:0']), null);
  assert.equal(T.weighPay(state, 100, ['soul:none']), null);
});

test('paying with a servant, a lump, an art and a book takes them away, and the one in use stays', () => {
  const state = knowing(stocked(at('seomun')));
  state.gold = 50000;
  state.story.trade.lumps = { 2: 2 };
  state.story.hearts = { main: low[0].id, known: [low[0].id, low[1].id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [low[1].id]: { n: 3, points: 0 } } };
  state.story.magic = { books: [{ id: 'm3' }], taught: [], casts: 0, looks: 0 };
  state.story.souls.servants.push(servant('a', 'grudge'), { ...servant('b', 'king'), foe: 'x' });
  const keys = T.offersOf(state).map(o => o.key);
  assert.deepEqual(keys.sort(), ['art:' + low[1].id, 'book:m3', 'lump:2:0', 'lump:2:1', 'soul:a'].sort());
  const { art, price } = O.stallHere(state).goods[0];
  const give = ['art:' + low[1].id, 'book:m3', 'lump:2:0', 'soul:a'];
  const act = O.dealAt(state, 'buy', art.id, give);
  assert.equal(act.path, 'demon');
  const next = turn(state, act);
  assert.equal(next.gold, state.gold - Math.max(0, price - (6000 + 6000 + 8000 + 5000)));
  assert.deepEqual([next.story.trade.lumps[2], next.story.magic.books.length, next.story.souls.servants.map(s => s.id)], [1, 0, ['b']]);
  assert.deepEqual(next.story.hearts.known, [low[0].id, art.id]);
  assert.equal(state.story.trade.lumps[2], 2, 'the given state is untouched');
});

test('an act that names things the player does not have buys nothing', () => {
  const state = knowing(stocked(at('seomun')));
  state.gold = 10;
  const { art } = O.stallHere(state).goods[0];
  const next = turn(state, { text: '산다.', tag: 'open', act: { type: 'deal', how: 'buy', art: art.id, give: ['lump:4:0'] }, roll: false, path: null, foe: null, duel: null });
  assert.ok(!next.story.hearts.known.length && next.gold === 10);
});

test('selling an art brings much money and people who heard of it', () => {
  const state = knowing(at('seomun'));
  state.story.hearts = { main: low[0].id, known: [low[0].id, low[1].id], used: 0, taken: 0, grown: 0, taught: [], tries: 0 };
  const next = turn(state, O.dealAt(state, 'sell', low[1].id));
  assert.ok(next.gold >= 6000 && next.story.open.heat >= state.story.open.heat + 2);
});

test('the first book takes many tries, and a later one is rarer still', () => {
  const tries = Array.from({ length: 300 }, (_, i) => i);
  const never = tries.slice(0, 10).reduce((p, i) => p * (1 - T.findOdds(i, false)), 1);
  assert.ok(never > 0.75, 'ten tries mostly bring nothing');
  assert.ok(tries.every(i => T.findOdds(i, false) <= T.RARE.MOST) && T.findOdds(99, true) === T.RARE.LATER);
});

test('what comes through a gate leaves a lump behind when it is beaten', () => {
  const state = at('dongseong');
  const met = turn(state, { text: '금으로 다가간다.', tag: 'open', act: { type: 'gate' }, roll: false, path: null, foe: null, duel: null });
  const way = met.choices.find(c => c.act?.type === 'event' && c.roll !== false) || met.choices[0];
  const next = turn(met, way);
  assert.match(said(next), /응어리를 얻음/);
  assert.equal(Object.values(next.story.trade.lumps).reduce((a, b) => a + b, 0), 1);
});
