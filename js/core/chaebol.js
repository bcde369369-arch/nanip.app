// Chaebol: great houses of money fight over companies while the player is elsewhere: eight across the world, ten within Korea.
// A house has to do with those of its own circle only: the wide ones with each other, and those of one country with each other.
// Rules only, on `open.chaebol`: nothing here reads the clock, the screen or an AI, and no draw ever touches the player's money.
// Every house, person and company here is made up. Money is counted in 조 원.
import { clamp } from './gameBrain.js';
import { seeded } from './soulEngine.js?v=1.6.0';

/** What a house is weak to. `kind` decides which blow lands twice as hard. */
export const WEAK = {
  press: { name: '소문', text: '이름이 더러워지는 일을 가장 두려워한다' },
  books: { name: '장부', text: '숨긴 장부가 있어 조사를 견디지 못한다' },
  heirs: { name: '후계', text: '자식들의 사이가 나쁘다' },
  debts: { name: '빚', text: '빌린 돈으로 서 있다' },
  roads: { name: '돈길', text: '한 도시에 모든 것을 걸었다' }
};
/** `ruin`: what a day's fallen cities do to its money. Some live by ruin, some die of it. */
const WORLD = [
  { id: 'novaren', name: '노바렌 그룹', city: 'KR0', trade: '게이트 유물과 연구', ruin: 0.1, weak: 'press', cash: 46, fame: 58, faction: 'corp',
    head: '표문식', heirs: ['표정원', '표세린'], firms: ['노바렌 연구', '노바렌 병원', '노바렌 유물'], about: '게이트에서 나온 물건을 가장 먼저 상품으로 만들었다. 광고는 따뜻하고 연구소의 창은 검다.' },
  { id: 'shirohane', name: '시로하네 가문', city: 'JP0', trade: '방벽과 봉인석', ruin: 0.2, weak: 'heirs', cash: 38, fame: 66,
    head: '시로하네 소이치', heirs: ['시로하네 미오리', '시로하네 겐토'], firms: ['백우 방벽', '백우 봉인석', '백우 철도'], about: '절의 담을 쌓던 집이 도시의 담을 쌓는다. 벽 하나에 이름 하나를 새긴다.' },
  { id: 'morwick', name: '모어윅 신탁', city: 'GB0', trade: '대출과 재난 보험', ruin: -0.2, weak: 'books', cash: 56, fame: 50,
    head: '에드먼 모어윅', heirs: ['이소벨 모어윅', '휴고 모어윅'], firms: ['모어윅 대부', '모어윅 재난보험', '모어윅 금고'], about: '누구에게나 돈을 빌려준다. 갚는 날은 한 번도 잊은 적이 없다.' },
  { id: 'greyhorn', name: '그레이혼 산업', city: 'US1', trade: '무기와 각성자 용병', ruin: 0.25, weak: 'press', cash: 50, fame: 40,
    head: '델마 그레이혼', heirs: ['콜비 그레이혼', '리스 그레이혼'], firms: ['그레이혼 병기', '그레이혼 경비', '그레이혼 항공'], about: '도시가 하나 넘어갈 때마다 주문서가 쌓인다. 회의실에는 세계 지도가 걸려 있다.' },
  { id: 'manjo', name: '만조행', city: 'CN1', trade: '바닷길과 항구', ruin: -0.15, weak: 'roads', cash: 44, fame: 52,
    head: '뤄옌칭', heirs: ['뤄지안', '뤄페이란'], firms: ['만조 해운', '만조 항만', '만조 창고'], about: '물이 닿는 곳이면 배를 보낸다. 배가 멈추면 도시 열 곳의 가게가 빈다.' },
  { id: 'nujair', name: '누자이르 가문', city: 'AE0', trade: '마정석과 기름', ruin: -0.1, weak: 'heirs', cash: 60, fame: 48,
    head: '하디르 누자이르', heirs: ['사미라 누자이르', '타리브 누자이르'], firms: ['누자이르 마정석', '누자이르 유전', '누자이르 전력'], about: '사막의 게이트에서 마정석을 캔다. 불이 켜진 도시의 절반이 그 집에 값을 치른다.' },
  { id: 'rantapur', name: '란타푸르 상회', city: 'IN1', trade: '약과 치료', ruin: 0.15, weak: 'debts', cash: 32, fame: 70,
    head: '아난디 란타푸르', heirs: ['데브란 란타푸르', '키르티 란타푸르'], firms: ['란타푸르 제약', '란타푸르 진료소', '란타푸르 약초원'], about: '난민촌에 가장 먼저 약을 보내는 집. 그 약값은 아직 다 갚지 못했다.' },
  { id: 'montecerro', name: '몬테세로 가문', city: 'BR2', trade: '곡물과 고기', ruin: 0.1, weak: 'debts', cash: 34, fame: 56,
    head: '아우구스타 몬테세로', heirs: ['라파우 몬테세로', '이네스 몬테세로'], firms: ['몬테세로 곡물', '몬테세로 축산', '몬테세로 종자'], about: '땅이 넓고 말이 적다. 굶는 도시가 늘수록 전화가 많이 온다.' }
];
/** The other nine of Korea. */
const KOREA = [
  { id: 'seokryeong', name: '석령 그룹', city: 'KR6', trade: '건설과 방벽', ruin: 0.2, weak: 'books', cash: 42, fame: 44,
    head: '천둘석', heirs: ['천가람', '천이든'], firms: ['석령 건설', '석령 방벽', '석령 시멘트'], about: '무너진 자리에 가장 먼저 울타리를 친다. 울타리에는 언제나 같은 전화번호가 적혀 있다.' },
  { id: 'heukmoru', name: '흑모루 전자', city: 'KR25', trade: '반도체와 전지', ruin: -0.15, weak: 'roads', cash: 52, fame: 60,
    head: '도하경', heirs: ['도은결', '도이안'], firms: ['흑모루 반도체', '흑모루 전지', '흑모루 통신'], about: '공장의 불은 게이트가 열린 밤에도 꺼지지 않았다. 불을 끄면 다시 켜는 데 석 달이 걸린다.' },
  { id: 'neoul', name: '너울중공업', city: 'KR1', trade: '배와 엔진', ruin: -0.1, weak: 'debts', cash: 34, fame: 54,
    head: '갈현무', heirs: ['갈서린', '갈태윤'], firms: ['너울 조선', '너울 해운', '너울 엔진'], about: '바다 게이트 앞에 띄울 배를 짓는다. 배값은 배가 돌아온 다음에 받는다.' },
  { id: 'datsaejang', name: '닷새장 그룹', city: 'KR2', trade: '백화점과 배송', ruin: -0.15, weak: 'heirs', cash: 40, fame: 62,
    head: '봉순례', heirs: ['봉하늬', '봉이찬'], firms: ['닷새장 백화점', '닷새장 배송', '닷새장 창고'], about: '장터의 보따리 하나로 시작했다. 회장실에는 아직 그 보따리가 걸려 있다.' },
  { id: 'bongsudae', name: '봉수대 방송그룹', city: 'KR0', trade: '방송과 신문', ruin: 0.1, weak: 'press', cash: 33, fame: 50,
    head: '피재승', heirs: ['피유진', '피건호'], firms: ['봉수대 방송', '봉수대 신문', '봉수대 극장'], about: '무엇을 말할지보다 무엇을 말하지 않을지로 돈을 번다.' },
  { id: 'eunchimdang', name: '은침당 의료그룹', city: 'KR17', trade: '병원과 약', ruin: 0.15, weak: 'heirs', cash: 38, fame: 68,
    head: '선우명옥', heirs: ['선우담', '선우려'], firms: ['은침당 병원', '은침당 제약', '은침당 요양원'], about: '게이트 병동을 처음 연 집. 병실은 늘 모자라고, 맨 위층은 늘 비어 있다.' },
  { id: 'ssaldok', name: '쌀독 금융그룹', city: 'KR0', trade: '은행과 보험', ruin: -0.2, weak: 'books', cash: 54, fame: 46,
    head: '옥만금', heirs: ['옥세영', '옥지환'], firms: ['쌀독 은행', '쌀독 보험', '쌀독 증권'], about: '쌀을 꾸어 주던 집이다. 지금도 회의실에는 됫박이 하나 놓여 있다. 받을 때 쓰는 것이 조금 더 크다.' },
  { id: 'nurukjae', name: '누룩재 식품', city: 'KR5', trade: '장과 술, 급식', ruin: 0.05, weak: 'debts', cash: 32, fame: 72,
    head: '소옥분', heirs: ['소나래', '소한결'], firms: ['누룩재 장류', '누룩재 양조', '누룩재 급식'], about: '대피소의 밥은 거의 이 집에서 온다. 외상 장부가 장독보다 두껍다.' },
  { id: 'horanggasi', name: '호랑가시 경비그룹', city: 'KR4', trade: '각성자 경비', ruin: 0.25, weak: 'press', cash: 40, fame: 42,
    head: '탁무열', heirs: ['탁이레', '탁준경'], firms: ['호랑가시 경비', '호랑가시 용병', '호랑가시 훈련소'], about: '각성자를 가장 많이 고용한 집. 지켜 주는 값은 위험이 커진 다음 날 오른다.' }
];
export const HOUSES = [...WORLD.map(h => ({ ...h, wide: true })), ...KOREA];
export const countryOf = cityId => cityId.replace(/\d+$/, '');
const areNear = (a, b) => (a.wide && b.wide) || countryOf(a.city) === countryOf(b.city);
const HOUSE = new Map(HOUSES.map(h => [h.id, h]));
export const houseOf = id => HOUSE.get(id);
/** Every company, by the house that founded it: 'manjo-0'. */
export const FIRMS = Object.fromEntries(HOUSES.flatMap(h => h.firms.map((name, i) => [`${h.id}-${i}`, { name, home: h.id }])));

