import { settleGrowth } from '../js/core/growth.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/core/bloodCold.js';
import * as T from '../js/core/bloodColdStory.js';
import { getCity } from '../js/core/earthAtlas.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import { openDirective } from '../js/core/openDirective.js';
import { adventureWorld } from '../js/core/adventure.js';
import { WORLDS } from '../js/worlds.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3].map(number => watchTrial({ number, days: 60 }));
const world = adventureWorld(WORLDS.find(w => w.id === 'seven-souls'), worlds[0].state);
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1;
const foeOf = (who, faction) => ({ ...who, faction });
let turn = 0;
function at(id, blood = {}, cold = {}) {
  const state = structuredClone(worlds[0].state);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 9, finale: null });
  open.war.cities = {};
  open.clans.hunt = null;
  Object.assign(open.blood, { met: 1, cups: [], last: 0, call: 9999, calm: 0, well: null, next: 9999, ...blood });
  Object.assign(open.cold, { met: 1, hit: null, next: 9999, ...cold });
  for (const f of state.factions) f.rep = 0;
  open.spot = H.darkSeat(id);
  state.story.bond = 60;
  state.gold = 9000;
  O.refresh(state);
  return state;
}
const hitBy = (state, more = {}) => ({ by: 'corp', name: '노바렌 그룹', day: dayOf(state.story.open), next: 0, won: 0, nights: 0, known: false, ...more });
const offer = (state, how) => H.darkChoices(state, O.spotOf(state.story.open, state.story.open.spot)).find(c => c.act.how === how);
const run = (state, c, outcome = 'success') => {
  assert.ok(c, 'there is such a choice');
  const roll = c.roll ? { outcome, total: outcome === 'success' ? 25 : 3, dc: 12, d20: outcome === 'success' ? 18 : 3, stat: c.stat, modifier: 0 } : null;
  return executeTurnCommit(state, world, { turnId: `bc-${turn++}`, actionText: c.text, roll, outcome: generateOfflineOutcome(world, state, c.text, c, roll), choiceMeta: c }).state;
};
const way = (state, test) => state.story.open.scene.choices.find(c => c.act.type === 'event' && test(c));

test('left alone, water turns red in the towns and somebody pays for the player, but nobody is struck while away', () => {
  for (const { state, open } of worlds) {
    assert.ok(open.blood.n >= 3 && open.blood.n <= 7, `${open.blood.n}`);
    assert.equal(open.cold.n, 1);
    assert.equal(open.cold.hit.nights, 0);
    assert.ok(open.cold.hit.name && !H.DARK_IDS.includes(open.cold.hit.by));
    for (const id of H.DARK_IDS) assert.ok(open.made.some(m => m.id === H.darkSeat(id)) && open.powers.f[id]);
    assert.equal(H.darkStatus(state).cups, 0);
  }
});

test('five cups change the body, one a day, and the cold takes each back exactly', () => {
  let state = at('yonghyeol');
  settleGrowth(state); // What the first ability is worth comes before the cups
  const before = { ...state.stats };
  state = run(state, offer(state, 'drink'));
  assert.equal(H.cupsOf(state), 1);
  assert.equal(state.stats.SNS, before.SNS + 1);
  assert.equal(offer(state, 'drink'), undefined, 'not twice on one day');
  for (let i = 1; i < 5; i++) H.darkAfter(state, { cup: true }, 100 + i);
  assert.equal(H.cupsOf(state), 5);
  assert.equal(state.stats.INF, Math.max(1, before.INF - 2));
  assert.equal(H.darkWound(state, -20).hp, -18);
  assert.equal(H.darkHeal(state), H.DARK.HEAL);
  assert.ok(offer(state, 'dragon') && !offer(state, 'drink'));
  assert.ok(openDirective(world, state, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null).includes('용의 피'));
  for (let i = 0; i < 5; i++) H.darkAfter(state, { cooled: true }, 110);
  assert.deepEqual(state.stats, before);
  assert.equal(H.darkHeal(state), 0);
});

test('the blood calls from the second cup on, and is quiet once the head is beaten', () => {
  let state = at('yonghyeol', { cups: [{}, {}, {}, {}, {}], call: 0 });
  assert.equal(H.darkNight(state, foeOf).type, 'darkCall');
  const lost = structuredClone(state), hp = lost.hp;
  H.darkAfter(lost, { called: 'lost' }, dayOf(lost.story.open));
  assert.ok(lost.hp < hp && lost.story.bond === 58 && !H.darkNight(lost, foeOf));
  state = run(state, offer(state, 'dragon'));
  assert.equal(state.story.open.event.type, 'darkDragon');
  state = run(state, way(state, c => c.path === 'human'));
  assert.ok(state.story.open.blood.calm);
  assert.equal(H.darkNight(state, foeOf), null);
});

