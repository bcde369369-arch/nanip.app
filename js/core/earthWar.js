// The invasion: four peoples from beyond the gates take the cities of the earth, lose them again, and come back. It never ends.
// It goes on whether the player looks or not. What the player does about it decides what the world calls them.
// Pure rules on `open.war`: nothing here reads the clock, the screen or an AI.
import { CITIES, distanceKm, getCity, getCountry } from './earthAtlas.js?v=1.1.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const WAR_DAY = 2; // The day the gates widen
export const SIEGE_DAYS = 3; // Days a city holds out before its fate is settled
export const RISE_DAYS = 2; // Days a rising lasts
const REST_DAYS = 12; // How long a city that held out is left alone
/** The war as a tide. MID, SWING, YEARS: parts of all cities one people reaches for. LONG: days from one flood to the next. */
export const TIDE = { MID: 0.055, SWING: 0.032, YEARS: 0.016, LONG: [70, 130], GROWS: 30, FREES: 0.55, HELD_DAYS: 5, QUARREL: 0.08, NEAR_SLOW: 9 };
const NEAR_EVERY = 2; // Every so many days the war comes to where the player is
const MOST = Math.floor(CITIES.length * 0.4); // The earth is never lost altogether

/** `talks` marks the peoples who can be reasoned with. */
export const RACES = {
  legion: {
    name: '마계 군단', about: '마계 사절단이 자기네와는 상관없다고 말하는 악마의 군대. 도시를 태우지 않고 이름을 적어 세금을 매긴다.', talks: false, habit: 'press',
    captain: { name: '백인장 카르단', role: '마계 군단의 지휘관', voice: '명령문처럼 짧고 정중하다', goal: '해가 뜨기 전에 이 도시를 장부에 올린다', stats: { PWR: 16, AGI: 12, VIT: 15, ARC: 13, SNS: 12, INF: 13 } },
    looks: ['검은 갑옷이 줄을 맞추어 다리를 건넌다. 맨 앞의 악마가 두루마리를 펴고 이 도시에 사는 사람의 수를 읽는다. 틀리지 않았다. 잠시 뒤 다시 읽는다. 숫자가 줄어 있다.', '하늘의 금에서 사슬이 내려와 시청 지붕에 걸린다. 군단은 그 사슬을 타고 소리 없이 내려온다. 사슬 끝의 갈고리에 앞 도시의 깃발들이 꿰여 있다. 깃발마다 마른 피가 뻣뻣하다.'],
    held: '거리마다 검은 깃발이 걸려 있다. 문패마다 숫자가 적혀 있고, 밤에는 숫자를 부르는 소리가 들린다. 불린 집은 다음 날 아침 문이 열려 있다. 밥상은 차려진 채고 사람은 없다.'
  },
  horn: {
    name: '뿔나팔 부족', about: '죽어 가는 땅에서 넘어온 뿔 달린 유목민. 싸움을 잘하지만 바라는 것은 가축과 아이들이 살 풀밭이다.', talks: true, habit: 'press',
    captain: { name: '큰뿔 우르가', role: '뿔나팔 부족의 족장', voice: '굵고 느리다. 거짓말을 부끄러워한다', goal: '부족이 겨울을 날 땅을 얻는다', stats: { PWR: 17, AGI: 11, VIT: 17, ARC: 8, SNS: 12, INF: 13 } },
    looks: ['뿔나팔 소리에 창문이 떤다. 언덕 위에 집채만 한 짐승들이 늘어서 있고, 등마다 천막과 아이들이 실려 있다.', '도로가 통째로 울린다. 뿔 달린 전사들이 방패를 두드리며 온다. 뒤쪽 수레에서 갓난아이가 운다.'],
    held: '광장에 천막이 섰다. 분수에서 커다란 짐승들이 물을 마신다. 남은 사람들은 창문으로 지켜본다.'
  },
  winter: {
    name: '겨울 궁정', about: '숨을 쉬면 눈이 내리는 창백한 귀족들. 예의를 어기는 것을 죽음보다 싫어한다. 약속은 글자 그대로 지킨다.', talks: true, habit: 'feint',
    captain: { name: '서리 백작 이르넬', role: '겨울 궁정의 사자', voice: '우아하고 차갑다. 언제나 상대를 귀하라고 부른다', goal: '봄이 오지 않는 정원을 하나 더 갖는다', stats: { PWR: 11, AGI: 15, VIT: 11, ARC: 17, SNS: 14, INF: 15 } },
    looks: ['한여름처럼 덥던 거리에 눈이 내린다. 흰 마차가 줄지어 들어오고, 바퀴가 지나간 자리마다 물이 언다. 미처 비키지 못한 사람들이 선 채로 하얗다. 마부는 그 사이를 조심해서 지난다. 깨면 예의가 아니라는 듯이.', '모든 시계가 멈춘다. 흰 장갑을 낀 이가 도시의 문을 세 번 두드리고 정중하게 항복을 청한다.'],
    held: '눈이 그치지 않는다. 가로등마다 푸른 촛불이 켜져 있고, 사람들은 발소리를 죽여 걷는다. 광장에는 인사를 틀린 사람들이 허리를 숙인 채 얼어 있다.'
  },
  swarm: {
    name: '우는 떼', about: '아이 울음 같은 소리를 내며 몰려다니는 괴수들. 말이 통하지 않는다. 소리가 큰 곳으로 모인다.', talks: false, habit: 'hold',
    captain: { name: '떼의 어미', role: '우는 떼를 부르는 것', voice: '말하지 않는다. 수백 개의 울음소리를 낸다', goal: '더 많은 소리를 삼킨다', stats: { PWR: 15, AGI: 14, VIT: 17, ARC: 12, SNS: 15, INF: 6 } },
    looks: ['멀리서 아이 울음소리가 난다. 하나가 아니다. 수백이다. 울음이 도로를 따라 이쪽으로 온다. 가까워질수록 목이 여럿이고 몸은 하나라는 것을 알게 된다.', '바다 쪽 하늘이 까맣다. 구름이 아니다. 날개가 부딪는 소리 사이로 울음이 섞여 든다. 하늘에서 안전모가 하나 떨어져 구른다. 안쪽이 젖어 있다.'],
    held: '도시가 조용하다. 종도, 신호등 소리도, 개 짖는 소리도 없다. 남은 사람들은 손짓으로 말한다. 기침이 나올 때마다 입에 천을 문다. 천에는 이빨 자국이 겹겹이 나 있다.'
  }
};
export const RACE_IDS = Object.keys(RACES);

