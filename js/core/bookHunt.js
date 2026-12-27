// Those who come after a book, and the errands of the red market that are paid with one.
// Word of a book spreads with every deal. First somebody is seen following, and only later do they come. All numbers are decided here.
import { HEART_ARTS } from './heartArts.js?v=1.5.0';
import { LUMPS, knowsTrade, offersOf } from './bookTrade.js?v=1.4.0';
import { isStall, isTaken, stallOf, periodOf } from './engraving.js?v=1.6.0';
import { SPELLS, spellById } from './spells.js?v=1.0.0';
import { darkResult } from './darkScenes.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export const HUNT = {
  MOST: 10, FROM: 4, SIGN_HOURS: 6, CHANCE: 0.12, MORE: 0.03, GOLD: 0.3, LUMP: 1,
  /** How far word spreads with each thing done, and what it loses in a day. */
  WORD: { buy: 2, sell: 4, steal: 3, found: 1, box: 3, keep: 6 }, DAY: 1,
  /** What is left of it after a hunter: by the way it went. */
  AFTER: { demon: -4, watcher: -3, human: -6, angel: -5, lost: -5 }
};
export const ERRAND = { EVERY: 30, CHANCE: 0.25, DAYS: 4, FAILS: 2, REP: 10, LATE: -8, KEPT: -40, DEEPER_FROM: 2, DC: [14, 16] };

const START_HOUR = 22; // as in openWorld.js
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const tradeOf = state => state.story?.trade || {};
export const wordOf = state => tradeOf(state).word || 0;
const artById = id => HEART_ARTS.find(a => a.id === id);
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);

// ----- The hunters -----

