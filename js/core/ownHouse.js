// Own House: how the player becomes one of the great houses. A group, companies taken from others, a way of running them, and those who come to take them back.
// What is paid and what comes in is always told beforehand. The last step of a takeover is a check with dice, like any other, and most of the money comes back when it fails.
// Pure rules on `open.venture.group`. Companies taken over belong to 'me' in `open.chaebol.firms`. Money is counted in 만 원.
import { FIRMS, HOUSES, chaebolOf, houseOf } from './chaebol.js?v=1.9.0';
import { ALLY, ALLY_HOWS, allyAct, allyAfter, allyChoices, allyDay, allyDirective, allyJobs, allyStatus, allyToCall, betrayal, guardAlly, isAlly, judgeAlly, settleAlly, voteHelp } from './houseAlly.js?v=1.20.0';
import { isHeld } from './earthWar.js?v=1.9.0';
import { grudgeOf } from './intrigue.js?v=1.25.0';
import { moneyText } from './money.js?v=1.0.0';
import { fill, withParticle } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';
import { ME, TRADES, guardHelp, priceOf, ventureOf } from './venture.js?v=1.28.0';

/** `KINDS`: what a company costs, brings a day, how much harder it is to get and what it weighs for the ranks, by the house that founded it. */
export const GROUP = {
  FEE: 5000, SHOPS: 2, FAME: 20, KINDS: { small: { name: '작은 집의 회사', cost: 40000, day: 1600, dc: 0, weight: 8 }, home: { name: '우리나라 재벌의 회사', cost: 80000, day: 3200, dc: 2, weight: 12 }, wide: { name: '세계 재벌의 회사', cost: 150000, day: 6000, dc: 4, weight: 16 } },
  READY: 2, LAST: 5, BACK: 0.8, DC: 13, LEAST: 8, ILL: 2, POOR: 2, CUT: 2, SOUGHT: 1, FAMED: 25, FAMED_MOST: 3, DIRTY: 3,
  GRUDGE: { fair: 20, dirty: 40, lost: 10 }, WON: { fair: 6, dirty: -8 }, PART: 0.6,
  RAID: 0.2, RAID_REST: 9, RAID_DAYS: 3, RAID_DC: 14, PAY: 0.15, SELL: 0.8, LEFT: 0.4, FRIEND: 2,
  EVERY: 3, REST: 5
};
/** How the group is run. The three ways of the game, in money. */
export const POLICIES = {
  people: { name: '사람에게 쓴다', rate: 0.7, stability: 1, fame: 1, way: 'savior', text: '월급이 먼저 나가고, 다친 사람의 자리가 비어 있는 채로 남는다. 회계사가 숫자를 두 번 확인한다. 틀린 것이 아니라고 하자 안경을 벗는다.' },
  quiet: { name: '하던 대로 둔다', rate: 1, stability: 0, fame: 0, way: 'watcher', text: '아무것도 바꾸지 말라고 한다. 회의실에서 가장 놀란 사람은 사표를 써 온 사람이다. 그는 봉투를 도로 넣는다.' },
  money: { name: '돈만 본다', rate: 1.4, stability: -1, fame: -1, way: 'conqueror', text: '밤에도 불을 끄지 말라고 한다. 다음 날부터 창문이 모두 환하다. 멀리서 보면 아름답다. 안에 있는 사람들은 멀리서 볼 일이 없다.' }
};
/** Places on the list of the world, and what is said on the day one gets there. */
export const RISES = [
  { rank: Infinity, name: '새로 생긴 재벌', fame: 5, text: '신문의 재계 면에 처음 보는 이름이 실렸다. ‘{n}’. 기자는 당신의 사진을 구하지 못했다. 사진이 있어야 할 자리에 회색 네모가 있고, 그 밑에 ‘본인 제공 거부’라고 적혀 있다. 아무도 당신에게 묻지 않았다.' },
  { rank: 100, name: '세계 100대 재벌', fame: 5, text: '일 년에 한 번 나오는 두꺼운 책이 배달되었다. 세계의 큰 집 백 곳이 적혀 있다. 뒤에서부터 넘긴다. 오래 넘기지 않아 ‘{n}’이 나온다. 책갈피 끈이 이미 거기 끼워져 있었다.' },
  { rank: 50, name: '세계 50대 재벌', fame: 8, text: '점심 약속이 석 달 치 찼다. 모르는 이름들이다. 그들은 당신을 안다. 만나면 모두 같은 말을 한다. 진작 뵙고 싶었습니다. 석 달 전에도 당신은 여기 있었다.' },
  { rank: 10, name: '세계 10대 재벌', fame: 10, text: '열 사람만 앉는 탁자가 있다. 의자마다 이름표가 있는데 하나가 새것이다. ‘{n}’. 나머지 아홉이 자리에서 일어난다. 반가워서가 아니다. 새로 온 사람이 어디를 보는지 보려고 일어난 것이다.' }
];
const REAL = /삼성|현대|엘지|LG|SK|에스케이|롯데|한화|포스코|신세계|두산|한진|카카오|네이버|대성|CJ|GS|KT|효성|코오롱|쿠팡|셀트리온|미래에셋|테슬라|애플|구글|아마존/i;

