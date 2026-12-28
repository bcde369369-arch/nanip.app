import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/core/growth.js';
import { applyXpAndLevel } from '../js/core/gameBrain.js';
import { spellSkill, SPELLS } from '../js/core/magic.js';
import { checkText } from '../js/core/writingEngine.js';

const sword = (id = 'sword', uses = 0, stat = 'PWR') => ({ id, name: '재의 칼', stat, kind: 'martial', kindName: '무공', rank: 'low', uses });
const game = (skills = [], stats = {}) => ({
  level: 1, xp: 0, hp: 50, maxHp: 100, mp: 50, maxMp: 50, skills,
  stats: { PWR: 10, AGI: 10, VIT: 10, ARC: 10, SNS: 10, INF: 10, ...stats },
  powers: { ghost: { now: 10, max: 100 }, mana: { now: 50, max: 50 } }, story: { open: { grown: { steps: {}, part: {}, by: { martial: {}, magic: {} } } } }
});

test('a level widens 귀력 and the body, never 공력 or 마력', () => {
  const s = game();
  applyXpAndLevel(s, 100000);
  const by = (s.level - 1) * 10;
  assert.ok(by > 0);
  assert.deepEqual([s.maxHp, s.powers.ghost.max, s.maxMp, s.powers.mana.max], [100 + by, 100 + by, 50, 50]);
  assert.equal(s.powers.ghost.now, s.powers.ghost.max);
  assert.deepEqual(s.stats, game().stats);
});

test('an art or a spell raises its own ability, when learned and at 4, 8 and 12', () => {
  const s = game([sword()]);
  const first = G.settleGrowth(s);
  assert.equal(s.stats.PWR, 11); assert.equal(s.maxMp, 60); assert.equal(s.powers.mana.max, 50);
  assert.ok(first.text.includes('무력 11') && first.deltas.some(d => d.label === '재의 칼 · 무력 +1'));
  assert.deepEqual(G.settleGrowth(s), { deltas: [], text: '' }, 'once only');
  s.skills[0].uses = 13; G.settleGrowth(s);
  assert.equal(s.stats.PWR, 12);
  s.skills[0].uses = 72; G.settleGrowth(s);
  assert.equal(s.stats.PWR, 14);
  const spell = SPELLS.find(x => x.stat === 'SNS');
  s.skills.push({ ...spellSkill(spell), id: 'sp' }); G.settleGrowth(s);
  assert.equal(s.stats.SNS, 11); assert.equal(s.powers.mana.max, 60);
  assert.equal(G.growthRows(s).PWR.words, '무공 +4'); assert.equal(G.growthRows(s).SNS.words, '마법 +1');
});

test('the higher it stands the more it takes, and 20 is the end', () => {
  const s = game([sword('a')], { PWR: 16 });
  const taken = [];
  for (let i = 0; i < 40; i++) { s.skills.push(sword(`n${i}`)); G.settleGrowth(s); taken.push(s.stats.PWR); }
  assert.equal(taken.indexOf(17), 1); assert.equal(taken.at(-1), 20);
  assert.equal(G.growthRows(s).PWR.need, 0);
});

test('forgetting and learning again gives nothing twice; servants and other gifts give nothing', () => {
  const s = game([sword()]); G.settleGrowth(s);
  s.skills = []; G.settleGrowth(s); s.skills = [sword()]; G.settleGrowth(s);
  assert.equal(s.stats.PWR, 11);
  s.skills = [{ ...sword('x'), servant: 'one' }, { id: 'y', stat: 'PWR', kind: 'summon', kindName: '소환수' }, { id: 'z', stat: 'PWR' }]; G.settleGrowth(s);
  assert.equal(s.stats.PWR, 11);
});

test('an older game gets what its arts were worth, once, and keeps its powers', () => {
  const s = game([sword('a', 13), sword('b', 0, 'AGI')]); delete s.story.open.grown; s.maxMp = 240;
  G.settleGrowth(s);
  assert.deepEqual([s.stats.PWR, s.stats.AGI, s.maxMp], [12, 11, 240]);
  const fixed = game([sword()]); delete fixed.powers; G.settleGrowth(fixed);
  assert.equal(fixed.stats.PWR, 10, 'a fixed story is left alone');
});

test('the lines read well', () => {
  for (const line of Object.values(G.GROWTH_LINES).flat()) assert.deepEqual(checkText(line, { length: [40, 300] }).filter(f => f !== 'silent'), [], line);
});
