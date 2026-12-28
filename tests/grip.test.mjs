import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, GRIP_LENGTH, gripCheck, gripLength, gripOf, inTurn, mendBreaks } from '../js/core/grip.js';

const at = (turn, piece = null, seed = 12345) => ({ turn, story: { open: { seed, piece } } });

test('every ending is met before one comes twice', () => {
  for (const list of [ENDINGS]) for (const seed of [0, 7, 991, 2 ** 31]) {
    const met = list.map((_, i) => inTurn(list, seed, i + 3));
    assert.equal(new Set(met).size, list.length);
  }
});

test('who is there and where one is decide what may turn', () => {
  assert.equal(gripOf(at(4)).where, 'alone');
  assert.equal(gripOf(at(4), { hasPeople: true }).where, 'person');
  assert.equal(gripOf(at(4, 2), { hasPeople: true }).where, 'below');
  assert.match(gripCheck(at(4, 2)), /바깥의 거리, 자동차/);
  assert.doesNotMatch(gripCheck(at(4)), /바깥의 거리, 자동차/);
});

test('fun never brings false traces of the child', () => {
  assert.match(gripCheck(at(1)), /수정이의 이름, 물건, 목소리/);
  assert.match(gripCheck(at(1), { ways: '- 고른 작법' }), /- 고른 작법\n- 끝맺음/);
  assert.match(gripCheck(at(1), { isWon: false }), /왜 안 되었고/);
  assert.match(gripCheck(at(1), { opening: { say: '소리로 연다.' }, aside: '치과 예약', isPaid: true, voices: [{ name: '해월', voice: '느린 존댓말' }] }), /소리로 연다\.[\s\S]*‘치과 예약’[\s\S]*까닭을 알게 된[\s\S]*해월: 느린 존댓말/);
  assert.match(gripCheck(at(1)), /회사, 아파트, 살림살이를 떠올리지 않는다/);
});

test('an everyday turn is short, and the player\'s choice of length still counts', () => {
  assert.deepEqual(gripLength('epic', false), GRIP_LENGTH.calm);
  assert.deepEqual(gripLength('epic', true), GRIP_LENGTH.epic);
  assert.deepEqual(gripLength('fast', false), GRIP_LENGTH.fast);
  assert.deepEqual(gripLength('?', true), GRIP_LENGTH.novel);
});

test('a line broken in the middle of a word is put together, and nothing else is touched', () => {
  assert.equal(mendBreaks('의자 몇 개가 보인\n\n다. 사내가 웃는다.'), '의자 몇 개가 보인다. 사내가 웃는다.');
  assert.equal(mendBreaks('문이\n\n열린다.\n\n“누구요.”'), '문이 열린다.\n\n“누구요.”');
  assert.equal(mendBreaks('끝났다.\n\n덜컹.'), '끝났다.\n\n덜컹.');
});
