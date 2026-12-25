import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { rollAction, weighAction, oddsLabel } from '../js/core/contest.js';
import { REEL_PATHS, pullReels, reelDirective, reelOdds, reelStatus, reelWeights } from '../js/core/fateReels.js';
import { buildStoryDirective, notYetMet } from '../js/core/storyArc.js';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const at = scene => { const s = createCampaignState(world, '', cls, { ...cls.stats }); openStoryScene(s, world, scene); return s; };
const pick = (state, path) => state.choices.find(c => c.path === path);
let no = 0;
function act(state, meta, die) {
  const roll = rollAction(world, state, meta.text, meta, () => (die - 0.5) / 20);
  return executeTurnCommit(state, world, { turnId: `f${no++}`, actionText: meta.text, roll, outcome: generateOfflineOutcome(world, state, meta.text, meta, roll), choiceMeta: meta }).state;
}
const full = scene => { const s = at(scene); s.story.resolve = 100; return s; };
const forced = path => { let i = 0; const strip = REEL_PATHS.indexOf(path); return () => (i++, (strip + 0.5) / 4); };

test('The shown odds match every possible stop of the reels', () => {
  for (const paths of [{ angel: 0, demon: 0, human: 0, watcher: 0 }, { angel: 1, demon: 0, human: 3, watcher: 0 }]) {
    const strip = Object.entries(reelWeights(paths)).flatMap(([p, w]) => Array(w).fill(p));
    const count = { 1: 0, 2: 0, 3: 0 };
    for (const a of strip) for (const b of strip) for (const c of strip) count[new Set([a, b, c]).size]++;
    const odds = reelOdds(paths);
    for (const [kinds, name] of [[1, 'triple'], [2, 'pair'], [3, 'mixed']]) assert.ok(Math.abs(count[kinds] / strip.length ** 3 - odds[name]) < 1e-9, name);
  }
  assert.equal(reelOdds({ angel: 1, demon: 0, human: 3, watcher: 0 }).favourite, 'human');
});

test('The lever opens at the awakening, needs full resolve, and works once in an act', () => {
  assert.equal(reelStatus(full(0), 0).open, false);
  assert.equal(pullReels(full(0), 0).story.charge, null);
  const low = at(3);
  assert.equal(pullReels(low, 1), low);
  const s = pullReels(full(3), 1, forced('human'));
  assert.equal(s.story.resolve, 0);
  assert.equal(pullReels(s, 1), s, 'not while one is waiting');
  const spent = { ...s, story: { ...s.story, charge: null, resolve: 100 } };
  assert.equal(pullReels(spent, 1), spent, 'not twice in an act');
  assert.notEqual(pullReels(spent, 2), spent);
});

test('Three of a kind always succeeds and takes its price, even on a 1', () => {
  const s = pullReels(full(4), 1, forced('angel'));
  const choice = pick(s, 'human');
  assert.equal(weighAction(world, s, choice.text, choice).chance, 1);
  const after = act(s, choice, 1);
  assert.equal(after.story.scene, 5);
  assert.equal(after.story.charge, null);
  assert.ok(after.log.some(l => l.deltas?.some(d => d.label === '필살기: 하늘을 닫는 손')));
  const plain = act(full(4), pick(s, 'human'), 19);
  assert.equal(after.story.bond, plain.story.bond - 6);
  const hurt = pullReels({ ...full(4), hp: 5 }, 1, forced('human'));
  assert.ok(act(hurt, choice, 15).hp >= 1);
});

test('Any other pull adds its bonus to the next action only, and looking around does not use it', () => {
  let i = 0;
  const s = pullReels(full(4), 1, () => [0.1, 0.1, 0.9][i++]);
  assert.equal(s.story.charge.by, 6);
  const choice = pick(s, 'human');
  const before = weighAction(world, at(4), choice.text, choice);
  assert.equal(weighAction(world, s, choice.text, choice).bonus, before.bonus + 6);
  const looked = act(s, s.choices.find(c => c.tag === 'explore'), 10);
  assert.equal(looked.story.charge.by, 6);
  assert.equal(act(looked, choice, 10).story.charge, null);
});

test('Failing and getting hurt fill resolve up to the brim', () => {
  let s = at(0);
  s = act(s, pick(s, 'human'), 2);
  assert.equal(s.story.resolve, 35);
  s = act(s, pick(s, 'human'), 1);
  assert.equal(s.story.resolve, 85);
  s = act(s, pick(s, 'human'), 2);
  assert.equal(s.story.resolve, 100);
});

test('The AI is told about the finishing move', () => {
  assert.match(reelDirective({ sure: true, path: 'demon' }), /심연의 일격/);
  assert.equal(reelDirective(null), '');
});

test('What the player learned about someone counts when they meet again', () => {
  let s = act(at(2), pick(at(2), 'human'), 19);
  assert.deepEqual(s.story.marks.map(m => [m.npc, m.by]), [['jeokgak', 2]]);
  const later = at(9);
  const fight = pick(later, 'demon');
  const before = weighAction(world, later, fight.text, fight);
  later.story.marks = s.story.marks;
  const now = weighAction(world, later, fight.text, fight);
  assert.equal(now.bonus, before.bonus + 2);
  assert.ok(now.contest.reasons.some(r => r.label === '약점' && r.by === 2));
  assert.match(oddsLabel(world, later, fight.text, fight), /약점 \+2/);
  later.story.marks = [2, 2, 2].map((by, i) => ({ npc: 'jeokgak', by, label: `${i}` }));
  assert.equal(weighAction(world, later, fight.text, fight).bonus, before.bonus + 4, 'never more than 4');
  assert.deepEqual(act(at(2), pick(at(2), 'human'), 2).story.marks, []);
});

test('People stay out of sight until their first scene', () => {
  const s = at(1);
  assert.deepEqual(notYetMet(world, s.story).map(n => n.id).sort(), ['belok', 'dohyun', 'jeokgak', 'liena', 'mujin', 'seoa', 'serael']);
  const near = s.npcs.filter(n => n.locationId === s.locationId).map(n => n.id);
  assert.deepEqual(near, ['taekang']);
  const text = buildStoryDirective(world, s, '본다', { tag: 'explore' }, null);
  assert.match(text, /아직 등장하지 않은 인물: [^.]*세라엘/);
  let t = s;
  for (let i = 0; i < 6; i++) t = act(t, t.choices.find(c => c.tag === 'explore'), 10);
  assert.ok(!t.log.some(l => /세라엘|곽도현|벨로크/.test(l.text || '')), 'not even in the news of the world');
  assert.equal(at(6).npcs.find(n => n.id === 'serael').locationId, 'gate-plaza');
});

test('Scenarios carry what stays for the next contest', () => {
  const own = extractScenario(world);
  assert.deepEqual(checkScenario(own, world).scenario, own);
  const older = structuredClone(own);
  for (const a of older.acts) for (const s of a.scenes) for (const c of s.choices) delete c.mark;
  assert.equal(applyScenario(world, older).story.acts[0].scenes[2].choices[1].mark.npc, 'jeokgak');
  own.acts[0].scenes[0].choices[0].mark = { npc: 'seoa', by: 9, label: 'x' };
  own.acts[0].scenes[0].choices[1].mark = { npc: 'seoa', by: 2, label: ' ' };
  assert.equal(checkScenario(own, world).errors.length, 2);
});
