import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { checkCast, emptyCast, readStyle, sameCast } from '../js/core/worldCast.js';
import { composeCraft, craftPrompt } from '../js/core/styleEngine.js';
import { TRIALS, trialScene } from '../js/core/styleTrial.js';
import { judgeStoryTurn, buildStoryDirective } from '../js/core/storyArc.js';
import { sceneKinds } from '../js/core/openDirective.js';

const numbers = { sentence: 20, short: 40, long: 3, paragraph: 2, talk: 10, past: 60, now: 10, cut: 20, likeness: 2, sounds: 3 };
const scene = name => ({ how: [1, 2, 3].map(i => `${name} 규칙 ${i}을 지켜 짧게 적는다`), pace: `${name} 호흡`, senses: '', avoid: [], sample: `${name} 본보기 글.\n둘째 줄.`, numbers });
const craft = (name, kinds) => ({ numbers, scenes: Object.fromEntries(kinds.map(k => [k, scene(`${name} ${k}`)])) });
const A = craft('가', ['battle', 'mood', 'talk', 'feeling', 'hook', 'method']);
const B = craft('나', ['mood', 'talk']);
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('every kind of scene can come from its own novel', () => {
  const crafts = new Map([['a', A], ['b', B]]);
  const mixed = composeCraft({ main: 'a', mood: 'b', battle: 'b' }, crafts);
  assert.match(mixed.scenes.mood.how[0], /^나 mood/);
  assert.match(mixed.scenes.battle.how[0], /^가 battle/, 'b has no battle, so the main one stays');
  assert.deepEqual(Object.keys(composeCraft({ mood: 'b' }, crafts).scenes), ['mood']);
  assert.equal(composeCraft({}, crafts), null);
  assert.equal(composeCraft({ main: 'gone' }, crafts), null);
});

test('only rules, samples and numbers are sent, and nothing that could break the prompt', () => {
  const style = readStyle({ title: '남의 소설', numbers: { ...numbers, sentence: 'x' }, scenes: { ...A.scenes, battle: { ...scene('전투'), how: ['{규칙} <b>하나를 지킨다', '둘을 지킨다', '셋을 지킨다', 7], source: '원작' }, mood: { how: ['하나'] }, other: scene('다른') } });
  assert.doesNotMatch(JSON.stringify(style), /남의 소설|원작|<b>|다른/);
  assert.equal(style.numbers, null); assert.equal(style.scenes.mood, undefined);
  assert.match(style.scenes.battle.sample, /\n/);
  assert.equal(readStyle(null), null); assert.equal(checkCast({}).cast.style, null);
  assert.deepEqual(readStyle(readStyle(A)), readStyle(A));
});

test('a cast with another style is another cast', () => {
  const plain = emptyCast();
  assert.ok(sameCast(plain, { ...emptyCast(), style: undefined }));
  assert.ok(!sameCast(plain, { ...plain, style: A }));
  assert.ok(sameCast({ ...plain, style: A }, checkCast({ style: A }).cast));
});

test('the game knows which kind of scene it is in', () => {
  for (const [kind, first] of [['battle', 'battle'], ['mood', 'mood'], ['talk', 'talk']]) {
    for (const seed of [3, 11, 77]) {
      const { world, state, text, meta, roll } = trialScene(WORLDS[0], kind, rngOf(seed));
      const verdict = judgeStoryTurn(world, state, text, meta, roll);
      const kinds = sceneKinds(state, verdict, text);
      assert.equal(kinds[0], first, `${kind} ${meta.act.type}`);
      const told = craftPrompt({ craft: A }, '', { kinds, samples: 1 });
      assert.match(told, new RegExp(`가 ${first} 규칙 1`));
      assert.match(told, /현재형으로 쓰는 것/);
      assert.equal(told.match(/본보기 글\./g).length, 2);
      assert.match(buildStoryDirective(world, state, text, meta, roll), /짧고 담백한 문장/);
      assert.doesNotMatch(buildStoryDirective({ ...world, hasStyle: true }, state, text, meta, roll), /짧고 담백한 문장/);
    }
  }
  assert.deepEqual(Object.keys(TRIALS), ['battle', 'mood', 'talk']);
  assert.equal(craftPrompt({ craft: B }, '', { kinds: ['battle', 'hook'] }), '', 'a scene without a style keeps the style of the game');
});