/** `wants`: 'art', 'spell' or nothing for whatever there is. */
export const HUNTERS = [
  { id: 'gloves', name: '잿빛 장갑', role: '책만 훔치는 사람', voice: '속삭이듯 짧게 말한다', goal: '책을 들고 조용히 사라진다', stats: { PWR: 11, AGI: 15, VIT: 11, ARC: 11, SNS: 15, INF: 10 }, habit: 'feint',
    sign: '어제 본 잿빛 장갑이 오늘도 길 건너에 있다. 신문을 거꾸로 들고 있다. 장갑의 손끝만 검붉게 뻣뻣하다.',
    look: '앞에서 걷던 사람이 돌아선다. 잿빛 장갑을 낀 손이 펴진다. 뒤에도 하나 있다. 장갑 낀 손가락이 여섯 마디째에서 한 번 더 굽는다. “책만 두고 가시면 됩니다. 우리는 서로 못 본 겁니다.”' },
  { id: 'brother', name: '검은 두루마기', role: '잃어버린 책을 거두러 온 무인', voice: '예스럽고 느린 존댓말', goal: '문중의 책을 되찾는다', wants: 'art', stats: { PWR: 15, AGI: 13, VIT: 14, ARC: 10, SNS: 12, INF: 11 }, habit: 'press',
    sign: '가게 주인이 묻는다. “검은 두루마기 입은 분이 손님을 찾던데요. 이름은 모르고, 숨 쉬는 모양만 말하더라고요. 그분이 앉았던 자리를 닦았는데, 걸레가 붉어요.”',
    look: '길 한가운데에 검은 두루마기가 서 있다. 그가 당신의 숨을 한 번 듣는다. “그 숨은 제 사형의 것이었습니다. 돌려주시지요.” 칼은 아직 칼집에 있다. 칼집 입구에 핏물이 한 줄 말라붙어 있다. 앞사람은 돌려주지 않았던 것이다.' },
  { id: 'reader', name: '눈을 감은 사서', role: '저쪽에서 책을 찾으러 온 이', voice: '책을 읽듯 높낮이 없이 말한다', goal: '흩어진 책을 모두 모은다', wants: 'spell', stats: { PWR: 10, AGI: 11, VIT: 12, ARC: 16, SNS: 15, INF: 12 }, habit: 'hold',
    sign: '지나가는 사람들의 그림자 가운데 하나만 책 모양이다. 고개를 들면 아무도 없다. 고개를 숙이면 그림자가 한 걸음 가까워져 있다.',
    look: '거리의 글자가 모두 사라진다. 간판도, 표지판도. 눈을 감은 이가 빈 간판 밑에 서 있다. “빌려 가신 지 오래되었습니다.” 펼친 책장에 당신의 이름이 적혀 있다. 책장이 살갗처럼 따뜻해 보인다. 앞장의 이름들에는 줄이 그어져 있고, 줄마다 번져 있다.' },
  { id: 'hungry', name: '배고픈 각성자', role: '책 한 권에 모든 것을 건 사람', voice: '떨리는 목소리로 빠르게 말한다', goal: '빚을 갚고 집으로 돌아간다', stats: { PWR: 13, AGI: 12, VIT: 13, ARC: 12, SNS: 11, INF: 9 }, habit: 'press',
    sign: '편의점 유리에 비친 얼굴이 당신을 보고 있다. 뺨이 움푹하다. 눈이 마주치자 얼굴이 사라진다. 유리에 손자국이 남는다. 손가락이 넷이다.',
    look: '뺨이 움푹한 사람이 길을 막는다. 새끼손가락 자리에 붕대가 감겨 있고, 붕대가 젖어 있다. 빚을 하루 미룬 값이다. 손에 든 칼이 떨린다. “책 갖고 있죠. 다 들었어요. 저도 이러고 싶지 않아요.” 거짓말로 들리지 않는다.' }
];
const HUNTER_WAYS = [
  { path: 'demon', stat: 'PWR', duel: true, text: '{n:을} 때려눕히고 품을 뒤진다.', win: '{n:이} 벽에 기대어 미끄러진다. 품에서 단단한 응어리 하나가 굴러 나온다. 남의 것을 빼앗아 온 사람이 이번에는 빼앗긴다.', lose: '{n:은} 생각보다 빠르다. 옆구리에 뜨거운 것이 지나간다.' },
  { path: 'watcher', stat: 'AGI', text: '빈 책을 던져 주고 반대쪽으로 달아난다.', win: '{n:이} 던진 책을 받아 펼친다. 가계부다. 고개를 들었을 때 당신은 이미 세 골목 너머에 있다.', lose: '{n:은} 던진 책을 보지도 않는다. 당신의 발만 보고 있다.' },
  { path: 'human', stat: 'INF', text: '책은 이미 팔았다고, 산 사람의 이름까지 지어내 말한다.', win: '{n:이} 당신의 눈을 오래 본다. “…헛걸음이었군요.” 그날 밤부터 당신에게는 책이 없다는 말이 돈다.', lose: '“그럼 그 가방은 왜 그렇게 꼭 쥐고 계십니까.” {n:이} 한 걸음 다가온다.' }
];

/** What a hunter would take: the box first, then a book, an art, a lump, and at last money. { kind, name, keys, gold } */
export function prizeOf(state) {
  if (errandNow(state)?.box) return { kind: 'box', name: '시장의 상자', keys: [], gold: 0 };
  const offers = offersOf(state);
  const thing = ['book', 'art', 'lump'].map(kind => offers.filter(o => o.kind === kind).sort((a, b) => b.worth - a.worth)[0]).find(Boolean);
  if (thing) return { kind: thing.kind, name: `‘${thing.name}’`, keys: [thing.key], gold: 0 };
  return { kind: 'gold', name: '가진 돈의 일부', keys: [], gold: Math.ceil(state.gold * HUNT.GOLD) };
}

