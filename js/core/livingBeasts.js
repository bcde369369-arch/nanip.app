// The beasts from the gates live whether anybody looks or not: they are born, wander, feed, eat one another, and the few that last are given a name.
// The oldest take a city for themselves. One that once threw the player down remembers them. Pure rules and hand-written words; no AI.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { CREATURES } from './earthLife.js?v=1.3.0';
import { withParticle } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export const BEASTS = {
  FIRST: 8, MOST: 26, BORN: 0.4, // How many there are at first and at most, and how often one more comes on a day
  NAME: 34, NAME_DAYS: 10, LORD: 72, LORD_DAYS: 40, LORDS: 5, // What earns a name, and what a city
  MOVE: 0.22, REACH: 6, // How often one goes on, to one of so many cities near by
  FEED: [0.4, 1.3], WAR_FEED: 1.2, // What a day brings, and how much more where people fight
  EATS: 0.45, SHARE: 0.35, // How often two in one city meet, and what the winner keeps of the other
  HUNTED: 0.022, LORD_HUNTED: 0.01, // How often those who guard a city bring one down
  GROWS: 9, MET: 6, DRAG: 0.06, FALLEN: 40 // What a win over the player brings; how many that met them are spared; what a lord costs the defence of its city
};
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 11);
const chance = (open, name) => seeded(open.seed, codeOf(`beast-${name}`));
const pick = (list, number) => list[Math.floor(number * list.length)];
const kindOf = b => CREATURES[b.k];
const two = id => getCity(id).name;