const TALK = {
  horn: { text: '무기를 내려놓고 {n}에게 무엇을 바라는지 묻는다.', win: '{n:이} 오래 말이 없다가 수레를 가리킨다. 풀밭이면 된다고 한다. 당신은 지도를 펴고 비어 있는 골짜기를 짚는다. 뿔나팔이 한 번, 낮게 운다. 부족이 방향을 돌린다.', lose: '{n:이} 고개를 젓는다. “말은 이미 많이 들었다. 풀은 자라지 않았다.”' },
  winter: { text: '옷깃을 여미고 {n}에게 예를 갖추어 이야기를 청한다.', win: '{n:이} 눈썹을 올린다. 이 도시에서 처음으로 인사를 받았다고 한다. 긴 이야기 끝에 약속 하나가 맺어진다. 눈이 그친다. 마차가 물러간다.', lose: '당신은 인사의 순서를 틀렸다. {n:이} 아주 조금 웃는다. 웃음 끝이 얼어 있다.' }
};
const LEAD_OUT = { path: 'human', stat: 'SNS', dc: 12, flee: true, text: '싸움은 접어 두고 사람들을 지하도로 이끌어 빼낸다.', win: '당신은 맨 뒤에서 걷는다. 앞사람의 어깨를 잡고, 또 그 앞사람의 어깨를 잡고. 새벽에 세어 보니 수천 명이다. 도시는 잃었다. 사람은 잃지 않았다.', lose: '지하도 끝의 문이 잠겨 있다. 사람들이 한꺼번에 돌아선다. 다른 길을 찾아야 한다.' };

