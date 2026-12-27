import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/core/houseTrial.js';
import { GRUDGE } from '../js/core/intrigue.js';
import { OWN, TRADES } from '../js/core/venture.js';

const mean = (list, of) => list.reduce((sum, x) => sum + of(x), 0) / list.length;
const worlds = options => Array.from({ length: 5 }, (_, i) => H.intrigueTrial({ number: i + 1, ...options }));

test('the same number gives the same trial', () => {
  assert.deepEqual(H.intrigueTrial({ number: 3 }), H.intrigueTrial({ number: 3 }));
  assert.deepEqual(H.marketTrial({ number: 3 }), H.marketTrial({ number: 3 }));
});

test('work pays, printing does not, and every piece of work ends one way', () => {
  for (const way of Object.keys(H.WAYS_OUT)) for (const t of worlds({ way })) {
    assert.equal(t.days.length, 30);
    assert.equal(t.counts.took, t.counts.done + t.counts.failed + Number(t.going), way);
    assert.ok(t.counts.beaten <= t.counts.men);
    if (way === 'press') assert.ok(t.earned <= 0); else assert.ok(t.earned > 0);
    for (const d of t.days) assert.ok(d.gold >= 0 && d.grudge >= 0 && d.grudge <= 100);
    if (Math.max(...t.days.map(d => d.grudge)) < GRUDGE.SIGN - GRUDGE.DAY) assert.equal(t.counts.men, 0);
  }
});

test('those who betray meet more of the men, and the able earn more', () => {
  assert.ok(mean(worlds({ way: 'sell' }), t => t.counts.men) > mean(worlds({ way: 'bring' }), t => t.counts.men));
  assert.ok(mean(worlds({ skill: 80 }), t => t.earned) > mean(worlds({ skill: 40 }), t => t.earned));
});

test('the market: signs beat blind buying, and the money put in does not change the rate', () => {
  const trades = Array.from({ length: 8 }, (_, i) => H.marketTrial({ number: i + 1 }).trades).flat();
  const sums = H.tradeSums(trades);
  assert.ok(sums.sure.mean > 0 && sums.sure.mean > sums.weak.mean && sums.blind.mean < 0);
  for (const t of trades) assert.ok(t.end > t.day && t.cost <= 5000 && Number.isFinite(t.gain));
  const big = H.tradeSums(H.marketTrial({ number: 1, sum: 10000 }).trades);
  const small = H.tradeSums(H.marketTrial({ number: 1, sum: 5000 }).trades);
  assert.equal(big.blind.count, small.blind.count);
  assert.ok(Math.abs(big.blind.mean - small.blind.mean) < 0.01);
  assert.equal(H.tradeSums([]).sure.count, 0);
});

test('payback days follow the prices of the rules', () => {
  const { store } = TRADES;
  assert.deepEqual(H.paybackOf('store'), { resale: Math.ceil(store.price * (1 - OWN.RESALE) / store.day), whole: Math.ceil(store.price / store.day) });
  assert.equal(H.paybackOf('rescue'), null);
});
