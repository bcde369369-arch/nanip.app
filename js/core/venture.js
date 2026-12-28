// Venture: what the player's own money does. Shares in the companies of the great houses, a few small companies of one's own, and money for rebuilding or ruin.
// There is no draw: a price is only what the houses are worth today and what has just happened to them, and all of that is announced by signs.
// Pure rules on `open.venture`. Money is counted in 만 원.
import { CHAEBOL_RULES, FIRMS, HOUSES, houseOf, countryOf, regionOf, topHouses } from './chaebol.js?v=1.9.0';
import { getCity } from './earthAtlas.js?v=1.1.0';
import { isBesieged, isHeld } from './earthWar.js?v=1.9.0';
import { grudgeOf } from './intrigue.js?v=1.23.0';
import { moneyText } from './money.js?v=1.0.0';
import { fill, withParticle } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const MARKET = { FEE: 0.03, CALM: 0.12, MOST: 30000, SUMS: [1000, 5000, 10000], BASE: [8, 24], SHOCK: [0.3, 2.5] };
/** What an event does to the price of a company. `firm`: the one it is about, `a` and `b`: all companies of that house. */
export const MOVES = {
  rumour: { firm: 1.1 }, won: { firm: 1.3 }, held: { firm: 0.82, b: 0.95 }, seized: { firm: 0.65 }, betrayed: { firm: 0.75 }, spite: { firm: 0.7 },
  due: { b: 0.94 }, paid: { a: 1.13 }, loan: { b: 0.97 }, ill: { a: 0.93 }, quarrel: { a: 0.85 }, crowned: { a: 1.18 }, pact: { a: 1.05, b: 1.05 }, broken: { a: 0.96, b: 0.94 },
  cut: { a: 0.75 }, smear: { b: 0.95 }, probe: { b: 0.95 }, deal: { a: 1.02, b: 1.02 }, begged: { firm: 0.8 }, fall: { a: 0.95 }
};

/** The small companies one can own: one of each kind, in the city where it was bought. */
export const TRADES = {
  store: { name: '창고 회사', price: 20000, day: 700, gift: '벌이가 가장 좋다', text: '문이 열두 개인 창고. 열쇠 꾸러미가 생각보다 무겁다. 야간 당직이 라디오를 끄고 일어선다. “사장님이세요?” 그 말이 등 뒤의 누군가를 부르는 것 같다.' },
  guard: { name: '경호 회사', price: 25000, day: 450, gift: '재벌이 보낸 사람을 상대하기 쉬워진다', text: '전 주인은 무전기 여덟 개와 이름표 여덟 개를 두고 갔다. 이름표의 주인들이 벽에 기대어 서 있다. 가장 나이 많은 사람이 묻는다. “누구를 지키면 됩니까.”' },
  press: { name: '신문사', price: 30000, day: 350, gift: '쫓기는 정도가 날마다 1 줄고, 기사를 낼 수 있다', text: '윤전기는 지하에 있다. 스위치를 올리자 건물 전체가 낮게 떤다. 편집장이 빈 첫 면을 내민다. “여기부터 정하셔야 합니다.”' },
  clinic: { name: '진료소', price: 15000, day: 150, gift: '이틀마다 세계 안정 +1', text: '의자가 모자라 사람들이 계단에 앉아 있다. 의사는 당신을 환자로 알고 번호표를 준다. 사십칠 번. 당신은 그 번호표를 버리지 않는다.' },
  rescue: { name: '구조대', price: 20000, day: 0, gift: '이 도시가 침략을 버틸 확률 +25%', text: '차고에는 낡은 구급차 두 대와 새 밧줄 한 묶음이 있다. 대원들은 월급보다 먼저 기름값을 묻는다. 넉넉하다고 하자 누군가 짧게 웃는다.' }
};
export const OWN = { MOST: 3, RESALE: 0.8, RESCUE: 0.25, GUARD: 2, PRINT_DAYS: 3, PRINT_FAME: 12, PRINT_GRUDGE: 12, SQUEEZE: 0.3, SQUEEZE_REST: 5, SQUEEZE_DAYS: 2, SETTLE: 0.1, SHUT_DAYS: 4, DC: 13 };
export const FUND = { LINE: 3000, HOLD: 0.3, BACK: 10000, PUSH: 0.2, HOME: 5000, STABLE: 4, REST: 2, GRUDGE: 18, FAVOUR: 1 };

