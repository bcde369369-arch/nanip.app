import test from 'node:test';
import assert from 'node:assert/strict';
import { aiTrouble } from '../js/core/aiTrouble.js';
import { addRead, addStory, applyTidy, buildOutlinePrompt, buildReadPrompt, buildRemakePrompt, checkOutline, checkRead, checkStory, copiedRuns, createWork, dropGuesses, findBorrowed, findName, forWriting, fromQuickLook, isRead, joinStories, ownNames, publicPersona, publicText, rankWork, readRemake, related, remakeProblems, said, splitNovel, startOver, styleOnly, unread, untidy, usable, withoutSource } from '../js/core/workBook.js';
import { buildPublishedWorld, encodeWorldShareCode, mergePersonasLocal } from '../js/core/storyDna.js';

// Written for this test
const TEXT = `한도겸은 눈 덮인 설운곡의 문을 두드렸다. 문을 연 사람은 백리향이었다. "늦었구나, 도겸." 백리향은 낡은 부채를 접으며 그를 안으로 들였다.
설운곡의 제자들은 새벽마다 유리검결을 익혔다. 한도겸은 그 검결을 배우러 왔지만 손이 떨렸다. 십 년 전 묵영회가 그의 마을을 태웠기 때문이다.
그날 밤 묵영회의 우두머리 서문강이 설운곡의 담을 넘었다. 도겸은 처음으로 검을 뽑았고 서문강은 웃으며 물러났다.`;
const READ = {
  people: [
    { name: '한도겸', aliases: ['도겸', '소협'], kind: '주연', faction: '설운곡', past: '십 년 전 마을을 잃었다.', goal: '없음' },
    { name: '백리향', kind: '조연', faction: '설운곡', look: '낡은 부채를 들고 다닌다.' },
    { name: '서문강', kind: '적', faction: '묵영회' },
    { name: '없는사람', kind: '조연' }, { name: '노인', kind: '단역' }
  ],
  factions: [{ name: '설운곡', kind: '문파', base: '눈 덮인 골짜기' }, { name: '묵영회', kind: '조직', enemies: '설운곡' }],
  skills: [{ name: '유리검결', kind: '무공', faction: '설운곡', effect: '새벽마다 익히는 검술이다.' }]
};
const book = (own = false) => {
  const work = createWork({ title: '설운', text: TEXT, own });
  return rankWork(addRead(work, checkRead(READ, TEXT), 0), TEXT);
};

test('a novel is read to the end: the parts together hold every sentence', () => {
  const long = Array.from({ length: 900 }, (_, i) => `${i}번째 줄에서 바람이 불고 문이 흔들렸다.`).join('\n');
  const parts = splitNovel(long, 3000);
  assert.ok(parts.length > 5 && parts.every(p => p.length <= 3750));
  assert.equal(parts.join('\n'), long);
  assert.equal(splitNovel('가'.repeat(10000), 3000).join(''), '가'.repeat(10000));
  assert.match(buildReadPrompt(parts[1], { index: 1, total: 9, known: ['한도겸'] }).userPrompt, /9조각 중 2번째[\s\S]*한도겸/);
});

test('only names that stand in the text are kept, and empty answers are not facts', () => {
  const read = checkRead(READ, TEXT);
  assert.deepEqual(read.people.map(p => p.name), ['한도겸', '백리향', '서문강']);
  assert.equal(read.people[0].facts.goal, undefined);
  assert.deepEqual(read.people[0].aliases, ['도겸']);
  assert.deepEqual(checkRead({ people: 'x' }, TEXT), { people: [], factions: [], skills: [] });
});

