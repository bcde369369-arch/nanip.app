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
  {
    id: 'nuak', name: '누악', title: '망각의 사제', nature: '기억을 빼앗는 무형의 사제. 가까이 가면 이름부터 잊는다.',
    size: '키 2.3미터, 어깨 0.8미터, 몸무게 약 27킬로그램. 뼈와 피부만 남은 시체 수준이라 무겁지 않지만 존재가 공허를 짓누른다.',
    form: '검은 수도복처럼 보이지만 실체가 없는 틈이다. 옷자락을 만지면 손이 사라진다. 해골 가면의 틈마다 잊힌 이름이 속삭인다. 가슴 중앙에 붉은 눈이 하나 있어 보는 자의 기억을 조금씩 갉는다.',
    motion: '발을 디디지 않고 미끄러지듯 떠다닌다. 스스로 움직이기보다 주변 현실이 그를 밀어낸다. 시야에 잡히면 심장이 한 박자 느려진다.',
    attack: '붉은 눈에서 파장을 내 핵심 기억(이름, 가족, 존재 이유)을 하나씩 빼앗는다. 송곳 같은 손가락(40센티미터 이상)으로 심장과 두개골을 관통해 기억을 강탈한다. 10미터 안의 사람들의 생각을 끊는 침묵을 내뿜는다.',
    pressure: '가까이 가면 뇌가 비워진다. 이름과 과거가 찬 공기처럼 흘러나가고, 남는 것은 “나는 누구였지?”라는 공포뿐이다.',
    past: '대륙 남부 마브리트 왕국의 수도를 3일 만에 무너뜨렸다. 시민들은 서로의 얼굴과 이름을 잊고 서로를 낯선 이방인으로 여겨 몰살했다. 국왕은 죽을 때 자기 이름조차 기억하지 못했다. 왕국은 ‘기억을 잃은 유령의 나라’로 역사에서 사라졌다.'
  },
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
