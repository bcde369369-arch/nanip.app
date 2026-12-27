import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { openDirective } from '../js/core/openDirective.js';
import { SECTS, SECT_IDS, sectOf, sectStatus, settleSects } from '../js/core/hiddenSects.js';
import { RUMOR, RUMORS, rumorAt, rumorDay, rumorText, rumorsOf } from '../js/core/sectRumors.js';
import * as O from '../js/core/openWorld.js';

function game(seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  Object.assign(state.story.open, { spot: 'soup', piece: null, event: null, quiet: 9, hours: 60 });
  O.refresh(state);
  return state;
}
const turn = (state, meta) => {
  const world = adventureWorld(WORLDS[0], state);
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: null, outcome: generateOfflineOutcome(world, state, meta.text, meta, null), choiceMeta: meta }).state;
};
const told = s => { const world = adventureWorld(WORLDS[0], s); return openDirective(world, s, O.judgeOpen(world, s, '기다린다', O.plainChoice('기다린다', 'wait'), null), null); };
const wait = { act: { type: 'wait' }, text: '잠시 숨을 고르며 거리를 바라본다.', roll: false };

test('every sect has three rumours, none says a name, and the first has a picture', () => {
  for (const id of SECT_IDS) {
    assert.equal(RUMORS[id].length, 3);
    assert.ok(fs.existsSync(`assets/rumor/${id}.webp`));
    for (const [talk, scene] of RUMORS[id]) {
      assert.match(talk, /\{c\}/);
      assert.ok(scene.length > 150);
      for (const x of SECT_IDS) for (const word of [SECTS[x].name, SECTS[x].place]) assert.ok(!`${talk}${scene}`.includes(word), word);
      assert.doesNotMatch(`${talk}${scene}`, /수정이|윤대성|어린이|소녀|소년|자살|—/);
    }
  }
});

test('word goes round from the second day, never too much at once, and grows old', () => {
  const open = { seed: 0.37, hours: 0 };
  const seen = new Set();
  for (let day = 1; day <= 120; day++) {
    const lines = rumorDay(open, day, { here: 'KR0' });
    if (day < RUMOR.FROM) assert.equal(lines.length, 0);
    if (day === RUMOR.FROM) assert.equal(lines.length, 1);
    assert.ok(rumorsOf(open).length <= RUMOR.MOST);
    for (const r of rumorsOf(open)) { seen.add(r.sect); assert.notEqual(r.city, 'KR0'); assert.ok(r.until >= day); }
  }
  assert.equal(seen.size, SECT_IDS.length);
});

test('whoever goes there sees one sign at once, with the picture, and the name still takes three', () => {
  let state = game();
  const { open } = state.story;
  const city = O.cityOf(open).id;
  open.sects = { rumors: { list: [{ sect: 'magyo', n: 0, city, day: 2, until: 30 }], last: 30, heard: { magyo: 1 } } };
  assert.ok(told(state).includes(rumorText(rumorAt(open, city))));
  assert.ok(!told(state).includes('마교'));
  state = turn(state, wait);
  assert.equal(sectOf(state.story.open, 'magyo').signs, 1);
  assert.equal(rumorAt(state.story.open, city), null);
  assert.ok(state.log.some(l => l.type === 'narrator' && l.text.includes('복도 끝에 얼굴이 있다')));
  assert.match(state.log.find(l => l.type === 'picture').src, /rumor\/magyo/);
  assert.match(sectStatus(state).list[0].about, /엘리베이터/);
  assert.ok(!state.factions.some(f => f.id === 'magyo'));
  for (const n of [1, 2]) {
    state.story.open.sects.rumors.list = [{ sect: 'magyo', n, city, day: 2, until: 30 }];
    Object.assign(state.story.open, { event: null, quiet: 9, spot: 'soup' });
    state = turn(state, wait);
  }
  assert.ok(sectOf(state.story.open, 'magyo').known);
  assert.ok(state.factions.some(f => f.id === 'magyo'));
});

test('the rumour waits while something else is going on', () => {
  const state = game();
  const { open } = state.story;
  const city = O.cityOf(open).id;
  open.sects = { rumors: { list: [{ sect: 'yasu', n: 0, city, day: 2, until: 30 }], last: 30, heard: {} } };
  open.event = { type: 'creature' };
  const next = structuredClone(state);
  settleSects(state, next, { verdict: { kind: 'open', act: { type: 'wait' }, fx: {} }, city });
  assert.ok(rumorAt(next.story.open, city));
  next.story.open.event = null;
  assert.ok(settleSects(state, next, { verdict: { kind: 'open', act: { type: 'wait' }, fx: {} }, city }).picture);
  assert.equal(rumorAt(next.story.open, city), null);
});
