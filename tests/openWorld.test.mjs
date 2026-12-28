import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { CITIES, COUNTRIES, findDestination, getCity, journey } from '../js/core/earthAtlas.js';
import { SPOTS, PEOPLE, TRUTHS, FACTION_IDS } from '../js/core/earthStory.js';
import { adventureWorld, newAdventure, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { validateAIOutcome } from '../js/core/outcomeValidator.js';
import * as O from '../js/core/openWorld.js';
import { buildStoryDirective, getStoryEpilogue } from '../js/core/storyArc.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { addFortune, rollAction } from '../js/core/contest.js';
import { bestStance, duelHabit, playExchange, startDuel } from '../js/core/duel.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const worldOf = state => adventureWorld(base, state);
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };

function start(seed) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  return { rng, state: settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world) };
}
/** One turn. `luck` is 'win', 'lose', or nothing for real dice. */
function act({ state, rng }, text, meta = null, luck = '', told = null) {
  const world = worldOf(state);
  if (!state.story.open.finale) meta = O.readAct(state, text, meta);
  let roll = null;
  if (meta.roll !== false) {
    if (luck) roll = luck === 'win' ? WIN : LOSS;
    else if (duelHabit(world, state, meta)) {
      let duel = startDuel(world, state, text, meta);
      while (!roll) { const next = playExchange(world, duel, bestStance(world, duel), rng); duel = next.state; roll = next.roll; }
      state = duel;
    } else roll = addFortune(world, state, meta, rollAction(world, state, text, meta, rng), rng);
  }
  const outcome = { ...generateOfflineOutcome(world, state, text, meta, roll), told };
  let next = executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome, choiceMeta: meta }).state;
  while (!next.isEnding && bindingStatus(next)) next = autoMeeting(next, rng);
  return { state: next, rng };
}
const say = (game, text, luck = 'win', told = null) => act(game, text, null, luck, told);
const pick = (game, choice, luck = 'win') => act(game, choice.text, choice, luck);
function outside(seed) {
  let game = start(seed);
  while (game.state.story.open.piece !== null) game = pick(game, game.state.choices[0]);
  return game;
}
const travel = (game, name, luck = 'win') => pick(game, O.tripChoice(game.state, findDestination(`${name}으로 간다`).city.id), luck);

test('the atlas covers the whole earth and every place of the story is on it', () => {
  assert.ok(COUNTRIES.length >= 195);
  assert.equal(new Set(CITIES.map(c => c.id)).size, CITIES.length);
  for (const c of CITIES) assert.ok(Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180, c.name);
  const spots = new Set(SPOTS.map(s => s.id));
  for (const p of PEOPLE) assert.ok(spots.has(p.day) && spots.has(p.night), p.name);
  assert.deepEqual(Object.values(TRUTHS).map(t => t.faction).sort(), [...FACTION_IDS].sort());
  const far = journey(getCity('KR0'), findDestination('뉴욕으로 간다').city);
  assert.ok(far.hours > 10 && far.cost > 100);
});

test('ordinary words are not mistaken for countries', () => {
  for (const text of ['오만하게 웃으며 문으로 간다', '인도 옆 가게로 간다', '가나 보자 하고 골목으로 간다']) assert.equal(findDestination(text), null, text);
  assert.equal(findDestination('이집트로 간다').country.name, '이집트');
  assert.equal(findDestination('비행기를 타고 파리로 간다').city.name, '파리');
});

test('every hidden truth can be followed from the tomb to an ending', () => {
  const met = new Set();
  for (let seed = 1; seed <= 60 && met.size < 7; seed++) {
    let game = start(seed);
    const id = game.state.story.open.truth;
    if (met.has(id)) continue;
    met.add(id);
    let turns = 0;
    for (; !game.state.isEnding; turns++) {
      assert.ok(turns < 90, `${id} never ends`);
      const { choices, story } = game.state;
      const next = choices.find(c => c.act?.type === 'end') || choices.find(c => /실마리/.test(c.note || '')) || choices[0]
        || O.goChoice(game.state, O.spotsIn(story.open, O.cityOf(story.open).id).find(s => s.safe).id);
      const settledAway = story.open.settled && !story.open.finale && !story.open.event && !choices.some(c => c.act?.type === 'end');
      const inn = settledAway && O.spotsIn(story.open, O.cityOf(story.open).id).find(s => s.safe && s.id !== story.open.spot);
      game = pick(game, inn ? O.goChoice(game.state, inn.id) : next);
    }
    assert.ok(game.state.story.open.clues.includes(4), id); // The last clue is the way in; one in the middle may be passed by
    assert.equal(game.state.story.open.found, true);
    const epilogue = getStoryEpilogue(worldOf(game.state), game.state);
    assert.ok(epilogue.text.length > 100 && Number.isSafeInteger(epilogue.number));
  }
  assert.equal(met.size, 7);
});

