import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { openDirective } from '../js/core/openDirective.js';
import * as C from '../js/core/sectClash.js';
import * as H from '../js/core/hiddenSects.js';
import * as O from '../js/core/openWorld.js';
import { powersOf } from '../js/core/livingFactions.js';
import * as R from '../js/core/sectRule.js';
import { ORDER_WORDS, RISE_WORDS, RULERS } from '../js/core/ruleStory.js';
import { ruleTrial } from '../js/core/sectTrial.js';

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
/** The master of a sect since yesterday. */
function master(id = 'magyo', more = {}, seed = 5) {
  const s = game(seed);
  s.story.open.sects[id] = { signs: 3, day: 5, known: 5, met: 1, last: 6, step: 3, rest: 0, took: false, learnt: false, end: 'mine' };
  H.revealSect(s, id, 5);
  s.story.open.sects[id].rule = { loyal: 60, day: 10, next: 10, idle: 10, order: null, sign: 0, fear: 0, tried: [], ...more };
  powersOf(s.story.open, O.powerIds(s.story.open));
  O.refresh(s);
  return s;
}
const rule = (s, id = 'magyo') => s.story.open.sects[id].rule;
const call = s => turn(s, O.openStatus(s) && ({ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'rule', id: 'magyo' }, text: '불러들인다.' }));
const wayOf = (s, how) => { const { ways } = s.story.open.event; const way = ways.findIndex(w => w.how === how); const w = ways[way]; return { tag: 'open', act: { type: 'event' }, text: w.text, way, path: w.path, roll: !w.easy, ...(w.easy ? {} : { stat: w.stat, dc: w.dc }), foe: null, duel: null }; };
const wait = { tag: 'open', act: { type: 'wait' }, text: '기다린다.', roll: false, path: null, foe: null, duel: null };
/** Lets hours go by, in a safe place with nothing going on. */
const later = (s, hours) => { s.story.open.hours += hours; s.story.open.quiet = 9; s.story.open.event = null; return turn(s, wait); };

test('every sect has its words, one order it likes and another it hates', () => {
  assert.deepEqual(Object.keys(RULERS).sort(), [...H.SECT_IDS].sort());
  for (const r of Object.values(RULERS)) {
    assert.ok(R.ORDERS[r.likes] && R.ORDERS[r.hates] && r.likes !== r.hates);
    for (const key of ['call', 'omen', 'rise', 'freed', 'lost', ...Object.keys(R.ORDERS)]) assert.ok(r[key].length > 20, key);
  }
  assert.ok(Object.values(ORDER_WORDS).every(w => w.length === 2) && Object.values(RISE_WORDS).every(w => w.length === 3));
});

test('taking the last room makes the player a master, whose word is waited for in a safe place', () => {
  const s = master();
  delete s.story.open.sects.magyo.rule;
  const after = turn(s, wait);
  assert.equal(rule(after).loyal, R.RULE.START);
  const t = master();
  assert.ok(t.story.open.scene.choices.some(c => c.act.type === 'rule'));
  t.story.open.sects.magyo.rule.next = 99;
  O.refresh(t);
  assert.ok(!t.story.open.scene.choices.some(c => c.act.type === 'rule'));
  assert.equal(R.ruleChoices(master(), { safe: false, faction: null }).length, 0);
});

