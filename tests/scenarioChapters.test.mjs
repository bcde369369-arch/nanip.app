import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { SCENARIO_LIMITS, applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { chapterBrief, chapterLength, pourNovel, realignSummaries, scenarioBible, scenarioCast, scenarioChapters, writeChapters } from '../js/core/scenarioChapters.js';
import { parseProjectBackup, serializeProjectBackup } from '../js/core/serialStorage.js';

const world = URBAN_CHRONICLE;
const withExtra = () => ({
  ...extractScenario(world), endingSerial: 3,
  extraEndings: [{ no: 3, title: '숨은 결말', text: '글', when: { path: 'human', success: true, fates: {}, minStability: null, maxStability: null, minBond: null, maxBond: null } }]
});

test('Every long text of a scenario has its own chapter, and an unchanged round trip changes nothing', () => {
  const scenario = withExtra();
  const chapters = scenarioChapters(scenario, world);
  assert.equal(new Set(chapters.map(ch => ch.key)).size, chapters.length);
  const choices = scenario.acts.flatMap(a => a.scenes.flatMap(s => s.choices)).length;
  assert.equal(chapters.length, 1 + 12 + 1 + 9 + 1 + choices * 2 + 7 * 3 + 3 + scenario.links.length);
  assert.ok(chapters.every(ch => ch.title && ch.tab && ch.content && ch.max && chapterLength(ch)));
  const before = JSON.stringify(scenario);
  writeChapters(scenario, chapters);
  assert.equal(JSON.stringify(scenario), before);
});

test('Each chapter writes to its own place only, and never touches the rules of the game', () => {
  const strip = s => JSON.stringify(s, (k, v) => (['text', 'win', 'lose', 'opening', 'title', 'good', 'middle', 'bad'].includes(k) && typeof v === 'string' ? '' : v));
  const scenario = withExtra();
  const rules = strip(scenario);
  const chapters = scenarioChapters(scenario, world);
  chapters.forEach((ch, i) => { ch.content = `글 ${i}`; });
  writeChapters(scenario, chapters);
  assert.deepEqual(scenarioChapters(scenario, world).map(ch => ch.content), chapters.map((_, i) => `글 ${i}`));
  assert.equal(strip(scenario), rules);
  assert.equal(scenario.acts[1].scenes[2].choices[0].text, world.story.acts[1].scenes[2].choices[0].text);
});

test('Only titles that belong to the scenario are written, and an empty title is left alone', () => {
  const scenario = withExtra();
  const chapters = scenarioChapters(scenario, world);
  for (const ch of chapters) ch.title = ch.key === 'scene:0:0' ? '' : `새 ${ch.key}`;
  writeChapters(scenario, chapters);
  assert.equal(scenario.acts[0].scenes[0].title, world.story.acts[0].scenes[0].title);
  assert.equal(scenario.acts[0].scenes[1].title, '새 scene:0:1');
  assert.equal(scenario.endings.wayHome.title, '새 ending:wayHome');
  assert.equal(scenario.extraEndings[0].title, '새 extra:3');
  assert.equal(scenario.title, world.title);
});

test('Chapters of places that are gone are ignored', () => {
  const scenario = withExtra();
  const chapters = scenarioChapters(scenario, world);
  scenario.acts.length = 1;
  scenario.acts[0].scenes.length = 1;
  scenario.links = [];
  scenario.extraEndings = [];
  writeChapters(scenario, chapters);
  assert.equal(scenario.acts.length, 1);
});

test('The AI is told where it is writing', () => {
  const scenario = withExtra();
  const chapters = scenarioChapters(scenario, world);
  const brief = key => chapterBrief(scenario, world, chapters.find(ch => ch.key === key));
  for (const ch of chapters) assert.ok(chapterBrief(scenario, world, ch).includes(`${ch.max.toLocaleString('ko-KR')}자를 넘을 수 없다`), ch.key);
  const scene = scenario.acts[0].scenes[1];
  assert.ok(brief('scene:0:1').includes(scene.choices[0].text) && brief('scene:0:1').includes('대신 정하지 않는다'));
  assert.ok(brief('win:0:1:0').includes('성공했을 때') && brief('lose:0:1:0').includes('실패했을 때'));
  assert.ok(brief('opening').includes('{이름}'));
  assert.equal(chapters.find(ch => ch.key === 'win:0:1:0').before, 'scene:0:1');
  assert.equal(chapters.find(ch => ch.key === 'scene:1:0').before, 'scene:0:2');
});

test('A novel fills the scenes in order, and summaries follow their chapters', () => {
  const scenario = withExtra();
  const novel = Array.from({ length: 15 }, (_, i) => ({ title: `제${i + 1}화`, content: `본문 ${i + 1}` }));
  assert.equal(pourNovel(scenario, novel), 12);
  assert.equal(scenario.acts[3].scenes[2].text, '본문 12');
  const summaries = [{ chapterNo: 2, title: '제1화', summary: 'a' }, { chapterNo: 3, title: '제2화', summary: 'b' }];
  scenario.acts[0].scenes.shift();
  const chapters = scenarioChapters(scenario, world);
  assert.deepEqual(realignSummaries(summaries, chapters), [{ chapterNo: 2, title: '제2화', summary: 'b' }]);
});

test('The studio starts with the characters of the scenario', () => {
  assert.equal(scenarioBible(world).characterStates.length, world.npcs.length);
  assert.ok(scenarioCast(world).npcs.every(n => n.name && n.personality));
});

test('Covers are kept, and broken ones are dropped without stopping the writer', () => {
  const cover = { paletteId: 'obsidian-gold', emblemId: 'd20', subtitle: '문 앞에서' };
  const checked = given => checkScenario({ ...extractScenario(world), cover: given }, world);
  assert.deepEqual(checked(cover), { scenario: { ...extractScenario(world), cover, endingSerial: 0 }, errors: [] });
  assert.equal(applyScenario(world, checked(cover).scenario).cover.subtitle, '문 앞에서');
  for (const bad of [undefined, 'x', { paletteId: '"><script>', emblemId: 'd20' }, { paletteId: 'a' }]) {
    const result = checked(bad);
    assert.equal(result.scenario.cover, null);
    assert.deepEqual(result.errors, []);
  }
});

test('A 10,000 character chapter fits into a scene, and backups carry the scenario', () => {
  const scenario = withExtra();
  scenario.acts[0].scenes[0].text = '가'.repeat(11000);
  assert.deepEqual(checkScenario(scenario, world).errors, []);
  scenario.acts[0].scenes[0].text = '가'.repeat(SCENARIO_LIMITS.text + 1);
  assert.equal(checkScenario(scenario, world).errors.length, 1);
  const chapters = [{ title: 'a', content: 'b' }];
  assert.deepEqual(parseProjectBackup(serializeProjectBackup({ chapters, scenario })).scenario, scenario);
  assert.equal(parseProjectBackup(serializeProjectBackup({ chapters })).scenario, null);
});