const hunterNow = state => HUNTERS.find(h => h.id === tradeOf(state).sign?.by) || HUNTERS[0];
/** Whether one steps out in this turn. Never before the player could see that somebody follows. `number` is from 0 to 1. */
export function isHunted(state, number) {
  const { sign } = tradeOf(state);
  return Boolean(sign) && wordOf(state) >= HUNT.FROM && state.story.open.hours - sign.hours >= HUNT.SIGN_HOURS && number < HUNT.CHANCE + HUNT.MORE * wordOf(state);
}
/** The event without the person in it: { type, title, text, habit, ways, hunter }. The more word there is, the stronger. */
export function hunterEvent(state) {
  const hunter = hunterNow(state);
  const more = Math.floor(wordOf(state) / 4);
  const prize = prizeOf(state);
  return {
    type: 'hunter', title: hunter.name, text: hunter.look, habit: hunter.habit,
    hunter: { ...hunter, stats: Object.fromEntries(Object.entries(hunter.stats).map(([k, v]) => [k, v + more])) },
    ways: [...HUNTER_WAYS.map(w => ({ ...w, dc: 12 + more })),
      { path: 'angel', easy: true, give: true, text: `달라는 대로 ${prize.name}까지 내주고 보낸다.`, win: '당신은 손에 든 것을 내민다. {n:이} 두 손으로 받는다. 무엇이 더 비싼지 생각하지 않기로 한다. 길이 열린다.', lose: '' }]
  };
}
/** What the end of it does, beside the words: the part of fx that belongs here. */
export function judgeHunter(state, { way, path, success }) {
  const prize = prizeOf(state);
  const loses = { gold: -prize.gold, lose: { keys: prize.keys, box: prize.kind === 'box', name: prize.name, given: Boolean(way?.give) } };
  if (way?.give) return { ...loses, word: -HUNT.MOST };
  if (!success) return { ...loses, word: HUNT.AFTER.lost };
  return { word: HUNT.AFTER[path] ?? HUNT.AFTER.watcher, ...(path === 'demon' ? { lump: HUNT.LUMP, heat: 1 } : {}) };
}

// ----- The errands -----