const START_HOUR = 22; // as in openWorld.js
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const nameOf = id => houseOf(id).name;
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
/** Who owns what the player has taken from the houses. No house of `chaebol.js`: it moves only when the player does. */
export const ME = 'me';
/** What a company of one's own costs to enlarge, in parts of its price, and what it then brings. Only for those with a group. */
export const GROW = { cost: [0, 0.6, 1], rate: [1, 1.7, 2.6] };
const dayPay = (id, own) => Math.round(TRADES[id].day * GROW.rate[(own.level || 1) - 1]);
const growCost = (id, own) => (GROW.cost[own.level || 1] ? TRADES[id].price * GROW.cost[own.level || 1] : null);
const roomOf = v => (v.group ? Object.keys(TRADES).length : OWN.MOST);
export const ventureOf = open => open.venture || { stakes: {}, own: {}, shock: {}, last: {}, today: {}, help: {}, backed: [], squeeze: null, eased: 0, printed: -9, rebuilt: -9, gave: { build: 0, ruin: 0 }, made: 0, log: [] };

// ----- Shares -----

/** What one share of a company costs now, in 만 원. */
export function priceOf(open, firm) {
  const owner = open.chaebol.f[open.chaebol.firms[firm]] || { cash: 45, fame: ventureOf(open).group?.fame || 0 };
  const base = MARKET.BASE[0] + seeded(open.seed, codeOf(`share-${firm}`)) * (MARKET.BASE[1] - MARKET.BASE[0]);
  return Math.max(0.5, Math.round(base * (0.55 + owner.cash / 200 + owner.fame / 250) * (ventureOf(open).shock[firm] || 1) * 10) / 10);
}
export const shareText = price => `${Math.round(price * 10000).toLocaleString('ko-KR')}원`;
const worthOf = (open, firm) => Math.floor((ventureOf(open).stakes[firm]?.n || 0) * priceOf(open, firm));

/** What can be known about a company today. Facts only: what will come of them is for the player to judge. */
export function signsOf(open, firm) {
  const c = open.chaebol;
  const id = c.firms[firm];
  if (id === ME) return [];
  const day = dayOf(open);
  const left = n => (n <= 0 ? '오늘' : `${n}일 뒤`);
  const bid = c.bids.find(b => b.firm === firm);
  const due = c.debts.find(d => d.to === id && d.due - day <= CHAEBOL_RULES.WARN_DAYS);
  return [
    bid ? `${withParticle(nameOf(bid.by), '이')} 노린다. ${left(bid.day + CHAEBOL_RULES.BID_DAYS - day)} 결판. 노리는 집 자금 ${Math.round(c.f[bid.by].cash)}조, 지키는 집 ${Math.round(c.f[id].cash)}조` : '',
    due ? `${nameOf(id)}의 빚 ${due.sum}조, ${left(due.due - day)} 갚는 날. 가진 돈 ${Math.round(c.f[id].cash)}조` : '',
    c.quarrel?.house === id ? `후계 다툼 중. ${left(c.quarrel.day + CHAEBOL_RULES.QUARREL_DAYS - day)} 새 총수가 정해진다` : '',
    c.ill?.house === id ? '총수가 쓰러졌다. 곧 자식들이 다툰다' : '',
    c.f[id].cut ? '본사 도시가 넘어가 돈길이 끊겼다' : ''
  ].filter(Boolean);
}

// ----- What can be done -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const act = (how, id) => ({ type: 'venture', how, id });
const isShut = (open, own, day = dayOf(open)) => own.shut > day || isHeld(open.war, own.city);

/**
 * One thing to do with money, checked against the game as it stands. Null when it cannot be done.
 * buy 'firm:sum' | sell 'firm' | half 'firm' | own kind | drop kind | print house | hold city | break city | back 'firm:by|from' | build | squeeze 'pay|fight|sell'
 */
