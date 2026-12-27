// Soul Engine: meeting a soul, the die that decides its rank, and what becomes of it.
// The result comes from a seed kept in the save, so reloading the page never gives another draw.
import { clamp } from './gameBrain.js';
import { amountOf, changePower, hasPowers, powerOf } from './powers.js?v=1.0.0';
import { SOUL_ABILITIES, SOUL_ELEMENTS, SOUL_KINDS, SOUL_MOMENTS, SOUL_PRICES, SOUL_WAYS } from './soulBook.js?v=1.1.0';

export const SOUL_SLOTS = 7;
const REST_AT_MEETING = 20; // The inner core melts a little more each time
export const MOMENT_BONUS = 2;

/** Which die gives which rank. `tier` is the hardest kind of ability it can bring, `price` how much heavier the price is. */
export const SOUL_RANKS = [
  { id: 'wild', name: '폭주', from: 1, to: 1, tier: 2, bonus: 6, mp: 14, price: 2 },
  { id: 'low', name: '하급', from: 2, to: 9, tier: 1, bonus: 4, mp: 9, price: 1 },
  { id: 'middle', name: '중급', from: 10, to: 15, tier: 2, bonus: 5, mp: 12, price: 1 },
  { id: 'high', name: '상급', from: 16, to: 18, tier: 2, bonus: 6, mp: 14, price: 1.5 },
  { id: 'highest', name: '최상급', from: 19, to: 19, tier: 3, bonus: 7, mp: 17, price: 1.5 },
  { id: 'legend', name: '전설', from: 20, to: 20, tier: 3, bonus: 8, mp: 20, price: 2 }
];
const rankOf = die => SOUL_RANKS.find(r => die >= r.from && die <= r.to);
export const rankChance = rank => (rank.to - rank.from + 1) / 20;

const waysFor = kind => SOUL_WAYS.filter(([, suits]) => suits.includes(SOUL_KINDS[kind].letter));

/** How many different abilities the book holds, leaving rank aside. */
export function countAbilities() {
  return SOUL_ABILITIES.reduce((sum, a) => sum + waysFor(a.kind).length, 0) * SOUL_ELEMENTS.length * SOUL_PRICES.length * SOUL_MOMENTS.length;
}

