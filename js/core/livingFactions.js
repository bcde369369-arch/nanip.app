// Living Factions: the powers of the open world quarrel, ally, fight and fall while the player is elsewhere.
// Rules only, on `open.powers`: nothing here reads the clock, the screen or an AI. Where things happen is told by the caller.
import { clamp } from './gameBrain.js';
import { seeded } from './soulEngine.js?v=1.8.0';

export const TENSE_DAYS = 2; // From the first threat to the war
const WAR_DAYS = 6; // A war nobody wins ends by itself
const MOST_WARS = 2;
const MOST_FALLEN = 2; // The world does not run out of powers
const WEAK = 12;
const HATE = -55, FRIEND = 55;
const COOLED = 30; // An alliance does not outlive a feeling below this
const ODDS = [0.1, 0.9]; // Nobody is sure of a battle
const ALLY_HELP = 0.2; // The part of an ally's power that counts in a battle
const BATTLE = { won: 2, lost: [7, 12], heir: 10 }; // `heir`: for the one who takes a fallen power's place

/** How they stand to each other before anything happens. */
const NATURE = {
  'agency|cult': -36, 'cult|keeper': -32, 'agency|demon': -22, 'clan|demon': -32, 'clan|corp': -20, 'corp|keeper': -20, 'cult|clan': -12, 'clan|cult': -12,
  // The hidden sects, once their names are known
  'bingung|magyo': -45, 'bingung|hyeolgyo': -42, 'clan|magyo': -34, 'agency|hyeolgyo': -32, 'keeper|magyo': -24, 'hyeolgyo|magyo': -8, 'bingung|keeper': 16, 'magyo|market': 26,
  'light|yeok': -48, 'light|magyo': -30, 'cult|light': -34, 'demon|light': -36, 'hyeolgyo|light': -26, 'agency|light': 18, 'keeper|light': 12, 'cult|yeok': -14, 'demon|yeok': 14,
  'light|odok': -40, 'clan|odok': -28, 'agency|odok': -26, 'magyo|odok': 10, 'market|odok': 14, 'bingung|yasu': -34, 'clan|yasu': -22, 'agency|yasu': -24, 'corp|yasu': -26, 'demon|yasu': 10,
  // The five great houses
  'namgung|tang': -38, 'tang|zhuge': -20, 'hwangbo|zhuge': -24, 'gold|hwangbo': -18, 'gold|namgung': -26, 'gold|tang': 14, 'namgung|zhuge': 18, 'hwangbo|namgung': 8, 'gold|zhuge': 10,
  'clan|namgung': 22, 'agency|zhuge': 20, 'odok|tang': -40, 'corp|gold': -14, 'gold|market': 22, 'agency|tang': -18, 'hwangbo|yasu': -22, 'magyo|namgung': -30,
  'agency|corp': 28, 'clan|keeper': 32, 'demon|market': 24, 'corp|market': 18, 'cult|demon': 8, 'agency|clan': 6
};
/** The numbers of this engine, for its page. */
export const POWER_RULES = { TENSE_DAYS, WAR_DAYS, MOST_WARS, MOST_FALLEN, WEAK, HATE, FRIEND, COOLED, ODDS, ALLY_HELP, BATTLE, NATURE };
const pairOf = (a, b) => [a, b].sort().join('|');
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const pick = (list, number) => list[Math.floor(number * list.length)];

/** Everybody who counts, with those who came later taken in. Changes and returns `open.powers`. */
export function powersOf(open, ids) {
  const p = (open.powers ||= { f: {}, ties: {}, wars: [], tense: [], pacts: [], land: {}, log: [] });
  const number = name => seeded(open.seed, codeOf(`power-${name}`));
  for (const id of ids) {
    if (p.f[id]) continue;
    p.f[id] = { power: 38 + Math.floor(number(id) * 25), gone: null };
    for (const other of Object.keys(p.f)) if (other !== id) p.ties[pairOf(id, other)] = (NATURE[pairOf(id, other)] || 0) + Math.floor(number(pairOf(id, other)) * 31) - 15;
  }
  return p;
}
export const isGone = (open, id) => Boolean(open.powers?.f[id]?.gone);
/** Who took the place of a fallen power: the one that stands today. */
export function heirOf(open, id) {
  let now = id;
  while (isGone(open, now)) now = open.powers.f[now].gone.by;
  return now;
}
export const warsOf = (open, id) => (open.powers?.wars || []).filter(w => w.a === id || w.b === id);
export const feudIn = (open, cityId) => (open.powers?.wars || []).find(w => w.city === cityId) || null;
export function sway(open, id, by) { const f = open.powers?.f[id]; if (f && !f.gone) f.power = clamp(f.power + by, 1, 100); }
export function warm(open, a, b, by) { const key = pairOf(a, b); if (open.powers?.ties[key] !== undefined) open.powers.ties[key] = clamp(open.powers.ties[key] + by, -100, 100); }

