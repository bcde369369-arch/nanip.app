import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/core/strongHouses.js';
import * as T from '../js/core/strongStory.js';
import { getCity } from '../js/core/earthAtlas.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { executeTurnCommit, generateOfflineOutcome } from '../js/core/turnPipeline.js';
import { openDirective } from '../js/core/openDirective.js';
import { adventureWorld } from '../js/core/adventure.js';
import { WORLDS } from '../js/worlds.js';
import * as O from '../js/core/openWorld.js';

const worlds = [1, 2, 3].map(number => watchTrial({ number, days: 45 }));
const world = adventureWorld(WORLDS.find(w => w.id === 'seven-souls'), worlds[0].state);
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1;
let turn = 0;
function at(id, more = {}, hill = {}) {
  const state = structuredClone(worlds[0].state);
  const { open } = state.story;
  Object.assign(open, { event: null, piece: null, quiet: 9, finale: null });
  open.war.cities = {};
  open.clans.hunt = null;
  Object.assign(open.streets, { met: 1, held: { rail: 'them', lake: 'them' }, taken: {}, raid: null, nextRaid: 0, next: 9999, mode: 'free', lord: 0, bowed: 0, rest: {}, ...more });
  Object.assign(open.peak, { met: 1, inside: 0, layers: 0, left: '', ...hill });
  for (const f of state.factions) if (H.STRONG_IDS.includes(f.id)) f.rep = 0;
  open.spot = H.strongSeat(id);
  state.story.bond = 60;
  state.gold = 3000;
  O.refresh(state);
  return state;
}
const spotIn = state => O.spotOf(state.story.open, state.story.open.spot);
const offer = (state, how) => H.strongChoices(state, spotIn(state)).find(c => c.act.how === how);
const run = (state, c, outcome = 'success') => {
  assert.ok(c, 'there is such a choice');
  const roll = c.roll ? { outcome, total: outcome === 'success' ? 25 : 3, dc: 12, d20: outcome === 'success' ? 18 : 3, stat: c.stat, modifier: 0 } : null;
  return executeTurnCommit(state, world, { turnId: `st-${turn++}`, actionText: c.text, roll, outcome: generateOfflineOutcome(world, state, c.text, c, roll), choiceMeta: c }).state;
};
const way = (state, test) => state.story.open.scene.choices.find(c => c.act.type === 'event' && test(c));

test('left alone, the seven streets fall one by one and the war of the powers does not count either house', () => {
  for (const { state, open } of worlds) {
    const s = H.strongStatus(state);
    assert.ok(s.theirs >= 5 && s.mine === 0, `${s.theirs}`);
    for (const id of H.STRONG_IDS) assert.ok(open.made.some(m => m.id === H.strongSeat(id)) && !open.powers.f[id]);
  }
});

test('a chair is won, pays or befriends, is fought for again, and is lost to whoever does not come', () => {
  let state = run(at('pacheon'), offer(at('pacheon'), 'turf'));
  const { turf, type } = state.story.open.event;
  assert.equal(type, 'strongTurf');
  state = run(state, way(state, c => c.path === 'human'));
  assert.equal(state.story.open.streets.held[turf], 'you');
  assert.equal(state.story.open.event, null);
  const day = dayOf(state.story.open);
  assert.equal(H.strongHelp(state, { stat: 'INF' }).by, H.STRONG.HOME);
  state.story.open.streets.mode = 'tax';
  assert.equal(H.strongHelp(state, { stat: 'INF' }), null);
  const { gold } = state;
  const coming = state.story.open.streets.nextRaid;
  H.strongDay(state, coming);
  assert.ok(coming > day && state.gold === gold + H.STRONG.TAX);
  assert.equal(state.story.open.streets.raid.id, turf);
  const kept = structuredClone(state);
  H.strongAfter(kept, { won: turf }, coming + 1);
  assert.equal(kept.story.open.streets.raid, null);
  assert.ok(H.strongDay(state, coming + H.STRONG.WAIT).news[0].t.includes('사흘이 지났다'));
  assert.equal(state.story.open.streets.held[turf], 'them');
});

test('the street that was pressed is the one that is reached, whatever the turn', () => {
  const state = at('pacheon');
  for (const id of ['rail', 'lake']) for (const n of [1, 2, 3]) { state.turn = n; assert.equal(H.judgeStrong(state, { type: 'strong', how: 'turf', id }, spotIn(state), (who, faction) => ({ ...who, faction })).fx.event?.turf, id); }
  assert.equal(H.judgeStrong(state, { type: 'strong', how: 'turf', id: 'cable' }, spotIn(state), x => x).fx.event, undefined);
});

