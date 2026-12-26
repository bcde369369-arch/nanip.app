import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { CITIES, getCity } from '../js/core/earthAtlas.js';
import { newOpenGame, adventureWorld } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { buildStoryDirective } from '../js/core/storyArc.js';
import { loadLiveCast } from '../js/castStore.js';
import * as O from '../js/core/openWorld.js';
import * as C from '../js/core/worldCast.js';

const base = WORLDS[0];
const BUSAN = CITIES.find(c => c.name === '부산').id;
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'PWR', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'failure', outcomeLabel: '판정 실패', d20: 3, total: 4 };
const CAST = C.checkCast({
  people: [{ id: 'p1', name: '강이준', role: '떠돌이 검객', faction: '청명루', goal: '스승을 찾는다', side: 'friend' }, { id: 'p2', name: '류소하', role: '찻집 주인', city: BUSAN, side: 'foe' }],
  beasts: [{ id: 'b1', name: '파도를 삼킨 것', look: '항구 위로 검은 파도가 멈춰 서 있다.', level: 5, habit: 'hold', city: BUSAN }, { id: 'b2', name: '거울 이빨', look: '유리 조각이 걸어온다.', level: 1 }],
  factions: [{ id: 'f1', name: '청명루', about: '빚은 반드시 갚는 문파다.', side: 'foe', city: BUSAN }]
}).cast;
function game(seed = 5) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  O.trialAt(state, BUSAN);
  return state;
}
function turn(state, text, meta = null, won = true) {
  const world = adventureWorld(base, state);
  meta = O.readAct(state, text, meta);
  const roll = meta.roll === false ? null : won ? WIN : LOSS;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, meta, roll), choiceMeta: meta }).state;
}

test('only whole entries with known names, places and levels pass the check', () => {
  assert.equal(C.castSize(CAST), 5);
  const { cast, problems } = C.checkCast({
    people: [{ id: 'a', name: '윤수정', role: 'x' }, { id: 'b', name: '한 사람' }, { id: 'c', name: '도윤', role: '의사', city: 'nowhere', extra: 1 }, { id: 'c', name: '세진', role: '의사' }, { id: 'd', name: '도윤', role: '의사' }, null],
    beasts: [{ id: 'e', name: '큰 것', look: '크다 {n} <b>', level: 99, habit: 'x' }], factions: 'no'
  });
  assert.equal(problems.length, 5);
  assert.deepEqual(cast.people.map(p => [p.name, p.city, 'extra' in p]), [['도윤', '', false]]);
  assert.equal(cast.beasts[0].level, 5);
  assert.doesNotMatch(cast.beasts[0].look, /[{}<>]/);
  assert.deepEqual(C.checkCast(null).cast, C.emptyCast());
  const many = C.checkCast({ people: Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, name: `사람${i}`, role: '의사' })) });
  assert.equal(many.cast.people.length, C.CAST_MOST.people);
});

test('what is sent appears in a running game once, in the right city, with numbers from the engine', () => {
  const state = game();
  const { came } = O.syncCast(state, CAST, 1);
  assert.equal(came.length, 5);
  assert.deepEqual(O.syncCast(state, CAST, 1), { came: [], gone: [] });
  const [lee, ryu] = ['w-p1', 'w-p2'].map(id => state.npcs.find(n => n.id === id));
  assert.ok(lee.at.endsWith(':w-f1'), 'lives in the house of the faction');
  assert.equal(O.spotOf(state.story.open, ryu.at).city, BUSAN);
  assert.ok(lee.trust > ryu.trust && lee.stats.PWR >= 8);
  assert.equal(state.factions.find(f => f.id === 'w-f1').rep, -35);
  const unmet = 5 - 1 - Number(state.story.open.met.includes('w-p2')); // the beast without a city is no rumour
  assert.equal(O.openStatus(state).rumours.length, unmet);
  assert.ok(O.openStatus(state).news.some(n => n.text.includes('파도를 삼킨 것')));
  assert.equal(new Set(state.npcs.map(n => n.id)).size, state.npcs.length);
});

test('a beast can be sought, is put down once for this player, and pays by its level', () => {
  let state = game();
  O.syncCast(state, CAST, 1);
  const choice = state.story.open.scene.choices.find(c => c.act.type === 'hunt');
  assert.ok(choice);
  assert.match(buildStoryDirective(adventureWorld(base, state), state, '걷는다', O.readAct(state, '걷는다'), WIN), /파도를 삼킨 것/);
  state = turn(state, '파도를 삼킨 것을 찾아 싸운다');
  assert.equal(state.story.open.event.beast, 'b1');
  const gold = state.gold;
  state = turn(state, state.story.open.scene.choices[2].text, state.story.open.scene.choices[2]);
  assert.equal(state.gold - gold, C.beastGold(5));
  assert.deepEqual(O.beastsIn(state.story.open, BUSAN), []);
  O.syncCast(state, { ...CAST, people: [] }, 2);
  assert.deepEqual(O.beastsIn(state.story.open, BUSAN), [], 'stays down when something else is sent');
});