const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
const nameOf = id => houseOf(id).name;
const kindOf = firm => { const h = houseOf(FIRMS[firm].home); return h.wide ? 'wide' : h.small ? 'small' : 'home'; };
const favourOf = (open, id) => open.intrigue?.favour?.[id] || 0;
export const groupOf = open => open.venture?.group || null;
export const ownFirms = open => (open.chaebol ? Object.keys(open.chaebol.firms).filter(f => open.chaebol.firms[f] === ME) : []);
/** A name nobody else has, or null. */
export function groupName(text) {
  const name = String(text ?? '').replace(/\s+/g, ' ').trim();
  return /^[가-힣A-Za-z0-9 ]{2,12}$/.test(name) && !REAL.test(name) && !HOUSES.some(h => h.name.replace(/\s/g, '') === name.replace(/\s/g, '')) ? name : null;
}

/** Where the group stands among the houses, from 1. The houses are weighed as in their own list. */
export function groupRank(open, gold = 0) {
  const c = chaebolOf(open);
  const g = groupOf(open);
  const mine = ownFirms(open);
  if (!g || !mine.length) return null;
  const own = {};
  for (const owner of Object.values(c.firms)) own[owner] = (own[owner] || 0) + 1;
  const { FIRM, FAME } = WEIGHT;
  const shops = Object.values(ventureOf(open).own).reduce((sum, o) => sum + (o.level || 1), 0);
  const worth = mine.reduce((sum, f) => sum + GROUP.KINDS[kindOf(f)].weight, 0) + g.fame * FAME + shops * 2 + Math.min(40, gold / 20000);
  return 1 + HOUSES.filter(h => !c.f[h.id].gone && c.f[h.id].cash + c.f[h.id].fame * FAME + (own[h.id] || 0) * FIRM > worth).length;
}
const WEIGHT = { FIRM: 12, FAME: 0.25 }; // as CHAEBOL_RULES.WORTH

// ----- Taking a company -----

