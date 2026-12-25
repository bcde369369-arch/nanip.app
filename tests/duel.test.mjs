import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { rollAction } from '../js/core/contest.js';
import { PRICES, openPrices, payFor, priceDirective } from '../js/core/closeCall.js';
import { STANCE_IDS, bestStance, duelChance, duelDirective, duelHabit, duelLines, foeLean, playExchange, stanceChance, startDuel } from '../js/core/duel.js';
import { checkScenario, applyScenario, extractScenario } from '../js/core/scenario.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const at = scene => { const s = createCampaignState(world, '', cls, { ...cls.stats }); openStoryScene(s, world, scene); return s; };
const pick = (state, path) => state.choices.find(c => c.path === path);
const commit = (state, meta, roll) => executeTurnCommit(state, world, { turnId: `d${Math.random()}`, actionText: meta.text, roll, outcome: generateOfflineOutcome(world, state, meta.text, meta, roll), choiceMeta: meta }).state;
const seq = (...values) => { let i = 0; return () => values[Math.min(i++, values.length - 1)]; };
const die = n => (n - 0.5) / 20;
const begin = scene => { const s = at(scene); const fight = s.choices.find(c => duelHabit(world, s, c)); return { fight, s: startDuel(world, s, fight.text, fight) }; };

test('Three great fights are duels and nothing else is', () => {
  const found = [];
  for (let i = 0; i < 12; i++) { const s = at(i); for (const c of s.choices) if (duelHabit(world, s, c)) found.push([i, duelHabit(world, s, c)]); }
  assert.deepEqual(found.map(f => f[1]).sort(), ['feint', 'hold', 'press']);
});

test('The other side leans on its habit, then answers the last stance', () => {
  assert.deepEqual(foeLean({ habit: 'press', rounds: [] }), { press: 0.6, hold: 0.2, feint: 0.2 });
  const next = foeLean({ habit: 'press', rounds: [{ mine: 'hold' }] });
  assert.equal(next.feint, 0.6);
  assert.ok(Math.abs(Object.values(next).reduce((a, b) => a + b) - 1) < 1e-9);
});

test('The shown chance of a stance matches every possible exchange', () => {
  const { s } = begin(9);
  for (const stance of STANCE_IDS) {
    let wins = 0;
    for (const lean of [0.1, 0.3, 0.5, 0.7, 0.9]) for (let n = 1; n <= 20; n++) if (playExchange(world, s, stance, seq(lean, die(n))).round.won) wins++;
    assert.ok(Math.abs(wins / 100 - stanceChance(world, s, stance)) < 1e-9, stance);
  }
});

test('The shown chance to win the duel matches many plays', () => {
  const { s, fight } = begin(9);
  let wins = 0;
  const runs = 3000;
  for (let i = 0; i < runs; i++) {
    let now = s; let roll = null;
    while (!roll) ({ state: now, roll } = playExchange(world, now, bestStance(world, now)));
    if (roll.outcome === 'success') wins++;
  }
  assert.ok(Math.abs(wins / runs - duelChance(world, at(9), fight.text, fight)) < 0.04);
});

test('Two exchanges decide a duel, and the turn clears it', () => {
  const { s, fight } = begin(9);
  const one = playExchange(world, s, 'hold', seq(0.1, die(20)));
  assert.equal(one.roll, null);
  assert.equal(s.story.duel.rounds.length, 0, 'the given state is left alone');
  const two = playExchange(world, one.state, 'hold', seq(0.1, die(20)));
  assert.equal(two.roll.outcome, 'success');
  assert.equal(two.roll.outcomeLabel, '대결 승리 2:0');
  assert.equal(two.roll.contest.margin, 7);
  assert.equal(duelLines(two.roll).length, 2);
  assert.match(duelDirective(two.roll), /처음: 주인공은 버티기, 상대는 밀어붙이기/);
  const after = commit(two.state, fight, two.roll);
  assert.equal(after.story.scene, 10);
  assert.ok(!after.story.duel && !after.story.pending);
});

test('A finishing move pulled in the middle ends the duel', () => {
  const { s, fight } = begin(9);
  const lost = playExchange(world, s, 'press', seq(0.1, die(1))).state;
  lost.story.charge = { symbols: ['demon', 'demon', 'demon'], sure: true, path: 'demon', by: 0 };
  assert.equal(stanceChance(world, lost, 'press'), 1);
  const { state, roll } = playExchange(world, lost, 'press', seq(0.1, die(1)));
  assert.equal(roll.outcome, 'success');
  assert.equal(commit(state, fight, roll).story.charge, null);
});

test('Losing in the third exchange can still be bought back', () => {
  let { s, fight } = begin(9);
  s = playExchange(world, s, 'hold', seq(0.1, die(20))).state;
  s = playExchange(world, s, 'hold', seq(0.1, die(1))).state;
  const { state, roll } = playExchange(world, s, 'hold', seq(0.1, die(1)));
  assert.equal(roll.outcomeLabel, '대결 패배 1:2');
  assert.ok(openPrices(world, state, fight, roll).includes('bond'));
  const flat = begin(9);
  let t = playExchange(world, flat.s, 'press', seq(0.1, die(1))).state;
  assert.deepEqual(openPrices(world, t, fight, playExchange(world, t, 'press', seq(0.1, die(1))).roll), []);
});

test('Only a miss by one or two offers a price', () => {
  const s = at(4);
  const c = s.choices.find(x => x.path === 'human');
  const seen = new Set();
  for (let n = 1; n <= 20; n++) {
    const roll = rollAction(world, s, c.text, c, () => die(n));
    const short = roll.dc - roll.total;
    const offered = openPrices(world, s, c, roll).length > 0;
    assert.equal(offered, roll.outcome === 'fail' && short <= 2, `${n}`);
    if (offered) seen.add(short);
  }
  assert.deepEqual([...seen].sort(), [1, 2]);
  const look = s.choices.find(x => x.tag === 'explore');
  assert.deepEqual(openPrices(world, s, look, { outcome: 'fail', dc: 12, total: 11 }), []);
});

test('Paying wins the scene, costs what was said, and never kills', () => {
  const s = at(4);
  const c = s.choices.find(x => x.path === 'human');
  const near = Array.from({ length: 20 }, (_, i) => rollAction(world, s, c.text, c, () => die(i + 1))).find(r => openPrices(world, s, c, r).length);
  const free = commit(s, c, { ...near, outcome: 'success' });
  for (const kind of ['bond', 'stability']) {
    const paid = commit(s, c, payFor(near, kind));
    assert.equal(paid.story.scene, 5);
    assert.equal(paid.story[kind], free.story[kind] - PRICES[kind].cost);
  }
  assert.equal(commit(s, c, near).story.scene, 4);
  const weak = { ...s, hp: 20 };
  assert.ok(!openPrices(world, weak, c, near).includes('hp'));
  assert.match(priceDirective(payFor(near, 'bond')), /기억 하나를 내려놓았다/);
});

test('A scenario says which fights are duels', () => {
  const own = extractScenario(world);
  assert.deepEqual(checkScenario(own, world).errors, []);
  const older = structuredClone(own);
  for (const a of older.acts) for (const sc of a.scenes) for (const c of sc.choices) delete c.duel;
  assert.equal(applyScenario(world, older).story.acts.flatMap(a => a.scenes.flatMap(x => x.choices)).filter(c => c.duel).length, 3);
  const choice = own.acts[0].scenes[0].choices[0];
  choice.duel = 'press'; choice.foe = null;
  assert.equal(checkScenario(own, world).errors.length, 1);
});
