import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CHRONICLE } from './fixtures/gateFather.mjs';
import { applyScenario, checkScenario, extractScenario } from '../js/core/scenario.js';
import { allEndings, buildStoryDirective, getStoryEpilogue, judgeStoryTurn } from '../js/core/storyArc.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, openStoryScene } from '../js/core/turnPipeline.js';
import { adviseScenario, findReachable, simulatePlays } from '../js/core/endingEngine.js';
import { collectEpilogue, renderCollection } from '../js/storyCollection.js';

const world = URBAN_CHRONICLE;
const cls = world.origins[0].classes[0];
const none = { path: null, success: null, minStability: null, maxStability: null, minBond: null, maxBond: null, fates: {} };
const extra = (no, when, title = `추가 ${no}`) => ({ no, title, text: `${title}의 글`, when: { ...none, ...when } });
const withExtras = (...extraEndings) => ({ ...extractScenario(world), extraEndings });
const checked = (...extras) => {
  const { scenario, errors } = checkScenario(withExtras(...extras), world);
  assert.deepEqual(errors, []);
  return applyScenario(world, JSON.parse(JSON.stringify(scenario)));
};
const messages = (...extras) => checkScenario(withExtras(...extras), world).errors.map(e => `${e.at} ${e.message}`);
const WIN = { outcome: 'success', d20: 15, statName: '', outcomeLabel: '' };
const LOSE = { ...WIN, outcome: 'fail' };

function finish(w, path, roll, setup = {}) {
  const state = createCampaignState(w, '', cls, { ...cls.stats });
  openStoryScene(state, w, 12);
  Object.assign(state.story, setup);
  const choice = state.choices.find(c => c.path === path);
  const outcome = generateOfflineOutcome(w, state, choice.text, choice, roll);
  return executeTurnCommit(state, w, { turnId: 'x', actionText: choice.text, roll, outcome, choiceMeta: choice }).state;
}

test('An added ending appears when all its conditions hold, and otherwise the usual one does', () => {
  const w = checked(extra(1, { path: 'human', success: true, minBond: 50, fates: { liena: 'good', mujin: 'middle' } }, '셋의 약속'));
  const good = { bond: 50, fates: { liena: { to: 'good' } } };
  const ended = finish(w, 'human', WIN, good);
  assert.equal(ended.endingTitle, '셋의 약속');
  assert.ok(ended.log.some(l => l.text?.includes('셋의 약속의 글')) && ended.log.at(-1).text.includes(w.story.fates.liena.good));
  const usual = world.story.endings;
  assert.equal(finish(w, 'human', LOSE, good).endingTitle, usual.unfinished.title);
  assert.equal(finish(w, 'angel', WIN, good).endingTitle, usual.gatekeeper.title);
  assert.equal(finish(w, 'human', WIN, { ...good, bond: 49 }).endingTitle, usual.twoOfUs.title);
  assert.equal(finish(w, 'human', WIN, { bond: 50 }).endingTitle, usual.twoOfUs.title);
  assert.equal(finish(w, 'human', WIN, { bond: 50, fates: { ...good.fates, mujin: { to: 'bad' } } }).endingTitle, usual.twoOfUs.title);
});

test('The first added ending that fits wins, and the AI is told that ending', () => {
  const w = checked(extra(2, { path: 'watcher' }, '먼저'), extra(1, { success: true }, '나중'));
  assert.equal(finish(w, 'watcher', WIN).endingTitle, '먼저');
  assert.equal(finish(w, 'human', WIN).endingTitle, '나중');
  const state = createCampaignState(w, '', cls, { ...cls.stats });
  openStoryScene(state, w, 12);
  const choice = state.choices.find(c => c.path === 'watcher');
  assert.equal(judgeStoryTurn(w, state, choice.text, choice, WIN).endingKey, 'extra-2');
  assert.ok(buildStoryDirective(w, state, choice.text, choice, WIN).includes("'먼저'로 확정"));
});

