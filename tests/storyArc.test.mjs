import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, STAT_DEFS } from '../js/worlds.js';
import { rollD20Check } from '../js/core/gameBrain.js';
import { ORIGIN_SKILLS } from '../js/core/skillBrain.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit, travelToRegion } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import { STORY_PATHS, getScene, getStoryStatus, judgeStoryTurn, buildStoryDirective } from '../js/core/storyArc.js';

const world = WORLDS[0];
const cls = world.origins[0].classes[0];
const scenes = world.story.acts.flatMap(a => a.scenes);
const start = () => createCampaignState(world, '', cls, { ...cls.stats });
let turnNo = 0;
function act(state, choice, rng = 0.99, text = choice?.text) {
  const roll = rollD20Check(state.stats, choice?.stat || 'SNS', choice?.dc || 13, () => rng);
  const outcome = generateOfflineOutcome(world, state, text, choice, roll);
  return executeTurnCommit(state, world, { turnId: `s${++turnNo}`, actionText: text, roll, outcome, choiceMeta: choice }).state;
}
const pick = (state, ...paths) => paths.map(p => state.choices.find(c => c.path === p)).find(Boolean) || state.choices.find(c => c.path);
function play(order, finalPath, rng = 0.9, finalRng = 0.9) {
  let s = start();
  while (!getScene(world, s.story).isFinale) { s.hp = s.maxHp; s = act(s, pick(s, ...order), rng); }
  s.hp = s.maxHp;
  return act(s, s.choices.find(c => c.path === finalPath), finalRng);
}

test('도시괴전기 is the only official world and its data is complete', () => {
  assert.equal(WORLDS.length, 1);
  const locs = new Map(world.locations.map(l => [l.id, l]));
  const npcs = new Set(world.npcs.map(n => n.id));
  const stats = new Set(STAT_DEFS.map(s => s.key));
  for (const l of locs.values()) for (const n of l.neighbors) assert.ok(locs.get(n).neighbors.includes(l.id), `${l.id}<->${n}`);
  assert.equal(scenes.length, 12);
  for (const s of [...scenes, world.story.finale]) {
    assert.ok(locs.has(s.loc) && s.npcs.every(id => npcs.has(id)), s.title);
    assert.equal(new Set(s.choices.map(c => c.path)).size, s.choices.length, `${s.title}: one choice per path`);
    for (const c of s.choices) assert.ok(STORY_PATHS[c.path] && stats.has(c.stat) && c.dc >= 10 && c.dc <= 18 && c.text, s.title);
  }
  for (const s of scenes) for (const c of s.choices) assert.ok(c.win && c.lose, s.title);
  for (const o of world.origins) for (const c of o.classes) {
    assert.ok(ORIGIN_SKILLS[c.origin], c.name);
    assert.ok(STAT_DEFS.every(s => Number.isInteger(c.stats[s.key])));
  }
  for (const q of world.quests) assert.ok(locs.has(q.targetLoc));
});

test('The game opens in the first scene as the father, without the daughter present', () => {
  const s = start();
  assert.equal(s.playerName, '아버지');
  assert.match(s.log[1].text, /1막 · 실종 : 빈 방/);
  assert.equal(s.choices.length, 4);
  assert.ok(!world.locations.some(l => l.id === s.npcs.find(n => n.id === 'seoa').locationId));
});

test('Success moves the story on; one failure may be retried, a second moves on anyway', () => {
  let s = act(start(), pick(start(), 'human'), 0.99);
  assert.equal(s.story.scene, 1);
  assert.equal(s.locationId, 'gate-plaza');
  s = act(s, pick(s, 'human'), 0.1);
  assert.deepEqual([s.story.scene, s.story.tries], [1, 1]);
  s = act(s, pick(s, 'human'), 0.1);
  assert.deepEqual([s.story.scene, s.story.tries], [2, 0]);
});

test('Exploring and travelling do not move the story, but time still costs the world', () => {
  const s = start();
  const explored = act(s, s.choices.find(c => c.tag === 'explore'));
  assert.deepEqual([explored.story.scene, explored.story.stability], [0, 69]);
  const moved = travelToRegion(explored, world, 'gate-plaza').state;
  assert.deepEqual(moved.choices.map(c => c.text), s.choices.map(c => c.text));
  assert.equal(act(moved, pick(moved, 'human'), 0.1).locationId, 'home');
});

test('Paths change the gauges by engine rules and awaken once at three choices', () => {
  let s = start();
  s = act(s, pick(s, 'angel'));
  assert.deepEqual([s.story.stability, s.story.bond, s.story.paths.angel], [75, 37, 1]);
  const failed = act(s, pick(s, 'angel'), 0.1);
  assert.deepEqual([failed.story.stability, failed.story.bond], [74, 34]);
  s = act(s, pick(s, 'angel')); s = act(s, pick(s, 'human'));
  const before = s.stats.ARC;
  s = act(s, pick(s, 'angel'));
  assert.deepEqual(s.story.awakened, ['angel']);
  assert.equal(s.stats.ARC, before + 2);
  assert.equal(s.npcs.find(n => n.id === 'seoa').trust, s.story.bond);
});

