import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMS, foeShape, formCost, formsOf, formDirective, formLine, matchNow, pressOf } from '../js/core/forms.js';
import { FORM_MATCHES, MATCH, SHAPES, matchOf, shapeOf } from '../js/core/matchup.js';
import { CREATURES } from '../js/core/earthLife.js';
import { RACES } from '../js/core/earthWar.js';
import { beastStats } from '../js/core/worldCast.js';
import { reckon } from '../js/core/heartCalc.js';

const gameOf = (event, forms = 4, power = 'inner') => ({
  stats: { VIT: 14 }, hp: 100, maxHp: 100, mp: 100, maxMp: 100, log: [],
  skills: [{ id: 'gift', soul: true, gift: true, kind: 'martial', name: '불꽃 검기', desc: '', path: 'demon', stat: 'PWR', bonus: 4, level: 1, uses: 0, mpCost: 10, price: {}, power }],
  story: { open: { event, hours: 0 }, hearts: { main: null, known: [], used: 0, stages: {}, stored: 0, forms } }
});
const foe = shape => ({ type: 'creature', shape, foe: {} });
const by = (state, form) => pressOf(state, { skillId: 'gift', form }).find(p => p.label === '초식 상성')?.by || 0;

test('every form has one shape it is good against and one it is bad against, and all shapes are covered', () => {
  assert.deepEqual(Object.keys(FORM_MATCHES), FORMS.map(f => f.id));
  for (const side of ['good', 'bad']) assert.deepEqual(Object.values(FORM_MATCHES).map(m => m[side]).sort(), Object.keys(SHAPES).sort());
  for (const m of Object.values(FORM_MATCHES)) assert.notEqual(m.good, m.bad);
});

test('the shape is read from the event and from the numbers of the one in front', () => {
  const beast = c => shapeOf({ type: 'creature', title: c.name, text: c.look, foe: { stats: c.stats } });
  assert.deepEqual(Object.fromEntries(CREATURES.map(c => [c.name, beast(c)])), {
    '굴뚝을 핥는 것': 'big', '종이 이빨': 'swift', '우산을 쓴 이': 'lone', '네 발의 종': 'big', '되돌아온 개': 'swift', '셈하는 해골': 'lone', '벽에서 자란 손': 'many', '물구나무선 신부': 'swift'
  });
  for (const race of Object.keys(RACES)) assert.ok(SHAPES[shapeOf({ type: 'siege', race, foe: { stats: {} } })]);
  assert.equal(new Set(Object.keys(RACES).map(race => shapeOf({ type: 'siege', race, foe: { stats: {} } }))).size, 4);
  for (let level = 1; level <= 5; level++) assert.equal(shapeOf({ type: 'creature', title: '', text: '혼자다', foe: { stats: beastStats({ level, habit: 'feint' }) } }), 'swift');
  assert.equal(shapeOf({ type: 'chase', foe: {} }), 'many');
  assert.equal(shapeOf({ type: 'boss', foe: {} }), 'lone');
  assert.equal(shapeOf({ type: 'reunion', foe: null }), null);
  assert.equal(shapeOf(null), null);
});

test('a crowd is told from words that only look like one', () => {
  const at = text => shapeOf({ type: 'creature', title: '', text, foe: { stats: {} } });
  for (const text of ['이리 떼가 몰려온다', '들개 무리가 선다', '수백 마리다']) assert.equal(at(text), 'many', text);
  for (const text of ['한 발을 떼고 선다', '무리하게 뻗은 팔', '손을 떼어 낸다']) assert.equal(at(text), 'lone', text);
});

test('the right form helps the roll and the wrong one hurts it', () => {
  for (const shape of Object.keys(SHAPES)) {
    const all = FORMS.map((_, i) => by(gameOf(foe(shape)), i));
    assert.deepEqual([...all].sort((a, b) => a - b), [MATCH.bad.by, 0, 0, MATCH.good.by]);
  }
  assert.equal(by(gameOf(null), 0), 0);
  assert.equal(by(gameOf(foe('big'), 4, 'mana'), 2), 2, 'magic has shapes to fight too');
  const fixed = gameOf(foe('big')); delete fixed.story.open;
  assert.deepEqual(pressOf(fixed, { skillId: 'gift' }), []);
});

test('the right form also costs less, whatever power it takes', () => {
  for (const power of ['inner', 'mana']) {
    const cost = (event, i) => { const s = gameOf(event, 4, power); return formCost(s, s.skills[0], formsOf(s).open[i]); };
    assert.ok(cost(foe('big'), 2) < cost(null, 2) && cost(foe('swift'), 2) > cost(null, 2));
    assert.ok(cost(foe('big'), 2) < cost(foe('big'), 0), 'against a big one even the heavy form is cheaper than the light one');
    assert.equal(cost(foe('many'), 0), cost(null, 0));
  }
  const s = gameOf(foe('big'));
  assert.equal(formCost(s, s.skills[0], null), 10, 'an ability without forms costs what it did');
});

test('who knows one form is not blamed for using it', () => {
  assert.equal(by(gameOf(foe('big'), 1), 0), 0);
  assert.equal(by(gameOf(foe('swift'), 1), 0), 2);
  assert.equal(by(gameOf(foe('big'), 2), 0), -2);
  assert.equal(matchOf('big', 'base', 1), null);
});

test('the player is told, with the open forms only, and so is the one who writes', () => {
  assert.deepEqual([foeShape(gameOf(foe('big'))).good.id, foeShape(gameOf(foe('big'))).bad.id], ['heavy', 'base']);
  assert.equal(foeShape(gameOf(foe('big'), 2)).good, null);
  assert.equal(foeShape(gameOf(null)), null);
  const s = gameOf(foe('swift'));
  assert.match(formLine(s, { skillId: 'gift', form: 2 }), /뒤를 따라간다\./);
  assert.match(formDirective(s, { skillId: 'gift', form: 2 }), /빠른 상대다/);
  assert.equal(matchNow(s, null), null);
});

test('the calculator says the same', () => {
  assert.equal(reckon({ foe: 'big', form: 2 }).bonus, reckon({ form: 2 }).bonus + 2);
  assert.equal(reckon({ foe: 'swift', form: 2 }).bonus, reckon({ form: 2 }).bonus - 2);
  assert.equal(reckon({ foe: 'x' }).given.foe, '');
});