/** For each of the eight kinds, in the order of CREATURES: what people call one that lasts, and what it leaves on the one that ate it. */
const KINDS = [
  { names: ['검은 식사', '연기 삼킨 입', '마지막 굴뚝', '그을음의 어미', '꺼진 부엌'], mark: '등줄기에 굴뚝 같은 뼈가 줄지어 솟아 연기를 뿜는다.' },
  { names: ['천 장의 입', '읽히지 않는 책', '붉은 전단', '접힌 이빨', '바람의 목록'], mark: '살갗 밑에서 젖은 종이가 넘어가는 소리가 난다.' },
  { names: ['그치지 않는 비', '우산 속의 밤', '젖은 손님', '빗소리의 주인', '마르지 않는 발자국'], mark: '지나간 자리마다 비가 오지 않는데도 바닥이 젖어 있다.' },
  { names: ['얼어붙은 종소리', '열두 번째 타종', '깨진 새벽', '걷는 종루', '울지 않는 쇠'], mark: '걸음마다 갈비뼈 안에서 종이 운다.' },
  { names: ['재의 충견', '이름표의 주인', '꺼지지 않는 꼬리', '돌아온 충직', '구두를 문 불'], mark: '목덜미에 그을린 이름표가 여럿 걸려 있다.' },
  { names: ['접힌 손가락', '마지막 하나', '틀리지 않는 셈', '백까지 센 것', '빈 숫자'], mark: '등에서 자란 손가락이 쉬지 않고 무언가를 센다.' },
  { names: ['벽 속의 숲', '천 개의 악수', '놓지 않는 손', '손톱의 정원', '붙잡는 골목'], mark: '옆구리에 손들이 풀처럼 돋아 저희끼리 깍지를 낀다.' },
  { names: ['천장의 혼례', '거꾸로 핀 부케', '붉은 자락', '끝나지 않는 행진', '하객을 기다리는 이'], mark: '몸이 가끔 천장에 거꾸로 붙는다. 그때마다 흰 천이 위로 흘러내린다.' }
];
const WORDS = {
  born: ['{c}에서 닫힌 줄 알았던 게이트가 밤새 한 번 열렸다. ‘{n}’ 하나가 나오는 것을 본 사람이 있다.', '{c}의 골목에 ‘{n}’ 하나가 들어갔다. 나오는 것은 아무도 보지 못했다.', '{c}에서 개들이 한꺼번에 짖다가 한꺼번에 그쳤다. 그 뒤로 ‘{n}’ 하나가 보인다.'],
  named: ['{c} 사람들이 그것에게 이름을 붙였다. {b}. 이름이 생겼다는 것은 살아남은 사람이 여럿이라는 뜻이다.', '벽보에 새 이름이 올랐다. {b}. {c}에서 {d}일을 버틴 놈이다. 현상금 칸은 아직 비어 있다.', '{c}에서는 이제 해가 지면 {b:을} 입에 올리지 않는다. 부르면 온다고 한다.'],
  moved: ['{b:이} {f:을} 떠났다. 발자국은 {c} 쪽으로 나 있다.', '{b:이} {c}에 나타났다. 앞서 {f}에서는 사흘째 조용하다.', '{c}의 가로등이 외곽부터 하나씩 꺼졌다. 마지막 등 밑에 {b:이} 서 있었다.'],
  ate: ['{c}에서 두 짐승이 만났다. 아침까지 남은 것은 {b}뿐이다. {o:은} 뼈도 남지 않았다.', '{b:이} {c}에서 {o:을} 먹었다. 먹고 나서 그것의 소리를 냈다.', '{c}의 다리 밑에 {o}의 껍질만 걸려 있다. 속을 파먹은 것은 {b:이다}.'],
  fell: ['{c}의 사냥꾼들이 {b:을} 쓰러뜨렸다. 여럿이 들어갔고 몇이 나왔다.', '{b:이} {c}에서 끝났다. 마지막에 그것을 찌른 사람은 이름을 밝히지 않았다.', '{c}의 광장에 {b:이} 누워 있다. 사람들은 하루가 지나도록 가까이 가지 못한다.'],
  lord: ['{c} 사람들이 큰길을 비웠다. 이제 그 길은 {b}의 것이다.', '{b:이} {c}의 가장 높은 곳에 몸을 말았다. 도시가 제 둥지라는 뜻이다. 밤이면 창문마다 불을 끈다.', '{c}의 시청이 문을 닫았다. 문 앞에 {b:이} 엎드려 있다. 아무도 쫓아내러 오지 않는다.'],
  lordFell: ['{c}의 주인이 죽었다. {b:이} 쓰러지는 데 하룻밤이 걸렸고, 쓰러지고도 한참 동안 도시가 떨렸다.', '{b:이} 끝났다. {c} 사람들이 오랜만에 큰길을 걷는다. 뛰는 사람은 없다.'],
  lordAte: ['{c}의 주인이 바뀌었다. {b:이} {o:을} 먹고 그 자리에 앉았다.'],
  sign: ['{c}의 쥐가 모두 사라졌다. {b:이} 자리를 고르고 있다는 말이 돈다.', '{b:이} {c:을} 한 바퀴 돌았다. 짐승이 제 땅을 재는 걸음이라고 한다.'],
  yours: ['당신과 마주친 적이 있는 그놈이다.']
};
/** The particle follows the last letter, not the quotation mark. */
export const joined = (word, particle) => (word.endsWith('’') ? `${word}${withParticle(word.slice(0, -1), particle).slice(word.length - 1)}` : withParticle(word, particle));
const fill = (text, w) => text.replace(/\{(\w)(?::([^}]+))?\}/g, (_, key, particle) => (particle ? joined(w[key], particle) : w[key]));
export const sizeOf = b => (b.lord ? 7 : Math.min(6, 1 + Math.floor(b.p / 14)));
export const callOf = b => (b.name ? `‘${b.name}’` : `‘${kindOf(b).name}’`);
export const plainName = b => b.name || kindOf(b).name;

