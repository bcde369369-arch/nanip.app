// Magic: spells out of books. The first one opens 마력, and using it, or gathering it where the other side leaks through, makes it grow.
// The rules decide every number here. The words are the author's.
import { SPELLS, SPELL_GRADES, spellById } from './spells.js?v=1.0.0';
import { knowsTrade, payText, priceNear, weighPay } from './bookTrade.js?v=1.1.0';
import { isStall, object, periodOf, stallOf } from './engraving.js?v=1.3.0';
import { amountOf, changePower, hasPowers, isOpened, openPower, powerOf, widenPower } from './powers.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.6.0';

export { SPELLS, SPELL_GRADES, spellById };

const START_HOUR = 22; // as in openWorld.js
export const MAGIC_RULES = { HOURS: 4, GATHER: 5, GREAT: 8, POOR: 2, FILL: 20, EVERY: 3, CAST: 2, MOST: 300, NOTED: 3, TRIED: 2, GATHER_DC: 10, TRUST: 60, WISE: 14, ON_SALE: 2, HURT: 5 };

const isOpen = state => Boolean(state.story?.open) && hasPowers(state);
const magicOf = state => state.story.magic || { books: [], taught: [], casts: 0, looks: 0 };
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
const manaOf = state => amountOf(state, 'mana');
export const knownSpells = state => (state.skills || []).filter(s => s.spell);
const hasIt = (state, id) => knownSpells(state).some(s => s.spell === id) || magicOf(state).books.some(b => b.id === id);

/** A spell as an ability that can be used. */
export function spellSkill(spell) {
  const grade = SPELL_GRADES[spell.grade];
  return {
    id: `spell-${spell.id}`, spell: spell.id, name: spell.name, kind: 'magic', kindName: '마법', power: 'mana', level: 1, uses: 0,
    stat: spell.stat, tag: spell.tag, dc: 13, bonus: grade.bonus, mpCost: grade.mp, path: spell.path, desc: `${spell.does}.`,
    win: `입술 끝에서 낱말이 맺힌다. ${spell.does}. 막혀 있던 길이 열린다.`, lose: '낱말이 혀끝에서 흩어진다. 손끝에 모였던 빛이 힘없이 꺼진다.'
  };
}

// ----- What can be done: every one is an act ready to be weighed, or { blocked } -----

const plain = { tag: 'open', path: null, foe: null, duel: null };

/** Reading a book that was found. The one easiest to read when no id is given. */
export function readChoice(state, id = null) {
  if (!isOpen(state)) return { blocked: '지금은 할 수 없다.' };
  const { open } = state.story;
  const { books, read } = magicOf(state);
  const book = id ? books.find(b => b.id === id) : [...books].sort((a, b) => spellById(a.id).grade - spellById(b.id).grade)[0];
  if (!book) return { blocked: '읽을 마법서가 없다.' };
  const spell = spellById(book.id);
  const grade = SPELL_GRADES[spell.grade];
  if (isBusy(open)) return { blocked: '눈앞의 일이 먼저다.' };
  if (manaOf(state).max < grade.need) return { blocked: `글자가 자꾸 흩어진다. 최대 마력이 ${grade.need}은 되어야 읽힌다.` };
  if (read === dayOf(open)) return { blocked: '오늘은 눈이 흐려져 더 읽을 수 없다. 내일 다시 펼칠 수 있다.' };
  return {
    ...plain, act: { type: 'spell', how: 'read', id: spell.id }, roll: true, stat: 'ARC', dc: grade.dc - (book.noted ? MAGIC_RULES.NOTED : 0) - Math.min(MAGIC_RULES.TRIED * 2, (book.tried || 0) * MAGIC_RULES.TRIED),
    text: `마법서를 펼쳐 ‘${spell.name}’${object(spell.name).slice(spell.name.length)} 소리 내어 읽는다.`, note: `마법 배우기 · ${MAGIC_RULES.HOURS}시간`
  };
}

