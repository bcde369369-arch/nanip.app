// The clock of a game that keeps the time of the real world: an hour there is an hour here, whether anybody plays or not.
// `open.real` = { base, acted, day }: `base` ties the hours of the game to those of the real world, `acted` is the hour of the last thing the player did.
// Pure: whoever calls brings the time. Everybody lives by Korean time, as the hero does.
const HOUR = 3600000;
const KOREA = 9;
export const START_HOUR = 22; // The game begins at ten in the evening, as in openWorld.js

export const isReal = open => Boolean(open?.real);
/** Hours since 1970 in Korea. */
const koreaHours = now => Math.floor(now / HOUR) + KOREA;
/** The hour of the game at a moment of the real world. */
export const hoursAt = (open, now) => koreaHours(now) - open.real.base;
/** The hour and minute in Korea. */
export const minuteOf = now => Math.floor(now / 60000) % 60;

/** Ties a game to the real clock. It goes on from the day it is on, and only waits for the same hour of the day. A game just begun stays on its first day. */
export function startReal(open, now) {
  if (isReal(open)) return false;
  const hour = koreaHours(now) % 24;
  const isNew = open.hours <= 1;
  const ahead = (hour - hourOf(open.hours) + 24) % 24;
  const hours = isNew ? hour - START_HOUR : open.hours + ahead;
  open.real = { base: koreaHours(now) - hours, acted: open.hours };
  if (isNew) { open.hours = hours; open.real.acted = hours; }
  return true;
}
/** From which hour on time has passed for the player: the last thing they did. In a game with its own clock that is simply now. */
export const lastActed = open => (isReal(open) ? open.real.acted : open.hours);
export const dayAt = hours => Math.floor((START_HOUR + hours) / 24) + 1;
export const hourOf = hours => (((START_HOUR + hours) % 24) + 24) % 24;
/** When a day of the game begins, in its hours. */
export const dawnOf = day => (day - 1) * 24 - START_HOUR;

/** How often a thing may still be done today. Only the real clock needs this: elsewhere everything takes its time. */
export const DAILY = { rest: 3, work: 3 };
export function leftToday(open, kind) {
  if (!isReal(open)) return Infinity;
  const { today } = open.real;
  return Math.max(0, DAILY[kind] - (today?.day === dayAt(open.hours) ? today[kind] || 0 : 0));
}
export function countToday(open, kind) {
  if (!isReal(open)) return;
  const day = dayAt(open.hours);
  const today = open.real.today?.day === day ? open.real.today : { day };
  open.real.today = { ...today, [kind]: (today[kind] || 0) + 1 };
}