const START = 3; // The day the houses begin to move: the first two days belong to the player
const BID_DAYS = 2; // From the first rumour of a takeover to its end
const DUE_DAYS = 8, WARN_DAYS = 2; // A loan, and the warning before it falls due
const ILL_DAYS = 3, QUARREL_DAYS = 4; // From the head's illness to the quarrel, and from there to a new head
const MOST_BIDS = 2, MOST_FALLEN = 3, HOME_FALLEN = 4; // In each circle at once; in a whole game, of the wide ones and of those at home
const HATE = -50, FRIEND = 50, COOLED = 20;
const INCOME = 0.22; // Of each company, a day
const LIVING = 0.45; // What a house costs, a day
const LOST_HOME = 2; // A day without the home city. Twice for a house that staked all on it
const POOR = 16; // Below this a house borrows
const RICH = 40; // From here it lends
const LARGE = 5; // Companies beyond this bring nothing, and everybody begins to look at the house
const ILL = 0.2; // A day, that somewhere a head falls ill
const LUCK = [0.2, 1.8]; // How far this world's ruin helps or hurts each house: no two games favour the same one
const PRICE = { won: 7, lost: 4, held: 2 }; // A takeover costs the one who bid, and the one who had to defend
const BLOW = { smear: 7, probe: 5 };
const ODDS = [0.1, 0.9];
const ALLY = 0.25; // The part of an ally's money that stands behind a house in a takeover
const BACKED = 0.85; // The chance of the heir the player stood by
const FEE = 1.3; // What is paid back for one borrowed
/** The numbers of this engine, for its page. */
export const CHAEBOL_RULES = { START, BID_DAYS, DUE_DAYS, WARN_DAYS, ILL_DAYS, QUARREL_DAYS, MOST_BIDS, MOST_FALLEN, HOME_FALLEN, HATE, FRIEND, COOLED, INCOME, LIVING, LOST_HOME, POOR, RICH, LARGE, ILL, LUCK, PRICE, BLOW, ODDS, ALLY, FEE, BACKED };

