import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAVOURS, WAYS, readMix, wayById } from '../js/core/tellingWays.js';
import { ASIDES, FAULTS, OPENINGS, beatOf, callYou, checkText, countCheck, dropOrders, gaitOf, isPoor, pickWays, planInWords, planScene, readLikes, rememberScene, scoreLikes, settleStyle, tellWays, waysInWords, wishesFor } from '../js/core/writingEngine.js';
import { dueThread, keepThreads, mayLeave, readThread } from '../js/core/sceneThreads.js';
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
  assert.ok(checkText(GOOD, { length, before: '당신은 문고리를 주머니에 넣는다. 문이 저절로 스르륵 열린다.' }).length === 0, 'one short line may come back');
  assert.ok(checkText(`${GOOD} 당신은 문고리를 주머니에 넣는다. 당신은 문고리를 주머니에 넣는다.`, { length }).includes('again'));
  assert.ok(checkText(GOOD, { length: [10, 60] }).includes('long'));
  assert.ok(checkText('당신은 앉는다. “네.”', { length }).includes('short'));
  assert.ok(checkText(`${GOOD}\n\n바람이 분다. 문이 닫힌다. 당신은 걷는다. 당신은 멈춘다.`, { length }).includes('trailing'));
  assert.deepEqual(checkText('', { length }), ['short']);
  let log = countCheck(null, []); log = countCheck(log, ['worn', 'long']); log = countCheck(log, ['worn']);
  assert.deepEqual(log, { n: 3, clean: 1, by: { worn: 2, long: 1 }, again: 0 });
  assert.ok(Object.keys(log.by).every(f => FAULTS[f]));
});

test('what the author picks is sent with the cast, and anything else is left out', () => {
  assert.equal(readMix(null), null); assert.equal(readMix({ fear: 1, laugh: 7, evil: 2 }), null);
  const cast = checkCast({ ...emptyCast(), mix: { fear: 2, evil: 1 } }).cast;
  assert.deepEqual(cast.mix, { fear: 2, laugh: 1, heart: 1, tense: 1, talk: 1, seed: 1 });
  assert.ok(!sameCast(emptyCast(), cast)); assert.ok(sameCast(cast, checkCast(structuredClone(cast)).cast));
  assert.ok(sameCast(emptyCast(), checkCast({}).cast), 'what was sent before this was possible is as usual');
});

/** Many scenes in a row, each leaving something behind. */
function tell(turns, { kinds = ['mood'], where = 'alone', left = turn => `탁자 위의 잔 ${turn}개가 모두 엎어져 있었다`, ...given } = {}) {
  let open = { seed: 77, spot: 'inn', piece: null, event: null, threads: [], ...given };
  return Array.from({ length: turns }, (_, turn) => {
    const plan = planScene({ open, turn, kinds, where, numbers: null, turnsTold: turn });
    open = { ...open, ...rememberScene(open, turn, plan, plan.canLeave ? left(turn) : null) };
    return { plan, open };
  });
}

test('scenes do not open alike three times in a row, and the house crosses his mind only now and then', () => {
  assert.equal(new Set(OPENINGS.map(o => o.id)).size, OPENINGS.length);
  for (const where of ['alone', 'person', 'below']) {
    const all = tell(60, { where, piece: where === 'below' ? 1 : null });
    const ids = all.map(t => t.plan.opening.id);
    ids.forEach((id, i) => assert.ok(!ids.slice(Math.max(0, i - 2), i).includes(id), `${where} ${i}`));
    const asides = all.map(t => t.plan.aside).filter(Boolean);
    assert.ok(asides.length > 5 && asides.length < 40, `${asides.length}`);
    asides.forEach((a, i) => { assert.ok(ASIDES.includes(a)); assert.ok(!asides.slice(Math.max(0, i - 5), i).includes(a)); });
  }
});

test('what is left behind comes back stranger, then with its reason, and is gone', () => {
  const all = tell(30);
  const seen = {};
  for (const { plan } of all) if (plan.due) (seen[plan.due.thread.id] ||= []).push(plan.due.step);
  assert.ok(Object.keys(seen).length >= 3);
  for (const steps of Object.values(seen).slice(0, 2)) assert.deepEqual(steps, ['odd', 'reason']);
  assert.ok(all.every(({ open }) => open.threads.length <= 2));
  const { plan } = all.find(t => t.plan.due?.step === 'reason');
  assert.deepEqual(plan.ways.map(w => w.part), ['how'], 'the thread is what turns');
  assert.match(planInWords(plan), /까닭이 밝혀진다[\s\S]*들려주는 법/);
});

