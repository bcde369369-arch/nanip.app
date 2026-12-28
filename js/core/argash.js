// 아르가쉬: the first of the 108 beasts, let out from under the temple by the fire. It walks from city to city whether anybody looks or not.
// It finds those who tremble. Whoever counts their breath is not seen; whoever was seen is followed until they count.
// Three blows on the chain in its back are what it takes, one for each meeting. story.open.argash =
// { c: city, day: when it moved last, next: day of its next raid, raids, seen: whether it is after the player, hurt, met: day, end }. Pure rules, no AI.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { withParticle } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const ARGASH = { NAME: '아르가쉬', REACH: 5, REST: [4, 7], STRIDE: 2500, HUNTS: 3, HURTS: 3, NAMED: 3, SHAKES: -2, SHIELD: 4, SLAIN: 12, WORTH: 900, COMES: 0.6 };
const chance = (open, name) => seeded(open.seed, [...`argash-${name}`].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 17));
const near = (id, n = ARGASH.REACH) => CITIES.filter(c => c.id !== id).sort((a, b) => distanceKm(getCity(id), a) - distanceKm(getCity(id), b)).slice(0, n).map(c => c.id);
const fill = (text, words) => text.replace(/\{(\w)(?::([^}]+))?\}/g, (_, key, particle) => (particle ? withParticle(words[key], particle) : words[key]));

