import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { SOUL_KINDS } from '../js/core/soulBook.js';
import { adventureBook, newAdventure } from '../js/core/adventure.js';
import { ADVERSARIES } from '../js/core/adventurePeople.js';
import { FOE_SOULS } from '../js/core/foeSouls.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { AWAKE_MOST, DRINKS, SOUL_SIZES, actOnSoul, awakeServants, bindingActions, bindingDirective, bindingStatus, drink, giftOf, helpAtLast, isBoundFoe, isFull, letGo, lossesOf, meetFoeSoul, meetInScene, meetStray, setAwake, weighBinding } from '../js/core/soulBinding.js';
import { WILD_SOULS } from '../js/core/wildSouls.js';
import { addFortune, oddsLabel, rollAction, weighAction } from '../js/core/contest.js';
import { settleFortune, spinSymbols } from '../js/core/fateReels.js';
import { getScene, getStoryEpilogue, judgeStoryTurn, isTurningPoint } from '../js/core/storyArc.js';

const world = newAdventure(WORLDS[0], () => 0.37);
const cls = world.origins[0].classes[0];
const start = () => createCampaignState(world, '', cls, { ...cls.stats });
const begin = (how = 'sip') => settleGift(drink(start(), how, () => 0.3), world);
/** A state with a soul of this size in front of the hero. */
const facing = (size, change = {}) => {
  const s = Object.assign(begin(), change);
  meetInScene(s, { soul: true });
  Object.assign(bindingStatus(s).soul, { size, ...WILD_SOULS[size][0] });
  return s;
};
/** Dice that show these faces, then symbols: 'triple', 'pair' or 'mixed'. */
const dice = (face, kind = 'mixed') => {
  const at = { triple: [0.1, 0.1, 0.1], pair: [0.1, 0.1, 0.6], mixed: [0.1, 0.35, 0.6] }[kind];
  const numbers = [(face - 0.5) / 20, ...at];
  return () => numbers.shift() ?? 0.5;
};
const labels = s => s.log.flatMap(l => (l.deltas || []).map(d => d.label));

test('Drinking decides how strong the ability is, never which one', () => {
  const offers = Object.keys(DRINKS).map(how => bindingStatus(drink(start(), how, dice(1, 'mixed'))).offer);
  assert.equal(new Set(offers.map(o => o.name)).size, 1);
  const plain = giftOf(world.story.plan.seed);
  const cost = o => Object.values(o.price).reduce((a, b) => a + b, 0);
  const [sip, all, endure] = offers;
  assert.equal(all.bonus, plain.bonus + 2);
  assert.equal(endure.bonus, plain.bonus - 1);
  assert.ok(cost(sip) < cost(endure) && cost(endure) < cost(all));
  assert.equal(drink(start(), 'endure', dice(1)).maxMp, drink(start(), 'sip', dice(1)).maxMp + 15);
  const done = drink(start(), 'sip');
  assert.equal(drink(done, 'all'), done, 'only once');
  assert.equal(drink(start(), 'spit').skills.length, 0);
});

test('The ability is the hero\'s own, and the first scene follows it', () => {
  const s = begin();
  assert.equal(s.skills.length, 1);
  assert.ok(s.skills[0].gift && s.skills[0].owner === '윤대성');
  assert.equal(bindingStatus(s), null);
  assert.equal(s.story.souls.servants.length, 0);
  assert.match(bindingDirective(s), /주인공 자신의 이능력/);
});

test('The bigger the soul, the harder it is to hold; preparing helps', () => {
  const chances = Object.keys(SOUL_SIZES).map(size => weighBinding(facing(size)).chance);
  for (let i = 1; i < chances.length; i++) assert.ok(chances[i] < chances[i - 1], String(chances));
  const s = facing('great');
  const plain = weighBinding(s).chance;
  bindingStatus(s).weak = true;
  bindingStatus(s).heard = true;
  assert.ok(Math.abs(weighBinding(s).chance - plain - 0.3) < 1e-9);
  assert.ok(weighBinding({ ...s, maxMp: s.maxMp + 40 }).chance > weighBinding(s).chance);
  assert.ok(weighBinding({ ...s, mp: 0 }).chance < weighBinding(s).chance);
});

