// Plots: the powers scheme against one another for days before anything shows. A plot starts from a bad feeling, ripens, and strikes.
// A pact can be betrayed: the one who broke faith strikes from inside. Only a strike is seen at once; a plot is heard of as a rumour, and only some of them.
// Also the hegemony: who holds the most of the world today. Rules only, on `open.powers.plots`. Nothing here reads the clock, the screen or an AI.
import { pairOf } from './factionMind.js?v=1.4.0';
import { isGone, sway, warm } from './livingFactions.js?v=1.16.0';
import { seeded } from './soulEngine.js?v=1.9.0';

/** The player's name in a plot. Nobody is plotted against by the powers but the player, when they hold them in contempt. */
export const YOU = 'you';
export const PLOT_RULES = { START: -25, BETRAY: 50, BETRAY_SHARE: 0.4, CHANCE: 0.12, HOSTILE: -20, YOU_CHANCE: 0.05, READY: 2, STRIKE: 4, MOST: 2, HEARD: 0.6, WEIGHT: { power: 1, country: 4, taken: 3 } };
/** The kinds that the world shows. A plot that is only planned stays hidden. */
export const PLOT_SEEN = ['heard', 'strike', 'betray'];

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);

/** The plots running now, as `open.powers.plots` keeps them: [{ a, b, day, stage: 'scheme' | 'ready', betray, heard }]. */
export const plotsOf = open => open.powers?.plots || [];

/**
 * One day of plots. `ids` are the powers that count. Changes `open.powers`.
 * Returns [{ kind, a, b, day }] where kind is 'scheme' (hidden), 'heard' (a rumour), 'strike' or 'betray'.
 */
export function plotsDay(open, ids, day, { hostile = () => false } = {}) {
  const p = open.powers;
  const out = [];
  if (!p) return out;
  const number = name => seeded(open.seed, codeOf(`plot-${day}-${name}`));
  const atWar = (a, b) => p.wars.some(w => pairOf(w.a, w.b) === pairOf(a, b));
  const standing = ids.filter(id => !isGone(open, id));
  const keep = [];

  for (const pl of plotsOf(open)) {
    if (isGone(open, pl.a) || isGone(open, pl.b) || atWar(pl.a, pl.b)) continue; // A war or a fall ends the plot: the war speaks for itself
    const age = day - pl.day;
    if (age >= PLOT_RULES.STRIKE) {
      const key = pairOf(pl.a, pl.b);
      if (pl.betray && p.pacts.includes(key)) {
        p.pacts = p.pacts.filter(x => x !== key);
        warm(open, pl.a, pl.b, -25);
        sway(open, pl.b, -12);
        sway(open, pl.a, 6);
        out.push({ kind: 'betray', a: pl.a, b: pl.b, day });
      } else {
        warm(open, pl.a, pl.b, -10);
        sway(open, pl.b, -8);
        sway(open, pl.a, 3);
        out.push({ kind: 'strike', a: pl.a, b: pl.b, day });
      }
      continue;
    }
    if (pl.stage === 'scheme' && age >= PLOT_RULES.READY) {
      pl.stage = 'ready';
      if (!pl.heard && number(`heard-${pl.a}-${pl.b}`) < PLOT_RULES.HEARD) {
        pl.heard = true;
        out.push({ kind: 'heard', a: pl.a, b: pl.b, day });
      }
    }
    keep.push(pl);
  }

  // A new plot: the coldest pair that is not yet at war. A pact that has cooled below BETRAY may be betrayed: the friend does not see it coming
  if (keep.length < PLOT_RULES.MOST && number('start') < PLOT_RULES.CHANCE) {
    const taken = new Set(keep.map(pl => pairOf(pl.a, pl.b)));
    const cands = [];
    for (const key of Object.keys(p.ties)) {
      const [x, y] = key.split('|');
      if (!standing.includes(x) || !standing.includes(y) || taken.has(key) || atWar(x, y)) continue;
      const pact = p.pacts.includes(key);
      if (pact && p.ties[key] <= PLOT_RULES.BETRAY) cands.push({ key, x, y, betray: true, tie: p.ties[key] });
      else if (!pact && p.ties[key] <= PLOT_RULES.START) cands.push({ key, x, y, betray: false, tie: p.ties[key] });
    }
    if (cands.length) {
      cands.sort((u, v) => u.tie - v.tie || (u.key < v.key ? -1 : 1));
      const sour = cands.filter(x => x.betray);
      const cold = cands.filter(x => !x.betray);
      // A friend who has cooled is betrayed now and then; otherwise the coldest enemies scheme
      const pool = sour.length && (!cold.length || number('betrayal') < PLOT_RULES.BETRAY_SHARE) ? sour : cold;
      const c = pool[Math.floor(number('pick') * Math.min(pool.length, 3))];
      const [a, b] = number('side') < 0.5 ? [c.x, c.y] : [c.y, c.x];
      keep.push({ a, b, day, stage: 'scheme', betray: c.betray, heard: false });
      out.push({ kind: 'scheme', a, b, day });
    }
  }
  // Against the player: a power that holds the player in contempt may plot against them. One such plot at a time
  if (!keep.some(pl => pl.b === YOU) && number('you') < PLOT_RULES.YOU_CHANCE) {
    const foes = standing.filter(id => hostile(id));
    if (foes.length) {
      const a = foes[Math.floor(number('foe') * foes.length)];
      keep.push({ a, b: YOU, day, stage: 'scheme', betray: false, heard: false });
      out.push({ kind: 'scheme', a, b: YOU, day });
    }
  }
  p.plots = keep;
  p.plotCount = { ...{ heard: 0, strike: 0, betray: 0, scheme: 0 }, ...p.plotCount };
  for (const e of out) p.plotCount[e.kind] += 1;
  return out;
}

