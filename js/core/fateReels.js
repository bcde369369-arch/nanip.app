// Fate Reels: three symbols that turn built-up resolve into a finishing move.
// The odds are fixed and shown. Nothing here can be bought, and no pull is ever wasted.
import { fillPowers } from './powers.js?v=1.2.0';
export const RESOLVE_FULL = 100;
const GAIN = { crit_fail: 50, fail: 35, wounded: 10 };
const OPENS_AT_ACT = 1; // From the awakening on
export const PULL_BONUS = { pair: 6, mixed: 4 };

/** One symbol per path. Three of a kind is that path's finishing move, and each has its price. */
export const ULTIMATES = {
  angel: { symbol: '날개', name: '하늘을 닫는 손', cost: { bond: -6 }, desc: '눈부신 빛이 모든 것을 멈춰 세운다. 대신 딸에 대한 기억 하나가 흐려진다.' },
  demon: { symbol: '뿔', name: '심연의 일격', cost: { stability: -6 }, desc: '검은 힘이 앞을 막는 것을 쓸어버린다. 대신 세상 어딘가가 무너진다.' },
  human: { symbol: '손', name: '아버지의 손', cost: { hp: -15 }, desc: '부서져도 놓지 않는 손이다. 대신 몸이 그 값을 치른다.' },
  watcher: { symbol: '눈', name: '고요한 눈', cost: { bond: -3, stability: -3 }, desc: '모든 움직임이 멎은 듯 보이고, 단 하나의 틈이 드러난다. 대신 마음이 조금 식는다.' }
};
export const REEL_PATHS = Object.keys(ULTIMATES);

/** The path walked most comes up twice as often. With no clear favourite all are alike. */
export function reelWeights(paths) {
  const most = Math.max(...REEL_PATHS.map(p => paths[p]));
  const leaders = REEL_PATHS.filter(p => paths[p] === most);
  return Object.fromEntries(REEL_PATHS.map(p => [p, leaders.length === 1 && p === leaders[0] ? 2 : 1]));
}

/** Exact chances: { triple, pair, mixed, favourite }. */
export function reelOdds(paths) {
  const weights = reelWeights(paths);
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const shares = Object.values(weights).map(w => w / total);
  const triple = shares.reduce((sum, p) => sum + p ** 3, 0);
  const pair = shares.reduce((sum, p) => sum + 3 * p * p * (1 - p), 0);
  return { triple, pair, mixed: 1 - triple - pair, favourite: REEL_PATHS.find(p => weights[p] === 2) || null };
}

const hasReels = state => Number.isInteger(state.story?.resolve); // Games begun before this have none

/** { resolve, open, ready, reason, charge } for the panel, or null when this game has no reels. */
export function reelStatus(state, actIndex) {
  if (!hasReels(state)) return null;
  const { resolve, pulledIn, charge } = state.story;
  const reason = charge ? '다음 행동에 힘이 실립니다.'
    : pulledIn.includes(actIndex) ? '이 막에서는 이미 당겼습니다.'
    : resolve < RESOLVE_FULL ? '실패하거나 다칠수록 차오릅니다.' : '';
  return { resolve, open: actIndex >= OPENS_AT_ACT, ready: actIndex >= OPENS_AT_ACT && !reason, reason, charge: charge || null };
}

/** Three symbols from the same strip. `kind` is 'triple', 'pair' or 'mixed', `path` the symbol that came up most. */
export function spinSymbols(paths, rng = Math.random) {
  const weights = reelWeights(paths);
  const strip = REEL_PATHS.flatMap(p => Array(weights[p]).fill(p));
  const symbols = [0, 1, 2].map(() => strip[Math.floor(rng() * strip.length)]);
  const kinds = new Set(symbols).size;
  return { symbols, kind: ['triple', 'pair', 'mixed'][kinds - 1], path: kinds === 3 ? null : symbols.find((s, i) => symbols.indexOf(s) !== i) };
}

// ----- Fortune: at the great moments the die says whether, and the symbols say how well. They never make anything worse. -----
const FORTUNE = { triple: { hp: 15, mp: 20, bond: 3 }, pair: { mp: 10 }, mixed: {} };
export const FORTUNE_TEXT = {
  win: { triple: '체력 +15, 힘 +20, 유대 +3', pair: '힘 +10', mixed: '덤 없음' },
  lose: { triple: '다치지 않음', pair: '상처가 절반', mixed: '그대로' }
};

