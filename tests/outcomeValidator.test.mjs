import test from 'node:test';
import assert from 'node:assert/strict';

import { WORLDS, getAllClasses } from '../js/worlds.js';
import { rollD20Check } from '../js/core/gameBrain.js';
import { getNpcsAtLocation } from '../js/core/characterBrain.js';
import { createCampaignState, generateOfflineOutcome, executeTurnCommit } from '../js/core/turnPipeline.js';
import { AI_OUTCOME_LIMITS, validateAIOutcome } from '../js/core/outcomeValidator.js';

const world = WORLDS.find(w => w.id === 'neo-kangho-rift');
const cls = getAllClasses()[0];
const ACTION = '주변을 조사한다';
const newState = () => createCampaignState(world, '테스터', cls, cls.stats);
const rollWith = rng => rollD20Check(newState().stats, 'SNS', 13, () => rng);
const SUCCESS = rollWith(0.9);
const FAIL = rollWith(0.1);

const aiTurn = (state, over = {}) => ({
  narrative: 'AI가 쓴 장면',
  hpDelta: -5, mpDelta: -3, xpGain: 30, goldDelta: 25, divergenceDelta: 7,
  npcTrustDelta: [{ id: getNpcsAtLocation(state.npcs, state.locationId)[0].id, delta: 6 }],
  newItem: '낡은 지도', omen: '다음 예고',
  choices: [{ text: '돌파한다', hint: '무력(PWR) DC 14', stat: 'PWR', dc: 14 }],
  isEnding: false, endingTitle: '',
  ...over
});
const validate = (over, { state = newState(), roll = SUCCESS, meta = null } = {}) =>
  validateAIOutcome(world, state, ACTION, meta, roll, aiTurn(state, over));

test('Valid AI turn passes through unchanged', () => {
  const state = newState();
  const raw = aiTurn(state);
  assert.deepEqual(validateAIOutcome(world, state, ACTION, null, SUCCESS, raw), raw);
});

test('AI numbers outside the rules are replaced by the engine value', () => {
  const engine = generateOfflineOutcome(world, newState(), ACTION, null, SUCCESS);
  for (const [field, [min, max]] of Object.entries(AI_OUTCOME_LIMITS)) {
    assert.equal(validate({ [field]: min })[field], min);
    assert.equal(validate({ [field]: max })[field], max);
    for (const bad of [min - 1, max + 1, 1e9, String(max), 'abc', null, undefined, NaN, Infinity, min + 0.5, [], {}]) {
      assert.equal(validate({ [field]: bad })[field], engine[field], `${field}=${String(bad)}`);
    }
  }
});

test('Engine fallback stays inside AI limits even when a combat reward is larger', () => {
  const crit = rollWith(0.999);
  const meta = { tag: 'fight', stat: 'PWR', dc: 14 };
  assert.equal(generateOfflineOutcome(world, newState(), ACTION, meta, crit).goldDelta, 75);
  assert.equal(validate({ goldDelta: 51 }, { roll: crit, meta }).goldDelta, 50);
});

test('Committed gold is correct for the 51-gold, string and duplicate-turn cases', () => {
  const state = newState();
  for (const goldDelta of [51, '30', 'abc', undefined]) {
    const outcome = validateAIOutcome(world, state, ACTION, null, SUCCESS, aiTurn(state, { goldDelta }));
    const args = { turnId: 'ai-1', actionText: ACTION, roll: SUCCESS, outcome };
    const first = executeTurnCommit(state, world, args);
    assert.equal(first.state.gold, state.gold + 20);
    const again = executeTurnCommit(first.state, world, args);
    assert.equal(again.duplicate, true);
    assert.equal(again.state.gold, first.state.gold);
  }
});

