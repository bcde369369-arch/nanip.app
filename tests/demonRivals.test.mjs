import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import * as O from '../js/core/openWorld.js';
import { DEMONS, DEMON_IDS } from '../js/core/demons.js';
import { RIVAL, rivalChoices, rivalComes, rivalDay, rivalDirective, rivalHelp, rivalOrder, rivalStatus } from '../js/core/demonRivals.js';
import { PAIRS, RIVALS } from '../js/core/rivalTales.js';
import { actOnSoul, bindingActions, bindingStatus, drink } from '../js/core/soulBinding.js';
import { demonsOut } from '../js/core/demonGrowth.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'critical_fail', outcomeLabel: '대실패', d20: 1, total: 1 };
function start(demon, seed = 3) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng, { isDeep: true, demon });
  const cls = world.origins[0].classes[0];
  return O.skipTomb(settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), demon, rng), world));
}
function turn(state, meta, luck) {
  const world = adventureWorld(base, state);
  const read = O.readAct(state, meta.text, meta);
  const roll = read.roll === false ? null : luck;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll, outcome: generateOfflineOutcome(world, state, meta.text, read, roll), choiceMeta: read }).state;
}
const UP = Object.fromEntries(DEMON_IDS.map(id => [id, start(id)]));
const told = state => state.log.map(l => l.text || '').join('\n');
const pickHow = (s, how) => { const way = s.story.open.event.ways.findIndex(w => w.how === how); assert.ok(way >= 0, how); return s.choices.find(c => c.way === way); };
const cityOf = s => O.cityOf(s.story.open).id;
/** Puts one rival before the hero. */
function meet(state, id, more = {}) {
  const s = structuredClone(state);
  const { open } = s.story;
  if (!open.rivals) rivalDay(s, 1, { here: cityOf(s) });
  const x = open.rivals.list[id];
  Object.assign(x, { c: cityOf(s), raids: Math.max(1, x.raids), next: 900, ...more });
  Object.assign(open, { event: null, quiet: 9 });
  return turn(s, { ...rivalChoices(open, cityOf(s)).find(c => c.act.id === id) }, null);
}

test('the three that were not chosen get masters of their own, one after another', () => {
  for (const id of DEMON_IDS) {
    const s = structuredClone(UP[id]);
    const { news } = rivalDay(s, 1, { here: 'KR3' });
    assert.equal(news.length, 1);
    const { list } = s.story.open.rivals;
    assert.deepEqual(Object.keys(list).sort(), DEMON_IDS.filter(x => x !== id).sort());
    assert.deepEqual(rivalOrder(s.story.open, id).map(x => list[x].from - 1), RIVAL.FROM);
    assert.equal(rivalStatus(s.story.open).length, 0);
  }
  const old = structuredClone(UP.nervia);
  delete old.story.adventure.first.demon;
  assert.equal(rivalDay(old, 5, { here: 'KR3' }).news.length, 0);
  assert.equal(old.story.open.rivals, undefined);
});

test('they go on without the player: they move, grow, and lose their masters in the end', () => {
  const s = structuredClone(UP.gramorr);
  const seen = [];
  let shakes = 0;
  for (let day = 1; day <= 80; day += 1) { const d = rivalDay(s, day, { here: 'KR3' }); seen.push(...d.news); shakes += d.shakes; }
  const { list } = s.story.open.rivals;
  for (const [id, x] of Object.entries(list)) {
    assert.ok(x.alone && x.lv >= RIVAL.LOST && x.lv <= RIVAL.MOST);
    const own = seen.map(n => n.t).filter(t => t.includes(RIVALS[id].master));
    assert.ok(own.length >= 4, id);
  }
  assert.ok(shakes < 0 && shakes > -40);
  assert.ok(seen.every(n => !/[{}]|undefined/.test(n.t)));
  assert.equal(new Set(Object.values(list).map(x => x.c)).size, 3);
  assert.equal(rivalStatus(s.story.open).length, 3);
  assert.ok(rivalDirective(s).includes('주인이 없다'));
});

test('any two of them have something to say to each other, once', () => {
  assert.equal(Object.keys(PAIRS).length, 6);
  for (const mine of DEMON_IDS) for (const id of DEMON_IDS.filter(x => x !== mine)) {
    const words = PAIRS[`${mine}-${id}`] || PAIRS[`${id}-${mine}`];
    let s = meet(UP[mine], id);
    assert.ok(s.story.open.event.type === 'rival' && told(s).includes(words) && told(s).includes(RIVALS[id].scene));
    s = turn(s, pickHow(s, 'leave'), null);
    assert.deepEqual(s.story.open.rivals.list[id].paired, [mine]);
    assert.ok(!meet(s, id, { met: 0 }).story.open.event.text.includes(words));
  }
});

