// League Trial: the master of three sects in one world, with and without a table for them, by the very rules of the game. No AI, and no game is touched.
import { SECTS, SECT_IDS, revealSect } from './hiddenSects.js?v=1.9.0';
import { newWorld } from './livingTrial.js?v=1.123.0';
import { isGone } from './livingFactions.js?v=1.15.0';
import { dayAlone, powerIds } from './openWorld.js?v=1.138.0';
import { settleClash } from './sectClash.js?v=1.15.0';
import { canGather, judgeLeague, leagueEvent, leagueOf, settleLeague } from './sectLeague.js?v=1.11.0';
import { canMuster, judgeMuster, musterEvent, settleMuster } from './sectMuster.js?v=1.12.0';
import { ruleOf, ruledSects, settleRule } from './sectRule.js?v=1.14.0';
import { chanceAt } from './sectTrial.js?v=1.83.0';

/** Three who can stand each other, three with bad blood, and three with sworn enemies among them. */
export const TRIOS = { calm: { name: '사이가 나쁘지 않은 셋', ids: ['magyo', 'hyeolgyo', 'light'] }, bad: { name: '사이 나쁜 짝이 낀 셋', ids: ['magyo', 'hyeolgyo', 'yasu'] }, sworn: { name: '원수가 낀 셋', ids: ['light', 'yeok', 'magyo'] } };
export const LEAGUE_TRIAL = { number: 1, days: 30, trio: 'sworn', worlds: 5, steps: 4, loyal: 65, skill: 60, gold: 100000 };
export const TABLES = {
  apart: { name: '따로 부린다' },
  care: { name: '묶고 자주 모은다', binds: true, meets: true },
  loose: { name: '묶기만 하고 두고 본다', binds: true },
  feast: { name: '묶고 돈으로 달랜다', binds: true, meets: true, pays: true }
};
const oddsIn = note => Number(/→ (\d+)%/.exec(note)?.[1] || 0);
export function leagueTrial(options = {}) {
  const { number, days, trio, table, skill, gold } = { ...LEAGUE_TRIAL, table: 'care', ...options };
  const { binds, meets, pays } = TABLES[table];
  const { state, dice } = newWorld({ number });
  const { story } = state;
  const { open } = story;
  const { ids } = TRIOS[trio];
  state.gold = gold;
  open.sects = {};
  for (const x of SECT_IDS) revealSect(state, x, 1); // Everybody's name is known, so that there are fights enough to look at
  for (const id of ids) Object.assign(open.sects[id], { end: 'mine', step: 3, rule: { loyal: LEAGUE_TRIAL.loyal, day: 1, next: 1, idle: 1, order: null, sign: 0, fear: 0, tried: [] } });
  const counts = { sent: 0, together: 0, won: 0, lost: 0, quarrels: 0, mended: 0, broken: 0 };
  const log = [];
  let day = 1;
  let harmony = 0;
  let bound = 0;
  const run = fx => {
    if (fx.stability) story.stability = Math.max(0, Math.min(100, story.stability + fx.stability));
    const verdict = { kind: 'open', act: { type: 'wait' }, fx, success: true };
    const said = [settleClash({ turn: state.turn }, state, { verdict, powerIds }), settleMuster(state, { verdict, powerIds }), settleRule(state, state, { verdict, powerIds }), settleLeague(state, { verdict })];
    for (const { label } of said.flatMap(s => s.deltas)) {
      if (/참전 · 승리/.test(label)) counts.won += 1;
      if (/참전 · 패배/.test(label)) counts.lost += 1;
      if (/의 다툼/.test(label)) counts.quarrels += 1;
      if (/연합이 끝났다/.test(label)) counts.broken += 1;
      if (/참전|연합|다툼|흔들린다|잃었다|무너졌다/.test(label) && !/화합 [-+]/.test(label)) log.push({ day, kind: /패배|흔들|잃었|무너|다툼|끝났/.test(label) ? 'missing' : 'mine', text: label });
    }
    state.turn += 1;
  };
  const roll = way => !way.stat || dice() < chanceAt(skill, way.dc);
  for (let i = 0; i < days; i++) {
    day = dayAlone(state);
    open.event = null;
    for (let n = 0; n < LEAGUE_TRIAL.steps; n++) {
      const l = leagueOf(open);
      if (binds && canGather(open) && (l ? l.fight ? meets : meets && day >= l.rest : day >= (open.sects.apart || 0))) {
        const event = leagueEvent(state);
        const way = (l?.fight ? ['peace'] : l ? pays ? ['add', 'feast', 'talk'] : ['add', 'talk'] : ['found']).map(how => event.ways.find(w => w.how === how)).find(Boolean);
        const success = roll(way) || roll(way); // A second try at the same table, as in the game
        if (success && l?.fight) counts.mended += 1;
        run(judgeLeague(event, { way, success }));
        continue;
      }
      const id = ruledSects(open).find(x => canMuster(open, x));
      if (!id) { run({}); continue; }
      const event = musterEvent(state, id);
      const best = how => event.ways.filter(w => w.how === how && (how === 'own' || oddsIn(w.note) >= 50)).sort((a, b) => oddsIn(b.note) - oddsIn(a.note))[0];
      const way = best('all') || best('own') || best('side');
      if (!way) { run({}); continue; }
      counts[way.how === 'all' ? 'together' : 'sent'] += 1;
      run(judgeMuster(event, { way, success: true }));
    }
    const l = leagueOf(open);
    if (l) { harmony += l.harmony; bound += 1; }
  }
  const still = ruledSects(open);
  return { table, counts, still: still.length, bound, harmony: bound ? Math.round(harmony / bound) : null, loyal: still.length ? Math.round(still.reduce((sum, id) => sum + ruleOf(open, id).loyal, 0) / still.length) : null, power: ids.reduce((sum, id) => sum + (isGone(open, id) || !ruleOf(open, id) ? 0 : open.powers.f[id]?.power ?? 0), 0), gold: state.gold, names: ids.map(id => SECTS[id].name), log };
}