/** What it costs: less what the player already holds of it. */
export function costOf(open, firm) {
  const held = Math.floor((ventureOf(open).stakes[firm]?.n || 0) * priceOf(open, firm));
  return Math.max(0, GROUP.KINDS[kindOf(firm)].cost - held);
}
/** The target of the last step, and why it is so: { dc, why: [text] }. */
export function voteOf(open, firm) {
  const c = open.chaebol;
  const house = c.firms[firm];
  const f = c.f[house];
  const why = [];
  let dc = GROUP.DC + GROUP.KINDS[kindOf(firm)].dc;
  const ease = (by, text) => { if (by) { dc -= by; why.push(`${text} -${by}`); } };
  ease(c.quarrel?.house === house || c.ill?.house === house ? GROUP.ILL : 0, '총수 자리가 흔들린다');
  ease(f.cash < (houseOf(house).small ? 10 : 24) ? GROUP.POOR : 0, '돈이 말랐다');
  ease(f.cut ? GROUP.CUT : 0, '본사 도시를 잃었다');
  ease(c.bids.some(b => b.firm === firm) ? GROUP.SOUGHT : 0, '다른 집도 노린다');
  ease(Math.min(GROUP.FAMED_MOST, Math.floor((groupOf(open)?.fame || 0) / GROUP.FAMED)), '내 그룹의 평판');
  ease(voteHelp(open, house), '동맹이 표를 보탠다');
  if (isAlly(open, house)) why.push('이 집은 동맹이다. 알리는 순간 동맹이 깨진다');
  return { dc: Math.max(GROUP.LEAST, dc), why };
}
/** Whether a company can be taken at all. The last one of a house is not for sale. */
export const canTake = (open, firm) => { const c = open.chaebol; const house = c?.firms[firm]; return Boolean(FIRMS[firm] && house && house !== ME && !c.f[house].gone && Object.values(c.firms).filter(x => x === house).length > 1); };

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
/** One thing to do as the head of a group, or null: found 'name' | policy 'id' | take 'firm' | vote 'fair|dirty' | raid 'fight|ally|friend|pay|sell' | part 'firm' */
export function groupAct(state, how, id) {
  const { open } = state.story;
  if (!open.chaebol || isBusy(open)) return null;
  const v = ventureOf(open);
  const g = v.group;
  const day = dayOf(open);
  const make = (text, more = {}) => ({ ...plain, ...more, act: { type: 'group', how, id }, text });
  if (how === 'found') { const name = groupName(id); return !g && name && Object.keys(v.own).length >= GROUP.SHOPS && state.gold >= GROUP.FEE ? { ...make(`내 회사들을 묶어 ‘${name}’ 간판을 단다.`), act: { type: 'group', how, id: name } } : null; }
  if (!g) return null;
  if (ALLY_HOWS.includes(how)) return allyAct(state, how, id);
  if (how === 'policy') return POLICIES[id] && g.policy !== id && day - g.turned >= GROUP.REST ? make(`${g.name}의 방침을 정한다. ${POLICIES[id].name}.`) : null;
  if (how === 'take') return !g.bid && canTake(open, id) && state.gold >= costOf(open, id) ? make(`${withParticle(FIRMS[id].name, '을')} 사들이겠다고 알린다.`) : null;
  if (how === 'vote' && g.bid && ['fair', 'dirty'].includes(id) && day - g.bid.day >= GROUP.READY && canTake(open, g.bid.firm)) {
    const { dc } = voteOf(open, g.bid.firm);
    const { name } = FIRMS[g.bid.firm];
    return id === 'fair' ? make(`${name}의 주주들 앞에 서서 말한다.`, { roll: true, path: 'human', stat: 'INF', dc })
      : make(`${name} 주주들의 약점을 찾아 한 사람씩 만난다.`, { roll: true, path: 'demon', stat: 'SNS', dc: Math.max(GROUP.LEAST - 2, dc - GROUP.DIRTY) });
  }
  if (how === 'part') return open.chaebol.firms[id] === ME && g.raid?.firm !== id ? make(`${withParticle(FIRMS[id].name, '을')} 판다.`) : null;
  if (how === 'raid' && g.raid) {
    const { firm, house } = g.raid;
    const { name } = FIRMS[firm];
    if (id === 'fight') return make(`${name}의 직원들과 주주들을 모아 지켜 달라고 한다.`, { roll: true, path: 'human', stat: 'INF', dc: GROUP.RAID_DC - guardHelp(open) - (g.policy === 'people' ? 2 : 0) - guardAlly(open, house) + (g.raid.inside ? ALLY.INSIDE : 0) });
    if (id === 'ally') { const by = allyToCall(open, house); return by ? make(`동맹 ${nameOf(by)}에 전화해 함께 막아 달라고 한다.`) : null; }
    if (id === 'friend') { const by = friendOf(open, house); return by ? make(`${nameOf(by)}에 전화해 빚을 갚을 때라고 말한다.`) : null; }
    if (id === 'pay') { const sum = payOf(firm); return state.gold >= sum ? make(`돈을 풀어 ${name}의 주식을 되사들인다.`) : null; }
    if (id === 'sell') return make(`${withParticle(name, '을')} ${nameOf(house)}에 넘긴다.`);
  }
  return null;
}
const payOf = firm => GROUP.KINDS[kindOf(firm)].cost * GROUP.PAY;
/** A house that owes the player enough to stand up for them. */
const friendOf = (open, against) => Object.keys(open.intrigue?.favour || {}).filter(id => id !== against && houseOf(id) && !open.chaebol.f[id].gone && favourOf(open, id) >= GROUP.FRIEND).sort((a, b) => favourOf(open, b) - favourOf(open, a))[0] || null;

