import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/core/ghostPower.js';
import { formCost, payOf } from '../js/core/forms.js';
import { newWorld } from '../js/core/livingTrial.js';
import { awakeServants, callingOf, canCall, setAwake, settleCalling } from '../js/core/soulBinding.js';
import { callingTrial, stayTable } from '../js/core/powerTrial.js';
import { NANIP_ENGINES } from '../js/core/engineRegistry.js';

const skill = { name: '힘', kind: 'summon', power: 'ghost', stat: 'PWR', bonus: 1, mpCost: 20, level: 1 };
const world = (...servants) => {
  const { state } = newWorld({ number: 1 });
  Object.assign(state.story.open, { piece: null, event: null });
  state.powers.ghost = { now: 100, max: 100 };
  state.story.souls.now = null;
  state.story.souls.servants = servants.map((s, i) => ({ id: `s${i}`, name: ['가온', '나루'][i], story: '', awake: false, loyal: false, skill: { ...skill, id: `k${i}` }, ...s }));
  return state;
};

test('a bigger soul and a higher level take more, a loyal heart half', () => {
  const sizes = Object.keys(G.GHOST.base);
  for (const lv of [1, 11, 80]) sizes.reduce((was, size) => { const by = G.drainOf({ size, lv }); assert.ok(by > was); return by; }, 0);
  assert.deepEqual([1, 11, 36, 90].map(lv => G.drainOf({ size: 'great', lv })), [8, 12, 24, 24]);
  assert.equal(G.drainOf({ size: 'great', lv: 11, loyal: true }), 6);
});

test('calling takes an hour in advance, and nobody is called who could not stay an hour', () => {
  const s = world({ size: 'grudge' });
  const out = setAwake(s, 's0', true);
  assert.equal(out.powers.ghost.now, 95);
  assert.match(out.log.at(-1).deltas[0].label, /귀력 -5 · 가온을 부름/);
  assert.equal(s.powers.ghost.now, 100, 'the state before is not touched');
  s.powers.ghost.now = 9;
  assert.equal(setAwake(s, 's0', true), s);
  s.powers.ghost.now = 10;
  assert.ok(canCall(s, s.story.souls.servants[0]));
});

test('when it is not enough, those held by force go first and the loyal one stays longest', () => {
  const all = [{ id: 'a', size: 'great' }, { id: 'b', size: 'wisp', heart: -3 }, { id: 'c', size: 'great', loyal: true }];
  const { gone, left } = G.passHours(all, 40, 30);
  assert.deepEqual(gone.map(g => g.servant.id), ['b', 'a', 'c']);
  assert.ok(gone.every((g, i) => !i || g.after >= gone[i - 1].after) && left >= 0);
  assert.equal(G.passHours(all, 40, 30, true).stay[0].id, 'c', 'the guide never leaves');
  const s = setAwake(setAwake(world({ size: 'great' }, { size: 'great', loyal: true }), 's0', true), 's1', true);
  s.powers.ghost.now = 35;
  const told = settleCalling(s, { hours: 3 }).map(d => d.label).join('\n');
  assert.match(told, /귀력이 모자라 가온이 경전으로 돌아가 잠듦/);
  assert.match(told, /앞으로 1시간치 남음/);
  assert.deepEqual(awakeServants(s).map(x => x.id), ['s1']);
  assert.ok(callingOf(s).isLow);
});

test('a power costs more with the level and less for a loyal one; only what a creature does is touched', () => {
  const at = more => { const s = setAwake(world({ size: 'grudge', ...more }), 's0', true); s.level = 50; return formCost(s, s.skills.find(k => k.servant), null); };
  assert.equal(at({}), 20);
  assert.equal(at({ lv: 11 }), 24);
  assert.equal(at({ lv: 90 }), 38);
  assert.equal(at({ loyal: true }), 17);
  const s = world();
  assert.equal(G.useRate(s, { ...skill, kind: 'martial', power: 'inner' }).rate, 1);
  delete s.powers;
  assert.equal(G.useRate(s, skill).rate, 1);
});

test('a summoned beast stays near for two hours, and the next order is cheaper', () => {
  const s = world();
  const beast = { ...skill, id: 'wolf', name: '잿빛 이리 부르기' };
  s.skills.push(beast);
  assert.equal(payOf(s, beast, null, 'once').cost, 20);
  G.keepNear(s, beast);
  assert.equal(G.staysFor(s, beast), 2);
  assert.equal(payOf(s, beast, null, 'once').cost, 12);
  s.story.open.hours += 2;
  assert.equal(payOf(s, beast, null, 'once').cost, 20);
});

test('one servant keeps company for much of a day at any level, seven only for a fight', () => {
  for (const size of ['grudge', 'great']) for (const { hours: [one, three, seven] } of stayTable(size)) assert.ok(one >= 11 && three >= 3 && seven >= 0 && one > three && three > seven, `${size} ${one} ${three} ${seven}`);
  const rows = callingTrial({ uses: 4, lv: 5, level: 5 });
  for (const r of rows) assert.ok(r.spent.call > 0 && r.spent.stay > 0 && r.spent.use > 0 && r.days.every(d => d.left >= 0));
  assert.equal(NANIP_ENGINES.find(e => e.id === 'ghost-power').tool, 'living-calling');
});