/** Gathering what leaks through a gate. */
export function gatherChoice(state, spot) {
  if (!isOpen(state)) return { blocked: '지금은 할 수 없다.' };
  const { open } = state.story;
  if (!isOpened(state, 'mana')) return { blocked: '마력이 아직 열리지 않았다. 마법서를 먼저 읽어야 한다.' };
  if (isBusy(open)) return { blocked: '눈앞의 일이 먼저다.' };
  if (!spot?.gate) return { blocked: '게이트가 있는 곳에서만 모을 수 있다.' };
  if (manaOf(state).max >= MAGIC_RULES.MOST) return { blocked: '몸이 담을 수 있는 마력은 여기까지다.' };
  if (magicOf(state).gathered === dayOf(open)) return { blocked: '오늘은 이미 마력을 모았다. 내일 다시 모을 수 있다.' };
  return { ...plain, act: { type: 'spell', how: 'gather' }, roll: true, stat: 'ARC', dc: MAGIC_RULES.GATHER_DC + Math.floor(manaOf(state).max / 60), text: '게이트 앞에 앉아 새어 나오는 마력을 모은다.', note: `마력 키우기 · ${MAGIC_RULES.HOURS}시간` };
}

/** The books on sale at a stall of the red market: [{ spell, price }], or null when there is none here. */
export function booksOnSale(state, spot) {
  if (!isOpen(state) || !isStall(spot) || isBusy(state.story.open)) return null;
  const stall = stallOf(state, spot);
  if (!stall || stall.closed) return null;
  const { open } = state.story;
  const key = [...spot.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  const number = n => seeded(open.seed, 700000 + key * 10 + periodOf(open) * 131 + n);
  const forSale = SPELLS.filter(s => s.grade < 3);
  const first = SPELLS[Math.floor(number(0) * 6)]; // There is always one for a beginner
  const list = [first, ...Array.from({ length: MAGIC_RULES.ON_SALE - 1 }, (_, i) => forSale[6 + Math.floor(number(i + 1) * (forSale.length - 6))])];
  return list.filter(s => !hasIt(state, s.id)).map(spell => ({ spell, price: priceNear(['low', 'mid', 'high'][spell.grade], number(20 + SPELLS.indexOf(spell))) }));
}

/** `give`: what is laid on the scale beside the money. */
export function buyChoice(state, spot, id, give = []) {
  const item = booksOnSale(state, spot)?.find(b => b.spell.id === id);
  if (!item) return { blocked: '여기서는 살 수 없다.' };
  const pay = weighPay(state, item.price, give);
  if (!pay) return { blocked: '저울에 올린 것이 없다.' };
  if (pay.short) return { blocked: '값이 모자란다.' };
  return { ...plain, path: pay.things.some(t => t.kind === 'soul') ? 'demon' : null, act: { type: 'spell', how: 'buy', id, give }, roll: false, text: `마법서 ‘${item.spell.name}’ 값을 치른다. 저울 위에는 ${payText(pay)}.`, gold: pay.gold };
}

/** Any of the three from its act. */
export function magicChoice(state, act, spot) {
  return act.how === 'gather' ? gatherChoice(state, spot) : act.how === 'buy' ? buyChoice(state, spot, act.id, act.give) : readChoice(state, act.id);
}

// ----- What comes of it -----

const isWon = roll => Boolean(roll) && roll.outcome.includes('success');

/** The author's version of what happened, and what it does to the open world. Everything is checked again. */
export function judgeMagic(state, act, roll, spot) {
  const choice = magicChoice(state, act, spot);
  if (choice.blocked) return { tell: choice.blocked, fx: { hours: 1 } };
  const spell = spellById(choice.act.id);
  if (act.how === 'buy') return { tell: `뒷방 안쪽, 유리 상자 밑에서 상인이 책 한 권을 꺼낸다. “읽다가 불이 나도 물어 주지 않습니다.” 표지를 만지자 손끝이 따끔하다. ‘${spell.name}’.`, fx: { hours: 1, gold: -choice.gold, pay: choice.act.give, magic: { got: spell.id } } };
  const won = isWon(roll);
  if (act.how === 'gather') {
    const by = roll.outcome === 'crit_success' ? MAGIC_RULES.GREAT : won ? MAGIC_RULES.GATHER : MAGIC_RULES.POOR;
    return { tell: won ? '당신은 금 앞에 앉아 눈을 감는다. 저쪽의 공기가 이마에 닿는다. 밀어내지 않고 숨에 섞는다. 가슴 안쪽에 있던 작은 방의 벽이 한 뼘 물러난다.' : '저쪽의 공기를 숨에 섞어 본다. 차가운 것이 목에 걸려 기침이 난다. 그래도 조금은 안에 남았다.', fx: { magic: { gather: by } } };
  }
  return { tell: won ? `당신은 첫 줄을 소리 내어 읽는다. 처음 보는 글자인데 혀가 먼저 안다. 마지막 낱말이 입을 떠나자 종이가 빛나고, 책장이 한 장씩 빈다.` : '한 줄을 읽을 때마다 앞줄이 바뀐다. 코끝에서 붉은 것이 떨어져 종이를 적신다. 당신은 책을 덮는다. 오늘은 여기까지다.', fx: { magic: won ? { learnt: spell.id } : { failed: spell.id } } };
}

/** A book the player may come upon this turn: { id, noted, how } or null. */
function foundBook(before, after, { act, fx, success }, spot) {
  const { open, magic } = after.story;
  const number = n => seeded(open.seed, 720000 + before.turn * 10 + n);
  const { max } = manaOf(after);
  const draw = () => {
    const list = SPELLS.filter(s => !hasIt(after, s.id) && SPELL_GRADES[s.grade].need <= (max ? max + 30 : 0));
    return list.length ? list[Math.floor(number(1) * list.length)].id : null;
  };
  const wise = success && ['talk', 'join'].includes(act.type) && after.npcs.find(n => n.id === act.who && n.isAlive && !n.young && n.id !== 'sujeong' && n.trust >= MAGIC_RULES.TRUST && (n.stats?.ARC || 0) >= MAGIC_RULES.WISE && !magic.taught.includes(n.id));
  if (wise) {
    magic.taught.push(wise.id);
    return { id: draw(), noted: true, how: `서랍 깊은 곳에서 낡은 책 한 권이 나온다. ${wise.name}의 책이다. 여백마다 작은 글씨로 풀이가 적혀 있다. “저는 여기까지밖에 못 읽었습니다. 당신은 더 갈 수 있을 것 같군요.”` };
  }
  const searched = act.type === 'search' && success;
  const fought = success && ['creature', 'siege'].includes(fx.eventEnd) && !fx.left;
  if (!(searched && spot?.gate) && !fought) return null;
  magic.looks += 1;
  // Whoever has no magic yet comes by the first book soon
  const odds = max ? 0.08 : 0.25 + magic.looks * 0.1;
  if (number(0) >= odds) return null;
  return { id: draw(), how: fought ? '쓰러진 것이 재가 되어 흩어진 자리에 책 한 권이 남아 있다. 저쪽에서 넘어온 것이다. 표지의 글자가 스스로 자리를 바꾼다.' : '금 가까이, 타다 만 나무 밑에 책이 한 권 떨어져 있다. 불에 그을렸는데 종이는 차갑다. 저쪽의 책이다.' };
}

/** What a turn does with magic. Changes `after`; returns { deltas, text }. */
export function settleMagic(before, after, { verdict, skill = null, spot }) {
  const deltas = [];
  const texts = [];
  if (verdict?.kind !== 'open' || !isOpen(after)) return { deltas, text: '' };
  const { open } = after.story;
  const magic = after.story.magic = structuredClone(magicOf(after));
  const { got, learnt, failed, gather } = verdict.fx.magic || {};
  const take = (id, noted = false) => {
    magic.books.push({ id, ...(noted ? { noted } : {}) });
    const { name, grade } = spellById(id);
    deltas.push({ label: `마법서를 얻음: ${name} (${SPELL_GRADES[grade].name})`, kind: 'pos' });
  };
  const grow = by => {
    const more = Math.min(by, MAGIC_RULES.MOST - manaOf(after).max);
    if (more > 0) { widenPower(after, 'mana', more); deltas.push({ label: `최대 마력 +${more}`, kind: 'pos' }); }
  };
  if (got) take(got);
  if (failed) {
    magic.read = dayOf(before.story.open);
    magic.books = magic.books.map(b => (b.id === failed ? { ...b, tried: (b.tried || 0) + 1 } : b)); // What was read once is easier the next time
    const was = after.hp;
    after.hp = Math.max(Math.min(was, 1), was - MAGIC_RULES.HURT);
    deltas.push({ label: `글자가 튕겨 나갔다. 다음에는 조금 쉬워진다${was > after.hp ? ` · 체력 -${was - after.hp}` : ''}`, kind: 'neg' });
  }
  if (learnt) {
    const spell = spellById(learnt);
    const isFirst = !knownSpells(after).length;
    magic.read = dayOf(before.story.open);
    magic.books = magic.books.filter(b => b.id !== learnt);
    after.skills.push(spellSkill(spell));
    const opened = openPower(after, 'mana');
    deltas.push({ label: `새 마법: ${spell.name}`, kind: 'pos' }, ...(opened ? [opened] : []));
    texts.push(`── 마법 ──\n\n‘${spell.name}’. ${spell.does}.\n\n${isFirst ? '손바닥을 편다. 낱말 하나를 말하자 그 위로 작은 빛이 떴다가 꺼진다. 어제까지 없던 방 하나가 가슴 안에 생겼다.' : '새 낱말이 먼저 있던 낱말 곁에 가서 앉는다. 둘은 서로를 아는 것 같다.'}`);
  }
  if (gather) {
    magic.gathered = dayOf(before.story.open);
    grow(gather);
    const filled = changePower(after, 'mana', MAGIC_RULES.FILL);
    if (filled) deltas.push({ label: `마력 +${filled}`, kind: 'pos' });
  }
  if (skill && powerOf(skill) === 'mana' && ++magic.casts % MAGIC_RULES.EVERY === 0) grow(MAGIC_RULES.CAST);
  const book = !verdict.fx.magic && foundBook(before, after, verdict, spot);
  if (book?.id) { take(book.id, book.noted); texts.push(`── 마법서 ──\n\n${book.how}\n\n‘${spellById(book.id).name}’, 표지에는 그렇게 적혀 있다.`); }
  return { deltas, text: texts.join('\n\n') };
}

/** For the panel: { mana, spells, books, gather, sale }, or null in a game without 마력. */
export function magicStatus(state, spot) {
  if (!isOpen(state)) return null;
  return {
    mana: { ...manaOf(state), most: MAGIC_RULES.MOST }, spells: knownSpells(state),
    books: magicOf(state).books.map(b => ({ spell: spellById(b.id), noted: Boolean(b.noted), choice: readChoice(state, b.id) })),
    gather: gatherChoice(state, spot), knows: knowsTrade(state), sale: booksOnSale(state, spot) || []
  };
}

/** Tells the AI which spells there are, so that it makes up none. */
export function magicDirective(state) {
  if (!isOpen(state)) return '';
  const spells = knownSpells(state);
  return `${spells.length ? `주인공이 배운 마법은 ${spells.map(s => `‘${s.name}’`).join(', ')}뿐이다.` : '주인공은 책에서 배운 마법이 아직 없다.'} 마법서를 얻거나 마법을 배우는 장면은 시스템이 따로 보여 준다. 미리 쓰거나 새 마법을 지어내지 마라.`;
}
