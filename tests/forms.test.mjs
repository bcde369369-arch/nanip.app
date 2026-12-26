import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { buildStoryDirective } from '../js/core/storyArc.js';
import { weighAction } from '../js/core/contest.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { SOUL_ABILITIES, SOUL_ELEMENTS, SOUL_KINDS } from '../js/core/soulBook.js';
import { ART_GRADES, HEART_ARTS } from '../js/core/heartArts.js';
import * as O from '../js/core/openWorld.js';
import * as F from '../js/core/forms.js';
import { changeArt, costOf } from '../js/core/heartRules.js';

const base = WORLDS[0];
const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function turn(state, meta, text = meta.text, roll = WIN) {
  const world = adventureWorld(base, state);
  const dice = meta.roll === false ? null : roll;
  const outcome = generateOfflineOutcome(world, state, text, meta, dice);
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll: dice, outcome, choiceMeta: meta }).state;
}
function outside(seed) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  state.story.open.event = null;
  O.refresh(state);
  return state;
}
const artOf = grade => HEART_ARTS.find(a => a.grade === grade);
const wear = (state, art, n, forms) => ({ ...structuredClone(state), story: { ...structuredClone(state.story), hearts: { main: art.id, known: [art.id], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: { [art.id]: { n, points: 0 } }, ...(forms ? { forms } : {}) } } });
const metaOf = (state, form = 0) => {
  const gift = state.skills.find(s => s.gift);
  return { stat: gift.stat, dc: gift.dc, tag: 'fight', skillId: gift.id, path: gift.path, skillBonus: 3, mpCost: F.formCost(state, gift, F.formsOf(state).open[form]), ...(form ? { form } : {}) };
};
const bonusOf = (state, form) => weighAction(adventureWorld(base, state), state, '힘을 쓴다', metaOf(state, form)).bonus;
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';

test('every ability has four different forms with a name', () => {
  for (const kind of Object.keys(SOUL_KINDS)) for (const [element] of SOUL_ELEMENTS) for (const { name } of SOUL_ABILITIES.filter(a => a.kind === kind).slice(0, 3)) {
    const forms = F.FORMS.map((f, i) => F.formOf({ kind, name: `${element} ${name}`, desc: '설명' }, i));
    assert.equal(new Set(forms.map(f => f.title)).size, 4);
    assert.ok(forms.every(f => f.title && f.text && !/undefined/.test(f.title + f.text + f.order)));
    if (kind === 'martial') assert.match(forms[1].title, /^[가-힣]{4}$/, element);
  }
});

test('the deeper the art, the more strength is in the same ability', () => {
  const state = outside(7);
  assert.equal(F.depthBonus(state), -1);
  for (const art of HEART_ARTS) {
    const by = Array.from({ length: art.stages }, (_, i) => F.depthBonus(wear(state, art, i + 1)));
    assert.equal(by[0], 0);
    assert.equal(by.at(-1), 1 + Object.keys(ART_GRADES).indexOf(art.grade), `${art.name} ${by}`);
    assert.ok(by.every((b, i) => !i || b >= by[i - 1]));
  }
  const sole = artOf('sole');
  assert.equal(bonusOf(wear(state, sole, 1)) - bonusOf(state), 1);
  assert.equal(bonusOf(wear(state, sole, sole.stages)) - bonusOf(state), 6);
  assert.equal(F.depthBonus({ story: {} }), 0, 'a fixed story has no arts');
});

test('forms open one by one as the art deepens, and are told of once', () => {
  const art = artOf('sole');
  const state = outside(7);
  assert.equal(F.formsOf(state).open.length, 1);
  assert.deepEqual(F.openForms(structuredClone(state)), { deltas: [], text: '' });
  for (const [n, count] of [[1, 1], [2, 2], [3, 2], [4, 3], [6, 3], [7, 4], [12, 4]]) {
    const next = wear(state, art, n);
    const told = F.openForms(next);
    assert.equal(F.formsOf(next).open.length, count, `${n}`);
    assert.equal(told.deltas.length, count - 1);
    assert.equal(F.openForms(next).deltas.length, 0);
  }
  const after = turn(wear(state, art, 2), O.plainChoice('기다린다', 'wait'));
  assert.match(said(after), /새 (초식|단계|주문|동작|법식|명령): (2|둘째)/);
  assert.equal(after.story.hearts.forms, 2);
});

test('a form stays with a shallower art, but little strength is in it', () => {
  const [sole, low] = [artOf('sole'), artOf('low')];
  const deep = wear(outside(7), sole, 4, 3);
  deep.story.hearts.known.push(low.id);
  const shallow = changeArt(deep, low.id);
  assert.equal(F.formsOf(shallow).open.length, 3);
  assert.ok(F.formsOf(shallow).open[2].isShallow && !F.formsOf(deep).open[2].isShallow);
  assert.equal(bonusOf(shallow, 2) - bonusOf(shallow, 0), 0, '+2 for the form, -2 for the art');
  assert.match(F.formNote(wear(deep, low, 5, 3)), /더 깊은 심법/);
  assert.ok(F.formsOf(wear(deep, low, 5, 3)).next.isBeyond, 'an art of 5 성 never opens the last');
});

test('a heavier form costs more and hits better; one that is not open brings nothing', () => {
  const state = wear(outside(7), artOf('sole'), 7, 4);
  const cost = i => metaOf(state, i).mpCost;
  assert.ok(cost(0) < cost(1) && cost(1) < cost(2) && cost(2) < cost(3));
  assert.equal(cost(0), costOf(state, state.skills.find(s => s.gift).mpCost));
  assert.equal(bonusOf(state, 2) - bonusOf(state, 0), 2);
  assert.equal(bonusOf(state, 3) - bonusOf(state, 0), 4);
  const early = wear(outside(7), artOf('sole'), 1);
  const plain = weighAction(adventureWorld(base, early), early, '힘', metaOf(early)).bonus;
  assert.equal(weighAction(adventureWorld(base, early), early, '힘', { ...metaOf(early), form: 3 }).bonus, plain);
});

test('guarding halves the wound of a failure', () => {
  const state = wear(outside(7), artOf('sole'), 4, 3);
  state.hp = state.maxHp;
  state.skills.find(s => s.gift).price = {};
  const lost = form => { const next = turn(state, O.readAct(state, '힘을 쓴다', metaOf(state, form)), '힘을 쓴다', LOSS); return [state.hp - next.hp, said(next)]; };
  const [plain] = lost(0);
  const [held, words] = lost(1);
  assert.ok(plain > 1 && held === Math.floor(plain / 2), `${plain} ${held}`);
  assert.match(words, /상처가 절반/);
});

test('the story tells which form was used and how much is in it, with and without the AI', () => {
  const state = wear(outside(7), artOf('sole'), 12, 4);
  const world = adventureWorld(base, state);
  const meta = O.readAct(state, '힘을 쓴다', metaOf(state, 3));
  const { title } = F.formsOf(state).open[3];
  assert.ok(generateOfflineOutcome(world, state, '힘을 쓴다', meta, WIN).narrative.includes(title));
  const told = buildStoryDirective(world, state, '힘을 쓴다', meta, WIN);
  assert.ok(told.includes(title) && /깊고 무겁다/.test(told));
  const none = outside(7);
  assert.match(F.formDirective(none, metaOf(none)), /속이 비어 있다/);
  assert.equal(F.formDirective(none, O.plainChoice('기다린다', 'wait')), '');
});
