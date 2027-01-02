// When two hidden sects meet: a sign first, then a day on which the player may take a side, save people, make peace or watch.
// Without the player it ends by itself. The rules decide everything; the AI only tells it.
import { seeded } from './soulEngine.js?v=1.9.0';
import { withParticle } from './particles.js?v=1.0.0';
import { CLASHES, CLASH_LOSE, TRACES } from './clashStory.js?v=1.0.0';
import { knownSects, revealSect, sectOf, SECTS } from './hiddenSects.js?v=1.9.0';
import { ruleOf } from './sectRule.js?v=1.16.0';
import { MUSTER, clashOdds, guardsAt, helpFor } from './sectMuster.js?v=1.14.0';
import { isGone, powersOf, sway, warm } from './livingFactions.js?v=1.16.0';

export { CLASHES };
/** `GAP`: days between two clashes. `KNOWN`: days a name has been known. `WAIT`: from the sign to the day. `STAY`: how long it waits for the player before it ends without them. */
export const CLASH = { GAP: 5, KNOWN: 2, CHANCE: 0.2, WAIT: 1, STAY: 5, MEET: 0.5, SIDE_DC: 14, RESCUE_DC: 13, TRUCE_DC: 16, WON: 12, LOST: -16, BOTH: -10, REP: { won: 20, lost: -25, truce: 12, rescue: 5 }, TIES: { fight: -15, truce: 40 } };

/** When one of the two is the player's own sect: what its people think of the way that was taken, and how much easier it is with them. */
export const OWN = { EASIER: 2, side: 10, against: -30, rescue: 0, truce: 3, watch: -12, lost: 0, missed: -8 };

const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const sidesOf = id => id.split('|');
const stateOf = open => open?.sects?.clash || { now: null, last: 0, done: {} };
/** The clash that is coming or going on: { id, a, b, day }, or null. */
export const clashNow = open => stateOf(open).now;

const isStanding = (open, id) => (!sectOf(open, id).end || Boolean(ruleOf(open, id))) && !isGone(open, id);
/** Pairs that can meet now: one of them has been known for a while, and neither has come to its end. Those of which a sign was seen come first. */
export function pairsReady(open) {
  const { done } = stateOf(open);
  const day = dayOf(open);
  const known = knownSects(open).filter(id => day - sectOf(open, id).known >= CLASH.KNOWN);
  const stands = id => isStanding(open, id);
  const all = Object.keys(CLASHES).filter(id => {
    const [a, b] = sidesOf(id);
    return !done[id] && stands(a) && stands(b) && !(ruleOf(open, a) && ruleOf(open, b)) && (known.includes(a) || known.includes(b));
  });
  const seen = all.filter(id => sidesOf(id).every(x => sectOf(open, x).signs));
  return seen.length ? seen : all;
}
/** Whether it breaks out where the player stands. `number` is from 0 to 1. */
export function isClashing(open, number) {
  const now = clashNow(open);
  return Boolean(now && dayOf(open) - now.day >= CLASH.WAIT && number < CLASH.MEET);
}

