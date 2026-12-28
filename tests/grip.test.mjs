import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, GRIP_LENGTH, TURNS, gripCheck, gripLength, gripOf, inTurn, mendBreaks } from '../js/core/grip.js';

const at = (turn, piece = null, seed = 12345) => ({ turn, story: { open: { seed, piece } } });

test('every way a scene can turn is met before one comes twice', () => {
  for (const list of [...Object.values(TURNS), ENDINGS]) for (const seed of [0, 7, 991, 2 ** 31]) {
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

test('fun never brings false traces of the child, and a fight keeps its own rules', () => {
  for (const isFight of [true, false]) assert.match(gripCheck(at(1), { isFight }), /수정이의 이름, 물건, 목소리/);
  assert.doesNotMatch(gripCheck(at(1), { isFight: true }), /이번 장면에서 뒤집히는 것/);
  assert.match(gripCheck(at(1), { isWon: false }), /왜 안 되었고/);
  assert.doesNotMatch(gripCheck(at(1), { text: '이발소에 들어간다' }), /재미의 본보기/);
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