test('changes reach the game, what was taken back leaves, and whom the player knows stays', () => {
  const state = game();
  O.syncCast(state, CAST, 1);
  state.story.open.met.push('w-p2');
  const { gone } = O.syncCast(state, { ...C.emptyCast(), people: [{ ...CAST.people[0], goal: '집으로 돌아간다', faction: '' }] }, 2);
  assert.ok(gone.includes('청명루') && gone.includes('파도를 삼킨 것') && !gone.includes('류소하'));
  const lee = state.npcs.find(n => n.id === 'w-p1');
  assert.equal(lee.goal, '집으로 돌아간다');
  assert.ok(!lee.at.includes(':w-'));
  assert.ok(state.npcs.some(n => n.id === 'w-p2'));
  assert.ok(!state.factions.some(f => f.id === 'w-f1'));
  for (let i = 0; i < 12; i++) O.syncCast(state, i % 2 ? CAST : C.emptyCast(), 10 + i);
  assert.equal(new Set(state.npcs.map(n => n.id)).size, state.npcs.length);
  assert.equal(state.factions.filter(f => f.id === 'w-f1').length, 1);
});

test('nobody is brought twice under one name, and a trial starts above the ground', () => {
  const state = game();
  assert.equal(O.openStatus(state).city.id, BUSAN);
  assert.equal(state.story.open.piece, null);
  O.bringGuests(state, { people: [{ key: 'a', kind: '주연', name: '강이준', role: '검객', faction: '', voice: '', goal: '산다', about: '', skill: '' }], factions: [], skills: [] });
  assert.ok(!O.syncCast(state, CAST, 1).came.includes('강이준'));
  assert.equal(state.npcs.filter(n => n.name === '강이준').length, 1);
});

test('the live document is checked again when it is read, and a lost connection takes nothing away', async () => {
  const doc = value => ({ fields: { version: { integerValue: '4' }, updatedAt: { timestampValue: '2026-12-26T00:00:00Z' }, scenarioJson: { stringValue: JSON.stringify(value) } } });
  let asked = '';
  const live = await loadLiveCast('seven-souls', async id => { asked = id; return doc({ ...CAST, beasts: [{ id: 'x' }] }); });
  assert.equal(asked, 'seven-souls-live');
  assert.equal(live.version, 4);
  assert.equal(live.cast.beasts.length, 0);
  assert.equal((await loadLiveCast('seven-souls', async () => null)).version, 0);
  assert.equal(await loadLiveCast('seven-souls', async () => { throw new Error('offline'); }), null);
});

test('the editor knows what is new, what changed, and reads cities by name', () => {
  assert.equal(C.standing(CAST, 'people', CAST.people[0]), 'same');
  assert.equal(C.standing(CAST, 'people', { ...CAST.people[0], goal: '다르다' }), 'changed');
  assert.equal(C.standing(CAST, 'people', { ...CAST.people[0], id: 'zz' }), 'new');
  assert.ok(C.sameCast(CAST, structuredClone(CAST)));
  assert.equal(C.cityFrom('부산').id, BUSAN);
  for (const c of CITIES) assert.equal(C.cityFrom(C.cityLabel(c.id)).id, c.id);
  assert.equal(C.cityFrom('없는 도시'), null);
  assert.equal(getCity(BUSAN).name, '부산');
  const beast = C.fromVault('beasts', { name: '달그림자', about: '검다' }, { look: '달을 등지고 선다' });
  assert.equal(C.checkCast({ beasts: [beast] }).problems.length, 0);
});

const EVENT = { id: 'e1', name: '멈춘 부두', news: '부산항의 배가 모두 멈췄다.', text: '배들이 물 위에서 꼼짝하지 않는다.', city: BUSAN, level: 3, days: 5, reward: 'gold', foe: 'b1',
  ways: ['angel', 'demon', 'watcher'].map(path => ({ path, text: `${path} 한다.`, win: '해낸다.', lose: '밀린다.' })) };
const withEvents = (...events) => C.checkCast({ ...CAST, events }).cast;