test('the same game and the same acts give the same world', () => {
  const play = () => { let g = outside(9); for (let i = 0; i < 12; i++) g = g.state.choices.length ? pick(g, g.state.choices[0]) : say(g, '기다린다'); return g.state; };
  const strip = s => JSON.stringify({ open: s.story.open, npcs: s.npcs, gold: s.gold, hp: s.hp });
  assert.equal(strip(play()), strip(play()));
});

test('a journey costs time and money, and without money it takes nerve', () => {
  const game = outside(4);
  const { gold, story } = game.state;
  const seoul = travel(game, '서울').state;
  assert.equal(O.cityOf(seoul.story.open).name, '서울');
  assert.ok(seoul.gold < gold && seoul.story.open.hours >= story.open.hours + 3);
  const broke = { ...game, state: { ...game.state, gold: 0 } };
  const stowaway = O.tripChoice(broke.state, findDestination('파리로 간다').city.id);
  assert.ok(O.readAct(broke.state, stowaway.text, stowaway).roll);
  assert.equal(O.cityOf(pick(broke, stowaway, 'lose').state.story.open).name, O.cityOf(story.open).name);
  const there = pick(broke, stowaway, 'win').state;
  assert.equal(O.cityOf(there.story.open).name, '파리');
  assert.ok(there.story.open.heat > 0 && there.gold >= 0);
});

test('time belongs to the enemy too', () => {
  let game = outside(6);
  const before = game.state.story.open.step;
  for (let i = 0; i < 12; i++) game = say(game, '때를 기다린다');
  assert.ok(game.state.story.open.step > before);
  assert.ok(game.state.story.open.news.some(n => n.big));
});

test('a new place and the people in it stay as they were', () => {
  let game = outside(5);
  const told = { place: '화덕이 아직 따뜻한 작은 빵집이다. 진열대 끝에 불씨를 담은 병이 하나 있다.', people: [{ name: '오금순', role: '빵집 주인', voice: '느린 존댓말', goal: '가게를 닫지 않는다' }], ideas: [{ text: '오금순에게 불씨를 담은 병에 대해 묻는다.', path: 'human' }] };
  game = say(game, '역 앞 빵집으로 간다', '', told);
  const { open } = game.state.story;
  const bakery = open.made.find(m => m.name.includes('빵집'));
  assert.equal(open.spot, bakery.id);
  assert.equal(open.descs[bakery.id], told.place);
  assert.ok(game.state.choices.some(c => c.text === told.ideas[0].text));
  const paris = travel(game, '서울');
  const back = say(travel(paris, '의성'), '역 앞 빵집으로 간다', '');
  assert.equal(back.state.story.open.spot, bakery.id);
  assert.equal(back.state.story.open.made.filter(m => m.name === bakery.name).length, 1);
  assert.equal(back.state.npcs.find(n => n.name === '오금순').locationId, bakery.id);
  assert.match(buildStoryDirective(worldOf(back.state), back.state, '빵을 산다', O.readAct(back.state, '빵을 산다'), null), /오금순/);
});

test('somebody\'s shop is where they are, and plain words need no die', () => {
  const game = outside(5);
  for (const text of ['망치를 들고 종 앞으로 간다', '뒷방 문 앞으로 간다', '마당 구석으로 간다', '종각으로 간다', '우물 쪽으로 간다']) assert.notEqual(O.readAct(game.state, text).act.type, 'go', text);
  for (const [text, name] of [['카페 앞으로 간다', '카페 앞'], ['여관 쪽으로 간다', '여관 쪽'], ['병원으로 간다', '병원'], ['창고로 간다', '창고']]) assert.deepEqual(O.readAct(game.state, text).act, { type: 'go', name });
  for (const text of ['박말순 국밥집으로 간다', '박말순에게 간다', '박말순을 만나러 간다']) assert.deepEqual(O.readAct(game.state, text).act, { type: 'go', spot: 'soup' }, text);
  assert.equal(O.readAct(game.state, '박말순을 찾아 편의점으로 간다').act.name, '편의점');
  for (const text of ['주인에게 배가 고프다고 말한다', '주인에게 고맙다고 말한다']) assert.equal(O.readAct(game.state, text).roll, false, text);
  assert.equal(O.readAct(game.state, '군인에게 길을 열라고 설득한다').roll, true);
});