export function ventureAct(state, how, id, { city, safe }) {
  const { open } = state.story;
  if (!open.chaebol || isBusy(open)) return null;
  const v = ventureOf(open);
  const c = open.chaebol;
  const day = dayOf(open);
  const { gold } = state;
  const make = (text, more = {}) => ({ ...plain, ...more, act: act(how, id), text });
  if (how === 'buy') {
    const [firm, sum] = String(id).split(':');
    const n = Math.floor(Number(sum) / (FIRMS[firm] ? priceOf(open, firm) : 1));
    if (!FIRMS[firm] || c.firms[firm] === ME || !MARKET.SUMS.includes(Number(sum)) || Number(sum) > gold || n < 1 || (v.stakes[firm]?.paid || 0) + Number(sum) > MARKET.MOST) return null;
    return make(`${FIRMS[firm].name} 주식을 ${n.toLocaleString('ko-KR')}주 산다.`);
  }
  if (how === 'sell' || how === 'half') {
    const n = v.stakes[id]?.n || 0;
    if (!n || (how === 'half' && n < 2)) return null;
    return make(`${FIRMS[id].name} 주식을 ${how === 'half' ? '절반' : '모두'} 판다.`);
  }
  if (how === 'own') return TRADES[id] && !v.own[id] && Object.keys(v.own).length < roomOf(v) && gold >= TRADES[id].price && !isHeld(open.war, city) ? make(`${getCity(city).name}의 작은 ${withParticle(TRADES[id].name, '을')} 산다.`) : null;
  if (how === 'grow') { const cost = v.group && v.own[id] && !isShut(open, v.own[id]) ? growCost(id, v.own[id]) : null; return cost && gold >= cost ? make(`${withParticle(TRADES[id].name, '을')} 키운다.`) : null; }
  if (how === 'drop') return v.own[id] && v.squeeze?.id !== id && !isHeld(open.war, v.own[id].city) ? make(`${withParticle(TRADES[id].name, '을')} 정리한다.`) : null;
  if (how === 'print') return v.own.press && !isShut(open, v.own.press) && c.f[id] && !c.f[id].gone && day - v.printed >= OWN.PRINT_DAYS ? make(`내 신문 첫 면에 ${nameOf(id)}의 기사를 싣는다.`) : null;
  if (how === 'hold' || how === 'break') {
    if (!isBesieged(open.war, id) || v.help[id] || gold < FUND.LINE || (how === 'break' && safe.has(id))) return null;
    return make(how === 'hold' ? `${getCity(id).name}의 방어선에 돈을 보낸다.` : `${getCity(id).name}의 방어선이 무너지도록 돈을 쓴다.`, { path: how === 'hold' ? 'angel' : 'demon' });
  }
  if (how === 'back') {
    const [firm, side] = String(id).split(':');
    const bid = c.bids.find(b => b.firm === firm);
    if (!bid || !['by', 'from'].includes(side) || gold < FUND.BACK || v.backed.includes(`${firm}-${bid.by}`)) return null;
    return make(`${FIRMS[firm].name}의 싸움에서 ${nameOf(bid[side])}에 돈을 댄다.`);
  }
  if (how === 'build') return gold >= FUND.HOME && day - v.rebuilt >= FUND.REST ? make('무너진 동네를 다시 짓는 데 돈을 낸다.', { path: 'angel' }) : null;
  if (how === 'squeeze' && v.squeeze) {
    const b = nameOf(v.squeeze.house);
    const own = TRADES[v.squeeze.id];
    if (id === 'pay') return gold >= own.price * OWN.SETTLE ? make(`${b}에 돈을 주고 ${withParticle(own.name, '을')} 지킨다.`) : null;
    if (id === 'fight') return make(`${b}의 매각 요구서를 들고 찾아가 따진다.`, { roll: true, path: 'human', stat: 'INF', dc: OWN.DC });
    if (id === 'sell') return make(`${withParticle(own.name, '을')} ${b}에 판다.`);
  }
  return null;
}

/** The answers to a house that wants the player's company, among the choices of the scene. */
export function squeezeChoices(state, where) {
  const { open } = state.story;
  const { squeeze } = ventureOf(open);
  if (!squeeze) return [];
  const own = TRADES[squeeze.id];
  const notes = { pay: `돈 -${moneyText(own.price * OWN.SETTLE)}`, fight: `${own.name} · ${Math.max(0, squeeze.until - dayOf(open))}일 남음`, sell: `돈 +${moneyText(own.price)}` };
  return ['fight', 'pay', 'sell'].map(id => { const choice = ventureAct(state, 'squeeze', id, where); return choice && { ...choice, note: notes[id] }; }).filter(Boolean);
}

