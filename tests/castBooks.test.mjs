import test from 'node:test';
import assert from 'node:assert/strict';
import { entryFor, styleDetails } from '../js/castBooks.js';
import { addRead, checkRead, createWork, rankWork } from '../js/core/workBook.js';
import { vaultItems } from '../js/core/personaVault.js';
import { checkCast, emptyCast } from '../js/core/worldCast.js';

const people = [{ name: '강이준', kind: '주연', title: '떠돌이 검객', faction: '청명루', personality: '냉정하다.', speech: '짧은 반말' }, { name: '마태수', kind: '적', title: '빚을 사는 자' }];
const factions = [{ name: '청명루', kind: '문파', side: '사파', creed: '빚은 갚는다.' }];
const skills = [{ name: '잿빛 여우', kind: '영물', look: '꼬리에 불이 붙은 여우다.' }];
const book = own => {
  const text = [...people, ...factions, ...skills].map(x => `${x.name}은 여기에 있었다. ${x.name}이 웃었다.`).join('\n');
  const work = createWork({ title: '책', text, own });
  addRead(work, checkRead({ people, factions, skills }, text), 0);
  return rankWork(work, text);
};

test('people, factions and creatures of a novel become whole entries of the game', () => {
  const work = book(true);
  const items = vaultItems([work]);
  const put = (name, place) => entryFor([work], items.find(i => i.name === name), place);
  const { cast, problems } = checkCast({ ...emptyCast(), people: [put('강이준', 'people'), put('마태수', 'people')], factions: [put('청명루', 'factions')], beasts: [put('잿빛 여우', 'beasts')] });
  assert.deepEqual(problems, []);
  assert.equal(cast.people[0].voice, '짧은 반말');
  assert.equal(cast.people[1].side, 'foe');
  assert.equal(cast.factions[0].side, 'foe');
  assert.match(cast.beasts[0].look, /불이 붙은/);
});

test('what still is the original of another writer never becomes an entry', () => {
  const work = book(false);
  for (const item of vaultItems([work])) for (const place of ['people', 'beasts', 'factions']) assert.equal(entryFor([work], item, place), null, item.name);
});

test('the rules of a style are shown as text', () => {
  const html = styleDetails({ scenes: { battle: { how: ['<b>짧게</b>', '둘', '셋'], sample: '' } } });
  assert.doesNotMatch(html, /<b>짧게/);
  assert.match(html, /전투/);
});