test('a thread waits at its place, and never comes in the middle of a fight', () => {
  const open = { spot: 'inn', piece: null, threads: keepThreads({ spot: 'inn', piece: null }, 1, { left: '벽시계가 거꾸로 걸려 있었다' }) };
  assert.equal(dueThread(open, 2), null); assert.equal(dueThread(open, 4).step, 'odd');
  assert.equal(dueThread({ ...open, spot: 'port' }, 9), null); assert.equal(dueThread({ ...open, piece: 2 }, 9), null);
  assert.equal(dueThread(open, 9, { isBusy: true }), null); assert.equal(dueThread(open, 99), null);
  assert.ok(mayLeave(open, 9)); assert.ok(!mayLeave({ ...open, threads: [...open.threads, ...open.threads] }, 9));
  assert.equal(planScene({ open: { ...open, seed: 1 }, turn: 9, kinds: ['battle'], where: 'person', numbers: null, turnsTold: 9 }).due, null);
});

test('no false trace of the child, and nothing unusable, is ever kept as a thread', () => {
  for (const bad of ['', '없음', null, 7, '수정이의 신발이 놓여 있었다', '재 위에 작은 발자국이 있었다', 'a door that was open', '가'.repeat(120)]) assert.equal(readThread(bad), null, String(bad));
  assert.equal(readThread(' “벽시계”가 거꾸로  걸려 있었다 '), '벽시계가 거꾸로 걸려 있었다');
});

test('after much dread there is a breath, after much quiet a tightening', () => {
  assert.ok(beatOf(['count', 'near', 'clock']).laugh > 1); assert.ok(beatOf(['count', 'near', 'clock']).fear < 1);
  assert.ok(beatOf(['joke', 'hand', 'lie', 'warm', 'odd']).fear > 1);
  assert.deepEqual(beatOf(['joke', 'near']), {}); assert.deepEqual(beatOf([]), {});
});

test('what the player liked comes more often, what bored them less', () => {
  let likes = scoreLikes(null, ['joke', 'gone'], 1);
  assert.deepEqual(likes, { joke: 1 });
  for (let i = 0; i < 9; i += 1) likes = scoreLikes(likes, ['joke'], 1);
  assert.deepEqual(likes, { joke: 3 }); assert.deepEqual(readLikes('x'), {});
  const count = given => play(400, { where: 'person', likes: given }).flat().filter(w => w.id === 'joke').length;
  assert.ok(count({ joke: 3 }) > count({ joke: -3 }));
});

test('orders the AI repeated are taken out, and the player is always ‘you’', () => {
  const ways = [wayById('slip')];
  assert.equal(dropOrders('해월이 입을 다문다. 덮는 솜씨가 서툴다. “덮는 솜씨가 서툴다.”\n\n종이 운다.', ways), '해월이 입을 다문다. “덮는 솜씨가 서툴다.”\n\n종이 운다.');
  assert.equal(dropOrders('덮는 솜씨가 서툴다.', ways), '덮는 솜씨가 서툴다.', 'never leaves nothing');
  assert.equal(callYou('대성은 멈춘다. “대성은 어디 있나.” 윤대성이 돌아본다. 대성상회는 닫혔다.'), '당신은 멈춘다. “대성은 어디 있나.” 당신이 돌아본다. 대성상회는 닫혔다.');
});

test('only a poor scene is paid for twice, and it is told what was wrong', () => {
  const length = [60, 400];
  assert.ok(checkText(GOOD.replace('버릴 데가 없다.', '당신은 버리지 않은 적이 없다.'), { length }).includes('knot'));
  assert.ok(checkText(GOOD.replace('버릴 데가 없다.', '크레파스 자국 같은 흠집이 있다.'), { length }).includes('trace'));
  assert.ok(checkText(GOOD, { length, before: '당신은 간다.\n\n\n당신은 온다.' }).includes('opening'));
  assert.ok(!isPoor([])); assert.ok(!isPoor(['trailing', 'worn'])); assert.ok(isPoor(['silent'])); assert.ok(isPoor(['trailing', 'worn', 'long']));
  for (const f of Object.keys(FAULTS)) assert.doesNotMatch(wishesFor([f]), /undefined/);
});