// ----- What it brings -----

export function judgeVenture(state, wanted, success, where) {
  const { open } = state.story;
  const no = { tell: '은행 창구의 불이 꺼진다. 지금은 할 수 없는 일이다.', fx: { hours: 0 } };
  if (!ventureAct(state, wanted.how, wanted.id, where)) return no;
  const v = ventureOf(open);
  const { how, id } = wanted;
  const cityName = how === 'hold' || how === 'break' ? getCity(id).name : '';
  if (how === 'buy') {
    const [firm, sum] = id.split(':');
    const price = priceOf(open, firm);
    const n = Math.floor(Number(sum) / price);
    const cost = Math.ceil(n * price);
    return { tell: `증권사의 창구 직원이 화면을 당신 쪽으로 돌린다. ${FIRMS[firm].name}, 한 주에 ${shareText(price)}. 도장을 찍는 소리는 작다. 이제 그 집의 소식이 남의 일이 아니다.`, fx: { hours: 1, gold: -cost, venture: { buy: { firm, n, cost } } } };
  }
  if (how === 'sell' || how === 'half') {
    const all = v.stakes[id];
    const n = how === 'half' ? Math.floor(all.n / 2) : all.n;
    const got = Math.floor(n * priceOf(open, id) * (1 - MARKET.FEE));
    const paid = Math.round(all.paid * n / all.n);
    return { tell: got >= paid ? '숫자가 한 번 깜박이고 당신의 것이 된다. 직원이 봉투를 권한다. 당신은 봉투를 받지 않는다. 무거워 보이면 곤란하다.' : '숫자가 한 번 깜박인다. 들어갈 때보다 작은 숫자다. 직원은 위로하지 않는다. 이 창구에서는 흔한 표정이라서.', fx: { hours: 1, gold: got, venture: { sell: { firm: id, n, paid, got } } } };
  }
  if (how === 'own') return { tell: TRADES[id].text, fx: { hours: 2, gold: -TRADES[id].price, venture: { own: id, city: where.city, note: `${getCity(where.city).name}의 ${withParticle(TRADES[id].name, '을')} 샀다` } } };
  if (how === 'grow') return { tell: '옆 건물의 벽을 튼다. 먼지가 가라앉자 두 배로 넓어진 바닥이 보인다. 직원들이 새 책상에 앉아 본다. 누구는 창가를 고르고, 누구는 원래 자리로 돌아간다.', fx: { hours: 2, gold: -growCost(id, v.own[id]), venture: { grow: id, note: `${withParticle(TRADES[id].name, '을')} 키웠다` } } };
  if (how === 'drop') return { tell: `직원들은 짐을 싸면서 서로의 새 일자리를 묻는다. 마지막 사람이 당신에게 열쇠를 돌려준다. 새 주인에게 줄 열쇠다.`, fx: { hours: 1, gold: TRADES[id].price * OWN.RESALE, venture: { drop: id, note: `${withParticle(TRADES[id].name, '을')} 정리했다` } } };
  if (how === 'print') {
    const b = nameOf(id);
    return { tell: fill('윤전기가 새벽 네 시에 멈춘다. 첫 면의 글자가 아직 축축하다. {b}의 이름이 가장 크다. 배달원이 자전거를 세우고 그 자리에서 다 읽는다.', { b }),
      fx: { hours: 1, venture: { print: true }, house: { nudge: [{ kind: 'blow', house: id, fame: -OWN.PRINT_FAME }], grudge: { [id]: OWN.PRINT_GRUDGE }, note: `내 신문에 ${b}의 기사를 실었다` } } };
  }
  if (how === 'hold') return { tell: `돈은 모래주머니가 되고, 발전기가 되고, 따뜻한 국이 된다. ${cityName}에서 사진이 한 장 온다. 방어선에 선 사람들이 국그릇을 들어 보인다. 누가 보냈는지는 모른다고 적혀 있다.`,
    fx: { hours: 1, gold: -FUND.LINE, way: ['savior', 2], deed: { text: `${cityName}의 방어선에 돈을 보냈다`, good: 1 }, venture: { help: id, by: FUND.HOLD, gave: 'build', sum: FUND.LINE, note: `${cityName}의 방어선에 돈을 보냈다` } } };
  if (how === 'break') return { tell: `${cityName}의 방어선에서 탄약을 나르던 트럭이 길을 바꾼다. 한 대, 또 한 대. 운전사들은 이유를 묻지 않는다. 당신도 말하지 않는다. 멀리서 문 저쪽의 것들이 고개를 든다. 누가 문을 열어 주었는지 아는 것처럼.`,
    fx: { hours: 1, gold: -FUND.LINE, stability: -2, way: ['conqueror', 2], deed: { text: `${cityName}의 방어선이 무너지도록 돈을 썼다`, good: -2 }, venture: { help: id, by: -FUND.HOLD, gave: 'ruin', sum: FUND.LINE, note: `${cityName}의 방어선이 무너지도록 돈을 썼다` } } };
  if (how === 'back') {
    const [firm, side] = id.split(':');
    const bid = open.chaebol.bids.find(b => b.firm === firm);
    const [a, b] = side === 'by' ? [bid.by, bid.from] : [bid.from, bid.by];
    return { tell: fill('돈은 세 나라의 은행을 돌아 {a}의 계좌에 들어간다. 저녁에 짧은 전화가 온다. “기억하겠습니다.” 고맙다는 말보다 오래가는 말이다. {b:도} 곧 알게 될 것이다.', { a: nameOf(a), b: nameOf(b) }),
      fx: { hours: 1, gold: -FUND.BACK, venture: { backed: `${firm}-${bid.by}` }, house: { nudge: [{ kind: 'back', firm, push: side === 'by' ? FUND.PUSH : -FUND.PUSH }], grudge: { [b]: FUND.GRUDGE }, favour: a, note: `${FIRMS[firm].name}의 싸움에서 ${nameOf(a)}에 돈을 댔다` } } };
  }
  if (how === 'build') return { tell: '벽돌은 이름을 새기지 않고 쌓인다. 한 달 전까지 천막이던 자리에 창문이 달린다. 저녁이 되자 창문마다 불이 켜진다. 한 집에서 밥 짓는 냄새가 난다.',
    fx: { hours: 1, gold: -FUND.HOME, stability: FUND.STABLE, deed: { text: '무너진 동네를 다시 짓는 데 돈을 냈다', good: 2 }, venture: { build: true, gave: 'build', sum: FUND.HOME, note: '무너진 동네를 다시 짓는 데 돈을 냈다' } } };
  const { squeeze } = v;
  const own = TRADES[squeeze.id];
  const words = { b: nameOf(squeeze.house), o: own.name };
  if (id === 'pay') return { tell: fill('{b}의 변호사는 봉투를 세지 않고 가방에 넣는다. “현명하십니다.” 그는 매각 요구서를 반으로 접어 당신의 휴지통에 넣는다. 다음에 또 오겠다는 말은 하지 않는다.', words), fx: { hours: 1, gold: -own.price * OWN.SETTLE, venture: { eased: true, note: fill('{b}에 돈을 주고 {o:을} 지켰다', words) } } };
  if (id === 'sell') return { tell: fill('서명은 한 번이면 된다. {b}의 사람이 간판을 올려다보며 크기를 잰다. 직원들은 창문 안에서 당신을 본다. 손을 흔드는 사람은 없다.', words), fx: { hours: 1, gold: own.price, venture: { drop: squeeze.id, eased: true, note: fill('{o:을} {b}에 팔았다', words) }, house: { favour: squeeze.house } } };
  return success ? { tell: fill('당신은 요구서를 책상에 놓고 한 줄씩 읽는다. 세 번째 줄에서 {b}의 변호사가 펜을 내려놓는다. 날짜가 틀렸다. “…다시 검토하겠습니다.” 직원들이 문밖에서 숨을 죽이고 듣고 있었다.', words), fx: { hours: 2, venture: { eased: true, note: fill('{b}의 요구를 물리치고 {o:을} 지켰다', words) } } }
    : { tell: fill('{b}의 변호사는 끝까지 듣고 고개를 끄덕인다. 그리고 문에 종이를 한 장 붙인다. ‘점검 중.’ 언제까지인지는 적혀 있지 않다.', words), fx: { hours: 2, venture: { eased: true, shut: squeeze.id, note: fill('{b}에 밀려 {o:이} 며칠 문을 닫았다', words) } } };
}

