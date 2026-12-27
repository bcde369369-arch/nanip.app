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
/** Ten days in, with one quarrel of the wanted kind and nothing else. */
function at(kind = 'steal', seed = 5, spot = 'dongseong') {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  const { open } = state.story;
  Object.assign(open, { spot, piece: null, event: null, quiet: 9, hours: 12 + 24 * 9, step: 5 });
  C.chaebolDay(open, 3);
  const c = open.chaebol;
  Object.assign(c, { bids: [], debts: [], quarrel: null, ill: null });
  for (const key of Object.keys(c.ties)) c.ties[key] = 0;
  if (['steal', 'guard'].includes(kind)) c.bids = [{ by: 'greyhorn', from: 'manjo', firm: 'manjo-0', day: 10 }];
  if (kind === 'heir') c.quarrel = { house: 'shirohane', day: 10 };
  if (kind === 'debt') c.debts = [{ from: 'morwick', to: 'rantapur', sum: 9, due: 13 }];
  if (kind === 'smear') c.ties['greyhorn|manjo'] = -40;
  O.refresh(state);
  return state;
}
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; O.refresh(s); return s; };
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const wait = O.plainChoice('기다린다', 'wait');
const offerOf = (s, kind) => { for (let i = 0; i < 40; i++) { const o = O.housesHere(s).offers.find(x => x.kind === kind); if (o) return o; s.story.open.seed += 1; } return assert.fail(`no ${kind}`); };
const workOf = (s, how) => s.story.open.scene.choices.find(c => c.act?.type === 'house' && c.act.how === how);
const move = (s, spot) => { s.story.open.spot = spot; return calm(s); };
/** Takes the work and does both steps. */
function gotten(kind) {
  let s = at(kind);
  const offer = offerOf(s, kind);
  s = calm(turn(s, O.houseChoice(s, 'take', offer.id)));
  assert.match(said(s), /의 일을 맡음/);
  s = move(s, offer.spot);
  s = calm(turn(s, workOf(s, 'step')));
  s = turn(s, workOf(s, 'step'));
  if (!s.story.open.event) assert.ok(s.choices.some(c => c.act?.how === 'bring') && s.choices.some(c => c.act?.how === 'sell'), 'the buttons of the very next turn');
  s = calm(s);
  assert.ok(I.jobNow(s).has, kind);
  return { s, offer };
}

test('all kinds of work can be taken, done and paid as told, and the other house bears a grudge', () => {
  for (const kind of Object.keys(I.WORKS)) {
    const { s, offer } = gotten(kind);
    assert.ok(offer.pay >= 2800 && offer.pay <= 20000 && !/[{}]|undefined/.test(I.workText(offer, I.WORKS[kind].ask)));
    const gold = s.gold;
    const end = turn(s, workOf(s, 'bring'));
    assert.equal(end.gold - gold, offer.pay, kind);
    assert.equal(I.jobNow(end), null);
    assert.equal(I.grudgeOf(end.story.open, offer.target), I.GRUDGE.HURT);
    assert.equal(O.housesHere(calm(end)).offers.length, 0, 'one piece of work in two days');
  }
});

test('what is brought, sold or printed changes the quarrel', () => {
  const push = (kind, how) => { const { s } = gotten(kind); return turn(s, workOf(s, how)).story.open; };
  const bid = o => o.chaebol.bids[0]?.push;
  assert.equal(bid(push('steal', 'bring')), I.WORK.PUSH);
  assert.equal(bid(push('steal', 'sell')), -I.WORK.PUSH);
  assert.equal(bid(push('guard', 'bring')), -I.WORK.PUSH);
  assert.equal(bid(push('steal', 'press')), undefined);
  assert.equal(push('debt', 'bring').chaebol.debts.length, 0);
  assert.equal(push('debt', 'sell').chaebol.debts.length, 1);
  const { s, offer } = gotten('heir');
  assert.equal(turn(s, workOf(s, 'bring')).story.open.chaebol.quarrel.push, offer.heir);
  assert.equal(turn(s, workOf(s, 'sell')).story.open.chaebol.quarrel.push, 1 - offer.heir);
});

