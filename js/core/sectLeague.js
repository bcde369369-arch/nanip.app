// The player's own sects at one table: bound together they march as one, and those who have bad blood quarrel under one roof.
// Harmony decides everything and is always shown. A league breaks only after a sign and days to mend it.
// Pure rules on `open.sects.league`: { ids, harmony, day, rest, fight: { a, b, day } | null }, and `open.sects.apart`: the day a league ended.
import { CLASHES } from './clashStory.js?v=1.0.0';
import { RIVALS, SECTS } from './hiddenSects.js?v=1.9.0';
import { LEAGUE_NEWS, LEAGUE_WORDS } from './leagueStory.js?v=1.0.0';
import { warm } from './livingFactions.js?v=1.16.0';
import { moneyText } from './money.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { RULERS } from './ruleStory.js?v=1.0.0';
import { ruleOf, ruledSects } from './sectRule.js?v=1.16.0';

/** `BOOST`: how much more a league at full harmony brings to a fight than its members one by one. `SMOOTH`: from here on sworn enemies bear each other. */
export const LEAGUE = {
  LEAST: 2, LOYAL: 40, START: 45, DC: 12, BAD_DC: 2, BAD_MOST: 6, BOOST: 0.4, SMOOTH: 40, HATES: 0.5,
  EVERY: 2, DRIFT: -1, BAD: -2, REST: 4, AGAIN: 6, FEAST: 2000, ADD: 5,
  HARMONY: { feast: 10, talk: 15, side: 15, peace: 30, won: 4, lost: -10, even: 1, gone: -10 }, TALK_DC: 12, PEACE_DC: 13,
  COLD: 25, STAY: 5, LOYALTY: { chosen: 5, passed: -12, end: -3, broken: -10, feast: 4 }, TIES: 10
};
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const names = ids => ids.map(id => SECTS[id].name).join(', ');
const isBad = (a, b) => RIVALS[a] === b || [`${a}|${b}`, `${b}|${a}`].some(key => key in CLASHES);
/** Pairs with bad blood, the sworn enemies first. */
export const badPairs = ids => ids.flatMap((a, i) => ids.slice(i + 1).filter(b => isBad(a, b)).map(b => [a, b])).sort((x, y) => Number(RIVALS[y[0]] === y[1]) - Number(RIVALS[x[0]] === x[1]));
/** The league as it stands, with those who still follow the player, or null. */
export function leagueOf(open) {
  const l = open?.sects?.league;
  const ids = l ? l.ids.filter(id => ruleOf(open, id)) : [];
  return ids.length >= LEAGUE.LEAST ? { ...l, ids } : null;
}
/** Those of the league who can go along with `id` now. */
export const matesOf = (open, id) => { const l = leagueOf(open); return l && !l.fight && l.ids.includes(id) ? l.ids.filter(x => x !== id && !ruleOf(open, x).order && !ruleOf(open, x).sign) : []; };
export const boostOf = open => 1 + ((leagueOf(open)?.harmony || 0) / 100) * LEAGUE.BOOST;
const foundDc = ids => LEAGUE.DC + Math.min(LEAGUE.BAD_MOST, badPairs(ids).length * LEAGUE.BAD_DC);
const ready = open => ruledSects(open).filter(id => ruleOf(open, id).loyal >= LEAGUE.LOYAL && !ruleOf(open, id).sign);
const newcomers = open => { const l = leagueOf(open); return l ? ready(open).filter(id => !l.ids.includes(id)) : []; };

/** On the buttons of a scene, in a safe place, when there is something to talk about. */
export function leagueChoices(state, spot) {
  const { open } = state.story;
  if (!spot.safe || !open.sects || open.piece !== null || open.event || open.finale) return [];
  const l = leagueOf(open);
  const day = dayOf(open);
  const note = !l ? (ready(open).length >= LEAGUE.LEAST && day >= (open.sects.apart || 0) ? `세력 연합 · 내 세력 ${ready(open).length}곳을 하나로 묶는다` : '')
    : l.fight ? `세력 연합 · ${names([l.fight.a, l.fight.b])}의 다툼 · ${Math.max(0, LEAGUE.STAY - (day - l.fight.day))}일 남음`
      : day >= l.rest ? `세력 연합 · 화합 ${l.harmony}${newcomers(open).length ? ' · 새로 들어올 세력이 있다' : ''}` : '';
  return note ? [{ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'league' }, text: '내 세력들을 한 탁자에 부른다.', note }] : [];
}
export const canGather = open => Boolean(open.sects) && !open.event && (Boolean(leagueOf(open)) || ready(open).length >= LEAGUE.LEAST);