test('an idea that needs no die shows none', () => {
  let game = outside(5);
  game = say(game, '역 앞 빵집으로 간다', '', { place: '', people: [], ideas: [{ text: '진열대에 놓인 오래된 신문을 집어 넘긴다.', path: 'human' }, { text: '잠긴 창고 문을 발로 차서 연다.', path: 'demon' }] });
  const [paper, door] = ['신문', '창고'].map(word => game.state.choices.find(c => c.text.includes(word)));
  assert.deepEqual([paper.roll, paper.stat], [false, null]);
  assert.ok(door.roll && door.stat && door.dc);
});

test('people remember what was done to them', () => {
  let game = outside(3);
  const person = game.state.npcs.find(n => game.state.story.open.scene.npcs.includes(n.id));
  game = say(game, `${person.name}을 공격한다`);
  const after = game.state.npcs.find(n => n.id === person.id);
  assert.ok(after.trust < person.trust || !after.isAlive);
  assert.ok(game.state.story.open.mem[person.id].length > 0);
  assert.ok(game.state.story.open.heat > 0);
});

test('a companion comes along until sent away', () => {
  let game = outside(7);
  const id = game.state.story.open.scene.npcs[0];
  const friend = { ...game, state: { ...game.state, npcs: game.state.npcs.map(n => (n.id === id ? { ...n, trust: 90 } : n)) } };
  const { name } = friend.state.npcs.find(n => n.id === id);
  game = say(friend, `${name}에게 함께 가자고 한다`);
  assert.deepEqual(O.openStatus(game.state).companions.map(c => c.id), [id]);
  game = travel(game, '부산');
  assert.ok(game.state.story.open.scene.npcs.includes(id));
  game = say(game, `${name}과 헤어진다`);
  assert.equal(O.openStatus(game.state).companions.length, 0);
});

test('a child is never harmed or used, whatever is typed', () => {
  const { state } = outside(2);
  assert.equal(O.readAct(state, '수정이에게 키스한다').act.type, 'refuse');
  assert.equal(O.readAct(state, '수정이를 때린다').act.type, 'refuse');
});

test('the truth is not told before it is found', () => {
  const { state } = outside(8);
  const truth = O.truthOf(state.story.open);
  const words = buildStoryDirective(worldOf(state), state, '주변을 둘러본다', O.readAct(state, '주변을 둘러본다'), WIN);
  for (const clue of truth.clues.slice(1)) assert.ok(!words.includes(clue.text));
  assert.ok(!words.includes(truth.truth) && !words.includes(truth.boss.name));
});

test('the AI can add words, a face and ideas, but never a number', () => {
  const { state } = outside(5);
  const world = worldOf(state);
  const text = '역 앞 빵집으로 간다';
  const meta = O.readAct(state, text);
  const engine = generateOfflineOutcome(world, state, text, meta, null);
  const narrative = '빵 굽는 냄새가 난다. 오금순이 앞치마에 손을 닦는다. 그가 의자를 하나 빼 준다. 주인공은 앉는다. '.repeat(6);
  const raw = { narrative, goldDelta: 999, hpDelta: -99, npcTrustDelta: [{ id: 'haewol', delta: 90 }], isEnding: true, place: '화덕이 따뜻한 작은 빵집이다. 진열대 끝에 불씨를 담은 병이 있다.',
    people: [{ name: '오금순', role: '주인', voice: '느린 존댓말', goal: '가게를 닫지 않는다' }, { name: '둘째', role: 'x', voice: 'x', goal: 'x' }], ideas: [{ text: '오금순에게 불씨를 담은 병에 대해 묻는다.', path: 'human' }, { text: 'DC 5로 문을 연다고 말한다.', path: 'x' }, null] };
  const out = validateAIOutcome(world, state, text, meta, null, raw);
  assert.ok(!/주인공/.test(out.narrative) && /당신은 앉는다/.test(out.narrative));
  assert.equal(out.goldDelta, 0);
  assert.equal(out.hpDelta, engine.hpDelta);
  assert.equal(out.isEnding, false);
  assert.deepEqual(out.told.people.map(p => p.name), ['오금순']);
  assert.equal(out.told.ideas.length, 1);
  assert.match(out.told.place, /화덕/);
  assert.deepEqual(validateAIOutcome(world, state, text, meta, null, { narrative, people: 'x', ideas: 4, place: {} }).told, { place: '', people: [], ideas: [] });
});