export const ARGASH_NEWS = {
  first: '{c}에서 밤새 땅이 떨렸다. 지진계에는 아무것도 적히지 않았다. 의성 쪽 숲이 한 줄로 누워 있고, 그 줄의 끝이 이 도시를 향한다.',
  raid: [
    '{c}에서 새벽 세 시부터 땅이 떨렸다. 네 시에 그쳤다. 떨리는 동안 떠난 사람은 살았다. 그친 뒤에 안심한 사람들은 그러지 못했다.',
    '{c}의 외곽 방벽에 구멍이 하나 났다. 사람 열이 나란히 지나갈 만하다. 나간 구멍은 없다. 아직 안에 있다는 뜻이라고, 한 군인이 말하다 말았다.',
    '{c}에서 개들이 하루 종일 짖지 않았다. 해가 지자 어깨가 이층 창문에 닿는 것이 큰길로 들어왔다. 시청 시계가 그 시각에 멈춰 있다.',
    '{c}의 지하철역에 사백 명이 숨었다. 그것은 입구에서 오래 듣다가 돌아갔다. 한 노인이 모두에게 숨을 세게 했다고 한다. 하나부터 열까지.',
    '{c}의 군부대가 그것을 향해 이틀 치 포탄을 한 시간에 썼다. 연기가 걷히자 등에 박힌 사슬만 조금 반짝거렸다. 닦인 것이다.'
  ],
  named: '교단의 늙은 기록관이 그것의 이름을 밝혔다. 아르가쉬. 그가 펼친 낡은 지도에는 북쪽에 빈칸이 열두 개 있다. 원래는 빈칸이 아니었다고 한다. 마지막 빈칸의 성문은 안에서 잠겨 있었다. 그것을 막으려던 것이 아니라, 서로를 내보내지 않으려던 것이다.',
  hunts: '{c}에 땅울림이 있다. 그것이 갑자기 방향을 꺾었다. 길에 있던 사람들을 지나쳤다. 찾는 사람이 따로 있는 걸음이다.',
  hurt: '{c}에서 아르가쉬가 피를 흘렸다. 등의 사슬이 한 뼘 끊어져 있다. 누가 했는지 아는 사람은 많은데, 믿는 사람은 적다.',
  slain: '{w:이} {c}에서 아르가쉬를 쓰러뜨렸다. 땅이 마지막으로 한 번 울렸다. 낡은 지도의 빈칸 열두 개에 누군가 꽃을 그려 넣기 시작했다.'
};
const STATS = { PWR: 21, AGI: 17, VIT: 22, ARC: 14, SNS: 18, INF: 16 };
const MEET = {
  title: '떨림이 멎는다',
  text: `개가 짖지 않는다. 웅덩이가 떤다. 발바닥으로 땅울림이 올라온다.

그리고 멎는다.

모퉁이 위로 어깨가 먼저 보인다. 이층 창문 높이다. 잿빛과 붉은빛이 뒤섞인 가죽에 불에 그을린 금이 가 있다. 등에는 검은 창 같은 뼈가 줄지어 섰고, 그 사이에 끊어진 사슬이 살과 함께 자라 있다. 다리는 지나치게 길고, 관절은 한 번 더 꺾인다. 턱이 귀까지 벌어져 있다.

눈이 여섯이다. 눈꺼풀이 없다. 여섯이 저마다 다른 곳을 본다.

그러다 하나씩, 당신에게 모인다.

당신의 손이 떨린다. 그것이 당신의 손을 본다.`,
  again: '\n\n처음 보는 눈이 아니다. 저것도 당신을 처음 보는 눈이 아니다. 여기까지 곧장 왔다.'
};
const WAYS = [
  { path: 'human', stat: 'INF', dc: 12, how: 'count', text: '눈을 뜬 채로 숨을 센다. 하나부터 열까지.',
    win: `하나. 들이쉰다. 둘. 내쉰다. 셋.

여섯 개의 눈이 흔들린다. 넷에서 하나가 당신을 놓친다. 여섯에서 또 하나. 콧김이 얼굴에 닿는다. 비 맞은 쇠 냄새가 난다.

여덟. 아홉. 마지막 눈이 당신을 지나 뒤쪽 벽을 본다.

열.

그것이 걸어간다.

당신은 열하나를 센다. 열둘을 센다. 그만 세는 법을 한참 동안 찾지 못한다.`,
    lose: `넷에서 숨이 걸린다. 수정이는 넷에서 잠들었다. 그 생각을 한 것이 잘못이다.

손이 다시 떨린다. 눈 여섯이 한꺼번에 돌아온다.` },
  { path: 'watcher', stat: 'AGI', dc: 16, how: 'run', text: '골목을 꺾고 또 꺾는다. 소리가 다시 날 때까지.',
    win: `뒤에서 아무 소리도 나지 않는다. 그래서 더 빨리 뛴다.

네 번째 골목에서 땅이 다시 떨리기 시작한다. 살았다는 뜻이다. 떨리면 먼 것이다. 당신은 벽에 이마를 대고, 땅이 떨리는 것을 고맙게 듣는다.

그래도 저것은 당신을 보았다.`,
    lose: `뛴다. 담이 사라진다. 돌아간 것이 아니라 뚫고 온 것이다.

그것이 허공에서 몸을 꺾는다. 그렇게 큰 것이 그렇게 꺾일 수는 없다. 앞에 내려선다.

땅은 한 번도 떨리지 않는다.` },
  { path: 'angel', stat: 'VIT', dc: 17, how: 'shield', text: '사람들이 빠져나갈 때까지 그 앞에 선다.',
    win: `그것이 포효한다. 소리가 아니다. 머릿속에서 문이 한꺼번에 닫히는 느낌이다. 당신은 서 있다. 서 있는 것 말고는 아무것도 기억나지 않는다.

정신이 들었을 때 거리는 비어 있다. 뒤쪽 거리도 비어 있다. 다 빠져나갔다.

그것이 빈 거리를 한 번 보고, 당신을 한 번 본다. 다음을 기약하는 눈이다.`,
    lose: `포효 한 번에 무릎이 꺾인다. 그것이 당신을 넘어 사람들을 본다. 당신은 그 앞발을 붙잡는다.

붙잡힌 것은 앞발이 아니라 당신이다.` },
  { path: 'demon', stat: 'PWR', dc: 19, duel: true, how: 'strike', text: '등에 박힌 사슬을 잡고 매달린다.',
    win: `사슬이 손바닥을 태운다. 놓지 않는다.

그것이 벽을 들이받는다. 당신도 같이 들이받는다. 셋째 벽에서 쇠가 끊어진다. 손에 고리 하나가 남는다. 그것의 등에서 검붉은 것이 솟는다.

그것이 처음으로 소리를 낸다. 개가 내는 소리와 똑같다. 그래서 잠깐 손이 풀린다.

그것은 그 사이에 없다.`,
    lose: `손이 닿기도 전에 꼬리가 온다. 뼈로 된 칼이 셋 달린 꼬리다. 외투가 세 줄로 갈라진다.

조금만 더 가까웠으면 외투가 아니었다.` }
];
const FELL = `세 번째 고리가 끊어진다.

그것이 선다. 천 년 만에 등이 가벼워진 얼굴이다. 한 걸음을 걷는다. 두 걸음을 걷는다. 세 걸음째에 앞다리가 접힌다.

쿵.

여섯 개의 눈이 하나씩 빛을 잃는다. 마지막 눈이 당신을 본다. 당신은 떨지 않는다. 그것이 당신의 손을 한 번 확인하고, 눈빛이 꺼진다.`;
const THROWN = `눈을 떴을 때는 아침이다. 왜 살아 있는지 모른다.

먹을 것이 되려면 더 떨어야 했던 모양이다. 그것은 당신을 남겨 두고 갔다. 다 익지 않은 것을 나무에 두고 가는 사람처럼.`;