test('one person under two names becomes one entry, and facts from several parts are gathered', () => {
  const work = book();
  addRead(work, { people: [{ name: '도겸', aliases: [], kind: '주연', facts: { past: '여동생이 있었다.', look: '왼손에 흉터가 있다.' } }], factions: [], skills: [] }, 1);
  assert.equal(work.people.length, 3);
  assert.equal(said(work.people[0], 'past'), '십 년 전 마을을 잃었다. 여동생이 있었다.');
  assert.equal(new Set([...work.people, ...work.factions].map(e => e.id)).size, 5);
  const [batch] = untidy(work);
  assert.equal(batch.entries[0].name, '한도겸');
  applyTidy({ items: [{ id: '[p1]', past: '마을과 여동생을 잃었다.', goal: '지어낸 목표' }] }, batch);
  assert.equal(said(work.people[0], 'past'), '마을과 여동생을 잃었다.');
  assert.equal(said(work.people[0], 'goal'), '');
  assert.equal(untidy(work).length, 0);
  assert.ok(!isRead(work));
  addStory(work, checkStory(SCENE, 0));
  assert.ok(isRead(work));
  addRead(work, { people: [], factions: [], skills: [{ name: '비전 유리검결', aliases: [], kind: '무공', facts: { cost: '손이 언다.' } }] }, 2);
  assert.deepEqual([work.skills.length, work.skills[0].name, said(work.skills[0], 'cost')], [1, '유리검결', '손이 언다.']);
});

test('leads, supporting people and enemies are told apart, and entries know each other', () => {
  const work = book();
  assert.deepEqual(work.people.map(p => [p.name, p.kind]), [['한도겸', '주연'], ['서문강', '적'], ['백리향', '조연']].sort((a, b) => work.people.findIndex(p => p.name === a[0]) - work.people.findIndex(p => p.name === b[0])));
  const names = related(work, work.factions.find(f => f.name === '설운곡')).map(r => r.entry.name);
  for (const name of ['한도겸', '백리향', '묵영회', '유리검결']) assert.ok(names.includes(name), name);
});

test('the quick look fills the same book', () => {
  const read = checkRead(fromQuickLook({ protagonist: { name: '한도겸', motivation: '복수' }, npcs: [{ name: '백리향', role: '곡주', faction: '무소속' }], factions: ['설운곡', { name: '묵영회', alignment: '악' }], skills: READ.skills }), TEXT);
  assert.equal(read.people[0].facts.goal, '복수');
  assert.equal(read.people[1].facts.faction, undefined);
  assert.deepEqual(read.factions.map(f => f.name), ['설운곡', '묵영회']);
  assert.equal(read.skills.length, 1);
});

test('copied sentences are found whatever the spacing, and different ones are not', () => {
  const copied = '바람이 불었다. 새벽마다 유리검결을 익혔다 한도겸은 그 검결을 배우러 왔지만, 손이 떨렸다. 그리고 떠났다.';
  assert.equal(copiedRuns(copied, TEXT).length, 1);
  assert.match(copiedRuns(copied, TEXT)[0], /^새벽마다[\s\S]*떨렸다$/);
  assert.equal(copiedRuns('그는 눈길을 걸어 골짜기에 닿았고, 늙은 여인이 말없이 문을 열어 주었다.', TEXT).length, 0);
  const start = Date.now();
  const novel = Array.from({ length: 40000 }, (_, i) => `${i * 7919} 사람이 강을 건너 ${i % 97}번째 마을로 갔다.`).join('\n');
  assert.equal(copiedRuns(`${'새로운 이야기 하나. '.repeat(3000)}${novel.slice(500000, 500100)}`, novel).length, 1);
  assert.ok(Date.now() - start < 4000);
});

test('names of the original are found in a draft, common words of the genre are not', () => {
  const work = book();
  work.factions.push({ ...work.factions[0], id: 'f9', name: '화산파', aliases: [] });
  work.people.push({ ...work.people[0], id: 'p9', name: '수정', aliases: [] });
  assert.ok(!ownNames(work).includes('화산파'));
  assert.ok(findName('수정이 웃었다', '수정') >= 0);
  assert.equal(findName('글을 수정했다', '수정'), -1);
  assert.equal(findName('새유리검결', '유리검결'), -1);
  const sources = [{ title: '설운', names: ownNames(work), text: TEXT }];
  const found = findBorrowed('화산파의 제자가 서문강을 만났다. 원고를 수정하고 묵영회로 갔다.', sources, ['묵영회']);
  assert.deepEqual(found.names.map(n => n.name), ['서문강']);
  assert.equal(found.runs.length, 0);
});

