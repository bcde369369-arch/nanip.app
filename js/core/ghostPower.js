// What it takes to keep the dead around: 귀력 by the hour, for calling, and for every power they use.
// The bigger the soul and the higher its level, the more it takes; the closer it stands to its master, the less.
// Everything is reckoned here, and every page and panel asks this file. Only the open world counts it. No AI.
import { isWillful } from './demonGrowth.js?v=1.2.0';
import { hasPowers } from './powers.js?v=1.3.0';
import { creatureOf, hasBody, levelOf } from './servantBody.js?v=1.9.0';

export const GHOST = {
  base: { wisp: 5, grudge: 8, great: 12, king: 16, god: 20 }, // An hour, for a soul that has grown to Lv.11
  first: 0.6, each: 0.04, most: 2, // A small body eats little: the part at the first level, for each level, and at the most
  loyal: 0.5, // One that follows willingly
  call: 1, // So many hours are paid for the calling itself
  use: { each: 0.02, most: 1.5, loyal: 0.85, willful: 1.25 }, // Its own power
  stay: 2, again: 0.6, // How many hours a summoned beast stays near, and what the next order costs while it does
  low: 3, // So many hours before the end a warning comes
  quiet: 0.02, least: 2 // The part of all 귀력 that comes back in an hour with nobody out
};

const byLevel = (level, first, each, most) => Math.min(most, first + each * (level - 1));

/** 귀력 an hour for one servant. */
export const drainOf = servant => Math.max(1, Math.ceil(GHOST.base[servant.size] * byLevel(levelOf(servant), GHOST.first, GHOST.each, GHOST.most) * (servant.loyal ? GHOST.loyal : 1) - 1e-9));
/** 귀력 for calling it out of the scripture. */
export const callPrice = servant => drainOf(servant) * GHOST.call;
/** What has to be there before it can be called: the calling and its first hour. */
export const callNeeds = servant => callPrice(servant) + drainOf(servant);
export const quietGain = max => Math.max(GHOST.least, Math.round(max * GHOST.quiet));

/** What a use of this ability costs against its plain price: { rate, parts: [{ label, by }] }. 1 for all that no creature does. */
export function useRate(state, skill) {
  const who = skill && hasPowers(state) && hasBody(state) ? creatureOf(state, skill) : null;
  if (!who) return { rate: 1, parts: [] };
  const { use } = GHOST;
  const parts = [{ label: `Lv.${levelOf(who)}`, by: byLevel(levelOf(who), 1, use.each, use.most) }];
  if (skill.servant && who.loyal) parts.push({ label: '진심으로 따름', by: use.loyal });
  if (skill.servant && isWillful(state, who)) parts.push({ label: '명령을 제 식대로 풀이함', by: use.willful });
  if (staysFor(state, skill)) parts.push({ label: '아직 곁에 남아 있음', by: GHOST.again });
  return { rate: parts.reduce((n, p) => n * p.by, 1), parts: parts.filter(p => p.by !== 1) };
}

/** The hours a summoned beast is still near. 0 when it is gone, or when this is no beast. */
export function staysFor(state, skill) {
  const until = !skill?.servant && skill?.beast?.until;
  return until && !skill.beast.fell ? Math.max(0, until - state.story.open.hours) : 0;
}
/** After a beast was called: it stays near for a while. Changes the skill. */
export function keepNear(state, skill) {
  if (!skill || skill.servant || !hasBody(state)) return;
  const who = creatureOf(state, skill, true);
  if (who) who.until = state.story.open.hours + GHOST.stay;
}

/** Who goes back first when it is not enough: one that is held by force, the one that likes its master least, the one that eats most. */
const firstToGo = list => [...list].sort((a, b) => Number(Boolean(a.loyal)) - Number(Boolean(b.loyal)) || (a.heart || 0) - (b.heart || 0) || drainOf(b) - drainOf(a))[0];
export const sumOf = list => list.reduce((sum, s) => sum + drainOf(s), 0);

/**
 * `hours` with these servants out and `now` 귀력: { left, stay, gone: [{ servant, after }] }. Each hour is paid before it begins; who cannot be paid for goes back.
 * `isKept`: the last one never leaves (the guide under the temple).
 */
export function passHours(servants, now, hours, isKept = false) {
  let stay = [...servants];
  let left = now;
  const gone = [];
  for (let at = 0; at < hours && stay.length; at++) {
    const part = Math.min(1, hours - at);
    while (stay.length > (isKept ? 1 : 0) && sumOf(stay) * part > left) {
      const servant = firstToGo(stay);
      stay = stay.filter(s => s !== servant);
      gone.push({ servant, after: at });
    }
    left = Math.max(0, left - sumOf(stay) * part);
  }
  if (left <= 0 && !isKept) { gone.push(...stay.map(servant => ({ servant, after: hours }))); stay = []; }
  return { left: Math.round(left), stay, gone };
}