test('The shown chance is the real one', () => {
  for (const size of ['wisp', 'grudge', 'great', 'king', 'god']) {
    const s = facing(size);
    let won = 0;
    for (let face = 1; face <= 20; face++) won += actOnSoul(s, 'bind', dice(face)).state.story.souls.servants.length;
    assert.equal(won / 20, weighBinding(s).chance, size);
  }
});

test('A bound soul becomes a servant with its power', () => {
  const s = facing('great', { mp: 60 });
  const { state, event } = actOnSoul(s, 'bind', dice(20, 'triple'));
  assert.equal(event.spin.kind, 'triple');
  const [servant] = state.story.souls.servants;
  assert.ok(servant.loyal && servant.awake);
  const skill = state.skills.find(k => k.servant === servant.id);
  assert.equal(skill.priceText, '대가 없음');
  assert.equal(state.mp, s.mp - SOUL_SIZES.great.mp);
  assert.equal(bindingStatus(state), null);
  assert.match(bindingDirective(state, skill.id), new RegExp(servant.name));
  assert.equal(actOnSoul(state, 'bind').event, null);
  const verdict = judgeStoryTurn(world, state, '부른다', { skillId: skill.id }, { outcome: 'success' });
  assert.equal(verdict.path, skill.path);
});

test('Small souls bring no symbols, big ones do', () => {
  assert.equal(actOnSoul(facing('wisp'), 'bind', dice(15)).event.spin, undefined);
  assert.ok(actOnSoul(facing('king'), 'bind', dice(15)).event.spin);
});

test('Failing never kills, and the symbols only soften it', () => {
  const lost = kind => { const s = facing('king', { hp: 50, mp: 40 }); const after = actOnSoul(s, 'bind', dice(12, kind)).state; return { hp: 50 - after.hp, mp: s.mp - after.mp, fled: after.story.souls.fled.length }; };
  const [plain, half, none] = ['mixed', 'pair', 'triple'].map(lost);
  assert.ok(plain.hp === 16 && plain.mp === 16);
  assert.ok(half.hp === 8 && half.mp === 8);
  assert.deepEqual(none, { hp: 0, mp: 0, fled: 1 });
  const dying = facing('god', { hp: 2 });
  for (let face = 1; face <= 20; face++) assert.ok(actOnSoul(dying, 'bind', dice(face)).state.hp >= 1);
});

test('A close miss gets away and may come back; a bad one reaches for the body', () => {
  const s = facing('great', { mp: 60 });
  const { dc, bonus } = weighBinding(s);
  const near = actOnSoul(s, 'bind', dice(dc - bonus - 1)).state;
  assert.equal(near.story.souls.fled.length, 1);
  let back = null;
  for (let i = 0; i < 40 && !back; i++) {
    const t = structuredClone(near);
    t.story.souls.met = i + 2;
    meetInScene(t, { soul: true });
    if (bindingStatus(t).soul.again) back = t;
  }
  assert.equal(bindingStatus(back).soul.name, s.story.souls.now.soul.name);
  const seized = actOnSoul(s, 'bind', dice(1)).state;
  assert.ok(bindingStatus(seized).seized);
  assert.deepEqual(bindingActions(seized).map(a => a.id), ['callName', 'spill']);
  assert.equal(actOnSoul(seized, 'bind').event, null);
  const spilled = actOnSoul(seized, 'spill').state;
  assert.ok(spilled.mp === 0 && !bindingStatus(spilled) && spilled.hp === seized.hp);
  const called = actOnSoul({ ...seized, hp: 3 }, 'callName', dice(2)).state;
  assert.ok(called.hp >= 1 && !bindingStatus(called) && called.story.bond < seized.story.bond);
});

test('Fighting and listening can each be tried once', () => {
  const s = facing('grudge', { mp: 70 });
  const heard = actOnSoul(s, 'talk', dice(19)).state;
  assert.ok(heard.log.some(l => l.text?.includes(bindingStatus(s).soul.story)));
  const both = actOnSoul(heard, 'fight', dice(2)).state;
  assert.ok(!bindingActions(both).some(a => ['talk', 'fight'].includes(a.id)));
  assert.equal(bindingStatus(both).weak, false);
});

