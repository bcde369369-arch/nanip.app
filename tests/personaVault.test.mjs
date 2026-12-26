import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { buildStoryDirective, getStoryEpilogue } from '../js/core/storyArc.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { addRead, checkRead, createWork, rankWork } from '../js/core/workBook.js';
import { buildFillPrompt, castFor, completeness, keepLived, livedShort, seedOf, fillable, goodCompany, meaningsOf, readFill, readQuery, stem, tieType, tiesOf } from '../js/core/personaEngine.js';
import { GROUPS } from '../js/core/workBook.js';
import { PARTY_MOST, bySection, byWork, vaultShelf, keyOf, partyOf, readingCost, searchVault, vaultForWriting, vaultItems } from '../js/core/personaVault.js';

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
  assert.equal(readingCost(100000), 200);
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

// A family of its own for the ties
const TIED = (() => {
  const text = '한서율 은노을 도무결 흑월당 백송문 월영보 한서율 은노을';
  const work = createWork({ title: '인연', text, own: true });
  return rankWork(addRead(work, checkRead({
    people: [
      { name: '한서율', kind: '주연', title: '젊은 검수', faction: '백송문', personality: '싸늘하고 침착하다. 웃는 일이 드물다.', relations: '은노을(스승), 도무결(원수)' },
      { name: '은노을', kind: '조연', title: '백송문의 장로', personality: '정이 많고 장난을 좋아한다.' }, { name: '도무결', kind: '적', title: '흑월당의 당주', personality: '무자비하다.' }
    ],
    factions: [{ name: '백송문', kind: '문파', enemies: '흑월당' }, { name: '흑월당', kind: '조직', leader: '도무결' }], skills: [{ name: '월영보', kind: '무공', effect: '순식간에 거리를 좁힌다.', owner: '한서율' }]
  }, text), 0), text);
})();
const tied = vaultItems([TIED]);
const at = name => tied.find(i => i.name === name);

test('ties are read from the words and hold both ways', () => {
  const seen = name => at(name).ties.map(t => [tied.find(i => i.key === t.to).name, t.label, t.type]);
  assert.deepEqual(seen('한서율'), [['은노을', '스승', 'teacher'], ['도무결', '원수', 'foe'], ['백송문', '소속 세력', 'member'], ['월영보', '능력', 'member']]);
  assert.deepEqual(seen('은노을'), [['한서율', '제자', 'teacher']]);
  assert.deepEqual(seen('흑월당').map(t => t[0]), ['도무결', '백송문']);
  assert.deepEqual(['어릴 때부터 믿는 친구', '가문의 숙적', '인간적인 형사', '의형제', '큰형'].map(tieType), ['ally', 'foe', 'other', 'family', 'family']);
  const free = tiesOf([{ key: 'a', group: 'people', names: ['가온'], text: { relations: '나래: 전쟁에서 목숨을 구해 준 은인. 다솜을 증오한다' } }, { key: 'b', group: 'people', names: ['나래'], text: {} }, { key: 'c', group: 'people', names: ['다솜'], text: {} }]);
  assert.deepEqual(free.a.map(t => t.type), ['ally', 'foe']);
  assert.deepEqual(goodCompany(tied, [at('한서율').key]).map(c => c.item.name).slice(0, 2).sort(), ['도무결', '은노을']);
});

test('the search understands words of the same meaning', () => {
  assert.equal(searchVault(tied, { query: '차가운 검사' })[0].name, '한서율');
  assert.equal(searchVault(tied, { query: '다정한 스승' })[0].name, '은노을');
  assert.equal(searchVault(tied, { query: '잔인한 두목' })[0].name, '도무결');
  assert.deepEqual(searchVault(tied, { meaning: '속도' }).map(i => i.name), ['월영보']);
  assert.equal(searchVault(tied, { query: '우주선 조종사' }).length, 0);
  assert.equal(stem('검객을'), '검객');
  assert.ok(!meaningsOf({ ability: '고독을 즐긴다' }).includes('독') && !meaningsOf({ goal: '스승을 찾는다' }).includes('스승') && meaningsOf({ goal: '스승을 찾는다' }).includes('누군가를 찾는') && readQuery('바다').length === 1);
});

