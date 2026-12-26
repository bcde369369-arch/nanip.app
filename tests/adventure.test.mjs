import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PROLOGUE_ART } from '../js/prologue.js';
import { WORLDS } from '../js/worlds.js';
import { LAST_LINES, adventureBook, adventureWorld, composeAdventure, countStorylines, newAdventure } from '../js/core/adventure.js';
import { VOICES } from '../js/core/adventureVoices.js';
import { PROLOGUE, PROLOGUE_BEFORE_DIE, PROLOGUE_SCENES } from '../js/core/sevenSoulsPrologue.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift, settleSoulAnswer } from '../js/core/turnPipeline.js';
import { drawSoul, soulStatus } from '../js/core/soulEngine.js';
import { bindingStatus, drink } from '../js/core/soulBinding.js';
import { BOTTLE_LAST_LINES, BOTTLE_LINE, BOTTLE_PROLOGUE, OLD_MAN_SCENES } from '../js/core/oldManScenes.js';
import { buildStoryDirective, canReachTrueEnding, getStoryEpilogue, supportingCast } from '../js/core/storyArc.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import { cutForetold, tidyProse } from '../js/core/plainProse.js';
import { simulatePlays } from '../js/core/endingEngine.js';
import { collectEpilogue, renderCollection } from '../js/storyCollection.js';