/** What stands on the buttons of the scene: the vote, and those who come for a company. */
export function groupChoices(state) {
  const { open } = state.story;
  const g = groupOf(open);
  if (!g) return [];
  const day = dayOf(open);
  const of = (how, id, note) => { const choice = groupAct(state, how, id); return choice && { ...choice, note }; };
  const left = g.bid && GROUP.LAST - (day - g.bid.day);
  return [
    ...(g.raid ? [of('raid', 'fight', `${g.name} · ${Math.max(0, g.raid.until - day)}일 남음`), of('raid', 'ally', `확실하다 · 신뢰 ${ALLY.CALLED}`), of('raid', 'friend', '두 번의 신세를 돌려받는다'), of('raid', 'pay', `돈 -${moneyText(payOf(g.raid.firm))}`), of('raid', 'sell', `돈 +${moneyText(GROUP.KINDS[kindOf(g.raid.firm)].cost * GROUP.SELL)}`)] : []),
    ...(g.bid && !g.raid ? [of('vote', 'fair', `인수의 마지막 날 · ${left}일 남음`), of('vote', 'dirty', '쉽지만 평판을 잃고 원한이 크다')] : []),
    ...(g.raid ? [] : allyChoices(open, of))
  ].filter(Boolean);
}

export function judgeGroup(state, { how, id }, success) {
  const { open } = state.story;
  if (!groupAct(state, how, id)) return { tell: '비서가 고개를 젓는다. 지금은 할 수 없는 일이다.', fx: { hours: 0 } };
  const g = groupOf(open);
  if (ALLY_HOWS.includes(how)) return judgeAlly(open, { how, id }, success);
  if (how === 'found') return { tell: fill('간판 장이가 글자의 크기를 묻는다. 멀리서도 보여야 하느냐고. 당신은 그럴 것 없다고 한다. ‘{n}’. 못을 네 개 박는다. 길 건너에서 누가 멈춰 서서 읽는다. 소리 내어, 한 글자씩.', { n: id }), fx: { hours: 2, gold: -GROUP.FEE, group: { found: id, note: `‘${id}’ 그룹을 세웠다` } } };
  if (how === 'policy') return { tell: POLICIES[id].text, fx: { hours: 1, group: { policy: id, note: `방침을 정했다: ${POLICIES[id].name}` } } };
  if (how === 'part') return { tell: `서류에 이름을 쓰는 데는 오래 걸리지 않는다. ${FIRMS[id].name}의 사람들은 새 이름표를 받는다. 몇 사람은 먼저 받은 이름표를 버리지 않고 서랍에 넣는다.`, fx: { hours: 1, gold: Math.round(GROUP.KINDS[kindOf(id)].cost * GROUP.PART), group: { part: id, note: `${withParticle(FIRMS[id].name, '을')} 팔았다` } } };
  if (how === 'take') {
    const house = open.chaebol.firms[id];
    const cost = costOf(open, id);
    const { grudge, ...broke } = betrayal(open, house) || {};
    return { tell: fill('신문에 한 줄이 실린다. {g:이} {f:을} 사겠다고 한다. {h}의 총수실에서 불이 늦게까지 꺼지지 않는다. 돈은 이미 은행에 묶여 있다. 이틀 뒤면 주주들이 모인다.' + (grudge ? ' 저녁에 우편물이 하나 온다. 두 사람의 이름이 적힌 종이다. 반으로 찢겨 있다.' : ''), { g: g.name, f: FIRMS[id].name, h: nameOf(house) }), fx: { hours: 2, gold: -cost, ...(grudge ? { way: ['conqueror', 3], house: { grudge } } : {}), group: { ...broke, bid: { firm: id, paid: cost }, note: `${nameOf(house)}의 ${withParticle(FIRMS[id].name, '을')} 사겠다고 알렸다` } } };
  }
  if (how === 'vote') {
    const { firm, paid } = g.bid;
    const house = open.chaebol.firms[firm];
    const words = { f: FIRMS[firm].name, h: nameOf(house) };
    const isFair = id === 'fair';
    if (!success) {
      const back = Math.round(paid * GROUP.BACK);
      return { tell: fill(isFair ? '표를 세는 동안 아무도 물을 마시지 않는다. 모자란다. 많이는 아니다. {h}의 변호사가 당신에게 문을 열어 준다. 나가는 문이다.' : '세 번째로 만난 사람이 모든 것을 녹음하고 있었다. {h}의 변호사가 그것을 틀어 준다. 당신의 목소리는 생각보다 낮다.', words), fx: { hours: 3, gold: back, group: { lost: true, ...(isFair ? {} : { fame: GROUP.WON.dirty }), note: fill('{f:을} 얻지 못했다', words) }, house: { grudge: { [house]: GROUP.GRUDGE.lost } } } };
    }
    return { tell: fill(isFair ? '당신은 준비한 종이를 접는다. 그리고 공장에서 본 것을 말한다. 고장 난 난로 앞에 의자가 네 개 있었다고. 뒤에서 누가 손을 든다. 한 사람 더. {f}의 표가 넘어온다.' : '한 사람은 울었고 한 사람은 웃었고 한 사람은 값을 올렸다. 표는 모두 넘어왔다. {f:이} 당신의 것이 되는 데 저녁 한 번이 걸렸다. 돌아오는 차 안에서 아무도 말하지 않는다.', words),
      fx: { hours: 3, ...(isFair ? {} : { stability: -1, way: ['conqueror', 3] }), deed: { text: fill('{h}에게서 {f:을} 가져왔다', words), good: 0 }, group: { won: firm, fame: GROUP.WON[id], note: fill('{h}에게서 {f:을} 가져왔다', words) }, house: { grudge: { [house]: GROUP.GRUDGE[id] }, nudge: [{ kind: 'blow', house, fame: -4 }] } } };
  }
  const { firm, house } = g.raid;
  const words = { f: FIRMS[firm].name, h: nameOf(house) };
  const { cost } = GROUP.KINDS[kindOf(firm)];
  if (id === 'pay') return { tell: fill('사는 값이 아침마다 오른다. 당신은 값을 묻지 않고 산다. 사흘째에 {h} 쪽이 먼저 전화를 끊는다.', words), fx: { hours: 1, gold: -payOf(firm), group: { safe: true, note: fill('돈을 풀어 {f:을} 지켰다', words) } } };
  if (id === 'sell') return { tell: fill('{h}의 사람이 악수를 청한다. 손이 따뜻하다. “아끼던 회사지요.” 그는 그것을 묻지 않고 말한다.', words), fx: { hours: 1, gold: Math.round(cost * GROUP.SELL), group: { gone: firm, to: house, note: fill('{f:을} {h}에 넘겼다', words) }, house: { favour: house } } };
  if (id === 'ally') { const by = allyToCall(open, house); return { tell: fill('{b}의 총수는 어느 회사인지만 묻는다. 저녁 뉴스에 {b:이} {f}의 주식을 샀다는 말이 한 줄 나온다. {h}의 사람들은 그 한 줄을 오래 읽는다. 다음 날 그들은 오지 않는다.', { ...words, b: nameOf(by) }), fx: { hours: 1, group: { safe: true, trust: { [by]: ALLY.CALLED }, note: fill('동맹 {b:과} 함께 {f:을} 지켰다', { ...words, b: nameOf(by) }) } } }; }
  if (id === 'friend') { const by = friendOf(open, house); return { tell: fill('전화를 받은 사람은 잠시 말이 없다. “두 번이었지요.” 세고 있었던 모양이다. 저녁에 {h}의 돈이 물러난다. 이제 {b:과} 당신은 빚이 없다.', { ...words, b: nameOf(by) }), fx: { hours: 1, group: { safe: true, friend: by, note: fill('{b}의 도움으로 {f:을} 지켰다', { ...words, b: nameOf(by) }) } } }; }
  return success ? { tell: fill('공장 마당에 사람들이 선다. 마이크가 없어 뒤까지 말을 전한다. 앞사람이 한 말을 뒷사람이 한 번 더 한다. {f:은} 팔지 않는다. 그 말이 담을 넘어갈 때는 여럿의 목소리다.', words), fx: { hours: 3, group: { safe: true, fame: 4, note: fill('{h}에게서 {f:을} 지켜 냈다', words) } } }
    : { tell: fill('모인 사람은 많지 않다. 온 사람들도 자꾸 시계를 본다. 저녁에 {f}의 정문에 {h}의 차가 선다. 경비원이 당신을 한 번 보고 차단기를 올린다.', words), fx: { hours: 3, gold: Math.round(cost * GROUP.LEFT), group: { gone: firm, to: house, note: fill('{f:을} {h}에 빼앗겼다', words) } } };
}