test('gaps are counted, and only gaps are filled', () => {
  const { score, missing } = completeness('people', { title: '검객', personality: '약속은 목숨처럼 지키지만 아무도 믿지 않는다.', speech: '짧은 반말' });
  assert.ok(score > 25 && score < 50 && missing[0] === 'look' && !missing.includes('speech'));
  assert.equal(completeness('skills', {}).score, 0);
  const entry = { id: 'p1', name: '한서율', kind: '주연', text: { title: '검수', personality: '냉정하다' } };
  const { userPrompt } = buildFillPrompt('people', [entry], GROUPS.people.fields);
  assert.match(userPrompt, /채울 칸.*speech\(말투\)/);
  assert.ok(!fillable('people', entry.text).includes('faction'));
  const [filled] = readFill({ items: [{ id: '[p1]', fill: { personality: '다정하다고 바꾼다', speech: '낮은 존댓말로 짧게 끊는다.', faction: '새 문파', look: '없음' } }] }, 'people', [entry]);
  assert.deepEqual(filled.text, { speech: '낮은 존댓말로 짧게 끊는다.' });
});

test('in a game the ties of the guests matter', () => {
  let state = outside(start(21, partyOf([TIED], keys(tied))).state);
  const npc = name => state.npcs.find(n => n.name === name);
  const cityOf = name => O.spotOf(state.story.open, npc(name).at).city;
  assert.equal(cityOf('은노을'), cityOf('한서율'));
  assert.deepEqual(O.tiesHere(state, npc('한서율')).map(t => [t.npc.name, t.type]), [['은노을', 'teacher'], ['도무결', 'foe']]);
  state = step(state, '한서율에게 간다');
  assert.match(buildStoryDirective(adventureWorld(base, state), state, '기다린다', O.readAct(state, '기다린다'), null), /아는 사람: 은노을\(스승\), 도무결\(원수\)/);
  const before = [npc('은노을').trust, npc('도무결').trust];
  state = step(state, '한서율을 설득한다');
  assert.ok(npc('은노을').trust > before[0] && npc('도무결').trust < before[1]);
  // Two enemies do not walk together
  state.story.open.companions = [npc('도무결').id]; npc('도무결').trust = 80; npc('한서율').trust = 90;
  O.refresh(state);
  state = step(state, '한서율에게 함께 가자고 한다');
  assert.deepEqual(state.story.open.companions, [npc('도무결').id]);
});

test('ties never carry the names of somebody else\'s novel out', () => {
  const text = '백리향은 설운곡의 문주다. 한도겸은 백리향의 제자다.';
  const work = rankWork(addRead(createWork({ title: '남', text }), checkRead({ people: [{ name: '백리향', kind: '주연', relations: '한도겸(제자)' }, { name: '한도겸', kind: '조연' }], factions: [], skills: [] }, text), 0), text);
  work.people[0].mine = { name: '오하린', text: { relations: '진태오(제자)' }, problems: [] };
  assert.ok(!/한도겸|백리향/.test(JSON.stringify(partyOf([work], keys(vaultItems([work]))))));
  work.people[1].mine = { name: '진태오', text: { title: '견습' }, problems: [] };
  const party = partyOf([work], keys(vaultItems([work])));
  assert.deepEqual(party.people.map(p => p.ties.map(t => t.label)), [['제자'], ['스승']]);
});

