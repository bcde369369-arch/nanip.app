import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORLDS } from '../js/worlds.js';
import { newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { startReal } from '../js/core/realClock.js';
import { ALERTS, ALERT_NAMES, alertOf, report, starredSince } from '../js/core/newsWire.js';
import { FOLLOW, endFollows, followsOf, toggleFollow, whereabouts } from '../js/core/follow.js';
import { HEADS, bornPowers, familyOf, headStatus, headsOf } from '../js/core/powerHeads.js';
import { powerMap } from '../js/core/powerMap.js';
import { MORE } from '../js/core/frontWords.js';
import { LINES } from '../js/core/frontLine.js';

const rngOf = seed => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
function start(seed = 5) {
  const rng = rngOf(seed);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { piece: null, event: null, step: 5 });
  startReal(state.story.open, Date.UTC(2026, 11, 27, 3, 20));
  return state;
}
const pass = (state, days, step, each = () => {}) => { const from = state.story.open.hours; for (let h = step; h <= days * 24; h += step) { O.passHours(state, from + h); each(state); } return state; };

test('heads die, are fought over and replaced; the one of the story never before its end', () => {
  const seen = new Set();
  const state = pass(start(7), 240, 24, s => { for (const x of s.story.open.wire) if (['head', 'crown', 'split'].includes(x.a)) seen.add(`${x.a}|${x.d}|${x.t}`); });
  const { open } = state.story;
  const count = kind => [...seen].filter(x => x.startsWith(kind)).length;
  assert.ok(count('head') >= 3 && count('head') <= 26, `${count('head')} in 240 days`);
  assert.ok(count('crown') >= 3);
  assert.ok(![...seen].some(x => /[{}]|undefined|null/.test(x)));
  const truth = O.truthOf(open);
  if (truth.faction !== 'corp') assert.equal(headsOf(open).f[truth.faction].name, truth.boss.name);
  assert.ok(open.heads.used.length < 61 && bornPowers(open).length <= HEADS.SPLITS);
  for (const h of headStatus(open)) assert.ok(h.isEmpty ? open.heads.plot?.id === h.id : h.name.length > 1);
});

test('a power that breaks away has a name, a seat of its own and moves nobody else', () => {
  let found = null;
  for (let seed = 1; seed < 9 && !found; seed++) {
    const state = pass(start(seed), 160, 24);
    if (bornPowers(state.story.open).length) found = state;
  }
  assert.ok(found, 'some world of eight breaks in two within 160 days');
  const { open } = found.story;
  const born = bornPowers(open)[0];
  assert.ok(O.powerIds(open).includes(born.id));
  assert.equal(O.factionName(open, born.id), born.name);
  assert.ok(found.factions.some(f => f.id === born.id));
  const seats = powerMap(found).seats;
  const without = structuredClone(found);
  without.story.open.heads.born = [];
  delete without.story.open.powers.f[born.id];
  assert.deepEqual(powerMap(without).seats, seats.slice(0, seats.length - bornPowers(open).length));
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(found))), JSON.stringify(found));
});

test('the same heads fall, however often somebody looks in', () => {
  assert.deepEqual(pass(start(3), 60, 5).story.open.heads, pass(start(3), 60, 60 * 24).story.open.heads);
});

test('a star keeps the story of a name, tells two of the same name apart, and ends with a death', () => {
  const open = { wire: [], legends: { champs: {}, caps: {}, hidden: {}, fronts: {}, owed: [], dead: [] } };
  report(open, { d: 3, h: 1, m: 0, t: '방어대장 월터가 지켜 냈다.', c: 'US1' });
  assert.equal(toggleFollow(open, { kind: 'name', name: '월터', c: 'US1', role: '방어대장' }, 3), 'on');
  assert.equal(followsOf(open)[0].log.length, 1);
  report(open, { d: 4, h: 1, m: 0, t: '다른 월터가 나타났다.', c: 'US2' });
  report(open, { d: 5, h: 2, m: 0, t: '월터의 무전이 끊겼다.', c: 'US1' });
  assert.equal(followsOf(open)[0].log.length, 2);
  assert.equal(starredSince(open, 0).length, 2);
  open.legends.dead.push({ d: 5, n: '월터', c: 'US2', s: 'man', w: '' });
  endFollows(open);
  assert.equal(followsOf(open)[0].end, null);
  open.legends.dead.push({ d: 5, n: '월터', c: 'US1', s: 'man', w: '누군가에게' });
  open.legends.owed.push({ name: '루스', for: '월터', tie: '월터의 동생', champ: 'x' });
  endFollows(open);
  assert.deepEqual(followsOf(open)[0].end, { d: 5, w: '누군가에게' });
  assert.equal(whereabouts(open, followsOf(open)[0]).next.name, '루스');
  for (let i = 0; i < FOLLOW.MOST; i++) assert.equal(toggleFollow(open, { kind: 'city', name: `${i}`, c: `C${i}` }, 5), 'on');
  assert.equal(toggleFollow(open, { kind: 'city', name: 'x', c: 'CX' }, 5), 'full');
  assert.equal(toggleFollow(open, { kind: 'city', name: '0', c: 'C0' }, 5), 'off');
});

test('what breaks in is the largest thing, and whoever is followed comes first', () => {
  const open = { wire: [], legends: { dead: [] } };
  report(open, { d: 3, h: 1, m: 0, t: '함락', c: 'KR1', k: 'war', a: 'fell' });
  report(open, { d: 3, h: 2, m: 0, t: '갈라졌다', k: 'power', a: 'split' });
  report(open, { d: 3, h: 3, m: 0, t: '작은 일', c: 'FR0', k: 'war' });
  assert.equal(alertOf(open, 0, 9e3).a, 'split');
  assert.equal(alertOf(open, 9e3, 9e4), null);
  toggleFollow(open, { kind: 'city', name: '파리', c: 'FR0' }, 3);
  assert.equal(alertOf(open, 0, 9e3).star, '파리');
  for (const kind of Object.keys(ALERTS)) { assert.ok(ALERT_NAMES[kind]); assert.ok(fs.existsSync(`assets/news/${kind}.webp`)); }
});

test('the lines are twice as many, none twice, and no child is among them', () => {
  const all = Object.values(LINES).flat();
  assert.ok(all.length >= 190);
  assert.equal(new Set(all).size, all.length);
  for (const t of Object.values(MORE).flat()) { assert.doesNotMatch(t, /아이|소년|소녀|수정|자살|—/); assert.doesNotMatch(t.replace(/\{[pkrxnao](:(이다|이|은|을|과|도|으로))?\}/g, ''), /[{}]/); }
});

test('a family keeps its name', () => {
  assert.deepEqual(familyOf({ head: '도하경', heirs: ['도은결', '도이안'] }, '도은결'), { name: '도', isKorean: true });
  assert.equal(familyOf({ head: '에드먼 모어윅', heirs: ['이소벨 모어윅', '휴고 모어윅'] }, '휴고 모어윅').name, '모어윅');
  assert.equal(familyOf({ head: '시로하네 소이치', heirs: ['시로하네 미오리', '시로하네 겐토'] }, '시로하네 겐토').name, '시로하네');
});
