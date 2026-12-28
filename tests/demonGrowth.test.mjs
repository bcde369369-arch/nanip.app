import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';
import { DEMONS, DEMON_IDS, DEMON_STAGES, demonFx, demonLook, levelAfterFall, stageAt } from '../js/core/demons.js';
import { HEART, demonDid, demonPress, demonStatus, freedWords, guardWound, heartOf, isWillful, moveHeart, settleDemons } from '../js/core/demonGrowth.js';
import { DEMON_TALES, demonTale } from '../js/core/demonTales.js';
import { actOnSoul, bindingStatus, drink, settleFallen, setAwake } from '../js/core/soulBinding.js';
import { growCalled, needOf, resetLevel } from '../js/core/servantBody.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'critical_fail', outcomeLabel: '대실패', d20: 1, total: 1 };
function start(demon, seed = 3) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng, { isDeep: true, demon });
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), demon, rng), world);
}
function turn(state, text, luck, meta) {
  const world = adventureWorld(base, state);
  const read = O.readAct(state, text, meta);
  const roll = read.roll === false ? null : luck;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, read, roll), choiceMeta: read }).state;
}
const above = id => { let s = start(id); for (let i = 0; i < 24 && s.story.open.piece !== null; i += 1) { const c = s.choices.find(x => x.path === 'human') || s.choices[0]; s = turn(s, c.text, WIN, c); } return s; };
const UP = Object.fromEntries(DEMON_IDS.map(id => [id, above(id)]));
const at = (id, level) => { const s = structuredClone(UP[id]); const [who] = s.story.souls.servants; let guard = 0; while ((who.lv || 1) < level && guard++ < 200) growCalled(s, () => needOf(who) - (who.xp || 0)); return s; };
const first = s => s.story.souls.servants[0];
const told = state => state.log.map(l => l.text || '').join('\n');

test('seven stages, seven looks, six powers to wake, and every one says what it does', () => {
  assert.equal(DEMON_STAGES.length, 7);
  for (const id of DEMON_IDS) {
    const d = DEMONS[id];
    assert.ok(d.looks.length === 7 && new Set(d.looks).size === 7 && d.grown.length === 6 && d.freed);
    for (const g of d.grown) assert.ok(g.name && g.does && g.says && Object.keys(g.fx).length);
    assert.deepEqual(DEMON_STAGES.map(s => demonLook(id, s.from).name), DEMON_STAGES.map(s => s.name));
    for (let level = 2; level <= 100; level += 1) for (const [key, now] of Object.entries(demonFx(id, level))) {
      const was = demonFx(id, level - 1)[key];
      if (was !== undefined) assert.ok(key === 'save' ? now <= was : now >= was, `${id} ${level} ${key}`);
    }
    assert.ok((demonFx(id, 20).bonus || 0) <= 1 && (demonFx(id, 100).bonus || 0) <= 5);
  }
});

test('growing wakes a power, tells it once and calls the ability by its whole name', () => {
  for (const id of DEMON_IDS) {
    const s = at(id, 4);
    assert.equal(s.skills[0].name, DEMONS[id].power);
    const who = first(s);
    const { text } = growCalled(s, () => needOf(who) - (who.xp || 0));
    assert.ok(who.lv === 5 && text.includes('현신') && text.includes(DEMONS[id].grown[0].name) && s.skills[0].name === DEMONS[id].grown[0].name);
    assert.ok(!/undefined|NaN/.test(text + s.skills[0].desc));
    const now = demonStatus(s, who);
    assert.ok(now.powers.length === 1 && now.next.from === 10);
  }
});

test('one that falls goes back a single stage and keeps its powers up to there; others still start again', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 19, 20, 35, 60, 100].map(levelAfterFall), [1, 1, 1, 1, 5, 5, 10, 20, 35, 60]);
  const s = at('gramorr', 12);
  const who = first(s);
  who.hp = 0;
  const { deltas, text } = settleFallen(s);
  assert.ok(who.lv === 5 && !who.awake && deltas[0].label.includes('Lv.12 → Lv.5') && text.includes('한 단계'));
  assert.equal(who.skill.name, '불락성벽');
  assert.equal(who.skill.growth, 1);
  const other = { name: '젖은 신발', lv: 12, xp: 3 };
  resetLevel(other, { growth: 2 });
  assert.equal(other.lv, 1);
});