/** {p} is the place. Two steps there, and then back to the back room. */
export const ERRANDS = [
  { id: 'courier', title: '돌아오지 않은 심부름꾼', ask: '사흘 전에 상자를 들고 떠난 사람이 {p}에서 사라졌습니다. 사람을 찾으라는 말은 아닙니다. 상자만 찾아오시면 됩니다.',
    steps: [{ stat: 'SNS', text: '{p}에서 심부름꾼이 사라진 자리를 찾는다.', win: '벽에 손톱자국이 다섯 줄 있다. 줄이 끝나는 곳에 구두 자국이 하나, 그 앞에 끌린 자국이 있다. 자국은 아래로 이어진다.', lose: '비슷한 자국이 너무 많다. 사라진 사람이 한 명이 아니었던 것이다.' },
      { stat: 'PWR', text: '{p}에서 상자를 지키고 선 것에게서 상자를 빼앗는다.', win: '그것은 상자를 품에 안고 자고 있었다. 당신은 팔 하나를 부러뜨리고 상자를 빼낸다. 심부름꾼의 모자가 옆에 놓여 있다. 모자도 함께 집어 든다.', lose: '그것이 눈을 뜬다. 상자를 더 꼭 안는다. 당신은 벽에 부딪혀 밀려난다.' }] },
  { id: 'auction', title: '문패 없는 경매', ask: '오늘 밤 {p} 어딘가에서 경매가 열립니다. 우리 물건이 가짜와 섞여 나옵니다. 진짜를 알아보고, 값을 치르지 말고 가져오십시오.',
    steps: [{ stat: 'INF', text: '{p}에서 경매가 열리는 문을 알아내고 손님인 척 들어간다.', win: '“초대장은요?” 당신은 대답 대신 웃는다. 문지기가 따라 웃고, 비켜선다. 안에는 가면 쓴 사람 서른 명이 조용히 앉아 있다.', lose: '문지기가 웃지 않는다. 문이 닫히고, 안쪽에서 빗장이 걸린다.' },
      { stat: 'AGI', text: '{p}의 경매장에서 불이 꺼진 사이 진짜 상자를 바꿔 든다.', win: '불이 꺼진 시간은 셋을 셀 만큼이다. 다시 켜졌을 때 단상 위의 상자는 그대로 있다. 그대로 있는 것처럼 보인다.', lose: '불이 너무 빨리 켜진다. 서른 개의 가면이 당신을 본다.' }] },
  { id: 'debt', title: '값을 치르지 않은 손님', ask: '책을 받고 값을 치르지 않은 분이 {p}에 숨어 계십니다. 앞서 보낸 두 사람은 돌아오지 않았습니다. 책은 읽지 않으셨더군요. 상자째 가져오십시오.',
    steps: [{ stat: 'SNS', text: '{p}에서 숨어 있는 손님의 방을 찾는다.', win: '불 꺼진 창이 열둘, 그중 하나만 안쪽에서 종이를 발랐다. 문 앞에 우유가 세 병 쌓여 있다.', lose: '아무도 그런 사람을 모른다고 한다. 모두 같은 말을, 같은 빠르기로 한다.' },
      { stat: 'INF', text: '{p}의 손님에게 상자를 내놓게 한다.', win: '문 너머에서 오래 우는 소리가 난다. 이윽고 상자가 문틈으로 밀려 나온다. “무서워서 펴 보지도 못했어요.” 당신은 그 사람의 이름을 시장에 말하지 않기로 한다.', lose: '문 너머에서 무언가 넘어진다. 책장이 한꺼번에 넘어가는 소리, 그리고 열기가 문을 밀어낸다.' }] },
  { id: 'inside', title: '금 안쪽에 떨어진 것', ask: '{p}에서 우리 사람이 상자를 놓쳤습니다. 저쪽 공기가 닿는 자리입니다. 오래 있으면 안 됩니다. 돌아오는 분에게만 값을 치릅니다.',
    steps: [{ stat: 'ARC', text: '{p}에서 저쪽 공기가 가장 짙은 자리를 찾는다.', win: '입김이 거꾸로 돌아온다. 돌멩이가 바닥에서 한 뼘 떠 있다. 그 한가운데에 상자의 모서리가 보인다.', lose: '방향이 자꾸 바뀐다. 걸어 들어간 발자국이 나온 발자국과 겹쳐 있다.' },
      { stat: 'VIT', text: '{p}에서 숨을 참고 들어가 상자를 들고 나온다.', win: '열을 센다. 스물을 센다. 손끝의 감각이 사라질 때 상자가 잡힌다. 밖으로 나와 첫 숨을 쉰다. 상자는 얼음처럼 차갑다.', lose: '서른을 세기 전에 무릎이 꺾인다. 누군가 당신의 발목을 잡고 끌어낸다. 돌아보면 아무도 없다.' }] }
];
const errandById = id => ERRANDS.find(e => e.id === id);
const put = (text, name) => text.replaceAll('{p}', name);

const GRADES = ['low', 'mid', 'high'];
/** A book of this grade that nobody holds yet: { kind: 'art' | 'spell', id }. */
function drawBook(state, level, number) {
  const has = id => state.skills.some(s => s.spell === id) || state.story.magic?.books.some(b => b.id === id);
  const spells = SPELLS.filter(s => s.grade === level && !has(s.id));
  const arts = HEART_ARTS.filter(a => a.grade === GRADES[level] && !isTaken(state, a.id));
  const isSpell = spells.length && number(1) < 0.4;
  const list = isSpell ? spells : arts;
  const one = list[Math.floor(number(2) * list.length)];
  return one ? { kind: isSpell ? 'spell' : 'art', id: one.id } : null;
}
export const bookName = book => (book.kind === 'spell' ? spellById(book.id) : artById(book.id))?.name || '';

