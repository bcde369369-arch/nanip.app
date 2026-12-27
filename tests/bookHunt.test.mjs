import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import * as K from '../js/core/bookHunt.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function at(spot, seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot, piece: null, event: null, quiet: 9, hours: 40 });
  state.story.trade = { heard: 'dusik' };
  O.refresh(state);
  return state;
}
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
/** The market asks seldom. These are days in which it does. */
const asking = s => { for (s.story.open.seed = 1; !O.stallHere(s).errand;) s.story.open.seed += 1; return calm(s); };
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; O.refresh(s); return s; };
const move = (s, spot) => { s.story.open.spot = spot; return calm(s); };
const wait = O.plainChoice('기다린다', 'wait');
const rep = s => s.factions.find(f => f.id === 'market').rep;
const books = s => (s.story.hearts?.known.length || 0) + (s.story.magic?.books.length || 0);
const choices = s => s.story.open.scene.choices;
const errandAct = (s, how) => choices(s).find(c => c.act?.type === 'errand' && c.act.how === how);
const low = HEART_ARTS.filter(a => a.grade === 'low');
const holding = s => { s.story.hearts = { main: low[0].id, known: [low[0].id, low[1].id], used: 0, taken: 0, grown: 0, taught: [], tries: 0 }; return s; };
/** Somebody followed for long enough, in a place where something can happen. */
function followed(word = 8) {
  const s = holding(at('dongseong'));
  Object.assign(s.story.trade, { word, sign: { by: 'gloves', hours: s.story.open.hours - 10 } });
  s.story.open.quiet = 0;
  for (let i = 0; i < 60; i++) {
    const next = turn(s, wait);
    if (next.story.open.event?.type === 'hunter') return next;
    s.turn += 1;
  }
  assert.fail('nobody came');
}

test('an errand is taken in the back room, done in two steps and paid with a book', () => {
  const start = asking(at('seomun'));
  const offer = O.stallHere(start).errand;
  assert.ok(offer.ask.includes(offer.place) && offer.pay && !offer.ask.includes('{'));
  let s = calm(turn(start, O.dealAt(start, 'errand', offer.id)));
  assert.match(said(s), /시장의 부탁을 맡음/);
  assert.equal(O.stallHere(s).errand, null);
  assert.equal(O.openStatus(s).jobs.at(-1).of, 3);
  assert.ok(choices(s).some(c => c.act.type === 'go' && c.act.spot === offer.spot));
  s = move(s, offer.spot);
  s = calm(turn(s, errandAct(s, 'step')));
  s = calm(turn(s, errandAct(s, 'step')));
  assert.ok(s.story.trade.errand.box && s.story.trade.word >= K.HUNT.WORD.box);
  assert.ok(!errandAct(s, 'bring') && errandAct(s, 'keep'));
  s = move(s, 'seomun');
  const [before, was] = [books(s), rep(s)];
  s = turn(s, errandAct(s, 'bring'));
  assert.equal(books(s), before + 1);
  assert.ok(rep(s) > was && !s.story.trade.errand && s.story.trade.errands === 1);
  assert.equal(O.stallHere(calm(s)).errand, null, 'not another one in the same days');
  const later = days => { const x = structuredClone(s); x.story.open.hours += 24 * days; let n = 0; for (let seed = 1; seed <= 60; seed++) { x.story.open.seed = seed; if (O.stallHere(x).errand) n += 1; } return n; };
  assert.equal(later(K.ERRAND.EVERY - 5), 0, 'nor for weeks');
  assert.ok(later(K.ERRAND.EVERY + 1) > 0);
});

test('nothing wild guards a box in a house of a faction, and the other side is only at a gate', () => {
  let seen = 0;
  const s = at('seomun');
  for (let seed = 1; seed <= 200; seed++) {
    s.story.open.seed = seed;
    const offer = O.stallHere(s).errand;
    if (!offer) continue;
    seen += 1;
    const place = O.spotOf(s.story.open, offer.spot);
    assert.ok(!place.safe && !(offer.id === 'courier' && place.faction) && !(offer.id === 'inside' && !place.gate), `${offer.id} ${place.name}`);
  }
  assert.ok(seen > 20 && seen < 100, 'seldom');
});

test('the box can be kept: a deeper book, and the market never forgets', () => {
  let s = asking(at('seomun'));
  const offer = O.stallHere(s).errand;
  s = move(turn(s, O.dealAt(s, 'errand', offer.id)), offer.spot);
  for (const _ of [1, 2]) s = calm(turn(s, errandAct(s, 'step')));
  const was = rep(s);
  const next = turn(s, errandAct(s, 'keep'));
  assert.equal(rep(next), was + K.ERRAND.KEPT);
  const got = offer.cargo.kind === 'art' ? next.story.hearts.known : next.story.magic.books.map(b => b.id);
  assert.ok(got.includes(offer.cargo.id));
  assert.ok(next.story.trade.word >= 6 && next.story.trade.sign);
});

