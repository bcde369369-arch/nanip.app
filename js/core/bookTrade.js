// The hidden trade: books of 심법 and magic are worth more than houses, and ordinary people do not know that there are any.
// Here: who may see the back room of the red market, what can be laid on its scale instead of money, and how word of it reaches the player.
import { BREATH_ART, HEART_ARTS } from './heartArts.js?v=1.7.0';
import { seeded } from './soulEngine.js?v=1.9.0';
import { SPELL_GRADES, spellById } from './spells.js?v=1.1.0';
import { moneyText } from './money.js?v=1.0.0';

/** In 만 원. Nobody sells the highest grades for money. `spread`: how far a price may be from the middle. */
export const BOOK_PRICES = { low: 20000, mid: 100000, high: 1000000, peak: 0, sole: 0 };
export const BOOK_SPREAD = { low: 0.5, mid: 0.2, high: 0.2 };
/**
 * How hard it is to come by any book, of 심법 or of magic. The first one: `FIRST` and `STEP` more with every place searched and every
 * creature beaten in vain, up to `MOST`. Every later one: `LATER`. Somebody who teaches has to trust the player almost wholly.
 */
export const RARE = { FIRST: 0.01, STEP: 0.003, MOST: 0.08, LATER: 0.01, TRUST: 90, TOLD: 0.3, TOLD_AGAIN: 0.1 };
export const findOdds = (tries, hasOne) => (hasOne ? RARE.LATER : Math.min(RARE.MOST, RARE.FIRST + tries * RARE.STEP));
/** What the market gives for a book, in money or on the scale, as a part of its price. */
export const BOOK_BACK = 0.3;
const PEAK_WORTH = 900000;
const GRADE_IDS = ['low', 'mid', 'high', 'peak'];
const worthOf = grade => (grade === 'peak' ? PEAK_WORTH : Math.round(BOOK_PRICES[grade] * BOOK_BACK));
export const priceNear = (grade, number) => Math.round(BOOK_PRICES[grade] * (1 + (number * 2 - 1) * BOOK_SPREAD[grade]) / 100) * 100;

/** What is left behind by what came through a gate, from the smallest. The market weighs it like money. */
export const LUMPS = [
  { name: '작은 응어리', worth: 1000 }, { name: '응어리', worth: 3000 }, { name: '큰 응어리', worth: 8000 }, { name: '검은 응어리', worth: 30000 }, { name: '왕의 응어리', worth: 120000 }
];
export const SERVANT_WORTH = { wisp: 1500, grudge: 5000, great: 40000, king: 200000, god: 1000000 };
export const TRADE = { REP: 15, TRUST: 40, KEEPER: 'dusik', LONG_WITHOUT: 18 };

const tradeOf = state => state.story?.trade || {};
const artById = id => (id === BREATH_ART.id ? BREATH_ART : HEART_ARTS.find(a => a.id === id));
/** How many arts are known that somebody would pay for or kill for. The lowest book of all is not among them. */
export const booksIn = hearts => (hearts?.known || []).filter(id => id !== BREATH_ART.id).length;

/** Whoever has held such a book, was told of the trade, or is trusted by the market. Everybody else walks past the back room. */
export function knowsTrade(state) {
  const { hearts, magic } = state.story || {};
  return Boolean(tradeOf(state).heard || booksIn(hearts) || magic?.books.length || state.skills?.some(s => s.spell)
    || (state.factions?.find(f => f.id === 'market')?.rep || 0) >= TRADE.REP);
}

