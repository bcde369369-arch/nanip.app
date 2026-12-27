// The clock of a game that goes on by itself: one hour of the real world is four of the game, so a day there is six hours here, whether anybody plays or not.
// `open.real` = { at, acted, minute }: `at` is the moment of the real world that would be hour 0 of the game, `acted` the hour of the last thing the player did.
// Long things (a road, a sleep, a day's work) move the clock ahead by what they take. Pure: whoever calls brings the time.
const HOUR = 3600000;
export const RATE = 4; // Hours of the game in one of the real world
const STEP = HOUR / RATE; // How long an hour of the game lasts
export const START_HOUR = 22; // The game begins at ten in the evening, as in openWorld.js

export const isReal = open => Boolean(open?.real);
/** Whether the clock is tied to the real world at the pace of today. */
export const isTied = open => typeof open?.real?.at === 'number';
/** The hour of the game at a moment of the real world, and the minute of it. */
export const hoursAt = (open, now) => Math.floor((now - open.real.at) / STEP);
export const minuteAt = (open, now) => { const part = (now - open.real.at) % STEP; return Math.floor((part < 0 ? part + STEP : part) / (STEP / 60)); };

/** Ties a game to the clock. It goes on from the day and hour it is at. */
export function startReal(open, now) {
  if (isTied(open)) return false;
  // For one day the clock went hour by hour with that of Korea: what went by since then still counts
  const gone = isReal(open) ? Math.max(0, Math.floor(now / HOUR) + 9 - open.real.base - open.hours) : 0;
  open.real = { at: now - (open.hours + gone * RATE) * STEP, acted: open.real?.acted ?? open.hours };
  return true;
}
/** What the player does takes `by` hours, all at once. */
export function moveClock(open, by) { if (isTied(open)) open.real.at -= by * STEP; else open.real.base -= by; }
/** From which hour on time has passed for the player: the last thing they did. In a game with its own clock that is simply now. */
export const lastActed = open => (isReal(open) ? open.real.acted : open.hours);
export const dayAt = hours => Math.floor((START_HOUR + hours) / 24) + 1;
export const hourOf = hours => (((START_HOUR + hours) % 24) + 24) % 24;
/** When a day of the game begins, in its hours. */
export const dawnOf = day => (day - 1) * 24 - START_HOUR;
