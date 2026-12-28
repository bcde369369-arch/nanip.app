import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAVOURS, WAYS, readMix, wayById } from '../js/core/tellingWays.js';
import { FAULTS, checkText, countCheck, gaitOf, pickWays, settleStyle, tellWays, waysInWords } from '../js/core/writingEngine.js';
import { checkCast, emptyCast, sameCast } from '../js/core/worldCast.js';
import { HOUSE_STYLE } from '../js/core/houseStyle.js';

/** The ways of many turns in a row, remembered as the game does. */
function play(turns, given = {}) {
  let told = [];
  return Array.from({ length: turns }, (_, turn) => { const ways = pickWays({ seed: 4242, turn, told, ...given }); told = tellWays(told, ways); return ways; });
}
const share = (all, flavour) => all.flat().filter(w => w.flavour === flavour).length / all.flat().length;

test('the store is whole: every way has a name, words of its own and a place to be used', () => {
  assert.ok(WAYS.length >= 40);
  assert.equal(new Set(WAYS.map(w => w.id)).size, WAYS.length);
  assert.equal(new Set(WAYS.map(w => w.name)).size, WAYS.length);
  for (const w of WAYS) {
    assert.ok(FLAVOURS[w.flavour] && /^[apb]+$/.test(w.at) && ['turn', 'how', 'fight'].includes(w.part) && w.say.length > 20, w.id);
    assert.equal(wayById(w.id), w);
    assert.doesNotMatch(w.say, /자살|유모차|인형|아이 신발/);
  }
});

test('a calm scene gets one that turns and one manner of another flavour, a fight or a horror only one', () => {
  for (const where of ['alone', 'person', 'below']) for (const ways of play(40, { where })) {
    assert.deepEqual(ways.map(w => w.part), ['turn', 'how']);
    assert.notEqual(ways[0].flavour, ways[1].flavour);
    assert.ok(ways.every(w => w.at.includes({ alone: 'a', person: 'p', below: 'b' }[where])));
  }
  for (const ways of play(20, { kinds: ['battle', 'hook'] })) assert.deepEqual(ways.map(w => w.part), ['fight']);
  for (const ways of play(20, { kinds: ['horror', 'mood'] })) { assert.equal(ways.length, 1); assert.notEqual(ways[0].flavour, 'laugh'); }
});

test('the same turn is told the same way, and nothing comes twice within five turns', () => {
  assert.deepEqual(pickWays({ seed: 9, turn: 3 }), pickWays({ seed: 9, turn: 3 }));
  for (const where of ['alone', 'person', 'below']) {
    const all = play(80, { where }).map(ways => ways.map(w => w.id));
    all.forEach((ids, i) => { for (const id of ids) assert.ok(!all.slice(Math.max(0, i - 3), i).flat().includes(id), `${where} ${i} ${id}`); });
    assert.ok(new Set(all.flat()).size >= 14, where);
  }
});

test('the author decides what comes often, and the child is never met with fear', () => {
  const much = share(play(200, { where: 'person', mix: { laugh: 2, fear: 0, heart: 0, tense: 0, talk: 0, seed: 0 } }), 'laugh');
  const little = share(play(200, { where: 'person', mix: { laugh: 0, heart: 2, tense: 2, talk: 2, fear: 2, seed: 2 } }), 'laugh');
  assert.ok(much > little * 1.5, `${much} ${little}`);
  assert.equal(share(play(200, { where: 'person', isChildHere: true, mix: { fear: 2 } }), 'fear'), 0);
});

test('a thing cannot come back before anything was told', () => {
  assert.ok(play(60, { turnsTold: 1 }).flat().every(w => !w.after));
  assert.ok(play(60).flat().some(w => w.after));
});

test('a style keeps its rules except those that make a scene dull or break the telling', () => {
  const how = ['넓은 풍경에서 시작해 사람으로 좁힌다', '짧은 문장을 세 번 잇는다', '서술은 과거형으로 쓴다', '소리는 한 줄에 세운다', '물건 이름을 정확히 적는다'];
  const craft = { numbers: null, scenes: { mood: { how }, battle: { how }, talk: { how: how.slice(0, 3) } } };
  const out = settleStyle(craft);
  assert.deepEqual(out.scenes.mood.how, [how[1], how[3], how[4]]);
  assert.equal(out.scenes.battle.how.length, 5);
  assert.equal(out.scenes.talk.how.length, 3, 'too little would be left of it');
  assert.equal(craft.scenes.mood.how.length, 5);
  assert.ok(Object.values(settleStyle(HOUSE_STYLE).scenes).every(s => s.how.length >= 3));
  assert.equal(settleStyle(null), null);
});

test('the ways follow what the style is good at', () => {
  assert.deepEqual(gaitOf({ sentence: 16, short: 50, talk: 40 }), ['short', 'talk']);
  assert.deepEqual(gaitOf({ sentence: 34, short: 10, talk: 5 }), ['long']);
  assert.deepEqual(gaitOf(null), []);
  const count = numbers => play(300, { where: 'alone', numbers }).flat().filter(w => w.suits === 'long').length;
  assert.ok(count({ sentence: 34, short: 10, talk: 5 }) > count({ sentence: 16, short: 50, talk: 5 }));
  assert.match(waysInWords([wayById('joke'), wayById('thrice')]), /뒤집히는 것: .+\n- 이번 장면을 들려주는 법: /);
});

const GOOD = '당신은 문을 민다. 문은 열리지 않는다.\n\n“당기세요.”\n\n안에서 누가 말한다. 당신은 당긴다. 문고리가 빠진다.\n\n“그것도 아닌데요.”\n\n당신은 문고리를 주머니에 넣는다. 버릴 데가 없다.\n\n문이 저절로 열린다.';
test('the check finds what is dull without asking an AI', () => {
  const length = [60, 400];
  assert.deepEqual(checkText(GOOD, { length }), []);
  assert.ok(checkText(`안개가 거리를 덮는다. ${GOOD}`, { length }).includes('scenery'));
  assert.ok(checkText(GOOD.replace(/[“”]/g, ''), { length }).includes('silent'));
  assert.ok(checkText(GOOD, { length, before: '당신은 문고리를 주머니에 넣는다.' }).includes('again'));
  assert.ok(checkText(GOOD, { length: [10, 60] }).includes('long'));
  assert.ok(checkText('당신은 앉는다. “네.”', { length }).includes('short'));
  assert.ok(checkText(`${GOOD}\n\n바람이 분다. 문이 닫힌다. 당신은 걷는다. 당신은 멈춘다.`, { length }).includes('trailing'));
  assert.deepEqual(checkText('', { length }), ['short']);
  let log = countCheck(null, []); log = countCheck(log, ['worn', 'long']); log = countCheck(log, ['worn']);
  assert.deepEqual(log, { n: 3, clean: 1, by: { worn: 2, long: 1 } });
  assert.ok(Object.keys(log.by).every(f => FAULTS[f]));
});

test('what the author picks is sent with the cast, and anything else is left out', () => {
  assert.equal(readMix(null), null); assert.equal(readMix({ fear: 1, laugh: 7, evil: 2 }), null);
  const cast = checkCast({ ...emptyCast(), mix: { fear: 2, evil: 1 } }).cast;
  assert.deepEqual(cast.mix, { fear: 2, laugh: 1, heart: 1, tense: 1, talk: 1, seed: 1 });
  assert.ok(!sameCast(emptyCast(), cast)); assert.ok(sameCast(cast, checkCast(structuredClone(cast)).cast));
  assert.ok(sameCast(emptyCast(), checkCast({}).cast), 'what was sent before this was possible is as usual');
});
