import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LOOKS, SHAPES, bodyKind, lookOf, shapeOf } from '../js/core/creatureLook.js';
import { WILD_SOULS } from '../js/core/wildSouls.js';
import { creatureOf, growCalled, needOf, resetLevel, showTurned } from '../js/core/servantBody.js';

test('the name tells the kind of body, and the young never become something to fear', () => {
  const kinds = { '방울 떨어뜨린 무당': 'human', '검은 두루마기의 혼': 'human', '안개 속의 여인': 'lady', '빈집을 지키던 개': 'beast', '되돌아온 개의 그림자': 'beast', '산을 등에 진 멧돼지': 'boar', '우리에 갇혔던 곰': 'bear', '백 번 이긴 검귀': 'warrior', '책을 다 읽은 악마': 'scholar', '아홉 그림자의 여왕': 'lady', '종을 삼킨 거인': 'goblin', '도깨비불': 'flame', '전쟁이 버린 신': 'warrior', '해를 문 까마귀': 'wing', '강을 막은 이무기': 'serpent', '성냥 한 개비의 혼': 'flame', '갱도의 막내': 'gentle', '이름표 없는 신발': 'gentle', '길 잃은 새끼 노루': 'gentle' };
  for (const [name, kind] of Object.entries(kinds)) assert.equal(bodyKind(name), kind, name);
  assert.deepEqual([bodyKind('잿빛 이리', true), bodyKind('서리 거미', true)], ['beast', 'spider']);
  assert.deepEqual([bodyKind('검은 두루마기의 혼', false, 'martial'), bodyKind('박 과장', false, 'magic'), bodyKind('잿빛 이리', true, 'summon')], ['warrior', 'scholar', 'beast']);
  assert.match(lookOf('갱도의 막내', 60).src, /flame-2/);
  for (const s of Object.values(WILD_SOULS).flat()) if (/소년|아이가 서|새끼/.test(s.look)) assert.equal(bodyKind(s.name), 'gentle', s.name);
});

test('every shape of every body has its words and its picture', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 19, 20, 500].map(shapeOf), [1, 1, 2, 2, 3, 3, 4, 4]);
  for (const words of Object.values(LOOKS)) assert.equal(new Set(words).size, SHAPES.length);
  const names = ['무당', '들개 늑대', '까마귀', '이무기', '성냥의 불', '막내', '여인', '무사', '서생', '도깨비', '호랑이', '곰', '멧돼지', '사슴', '여우', '거미', '거북'];
  assert.equal(new Set(names.map(n => bodyKind(n))).size, Object.keys(LOOKS).length);
  for (const name of names) for (const { from } of SHAPES) {
    assert.ok(existsSync(new URL(`..${lookOf(name, from).src.split('?')[0]}`, import.meta.url)), `${name} ${from}`);
  }
  assert.equal(lookOf('무당', 20).next, null);
});

test('the picture comes into the story once, when the shape changes and when it is lost', () => {
  const skill = { id: 'k', kind: 'summon', name: '잿빛 이리 부르기' };
  const state = { powers: { ghost: { now: 9, max: 9 } }, turn: 3, log: [], skills: [skill], story: { open: { hours: 0 }, souls: { servants: [] } } };
  const who = creatureOf(state, skill, true);
  growCalled(state, () => needOf(who));
  showTurned(state);
  assert.equal(state.log.length, 0, 'a level alone changes nothing');
  const { text } = growCalled(state, () => 200);
  assert.match(text, /잿빛 이리 · 단단한 몸/);
  showTurned(state);
  showTurned(state);
  assert.deepEqual(state.log.map(l => [l.type, l.name]), [['picture', '잿빛 이리']]);
  resetLevel(who, skill);
  showTurned(state);
  assert.match(state.log[1].src, /beast-1/);
});

test('a servant is drawn by its trade, also when its ability is not among the skills any more', () => {
  const servant = { id: 's1', name: '검은 두루마기의 혼', lv: 5, turned: true };
  const state = { powers: { ghost: { now: 9, max: 9 } }, turn: 3, log: [], skills: [{ id: 'k', kind: 'martial', name: '검', servant: 's1' }], story: { open: { hours: 0 }, souls: { servants: [servant] } } };
  showTurned(state);
  assert.match(state.log[0].src, /warrior-2/);
  servant.turned = true;
  state.skills = [];
  showTurned(state);
  assert.match(state.log[1].src, /human-2/);
});