function note(p, day, kind, a, b) { p.log = [...p.log, { day, kind, a, b }].slice(-80); }

/** Ends a war without a victor. */
export function makePeace(open, war, day) {
  const p = open.powers;
  p.wars = p.wars.filter(w => w !== war && !(w.a === war.a && w.b === war.b));
  p.ties[pairOf(war.a, war.b)] = -15;
  note(p, day, 'peace', war.a, war.b);
}

/** How likely `side` is to win a battle of a war. `help` and `against`: the power others bring to each. */
export function battleOdds(open, war, side, help = 0, against = 0) {
  const p = open.powers;
  const force = id => p.f[id].power + p.pacts.filter(x => x.split('|').includes(id)).reduce((sum, x) => sum + (p.f[x.split('|').find(y => y !== id)]?.power || 0) * ALLY_HELP, 0);
  const mine = force(side) + help;
  return clamp(0.5 + (mine / (mine + force(side === war.a ? war.b : war.a) + against) - 0.5) * 2, ...ODDS);
}

/**
 * One day of all powers. `helped(war, id)`: the power that somebody brings to one side. `kept` may not fall; `places` finds cities: front(a, b) → id, taken(from) → id or null.
 * Returns [{ kind, a, b, city, big }]: 'plot', 'favour', 'tense', 'eased', 'war', 'battle', 'peace', 'fall', 'pact', 'broken'.
 */