/** All that can be laid on the scale: [{ key, kind, name, note, worth }]. Nothing that is in use or bound to the story. */
export function offersOf(state) {
  const { hearts, magic, souls } = state.story;
  const lumps = LUMPS.flatMap((l, i) => Array.from({ length: tradeOf(state).lumps?.[i] || 0 }, (_, n) => ({ key: `lump:${i}:${n}`, kind: 'lump', name: l.name, note: '게이트에서 나온 것의 몸속에 있던 것', worth: l.worth })));
  const carved = new Set((hearts?.gifts || []).map(g => g.to));
  const servants = (souls?.servants || []).filter(s => !s.foe && !carved.has(s.id)).map(s => ({ key: `soul:${s.id}`, kind: 'soul', name: s.name, note: '묶어 둔 종. 다시 돌아오지 않는다', worth: SERVANT_WORTH[s.size] || 0 }));
  const arts = (hearts?.known || []).filter(id => id !== hearts.main).map(artById).filter(a => a && a.grade !== 'sole' && !a.isKept).map(a => ({ key: `art:${a.id}`, kind: 'art', name: a.name, note: '익힌 심법. 올린 성도 사라진다', worth: worthOf(a.grade) }));
  const books = (magic?.books || []).map(b => spellById(b.id)).filter(Boolean).map(s => ({ key: `book:${s.id}`, kind: 'book', name: s.name, note: `읽지 않은 ${SPELL_GRADES[s.grade].name} 마법서`, worth: worthOf(GRADE_IDS[s.grade]) }));
  return [...lumps, ...servants, ...arts, ...books];
}

/**
 * Lays these on the scale and fills up with money. { gold, worth, short, things }, where `short` is what is still missing,
 * or null when something named is not there. The scale never gives change.
 */
export function weighPay(state, price, give = []) {
  const all = offersOf(state);
  const keys = [...new Set(Array.isArray(give) ? give : [])];
  const things = keys.map(key => all.find(o => o.key === key));
  if (things.some(t => !t)) return null;
  const worth = things.reduce((sum, t) => sum + t.worth, 0);
  const rest = Math.max(0, price - worth);
  const gold = Math.min(rest, state.gold);
  return { gold, worth, short: rest - gold, things };
}
const names = things => things.map(t => `‘${t.name}’`).join(', ');
/** '1억 원과 ‘큰 응어리’' */
export const payText = ({ gold, things }) => [gold || !things.length ? moneyText(gold) : '', things.length ? names(things) : ''].filter(Boolean).join('과 ');

/** Takes an art away for good with all that was reached in it. Changes the given hearts. */
export function loseArt(hearts, id) {
  hearts.known = hearts.known.filter(x => x !== id);
  for (const key of ['stages', 'memories']) if (hearts[key]) { hearts[key] = { ...hearts[key] }; delete hearts[key][id]; }
  if (['high', 'peak'].includes(artById(id).grade)) hearts.gone = [...(hearts.gone || []), id]; // There was only one
}

function takeThings(state, keys) {
  const { story } = state;
  for (const key of keys) {
    const [kind, id] = key.split(':');
    if (kind === 'lump') story.trade.lumps[id] -= 1;
    if (kind === 'art') loseArt(story.hearts, id);
    if (kind === 'book') story.magic.books = story.magic.books.filter(b => b.id !== id);
    if (kind === 'soul') {
      story.souls.servants = story.souls.servants.filter(s => s.id !== id);
      state.skills = state.skills.filter(s => s.servant !== id);
    }
  }
}

const RUMOURS = [
  '옆에서 듣던 사람이 웃는다. “무공서요? 그런 게 있으면 저도 한 권 주세요.” 다들 따라 웃는다.',
  '누군가 고개를 젓는다. “책을 읽고 불을 쏜다고요? 인터넷에 도는 가짜 영상이잖아요.”',
  '늙은 사람이 혀를 찬다. “그거 다 약장수들이 하던 소리야. 그런 책은 없어.”'
];
const NAMED = /(비급|무공서|심법서|마법서|마도서|무공 책|마법 책)/;