/** The nth number from 0 to 1 of a seed. */
export function seeded(seed, n) {
  let t = (seed + Math.imul(n + 1, 0x9E3779B9)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createSouls(rng = Math.random) {
  return { seed: Math.floor(rng() * 2 ** 31), met: 0, waiting: false, offer: null, kept: [], given: { bind: 0, absorb: 0, release: 0 } };
}

// Only stories with a soul book, and games begun with one. Adventures with the bottle keep theirs in soulBinding.js
const soulsOf = state => (state.story?.souls && state.story.souls.v !== 2 ? state.story.souls : null);

/** A scene in which a soul comes near. Changes the given state; returns a badge or null. */
export function meetSoul(state, scene) {
  const souls = soulsOf(state);
  if (!souls || !scene.soul || souls.met >= SOUL_SLOTS || souls.waiting) return null;
  souls.waiting = true;
  souls.met += 1;
  state.mp = Math.min(state.maxMp, state.mp + REST_AT_MEETING);
  return { label: '영혼 하나가 다가온다', kind: 'div' };
}

/** { waiting, offer, number, mayRefuse } for the panel, or null when no soul is near. */
export function soulStatus(state) {
  const souls = soulsOf(state);
  // The first soul has to be bound: without it nobody leaves the tomb alive
  return souls?.waiting ? { offer: souls.offer, number: souls.met, mayRefuse: souls.met > 1 } : null;
}

export function priceText({ hp, bond, stability, mp }) {
  return [hp && `체력 -${hp}`, bond && `딸과의 유대 -${bond}`, stability && `세계 안정 -${stability}`, mp && `공력 -${mp}`].filter(Boolean).join(', ');
}

/** Puts one ability together. `next` gives numbers from 0 to 1; `ofOneKind` keeps it to one kind. */
export function makeAbility(die, next, ofOneKind = null) {
  const pick = list => list[Math.floor(next() * list.length)];
  const rank = rankOf(die);
  const kind = ofOneKind || pick(Object.keys(SOUL_KINDS));
  const ofKind = SOUL_ABILITIES.filter(a => a.kind === kind && a.tier <= rank.tier);
  // A high rank should feel like one, so it always brings the hardest tier it may
  const best = Math.max(...ofKind.map(a => a.tier));
  const base = pick(rank.id === 'middle' || rank.id === 'low' ? ofKind : ofKind.filter(a => a.tier === best));
  const [element, path] = pick(SOUL_ELEMENTS);
  const [way, , wayBonus, wayMp] = pick(waysFor(kind));
  const [priceName, raw] = pick(SOUL_PRICES);
  const [when, whenText] = pick(SOUL_MOMENTS);
  const price = Object.fromEntries(Object.entries(raw).map(([key, amount]) => [key, Math.ceil(amount * rank.price)]));
  const owner = pick(SOUL_KINDS[kind].owners.length ? SOUL_KINDS[kind].owners : [base.name]);
  return {
    baseId: base.id, kind, kindName: SOUL_KINDS[kind].name, rank: rank.id, rankName: rank.name, die, owner,
    name: `${element} ${base.name}`, path, stat: base.stat, tag: base.tag, dc: 13,
    bonus: rank.bonus + wayBonus, mpCost: Math.max(5, rank.mp + wayMp), price, priceText: `${priceName} (${priceText(price)})`, when, whenText,
    desc: `${element}의 기운을 ${way}, ${base.effect}.`
  };
}

/** Rolls for the soul that is near. Returns the new state with an offer, or the same state when there is nothing to roll. */
export function drawSoul(state) {
  if (!soulStatus(state) || state.story.souls.offer) return state;
  const next = structuredClone(state);
  const souls = next.story.souls;
  let n = souls.met * 100;
  const number = () => seeded(souls.seed, n++);
  const die = 1 + Math.floor(number() * 20);
  let offer = makeAbility(die, number);
  // Never the same basic ability twice in one story
  for (let i = 0; i < 8 && souls.kept.some(k => k.baseId === offer.baseId); i++) offer = makeAbility(die, number);
  // In an adventure the first ability belongs to the voice out of the scripture
  if (souls.met === 1 && next.story.adventure) offer = { ...offer, owner: next.story.adventure.voice, isFirst: true };
  souls.offer = offer;
  return next;
}

const RELEASED = { wild: 4, low: 2, middle: 3, high: 4, highest: 5, legend: 6 };
const ABSORBED = { wild: 8, low: 4, middle: 6, high: 8, highest: 10, legend: 12 };

/** What each answer to an offer brings, in words for the buttons. */
export function soulAnswers(offer) {
  return {
    bind: { label: '묶는다 · 혼박금제', gain: `새 능력 ‘${offer.name}’` },
    absorb: { label: '들이켠다 · 혼흡귀납', gain: `공력을 가득 채우고 최대 공력 +${ABSORBED[offer.rank]}` },
    release: { label: '보내 준다 · 천도', gain: `세계 안정 +${RELEASED[offer.rank]}` }
  };
}

const TOLD = {
  bind: o => (o.isFirst ? `경전의 글자가 손바닥을 태우며 파고든다. 배운 적 없는 힘이 뼈를 타고 오른다. 머릿속 음성의 주인은 ${o.owner}, 그 혼이었다.` : `손바닥의 태극이 검게 타오른다. 사슬 같은 글자가 혼을 감는다. ${o.owner}, 그 혼이 당신의 등 뒤에 무릎을 꿇는다.`) + `\n\n✦ ${o.rankName} ${o.kindName} ‘${o.name}’\n${o.desc}`,
  absorb: o => `당신은 숨을 들이켠다. ${o.owner}, 그 혼이 연기처럼 손바닥으로 빨려 든다. 가슴의 내단이 무거워진다. 마지막 순간 혼이 무언가 말하려 했지만 듣지 못했다.`,
  release: o => `당신은 손을 거둔다. ${o.owner}, 그 혼이 한참 당신을 바라본다. 이윽고 고개를 숙이고 어둠 위로 떠오른다. 어디선가 막혔던 숨이 트이는 소리가 난다.`
};

/** Binds, absorbs or releases the soul on offer. Returns the new state, or the same one when that is not possible. */
export function answerSoul(state, answer) {
  const status = soulStatus(state);
  if (!status?.offer || !TOLD[answer] || (answer !== 'bind' && !status.mayRefuse)) return state;
  const next = structuredClone(state);
  const { souls } = next.story;
  const offer = souls.offer;
  const deltas = [];
  if (answer === 'bind') {
    next.skills.push({
      id: `soul-${status.number}`, soul: true, ...offer, level: 1, uses: 0,
      win: `${offer.owner}, 그 혼이 부름에 답한다. ${offer.desc} 막혀 있던 길이 열린다.`,
      lose: `혼이 부름에 늦게 답한다. ${offer.name}, 그 힘은 반쯤 모습을 갖추다 흩어진다.`
    });
    deltas.push({ label: `새 능력: ${offer.name}`, kind: 'div' });
  } else if (answer === 'absorb') {
    next.maxMp += ABSORBED[offer.rank];
    next.mp = next.maxMp;
    deltas.push({ label: `최대 공력 +${ABSORBED[offer.rank]}`, kind: 'pos' });
  } else {
    const before = next.story.stability;
    next.story.stability = clamp(before + RELEASED[offer.rank], 0, 100);
    deltas.push({ label: `세계 안정 +${next.story.stability - before}`, kind: 'pos' });
  }
  souls.given[answer] += 1;
  souls.kept.push({ baseId: offer.baseId, name: offer.name, answer });
  souls.offer = null;
  souls.waiting = false;
  next.log.push({ type: 'narrator', turn: next.turn, text: TOLD[answer](offer) }, { type: 'system', deltas });
  return next;
}

const MOMENT_CHECKS = {
  hurt: s => s.hp < s.maxHp / 2,
  unhurt: s => s.hp >= s.maxHp * 0.8,
  drained: (s, foe, k) => amountOf(s, powerOf(k)).now < amountOf(s, powerOf(k)).max / 2,
  brimming: (s, foe, k) => amountOf(s, powerOf(k)).now >= amountOf(s, powerOf(k)).max * 0.8,
  again: s => s.story.tries > 0,
  against: (s, foe) => Boolean(foe),
  alone: (s, foe) => !foe,
  beloved: s => s.story.bond >= 50,
  forgotten: s => s.story.bond < 30,
  calm: s => s.story.stability >= 60,
  breaking: s => s.story.stability < 40,
  known: (s, foe) => Boolean(foe) && (s.story.marks || []).some(m => m.npc === foe && m.by > 0)
};

const boundSkill = (state, skillId) => (skillId ? (state.skills || []).find(s => s.id === skillId && s.soul) : null) || null;

/** The extra bonus of a bound soul whose moment has come. `foe` is the id of whoever the action is against. */
export function momentBonus(state, skillId, foe) {
  const skill = boundSkill(state, skillId);
  return skill && MOMENT_CHECKS[skill.when](state, foe, skill) ? MOMENT_BONUS + (skill.momentMore || 0) : 0;
}

/** Takes the price of a bound soul's ability when the turn is recorded. Changes the given state; returns badges. */
export function settleSoulPrice(state, skillId) {
  const skill = boundSkill(state, skillId);
  if (!skill || !Object.values(skill.price).some(Boolean)) return [];
  const { hp = 0, mp = 0, bond = 0, stability = 0 } = skill.price;
  if (hp) state.hp = Math.max(Math.min(1, state.hp), state.hp - hp); // The price itself never kills
  if (mp) changePower(state, powerOf(skill), -mp);
  if (bond) state.story.bond = Math.max(0, state.story.bond - bond);
  if (stability) state.story.stability = Math.max(0, state.story.stability - stability);
  return [{ label: `치른 대가: ${skill.priceText}`, kind: 'neg' }];
}

/** Which of the four last texts about the scripture fits what the player did with the souls. */
export function soulEnding(state) {
  const { bind, absorb, release } = state.story?.souls?.given || {};
  if (bind === undefined) return null;
  if (absorb > bind && absorb >= release) return 'absorb';
  if (release >= bind && release > 0) return 'release';
  return bind >= 5 ? 'bind' : 'few';
}

/** Tells the AI how the souls work and which one is used now. */
export function soulDirective(state, skillId) {
  if (!soulsOf(state)) return '';
  const skill = boundSkill(state, skillId);
  return [
    `주인공의 능력은 모두 ${state.story.adventure ? '경전' : '칠혼기록경'}으로 묶은 영혼에게서 빌린 것이다.${hasPowers(state) ? '' : ' 공력은 영혼을 부르고 붙드는 데만 쓰이고, 주인공의 몸을 스스로 강하게 만들지 않는다.'}`,
    skill ? `이번 행동은 묶어 둔 영혼(${skill.owner})을 불러 ‘${skill.name}’을 쓰는 것이다. ${skill.desc} 쓰고 나면 대가로 ${skill.priceText.replace(/ \(.*\)$/, '')}. 이 대가도 장면에 보여 줘라.` : '새 영혼을 만나거나 묶는 장면은 시스템이 따로 보여 준다. 미리 쓰지 마라.'
  ].join('\n');
}