test('Small souls can be taken in to grow; big ones cannot', () => {
  const s = facing('grudge');
  const eaten = actOnSoul(s, 'absorb').state;
  assert.equal(eaten.maxMp, s.maxMp + SOUL_SIZES.grudge.absorb);
  assert.equal(eaten.mp, eaten.maxMp);
  assert.ok(!bindingActions(facing('great')).some(a => a.id === 'absorb'));
  const free = facing('great');
  assert.ok(actOnSoul(free, 'release').state.story.stability >= free.story.stability);
});

test('The scripture holds seven servants, and one has to be let go before an eighth', () => {
  let s = begin();
  for (let i = 0; i < 9; i++) {
    meetInScene(s, { soul: true });
    s = actOnSoul({ ...s, mp: s.maxMp }, 'bind', dice(20)).state;
    if (bindingStatus(s)) { assert.equal(i, 7, 'the eighth waits'); break; }
  }
  assert.equal(s.story.souls.servants.length, AWAKE_MOST);
  assert.equal(s.story.souls.reached, AWAKE_MOST);
  assert.ok(s.log.some(l => /── 3종 ──/.test(l.text || '')));
  assert.equal(bindingActions(s).find(a => a.id === 'bind').blocked, true);
  assert.equal(actOnSoul(s, 'bind', dice(20)).event, null);
  const [first] = s.story.souls.servants;
  assert.match(lossesOf(s, first.id)[0], new RegExp(first.skill?.name || '능력'));
  const free = letGo(s, first.id);
  assert.equal(free.story.souls.servants.length, 6);
  assert.ok(!free.skills.some(k => k.servant === first.id) && s.skills.some(k => k.servant === first.id));
  assert.equal(letGo(free, first.id), free, 'gone for good');
  assert.ok(!bindingActions(free).find(a => a.id === 'bind').blocked);
  assert.equal(actOnSoul(free, 'bind', dice(20)).state.story.souls.servants.length, 7);
  assert.deepEqual(JSON.parse(JSON.stringify(free)), free);
});

test('A game from before keeps the servants it has beyond seven', () => {
  let s = begin();
  meetInScene(s, { soul: true });
  s = actOnSoul({ ...s, mp: s.maxMp }, 'bind', dice(20)).state;
  const [one] = s.story.souls.servants;
  s.story.souls.servants.push(...Array.from({ length: 10 }, (_, i) => ({ ...one, id: `old${i}`, awake: false, skill: { ...giftOf(s) } })));
  assert.equal(s.story.souls.servants.length, 11);
  assert.ok(isFull(s) && isFull(letGo(s, 'old1')));
  s = setAwake(setAwake(s, one.id, false), one.id, true);
  assert.equal(s.story.souls.servants.length, 11);
});

test('Looking around sometimes brings a small soul, decided by the save', () => {
  let came = 0;
  for (let turn = 1; turn <= 200; turn++) {
    const s = begin();
    s.turn = turn;
    if (meetStray(s)) came++;
  }
  assert.ok(came > 50 && came < 110, String(came));
});

test('Every wild soul has a known kind, a look and a story of its own', () => {
  const all = Object.values(WILD_SOULS).flat();
  assert.equal(new Set(all.map(s => s.name)).size, all.length);
  for (const s of all) assert.ok(SOUL_KINDS[s.kind] && s.look.length > 15 && s.story.length > 15, s.name);
  assert.deepEqual(Object.keys(WILD_SOULS), Object.keys(SOUL_SIZES));
});

test('At the end of an act the symbols turn too, and never make it worse', () => {
  const s = begin();
  const [choice] = s.choices;
  assert.equal(isTurningPoint(world, s, choice), false);
  s.story.scene = 1;
  assert.equal(isTurningPoint(world, s, choice), true);
  assert.equal(isTurningPoint(world, s, { tag: 'explore' }), false);
  s.story.scene = 11;
  assert.equal(isTurningPoint(world, s, choice), false, 'the last choice decides the ending alone');
  s.story.scene = 1;
  const at = kind => {
    const meta = { path: 'human', stat: 'INF', dc: 12, tag: 'story' };
    const roll = { ...rollAction(world, s, '간다', meta, () => 0.2), outcome: 'fail', fortune: { symbols: ['angel', 'angel', 'angel'], kind } };
    const outcome = { ...generateOfflineOutcome(world, s, '간다', meta, roll), hpDelta: -10 };
    return executeTurnCommit(s, world, { turnId: kind, actionText: '간다', roll, outcome, choiceMeta: meta }).state.hp - s.hp;
  };
  assert.deepEqual(['mixed', 'pair', 'triple'].map(at), [-10, -5, 0]);
  const hurt = { ...structuredClone(s), hp: 20, mp: 10 };
  const won = settleFortune(hurt, { fortune: { kind: 'triple' }, won: true, hpDelta: 0 });
  assert.ok(hurt.hp === 35 && hurt.mp === 30 && won.deltas.length === 1);
  assert.ok(addFortune(world, s, choice, { outcome: 'success' }).fortune);
  assert.deepEqual(spinSymbols(s.story.paths, dice(1, 'pair')).symbols.length, 3);
  assert.ok(!labels(s).some(l => l.startsWith('세 문양')));
});

