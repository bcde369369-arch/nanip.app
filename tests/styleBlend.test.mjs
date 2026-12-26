import test from 'node:test';
import assert from 'node:assert/strict';
import { blendCalls, buildAdjustPrompt, buildBlendPrompt, buildJudgePrompt, readAdjusted, readBlend, readJudge, shuffled } from '../js/core/styleBlend.js';
import { withoutLikeness } from '../js/core/styleEngine.js';
import { readStyle } from '../js/core/worldCast.js';

const numbers = sentence => ({ sentence, short: 40, long: 3, paragraph: 2, talk: 10, past: 60, now: 10, cut: 20, likeness: 2, sounds: 3 });
const long = word => Array.from({ length: 24 }, (_, i) => `${word} ${i}번 문이 닫힌다.`).join(' ');
const scene = (name, n) => ({ how: [1, 2, 3].map(i => `${name} 규칙 ${i}을 지켜 짧게 적는다`), pace: `${name} 호흡`, senses: '', avoid: [], sample: long(name), numbers: n && numbers(n) });
const A = { numbers: numbers(20), scenes: { battle: scene('가 전투', 14), mood: scene('가 분위기'), talk: scene('가 대화', 18) } };
const B = { numbers: numbers(40), scenes: { mood: scene('나 분위기', 44), feeling: scene('나 감정') } };

test('every kind that any of the novels has is asked for once', () => {
  assert.deepEqual(blendCalls([A, B]).flat().sort(), ['battle', 'feeling', 'mood', 'talk']);
  assert.ok(blendCalls([A, B]).every(c => c.length <= 2));
  const { systemPrompt, userPrompt } = buildBlendPrompt([A, B], ['mood']);
  assert.match(userPrompt, /<작품 1, 뼈대>[\s\S]*가 분위기 규칙 1[\s\S]*<작품 2>[\s\S]*나 분위기 규칙 1/);
  assert.match(systemPrompt, /평균을 내지 마세요/);
  assert.match(userPrompt, /평균 44자/);
});

test('a scene keeps the rhythm of one novel and never the mean', () => {
  const { craft, why, missing } = readBlend([{ scenes: { mood: { ...scene('새 분위기'), rhythm: 2, why: '빛을 먼저 쓴다' }, battle: { ...scene('새 전투'), rhythm: 2 } } }, null], [A, B]);
  assert.equal(craft.scenes.mood.numbers.sentence, 44);
  assert.equal(craft.scenes.battle.numbers.sentence, 14, 'novel 2 has no battle, so its rhythm cannot be followed');
  assert.equal(craft.numbers.sentence, 20);
  assert.equal(why.mood, '빛을 먼저 쓴다');
  assert.deepEqual(missing.sort(), ['feeling', 'talk']);
  assert.match(craft.scenes.feeling.how[0], /^나 감정/);
  assert.ok(readStyle(craft).scenes.mood.sample);
  assert.equal(readBlend([null, null], [A, B]).craft, null);
});

test('a sample taken from a novel is left out', () => {
  const { craft } = readBlend([{ scenes: { mood: { ...scene('새 분위기'), sample: A.scenes.mood.sample } } }], [A, B]);
  assert.equal(craft.scenes.mood.sample, '');
});

test('a wish changes only the scenes that came back', () => {
  assert.match(buildAdjustPrompt(A, ['battle'], '더 거칠게').userPrompt, /더 거칠게/);
  const { craft, changed } = readAdjusted([{ scenes: { battle: scene('고친 전투'), feeling: scene('없던 감정') } }], A);
  assert.deepEqual(changed, ['battle']);
  assert.match(craft.scenes.battle.how[0], /^고친 전투/);
  assert.notEqual(craft.scenes.battle.numbers.sentence, 14);
  assert.deepEqual(craft.scenes.mood, A.scenes.mood);
  assert.equal(craft.scenes.feeling, undefined);
  assert.deepEqual(readAdjusted([{ scenes: {} }], A).changed, []);
});

test('a game does not read the comparisons of the sample', () => {
  const sample = `${long('부두')}\n목이 죄어 온다. 마치 기름때처럼 끈질기다. 쇠가 운다.`;
  const kept = withoutLikeness(sample);
  assert.doesNotMatch(kept, /기름때/);
  assert.match(kept, /목이 죄어 온다\. 쇠가 운다\./);
  assert.equal(withoutLikeness('마치 돌처럼 짧다.'), '마치 돌처럼 짧다.');
});

test('the judge reads without names, and the answer finds its way back', () => {
  let seed = 5;
  const order = shuffled(4, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
  assert.match(buildJudgePrompt(['첫 글', '둘째 글']).userPrompt, /\[글 2\]\n둘째 글/);
  assert.equal(readJudge({ best: 2, why: '좋다' }, [2, 0, 1]).best, 0);
  assert.equal(readJudge({ best: 9 }, [0, 1]), null);
  assert.equal(readJudge(null, [0, 1]), null);
});
