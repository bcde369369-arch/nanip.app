// Soul Binding: the bottle that wakes the hero's own ability, and the souls that may be bound as servants.
// How big a soul is decides how hard it is to hold. Everything is decided here and saved before it is shown.
import { applyXpAndLevel, getStatMod } from './gameBrain.js';
import { spinSymbols } from './fateReels.js?v=1.8.0';
import { makeAbility, priceText, seeded } from './soulEngine.js?v=1.9.0';
import { formCost, strengthOf } from './forms.js?v=1.39.0';
import { POWERS, amountOf, canPay, changePower, fitSkill, hasPowers, openPower, powerOf, soulPower, widenPower } from './powers.js?v=1.3.0';
import { bodyOf, creatureOf, creatureStatus, eaters, growCalled, hasBody, isBeast, isDown, levelOf, mend, resetLevel, showTurned } from './servantBody.js?v=1.9.0';
import { EAT, EAT_SIGNS } from './heartDepths.js?v=1.2.0';
import { heartsOf } from './heartRules.js?v=1.25.0';
import { countDrunk, DRUNK_MAX, freshness, GULPS, HUMAN, isDrinking, kindOf, REMAINS, SHARE, TIRES, WORTH } from './soulDrink.js?v=1.1.0';
import { GHOST, callNeeds, callPrice, drainOf, passHours, quietGain, sumOf } from './ghostPower.js?v=1.0.0';
import { heartDirectiveOf } from './demonGrowth.js?v=1.2.0';
import { guided } from './demonGuide.js?v=1.1.0';
import { DEMONS, OWN_WAY, demonArt, demonDirective, demonLook, demonNamed, demonSoul } from './demons.js?v=1.3.0';
import { WILD_SOULS } from './wildSouls.js?v=1.0.0';

export const AWAKE_MOST = 7; // The scripture has seven places, and holds no more servants than that
const REST_AT_MEETING = 20;
const NEAR = -3; // This close, and the soul only gets away
const SEIZED = -8; // This far off, and it reaches for the body

/** `dc` is what a binding has to beat, `mp` and `hp` what an attempt and a failure cost, `die` the rank of what it can do. */
export const SOUL_SIZES = {
  wisp: { name: '잔혼', dc: 5, mp: 5, hp: 4, absorb: 4, release: 2, die: 5 },
  grudge: { name: '원혼', dc: 9, mp: 8, hp: 7, absorb: 7, release: 3, die: 12 },
  great: { name: '거혼', dc: 14, mp: 12, hp: 12, absorb: 0, release: 4, die: 17, big: true },
  king: { name: '왕혼', dc: 18, mp: 16, hp: 16, absorb: 0, release: 5, die: 19, big: true },
  god: { name: '신혼', dc: 23, mp: 20, hp: 20, absorb: 0, release: 6, die: 20, big: true }
};
const SIZE_IDS = Object.keys(SOUL_SIZES);
/** Out of 100, how often each size comes near: before the 4th scene, before the 7th, later, and to somebody looking around. */
const COMING = { early: [55, 45, 0, 0, 0], middle: [15, 40, 35, 9, 1], late: [5, 25, 40, 24, 6], last: [0, 0, 55, 35, 10], stray: [70, 27, 3, 0, 0] };
const STRAY_CHANCE = 0.4;

// ----- The bottle -----

export const DRINKS = {
  sip: { label: '한 모금만 마신다', hint: '안정적인 이능력 · 쓸 때 대가가 절반', told: '당신은 한 모금만 삼켰다. 차가운 것이 목을 지나 가슴에서 멈춘다. 불이 가라앉고, 그 자리에서 무언가 천천히 눈을 뜬다.' },
  all: { label: '모두 마신다', hint: '강한 이능력 보정 +2 · 쓸 때 대가가 두 배', told: '당신은 병을 거꾸로 들고 끝까지 비웠다. 물은 배 속에서 다시 불이 되었다. 뼈가 비명을 지른다. 그 비명 속에서 무언가 벌떡 일어선다.' },
  endure: { label: '마시지 않고 버틴다', hint: '이능력 보정 -1 · 최대 귀력 +15, 영혼을 묶기 쉬워짐', told: '당신은 병을 내려놓고 이를 악물었다. 불이 온몸을 지나간다. 다 지나가고 나니 길이 나 있다. 물이 아니라 당신이 낸 길이다. 그 끝에서 무언가 고개를 든다.' }
};

/** How the soul in the bottle is called; it takes the place of drinking since adventure.v 5. The numbers are the same. */
export const CALLS = {
  sip: { label: '이름을 묻는다', hint: '힘을 쓸 때 대가가 절반 · 사연을 들려준다', told: '당신은 이름을 묻는다. 병 속이 조용해진다. 아주 오래 아무도 묻지 않은 것을 물은 모양이다. 마개가 저 혼자 돌아간다.' },
  all: { label: '내 앞에 서라고 명령한다', hint: '힘 보정 +2 · 쓸 때 대가가 두 배', told: '“나와.” 목소리가 생각보다 낮게 나온다. 병에 금이 간다. 안에 있던 것이 금보다 먼저 나온다.' },
  endure: { label: '마개만 뽑고, 나올 때까지 기다린다', hint: '힘 보정 -1 · 최대 귀력 +15', told: '당신은 마개를 뽑고 기다린다. 불이 온몸을 도는데도 기다린다. 한참 뒤에 푸른 것이 병 입구에 걸터앉는다. 나갈 생각이 없던 얼굴로, 당신이 언제까지 참나 구경한다. 진 쪽은 그것이다.' }
};
/** How the hero's own power wakes, out in the world. */
export const WAKES = {
  sip: { ...DRINKS.sip, label: '조금씩 깨운다', told: '당신은 문을 조금만 연다. 차가운 것이 가슴에서 멈춘다. 그 자리에서 무언가 천천히 눈을 뜬다.' },
  all: { ...DRINKS.all, label: '한꺼번에 깨운다', told: '당신은 문을 걷어찬다. 뼈가 비명을 지른다. 그 비명 속에서 무언가 벌떡 일어선다.' },
  endure: { ...DRINKS.endure, label: '스스로 일어날 때까지 버틴다', told: '당신은 이를 악물고 버틴다. 불이 온몸을 지나간다. 다 지나가고 나니 길이 나 있다. 그 끝에서 무언가 고개를 든다.' }
};
export const LATE_LEVEL = 5; // From here on what sleeps in the hero may wake
const STIRS = '손등이 뜨겁다. 경전이 아니다. 경전은 차갑다.\n\n더 안쪽이다. 배꼽보다 깊고 뼈보다 안쪽인 곳에서, 누가 문을 두드린다. 안에서 두드린다.\n\n『어라.』 노인이 말한다. 『그건 내가 넣은 게 아닌데.』\n\n당신의 것이다. 사십삼 년 동안 거기 있었다.';

/** What the three symbols add to the ability. Two alike give it once, three alike twice. */
export const TRAITS = {
  angel: { name: '맑은 숨', text: n => `최대 체력 +${10 * n}`, apply: (state, gift, n) => { state.maxHp += 10 * n; state.hp += 10 * n; } },
  demon: { name: '날 선 힘', text: n => `이능력 보정 +${n}`, apply: (state, gift, n) => { gift.bonus += n; } },
  human: { name: '아끼는 손', text: n => `이능력을 쓸 때 드는 힘 -${3 * n}`, apply: (state, gift, n) => { gift.mpCost = Math.max(2, gift.mpCost - 3 * n); } },
  watcher: { name: '때를 아는 눈', text: n => `알맞은 때 보정 +${2 * n}`, apply: (state, gift, n) => { gift.momentMore = 2 * n; } }
};
const THANKS = 10; // 귀력 from a soul that is let go
const soulName = state => POWERS[soulPower(state)].name;
const SMALL_TRAIT = { name: '남은 물기', mp: 5 };

const priceWords = (name, price) => (Object.values(price).some(Boolean) ? `${name} (${priceText(price)})` : '대가 없음');
const NONE = { baseId: null };