const NATURE = {
  'greyhorn|nujair': 24, 'manjo|shirohane': -26, 'morwick|rantapur': -22, 'greyhorn|manjo': -28, 'novaren|shirohane': -18, 'montecerro|rantapur': 26,
  'horanggasi|seokryeong': -24, 'datsaejang|heukmoru': -16, 'neoul|ssaldok': -24, 'bongsudae|novaren': -26, 'eunchimdang|novaren': -28, 'nurukjae|ssaldok': -18, 'datsaejang|nurukjae': 24,
  'heukmoru|neoul': 18, 'seokryeong|ssaldok': 22, 'eunchimdang|nurukjae': 20, 'bongsudae|datsaejang': 16, 'horanggasi|novaren': 14, 'bongsudae|horanggasi': -16, 'heukmoru|ssaldok': -14,
  'morwick|nujair': 18, 'greyhorn|novaren': -14, 'manjo|montecerro': 16, 'novaren|rantapur': -16
};
const pairOf = (a, b) => [a, b].sort().join('|');
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const pick = (list, number) => list[Math.floor(number * list.length)];
const round = n => Math.round(n * 10) / 10;

const LENDER = { wide: 'morwick', home: 'ssaldok' }; // To whom the houses on borrowed money already owe
/** Lets every house in that is not there yet: all of them at the beginning, the new ones in a game from before them. Changes `c`. */
function join(c, seed, day) {
  const number = name => seeded(seed, codeOf(`chaebol-${name}`));
  const fresh = HOUSES.filter(h => !c.f[h.id]);
  for (const h of fresh) {
    for (const o of HOUSES) if (c.f[o.id] && areNear(h, o)) c.ties[pairOf(h.id, o.id)] = (NATURE[pairOf(h.id, o.id)] || 0) + Math.floor(number(pairOf(h.id, o.id)) * 31) - 15;
    c.f[h.id] = { cash: h.cash + Math.floor(number(h.id) * 13) - 6, fame: h.fame, head: h.head, heirs: [...h.heirs], gone: null };
    h.firms.forEach((_, i) => { c.firms[`${h.id}-${i}`] = h.id; });
  }
  for (const wide of [true, false]) fresh.filter(h => h.weak === 'debts' && Boolean(h.wide) === wide).forEach((h, i) => {
    const from = LENDER[wide ? 'wide' : 'home'];
    if (!c.f[from].gone) c.debts = [...c.debts, { from, to: h.id, sum: 9, due: day + 5 + i * 4 + (wide ? 0 : 2) }];
  });
  return c;
}
const begin = (seed, day = START) => join({ f: {}, firms: {}, ties: {}, pacts: [], bids: [], debts: [], ill: null, quarrel: null, log: [] }, seed, day);
const isWhole = c => HOUSES.every(h => c.f[h.id]);
/** The houses as they stand, whether or not they have begun to move. Changes nothing. */
export const chaebolOf = open => (!open.chaebol ? begin(open.seed) : isWhole(open.chaebol) ? open.chaebol : join(structuredClone(open.chaebol), open.seed, START));
/** A game from before some of the houses. What was won, lost and owed stays. Returns the same state when there is nothing to do. */
export function withHouses(state) {
  const open = state?.story?.open;
  if (!open?.chaebol || isWhole(open.chaebol)) return state;
  const next = structuredClone(state);
  join(next.story.open.chaebol, open.seed, Math.floor((22 + open.hours) / 24) + 1); // The first day began at 22, as in openWorld.js
  return next;
}

