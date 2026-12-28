import test from 'node:test';
import assert from 'node:assert/strict';
import { DETAILS, KINDS, MOODS, PHASES, fightInWords, hurtField, keepFight, planFight, readHurt, soundsOf, voiceInFight, woundsInWords, woundsNow } from '../js/core/fightFlow.js';
import { darkCheck } from '../js/core/houseStyle.js';
import { planFlow } from '../js/core/sceneFlow.js';
import { dropOrders } from '../js/core/writingEngine.js';
import { WORLDS } from '../js/worlds.js';
import { newOpenGame } from '../js/core/adventure.js';
import { createCampaignState } from '../js/core/turnPipeline.js';
import { foeToTell } from '../js/core/openDirective.js';

const BEAST = { id: 'e-1', name: '종이 이빨', goal: '배를 채운다', kind: 'beast', isLasting: false };
const MAN = { id: 'dokyeom', name: '최도겸', goal: '보고서를 지킨다', kind: 'person', isLasting: true };
const at = (given = {}) => ({ seed: 9, spot: 'inn', piece: null, ...given });

test('each exchange of one fight does something else, and a new foe starts anew', () => {
  let open = at();
  const phases = [1, 2, 3, 4].map(turn => {
    const plan = planFight({ open, turn, foe: BEAST, isWon: false, isOver: turn === 4 });
    open = { ...open, ...keepFight(open, turn, plan, { text: '당신은 선다.' }) };
    return plan.phase;
  });
  assert.deepEqual(phases, ['read', 'turn', 'cost', 'end']);
  assert.equal(planFight({ open, turn: 5, foe: MAN, isOver: true }).phase, 'swift');
  assert.equal(planFight({ open, turn: 9, foe: BEAST }).round, 1, 'long after, it is another fight');
  assert.equal(planFight({ open, turn: 5, foe: null }), null);
});

test('no two exchanges in a row are told with the same means', () => {
  let open = at();
  for (let turn = 1; turn < 40; turn += 1) {
    const plan = planFight({ open, turn, foe: BEAST });
    const ids = plan.details.map(d => d.id);
    assert.equal(new Set(ids).size, 2); assert.ok(!(ids.includes('sound') && ids.includes('hush')));
    assert.ok(!ids.some(id => (open.fight?.details || []).includes(id)), `${turn}`);
    open = { ...open, ...keepFight(open, turn, plan) };
  }
  assert.ok(DETAILS.length >= 6);
});

test('the dice decide who falls and whose body is hurt, whatever the AI says', () => {
  const lost = planFight({ open: at(), turn: 1, foe: BEAST, isWon: false, isOver: true });
  assert.match(fightInWords(lost), /지는 쪽은 당신이다[\s\S]*그 자리에 서 있다/); assert.match(hurtField(lost), /당신의 몸/);
  assert.equal(keepFight(at(), 1, lost, { hurt: '왼쪽 무릎이 꺾여 뛰지 못한다' }).wounds[0].who, 'you');
  const won = planFight({ open: at(), turn: 1, foe: MAN, isOver: true });
  assert.match(fightInWords(won), /이기는 쪽은 당신/); assert.equal(keepFight(at(), 1, won, { hurt: '오른팔이 부러져 들지 못한다' }).wounds[0].who, 'dokyeom');
  // Who drove it off with a lamp broke nobody's bones
  const sly = planFight({ open: at(), turn: 1, foe: BEAST, isOver: true, hits: false });
  assert.equal(hurtField(sly), ''); assert.deepEqual(keepFight(at(), 1, sly, { hurt: '왼쪽 무릎이 꺾였다' }).wounds, []);
  assert.doesNotMatch(darkCheck('dark', ['battle'], true, false, { hasWound: false }), /부서지는/); assert.match(darkCheck('dark', ['battle'], true, false, { hasWound: true }), /부서지는 것은 상대의 몸/);
  assert.deepEqual(keepFight(at(), 1, planFight({ open: at(), turn: 1, foe: BEAST, isOver: true }), { hurt: '왼쪽 날개가 꺾였다' }).wounds, [], 'a beast that is gone leaves no wound');
});