/** What the symbols of a great moment change. Returns the new wound and badges; changes the given state. */
export function settleFortune(state, { fortune, won, hpDelta }) {
  if (!fortune) return { hpDelta, deltas: [] };
  const { kind } = fortune;
  if (!won) return { hpDelta: hpDelta < 0 ? (kind === 'triple' ? 0 : kind === 'pair' ? Math.ceil(hpDelta / 2) : hpDelta) : hpDelta, deltas: kind === 'mixed' || hpDelta >= 0 ? [] : [{ label: `세 문양: ${FORTUNE_TEXT.lose[kind]}`, kind: 'pos' }] };
  const { hp = 0, mp = 0, bond = 0 } = FORTUNE[kind];
  state.hp = Math.min(state.maxHp, state.hp + hp);
  fillPowers(state, mp);
  state.story.bond = Math.min(100, state.story.bond + bond);
  return { hpDelta, deltas: kind === 'mixed' ? [] : [{ label: `세 문양: ${FORTUNE_TEXT.win[kind]}`, kind: 'div' }] };
}

export function fortuneDirective(roll) {
  if (!roll?.fortune || roll.fortune.kind === 'mixed') return '';
  const big = roll.fortune.kind === 'triple';
  return roll.outcome.includes('success')
    ? `운까지 따랐다. ${big ? '바라던 것보다 훨씬 큰 것을 얻은' : '바라던 것보다 조금 더 얻은'} 성공으로 써라.`
    : `실패했지만 운이 따랐다. ${big ? '몸은 조금도 다치지 않았다' : '생각보다 덜 다쳤다'}.`;
}

/** Pulls the lever. Returns the new state with `story.charge` set for the next action, or the same state when it is not allowed. */
export function pullReels(state, actIndex, rng = Math.random) {
  if (!reelStatus(state, actIndex)?.ready) return state;
  const { symbols, kind, path } = spinSymbols(state.story.paths, rng);
  const charge = kind === 'triple' ? { symbols, sure: true, path, by: 0 } : { symbols, sure: false, path: null, by: PULL_BONUS[kind] };
  const next = structuredClone(state);
  next.story = { ...next.story, resolve: 0, pulledIn: [...next.story.pulledIn, actIndex], charge };
  return next;
}

/** Fills resolve after a turn, and takes the price of a finishing move. Changes the given state; returns badges. */
export function settleReels(state, { roll, hpDelta, used }) {
  if (!hasReels(state)) return [];
  const story = state.story;
  const deltas = [];
  if (used && story.charge) {
    if (story.charge.sure) {
      const { name, cost } = ULTIMATES[story.charge.path];
      deltas.push({ label: `필살기: ${name}`, kind: 'div' });
      const take = (target, key, label, floor) => {
        if (!cost[key]) return;
        const before = target[key];
        target[key] = Math.max(Math.min(before, floor), before + cost[key]);
        if (target[key] !== before) deltas.push({ label: `${label} ${target[key] - before}`, kind: 'neg' });
      };
      take(story, 'bond', '딸과의 유대', 0);
      take(story, 'stability', '세계 안정', 0);
      take(state, 'hp', '체력', 1); // The price itself never kills
    }
    story.charge = null;
    return deltas;
  }
  const gain = GAIN[roll?.outcome] || (hpDelta < 0 ? GAIN.wounded : 0);
  const before = story.resolve;
  story.resolve = Math.min(RESOLVE_FULL, before + gain);
  if (before < RESOLVE_FULL && story.resolve === RESOLVE_FULL) deltas.push({ label: '절박함이 가득 찼다', kind: 'div' });
  return deltas;
}

/** Tells the AI how the finishing move shows in the text. */
export function reelDirective(charge) {
  if (!charge) return '';
  if (!charge.sure) return '이번 행동에는 벼랑 끝에 몰린 아버지의 절박함이 실렸다. 평소보다 큰 힘이 나온다.';
  const { name, desc } = ULTIMATES[charge.path];
  return `이번 행동은 필살기 ‘${name}’이다. ${desc} 이야기에서 가장 강렬한 순간으로 쓰고, 치른 대가도 보여 줘라.`;
}
