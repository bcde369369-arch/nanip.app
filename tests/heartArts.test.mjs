import test from 'node:test';
import assert from 'node:assert/strict';
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS, findArts, soundsLike } from '../js/core/heartArts.js';

const count = (key, value) => HEART_ARTS.filter(a => a[key] === value).length;

test('there are 1,000 different arts, 100 of them written by hand', () => {
  assert.equal(HEART_ARTS.length, 1000);
  for (const key of ['id', 'name']) assert.equal(new Set(HEART_ARTS.map(a => a[key])).size, 1000, key);
  assert.equal(new Set(HEART_ARTS.map(a => a.mean + a.text)).size, 1000);
  assert.equal(count('isSignature', true), 100);
  assert.deepEqual(Object.keys(ART_GRADES).map(g => count('grade', g)), [400, 300, 180, 90, 30]);
  for (const line of Object.keys(ART_LINES)) assert.ok(count('line', line) >= 166, line);
  for (const source of Object.keys(ART_SOURCES)) assert.ok(count('source', source) >= 60, source);
});

test('every art says all there is to say, within the numbers of its grade', () => {
  for (const a of HEART_ARTS) {
    const grade = ART_GRADES[a.grade];
    assert.ok(ART_LINES[a.line] && ART_SOURCES[a.source], a.name);
    for (const key of ['name', 'mean', 'text', 'fill', 'cost']) assert.ok(a[key]?.trim() && !/undefined|\|/.test(a[key]), `${a.name} ${key}`);
    for (const key of ['saving', 'growth']) assert.ok(a[key] >= grade[key][0] && a[key] <= grade[key][1], `${a.name} ${key}`);
    assert.equal(a.stages, grade.stages);
  }
});

test('what saves the most of a grade does not also grow the fastest', () => {
  for (const g of Object.keys(ART_GRADES)) {
    const all = HEART_ARTS.filter(a => a.grade === g).sort((x, y) => y.saving - x.saving);
    assert.ok(all[0].growth < all.at(-1).growth, g);
  }
});

test('names known from other works, and rude ones, are not in the book', () => {
  const names = HEART_ARTS.map(a => a.name).join(' ');
  assert.doesNotMatch(names, /매화|암향|자하|천마|혈마|북명|흡성|구양|구음|규화|역근|세수|소림|화산|무당|제암|진천|청명|자지|보지/);
});

test('arts are found by word, line, source and grade', () => {
  assert.equal(findArts({ query: '포심흡혼식' })[0].source, 'emotion');
  assert.ok(findArts({ line: 'ma', grade: 'peak' }).every(a => a.line === 'ma' && a.grade === 'peak'));
  assert.equal(findArts({ query: '없는말입니다' }).length, 0);
});

test('a name taken out of another novel is noticed whatever its ending', () => {
  const art = HEART_ARTS.find(a => !a.isSignature);
  const core = art.id.split('-')[1];
  assert.ok(soundsLike([`${core}신공`]).some(x => x.art === art));
  assert.deepEqual(soundsLike(['가나다라마신공', '검법', '공']), []);
});