test('two ways of winning bring it to an end, with its master or without', () => {
  for (const id of DEMON_IDS) for (const alone of [false, true]) for (const [one, two] of alone ? [['talk', 'strike']] : [['talk', 'strike'], ['save', 'talk'], ['strike', 'save']]) {
    const mine = DEMON_IDS.find(x => x !== id);
    let s = meet(UP[mine], id, { alone });
    s = turn(s, pickHow(s, one), WIN);
    const x = s.story.open.rivals.list[id];
    assert.ok(x.won.length === 1 && x.c !== cityOf(s) && s.story.open.event?.type !== 'rivalEnd');
    s = meet(s, id, { met: 0 });
    assert.ok(!s.story.open.event.ways.some(w => w.how === one));
    s = turn(s, pickHow(s, two), WIN);
    assert.equal(s.story.open.event.type, 'rivalEnd', `${id} ${two}`);
    assert.equal(s.choices.length, 3);
    for (const how of ['bind', 'sky', 'keep']) {
      let e = turn(s, pickHow(s, how), null);
      assert.equal(e.story.open.rivals.list[id].end, how);
      assert.ok(!/undefined|NaN|\{[a-z]/.test(told(e)));
      if (how !== 'bind') { assert.ok(told(e).includes(RIVALS[id][how]) && !bindingStatus(e)); continue; }
      const { soul } = bindingStatus(e);
      assert.ok(soul.name === DEMONS[id].name && soul.skill.demon === id && bindingActions(e).some(a => a.id === 'bind'));
    }
  }
});

test('one that is bound serves beside the first, one stage smaller; one that tears the chain comes back', () => {
  let s = meet(UP.varkadum, 'velkasion', { lv: 13, won: ['talk'] });
  s = turn(s, pickHow(s, 'strike'), WIN);
  s = turn(s, pickHow(s, 'bind'), null);
  const bound = actOnSoul(s, 'bind', () => 0.99).state;
  const servant = bound.story.souls.servants.find(x => x.name === '벨카시온');
  assert.ok(servant && servant.lv === 5 && !servant.fell && servant.skill.name === '만상해석' && servant.size === 'grudge');
  servant.awake = true;
  assert.equal(demonsOut(bound).length, 2);
  rivalDay(bound, 40, { here: 'KR3' });
  assert.equal(bound.story.open.rivals.list.velkasion.end, 'bind');
  const torn = actOnSoul(s, 'bind', () => 0).state;
  const free = bindingStatus(torn) ? actOnSoul(torn, 'spill', () => 0).state : torn;
  const { day } = free.story.open.rivals.list.velkasion;
  rivalDay(free, day + 1, { here: 'KR3' });
  const x = free.story.open.rivals.list.velkasion;
  assert.ok(!x.end && x.alone && !x.won.length && !rivalStatus(free.story.open).some(r => r.name === '벨카시온'));
  rivalDay(free, day + RIVAL.BACK, { here: 'KR3' });
  assert.ok(rivalStatus(free.story.open).some(r => r.name === '벨카시온'));
  const drunk = actOnSoul(s, 'absorb', () => 0.5).state;
  rivalDay(drunk, day + 20, { here: 'KR3' });
  assert.equal(drunk.story.open.rivals.list.velkasion.end, 'bind');
});

test('losing costs the day, not the demon, and it comes looking once after a meeting', () => {
  let s = meet(UP.nervia, 'varkadum');
  s = turn(s, pickHow(s, 'strike'), LOSS);
  assert.ok(s.story.open.event?.tries === 1 && told(s).includes(RIVALS.varkadum.strike.lose));
  s = turn(s, pickHow(s, 'strike'), LOSS);
  const x = s.story.open.rivals.list.varkadum;
  assert.ok(!x.won.length && x.met && s.story.open.event?.type !== 'rival');
  x.next = 20;
  rivalDay(s, 20, { here: 'KR5' });
  assert.equal(x.c, 'KR5');
  assert.equal(rivalComes(s.story.open, 'KR5', 20, 0.1), 'varkadum');
  assert.equal(rivalComes(s.story.open, 'KR5', 20, 0.9), null);
  x.next = 30;
  rivalDay(s, 30, { here: 'KR5' });
  assert.notEqual(x.c, 'KR5');
});

test('one that was left where it is helps in its own city only', () => {
  for (const near of [true, false]) {
    const s = structuredClone(UP.nervia);
    rivalDay(s, 1, { here: 'KR3' });
    Object.assign(s.story.open.rivals.list.gramorr, { end: 'keep', c: near ? cityOf(s) : 'KR9', raids: 1 });
    assert.equal(rivalHelp(s), null);
    assert.equal(rivalHelp(meet(s, 'velkasion'))?.by, near ? RIVAL.HELP : undefined);
  }
});
