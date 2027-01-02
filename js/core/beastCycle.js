// The 108 beasts: each sleeps sealed somewhere in the world, wakes one game month after another, and then lives on its own.
// Pure and seeded: the same world seed always gives the same wakings. AI writes the news; these rules decide the numbers.
// Placeholder beasts: only 누악 is the author's; the other two are drafts to be replaced when the 108 list is written.

import { seeded } from './soulEngine.js';
import { CITIES, distanceKm, getCity } from './earthAtlas.js';

export const BEASTS_TOTAL = 108;
export const DAY = 24;          // game hours in a day (the clock in realClock.js)
export const MONTH_DAYS = 30;   // one month of game time = 30 game days
export const MAX_LEVEL = 100;
export const MIND_LEVEL = 30; // From this level a beast is intelligent: it can gather a band of its own.

// Only the first beasts are written; the rest are added by the author. Order is the order they wake.
export const BEASTS = [
  { id: 'argash', name: '아르가쉬', nature: '1번. 기존 argash.js가 따로 움직인다.', owner: 'argash' },
  {
    id: 'nuak', image: '/assets/beast/nuak.webp', name: '누악', title: '망각의 사제', nature: '기억을 빼앗는 무형의 사제. 가까이 가면 이름부터 잊는다.',
    size: '키 2.3미터, 어깨 0.8미터, 몸무게 약 27킬로그램. 뼈와 피부만 남은 시체 수준이라 무겁지 않지만 존재가 공허를 짓누른다.',
    form: '검은 수도복처럼 보이지만 실체가 없는 틈이다. 옷자락을 만지면 손이 사라진다. 해골 가면의 틈마다 잊힌 이름이 속삭인다. 가슴 중앙에 붉은 눈이 하나 있어 보는 자의 기억을 조금씩 갉는다.',
    motion: '발을 디디지 않고 미끄러지듯 떠다닌다. 스스로 움직이기보다 주변 현실이 그를 밀어낸다. 시야에 잡히면 심장이 한 박자 느려진다.',
    attack: '붉은 눈에서 파장을 내 핵심 기억(이름, 가족, 존재 이유)을 하나씩 빼앗는다. 송곳 같은 손가락(40센티미터 이상)으로 심장과 두개골을 관통해 기억을 강탈한다. 10미터 안의 사람들의 생각을 끊는 침묵을 내뿜는다.',
    pressure: '가까이 가면 뇌가 비워진다. 이름과 과거가 찬 공기처럼 흘러나가고, 남는 것은 “나는 누구였지?”라는 공포뿐이다.',
    past: '대륙 남부 마브리트 왕국의 수도를 3일 만에 무너뜨렸다. 시민들은 서로의 얼굴과 이름을 잊고 서로를 낯선 이방인으로 여겨 몰살했다. 국왕은 죽을 때 자기 이름조차 기억하지 못했다. 왕국은 ‘기억을 잃은 유령의 나라’로 역사에서 사라졌다.'
  },
  {
    id: 'bezrok', image: '/assets/beast/bezrok.webp', name: '베즈로크', title: '핏물의 군주', nature: '흡수한 사람들의 피로 이루어진 핏물 괴체. 닿은 것을 묶고 녹인다.',
    size: '상반신 약 5.4미터. 핏물 하반신은 퍼질 때 반경 25미터까지 닿는다. 육체 질량만 18톤 이상이고, 핏물을 더하면 가늠할 수 없다.',
    form: '살가죽이 없다. 근육과 피, 고름이 뒤엉켜 붉은 액체를 뿜는다. 얼굴은 없고, 심장처럼 부푼 중심에서 비명 지르는 얼굴 수십 개가 끊임없이 부화한다. 팔은 두껍고 길며 손톱 대신 뼈 가시가 솟는다.',
    motion: '걸을 때마다 핏물 웅덩이가 지면을 덮고, 땅이 부풀어 썩어 무너진다. 하반신 핏물은 스스로 움직여 주변 생명체를 붙잡는다.',
    attack: '팔을 휘둘러 파열 충격을 준다. 팔이 지난 자리의 핏물 틈이 열려 몸을 빨아들인다. 독성 안개를 퍼뜨려 호흡과 피부로 들어간 것을 안에서부터 썩게 한다. 웅덩이에서 흡수한 사람들의 형태를 뒤틀어 새 사체 괴물을 만든다.',
    pressure: '숨을 쉬면 폐 안까지 썩은 피비린내가 찬다. 살이 스스로 썩어 가고 핏줄이 기어 다니는 환각이 든다. 머릿속에서 “너는 이미 먹혔다”는 소리가 울린다.',
    past: '대륙 동부 델리아 평원에서 병사 30만 명의 피를 빨아들여 핏물 대지를 만들었다. 싸운 병사들의 시체는 하나의 핏물 괴체가 되었고, 그 땅은 수백 년 동안 풀 한 포기 자라지 않는 황무지가 되었다.'
  },
  {
    id: 'cytril', image: '/assets/beast/cytril.webp', name: '시트릴', title: '잠식하는 달', erases: true, nature: '하늘에 떠 있는 반달. 그림자가 닿은 것은 기억과 기록까지 지워진다.',
    size: '반달 전체 길이 약 13미터, 두께 약 3.5미터. 크기와 위치가 보이지 않게 끊임없이 바뀐다.',
    form: '검고 매끄러운 흑요석 표면. 안쪽에는 고통받는 영혼들의 잔상이 소용돌이친다. 양 끝은 실처럼 가늘어져 하늘에 실금처럼 퍼진다.',
    motion: '스스로 움직이지 않는다. 세계가 그의 위치를 조정해, 시야 바깥에 있다가 어느 순간 정중앙에 있다.',
    attack: '그림자가 닿은 영역의 모든 것을 지운다. 지워진 존재는 세계의 누구에게도 인식되지 않으며, 기록과 문서에서도 함께 사라진다. 죽은 줄도 모르게 죽는다.',
    pressure: '이름을 잊는다. 몸이 느껴지지 않는다. 그림자 아래에서 자기가 존재한 적 없던 것 같은 감각이 든다.',
    past: '북쪽 고원의 왕국 카이리온을 하룻밤 사이 통째로 지웠다. 기사단, 학자, 백성 모두 기록이 남지 않았다. 지금 그 땅은 “비어 있는 지역”으로만 지도에 표시되어 있다.'
  },
  {
    id: 'egrios', image: '/assets/beast/egrios.webp', name: '에그리오스', title: '분노의 씨앗', incites: true, nature: '심장 모양의 살덩이에서 뿌리가 뻗어, 근처 사람들의 분노를 끌어내 서로를 해치게 한다.',
    size: '중심체 지름 약 6.5미터, 중심체 무게 약 10톤. 뿌리는 반경 80미터 이상 뻗고, 한 지역 전체를 덮을 만큼 퍼질 수 있다.',
    form: '짙은 붉은 살덩이에 심장 근육을 꿰맨 듯한 표면. 박동할 때마다 붉은 액체를 뿜는다. 뿌리는 힘줄과 마른 살점이 엉킨 형태이고, 끝에는 수백 개의 이빨과 빨판이 달려 있다. 표면에는 고통에 뒤틀린 얼굴 무늬가 부풀었다 가라앉는다.',
    motion: '소리 없이 뿌리를 통해 퍼진다. 분노나 폭력 충동을 가진 생명체를 감지하면 뿌리를 그쪽으로 집중시킨다.',
    attack: '뿌리로 생명체를 묶고 심장을 조여 터뜨린다. 중심체가 박동할 때마다 500미터 안의 사람들은 증오와 광기에 빠져 서로를 공격한다. 흡수한 피와 뼈로 새 뿌리를 만든다.',
    pressure: '이유 없는 분노가 솟는다. 가까이 있을수록 이성이 무너지고, 누구든 찢어 죽이고 싶다는 광기가 머리를 채운다.',
    past: '서대륙의 세렌 연합 도시 3곳을 72시간 만에 무너뜨렸다. 직접 죽인 사람은 없었다. 시민들이 서로를 찢고, 가족을 죽이고, 목을 매게 만들었다. 그 땅은 ‘붉은 뿌리의 평야’로 불리며 누구도 접근할 수 없게 되었다.'
  },
  {
    id: 'skuras', image: '/assets/beast/skuras.webp', name: '스쿠라스', title: '부패의 왕', rots: true, nature: '온몸이 썩은 살덩이인 거대한 존재. 주변 공기를 썩게 해 숨 쉬는 것만으로 병들게 한다.',
    size: '신장 약 6.7미터, 어깨너비 약 4.5미터, 무게 약 4.2톤. 걸을 때마다 땅이 뚫리고 썩은 액체가 퍼진다.',
    form: '피부가 없다. 노출된 근육은 시커멓고 고름과 썩은 피가 떨어진다. 녹아내린 해골 머리의 눈구멍에서는 끈적한 어둠이 스멀거린다. 곰팡이와 시체벌레가 몸을 기어다닌다. 다리는 사람 뼈를 짜 맞춘 기형이다.',
    motion: '느리고 무겁게 움직인다. 가까운 생명체를 감지하면 전신을 뒤틀어 미친 듯이 돌진한다. 지나간 자리에는 부패한 진창과 역병이 남는다.',
    attack: '부패한 체액을 뿌려 살을 괴사시키고, 긴 발톱으로 심장을 뚫어 안에서부터 썩게 한다. 가장 무서운 것은 공기 자체를 썩게 하여, 숨 쉬는 것만으로 치명상을 입히는 능력이다.',
    pressure: '숨 쉬는 것이 고문이 된다. 목구멍과 폐가 타들어 가고, 뼛속까지 썩는 환각이 든다. 썩은 피와 내장 냄새에 구토가 난다.',
    past: '동방의 오르넬 평원을 7일 만에 썩어 가는 죽음의 대지로 만들었다. 농작물과 가축이 전멸했고, 사람들은 살아 있는 채로 몸이 부서졌다. 그 땅은 다시는 생명이 자라지 않는 ‘죽은 대지’가 되었다.'
  },
  {
    id: 'baraksha', image: '/assets/beast/baraksha.webp', name: '바락샤', title: '광기의 심판자', mad: true, nature: '뼈가 뒤틀린 기형의 존재. 눈에서 나온 파동이 사람의 정신을 부순다.',
    size: '신장 약 3.7미터, 어깨너비 2미터, 체중 약 450킬로그램. 걸음마다 주변 공기가 흔들린다.',
    form: '곰팡이 핀 가죽 같은 살에 고름이 맺혀 있다. 얼굴 반쪽은 녹아내리고, 나머지 반쪽에는 열다섯 개의 눈이 소용돌이처럼 박혀 있다. 심장은 가슴 밖으로 튀어나와 있고, 팔 하나는 짐승 발톱, 다른 하나는 늘어진 사람 팔이다.',
    motion: '비틀거리다가 광폭하게 거리를 좁힌다. 일직선으로 달리지 않고 지그재그로 접근하며, 뼈를 꺾어 몸의 형상을 바꾼다.',
    attack: '눈에서 정신 균열 파동을 쏘아, 맞은 사람을 극도의 분노와 광기에 빠뜨린다. 손톱은 육체를 남긴 채 정신을 부순다. 심장 박동으로 20미터 안의 사람들에게 집단 발작을 일으킨다.',
    pressure: '정신이 먼저 무너진다. 스스로를 찢고 싶은 충동과 설명할 수 없는 ‘죽여야 한다’는 생각이 머리를 채운다.',
    past: '중부 대륙 최대 도시 펠스니아를 안에서부터 무너뜨렸다. 직접 죽인 사람은 없었다. 그러나 파동에 중독된 시민들은 3일 동안 서로를 찢고, 스스로를 불태우고, 도시를 무너뜨렸다. 펠스니아는 외부의 침입 없이 스스로 멸망한 최초의 대도시로 기록되었다.'
  }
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
  // Growth: once a month, a beast that has eaten grows more likely to rise a level.
  if (next.age % MONTH_DAYS === 0) {
    const chance = Math.min(0.9, 0.5 + 0.03 * next.fed);
    if (seeded(seed, next.index * 131 + next.age) < chance && next.level < MAX_LEVEL) {
      next.level += 1;
      news.push('grow');
    }
  }
  // No beast dies of age. Only a hunter can end one (see hunt).
  return { beast: next, news };
}