export function powersDay(open, ids, day, { kept, places, helped = () => 0 }) {
  const p = powersOf(open, ids);
  const number = name => seeded(open.seed, codeOf(`powers-${day}-${name}`));
  const out = [];
  const tell = (kind, a, b, more = {}) => { note(p, day, kind, a, b); out.push({ kind, a, b, ...more }); };
  const standing = Object.keys(p.f).filter(id => !p.f[id].gone);
  for (const id of standing) if (!warsOf(open, id).length) p.f[id].power = clamp(p.f[id].power + (p.f[id].power < 45 ? 2 : p.f[id].power > 70 ? -1 : 0), 1, 100);

  // Wars go on
  for (const war of [...p.wars]) {
    const [won, lost] = number(`battle-${war.a}-${war.b}`) < battleOdds(open, war, war.a, helped(war, war.a), helped(war, war.b)) ? [war.a, war.b] : [war.b, war.a];
    sway(open, won, BATTLE.won);
    sway(open, lost, -BATTLE.lost[0] - Math.floor(number(`loss-${war.a}-${war.b}`) * (BATTLE.lost[1] - BATTLE.lost[0] + 1)));
    if (p.f[lost].power <= WEAK && !kept(lost) && Object.values(p.f).filter(f => f.gone).length < MOST_FALLEN) { fall(lost, won); continue; }
    if (day - war.since >= WAR_DAYS || p.f[lost].power <= WEAK) { makePeace(open, war, day); out.push({ kind: 'peace', a: won, b: lost, city: war.city }); continue; }
    const city = places.taken(lost, won);
    if (city) p.land[city] = { to: won, from: lost };
    tell('battle', won, lost, { city: city || war.city });
  }

  // Threats become wars, or pass
  for (const t of [...p.tense]) {
    if (day - t.day < TENSE_DAYS) continue;
    p.tense = p.tense.filter(x => x !== t);
    if (p.f[t.a].gone || p.f[t.b].gone) continue;
    if (p.ties[pairOf(t.a, t.b)] > HATE + 10 || p.wars.length >= MOST_WARS) { p.ties[pairOf(t.a, t.b)] = Math.max(p.ties[pairOf(t.a, t.b)], HATE + 15); tell('eased', t.a, t.b); continue; }
    const war = { a: t.a, b: t.b, since: day, city: places.front(t.a, t.b) };
    p.wars.push(war);
    breakPact(t.a, t.b);
    tell('war', t.a, t.b, { city: war.city, big: true });
  }

  // One thing a day happens between two of them. Those who already feel strongly meet more often
  const pairs = Object.keys(p.ties).filter(key => key.split('|').every(id => !p.f[id]?.gone) && !p.wars.some(w => pairOf(w.a, w.b) === key) && !p.tense.some(t => pairOf(t.a, t.b) === key));
  const hot = [...pairs].sort((x, y) => p.ties[x] - p.ties[y]);
  const key = number('who') < 0.45 ? pick(hot.slice(0, 2), number('hot')) : number('who') < 0.65 ? pick(hot.slice(-3), number('warm')) : pick(pairs, number('any'));
  if (key) {
    const [a, b] = number('side') < 0.5 ? key.split('|') : key.split('|').reverse();
    const isBad = number('mood') < clamp(0.5 - p.ties[key] / 100, 0.15, 0.85);
    warm(open, a, b, isBad ? -12 - Math.floor(number('step') * 10) : 10 + Math.floor(number('step') * 9));
    const tie = p.ties[key];
    if (isBad) sway(open, b, -3);
    if (isBad && p.pacts.includes(key) && tie < COOLED) { breakPact(a, b); tell('broken', a, b, { big: true }); }
    else if (isBad && tie <= HATE && p.wars.length + p.tense.length < MOST_WARS) { p.tense.push({ a, b, day }); tell('tense', a, b, { big: true }); }
    else if (!isBad && tie >= FRIEND && !p.pacts.includes(key)) { p.pacts.push(key); tell('pact', a, b, { big: true }); }
    else tell(isBad ? 'plot' : 'favour', a, b);
  }
  return out;

  function breakPact(a, b) { p.pacts = p.pacts.filter(x => x !== pairOf(a, b)); }
  function fall(id, by) {
    p.f[id].gone = { by, day };
    sway(open, by, BATTLE.heir);
    p.wars = p.wars.filter(w => w.a !== id && w.b !== id);
    p.tense = p.tense.filter(t => t.a !== id && t.b !== id);
    p.pacts = p.pacts.filter(x => !x.split('|').includes(id));
    tell('fall', by, id, { big: true });
  }
}

/** A power ended by the player's own hand. `by` takes its place. */
export function endPower(open, id, by, day) {
  const p = open.powers;
  if (!p?.f[id] || p.f[id].gone) return;
  p.f[id].gone = { by, day };
  p.wars = p.wars.filter(w => w.a !== id && w.b !== id);
  p.tense = p.tense.filter(t => t.a !== id && t.b !== id);
  p.pacts = p.pacts.filter(x => !x.split('|').includes(id));
}

/** The balance of power for the notebook: [{ id, power, strength, gone, wars, allies }], the strongest first. */
export function powerStatus(open) {
  const p = open.powers;
  if (!p) return [];
  const words = n => (n >= 70 ? '막강하다' : n >= 50 ? '강하다' : n >= 30 ? '버티고 있다' : '위태롭다');
  return Object.entries(p.f).map(([id, f]) => ({
    id, power: f.power, strength: f.gone ? '무너졌다' : words(f.power), gone: f.gone, wars: warsOf(open, id).map(w => ({ foe: w.a === id ? w.b : w.a, city: w.city })),
    tense: p.tense.filter(t => t.a === id || t.b === id).map(t => (t.a === id ? t.b : t.a)), allies: p.pacts.filter(x => x.split('|').includes(id)).map(x => x.split('|').find(y => y !== id))
  })).sort((a, b) => Number(Boolean(a.gone)) - Number(Boolean(b.gone)) || b.power - a.power);
}

// ----- In words. {a} did it to {b}, in {c} -----