const words = (text, a, b) => text.replaceAll('{a}', SECTS[a].name).replaceAll('{b}', SECTS[b].name);
export function clashEvent(open) {
  const { id } = clashNow(open);
  const [a, b] = sidesOf(id);
  const story = CLASHES[id];
  const mine = [a, b].find(x => ruleOf(open, x));
  const easier = side => (helpFor(open, 'clash', id, side) ? MUSTER.EASIER : 0) + (side === mine ? OWN.EASIER : 0);
  const guarded = guardsAt(open, 'clash', id).length ? MUSTER.GUARD_EASIER : 0;
  const withUs = by => (by ? ` · 내 사람들이 함께 있어 목표값 -${by}` : '');
  const felt = key => (mine && OWN[key] ? ` · ${SECTS[mine].name} 충성 ${OWN[key] > 0 ? '+' : ''}${OWN[key]}` : '');
  const sideFelt = side => (mine ? felt(side === mine ? 'side' : 'against') : '');
  const way = (key, more) => ({ text: story[key][0], win: story[key][1], lose: CLASH_LOSE[key] ? words(CLASH_LOSE[key], a, b) : '', how: key, ...more });
  const side = (won, lost) => `${SECTS[won].name} 평판 +${CLASH.REP.won}, ${SECTS[lost].name} 평판 ${CLASH.REP.lost}, ${SECTS[lost].name}의 근거지가 약해짐`;
  return {
    type: 'clash', clash: id, title: story.title, text: `── ${withParticle(SECTS[a].name, '과')} ${SECTS[b].name} ──\n\n${story.look}`, habit: 'press',
    foe: { name: '맞은편 선봉', role: '두 무리가 부딪치는 자리의 맨 앞에 선 사람', voice: '싸움 중이라 짧게 말한다', goal: '오늘 상대를 물러나게 한다', stats: { PWR: 15, AGI: 14, VIT: 14, ARC: 14, SNS: 13, INF: 13 } },
    ways: [
      way('a', { path: 'demon', stat: 'PWR', duel: true, dc: CLASH.SIDE_DC - easier(a), note: side(a, b) + withUs(easier(a)) + sideFelt(a) }),
      way('b', { path: 'demon', stat: 'ARC', duel: true, dc: CLASH.SIDE_DC - easier(b), note: side(b, a) + withUs(easier(b)) + sideFelt(b) }),
      way('rescue', { path: 'angel', stat: 'VIT', dc: CLASH.RESCUE_DC - guarded, note: `사람을 구한다${withUs(guarded)}` }),
      way('truce', { path: 'human', stat: 'INF', dc: CLASH.TRUCE_DC - (mine ? OWN.EASIER : 0), note: `싸움을 멈춘다. 두 세력의 마음을 돌려놓기 쉬워짐${withUs(mine ? OWN.EASIER : 0)}${felt('truce')}` }),
      way('watch', { path: 'watcher', easy: true, note: `둘 다 약해짐, 세계 안정 -2${felt('watch')}` })
    ]
  };
}
/** What the day does, beside the words. */
export function judgeClash(event, { way, path, success }) {
  const id = event.clash;
  const [a, b] = sidesOf(id);
  if (!success) return { clash: { id, how: 'lost' } };
  const how = way?.how || { angel: 'rescue', human: 'truce', watcher: 'watch', demon: 'a' }[path] || 'rescue';
  const { REP } = CLASH;
  const names = `${withParticle(SECTS[a].name, '과')} ${SECTS[b].name}`;
  if (how === 'a' || how === 'b') {
    const [won, lost] = how === 'a' ? [a, b] : [b, a];
    return { clash: { id, how, won, lost }, sectRep: { [won]: REP.won, [lost]: REP.lost }, deed: { text: `${withParticle(SECTS[won].name, '과')} 함께 ${withParticle(SECTS[lost].name, '을')} 물리쳤다`, good: 0 } };
  }
  if (how === 'rescue') return { clash: { id, how }, sectRep: { [a]: REP.rescue, [b]: REP.rescue }, stability: 3, way: ['savior', 2], deed: { text: `${names}의 싸움터에서 사람들을 빼냈다`, good: 2 } };
  if (how === 'truce') return { clash: { id, how }, sectRep: { [a]: REP.truce, [b]: REP.truce }, stability: 4, way: ['savior', 3], deed: { text: `${names}의 싸움을 하룻밤 멈추게 했다`, good: 3 } };
  return { clash: { id, how }, stability: -2, way: ['watcher', 2] };
}

