import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_KINDS, buildStylePrompt, checkStyle, cleanCraft, compareStyle, craftPrompt, settleBreaks, splitLong, findScenes, hasCraft, kindsIn, measure, mergeCraft } from '../js/core/styleEngine.js';

const fight = '칼날이 튀었다. 그는 막았다. 피했다. 주먹이 날아왔다. 쾅. 벽이 부서졌다. 비명이 터졌다. 공격이 이어졌다. 검을 휘둘렀다.\n';
const calm = '안개가 천천히 내려앉은 강가에는 오래된 나룻배 한 척이 마치 잠든 짐승처럼 고요하게 묶여 있었다. 새벽빛은 서늘했고 바람에서는 젖은 흙냄새가 났다.\n';
const rules = ['짧은 문장으로 상대의 낌새를 먼저 적는다', '부딪히는 순간에는 소리를 한 단어로 끊어 적는다', '결과는 다친 자리의 무게로 보여 준다'];
const scene = (extra = {}) => ({ how: rules, pace: '짧게 끊다가 끝에서 길어진다', senses: '소리를 먼저, 통증을 나중에 쓴다', avoid: [], sample: '', ...extra });

test('sentences, endings and dialogue are counted', () => {
  const n = measure('그는 문을 열었다. 바람이 분다. 낡은 의자 하나.\n"누구야?"\n"나야."');
  assert.equal(n.past, 33); assert.equal(n.now, 33); assert.equal(n.cut, 33);
  assert.ok(n.talk > 20 && n.talk < 50);
  assert.equal(measure('').sentence, 0);
});

test('a scene of the wanted kind is found, from more than one place', () => {
  const novel = Array.from({ length: 40 }, (_, i) => (i % 10 === 4 ? fight : calm).repeat(25)).join('\n');
  const battles = findScenes(novel, 'battle', { most: 4 });
  assert.ok(battles.length >= 3 && battles.every(b => b.includes('칼날')));
  assert.ok(findScenes(novel, 'mood', { most: 4 }).every(b => b.includes('안개')));
});

test('chapter endings are cut at the headings', () => {
  const novel = Array.from({ length: 8 }, (_, i) => `${i + 1}화\n${calm.repeat(30)}끝${i + 1} 문이 열렸다.`).join('\n');
  const ends = findScenes(novel, 'hook', { most: 3 });
  assert.equal(ends.length, 3);
  assert.ok(ends.every(e => /문이 열렸다\.\n\n\[다음 화\]\n안개/.test(e)));
});

test('what repeats the original or names its people is left out', () => {
  const novel = '강무진은 부러진 창을 내려놓고 하늘을 오래 올려다보았다 그리고 웃었다. 그 뒤로 비가 내렸다.';
  const sample = '경비원은 숨을 골랐다. 바퀴 자국이 젖어 있었다. '.repeat(8);
  const got = checkStyle(scene({ how: [...rules, '강무진의 시선을 따라간다', '예: 부러진 창을 내려놓고 하늘을 오래 올려다보았다 그리고 웃었다'], sample }), novel, ['강무진']);
  assert.deepEqual(got.how, rules);
  assert.ok(got.sample);
  assert.equal(checkStyle(scene({ sample: `${sample}부러진 창을 내려놓고 하늘을 오래 올려다보았다 그리고 웃었다.` }), novel).sample, '');
  assert.equal(checkStyle({ how: ['짧다'] }, novel), null);
  assert.deepEqual(Object.keys(cleanCraft({ scenes: { battle: scene(), mood: { how: [] } } }, novel, []).scenes), ['battle']);
});

test('the writing AI gets the style of the scene at hand', () => {
  const persona = { craft: { numbers: measure(fight.repeat(20)), scenes: { battle: scene(), feeling: scene({ how: rules.map(r => `감정: ${r}`) }) } } };
  assert.equal(kindsIn('골목에서 벌어지는 전투와 반격')[0], 'battle');
  const told = craftPrompt(persona, '지하도에서 전투가 벌어진다');
  assert.match(told, /<전투 장면>/); assert.doesNotMatch(told, /<감정 장면>/);
  assert.match(craftPrompt(persona, '', { whole: true }), /<감정 장면>/);
  assert.match(told, /한 문단에|줄을 바꾸는 편/);
  assert.equal(craftPrompt({}, '전투'), ''); assert.equal(hasCraft({}), false);
});