/** The ability the seed gives. What is drunk changes its strength, never which one it is. */
export function giftOf(seed) {
  let n = 100;
  const number = () => seeded(seed, n++);
  return makeAbility(1 + Math.floor(number() * 20), number);
}

const NOT_FIRST = new Set(['이름표 없는 신발', '갱도의 막내']);
/** The soul in the bottle: { size, name, look, story, kind, skill }. The die decides how large it is and what it can do. */
export function firstSoul(seed) {
  let n = 300;
  const number = () => seeded(seed, n++);
  const die = 1 + Math.floor(number() * 20);
  const size = die >= 17 ? 'great' : die >= 8 ? 'grudge' : 'wisp';
  const list = WILD_SOULS[size].filter(s => !NOT_FIRST.has(s.name));
  const soul = list[Math.floor(number() * list.length)];
  return { size, ...soul, skill: makeAbility(die, number, soul.kind) };
}
/** The demon out of the bottle that was opened. The die says how much of its power is awake. */
export const firstDemon = (seed, id) => {
  let n = 300;
  const number = () => seeded(seed, n++);
  return demonSoul(id, 1 + Math.floor(number() * 20), die => makeAbility(die, number, DEMONS[id].kind));
};
/** What a servant is called among souls. */
export const rankOfServant = servant => (demonNamed(servant.name) ? '고대 악마' : SOUL_SIZES[servant.size].name);
const isFirstSoul = state => state.story?.adventure?.v >= 5 && !bookOf(state)?.now?.late;

const bookOf = state => (state.story?.souls?.v === 2 ? state.story.souls : null);

/** Changes the given state: a book with seven empty places, and the bottle still in the hand. */
export function openBook(state, seed, { withBottle = true } = {}) {
  state.story.souls = { v: 2, seed, met: 0, now: withBottle ? { bottle: true, offer: null, ...(state.story.adventure?.v >= 5 ? { first: true } : {}) } : null, seen: [], fled: [], servants: [], given: { bind: 0, absorb: 0, release: 0 } };
}

/** { bottle, offer } while the first ability is not taken, { soul, ... } while a soul is near, otherwise null. */
export const bindingStatus = state => bookOf(state)?.now || null;

/** Decides the first ability with its extra trait. Returns the same state when that is already done. */
export function drink(state, how, rng = Math.random) {
  const now = bindingStatus(state);
  const demon = isFirstSoul(state) ? state.story.adventure.first.demon : null; // Chosen before the game began: it is in its plan
  if (!now?.bottle || now.offer || (!demon && !DRINKS[how])) return state;
  const next = structuredClone(state);
  const soul = demon ? firstDemon(next.story.souls.seed, demon) : isFirstSoul(state) ? firstSoul(next.story.souls.seed) : null;
  const offer = soul ? { ...soul.skill, owner: soul.name } : { ...giftOf(next.story.souls.seed), owner: '윤대성' };
  const factor = { sip: 0.5, all: 2, endure: 1 }[how] || 1;
  const priceName = offer.priceText.split(' (')[0];
  offer.price = Object.fromEntries(Object.entries(offer.price).map(([key, amount]) => [key, Math.floor(amount * factor)]));
  offer.priceText = priceWords(priceName, offer.price);
  offer.bonus += { sip: 0, all: 2, endure: -1 }[how] || 0;
  if (how === 'endure' && !demon) widenPower(next, soulPower(next), 15);
  const spin = spinSymbols(next.story.paths, rng);
  const times = { triple: 2, pair: 1, mixed: 0 }[spin.kind];
  if (times) {
    TRAITS[spin.path].apply(next, offer, times);
    offer.trait = { ...spin, name: TRAITS[spin.path].name, text: TRAITS[spin.path].text(times) };
  } else {
    widenPower(next, soulPower(next), SMALL_TRAIT.mp);
    offer.trait = { ...spin, name: SMALL_TRAIT.name, text: `최대 ${soulName(next)} +${SMALL_TRAIT.mp}` };
  }
  if (soul) {
    offer.trait.text = offer.trait.text.replace('이능력을', '힘을').replace('이능력', '힘');
    if (offer.trait.name === SMALL_TRAIT.name) offer.trait.name = '남은 온기';
    const { skill, ...who } = soul;
    next.story.souls.now = { bottle: true, first: true, how: demon || how, soul: who, offer: fitSkill(next, offer, 'ghost') };
    return next;
  }
  next.story.souls.now = { bottle: true, how, offer: fitSkill(next, offer), ...(now.late ? { late: true } : {}) };
  return next;
}

/** Takes the ability from the bottle into the game. */
export function takeGift(state) {
  const now = bindingStatus(state);
  if (!now?.offer) return state;
  const next = structuredClone(state);
  const { offer, how } = now;
  if (now.first) return takeFirst(next, now);
  next.skills.push({
    id: 'gift', soul: true, gift: true, ...offer, level: 1, uses: 0,
    win: `몸 안의 힘이 대답한다. ${offer.desc} 막혀 있던 길이 열린다.`,
    lose: `몸 안의 힘이 한 박자 늦게 깨어난다. ${offer.name}, 그 힘은 반쯤 모습을 갖추다 흩어진다.`
  });
  next.story.souls.now = null;
  const isNew = openPower(next, powerOf(offer));
  if (isDrinking(next) && next.level === 1 && !next.xp) next.xp = 1; // The one it drank by itself, on the heap
  next.log.push(
    { type: 'narrator', turn: next.turn, text: `${(now.late ? WAKES : DRINKS)[how].told}\n\n✦ ${offer.rankName} ${offer.kindName} ‘${offer.name}’\n${offer.desc}${isDrinking(next) ? `\n\n눈 안쪽에 떠 있던 푸른 글자가 흔들린다. ‘깨어난 힘’ 옆의 물음표 셋이 하나씩 지워지고, 그 자리에 이름이 새겨진다.` : ''}` },
    { type: 'system', deltas: [{ label: `나의 이능력: ${offer.name}`, kind: 'div' }, { label: `${offer.trait.name} · ${offer.trait.text}`, kind: 'pos' }, ...(isNew ? [isNew] : [])] }
  );
  return next;
}

