import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import { buildStoryDirective, isTurningPoint } from '../js/core/storyArc.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { ART_GRADES, HEART_ARTS } from '../js/core/heartArts.js';
import * as O from '../js/core/openWorld.js';
import * as H from '../js/core/heartRules.js';

const base = WORLDS[0];
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };

function turn(state, meta, text = meta.text, roll = WIN) {
  const world = adventureWorld(base, state);
  const outcome = generateOfflineOutcome(world, state, text, meta, meta.roll === false ? null : roll);
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll: meta.roll === false ? null : roll, outcome, choiceMeta: meta }).state;
}
function outside(seed) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  return state;
}
const wait = state => turn(state, O.plainChoice('기다린다', 'wait'));
const wear = (state, art) => { const next = structuredClone(state); next.story.hearts = { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0 }; return next; };
const artOf = (grade, fill = '말없이 앉아 숨을 고를 때 찬다') => HEART_ARTS.find(a => a.grade === grade && a.fill === fill) || HEART_ARTS.find(a => a.grade === grade);
const use = (state, more = {}) => {
  const skill = { ...state.skills.find(s => s.soul), ...more };
  return { stat: skill.stat, dc: skill.dc, tag: 'fight', skillId: skill.id, path: skill.path, skillBonus: 3, mpCost: H.costOf(state, skill.mpCost) };
};
const useIt = (state, more) => { const meta = use(state, more); return turn(state, O.readAct(state, '힘을 쓴다', meta), '힘을 쓴다', LOSS); };
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';

test('the ids that games are saved with stay the same', () => {
  // When an art is renamed or added, games that know the old id lose it. Change this only on purpose.
  assert.equal(createHash('sha256').update(HEART_ARTS.map(a => a.id).sort().join()).digest('hex').slice(0, 16), 'e1b43a1edbe04e79');
});

test('every art has a rule for when it fills and none of them stops a turn', () => {
  let state = outside(7);
  for (const fill of new Set(HEART_ARTS.map(a => a.fill))) {
    assert.ok(H.FILL_RULES[fill], fill);
    const next = wait(wear(state, HEART_ARTS.find(a => a.fill === fill)));
    assert.ok(Number.isInteger(next.mp) && next.mp >= 0 && next.mp <= next.maxMp, fill);
  }
  for (const art of HEART_ARTS) assert.ok(Object.entries(H.rulesOf(art)).every(([key, v]) => v || (art.grade === 'sole' && ['limit', 'most'].includes(key))), art.name);
});

test('a game without an art, also one saved before there were any, comes by one where it is dangerous, and never by waiting', () => {
  for (const seed of [3, 11, 29]) {
    let state = outside(seed);
    delete state.story.hearts;
    let n = 0;
    let safe = structuredClone(state);
    for (let i = 0; i < 22; i++) { safe.story.open.event = null; O.refresh(safe); safe = wait(safe); while (bindingStatus(safe)) safe = autoMeeting(safe, rngOf(5)); }
    assert.ok(!H.mainArt(safe) && safe.story.trade.heard, 'only word of it');
    while (!H.mainArt(state) && n < 60) { state.story.open.spot = 'dongseong'; state.story.open.event = null; O.refresh(state); state = turn(state, { text: '둘레를 살펴본다.', ...O.readAct(state, '둘레를 살펴본다.') }); while (bindingStatus(state)) state = autoMeeting(state, rngOf(5)); n += 1; }
    const art = H.mainArt(state);
    assert.ok(art, `seed ${seed}`);
    assert.ok(state.log.some(l => l.type === 'narrator' && l.text.includes(art.name)));
  }
});

test('a good art spares 공력, and the AI path pays the same', () => {
  const state = wear(outside(7), artOf('sole'));
  const skill = state.skills.find(s => s.soul);
  const cost = H.costOf(state, skill.mpCost);
  assert.ok(cost < skill.mpCost && cost >= 1);
  assert.equal(H.costOf(outside(7), skill.mpCost), skill.mpCost);
  const world = adventureWorld(base, state);
  const meta = O.readAct(state, '힘을 쓴다', use(state));
  const ai = validateAIOutcome(world, state, '힘을 쓴다', meta, LOSS, { narrative: '당신은 손을 뻗는다. 바람이 분다. 아무 일도 일어나지 않는다. 다시 숨을 고른다.', mpDelta: 50 });
  assert.equal((ai?.outcome || ai).mpDelta, -cost);
});