test('an order is given, carried out two days later, and felt in the world', () => {
  for (let seed = 5, done = 0; done < 1; seed++) {
    assert.ok(seed < 25);
    let s = call(master('magyo', {}, seed));
    assert.equal(s.story.open.event.type, 'sectOrder');
    assert.doesNotMatch(JSON.stringify(s.story.open.event), /undefined|NaN|\{\w/);
    s = turn(s, wayOf(s, 'strike'));
    const { target } = rule(s).order;
    assert.ok(target && target !== 'magyo');
    assert.equal(R.ruleChoices(s, { safe: true }).length, 0);
    const rep = s.factions.find(f => f.id === target).rep;
    s = later(s, 48);
    assert.equal(rule(s).order, null);
    if (rule(s).loyal !== 68) continue;
    assert.ok(s.factions.find(f => f.id === target).rep < rep);
    assert.match(R.ruleWords(s.story.open, 'magyo').next, /반긴다/);
    done = 1;
  }
});

test('they may bring one piece about the child, and never the last', () => {
  for (let seed = 5, found = false; !found; seed++) {
    assert.ok(seed < 30);
    let s = call(master('magyo', { loyal: 100 }, seed));
    const had = s.story.open.clues.length;
    s = later(turn(s, wayOf(s, 'find')), 48);
    if (!rule(s).clue) continue;
    found = true;
    assert.equal(s.story.open.clues.length, had + 1);
    s.story.open.clues = [0, 1, 2, 3];
    assert.equal(O.findClue(s, '마교'), null);
    s.story.open.clues = [];
    s.story.open.found = true;
    assert.equal(O.findClue(s, '마교'), null);
  }
});

test('no revolt without a sign, and it can be calmed', () => {
  const s = later(master('magyo', { loyal: 20 }), 1);
  assert.ok(rule(s).sign);
  assert.equal(R.risingNow(s.story.open, 0), null);
  const calm = master('magyo', { loyal: 25, sign: 10 });
  calm.gold = 5000;
  let t = call(calm);
  t = turn(t, wayOf(t, 'share'));
  assert.equal(t.gold, 5000 - R.RULE.SHARE);
  assert.equal(rule(t).loyal, 45);
  assert.equal(rule(t).sign, 0);
  s.story.open.hours += 48;
  assert.equal(R.risingNow(s.story.open, 0), 'magyo');
});

test('the four ends of a revolt', () => {
  const risen = () => {
    const s = master('magyo', { loyal: 20, sign: 8 });
    s.story.open.event = { ...R.riseEvent(s.story.open, 'magyo'), tries: 1 };
    s.story.open.event.foe = { ...s.story.open.event.foe, id: 'event-foe', trust: 5, isAlive: true, secret: '', knownFacts: [], faction: '마교', locationId: 'offstage' };
    return s;
  };
  let s = risen();
  const crushed = turn(s, wayOf(s, 'crush'));
  assert.equal(rule(crushed).loyal, R.RULE.AFTER.crush);
  assert.equal(rule(crushed).fear, 1);
  const heard = turn(s, wayOf(s, 'hear'));
  assert.equal(rule(heard).loyal, R.RULE.AFTER.hear);
  const freed = turn(s, wayOf(s, 'free'));
  assert.equal(rule(freed).over, 'freed');
  assert.equal(R.ruleAfter(freed.story.open, 'magyo'), RULERS.magyo.freed);
  const lost = turn(s, wayOf(s, 'crush'), LOSS);
  assert.equal(rule(lost).over, 'lost');
  assert.ok(lost.factions.find(f => f.id === 'magyo').rep < 0);
  assert.equal(R.ruledSects(lost.story.open).length, 0);
  assert.match(O.openStatus(lost).sects.list[0].now, /떠났다/);
});

test('those who are never met leave by themselves, and enemies wear each other down', () => {
  const s = later(master('magyo', { loyal: 20, sign: 3 }), 24);
  assert.equal(rule(s).over, 'lost');
  const both = master('light');
  both.story.open.sects.yeok = structuredClone(both.story.open.sects.light);
  H.revealSect(both, 'yeok', 5);
  const t = later(both, 48);
  assert.ok(rule(t, 'light').loyal < 60 && rule(t, 'yeok').loyal < 60);
});

test('the writer is told, and a trial shows what a master is worth', () => {
  assert.match(R.ruleDirective(master()), /마교/);
  assert.equal(R.ruleDirective(game()), '');
  assert.deepEqual(ruleTrial({ number: 2 }), ruleTrial({ number: 2 }));
  const [good, bad] = ['likes', 'guard'].map(m => ruleTrial({ number: 2, sect: 'magyo', master: m }));
  assert.ok(good.loyal > (bad.loyal ?? 0) && good.counts.rose === 0);
});