/** The soul from the bottle becomes the first of the seven. Changes and returns `next`. */
function takeFirst(next, { soul, offer, how }) {
  const book = next.story.souls;
  const { trait, ...skill } = offer;
  const servant = { id: 's0', name: soul.name, size: soul.size, loyal: false, story: soul.demon || how === 'sip' ? soul.story : '', awake: false, skill };
  book.now = null;
  book.servants.push(servant);
  book.seen.push(soul.name);
  book.reached = 1;
  wake(next, servant);
  if (isDrinking(next) && next.level === 1 && !next.xp) next.xp = 1;
  if (soul.demon) {
    const look = demonLook(soul.demon, 1);
    next.log.push(
      { type: 'narrator', turn: next.turn, text: DEMONS[soul.demon].comes },
      { type: 'picture', turn: next.turn, src: demonArt(soul.demon).now, name: soul.name, words: `Lv.1 · ${look.name}` },
      { type: 'narrator', turn: next.turn, text: `손등에서 글자가 풀려나와 사슬처럼 ${eul(soul.name)} 감는다. 당신이 시킨 것이 아니다. 당신이 할 줄 아는 일이다.\n\n등 뒤에서 딸깍, 소리가 세 번 난다. 남은 병 셋의 마개가 도로 잠기는 소리다. 돌아보니 병이 없다. 병이 놓였던 자리만 동그랗게 셋, 먼지가 없다.\n\n✦ 고대 악마 ${skill.kindName} ‘${skill.name}’ · ${skill.rankName}\n${skill.desc}\n\n눈 안쪽의 푸른 글자가 흔들린다. ‘묶은 종 0 / 7’의 0이 천천히 일어나 1이 된다.` },
      { type: 'system', deltas: [{ label: `첫 하인: ${soul.name}`, kind: 'div' }, { label: `${trait.name} · ${trait.text}`, kind: 'pos' }] }
    );
    return next;
  }
  next.log.push(
    { type: 'narrator', turn: next.turn, text: `${CALLS[how].told}\n\n${soul.look}${servant.story ? `\n\n${soul.story}` : ''}\n\n불이 처음으로 바깥으로 나간다. 손등에서 글자가 풀려나와 사슬처럼 ${eul(soul.name)} 감는다. 당신이 시킨 것이 아니다. 당신이 할 줄 아는 일이다.\n\n✦ ${SOUL_SIZES[soul.size].name} ${skill.kindName} ‘${skill.name}’\n${skill.desc}\n\n눈 안쪽의 푸른 글자가 흔들린다. ‘묶은 종 0 / 7’의 0이 천천히 일어나 1이 된다.` },
    { type: 'system', deltas: [{ label: `첫 하인: ${soul.name}`, kind: 'div' }, { label: `${trait.name} · ${trait.text}`, kind: 'pos' }] }
  );
  return next;
}
/** What sleeps in the hero stirs, above the ground and with nothing else at hand. Changes the given state; returns { deltas, text }. */
export function stirLate(state) {
  const { open, adventure } = state.story || {};
  const book = bookOf(state);
  if (!book || !(adventure?.v >= 5) || state.level < LATE_LEVEL || !open || open.piece !== null || open.event || open.finale || book.now || state.isEnding || state.skills.some(s => s.gift)) return { deltas: [], text: '' };
  book.now = { bottle: true, offer: null, late: true };
  const { demon } = adventure.first || {};
  const isNear = demon && book.servants.some(s => s.awake && demonNamed(s.name) === demon); // Without it nobody has anything to say
  const told = !demon ? STIRS : isNear ? guided(demon, 'stir', STIRS) : STIRS.split('\n\n').filter(p => !p.includes('노인')).join('\n\n');
  return { deltas: [{ label: '내 안의 힘이 깨어나려 한다', kind: 'div' }], text: `── 문 두드리는 소리 ──\n\n${told}` };
}

// ----- Meeting a soul -----

function pickSize(shares, number) {
  let at = number * 100;
  return SIZE_IDS[Math.max(0, shares.findIndex(share => (at -= share) < 0))];
}

function comeNear(state, shares) {
  const book = bookOf(state);
  book.met += 1;
  let n = book.met * 1000 + 50000;
  const number = () => seeded(book.seed, n++);
  const isBack = number() < 0.4 && book.fled.length > 0;
  let soul;
  if (isBack) soul = { ...book.fled.shift(), again: true };
  else {
    let size = pickSize(shares, number());
    const fresh = id => WILD_SOULS[id].filter(s => !book.seen.includes(s.name));
    if (!fresh(size).length) size = SIZE_IDS.find(id => fresh(id).length);
    if (!size) return null; // Everybody there is has been met
    const list = fresh(size);
    const picked = list[Math.floor(number() * list.length)];
    const taken = new Set([...state.skills, ...book.servants.map(s => s.skill || NONE)].map(s => s.baseId));
    let skill = makeAbility(SOUL_SIZES[size].die, number, picked.kind);
    for (let i = 0; i < 8 && taken.has(skill.baseId); i++) skill = makeAbility(SOUL_SIZES[size].die, number, picked.kind);
    soul = { id: `s${book.met}`, size, ...picked, skill: { ...skill, owner: picked.name } };
    book.seen.push(picked.name);
  }
  book.now = { soul, weak: null, heard: null, seized: false };
  changePower(state, soulPower(state), REST_AT_MEETING);
  return { label: `${SOUL_SIZES[soul.size].name}이 ${isBack ? '다시 ' : ''}다가온다`, kind: 'div' };
}

/** A scene in which a soul comes near. Changes the given state; returns a badge or null. */
export function meetInScene(state, scene) {
  const book = bookOf(state);
  if (!book || !scene.soul || book.now) return null;
  const at = state.story.scene;
  return comeNear(state, COMING[at < 4 ? 'early' : at < 7 ? 'middle' : scene.isLastBeforeEnd ? 'last' : 'late']);
}

/** Looking around may bring a small soul, as often as the player looks. Changes the given state; returns a badge or null. */
export function meetStray(state) {
  const book = bookOf(state);
  if (!book || book.now || seeded(book.seed, 90000 + state.turn) >= STRAY_CHANCE) return null;
  return comeNear(state, COMING.stray);
}

const HELP_AT_LAST = 2; // What the adversary's soul adds to the last choice when it walks along; one more if it follows gladly

/**
 * The soul the great adversary leaves behind once it is overcome. Force has already weakened it, kind words have already opened it.
 * Changes the given state; returns a badge or null.
 */
export function meetFoeSoul(state, { foeSoul }, path) {
  const book = bookOf(state);
  if (!book || !foeSoul || book.now) return null;
  const { npc, power, bound, ...soul } = foeSoul;
  book.met += 1;
  let n = book.met * 1000 + 50000;
  const skill = { ...makeAbility(SOUL_SIZES[soul.size].die, () => seeded(book.seed, n++), soul.kind), ...power, baseId: `foe-${npc}`, owner: soul.name };
  const known = (state.story.marks || []).some(m => m.npc === npc && m.by > 0);
  book.now = {
    soul: { id: `s${book.met}`, ...soul, foe: npc, known, skill },
    weak: path === 'demon' ? true : null, heard: path === 'human' || path === 'angel' ? true : null, seized: false
  };
  changePower(state, soulPower(state), REST_AT_MEETING);
  return { label: `${soul.name}, 그 혼이 남았다`, kind: 'div' };
}

const foeServant = state => bookOf(state)?.servants.find(s => s.foe) || null;

// ----- The souls of the fallen: what they are worth, and who grows by them -----

/** What is learned in one turn. With the scripture nothing but souls makes anybody grow. */
export const learnedNow = (state, xpGain) => (isDrinking(state) ? 0 : xpGain);
export const LEARNED = state => (isDrinking(state) ? '흡수한 혼' : 'XP');

/** Drinks what a soul is worth. A part of it reaches those who are called, twice as much the one that won it. Changes the given state; returns badges, and tells of it in `say`. */
function drinkIn(state, worth, words = '', say = () => {}) {
  const by = Math.max(1, Math.round(worth));
  const { last } = bookOf(state);
  const grown = growCalled(state, skill => by * (skill.id === last ? SHARE.used * (skill.demon ? OWN_WAY : 1) : skill.servant ? SHARE.called : 0)); // A beast is only there when it is called
  if (grown.text) say(grown.text);
  return [...grown.deltas, { label: `흡수한 혼 +${by}${words && ` · ${words}`}`, kind: 'pos' }, ...applyXpAndLevel(state, by).map(label => ({ label, kind: 'div' }))];
}

/** The soul of somebody who fell stands up and waits for an answer. Changes the given state; returns a badge. */
function standUp(state, { name, foe, size, human, worth, known = false, look: ownLook, story: ownStory, demon = null, lv = 0, heard = null }) {
  const book = bookOf(state);
  book.met += 1;
  let n = book.met * 1000 + 50000;
  const number = () => seeded(book.seed, n++);
  const words = REMAINS[human ? 'human' : 'beast'];
  const [anyLook, anyStory] = words[Math.floor(number() * words.length)];
  const look = ownLook || anyLook;
  const story = ownStory || anyStory;
  const kind = kindOf(foe);
  book.now = {
    soul: { id: `s${book.met}`, size, name, kind, look, story, known, fallen: true, worth, ...(human ? { human: true } : {}), ...(demon ? { demon: demon.demon, lv } : {}), skill: demon || { ...makeAbility(SOUL_SIZES[size].die, number, kind), owner: name } },
    weak: true, heard: heard || null, seized: false
  };
  changePower(state, soulPower(state), REST_AT_MEETING);
  return { label: `${iga(name)} 남았다`, kind: 'div' };
}