// A hunter attacks. Strength decides: stronger hunters kill, weaker ones only wound the beast.
export function hunt(beast, hunterPower) {
  if (!beast.alive) return { beast, outcome: 'gone' };
  if (hunterPower >= beast.level * 10) return { beast: { ...beast, alive: false }, outcome: 'killed' };
  return { beast: { ...beast, wounds: beast.wounds + 1 }, outcome: 'wounded' };
}

// ---- Living world: the woken beasts walk, eat and grow once a day ----
// Index 0 (아르가쉬) belongs to argash.js and is not simulated here. Placeholders (temp) are not simulated until written.
// `open.beasts` holds { [id]: beast }. Returns { news: [{ c, t, b }] }. Text is short fact only; the AI may dress it up later.
const MOVE_DAYS = 5;
const REACH_KM = 2500;
export const beastsLive = () => BEASTS.map((b, k) => ({ b, k })).filter(({ b, k }) => k > 0 && !b.temp && !b.owner);

export function beastsDay(open, day) {
  const news = [];
  if (!open) return { news };
  open.beasts = open.beasts || {};
  for (const { b, k } of beastsLive()) {
    if (day < wakeDay(k) || open.beasts[b.id]) continue;
    open.beasts[b.id] = wake(open.seed, k);
    news.push({ c: open.beasts[b.id].city, b: true, t: `${getCity(open.beasts[b.id].city).name}에서 ${b.name}이(가) 봉인에서 깨어났다.`, ...(b.image ? { img: b.image } : {}) });
  }
  const alive = Object.values(open.beasts).filter(x => x.alive);
  for (const beast of alive) {
    const def = BEASTS[beast.index];
    const first = news.length;
    // Walk: every few days, to a city in reach, chosen by the seed.
    if ((day + beast.index) % MOVE_DAYS === 0) {
      const from = getCity(beast.city);
      const reach = CITIES.filter(c => c.id !== beast.city && distanceKm(from, c) <= REACH_KM);
      if (reach.length) beast.city = reach[Math.floor(seeded(open.seed, beast.index * 37 + day) * reach.length)].id;
    }
    // Eat: a bigger or equal beast in the same city, not of its own band, is taken first; otherwise a person.
    // A madness breaks the minds of its city: news only, no count of the dead.
    if (def.mad && seeded(open.seed, beast.index * 73 + day) < 0.05) {
      beast.fed += 1;
      news.push({ c: beast.city, b: true, t: `${getCity(beast.city).name}에서 사람들이 이유 없이 서로를 공격했다. 정신이 부서진 사람들이 거리에 남았다.`, img: def.image });
    }
    // A rotter poisons the air of its city: news only, the number of the sick is never named.
    if (def.rots && seeded(open.seed, beast.index * 71 + day) < 0.05) {
      beast.fed += 1;
      news.push({ c: beast.city, b: true, t: `${getCity(beast.city).name}의 공기가 썩었다. 숨을 쉰 사람들이 쓰러졌다.`, img: def.image });
    }
    // An inciter turns the people of its city against each other: news only, the number of the dead is never named.
    if (def.incites && seeded(open.seed, beast.index * 67 + day) < 0.05) {
      beast.fed += 1;
      news.push({ c: beast.city, b: true, t: `${getCity(beast.city).name}에서 이웃끼리 서로를 해쳤다. 이유를 묻는 사람은 아무도 없었다.`, img: def.image });
    }
    // An eraser wipes one other beast from the city without a trace; no name is left in the news.
    if (def.erases && seeded(open.seed, beast.index * 61 + day) < 0.1) {
      // A beast there goes first; otherwise a person, unnamed.
      const victim = alive.find(o => o !== beast && o.alive && o.city === beast.city);
      if (victim) victim.alive = false;
      news.push({ c: beast.city, b: true, t: `${getCity(beast.city).name}에서 무언가가 사라졌다. 아무도 그것을 기억하지 못한다.`, img: def.image });
    }
    const prey = alive.find(o => o !== beast && o.alive && o.city === beast.city && o.level <= beast.level && !(beast.band && o.band === beast.band));
    if (prey) {
      prey.alive = false;
      beast.fed += 2;
      news.push({ c: beast.city, b: true, t: `${getCity(beast.city).name}에서 ${def.name}이(가) ${BEASTS[prey.index].name}을(를) 잡아먹었다.` });
    } else if (seeded(open.seed, beast.index * 53 + day) < 0.2) {
      beast.fed += 1;
      news.push({ c: beast.city, t: `${getCity(beast.city).name}에서 사람 한 명이 사라졌다.` });
    }
    // Grow (monthly), then an intelligent beast may found a band and draw weaker beasts of its city into it.
    const after = beastDay(open.seed, beast, day);
    Object.assign(beast, after.beast);
    if (after.news.includes('grow')) news.push({ c: beast.city, b: true, t: `${def.name}이(가) 한 단계 자랐다. 지금 레벨 ${beast.level}.` });
    if (beast.level >= MIND_LEVEL && !beast.band && seeded(open.seed, beast.index * 71 + day) < 0.5) {
      beast.band = `band:${beast.id}`;
      news.push({ c: beast.city, b: true, t: `${def.name}이(가) 자기 무리를 세웠다. 짐승들이 이름을 붙이기 시작했다.` });
    }
    if (beast.band) {
      for (const o of alive) {
        if (o.alive && o !== beast && !o.band && o.city === beast.city && o.level < beast.level && seeded(open.seed, o.index * 97 + day) < 0.3) {
          o.band = beast.band;
          news.push({ c: beast.city, t: `${BEASTS[o.index].name}이(가) ${def.name}의 무리에 들어갔다.` });
        }
      }
    }
    // Every piece of news about this beast carries its picture, if it has one.
    if (def.image) for (let i = first; i < news.length; i++) news[i].img = def.image;
  }
  return { news };
}