/** The moment the player stands on the line. The way taken is the answer to who they want to be. */
export function siegeWays(race) {
  const talk = TALK[race];
  return [
    { path: 'angel', stat: 'VIT', dc: 13, text: '방어선 맨 앞에 서서 물러서지 않는다.', win: '밤이 길다. 당신이 서 있어서 옆 사람이 서 있고, 그 옆 사람도 서 있다. 날이 밝자 {n:이} 군세를 물린다. 누군가 당신에게 물통을 건넨다. 손이 떨린다. 물이 반은 쏟아진다.', lose: '한 걸음 밀린다. 한 걸음은 금방 두 걸음이 된다.' },
    { path: 'demon', stat: 'PWR', dc: 13, duel: true, text: '{n}에게 곧장 걸어가 힘으로 무릎 꿇린다.', win: '{n:이} 무릎을 꿇는다. 적도 조용해지고, 도시도 조용해진다. 아무도 환호하지 않는다. 당신이 돌아서자 사람들이 길을 비킨다. 너무 넓게 비킨다.', lose: '{n:이} 당신의 힘을 받아 낸다. 발밑의 도로가 갈라진다.' },
    talk ? { path: 'human', stat: 'INF', dc: 13, ...talk } : LEAD_OUT,
    { path: 'watcher', easy: true, leave: true, text: '사이렌을 등지고 걷는다. 내 싸움이 아니다.', win: '당신은 돌아선다. 달려가는 사람들과 어깨가 부딪친다. 아무도 당신을 붙잡지 않는다. 한참을 걸어도 사이렌은 작아지지 않는다.', lose: '' }
  ];
}

/** The night the people of a taken city rise. Which side the player takes is theirs to say. */
export function revoltWays() {
  return [
    { path: 'angel', stat: 'VIT', dc: 13, text: '맨 앞 사람들의 앞에 서서 함께 민다.', win: '대걸레 자루를 쥔 사람이 당신의 옆에 붙는다. 그 옆에 또 한 사람이 붙는다. 한 걸음. 또 한 걸음. 새벽 네 시에 깃발이 내려온다. 사람들은 웃지 않고 바닥에 앉아 자기 손부터 본다. 손은 모두 붉다.', lose: '한 걸음 앞으로 갔다가 세 걸음 밀린다. 옆에 있던 사람이 없다. 돌아보지 않는다. 돌아보면 멈추게 된다.' },
    { path: 'demon', stat: 'PWR', dc: 13, duel: true, text: '깃발 밑의 {n}에게 곧장 간다.', win: '{n:이} 깃대를 쥔 채 쓰러진다. 깃발이 따라 내려온다. 거리가 조용해진다. 사람들이 당신에게 길을 내준다. 고맙다는 말은 한참 뒤에 한 사람이 했다.', lose: '{n:이} 당신을 받아 낸다. 계단 위에서 아래까지 굴러떨어진다. 위에서 깃발이 그대로 펄럭인다.' },
    { path: 'human', stat: 'INF', dc: 13, text: '문을 지키는 자들 쪽에서 먼저 문을 열게 한다.', win: '당신은 밤새 한 사람과만 이야기한다. 그 사람이 열쇠를 바닥에 내려놓고 돌아선다. 문이 안쪽에서 열린다. 이 도시는 총소리 두 번에 돌아왔다.', lose: '이야기를 듣던 사람이 고개를 끄덕인다. 그리고 종을 친다. 골목마다 발소리가 들어온다.' },
    { path: 'demon', stat: 'INF', dc: 11, sells: true, text: '{n}에게 저항군이 모이는 곳을 알려 준다.', win: '당신은 지도 위의 한 곳을 손가락으로 짚는다. {n:이} 주머니 하나를 밀어 준다. 무겁다. 그날 밤 그 지하실의 불이 꺼진다. 다음 날 아침 문 앞에는 신발만 나란히 놓여 있다. 당신은 신발의 수를 세지 않으려고 한다. 그런데 벌써 세었다.', lose: '{n:이} 당신의 말을 끝까지 듣고 웃는다. 이미 안다고 한다. 당신이 누구인지도, 라고 덧붙인다.' },
    { path: 'watcher', easy: true, leave: true, text: '창문을 닫고 불을 끈다. 내 싸움이 아니다.', win: '당신은 커튼을 친다. 밖에서 누군가 이 건물의 문을 두드린다. 아래층부터 하나씩. 당신의 문 앞에서 멈췄다가 지나간다. 두드리지도 않았다.' }
  ];
}
export const REVOLT = '골목마다 불이 켜져 있다. 이불보에 쓴 글씨가 창문에 걸려 있다. 사람들의 손에 든 것은 대걸레 자루와 부엌칼과 소화기다. 광장 끝의 높은 계단 위에 {r}의 깃발이 있고, 그 밑에 {n:이} 서 있다.';