test('a cast is suggested with a reason, and its ties go into the game and the novel', () => {
  const lead = at('한서율').key;
  const cast = castFor(tied, lead);
  const who = role => cast.find(c => c.role === role)?.item.name;
  assert.equal(who('맞수'), '도무결');
  assert.equal(who('뒤에 있는 세력'), '흑월당');
  assert.equal(who('어울리는 힘'), '월영보');
  assert.equal(new Set(cast.map(c => c.item.key)).size, cast.length);
  assert.ok(cast.every(c => c.why && !/undefined/.test(c.why)));
  assert.deepEqual(castFor(tied, lead), cast);
  assert.deepEqual(castFor(tied, at('월영보').key), []);
  assert.match(seedOf({ name: '한서율', goal: '문을 연다.' }, cast), /문을 연다\..*도무결/);
  // Two who had nothing to do with each other
  const ties = [{ from: lead, to: at('은노을').key, label: '언젠가 배신할 사람', back: '속이고 있는 상대', type: 'other' }];
  const party = partyOf([TIED], keys(tied), ties);
  assert.deepEqual(party.people.find(p => p.name === '한서율').ties.map(t => t.label), ['언젠가 배신할 사람', '원수']);
  assert.deepEqual(party.people.find(p => p.name === '은노을').ties.map(t => t.label), ['속이고 있는 상대']);
  assert.match(vaultForWriting([TIED], keys(tied), ties).npcs.find(n => n.name === '한서율').personality, /관계: 은노을\(언젠가 배신할 사람\)/);
  assert.ok(!/관계:/.test(vaultForWriting([TIED], [lead], ties).npcs[0].personality));
});

test('what was lived through stays with the person and is felt in the next game', () => {
  let state = outside(start(31, partyOf([TIED], keys(tied))).state);
  assert.deepEqual(O.livedOf(state), []);
  state = step(step(state, '한서율에게 간다'), '한서율을 설득한다');
  const npc = state.npcs.find(n => n.name === '한서율');
  npc.trust = 80;
  const [record] = O.livedOf(state);
  assert.equal(record.key, at('한서율').key);
  assert.ok(record.bond === 'friend' && record.lines.length > 1 && !record.dead);
  const work = structuredClone(TIED);
  const entry = work.people[0];
  const text = JSON.stringify(entry.text);
  assert.ok(keepLived(entry, record) && keepLived(entry, record));
  assert.equal(entry.lived.length, 1); // the same game is told once
  assert.ok(!keepLived(entry, { run: 'x', lines: [] }));
  assert.equal(JSON.stringify(entry.text), text);
  const again = partyOf([work], keys(tied));
  const first = p => outside(start(32, p).state).npcs.find(n => n.name === '한서율');
  assert.ok(first(again).trust > first(partyOf([TIED], keys(tied))).trust && first(again).trust < 50);
  let next = outside(start(32, again).state);
  next = step(next, '한서율에게 간다');
  assert.match(buildStoryDirective(adventureWorld(base, next), next, '기다린다', O.readAct(next, '기다린다'), null), /다른 날의 기억/);
  assert.match(vaultForWriting([work], keys(tied)).npcs.find(n => n.name === '한서율').personality, /겪은 일: .*주인공을 깊이 믿게/);
  for (let i = 0; i < 12; i++) keepLived(entry, { run: `r${i}`, lines: [`일 ${i}`] });
  assert.equal(entry.lived.length, 8);
  assert.deepEqual(livedShort(entry.lived).lines, ['일 11', '일 10', '일 9', '일 8']);
});

test('the shelf shows every novel with what it holds and its style', () => {
  const styles = [{ id: 'm1', workId: other.id, title: '남의 소설', kinds: ['전투'] }, { id: 'm2', workId: '', title: '융합', kinds: [] }];
  const { books, loose } = vaultShelf([{ ...own, updatedAt: 1 }, { ...other, updatedAt: 2 }], vaultItems([own, other]), styles);
  assert.deepEqual(books.map(b => b.title), ['남의 소설', '내 소설']);
  assert.deepEqual(books[1].counts, { people: 4, factions: 1, skills: 1 });
  assert.equal(books[1].leads[0], '강이준');
  assert.equal(books[0].ready, 1);
  assert.equal(books[0].style.id, 'm1'); assert.equal(books[1].style, null);
  assert.deepEqual(loose.map(s => s.id), ['m2']);
  assert.deepEqual(vaultShelf([], [], []), { books: [], loose: [] });
});

test('found entries stand under their novel, and one novel under its parts', () => {
  const items = vaultItems([own, other]);
  assert.deepEqual(byWork(items).map(g => [g.title, g.list.length]), [['내 소설', 6], ['남의 소설', 3]]);
  const parts = bySection(items.filter(i => i.workId === own.id));
  assert.deepEqual(parts.map(p => p.title), ['주연', '적', '조연', '세력·문파', '능력']);
  assert.equal(parts.flatMap(p => p.list).length, 6);
});