test('selling to the other side pays more and makes the first one an enemy; printing pays nothing', () => {
  const { s, offer } = gotten('steal');
  const sold = turn(s, workOf(s, 'sell'));
  assert.equal(sold.gold - s.gold, I.sellPay(offer));
  assert.equal(I.grudgeOf(sold.story.open, offer.client), I.GRUDGE.SOLD);
  assert.match(said(sold), /사람을 보냈다/);
  const printed = turn(s, workOf(s, 'press'));
  assert.equal(printed.gold, s.gold);
  assert.match(printed.story.open.deeds.at(-1).text, /더러운 싸움/);
});

test('the push of the player really decides more takeovers', () => {
  const taken = push => { let n = 0; for (let seed = 1; seed <= 300; seed++) { const open = { seed }; C.chaebolDay(open, 3); Object.assign(open.chaebol, { bids: [{ by: 'greyhorn', from: 'novaren', firm: 'novaren-0', day: 8, push }], debts: [], ill: null }); n += C.chaebolDay(open, 10).some(e => e.kind === 'won' && e.firm === 'novaren-0'); } return n; };
  assert.ok(taken(0.3) > taken(0) + 50 && taken(0) > taken(-0.3) + 50);
});

test('the quarrel waits while the player works on it', () => {
  let s = at('steal');
  s = calm(turn(s, O.houseChoice(s, 'take', offerOf(s, 'steal').id)));
  const { until } = I.jobNow(s);
  assert.ok(s.story.open.chaebol.bids[0].day + C.CHAEBOL_RULES.BID_DAYS > until);
});

test('three failures or too many days end the work', () => {
  let s = at('steal');
  const offer = offerOf(s, 'steal');
  s = move(turn(s, O.houseChoice(s, 'take', offer.id)), offer.spot);
  let late = structuredClone(s);
  late.story.open.hours += 24 * 5;
  late = turn(late, wait);
  assert.equal(I.jobNow(late), null);
  for (let i = 0; i < 3; i++) s = move(turn(s, workOf(s, 'step'), LOSS), offer.spot);
  assert.equal(I.jobNow(s), null);
});

test('work cannot be made up, and the pay cannot be asked twice', () => {
  const s = at('steal');
  assert.equal(O.houseChoice(s, 'take', 'smear/novaren/morwick/'), null);
  const forged = turn(s, { ...wait, act: { type: 'house', how: 'bring' } });
  assert.equal(forged.gold, s.gold);
  const { s: done } = gotten('steal');
  const bring = workOf(done, 'bring');
  const paid = calm(turn(done, bring));
  assert.equal(turn(paid, bring).gold, paid.gold);
});

const withSoul = (s, size = 'king') => { s.story.souls.servants = [{ id: 'x1', name: '젖은 우산의 남자', size, awake: true, loyal: true, story: '', skill: { id: 'sx', name: '우산', bonus: 1, price: {} } }]; return calm(s); };
/** A state in which the soul has told what it knows. */
function told() {
  let s = withSoul(at('none'));
  s = calm(turn(s, O.houseChoice(s, 'ask', 'x1')));
  assert.match(said(s), /알아낸 비밀/);
  return s;
}

test('a bound soul tells what it knows only once, and a small one may know nothing', () => {
  const s = told();
  assert.equal(O.housesHere(s).secrets.length, 1);
  assert.equal(O.houseChoice(s, 'ask', 'x1'), null);
  assert.ok(!/[{}]|undefined/.test(O.housesHere(s).secrets[0].text));
  const knows = size => Array.from({ length: 300 }, (_, i) => I.secretOf({ ...s.story.open, seed: i }, { id: 'x', size, name: 'x' })).filter(Boolean).length / 300;
  assert.equal(knows('king'), 1);
  assert.ok(Math.abs(knows('wisp') - I.SECRET.KNOWS.wisp) < 0.1);
});