test('people have something to say even without the AI', () => {
  let game = outside(3);
  const { name } = game.state.npcs.find(n => game.state.story.open.scene.npcs.includes(n.id));
  const said = new Set();
  for (let i = 0; i < 3; i++) { game = say(game, `${name}에게 인사를 건넨다`, ''); said.add(game.state.log.filter(l => l.type === 'narrator').at(-1).text); }
  assert.equal(said.size, 3);
});

test('random lives never break the world and stay small enough to save', () => {
  const words = ['주변을 살핀다', '편의점으로 간다', '이집트로 간다', '잔다', '일자리를 구해 돈을 번다', '지나가는 사람의 지갑을 훔친다', '게이트 안으로 들어간다', '여기를 본거지로 삼는다', '사람들을 모아 모임을 만든다', '라면을 먹는다', '에펠탑으로 간다'];
  for (let seed = 1; seed <= 12; seed++) {
    let game = start(seed);
    for (let i = 0; i < 70 && !game.state.isEnding; i++) {
      const { choices, story } = game.state;
      const choice = story.open.finale || game.rng() < 0.5 ? choices[Math.floor(game.rng() * choices.length)] : null;
      game = act(game, choice ? choice.text : words[Math.floor(game.rng() * words.length)], choice);
      const s = game.state;
      assert.ok(Number.isInteger(s.gold) && s.gold >= 0 && s.hp >= 0 && s.hp <= s.maxHp, `seed ${seed} turn ${i}`);
      assert.equal(new Set(s.npcs.map(n => n.id)).size, s.npcs.length);
      assert.doesNotMatch(s.log.slice(-4).map(l => l.text || '').join(), /undefined|NaN|\[object|\{[a-z]\}/);
    }
    assert.ok(JSON.stringify(game.state).length < 200000);
  }
});

test('games begun before go on in the old way', () => {
  const world = newAdventure(base, rngOf(1));
  const cls = world.origins[0].classes[0];
  const state = createCampaignState(world, '', cls, { ...cls.stats });
  assert.equal(O.isOpen(state), false);
  assert.equal(adventureWorld(base, state).story.open, undefined);
});

test('the invasion: the line can be held, conquered, emptied or left, and the world remembers which', () => {
  const besieged = (seed, race = 'legion', city = '파리') => {
    let game = travel(outside(seed), city);
    game.state.story.open.event = null;
    while (!game.state.story.open.war) game = say(game, '기다린다');
    const id = O.cityOf(game.state.story.open).id;
    const { state } = game;
    state.story.open.event = null;
    state.story.open.war.cities[id] = { by: race, state: 'siege', day: O.clockOf(state.story.open.hours).day };
    O.refresh(state);
    const front = state.choices.length && O.openStatus(state).warHere;
    assert.equal(front.state, 'siege');
    return { game: say(game, '방어선으로 간다'), id };
  };
  const meet = (seed, at, luck, race) => { const { game, id } = besieged(seed, race); assert.equal(game.state.story.open.event.type, 'siege'); return { ...pick(game, game.state.choices[at], luck), id }; };
  const held = meet(3, 0, 'win');
  assert.deepEqual(held.state.story.open.war.saved, [held.id]);
  assert.equal(O.openStatus(held.state).war.called.way, 'savior');
  assert.equal(O.openStatus(meet(3, 1, 'win').state).war.called.way, 'conqueror');
  const talked = meet(3, 2, 'win', 'horn');
  assert.equal(talked.state.story.open.war.cities[talked.id].state, 'saved');
  const emptied = meet(3, 2, 'win');
  assert.equal(emptied.state.story.open.war.cities[emptied.id].state, 'held');
  assert.equal(O.openStatus(emptied.state).war.marks.savior > O.openStatus(emptied.state).war.marks.conqueror, true);
  const left = meet(3, 3, 'win');
  assert.ok(O.openStatus(left.state).war.marks.watcher >= 4);
  assert.equal(left.state.story.open.war.cities[left.id].state, 'siege', 'its fate is settled later, without the player');
  assert.match(buildStoryDirective(worldOf(held.state), held.state, '걷는다', O.readAct(held.state, '걷는다'), WIN), /지구의 도시를 빼앗고/);
});

test('a game saved before the invasion existed goes on, and the war begins with its next day', () => {
  const game = outside(5);
  game.state.story.open.hours = 200;
  delete game.state.story.open.war;
  O.refresh(game.state);
  assert.equal(O.openStatus(game.state).war, null);
  let next = game;
  for (let i = 0; i < 12 && !next.state.story.open.war; i++) next = say(next, '기다린다');
  assert.equal(next.state.story.open.war.v, 1);
});
