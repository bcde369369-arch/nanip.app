// The 108 beasts: each sleeps sealed somewhere in the world, wakes one game month after another, and then lives on its own.
// Pure and seeded: the same world seed always gives the same wakings. AI writes the news; these rules decide the numbers.
// Placeholder beasts: only 누악 is the author's; the other two are drafts to be replaced when the 108 list is written.

import { seeded } from './soulEngine.js';
import { CITIES } from './earthAtlas.js';

export const BEASTS_TOTAL = 108;
export const DAY = 24;          // game hours in a day (the clock in realClock.js)
export const MONTH_DAYS = 30;   // one month of game time = 30 game days
export const MAX_LEVEL = 10;

// Only the first beasts are written; the rest are added by the author. Order is the order they wake.
export const BEASTS = [
  { id: 'nuak', name: '누악', nature: '기억을 빼앗는 무형의 사제. 가까이 가면 이름부터 잊는다.' },
  { id: 'beast2', name: '짐승 2 (임시)', nature: '임시 설정' },
  { id: 'beast3', name: '짐승 3 (임시)', nature: '임시 설정' }
];

// Which game day a beast wakes on: one per month, in list order. Beast k wakes on day k*30 + 1.
export const wakeDay = index => index * MONTH_DAYS + 1;

// Where a beast is sealed at the start: a seeded city of the atlas.
export const sealCity = (seed, index) => CITIES[Math.floor(seeded(seed, index * 7 + 1) * CITIES.length) % CITIES.length];

// A beast that has woken. `alive` is final once false.
export const wake = (seed, index) => {
  const beast = BEASTS[index];
  if (!beast) return null;
  return { id: beast.id, index, city: sealCity(seed, index).id, level: 1, age: 0, fed: 0, alive: true, wounds: 0 };
};

// One game day for a living beast. Returns { beast, news } — news is a list of short facts, no prose.
export function beastDay(seed, beast, day) {
  if (!beast.alive) return { beast, news: [] };
  const news = [];
  const next = { ...beast, age: beast.age + 1 };
  // Hunger: on some days the beast finds prey.
  if (seeded(seed, next.index * 9973 + day) < 0.3) { next.fed += 1; news.push('feed'); }
  // Growth: once a month, a beast that has eaten grows more likely to rise a level.
  if (next.age % MONTH_DAYS === 0) {
    const chance = Math.min(0.9, 0.5 + 0.03 * next.fed);
    if (seeded(seed, next.index * 131 + next.age) < chance && next.level < MAX_LEVEL) {
      next.level += 1;
      news.push('grow');
    }
  }
  // A beast dies of age only after its second year and never before, so growth is not wasted.
  if (next.age > MONTH_DAYS * 24 && seeded(seed, next.index * 17 + day) < 0.02) {
    next.alive = false;
    news.push('die');
  }
  return { beast: next, news };
}

// A hunter attacks. Strength decides: stronger hunters kill, weaker ones only wound the beast.
export function hunt(beast, hunterPower) {
  if (!beast.alive) return { beast, outcome: 'gone' };
  if (hunterPower >= beast.level * 10) return { beast: { ...beast, alive: false }, outcome: 'killed' };
  return { beast: { ...beast, wounds: beast.wounds + 1 }, outcome: 'wounded' };
}
