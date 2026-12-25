import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAT_DEFS, WORLDS } from '../js/worlds.js';
import { SOUL_ABILITIES, SOUL_ELEMENTS, SOUL_KINDS, SOUL_MOMENTS, SOUL_PRICES, SOUL_WAYS } from '../js/core/soulBook.js';
import { SOUL_RANKS, SOUL_SLOTS, answerSoul, countAbilities, drawSoul, momentBonus, rankChance, soulEnding, soulStatus } from '../js/core/soulEngine.js';
import { checkScenario, extractScenario, applyScenario } from '../js/core/scenario.js';
import { buildStoryDirective, canReachTrueEnding, getStoryEpilogue } from '../js/core/storyArc.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { rollAction, weighAction } from '../js/core/contest.js';
import { PROLOGUE } from '../js/core/sevenSoulsPrologue.js';

const world = WORLDS[0];
const cls = world.origins[0].classes[0];
const start = () => createCampaignState(world, '', cls, { ...cls.stats });
const bind = s => answerSoul(drawSoul(s), 'bind');
const play = (s, meta, id, text = meta.text) => {
  const roll = rollAction(world, s, text, meta, () => 0.94);
  return executeTurnCommit(s, world, { turnId: id, actionText: text, roll, outcome: generateOfflineOutcome(world, s, text, meta, roll), choiceMeta: meta }).state;
};
const metaOf = sk => ({ stat: sk.stat, dc: sk.dc, tag: sk.tag, skillId: sk.id, path: sk.path, skillBonus: sk.bonus, mpCost: sk.mpCost });

test('The official work is the author\'s new story and passes its own checks', () => {
  assert.equal(WORLDS.length, 1);
  assert.equal(world.title, '도시괴전기');
  const { errors, scenario } = checkScenario(extractScenario(world), world);
  assert.deepEqual(errors, []);
  assert.deepEqual(scenario, extractScenario(world));
  assert.ok(canReachTrueEnding(world));
  assert.doesNotMatch(JSON.stringify(world.story), /서아|윤하|세라엘|벨로크|게이트/);
  for (const c of world.origins[0].classes) assert.equal(Object.values(c.stats).reduce((a, b) => a + b), 74);
});

test('The game begins where the prologue ends', () => {
  assert.ok(PROLOGUE.trimEnd().endsWith('그때였다.'));
  const s = start();
  assert.match(s.log[0].text, /그때였다\./);
  assert.match(s.log[0].text, /당신은 윤대성이다/);
  assert.equal(soulStatus(s).number, 1);
});

test('The book is complete and holds tens of millions of abilities', () => {
  assert.ok(countAbilities() > 40_000_000, String(countAbilities()));
  assert.deepEqual([SOUL_ELEMENTS.length, SOUL_WAYS.length, SOUL_PRICES.length, SOUL_MOMENTS.length], [40, 25, 20, 12]);
  assert.equal(new Set(SOUL_ABILITIES.map(a => a.id)).size, SOUL_ABILITIES.length);
  assert.equal(new Set(SOUL_ABILITIES.map(a => a.name)).size, SOUL_ABILITIES.length);
  assert.equal(new Set(SOUL_ABILITIES.map(a => a.effect)).size, SOUL_ABILITIES.length);
  for (const a of SOUL_ABILITIES) {
    assert.ok(STAT_DEFS.some(d => d.key === a.stat) && ['fight', 'story'].includes(a.tag) && [1, 2, 3].includes(a.tier) && a.effect, a.id);
    assert.ok(SOUL_KINDS[a.kind], a.id);
  }
  for (const kind of Object.keys(SOUL_KINDS)) for (const tier of [1, 2, 3]) assert.ok(SOUL_ABILITIES.some(a => a.kind === kind && a.tier === tier), `${kind} ${tier}`);
});

test('Every side of the die has one rank and the chances add up', () => {
  for (let d = 1; d <= 20; d++) assert.equal(SOUL_RANKS.filter(r => d >= r.from && d <= r.to).length, 1);
  assert.equal(Math.round(SOUL_RANKS.reduce((sum, r) => sum + rankChance(r), 0) * 100), 100);
});

test('A draw is decided by the save: loading it again gives the same soul', () => {
  const s = start();
  const again = JSON.parse(JSON.stringify(s));
  assert.deepEqual(drawSoul(s).story.souls.offer, drawSoul(again).story.souls.offer);
  const drawn = drawSoul(s);
  assert.equal(drawSoul(drawn), drawn);
});

test('Draws are spread as the odds say', () => {
  const counts = {}, kinds = {};
  const s = start();
  const names = new Set();
  for (let seed = 0; seed < 6000; seed++) {
    s.story.souls.seed = seed * 7919;
    const o = drawSoul(s).story.souls.offer;
    counts[o.rank] = (counts[o.rank] || 0) + 1;
    kinds[o.kind] = (kinds[o.kind] || 0) + 1;
    names.add(o.name);
    const tier = SOUL_ABILITIES.find(a => a.id === o.baseId).tier;
    assert.ok(tier <= SOUL_RANKS.find(r => r.id === o.rank).tier);
    if (o.rank === 'legend') assert.equal(tier, 3);
  }
  for (const r of SOUL_RANKS) assert.ok(Math.abs(counts[r.id] / 6000 - rankChance(r)) < 0.03, r.id);
  for (const k of Object.keys(SOUL_KINDS)) assert.ok(Math.abs(kinds[k] / 6000 - 1 / 6) < 0.03, k);
  assert.ok(names.size > 2500, String(names.size));
});