/** What a turn does with the trade. Runs after 심법 and magic have had their turn. Changes `after`; returns { deltas, text }. */
export function settleTrade(before, after, { verdict, text = '', spot }) {
  const deltas = [];
  const texts = [];
  if (verdict?.kind !== 'open' || !after.story?.open) return { deltas, text: '' };
  after.story.trade = structuredClone(tradeOf(after));
  const { trade, open } = after.story;
  const { act, fx, success } = verdict;
  if (fx.pay?.length) {
    const things = offersOf(before).filter(o => fx.pay.includes(o.key));
    takeThings(after, fx.pay);
    deltas.push({ label: `저울에 올려 넘김: ${names(things)}`, kind: 'neg' });
    if (things.some(t => t.kind === 'soul')) texts.push('저울에 올라간 종이 당신을 한 번 돌아본다. 부를 이름이 하나 줄었다.');
  }
  if (fx.lose?.keys.length) {
    takeThings(after, fx.lose.keys);
    deltas.push({ label: `${fx.lose.given ? '내줌' : '빼앗김'}: ${fx.lose.name}`, kind: 'neg' });
  }
  if (success && ['creature', 'siege'].includes(fx.eventEnd) && !fx.left) {
    const level = fx.eventEnd === 'siege' ? 3 : Math.min(4, Math.max(0, (before.story.open.event?.level || spot?.danger || 1) - 1));
    trade.lumps = { ...trade.lumps, [level]: (trade.lumps?.[level] || 0) + 1 };
    deltas.push({ label: `${LUMPS[level].name}를 얻음${knowsTrade(after) ? ` · 뒷방에서 ${moneyText(LUMPS[level].worth)}만큼` : ''}`, kind: 'pos' });
  }

  // How the player comes to know
  if (knowsTrade(before)) return { deltas, text: texts.join('\n\n') };
  const say = words => texts.push(`── 비급 ──\n\n${words}`);
  if (knowsTrade(after)) {
    say('손에 든 것이 무엇인지 뒤늦게 안다. 이런 책 한 권에 집 몇 채가 오간다. 가진 사람은 말하지 않고, 말한 사람은 오래 살지 못한다. 거래하는 곳은 한 군데뿐이라고 했다. 붉은 시장, 천막 뒤의 방.');
    deltas.push({ label: '붉은 시장의 뒷방을 알게 됨', kind: 'div' });
    return { deltas, text: texts.join('\n\n') };
  }
  const who = success && ['talk', 'join'].includes(act.type) && after.npcs.find(n => n.id === act.who && n.isAlive && !n.young && n.id !== 'sujeong');
  if (who && (who.id === TRADE.KEEPER || who.trust >= TRADE.TRUST)) {
    trade.heard = who.id;
    say(`${who.name}의 목소리가 낮아진다. “무공도 마법도 책으로 전해집니다. 아무리 하찮은 것도 억이 넘어요. 세상은 그런 게 있는 줄도 모르고요.” 잠깐 말을 멈춘다. “붉은 시장에 가면 천막 뒤에 방이 하나 있습니다. 제가 말했다고는 하지 마세요.”`);
  } else if (before.turn >= TRADE.LONG_WITHOUT && success && !open.event) {
    trade.heard = 'whisper';
    say('밤늦게 두 사람이 등을 돌린 채 이야기한다. “게이트 앞에서 죽은 사람들 말이야. 다들 품에 손을 넣고 있었대. 끝까지 책 한 권을 안 놓은 거지. 붉은 시장 뒷방에 가져가면 몇 억이라던데.” 당신이 고개를 돌리자 둘은 입을 다문다.');
  } else if (NAMED.test(text) && ['talk', 'free', 'search'].includes(act.type)) {
    texts.push(RUMOURS[Math.floor(seeded(open.seed, 740000 + before.turn) * RUMOURS.length)]);
    return { deltas, text: texts.join('\n\n') };
  } else return { deltas, text: texts.join('\n\n') };
  deltas.push({ label: '붉은 시장의 뒷방을 알게 됨', kind: 'div' });
  return { deltas, text: texts.join('\n\n') };
}

/** Tells the AI what people know, so that nobody hands out or talks of such books. */
export function tradeDirective(state) {
  if (!state.story?.open) return '';
  return `심법서, 무공서, 마법서는 가장 하찮은 것도 1억 원이 넘고, 보통 사람은 그런 책이 있는 줄도 모른다. 모르는 사람은 꾸며낸 이야기로 여긴다. 누가 그런 책을 거저 주거나 길에서 파는 장면을 지어내지 마라. 목숨을 걸어도 몇 달에 한 권 만날까 말까 하다. ${knowsTrade(state) ? '주인공은 붉은 시장 천막 뒤의 방에서 몰래 거래된다는 것을 안다. 드러내 놓고 말하지 않는다.' : '주인공도 아직 그런 거래가 있는 줄 모른다. 뒷방 이야기를 꺼내지 마라.'}`;
}
