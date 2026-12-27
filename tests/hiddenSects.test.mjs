import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { powerMap } from '../js/core/powerMap.js';
import { openDirective } from '../js/core/openDirective.js';
import * as H from '../js/core/hiddenSects.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 25, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function game(seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot: 'soup', piece: null, event: null, quiet: 9, hours: 120 });
  state.story.bond = 60;
  O.refresh(state);
  return state;
}
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
};
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; O.refresh(s); return s; };
const choices = s => s.story.open.scene.choices;
const said = s => s.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const known = (s, id, more = {}) => {
  s.story.open.sects = { ...s.story.open.sects, [id]: { signs: 3, day: 5, known: 5, met: 0, last: 0, step: 0, rest: 0, took: false, learnt: false, end: null, ...more } };
  s.factions.push({ id, name: H.SECTS[id].name, rep: 0 });
  s.story.open.made.push(H.seatOf(id));
  return calm(s);
};
const meet = (s, id) => { const e = H.sectEvent(s, id); s.story.open.event = { ...e, foe: { ...e.foe, id: 'event-foe', trust: 5, isAlive: true }, tries: 0 }; O.refresh(s); return s; };
const pick = (s, path) => choices(s).find(c => c.path === path);
const core = (s, id) => { const e = H.coreEvent(s, id); s.story.open.spot = H.seatOf(id).id; s.story.open.event = { ...e, foe: { ...e.foe, id: 'event-foe', trust: 5, isAlive: true }, tries: 0 }; O.refresh(s); return s; };

test('every sect has all it needs, in plain words', () => {
  for (const id of H.SECT_IDS) {
    const s = H.SECTS[id];
    assert.equal(s.signs.length, 3);
    assert.ok(s.signs.every(x => !x.text.includes(s.name)), 'a sign never says the name');
    assert.equal(s.foes.length, H.SECT.MEETINGS);
    assert.equal(s.ways.filter(w => w.takes).length, 1);
    assert.deepEqual(s.core.ways.map(w => w.path).sort(), ['angel', 'demon', 'human', 'watcher']);
    assert.deepEqual(s.core.ways.map(w => w.end).sort(), ['broken', 'left', 'mine', 'turned']);
    for (const w of [...s.ways, ...s.core.ways]) assert.ok(w.win && (w.easy || (w.lose && w.stat)), w.text);
    for (const end of ['broken', 'mine', 'turned', 'left']) assert.ok(s.after[end]);
    assert.doesNotMatch(JSON.stringify(s), /윤동주|백야행|자살|바티칸|템플/);
  }
});

test('three signs on different days bring a name, a seat and a place among the powers', () => {
  let s = game();
  const before = JSON.stringify(powerMap(s).seats);
  let turns = 0;
  const days = [];
  while (!H.knownSects(s.story.open).length && turns++ < 400) {
    const was = s.story.open.sects?.bingung?.signs || 0;
    s = calm(turn(s, O.plainChoice('기다린다', 'wait')));
    s.hp = s.maxHp; s.isEnding = false;
    if ((s.story.open.sects?.bingung?.signs || 0) > was) days.push(O.clockOf(s.story.open.hours).day);
  }
  assert.deepEqual(H.knownSects(s.story.open), ['bingung']);
  assert.equal(days.length, 3);
  assert.ok(days[1] - days[0] >= H.SECT.GAP && days[2] - days[1] >= H.SECT.GAP);
  assert.ok(O.powerIds(s.story.open).includes('bingung'));
  assert.equal(O.factionName(s.story.open, 'bingung'), '북해빙궁');
  assert.ok(O.spotsIn(s.story.open, 'NO2').some(x => x.name === '얼음 궁전'));
  assert.ok(s.factions.some(f => f.id === 'bingung'));
  assert.ok(JSON.stringify(powerMap(s).seats).startsWith(before.slice(0, -1).split('"city"')[0]));
  const others = map => map.seats.filter(x => x.id !== 'bingung').map(x => x.city.id).join();
  const without = structuredClone(s); delete without.story.open.sects;
  assert.equal(others(powerMap(s)), others(powerMap(without)), 'nobody else moves');
});