test('the powers do what they say', () => {
  const v = at('varkadum', 20);
  v.powers.ghost.now = 10;
  demonDid(v, v.skills[0], true, 0);
  assert.equal(v.powers.ghost.now, 16);
  const g = at('gramorr', 20);
  const guarded = guardWound(g, null, -20);
  assert.ok(guarded.hpDelta === -15 && guarded.deltas[0].label.includes('-3'));
  assert.equal(guardWound(g, g.skills[0], -20).hpDelta, -20);
  const n = at('nervia', 35);
  n.hp = 20;
  demonDid(n, n.skills[0], false, 0);
  assert.equal(n.hp, 24);
  settleDemons(n);
  assert.equal(n.hp, 27);
  const k = at('velkasion', 35);
  demonDid(k, k.skills[0], false, -9);
  assert.equal(demonDid(k, k.skills[0], false, -9).hpDelta, -5);
  k.turn += 1;
  assert.equal(demonPress(k)[0].by, 1);
});

test('the last wound is kept off once in so many days, and a master who dies sets it free', () => {
  const s = at('gramorr', 35);
  s.hp = 0;
  assert.ok(settleDemons(s).text.includes('막아 둔 날') && s.hp > 0);
  s.hp = 0;
  settleDemons(s);
  assert.equal(s.hp, 0);
  s.story.open.hours += 7 * 24;
  settleDemons(s);
  assert.ok(s.hp > 0);
  for (const id of DEMON_IDS) assert.ok(freedWords(UP[id]).includes(DEMONS[id].freed));
  const asleep = structuredClone(UP.varkadum);
  first(asleep).awake = false;
  assert.equal(freedWords(asleep), '');
});

test('the heart moves the roll, and one that has outgrown its master goes its own way until it is won', () => {
  const s = at('varkadum', 5);
  const who = first(s);
  const press = () => demonPress(s, { skillId: s.skills[0].id }).reduce((sum, p) => sum + p.by, 0);
  s.level = 1;
  assert.ok(isWillful(s, who) && press() === 0);
  s.level = 5;
  assert.ok(!isWillful(s, who) && press() === 1);
  s.level = 1;
  moveHeart(who, 3);
  assert.ok(!isWillful(s, who) && press() === 2);
  assert.ok(moveHeart(who, 9).length && who.loyal && heartOf(who) === HEART.MOST);
  moveHeart(who, -3);
  assert.equal(who.loyal, false);
});

test('every tale of every demon can be met and answered in every way, and leaves its mark', () => {
  for (const id of DEMON_IDS) for (const tale of DEMON_TALES[id]) for (const way of tale.ways) {
    let s = at(id, tale.from || 1);
    const who = first(s);
    who.heart = 0;
    const { heart, fx, ...rest } = way;
    s.story.open.event = { type: 'demon', who: who.id, tale: tale.id, title: tale.title, text: tale.text, ways: [rest], tries: 0 };
    s.hp = 40;
    s = turn(s, way.text, null, { tag: 'open', act: { type: 'event' }, roll: false, way: 0, path: way.path });
    const now = first(s);
    assert.ok(now.tales.includes(tale.id) && heartOf(now) === heart, `${tale.id} ${way.text}`);
    assert.ok(told(s).includes(way.win) && !s.isEnding && s.story.open.event?.tale !== tale.id && !/undefined|NaN/.test(told(s)));
  }
});

test('tales come by themselves, not too often, never twice, and only from one who is out', () => {
  for (const id of DEMON_IDS) {
    let s = structuredClone(UP[id]);
    const seen = [];
    for (let i = 0; i < 240 && !s.isEnding; i += 1) {
      const { event } = s.story.open;
      if (event?.type === 'demon' && seen.at(-1)?.tale !== event.tale) seen.push({ turn: s.turn, tale: event.tale });
      s.hp = s.maxHp;
      for (let k = 0; k < 8 && bindingStatus(s); k += 1) s = bindingStatus(s).bottle ? settleGift(drink(s, 'sip', () => 0.5), adventureWorld(base, s)) : actOnSoul(s, 'release', () => 0.5).state;
      s = setAwake(s, first(s).id, true);
      const c = s.choices[(i * 7) % s.choices.length];
      s = turn(s, c.text, i % 3 ? WIN : LOSS, c);
    }
    assert.ok(seen.length >= (s.isEnding ? 1 : 2), `${id} ${seen.length}`);
    assert.equal(new Set(seen.map(t => t.tale)).size, seen.length);
    for (let i = 1; i < seen.length; i += 1) assert.ok(seen[i].turn - seen[i - 1].turn >= 8);
  }
  const s = structuredClone(UP.nervia);
  const [who] = s.story.souls.servants;
  who.awake = false;
  s.story.open.event = null;
  s.turn += 50;
  assert.equal(demonTale(s), null);
});