const base = WORLDS[0];
const adventure = n => newAdventure(base, () => n / 997);
const scenesOf = world => world.story.acts.flatMap(act => act.scenes);
const start = world => {
  const cls = world.origins[0].classes[0];
  return createCampaignState(world, '', cls, { ...cls.stats });
};
const begin = world => settleGift(drink(start(world), 'sip', () => 0.3), world);
const win = { d20: 18, total: 22, dc: 10, mod: 4, outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', statName: '감각' };
const lose = { ...win, d20: 2, total: 3, outcome: 'fail', outcomeLabel: '판정 실패' };

test('The prologue is shown whole and unchanged, up to the sentence where the die is rolled', () => {
  assert.equal(PROLOGUE_SCENES.length, 10);
  assert.equal(PROLOGUE_SCENES.join('\n\n'), PROLOGUE_BEFORE_DIE);
  assert.ok(PROLOGUE.startsWith(PROLOGUE_BEFORE_DIE));
  assert.ok(PROLOGUE_BEFORE_DIE.endsWith(LAST_LINES));
  assert.ok(PROLOGUE_SCENES[0].includes('오후 두 시 십칠 분'));
});

test('The old man tells his whole story before the bottle, and only one sentence was added to the first ten scenes', () => {
  assert.equal(BOTTLE_PROLOGUE.length, 16);
  assert.equal(BOTTLE_PROLOGUE.slice(0, 10).join('\n\n').replace(`\n${BOTTLE_LINE}`, ''), PROLOGUE_BEFORE_DIE);
  assert.ok(BOTTLE_PROLOGUE[9].includes(BOTTLE_LINE));
  assert.ok(BOTTLE_PROLOGUE.at(-1).endsWith(BOTTLE_LAST_LINES));
  const told = OLD_MAN_SCENES.join('\n');
  for (const words of ['살아라.', '두 다리는 가져갔어', '세상에 대한 내 마지막 대답', '혼흡귀납(魂吸鬼納)', '혼박금제(魂魄禁制)', '선택은 네가 해']) assert.ok(told.includes(words), words);
  assert.ok(told.length > PROLOGUE.slice(PROLOGUE.indexOf('『칠혼기록경'), PROLOGUE.indexOf('이번엔 진짜로 끊어졌다')).length * 0.95);
});

test('An adventure begun before the bottle goes on by its old rules', () => {
  const plan = { ...adventure(5).story.plan, v: 1 };
  const world = composeAdventure(base, plan);
  const state = JSON.parse(JSON.stringify(settleSoulAnswer(drawSoul(start(world)), world, 'bind')));
  assert.equal(state.log[0].text, LAST_LINES);
  assert.equal(state.skills[0].name, plan.ability);
  assert.equal(state.skills[0].owner, plan.voice);
  assert.equal(bindingStatus(state), null);
  assert.equal(soulStatus(state), null);
  assert.deepEqual(adventureWorld(base, state).story.acts, world.story.acts);
});

test('There are far more than a hundred thousand storylines', () => {
  assert.equal(countStorylines(), 748431360);
});

test('The bottle wakes the ability the adventure was built around, however it is drunk', () => {
  for (let n = 0; n < 60; n++) {
    const world = adventure(n);
    const { plan } = world.story;
    const { offer } = bindingStatus(drink(start(world), ['sip', 'all', 'endure'][n % 3]));
    assert.equal(offer.name, plan.ability);
    assert.equal(offer.kind, plan.kind);
    assert.ok(VOICES[plan.kind]);
  }
});

test('A saved adventure is the same after a reload, and older saves keep their fixed story', () => {
  const world = adventure(5);
  const saved = JSON.parse(JSON.stringify(begin(world)));
  assert.deepEqual(adventureWorld(base, saved).story, world.story);
  assert.equal(adventureWorld(base, start(base)), null);
});

test('Every adventure is complete: no open placeholders, known people and places, reachable best ending', () => {
  for (let n = 0; n < 300; n++) {
    const world = adventure(n * 3 + 1);
    assert.ok(!/\{(음성|능력|마무리|집)|undefined/.test(JSON.stringify(world.story)), JSON.stringify(world.story.plan));
    const scenes = scenesOf(world);
    assert.equal(scenes.length, 11);
    const people = new Set(world.npcs.map(p => p.id));
    const places = new Set(world.locations.map(l => l.id));
    for (const scene of scenes) {
      assert.ok(places.has(scene.loc));
      assert.ok(scene.npcs.every(id => people.has(id)));
      assert.ok(scene.choices.length >= 3 && scene.choices.every(c => !c.fate || people.has(c.fate.npc)));
      assert.equal(new Set(scene.choices.map(c => c.path)).size, scene.choices.length);
    }
    assert.deepEqual(Object.keys(world.story.fates).sort(), supportingCast(world).map(p => p.id).sort());
    if (n < 25) assert.ok(canReachTrueEnding(world), JSON.stringify(world.story.plan));
  }
});

test('Adventures end, and the endings differ', () => {
  const endings = {};
  for (let n = 0; n < 12; n++) for (const [key, count] of Object.entries(simulatePlays(adventure(n * 70), 40).endings)) endings[key] = (endings[key] || 0) + count;
  assert.ok(Object.values(endings).filter(Boolean).length >= 8);
});

test('The first scene waits for the first ability', () => {
  const world = adventure(9);
  const before = start(world);
  assert.equal(before.log.length, 1);
  assert.equal(before.log[0].text, BOTTLE_LAST_LINES);
  assert.ok(begin(world).log.at(-1).text.includes(scenesOf(world)[0].title));
});

test('The AI hears only what the story has reached', () => {
  const world = adventure(3);
  const state = begin(world);
  const choice = state.choices[0];
  const text = buildStoryDirective(world, state, choice.text, choice, win);
  assert.ok(text.includes(world.story.facts[0].text) && text.includes('"nextScene"'));
  for (const fact of world.story.facts.slice(1)) assert.ok(!text.includes(fact.text));
  for (const person of world.npcs.slice(2)) assert.ok(!text.includes(person.name), person.name);
});

test('The AI words the next scene and its choices, while path, stat and difficulty stay with the engine', () => {
  const world = adventure(3);
  const state = begin(world);
  const choice = state.choices[0];
  const next = scenesOf(world)[1];
  const names = world.npcs.filter(p => next.text.includes(p.name)).map(p => p.name).join(' ');
  const nextScene = `돌방이 하나 더 있다. ${names} ${'찬 바람이 발목을 감고 지나간다. '.repeat(12)}`;
  const nextChoices = { [next.choices[0].path]: '떨어진 돌가루를 쓸어 치우고 앞으로 나선다.', nowhere: '없는 길로 간다고 말한다.' };
  const raw = { narrative: '벽이 열린다. '.repeat(30), nextScene, nextChoices };
  const outcome = validateAIOutcome(world, state, choice.text, choice, win, raw);
  const after = executeTurnCommit(state, world, { turnId: 'a', actionText: choice.text, roll: win, outcome, choiceMeta: choice }).state;
  assert.ok(after.log.at(-1).text.includes('찬 바람이 발목을'));
  const told = after.choices.find(c => c.path === next.choices[0].path);
  assert.equal(told.text, nextChoices[next.choices[0].path]);
  assert.equal(told.stat, next.choices[0].stat);
  assert.equal(told.dc, next.choices[0].dc);
  assert.equal(after.choices.find(c => c.path === next.choices[1].path).text, next.choices[1].text);
  assert.ok(!after.choices.some(c => c.text === nextChoices.nowhere));
  assert.equal(after.story.history.length, 1);
  assert.ok(buildStoryDirective(world, after, told.text, told, win).includes(choice.text.slice(0, 20)));
});

test('Without usable AI text the written scene is shown', () => {
  const world = adventure(3);
  const state = begin(world);
  const choice = state.choices[0];
  for (const outcome of [
    validateAIOutcome(world, state, choice.text, choice, win, { narrative: '벽이 열린다. '.repeat(30), nextScene: '짧다.', nextChoices: null }),
    generateOfflineOutcome(world, state, choice.text, choice, win)
  ]) {
    const after = executeTurnCommit(state, world, { turnId: 'a', actionText: choice.text, roll: win, outcome, choiceMeta: choice }).state;
    assert.ok(after.log.at(-1).text.includes(scenesOf(world)[1].text));
  }
});

test('After a failure only the choices may be reworded, and the scene stays', () => {
  const world = adventure(3);
  const state = begin(world);
  const choice = state.choices[0];
  const words = '손에 묻은 돌가루를 털고 한 번 더 벽 앞에 선다.';
  const outcome = validateAIOutcome(world, state, choice.text, choice, lose, { narrative: '벽은 그대로다. '.repeat(30), nextScene: '다른 곳이다. '.repeat(40), nextChoices: { [choice.path]: words } });
  const after = executeTurnCommit(state, world, { turnId: 'a', actionText: choice.text, roll: lose, outcome, choiceMeta: choice }).state;
  assert.equal(after.story.scene, 0);
  assert.equal(after.choices.find(c => c.path === choice.path).text, words);
  assert.ok(!after.log.at(-1).text.includes('다른 곳이다'));
});

test('A narrative loses the end that already tells the next scene', () => {
  const scene = '문 앞에 커다란 저울이 있다. 한쪽 접시에 돌이 있고 반대쪽은 비었다. 반지와 머리카락이 쌓였다.';
  const own = '벽이 밀려난다. 찬 공기가 들어온다. '.repeat(12).trim();
  assert.equal(cutForetold(`${own}\n\n커다란 저울이 놓여 있다. 한쪽 접시에 돌, 반대쪽에는 반지가 있다.`, scene, '벽을 민다'), own);
  assert.equal(cutForetold(`${own}\n\n발소리가 멀어진다.`, scene, '벽을 민다'), `${own}\n\n발소리가 멀어진다.`);
  assert.equal(tidyProse('"가자." 그가 말한다.'), '“가자.” 그가 말한다.');
  const long = tidyProse('문이 천천히 열리고 바람이 분다. '.repeat(30));
  assert.ok(long.includes('\n\n'));
  assert.equal(long.replace(/\s/g, ''), '문이 천천히 열리고 바람이 분다. '.repeat(30).replace(/\s/g, ''));
});

test('Endings of different storylines have different numbers, and the collection keeps unmet names hidden', t => {
  const store = {};
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  t.after(() => { delete globalThis.localStorage; });
  const numbers = [1, 2, 3].map(n => {
    const world = adventure(n * 100);
    const state = begin(world);
    state.story.ending = 'wayHome';
    const epilogue = getStoryEpilogue(world, state);
    assert.ok(Number.isSafeInteger(epilogue.number));
    if (n === 1) collectEpilogue(world.id, epilogue);
    return epilogue.number;
  });
  assert.equal(new Set(numbers).size, 3);
  const met = supportingCast(adventure(100)).map(p => p.name);
  const html = renderCollection(base, x => x, adventureBook());
  for (const name of met) assert.ok(html.includes(name));
  const unmet = adventureBook().cast.filter(p => !met.includes(p.name) && p.id !== 'v-summon');
  for (const person of unmet) assert.ok(!html.includes(`<strong>${person.name}</strong>`));
  assert.ok(html.includes('아직 만나지 못한 인물') && !html.includes('{'));
});

test('Every prologue scene has its picture, set beside one line of that scene', () => {
  assert.equal(PROLOGUE_ART.length, BOTTLE_PROLOGUE.length);
  PROLOGUE_ART.forEach(({ after, alt }, i) => {
    assert.equal(BOTTLE_PROLOGUE[i].split('\n').filter(line => line.includes(after)).length, 1, after);
    assert.ok(alt);
    assert.ok(existsSync(new URL(`../assets/prologue/${i + 1}.webp`, import.meta.url)));
  });
});