export const errandNow = state => tradeOf(state).errand || null;
export const errandDaysLeft = state => Math.max(0, errandNow(state).until - dayOf(state.story.open));
/** What the back room asks in these days: { id, title, ask, spot, place, pay, cargo, level }, or null. One at a time, `spots` are those of this city. */
export function errandOffer(state, spot, spots) {
  const stall = state.story?.open && !isBusy(state.story.open) && isStall(spot) ? stallOf(state, spot) : null;
  const { errand, asked, askedDay, errands = 0 } = tradeOf(state);
  if (!stall || stall.closed || errand || asked === stall.key) return null;
  const { open } = state.story;
  if (askedDay && dayOf(open) - askedDay < ERRAND.EVERY) return null;
  const key = [...spot.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  const number = n => seeded(open.seed, 760000 + key * 7 + periodOf(open) * 101 + n);
  if (number(20) >= ERRAND.CHANCE) return null; // The market asks strangers only when nobody else is left
  const places = spots.filter(s => !s.safe && !s.isNest && s.id !== spot.id && s.faction !== 'market');
  const most = Math.max(...places.map(s => s.danger || 0));
  const near = places.filter(s => (s.danger || 0) >= Math.min(2, most));
  if (!near.length) return null;
  const place = near[Math.floor(number(4) * near.length)];
  const kinds = ERRANDS.filter(e => (e.id === 'inside' ? place.gate : e.id !== 'courier' || !place.faction)); // Nothing wild sleeps in a house that belongs to somebody
  const kind = kinds[Math.floor(number(0) * kinds.length)];
  const level = errands >= ERRAND.DEEPER_FROM ? 1 : 0;
  const pay = drawBook(state, level, number);
  const cargo = drawBook(state, level + 1, n => number(n + 10));
  return pay && cargo && { id: kind.id, title: kind.title, ask: put(kind.ask, place.name), spot: place.id, place: place.name, pay, cargo, level };
}

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
export const takeErrand = offer => ({ ...plain, act: { type: 'errand', how: 'take' }, text: `‘${offer.title}’, 붉은 시장의 부탁을 맡는다.` });
/** What can be done about the errand here: a step, handing the box over, or keeping it. */
export function errandChoices(state, spot) {
  const errand = errandNow(state);
  if (!errand || isBusy(state.story.open)) return [];
  const days = `${errandDaysLeft(state)}일 남음`;
  if (errand.box) return [
    ...(isStall(spot) ? [{ ...plain, act: { type: 'errand', how: 'bring' }, text: '뒷방의 저울 위에 상자를 올려놓는다.', note: `시장의 부탁 · 보수 ‘${bookName(errand.pay)}’` }] : []),
    { ...plain, path: 'demon', act: { type: 'errand', how: 'keep' }, text: '시장의 상자를 열어 안에 든 책을 가진다.', note: `배신 · 붉은 시장의 평판 ${ERRAND.KEPT}` }
  ];
  if (spot.id !== errand.spot) return [];
  const step = errandById(errand.id).steps[errand.step];
  return [{ ...plain, act: { type: 'errand', how: 'step' }, roll: true, path: 'human', stat: step.stat, dc: ERRAND.DC[errand.step] + errand.level, text: put(step.text, errand.place), note: `시장의 부탁 · ${days}` }];
}

/** The author's version of a step, and what it does. Everything is checked again. */
export function judgeErrand(state, act, success, spot, spots, level = 'dark') {
  if (act.how === 'take') {
    const offer = errandOffer(state, spot, spots);
    if (!offer) return { tell: '점원이 고개를 젓는다. 그 일은 이미 다른 사람이 맡았다.', fx: {} };
    return { tell: `점원이 저울의 추를 하나 내려놓는다. “${offer.ask}” 그리고 책 한 권을 보여 주고 도로 덮는다. “이것이 보수입니다. ${ERRAND.DAYS}일 안에요.”`, fx: { errand: { take: offer } } };
  }
  const choice = errandChoices(state, spot).find(c => c.act.how === act.how);
  const errand = errandNow(state);
  if (!choice) return { tell: '지금 여기서 할 수 있는 일이 아니다.', fx: {} };
  const gets = book => (book.kind === 'spell' ? { magic: { got: book.id } } : { deal: { how: 'gift', art: book.id, success: true } });
  if (act.how === 'bring') return { tell: '저울이 한참 흔들리다 멈춘다. 점원은 상자를 열어 보지 않는다. “열지 않으셨군요.” 그것이 칭찬인 것 같다. 약속한 책이 당신 쪽으로 밀려온다.', fx: { rep: { market: ERRAND.REP }, errand: { done: true }, ...gets(errand.pay) } };
  if (act.how === 'keep') return { tell: `당신은 상자의 끈을 끊는다. 안에는 ‘${bookName(errand.cargo)}’, 약속된 보수보다 훨씬 깊은 책이 들어 있다. 어딘가에서 저울 하나가 기우는 소리가 난다. 시장은 빚을 잊지 않는다.`, fx: { rep: { market: ERRAND.KEPT }, errand: { kept: true }, word: HUNT.WORD.keep, ...gets(errand.cargo) } };
  const step = errandById(errand.id).steps[errand.step];
  const told = darkResult({ event: { type: 'errand', title: '' }, way: { text: choice.text }, success, first: success ? step.win : step.lose, level });
  if (!success) {
    const isOver = errand.fails + 1 >= ERRAND.FAILS;
    return { tell: `${told}${isOver ? '\n\n더는 다가갈 수 없다. 누군가 먼저 상자를 들고 떠났다는 말이 들린다. 이 일은 끝났다.' : ''}`, fx: { heat: errand.step, errand: isOver ? { over: true } : { failed: true }, ...(isOver ? { rep: { market: ERRAND.LATE } } : {}) } };
  }
  return errand.step ? { tell: told, fx: { errand: { box: true }, word: HUNT.WORD.box } } : { tell: told, fx: { errand: { step: 1 } } };
}

// ----- After the turn -----

/** Word that spreads, the one who follows, and how far an errand is. Runs after settleTrade. Changes `after`; returns { deltas, text }. */
export function settleHunt(before, after, { verdict }) {
  const deltas = [];
  const texts = [];
  if (verdict?.kind !== 'open' || !after.story?.open) return { deltas, text: '' };
  const { open } = after.story;
  const { act, fx, success } = verdict;
  const trade = after.story.trade = structuredClone(tradeOf(after));
  const bad = label => deltas.push({ label, kind: 'neg' });
  const market = by => { const f = after.factions?.find(x => x.id === 'market'); if (f) { f.rep = Math.max(-100, f.rep + by); bad(`붉은 시장의 평판 ${by}`); } };

  const step = fx.errand;
  if (step?.take) {
    const { id, title, spot, place, pay, cargo, level } = step.take;
    trade.errand = { id, title, spot, place, pay, cargo, level, step: 0, fails: 0, box: false, until: dayOf(open) + ERRAND.DAYS };
    trade.asked = stallOf(before, { id: before.story.open.spot, faction: 'market' })?.key;
    trade.askedDay = dayOf(open);
    deltas.push({ label: `시장의 부탁을 맡음 · ${ERRAND.DAYS}일 안에`, kind: 'div' });
  } else if (step && trade.errand) {
    if (step.step) { trade.errand.step = 1; deltas.push({ label: '시장의 부탁 1/3', kind: 'pos' }); }
    if (step.failed) trade.errand.fails += 1;
    if (step.box) { trade.errand.box = true; deltas.push({ label: '상자를 손에 넣음 · 붉은 시장으로 가져가기', kind: 'pos' }); }
    if (step.done) { trade.errands = (trade.errands || 0) + 1; deltas.push({ label: '시장의 부탁을 끝냄', kind: 'pos' }); }
    if (step.kept) bad('시장의 상자를 가로챔');
    if (step.over) bad('시장의 부탁을 그르침');
    if (step.done || step.kept || step.over) delete trade.errand;
  }
  if (fx.lose?.box && trade.errand) { delete trade.errand; bad(fx.lose.given ? '시장의 상자를 내줌' : '시장의 상자를 빼앗김'); market(ERRAND.LATE); }
  if (trade.errand && dayOf(open) > trade.errand.until) {
    delete trade.errand;
    bad('시장의 부탁, 날짜를 넘김');
    market(ERRAND.LATE);
  }
  if (fx.lump !== undefined) { trade.lumps = { ...trade.lumps, [fx.lump]: (trade.lumps?.[fx.lump] || 0) + 1 }; deltas.push({ label: `${LUMPS[fx.lump].name}를 얻음`, kind: 'pos' }); }

  // Word
  const was = trade.word || 0;
  const { WORD } = HUNT;
  const { how } = fx.deal || {};
  const gained = (after.story.hearts?.known.length || 0) + (after.story.magic?.books.length || 0) > (before.story.hearts?.known?.length || 0) + (before.story.magic?.books.length || 0);
  const spread = (how === 'buy' || (fx.magic?.got && act.how === 'buy') ? WORD.buy : 0) + (how === 'sell' ? WORD.sell : 0) + (how === 'steal' && success ? WORD.steal : 0) + (gained && fx.eventEnd ? WORD.found : 0);
  const faded = Math.max(0, dayOf(open) - dayOf(before.story.open)) * HUNT.DAY;
  trade.word = Math.max(0, Math.min(HUNT.MOST, Math.max(0, was - faded) + spread + (fx.word || 0)));
  if (trade.word > was) bad(`비급을 가졌다는 소문 ${trade.word}/${HUNT.MOST}`);
  else if (fx.word < 0 && trade.word < was) deltas.push({ label: `비급을 가졌다는 소문 ${trade.word}/${HUNT.MOST}`, kind: 'pos' });
  if (!trade.word) delete trade.word;
  if (fx.eventEnd === 'hunter') delete trade.sign; // The next one has to be seen first, too
  if ((trade.word || 0) < HUNT.FROM) {
    if (trade.sign) { delete trade.sign; deltas.push({ label: '뒤를 밟던 사람이 보이지 않는다', kind: 'pos' }); }
  } else if (!trade.sign && !open.event && !(fx.eventEnd === 'hunter')) {
    const holds = kind => (kind === 'art' ? after.story.hearts?.known.length : (after.story.magic?.books.length || after.skills.some(s => s.spell)));
    const list = HUNTERS.filter(h => !h.wants || holds(h.wants));
    const hunter = list[Math.floor(seeded(open.seed, 750000 + before.turn) * list.length)];
    trade.sign = { by: hunter.id, hours: open.hours };
    texts.push(`── 뒤를 밟는 사람 ──\n\n${hunter.sign}`);
    bad('비급을 노리는 사람이 뒤를 밟는다');
  }
  return { deltas, text: texts.join('\n\n') };
}

/** A day has gone by on the clock of the real world: people forget a little. */
export function fadeWord(state) { const trade = state.story.trade; if (trade?.word) trade.word = Math.max(0, trade.word - HUNT.DAY); }

/** For the screen: { word, most, follows, errand }. `errand` in the shape of the other favours of the notebook. */
export function huntStatus(state) {
  const errand = errandNow(state);
  return {
    word: wordOf(state), most: HUNT.MOST, follows: Boolean(tradeOf(state).sign),
    errand: errand && { id: `market-${errand.id}`, title: errand.title, step: errand.box ? '상자를 붉은 시장의 뒷방으로 가져간다' : put(errandById(errand.id).steps[errand.step].text, errand.place), at: `${errand.box ? '붉은 시장' : errand.place} · ${errandDaysLeft(state)}일 남음`, done: errand.box ? 2 : errand.step, of: 3 }
  };
}

/** Tells the AI of the one who follows and of the errand, so that neither is settled by it. */
export function huntDirective(state) {
  if (!state.story?.open || !knowsTrade(state)) return '';
  const { sign } = tradeOf(state);
  const errand = errandNow(state);
  return [
    sign ? `비급을 가졌다는 소문이 돌아 ‘${hunterNow(state).name}’(${hunterNow(state).role})이 뒤를 밟고 있다. 멀리서 스치는 정도로만 비치고, 덤비거나 붙잡히는 장면은 쓰지 마라. 시스템이 따로 보여 준다.` : '',
    errand ? `주인공은 붉은 시장의 부탁 ‘${errand.title}’을 맡았다. ${errand.box ? '상자를 가지고 있고 아직 열지 않았다. 상자에 무엇이 들었는지 쓰지 마라.' : '상자는 아직 찾지 못했다.'}` : ''
  ].filter(Boolean).join(' ');
}