export const wildsOf = open => (open.wilds ||= { list: [], fallen: [], n: 0 });
const LARGE = ['한 층 높이로 자랐다.', '두 층 높이로 자랐다. 지나갈 때 전선이 끊어진다.', '도시의 지붕들 위로 등이 보인다. 숨을 쉴 때마다 구름이 낮아진다.'];
/** How it looks now: what it was born as, how large it is, and what it took from those it ate. */
export function lookOf(b) {
  const size = sizeOf(b);
  return [kindOf(b).look, size >= 7 ? LARGE[2] : size >= 5 ? LARGE[1] : size >= 3 ? LARGE[0] : '', ...b.marks.map(k => KINDS[k].mark)].filter(Boolean).join(' ');
}
/** One of them as the game meets it. */
export const asBeast = b => ({ id: b.id, name: plainName(b), kind: kindOf(b).name, look: lookOf(b), level: sizeOf(b), habit: kindOf(b).habit, city: b.c, wild: true, lord: Boolean(b.lord), won: b.won, isNamed: Boolean(b.name) });
/** Those people speak of: the ones with a name, and those the player met. */
export const knownIn = (open, cityId) => (open.wilds?.list || []).filter(b => b.c === cityId && (b.name || b.won)).sort((a, b) => b.p - a.p).map(asBeast);
export const youngIn = (open, cityId) => (open.wilds?.list || []).filter(b => b.c === cityId && !b.name && !b.won).map(asBeast);
export const lordOf = (open, cityId) => (open.wilds?.list || []).find(b => b.lord && b.c === cityId) || null;
export const dragOf = (open, cityId) => (lordOf(open, cityId) ? -BEASTS.DRAG : 0);

const near = new Map();
/** The cities it can walk to. */
const around = id => { if (!near.has(id)) near.set(id, CITIES.filter(c => c.id !== id).sort((a, b) => distanceKm(getCity(id), a) - distanceKm(getCity(id), b)).slice(0, BEASTS.REACH).map(c => c.id)); return near.get(id); };

function bear(open, day, at = null) {
  const w = wildsOf(open);
  w.n += 1;
  const b = { id: `wild-${w.n}`, k: Math.floor(chance(open, `kind-${w.n}`) * CREATURES.length), c: at || pick(CITIES, chance(open, `home-${w.n}`)).id, born: day, p: 3 + chance(open, `power-${w.n}`) * 9, ate: 0, marks: [], won: 0 };
  w.list.push(b);
  return b;
}
/** A name nobody living has. The city that gave it stays in it. */
function nameIt(open, b, day) {
  const taken = new Set([...open.wilds.list, ...open.wilds.fallen].map(x => x.name));
  const { names } = KINDS[b.k];
  const from = Math.floor(chance(open, `name-${b.id}`) * names.length);
  const free = names.map((_, i) => `${two(b.c)}의 ${names[(from + i) % names.length]}`);
  b.name = free.find(n => !taken.has(n)) || `${free[0]} ${b.id.slice(5)}`;
  b.named = day;
}
/** Takes one out of the world. `by`: words on how it ended. */
function end(open, b, day, by) {
  const w = wildsOf(open);
  w.list = w.list.filter(x => x !== b);
  if (b.name) w.fallen = [...w.fallen, { n: b.name, c: b.c, d: day, days: day - b.born, by, ...(b.lord ? { lord: 1 } : {}) }].slice(-BEASTS.FALLEN);
}

/**
 * A day in their lives. `isFought(city)`: people fight there or the city is taken; `isShut(city)`: no beast may ever own it; `isBusy`: the id of the one that stands before the player; `ringed`: of the one the five houses stand around, which cannot walk away.
 * Changes `open.wilds`; returns what is told of it: [{ c, t, b, a, id }], without an hour.
 */