test('with five streets the head can be faced; the stone chair can be won, kept and lost', () => {
  const held = Object.fromEntries(T.TURFS.map((t, i) => [t.id, i < 5 ? 'you' : 'them']));
  let state = at('pacheon', { held, nextRaid: 9999 });
  state = run(state, offer(state, 'boss'));
  state = run(state, way(state, c => c.path === 'human'));
  const { streets } = state.story.open;
  assert.ok(streets.lord && H.strongStatus(state).mine === 7);
  assert.equal(H.strongHelp(state, { stat: 'PWR' }).by, H.STRONG.BOW);
  const later = streets.lord + H.STRONG.AGAIN;
  H.strongDay(state, later);
  assert.equal(streets.raid.id, 'boss');
  H.strongDay(state, later + H.STRONG.WAIT);
  assert.equal(streets.lord, 0);
  assert.equal(H.strongStatus(state).mine, 7 - H.STRONG.LOST);
  assert.equal(offer(at('pacheon'), 'boss'), undefined);
});

test('kneeling gives strength for tribute, and can be taken back', () => {
  let state = at('pacheon', { held: { rail: 'you', lake: 'them' } });
  state = run(state, offer(state, 'bow'));
  const { streets } = state.story.open;
  assert.equal(H.strongStatus(state).mine, 0);
  const { gold } = state;
  H.strongDay(state, streets.due);
  assert.equal(state.gold, gold - H.STRONG.TRIBUTE);
  state = run(state, offer(state, 'stand'));
  assert.equal(state.story.open.streets.bowed, 0);
});

test('the iron door shuts: no road leads out, by choice or by words', () => {
  let state = run(at('cheonsan'), offer(at('cheonsan'), 'enter'));
  const { open } = state.story;
  assert.ok(H.isShutIn(open));
  assert.ok(open.scene.choices.length >= 3 && open.scene.choices.every(c => ['forge', 'strong', 'rest'].includes(c.act.type)));
  const spot = open.spot;
  const meta = O.openAction ? O.openAction(state, '기차를 타고 부산으로 간다') : { act: { type: 'travel', city: 'KR1' }, tag: 'open', roll: false, path: null };
  state = run(state, { ...meta, text: '기차를 타고 부산으로 간다' });
  assert.equal(state.story.open.spot, spot);
  assert.ok(H.isShutIn(state.story.open));
  assert.ok(openDirective(world, state, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null).includes('쇠문 안에'));
  assert.ok(openDirective(world, state, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null).includes(T.STRONG_HOUSES.cheonsan.inside));
  const bond = state.story.bond;
  H.strongDay(state, dayOf(open) + 1);
  assert.equal(state.story.bond, bond - 1);
});

test('five layers make the body harder and open the door by themselves', () => {
  let state = at('cheonsan', {}, { inside: 1 });
  const life = state.maxHp;
  for (let i = 0; i < H.STRONG.LAYERS; i++) {
    const hours = state.story.open.hours;
    state = run(state, offer(state, 'forge'));
    assert.ok(state.story.open.hours >= hours + H.STRONG.HOURS, 'it takes the day');
    assert.equal(state.story.open.event.title, T.FORGES[i].title);
    state = run(state, state.story.open.scene.choices[0]);
    state.story.open.event = null;
    O.refresh(state);
  }
  assert.equal(state.story.open.peak.layers, 5);
  assert.ok(state.maxHp >= life + 5 * H.STRONG.LIFE);
  assert.deepEqual(H.strongWound(state, -20), { hp: -15, label: '단련 5겹: 상처가 5 얕다' });
  assert.equal(H.strongWound(state, 8).hp, 8);
  state = run(state, offer(state, 'leave'));
  assert.ok(!H.isShutIn(state.story.open));
  assert.equal(offer(state, 'enter'), undefined, 'nothing more to learn');
});

test('one can also break out or slip away, and a failed try keeps one in', () => {
  for (const [how, left] of [['gate', 'gate'], ['flee', 'fled']]) {
    let state = at('cheonsan', {}, { inside: 1, layers: 3 });
    state = run(state, offer(state, how));
    const failed = run(structuredClone(state), way(state, c => c.roll), 'fail');
    assert.ok(H.isShutIn(failed.story.open));
    state = run(state, way(state, c => c.roll));
    assert.equal(state.story.open.peak.left, left);
    assert.ok(!H.isShutIn(state.story.open));
  }
});

test('the texts are whole and stay within what is allowed', () => {
  assert.ok(!/윤동주|백야행|M\.E\.C\.A|undefined|자살|남궁/.test(JSON.stringify(T)));
  for (const h of Object.values(T.STRONG_HOUSES)) assert.ok(getCity(h.city));
  assert.equal(T.TURFS.length, 7);
  assert.equal(T.FORGES.length, H.STRONG.LAYERS);
  for (const x of [...T.TURFS, ...T.FORGES, T.BOSS, T.GATE, T.FLEE]) for (const w of x.ways) assert.ok(w.easy ? w.win : w.win.length > 50 && w.lose.length > 20 && w.dc && w.stat, w.text);
});