const rebased = open => { open.venture = structuredClone(ventureOf(open)); return open.venture.group; };
const giveTo = (open, firm, house) => { const { f, firms } = open.chaebol; const to = house && !f[house].gone ? house : HOUSES.map(h => h.id).filter(id => !f[id].gone).sort((a, b) => f[b].cash - f[a].cash)[0]; firms[firm] = to; return to; };

/** What the turn did to the group. Changes `after`; returns { deltas, text }. */
export function settleGroup(after, { verdict }) {
  const did = verdict?.kind === 'open' && verdict.fx.group;
  const deltas = [];
  if (!did) return { deltas, text: '' };
  const { open } = after.story;
  let g = rebased(open);
  const v = open.venture;
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  if (did.found) { g = v.group = { name: did.found, day, fame: GROUP.FAME, policy: 'quiet', turned: day - GROUP.REST, bid: null, raid: null, raided: day, rise: 0, back: 0 }; badge(`그룹 ‘${did.found}’`, 'pos'); }
  if (did.policy) { g.policy = did.policy; g.turned = day; badge(`방침: ${POLICIES[did.policy].name}`, 'div'); }
  if (did.bid) { g.bid = { ...did.bid, day, stake: v.stakes[did.bid.firm] || null }; delete v.stakes[did.bid.firm]; badge(`${FIRMS[did.bid.firm].name} 인수 · ${GROUP.READY}일 뒤`, 'div'); }
  if (did.won) {
    open.chaebol = structuredClone(open.chaebol);
    open.chaebol.firms[did.won] = ME;
    open.chaebol.bids = open.chaebol.bids.filter(b => b.firm !== did.won);
    g.bid = null;
    badge(`${withParticle(FIRMS[did.won].name, '이')} 내 회사가 됨`, 'pos');
    open.news = [{ day, text: `${withParticle(FIRMS[did.won].name, '이')} ${withParticle(g.name, '으로')} 넘어갔다. 처음 듣는 이름이라며 다들 찾아본다.`, big: true }, ...(open.news || [])].slice(0, 16);
  }
  if (did.lost) { if (g.bid.stake) v.stakes[g.bid.firm] = g.bid.stake; g.bid = null; badge(`인수 실패 · 돈의 ${GROUP.BACK * 100}%를 돌려받음`, 'neg'); }
  if (did.part || did.gone) {
    const firm = did.part || did.gone;
    open.chaebol = structuredClone(open.chaebol);
    giveTo(open, firm, did.to || FIRMS[firm].home);
    badge(`${withParticle(FIRMS[firm].name, '이')} 떠남`, 'neg');
  }
  if (did.safe || did.gone) { g.raid = null; g.raided = day; }
  if (did.safe) badge('회사를 지켜 냄', 'pos');
  if (did.friend) { open.intrigue = structuredClone(open.intrigue); open.intrigue.favour[did.friend] -= GROUP.FRIEND; }
  settleAlly(open, did, badge);
  if (did.fame) { g.fame = clamp(g.fame + did.fame); badge(`${g.name} 평판 ${did.fame > 0 ? '+' : ''}${did.fame} (${g.fame})`, did.fame > 0 ? 'pos' : 'neg'); }
  if (did.note) v.log = [...v.log, { day, text: did.note }].slice(-30);
  return { deltas, text: rising(open, g, after.gold, badge) };
}
/** A place on the list that was not reached before. */
function rising(open, g, gold, badge) {
  const rank = groupRank(open, gold);
  const next = RISES[g.rise];
  if (!rank || !next || rank > next.rank) return '';
  g.rise += 1;
  g.fame = clamp(g.fame + next.fame);
  badge(`${next.name}${next.rank === Infinity ? '' : ` · ${rank}위`}`, 'pos');
  return `── ${next.name} ──\n\n${fill(next.text, { n: g.name })}`;
}