const firmsOf = (c, id) => Object.keys(c.firms).filter(f => c.firms[f] === id);
const alliesOf = (c, id) => c.pacts.filter(p => p.split('|').includes(id)).map(p => p.split('|').find(x => x !== id));
/** What a house can bring to a takeover. */
const forceOf = (c, id) => Math.max(1, (c.f[id].cash + c.f[id].fame * 0.25) * (c.quarrel?.house === id ? 0.6 : 1) + alliesOf(c, id).reduce((sum, a) => sum + c.f[a].cash * ALLY, 0));
export const oddsOf = (c, by, from) => clamp(0.5 + (forceOf(c, by) / (forceOf(c, by) + forceOf(c, from)) - 0.5) * 1.8, ...ODDS);

/**
 * One day of all houses. `lost(cityId)`: whether a city is in other hands. `fell`: how many cities fell today. `kept(id)` may not fall, `ends(id)` must.
 * Returns [{ kind, a, b, firm, who, big }]. 'rumour', 'due', 'ill' are the signs that come before 'won'/'held', 'paid'/'seized', 'quarrel'/'crowned'.
 */
export function chaebolDay(open, day, { lost = () => false, fell = 0, kept = () => false, ends = () => false } = {}) {
  if (day < START) return [];
  const c = (open.chaebol ||= begin(open.seed, day));
  if (!isWhole(c)) join(c, open.seed, day);
  const number = name => seeded(open.seed, codeOf(`chaebol-${day}-${name}`));
  const out = [];
  const tell = (kind, a, b = null, more = {}) => {
    const { big, ...rest } = more;
    c.log = [...c.log, { day, kind, a, b, ...rest }].slice(-240);
    out.push({ kind, a, b, ...more });
  };
  const standing = () => Object.keys(c.f).filter(id => !c.f[id].gone);
  const isUp = id => !c.f[id].gone;
  const hit = (id, weak) => (houseOf(id).weak === weak ? 2 : 1);
  const pay = (id, by) => { c.f[id].cash = round(clamp(c.f[id].cash + by, 0, 120)); };
  const fame = (id, by) => { c.f[id].fame = Math.round(clamp(c.f[id].fame + by, 1, 100)); };
  const warm = (a, b, by) => { if (pairOf(a, b) in c.ties) c.ties[pairOf(a, b)] = clamp(c.ties[pairOf(a, b)] + by, -100, 100); };
  const near = id => standing().filter(o => o !== id && areNear(houseOf(id), houseOf(o)));
  const breakPact = (a, b) => { c.pacts = c.pacts.filter(p => p !== pairOf(a, b)); };

  // Money comes in, and ruin moves it from one kind of house to another
  for (const id of standing()) {
    const h = houseOf(id);
    const gone = lost(h.city);
    const own = firmsOf(c, id).length;
    const luck = LUCK[0] + seeded(open.seed, codeOf(`chaebol-luck-${id}`)) * (LUCK[1] - LUCK[0]);
    if (own > LARGE) for (const o of near(id)) warm(id, o, -1);
    pay(id, Math.min(LARGE, own) * INCOME - LIVING - (c.f[id].cash > 60 ? (c.f[id].cash - 60) * 0.05 : 0) + Math.min(3, fell) * h.ruin * luck - (gone ? LOST_HOME * hit(id, 'roads') : 0));
    if (gone && !c.f[id].cut) tell('cut', id, null, { big: true });
    c.f[id].cut = gone;
    if (ends(id)) fall(id, richest(near(id)));
  }

  // Loans fall due
  for (const d of [...c.debts]) {
    if (d.due - day === WARN_DAYS) tell('due', d.from, d.to, { sum: d.sum });
    if (d.due > day) continue;
    c.debts = c.debts.filter(x => x !== d);
    if (c.f[d.to].cash >= d.sum + 3) { pay(d.to, -d.sum); pay(d.from, d.sum); warm(d.from, d.to, 6); tell('paid', d.to, d.from, { sum: d.sum }); continue; }
    warm(d.from, d.to, -25);
    fame(d.to, -5);
    take(d.from, d.to, 'seized');
  }

  // Takeovers end two days after the first rumour
  for (const b of [...c.bids]) {
    if (day - b.day < BID_DAYS) continue;
    c.bids = c.bids.filter(x => x !== b);
    if (!isUp(b.by) || !isUp(b.from) || c.firms[b.firm] !== b.from) continue;
    if (number(`bid-${b.firm}`) < clamp(oddsOf(c, b.by, b.from) + (b.push || 0), 0.03, 0.97)) {
      pay(b.by, -PRICE.won);
      take(b.by, b.from, 'won', b.firm);
    } else {
      pay(b.by, -PRICE.lost); pay(b.from, -PRICE.held); fame(b.from, 3);
      tell('held', b.from, b.by, { firm: b.firm, big: true });
    }
    warm(b.by, b.from, 25); // What was fought out weighs less
  }

  succession();

  const circles = [{ tag: '', has: h => h.wide }, ...[...new Set(HOUSES.filter(h => !h.wide).map(h => countryOf(h.city)))].map(home => ({ tag: `-${home}`, has: h => countryOf(h.city) === home }))];
  for (const circle of circles) meet(circle);
  for (const circle of circles) borrow(circle);
  return out;

  /** One thing a day between two houses of a circle. Those who already feel strongly meet more often. */
  function meet({ tag, has }) {
    const number = name => seeded(open.seed, codeOf(`chaebol-${day}-${name}${tag}`));
    const isIn = key => key.split('|').every(id => has(houseOf(id)));
    const pairs = Object.keys(c.ties).filter(key => isIn(key) && key.split('|').every(isUp) && !c.bids.some(b => pairOf(b.by, b.from) === key));
    const hot = [...pairs].sort((x, y) => c.ties[x] - c.ties[y]);
    const key = !pairs.length ? null : number('who') < 0.45 ? pick(hot.slice(0, 3), number('hot')) : number('who') < 0.65 ? pick(hot.slice(-3), number('warm')) : pick(pairs, number('any'));
    if (key) {
      const [a, b] = number('side') < 0.5 ? key.split('|') : key.split('|').reverse();
      const isBad = number('mood') < clamp(0.5 - c.ties[key] / 100, 0.18, 0.85);
      // An ally that has grown weak is easy to rob
      if (c.pacts.includes(key) && c.f[b].cash < c.f[a].cash * 0.45 && number('betray') < 0.5) {
        breakPact(a, b); warm(a, b, -90); fame(a, -8);
        take(a, b, 'betrayed');
      } else if (isBad) {
        const isPress = houseOf(b).weak === 'press' || (houseOf(b).weak !== 'books' && number('how') < 0.5);
        warm(a, b, -13 - Math.floor(number('step') * 10));
        if (isPress) fame(b, -BLOW.smear * hit(b, 'press')); else pay(b, -BLOW.probe * hit(b, 'books') * 0.7);
        if (c.pacts.includes(key) && c.ties[key] < COOLED) { breakPact(a, b); tell('broken', a, b, { big: true }); }
        else if (c.ties[key] <= HATE && c.bids.filter(b => isIn(pairOf(b.by, b.from))).length < MOST_BIDS && firmsOf(c, b).length && c.f[a].cash > PRICE.won) {
          const firm = pick(firmsOf(c, b), number('firm'));
          c.bids = [...c.bids, { by: a, from: b, firm, day }];
          tell('rumour', a, b, { firm, big: true });
        } else tell(isPress ? 'smear' : 'probe', a, b);
      } else {
        warm(a, b, 9 + Math.floor(number('step') * 9));
        pay(a, 1); pay(b, 1);
        if (c.ties[key] >= FRIEND && !c.pacts.includes(key) && alliesOf(c, a).length < 2 && alliesOf(c, b).length < 2) { c.pacts = [...c.pacts, key]; tell('pact', a, b, { big: true }); }
        else tell('deal', a, b);
      }
    }
  }

  /** Whoever runs dry borrows from whoever has most, and seldom asks what it costs. */
  function borrow({ has }) {
    const poor = standing().find(id => has(houseOf(id)) && c.f[id].cash < POOR && !c.debts.some(d => d.to === id));
    const lender = poor && richest(standing().filter(id => id !== poor && has(houseOf(id))));
    if (lender && c.f[lender].cash >= RICH) {
      const lent = 10;
      pay(lender, -lent); pay(poor, lent);
      c.debts = [...c.debts, { from: lender, to: poor, sum: Math.round(lent * FEE * (houseOf(poor).weak === 'debts' ? 1.2 : 1)), due: day + DUE_DAYS }];
      tell('loan', lender, poor, { sum: c.debts.at(-1).sum });
    }
  }

  function richest(list) { return [...list].sort((x, y) => c.f[y].cash - c.f[x].cash)[0]; }

  function fallen(wide) { return HOUSES.filter(h => h.wide === wide && c.f[h.id].gone).length; }
  /** One company changes hands. A house without companies is no house. */
  function take(by, from, kind, firm = pick(firmsOf(c, from), number(`take-${from}`))) {
    if (!firm) return;
    const isLast = firmsOf(c, from).length === 1;
    if (isLast && (kept(from) || fallen(houseOf(from).wide) >= (houseOf(from).wide ? MOST_FALLEN : HOME_FALLEN))) { tell('begged', from, by, { firm }); return; }
    c.firms[firm] = by;
    fame(from, -4);
    tell(kind, by, from, { firm, big: true });
    if (isLast) fall(from, by);
  }
  function fall(id, by) {
    c.f[id].gone = { by, day };
    for (const f of firmsOf(c, id)) c.firms[f] = by;
    c.bids = c.bids.filter(b => b.by !== id && b.from !== id);
    c.debts = c.debts.filter(d => d.from !== id && d.to !== id);
    c.pacts = c.pacts.filter(p => !p.split('|').includes(id));
    if (c.ill?.house === id) c.ill = null;
    if (c.quarrel?.house === id) c.quarrel = null;
    tell('fall', by, id, { big: true });
  }
  /** One head at a time falls ill; the children quarrel; one of them is left. */
  function succession() {
    if (c.quarrel && day - c.quarrel.day >= QUARREL_DAYS) {
      const { house: id, push } = c.quarrel;
      const h = c.f[id];
      const [won, other] = number('crown') < (push === undefined ? 0.5 : push ? 1 - BACKED : BACKED) ? h.heirs : [...h.heirs].reverse();
      h.head = won; h.heirs = [];
      c.quarrel = null;
      const rival = near(id).sort((x, y) => c.ties[pairOf(id, x)] - c.ties[pairOf(id, y)])[0];
      tell('crowned', id, null, { who: won, big: true });
      // The one who lost does not leave with empty hands
      if (rival && firmsOf(c, id).length > 1 && number('spite') < (houseOf(id).weak === 'heirs' ? 0.8 : 0.4)) {
        const firm = pick(firmsOf(c, id), number('spiteFirm'));
        c.firms[firm] = rival;
        pay(rival, -3);
        tell('spite', id, rival, { firm, who: other, big: true });
      }
    } else if (c.ill && day - c.ill.day >= ILL_DAYS) {
      const { house: id } = c.ill;
      c.ill = null;
      c.quarrel = { house: id, day };
      fame(id, -6 * hit(id, 'heirs'));
      tell('quarrel', id, null, { who: c.f[id].heirs.join('|'), big: true });
    } else if (!c.ill && !c.quarrel && day >= START + 4 && number('ill') < ILL) {
      const old = standing().filter(id => c.f[id].heirs.length);
      const id = pick(old.flatMap(x => Array(hit(x, 'heirs')).fill(x)), number('illWho'));
      if (id) { c.ill = { house: id, day }; tell('ill', id, null, { who: c.f[id].head }); }
    }
  }
}

