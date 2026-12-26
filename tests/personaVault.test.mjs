import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { buildStoryDirective, getStoryEpilogue } from '../js/core/storyArc.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { addRead, checkRead, createWork, rankWork } from '../js/core/workBook.js';
import { PARTY_MOST, keyOf, partyOf, readingCost, searchVault, vaultForWriting, vaultItems } from '../js/core/personaVault.js';

// Written for this test
const OWN = '강이준은 냉정한 검객이다. 청명루의 문을 연 사람은 류소하였다. 강이준은 유성검을 뽑았다. 묵영회의 서문강이 웃었다. 하늘이라는 아이가 문 뒤에 있었다.';
const own = (() => {
  const work = createWork({ title: '내 소설', text: OWN, own: true });
  return rankWork(addRead(work, checkRead({
    people: [
      { name: '강이준', kind: '주연', title: '떠돌이 검객, 자객', faction: '청명루', personality: '냉정하다. 약속은 지킨다.', speech: '짧은 반말', goal: '스승을 찾는다', ability: '유성검으로 벤다' },
      { name: '류소하', kind: '조연', title: '찻집 주인', goal: '문을 닫지 않는다' }, { name: '서문강', kind: '적', title: '묵영회의 우두머리' }, { name: '하늘', kind: '조연', title: '열두 살 소년' }
    ],
    factions: [{ name: '청명루', kind: '문파', creed: '빚진 것은 반드시 갚는다.' }], skills: [{ name: '유성검', kind: '무기', effect: '별똥별처럼 한 번에 벤다.', owner: '강이준' }]
  }, OWN), 0), OWN);
})();
const other = (() => {
  const text = '백리향은 설운곡의 부채를 접었다. 한도겸은 유리검결을 익혔다.';
  const work = rankWork(addRead(createWork({ title: '남의 소설', text }), checkRead({ people: [{ name: '백리향', kind: '주연', look: '부채를 들었다' }, { name: '한도겸', kind: '조연' }], factions: [], skills: [{ name: '유리검결', kind: '무공', effect: '맑은 검' }] }, text), 0), text);
  work.people[0].mine = { name: '오하린', text: { title: '등대지기', speech: '느린 존댓말', goal: '불을 끄지 않는다' }, problems: [] };
  return work;
})();
const works = [own, other];
const all = vaultItems(works);
const keys = list => list.map(i => i.key);
const ownKeys = keys(all.filter(i => i.own));

const base = WORLDS[0];
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function start(seed, party) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  const state = createCampaignState(world, '', cls, { ...cls.stats });
  const came = party && O.bringGuests(state, party);
  return { came, state: settleGift(drink(state, 'sip', rng), world) };
}
function step(state, text, meta = null) {
  const world = adventureWorld(base, state);
  meta = O.readAct(state, text, meta);
  const roll = meta.roll === false ? null : WIN;
  const outcome = generateOfflineOutcome(world, state, text, meta, roll);
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome, choiceMeta: meta }).state;
}
function outside(state) {
  while (state.story.open.piece !== null) state = step(state, state.choices[0].text, state.choices[0]);
  return state;
}

test('the vault finds what is looked for in every novel', () => {
  assert.equal(all.length, 9);
  assert.equal(searchVault(all, { query: '냉정한 검객' })[0].name, '강이준');
  assert.deepEqual(searchVault(all, { query: '백리향' }).map(i => [i.name, i.was, i.state]), [['오하린', '백리향', 'ready']]);
  assert.deepEqual(searchVault(all, { group: 'skills', state: 'raw' }).map(i => i.name), ['유리검결']);
  assert.equal(searchVault(all, { query: '없는말이다' }).length, 0);
  assert.equal(readingCost(100000), 550);
});