test('no sign before the first day, and nothing at all is told of an unknown sect', () => {
  const s = game();
  s.story.open.hours = 10;
  const after = turn(s, O.plainChoice('기다린다', 'wait'));
  assert.ok(!after.story.open.sects?.bingung);
  assert.equal(H.sectDirective(after), '');
  s.story.open.sects = { magyo: { signs: 2, day: 4, known: 0 } };
  assert.doesNotMatch(H.sectDirective(s), /마교/);
  assert.equal(H.sectStatus(s).list[0].name, '이름 모를 흔적');
});

test('the heart that is turned over: strength for the nearest person', () => {
  const s = known(game(), 'magyo');
  const near = s.npcs.find(n => n.id !== O.DAUGHTER && !n.young);
  s.story.open.met.push(near.id);
  s.npcs.forEach(n => { n.trust = 20; });
  near.trust = 70;
  meet(s, 'magyo');
  const take = pick(s, 'demon');
  assert.match(take.note, new RegExp(`${near.name} 신뢰 -25.*유대 -12`));
  const after = turn(s, take);
  assert.equal(after.stats.PWR, Math.min(20, s.stats.PWR + 2));
  assert.equal(after.npcs.find(n => n.id === near.id).trust, 45);
  assert.ok(after.story.bond <= 48);
  assert.ok(after.story.open.sects.magyo.took);
  assert.equal(after.factions.find(f => f.id === 'magyo').rep, 25);
  assert.equal(H.sectNow(after, 0), null, 'nobody comes twice to one who took it');
  // Broken later, the heart turns back
  const end = turn(core(after, 'magyo'), pick(core(after, 'magyo'), 'angel'));
  assert.equal(end.story.open.sects.magyo.end, 'broken');
  assert.equal(end.npcs.find(n => n.id === near.id).trust, 70);
  assert.ok(end.skills.some(k => k.id === 'sect-magyo' && k.name === '공허심파'));
});

test('the promise of the blood saves once, and only once', () => {
  let s = turn(meet(known(game(), 'hyeolgyo'), 'hyeolgyo'), pick(meet(known(game(), 'hyeolgyo'), 'hyeolgyo'), 'demon'));
  assert.equal(s.story.open.sects.hyeolgyo.saves, 1);
  s = calm(s);
  const bond = s.story.bond;
  const dying = structuredClone(s);
  dying.hp = 0;
  const saved = turn(dying, { ...O.plainChoice('기다린다', 'wait'), roll: false });
  assert.ok(!saved.isEnding && saved.hp === Math.round(saved.maxHp * 0.4), said(saved));
  assert.ok(saved.story.bond <= bond - 15);
  const again = calm(structuredClone(saved));
  again.hp = 0;
  assert.ok(turn(again, { ...O.plainChoice('기다린다', 'wait'), roll: false }).isEnding);
});

test('the ice stops what eats the body, and what warms it, until it melts', () => {
  const s = known(game(), 'bingung');
  s.story.hearts = { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [], tries: 0, eaten: 40, warned: 2 };
  let after = turn(meet(s, 'bingung'), pick(meet(s, 'bingung'), 'watcher'));
  assert.equal(after.story.hearts.eaten, 0);
  assert.equal(after.story.hearts.warned, 0);
  assert.equal(H.frozenDays(after.story.open), 10);
  const cold = calm(structuredClone(after));
  const next = structuredClone(cold); next.story.bond += 9; next.story.hearts.eaten = 12;
  H.settleSects(cold, next, { verdict: { kind: 'open', act: { type: 'free' }, fx: {}, success: true } });
  assert.equal(next.story.bond, cold.story.bond);
  assert.equal(next.story.hearts.eaten, 0);
  const met = structuredClone(cold); met.story.bond += 20;
  H.settleSects(cold, met, { verdict: { kind: 'open', act: { type: 'event' }, fx: { eventEnd: 'guard', reunion: true }, success: true } });
  assert.equal(met.story.bond, cold.story.bond + 20, 'the daughter melts it');
  assert.equal(H.frozenDays(met.story.open), 0);
  assert.match(H.sectDirective(cold), /얼음을 품고/);
});