/** What the player did to the houses. `push` on a takeover is for the one who bids; 'hold' keeps a quarrel open while the player works on it. */
export function nudge(open, { kind, house, firm, push, index, to, from, fame = 0, cash = 0, job, until }) {
  const c = open.chaebol;
  const bidOf = id => c.bids.find(b => b.firm === id);
  if (kind === 'bid' && bidOf(firm)) bidOf(firm).push = push;
  if (kind === 'back' && bidOf(firm)) bidOf(firm).push = clamp((bidOf(firm).push || 0) + push, -0.45, 0.45);
  if (kind === 'heir' && c.quarrel?.house === house) c.quarrel.push = index;
  if (kind === 'debt') { const d = c.debts.find(x => x.to === to && x.from === from); c.debts = c.debts.filter(x => x !== d); }
  if (kind === 'blow' && !c.f[house].gone) { const f = c.f[house]; f.fame = clamp(f.fame + fame, 1, 100); f.cash = round(clamp(f.cash + cash, 0, 120)); }
  if (kind === 'hold') {
    const bid = job.firm && bidOf(job.firm);
    if (bid) bid.day = Math.max(bid.day, until + 1 - BID_DAYS);
    if (job.kind === 'heir' && c.quarrel) c.quarrel.day = Math.max(c.quarrel.day, until + 1 - QUARREL_DAYS);
    const debt = job.kind === 'debt' && c.debts.find(x => x.to === job.client && x.from === job.target);
    if (debt) debt.due = Math.max(debt.due, until + 1);
  }
}