const LEFT_BEHIND = 0.3; // How often a common beast's soul stays, once every soul on the road has been met
const allMet = book => Object.values(WILD_SOULS).flat().every(s => book.seen.includes(s.name));
const nameLeft = (book, { name, human, size }) => (human || size === 'wisp' || size === 'grudge' ? `${name}의 혼` : `${name}의 그림자`);

/**
 * What the fallen leave: drunk at once, or a soul that stands up. Changes the given state; returns { deltas, text }.
 * `canStand` is false while something else is about to happen.
 */
export function takeFallen(state, fallen, canStand) {
  const book = bookOf(state);
  if (!isDrinking(state) || !fallen) return { deltas: [], text: '' };
  const name = fallen.exact ? fallen.name : nameLeft(book, fallen);
  const isMine = book.servants.some(s => s.name === name);
  const stays = fallen.ask || (fallen.beast && fallen.part === 1 && allMet(book) && seeded(book.seed, 95000 + state.turn) < LEFT_BEHIND);
  if (stays && canStand && !book.now && !isMine) return { deltas: [standUp(state, { ...fallen, name })], text: '' };
  const isWhole = fallen.part === 1 && !fallen.human; // A person is never drunk without being asked about
  const fresh = fallen.human ? 1 : freshness(book, fallen.name); // Sent off or drunk, the same kind feeds less each time, so that drinking always gives twice as much
  const part = isWhole ? 1 : Math.min(fallen.part, 0.5);
  const texts = [];
  const deltas = drinkIn(state, fallen.worth * part * fresh, isWhole ? (fresh <= TIRES.least ? `${fallen.name}, 이제 거의 배가 차지 않는다` : fallen.name) : fresh <= TIRES.least ? '그 자리에 남은 넋, 이제 거의 비어 있다' : '그 자리에 남은 넋', text => texts.push(text));
  if (!fallen.human) countDrunk(book, fallen.name);
  return { deltas, text: [isWhole && book.drunk[fallen.name] === 1 ? fallen.gulp || GULPS[Math.floor(seeded(book.seed, 96000 + state.turn) * GULPS.length)].replaceAll('{n}', fallen.name) : '', ...texts].filter(Boolean).join('\n\n') };
}

const worthOf = soul => Math.round((soul.worth || WORTH[soul.size]) * (soul.human ? HUMAN.more : 1));

/** Whether this character became a servant. */
export const isBoundFoe = (state, npcId) => foeServant(state)?.foe === npcId;

/** Who stands beside the hero at the last choice: { name, by }, or null. */
export function helpAtLast(state) {
  const servant = foeServant(state);
  return servant?.awake ? { name: servant.name, by: HELP_AT_LAST + (servant.loyal ? 1 : 0) } : null;
}

/** Whether every place in the scripture is taken. Games from before may hold more: nobody is taken from them. */
export const isFull = state => (bookOf(state)?.servants.length || 0) >= AWAKE_MOST;

const giftSkill = state => state.skills.find(s => s.gift);
const chanceOf = (bonus, dc) => Math.min(19, Math.max(1, 21 - dc + bonus)) / 20;
const stepOf = soul => SIZE_IDS.indexOf(soul.size) * 2;

/** Everything a binding is weighed by: { dc, bonus, chance, reasons: [{ label, by }], cost, loss }. */
export function weighBinding(state) {
  const { soul, weak, heard } = bindingStatus(state);
  const size = SOUL_SIZES[soul.size];
  const { now, max } = amountOf(state, soulPower(state));
  const name = soulName(state);
  const reasons = [
    { label: `${name}의 크기`, by: Math.max(0, Math.min(8, Math.floor((max - (hasPowers(state) ? 85 : 60)) / 10))) },
    { label: '힘이 빠짐', by: weak ? 3 : 0 },
    { label: '마음을 엶', by: heard ? 3 : 0 },
    { label: '알아낸 것', by: soul.known ? 2 : 0 },
    { label: '다시 만남', by: soul.again ? 1 : 0 },
    { label: `${name} 부족`, by: now < size.mp ? -4 : 0 }
  ].filter(r => r.by);
  const bonus = reasons.reduce((sum, r) => sum + r.by, 0);
  return { dc: size.dc, bonus, chance: chanceOf(bonus, size.dc), reasons, cost: size.mp, loss: size.hp };
}

function weighFight(state) {
  const { soul } = bindingStatus(state);
  const gift = giftSkill(state);
  const dc = 12 + stepOf(soul);
  const cost = gift && formCost(state, gift);
  if (gift && !isDown(state, gift) && canPay(state, gift, cost)) return { stat: gift.stat, dc, bonus: gift.bonus + gift.level - 1 + (gift.growth || 0) + strengthOf(state, gift), mp: cost, gift };
  return { stat: state.stats.PWR >= state.stats.AGI ? 'PWR' : 'AGI', dc, bonus: 0, mp: 0, gift: null };
}
const weighTalk = state => ({ stat: 'INF', dc: 10 + stepOf(bindingStatus(state).soul), bonus: 0, mp: 0 });
const weighEscape = state => ({ stat: 'INF', dc: 13, bonus: Math.floor(state.story.bond / 20), mp: 0 });
const chanceFor = (state, { stat, dc, bonus }) => chanceOf(getStatMod(state.stats[stat]) + bonus, dc);
const percent = p => `${Math.round(p * 100)}%`;

/** What can be done now: [{ id, label, hint }]. */
export function bindingActions(state) {
  const now = bindingStatus(state);
  if (!now?.soul) return [];
  const { soul, weak, heard, seized } = now;
  const name = soulName(state);
  const size = SOUL_SIZES[soul.size];
  if (seized) return [
    { id: 'callName', label: '수정이의 이름을 부르며 버틴다', hint: `성공 ${percent(chanceFor(state, weighEscape(state)))} · 실패하면 체력 -${size.hp}, 유대 -4` },
    { id: 'spill', label: `${name}을 모두 토해 낸다`, hint: `반드시 벗어남 · ${name}이 0이 됨` }
  ];
  const fight = weighFight(state);
  const bind = weighBinding(state);
  return [
    ...(weak === null ? [{ id: 'fight', label: fight.gift ? `${fight.gift.name}, 그 힘으로 기세를 꺾는다` : '맨몸으로 맞서 기세를 꺾는다', hint: `성공 ${percent(chanceFor(state, fight))} · 구속 +15%${fight.mp ? ` · ${POWERS[powerOf(fight.gift)].name} -${fight.mp}` : ''} · 실패하면 체력 -${Math.ceil(size.hp / 2)}` }] : []),
    ...(heard === null ? [{ id: 'talk', label: '무엇이 맺혔는지 묻는다', hint: `성공 ${percent(chanceFor(state, weighTalk(state)))} · 구속 +15%` }] : []),
    isFull(state) ? { id: 'bind', label: '묶는다 · 혼박금제', blocked: true, hint: '일곱 자리가 모두 찼다. 먼저 종 하나를 하늘로 돌려보내야 한다' }
      : { id: 'bind', label: '묶는다 · 혼박금제', hint: `성공 ${percent(bind.chance)} · ${name} -${bind.cost} · 실패하면 체력을 잃거나 몸을 빼앗길 수 있음` },
    ...(isDrinking(state) ? [drinkAction(soul, weak), ...feedActions(state, soul, weak)] : size.absorb ? [{ id: 'absorb', label: '들이켠다 · 혼흡귀납', hint: `${name}을 가득 채우고 최대 ${name} +${size.absorb}` }] : []),
    { id: 'release', label: '보내 준다', hint: `${isDrinking(state) ? `흡수한 혼 +${Math.round(worthOf(soul) / (soul.human ? HUMAN.more : 1) / 2)} · ` : ''}세계 안정 +${size.release}${hasPowers(state) ? ` · 귀력 +${THANKS}` : ''}` }
  ];
}