export function beastDay(open, day, { isFought = () => false, isShut = () => false, isBusy = null, ringed = null } = {}) {
  const w = wildsOf(open);
  const news = [];
  const luck = (b, what) => chance(open, `${b.id}-${what}-${day}`);
  const tell = (kind, b, more = {}) => {
    const words = { c: two(b.c), n: kindOf(b).name, b: callOf(b), d: String(day - b.born), f: more.from ? two(more.from) : '', o: more.other ? callOf(more.other) : '' };
    const own = b.won && ['named', 'lord'].includes(kind) ? ` ${fill(WORDS.yours[0], words)}` : '';
    news.push({ c: b.c, id: b.id, kind, t: `${fill(pick(WORDS[kind], luck(b, `words-${kind}`)), words)}${own}`, ...(more.loud ? { b: true, a: more.loud } : more.big || own ? { b: true } : {}) });
  };
  if (!w.n) for (let i = 0; i < BEASTS.FIRST; i++) { const b = bear(open, day); b.p += chance(open, `first-${i}`) * 14; }
  if (w.list.length < BEASTS.MOST && chance(open, `born-${day}`) < BEASTS.BORN) { const b = bear(open, day); if (luck(b, 'seen') < 0.4) tell('born', b); }

  const spared = new Set(w.list.filter(b => b.won && !b.name).slice(-BEASTS.MET)); // What threw the player down lives at least until it is known
  for (const b of [...w.list]) {
    if (b.id === isBusy || b.id === ringed || !w.list.includes(b)) continue;
    const [least, most] = BEASTS.FEED;
    b.p = Math.min(100, b.p + (least + luck(b, 'feed') * (most - least)) * (isFought(b.c) ? 1 + BEASTS.WAR_FEED : 1) * (b.lord ? 0.3 : 1));
    if (!b.lord && luck(b, 'move') < BEASTS.MOVE) {
      const from = b.c;
      const ways = around(b.c);
      const bloody = ways.filter(isFought); // They smell where people fall
      b.c = pick(bloody.length && luck(b, 'smell') < 0.5 ? bloody : ways, luck(b, 'way'));
      if (b.name && luck(b, 'told') < 0.5) tell('moved', b, { from });
    }
    if (!spared.has(b) && luck(b, 'hunt') < (b.lord ? BEASTS.LORD_HUNTED : BEASTS.HUNTED)) {
      if (b.name) tell(b.lord ? 'lordFell' : 'fell', b, b.lord ? { loud: 'slain' } : { big: true });
      end(open, b, day, '사냥꾼들에게 쓰러짐');
    }
  }
  // Two in one city: the larger one mostly stays
  for (const b of [...w.list]) {
    if (!w.list.includes(b) || b.id === isBusy || b.id === ringed) continue;
    const other = w.list.find(x => x !== b && x.c === b.c && x.id !== isBusy && x.id !== ringed && !spared.has(x) && !spared.has(b));
    if (!other || luck(b, 'meet') >= BEASTS.EATS) continue;
    const [won, lost] = luck(b, 'wins') < b.p / (b.p + other.p) ? [b, other] : [other, b];
    won.p = Math.min(100, won.p + lost.p * BEASTS.SHARE);
    won.ate += 1;
    if (lost.k !== won.k) won.marks = [...won.marks.filter(k => k !== lost.k), lost.k].slice(-2);
    end(open, lost, day, `${callOf(won)}에게 먹힘`);
    if (lost.lord) { won.lord = day; if (!won.name) nameIt(open, won, day); tell('lordAte', won, { other: lost, loud: 'lord' }); }
    else if (won.name || lost.name) tell('ate', won, { other: lost, big: Boolean(lost.name) });
  }
  for (const b of w.list) {
    if (!b.name && b.p >= BEASTS.NAME && day - b.born >= BEASTS.NAME_DAYS) { nameIt(open, b, day); tell('named', b, { big: true }); continue; }
    if (!b.name || b.lord || b.p < BEASTS.LORD || day - b.born < BEASTS.LORD_DAYS || isShut(b.c) || isFought(b.c) || lordOf(open, b.c) || w.list.filter(x => x.lord).length >= BEASTS.LORDS) { delete b.sign; continue; }
    if (!b.sign || b.signAt !== b.c) { b.sign = day; b.signAt = b.c; tell('sign', b); continue; } // Always a sign before it
    if (day - b.sign >= 2) { b.lord = day; delete b.sign; delete b.signAt; tell('lord', b, { loud: 'lord' }); }
  }
  return news;
}