export const patrolWays = race => [
  { path: 'demon', stat: 'PWR', dc: 12, duel: true, text: '{n:을} 소리 내기 전에 쓰러뜨린다.', win: '{n:이} 쓰러진다. 골목에 숨어 있던 노인이 그 모습을 다 보았다. 당신은 손가락을 입술에 댄다.', lose: '{n:이} 먼저 움직인다. 등이 벽에 닿는다.' },
  { path: 'angel', stat: 'AGI', dc: 13, text: '끌려가는 사람들의 줄을 풀어 준다.', win: '매듭이 풀린다. 열두 사람이 열두 방향으로 달린다. 마지막 사람이 돌아보고 고개를 숙인다.', lose: '매듭 하나가 남았을 때 불빛이 이쪽을 비춘다.' },
  RACES[race].talks ? { path: 'human', stat: 'INF', dc: 12, text: '두 손을 보이고 지나가게 해 달라고 말한다.', win: '{n:이} 당신을 위아래로 본다. 그러다 옆으로 비켜선다. “오늘은 못 본 것으로 하지.”', lose: '{n:이} 고개를 젓는다. 옆의 동료를 부른다.' }
    : { path: 'watcher', stat: 'SNS', dc: 12, text: '숨을 죽이고 지나가기를 기다린다.', win: '발소리가 코앞에서 멈췄다가 다시 멀어진다. 당신은 백까지 센다. 그리고 한 번 더 센다.', lose: '발밑에서 유리가 밟힌다. 작은 소리다. 충분히 큰 소리다.' }
];

// ----- What the world calls the player -----

export const WAYS = {
  savior: { label: '구원자', names: ['막아선 사람', '문 앞의 아버지', '마지막 방패'], gift: '처음 보는 사람도 당신을 믿어 준다', child: '수정이가 소매를 걷고 상처를 본다. “아빠, 여기 또 다쳤어.” 그러고는 약을 바른다. 아주 꼼꼼하게.' },
  conqueror: { label: '정복자', names: ['무릎 꿇리는 자', '이름을 낮춰 부르는 자', '검은 왕'], gift: '두려워하는 사람들이 날마다 돈을 바친다', child: '수정이가 당신의 손을 본다. 한참 만에 묻는다. “아빠, 그 사람들 왜 아빠한테 절해?”' },
  watcher: { label: '방관자', names: ['지나가는 사람', '돌아보지 않는 사람', '창밖을 보는 자'], gift: '점령지의 순찰이 당신을 눈여겨보지 않는다', child: '수정이가 자꾸 뒤를 돌아본다. “아빠, 저기 사람 있었는데.” 당신은 걸음을 늦추지 않는다.' }
};
const LEVELS = [5, 14, 30];

/** { way, level 1-3, name, label, gift } or null while the world has not made up its mind. */
export function calledNow(war) {
  if (!war?.called) return null;
  const level = LEVELS.filter(n => war.marks[war.called] >= n).length;
  return level ? { way: war.called, level, name: WAYS[war.called].names[level - 1], label: WAYS[war.called].label, gift: WAYS[war.called].gift } : null;
}

/** Counts a deed for one way. Returns the new name if the world changed its mind, or null. */
export function markWay(war, way, by) {
  const before = calledNow(war);
  war.marks[way] += by;
  // A new way has to be clearly ahead before people call somebody something else
  if (!war.called || !before || war.marks[way] >= war.marks[war.called] + 3) war.called = way;
  const after = calledNow(war);
  return after && after.name !== before?.name ? after : null;
}

// ----- The war itself -----

export const warAt = (war, cityId) => war?.cities[cityId] || null;
export const isHeld = (war, cityId) => warAt(war, cityId)?.state === 'held';
export const isBesieged = (war, cityId) => warAt(war, cityId)?.state === 'siege';
const listOf = (war, state, by = null) => Object.keys(war.cities).filter(id => war.cities[id].state === state && (!by || war.cities[id].by === by));

/** Each people comes through in another part of the world. `safe` holds the cities the story needs. */
export function beginWar(seed, day, safe) {
  const war = { v: 1, start: day, cities: {}, homes: {}, marks: { savior: 0, conqueror: 0, watcher: 0 }, called: null, saved: [], left: [], lost: 0 };
  const parts = new Set();
  RACE_IDS.forEach((race, i) => {
    const able = CITIES.filter(c => !safe.has(c.id) && c.country !== 'KR' && !parts.has(getCountry(c.country).part));
    const home = able[Math.floor(seeded(seed, 500000 + i) * able.length)];
    parts.add(getCountry(home.country).part);
    war.homes[race] = home.id;
    war.cities[home.id] = { by: race, state: 'held', day };
  });
  return war;
}

