import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { requestAITurn } from '../js/ai.js';
import { DARKNESS, HOUSE_STYLE, darkCheck, darknessDirective, darknessOf, isBrief, lighter, readDarkness } from '../js/core/houseStyle.js';
import { SCENE_KINDS, craftPrompt } from '../js/core/styleEngine.js';
import { isChildHere, sceneKinds } from '../js/core/openDirective.js';
import { DAUGHTER } from '../js/core/openWorld.js';
import { trialScene } from '../js/core/styleTrial.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const act = (type, extra = {}) => ({ act: { type, ...extra }, fx: {} });

/** Runs one turn against a gateway of our own and returns what was sent to it. */
async function send(kind, options, answers) {
  const { world, state, text, meta, roll } = trialScene(WORLDS[0], kind, rngOf(11));
  options.change?.(state);
  const sent = [];
  const kept = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    if (!String(url).startsWith('/')) throw new Error('no backup here');
    sent.push(JSON.parse(o.body));
    return answers[Math.min(sent.length, answers.length) - 1]();
  };
  try { return { sent, result: await requestAITurn(world, state, text, { mode: 'server' }, roll, { choiceMeta: meta, ...options }) }; } finally { globalThis.fetch = kept; }
}
const told = () => Response.json({ text: JSON.stringify({ narrative: '당신은 걷는다.' }) });
const refused = () => Response.json({ error: 'Gemini 오류: gemini-2.5-flash empty (SAFETY)' }, { status: 500 });

test('the house style has every kind of scene, and horror of its own', () => {
  for (const id of [...SCENE_KINDS.map(k => k.id), 'horror']) {
    const s = HOUSE_STYLE.scenes[id];
    assert.ok(s.how.length >= 4, id);
    if (id !== 'hook') assert.ok(s.sample.length >= 500 && s.numbers, id);
    assert.ok(craftPrompt({ craft: HOUSE_STYLE }, '', { kinds: [id], samples: 1 }).includes(s.how[0]));
  }
  assert.match(craftPrompt({ craft: HOUSE_STYLE }, '', { kinds: ['horror'] }), /<공포 장면>/);
  const all = JSON.stringify(HOUSE_STYLE.scenes);
  assert.doesNotMatch(all, /윤대성|수정이|자살|강간|식인/);
});

test('the strongest is only for adults, and only for what is great or terrible', () => {
  assert.equal(readDarkness('grim'), 'dark'); assert.equal(readDarkness('grim', true), 'grim');
  assert.equal(readDarkness(null), 'dark'); assert.equal(readDarkness('constructor', true), 'dark'); assert.equal(readDarkness('soft'), 'soft');
  assert.equal(darknessOf('grim', { kinds: ['battle', 'hook'], foe: 'chase' }), 'dark');
  assert.equal(darknessOf('grim', { kinds: ['battle', 'horror'], foe: 'creature' }), 'grim');
  assert.equal(darknessOf('grim', { kinds: ['horror', 'battle'] }), 'grim');
  assert.equal(darknessOf('soft', { kinds: ['battle'], foe: 'boss' }), 'soft');
  for (const level of Object.keys(DARKNESS)) assert.equal(darknessOf(level, { kinds: ['horror'], foe: 'creature', isChildHere: true }), 'soft');
  assert.deepEqual(['grim', 'dark', 'soft'].map(lighter), ['dark', 'soft', null]);
  assert.ok(isBrief(['battle'], 'chase')); assert.ok(!isBrief(['battle'], 'creature')); assert.ok(!isBrief(['mood']));
});

test('what is never written is said at every level', () => {
  for (const level of Object.keys(DARKNESS)) for (const isChildHere of [false, true]) {
    const said = darknessDirective(level, { isChildHere });
    assert.match(said, /괴로워하는 아이, 성적인 폭력, 스스로 목숨을 끊/);
    assert.match(said, /아이 물건을 무서운 소품으로 쓰지 않는다/);
    assert.equal(/따뜻하게 쓴다/.test(said), isChildHere);
  }
  assert.match(darkCheck('dark', ['battle'], true), /부서지는 것은 상대의 몸/);
  assert.match(darkCheck('dark', ['battle'], false), /부서지는 것은 당신의 몸/);
  assert.doesNotMatch(darkCheck('soft', ['horror']), /핏자국/);
});

test('gates, sieges and nights are horror; beside the child nothing is', () => {
  const { state } = trialScene(WORLDS[0], 'mood', rngOf(11));
  const { open } = state.story;
  assert.deepEqual(sceneKinds(state, act('gate')), ['horror', 'battle']);
  assert.equal(sceneKinds(state, act('search'))[1], 'horror', 'a beast is about in this city');
  open.found = true; open.scene.npcs = [...open.scene.npcs, DAUGHTER];
  assert.ok(isChildHere(state));
  open.event = { type: 'creature', foe: {} };
  for (const type of ['gate', 'search', 'event', 'travel', 'rest', 'fight', 'talk']) assert.ok(!sceneKinds(state, act(type)).includes('horror'), type);
});

test('the house style speaks unless another was sent out, and the darkness is told either way', async () => {
  const { sent: [house] } = await send('battle', {}, [told]);
  assert.ok(house.systemPrompt.includes(HOUSE_STYLE.scenes.battle.how[0]));
  assert.match(house.systemPrompt, /어둠의 세기: 어두움/); assert.match(house.userPrompt, /부서지는 것은 상대의 몸/);
  const own = { numbers: null, scenes: { battle: { how: ['다른 규칙 하나를 지킨다', '둘을 지킨다', '셋을 지킨다'], pace: '', senses: '', avoid: [], sample: '', numbers: null } } };
  const { sent: [other] } = await send('battle', { style: own, darkness: 'grim' }, [told]);
  assert.match(other.systemPrompt, /다른 규칙 하나/); assert.match(other.systemPrompt, /어둠의 세기: 처절함/);
  assert.ok(!other.systemPrompt.includes(HOUSE_STYLE.scenes.battle.how[0])); assert.doesNotMatch(other.userPrompt, /꼭 있어야 할 것/);
  const { sent: [mood] } = await send('mood', { style: own }, [told]);
  assert.ok(mood.systemPrompt.includes(HOUSE_STYLE.scenes.mood.how[0]), 'a style without this kind of scene leaves it to the house');
});

test('a scene the AI will not tell is told once more, a step lighter', async () => {
  const { sent, result } = await send('battle', { darkness: 'grim' }, [refused, told]);
  assert.equal(result.narrative, '당신은 걷는다.'); assert.equal(sent.length, 2);
  assert.match(sent[0].systemPrompt, /세기: 처절함/); assert.match(sent[1].systemPrompt, /세기: 어두움/);
  await assert.rejects(send('battle', { darkness: 'soft' }, [refused, told]), /SAFETY/);
  await assert.rejects(send('battle', { darkness: 'grim' }, [() => Response.json({ error: 'HTTP 402' }, { status: 500 }), told]), /요금/);
});