test('somebody else\'s people only leave the vault once they were made one\'s own', () => {
  const party = partyOf(works, keys(all));
  assert.deepEqual(party.people.map(p => p.name), ['강이준', '류소하', '서문강', '하늘', '오하린']);
  assert.ok(!/백리향|한도겸|유리검결|설운곡/.test(JSON.stringify([party, vaultForWriting(works, keys(all))]).replace(/work-[^"]*/g, '')));
  assert.ok(party.people.length <= PARTY_MOST.people && !JSON.stringify(party).includes('stats'));
  assert.deepEqual(vaultForWriting(works, [ownKeys[0]]).npcs.map(n => n.name), ['강이준']);
});

test('guests live somewhere on earth, with numbers from the engine', () => {
  const { came, state } = start(7, partyOf(works, keys(all)));
  assert.equal(came.people.length, 5);
  assert.deepEqual([came.factions, came.skills, came.left], [['청명루'], ['유성검'], []]);
  const { open } = state.story;
  const guests = state.npcs.filter(n => n.guest);
  for (const g of guests) assert.ok(O.spotOf(open, g.at).id === g.at && Object.values(g.stats).every(v => v >= 8 && v <= 17), g.name);
  const [hero, , foe, child] = guests;
  assert.equal(hero.at, open.guests.factions[0].spot);
  assert.deepEqual([hero.trust, foe.trust], [35, 12]);
  assert.deepEqual([hero, child].map(n => [n.name, n.role, Boolean(n.young)]), [['강이준', '떠돌이 검객', false], ['하늘', '열두 살 소년', true]]);
  // The same ones do not come twice, and there is an end to it
  assert.deepEqual(O.bringGuests(state, partyOf(works, keys(all))), { people: [], factions: [], skills: [], left: [] });
  assert.deepEqual(O.bringGuests(state, { people: [{ key: 'x', name: '여섯째' }] }).left, ['여섯째']);
  assert.equal(O.guestRoom(state).people, 0);
});

test('a guest can be visited, befriended, taken along and learned from', () => {
  let state = outside(start(11, partyOf(works, ownKeys)).state);
  state = step(state, '강이준에게 간다');
  const hero = () => state.npcs.find(n => n.name === '강이준');
  assert.equal(state.story.open.spot, hero().at);
  assert.ok(state.story.open.scene.npcs.includes(hero().id));
  const world = adventureWorld(base, state);
  const meta = O.readAct(state, '강이준과 이야기를 나눈다');
  const said = buildStoryDirective(world, state, '강이준과 이야기를 나눈다', meta, null);
  assert.match(said, /강이준: 떠돌이 검객.*짧은 반말.*냉정하다/);
  assert.match(said, /빚진 것은 반드시 갚는다/);
  for (let i = 0; i < 9 && hero().trust < 60; i++) { state = step(state, '강이준을 설득한다'); while (state.story.open.event) state = step(state, state.choices[0].text, state.choices[0]); if (state.story.open.spot !== hero().at) state = step(state, '강이준에게 간다'); }
  const skill = state.skills.find(s => s.name === '유성검');
  assert.ok(skill && skill.mpCost > 0 && skill.stat, 'taught by its owner');
  state = step(state, '강이준에게 함께 가자고 한다');
  assert.ok(state.story.open.companions.includes(hero().id));
  assert.equal(O.guestList(state).people[0].at, '함께 있음');
  assert.ok(state.factions.find(f => f.name === '청명루').rep > 0);
});

test('a child from the vault is never hurt, and guests may come while a game is running', () => {
  let state = outside(start(5).state);
  assert.equal(O.guestList(state), null);
  const before = structuredClone(state.choices);
  O.bringGuests(state, partyOf(works, ownKeys));
  assert.deepEqual(state.choices, before);
  state = step(state, '하늘에게 간다');
  assert.equal(O.readAct(state, '하늘을 공격한다').act.type, 'refuse');
  assert.match(buildStoryDirective(adventureWorld(base, state), state, '쉰다', O.readAct(state, '기다린다'), null), /미성년자다/);
  state.npcs.find(n => n.name === '하늘').trust = 90;
  Object.assign(state.story, { ending: 'openHuman' }); state.story.open.settled = { path: 'human', ok: true };
  const { cast } = getStoryEpilogue(adventureWorld(base, state), state);
  assert.ok(cast.some(c => c.guest && c.name === '하늘' && c.to === 'good'));
});