/** How a house stands, for the screen and the page: the strongest first, the fallen last. */
export function chaebolStatus(open) {
  const c = chaebolOf(open);
  return HOUSES.map(h => {
    const f = c.f[h.id];
    const firms = firmsOf(c, h.id);
    const now = f.gone ? '무너졌다' : c.quarrel?.house === h.id ? '후계 다툼 중' : c.ill?.house === h.id ? '총수가 쓰러졌다' : f.cut ? '돈길이 끊겼다' : c.bids.some(b => b.from === h.id) ? '인수 공격을 받는 중'
      : c.bids.some(b => b.by === h.id) ? '남의 회사를 노리는 중' : f.cash < POOR ? '돈이 말랐다' : f.cash >= 60 ? '돈이 넘친다' : '버티고 있다';
    return {
      id: h.id, wide: Boolean(h.wide), country: countryOf(h.city), name: h.name, city: h.city, trade: h.trade, about: h.about, weak: WEAK[h.weak], cash: Math.round(f.cash), fame: f.fame, head: f.head, heirs: f.heirs, gone: f.gone, now,
      firms: firms.map(id => ({ name: FIRMS[id].name, taken: FIRMS[id].home !== h.id })), allies: alliesOf(c, h.id),
      foes: f.gone ? [] : HOUSES.filter(o => o.id !== h.id && !c.f[o.id].gone && c.ties[pairOf(h.id, o.id)] <= -35).map(o => o.id),
      owes: c.debts.filter(d => d.to === h.id), lent: c.debts.filter(d => d.from === h.id), bids: c.bids.filter(b => b.by === h.id || b.from === h.id)
    };
  }).sort((x, y) => Number(Boolean(x.gone)) - Number(Boolean(y.gone)) || y.firms.length - x.firms.length || y.cash - x.cash);
}