export function leagueEvent(state) {
  const { open } = state.story;
  const l = leagueOf(open);
  const ids = l ? l.ids : ready(open);
  const { HARMONY, LOYALTY } = LEAGUE;
  const pair = l?.fight && [l.fight.a, l.fight.b];
  const w = { n: names(ids), ...(pair ? { a: SECTS[pair[0]].name, b: SECTS[pair[1]].name, c: RULERS[pair[0]].deputy.name, e: RULERS[pair[1]].deputy.name } : {}) };
  const way = (how, path, note, more = { easy: true }) => { const [text, win, lose = ''] = LEAGUE_WORDS[how].map(t => fill(t, w)); return { text, win, lose, how, path, note, ...more }; };
  const roll = dc => ({ stat: 'INF', dc });
  const feast = LEAGUE.FEAST * ids.length;
  const fresh = newcomers(open);
  const bad = badPairs(ids).length;
  return {
    type: 'sectLeague', title: '한 탁자', text: fill(LEAGUE_WORDS[pair ? 'quarrel' : l ? 'joined' : 'table'], w), habit: 'hold', foe: null,
    ...(pair ? { pair } : {}), ids: l ? fresh : ids,
    ways: pair ? [
      way('peace', 'human', `화합 +${HARMONY.peace}`, roll(LEAGUE.PEACE_DC)),
      ...['a', 'b'].map((how, i) => way(how, 'demon', `화합 +${HARMONY.side}, ${SECTS[pair[i]].name} 충성 +${LOYALTY.chosen}, ${SECTS[pair[1 - i]].name} 충성 ${LOYALTY.passed}`)),
      way('end', 'watcher', `연합을 끝낸다. 모두 충성 ${LOYALTY.end}`)
    ] : l ? [
      ...(fresh.length ? [way('add', 'angel', `${names(fresh)} · 화합 -${LEAGUE.ADD}`)] : []),
      ...(state.gold >= feast ? [way('feast', 'angel', `돈 -${moneyText(feast)}, 화합 +${HARMONY.feast}, 모두 충성 +${LOYALTY.feast}`)] : []),
      way('talk', 'human', `화합 +${HARMONY.talk}`, roll(LEAGUE.TALK_DC)),
      way('end', 'watcher', `연합을 끝낸다. 모두 충성 ${LOYALTY.end}`),
      way('wait', 'watcher', `${LEAGUE.REST}일 뒤에 다시 모인다`)
    ] : [
      way('found', 'human', `함께 싸우면 힘이 더해진다${bad ? ` · 사이 나쁜 짝 ${bad}쌍이 있어 어렵고, 화합이 빨리 준다` : ''}`, roll(foundDc(ids))),
      way('wait', 'watcher', `${LEAGUE.REST}일 뒤에 다시 모인다`)
    ]
  };
}
export function judgeLeague(event, { way, path, success }) {
  if (!success) return { league: { how: 'wait' } };
  const has = how => event.ways.some(w => w.how === how);
  const how = way?.how || (event.pair ? { watcher: 'end', demon: 'a' }[path] || 'peace' : path === 'human' || path === 'angel' ? ['found', 'talk'].find(has) : 'wait');
  return { league: { how, ids: event.ids, ...(event.pair ? { pair: event.pair } : {}) }, ...(how === 'found' ? { deed: { text: `내 세력들을 하나로 묶었다`, good: 1 } } : {}) };
}

/** Those who marched together have come home. Changes `open.sects`, which is a copy already. */
export function leagueBack(open, end, badge) {
  const l = open.sects.league;
  if (!l || !LEAGUE.HARMONY[end]) return;
  const was = l.harmony;
  l.harmony = clamp(was + LEAGUE.HARMONY[end]);
  if (l.harmony !== was) badge(`연합의 화합 ${l.harmony > was ? '+' : ''}${l.harmony - was} (${l.harmony})`, l.harmony > was ? 'pos' : 'neg');
}