test('a secret is used once: for money, for the world or for peace', () => {
  const s = told();
  const [secret] = O.housesHere(s).secrets;
  const id = s.story.open.intrigue.secrets[0].house;
  const use = (how, roll) => turn(s, O.houseChoice(s, how, secret.id), roll);
  assert.equal(use('sell').gold - s.gold, secret.pay);
  assert.equal(use('sell', LOSS).gold, s.gold);
  assert.equal(I.grudgeOf(use('sell', LOSS).story.open, id), I.GRUDGE.SECRET);
  assert.ok(use('tell').story.open.chaebol.f[id].fame < s.story.open.chaebol.f[id].fame);
  s.story.open.intrigue.grudge[id] = 60;
  assert.equal(I.grudgeOf(use('hush').story.open, id), 0);
  for (const how of ['sell', 'tell', 'hush']) assert.equal(O.housesHere(use(how)).secrets.length, 0);
});

test('a house that hates is seen first and comes later; every way out ends it', () => {
  const angry = () => { const s = at('none'); s.story.open.intrigue = { job: null, asked: null, grudge: { manjo: 60 }, favour: {}, heard: [], secrets: [], sign: null, log: [] }; s.gold = 10000; return s; };
  let s = turn(angry(), wait);
  assert.equal(s.story.open.intrigue.sign.house, 'manjo');
  assert.ok(!I.areMenSent(s, 0));
  s.story.open.hours += 1; s.story.open.quiet = 0;
  for (let i = 0; i < 80 && s.story.open.event?.type !== 'houseMen'; i++) { s = structuredClone(s); s.story.open.event = null; s.story.open.quiet = 0; s.story.open.spot = 'dongseong'; s.story.open.intrigue.grudge.manjo = 60; O.refresh(s); s = turn(s, wait); }
  assert.equal(s.story.open.event?.type, 'houseMen');
  const { ways } = s.story.open.event;
  for (const way of ways) assert.ok(!/[{}]|undefined/.test(way.text + way.win));
  const before = I.grudgeOf(s.story.open, 'manjo');
  for (const c of s.story.open.scene.choices) {
    const end = turn(s, c);
    assert.ok(I.grudgeOf(end.story.open, 'manjo') < before, c.text);
    assert.equal(end.gold < s.gold, c.path === 'angel');
  }
  const lost = turn(turn(s, s.story.open.scene.choices[1], LOSS), s.story.open.scene.choices[1], LOSS);
  assert.ok(lost.gold < s.gold && lost.gold >= s.gold * 0.6);
});

test('grudges fade, and a very deep one freezes money once', () => {
  let s = at('none');
  s.story.open.intrigue = { job: null, asked: null, grudge: { nujair: 90 }, favour: {}, heard: [], secrets: [], sign: null, log: [] };
  s.gold = 1000;
  s = calm(turn(s, wait));
  assert.match(said(s), /계좌 일부가 묶였다/);
  const { gold } = s;
  s = calm(turn(s, wait));
  assert.equal(s.gold, gold);
  s.story.open.hours += 48;
  const g = I.grudgeOf(s.story.open, 'nujair');
  assert.ok(I.grudgeOf(turn({ ...s }, { ...wait, act: { type: 'wait' } }).story.open, 'nujair') <= g);
});

test('texts tell nothing of children and leave no holes', () => {
  for (const text of [...I.SECRETS.map(s => s.text), ...Object.values(I.MEN), ...Object.values(I.WORKS).flatMap(w => [w.ask, ...w.steps.flatMap(s => [s.text, s.win, s.lose])])]) assert.ok(!/아이들?[은이을]/.test(text), text);
  assert.deepEqual(Object.keys(I.MEN).sort(), C.HOUSES.filter(h => !h.small).map(h => h.id).sort());
  for (const h of C.HOUSES) assert.ok(I.menText(h.id).length > 40 && !/[{}]/.test(I.menText(h.id)));
});