test('공력 comes in when the moment of the art comes, and is stored', () => {
  const art = artOf('low');
  let state = wear(outside(7), art);
  state.mp = 10;
  const next = wait(state);
  assert.equal(next.mp, 10 + H.rulesOf(art, 1).amount);
  assert.match(said(next), new RegExp(`공력 \\+\\d+ · ${art.name}`));
  state = next;
  assert.ok(state.story.hearts.stored > 0);
});

test('spending to the bottom may hurt but never kills, and an art makes it rarer', () => {
  const plain = outside(7);
  plain.mp = plain.skills.find(s => s.soul).mpCost + 1;
  const without = H.strainOf(plain, plain.mp - 1);
  const master = wear(plain, artOf('sole'));
  assert.ok(without.chance > H.strainOf(master, plain.mp - 1).chance);
  assert.equal(H.strainOf({ ...plain, mp: plain.maxMp }, 5), null);
  let hurt = 0;
  for (let i = 0; i < 40; i++) {
    const state = structuredClone(plain);
    Object.assign(state, { hp: 40, turn: 100 + i });
    state.story.open.event = null;
    const next = useIt(state);
    assert.ok(next.hp >= 1);
    if (/내상|폭주/.test(said(next))) hurt += 1;
    assert.match(said(next), /공력을 바닥까지 썼다/);
  }
  assert.ok(hurt >= 5 && hurt <= 20, `${hurt}`);
});

test('every fourth use takes the price of the art', () => {
  const art = HEART_ARTS.find(a => a.source === 'memory' && a.grade === 'peak');
  let state = wear(outside(7), art);
  const took = [];
  for (let i = 0; i < 8; i++) { state.mp = state.maxMp; state.hp = state.maxHp; state.story.bond = 60; state.story.open.event = null; state.story.souls.now = null; state = useIt(state); took.push(/심법의 대가: .*유대 -4/.test(said(state))); }
  assert.deepEqual(took, [false, false, false, true, false, false, false, true]);
});

test('changing the art loses half of the 공력 and waits for the event to end', () => {
  const [a, b] = [artOf('low'), artOf('peak')];
  const state = wear(outside(7), a);
  assert.equal(H.changeArt(state, b.id), state);
  state.story.hearts.known.push(b.id);
  state.mp = 50;
  const next = H.changeArt(state, b.id);
  assert.equal(H.mainArt(next).id, b.id);
  assert.equal(next.mp, 25);
  assert.equal(H.mainArt(state).id, a.id);
  state.story.open.event = { type: 'chase' };
  assert.equal(H.changeArt(state, b.id), state);
});

test('the AI hears of the art and is told not to invent one', () => {
  const state = wear(outside(7), artOf('high'));
  const world = adventureWorld(base, state);
  const told = buildStoryDirective(world, state, '기다린다', O.plainChoice('기다린다', 'wait'), null);
  assert.match(told, new RegExp(H.mainArt(state).name));
  assert.match(told, /지어내지 마라/);
  assert.equal(H.heartDirective({ story: {} }), '');
});

test('the same turn always brings the same', () => {
  const state = outside(11);
  assert.deepEqual(wait(state).story.hearts, wait(state).story.hearts);
  assert.equal(Object.keys(ART_GRADES).length, 5);
});

const at = (state, art, n, points = 0) => { const next = wear(state, art); next.story.hearts.stages = { [art.id]: { n, points } }; next.story.open.event = null; next.hp = next.maxHp; O.refresh(next); return next; };
const train = (state, roll = WIN) => { const text = H.trainChoice(state).text; return turn(state, O.readAct(state, text), text, roll); };

test('an art starts at half its strength and has all of it at the last 성', () => {
  for (const art of HEART_ARTS) {
    const amounts = Array.from({ length: art.stages }, (_, i) => H.rulesOf(art, i + 1));
    assert.equal(amounts.at(-1).saving, art.saving);
    assert.ok(amounts[0].saving < art.saving && amounts[0].saving >= art.saving / 2 - 1, art.name);
    assert.ok(amounts.every((a, i) => !i || (a.amount >= amounts[i - 1].amount && a.saving >= amounts[i - 1].saving && a.every >= amounts[i - 1].every)));
  }
});

test('training takes hours, adds practice and leads to the next 성', () => {
  const art = artOf('peak');
  const state = at(outside(7), art, 4);
  const next = train(state);
  assert.equal(next.story.open.hours - state.story.open.hours, H.TRAIN_HOURS);
  assert.ok(H.stageOf(next, art).points >= 7);
  const up = train(at(outside(7), art, 1, 5));
  assert.equal(H.stageOf(up, art).n, 2);
  assert.match(said(up), /2성 · 공력 \d+% 아낌/);
  const poor = train(state, LOSS);
  assert.ok(H.stageOf(poor, art).points < H.stageOf(next, art).points);
});