/** What the turn did to the player's shares and companies. Changes `after`; returns { deltas, text }. */
export function settleVenture(after, { verdict }) {
  const deltas = [];
  const did = verdict?.kind === 'open' && verdict.fx.venture;
  if (!did) return { deltas, text: '' };
  const { open } = after.story;
  const v = open.venture = structuredClone(ventureOf(open));
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  const write = text => { v.log = [...v.log, { day, text }].slice(-30); };
  if (did.buy) {
    const { firm, n, cost } = did.buy;
    const had = v.stakes[firm] || { n: 0, paid: 0 };
    v.stakes[firm] = { n: had.n + n, paid: had.paid + cost };
    badge(`${FIRMS[firm].name} ${n.toLocaleString('ko-KR')}주`, 'div');
  }
  if (did.sell) {
    const { firm, n, paid, got } = did.sell;
    const had = v.stakes[firm];
    if (had.n > n) v.stakes[firm] = { n: had.n - n, paid: had.paid - paid }; else delete v.stakes[firm];
    v.made += got - paid;
    write(`${FIRMS[firm].name} 주식을 팔아 ${moneyText(Math.abs(got - paid))}을 ${got >= paid ? '벌었다' : '잃었다'}`);
    badge(`${got >= paid ? '번 돈 +' : '잃은 돈 -'}${moneyText(Math.abs(got - paid))}`, got >= paid ? 'pos' : 'neg');
  }
  if (did.own) { v.own[did.own] = { city: did.city, day, shut: 0 }; badge(`내 회사: ${TRADES[did.own].name}`, 'pos'); }
  if (did.grow) { v.own[did.grow].level = (v.own[did.grow].level || 1) + 1; badge(`${TRADES[did.grow].name} ${v.own[did.grow].level}단계`, 'pos'); }
  if (did.drop) delete v.own[did.drop];
  if (did.print) v.printed = day;
  if (did.help && isBesieged(open.war, did.help)) { v.help[did.help] = did.by; badge(`${getCity(did.help).name} 버틸 확률 ${did.by > 0 ? '+' : ''}${Math.round(did.by * 100)}%`, 'div'); }
  if (did.gave) v.gave[did.gave] += did.sum;
  if (did.build) v.rebuilt = day;
  if (did.backed) v.backed = [...v.backed, did.backed].slice(-20);
  if (did.eased) { v.squeeze = null; v.eased = day; }
  if (did.shut && v.own[did.shut]) { v.own[did.shut].shut = day + OWN.SHUT_DAYS; badge(`${TRADES[did.shut].name} ${OWN.SHUT_DAYS}일 동안 문을 닫음`, 'neg'); }
  if (did.note) write(did.note);
  return { deltas, text: '' };
}