test('a remade entry may not keep names or sentences, and only clean ones reach the writing tools', () => {
  const work = book();
  const [hero, ...others] = work.people;
  const { systemPrompt, userPrompt } = buildRemakePrompt(work, 'people', [hero], { idea: '바다 이야기' });
  assert.match(systemPrompt, /전혀 다른/); assert.match(userPrompt, /바다 이야기[\s\S]*한도겸/);
  const [{ mine }] = readRemake({ items: [{ id: 'p1', name: '노을, 진', title: '등대지기: 견습', past: '폭풍으로 배를 잃었다.', goal: '없음' }] }, 'people', [hero]);
  assert.equal(mine.name, '노을 진');
  assert.deepEqual(remakeProblems(mine, hero, work, TEXT), []);
  assert.match(remakeProblems({ name: '노을', text: { relations: '서문강(원수)' } }, hero, work, TEXT)[0], /서문강/);
  assert.match(remakeProblems({ name: '한도겸', text: {} }, hero, work, TEXT).join(), /같습니다/);
  const [sword] = work.skills;
  sword.facts.owner = ['한도겸'];
  hero.mine = mine;
  assert.match(buildRemakePrompt(work, 'skills', [sword]).userPrompt, /내가 만든 설정[\s\S]*주인: 노을 진/);
  delete hero.mine;
  assert.equal(usable(work, 'people').length, 0);
  assert.deepEqual(forWriting(work), { npcs: [], factions: [], glossary: [] });
  hero.mine = mine; others[0].mine = { name: '서문강', text: {}, problems: ['x'] };
  const ready = forWriting(work);
  assert.equal(ready.npcs.length, 1);
  assert.equal(ready.npcs[0].role, '등대지기');
  assert.ok(ownNames(work).every(name => findName(publicText(ready), name) < 0));
  assert.equal(forWriting(book(true)).npcs.length, 3);
});

test('a persona of somebody else keeps only the style, and nothing of a source leaves with a published world', () => {
  const persona = { label: '비장 · 3인칭', styleGuide: '짧은 문장', samplePassages: [TEXT], sampleLines: ['늦었구나'], npcs: [{ name: '한도겸' }], factions: ['설운곡'], protagonist: { name: '한도겸' }, glossary: ['유리검결: 검술'], worldRules: '설운곡의 법', sourceTitle: '설운', sourceBooks: ['설운'] };
  const safe = JSON.stringify({ ...styleOnly(persona), sourceTitle: '' });
  assert.ok(/짧은 문장/.test(safe) && !/도겸|설운|유리/.test(safe));
  assert.deepEqual(withoutSource(persona).samplePassages, []);
  assert.deepEqual(withoutSource({ ...persona, source: 'own' }).samplePassages, [TEXT]);
  assert.equal(publicPersona(persona).sourceTitle, undefined);
  const world = buildPublishedWorld({ title: '새 이야기', prologue: '바다가 울었다.', extractedPersona: persona });
  const code = Buffer.from(encodeWorldShareCode({ ...world, extractedPersona: persona }).slice(7), 'base64').toString();
  for (const out of [JSON.stringify(world), code]) assert.ok(!out.includes('늦었구나') && !out.includes('"설운"'));
  assert.equal(mergePersonasLocal([{ ...persona, source: 'own' }, persona]).source, undefined);
});

