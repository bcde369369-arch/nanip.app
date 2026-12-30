import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/core/beastCycle.js';
import { CITIES } from '../js/core/earthAtlas.js';

test('the 108 beasts wake one game month apart, starting on day 1', () => {
  assert.equal(B.wakeDay(0), 1);
  for (let k = 1; k < B.BEASTS_TOTAL; k++) assert.equal(B.wakeDay(k) - B.wakeDay(k - 1), B.MONTH_DAYS);
  assert.ok(B.BEASTS.length <= B.BEASTS_TOTAL);
  assert.equal(new Set(B.BEASTS.map(b => b.id)).size, B.BEASTS.length);
});

test('a beast is sealed in a real atlas city, the same for the same world seed', () => {
  for (let k = 0; k < B.BEASTS_TOTAL; k++) {
    const city = B.sealCity(12345, k);
    assert.ok(CITIES.includes(city), `beast ${k}`);
    assert.equal(B.sealCity(12345, k).id, city.id);
  }
});

test('a beast beyond the written list does not wake yet', () => {
  assert.equal(B.wake(1, B.BEASTS.length), null);
});

test('growth stays within the level cap and a dead beast never comes back', () => {
  let beast = B.wake(7, 0);
  for (let day = 1; day <= 1000 && beast.alive; day++) {
    const r = B.beastDay(7, beast, day);
    assert.ok(r.beast.level <= B.MAX_LEVEL && r.beast.level >= beast.level);
    beast = r.beast;
  }
  if (!beast.alive) {
    const again = B.beastDay(7, beast, 2000);
    assert.equal(again.beast.alive, false);
    assert.deepEqual(again.news, []);
  }
});

test('the same seed and day always give the same news', () => {
  const a = B.beastDay(99, B.wake(99, 0), 5);
  const b = B.beastDay(99, B.wake(99, 0), 5);
  assert.deepEqual(a, b);
});

test('a strong hunter kills, a weak one only wounds', () => {
  const beast = { ...B.wake(3, 0), level: 4 };
  assert.equal(B.hunt(beast, 40).outcome, 'killed');
  const weak = B.hunt(beast, 10);
  assert.equal(weak.outcome, 'wounded');
  assert.equal(weak.beast.alive, true);
  assert.equal(weak.beast.wounds, 1);
  assert.equal(B.hunt({ ...beast, alive: false }, 99).outcome, 'gone');
});

test('woken beasts walk, eat people or smaller beasts, and never simulate the placeholders or argash', async () => {
  const B2 = await import('../js/core/beastCycle.js');
  const open = { seed: 4242 };
  const news = [];
  for (let day = 1; day <= 200; day++) news.push(...B2.beastsDay(open, day).news);
  const nuak = open.beasts.nuak;
  assert.ok(nuak, 'nuak wakes on day 31');
  assert.equal(B2.wakeDay(1), 31);
  assert.equal(B2.BEASTS[1].id, 'nuak');
  assert.ok(nuak.fed > 0);
  assert.ok(news.some(n => n.t.includes('사람 한 명')));
  assert.equal(Object.keys(open.beasts).some(k => k.startsWith('beast')), false);
  assert.equal(B2.beastsLive().some(({ k }) => k === 0), false);
});

test('the living world is the same for the same seed', async () => {
  const B2 = await import('../js/core/beastCycle.js');
  const run = () => { const o = { seed: 9 }; const out = []; for (let d = 1; d <= 120; d++) out.push(...B2.beastsDay(o, d).news.map(n => n.t)); return out; };
  assert.deepEqual(run(), run());
});

test('news about a beast carries its picture', async () => {
  const B2 = await import('../js/core/beastCycle.js');
  const open = { seed: 4242 };
  const news = [];
  for (let day = 1; day <= 120; day++) news.push(...B2.beastsDay(open, day).news);
  const about = news.filter(n => n.t.includes('누악'));
  assert.ok(about.length > 0);
  assert.ok(about.every(n => n.img === 'assets/beast/nuak.webp' || n.img === '/assets/beast/nuak.webp'));
});