/** A day of the group: what comes in, what it does to the world, and who comes for it. `tools`: { gauge, badge, tell(title, text), way(id, by) }. */
export function groupDay(state, day, { gauge, badge, tell, way = () => {} }) {
  const { open } = state.story;
  if (!open.chaebol || !groupOf(open)) return;
  const g = rebased(open);
  const v = open.venture;
  const policy = POLICIES[g.policy];
  const firms = ownFirms(open);
  const write = text => { v.log = [...v.log, { day, text }].slice(-30); };
  const earned = Math.round(firms.filter(f => !isHeld(open.war, houseOf(FIRMS[f].home).city)).reduce((sum, f) => sum + GROUP.KINDS[kindOf(f)].day, 0) * policy.rate);
  if (earned) { state.gold += earned; v.made += earned; badge(`${g.name}에서 온 돈 +${moneyText(earned)}`, 1); }
  if (firms.length && (day - g.day) % GROUP.EVERY === 0) {
    if (policy.stability) gauge('stability', '세계 안정', policy.stability);
    g.fame = clamp(g.fame + policy.fame);
    way(policy.way, 1);
  }

  if (g.bid && !canTake(open, g.bid.firm)) { // It is no longer there to be had: everything comes back
    state.gold += g.bid.paid;
    if (g.bid.stake) v.stakes[g.bid.firm] = g.bid.stake;
    tell('없던 일', `${FIRMS[g.bid.firm].name}의 주인이 바뀌었다. 당신이 묶어 둔 ${moneyText(g.bid.paid)}은 한 푼도 줄지 않고 돌아왔다.`);
    g.bid = null;
  } else if (g.bid && day - g.bid.day > GROUP.LAST) {
    const back = Math.round(g.bid.paid * GROUP.BACK);
    state.gold += back;
    if (g.bid.stake) v.stakes[g.bid.firm] = g.bid.stake;
    tell('비어 있던 자리', `주주들이 모인 날 당신은 오지 않았다. ${FIRMS[g.bid.firm].name}의 일은 없던 일이 되었다. 묶어 둔 돈에서 ${moneyText(back)}만 돌아왔다.`);
    write(`${withParticle(FIRMS[g.bid.firm].name, '을')} 얻지 못했다`);
    g.bid = null;
  }

  if (g.raid && open.chaebol.f[g.raid.house].gone) g.raid = null;
  if (g.raid && day > g.raid.until) {
    const { firm, house } = g.raid;
    const left = Math.round(GROUP.KINDS[kindOf(firm)].cost * GROUP.LEFT);
    giveTo(open, firm, house);
    state.gold += left;
    g.raid = null; g.raided = day;
    write(`${withParticle(FIRMS[firm].name, '을')} ${nameOf(house)}에 빼앗겼다`);
    tell('바뀐 간판', `아무 말도 하지 않는 사이에 표가 넘어갔다. ${withParticle(FIRMS[firm].name, '은')} ${nameOf(house)}의 것이다. 당신의 몫이라며 ${moneyText(left)}이 들어왔다.`);
  } else if (!g.raid && firms.length && day - g.raided >= GROUP.RAID_REST && seeded(open.seed, codeOf(`raid-${day}`)) < GROUP.RAID) {
    const house = HOUSES.map(h => h.id).filter(h => !open.chaebol.f[h].gone && !isAlly(open, h)).sort((a, b) => grudgeOf(open, b) - grudgeOf(open, a) || open.chaebol.f[b].cash - open.chaebol.f[a].cash)[0];
    const firm = firms[Math.floor(seeded(open.seed, codeOf(`raid-firm-${day}`)) * firms.length)];
    g.raid = { firm, house, until: day + GROUP.RAID_DAYS };
    tell('조용한 손님', `${FIRMS[firm].name}의 주식을 누군가 조금씩 사 모으고 있다. 이름을 세 번 바꾸었지만 돈은 한 곳에서 나온다. ${withParticle(nameOf(house), '이다')}. ${GROUP.RAID_DAYS}일 안에 막지 않으면 넘어간다.`);
  }
  const traded = allyDay(state, day, { tell, write, raid: house => {
    const [firm] = ownFirms(open);
    if (!firm || g.raid) return false;
    g.raid = { firm, house, until: day + GROUP.RAID_DAYS, inside: true };
    return true;
  } });
  if (traded) { state.gold += traded; v.made += traded; badge(`동맹과의 거래 +${moneyText(traded)}`, 1); }
  const text = rising(open, g, state.gold, label => badge(label, 1));
  if (text) { const [, title, words] = /^── (.+?) ──\n\n([^]*)$/.exec(text); tell(title, words); }
}