function drinkAction(soul, weak) {
  const more = moreRoom(soul);
  const action = { id: 'absorb', label: '들이켠다 · 혼흡귀납' };
  if (!SOUL_SIZES[soul.size].absorb && !weak) return { ...action, blocked: true, hint: '너무 크다. 먼저 기세를 꺾어야 들이켤 수 있다' };
  return { ...action, hint: `흡수한 혼 +${worthOf(soul)} · 최대 귀력 +${more} · 귀력 가득${soul.human ? ` · 사람의 혼이다: 잠식 +${HUMAN.eaten}, 유대 -${HUMAN.bond}` : ''}` };
}
/** The whole soul for one of those who are called: nothing of it is left for the hero. */
function feedActions(state, soul, weak) {
  if (!SOUL_SIZES[soul.size].absorb && !weak) return [];
  return eaters(state).map(e => ({ id: `feed:${e.id}`, label: `${e.name}에게 먹인다`, hint: `Lv.${levelOf(e.who)} · 먹은 혼 +${fedWorth(soul)} · 당신에게는 남지 않음${soul.human ? ` · 사람의 혼이다: 잠식 +${HUMAN.eaten / 2}, 유대 -${HUMAN.bond}` : ''}` }));
}
const fedWorth = soul => Math.round(worthOf(soul) * SHARE.fed);
const moreRoom = soul => (soul.human ? HUMAN.room : 0) || SOUL_SIZES[soul.size].absorb || DRUNK_MAX[soul.size];

function rollFor(state, { stat, dc, bonus }, statName, rng) {
  const mod = (stat ? getStatMod(state.stats[stat]) : 0) + bonus;
  const d20 = Math.floor(rng() * 20) + 1;
  const total = d20 + mod;
  const won = d20 === 20 || (d20 > 1 && total >= dc);
  return { statKey: stat || '힘', statName, mod, d20, total, dc, won, outcome: d20 === 20 ? 'crit_success' : d20 === 1 ? 'crit_fail' : won ? 'success' : 'fail' };
}

const hasFinal = word => (word.charCodeAt(word.length - 1) - 0xAC00) % 28 > 0;
const iga = word => word + (hasFinal(word) ? '이' : '가');
const eul = word => word + (hasFinal(word) ? '을' : '를');

/** Places a servant next to the hero, or lets it sleep in the book. Changes the given state. */
function wake(state, servant) {
  const hp = hasBody(state) ? bodyOf(state, servant).hp : 0;
  state.skills.push({
    id: `servant-${servant.id}`, soul: true, servant: servant.id, level: 1, uses: 0, ...fitSkill(state, { ...servant.skill }, 'ghost'),
    win: `${iga(servant.name)} 부름에 답한다. ${servant.skill.desc} 막혀 있던 길이 열린다.`,
    lose: `${iga(servant.name)} 부름에 늦게 답한다. ${servant.skill.name}, 그 힘은 반쯤 모습을 갖추다 흩어진다.`
  });
  servant.awake = true;
  if (hasBody(state)) { servant.hp = hp; delete servant.since; delete servant.fell; }
}

export const awakeServants = state => (bookOf(state)?.servants || []).filter(s => s.awake);

const RISEN = [
  '경전의 글자가 한 줄씩 일어나 사람의 모양을 짠다. {n} 제 손을 뒤집어 본다. 처음 보는 물건처럼 본다. 싸우는 법도, 지나온 싸움도 남아 있지 않다. 기억하는 것은 당신의 이름뿐이다.',
  '글자가 모여 몸이 되고 {n} 눈을 뜬다. 아무것도 기억하지 못한다. 그런데 당신이 한 걸음 옮기자, 말하지 않아도 당신의 왼쪽에 선다. 늘 서던 자리다.'
];

/** Lets a servant walk along or sleep. Returns the same state when that is not possible. */
export function setAwake(state, id, awake) {
  const servant = bookOf(state)?.servants.find(s => s.id === id);
  if (!servant || servant.awake === awake || bindingStatus(state) || (awake && (awakeServants(state).length >= AWAKE_MOST || !canCall(state, servant)))) return state;
  const next = structuredClone(state);
  const mine = next.story.souls.servants.find(s => s.id === id);
  if (awake) {
    const { fell } = mine;
    wake(next, mine);
    if (hasPowers(next)) {
      const by = changePower(next, 'ghost', -callPrice(mine));
      next.log.push({ type: 'system', deltas: [{ label: `귀력 ${by} · ${eul(mine.name)} 부름`, kind: 'neg' }] });
    }
    if (fell) next.log.push({ type: 'narrator', turn: next.turn, text: `── 다시 일어난 ${mine.name} ──\n\n${RISEN[mine.loyal ? 1 : 0].replaceAll('{n}', iga(mine.name))}` });
  }
  else sleep(next, mine);
  return next;
}

function sleep(state, servant) {
  const { win, lose, id: _, soul, servant: __, ...skill } = state.skills.find(s => s.servant === servant.id); // Keeps what it has learned
  servant.skill = skill;
  servant.awake = false;
  if (hasBody(state)) servant.since = state.story.open.hours; // From now on it mends
  state.skills = state.skills.filter(s => s.servant !== servant.id);
}

// ----- The time a servant can stay: 귀력 runs down with every hour somebody is out -----

export { drainOf };
export const canCall = (state, servant) => !servant.post && !(hasBody(state) && bodyOf(state, servant).wait) && (!hasPowers(state) || state.powers.ghost.now >= callNeeds(servant));

/** { perHour, hours, isLow } for those who are out now, or null in a game without 귀력. */
export function callingOf(state) {
  if (!hasPowers(state)) return null;
  const perHour = sumOf(awakeServants(state));
  const hours = perHour ? Math.floor(state.powers.ghost.now / perHour) : null;
  return { perHour, hours, isLow: hours !== null && hours <= GHOST.low };
}

/** What `hours` do to 귀력. In sleep and on a long road the servants wait in the book. Changes the given state; returns badges. */
export function settleCalling(state, { hours, isAway = false }) {
  const calling = callingOf(state);
  if (calling && isAway && hours > 0 && hasBody(state)) for (const servant of awakeServants(state)) mend(servant, hours);
  if (!calling || isAway) return [];
  if (!calling.perHour) {
    const got = hours > 0 ? changePower(state, 'ghost', quietGain(state.powers.ghost.max) * hours) : 0;
    return got ? [{ label: `귀력 +${got} · 종이 모두 쉬는 동안`, kind: 'pos' }] : [];
  }
  const { now } = state.powers.ghost;
  const { left, gone } = passHours(awakeServants(state), now, Math.max(0, hours), Number.isInteger(state.story?.open?.piece));
  const by = changePower(state, 'ghost', left - now);
  const deltas = by ? [{ label: `귀력 ${by} · 종을 불러 둔 ${hours}시간`, kind: 'neg' }] : [];
  for (const { servant } of gone) sleep(state, servant);
  if (gone.length) deltas.push({ label: `귀력이 ${left ? '모자라' : '다해'} ${gone.length > 1 ? `종 ${gone.length}명이` : iga(gone[0].servant.name)} 경전으로 돌아가 잠듦`, kind: 'neg' });
  const after = callingOf(state);
  if (after.isLow && (!calling.isLow || gone.length)) deltas.push({ label: `귀력이 ${after.hours ? `앞으로 ${after.hours}시간치` : '한 시간치도 안'} 남음 · 종을 재우거나 쉬어야 함`, kind: 'neg' });
  return deltas;
}

