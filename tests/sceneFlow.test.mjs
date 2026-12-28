import test from 'node:test';
import assert from 'node:assert/strict';
import { GAINS, flowInWords, freshIdeas, ideasInWords, isAsking, keepFlow, planFlow, thingsOf, wornThings } from '../js/core/sceneFlow.js';
import { checkText, closeSpeech } from '../js/core/writingEngine.js';

const at = (given = {}) => ({ seed: 5, spot: 'inn', piece: null, event: null, ...given });
/** Many turns at one place. */
function stay(turns, given = {}, plan = {}) {
  let open = at(given);
  return Array.from({ length: turns }, (_, turn) => {
    const flow = planFlow({ open, turn, where: 'person', text: '주인에게 까닭을 묻는다', near: ['역 앞', '시장'], ...plan });
    open = { ...open, ...keepFlow(open, turn, flow, `주인은 ${turn}월에 문을 닫았다`) };
    return { flow, open };
  });
}

test('a matter at one place comes to an end after a few turns, and something new may begin', () => {
  const gains = stay(12).map(t => t.flow.gain);
  assert.equal(gains[0], 'answer', 'who is asked answers at once');
  gains.forEach((g, i) => { assert.ok(GAINS[g]); if (i) assert.notEqual(g, gains[i - 1]); });
  const ends = gains.flatMap((g, i) => (g === 'close' ? [i] : []));
  assert.ok(ends.length >= 2); assert.equal(ends[0], 3); assert.equal(ends[1] - ends[0], 3);
});

test('going elsewhere starts the count anew', () => {
  const open = { ...stay(3).at(-1).open, spot: 'port' };
  assert.equal(planFlow({ open, turn: 3, where: 'person' }).stay, 0);
  assert.notEqual(planFlow({ open, turn: 3, where: 'person' }).gain, 'close');
});

test('a fight, an event, and what the rules reveal are never pushed aside', () => {
  const open = stay(3).at(-1).open;
  for (const given of [{ isHard: true }, { isRevealed: true }, { isPaid: true }]) assert.equal(planFlow({ open, turn: 3, where: 'person', ...given }).gain, null);
  assert.equal(planFlow({ open: { ...open, event: { type: 'foe' } }, turn: 3, where: 'person' }).gain, null);
  assert.equal(planFlow({ open: at({ piece: 1 }), turn: 0, where: 'below' }).gain, null);
  assert.equal(planFlow({ open: at(), turn: 0, where: 'alone' }).gain, 'meet');
  assert.equal(planFlow({ open: at({ flow: { spot: 'port', below: false, stay: 0, gain: 'meet' } }), turn: 0, where: 'alone' }).gain, 'trace');
});

test('what is known is told again only where it was learned, and is never doubled', () => {
  const { open } = stay(20).at(-1);
  assert.equal(open.facts.length, 12);
  assert.equal(planFlow({ open, turn: 20 }).facts.length, 4);
  assert.equal(planFlow({ open: { ...open, spot: 'port' }, turn: 20 }).facts.length, 0);
  assert.equal(keepFlow(open, 21, { stay: 0, gain: null }, open.facts[0].text).facts.length, 12);
  assert.deepEqual(keepFlow(at(), 1, { stay: 0, gain: null }, '수정이가 여기에 있었다').facts, []);
  assert.deepEqual(keepFlow(at(), 1, { stay: 0, gain: null }, undefined).facts, []);
  assert.match(flowInWords(planFlow({ open, turn: 20 })), /이미 밝혀진 것[\s\S]*주인은 19월에/);
});

test('things that came up again and again are given a rest, names are not', () => {
  assert.ok(thingsOf('해월이 빗자루를 든다. 염주알은 없다.').has('빗자루'));
  const scenes = ['해월이 빗자루를 든다. 재가 날린다.', '해월은 빗자루로 재를 쓴다.', '해월이 솥을 연다. 빗자루는 옆에 있다.'];
  assert.deepEqual(wornThings(scenes, ['해월']), ['빗자루']);
  assert.deepEqual(wornThings(scenes.slice(0, 2), []), []);
  assert.deepEqual(freshIdeas([{ text: '빗자루를 본다.' }, { text: '빗자루를 뺏는다.' }, { text: '역으로 간다.' }], ['빗자루']).map(i => i.text), ['빗자루를 본다.', '역으로 간다.']);
  assert.equal(freshIdeas(undefined, []), undefined);
  assert.match(ideasInWords({ near: ['역 앞'] }), /역 앞 쪽으로 간다/); assert.doesNotMatch(ideasInWords({ near: [] }), /undefined/);
});

test('asking is told from doing', () => {
  for (const t of ['해월에게 솥의 정체를 묻는다', '주인과 이야기를 나눈다', '왜 문을 닫았나?']) assert.ok(isAsking(t), t);
  for (const t of ['재를 한 줌 쥔다', '역 앞으로 간다', '']) assert.ok(!isAsking(t), t);
});

test('a speech left open is closed without another telling, and a made up child is caught', () => {
  assert.equal(closeSpeech('“쌀을 셉니다.\n\n“어디로 갔습니까.”'), '“쌀을 셉니다.”\n\n“어디로 갔습니까.”');
  assert.equal(closeSpeech('『하나다.』 “둘이다.”'), '『하나다.』 “둘이다.”');
  assert.equal(closeSpeech('"성냥은 안 켰습니다.\n\n"그럼 누가 켰습니까."'), '“성냥은 안 켰습니다.”\n\n"그럼 누가 켰습니까."');
  const told = '“어제 아침까지는 아이가 둘 있었습니다.” 해월이 말한다.';
  assert.ok(checkText(told).includes('trace')); assert.ok(!checkText(told, { isRevealed: true }).includes('trace'));
  assert.ok(!checkText('“산 아래 아이들이 새긴 이름입니다.” 해월이 말한다.').includes('trace'));
});