export const isOut = open => Boolean(open?.argash && !open.argash.end);
/** It leaves the temple. `from`: the city of the temple, `home`: the one of the player, which it leaves alone at first. */
export function letOut(open, day, from, home) {
  const list = near(from, 9).filter(id => id !== home);
  open.argash = { c: list[Math.floor(chance(open, 'way') * list.length)], day, next: day + 1, raids: 0, seen: false, hurt: 0, met: 0 };
}

/** A day of it. Changes `open.argash`; returns { news: [{ c, t, b, a }], shakes }. `here`: the city the player is in. `isBusy`: it stands before the player. */
export function argashDay(open, day, { here, isBusy = false }) {
  const x = open.argash;
  const news = [];
  if (!isOut(open) || isBusy) return { news, shakes: 0 };
  if (x.seen && x.c !== here && day - x.met >= 1) { // Straight towards the one it saw, a city every day
    const left = id => distanceKm(getCity(id), getCity(here));
    const next = CITIES.filter(c => c.id !== x.c && distanceKm(getCity(x.c), c) <= ARGASH.STRIDE).map(c => c.id).sort((a, b) => left(a) - left(b))[0];
    x.c = next && left(next) < left(x.c) ? next : here; // No sea is wide enough
    x.day = day;
    news.push({ c: x.c, t: fill(ARGASH_NEWS.hunts, { c: getCity(x.c).name }), b: true });
    return { news, shakes: 0 };
  }
  if (day < x.next) return { news, shakes: 0 };
  if (x.raids) { const way = near(x.c); x.c = way[Math.floor(chance(open, `go-${day}`) * way.length)]; }
  const words = { c: getCity(x.c).name };
  news.push({ c: x.c, b: true, t: fill(x.raids ? ARGASH_NEWS.raid[(x.raids - 1 + Math.floor(chance(open, 'from') * 5)) % ARGASH_NEWS.raid.length] : ARGASH_NEWS.first, words), ...(x.raids ? { a: 'argash' } : {}) });
  x.raids += 1;
  if (x.raids === ARGASH.NAMED) news.push({ t: ARGASH_NEWS.named, b: true });
  x.day = day;
  const [least, most] = ARGASH.REST;
  x.next = day + least + Math.floor(chance(open, `rest-${day}`) * (most - least + 1));
  return { news, shakes: x.raids > 1 ? ARGASH.SHAKES : 0 };
}

const isHere = (open, city) => isOut(open) && open.argash.c === city;
/** Whether it finds the player on this turn. */
export const argashComes = (open, city, day, number) => isHere(open, city) && open.argash.seen && day - open.argash.met >= ARGASH.HUNTS && number < ARGASH.COMES;
export function argashChoices(open, city) {
  if (!isHere(open, city) || open.event || open.finale || open.piece !== null) return [];
  return [{ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'argash' }, text: '땅이 떨리는 쪽으로 간다.', note: `아르가쉬 · 위험 ${'★'.repeat(9)}` }];
}
export const argashEvent = (open, withFoe) => ({
  type: 'argash', title: MEET.title, text: `${MEET.text}${open.argash.met ? MEET.again : ''}`, habit: 'press',
  foe: withFoe({ name: ARGASH.NAME, role: '백여덟 짐승 가운데 하나', voice: '소리를 내지 않는다. 아주 가끔 개처럼 낑낑거린다', goal: '떠는 것을 끝까지 쫓는다', stats: STATS }, '게이트 너머'),
  ways: WAYS.map(w => ({ ...w }))
});
export const goesToIt = open => (isOut(open) ? '당신은 떨림이 커지는 쪽으로 걷는다. 마주 오던 사람들이 모두 뛰고 있다. 아무도 당신을 말리지 않는다. 그럴 숨이 없다.' : '땅은 조용하다. 여기 있던 것은 떠났다.');