/** The free cities closest to what a people already holds. */
function nextFor(war, race, day, safe) {
  const own = [war.homes[race], ...listOf(war, 'held', race)].map(getCity);
  return CITIES.filter(c => !safe.has(c.id) && (!war.cities[c.id] || (war.cities[c.id].state === 'saved' && day - war.cities[c.id].day > REST_DAYS)))
    .map(c => ({ c, far: Math.min(...own.map(o => distanceKm(o, c))) })).sort((a, b) => a.far - b.far).slice(0, 5).map(x => x.c);
}

/** How many cities a people reaches for on a day. It comes and goes like a tide, each people in its own time, so that the war never ends and never freezes. */
export function tideOf(war, seed, race, past) {
  const i = RACE_IDS.indexOf(race);
  const long = TIDE.LONG[0] + seeded(seed, 540000 + i) * (TIDE.LONG[1] - TIDE.LONG[0]);
  const slow = Math.sin((past / long + seeded(seed, 541000 + i)) * Math.PI * 2);
  const slower = Math.sin((past / (long * 4.3) + seeded(seed, 542000 + i)) * Math.PI * 2); // No two years are alike
  return Math.max(3, CITIES.length * (TIDE.MID + TIDE.SWING * slow + TIDE.YEARS * slower) * Math.min(1, (past + 6) / TIDE.GROWS));
}
/** Whether the people of a taken city are fighting for it right now. */
export const isRising = (war, cityId) => Boolean(isHeld(war, cityId) && war.cities[cityId].rise);
/** The hour of the game's days at which a siege or a rising is settled: { day, hour }. */
export const endOf = at => (at.rise ? { day: at.rise.day + RISE_DAYS, hour: at.rise.hour || 0 } : { day: at.day + SIEGE_DAYS, hour: at.hour || 0 });

/** The throw that settles a city on the day its time is over: under the chance to hold out it stands. */
export const luckOf = (seed, day, id) => seeded(seed, 510000 + day * 400 + CITIES.findIndex(c => c.id === id));

/**
 * One day of war, or the hours `from`-`to` of it. `here`: the player's city, `safe`: cities that never fall, `facing`: the player stands on its line right now,
 * `holds(cityId)`: how likely it holds out alone, 0 to 1. `slow`: the clock of the real world, where the war comes to the player less often.
 * Returns what happened: { fell, held, besieged, near, hereFell, freed, crushed, rose, taken, moves }. `moves` tells all of it in order: { kind, city, by, hour }.
 */