// ----- A day -----

/** Prices answer to the events of the day, companies earn, and a house may want one of them. `tools`: { gauge, badge, tell(title, text) }. */
export function ventureDay(state, day, events, { gauge, badge, tell }) {
  const { open } = state.story;
  if (!open.chaebol) return;
  const v = open.venture = structuredClone(ventureOf(open));
  const c = open.chaebol;
  const firms = Object.keys(FIRMS);
  for (const firm of firms) v.last[firm] = v.today[firm] || priceOf(open, firm);
  for (const firm of firms) if (v.shock[firm]) { v.shock[firm] += (1 - v.shock[firm]) * MARKET.CALM; if (Math.abs(v.shock[firm] - 1) < 0.01) delete v.shock[firm]; }
  const move = (firm, by) => { v.shock[firm] = Math.round(clamp((v.shock[firm] || 1) * by, ...MARKET.SHOCK) * 1000) / 1000; };
  for (const e of events) {
    const m = MOVES[e.kind] || {};
    if (m.firm && e.firm) move(e.firm, m.firm);
    for (const side of ['a', 'b']) if (m[side] && e[side]) for (const firm of firms) if (c.firms[firm] === e[side] && firm !== e.firm) move(firm, m[side]);
  }
  for (const firm of firms) v.today[firm] = priceOf(open, firm);
  for (const id of Object.keys(v.help)) if (!isBesieged(open.war, id)) delete v.help[id];

  let earned = 0;
  for (const [id, own] of Object.entries(v.own)) {
    if (isHeld(open.war, own.city) && !own.lost) { own.lost = true; tell('멈춘 회사', `${withParticle(getCity(own.city).name, '이')} 넘어갔다. 당신의 ${TRADES[id].name}에서 전화가 온다. 받으면 아무 말이 없다. 도시를 되찾으면 다시 문을 열 수 있다.`); }
    if (!isHeld(open.war, own.city)) own.lost = false;
    if (isShut(open, own, day)) continue;
    earned += dayPay(id, own);
    if (id === 'press' && open.heat) open.heat -= 1;
    if (id === 'clinic' && day % 2 === 0) gauge('stability', '세계 안정', 1);
  }
  if (earned) { state.gold += earned; v.made += earned; badge(`내 회사에서 온 돈 +${moneyText(earned)}`, 1); }

  if (v.squeeze && (!v.own[v.squeeze.id] || c.f[v.squeeze.house].gone)) v.squeeze = null;
  if (v.squeeze && day > v.squeeze.until) {
    const { id, house } = v.squeeze;
    v.own[id].shut = day + OWN.SHUT_DAYS;
    v.squeeze = null; v.eased = day;
    tell('점검 중', `${nameOf(house)}의 요구서에 답하지 않았다. 아침에 ${TRADES[id].name}의 문에 종이가 붙어 있다. ‘점검 중.’ ${OWN.SHUT_DAYS}일 동안 문을 열 수 없다.`);
  } else if (!v.squeeze && day - v.eased >= OWN.SQUEEZE_REST) {
    const number = name => seeded(open.seed, codeOf(`squeeze-${day}-${name}`));
    const able = Object.keys(v.own).filter(id => day - v.own[id].day >= 2 && !isShut(open, v.own[id], day));
    if (able.length && number('comes') < OWN.SQUEEZE) {
      const id = able[Math.floor(number('which') * able.length)];
      const house = HOUSES.map(h => h.id).filter(h => !c.f[h].gone).sort((a, b) => grudgeOf(open, b) - grudgeOf(open, a) || c.f[b].cash - c.f[a].cash)[0];
      v.squeeze = { id, house, until: day + OWN.SQUEEZE_DAYS };
      tell('매각 요구서', `${nameOf(house)}에서 봉투가 왔다. 당신의 ${withParticle(TRADES[id].name, '을')} 사겠다고 한다. 값은 이미 적혀 있고, 답할 날도 적혀 있다. ${OWN.SQUEEZE_DAYS}일 안이다. 거절하는 칸은 없다.`);
    }
  }
}
/** What the player's money adds to a city's chance to hold out. */
export const holdHelp = (open, cityId) => {
  const v = ventureOf(open);
  return (v.help[cityId] || 0) + (v.own.rescue?.city === cityId && !isShut(open, v.own.rescue) ? OWN.RESCUE : 0);
};
/** How much easier those a house sends are to face. */
export const guardHelp = open => { const own = ventureOf(open).own.guard; return own && !isShut(open, own) ? OWN.GUARD : 0; };

