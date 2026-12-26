import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRead, cleanNovel, hasEntries, createWork } from '../js/core/workBook.js';

const TEXT = '윤대성은 운봉사 문을 두드렸다. 노승이 나왔다. 고대의 퇴마 가문 이야기였다.';
const names = (answer, text, known) => Object.fromEntries(Object.entries(checkRead(answer, text, known)).map(([k, v]) => [k, v.map(e => e.name)]));
const people = (list, text = TEXT, known = []) => names({ people: list.map(n => (typeof n === 'string' ? { name: n } : n)) }, text, known).people;

test('a novel saved on an Apple device or with hidden marks between letters gives its names', () => {
  for (const text of [TEXT.normalize('NFD'), [...TEXT].join('\u200B'), [...TEXT].join('\u00AD')]) {
    assert.deepEqual(names({ people: [{ name: '윤대성' }], factions: [{ name: '운봉사' }] }, text), { people: ['윤대성'], factions: ['운봉사'], skills: [] });
    assert.equal(cleanNovel(text), TEXT);
  }
});

test('a name is kept when the part tells it in another way, and dropped when the text knows nothing of it', () => {
  assert.deepEqual(people(['윤대성(尹大成)', '‘윤대성’', '없는사람', '한도겸']), ['윤대성', '윤대성']);
  assert.deepEqual(people(['윤대성'], '대성은 뛰었다. 아무도 없었다.'), ['윤대성']);
  assert.deepEqual(people(['서문강'], '그는 뛰었다. 아무도 없었다.', ['서문강']), ['서문강']);
  assert.deepEqual(people([{ name: '검은 늑대', aliases: ['흑랑'] }, { name: '붉은 늑대', aliases: ['스승'] }], '흑랑이 웃었다. 스승은 없었다.'), ['검은 늑대']);
  assert.deepEqual(people(['운봉사 노승']), ['운봉사 노승']);
});

test('names of a novel in another language are kept in Korean', () => {
  assert.deepEqual(people(['존 스미스'], 'John Smith opened the door. "Who is there?" he asked.'), ['존 스미스']);
});

test('a work without entries is known as empty', () => {
  const work = createWork({ title: 't', text: TEXT });
  assert.equal(hasEntries(work), false);
  work.people.push({}); assert.equal(hasEntries(work), true);
});