test('a draft is held against the style', () => {
  const want = measure(fight.repeat(20));
  assert.deepEqual(compareStyle(want, fight.repeat(10)), []);
  assert.ok(compareStyle(want, calm.repeat(10)).some(n => n.startsWith('문장이 깁니다')));
  assert.deepEqual(compareStyle(want, '짧은 글'), []);
});

test('line breaks are set right without touching a word', () => {
  const draft = Array.from({ length: 30 }, (_, i) => (i % 10 === 5 ? '"물러서라."' : i % 10 === 7 ? '쾅.' : `그는 창을 고쳐 잡고 ${i}걸음을 걸었다.`)).join('\n');
  const set = settleBreaks(draft, { paragraph: 2.2 });
  assert.equal(set.replace(/\s/g, ''), draft.replace(/\s/g, ''));
  assert.ok(set.split('\n\n').length < 20);
  assert.ok(set.includes('\n\n"물러서라."\n\n') && set.includes('\n\n쾅.\n\n'));
  assert.equal(settleBreaks(set, { paragraph: 1.3 }), set);
  assert.equal(settleBreaks(calm.repeat(5), { paragraph: 2 }), calm.repeat(5));
});

test('a text without paragraphs is cut without touching a word', () => {
  const draft = `${Array.from({ length: 14 }, (_, i) => `그는 문 앞에서 ${i}번 멈춘다.`).join(' ')} “누구십니까? 여긴 닫았습니다.” 사내가 말한다. 불이 꺼진다.`;
  const set = splitLong(draft, { paragraph: 2 });
  assert.equal(set.replace(/\s/g, ''), draft.replace(/\s/g, ''));
  assert.ok(set.split('\n\n').length >= 7);
  assert.match(set, /\n\n“누구십니까\? 여긴 닫았습니다\.”/);
  assert.equal(splitLong('한 문장이다. 두 문장이다.', { paragraph: 2 }), '한 문장이다. 두 문장이다.');
});

test('styles are mixed', () => {
  const a = { craft: { numbers: measure(fight.repeat(20)), scenes: { battle: scene() } } };
  const b = { craft: { numbers: measure(calm.repeat(20)), scenes: { battle: scene({ how: rules.map(r => `둘째 ${r}`) }) } } };
  const both = mergeCraft([a, {}, b]);
  assert.equal(both.scenes.battle.how.length, 6);
  assert.ok(both.numbers.sentence > a.craft.numbers.sentence && both.numbers.sentence < b.craft.numbers.sentence);
  assert.equal(mergeCraft([{}, {}]), undefined);
});

test('examples in brackets do not stay', () => {
  assert.equal(checkStyle(scene({ how: ['소리를 먼저 적는다(예: 회의실에서 전화가 울림). 그다음 몸을 적는다', ...rules] }), '없음').how[0], '소리를 먼저 적는다. 그다음 몸을 적는다');
});

test('every kind of scene has a question', () => {
  for (const { id } of SCENE_KINDS) assert.match(buildStylePrompt(id, ['글'], measure(fight)).systemPrompt, /sample/);
});

test('a speech of several sentences is never cut, also when somebody spoke before it', () => {
  const text = '“무섭지 않으십니까.” 당신이 묻는다. 해월은 하늘을 본다. “무섭지요. 밤마다 바람이 웁니다. 크게 웁니다.” 해월은 나뭇가지를 줍는다. 부러뜨린다. 당신은 다가간다. 멈춘다.';
  const out = splitLong(text, { paragraph: 3 });
  assert.ok(out.split('\n\n').some(p => p.startsWith('“무섭지요. 밤마다 바람이 웁니다. 크게 웁니다.”')), out);
  assert.equal(out.replace(/\s+/g, ' '), text);
  assert.ok(splitLong('『하나다. 둘이다. 셋이다. 넷이다. 다섯이다. 여섯이다.』', { paragraph: 2 }).split('\n\n').length === 1);
});