test('Trust changes only apply once to living NPCs at the scene, within limits', () => {
  const state = newState();
  const local = getNpcsAtLocation(state.npcs, state.locationId);
  const remote = state.npcs.find(n => n.locationId !== state.locationId);
  const id = local[0].id;
  const trust = npcTrustDelta => validate({ npcTrustDelta }, { state }).npcTrustDelta;
  assert.deepEqual(trust([{ id, delta: 15 }, { id, delta: 15 }]), [{ id, delta: 15 }]);
  assert.deepEqual(trust([null, { id, delta: 16 }, { id, delta: '5' }, { id: 'ghost', delta: 5 }, { id: remote.id, delta: 5 }]), []);
  assert.equal(trust('많이').find(c => c.id === id).delta, 7);
  local[0].isAlive = false;
  assert.deepEqual(trust([{ id, delta: 5 }]), []);
});

test('Items must be short names, and consumables need a successful roll', () => {
  assert.equal(validate({ newItem: ' 금창약 ' }).newItem, '금창약');
  assert.equal(validate({ newItem: '금창약' }, { roll: FAIL }).newItem, '');
  assert.equal(validate({ newItem: '찢어진 편지' }, { roll: FAIL }).newItem, '찢어진 편지');
  for (const bad of ['', '없음', 'None', '가'.repeat(31), '검\n방패', 5, ['금창약'], { name: '검' }, null]) {
    assert.equal(validate({ newItem: bad }).newItem, '');
  }
});

test('Choices cannot smuggle in bonuses, free wins or ending tags', () => {
  const [choice, second] = validate({
    choices: [
      { text: '이긴다', stat: 'PWR', dc: 1, hint: '무력(PWR) DC 1', skillBonus: 100, mpCost: -50, tag: 'true_end' },
      { text: '생각한다', stat: 'LUCK', dc: 12 },
      null, { text: 7 }
    ]
  }).choices;
  assert.deepEqual(choice, { text: '이긴다', hint: '무력(PWR) DC 13', stat: 'PWR', dc: 13 });
  assert.deepEqual(second, { text: '생각한다', hint: '' });
  for (const choices of [undefined, [], '없음', [{}]]) assert.ok(validate({ choices }).choices.length > 0);
});

test('Only a real boolean ends the story, and a normal turn always has choices', () => {
  assert.equal(validate({ isEnding: 'false' }).isEnding, false);
  const ended = validate({ isEnding: true, endingTitle: '새벽' });
  assert.deepEqual([ended.isEnding, ended.endingTitle, ended.choices], [true, '새벽', []]);

  const short = WORLDS.find(w => w.id !== world.id);
  const state = createCampaignState(short, '테스터', cls, cls.stats);
  state.turn = 20; // The offline engine would end this world here and return no choices
  const out = validateAIOutcome(short, state, ACTION, null, SUCCESS, { narrative: '계속된다' });
  assert.equal(out.isEnding, false);
  assert.ok(out.choices.length > 0);
});

test('A skill costs the MP shown on its button whatever the AI says', () => {
  assert.equal(validate({ mpDelta: 10 }, { meta: { stat: 'PWR', dc: 14, tag: 'fight', skillId: 'x', mpCost: 16 } }).mpDelta, -16);
});

test('Unusable AI replies return null so the caller falls back to the offline engine', () => {
  for (const raw of [null, undefined, {}, [], 'text', { narrative: '  ' }, { narrative: 5 }]) {
    assert.equal(validateAIOutcome(world, newState(), ACTION, null, SUCCESS, raw), null);
  }
});

test('The commit itself refuses non-integer numbers and keeps offline rewards intact', () => {
  const state = newState();
  const offline = generateOfflineOutcome(world, state, ACTION, null, SUCCESS);
  const commit = outcome => executeTurnCommit(state, world, { turnId: 'c', actionText: ACTION, roll: SUCCESS, outcome }).state;
  assert.equal(commit(offline).gold, state.gold + 20);
  const id = getNpcsAtLocation(state.npcs, state.locationId)[0].id;
  const bad = commit({ ...offline, goldDelta: '30', xpGain: 'abc', hpDelta: NaN, npcTrustDelta: [null, { id, delta: '5' }] });
  assert.deepEqual([bad.gold, bad.xp, bad.hp], [state.gold, state.xp, state.hp]);
  assert.equal(bad.npcs.find(n => n.id === id).trust, state.npcs.find(n => n.id === id).trust);
});