/** How a meeting ends: { argash, thrown, deed, stability, fallen, tell }. Something of the player's own lets them get away, no more. */
export function judgeArgash(open, { way, success, words }) {
  if (!success) return { argash: { lost: true }, thrown: true, tell: [way?.lose, THROWN].filter(Boolean).join('\n\n') };
  const { how } = way || { how: 'run' };
  const isLast = how === 'strike' && open.argash.hurt + 1 >= ARGASH.HURTS;
  return {
    argash: { how, isLast }, tell: isLast ? `${words}\n\n${FELL}` : words,
    ...(how === 'shield' ? { stability: ARGASH.SHIELD, deed: { text: '아르가쉬 앞을 막아서서 거리 하나를 비웠다', good: 4 } } : {}),
    ...(how === 'strike' ? { stability: isLast ? ARGASH.SLAIN : 1, deed: { text: isLast ? '아르가쉬를 쓰러뜨렸다' : '아르가쉬의 등에 박힌 사슬을 끊었다', good: isLast ? 6 : 3 } } : {}),
    ...(isLast ? { fallen: { name: ARGASH.NAME, foe: { name: ARGASH.NAME, stats: STATS }, size: 'king', worth: ARGASH.WORTH, human: false, beast: true, part: 1, ask: true, look: '쓰러진 자리에서 똑같은 짐승이 하나 더 일어난다. 등에 사슬이 없다. 그것은 제 등을 몇 번이고 돌아본다.', story: '북쪽에 열두 나라가 있던 때에, 그것은 마지막 성문 앞에 엎드려 있었다. 물라고 하기 전까지는 물지 않는 개였다. 물라고 한 사람의 얼굴은 기억나지 않는다. 떨고 있던 것만 기억난다.' } } : {})
  };
}
/** Puts it into the world. Changes `open.argash`; returns the news, or null. */
export function argashAfter(open, { how, isLast, lost }, { day, city, who }) {
  const x = open.argash;
  if (!x) return null;
  x.met = day;
  x.seen = lost || ['run', 'shield', 'strike'].includes(how); // Only counting makes it forget
  if (lost || how !== 'strike') return null;
  x.hurt += 1;
  if (isLast) x.end = day;
  else { const way = near(x.c); x.c = way[Math.floor(chance(open, `hurt-${day}`) * way.length)]; x.next = day + ARGASH.REST[1]; }
  return { c: city, b: true, t: fill(isLast ? ARGASH_NEWS.slain : ARGASH_NEWS.hurt, { c: getCity(city).name, w: who }), ...(isLast ? { a: 'slain' } : {}) };
}

export const ARGASH_HINT = '떨림이 멎으면 가까이 온 것입니다. 떠는 사람을 쫓습니다. 숨을 세면 놓칩니다.';
/** For the AI: only when it is near or known. */
export function argashDirective(state) {
  const open = state.story?.open;
  if (!open?.argash || open.piece !== null || !open.argash.raids) return '';
  const { c, seen, hurt, end } = open.argash;
  if (end) return '아르가쉬는 주인공의 손에 쓰러졌다. 다시 나타나지 않는다.';
  return `운봉사 지하에서 풀려난 짐승 아르가쉬는 지금 ${getCity(c).name}에 있다. 주인공이 있는 곳에 마음대로 등장시키지 마라. 소문과 땅울림으로만 비친다.${seen ? ' 그것은 주인공을 보았고, 쫓고 있다.' : ''}${hurt ? ` 등에 박힌 사슬이 ${hurt}번 끊겼다.` : ''}`;
}
/** For the status: { city, raids, seen, hurt, end } or null. */
export const argashStatus = open => (open?.argash?.raids ? { name: open.argash.raids >= ARGASH.NAMED || open.argash.met || open.tomb?.monk ? ARGASH.NAME : '이름 모를 짐승', city: getCity(open.argash.c).name, at: open.argash.c, seen: open.argash.seen, hurt: open.argash.hurt, end: open.argash.end || 0 } : null);
