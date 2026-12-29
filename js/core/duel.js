// Duel: the great fights take up to three exchanges. In each the player picks a stance, and two exchanges decide it.
import { getStatMod } from './gameBrain.js';
import { rollAction, successChance, weighAction } from './contest.js?v=1.135.0';
import { holdOf } from './forms.js?v=1.39.0';
import { changePower, powerOf } from './powers.js?v=1.3.0';
import { getScene } from './storyArc.js?v=1.142.0';

const NEEDED = 2;
const EDGE = 4; // For the stance that beats the other side's, and against the one that loses to it

export const STANCES = {
  press: { label: '밀어붙이기', stat: 'PWR', beats: 'feint', desc: '빈틈을 노리는 상대에게 강하다' },
  hold: { label: '버티기', stat: 'VIT', beats: 'press', desc: '밀어붙이는 상대에게 강하다' },
  feint: { label: '빈틈 노리기', stat: 'AGI', beats: 'hold', desc: '버티는 상대에게 강하다' }
};
export const STANCE_IDS = Object.keys(STANCES);
const beaterOf = stance => STANCE_IDS.find(id => STANCES[id].beats === stance);
const edge = (mine, theirs) => (STANCES[mine].beats === theirs ? EDGE : STANCES[theirs].beats === mine ? -EDGE : 0);

const choiceOf = (world, state, meta) => getScene(world, state.story).choices.find(c => c.path === meta.path);

/** The other side's favourite stance when this action is a duel, otherwise null. */
export function duelHabit(world, state, meta) {
  if (!world.story || !state.story?.contests || !meta?.path || meta.skillId || meta.tag === 'explore') return null;
  if (state.story.charge?.sure || getScene(world, state.story).isFinale) return null; // A finishing move ends it at once
  if (state.story.open) return meta.duel || null;
  const choice = choiceOf(world, state, meta);
  return choice?.duel && choice.foe && world.npcs.find(n => n.id === choice.foe)?.stats ? choice.duel : null;
}

export function startDuel(world, state, actionText, meta) {
  const habit = duelHabit(world, state, meta);
  const next = structuredClone(state);
  const foe = world.npcs.find(n => n.id === (meta.foe || choiceOf(world, state, meta).foe));
  next.story.duel = { actionText, meta: { ...meta }, habit, foe: foe.name, rounds: [] };
  return next;
}

/** How likely the other side is to use each stance. It leans on its habit, then learns from the player's last one. */
export function foeLean({ habit, rounds }) {
  const lean = Object.fromEntries(STANCE_IDS.map(id => [id, id === habit ? 0.6 : 0.2]));
  const last = rounds.at(-1);
  if (!last) return lean;
  const answer = beaterOf(last.mine);
  return Object.fromEntries(STANCE_IDS.map(id => [id, lean[id] / 2 + (id === answer ? 0.5 : 0)]));
}

/** Which form is unfolded, by its number, or null. Duels saved before the forms could be chosen say only `true`. */
export const heldForm = duel => (duel?.hold === true ? 0 : duel?.hold?.form ?? null);
/** What is unfolded in this exchange, or null: see holdOf. It goes out when there is nothing left to feed it. */
export function heldNow(state) {
  const index = heldForm(state.story.duel);
  const hold = index !== null && holdOf(state, index);
  return hold?.canUse ? hold : null;
}
/** Unfolds a form for the exchanges to come, or with null fights without one. It may change between any two. Returns a new state. */
export function setHold(state, index) {
  if (!state.story.duel || (index !== null && !holdOf(state, index)?.canUse)) return state;
  const next = structuredClone(state);
  next.story.duel.hold = index === null ? null : { form: index };
  return next;
}
const metaFor = (state, stance, by) => ({ ...state.story.duel.meta, stat: STANCES[stance].stat, skillBonus: by, hold: heldNow(state)?.by || 0 });

/** The exact chance that a stance wins the next exchange, over everything the other side may do. */
export function stanceChance(world, state, stance) {
  const { duel, charge } = state.story;
  if (charge?.sure) return 1;
  const lean = foeLean(duel);
  const { stat, dc, bonus } = weighAction(world, state, duel.actionText, metaFor(state, stance, 0));
  const mine = getStatMod(state.stats?.[stat] ?? 10) + bonus;
  return STANCE_IDS.reduce((sum, theirs) => sum + lean[theirs] * successChance(mine + edge(stance, theirs), dc), 0);
}