/** What came out of a gate and threw the player down goes on living. Returns it. */
export function letLoose(open, day, title, city) {
  const k = CREATURES.findIndex(c => c.name === title);
  if (k < 0) return null;
  const b = bear(open, day, city);
  Object.assign(b, { k, won: 1, p: 14 + chance(open, `loose-${b.id}`) * 8 });
  return b;
}
/** One of them won over the player once more. */
export function feedOn(open, id) {
  const b = open.wilds?.list.find(x => x.id === id);
  if (b) { b.won += 1; b.p = Math.min(100, b.p + BEASTS.GROWS); }
  return b || null;
}
/** Somebody ended or took one of them. Returns the beast as it was. */
export function takeBeast(open, id, day, by) {
  const b = open.wilds?.list.find(x => x.id === id);
  if (!b) return null;
  end(open, b, day, by);
  return structuredClone(b);
}
/** One that was kept somewhere is loose again, larger than before. */
export function beastBack(open, was, city, stronger) {
  const w = wildsOf(open);
  const b = { ...was, c: city, p: Math.min(100, was.p + stronger) };
  delete b.lord; delete b.sign; delete b.signAt;
  w.fallen = w.fallen.filter(x => x.n !== b.name);
  w.list.push(b);
  return b;
}
/** The player ended one of them. Returns { c, t, b, a } for the news if it had a name. */
export function endBeast(open, id, day, who) {
  const b = open.wilds?.list.find(x => x.id === id);
  if (!b) return null;
  end(open, b, day, `${who}에게 쓰러짐`);
  return b.name ? { c: b.c, b: true, t: `${withParticle(who, '이')} ${two(b.c)}에서 ${joined(callOf(b), '을')} 끝냈다.${b.lord ? ' 도시 하나가 주인을 잃었다. 사람들이 창문을 연다.' : ` 그 이름은 ${day - b.born}일을 살았다.`}`, ...(b.lord ? { a: 'slain' } : {}) } : null;
}
/** What is said when a lord is not killed but made to leave. */
export const LEAVES = {
  watcher: '한참을 보니 버릇이 있다. 당신은 그 버릇의 반대쪽으로 도시의 불을 하나씩 끈다. {n:이} 몸을 풀고 일어선다. 빌딩 하나가 무게를 잃고 삐걱댄다. 그것은 도시 밖으로 걸어 나간다. 죽은 것은 아니다. 발자국이 향한 쪽에 다른 도시가 있다.',
  angel: '당신이 버티는 동안 마지막 사람이 다리를 건넌다. 먹을 것이 없는 도시는 둥지가 아니다. {n:이} 빈 거리를 한 번 돌아보고 떠난다. 죽은 것은 아니다. 발자국이 향한 쪽에 다른 도시가 있다.'
};
/** A lord loses its city and goes to another, weaker and with one more to remember. */
export function driveOut(open, id, day, who) {
  const b = open.wilds?.list.find(x => x.id === id);
  if (!b?.lord) return null;
  const from = b.c;
  b.c = pick(around(from), chance(open, `driven-${id}-${day}`));
  delete b.lord;
  b.p = Math.max(BEASTS.NAME, b.p - 25);
  b.won ||= 1;
  return { c: from, t: `${withParticle(who, '이')} ${two(from)}에서 ${joined(callOf(b), '을')} 몰아냈다. 발자국은 ${two(b.c)} 쪽으로 나 있다.` };
}
const AGAIN = ['그것이 고개를 든다. 이쪽을 알아본다. 당신과 한 번 마주쳤던 놈이다. 그때를 잊지 않았다.', '냄새를 맡는 소리가 난다. 그것은 당신을 기억한다. 당신이 도망친 방향까지 기억한다.'];
export const greeting = b => (b.won ? AGAIN[(b.won - 1) % AGAIN.length] : b.lord ? '이 도시의 주인이다. 둘레 세 골목에는 아무것도 살지 않는다.' : '');

/** Those with a name, the largest first, and those who had one: { named, lords, fallen, count }. */
export function beastStatus(open) {
  const list = open.wilds?.list || [];
  const named = list.filter(b => b.name).sort((a, b) => Number(Boolean(b.lord)) - Number(Boolean(a.lord)) || b.p - a.p)
    .map(b => ({ id: b.id, name: b.name, kind: kindOf(b).name, c: b.c, city: two(b.c), size: sizeOf(b), born: b.born, lord: b.lord || 0, ate: b.ate, won: b.won }));
  return { named, lords: named.filter(b => b.lord), fallen: [...(open.wilds?.fallen || [])].reverse(), count: list.length };
}
export const beastWords = () => Object.values(WORDS).flat().length;
