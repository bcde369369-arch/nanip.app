import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';
import { existsSync } from 'node:fs';
import { DEEP, DEEP_ART, DEEP_ROOMS, deepPicture } from '../js/core/deepStory.js';
import { LEAST_HP, hintNow, tombNews } from '../js/core/tomb.js';
import { CALLS, bindingStatus, drink, firstSoul, stirLate } from '../js/core/soulBinding.js';
import { changeArt, knownArts, mainArt } from '../js/core/heartRules.js';
import { BREATH_ART, HEART_ARTS } from '../js/core/heartArts.js';
import { ARGASH, argashAfter, argashChoices, argashDay, argashEvent, judgeArgash, letOut } from '../js/core/argash.js';
import { LATE_NEWS, wordChoices, wordsDay } from '../js/core/lastWords.js';
import { cityNamed } from '../js/core/earthAtlas.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'critical_fail', outcomeLabel: '대실패', d20: 1, total: 1 };
function start(seed = 3, how = 'sip') {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng, { isDeep: true });
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), how, rng), world);
}
function turn(state, text, luck = WIN, meta = null) {
  const world = adventureWorld(base, state);
  const read = O.readAct(state, text, meta);
  const roll = read.roll === false ? null : luck;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, read, roll), choiceMeta: read }).state;
}
const go = (state, path, luck) => { const c = state.choices.find(x => x.path === path) || state.choices[0]; return turn(state, c.text, luck, c); };
const room = state => state.story.open.event?.room;
const told = state => state.log.map(l => l.text || '').join('\n');
function through(seed, path = 'human', luck = WIN) { let s = start(seed); for (let i = 0; i < 24 && s.story.open.piece !== null; i += 1) s = go(s, path, luck); assert.equal(s.story.open.piece, null); return s; }
const choice = (s, how) => s.choices.find(c => c.act?.type === 'word' && c.act.how === how);