test('The first soul must be bound; later ones may be taken in or let go', () => {
  const first = drawSoul(start());
  assert.equal(answerSoul(first, 'release'), first);
  assert.equal(answerSoul(first, 'nonsense'), first);
  let s = answerSoul(first, 'bind');
  assert.equal(s.skills.length, 1);
  assert.equal(soulStatus(s), null);
  assert.equal(answerSoul(s, 'bind'), s);
  s.story.souls.waiting = true; s.story.souls.met = 2;
  const second = drawSoul(s);
  assert.notEqual(second.story.souls.offer.baseId, first.story.souls.offer.baseId);
  const free = answerSoul(second, 'release');
  assert.ok(free.story.stability > s.story.stability && free.skills.length === 1);
  const eaten = answerSoul(second, 'absorb');
  assert.ok(eaten.maxMp > s.maxMp && eaten.mp === eaten.maxMp && eaten.skills.length === 1);
});

test('Using a bound soul moves the story on, counts for its path and takes its price', () => {
  const s = bind(start());
  const [sk] = s.skills;
  sk.price = { hp: 4, bond: 2 }; sk.priceText = '시험 (체력 -4)';
  const next = play(s, metaOf(sk), 'a', `[스킬 발동: ${sk.name}]`);
  assert.equal(next.story.scene, 1);
  assert.equal(next.story.paths[sk.path], 1);
  assert.ok(next.hp <= s.hp - 4);
  assert.ok(next.log.some(l => l.deltas?.some(d => d.label.startsWith('치른 대가'))));
  s.hp = 2; sk.tag = 'story';
  assert.ok(play(s, metaOf(sk), 'b', '쓴다').hp >= 1);
});

test('The moment of an ability helps only when it has come', () => {
  const s = bind(start());
  const [sk] = s.skills;
  for (const [id] of SOUL_MOMENTS) { sk.when = id; assert.ok([0, 2].includes(momentBonus(s, sk.id, null))); }
  sk.when = 'hurt';
  assert.equal(momentBonus(s, sk.id, null), 0);
  const before = weighAction(world, s, '쓴다', metaOf(sk)).bonus;
  s.hp = 10;
  assert.equal(weighAction(world, s, '쓴다', metaOf(sk)).bonus, before + 2);
  assert.equal(momentBonus(s, 'breath', null), 0);
});

test('Seven souls come in one story, and what became of them is told at the end', () => {
  for (const [answer, ending] of [['bind', 'bind'], ['release', 'release'], ['absorb', 'absorb']]) {
    let s = start();
    let met = 0;
    for (let i = 0; !s.isEnding && i < 40; i++) {
      if (soulStatus(s)) { met++; s = answerSoul(drawSoul(s), met === 1 ? 'bind' : answer); }
      s.hp = s.maxHp;
      s = play(s, s.choices.find(c => c.path === 'human') || s.choices.find(c => c.path), `t${i}`);
    }
    assert.ok(s.isEnding);
    assert.equal(met, SOUL_SLOTS);
    assert.equal(soulEnding(s), ending);
    assert.equal(getStoryEpilogue(world, s).souls, world.story.soulEndings[ending]);
    assert.ok(s.log.at(-1).text?.includes(world.story.soulEndings[ending]) || s.log.some(l => l.text?.includes(world.story.soulEndings[ending])));
  }
});

test('A published scenario keeps the meetings, and may move them', () => {
  const scenario = extractScenario(world);
  delete scenario.acts[0].scenes[0].soul;
  const moved = applyScenario(world, checkScenario(scenario, world).scenario);
  assert.equal(soulStatus(createCampaignState(moved, '', cls, { ...cls.stats })), null);
});

test('The AI is told where the power comes from, never the numbers of the price', () => {
  const s = bind(start());
  const [sk] = s.skills;
  const roll = rollAction(world, s, '쓴다', metaOf(sk), () => 0.9);
  const told = buildStoryDirective(world, s, '쓴다', metaOf(sk), roll);
  assert.match(told, /열한 살 딸 수정/);
  assert.ok(told.includes(sk.owner) && told.includes(sk.name));
  assert.doesNotMatch(told, /(체력|유대|귀력|안정) -\d/);
});

test('Every place, person and choice of the story exists', () => {
  const locs = new Map(world.locations.map(l => [l.id, l]));
  const npcs = new Set(world.npcs.map(n => n.id));
  for (const l of locs.values()) for (const n of l.neighbors) assert.ok(locs.get(n).neighbors.includes(l.id), `${l.id}<->${n}`);
  for (const q of world.quests) assert.ok(locs.has(q.targetLoc));
  const scenes = world.story.acts.flatMap(a => a.scenes);
  assert.equal(scenes.filter(s => s.soul).length, SOUL_SLOTS);
  // Everybody's life can turn out well and badly
  for (const n of world.npcs) if (n.id !== world.story.bondNpcId) for (const to of ['good', 'bad']) assert.ok(scenes.some(s => s.choices.some(c => c.fate?.npc === n.id && c.fate.to === to)), `${n.id} ${to}`);
});

test('The story keeps to what the prologue says', () => {
  const text = JSON.stringify(world.story);
  assert.doesNotMatch(text, /천 년 전/); // The family fell in the age of myth; only the temple is a thousand years old
  assert.match(world.story.about, /몸을 강하게 하거나 낫게 하지 않는다/);
  const last = world.story.acts.at(-1).scenes;
  assert.equal(last.length, 2);
  assert.match(last[0].choices.find(c => c.path === 'human').win, /아빠 목소리였어/); // Why she ran back to the shrine
});

test('Every scene can be opened on its own', () => {
  const total = world.story.acts.flatMap(a => a.scenes).length;
  for (let i = 0; i <= total; i++) { const s = start(); openStoryScene(s, world, i); assert.ok(s.choices.length >= 3, String(i)); }
});