// ----- In words. {a} and {b} are houses, {f} a company, {w} and {v} people, {s} a sum -----

export const CHAEBOL_NEWS = {
  smear: ['{b}의 오래된 사진 한 장이 신문 첫 면에 실렸다. 사진을 보낸 곳은 {a} 쪽이라고 한다.', '{b}의 직원이 카메라 앞에 앉았다. 말을 마치고 {a}의 차를 타고 떠났다.'],
  probe: ['{b} 본사에 조사관들이 상자를 들고 들어갔다. 전날 {a}의 변호사가 그 건물에서 나왔다.', '{b}의 계좌 몇 개가 묶였다. {a:은} 아는 바가 없다고 했다.'],
  deal: ['{a:과} {b:이} 계약서 한 장에 서명했다. 금액은 밝히지 않았다.', '{a}의 짐이 {b}의 창고로 들어갔다. 서로 값을 깎아 주었다고 한다.', '{a:과} {b}의 총수가 같은 식당에서 나왔다. 나온 시간은 달랐다.'],
  rumour: ['누군가 {f}의 주식을 조용히 사들이고 있다. 돈은 {a}에서 나온다고 한다. 이틀 안에 끝날 일이다.', '{a:이} {f}의 주주들을 한 사람씩 찾아다닌다. {b:은} 문을 잠그고 회의 중이다.'],
  won: ['{f:이} {a:으로} 넘어갔다. {b}의 간판을 내리는 데 오전이 걸렸다.', '표가 모두 열렸다. {f:은} 이제 {a}의 것이다. {b}의 총수는 자리에서 일어나지 않았다.'],
  held: ['{a:이} {f:을} 지켜 냈다. {b:은} 쓴 돈을 돌려받지 못한다.', '{f}의 직원들이 {a}의 편에 섰다. {b}의 인수는 없던 일이 되었다.'],
  due: ['{b:이} {a}에 갚을 돈은 {s}. 남은 날은 이틀이다.', '{a}의 사람이 {b} 본사 앞에 차를 세워 두었다. 갚는 날은 모레다. 금액은 {s:이다}.'],
  paid: ['{a:이} {b}에 {s:을} 갚았다. 영수증은 한 줄이었다.'],
  seized: ['{b:이} 돈을 갚지 못했다. {a:은} 말없이 {f}의 열쇠를 받아 갔다.', '갚는 날이 지났다. {f:은} 아침부터 {a}의 것이다.'],
  loan: ['{b:이} {a}에서 돈을 빌렸다. 갚을 돈은 {s:이다}.'],
  pact: ['{a:과} {b:이} 손을 잡았다. 두 집의 아이들 이름으로 나무를 한 그루 심었다.', '{a:과} {b:이} 같은 배를 타기로 했다. 한쪽을 노리면 다른 쪽의 돈이 막는다.'],
  broken: ['{a:이} {b:과}의 동맹을 끝냈다. 알린 방법은 팩스 한 장이었다.'],
  betrayed: ['{a:이} 동맹인 {b}에게서 {f:을} 빼앗았다. {b:은} 어려울 때 가장 먼저 {a}에 전화했다.', '{b:이} 약해지자 {a:이} 먼저 움직였다. {f}의 문에 새 자물쇠가 달렸다. 어제까지 두 집은 동맹이었다.'],
  cut: ['{c:이} 넘어가면서 {a}의 본사도 비었다. 돈길이 끊겼다.'],
  ill: ['{a}의 총수 {w:이} 사흘째 보이지 않는다. 병원 한 층의 불이 꺼지지 않는다.'],
  quarrel: ['{a}의 총수가 깨어나지 못했다. {w:과} {v:이} 서로 다른 문으로 회의실에 들어갔다.'],
  crowned: ['{a}의 새 총수는 {w:이다}. 악수를 하지 않은 사람이 한 명 있었다.'],
  spite: ['자리에서 밀려난 {w:이} {f:을} {b}에 넘기고 떠났다. 값은 묻지 않았다고 한다.'],
  begged: ['{a:이} 마지막 남은 {f:을} 지켰다. {b}에 무엇을 약속했는지는 아무도 모른다.'],
  fall: ['{b:이} 무너졌다. 남은 책상과 의자까지 {a}의 것이 되었다. 직원들은 상자 하나씩을 들고 나왔다.']
};
/** The words that go into them. `cityName` finds the name of a city. */
export function chaebolWords(e, cityName) {
  const [w = '', v = ''] = (e.who || '').split('|');
  return { a: houseOf(e.a)?.name || '', b: houseOf(e.b)?.name || '', f: FIRMS[e.firm]?.name || '', w, v, s: e.sum ? `${e.sum}조 원` : '', c: cityName(houseOf(e.a).city) };
}