/** What was said at the table, and the days that went by. Runs after `settleRule`. Changes `after`; returns { deltas, text }. */
export function settleLeague(after, { verdict }) {
  const deltas = [];
  const texts = [];
  const open = after.story?.open;
  const did = verdict?.kind === 'open' && verdict.fx.league;
  if (verdict?.kind !== 'open' || !open?.sects || (!did && !open.sects.league)) return { deltas, text: '' };
  open.sects = structuredClone(open.sects);
  const { sects } = open;
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  const loyalty = (id, by) => { const r = ruleOf(open, id); if (!r) return; const was = r.loyal; r.loyal = clamp(was + by); if (r.loyal !== was) badge(`${SECTS[id].name} 충성 ${r.loyal > was ? '+' : ''}${r.loyal - was} (${r.loyal})`, by > 0 ? 'pos' : 'neg'); };
  const harmony = by => { const l = sects.league; const was = l.harmony; l.harmony = clamp(was + by); if (l.harmony !== was) badge(`연합의 화합 ${l.harmony > was ? '+' : ''}${l.harmony - was} (${l.harmony})`, by > 0 ? 'pos' : 'neg'); };
  const over = by => { for (const id of sects.league.ids) if (by) loyalty(id, by); sects.league = null; sects.apart = day + LEAGUE.AGAIN; badge('세력 연합이 끝났다', 'neg'); };

  let l = sects.league;
  if (did?.how === 'found' && !l) {
    const ids = did.ids.filter(id => ruleOf(open, id));
    l = sects.league = { ids, harmony: LEAGUE.START, day, rest: day + LEAGUE.REST, fight: null };
    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => warm(open, a, b, LEAGUE.TIES)));
    badge(`세력 연합 · ${names(ids)} · 화합 ${l.harmony}`, 'pos');
  } else if (did?.how === 'wait' && !l) sects.apart = day + LEAGUE.REST;
  else if (did && l) {
    l.rest = day + LEAGUE.REST;
    if (did.how === 'add') { const fresh = did.ids.filter(id => ruleOf(open, id) && !l.ids.includes(id)); l.ids = [...l.ids, ...fresh]; badge(`${names(fresh)}, 연합에 들어옴`, 'pos'); harmony(-LEAGUE.ADD); }
    if (did.how === 'feast') { const sum = LEAGUE.FEAST * l.ids.length; after.gold = Math.max(0, after.gold - sum); badge(`돈 -${moneyText(sum)}`, 'neg'); harmony(LEAGUE.HARMONY.feast); l.ids.forEach(id => loyalty(id, LEAGUE.LOYALTY.feast)); }
    if (did.how === 'talk') harmony(LEAGUE.HARMONY.talk);
    if (['a', 'b', 'peace'].includes(did.how) && l.fight) {
      l.fight = null;
      harmony(LEAGUE.HARMONY[did.how === 'peace' ? 'peace' : 'side']);
      if (did.how !== 'peace') { const [won, lost] = did.how === 'a' ? did.pair : [...did.pair].reverse(); loyalty(won, LEAGUE.LOYALTY.chosen); loyalty(lost, LEAGUE.LOYALTY.passed); }
    }
    if (did.how === 'end') { over(LEAGUE.LOYALTY.end); return { deltas, text: '' }; }
  }
  if (!sects.league) return { deltas, text: '' };

  const left = l.ids.filter(id => ruleOf(open, id));
  if (left.length < l.ids.length) {
    l.ids = left;
    if (left.length < LEAGUE.LEAST) { texts.push(LEAGUE_NEWS.few); over(0); return { deltas, text: texts.join('\n\n') }; }
    texts.push(LEAGUE_NEWS.gone);
    harmony(LEAGUE.HARMONY.gone);
    if (l.fight && ![l.fight.a, l.fight.b].every(id => left.includes(id))) l.fight = null;
  }
  const from = l.day;
  l.day = day;
  if (day > from) {
    const steps = Math.floor(day / LEAGUE.EVERY) - Math.floor(from / LEAGUE.EVERY);
    const by = steps * (LEAGUE.DRIFT + (badPairs(l.ids).length ? LEAGUE.BAD : 0));
    if (by) harmony(by);
  }
  if (!l.fight && l.harmony <= LEAGUE.COLD) {
    const [a, b] = badPairs(l.ids)[0] || [...l.ids].sort((x, y) => ruleOf(open, x).loyal - ruleOf(open, y).loyal);
    l.fight = { a, b, day };
    texts.push(fill(LEAGUE_NEWS.sign, { a: SECTS[a].name, b: SECTS[b].name }));
    badge(`${SECTS[a].name}, ${SECTS[b].name}의 다툼 · ${LEAGUE.STAY}일 안에`, 'neg');
  } else if (l.fight && day - l.fight.day >= LEAGUE.STAY && !open.event) {
    texts.push(fill(LEAGUE_NEWS.broken, { n: names(l.ids) }));
    over(LEAGUE.LOYALTY.broken);
  }
  return { deltas, text: texts.join('\n\n') };
}

const MOODS = [[75, '한 줄로 걷는다'], [50, '같은 상에서 먹는다'], [LEAGUE.COLD + 1, '서로 말을 고른다'], [0, '등을 보고 앉는다']];
/** One line for the notebook, or ''. */
export function leagueWords(state) {
  const { open } = state.story;
  const l = leagueOf(open);
  if (!l) return '';
  return `${names(l.ids)} · 화합 ${l.harmony} · ${MOODS.find(([from]) => l.harmony >= from)[1]}${l.fight ? `. ${names([l.fight.a, l.fight.b])}의 사람들이 다툰다. ${Math.max(0, LEAGUE.STAY - (dayOf(open) - l.fight.day))}일 안에 풀지 않으면 깨진다.` : `. 함께 나가면 힘이 ${Math.round((boostOf(open) - 1) * 100)}% 더해진다.`}`;
}
export const leagueDirective = state => { const words = state.story?.open?.sects ? leagueWords(state) : ''; return words ? `주인공의 세력들이 연합을 이루었다: ${words} 화합과 다툼의 결과는 시스템이 정하니 지어내지 마라.` : ''; };
export const leagueAfter = open => (leagueOf(open) ? ' 긴 탁자는 아직 거기 있다. 의자 다리 밑에 접어 괸 종이도 그대로다. 심부름꾼들은 당신이 없는 날에도 와서 앉았다 간다.' : '');
