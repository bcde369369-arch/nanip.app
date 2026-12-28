import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as D from '../js/core/dragonCouncil.js';
import * as W from '../js/core/councilStory.js';
import { CLANS, CLAN_IDS } from '../js/core/clanStory.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld } from '../js/core/adventure.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3].map(number => watchTrial({ number, days: 60 }));
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 25, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
const nameOf = state => id => O.factionName(state.story.open, id);
const day = state => Math.floor((22 + state.story.open.hours) / 24) + 1;
/** The player in the city of a sitting. `yes`: how the five stand. */
function sitting(a, about = {}, yes = [1, 0, 0, 0, 1], known = 1) {
  const state = structuredClone(worlds[0].state);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 9, spot: 'KR2:center' });
  open.war.cities = {};
  Object.assign(open.clans, { hunt: null, kept: [], met: {}, secret: {}, done: {}, gift: {}, out: {}, due: null });
  open.clans.council = { n: 3, last: 1, known, used: {}, past: [], sit: { a, ...about, by: 'gold', c: 'KR2', day: day(state), tried: {}, for: {}, votes: Object.fromEntries(CLAN_IDS.map((id, i) => [id, { yes: Boolean(yes[i]), firm: 20 }])) } };
  O.refresh(state);
  state.choices = open.scene.choices;
  return state;
}
const tools = (state, more = {}) => ({ here: 'KR2', nameOf: nameOf(state), lost: [], powers: ['cult', 'corp'], busy: () => false, free: () => {}, ...more });
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
const find = (state, words) => { const c = state.story.open.scene.choices.find(x => x.text.includes(words)); assert.ok(c, `${words}: ${state.story.open.scene.choices.map(x => x.text)}`); return c; };

