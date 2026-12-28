// Engraving: an art of 공력 is a piece cut out of the one who made it. One engraving is held by one person at a time.
// The maker's memories come up as the art is learned; the red market sells what can be sold. Pure: nothing here changes a state.
import { ART_GRADES, HEART_ARTS } from './heartArts.js?v=1.7.0';
import { FEELINGS, MAKERS, MAKING, OTHERS } from './artMakers.js?v=1.1.0';
import { BOOK_BACK, BOOK_PRICES, knowsTrade, payText, priceNear, weighPay } from './bookTrade.js?v=1.7.0';
import { moneyText } from './money.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

const GRADES = Object.keys(ART_GRADES);
const levelOf = art => GRADES.indexOf(art.grade);
const START_HOUR = 22; // as in openWorld.js

// ----- The one who made it -----

/** { name, feeling, memories: three scenes, lost, isBack, copies }. `name` is '' for those told of in one line only. */
export function makerOf(art) {
  const known = MAKERS.find(m => art.text.startsWith(m.name));
  const [feeling, first, second] = known ? [known.feeling, known.first, known.second] : OTHERS[art.source];
  const { lost, isBack, copies, cut } = MAKING[art.grade];
  return { name: known?.name || '', feeling, first, second, memories: [first, second, cut], lost, isBack, copies };
}
/** The 성 at which each of the three memories comes up. */
export const memoryStages = art => [2, Math.ceil(art.stages * 0.6), art.stages];
/** How many memories somebody at this 성 has seen. */
export const memoriesAt = (art, n) => memoryStages(art).filter(at => n >= at).length;

/** The next memory for an art at this 성, or null: { number, text, gauge, by, label }. One at a time. */
export function nextMemory(art, n, seen = 0) {
  if (seen >= memoriesAt(art, n)) return null;
  const maker = makerOf(art);
  const { gauge, label, second, last, name } = FEELINGS[maker.feeling];
  const end = { grudge: '맺혀 있던 것이 풀린다. 누군가 끝까지 들어 주기를 기다렸던 것 같다.', longing: '그리움이 당신의 것과 섞인다. 당신도 찾는 사람이 있다.', regret: '되돌릴 수 없는 일이 있다. 그래도 이제 두 사람이 안다.', peace: '당신의 숨이 그 사람의 숨과 같은 빠르기가 된다.' }[maker.feeling];
  return {
    number: seen + 1, gauge, label, by: [0, second, last][seen], feeling: name,
    text: `── 새겨진 기억 ${seen + 1}/3 ──\n\n${seen ? '' : '숨을 고르는데 낯선 것이 섞여 든다. 당신의 기억이 아니다.\n\n'}${maker.memories[seen]}${seen === 2 ? `\n\n${end}` : ''}`
  };
}

// ----- One engraving, one holder -----

/** From the third grade on there is only one. */
export const isOnly = art => levelOf(art) >= 2;
const heartsOf = state => state.story?.hearts || {};
/** Whether somebody else holds the only engraving, or the player does. */
export const isTaken = (state, id) => (heartsOf(state).known || []).includes(id) || (heartsOf(state).gone || []).includes(id);

// ----- The red market -----

export const MARKET = {
  DAYS: 7, SHOWN: [0.1, 0.06, 0.04, 0.02], SELL: BOOK_BACK, HEARD: 0.7, FRIEND: 0.9, FRIEND_FROM: 20, FOE_FROM: -30,
  /** `SHOWN`: how likely there is anything at all in each place of the stall. ODDS: out of 100 for each place on the stall and each grade. The two highest grades are never sold. */
  ODDS: [[100, 0, 0, 0], [70, 30, 0, 0], [20, 80, 0, 0], [0, 50, 50, 0]],
  ASK_DC: 12, STEAL_DC: 18, STOLEN: 3, HATED: -25, SOLD_HEAT: 2
};
const text2number = text => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7);
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
export const periodOf = open => Math.floor(dayOf(open) / MARKET.DAYS);
export const daysLeft = open => MARKET.DAYS - dayOf(open) % MARKET.DAYS;
const SOLD = GRADES.map(grade => HEART_ARTS.filter(a => a.grade === grade && BOOK_PRICES[grade]));