/** What each power holds today: { id: { countries, taken } }, from the power map. */
export function countsOf(map) {
  const counts = {};
  const at = id => (counts[id] ||= { countries: 0, taken: 0 });
  for (const [code, id] of Object.entries(map.owner)) if (!map.held[code]) at(id).countries += 1;
  for (const t of map.taken) at(t.by).taken += 1;
  return counts;
}

/** The hegemony: every standing power with its score, the strongest first: [{ id, power, countries, taken, score }]. */
export function hegemony(open, counts) {
  const p = open.powers;
  if (!p) return [];
  const W = PLOT_RULES.WEIGHT;
  return Object.keys(p.f)
    .filter(id => !isGone(open, id))
    .map(id => {
      const c = counts[id] || { countries: 0, taken: 0 };
      const power = p.f[id].power;
      return { id, power, countries: c.countries, taken: c.taken, score: Math.round(power * W.power + c.countries * W.country + c.taken * W.taken) };
    })
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

// ----- In words. {a} did it to {b} -----

export const YOU_NEWS = {
  heard: ['{a:이} 당신을 노린다는 말이 돈다. 당신의 이름이 적힌 종이가 돌고 있다.'],
  strike: ['{a}의 사람들이 당신의 뒤를 쳤다. 평판이 떨어졌다.']
};

export const PLOT_NEWS = {
  heard: ['{a:이} {b} 몰래 사람을 세운다는 말이 돈다. 아직 아무도 확실히 보지 못했다.', '{b}의 사람이 {a} 쪽 창고 열쇠를 가졌다는 소문이 있다.', '{a:과} {b} 사이에 밤마다 사람이 오간다고 한다.'],
  strike: ['{b}의 연락책이 하룻밤 사이에 사라졌다. {a}의 짓이라는 말이 돈다.', '{b}의 물자가 끊겼다. 누가 했는지는 아무도 말하지 않는다.'],
  betray: ['{a:이} 맺은 약속을 등지고 {b}의 뒤를 쳤다. 함께 술을 나눈 지 며칠 뒤였다.', '{b:은} 믿었던 {a}에게 등을 찔렸다. 동맹의 문서는 아직 찢기지 않은 채 남아 있다.']
};