test('those who are paid come home as well, but never where the child is', () => {
  const state = at('cheonghan');
  const { open } = state.story;
  open.cold.hit = hitBy(state);
  open.spot = 'home';
  open.quiet = 0;
  O.refresh(state);
  const night = H.darkNight(state, foeOf);
  assert.equal(night.type, 'darkBlade');
  assert.ok(night.ways[0].win.includes('노바렌 그룹'));
  const after = run(state, { text: '창밖을 본다', tag: 'open', act: { type: 'free' }, roll: false, path: null, foe: null, duel: null });
  assert.equal(after.story.open.event?.type, 'darkBlade');
  open.scene.npcs = ['sujeong'];
  assert.equal(H.darkNight(state, foeOf), null);
  open.scene.npcs = [];
  open.spot = H.darkSeat('cheonghan');
  assert.equal(H.darkNight(state, foeOf), null, 'a guest there is a guest');
});

test('asking gives the name, and two nights end it', () => {
  const state = at('cheonghan');
  state.story.open.cold.hit = hitBy(state);
  const [ask, find] = T.NIGHT_WAYS;
  H.darkAfter(state, H.judgeDarkEvent({ type: 'darkBlade' }, { way: ask, success: true }).dark, 50);
  assert.equal(H.darkStatus(state).hit.by, '노바렌 그룹');
  const hp = state.hp;
  H.darkAfter(state, H.judgeDarkEvent({ type: 'darkBlade' }, { way: find, success: false }).dark, 53);
  assert.ok(state.hp < hp && state.story.open.cold.hit.won === 1);
  assert.ok(H.darkAfter(state, H.judgeDarkEvent({ type: 'darkBlade' }, { way: find, success: true }).dark, 56).texts.length);
  assert.equal(state.story.open.cold.hit, null);
  assert.ok(state.story.open.cold.next > 56 + H.DARK.HIT_GAP[0] - 1);
});

test('a name can be bought back or sent the other way', () => {
  const state = at('cheonghan');
  state.story.open.cold.hit = hitBy(state);
  assert.equal(offer(state, 'turn'), undefined, 'not before the name is known');
  assert.equal(run(state, offer(state, 'buy')).story.open.cold.hit, null);
  const known = at('cheonghan');
  known.story.open.cold.hit = hitBy(known, { known: true });
  O.refresh(known);
  const after = run(known, offer(known, 'turn'));
  assert.equal(after.story.open.cold.hit, null);
  assert.ok(after.factions.find(f => f.id === 'corp').rep <= H.DARK.TURNED);
});

test('red water can be shut, talked down, drunk or left', () => {
  for (const how of ['shut', 'talk', 'drink', 'leave']) {
    let state = at('cheonghan');
    state.story.open.blood.well = { i: 0, c: 'KR29', day: dayOf(state.story.open) };
    O.refresh(state);
    state = run(state, offer(state, 'well'));
    assert.equal(state.story.open.event.type, 'darkWell');
    const i = T.WELL_WAYS.findIndex(w => (how === 'leave' ? w.leaves : w.how === how));
    state = run(state, state.story.open.scene.choices.find(c => c.way === i));
    assert.equal(H.cupsOf(state), how === 'drink' ? 1 : 0);
    assert.equal(Boolean(state.story.open.blood.well), how === 'leave');
  }
});

test('the texts are whole and stay within what is allowed', () => {
  assert.ok(!/윤동주|백야행|M\.E\.C\.A|undefined|자살|혈통|87/.test(JSON.stringify(T)));
  for (const h of Object.values(T.DARK_HOUSES)) assert.ok(getCity(h.city));
  assert.equal(T.CUPS.length, H.DARK.CUPS);
  for (const w of [...T.CALL.ways, ...T.WELL_WAYS, ...T.DRAGON.ways, ...T.NIGHT_WAYS]) assert.ok(w.easy ? w.win : w.win.length > 50 && w.lose.length > 20 && w.dc && w.stat, w.text);
});

test('what an art is worth is told in the turn it is learned', () => {
  const state = at('yonghyeol');
  settleGrowth(state);
  state.skills.push({ id: 'new-art', name: '재의 칼', stat: 'PWR', kind: 'martial', kindName: '무공', rank: 'low', uses: 0 });
  const next = run(state, offer(state, 'drink'));
  assert.ok(next.log.some(e => (e.deltas || []).some(d => d.label === '재의 칼 · 무력 +1')));
  assert.ok(next.log.some(e => /── 무력 \d+ ──/.test(e.text || '')));
});