test('too many failures or too many days end an errand', () => {
  let s = asking(at('seomun'));
  const offer = O.stallHere(s).errand;
  s = move(turn(s, O.dealAt(s, 'errand', offer.id)), offer.spot);
  const late = structuredClone(s);
  for (let i = 0; i < K.ERRAND.FAILS; i++) s = move(turn(s, errandAct(s, 'step'), LOSS), offer.spot);
  assert.ok(!s.story.trade.errand && rep(s) < rep(late));
  late.story.open.hours += 24 * (K.ERRAND.DAYS + 1);
  const over = turn(calm(late), wait);
  assert.ok(!over.story.trade.errand);
  assert.match(said(over), /날짜를 넘김/);
});

test('an act that was not offered does nothing', () => {
  const s = at('home');
  for (const how of ['take', 'step', 'bring', 'keep']) {
    const next = turn(s, { text: '한다.', tag: 'open', act: { type: 'errand', how }, roll: false, path: null, foe: null, duel: null });
    assert.ok(!next.story.trade.errand && books(next) === 0 && rep(next) === rep(s), how);
  }
});

test('word spreads with a sale, is seen before anybody comes, and fades with the days', () => {
  const start = holding(at('seomun'));
  const sold = turn(start, O.dealAt(start, 'sell', low[1].id));
  assert.equal(sold.story.trade.word, K.HUNT.WORD.sell);
  assert.match(said(sold), /뒤를 밟는다/);
  assert.ok(sold.log.some(l => l.text?.includes('── 뒤를 밟는 사람 ──')));
  assert.ok(!K.isHunted(sold, 0), 'not at once');
  sold.story.open.hours += K.HUNT.SIGN_HOURS;
  assert.ok(K.isHunted(sold, 0) && !K.isHunted(sold, 0.99));
  sold.story.open.hours += 24;
  const later = turn(calm(sold), O.plainChoice('기다린다', 'rest'));
  assert.ok((later.story.trade.word || 0) < K.HUNT.FROM && !later.story.trade.sign);
});

test('nobody hunts somebody of whom there is no word', () => {
  const s = holding(at('dongseong'));
  assert.ok(!K.isHunted(s, 0));
  assert.equal(K.huntDirective(s), '');
});

test('a hunter can be beaten, fooled, outrun or paid, each with its own end', () => {
  const met = followed();
  assert.equal(met.choices.length, 4);
  assert.ok(met.choices.every(c => !/[{}]/.test(c.text)));
  const by = path => turn(met, met.choices.find(c => c.path === path));
  const [beaten, fooled, outrun, paid] = ['demon', 'human', 'watcher', 'angel'].map(by);
  assert.equal(beaten.story.trade.lumps[K.HUNT.LUMP], 1);
  assert.ok(beaten.story.open.heat > met.story.open.heat);
  assert.ok(fooled.story.trade.word || 0 < outrun.story.trade.word);
  assert.deepEqual(outrun.story.hearts.known, met.story.hearts.known);
  assert.deepEqual([paid.story.hearts.known, paid.story.trade.word], [[low[0].id], undefined]);
  for (const s of [beaten, fooled, outrun, paid]) assert.ok(s.story.open.event?.type !== 'hunter');
});

test('losing to one costs what is in the bag, never the art in use', () => {
  let s = followed();
  s.story.magic = { books: [{ id: 'm2' }], taught: [], casts: 0, looks: 0 };
  const known = [...s.story.hearts.known];
  for (let i = 0; i < 5 && s.story.open.event?.type === 'hunter'; i++) s = turn(s, s.choices.find(c => c.path === 'watcher'), LOSS);
  assert.equal(s.story.magic.books.length, 0);
  assert.deepEqual(s.story.hearts.known, known);
  assert.match(said(s), /빼앗김: ‘고인 물 거울’/);
  assert.ok(s.hp > 0);
});

test('with a box in hand it is the box they want, and with nothing it is money', () => {
  const s = at('dongseong');
  s.gold = 100;
  assert.deepEqual([K.prizeOf(s).kind, K.prizeOf(s).gold], ['gold', 30]);
  s.story.trade.errand = { id: 'courier', title: 'x', spot: 'dongseong', place: '동성로', pay: { kind: 'spell', id: 'm1' }, cargo: { kind: 'spell', id: 'm7' }, level: 0, step: 1, fails: 0, box: true, until: 9 };
  assert.equal(K.prizeOf(s).kind, 'box');
});