test('the seat takes two steps and a last room; a failure costs the day', () => {
  let s = known(game(), 'bingung');
  s.story.open.spot = H.seatOf('bingung').id;
  calm(s);
  const step = () => choices(s).find(c => c.act?.type === 'sect');
  assert.equal(step().dc, H.SECT.STEP_DC[0]);
  const lost = calm(turn(s, step(), LOSS));
  assert.equal(lost.story.open.sects.bingung.step, 0);
  assert.ok(!choices(lost).some(c => c.act?.type === 'sect'));
  s = calm(turn(s, step()));
  s = calm(turn(s, step()));
  assert.equal(step().act.how, 'core');
  s = turn(s, step());
  assert.equal(s.story.open.event?.type, 'sectCore');
  assert.equal(choices(s).length, 4);
  assert.ok(choices(s).every(c => c.note));
  const forged = O.judgeOpen(adventureWorld(WORLDS[0], s), calm(structuredClone(s)), '문', { tag: 'open', act: { type: 'sect', how: 'core', id: 'magyo' }, roll: false }, null);
  assert.ok(!forged.fx.sect && forged.fx.event?.type !== 'sectCore', 'nothing opens that is not here');
});

test('the four ends lead to the three ways, and none of them is free of what was done before', () => {
  for (const id of H.SECT_IDS) for (const [path, end, way] of [['angel', null, 'savior'], ['demon', 'mine', 'conqueror'], ['human', null, 'savior'], ['watcher', 'left', 'watcher']]) {
    const s = core(known(game(), id), id);
    const choice = pick(s, path);
    const v = H.judgeCore(s.story.open.event, { way: s.story.open.event.ways[choice.way], path, success: true });
    assert.equal(v.way[0], way);
    if (end) assert.equal(v.sect.end, end);
    const after = turn(s, choice);
    const sect = after.story.open.sects[id];
    assert.equal(sect.end, v.sect.end, `${id} ${path}`);
    assert.equal(after.skills.some(k => k.id === `sect-${id}`), sect.end !== 'left');
    assert.ok(H.sectAfter(after.story.open).includes(H.SECTS[id].after[sect.end]));
    if (sect.end === 'broken') assert.ok(after.story.open.powers.f[id].gone.by);
    assert.ok(!H.sectNow(after, 0));
    assert.doesNotThrow(() => { powerMap(after); O.openStatus(after); for (let i = 0; i < 12; i++) O.dayAlone(after); O.refresh(after); });
  }
  const s = known(game(), 'magyo');
  const dc = (st, path) => H.coreEvent(st, 'magyo').ways.find(w => w.path === path).dc;
  assert.equal(dc(s, 'angel'), H.SECT.CORE_DC);
  s.story.open.sects.magyo.learnt = true;
  assert.equal(dc(s, 'angel'), H.SECT.CORE_DC - 2);
  s.story.open.sects.magyo.took = true;
  assert.equal(dc(s, 'angel'), H.SECT.CORE_DC);
  assert.equal(dc(s, 'demon'), H.SECT.CORE_DC - 4);
});

test('one who was sent away comes once more, later, and is somebody else', () => {
  let s = known(game(), 'hyeolgyo');
  assert.equal(H.sectNow(s, 0), 'hyeolgyo');
  s = calm(turn(meet(s, 'hyeolgyo'), pick(meet(s, 'hyeolgyo'), 'watcher')));
  assert.equal(H.sectNow(s, 0), null);
  s.story.open.hours += 24 * H.SECT.AGAIN;
  assert.equal(H.sectNow(s, 0), 'hyeolgyo');
  assert.equal(H.sectEvent(s, 'hyeolgyo').title, '일곱째 장로');
  assert.equal(H.sectNow(s, H.SECT.MEET), null);
  const waiting = known(game(), 'magyo', { known: O.clockOf(120).day });
  assert.ok(!H.sectStatus(waiting).list[0].isMet);
  waiting.story.open.hours += 24 * H.SECT.SEEK;
  assert.ok(H.sectStatus(waiting).list[0].isMet, 'nobody came, so the way there opens anyway');
});

test('children and the daughter are never the price', () => {
  const s = known(game(), 'magyo');
  s.npcs.forEach(n => { n.trust = 0; });
  s.npcs.push({ id: 'kid', name: '아이', young: true, isAlive: true, trust: 90 });
  s.story.open.met.push('kid', O.DAUGHTER);
  assert.equal(H.dearest(s), null);
});