test('they sit in every world, decide both ways, and say nothing of themselves to one who does not know', () => {
  const ends = new Set();
  for (const { open, wire } of worlds) {
    const { council } = open.clans;
    assert.ok(council.n >= 3 && council.n <= 8);
    for (const p of council.past) ends.add(p.passed);
    assert.equal(council.known, 0);
    for (const x of wire) { assert.doesNotMatch(x.t, /오룡회|undefined|\{/); assert.notEqual(x.a, 'council'); }
    assert.ok(wire.some(x => /찻집/.test(x.t)));
    assert.ok(JSON.stringify(council).length < 4000);
  }
  assert.equal(ends.size, 2);
  assert.deepEqual(watchTrial({ number: 1, days: 60 }).open.clans, worlds[0].open.clans);
});

test('three, four or all: the stones decide by the kind of matter, and an empty chair is not counted', () => {
  assert.deepEqual([3, 4, 5].map(n => Object.values(W.AGENDAS).filter(a => a.need === n).length), [4, 4, 2]);
  const three = sitting('beast', { t: 'gold' }, [1, 1, 1, 0, 0]);
  D.endSitting(three, 90, tools(three));
  assert.equal(three.story.open.clans.due, 'gold');
  const grave = sitting('strike', { t: 'corp' }, [1, 1, 1, 0, 0]);
  const { power } = grave.story.open.powers.f.corp;
  D.endSitting(grave, 90, tools(grave));
  assert.equal(grave.story.open.powers.f.corp.power, power);
  const all = sitting('expel', { t: 'hwangbo' });
  const { sit } = all.story.open.clans.council;
  delete sit.votes.hwangbo;
  assert.equal(D.needOf(all.story.open, sit), 4);
  for (const v of Object.values(sit.votes)) v.yes = true;
  D.endSitting(all, 90, tools(all));
  assert.equal(all.story.open.clans.out.hwangbo, 90);
  all.story.open.clans.council.last = 400;
  D.councilDay(all, 90 + D.COUNCIL.OUT, tools(all));
  assert.ok(!all.story.open.clans.out.hwangbo, 'the chair comes back');
});

test('every decision does what it says, and none is told as done when the world has moved on', () => {
  const yes = [1, 1, 1, 1, 1];
  const run = (a, about, more) => { const s = sitting(a, about, yes); const news = D.endSitting(s, 90, tools(s, more)); return { s, open: s.story.open, news }; };
  let freed = null;
  assert.equal(run('free', { w: 'KR1' }, { lost: ['KR1'], free: c => { freed = c; } }).news.length, 1);
  assert.equal(freed, 'KR1');
  assert.equal(run('free', { w: 'KR1' }).news.length, 0);
  assert.equal(run('shut', { w: 'KR1', b: { id: 'none', name: '없는 것' } }).news.length, 0);
  const s = sitting('shut', { w: 'KR1', b: { id: 'w900', name: '검은 종' } }, yes);
  s.story.open.wilds.list = [{ id: 'w900', k: 0, c: 'KR1', born: 2, p: 90, ate: 1, marks: [], won: 0, name: '검은 종', named: 9, lord: 9 }];
  D.endSitting(s, 90, tools(s));
  assert.equal(s.story.open.wilds.list.length, 0);
  const book = run('book', {});
  assert.ok(CLAN_IDS.every(id => book.s.factions.find(f => f.id === id).rep <= -35));
  assert.equal(book.news[0].a, 'council');
  const quiet = sitting('gate', { t: 'tang' }, yes, 0);
  const [n] = D.endSitting(quiet, 90, tools(quiet));
  assert.equal(n.t, W.AGENDAS.gate.hush);
  assert.equal(n.a, undefined);
});

test('the tea house is overheard, entered, one head is spoken to once, and the vote turns', () => {
  let s = sitting('beast', { t: 'gold' }, [1, 0, 0, 0, 1], 0);
  assert.ok(!D.knowsCouncil(turn(s, find(s, '숨어든다'), LOSS).story.open));
  s = turn(s, find(s, '숨어든다'));
  assert.ok(D.knowsCouncil(s.story.open));
  s = turn(s, find(s, '뒷문을 두드린다'));
  assert.equal(s.story.open.event.type, 'council');
  assert.equal(s.story.open.event.ways.length, 6);
  s = turn(s, find(s, '당유화에게 다가간다'));
  assert.equal(s.story.open.event.type, 'councilTurn');
  s = turn(s, find(s, '돌은 그대로 둔다'));
  assert.equal(s.story.open.event.type, 'council', 'nothing was spent');
  s = turn(s, find(s, '당유화에게 다가간다'));
  s = turn(s, find(s, '하인 하나의 그림자'));
  const { sit } = s.story.open.clans.council;
  assert.ok(sit.votes.tang.yes && sit.tried.tang && sit.for.tang === 1);
  assert.equal(s.story.open.event, null);
  s = turn(s, find(s, '뒷문을 두드린다'));
  assert.ok(!s.story.open.event.ways.some(w => w.whom === 'tang'));
});

test('money is taken once, only from those who can pay and only by those who sell', () => {
  let s = sitting('beast', { t: 'gold' });
  s.gold = 100;
  assert.ok(!D.turnEvent(s, 'tang').ways.some(w => w.how === 'buy'));
  s.gold = 20000;
  for (const id of ['namgung', 'zhuge', 'hwangbo']) assert.ok(!D.turnEvent(s, id).ways.some(w => w.how === 'buy'));
  s = turn(s, find(s, '뒷문을 두드린다'));
  s = turn(s, find(s, '당유화에게 다가간다'));
  s = turn(s, find(s, '약재 상자'));
  assert.equal(s.gold, 20000 - W.TURNS.tang.buy.cost);
  assert.ok(s.story.open.clans.council.sit.votes.tang.yes);
});

test('a secret always works and is never forgiven, least of all when it was to be kept', () => {
  const s = sitting('beast', { t: 'gold' });
  const { clans } = s.story.open;
  assert.ok(!D.turnEvent(s, 'zhuge').ways.some(w => w.how === 'know'));
  clans.secret.zhuge = 5;
  assert.ok(D.turnEvent(s, 'zhuge').ways.find(w => w.how === 'know').easy);
  const f = s.factions.find(x => x.id === 'zhuge');
  f.rep = 50;
  clans.done.zhuge = 'keeps';
  D.councilAfter(s, { whom: 'zhuge', how: 'know', ok: true }, 50);
  assert.equal(f.rep, 15);
  assert.equal(clans.gift.zhuge, -1);
  clans.done.zhuge = 'tells';
  assert.ok(!D.turnEvent(s, 'zhuge').ways.some(w => w.how === 'know'), 'what all know frightens nobody');
});

test('two heads met, or a secret kept, and one of them speaks of it', () => {
  let s = sitting('beast', { t: 'gold' }, undefined, 0);
  s.story.open.clans.council.sit = null;
  s.story.open.clans.met.tang = 4;
  assert.ok(!D.isTold(s.story.open));
  s.story.open.spot = 'CN2:clan-zhuge';
  O.refresh(s);
  s = turn(s, find(s, '제갈현을 만난다'));
  assert.ok(D.knowsCouncil(s.story.open));
});

test('the texts are whole, and nothing is left to chance or to the AI', () => {
  const all = [];
  for (const a of Object.values(W.AGENDAS)) all.push(a.ask, a.pass, a.fail);
  for (const v of Object.values(W.VOICES)) all.push(...v.yes, ...v.no);
  for (const t of Object.values(W.TURNS)) all.push(t.talk.win, t.talk.lose, t.know.win, ...(t.buy ? [t.buy.win] : []));
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.every(x => x.length > 12));
  assert.deepEqual(Object.keys(D.BENT), Object.keys(W.AGENDAS));
  assert.deepEqual(Object.keys(W.TURNS), Object.keys(CLANS));
  assert.doesNotMatch(readFileSync('js/core/dragonCouncil.js', 'utf8'), /Math\.random|Date\.now|fetch\(/);
  assert.ok(existsSync('assets/news/council.webp'));
});
