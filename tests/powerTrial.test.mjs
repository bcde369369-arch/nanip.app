import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/core/powerTrial.js';
import { HUNT } from '../js/core/bookHunt.js';
import { BOOK_PRICES, BOOK_SPREAD } from '../js/core/bookTrade.js';
import { MAGIC_RULES, SPELL_GRADES } from '../js/core/magic.js';
import { NANIP_ENGINES } from '../js/core/engineRegistry.js';

const mean = (list, of) => list.reduce((sum, x) => sum + of(x), 0) / list.length;
const worlds = (trial, options) => Array.from({ length: 5 }, (_, i) => trial({ number: i + 1, ...options }));

test('the same number gives the same trial', () => {
  assert.deepEqual(T.callingTrial(), T.callingTrial());
  assert.deepEqual(T.tradeTrial({ number: 3, way: 'errand' }), T.tradeTrial({ number: 3, way: 'errand' }));
  assert.deepEqual(T.magicTrial({ number: 3 }), T.magicTrial({ number: 3 }));
});

test('servants stay as long as 귀력 lasts, the small ones longest', () => {
  const rows = T.callingTrial({ out: 16 });
  for (const [i, r] of rows.entries()) {
    assert.equal(r.days.length, 7);
    if (i) assert.ok(r.stays <= rows[i - 1].stays && r.perHour > rows[i - 1].perHour);
    for (const d of r.days) assert.ok(d.left >= 0 && d.hours >= 1 && d.hours <= Math.min(16, r.stays + 1), r.size);
  }
  assert.ok(rows.at(-1).days[0].fell);
  assert.ok(T.callingTrial({ loyal: true })[4].stays > T.callingTrial()[4].stays);
  assert.ok(T.callingTrial({ level: 10 })[4].stays > T.callingTrial()[4].stays);
});

test('nobody ever wakes a servant the 귀력 is not there for', () => {
  for (const r of T.callingTrial({ count: 7, out: 16, rest: 'none' })) for (const d of r.days) assert.ok(d.left >= 0 && d.hours <= 16, r.size);
});

test('no book for less than its price, and betrayal calls the hunters', () => {
  const cheapest = BOOK_PRICES.low * (1 - BOOK_SPREAD.low);
  for (const t of worlds(T.tradeTrial, { way: 'money', income: 300, days: 30 })) assert.equal(t.counts.books, 0, '한 달 품삯으로는 살 수 없다');
  for (const way of Object.keys(T.BUYERS)) assert.ok(mean(worlds(T.tradeTrial, { way, days: 30 }), t => t.counts.books) <= 1.5, `${way}: 한 달에 한 권 남짓`);
  for (const way of Object.keys(T.BUYERS)) for (const t of worlds(T.tradeTrial, { way, income: 3000 })) {
    assert.ok(t.counts.spent === 0 || t.counts.spent >= cheapest);
    assert.ok(t.gold >= 0 && t.most <= HUNT.MOST && t.counts.lost <= t.counts.hunters);
    if (way === 'money') assert.ok(!t.first || t.first * 3000 >= cheapest);
    if (t.most < HUNT.FROM) assert.equal(t.counts.hunters, 0);
  }
  assert.ok(mean(worlds(T.tradeTrial, { way: 'keep' }), t => t.counts.hunters) > mean(worlds(T.tradeTrial, { way: 'errand' }), t => t.counts.hunters));
});

test('magic grows only by what the rules say', () => {
  const by = Object.fromEntries(Object.keys(T.MAGES).map(way => [way, worlds(T.magicTrial, { way, book: true })]));
  for (const t of by.read) assert.ok([0, 50].includes(t.max));
  assert.ok(mean(by.both, t => t.max) > mean(by.gather, t => t.max) && mean(by.gather, t => t.max) > mean(by.read, t => t.max));
  for (const t of worlds(T.magicTrial, { way: 'both', days: 60 })) {
    assert.ok(t.max <= MAGIC_RULES.MOST);
    if (t.max) assert.ok(SPELL_GRADES.find(g => g.name === t.grade).need <= t.max);
  }
});

test('the three engines have a page to run', () => {
  const tools = ['three-powers', 'book-trade', 'magic'].map(id => NANIP_ENGINES.find(e => e.id === id).tool);
  assert.deepEqual(tools, ['living-powers', 'living-trade', 'living-magic']);
});