test('the writer is told what is known, and the scene can be written in every state', () => {
  const s = known(game(), 'magyo', { took: true });
  assert.match(H.sectDirective(s), /마교.*공허사원/);
  const world = adventureWorld(WORLDS[0], s);
  const text = openDirective(world, s, O.judgeOpen(world, s, '기다린다', O.plainChoice('기다린다', 'wait'), null), null);
  assert.match(text, /숨은 세력/);
});

const plainTurn = { verdict: { kind: 'open', act: { type: 'fight' }, fx: {}, success: false } };
test('the silver lines give back half of a wound three times, and only when something went wrong', () => {
  const s = known(game(), 'light');
  meet(s, 'light');
  const take = pick(s, 'watcher');
  assert.match(take.note, /3번.*유대 -10, 영향력 -1$/);
  const after = turn(s, take);
  assert.equal(after.stats.INF, s.stats.INF - 1);
  assert.equal(after.story.open.sects.light.shields, 3);
  let now = calm(after);
  now.hp = 80; now.maxHp = 100;
  const fine = structuredClone(now); fine.hp = 60;
  H.settleSects(now, fine, { verdict: { ...plainTurn.verdict, success: true } });
  assert.equal(fine.hp, 60, 'a price paid by choice stays paid');
  for (const left of [2, 1, 0]) {
    const next = structuredClone(now); next.hp = 60;
    H.settleSects(now, next, plainTurn);
    assert.equal(next.hp, 70);
    assert.equal(next.story.open.sects.light.shields, left);
    now = { ...next, hp: 80 };
  }
  const bare = structuredClone(now); bare.hp = 60;
  H.settleSects(now, bare, plainTurn);
  assert.equal(bare.hp, 60);
});

test('the miracle turned upside down heals the body and takes it from the world, twice', () => {
  const s = known(game(), 'yeok');
  s.story.stability = 60;
  meet(s, 'yeok');
  const take = pick(s, 'demon');
  assert.match(take.note, /세계 안정 -8/);
  let now = calm(turn(s, take));
  assert.equal(now.stats.ARC, Math.min(20, s.stats.ARC + 2));
  assert.ok(now.story.stability <= 52);
  now.maxHp = 100;
  for (const left of [1, 0]) {
    const next = structuredClone(now); next.hp = 20;
    H.settleSects(now, next, plainTurn);
    assert.equal(next.hp, 60);
    assert.equal(next.story.stability, now.story.stability - 6);
    assert.equal(next.story.open.sects.yeok.miracles, left);
    now = next;
  }
  const last = structuredClone(now); last.hp = 20;
  H.settleSects(now, last, plainTurn);
  assert.equal(last.hp, 20);
});

test('nobody holds the hands of both enemies, and one that was won over speaks to the other', () => {
  const s = calm(turn(meet(known(game(), 'light'), 'light'), pick(meet(known(game(), 'light'), 'light'), 'watcher')));
  known(s, 'yeok');
  assert.match(H.offerNote(s, 'yeok'), /성전의 빛의 약속이 깨짐/);
  const after = turn(meet(s, 'yeok'), pick(meet(s, 'yeok'), 'demon'));
  assert.equal(after.story.open.sects.light.shields, 0);
  assert.equal(after.story.open.sects.yeok.miracles, 2);
  assert.ok(after.factions.find(f => f.id === 'light').rep <= 0);
  const dc = () => H.coreEvent(after, 'yeok').ways.find(w => w.end === 'turned').dc;
  const was = dc();
  after.story.open.sects.light.end = 'turned';
  assert.equal(dc(), was - H.SECT.HELP);
});

test('what was left with the light comes home when the vials are opened', () => {
  const s = calm(turn(meet(known(game(), 'light'), 'light'), pick(meet(known(game(), 'light'), 'light'), 'watcher')));
  const inf = s.stats.INF;
  const end = turn(core(s, 'light'), pick(core(s, 'light'), 'human'));
  assert.equal(end.story.open.sects.light.end, 'turned');
  assert.equal(end.stats.INF, inf + 1);
  assert.equal(end.story.open.sects.light.shields, 0);
  assert.ok(end.skills.some(k => k.name === '은광결계참'));
});

test('no real faith, order or holy place is named', () => {
  assert.doesNotMatch(JSON.stringify(H.SECTS), /바티칸|가톨릭|카톨릭|템플|교황|십자가|예수|성경|성당|사제단|백야행|동주/);
});