/** Those who took more than they could go back to the scripture for a day. Nobody is lost this way. Changes the state; returns { deltas, text }. */
export function settleFallen(state) {
  const fallen = hasBody(state) ? awakeServants(state).filter(s => s.hp === 0) : [];
  const lost = new Map();
  for (const servant of fallen) { sleep(state, servant); lost.set(servant, resetLevel(servant, servant.skill)); }
  const beasts = hasBody(state) ? state.skills.filter(k => isBeast(k) && k.beast?.hp === 0 && !k.beast.fell) : [];
  for (const skill of beasts) { lost.set(skill, resetLevel(skill.beast, skill)); skill.beast.since = state.story.open.hours; }
  return {
    deltas: [...fallen, ...beasts].map(s => ({ label: `${iga(s.name)} 쓰러져 ${s.skill ? '경전으로 돌아감' : '사라짐'}${lost.get(s) > 1 ? ` · Lv.${lost.get(s)} → Lv.${levelOf(s.beast || s)}` : ''} · 하루 동안 부를 수 없음`, kind: 'neg' })),
    text: fallen.map(s => `── 쓰러진 종 ──\n\n${iga(s.name)} 당신 앞에서 찢어진다. 비명은 없다. 젖은 종이처럼 갈라진 몸이 한 줄씩 글자로 풀려 경전 안으로 빨려 들어간다. 덮인 표지 밑에서 오래도록 긁는 소리가 난다. 아직 거기 있다.${lost.get(s) <= 1 ? '' : demonNamed(s.name) ? ' 다시 나올 때는 한 단계만큼 작아져 있을 것이다. 잊지는 않는다.' : ' 다만 함께 싸운 날들은 표지 밖에 떨어져 재가 되었다.'}`)
      .concat(beasts.map(s => `── 쓰러진 소환수 ──\n\n${iga(s.name)} 당신과 적 사이에서 무너진다. 몸이 있던 자리에 재가 한 줌 남는다. 재는 아직 따뜻하고, 당신이 부르던 이름 쪽으로 조금씩 움직인다. 하루가 지나면 다시 올 것이다. 그때는 당신을 처음 보는 눈일 것이다.`)).join('\n\n')
  };
}

// ----- Letting go for good: the servant goes up to heaven and never comes back -----

const FAREWELLS = {
  wisp: '작은 불씨 같은 것이 손바닥 위로 떠오른다. “저를 기억하는 사람이 하나는 있었네요.” 그 말을 마치기도 전에 꺼진다.',
  grudge: '손목에 감겨 있던 글자가 한 줄씩 떨어진다. 종은 풀린 손목을 오래 들여다본다. “가도 됩니까.” 두 번 묻는다. 두 번째는 대답을 기다리지 않는다.',
  great: '커다란 것이 천천히 일어선다. 묶여 있는 동안에는 한 번도 허리를 펴지 않았다는 것을 그제야 안다. “다음에 만나면 나는 너를 모를 것이다.” 천장이 잠깐 하늘이 된다.',
  king: '방 안의 모든 그림자가 한쪽으로 눕는다. 무릎 꿇었던 것이 일어나 당신을 내려다본다. “너는 나를 부렸고, 나는 그것을 잊지 않겠다. 원망은 아니다.” 새벽이 한 시간 일찍 온다.',
  god: '하늘 어디선가 종이 울린다. 온 도시의 개가 한 방향으로 엎드린다. 이름을 부를 수 없는 것이 당신의 이마에 손가락을 한 번 댄다. 차갑고, 그 뒤로 며칠 동안 아무 꿈도 꾸지 않는다.'
};
/** What is lost with a servant, for the question before it. */
export function lossesOf(state, id) {
  const servant = bookOf(state)?.servants.find(s => s.id === id);
  if (!servant) return [];
  const skill = servant.awake ? state.skills.find(s => s.servant === id) : servant.skill;
  return [
    levelOf(servant) > 1 && `함께 싸워 올린 Lv.${levelOf(servant)}`,
    `능력 ‘${skill.name}’${skill.uses ? `과 지금까지 키운 솜씨(${skill.uses}번 씀)` : ''}`,
    servant.loyal && '진심으로 따르던 마음',
    servant.foe && '마지막 선택에서 곁에 서 주는 도움',
    servant.post && '맡겨 둔 세력의 자리',
    state.story.hearts?.gifts?.some(g => g.kind === 'servant' && g.to === id) && '당신이 새겨 준 각인'
  ].filter(Boolean);
}
/** Whether somebody can be let go now: also while another soul waits, to make room for it. */
export const canLetGo = state => !state.isEnding && !state.story?.duel && !state.story?.pending && !bindingStatus(state)?.seized && !bindingStatus(state)?.bottle;
/** Sends a servant up to heaven. Returns the same state when that is not possible. */
export function letGo(state, id) {
  if (!canLetGo(state) || !bookOf(state)?.servants.some(s => s.id === id)) return state;
  const next = structuredClone(state);
  const book = next.story.souls;
  const servant = book.servants.find(s => s.id === id);
  const demon = demonNamed(servant.name);
  book.servants = book.servants.filter(s => s.id !== id);
  book.gone = [...(book.gone || []), id];
  next.skills = next.skills.filter(s => s.servant !== id);
  next.story.history = [...(next.story.history || []), { scene: `${rankOfServant(servant)} ‘${servant.name}’`, did: '묶은 것을 풀어 하늘로 돌려보냈다', ok: true, result: '다시는 만날 수 없다.' }].slice(-24);
  next.log.push(
    { type: 'narrator', turn: next.turn, text: `── 하늘로 돌아간 ${servant.name} ──\n\n${demon ? DEMONS[demon].farewell : FAREWELLS[servant.size]}${servant.loyal ? '\n\n다 사라진 줄 알았는데, 옷자락을 잡았던 자국 하나가 남아 있다. 가장 늦게까지 놓지 않은 쪽은 당신이 아니었다.' : ''}\n\n경전의 한 자리가 비었다.` },
    { type: 'system', deltas: [{ label: `${eul(servant.name)} 하늘로 돌려보냄 · 종 ${book.servants.length} / ${AWAKE_MOST}`, kind: 'div' }] }
  );
  return next;
}

/** {n} eats {s}. */
const FED = {
  small: '당신이 턱을 한 번 끄덕인다. {n} {s} 두 손으로 움켜쥐고 고개를 묻는다. 씹는 소리는 나지 않는다. 다 먹고 나서 빈 손바닥을 오래 핥는다.',
  big: '{n} {s} 올려다본다. 저보다 몇 배는 크다. 그래도 입을 벌린다. 턱이 빠지는 소리가 나고, 그 뒤로 한참 동안 삼키는 소리만 이어진다. 바닥에 남은 그림자까지 뜯어 먹고서야 당신을 돌아본다. 배가 부른 눈이 아니다.',
  human: '당신은 고개를 돌린다. 등 뒤에서 {n} {s} 먹는다. 누가 어머니를 부르다 만다. 소리가 그치고 돌아보니 {n} 입가를 닦으며 웃고 있다. 방금 먹은 사람의 웃음이다.'
};

/** What the scripture shows when one more place is taken than ever before. */
const PLACES = {
  1: '경전의 첫 장이 저절로 넘어간다. 빈 종이에 손자국 하나가 배어 나온다. 당신의 손보다 작다.',
  2: '등 뒤의 발소리가 하나 늘었다. 돌아보면 아무도 없고, 멈추면 한 걸음 늦게 멈춘다.',
  3: '그림자의 수를 센다. 셋이다. 불빛은 하나뿐이다.',
  4: '무덤가의 풀이 당신이 지나가는 쪽으로 눕는다. 밑에서 누가 이름을 묻는다. 대답하지 않는 편이 좋다.',
  5: '새벽마다 문밖에 젖은 발자국이 줄을 선다. 모두 안쪽을 보고 서 있다. 남은 자리를 세는 것이다.',
  6: '숨을 들이쉬면 다른 사람들이 함께 들이쉰다. 가슴 안이 붐빈다. 그중 몇은 아직 자기가 죽은 줄 모른다.',
  7: '경전의 마지막 장이 채워진다. 일곱 자리가 모두 당신을 바라본다. 여덟 번째 자리가 하나 더 보인다. 거기에는 당신의 이름이 적혀 있다.'
};

/**
 * Does one thing with the soul that is near. Returns { state, event }, where event is what to show:
 * { roll, title, spin, spinText } (roll and spin may be missing), or null when the action is not possible.
 */