test('a second training on one day is harder and brings less', () => {
  const art = artOf('peak');
  const state = at(outside(7), art, 5);
  const tired = structuredClone(state);
  tired.story.hearts.trained = Math.floor((22 + tired.story.open.hours) / 24) + 1;
  assert.equal(H.trainChoice(tired).dc, H.trainChoice(state).dc + 3);
  assert.ok(H.trainResult(tired, WIN).to.points < H.trainResult(state, WIN).to.points);
});

test('a wall is passed only by a trial with the three symbols', () => {
  const art = artOf('peak');
  const state = at(outside(7), art, 3, 10);
  const world = adventureWorld(base, state);
  assert.ok(H.isAtWall(state));
  assert.ok(isTurningPoint(world, state, H.trainChoice(state)));
  assert.ok(!isTurningPoint(world, at(outside(7), art, 2), H.trainChoice(at(outside(7), art, 2))));
  assert.ok(state.story.open.scene.choices.some(c => /벽을 넘으려/.test(c.text)), 'it is offered');
  // Uses and fillings alone never lead through
  const waited = wait(state);
  assert.equal(H.stageOf(waited, art).n, 3);
  assert.equal(H.stageOf(train(state), art).n, 4);
  const failed = train(state, LOSS);
  assert.equal(H.stageOf(failed, art).n, 3);
  assert.ok(H.stageOf(failed, art).points < 10);
  assert.ok(failed.hp < state.hp);
  const lucky = H.trainResult(state, { ...LOSS, fortune: { kind: 'triple' } });
  assert.equal(lucky.to.points, 10);
  assert.ok(H.trainResult(state, { ...WIN, fortune: { kind: 'triple' } }).to.points > 0);
});

test('nobody trains without an art, while badly hurt, in the middle of an event or past the last 성', () => {
  const art = artOf('low');
  const none = outside(7);
  assert.ok(H.trainChoice(none).blocked);
  assert.equal(O.readAct(none, '운기조식을 한다').roll, false);
  assert.ok(turn(none, O.readAct(none, '운기조식을 한다'), '운기조식을 한다').turn > none.turn);
  const hurt = at(none, art, 1); hurt.hp = 8;
  assert.ok(H.trainChoice(hurt).blocked);
  const busy = at(none, art, 1); busy.story.open.event = { type: 'chase' };
  assert.ok(H.trainChoice(busy).blocked);
  const done = at(none, art, art.stages);
  assert.ok(H.stageOf(done, art).isDone && /공력을 쌓는다/.test(H.trainChoice(done).text), 'only the store is left to fill');
  done.story.hearts.stored = H.limitOf(art);
  assert.ok(H.trainChoice(done).blocked);
  assert.equal(H.costOf(done, 100), 100 - art.saving);
});

test('each art keeps its own 성', () => {
  const [a, b] = [artOf('low'), artOf('peak')];
  const state = at(outside(7), a, 3);
  state.story.hearts.known.push(b.id);
  const next = H.changeArt(state, b.id);
  assert.equal(H.stageOf(next, b).n, 1);
  assert.equal(H.stageOf(H.changeArt(next, a.id), a).n, 3);
});

const NUMBERED = { low: 2000, high: 30000, peak: 60000, sole: null };
const filled = (art, stored, more = {}) => { const state = at(outside(7), art, 4); Object.assign(state.story.hearts, { stored, ...more }); state.stats.VIT = 16; return state; };

test('every art holds only so much, except the ones for a single heir', () => {
  for (const art of HEART_ARTS) {
    const limit = H.limitOf(art);
    if (art.grade === 'mid') assert.ok(limit >= 7000 && limit <= 10000);
    else assert.equal(limit, NUMBERED[art.grade]);
  }
  assert.ok(H.growthAt(2000) < H.growthAt(8000) && H.growthAt(8000) < H.growthAt(30000) && H.growthAt(30000) < H.growthAt(60000));
});

