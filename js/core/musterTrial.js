// Muster Trial: the master of one sect in one world where sects and powers fight, by the very rules of the game. No AI, and no game is touched.
import { SECT_IDS, revealSect } from './hiddenSects.js?v=1.9.0';
import { newWorld } from './livingTrial.js?v=1.115.0';
import { isGone, warsOf } from './livingFactions.js?v=1.15.0';
import { dayAlone, powerIds } from './openWorld.js?v=1.130.0';
import { settleClash } from './sectClash.js?v=1.15.0';
import { canMuster, fightsFor, judgeMuster, musterEvent, settleMuster } from './sectMuster.js?v=1.12.0';
import { ruleOf, settleRule } from './sectRule.js?v=1.14.0';

export const MUSTER_TRIAL = { number: 1, days: 30, sect: 'magyo', worlds: 6, steps: 5, loyal: 60 };
/** `own`: only their own fights. `pick`: which of the ways is taken. */
export const LEADERS = {
  stay: { name: '아무 데도 보내지 않는다', ways: [] },
  own: { name: '제 싸움에만 보낸다', ways: ['own'] },
  side: { name: '이길 만한 쪽에 늘 보낸다', ways: ['own', 'side'] },
  guard: { name: '사람들을 지키게 한다', ways: ['guard', 'own'] },
  peace: { name: '물러서고 화해한다', ways: ['peace', 'back', 'guard'] }
};
const oddsIn = note => Number(/→ (\d+)%/.exec(note)?.[1] || 0);
export function musterTrial(options = {}) {
  const { number, days, sect: id, leader } = { ...MUSTER_TRIAL, leader: 'side', ...options };
  const { state } = newWorld({ number });
  const { story } = state;
  const { open } = story;
  Object.assign(story, { bond: 60, stability: 60 });
  open.sects = {};
  for (const x of SECT_IDS) revealSect(state, x, 1); // Everybody's name is known, so that there are fights enough to look at
  Object.assign(open.sects[id], { end: 'mine', step: 3, rule: { loyal: MUSTER_TRIAL.loyal, day: 1, next: 1, idle: 1, order: null, sign: 0, fear: 0, tried: [] } });
  const counts = { sent: 0, won: 0, lost: 0, guarded: 0, calm: 0, fights: 0 };
  const log = [];
  const met = new Set();
  let added = 0;
  let day = 1;
  const run = fx => {
    if (fx.stability) story.stability = Math.max(0, Math.min(100, story.stability + fx.stability));
    const verdict = { kind: 'open', act: { type: 'wait' }, fx, success: true };
    const labels = [settleClash({ turn: state.turn }, state, { verdict, powerIds }), settleMuster(state, { verdict, powerIds }), settleRule(state, state, { verdict, powerIds })].flatMap(s => s.deltas.map(d => d.label));
    for (const label of labels) {
      if (/참전 · 승리/.test(label)) counts.won += 1;
      if (/참전 · 패배/.test(label)) counts.lost += 1;
      if (/참전|편에 섬|싸움에 나섬|지키러 감|전쟁이 끝났다|흔들린다|잃었다|무너졌다/.test(label)) log.push({ day, kind: /패배|흔들|잃었|무너/.test(label) ? 'missing' : 'mine', text: label });
    }
    state.turn += 1;
  };
  for (let i = 0; i < days; i++) {
    const was = story.stability;
    day = dayAlone(state);
    open.event = null;
    for (let n = 0; n < MUSTER_TRIAL.steps; n++) {
      if (!ruleOf(open, id)) { run({}); continue; }
      for (const f of fightsFor(open, id)) met.add(`${f.fight}-${f.ref}-${f.fight === 'clash' ? '' : warsOf(open, f.a).find(w => w.b === f.b || w.a === f.b)?.since}`);
      if (!canMuster(open, id)) { run({}); continue; }
      const event = musterEvent(state, id);
      const { ways } = LEADERS[leader];
      const way = ways.map(how => event.ways.filter(w => w.how === how && (how !== 'side' || oddsIn(w.note) >= 50)).sort((a, b) => oddsIn(b.note) - oddsIn(a.note))[0]).find(Boolean);
      if (!way) { run({}); continue; }
      counts.sent += 1;
      if (way.how === 'guard') counts.guarded += 1;
      if (way.how === 'peace' || way.how === 'back') counts.calm += 1;
      if (way.how === 'peace' || way.how === 'back') log.push({ day, kind: 'mine', text: way.text });
      run(judgeMuster(event, { way, success: true }));
    }
    added += story.stability - was;
  }
  const { rule } = open.sects[id];
  counts.fights = met.size;
  return { leader, counts, over: rule.over || (isGone(open, id) ? 'gone' : null), lastDay: rule.ended || null, loyal: ruleOf(open, id)?.loyal ?? null, power: isGone(open, id) ? 0 : open.powers.f[id]?.power ?? 0, up: state.factions.reduce((sum, f) => sum + (f.id !== id ? f.rep : 0), 0), stability: added, log };
}