const SCENE = { story: { title: '눈 덮인 문', summary: '한도겸이 설운곡의 문을 두드리고 백리향이 그를 들인다. 도겸은 검결을 배운다.', events: [{ what: '도겸이 설운곡에 온다', why: '마을을 잃었다', result: '제자가 된다' }, '서문강이 담을 넘는다', { why: 'x' }], clues: '서문강이 웃은 까닭', rules: '없음', feelings: 7 } };

test('what happens in each part is kept in order, and old books only miss the story', () => {
  const work = book();
  assert.deepEqual(unread(work), [{ index: 0, storyOnly: true }]);
  assert.match(buildReadPrompt('본문', { index: 0, total: 1 }).systemPrompt, /"story"[\s\S]*"events"/);
  const scene = checkStory(SCENE, 0);
  assert.equal(scene.events.length, 2);
  assert.equal(scene.rules, undefined);
  assert.equal(checkStory({ story: { summary: '짧다' } }, 0), null);
  assert.equal(checkStory(null, 0), null);
  work.total = 2;
  addStory(work, { ...scene, part: 1 });
  addStory(work, scene);
  addStory(work, scene);
  assert.deepEqual(work.story.map(s => s.part), [0, 1]);
  assert.deepEqual(unread(work), [{ index: 1, storyOnly: false }]);
  assert.match(buildOutlinePrompt(work).userPrompt, /\[1\] 눈 덮인 문[\s\S]*복선: 서문강/);
  assert.equal(joinStories([scene, { ...scene, clues: '부채' }], 0).clues, '서문강이 웃은 까닭 부채');
  assert.equal(joinStories([null, scene], 0), scene);
  assert.equal(checkOutline({ premise: '없음' }), null);
  assert.deepEqual(checkOutline({ premise: '복수하러 간다.', opening: '문을 두드린다.', x: 1 }), { premise: '복수하러 간다.', opening: '문을 두드린다.' });
});

test('reading again keeps what the writer made and drops guesses', () => {
  const work = book();
  addRead(work, { people: [{ name: '어림짐작', aliases: [], kind: '', facts: {} }], factions: [], skills: [] }, -1);
  dropGuesses(work);
  assert.equal(work.people.length, 3);
  const [hero, other] = work.people;
  hero.mine = { name: '노을', text: {} };
  Object.assign(other, { edited: ['past'], text: { past: '내가 고친 글', look: '정리한 글' } });
  delete work.partSize;
  startOver(work, TEXT);
  assert.equal(work.people.length, 2);
  assert.deepEqual(other.text, { past: '내가 고친 글' });
  other.facts.past = ['가', '나'];
  applyTidy({ items: [{ id: other.id, past: '덮어쓴 글' }] }, { group: 'people', entries: [other] });
  assert.equal(said(other, 'past'), '내가 고친 글');
  assert.deepEqual([work.done, work.story, work.total], [[], [], 1]);
});

test('the reason the AI does not answer is told in plain words', () => {
  const money = aiTrouble('Gemini 오류: gemini-2.5-flash HTTP 402, gemini-3.5-flash HTTP 402');
  assert.ok(money.stop && /충전/.test(money.text) && aiTrouble(money.text).stop);
  assert.equal(aiTrouble('x timeout (18000ms)').stop, false);
  assert.equal(aiTrouble('JSON 파싱 실패').text, 'JSON 파싱 실패');
});

test('somebody without a name is kept only when much is told of them', () => {
  const text = `${TEXT} 노인은 문간에 앉아 있었다.`;
  const told = { name: '노인', kind: '조연', look: '두 다리가 없다.', past: '가문을 잃었다.', goal: '복수를 바란다.', deeds: '경전을 만들었다.' };
  const read = checkRead({ people: [told, { name: '소년', look: '작다.' }] }, text);
  assert.deepEqual(read.people.map(p => p.name), ['노인']);
  const work = createWork({ title: 'x', text });
  addRead(work, read, 0);
  assert.deepEqual(ownNames(work), []);
});