export function warDay(war, seed, day, { here, safe, facing, holds, from = 0, to = 24, slow = false }) {
  const news = { fell: [], held: [], besieged: [], near: null, hereFell: false, freed: [], crushed: [], rose: [], taken: [], moves: [] };
  const past = day - war.start;
  const isNow = hour => hour >= from && hour < to;
  const hourFor = n => Math.floor(seeded(seed, 550000 + day * 60 + n) * 24);
  const move = (kind, city, by, hour) => { news[kind].push(city); news.moves.push({ kind, city, by, hour }); };
  const isDue = at => { const end = endOf(at); return day > end.day || (day === end.day && end.hour < to); };
  const luck = id => luckOf(seed, day, id);

  for (const id of listOf(war, 'siege')) {
    const at = war.cities[id];
    if (id === facing || !isDue(at)) continue;
    const hour = Math.max(from, endOf(at).day === day ? endOf(at).hour : from);
    if (safe.has(id) || luck(id) < holds(id)) { war.cities[id] = { by: at.by, state: 'saved', day }; move('held', id, at.by, hour); } else { war.cities[id] = { by: at.by, state: 'held', day }; war.lost += 1; move('fell', id, at.by, hour); news.hereFell ||= id === here; }
  }
  for (const id of listOf(war, 'held').filter(x => war.cities[x].rise)) {
    const at = war.cities[id];
    if (!isDue(at)) continue;
    const hour = Math.max(from, endOf(at).day === day ? endOf(at).hour : from);
    if (luck(id) < TIDE.FREES) { war.cities[id] = { by: at.by, state: 'saved', day }; war.freed = (war.freed || 0) + 1; move('freed', id, at.by, hour); } else { war.cities[id] = { by: at.by, state: 'held', day }; move('crushed', id, at.by, hour); }
  }

  // It comes to where the player is, whatever city that is, unless it is there already
  const at = war.cities[here];
  const every = slow ? TIDE.NEAR_SLOW : NEAR_EVERY;
  if (past > 0 && past % every === 1 && isNow(hourFor(0)) && (!at || (at.state === 'saved' && day - at.day > (slow ? REST_DAYS : 5)))) {
    const race = RACE_IDS[Math.floor(seeded(seed, 520000 + day) * RACE_IDS.length)];
    war.cities[here] = { by: race, state: 'siege', day, hour: hourFor(0) };
    news.near = here;
    news.moves.push({ kind: 'near', city: here, by: race, hour: hourFor(0) });
  }
  if (past > 0) RACE_IDS.forEach((race, i) => {
    const own = listOf(war, 'held', race);
    const lacks = tideOf(war, seed, race, past) - own.length;
    const number = n => seeded(seed, 530000 + day * 40 + i * 8 + n);
    // The tide comes in
    const attacks = Math.min(2, Math.floor((lacks > 0 ? 0.55 + lacks / 12 : 0.2) + number(0)));
    if (listOf(war, 'held').length < MOST) for (let n = 0; n < attacks; n++) {
      if (!isNow(hourFor(1 + i * 3 + n))) continue;
      const able = nextFor(war, race, day, new Set([...safe, here]));
      if (!able.length) continue;
      const target = able[Math.floor(number(1 + n) * able.length)];
      war.cities[target.id] = { by: race, state: 'siege', day, hour: hourFor(1 + i * 3 + n) };
      move('besieged', target.id, race, hourFor(1 + i * 3 + n));
    }
    // The tide goes out: the people of a taken city rise
    const rises = Math.min(3, Math.floor((lacks < 0 ? 0.6 - lacks / 9 : 0.16) + number(3)));
    for (let n = 0; n < rises; n++) {
      const hour = hourFor(20 + i * 4 + n);
      if (!isNow(hour)) continue;
      const able = listOf(war, 'held', race).filter(id => id !== war.homes[race] && !war.cities[id].rise && day - war.cities[id].day >= TIDE.HELD_DAYS);
      if (!able.length) continue;
      const id = able[Math.floor(number(4 + n) * able.length)];
      war.cities[id] = { ...war.cities[id], rise: { day, hour } };
      move('rose', id, race, hour);
    }
    // They do not love each other either
    if (number(7) < TIDE.QUARREL && isNow(hourFor(40 + i))) {
      const mine = own.map(getCity);
      const near = Object.keys(war.cities).filter(id => war.cities[id].state === 'held' && war.cities[id].by !== race && !Object.values(war.homes).includes(id))
        .map(id => ({ id, far: Math.min(...mine.map(m => distanceKm(m, getCity(id)))) })).sort((a, b) => a.far - b.far)[0];
      if (near) { const was = war.cities[near.id].by; war.cities[near.id] = { by: race, state: 'held', day }; news.taken.push(near.id); news.moves.push({ kind: 'taken', city: near.id, by: race, from: was, hour: hourFor(40 + i) }); }
    }
  });
  news.moves.sort((a, b) => a.hour - b.hour);
  return news;
}

/** The player's part in a siege is over. `mine`: it was the player who saved the city. */
export function endSiege(war, cityId, saved, day, mine = saved) {
  const at = war.cities[cityId];
  if (!at) return;
  war.cities[cityId] = { ...at, state: saved ? 'saved' : 'held', day };
  if (mine) war.saved = [...war.saved.filter(id => id !== cityId), cityId];
  if (!saved) war.lost += 1;
}

/** The player's part in a rising is over. */
export function endRising(war, cityId, freed, day) {
  const { by } = war.cities[cityId];
  war.cities[cityId] = { by, state: freed ? 'saved' : 'held', day };
  if (freed) { war.freed = (war.freed || 0) + 1; war.saved = [...war.saved.filter(id => id !== cityId), cityId]; }
}

/** Turning one's back counts once for a siege. Returns true the first time. */
export function turnedAway(war, cityId) {
  const key = `${cityId}-${war.cities[cityId]?.state === 'siege' ? war.cities[cityId].day : ''}`;
  if (!isBesieged(war, cityId) || war.left.includes(key)) return false;
  war.left.push(key);
  return true;
}

/** For the map and the notebook. */
export function warStatus(war) {
  if (!war) return null;
  return {
    held: listOf(war, 'held'), besieged: listOf(war, 'siege'), rising: listOf(war, 'held').filter(id => war.cities[id].rise), freed: war.freed || 0, saved: war.saved, left: war.left.length, total: CITIES.length, called: calledNow(war), marks: war.marks,
    races: RACE_IDS.map(id => ({ id, name: RACES[id].name, about: RACES[id].about, talks: RACES[id].talks, held: listOf(war, 'held', id).length }))
  };
}
