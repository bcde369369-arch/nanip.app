import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { GUIDE, guided } from '../js/core/demonGuide.js';
import { DEMONS, DEMON_IDS } from '../js/core/demons.js';
import { DEMON_TALES } from '../js/core/demonTales.js';
import { DEEP, BONES_SOUL } from '../js/core/deepStory.js';
import { deepRooms, judgeRoom } from '../js/core/tomb.js';
import { planScene } from '../js/core/writingEngine.js';
import { createCampaignState, settleGift } from '../js/core/turnPipeline.js';
import { drink, stirLate } from '../js/core/soulBinding.js';

const OLD = /노인|『|클클/;
const roomsOf = id => deepRooms({ name: DEMONS[id].name, kind: DEMONS[id].kind, demon: id });

test('the demon that was chosen leads the way and the old man is gone from every room', () => {
  for (const id of DEMON_IDS) {
    const rooms = roomsOf(id);
    assert.ok(!OLD.test(JSON.stringify(rooms)), `${id}: ${JSON.stringify(rooms).match(OLD)}`);
    assert.ok(!OLD.test(JSON.stringify([DEMONS[id].comes, DEMONS[id].mind, DEMONS[id].rooms, DEMON_TALES[id]]).replaceAll('그 노인은 알았을까', '')), id);
    for (const [key, line] of Object.entries(GUIDE[id])) if (!['gulp', 'stir', 'sky', 'talk'].includes(key)) assert.ok(JSON.stringify(rooms).includes(JSON.stringify(line).slice(1, -1)), `${id} ${key}`);
    for (const room of Object.values(rooms)) for (const way of [null, ...room.ways]) for (const success of [true, false]) {
      const event = { room: Object.keys(rooms).find(k => rooms[k] === room), guide: id, tried: [], foe: { stats: {} } };
      assert.ok(!OLD.test(JSON.stringify(judgeRoom(event, { way, path: way?.path || 'human', success, words: '걷는다.' }))), `${id} ${event.room}`);
    }
  }
});
test('buttons and odds stay the same whoever leads', () => {
  const plain = JSON.stringify(Object.entries(deepRooms({ name: 'x', kind: 'body' })).map(([k, r]) => [k, r.hint, r.ways.map(w => [w.stat, w.dc, w.easy])]));
  for (const id of DEMON_IDS) assert.equal(JSON.stringify(Object.entries(roomsOf(id)).map(([k, r]) => [k, r.hint, r.ways.map(w => [w.stat, w.dc, w.easy])])), plain);
});
test('a save from before the four bottles keeps the old man', () => {
  assert.ok(OLD.test(deepRooms({ name: '무명', kind: 'body' }).trap.text));
  assert.ok(OLD.test(judgeRoom({ room: 'bones', foe: { stats: {} } }, { way: DEEP.bones.ways[0], path: 'demon', success: true, words: '' }).fallen.gulp));
  assert.equal(guided('gramorr', 'bones', BONES_SOUL.gulp).includes('노인'), false);
});
test('the AI is not told of a voice in the head, and what stirs late is met by the servant or by nobody', () => {
  let a = 7; const rng = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const world = newOpenGame(WORLDS[0], rng, { isDeep: true, demon: 'velkasion' });
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'velkasion', rng), world);
  assert.equal(adventureWorld(WORLDS[0], state).story.voiceName, '벨카시온');
  assert.equal(state.story.open.event.guide, 'velkasion');
  const late = structuredClone(state);
  Object.assign(late, { level: 90 }); late.story.open.piece = null; late.story.open.event = null; late.story.souls.now = null; late.skills = [];
  const alone = structuredClone(late); alone.story.souls.servants = [];
  assert.match(stirLate(late).text, /벨카시온/);
  const told = stirLate(alone).text;
  assert.ok(told.includes('당신의 것이다') && !OLD.test(told));
  for (let turn = 0; turn < 60; turn++) {
    const { opening } = planScene({ open: { seed: 5 }, turn, kinds: ['walk'], where: 'below', numbers: null, turnsTold: turn, guide: '벨카시온' });
    assert.ok(!opening?.say.includes('음성'));
  }
});
