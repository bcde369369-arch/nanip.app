import test from 'node:test';
import assert from 'node:assert/strict';
import { PLOT_NEWS, PLOT_RULES, PLOT_SEEN, YOU, countsOf, hegemony, plotsDay, plotsOf } from '../js/core/factionPlots.js';

/** A small world of powers with the feelings and pacts given. */
function worldOf({ ties = {}, pacts = [], wars = [], power = {}, gone = {}, seed = 7 } = {}) {
  const ids = ['a', 'b', 'c'];
  const f = Object.fromEntries(ids.map(id => [id, { power: power[id] ?? 50, gone: gone[id] ?? null }]));
  return { seed, powers: { f, ties: { 'a|b': 0, 'a|c': 0, 'b|c': 0, ...ties }, wars, tense: [], pacts, land: {}, log: [] } };
}
/** Run days from `from` and collect every event. */
function run(open, from, days) {
  const out = [];
  for (let d = from; d < from + days; d++) out.push(...plotsDay(open, ['a', 'b', 'c'], d));
  return out;
}

test('the rules are fixed numbers and the visible kinds are the ones the world tells', () => {
  assert.ok(PLOT_RULES.STRIKE > PLOT_RULES.READY);
  assert.ok(PLOT_RULES.HEARD > 0 && PLOT_RULES.HEARD < 1);
  assert.deepEqual(PLOT_SEEN, ['heard', 'strike', 'betray']);
  for (const kind of PLOT_SEEN.filter(k => k !== 'heard')) assert.ok(PLOT_NEWS[kind]?.length, `${kind} has words`);
  assert.ok(PLOT_NEWS.heard.length > 0);
});

test('a cold pair starts a plot that is hidden at first, then strikes after the rules say', () => {
  const open = worldOf({ ties: { 'a|b': -40, 'a|c': 0, 'b|c': 0 } });
  const events = run(open, 1, 12);
  const scheme = events.find(e => e.kind === 'scheme');
  assert.ok(scheme, 'a plot is planned');
  assert.equal([scheme.a, scheme.b].sort().join(), 'a,b', 'only the cold pair plots');
  const strike = events.find(e => e.kind === 'strike' || e.kind === 'betray');
  assert.ok(strike, 'the plot strikes');
  assert.ok(strike.day >= scheme.day + PLOT_RULES.STRIKE, 'it strikes no sooner than the rules say');
});

test('a warm pair, a war or a fall starts nothing', () => {
  const warm = worldOf({ ties: { 'a|b': 40, 'a|c': 40, 'b|c': 40 } });
  assert.equal(run(warm, 1, 20).some(e => e.kind === 'scheme'), false);
  const war = worldOf({ ties: { 'a|b': -60, 'a|c': 40, 'b|c': 40 }, wars: [{ a: 'a', b: 'b', since: 0, city: 'KR1' }] });
  const plans = run(war, 1, 20).filter(e => e.kind === 'scheme');
  assert.equal(plans.some(e => [e.a, e.b].sort().join() === 'a,b'), false, 'no plot inside a war');
});

test('a sour pact is betrayed: the pact breaks and the one betrayed loses the most', () => {
  const open = worldOf({ ties: { 'a|b': -5, 'a|c': 40, 'b|c': 40 }, pacts: ['a|b'] });
  const events = run(open, 1, 30);
  const betray = events.find(e => e.kind === 'betray');
  assert.ok(betray, 'the sour pact is betrayed');
  assert.equal(open.powers.pacts.includes('a|b'), false, 'the pact is gone');
  assert.ok(open.powers.f[betray.b].power < 50, 'the one betrayed loses power');
  assert.ok(open.powers.f[betray.a].power >= 50, 'the betrayer does not lose');
});

test('a plot is heard of only sometimes, and a heard rumour keeps its pair', () => {
  let heard = 0;
  let plans = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const open = worldOf({ ties: { 'a|b': -40, 'a|c': 40, 'b|c': 40 }, seed });
    const events = run(open, 1, 10);
    plans += events.filter(e => e.kind === 'scheme').length;
    const rumour = events.find(e => e.kind === 'heard');
    if (rumour) { heard += 1; assert.equal([rumour.a, rumour.b].sort().join(), 'a,b'); }
  }
  assert.ok(plans > 0);
  assert.ok(heard > 0 && heard < plans, `some plots are heard of, not all (${heard} of ${plans})`);
});

test('the same world and day give the same plots every time', () => {
  const mk = () => worldOf({ ties: { 'a|b': -40, 'a|c': -10, 'b|c': 20 } });
  const x = mk();
  const y = mk();
  assert.deepEqual(run(x, 1, 25), run(y, 1, 25));
  assert.deepEqual(x.powers.f, y.powers.f);
});

test('at most the set number of plots run at a time', () => {
  const open = worldOf({ ties: { 'a|b': -60, 'a|c': -60, 'b|c': -60 } });
  for (let d = 1; d <= 20; d++) {
    plotsDay(open, ['a', 'b', 'c'], d);
    assert.ok(plotsOf(open).length <= PLOT_RULES.MOST);
  }
});

test('the hegemony counts power, countries and cities taken; a fallen power is not ranked', () => {
  const open = worldOf({ power: { a: 60, b: 80, c: 10 }, gone: { c: { by: 'a', day: 3 } } });
  const map = {
    owner: { KR: 'a', JP: 'a', CN: 'b', US: 'b' },
    held: { US: 'x' },
    taken: [{ by: 'b', city: { id: 'x' } }]
  };
  const counts = countsOf(map);
  assert.deepEqual(counts.a, { countries: 2, taken: 0 });
  assert.deepEqual(counts.b, { countries: 1, taken: 1 });
  const rank = hegemony(open, counts);
  assert.deepEqual(rank.map(r => r.id), ['b', 'a'], 'c is gone and not ranked; the strongest first');
  assert.equal(rank[1].score, 60 + 2 * PLOT_RULES.WEIGHT.country);
  assert.equal(rank[0].score, 80 + 1 * PLOT_RULES.WEIGHT.country + 1 * PLOT_RULES.WEIGHT.taken);
});

test('a world with no powers yet gives nothing and does not break', () => {
  const open = { seed: 1 };
  assert.deepEqual(plotsDay(open, ['a'], 1), []);
  assert.deepEqual(hegemony(open, {}), []);
});

test('a power that holds the player in contempt may plot against the player, one at a time', () => {
  const hostile = id => id === 'a';
  let plans = 0;
  let strikes = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const open = worldOf({ seed });
    for (let d = 1; d <= 40; d++) {
      const events = plotsDay(open, ['a', 'b', 'c'], d, { hostile });
      plans += events.filter(e => e.kind === 'scheme' && e.b === YOU).length;
      strikes += events.filter(e => e.kind === 'strike' && e.b === YOU).length;
      assert.ok(plotsOf(open).filter(pl => pl.b === YOU).length <= 1);
    }
  }
  assert.ok(plans > 0, 'some plots are made against the player');
  assert.ok(strikes > 0, 'and some strike');
});

test('nobody plots against the player who is not hostile', () => {
  const open = worldOf({ seed: 3 });
  for (let d = 1; d <= 60; d++) plotsDay(open, ['a', 'b', 'c'], d, { hostile: () => false });
  assert.equal(plotsOf(open).some(pl => pl.b === YOU), false);
});