/** What lies on a stall in these days, whoever looks and whatever they hold: [{ id, price }]. */
export function goodsAt(seed, place, period) {
  const base = 700000 + (text2number(place) * 40 + period) % 200000;
  const goods = [];
  MARKET.ODDS.forEach((odds, i) => {
    const number = n => seeded(seed, base * 10 + i * 4 + n);
    if (number(3) >= MARKET.SHOWN[i]) return;
    let left = number(0) * 100;
    const level = Math.max(0, odds.findIndex(o => (left -= o) < 0));
    const list = SOLD[level].filter(a => !goods.some(g => g.id === a.id));
    const art = list[Math.floor(number(1) * list.length)];
    goods.push({ id: art.id, price: priceNear(art.grade, number(2)) });
  });
  return goods;
}
const artById = id => HEART_ARTS.find(a => a.id === id);
/** The back room is where the red market has its house. When the market falls there is none. */
export const isStall = spot => spot?.faction === 'market';

/** The stall in the back room, or null, also for whoever does not know of it: { goods: [{ art, price, full, heard, tried }], sells: [{ art, price }], days, closed }. */
export function stallOf(state, spot) {
  const open = state.story?.open;
  if (!open || !isStall(spot) || !knowsTrade(state)) return null;
  const hearts = heartsOf(state);
  const rep = state.factions?.find(f => f.id === 'market')?.rep || 0;
  const key = `${spot.id}@${periodOf(open)}`;
  const mine = hearts.stall?.key === key ? hearts.stall : {};
  const friend = rep >= MARKET.FRIEND_FROM ? MARKET.FRIEND : 1;
  const goods = goodsAt(open.seed, spot.id, periodOf(open)).filter(g => !isTaken(state, g.id)).map(({ id, price }) => {
    const heard = Boolean(mine.heard?.includes(id));
    return { art: artById(id), full: price, price: Math.max(1, Math.round(price * friend * (heard ? MARKET.HEARD : 1))), heard, tried: Boolean(mine.tried?.includes(id)) };
  });
  const sells = (hearts.known || []).filter(id => id !== hearts.main).map(artById).filter(a => a && BOOK_PRICES[a.grade] && !a.isKept).map(art => ({ art, price: Math.round(BOOK_PRICES[art.grade] * MARKET.SELL) }));
  return { key, goods, sells, days: daysLeft(open), closed: rep <= MARKET.FOE_FROM ? 'foe' : mine.shut ? 'shut' : '' };
}

const code = word => word.charCodeAt(word.length - 1) - 0xAC00;
export const object = word => `${word}${code(word) >= 0 && code(word) < 11172 && code(word) % 28 ? '을' : '를'}`;

/** What can be done with something on the stall, ready to be weighed: 'buy', 'ask', 'steal' or 'sell'. Null when it cannot.
 * `give`: what is laid on the scale beside the money when buying. */
export function dealChoice(state, spot, how, id, give = []) {
  const stall = stallOf(state, spot);
  if (!stall || stall.closed || state.story.open.event) return null;
  const item = (how === 'sell' ? stall.sells : stall.goods).find(g => g.art.id === id);
  const pay = how === 'buy' && item ? weighPay(state, item.price, give) : null;
  if (!item || (how === 'buy' && (!pay || pay.short)) || (['ask', 'steal'].includes(how) && item.tried)) return null;
  const { name } = item.art;
  const act = { type: 'deal', how, art: id };
  const plain = { tag: 'open', act, foe: null, duel: null, roll: false, path: null };
  if (how === 'buy') return { ...plain, act: { ...act, give }, gold: pay.gold, path: pay.things.some(t => t.kind === 'soul') ? 'demon' : item.heard ? null : 'watcher', text: `각인 ‘${name}’ 값을 치른다. 저울 위에는 ${payText(pay)}.` };
  if (how === 'sell') return { ...plain, text: `각인 ‘${name}’ 하나를 떼어 ${moneyText(item.price)}에 넘긴다.` };
  if (how === 'ask') return { ...plain, roll: true, path: 'angel', stat: 'INF', dc: MARKET.ASK_DC + levelOf(item.art), text: `‘${name}’에 새겨진 사람이 누구인지 묻는다.` };
  return { ...plain, roll: true, path: 'demon', stat: 'AGI', dc: MARKET.STEAL_DC + levelOf(item.art), text: `상인이 고개를 돌린 사이 ‘${name}’ 각인을 품에 넣는다.` };
}

