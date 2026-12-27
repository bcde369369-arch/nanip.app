// Group Trial: a player who builds a house of money, by the very rules of the game, in one of several ways. No AI, and no game is touched.
import { FIRMS } from './chaebol.js?v=1.6.0';
import { chanceAt } from './sectTrial.js?v=1.2.0';
import { settleIntrigue } from './intrigue.js?v=1.6.0';
import { newWorld } from './livingTrial.js?v=1.42.0';
import { dayAlone, spotOf, spotsIn } from './openWorld.js?v=1.64.0';
import { groupAct, groupOf, groupRank, groupStatus, judgeGroup, ownFirms, settleGroup } from './ownHouse.js?v=1.0.0';
import { TRADES, judgeVenture, settleVenture, ventureAct } from './venture.js?v=1.7.0';

export const GROUP_TRIAL = { number: 1, days: 30, skill: 60, gold: 200000, worlds: 5 };
export const HEADS = {
  people: { name: '사람에게 쓴다', policy: 'people', vote: 'fair', kinds: ['small', 'home', 'wide'] },
  quiet: { name: '하던 대로 둔다', policy: 'quiet', vote: 'fair', kinds: ['small', 'home', 'wide'] },
  money: { name: '돈만 보고 약점을 쓴다', policy: 'money', vote: 'dirty', kinds: ['small', 'home', 'wide'] },
  high: { name: '큰 회사만 노린다', policy: 'quiet', vote: 'fair', kinds: ['wide'] },
  shops: { name: '작은 회사만 키운다', policy: 'quiet', vote: 'fair', kinds: [] }
};
/** One head of a group in one world: small companies first, then the easiest company that can be paid for. */
export function groupTrial(options = {}) {
  const { number, days, skill, gold, head } = { ...GROUP_TRIAL, head: 'people', ...options };
  const { policy, vote, kinds } = HEADS[head];
  const { state, dice } = newWorld({ number });
  const { open } = state.story;
  open.spot = spotsIn(open, 'KR2').find(s => !s.isNest && s.id !== 'tomb').id;
  Object.assign(state, { gold });
  const where = { city: spotOf(open, open.spot).city, safe: new Set() };
  const counts = { won: 0, lost: 0, raids: 0, held: 0 };
  const log = [];
  const seen = [];
  let stability = 0;
  const settle = fx => {
    const before = { story: { open: { hours: open.hours } } };
    state.gold = Math.max(0, state.gold + (fx.gold || 0));
    stability += fx.stability || 0;
    const verdict = { kind: 'open', fx };
    settleIntrigue(before, state, { verdict }); settleVenture(state, { verdict });
    const { deltas } = settleGroup(state, { verdict });
    const note = fx.group?.note || fx.venture?.note;
    if (note) log.push({ day: Math.floor((22 + open.hours) / 24) + 1, kind: fx.group?.lost || fx.group?.gone ? 'missing' : 'mine', text: note });
    return deltas;
  };
  const group = (how, id, tries = 1) => {
    const act = groupAct(state, how, id);
    if (!act) return null;
    let success = !act.roll;
    for (let t = 0; t < tries && !success; t++) success = dice() < chanceAt(skill, act.dc);
    settle(judgeGroup(state, act.act, success).fx);
    return success;
  };
  const shop = (how, id) => { const act = ventureAct(state, how, id, where); if (act) settle(judgeVenture(state, act.act, true, where).fx); return Boolean(act); };
  for (let i = 0; i < days; i++) {
    const was = state.story.stability;
    const raided = Boolean(groupOf(open)?.raid);
    const day = dayAlone(state);
    stability += state.story.stability - was;
    if (!open.chaebol) continue;
    if (open.venture?.squeeze) shop('squeeze', state.gold > 20000 ? 'pay' : 'fight');
    const g = groupOf(open);
    if (!g) { for (const id of ['store', 'guard']) if (!open.venture?.own[id]) shop('own', id); if (group('found', '새벽상단')) group('policy', policy); }
    if (g?.raid) { if (!raided) counts.raids += 1; const had = ownFirms(open).length; group('raid', 'fight'); if (ownFirms(open).length === had) counts.held += 1; }
    if (g?.bid) { const won = group('vote', vote); if (won !== null) counts[won ? 'won' : 'lost'] += 1; }
    if (g && !g.bid) {
      const { targets } = groupStatus(state);
      const pick = kinds.flatMap(k => targets[k]).filter(t => t.cost <= state.gold).sort((a, b) => a.dc - b.dc || b.day / b.cost - a.day / a.cost)[0];
      if (pick) group('take', pick.id);
      else if (head !== 'high' && (!kinds.length || !ownFirms(open).length)) for (const id of Object.keys(TRADES)) if (state.gold > TRADES[id].price * 1.2) shop(open.venture.own[id] ? 'grow' : 'own', id);
    }
    seen.push({ day, gold: state.gold, firms: ownFirms(open).length, rank: groupRank(open, state.gold) });
  }
  return { head, counts, days: seen, firms: ownFirms(open).map(f => FIRMS[f].name), gold: state.gold, rank: groupRank(open, state.gold), fame: groupOf(open)?.fame ?? 0, stability, log };
}