test('a wound stays for a while, is told only of who is here, and is not doubled', () => {
  let open = { ...at(), wounds: [{ who: 'you', text: '왼쪽 무릎이 꺾여 뛰지 못한다', turn: 1 }, { who: 'dokyeom', text: '오른팔이 부러졌다', turn: 2 }] };
  assert.equal(woundsNow(open, 3, []).length, 1); assert.equal(woundsNow(open, 3, [MAN]).length, 2); assert.equal(woundsNow(open, 30, [MAN]).length, 0);
  assert.match(woundsInWords(open, 3, [MAN]), /당신: 왼쪽 무릎[\s\S]*최도겸: 오른팔/);
  assert.equal(keepFight(open, 30, null).wounds.length, 0);
  open = { ...open, ...keepFight(open, 4, planFight({ open, turn: 4, foe: BEAST, isWon: false }), { hurt: '오른쪽 무릎이 찢어져 절뚝인다' }) };
  assert.equal(open.wounds.filter(w => w.who === 'you').length, 1);
  assert.equal(dropOrders('당신은 멈춘다. 왼쪽 무릎이 꺾여 뛰지를 못한다. 문이 닫힌다.', [{ say: '왼쪽 무릎이 꺾여 뛰지 못한다' }]), '당신은 멈춘다. 문이 닫힌다.');
});

test('nothing that kills, maims, or concerns the child is written down as a wound', () => {
  for (const bad of ['', null, '없음', '수정이의 손목이 꺾였다', '목이 잘려 죽었다', '왼팔이 잘려 나갔다', '마음이 아프다', '무릎'.repeat(40)]) assert.equal(readHurt(bad), null, String(bad));
  assert.equal(readHurt(' “왼쪽 손목”이 꺾여  주먹을 못 쥔다. '), '왼쪽 손목이 꺾여 주먹을 못 쥔다');
});

test('people do not go on as if nothing had happened', () => {
  let open = at();
  const plan = planFight({ open, turn: 1, foe: MAN, isOver: true });
  open = { ...open, ...keepFight(open, 1, plan, { text: '콰앙!\n\n문이 부서진다.' }) };
  assert.ok(MOODS[open.fight.mood].won); assert.deepEqual(open.fight.sounds, ['콰앙']);
  assert.match(woundsInWords(open, 2, [MAN]), /얼마 전 당신과 싸웠다/); assert.equal(woundsInWords(open, 9, [MAN]), ''); assert.equal(woundsInWords(open, 2, []), '');
  assert.equal(planFlow({ open, turn: 2, where: 'person' }).gain, 'after'); assert.notEqual(planFlow({ open, turn: 3, where: 'person' }).gain, 'after');
  assert.match(fightInWords(planFight({ open, turn: 2, foe: MAN })), /다시 쓰지 않는다: 콰앙/);
  assert.equal(voiceInFight('느리고 낮은 존댓말. 밥 이야기를 한다'), '느리고 낮은 존댓말'); assert.equal(voiceInFight(''), '');
});

test('the kind of foe is read from the game', () => {
  const world = newOpenGame(WORLDS[0], () => 0.4);
  const cls = world.origins[0].classes[0];
  const state = createCampaignState(world, '', cls, { ...cls.stats });
  const foe = (event, act = { type: 'event' }) => foeToTell({ ...state, story: { ...state.story, open: { ...state.story.open, event } } }, { act });
  assert.equal(foe({ type: 'creature', title: '종이 이빨', foe: { name: '종이 이빨', goal: '배를 채운다' } }).kind, 'beast');
  assert.equal(foe({ type: 'sect', title: '검은 옷', foe: { name: '검은 옷' } }).kind, 'master');
  assert.deepEqual([foe({ type: 'siege', title: '포위' }).kind, foe({ type: 'siege', title: '포위' }).name], ['crowd', '상대편']);
  assert.equal(foe(null, { type: 'fight', who: 'dokyeom' }).isLasting, true); assert.equal(foe(null, { type: 'talk' }), null);
  for (const words of [...Object.values(PHASES), ...Object.values(KINDS), ...DETAILS.map(d => d.say)]) assert.match(words, /[.]$/);
});
