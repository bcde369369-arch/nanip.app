// House Trial: a player who works for the great houses, or buys their shares, in worlds that run by the very rules of the game.
// It looks at what the engines of intrigue and of the player's money bring. No AI, and no game is touched.
import { CHAEBOL_RULES, FIRMS, oddsOf } from './chaebol.js?v=1.9.0';
import { areMenSent, grudgeOf, jobNow, judgeHouse, judgeMen, offersFrom, settleIntrigue, takeWork, workChoices } from './intrigue.js?v=1.26.0';
import { newWorld } from './livingTrial.js?v=1.102.0';
import { dayAlone, spotOf, spotsIn } from './openWorld.js?v=1.118.0';
import { MARKET, OWN, TRADES, priceOf } from './venture.js?v=1.29.0';

export const HOUSE_TRIAL = { number: 1, days: 30, skill: 60, sum: 5000, gold: 1000, worlds: 10, checks: 3, blindDays: 5 };
const CITY = 'KR2'; // Where the player of the trial lives
export const WAYS_OUT = { bring: '맡긴 집에 넘긴다', sell: '상대에게 판다', press: '신문사에 보낸다' };

/** One player who takes every piece of work and always ends it the same way. `skill`: how many of 100 tries succeed. */
export function intrigueTrial(options = {}) {
  const { number, days, skill, gold, way } = { ...HOUSE_TRIAL, way: 'bring', ...options };
  const { state, dice } = newWorld({ number });
  const { open } = state.story;
  const spots = spotsIn(open, CITY);
  open.spot = spots.find(s => !s.isNest && s.id !== 'tomb').id;
  state.gold = gold;
  const seen = [];
  const counts = { took: 0, done: 0, failed: 0, men: 0, beaten: 0, taken: 0 };
  const settle = (fx, hours = open.hours) => {
    const had = state.gold + (fx.gold || 0);
    state.gold = Math.max(0, had);
    settleIntrigue({ story: { open: { hours } } }, state, { verdict: { kind: 'open', fx } });
    counts.taken += Math.max(0, had - state.gold); // A frozen account
  };
  const does = (act, spot = spotOf(open, open.spot)) => settle(judgeHouse(state, act, dice() * 100 < skill, spot, spots).fx);
  for (let i = 0; i < days; i++) {
    const before = open.hours;
    const day = dayAlone(state);
    const had = jobNow(state);
    settle({}, before);
    if (had && !jobNow(state)) counts.failed += 1;
    if (open.chaebol && !jobNow(state)) {
      const [offer] = offersFrom(state, CITY, spots);
      if (offer) { does(takeWork(offer).act); counts.took += 1; }
    } else for (let tries = 0; tries < 2 && jobNow(state) && !jobNow(state).has; tries++) {
      const spot = spotOf(open, jobNow(state).spot);
      does(workChoices(state, spot)[0].act, spot);
      if (!jobNow(state)) counts.failed += 1;
    }
    if (jobNow(state)?.has) { does({ type: 'house', how: way }); counts.done += 1; }
    for (let check = 0; check < HOUSE_TRIAL.checks; check++) {
      if (!areMenSent(state, dice())) continue;
      const success = dice() * 100 < skill;
      counts.men += 1;
      if (success) counts.beaten += 1;
      open.event = { type: 'houseMen', house: open.intrigue.sign.house };
      const fx = judgeMen(state, { way: null, path: 'watcher', success });
      open.event = null;
      counts.taken += -(fx.gold || 0);
      settle(fx);
    }
    seen.push({ day, gold: state.gold, grudge: Math.round(Math.max(0, ...Object.keys(open.chaebol?.f || {}).map(id => grudgeOf(open, id)))) });
  }
  return { way, days: seen, counts, earned: state.gold - gold, log: open.intrigue?.log || [], going: Boolean(jobNow(state)) };
}

export const STYLES = {
  sure: '이길 것 같은 인수전', heirs: '후계 다툼에 사서 결정 뒤', debt: '빚을 갚을 만한 집', weak: '질 것 같은 인수전', blind: `아무거나 사서 ${HOUSE_TRIAL.blindDays}일`
};
/** What each way of buying would have brought in one world. The world itself does not feel the shares. */
export function marketTrial(options = {}) {
  const { number, days, sum } = { ...HOUSE_TRIAL, ...options };
  const { state, dice } = newWorld({ number });
  const { open } = state.story;
  const trades = [];
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    if (!open.chaebol) continue;
    const c = open.chaebol;
    for (const t of trades.filter(x => x.end === day)) {
      t.sell = priceOf(open, t.firm);
      t.gain = Math.floor(t.n * t.sell * (1 - MARKET.FEE)) - t.cost;
    }
    const buy = (style, firm, wait) => {
      const price = priceOf(open, firm);
      const n = Math.floor(sum / price);
      if (firm && n) trades.push({ style, firm, day, end: day + wait, price, n, cost: Math.ceil(n * price), sell: null, gain: null });
    };
    const firmOf = id => Object.keys(c.firms).find(f => c.firms[f] === id && !c.bids.some(b => b.firm === f));
    for (const b of c.bids) {
      const odds = oddsOf(c, b.by, b.from);
      if (b.day === day && (odds > 0.6 || odds < 0.45)) buy(odds > 0.6 ? 'sure' : 'weak', b.firm, CHAEBOL_RULES.BID_DAYS);
    }
    if (c.quarrel?.day === day && firmOf(c.quarrel.house)) buy('heirs', firmOf(c.quarrel.house), CHAEBOL_RULES.QUARREL_DAYS);
    for (const d of c.debts) if (d.due - day === CHAEBOL_RULES.WARN_DAYS && c.f[d.to].cash >= d.sum + 5 && firmOf(d.to)) buy('debt', firmOf(d.to), CHAEBOL_RULES.WARN_DAYS);
    if (i % 2 === 0) buy('blind', Object.keys(FIRMS)[Math.floor(dice() * Object.keys(FIRMS).length)], HOUSE_TRIAL.blindDays);
  }
  return { trades: trades.filter(t => t.gain !== null) };
}
/** The trades of one or more worlds by style: { sure: { count, mean, lost, best, worst } }, all in parts of the money put in. */
export function tradeSums(trades) {
  return Object.fromEntries(Object.keys(STYLES).map(style => {
    const rates = trades.filter(t => t.style === style).map(t => t.gain / t.cost);
    return [style, { count: rates.length, mean: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0, lost: rates.length ? rates.filter(r => r < 0).length / rates.length : 0, best: Math.max(...rates, -1), worst: Math.min(...rates, 9) }];
  }));
}
/** Days until a small company has paid for itself: if it is sold again, and if it is kept. Null when it earns nothing. */
export const paybackOf = id => { const t = TRADES[id]; return t.day ? { resale: Math.ceil(t.price * (1 - OWN.RESALE) / t.day), whole: Math.ceil(t.price / t.day) } : null; };