/** What a deal brings: { tell, fx } for the open world. Everything is checked again. */
export function judgeDeal(state, spot, act, success) {
  const choice = dealChoice(state, spot, act.how, act.art, act.give);
  if (!choice) return { tell: '저울 보는 점원이 고개를 젓는다. 그 거래는 이제 할 수 없다.', fx: {} };
  const stall = stallOf(state, spot);
  const item = (act.how === 'sell' ? stall.sells : stall.goods).find(g => g.art.id === act.art);
  const { art, price } = item;
  const maker = makerOf(art);
  const deal = { key: stall.key, how: act.how, art: art.id, success };
  if (act.how === 'buy') return { tell: `점원이 뒷방의 문을 닫고 저울 한쪽에 당신이 낸 것을, 다른 쪽에 얇은 책을 올린다. 저울이 기울지 않는다. “거래는 공평했습니다.” 누가 새겼는지는 묻지 않으면 말해 주지 않는다. 당신은 ‘${art.name}’의 책을 받아 든다.`, fx: { gold: -choice.gold, pay: act.give, deal } };
  if (act.how === 'sell') return { tell: `점원이 빈 책을 펴고 당신의 손등에 댄다. 익숙하던 숨이 손끝으로 빠져나가 종이에 스민다. ‘${art.name}’의 첫 줄이 떠오르지 않는다. 책장에는 새 글자가 마르고 있다. 가방은 무겁다. 뒷방을 나설 때 문가의 두 사람이 이야기를 멈춘다.`, fx: { gold: price, heat: MARKET.SOLD_HEAT, deal } };
  if (act.how === 'ask') return success
    ? { tell: `점원이 저울에서 손을 뗀다. “그걸 묻는 손님은 드뭅니다.” 목소리가 낮아진다. ${art.text.split('. ')[0].replace(/\.$/, '')}. 새기고 나서 ${maker.lost}고 한다. “사연까지 듣는 분께는 덜 받습니다. 그 사람이 그렇게 해 달라고 했습니다.”`, fx: { rep: { market: 2 }, deal } }
    : { tell: '점원이 책 위에 천을 덮는다. “사연은 파는 물건이 아닙니다.” 더 물어도 대답이 없다. 값은 그대로다.', fx: { deal } };
  return success
    ? { tell: `저울이 다른 손님 쪽으로 기우는 동안 얇은 책이 당신의 품으로 들어온다. 천막을 나설 때 뒤에서 저울이 저절로 한 번 흔들린다. 시장은 빚을 잊지 않는다.`, fx: { heat: MARKET.STOLEN, rep: { market: MARKET.HATED }, deal } }
    : { tell: '손이 닿기 전에 저울 추가 떨어진다. 좌판의 모든 병이 한꺼번에 당신 쪽으로 돌아선다. 점원이 천막을 내린다. “오늘 장사는 끝났습니다.”', fx: { heat: 2, rep: { market: -15 }, deal } };
}

/** What time does to the stall last seen: the only ones left there are bought by others. Returns the ids. */
export function soldToOthers(hearts, open) {
  const { stall } = hearts;
  if (!stall || stall.period === undefined || stall.period >= periodOf(open)) return [];
  return stall.ids.filter(id => isOnly(artById(id)) && !hearts.known.includes(id) && !(hearts.gone || []).includes(id));
}

/** Tells the AI what lies in an engraving. */
export function engravingWords(state, art) {
  const { name, feeling } = makerOf(art);
  const seen = heartsOf(state).memories?.[art.id] || 0;
  return ` 무공은 만든 사람이 자기 공력과 기억을 떼어 새긴 것이고, 한 각인은 한 사람만 지닌다. 이 심법에는 ${name ? `‘${name}’의 ` : '만든 사람의 '}${FEELINGS[feeling].name}이 남아 있다.${seen && seen < 3 ? ' 가끔 남의 버릇이나 숨이 한 번 스치는 정도로만 비친다.' : ''} 새겨진 기억의 내용은 시스템이 따로 보여 준다. 지어내지 마라.`;
}