test('Numbers of the built-in endings stay the same and added ones never share a number', () => {
  const story = ending => ({ story: { ending, fates: {}, stability: 60 } });
  const w = checked(extra(4, { path: 'watcher' }), extra(2, { path: 'human' }));
  const numbers = Object.keys(allEndings(w)).map(key => getStoryEpilogue(w, story(key)).number);
  assert.deepEqual(numbers.slice(0, 9), Object.keys(world.story.endings).map(key => getStoryEpilogue(world, story(key)).number));
  assert.equal(new Set(numbers).size, 11);
  assert.ok(numbers.slice(9).every(n => n > 59049));
  assert.equal(w.scenario.endingSerial, 4);
  assert.equal(checkScenario({ ...withExtras(), endingSerial: 7 }, world).scenario.endingSerial, 7);
});

test('Mistakes in added endings are caught before publishing', () => {
  assert.match(messages(extra(1, {})).join(), /조건을 하나 이상/);
  assert.match(messages(extra(1, { minBond: 60, maxBond: 40 })).join(), /최소가 최대보다/);
  assert.match(messages(extra(1, { minBond: 140 })).join(), /0~100/);
  assert.match(messages(extra(1, { minBond: NaN, path: 'human' })).join(), /0~100/);
  assert.match(messages(extra(1, { path: 'human' }), extra(1, { path: 'angel' })).join(), /번호가 잘못/);
  assert.match(messages({ ...extra(1, { path: 'human' }), text: '' }).join(), /비어 있는 칸: 추가 결말 1 글/);
  assert.equal(messages(...Array.from({ length: 13 }, (_, i) => extra(i + 1, { path: 'human' }))).length, 1);
  assert.ok(messages(null, 5, { when: 3 }).length);
  const { scenario } = checkScenario(withExtras({ ...extra(1, { path: 'moon', success: 'yes', minBond: 1, fates: { seoa: 'good', liena: 'great', belok: 'bad', toString: 'good' } }), evil: 1 }), world);
  assert.deepEqual(scenario.extraEndings[0].when, { ...none, minBond: 1, fates: { belok: 'bad' } });
  assert.ok(!('evil' in scenario.extraEndings[0]));
});

test('The report includes added endings and warns about ones that cannot appear', () => {
  const s = withExtras(
    extra(1, { path: 'watcher' }, '열린 결말'),
    extra(2, { path: 'watcher', success: true }, '가려진 결말'),
    extra(3, { path: 'human', minBond: 100, minStability: 100 }, '너무 먼 결말'));
  s.acts = s.acts.slice(0, 2);
  const w = applyScenario(world, s);
  const reach = findReachable(w);
  const plays = simulatePlays(w, 100);
  assert.ok(reach.endings.includes('extra-1') && !reach.endings.includes('extra-2') && !reach.endings.includes('window'));
  assert.ok(plays.endings['extra-1'] > 0 && plays.endings['extra-2'] === 0);
  const text = adviseScenario(w, reach, plays).filter(x => x.at === 'extras').map(x => x.message).join();
  assert.ok(/‘가려진 결말’ 결말은 아무도/.test(text) && /‘너무 먼 결말’ 결말은 아무도/.test(text) && !/열린 결말/.test(text));
});

test('The collection shows added endings, hides unseen ones and copes with removed ones', t => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  t.after(() => { delete globalThis.localStorage; });
  const w = checked(extra(1, { path: 'watcher' }, '본 결말'), extra(2, { path: 'human' }, '못 본 결말'));
  collectEpilogue(w.id, getStoryEpilogue(w, finish(w, 'watcher', WIN)));
  const html = renderCollection(w, x => x);
  assert.ok(html.includes('큰 결말 1 / 11') && html.includes('본 결말의 글') && !html.includes('못 본 결말의 글') && html.includes('숨은 조건'));
  assert.ok(renderCollection(world, x => x).includes('큰 결말 0 / 9'));
});