test('All nine endings can be reached and each path leads to its own', () => {
  const e = world.story.endings;
  const title = (...args) => play(...args).endingTitle;
  const found = [
    title(['angel', 'human'], 'angel'), title(['angel', 'human'], 'angel', 0.9, 0),
    title(['demon', 'human'], 'demon'), title(['demon', 'human'], 'demon', 0.9, 0),
    title(['human'], 'human'), title(['watcher', 'demon'], 'human'), title(['human'], 'human', 0.9, 0),
    title(['human'], 'watcher'), title(['human'], 'watcher', 0.9, 0)
  ];
  assert.deepEqual(found, [e.gatekeeper, e.fallen, e.abyssFather, e.contract, e.wayHome, e.twoOfUs, e.unfinished, e.window, e.darkRoom].map(x => x.title));
});

test('Angel and demon finales need that path to be awakened, and words alone do not end the story', () => {
  let s = start();
  while (!getScene(world, s.story).isFinale) { s.hp = s.maxHp; s = act(s, pick(s, 'human'), 0.9); }
  assert.deepEqual(s.choices.map(c => c.path), ['human', 'watcher']);
  s = act(s, { stat: 'ARC', dc: 14, path: 'angel', tag: 'story_final' }, 0.9, '천사가 된다');
  assert.equal(s.isEnding, false);
  assert.equal(s.choices.length, 2);
});

test('Meeting the daughter moves only the bond, and an ending carries no world news', () => {
  let s = start();
  while (s.story.scene < 10) { s.hp = s.maxHp; s = act(s, pick(s, 'human'), 0.9); }
  assert.ok(s.npcs.find(n => n.id === 'seoa').locationId === s.locationId);
  s = act(s, pick(s, 'human'), 0.9);
  assert.equal(s.npcs.find(n => n.id === 'seoa').trust, s.story.bond);
  assert.ok(!s.log.some(l => l.deltas?.some(d => d.label.startsWith('서아 신뢰'))));
  assert.ok(!play(['human'], 'human').log.at(-1).text.includes('[세계 동향]'));
});

test('Free text follows a path when its meaning is clear', () => {
  const path = text => judgeStoryTurn(world, start(), text, null, null).path;
  assert.deepEqual(['이웃을 구한다', '문을 부순다', '멀리서 지켜본다', '형사를 설득한다', '하늘을 본다'].map(path), ['angel', 'demon', 'watcher', 'human', null]);
});

test('The AI writes the scene but cannot change choices, gauges or the final ending', () => {
  const s = start(); const choice = pick(s, 'human');
  const roll = rollD20Check(s.stats, choice.stat, choice.dc, () => 0.9);
  const directive = buildStoryDirective(world, s, choice.text, choice, roll);
  assert.ok(directive.includes(scenes[0].choices[0].win) && directive.includes('서아를 아직 만나게 하지 마라'));
  assert.ok(!directive.includes(scenes[1].text));
  const outcome = validateAIOutcome(world, s, choice.text, choice, roll, { narrative: 'AI 장면', isEnding: true, endingTitle: 'AI 결말', choices: [{ text: '끝낸다', stat: 'PWR', dc: 10 }], story: { bond: 100 } });
  const next = executeTurnCommit(s, world, { turnId: 'ai', actionText: choice.text, roll, outcome, choiceMeta: choice }).state;
  assert.deepEqual([next.isEnding, next.story.scene, next.story.bond], [false, 1, 46]);
  assert.ok(next.choices.every(c => c.text !== '끝낸다'));
  assert.ok(next.log.some(l => l.text?.startsWith('AI 장면')) && next.log.at(-1).text.includes(scenes[1].text));
});

test('A typical playthrough finishes, and the story state survives saving', () => {
  let seed = 7; const rng = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  let done = 0, died = 0, turns = 0;
  for (let run = 0; run < 200; run++) {
    let s = start();
    for (let t = 0; t < 60 && !s.isEnding; t++) {
      const options = s.choices.filter(c => c.path);
      s = JSON.parse(JSON.stringify(act(s, options[Math.floor(rng() * options.length)], rng())));
    }
    assert.ok(s.isEnding);
    assert.ok(getStoryStatus(world, s));
    s.endingTitle === world.story.deathTitle ? died++ : done++;
    turns += s.turn - 1;
  }
  console.log(`# finished ${done}, died ${died}, average turns ${(turns / 200).toFixed(1)}`);
  assert.ok(done > died);
});
