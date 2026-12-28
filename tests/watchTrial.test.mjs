import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../js/core/watchTrial.js';
import { NANIP_ENGINES } from '../js/core/engineRegistry.js';
import { SOUL_SIZES } from '../js/core/soulBinding.js';

test('the same number gives the same world, another one another', () => {
  const [a, b, c] = [3, 3, 4].map(number => T.watchTrial({ number, days: 12 }));
  assert.deepEqual([a.wire, a.days, a.dead], [b.wire, b.days, b.dead]);
  assert.notDeepEqual(a.wire, c.wire);
  assert.equal(a.days.length, 12);
  for (const d of a.days) assert.equal(d.all, Object.values(d.held).reduce((x, y) => x + y, 0));
  assert.ok(a.wire.every((x, i) => !i || x.d >= a.wire[i - 1].d));
});

test('what breaks in stays rare, and a star brings more of it', () => {
  const count = follow => [1, 2, 3].map(number => T.watchTrial({ number, days: 40, follow }).alerts);
  const [plain, city, champ] = ['', 'city', 'champ'].map(count);
  const sum = all => all.flat().length;
  assert.ok(sum(plain) / 120 * T.REAL_DAY < 10, `${sum(plain)} in 120 days`);
  assert.ok(sum(city) > sum(plain) && sum(champ) > sum(plain));
  assert.ok(plain.flat().every(x => !x.star) && champ.flat().some(x => x.star));
});

test('coming back tells how long it was in both worlds', () => {
  const t = T.awayTrial({ number: 2, begin: 10, away: 24 });
  assert.equal(t.hours, 96);
  assert.equal(t.days, 4);
  assert.ok(t.count > 10 && t.told.length && t.told.length <= 5);
});

test('many kinds feed better than one, and big souls grow slowly', () => {
  const last = o => T.drinkTrial(o).at(-1);
  assert.ok(last({ kinds: 20 }).level > last({ kinds: 1 }).level);
  const sizes = Object.keys(SOUL_SIZES).map(size => last({ size, kinds: 20 }).servant);
  assert.deepEqual(sizes, [...sizes].sort((a, b) => b - a));
  const [fed, not] = [last({ size: 'great', kinds: 20, feed: 1 }), last({ size: 'great', kinds: 20 })];
  assert.ok(fed.servant > not.servant && fed.level < not.level);
});

test('the bigger the soul the harder it is to bind, and every help helps', () => {
  const chances = o => T.bindTrial(o).map(x => x.chance);
  const plain = chances({ weak: false });
  assert.deepEqual(plain, [...plain].sort((a, b) => b - a));
  for (const o of [{ weak: true }, { weak: false, heard: true }, { weak: false, known: true }, { weak: false, level: 10 }]) chances(o).forEach((c, i) => assert.ok(c >= plain[i]));
  assert.ok(chances({ level: 20, heard: true, known: true }).every(c => c <= 0.95));
});

test('thirteen engines have a page of their own, and every file in the list is there', () => {
  const tools = Object.fromEntries(NANIP_ENGINES.map(e => [e.id, e.tool]));
  const pages = { 'earth-war': 'war', 'real-time': 'time', 'live-world': 'names', 'power-heads': 'heads', 'living-beasts': 'beasts', 'five-clans': 'clans', 'dragon-council': 'council', 'news-tales': 'tales', 'breaking-news': 'alerts', 'sect-rumors': 'rumors', 'soul-drink': 'souls', 'ability-souls': 'binding', 'creature-level': 'creatures' };
  const source = fs.readFileSync('js/watchTrialPanel.js', 'utf8');
  for (const [id, page] of Object.entries(pages)) { assert.equal(tools[id], `living-${page}`); assert.match(source, new RegExp(`^  ${page}: \\{`, 'm')); }
  for (const e of NANIP_ENGINES) for (const f of e.files) assert.ok(fs.existsSync(f), `${e.id}: ${f}`);
});

test('drinking always feeds more than sending off, whatever is hunted', () => {
  const total = o => T.drinkTrial(o).at(-1);
  for (const kinds of [1, 5, 20]) for (const days of [10, 60]) {
    const [drunk, sent] = ['demon', 'angel'].map(path => total({ kinds, days, path }));
    assert.ok(drunk.level > sent.level, `${kinds} kinds, ${days} days: ${drunk.level} and ${sent.level}`);
  }
});