test('what is stored stops at the limit, once with a word about it, and makes the bar longer', () => {
  const art = artOf('low');
  const state = filled(art, 1950);
  const next = train(state);
  assert.equal(H.vesselOf(next).stored, 2000);
  assert.match(said(next), /한계 2,000에 닿음/);
  assert.ok(next.log.some(l => l.text?.startsWith('── 한계 ──')));
  assert.ok(next.maxMp >= state.maxMp + H.growthAt(2000));
  next.story.open.event = null; next.story.souls.now = null;
  const later = train(next);
  assert.equal(H.vesselOf(later).stored, 2000);
  assert.doesNotMatch(said(later), /한계/);
  assert.equal(H.vesselOf(filled(artOf('sole'), 5e6)).isFull, false);
});

test('going beyond is a choice, brings strength and a danger that grows', () => {
  const art = artOf('low');
  assert.equal(H.setBeyond(filled(art, 1000), true).story.hearts.beyond, undefined, 'only at the limit');
  const beyond = H.setBeyond(filled(art, 2000), true);
  assert.equal(H.vesselOf(beyond).risk, 0);
  assert.ok(H.vesselOf(train(beyond)).stored > 2000);
  const at = stored => H.vesselOf(filled(art, stored, { beyond: art.id }));
  assert.ok(at(2100).risk < at(2600).risk && at(2600).risk < at(3000).risk && at(3000).risk <= 0.35);
  assert.deepEqual([at(2000).by, at(2100).by, at(2600).by], [0, 1, 2]);
  const back = H.setBeyond(filled(art, 2600, { beyond: art.id }), false);
  assert.deepEqual([H.vesselOf(back).stored, H.vesselOf(back).risk], [2000, 0]);
  const busy = filled(art, 2000); busy.story.open.event = { type: 'chase' };
  assert.equal(H.setBeyond(busy, true), busy);
});

test('the force turns back harder the further beyond, and never kills', () => {
  const art = artOf('low');
  const seen = { 2100: null, 2600: null, 3000: null };
  for (const stored of Object.keys(seen).map(Number)) for (let i = 0; i < 200 && (i < 30 || !seen[stored]); i++) {
    const state = filled(art, stored, { beyond: art.id });
    Object.assign(state, { turn: 100 + i, hp: 26, mp: state.maxMp });
    const next = useIt(state);
    assert.ok(next.hp >= 1);
    if (/역류/.test(said(next))) seen[stored] ||= next;
  }
  assert.match(said(seen[2100]), /역류, 내상/);
  assert.match(said(seen[2600]), /역류, 폭주/);
  assert.equal(H.vesselOf(seen[2600]).stored, 2000);
  assert.match(said(seen[3000]), /경지 하락/);
  assert.equal(H.stageOf(seen[3000], art).n, 3);
  assert.equal(H.vesselOf(seen[3000]).isBeyond, false);
});

test('changing the art keeps four fifths, as far as the new one can hold', () => {
  const [low, high] = [artOf('low'), artOf('high')];
  const state = filled(low, 2000, { known: [low.id, high.id], beyond: low.id, full: low.id });
  const deeper = H.changeArt(state, high.id);
  assert.deepEqual([H.vesselOf(deeper).stored, H.vesselOf(deeper).isBeyond], [1600, false]);
  const rich = filled(high, 20000, { known: [low.id, high.id] });
  assert.equal(H.vesselOf(H.changeArt(rich, low.id)).stored, 2000);
});

test('a body too weak for the art is hurt more easily, and can be hardened', () => {
  const art = artOf('sole');
  const strong = filled(art, 100); strong.mp = 5;
  const weak = structuredClone(strong); weak.stats.VIT = 10;
  assert.ok(H.strainOf(weak, 5).chance > H.strainOf(strong, 5).chance);
  assert.equal(H.vesselOf(weak).short, 6);
  const text = '하루 종일 몸을 단련한다';
  let state = weak;
  for (let i = 0; i < 3; i++) {
    Object.assign(state, { hp: state.maxHp });
    state.story.open.event = null; state.story.souls.now = null; state.story.open.hours += 24;
    const meta = O.readAct(state, text);
    assert.equal(meta.stat, 'VIT');
    const stages = structuredClone(H.stageOf(state, art).n);
    state = turn(state, meta, text);
    assert.equal(H.stageOf(state, art).n, stages);
  }
  assert.equal(state.stats.VIT, 11);
});

test('a game from before there were limits keeps what it had', () => {
  const art = artOf('low');
  const state = filled(art, 0, { taken: 60, grown: 4 });
  delete state.story.hearts.stored;
  assert.ok(H.vesselOf(state).stored > 0 && H.vesselOf(state).stored <= 2000);
  assert.ok(wait(state).maxMp >= state.maxMp);
});