// ----- For the screen, the last page and the AI -----

export function groupStatus(state) {
  const { open } = state.story;
  if (!open.chaebol) return null;
  const v = ventureOf(open);
  const g = v.group;
  const day = dayOf(open);
  if (!g) return { isNew: true, shops: Object.keys(v.own).length, need: GROUP.SHOPS, fee: GROUP.FEE };
  const rank = groupRank(open, state.gold);
  const c = open.chaebol;
  const rowOf = firm => { const { dc, why } = voteOf(open, firm); return { id: firm, name: FIRMS[firm].name, house: nameOf(c.firms[firm]), kind: GROUP.KINDS[kindOf(firm)].name, day: GROUP.KINDS[kindOf(firm)].day, cost: costOf(open, firm), dc, why }; };
  const targets = g.bid ? [] : Object.keys(FIRMS).filter(f => canTake(open, f)).map(rowOf);
  const best = list => [...list].sort((a, b) => a.dc - b.dc || a.cost - b.cost);
  return {
    name: g.name, fame: g.fame, policy: g.policy, policyIn: Math.max(0, GROUP.REST - (day - g.turned)), rank, title: g.rise ? RISES[g.rise - 1].name : '작은 그룹', next: RISES[g.rise]?.name || null,
    firms: ownFirms(open).map(f => ({ id: f, name: FIRMS[f].name, from: nameOf(FIRMS[f].home), day: Math.round(GROUP.KINDS[kindOf(f)].day * POLICIES[g.policy].rate), isShut: isHeld(open.war, houseOf(FIRMS[f].home).city), price: Math.round(GROUP.KINDS[kindOf(f)].cost * GROUP.PART) })),
    targets: Object.fromEntries(Object.keys(GROUP.KINDS).map(kind => [kind, best(targets.filter(t => kindOf(t.id) === kind)).slice(0, 6)])),
    ally: allyStatus(open),
    bid: g.bid && { firm: FIRMS[g.bid.firm].name, house: nameOf(c.firms[g.bid.firm] === ME ? FIRMS[g.bid.firm].home : c.firms[g.bid.firm]), paid: g.bid.paid, readyIn: Math.max(0, GROUP.READY - (day - g.bid.day)), left: Math.max(0, GROUP.LAST - (day - g.bid.day)), ...(canTake(open, g.bid.firm) ? voteOf(open, g.bid.firm) : { dc: 0, why: [] }) },
    raid: g.raid && { firm: FIRMS[g.raid.firm].name, house: nameOf(g.raid.house), left: Math.max(0, g.raid.until - day), pay: payOf(g.raid.firm), price: Math.round(GROUP.KINDS[kindOf(g.raid.firm)].cost * GROUP.SELL) }
  };
}
/** What waits for the head of the group, for the notebook. */
export function groupJobs(state) {
  const { open } = state.story;
  const g = groupOf(open);
  if (!g) return [];
  const day = dayOf(open);
  return [
    g.raid && { id: 'raid', title: `${nameOf(g.raid.house)}의 인수 공격`, step: `${withParticle(FIRMS[g.raid.firm].name, '을')} 지킬지 넘길지 정한다`, at: `어디서나 · ${Math.max(0, g.raid.until - day)}일 남음`, done: 0, of: 1 },
    g.bid && { id: 'bid', title: `${FIRMS[g.bid.firm].name} 인수`, step: day - g.bid.day < GROUP.READY ? '주주들이 모일 날을 기다린다' : '주주들의 표를 얻는다', at: `어디서나 · ${Math.max(0, GROUP.LAST - (day - g.bid.day))}일 남음`, done: day - g.bid.day < GROUP.READY ? 0 : 1, of: 2 },
    ...allyJobs(open)
  ].filter(Boolean);
}
export function groupDirective(state) {
  const { open } = state.story;
  const g = open && groupOf(open);
  if (!g) return '';
  const firms = ownFirms(open).map(f => FIRMS[f].name);
  return `주인공은 ‘${g.name}’ 그룹의 주인이다(${g.rise ? RISES[g.rise - 1].name : '작은 그룹'}). ${firms.length ? `계열사: ${firms.slice(0, 6).join(', ')}. ` : ''}방침은 ‘${POLICIES[g.policy].name}’. 인수의 결과와 금액, 순위는 시스템이 정하니 지어내지 마라.${g.raid ? ` ${withParticle(nameOf(g.raid.house), '이')} ${withParticle(FIRMS[g.raid.firm].name, '을')} 노리고 있다. 어떻게 할지는 주인공이 정하지 않았다.` : ''}${allyDirective(open)}`;
}
export function groupAfter(open) {
  const g = groupOf(open);
  if (!g) return '';
  const words = {
    people: '{n}의 공장에는 점심시간이 한 시간 반이다. 다른 집들은 그것을 가장 무서워한다.',
    quiet: '{n}의 회장실은 늘 비어 있다. 그래도 회사는 돌아간다. 사람들은 그것을 비결이라고 부른다.',
    money: '{n}의 창문은 밤새 꺼지지 않는다. 그 불빛 때문에 그 도시에서는 별이 보이지 않는다.'
  };
  return ` ${fill(words[g.policy], { n: g.name })}${g.rise > 1 ? ` 신문은 당신의 이름 앞에 ‘${RISES[g.rise - 1].name}’라고 적는다.` : ''}${allyAfter(open)}`;
}
