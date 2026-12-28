import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/core/nineSchools.js';
import { KEEPERS, KEEPER_LEAVE, SCHOOL_WORDS } from '../js/core/schoolStory.js';
import { CLANS } from '../js/core/clanStory.js';
import { CITIES, getCity } from '../js/core/earthAtlas.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { weighAction } from '../js/core/contest.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import { openDirective } from '../js/core/openDirective.js';
import { adventureWorld } from '../js/core/adventure.js';
import { WORLDS } from '../js/worlds.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3].map(number => watchTrial({ number, days: 60 }));
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1;
/** A quiet world with the player at the gate of a school. */
function at(id, more = {}) {
  const state = structuredClone(worlds[0].state);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 0, finale: null });
  open.war.cities = {};
  open.clans.hunt = null;
  Object.assign(open.schools, { mine: null, stolen: null, met: { [id]: 1 }, rest: {}, keys: {}, safe: {}, lines: [], next: 9999, ...more });
  open.spot = N.schoolSeat(id);
  O.refresh(state);
  return state;
}
const offer = (state, how) => N.schoolChoices(state, O.spotOf(state.story.open, state.story.open.spot)).find(c => c.act.how === how);
function step(state, how, success = true) {
  const { open } = state.story;
  const choice = offer(state, how);
  assert.ok(choice, `${how} is offered`);
  const { tell, fx } = N.judgeSchool(state, choice.act, success, O.spotOf(open, open.spot));
  assert.doesNotMatch(tell, /undefined|\{|null/);
  return { ...N.schoolAfter(state, fx.school || {}, dayOf(open)), tell, fx };
}
const repOf = (state, id) => state.factions.find(f => f.id === id).rep;

test('ten schools are written out, each with its own seat, art, trial, work, key and line', () => {
  assert.equal(N.SCHOOL_IDS.length, 10);
  for (const [id, s] of Object.entries(N.SCHOOLS)) {
    assert.ok(getCity(s.city) && CLANS[s.rival] && N.GIVES[id].length === 3, id);
    assert.equal(s.works.length, 2);
    for (const x of [s.trial, ...s.works]) assert.ok(x.text && x.win && x.lose && x.dc >= 12 && ['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'].includes(x.stat));
    assert.ok(s.clash.length === 2 && s.news.length === 2 && s.key.thing && s.key.gone && s.key.line);
  }
  for (const of of ['art', 'how', 'place', 'head']) assert.equal(new Set(Object.values(N.SCHOOLS).map(s => s[of])).size, 10);
  const all = JSON.stringify([N.SCHOOLS, SCHOOL_WORDS, KEEPERS]);
  // Names other authors made up, or of real houses of faith, do not come in
  assert.doesNotMatch(all, /소림사|백야행|항룡|타구봉|칠상권|자하신공|금강불괴|태극혜검|매화검법|사일검법|역근경/);
  for (const name of N.PORTS) assert.ok(CITIES.some(c => c.name === name), name);
});

test('they open their gates, keys walk off one by one, and every world does the same twice', () => {
  assert.deepEqual(watchTrial({ number: 2, days: 60 }).open.schools, worlds[1].open.schools);
  for (const { open, state, wire } of worlds) {
    assert.equal(state.factions.filter(f => N.SCHOOLS[f.id]).length, 10);
    const lost = Object.keys(open.schools.keys).length;
    assert.ok(lost >= 3 && lost <= 7, `${lost} keys`);
    for (const x of wire.filter(l => l.k === 'school')) assert.doesNotMatch(x.t, /undefined|\{|null/);
    assert.ok(wire.some(l => l.k === 'school'));
    const told = wire.filter(l => l.k === 'school' && !l.b).map(l => l.t.replace(/^\S+ /, ''));
    for (let i = 1; i < told.length; i++) assert.notEqual(told[i], told[i - 1]);
    for (const id of N.SCHOOL_IDS) assert.ok(!open.powers.f[id], 'they stay out of the war of the powers');
    assert.ok(JSON.stringify(open.schools).length < 3000);
  }
});

test('one enters by a trial, works up the steps, and loses the art on leaving', () => {
  const state = at('hwasan');
  const before = repOf(state, 'namgung');
  assert.equal(N.wayOf(state), null);
  step(state, 'trial', false);
  assert.equal(offer(state, 'trial'), undefined, 'once a day');
  state.story.open.schools.rest = {};
  assert.match(step(state, 'trial').tell, /명부에 오른다/);
  assert.deepEqual(N.wayOf(state), { id: 'hwasan', level: 0, stolen: false });
  assert.equal(repOf(state, 'namgung'), Math.max(-100, before - 8));
  for (let i = 0; i < 24; i++) { state.story.open.schools.mine.worked = 0; step(state, 'work'); }
  assert.equal(N.schoolStatus(state).mine.rank, '수제자');
  assert.equal(N.wayOf(state).level, 2);
  assert.match(step(state, 'read').tell, /모습이 없었다/);
  assert.equal(offer(state, 'read'), undefined);
  step(state, 'leave');
  assert.equal(N.wayOf(state), null);
});

test('a school takes nobody who belongs to another, and an art can be stolen instead', () => {
  const state = at('ami', { mine: { id: 'sorim', day: 1, merit: 0, worked: 0 } });
  assert.ok(offer(state, 'other') && !offer(state, 'trial') && !offer(state, 'steal'));
  const thief = at('ami');
  step(thief, 'steal');
  assert.deepEqual(N.wayOf(thief), { id: 'ami', level: 0, stolen: true });
  assert.ok(repOf(thief, 'ami') <= -40 && !offer(thief, 'trial'));
});

test('every school fights in its own way', () => {
  const as = (id, merit = 0) => at(id, { mine: { id, day: 1, merit, worked: 0 } });
  const fight = (state, tries = 0) => { state.story.open.event = { type: 'creature', tries, ways: [] }; return state; };
  const help = (state, more) => N.schoolHelp(state, more)?.by || 0;
  assert.equal(N.schoolWound(as('sorim'), -20).hp, -14);
  assert.equal(N.schoolWound(as('sorim', 280), -20).hp, -10);
  assert.equal(N.schoolWound(fight(as('jeomchang')), -12).hp, 0);
  assert.equal(N.schoolWound(fight(as('jeomchang'), 1), -12).hp, -12);
  assert.equal(help(fight(as('hwasan')), { stat: 'AGI' }), 1);
  assert.equal(help(fight(as('hwasan'), 1), { stat: 'AGI' }), 0);
  assert.equal(help(fight(as('mudang'), 1), { stat: 'PWR' }), 2);
  assert.equal(help(as('gongdong'), { stat: 'PWR', theirs: 18, mine: 12 }), 2);
  assert.equal(help(as('gongdong'), { stat: 'PWR', theirs: 10, mine: 12 }), 0);
  assert.equal(help(as('cheongseong'), { stat: 'SNS', act: { type: 'search' } }), 2);
  assert.equal(help(fight(as('haenam')), { stat: 'PWR' }), 1);
  assert.equal(help(as('gaebang'), { stat: 'INF', act: { type: 'talk' } }), 1);
  assert.equal(N.schoolHeal(as('ami')), 8);
  const far = O.tripTo(at('gonryun'), 'KR0'), folded = O.tripTo(as('gonryun'), 'KR0');
  assert.ok(folded.hours < far.hours && folded.cost < far.cost);
});

test('it counts in the real reckoning of a roll', () => {
  const [plain, taught] = [null, { id: 'gaebang', day: 1, merit: 0, worked: 0 }].map(mine => { const s = at('gaebang', { mine }); return weighAction(adventureWorld(WORLDS[0], s), s, '사람들에게 무슨 일이 있었는지 묻는다', { tag: 'open', act: { type: 'talk' }, roll: true, stat: 'INF', dc: 12, path: 'human', foe: null, duel: null }); });
  assert.equal(taught.bonus, plain.bonus + 1);
});

test('a lost key is heard of, found, and given back, sold or kept', () => {
  const key = { gone: 1, c: 'KR0', who: 'pupil' };
  const state = at('mudang', { keys: { mudang: { ...key } } });
  const { open } = state.story;
  assert.match(step(state, 'ask').tell, /서울/);
  assert.equal(N.keyAway(open, 'CN5').c, 'KR0');
  open.spot = 'KR0:center';
  assert.ok(offer(state, 'trace'));
  for (const { id } of KEEPERS) {
    open.schools.keys.mudang.who = id;
    const event = N.keyEvent(open, 'mudang', foe => foe);
    assert.doesNotMatch(JSON.stringify(event), /undefined|\{\w(:|\})/);
    assert.ok(event.ways.at(-1).leaves && event.ways.length === 3);
  }
  assert.deepEqual(N.judgeKey({ school: 'mudang' }, { way: KEEPER_LEAVE, success: true }), { school: { rested: 'key' } });
  N.schoolAfter(state, { slipped: 'mudang' }, 5);
  assert.ok(!N.keyHere(open, 'KR0') && !open.schools.keys.mudang.known);
  N.schoolAfter(state, { got: 'mudang' }, 5);
  const sold = structuredClone(state), kept = structuredClone(state);
  open.spot = N.schoolSeat('mudang');
  assert.match(step(state, 'back').tell, /달아나는 중/);
  assert.ok(!open.schools.keys.mudang && open.schools.lines.includes('mudang'));
  sold.story.open.spot = 'HK0:clan-gold';
  assert.equal(step(sold, 'sell').fx.gold, N.SCHOOL.SOLD);
  assert.ok(repOf(sold, 'mudang') < -30);
  assert.ok(N.schoolDay(kept, 5 + N.SCHOOL.KNOWN).some(n => /알아냈다/.test(n.t)));
});

test('through the real turn: the seat offers its choices, a trial is passed, a key is met, and the author hears of it', () => {
  let state = at('gaebang', { keys: { sorim: { gone: 1, c: 'KR2', who: 'sleeper', known: 1 } } });
  const world = adventureWorld(WORLDS[0], state);
  const play = (how, outcome) => {
    const c = state.story.open.choices?.find(x => x.act.how === how) || offer(state, how);
    const roll = c.roll ? { outcome, total: 20, dc: 10, d20: 15, stat: c.stat, modifier: 0 } : null;
    ({ state } = executeTurnCommit(state, world, { turnId: `t-${how}`, actionText: c.text, roll, outcome: generateOfflineOutcome(world, state, c.text, c, roll), choiceMeta: c }));
  };
  play('trial', 'success');
  assert.equal(state.story.open.schools.mine?.id, 'gaebang');
  Object.assign(state.story.open, { event: null });
  play('trace');
  assert.equal(state.story.open.event.type, 'schoolKey');
  const text = openDirective(world, state, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null);
  assert.match(text, /개방의 일결 제자다/);
});