const taken = (id, path = 'demon') => { const s = meet(known(game(), id), id); return [s, calm(turn(s, pick(s, path)))]; };
test('a heart is carried from the one who trusted most to another, never from a child, and goes home in the end', () => {
  const [s, after] = taken('odok');
  assert.equal(after.stats.INF, Math.min(20, s.stats.INF + 2));
  assert.equal(after.story.open.sects.odok.moves, 5);
  const [a, b, c] = after.npcs.filter(n => n.isAlive && !n.young && n.id !== 'sujeong');
  const child = { ...structuredClone(a), id: 'kid', name: '아이', young: true, trust: 99 };
  after.npcs.push(child);
  after.story.open.met = [a.id, b.id, c.id, 'kid'];
  a.trust = 80; b.trust = 40; c.trust = 35;
  const next = structuredClone(after);
  next.npcs.find(n => n.id === b.id).trust = 44;
  H.settleSects(after, next, { verdict: { kind: 'open', act: { type: 'talk' }, fx: {}, success: true } });
  const trust = id => next.npcs.find(n => n.id === id).trust;
  assert.deepEqual([trust(a.id), trust(b.id), trust(c.id), trust('kid')], [74, 54, 35, 99]);
  const still = structuredClone(next);
  H.settleSects(next, still, { verdict: { kind: 'open', act: { type: 'talk' }, fx: {}, success: true } });
  assert.equal(still.story.open.sects.odok.moves, 4, 'nothing moves when nobody grew warmer');
  const end = structuredClone(still);
  H.settleSects(still, end, { verdict: { kind: 'open', act: { type: 'event' }, fx: { sect: { id: 'odok', end: 'turned' } }, success: true } });
  assert.equal(end.npcs.find(n => n.id === a.id).trust, 80);
  assert.equal(end.story.open.sects.odok.moves, 0);
});

test('the blood of the beast heals the winner five times and takes the words, which come back', () => {
  const [s, after] = taken('yasu');
  assert.equal(after.stats.AGI, Math.min(20, s.stats.AGI + 2));
  assert.equal(after.stats.INF, s.stats.INF - 2);
  after.maxHp = 100; after.hp = 50;
  const won = { verdict: { kind: 'open', act: { type: 'fight' }, fx: {}, success: true } };
  let now = after;
  for (const left of [4, 3, 2, 1, 0]) {
    const next = structuredClone(now); next.hp = 50;
    H.settleSects(now, next, won);
    assert.equal(next.hp, 70);
    assert.equal(next.story.open.sects.yasu.hunts, left);
    now = next;
  }
  const last = structuredClone(now); last.hp = 50;
  H.settleSects(now, last, won);
  assert.equal(last.hp, 50);
  const end = structuredClone(last);
  H.settleSects(last, end, { verdict: { kind: 'open', act: { type: 'event' }, fx: { sect: { id: 'yasu', end: 'broken' } }, success: true } });
  assert.equal(end.stats.INF, s.stats.INF);
});

test('every sect has its own color, emblem, seat and price on the button', () => {
  const s = game();
  assert.equal(new Set(H.SECT_IDS.map(id => H.SECTS[id].city)).size, H.SECT_IDS.length);
  for (const id of H.SECT_IDS) assert.match(H.offerNote(s, id), /잃는 것: /);
  assert.equal(new Set(H.SECT_IDS.map(id => H.offerNote(s, id))).size, H.SECT_IDS.length);
});

test('no more than two trails are open at once', () => {
  const s = game();
  s.story.open.sects = { magyo: { signs: 1, day: 0, known: 0 }, light: { signs: 1, day: 0, known: 0 } };
  let seen = 0;
  for (let turn = 1; turn < 200; turn++) for (const type of ['talk', 'fight', 'rest']) {
    const next = structuredClone(s);
    H.settleSects({ ...s, turn }, next, { verdict: { kind: 'open', act: { type }, fx: {}, success: true } });
    const signs = H.SECT_IDS.filter(id => next.story.open.sects[id]?.signs);
    assert.deepEqual(signs, ['magyo', 'light']);
    seen += signs.some(id => next.story.open.sects[id].signs > 1);
  }
  assert.ok(seen > 0);
});