test('an event needs ways that are whole, never shows the daughter, and forgets a foe that is gone', () => {
  assert.deepEqual(C.checkCast({ ...CAST, events: [EVENT] }).problems, []);
  assert.equal(withEvents(EVENT).events[0].foe, 'b1');
  assert.equal(C.checkCast({ events: [EVENT] }).cast.events[0].foe, '');
  for (const wrong of [{ ways: EVENT.ways.slice(0, 1) }, { ways: [...EVENT.ways.slice(0, 2), { path: 'human', text: '말한다.', win: '', lose: 'x' }] }, { text: '수정이가 서 있다.' }, { text: '' }]) assert.equal(C.checkCast({ events: [{ ...EVENT, ...wrong }] }).problems.length, 1);
  assert.equal(C.checkCast({ events: [{ ...EVENT, level: 'x', days: 99, reward: 'soul', ways: EVENT.ways.map(w => ({ ...w, path: 'god', dc: 1 })) }] }).cast.events[0].days, 7);
});

test('an event is found in its city, is done once, pays by its level and takes the beast with it', () => {
  let state = game();
  O.syncCast(state, withEvents(EVENT), 1);
  assert.ok(O.openStatus(state).news.some(n => n.big && n.text.includes('배가 모두 멈췄다')));
  assert.match(O.openStatus(state).rumours[0].what, /5일 남음/);
  const go = state.story.open.scene.choices.find(c => c.act.type === 'scene');
  state = turn(state, go.text, go);
  assert.equal(state.story.open.event.sent, 'e1');
  assert.equal(state.story.open.event.foe.name, '파도를 삼킨 것');
  const gold = state.gold;
  state = turn(state, 'x', state.story.open.scene.choices[0]);
  assert.equal(state.gold - gold, C.beastGold(3));
  assert.deepEqual([O.sentIn(state.story.open, BUSAN), O.beastsIn(state.story.open, BUSAN)], [[], []]);
  O.syncCast(state, withEvents({ ...EVENT, text: '고쳤다.' }), 2);
  assert.deepEqual(O.sentIn(state.story.open, BUSAN), []);
});

test('what nobody comes for ends by itself, and an event for everywhere waits in every city', () => {
  let state = game();
  O.syncCast(state, withEvents({ ...EVENT, city: '', foe: '', days: 3 }), 1);
  assert.equal(O.sentIn(state.story.open, 'anywhere').length, 1);
  state.story.open.quiet = 99;
  for (let i = 0; i < 60 && O.sentIn(state.story.open, BUSAN).length; i++) state = turn(state, '기다린다');
  assert.deepEqual(O.sentIn(state.story.open, BUSAN), []);
  assert.ok(O.clockOf(state.story.open.hours).day >= 4);
});

test('a game that got its cast before there were events takes them, and a draft keeps what the author chose', () => {
  const state = game();
  O.syncCast(state, CAST, 1);
  for (const key of ['events', 'done', 'since']) delete state.story.open.cast[key];
  O.refresh(state);
  assert.ok(O.openStatus(state).rumours.length >= 2);
  O.syncCast(state, withEvents(EVENT), 2);
  assert.equal(O.sentIn(state.story.open, BUSAN).length, 1);
  const item = { id: 'n1', city: BUSAN, level: 4, days: 3, reward: 'calm', foe: 'b1', name: '' };
  const draft = C.readEventDraft({ name: '새벽의 배', news: 'n', text: 't', ways: [...EVENT.ways, EVENT.ways[0], { path: 'human' }], level: 1, city: 'x' }, item);
  assert.deepEqual([draft.name, draft.level, draft.city, draft.ways.length], ['새벽의 배', 4, BUSAN, 3]);
  assert.equal(C.readEventDraft({ name: 'x' }, item), null);
  assert.equal(C.readEventDraft(null, item), null);
  assert.match(C.buildEventPrompt('배가 멈춘다', { city: '부산', foe: CAST.beasts[0], factions: CAST.factions }).userPrompt, /파도를 삼킨 것/);
});

test('a failed try keeps the event open and never ends the game by itself', () => {
  const state = game();
  O.syncCast(state, withEvents({ ...EVENT, foe: '' }), 1);
  const go = state.story.open.scene.choices.find(c => c.act.type === 'scene');
  const at = turn(state, go.text, go);
  const choice = at.story.open.scene.choices[0];
  const event = structuredClone(at.story.open.event);
  const lost = turn(at, choice.text, choice, false);
  assert.equal(event.foe, null);
  assert.equal(O.sentIn(lost.story.open, BUSAN).length, 1);
  assert.ok(lost.hp > 0);
});
