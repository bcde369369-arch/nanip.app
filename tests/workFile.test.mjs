import test from 'node:test';
import assert from 'node:assert/strict';
import { WORK_FORMAT, idOf, isFromFile, readWorkFile } from '../js/core/workFile.js';
import { publicText, said, unread, usable } from '../js/core/workBook.js';

const FILE = {
  format: WORK_FORMAT, title: '시험 소설', size: 50000, share: 15,
  outline: { premise: '한 사람이 길을 떠난다.', opening: '문이 열린다.' },
  notes: [{ title: '1권', summary: '길을 떠난다.' }, { title: '2권' }],
  craft: { numbers: { sentence: 30, bad: '많음' }, scenes: { battle: { how: ['부딪히는 순간에는 문장을 짧게 끊는다.', '소리를 먼저 들려주고 모습은 나중에 보인다.', '결과는 둘레가 망가지는 것으로 보여 준다.'], pace: '빠르게', sample: '가'.repeat(300), numbers: { sentence: 20 } }, other: { how: ['a', 'b', 'c'] } } },
  people: [
    { name: '백리향', kind: '조연', count: 5, faction: '설운곡' },
    { name: '한도겸', aliases: ['도겸', '한도겸', 3], kind: '주연', count: 90, first: 1, look: ' 낡은   옷 ', secret: '없는 칸' },
    { name: '한도겸', kind: '적', look: '두 번째' }, { name: '빈사람', kind: '조연' }, { name: '이상함', kind: '왕', look: '모자' }
  ],
  factions: [{ name: '설운곡', kind: '문파', base: '눈 덮인 골짜기' }],
  skills: [{ name: '유리검결', kind: '무공', effect: 'x'.repeat(5000) }]
};
const read = (change = {}, works) => readWorkFile(JSON.stringify({ ...FILE, ...change }), works);

test('a file becomes a work that is only for reference', () => {
  const { work, isNew } = read({ own: true });
  assert.ok(isNew && isFromFile(work));
  assert.equal(work.own, false);
  assert.deepEqual(work.people.map(p => [p.id, p.name, p.kind]), [['p1', '한도겸', '주연'], ['p2', '백리향', '조연'], ['p3', '이상함', '단역']]);
  assert.equal(said(work.people[0], 'look'), '낡은 옷');
  assert.equal(work.people[0].text.secret, undefined);
  assert.deepEqual(work.people[0].aliases, ['도겸']);
  assert.equal(work.skills[0].text.effect.length, 1800);
  assert.equal(usable(work, 'people').length, 0); // nothing goes into writing before it is made one's own
  assert.equal(work.skim.done.length, 15);
  assert.equal(work.skim.notes.length, 1);
  assert.equal(unread(work).length, work.total);
  assert.ok(publicText(work) !== undefined);
});

test('styles keep their numbers, and unknown scenes are dropped', () => {
  const { craft } = read().work;
  assert.deepEqual(Object.keys(craft.scenes), ['battle']);
  assert.equal(craft.scenes.battle.sample.length, 300);
  assert.deepEqual(craft.numbers, { sentence: 30 });
  assert.deepEqual(craft.scenes.battle.numbers, { sentence: 20 });
});

test('the same title again renews the book and keeps what was made one\'s own', () => {
  const { work } = read();
  work.people[0].mine = { name: '새 이름', text: { look: '새 옷' } };
  work.people[0].edited = ['look'];
  work.people[0].text.look = '고친 옷';
  const again = read({ people: [{ name: '한도겸', kind: '주연', look: '다른 옷', past: '새로 안 일' }] }, [work]);
  assert.equal(again.isNew, false);
  assert.equal(again.work.id, idOf('시험 소설'));
  assert.equal(again.work.people[0].mine.name, '새 이름');
  assert.equal(said(again.work.people[0], 'look'), '고친 옷');
  assert.equal(said(again.work.people[0], 'past'), '새로 안 일');
});

test('other files are turned away', () => {
  for (const [json, say] of [['{', /읽을 수 없는/], ['{"format":"X"}', /작품 도감 파일이 아닙니다/], ['null', /작품 도감 파일이 아닙니다/], [JSON.stringify({ format: WORK_FORMAT }), /이름이 없는/], [JSON.stringify({ format: WORK_FORMAT, title: '빈 책', people: 3 }), /담긴 내용이 없습니다/]]) {
    assert.throws(() => readWorkFile(json), say);
  }
});
