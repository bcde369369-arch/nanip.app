import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as O from '../js/core/openWorld.js';
import { DEMONS, DEMON_IDS } from '../js/core/demons.js';
import { GUIDE } from '../js/core/demonGuide.js';
import { hintNow, isAside, outsideFor } from '../js/core/tomb.js';
import { withPreload } from '../tools/preload.mjs';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
function start(demon) {
  let a = 7; const rng = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const world = newOpenGame(WORLDS[0], rng, { isDeep: true, demon });
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), demon, rng), world);
}
function turn(state, text, meta) {
  const world = adventureWorld(WORLDS[0], state);
  const read = O.readAct(state, text, meta);
  const roll = read.roll === false ? null : WIN;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, read, roll), choiceMeta: read }).state;
}

test('talking to the servant leaves the room as it is and costs no try', () => {
  for (const id of DEMON_IDS) {
    let state = start(id);
    const before = structuredClone(state.story.open.event);
    for (const words of [`${DEMONS[id].name}에게 노인은 어디로 갔느냐고 묻는다`, '여기가 어디지?', '주변을 살핀다']) {
      const { mp, hp } = state;
      state = turn(state, words);
      assert.equal(state.story.open.piece, 0);
      assert.deepEqual([state.hp, state.mp], [hp, mp]);
      assert.ok(state.log.some(e => e.type === 'narrator' && GUIDE[id].talk.some(t => e.text.includes(t))));
    }
    assert.deepEqual(state.story.open.event, before);
    assert.equal(state.choices.length, before.ways.length);
    assert.equal(turn(state, '벽을 짚고 오른쪽으로 달린다').story.open.piece, 1); // Doing something still goes on
  }
});
test('orders and words meant for somebody else are tries', () => {
  const nail = { room: 'nail', foe: {} };
  assert.equal(isAside(nail, '저 남자에게 누구냐고 묻는다', '벨카시온'), false);
  assert.equal(isAside(nail, '벨카시온에게 저 남자가 누구냐고 묻는다', '벨카시온'), true);
  assert.equal(isAside(nail, '벨카시온에게 저 남자를 베어 버리라고 말한다', '벨카시온'), false);
  assert.equal(isAside({ room: 'monk' }, '나가는 길이 어디입니까?', '벨카시온'), false);
  assert.equal(isAside({ type: 'boss' }, '벨카시온에게 묻는다', '벨카시온'), false);
});
test('nothing is taken from the gauges under the ground without a word, and it is above', () => {
  let state = start('nervia');
  for (let i = 0; i < 40 && state.story.open.piece !== null; i++) {
    const before = [state.story.bond, state.story.stability];
    const choice = state.choices[i % state.choices.length];
    const next = turn(state, choice.text, choice.meta || choice);
    if (next.story.open.piece !== null) assert.ok(next.story.bond >= before[0] && next.story.stability >= before[1], choice.text);
    state = next;
  }
  assert.equal(state.story.open.piece, null);
  const seen = state.log.filter(e => e.type === 'narrator').map(e => e.text).join('\n');
  assert.ok(seen.includes(GUIDE.nervia.sky));
});
test('each demon says something of its own under the sky, and older games stay as they were', () => {
  for (const id of DEMON_IDS) assert.ok(outsideFor('human', true, id).includes(GUIDE[id].sky));
  assert.ok(!DEMON_IDS.some(id => outsideFor('human', true).includes(GUIDE[id].sky)));
});
test('the price is only spoken of when there is one', () => {
  const state = start('gramorr');
  state.story.pending = { roll: WIN };
  assert.equal(hintNow(state), '');
  assert.match(hintNow(state, true), /내주면/);
});
test('index.html names every module at its present version (node tools/preload.mjs)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(withPreload(html), html);
});
