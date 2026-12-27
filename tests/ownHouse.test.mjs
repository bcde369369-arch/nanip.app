import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as C from '../js/core/chaebol.js';
import * as I from '../js/core/intrigue.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
/** Ten days in, a rich player, and one takeover under way. */
function at(gold = 100000, seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  const { open } = state.story;
  Object.assign(open, { spot: 'dongseong', piece: null, event: null, quiet: 9, hours: 12, step: 5 });
  for (let i = 0; i < 9; i++) O.dayAlone(state);
  Object.assign(open.chaebol, { bids: [{ by: 'greyhorn', from: 'manjo', firm: 'manjo-0', day: 10 }], debts: [], quarrel: null, ill: null });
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
import * as V from '../js/core/venture.js';
import * as G from '../js/core/ownHouse.js';
import { groupTrial } from '../js/core/groupTrial.js';
import { openDirective } from '../js/core/openDirective.js';

const gact = (s, how, id, roll) => { const choice = O.houseChoice(s, `g-${how}`, id); assert.ok(choice, `${how} ${id}`); return turn(s, choice, roll); };
const gno = (s, how, id) => assert.equal(O.houseChoice(s, `g-${how}`, id), null, `${how} ${id}`);
const g = s => s.story.open.venture.group;
/** Days go by for the group alone. */
const days = (s, n, tools = { gauge() {}, badge() {}, tell() {} }) => { for (let i = 0; i < n; i++) { s.story.open.hours += 24; G.groupDay(s, Math.floor((22 + s.story.open.hours) / 24) + 1, tools); } return s; };
const founded = (gold = 900000) => gact(act(act(at(gold), 'own', 'store'), 'own', 'guard'), 'found', '새벽상단');
const FIRM = 'manjo-1';
/** A company bought and voted for. */
const owner = () => gact(days(gact(founded(), 'take', FIRM), G.GROUP.READY), 'vote', 'fair');

test('a group needs two companies, a fee and a name that is nobody else\'s', () => {
  const s = act(at(), 'own', 'store');
  gno(s, 'found', '새벽상단');
  const t = act(s, 'own', 'guard');
  for (const name of ['', '가', '삼성물산', '한 화 그룹 이름이 너무 길다', '<b>나</b>', C.houseOf('manjo').name]) gno(t, 'found', name);
  const after = gact(t, 'found', ' 새벽상단 ');
  assert.equal(g(after).name, '새벽상단');
  assert.equal(after.gold, t.gold - G.GROUP.FEE);
  assert.equal(G.groupRank(after.story.open, after.gold), null);
});

test('with a group small companies grow and there is room for all of them', () => {
  no(act(at(), 'own', 'store'), 'grow', 'store');
  const s = founded();
  const t = act(s, 'grow', 'store');
  assert.equal(t.gold, s.gold - V.TRADES.store.price * V.GROW.cost[1]);
  assert.equal(t.story.open.venture.own.store.level, 2);
  const top = act(t, 'grow', 'store');
  no(top, 'grow', 'store');
  assert.equal(act(act(top, 'own', 'press'), 'own', 'clinic').story.open.venture.own.clinic.day > 0, true);
});

test('a company is announced, waited for, voted on, and then brings money', () => {
  const s = founded();
  const bid = gact(s, 'take', FIRM);
  assert.equal(bid.gold, s.gold - G.GROUP.KINDS.home.cost * (C.houseOf('manjo').wide ? G.GROUP.KINDS.wide.cost / G.GROUP.KINDS.home.cost : 1));
  gno(bid, 'vote', 'fair');
  gno(bid, 'take', 'manjo-0');
  const ready = days(bid, G.GROUP.READY);
  assert.ok(G.groupChoices(ready).some(c => c.act.id === 'fair'));
  const won = gact(ready, 'vote', 'fair');
  assert.equal(won.story.open.chaebol.firms[FIRM], V.ME);
  assert.ok(G.groupRank(won.story.open, won.gold) >= 1);
  assert.equal(g(won).rise >= 1, true);
  const had = won.gold;
  days(won, 1);
  assert.ok(won.gold > had);
  no(won, 'buy', `${FIRM}:1000`);
  assert.ok(!O.housesHere(won).money.firms.some(f => f.id === FIRM));
  // The world of the houses goes on around it
  for (let i = 0; i < 25; i++) O.dayAlone(won);
  assert.doesNotMatch(JSON.stringify(O.housesHere(won)), /NaN|undefined/);
});

test('a lost vote gives most of the money back, and the shares with it', () => {
  const s = act(founded(), 'buy', `${FIRM}:10000`);
  const { n } = s.story.open.venture.stakes[FIRM];
  assert.ok(G.costOf(s.story.open, FIRM) < G.GROUP.KINDS.wide.cost);
  const bid = days(gact(s, 'take', FIRM), G.GROUP.READY);
  assert.equal(bid.story.open.venture.stakes[FIRM], undefined);
  const { paid } = g(bid).bid;
  const had = bid.gold;
  const lost = gact(bid, 'vote', 'fair', { ...WIN, outcome: 'fail', d20: 2, total: 2 });
  assert.equal(lost.gold, had + Math.round(paid * G.GROUP.BACK));
  assert.equal(lost.story.open.venture.stakes[FIRM].n, n);
  assert.equal(g(lost).bid, null);
  const away = gact(s, 'take', FIRM);
  const before = away.gold;
  days(away, G.GROUP.LAST + 1);
  assert.equal(g(away).bid, null);
  assert.ok(away.gold >= before + Math.round(paid * G.GROUP.BACK));
});

test('the weak are easier, and the dirty way costs a name', () => {
  const s = founded();
  const { open } = s.story;
  const plain = G.voteOf(open, FIRM).dc;
  open.chaebol.quarrel = { house: 'manjo', day: 10 };
  open.chaebol.f.manjo.cash = 3;
  assert.equal(G.voteOf(open, FIRM).dc, plain - G.GROUP.ILL - G.GROUP.POOR);
  const ready = days(gact(founded(), 'take', FIRM), G.GROUP.READY);
  assert.ok(O.houseChoice(ready, 'g-vote', 'dirty').dc < O.houseChoice(ready, 'g-vote', 'fair').dc);
  const [fair, dirty] = ['fair', 'dirty'].map(id => gact(ready, 'vote', id));
  assert.ok(g(dirty).fame < g(fair).fame);
  assert.ok(dirty.story.open.intrigue.grudge.manjo > fair.story.open.intrigue.grudge.manjo);
});

test('the last company of a house is not for sale', () => {
  const s = founded();
  const { firms } = s.story.open.chaebol;
  for (const f of Object.keys(firms)) if (firms[f] === 'manjo' && f !== FIRM) firms[f] = 'greyhorn';
  gno(s, 'take', FIRM);
});

test('those who come for a company say so, and every answer ends it', () => {
  const raided = () => { const s = owner(); g(s).raid = { firm: FIRM, house: 'greyhorn', until: 99 }; return s; };
  const LOSS = { ...WIN, outcome: 'fail', d20: 2, total: 2 };
  assert.equal(gact(raided(), 'raid', 'fight').story.open.chaebol.firms[FIRM], V.ME);
  assert.equal(gact(raided(), 'raid', 'fight', LOSS).story.open.chaebol.firms[FIRM], 'greyhorn');
  assert.equal(gact(raided(), 'raid', 'pay').story.open.chaebol.firms[FIRM], V.ME);
  assert.equal(gact(raided(), 'raid', 'sell').story.open.chaebol.firms[FIRM], 'greyhorn');
  gno(raided(), 'raid', 'friend');
  const s = raided();
  s.story.open.intrigue = { ...s.story.open.intrigue, favour: { orbeline: 2 } };
  const t = gact(s, 'raid', 'friend');
  assert.equal(t.story.open.intrigue.favour.orbeline, 0);
  assert.equal(g(t).raid, null);
  assert.ok(O.openStatus(raided()).jobs.some(j => /인수 공격/.test(j.title)));
  const late = raided();
  g(late).raid.until = 1;
  days(late, 1);
  assert.equal(late.story.open.chaebol.firms[FIRM], 'greyhorn');
});

test('the way it is run is felt in the world and in the purse', () => {
  const run = policy => { const s = owner(); Object.assign(g(s), { policy, raided: 999 }); const had = s.gold; let world = 0; days(s, 6, { gauge: (k, l, by) => { world += by; }, badge() {}, tell() {} }); return { got: s.gold - had, world }; };
  const [people, quiet, money] = ['people', 'quiet', 'money'].map(run);
  assert.ok(people.got < quiet.got && quiet.got < money.got);
  assert.ok(people.world > 0 && quiet.world === 0 && money.world < 0);
  const s = gact(owner(), 'policy', 'people');
  gno(s, 'policy', 'money');
});

test('the writer and the last page know of it, and old games are left alone', () => {
  const s = owner();
  assert.match(G.groupDirective(s), /새벽상단/);
  assert.match(openDirective(adventureWorld(WORLDS[0], s), s, { kind: 'open', act: { type: 'wait' }, fx: {} }, null), /새벽상단/);
  assert.match(G.groupAfter(s.story.open), /새벽상단/);
  const old = at();
  assert.equal(G.groupDirective(old), '');
  assert.equal(G.groupAfter(old.story.open), '');
  days(old, 3);
  assert.equal(G.groupOf(old.story.open), null);
});

test('a trial is the same every time, and somebody makes it onto the list', () => {
  const trial = groupTrial({ number: 2, days: 25 });
  assert.deepEqual(trial, groupTrial({ number: 2, days: 25 }));
  assert.doesNotMatch(JSON.stringify(trial.log), /undefined|NaN/);
  assert.ok([1, 2, 3].some(number => groupTrial({ number, days: 25 }).rank));
});