export const bestStance = (world, state) => STANCE_IDS.reduce((best, id) => (stanceChance(world, state, id) > stanceChance(world, state, best) ? id : best));

/** Chance to win the whole duel from its first exchange, playing the likeliest stance each time. */
export function duelChance(world, state, actionText, meta) {
  const from = (now, won, lost) => {
    if (won === NEEDED) return 1;
    if (lost === NEEDED) return 0;
    const mine = bestStance(world, now);
    const p = stanceChance(world, now, mine);
    const next = { ...now, story: { ...now.story, duel: { ...now.story.duel, rounds: [...now.story.duel.rounds, { mine }] } } };
    return p * from(next, won + 1, lost) + (1 - p) * from(next, won, lost + 1);
  };
  return from(startDuel(world, state, actionText, meta), 0, 0);
}

/**
 * Plays one exchange. Returns { state, round, roll }, where roll is null until the duel is decided.
 * The deciding roll is an ordinary contest roll with `duel` added, so the rest of the game needs no new rules.
 */
export function playExchange(world, state, stance, rng = Math.random) {
  const next = structuredClone(state);
  const { duel } = next.story;
  const lean = foeLean(duel);
  let at = rng();
  const theirs = STANCE_IDS.find(id => (at -= lean[id]) < 0) || duel.habit;
  const by = edge(stance, theirs);
  const rolled = rollAction(world, state, duel.actionText, metaFor(state, stance, by), rng);
  if (rolled.contest) rolled.contest.reasons = rolled.contest.reasons.map(r => (r.label === '기술' ? { ...r, label: '수 싸움' } : r));
  const held = heldNow(state);
  if (held) {
    changePower(next, powerOf(held.skill), -held.cost);
    if (!heldNow(next)) duel.hold = null;
  }
  const round = { ...(held ? { held: { name: held.form.title, form: held.form.id, index: held.form.index, words: held.match?.words || '', cost: held.cost, power: held.power, isOut: !duel.hold } } : {}), mine: stance, theirs, by, d20: rolled.d20, total: rolled.total, dc: rolled.dc, won: rolled.outcome.includes('success') };
  duel.rounds.push(round);
  const won = duel.rounds.filter(r => r.won).length;
  const lost = duel.rounds.length - won;
  const sure = Boolean(rolled.charge?.sure);
  if (!sure && won < NEEDED && lost < NEEDED) return { state: next, round, rolled, roll: null };
  // Two in a row is a rout, and a third exchange means it was close
  const margin = sure || !lost ? 7 : !won ? -7 : round.won ? 1 : -1;
  const roll = {
    ...rolled,
    outcome: round.won ? 'success' : 'fail',
    outcomeLabel: sure ? '필살기 성공' : `대결 ${round.won ? '승리' : '패배'} ${won}:${lost}`,
    contest: { ...rolled.contest, margin },
    duel: duel.rounds
  };
  return { state: next, round, rolled, roll };
}

/** One line for each exchange, for the record. */
export const duelLines = roll => (roll.duel || []).map((r, i) => `${i + 1}합 ${STANCES[r.mine].label} 대 ${STANCES[r.theirs].label}${r.by ? ` (${r.by > 0 ? '+' : ''}${r.by})` : ''} · ${r.total} 대 ${r.dc} · ${r.won ? '이김' : '짐'}${r.held ? ` · ${r.held.name}, ${r.held.power} -${r.held.cost}` : ''}`);

export function duelDirective(roll) {
  if (!roll?.duel) return '';
  const flow = roll.duel.map((r, i) => `${['처음', '다음', '마지막'][i]}: 주인공은 ${STANCES[r.mine].label}, 상대는 ${STANCES[r.theirs].label}, ${r.won ? '주인공이 앞섰다' : '주인공이 밀렸다'}`).join(' / ');
  const held = roll.duel.filter(r => r.held);
  const names = [...new Set(held.map(r => `‘${r.held.name}’`))].join(', 그다음 ');
  const met = [...new Set(held.map(r => r.held.words).filter(Boolean))].map(w => ` ${w}.`).join('');
  const power = held.length ? `주인공은 ${held.length}합 동안 ${names}의 힘을 펼치고 싸웠다.${met}${held.at(-1).held.isOut ? ' 힘이 다해 마지막에는 꺼졌다.' : ''} ` : '';
  return `이 싸움은 여러 번 맞부딪쳤다. ${power}${flow}. 이 순서대로 싸움의 흐름을 그리되 이 방식 이름을 그대로 옮기지 말고 몸짓으로 보여 줘라.`;
}
