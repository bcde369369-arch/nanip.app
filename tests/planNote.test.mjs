import assert from 'node:assert/strict';
import test from 'node:test';
import { NOTE_LIMIT, PLAN_KEYS, buildPlanPrompt, isFromNote, isInNote, readPlanAnswer } from '../js/core/planNote.js';

const note = '강서아가 사라졌다. 아버지는 검은 숲으로 간다.\n그림자단이 뒤를 쫓는다.';
const genres = [{ value: 'fantasy|FANTASY', label: '정통 판타지' }, { value: 'urban|URBAN FANTASY', label: '도시 판타지' }];

test('The prompt carries the note, asks only for the wanted fields and respects the decided ones', () => {
  const { systemPrompt, userPrompt } = buildPlanPrompt(note, { wanted: ['regions', 'fate'], kept: { title: '검은 숲의 아버지', regions: '무시' }, previous: '옛 값', genres });
  assert.ok(systemPrompt.includes('"regions"') && systemPrompt.includes('"fate"'));
  assert.ok(!systemPrompt.includes('"title"') && !systemPrompt.includes('장르 목록'));
  assert.ok(userPrompt.includes(note) && userPrompt.includes('제목: 검은 숲의 아버지') && userPrompt.includes('옛 값'));
  assert.ok(!userPrompt.includes('무시'));
  assert.ok(buildPlanPrompt('가'.repeat(NOTE_LIMIT * 2), { wanted: PLAN_KEYS, genres }).userPrompt.length < NOTE_LIMIT + 100);
});

test('Names from the note are told apart from the ones the AI made up', () => {
  for (const name of ['강서아', '검은 숲', '검은숲', '그림자단', '박서아']) assert.ok(isInNote(name, note), name);
  for (const name of ['레온', '하얀 숲', '김도윤']) assert.ok(!isInNote(name, note), name);
  const { values, invented } = readPlanAnswer({
    title: '그림자의 끝', regions: ['검은 숲', '폐역', '검은 숲', ''], rules: '힘을 쓰면 기억을 잃는다.', fate: '숲이\n닫힌다.',
    npcs: [{ name: '강서아', role: '딸, 열쇠', faction: '무소속' }, { name: '이:안', role: '', faction: '그림자단' }, { role: '이름 없음' }]
  }, note, { wanted: PLAN_KEYS, genres });
  assert.deepEqual(values, { title: '그림자의 끝', regions: '검은 숲, 폐역', npcs: '강서아:딸 열쇠:무소속, 이 안:주요 인물:그림자단', fate: '숲이 닫힌다.', rules: '힘을 쓰면 기억을 잃는다.' });
  assert.deepEqual(invented, { title: true, regions: ['폐역'], npcs: ['이 안'], fate: true, rules: true });
});

test('A sentence made of the words of the note is not called a suggestion', () => {
  assert.ok(isFromNote('아버지는 서아를 찾아 검은 숲으로 들어가고 그림자단에게 쫓긴다.', note));
  assert.ok(!isFromNote('마법을 쓸 때마다 수명이 하루씩 줄어든다.', note));
  const long = `${note} 마을 마차 때문에 수명산 하루방 줄넘기 `.repeat(400);
  assert.ok(isFromNote('아버지는 그림자단에게 쫓긴다.', long));
  assert.ok(!isFromNote('마법사는 수명을 하루씩 줄여서 때마다 갚는다.', long));
});

test('Unusable answers and fields nobody asked for are left out', () => {
  assert.deepEqual(readPlanAnswer(null, note, { wanted: PLAN_KEYS, genres }).values, {});
  assert.deepEqual(readPlanAnswer({ title: 3, genre: '무협', regions: 'a, b', factions: Array.from({ length: 9 }, (_, i) => `세력${i}`), premise: '부탁 안 함' }, note,
    { wanted: ['title', 'genre', 'regions', 'factions'], genres }).values,
  { regions: 'a, b', factions: '세력0, 세력1, 세력2, 세력3, 세력4, 세력5' });
  for (const genre of ['urban|URBAN FANTASY (도시 판타지)', '도시 판타지']) assert.equal(readPlanAnswer({ genre }, note, { wanted: ['genre'], genres }).values.genre, 'urban|URBAN FANTASY');
  assert.equal(readPlanAnswer({ genre: 'urban|URBAN FANTASY' }, note, { wanted: ['genre'], genres }).values.genre, 'urban|URBAN FANTASY');
});