/** Signs, days and results. Runs after the sects are settled. Changes `after`; returns { deltas, text }. */
export function settleClash(before, after, { verdict, powerIds }) {
  const deltas = [];
  const texts = [];
  const open = after.story?.open;
  if (verdict?.kind !== 'open' || !open?.sects) return { deltas, text: '' };
  const all = structuredClone(stateOf(open));
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  const shift = (a, b, how, won, lost) => {
    powersOf(open, powerIds(open));
    if (won) { sway(open, won, CLASH.WON); sway(open, lost, CLASH.LOST); } else if (how !== 'truce') { sway(open, a, CLASH.BOTH); sway(open, b, CLASH.BOTH); }
    warm(open, a, b, how === 'truce' ? CLASH.TIES.truce : CLASH.TIES.fight);
  };
  const thought = (id, key) => {
    const mine = sidesOf(id).find(x => ruleOf(open, x));
    if (!mine || !OWN[key]) return;
    open.sects = structuredClone(open.sects);
    const r = ruleOf(open, mine);
    r.loyal = Math.max(0, Math.min(100, r.loyal + OWN[key]));
    badge(`${SECTS[mine].name} 충성 ${OWN[key] > 0 ? '+' : ''}${OWN[key]} (${r.loyal})`, OWN[key] > 0 ? 'pos' : 'neg');
  };
  /** By the stronger one, but nobody is sure of it. */
  const byThemselves = id => {
    const [a, b] = sidesOf(id);
    powersOf(open, powerIds(open));
    const [won, lost] = seeded(open.seed, 790000 + day) < clashOdds(open, id, a) ? [a, b] : [b, a];
    shift(a, b, 'alone', won, lost);
    all.done[id] = { how: 'alone', won, lost, day };
    all.now = null;
    all.last = day;
    return won;
  };

  const did = verdict.fx.clash;
  if (did && all.now?.id === did.id) {
    const [a, b] = sidesOf(did.id);
    for (const x of [a, b]) if (!sectOf(open, x).known) { // Those who fight in the open can be seen
      const shown = revealSect(after, x, day);
      texts.push(shown.text);
      badge(shown.label, 'pos');
    }
    for (const [x, by] of Object.entries(verdict.fx.sectRep || {})) {
      const f = after.factions.find(y => y.id === x);
      if (f) { f.rep = Math.max(-100, Math.min(100, f.rep + by)); badge(`${f.name} ${by > 0 ? '+' : ''}${by}`, by > 0 ? 'pos' : 'neg'); }
    }
    if (did.how === 'lost') {
      const won = byThemselves(did.id);
      badge(`${withParticle(SECTS[won].name, '이')} 이겼다. 당신 없이`, 'neg');
    } else {
      shift(a, b, did.how, did.won, did.lost);
      all.done[did.id] = { how: did.how, day, ...(did.won ? { won: did.won, lost: did.lost } : {}) };
      all.now = null;
      all.last = day;
      thought(did.id, did.won ? (ruleOf(open, did.won) ? 'side' : 'against') : did.how);
      if (did.lost) badge(`${SECTS[did.lost].name}의 근거지가 약해짐`, 'div');
      if (did.how === 'truce') badge('두 세력이 서로의 말을 들음', 'pos');
      if (did.how === 'watch') badge('두 세력이 함께 약해짐', 'div');
    }
  } else if (all.now) {
    const { id } = all.now;
    const [a, b] = sidesOf(id);
    const isOver = [a, b].some(x => !isStanding(open, x));
    if (isOver) all.now = null; // One of them is no more
    else if (day - all.now.day >= CLASH.STAY && open.event?.type !== 'clash') {
      const isAway = helpFor(open, 'clash', id, a) + helpFor(open, 'clash', id, b) > 0;
      const won = byThemselves(id);
      if (!isAway) thought(id, 'missed');
      open.news = [{ day, text: `어느 도시에서 밤새 이상한 싸움이 있었다고 한다. 아침에 가 보니 ${TRACES[won]}.`, big: true }, ...(open.news || [])].slice(0, 16);
      badge('보지 못한 싸움이 끝났다', 'neg');
    }
  } else if (!open.event && !open.finale && open.piece === null && !verdict.fx.sect && day - all.last >= CLASH.GAP && seeded(open.seed, 791000 + before.turn) < CLASH.CHANCE) {
    const ready = pairsReady(open);
    const id = ready[Math.floor(seeded(open.seed, 792000 + before.turn) * ready.length)];
    if (id) {
      all.now = { id, day };
      texts.push(`── 폭풍 전 ──\n\n${CLASHES[id].omen}`);
      badge('두 무리가 곧 부딪친다 · 내일부터', 'div');
    }
  }
  open.sects = { ...open.sects, clash: all };
  return { deltas, text: texts.join('\n\n') };
}

const HOW = { rescue: '당신은 사람들을 구했다', truce: '당신이 하룻밤 멈추게 했다', watch: '당신은 지켜보았다', back: '당신의 사람들이 물러섰다' };
/** For the notebook: { now, past: [text] }. Those whose name is not known stay without one. */
export function clashStatus(open) {
  const { now, done } = stateOf(open);
  const nameOf = id => (sectOf(open, id).known ? SECTS[id].name : '이름 모를 무리');
  const pair = id => { const [a, b] = sidesOf(id).map(nameOf); return `${withParticle(a, '과')} ${b}`; };
  return {
    now: now ? `${withParticle(pair(now.id), '이')} 곧 부딪친다. 바깥을 다니다 보면 마주칠 것이다. ${Math.max(0, CLASH.STAY - (dayOf(open) - now.day))}일 안에 만나지 못하면 저희끼리 끝난다.` : '',
    past: Object.entries(done).map(([id, d]) => `${pair(id)} · ${d.won ? `${withParticle(nameOf(d.won), '이')} 이겼다${d.how === 'alone' ? '' : '. 당신이 도왔다'}` : HOW[d.how]}`)
  };
}
export function clashDirective(state) {
  const open = state.story?.open;
  const now = clashNow(open);
  if (!now) return '';
  const known = sidesOf(now.id).filter(id => sectOf(open, id).known).map(id => SECTS[id].name);
  return `${withParticle(known.join(', ') || '숨은 세력', '이')} 다른 무리와 곧 부딪치려 한다. 거리의 긴장으로만 비치고, 싸움의 시작과 끝은 시스템이 정하니 지어내지 마라.`;
}