export function actOnSoul(state, action, rng = Math.random) {
  if (!bindingActions(state).some(a => a.id === action && !a.blocked)) return { state, event: null };
  const next = structuredClone(state);
  const book = next.story.souls;
  const { now } = book;
  const { soul } = now;
  const size = SOUL_SIZES[soul.size];
  const deltas = [];
  const event = {};
  const say = text => { next.log.push({ type: 'narrator', turn: next.turn, text }); };
  const lose = (key, label, amount, least = 0) => {
    const holder = key === 'bond' ? next.story : next;
    const before = holder[key];
    holder[key] = Math.max(Math.min(before, least), before - Math.round(amount)); // Never kills
    if (holder[key] !== before) deltas.push({ label: `${label} ${holder[key] - before}`, kind: 'neg' });
  };
  const held = soulPower(next);
  const name = soulName(next);
  const spend = (id, amount) => { const by = changePower(next, id, -amount); if (by) deltas.push({ label: `${POWERS[id].name} ${by}`, kind: 'neg' }); };
  const show = (roll, title, label) => {
    event.roll = { ...roll, outcomeLabel: label };
    event.title = title;
    next.log.push({ type: 'dice', roll: event.roll });
  };
  const leave = (did, ok, result) => {
    book.now = null;
    next.story.history = [...(next.story.history || []), { scene: `${size.name} ‘${soul.name}’`, did, ok, result }].slice(-24);
  };

  /** What the soul of a person costs, whoever swallows it. */
  const eatenMore = (by, words) => {
    lose('bond', '딸과의 유대', HUMAN.bond);
    const hearts = next.story.hearts = structuredClone(heartsOf(next));
    const was = hearts.eaten || 0;
    hearts.eaten = Math.max(was, Math.min(EAT.most - 1, was + by));
    if (hearts.eaten > was) deltas.push({ label: `잠식 +${hearts.eaten - was} (${hearts.eaten}/${EAT.most}) · ${words}`, kind: 'neg' });
    for (const [mark, sign] of EAT_SIGNS) if (was < mark && hearts.eaten >= mark) say(`── 잠식 ──\n\n${sign}`);
  };

  if (action === 'fight') {
    const plan = weighFight(state);
    if (creatureOf(state, plan.gift)) book.last = plan.gift.id;
    const roll = rollFor(state, plan, plan.gift ? plan.gift.name : '맨몸', rng);
    if (plan.mp) spend(powerOf(plan.gift), plan.mp);
    now.weak = roll.won;
    if (!roll.won) lose('hp', '체력', Math.ceil(size.hp / 2), 1);
    show(roll, '기세 꺾기', roll.won ? '기세를 꺾었다' : '밀려났다');
    say(roll.won ? `${iga(soul.name)} 한 걸음 물러선다. 윤곽이 흐려졌다. 지금이라면 붙들 수 있을지도 모른다.` : `${iga(soul.name)} 당신을 밀어낸다. 등이 벽에 닿는다. 기세는 조금도 꺾이지 않았다.`);
  } else if (action === 'talk') {
    const roll = rollFor(state, weighTalk(state), '영향력', rng);
    now.heard = roll.won;
    show(roll, '사연 듣기', roll.won ? '마음을 열었다' : '대답이 없다');
    say(roll.won ? `${iga(soul.name)} 천천히 입을 연다.\n\n${soul.story}` : `${iga(soul.name)} 당신을 볼 뿐 아무 말도 하지 않는다. 아직 당신을 믿지 않는 것이다.`);
  } else if (action === 'bind') {
    const { dc, bonus, cost } = weighBinding(state);
    const roll = rollFor(state, { stat: null, dc, bonus }, '혼박금제', rng);
    if (size.big) event.spin = spinSymbols(next.story.paths, rng);
    const luck = event.spin?.kind || 'mixed';
    const margin = roll.total - dc;
    if (roll.won) {
      spend(held, cost);
      const skill = { ...soul.skill };
      if (luck === 'triple') Object.assign(skill, { bonus: skill.bonus + 2, price: {}, priceText: '대가 없음' });
      if (luck === 'pair') { const got = changePower(next, held, 10); if (got) deltas.push({ label: `${name} +${got}`, kind: 'pos' }); }
      const servant = { id: soul.id, name: soul.name, size: soul.size, loyal: luck === 'triple', story: now.heard ? soul.story : '', awake: false, skill, ...(soul.foe ? { foe: soul.foe } : {}) };
      if (soul.lv && soul.demon) { resetLevel(Object.assign(servant, { lv: soul.lv, size: 'grudge' }), servant.skill); delete servant.fell; } // A new master, and one stage less
      book.servants.push(servant);
      if (hasPowers(next)) fitSkill(next, servant.skill, 'ghost'); // Waits in the book until it is called
      else if (awakeServants(next).length < AWAKE_MOST) wake(next, servant);
      book.given.bind += 1;
      deltas.push({ label: `새로운 종: ${soul.name}`, kind: 'div' });
      if (!servant.awake) deltas.push({ label: hasPowers(next) ? `경전 안에 잠들었다 · 부르면 한 시간에 귀력 ${drainOf(servant)}` : '일곱 자리가 모두 차서 경전 안에 잠들었다', kind: 'pos' });
      event.spinText = { triple: '진심으로 따른다 · 보정 +2, 쓸 때 대가 없음', pair: `${name} +10`, mixed: '덤 없음' }[luck];
      show(roll, `${size.name} 구속`, '구속 성공');
      say(`손바닥의 문양이 검게 타오른다. 사슬 같은 글자가 ${eul(soul.name)} 감는다. ${luck === 'triple' ? '사슬이 다 감기기도 전에 그 혼이 먼저 무릎을 꿇는다.' : '한참을 버티던 혼이 이윽고 당신의 등 뒤에 무릎을 꿇는다.'}\n\n✦ ${size.name} ${skill.kindName} ‘${skill.name}’\n${skill.desc}`);
      const taken = book.servants.length;
      if (PLACES[taken] && taken > (book.reached || 0)) { book.reached = taken; say(`── ${taken}종 ──\n\n${PLACES[taken]}`); }
      leave('혼박금제로 묶었다', true, `${iga(soul.name)} 종이 되었다.`);
    } else {
      const part = { triple: 0, pair: 0.5, mixed: 1 }[luck];
      event.spinText = { triple: '아무것도 잃지 않음', pair: '잃는 것이 절반', mixed: '그대로' }[luck];
      spend(held, cost * part);
      const isSeized = (roll.d20 === 1 || margin <= SEIZED) && luck !== 'triple';
      if (isSeized) {
        now.seized = true;
        now.half = luck === 'pair';
        show(roll, `${size.name} 구속`, '몸을 빼앗긴다');
        say(`사슬이 끊어진다. ${iga(soul.name)} 달아나지 않는다. 오히려 다가온다. 손바닥으로, 팔로, 목으로 차가운 것이 밀려 들어온다. 당신의 입이 당신의 것이 아닌 말을 하려고 한다.`);
      } else if (margin >= NEAR || luck === 'triple') {
        book.fled.push({ ...soul, again: undefined });
        show(roll, `${size.name} 구속`, '아깝게 놓쳤다');
        say(`사슬이 마지막 한 고리에서 풀린다. ${iga(soul.name)} 어둠 속으로 달아난다. 돌아보는 눈빛이 당신을 기억해 두는 것 같다.`);
        leave('혼박금제로 묶으려 했다', false, soul.foe ? '아깝게 달아났다.' : '아깝게 달아났다. 다시 만날지도 모른다.');
      } else {
        lose('hp', '체력', size.hp * part, 1);
        show(roll, `${size.name} 구속`, '구속 실패');
        say(`${iga(soul.name)} 사슬을 찢는다. 찢긴 글자가 당신의 살갗을 베고 지나간다. 혼은 재처럼 흩어져 돌아오지 않는다.`);
        leave('혼박금제로 묶으려 했다', false, '사슬이 찢어지고 혼은 흩어졌다.');
      }
    }
  } else if (action === 'callName') {
    const roll = rollFor(state, weighEscape(state), '딸을 향한 마음', rng);
    show(roll, '몸을 되찾기', roll.won ? '몸을 되찾았다' : '간신히 떼어 냈다');
    if (!roll.won) {
      lose('hp', '체력', size.hp * (now.half ? 0.5 : 1), 1);
      lose('bond', '딸과의 유대', now.half ? 2 : 4);
    }
    say(roll.won ? '수정아. 그 이름이 목을 지나자 차가운 것이 놀란 듯 물러난다. 이 몸에는 이미 자리가 없다. 한 사람으로 가득 차 있다.' : '수정아. 부르려는데 이름이 잠시 떠오르지 않는다. 그 짧은 틈에 혼이 무언가를 뜯어 가지고 달아난다. 이름은 돌아왔다. 다만 조금 닳아 있다.');
    leave('몸을 빼앗길 뻔했다', roll.won, roll.won ? '딸의 이름을 부르며 이겨 냈다.' : '떼어 냈지만 다치고 기억 하나가 흐려졌다.');
  } else if (action === 'spill') {
    spend(held, amountOf(next, held).now);
    say('당신은 가슴에 모아 둔 것을 모두 토해 낸다. 검은 연기가 쏟아지고, 혼도 그 연기에 쓸려 나간다. 빈 몸이 바닥에 주저앉는다.');
    leave('몸을 빼앗길 뻔했다', true, `${name}을 모두 쏟아 내고 벗어났다.`);
  } else if (action === 'absorb') {
    const more = isDrinking(next) ? moreRoom(soul) : size.absorb;
    widenPower(next, held, more);
    changePower(next, held, Infinity);
    book.given.absorb += 1;
    deltas.push({ label: `최대 ${name} +${more}`, kind: 'pos' });
    if (isDrinking(next)) deltas.push(...drinkIn(next, worthOf(soul), soul.name, say));
    say(`당신은 숨을 들이켠다. ${iga(soul.name)} 연기처럼 손바닥으로 빨려 든다. 가슴 한가운데가 무거워진다. 마지막 순간 혼이 무언가 말하려 했지만 듣지 못했다.`);
    if (soul.human && isDrinking(next)) {
      eatenMore(HUMAN.eaten, '사람의 혼을 들이켬');
      say('입안에 남의 하루가 남는다. 아침에 먹은 것, 하지 못한 전화, 오른쪽 무릎이 쑤시던 날씨. 침을 세 번 삼켜도 내려가지 않는다. 몸은 더 달라고 한다.');
    }
    leave('혼흡귀납으로 들이켰다', true, `혼은 사라지고 ${name}이 커졌다.`);
  } else if (action.startsWith('feed:')) {
    const eater = eaters(next).find(e => `feed:${e.id}` === action);
    const by = fedWorth(soul);
    deltas.push({ label: `${eater.name} · 먹은 혼 +${by}`, kind: 'pos' });
    say(FED[soul.human ? 'human' : size.big ? 'big' : 'small'].replaceAll('{n}', iga(eater.name)).replaceAll('{s}', eul(soul.name)));
    const grown = growCalled(next, skill => (skill.id === eater.id ? by : 0));
    deltas.push(...grown.deltas);
    if (grown.text) say(grown.text);
    if (soul.human) eatenMore(HUMAN.eaten / 2, '사람의 혼을 먹임');
    leave(`${eater.name}에게 먹였다`, true, '혼은 한 조각도 남지 않았다.');
  } else {
    const before = next.story.stability;
    next.story.stability = Math.min(100, before + size.release);
    book.given.release += 1;
    if (isDrinking(next)) deltas.push(...drinkIn(next, (soul.worth || WORTH[soul.size]) / 2, '떠난 넋이 두고 간 것', say));
    const thanked = hasPowers(next) ? changePower(next, 'ghost', THANKS) : 0;
    if (thanked) deltas.push({ label: `귀력 +${thanked}`, kind: 'pos' });
    if (next.story.stability > before) deltas.push({ label: `세계 안정 +${next.story.stability - before}`, kind: 'pos' });
    say(`당신은 손을 거둔다. ${iga(soul.name)} 한참 당신을 바라본다. 이윽고 고개를 숙이고 어둠 위로 떠오른다. 어디선가 막혔던 숨이 트이는 소리가 난다.`);
    leave('묶지 않고 보내 주었다', true, '혼은 갈 곳으로 떠났다.');
  }
  showTurned(next);
  if (deltas.length) next.log.push({ type: 'system', deltas });
  return { state: next, event };
}

