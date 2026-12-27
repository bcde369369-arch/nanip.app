import test from 'node:test';
import assert from 'node:assert/strict';
import { HEART_ARTS, ART_LINES, ART_SOURCES } from '../js/core/heartArts.js';
import { SOUL_ABILITIES, SOUL_ELEMENTS } from '../js/core/soulBook.js';
import { ENERGIES, FITS, LINE_FITS, SOURCE_FITS, affinityOf, fitLabel } from '../js/core/affinity.js';
import { fitOf, formCost, formDirective, giftFit, pressOf, strengthOf } from '../js/core/forms.js';
import { reckon } from '../js/core/heartCalc.js';

const artOf = (line, source, grade = null) => HEART_ARTS.find(a => a.line === line && a.source === source && (!grade || a.grade === grade));
const gameOf = (art, skill = {}) => ({
  stats: { VIT: 14 }, hp: 100, maxHp: 100, mp: 100, maxMp: 100, log: [],
  skills: [{ id: 'gift', soul: true, gift: true, kind: 'martial', name: '불꽃 검기', desc: '', path: 'demon', stat: 'PWR', bonus: 4, level: 1, uses: 0, mpCost: 20, price: {}, ...skill }],
  story: { open: { event: null, hours: 0 }, hearts: { main: art?.id || null, known: art ? [art.id] : [], used: 0, stages: {}, stored: 0, forms: 2 } }
});

test('every line and source has its place, and no energy of an ability is left without a friend', () => {
  assert.deepEqual(Object.keys(LINE_FITS).sort(), Object.keys(ART_LINES).sort());
  assert.deepEqual(Object.keys(SOURCE_FITS).sort(), Object.keys(ART_SOURCES).sort());
  for (const [, path] of SOUL_ELEMENTS) assert.ok(ENERGIES[path]);
  for (const path of Object.keys(ENERGIES)) for (const stat of new Set(SOUL_ABILITIES.map(a => a.stat))) {
    const ids = HEART_ARTS.map(art => affinityOf(art, { path, stat }).id);
    const share = id => ids.filter(x => x === id).length / ids.length;
    assert.ok(share('born') > 0 && share('good') > 0.2 && share('clash') < 0.35, `${path} ${stat}`);
  }
});

test('the four kinds of affinity', () => {
  const skill = { path: 'demon', stat: 'PWR' };
  assert.equal(affinityOf(artOf('ma', 'pain'), skill).id, 'born');
  assert.equal(affinityOf(artOf('ma', 'memory'), skill).id, 'good');
  assert.equal(affinityOf(artOf('do', 'calm'), skill).id, 'plain');
  assert.equal(affinityOf(artOf('jeong', 'pain'), skill).id, 'clash', 'the right source does not make peace');
  assert.equal(affinityOf(null, skill), null);
  for (const art of HEART_ARTS) assert.ok(affinityOf(art, skill).why.length > 5);
});

test('it changes the roll and the price of the same ability', () => {
  const [born, clash] = [gameOf(artOf('ma', 'pain', 'low')), gameOf(artOf('jeong', 'pain', 'low'))];
  assert.equal(strengthOf(born, born.skills[0]), FITS.born.by);
  assert.equal(strengthOf(clash, clash.skills[0]), FITS.clash.by);
  assert.ok(formCost(born, born.skills[0]) < formCost(clash, clash.skills[0]));
  assert.deepEqual(pressOf(born, { skillId: 'gift' }).find(p => p.label === '궁합'), { label: '궁합', by: 2 });
});

test('a clash is overcome by practice, one form at a time, and then it is a strength', () => {
  const art = artOf('jeong', 'pain', 'low');
  const by = (uses, index) => fitOf(gameOf(art, { formUses: [uses, 0, 0, 0] }), gameOf(art, { formUses: [uses, 0, 0, 0] }).skills[0], index);
  assert.deepEqual([0, 7, 8, 18].map(uses => by(uses, 0).by), [-1, -1, 0, 2]);
  assert.equal(by(18, 1).by, -1);
  assert.ok(by(8, 0).isTamed && !by(7, 0).isTamed);
  assert.match(fitLabel(by(18, 0)), /상극\(다스림\) · 보정 \+2, 드는 공력 \+15%/);
  assert.match(formDirective(gameOf(art), { skillId: 'gift' }), /부딪친다/);
  assert.match(formDirective(gameOf(art, { formUses: [18, 0, 0, 0] }), { skillId: 'gift' }), /오랜 숙련/);
});

test('magic and spirits have nothing to do with it, nor has a game without an art or a fixed story', () => {
  const art = artOf('ma', 'pain', 'low');
  const magic = gameOf(art, { power: 'mana' });
  assert.equal(giftFit(magic, art), null);
  assert.equal(strengthOf(magic, magic.skills[0]), 0);
  assert.equal(giftFit(gameOf(null), null), null);
  assert.equal(strengthOf(gameOf(null), gameOf(null).skills[0]), -1);
  assert.equal(fitOf({ story: {}, skills: [] }, { path: 'demon', stat: 'PWR' }), null);
  assert.equal(giftFit(gameOf(null), art).id, 'born', 'an art can be looked at before it is learned');
});

test('the calculator knows it, and leaves it out when nothing was chosen', () => {
  const art = artOf('ma', 'pain', 'mid');
  const at = more => reckon({ artId: art.id, n: 3, ...more });
  assert.equal(at({}).bonus + 2, at({ energy: 'demon', key: 'PWR' }).bonus);
  assert.equal(at({ energy: 'angel', key: 'PWR' }).bonus, at({}).bonus - 1);
  assert.equal(at({ energy: 'x', key: 'y' }).given.energy, '');
});
