// The body of a servant: how much it can take, what it takes for the hero, and how it mends in the scripture.
// A servant has no power of its own. All it does is paid with the hero's 귀력. Only the open world counts this.
import { hasPowers } from './powers.js?v=1.2.0';

/** 체력 by the size of the soul. */
export const BODY = { wisp: 30, grudge: 60, great: 120, king: 220, god: 400 };
export const MEND_HOURS = 24; // From nothing to whole, and how long one that fell cannot be called

export const hasBody = state => Boolean(state.story?.open) && hasPowers(state);
/** { hp, max, wait } now: `wait` hours until one that fell can be called again. */
export function bodyOf(state, servant) {
  const max = BODY[servant.size];
  const rested = servant.awake || servant.since === undefined ? 0 : Math.max(0, state.story.open.hours - servant.since);
  return { hp: Math.min(max, Math.round((servant.hp ?? max) + max * rested / MEND_HOURS)), max, wait: servant.fell ? Math.max(0, MEND_HOURS - rested) : 0 };
}
/** Mends those who walk along while everybody rests. Changes the servant. */
export function mend(servant, hours) {
  if (servant.hp !== undefined) servant.hp = Math.min(BODY[servant.size], Math.round(servant.hp + BODY[servant.size] * hours / MEND_HOURS));
}
/** Half of a wound taken while a servant's power was used falls on the servant. Changes it; returns { hpDelta, deltas } with what is left for the hero. */
export function shareWound(state, skill, hpDelta) {
  const servant = skill?.servant && hpDelta < 0 && hasBody(state) && state.story.souls.servants.find(s => s.id === skill.servant && s.awake);
  if (!servant) return { hpDelta, deltas: [] };
  const { hp } = bodyOf(state, servant);
  const by = Math.min(hp, Math.floor(-hpDelta / 2));
  if (!by) return { hpDelta, deltas: [] };
  servant.hp = hp - by;
  return { hpDelta: hpDelta + by, deltas: [{ label: `${servant.name} 체력 -${by} · 상처를 나누어 받음`, kind: 'neg' }] };
}