/** Plays a meeting to its end without a player, for simulations. */
export function autoMeeting(state, rng) {
  let now = state;
  if (bindingStatus(now)?.bottle) return takeGift(drink(now, Object.keys(DRINKS)[Math.floor(rng() * 3)], rng));
  for (let i = 0; i < 6 && bindingStatus(now); i++) {
    const ids = bindingActions(now).filter(a => !a.blocked).map(a => a.id);
    const pick = list => list[Math.floor(rng() * list.length)];
    now = actOnSoul(now, ids.includes('bind') && !ids.includes('fight') && !ids.includes('talk') ? 'bind' : pick(ids), rng).state;
  }
  return now;
}

/** Tells the AI whose power is whose, and which one is used now. */
export function bindingDirective(state, skillId) {
  if (!bookOf(state)) return '';
  const gift = giftSkill(state);
  const mine = awakeServants(state);
  const used = skillId ? state.skills.find(s => s.id === skillId && s.soul) : null;
  return [
    isDrinking(state) ? '푸른 글자로 뜨는 상태창은 칠혼기록경의 힘이다. 주인공의 눈에만 보이고, 적을 쓰러뜨려 혼을 들이켜면 주인공이 강해진다. 숫자나 레벨은 네가 쓰지 마라.' : '',
    gift ? `‘${gift.name}’은(는) 상자 속 물을 앞에 두고 깨어난 주인공 자신의 이능력이다. 누구에게서 빌린 것이 아니다.` : '',
    gift && isDown(state, gift) ? `‘${gift.name}’은(는) 쓰러져 하루 동안 부를 수 없다. 장면에 나오지 않는다.` : '',
    mine.length ? `주인공이 칠혼기록경으로 묶어 데리고 다니는 종: ${mine.map(s => `${s.name}(${s.skill.name}${hasBody(state) && bodyOf(state, s).hp <= bodyOf(state, s).max * 0.3 ? ', 크게 다쳐 몸이 군데군데 찢어짐' : ''})`).join(', ')}. ${hasBody(state) ? `지금 모습은 이렇다. ${mine.map(s => `${s.name}: ${creatureStatus(state, state.skills.find(k => k.servant === s.id), s).look.about}`).join(' ')} 이 모습에 맞게 그려라. ` : ''}부르지 않으면 나서지 않는다. 종을 죽이거나 떠나보내는 장면은 시스템이 따로 보여 준다.` : bookOf(state).servants.length ? '주인공이 묶은 종은 모두 경전 안에 잠들어 있다. 장면에 나오지 않는다.' : '주인공이 묶은 종은 아직 없다.',
    demonDirective(mine.map(s => demonNamed(s.name)).filter(Boolean)),
    heartDirectiveOf(state),
    helpAtLast(state) ? `한때 적이던 ${iga(helpAtLast(state).name)} 이제 종이 되어 주인공 곁에 서 있다. 다시 적으로 그리지 마라.` : '',
    used?.servant ? `이번 행동은 종 ${eul(used.owner)} 불러 ‘${used.name}’을 쓰는 것이다. ${used.desc}` : used ? `이번 행동은 주인공이 자기 이능력 ‘${used.name}’을 쓰는 것이다. ${used.desc}` : '',
    used && !used.servant && creatureOf(state, used) ? `불려 나온 것의 지금 모습: ${creatureStatus(state, used).look.about}` : '',
    used && used.priceText !== '대가 없음' ? `쓰고 나면 대가로 ${used.priceText.replace(/ \(.*\)$/, '')}. 이 대가도 장면에 보여 줘라.` : '',
    '새 영혼을 만나거나 묶는 장면은 시스템이 따로 보여 준다. 미리 쓰지 마라.'
  ].filter(Boolean).join('\n');
}