test('the bottle holds a soul that becomes the first servant, and no ability of the hero', () => {
  const names = new Set();
  for (let seed = 1; seed <= 30; seed += 1) {
    const s = start(seed, Object.keys(CALLS)[seed % 3]);
    const [first, ...more] = s.story.souls.servants;
    assert.ok(first.awake && !more.length && first.name && s.skills.length === 1 && s.skills[0].servant === first.id, String(seed));
    assert.ok(!s.skills.some(k => k.gift) && !bindingStatus(s));
    assert.equal(first.name, s.story.adventure.first.name);
    assert.doesNotMatch(told(s), /\{|undefined|NaN/);
    assert.match(told(s), /세 갈래|당신은 같은 곳을 돌고 있다/);
    names.add(first.name);
  }
  assert.ok(names.size >= 12, `${names.size}`);
  assert.deepEqual(firstSoul(5), firstSoul(5));
});

test('the way goes through all eight rooms, opens 공력 with the lowest book, and ends under the sky', () => {
  for (const path of ['human', 'angel', 'demon', 'watcher']) {
    let s = start(7);
    const seen = [];
    while (s.story.open.piece !== null) { seen.push(room(s)); assert.doesNotMatch(s.story.open.event.text + JSON.stringify(s.story.open.event.ways), /\{[종곁]|undefined/); assert.ok(hintNow(s)); s = go(s, path); }
    assert.deepEqual(seen, DEEP_ROOMS);
    assert.equal(mainArt(s).name, '토납공');
    assert.ok(s.maxMp > 0 && s.level >= 2 && s.powers.mana.max === 0, `${s.level}`);
    assert.equal(s.story.open.words.end, undefined);
    assert.ok(told(s).includes('맨발이다') && told(s).includes('《토납공》') && !told(s).includes('undefined'));
    assert.ok(s.story.souls.count > 0 || told(s).includes('쌀 씻은 물'));
  }
});

test('nobody is stuck or dies down there, and the book is learned all the same', () => {
  const s = through(11, 'demon', LOSS);
  assert.ok(s.hp >= LEAST_HP && !s.isEnding);
  assert.equal(mainArt(s).id, BREATH_ART.id);
  assert.ok(s.story.open.argash);
});

test('something of the player\'s own is told to its end as well', () => {
  let s = start(9);
  for (const text of ['벽을 두드려 본다', '돌을 던진다', '뼈를 돌려준다', '노래를 부른다', '절을 한다', '물을 건넨다', '그냥 숨을 쉰다', '석상에게 인사한다']) s = turn(s, text);
  assert.equal(s.story.open.piece, null);
  assert.ok(knownArts(s).length === 1 && s.story.open.words);
});

test('who knows the way goes straight up with everything that lies on it', () => {
  const s = O.skipTomb(start(4));
  assert.equal(s.story.open.piece, null);
  assert.equal(mainArt(s).id, BREATH_ART.id);
  assert.ok(s.story.open.argash && s.story.open.words && choice(s, 'told'));
  assert.match(told(s), /아는 길이다\. 살 생 자/);
  assert.match(tombNews(s.story.open, s.story.open.tomb.day + 12)[0].say, /뭉개져/);
});

test('the lowest book stands outside the thousand, is never sold, and is left without loss', () => {
  assert.ok(!HEART_ARTS.includes(BREATH_ART) && HEART_ARTS.length === 1000);
  const s = O.skipTomb(start(4));
  s.story.hearts.known.push(HEART_ARTS.at(-1).id);
  s.mp = 40; s.maxMp = 50; s.story.open.event = null;
  assert.equal(changeArt(s, HEART_ARTS.at(-1).id).mp, 40);
});

test('the last words can be told, hidden or forgotten, once', () => {
  const s = through(5);
  const keeper = x => x.factions.find(f => f.id === 'keeper').rep;
  const head = x => x.npcs.find(n => n.id === 'haewol').trust;
  const yes = turn(s, '전한다', null, choice(s, 'told'));
  const no = turn(s, '숨긴다', null, choice(s, 'hidden'));
  assert.ok(keeper(yes) > keeper(s) && head(yes) > head(s) && head(no) < head(s));
  assert.match(told(yes), /종을 열한 번 친다/);
  assert.match(told(no), /열한 명이서/);
  assert.ok(!choice(yes, 'told') && !choice(no, 'told') && yes.story.open.words.end === 'told');
  assert.equal(turn(s, '해월에게 땅 밑에서 들은 마지막 말을 이야기한다').story.open.words.end, 'told');
  const open = { words: { day: 1 } };
  assert.equal(wordsDay(open, 20), '');
  assert.equal(wordsDay(open, 21), LATE_NEWS);
  assert.equal(wordsDay(open, 22), '');
  assert.deepEqual(wordChoices({ ...s, story: { ...s.story, open: { ...s.story.open, words: open.words } } }, { id: 'temple' }), []);
});

test('the beast is gone from the temple and walks the world by itself', () => {
  const s = through(5);
  const temple = '의성';
  assert.notEqual(O.openStatus(s).city?.id, s.story.open.argash.c);
  const open = { seed: 77 };
  letOut(open, 1, cityNamed('대구').id, cityNamed('대구').id);
  const cities = new Set();
  let news = 0;
  for (let day = 2; day <= 120; day += 1) { const r = argashDay(open, day, { here: 'nowhere' }); for (const n of r.news) { news += 1; assert.doesNotMatch(n.t, /\{|undefined/); } cities.add(open.argash.c); }
  assert.ok(news >= 15 && news <= 45 && cities.size >= 6, `${news} ${cities.size} ${temple}`);
});

test('it follows whom it saw until they count, and falls at the third blow', () => {
  const open = { seed: 5, piece: null };
  const here = cityNamed('서울').id;
  letOut(open, 1, cityNamed('대구').id, cityNamed('대구').id);
  open.argash.c = cityNamed('파리').id;
  open.argash.met = 1; open.argash.seen = true;
  let day = 2;
  while (open.argash.c !== here && day < 60) argashDay(open, day++, { here });
  assert.equal(open.argash.c, here);
  assert.equal(argashChoices(open, here).length, 1);
  const event = argashEvent(open, x => x);
  const way = how => event.ways.find(w => w.how === how);
  const meet = (how, success = true) => { const did = judgeArgash(open, { way: how && way(how), success, words: 'x' }); argashAfter(open, did.argash, { day, city: open.argash.c, who: '윤대성' }); return did; };
  meet('count'); assert.equal(open.argash.seen, false);
  assert.ok(meet('strike', false).thrown); assert.equal(open.argash.seen, true);
  meet(null); assert.equal(open.argash.hurt, 0);
  meet('strike'); meet('strike'); assert.ok(!open.argash.end && open.argash.hurt === 2);
  const last = meet('strike');
  assert.ok(open.argash.end && last.fallen.ask && last.stability === ARGASH.SLAIN);
  assert.deepEqual(argashDay(open, day + 1, { here }).news, []);
});

test('the hero\'s own ability wakes later, in the world', () => {
  const s = structuredClone(through(5));
  s.story.open.event = null; s.story.souls.now = null;
  assert.equal(stirLate(s).text, '');
  s.level = 5;
  assert.match(stirLate(s).text, /안에서 두드린다/);
  const lines = s.log.length;
  const done = settleGift(drink(s, 'all', rngOf(2)), adventureWorld(base, s));
  assert.ok(done.skills.some(k => k.gift) && !bindingStatus(done));
  assert.equal(done.log.length, lines + 2);
  assert.equal(stirLate(done).text, '');
});

test('every room has words for every kind of first servant', () => {
  for (const r of Object.values(DEEP)) for (const w of r.ways) assert.ok(w.easy ? w.win : w.win && w.lose, w.text);
});

test('nobody hunts or trades for the lowest book', () => {
  const s = through(5);
  assert.doesNotMatch(told(s), /붉은 시장|비급/);
  assert.ok(!s.log.some(l => (l.deltas || []).some(d => /비급|시장/.test(d.label))));
});

test('every room has its picture, found by its title', () => {
  const titles = Object.fromEntries(Object.entries(DEEP_ART).map(([title, a]) => [a.room, title]));
  assert.deepEqual(Object.keys(titles).sort(), [...DEEP_ROOMS].sort());
  let s = start(7);
  while (s.story.open.piece !== null) { assert.equal(titles[room(s)], s.story.open.event.title); assert.ok(told(s).includes(`── ${titles[room(s)]} ──`)); s = go(s, 'human'); }
  for (const { room: id } of Object.values(DEEP_ART)) assert.ok(existsSync(`.${deepPicture(id).split('?')[0]}`), id);
});