// ----- For the screen, the last page and the AI -----

export function ventureStatus(state, { city, safe }) {
  const { open } = state.story;
  const v = ventureOf(open);
  if (!open.chaebol) return null;
  const day = dayOf(open);
  const firms = Object.keys(FIRMS).filter(id => open.chaebol.firms[id] !== ME).map(id => {
    const price = priceOf(open, id);
    const stake = v.stakes[id] || null;
    return { id, name: FIRMS[id].name, owner: nameOf(open.chaebol.firms[id]), isSmall: Boolean(houseOf(FIRMS[id].home).small), region: countryOf(houseOf(FIRMS[id].home).city) === 'KR' ? 'home' : regionOf(houseOf(FIRMS[id].home).city), price, change: v.last[id] ? Math.round((price / v.last[id] - 1) * 100) : 0, signs: signsOf(open, id), stake: stake && { ...stake, worth: worthOf(open, id) } };
  });
  const top = new Set(topHouses(open, 20)); // Nobody reads an article on a house nobody knows
  const besieged = Object.keys(open.war?.cities || {}).filter(id => isBesieged(open.war, id)).sort((a, b) => Number(b === city) - Number(a === city)).slice(0, 4);
  return {
    gold: state.gold, city, cityName: getCity(city).name, firms, made: v.made, gave: v.gave, log: v.log,
    own: Object.entries(v.own).map(([id, own]) => ({ id, ...TRADES[id], day: dayPay(id, own), level: own.level || 1, grow: v.group ? growCost(id, own) : null, cityName: getCity(own.city).name, isShut: isShut(open, own, day), until: own.shut > day ? own.shut : null })),
    shops: Object.entries(TRADES).filter(([id]) => !v.own[id]).map(([id, t]) => ({ id, ...t })), room: roomOf(v), hasRoom: Object.keys(v.own).length < roomOf(v),
    squeeze: v.squeeze && { ...v.squeeze, house: nameOf(v.squeeze.house), name: TRADES[v.squeeze.id].name, left: Math.max(0, v.squeeze.until - day), pay: TRADES[v.squeeze.id].price * OWN.SETTLE, price: TRADES[v.squeeze.id].price },
    targets: v.own.press ? HOUSES.filter(h => !open.chaebol.f[h.id].gone && (countryOf(h.city) === countryOf(city) || top.has(h.id) || grudgeOf(open, h.id) > 0)).map(h => ({ id: h.id, name: h.name })) : [], printIn: Math.max(0, OWN.PRINT_DAYS - (day - v.printed)),
    bids: open.chaebol.bids.map(b => ({ firm: b.firm, name: FIRMS[b.firm].name, by: nameOf(b.by), from: nameOf(b.from), isBacked: v.backed.includes(`${b.firm}-${b.by}`) })),
    lines: besieged.map(id => ({ id, name: getCity(id).name, help: v.help[id] || 0, isSafe: safe.has(id) })), buildIn: Math.max(0, FUND.REST - (day - v.rebuilt))
  };
}
/** The house that wants the player's company, for the notebook. */
export function squeezeJob(state) {
  const { open } = state.story;
  const { squeeze } = ventureOf(open);
  return squeeze ? { id: 'squeeze', title: `${nameOf(squeeze.house)}의 매각 요구서`, step: `${withParticle(TRADES[squeeze.id].name, '을')} 지킬지 넘길지 정한다`, at: `어디서나 · ${Math.max(0, squeeze.until - dayOf(open))}일 남음`, done: 0, of: 1 } : null;
}
export function ventureDirective(state) {
  const { open } = state.story;
  if (!open?.venture) return '';
  const v = open.venture;
  const own = Object.entries(v.own).map(([id, o]) => `${getCity(o.city).name}의 ${TRADES[id].name}`);
  const held = Object.keys(v.stakes).map(id => FIRMS[id].name);
  return [
    own.length ? `주인공은 ${own.join(', ')}의 주인이다.` : '', held.length ? `주인공은 ${held.join(', ')}의 주식을 조금 가지고 있다.` : '',
    own.length || held.length ? '이것들을 사고파는 일이나 값, 번 돈은 시스템이 정한다. 글에서 금액을 지어내지 마라.' : '',
    v.squeeze ? `${withParticle(nameOf(v.squeeze.house), '이')} 주인공의 ${withParticle(TRADES[v.squeeze.id].name, '을')} 넘기라고 요구했다. 어떻게 답할지는 주인공이 정하지 않았다.` : ''
  ].filter(Boolean).join(' ');
}
export function ventureAfter(open) {
  const v = open.venture;
  if (!v) return '';
  const own = Object.keys(v.own).map(id => TRADES[id].name);
  return [
    own.length ? ` 당신의 ${withParticle(own.join(', '), '은')} 아침마다 문을 연다. 사장의 자리는 자주 비어 있다.` : '',
    v.gave.build > v.gave.ruin ? ' 당신의 돈으로 다시 지은 동네에는 창문마다 불이 켜진다.' : v.gave.ruin ? ' 당신의 돈으로 등을 돌린 방어선이 있다. 그 도시의 사람들은 아직 이유를 모른다.' : ''
  ].join('');
}