/** Plays the last scene before the end on this path. */
const overcome = (path, outcome = 'success', change = {}) => {
  const s = Object.assign(begin(), change);
  s.story.scene = 10;
  s.story.tries = 1;
  const choice = getScene(world, s.story).choices.find(c => c.path === path);
  const meta = { ...choice, tag: 'story' };
  const roll = { ...rollAction(world, s, choice.text, meta, () => 0.5), outcome };
  return executeTurnCommit(s, world, { turnId: path + outcome, actionText: choice.text, roll, outcome: generateOfflineOutcome(world, s, choice.text, meta, roll), choiceMeta: meta }).state;
};
const foeId = world.npcs.at(-1).id;
const lastPaths = getScene(world, { ...begin().story, scene: 10 }).choices.map(c => c.path);

test('Every great adversary leaves a soul with a story, a power and a life as a servant', () => {
  assert.deepEqual(Object.keys(FOE_SOULS).sort(), ADVERSARIES.map(a => a.id).sort());
  for (const [id, f] of Object.entries(FOE_SOULS)) {
    assert.ok(SOUL_SIZES[f.size].big && SOUL_KINDS[f.kind], id);
    for (const text of [f.look, f.story, f.power.desc, f.bound]) assert.ok(text.length > 12, id);
    assert.ok(adventureBook().cast.find(c => c.id === `a-${id}`).bound);
  }
});

test('The soul of the adversary stays only after a victory, and how it was won helps', () => {
  for (const path of lastPaths) {
    const s = overcome(path);
    const now = bindingStatus(s);
    assert.equal(s.story.scene, 11);
    assert.equal(now.soul.foe, foeId);
    assert.equal(now.weak, path === 'demon' ? true : null);
    assert.equal(now.heard, path === 'demon' ? null : true);
    assert.equal(bindingStatus(overcome(path, 'fail')), null);
  }
  const s = begin();
  s.story.marks = [{ npc: foeId, by: 2, label: 'x' }];
  meetFoeSoul(s, getScene(world, { ...s.story, scene: 10 }), 'demon');
  assert.ok(weighBinding(s).reasons.some(r => r.label === '알아낸 것' && r.by === 2));
});

test('A bound adversary stands by at the last choice and lives on in the book', () => {
  const near = overcome('demon');
  const free = actOnSoul(near, 'release').state;
  const mine = actOnSoul(near, 'bind', dice(20)).state;
  assert.ok(isBoundFoe(mine, foeId) && !isBoundFoe(free, foeId));
  const last = mine.choices[0];
  assert.equal(helpAtLast(mine).by, 2);
  assert.equal(helpAtLast(actOnSoul(near, 'bind', dice(20, 'triple')).state).by, 3);
  assert.equal(weighAction(world, mine, last.text, last).bonus, weighAction(world, free, last.text, last).bonus + 2);
  assert.ok(oddsLabel(world, mine, last.text, last).includes('+2'));
  const asleep = setAwake(mine, mine.story.souls.servants[0].id, false);
  assert.equal(helpAtLast(asleep), null);
  const ended = s => getStoryEpilogue(world, { ...s, story: { ...s.story, ending: 'wayHome' } });
  assert.equal(ended(asleep).cast.at(-1).text, world.story.boundFates[foeId]);
  assert.notEqual(ended(free).cast.at(-1).text, world.story.boundFates[foeId]);
  assert.equal(ended(mine).number, ended(free).number, 'known numbers never change');
  assert.match(bindingDirective(mine), /한때 적이던/);
});