export const POWER_NEWS = {
  plot: ['{b}의 창고가 밤사이 비었다. {a} 쪽 사람을 보았다는 말이 돈다.', '{b}의 연락책이 사흘째 돌아오지 않는다. {a:은} 모르는 일이라고 한다.', '{a:이} {b}의 약점이 적힌 문서를 샀다는 소문이 있다.', '{b}의 모임에 {a}의 귀가 있었다. 의자 하나가 비어 있다.'],
  favour: ['{a:이} {b}의 부상자들을 받아 주었다.', '{a:과} {b:이} 같은 탁자에 앉았다. 오래 이야기했다고 한다.', '{b:이} 잃어버린 물건을 {a:이} 돌려보냈다. 값은 말하지 않았다.'],
  tense: ['{a:이} {b}에게 마지막 말을 보냈다. 이틀 안에 답이 없으면 피로 묻겠다고 한다.', '{a:과} {b}의 사람들이 거리에서 마주 섰다. 아직 아무도 먼저 움직이지 않는다.'],
  eased: ['{a:과} {b:이} 한 걸음씩 물러섰다. 칼은 뽑았다가 도로 넣는 편이 더 어렵다.'],
  war: ['{a:과} {b}의 전쟁이 시작되었다. 첫 싸움터는 {c:이다}.'],
  battle: ['{c}에서 {b}의 표식이 내려가고 {a}의 표식이 올라갔다.', '{a:이} {c}에서 {b:을} 밀어냈다. 아침에 문을 연 가게는 두 곳뿐이다.'],
  peace: ['{a:과} {b:이} 싸움을 멈추었다. 이긴 쪽은 없다. 서로 묻을 사람이 많았다.'],
  fall: ['{b:이} 무너졌다. 남은 문마다 {a}의 표식이 걸린다. 한때 그 이름을 두려워하던 사람들이 간판을 떼어 땔감으로 쓴다.'],
  pact: ['{a:과} {b:이} 손을 잡았다. 한쪽을 치면 다른 쪽도 온다.'],
  broken: ['{a:이} {b:과}의 약속을 깼다. 동맹은 끝났다. 등 뒤가 가장 가까웠다.']
};

/** Ways to step into a street where two powers fight. `side` is the one helped. */
export const FEUD_WAYS = [
  { path: 'demon', side: 'a', stat: 'PWR', dc: 13, duel: true, text: '{a}의 편에 서서 {b}의 줄을 부순다.', win: '줄이 무너진다. {a}의 사람들이 당신의 이름을 외친다. {b}의 사람들도 그 이름을 외웠다.', lose: '{b}의 줄이 생각보다 두껍다. 당신은 방패에 밀려 바닥을 구른다.' },
  { path: 'demon', side: 'b', stat: 'PWR', dc: 13, duel: true, text: '{b}의 편에 서서 {a}의 줄을 부순다.', win: '당신이 선 쪽으로 싸움이 기운다. {b}의 사람들이 당신의 이름을 외친다. {a}의 사람들도 그 이름을 외웠다.', lose: '{a}의 줄이 생각보다 두껍다. 당신은 방패에 밀려 바닥을 구른다.' },
  { path: 'human', peace: true, stat: 'INF', dc: 14, text: '두 지휘관을 한 탁자에 앉힌다.', win: '한 시간 동안 아무도 먼저 앉지 않는다. 당신이 먼저 앉는다. 해가 질 무렵 종이 한 장에 이름 두 개가 적힌다. 거리가 조용해진다.', lose: '의자가 날아온다. 탁자에 앉기에는 죽은 사람이 아직 식지 않았다.' },
  { path: 'angel', rescue: true, stat: 'VIT', dc: 12, text: '싸움을 등지고, 갇힌 주민들을 빼낸다.', win: '당신은 아무 편도 들지 않는다. 등에 노인을 업고 양손에 아이를 하나씩 잡고 골목을 빠져나온다. 어느 쪽도 쏘지 않는다.', lose: '골목 끝이 막혔다. 되돌아 나오는 동안 어깨에 무언가가 박힌다.' },
  { path: 'watcher', loot: true, stat: 'SNS', dc: 12, text: '지붕 위에서 싸움이 끝나기를 기다렸다가, 남은 것을 챙긴다.', win: '두 쪽 모두 물러간 거리에 주인 없는 가방이 남아 있다. 당신은 묻지 않고 든다. 묻는 사람도 없다.', lose: '지붕에도 사람이 있었다. 같은 생각을 한 사람이다. 그가 더 빨랐다.' }
];
