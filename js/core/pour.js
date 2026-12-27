// Pouring power into a form (공력 싣기), and the practice of each form (숙련). Only numbers and words; forms.js puts them to use.
// A form is the technique and 공력 is what makes it real: with too little it is a shadow, with more it hits harder, but at a growing price.

/** `times`: the price, `by`: what it adds to the roll. Everything (`all`) adds by how many times the price is in it. */
export const LOADS = {
  once: { name: '보통', times: 1, by: 0, about: '정해진 만큼 쓴다' },
  twice: { name: '두 배', times: 2.2, by: 2, about: '2.2배를 쓰고 보정 +2, 실패해도 상처가 절반' },
  all: { name: '전부', times: 0, by: 3, about: '남은 힘을 모두 쓰고 보정 +3~5, 실패해도 상처가 절반' }
};
export const LOAD_IDS = Object.keys(LOADS);
/** From how many times the price on everything adds how much. Below the first it cannot be chosen. */
export const ALL_STEPS = [[2.5, 3], [5, 4], [8, 5]];
/** Too little power: half of the price is still something. */
export const HOLLOW = { half: -4, less: -8, strain: 3 };
/** Unfolded in a duel: added to every exchange, with the depth of the art, for as long as the power lasts. */
export const HOLD = { by: 2, most: 5 }; // A stronger form may go beyond `most` by half of what it adds

/** `from`: how often the form has been used. */
export const MASTERY = [
  { name: '입문', from: 0, saving: 0, by: 0 },
  { name: '익숙', from: 3, saving: 8, by: 0 },
  { name: '능숙', from: 8, saving: 15, by: 1 },
  { name: '통달', from: 18, saving: 25, by: 2 }
];

/** How often a form was used. Before forms were counted every use was one of the first form. */
export const usesOf = (skill, index = 0) => (skill?.formUses ? skill.formUses[index] || 0 : index ? 0 : skill?.uses || 0);
export function masteryOf(skill, index = 0) {
  const uses = usesOf(skill, index);
  const at = MASTERY.filter(m => m.from <= uses).length - 1;
  return { ...MASTERY[at], level: at, uses, next: MASTERY[at + 1] || null };
}

/** One more use. `was` is the ability before this turn, `skill` the one to change. Returns the new mastery when it rose, or null. */
export function practiseForm(was, skill, index = 0) {
  const before = masteryOf(was, index);
  const uses = Array.from({ length: Math.max(4, index + 1) }, (_, i) => usesOf(was, i));
  uses[index] += 1;
  skill.formUses = uses;
  const after = masteryOf(skill, index);
  return after.level > before.level ? after : null;
}

/**
 * What is really spent and what it does: { cost, by, isHollow, canUse, load }. `price`: the ordinary price, `now`: what is left.
 */
export function pour(price, now, load = 'once') {
  const id = LOADS[load] ? load : 'once';
  if (id === 'all') {
    const step = ALL_STEPS.filter(([times]) => now >= price * times).at(-1);
    return { load: id, cost: now, by: step?.[1] || 0, isHollow: false, canUse: Boolean(step) && now > 0 };
  }
  const cost = Math.round(price * LOADS[id].times);
  if (now >= cost) return { load: id, cost, by: LOADS[id].by, isHollow: false, canUse: true };
  if (id === 'twice') return { load: id, cost, by: 0, isHollow: false, canUse: false };
  return { load: id, cost, by: now * 2 >= price ? HOLLOW.half : HOLLOW.less, isHollow: true, canUse: now > 0 };
}
