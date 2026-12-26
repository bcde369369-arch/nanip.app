// Heart Rules: how a way of raising 공력 (심법) is come by in the open world, and what it does turn by turn.
// Everything is decided here from the state before and after a turn. The AI only tells of it.
import { ART_GRADES, ART_LINES, HEART_ARTS } from './heartArts.js?v=1.1.0';
import { seeded } from './soulEngine.js?v=1.5.0';

const BY_ID = new Map(HEART_ARTS.map(a => [a.id, a]));
const LEVEL = Object.fromEntries(Object.keys(ART_GRADES).map((id, i) => [id, i])); // 0 for the lowest grade, 4 for the highest
const PRICE_EVERY = 4; // uses of an ability
const GROW_EVERY = 30; // 공력 taken in for each step of growth
const GROW_BY = 2;
export const GROW_MOST = [10, 16, 24, 32, 40];
const FILLS = [6, 8, 10, 12, 14];
/** On a die of 20: up to this number and the body is hurt. Without an art, and with one of each grade. */
const HURT_UP_TO = { none: 6, arts: [5, 4, 3, 2, 1] };
const EDGE = { none: 0.3, art: 0.12 }; // Less than this part of all 공력 left after a use strains the body
const HURT = 6;
const LONG_WITHOUT = 18; // turns, and then the first one comes by itself
const NAMES = '정이 많은 노파,말수 적은 사내,눈먼 노인,흰옷의 나그네'.split(',');

const isOpen = state => Boolean(state.story?.open);
const heartsOf = state => state.story?.hearts || { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [], tries: 0 };
export const artById = id => BY_ID.get(id) || null;
export const mainArt = state => artById(heartsOf(state).main);
/** What has been learned in this game, the one in use first. */
export const knownArts = state => heartsOf(state).known.map(artById).filter(Boolean).sort((a, b) => (b.id === heartsOf(state).main) - (a.id === heartsOf(state).main));

/** What an ability really costs with the art in use. */
export function costOf(state, mpCost) {
  const art = mainArt(state);
  return art && mpCost ? Math.max(1, Math.round(mpCost * (1 - savingOf(art, stageOf(state, art).n) / 100))) : mpCost;
}

// ----- Training: from the first 성 to the last -----

/** At the first 성 an art does half of what the book says, at the last all of it. */
const share = (art, n) => 0.5 + 0.5 * (n - 1) / (art.stages - 1);
export const savingOf = (art, n = art.stages) => Math.round(art.saving * share(art, n));
const amountOf = (art, n = art.stages) => Math.max(1, Math.round(FILLS[LEVEL[art.grade]] * (FILL_RULES[art.fill][2] || 1) * share(art, n)));
const priceEvery = (art, n) => (n >= art.stages ? PRICE_EVERY + 2 : n > art.stages / 2 ? PRICE_EVERY + 1 : PRICE_EVERY);
const needOf = n => 4 + 2 * n;
const isWall = (art, n) => n % 3 === 0 && n < art.stages;
export const TRAIN_HOURS = 4;
const TRAIN_STAT = { emotion: 'INF', pain: 'VIT', memory: 'SNS', calm: 'SNS', nature: 'ARC', soul: 'ARC' };
const HEALTHY = { train: 10, wall: 25 }; // 체력 it takes to try

/** Where an art stands: { n, points, need, most, isDone, atWall }. `atWall`: only a trial leads further. */
export function stageOf(state, art) {
  const { n = 1, points = 0 } = heartsOf(state).stages?.[art.id] || {};
  const isDone = n >= art.stages;
  return { n, points: isDone ? 0 : points, need: needOf(n), most: art.stages, isDone, atWall: !isDone && isWall(art, n) && points >= needOf(n) };
}

/** Adds practice. Ordinary 성 are passed on the way, a wall is not. */
function practise(art, { n, points }, more) {
  points += more;
  while (n < art.stages && !isWall(art, n) && points >= needOf(n)) { points -= needOf(n); n += 1; }
  return n >= art.stages ? { n, points: 0 } : { n, points: isWall(art, n) ? Math.min(points, needOf(n)) : points };
}

const dayOf = state => Math.floor((START_HOUR + state.story.open.hours) / 24) + 1;
const isTired = state => heartsOf(state).trained === dayOf(state);

/** Training as an act that can be chosen, or { blocked } with the reason why not. */
export function trainChoice(state) {
  const art = isOpen(state) && mainArt(state);
  if (!art) return { blocked: '익힌 심법이 없어 어떻게 숨을 돌려야 할지 모른다.' };
  const at = stageOf(state, art);
  if (state.story.open.event) return { blocked: '눈앞의 일이 먼저다.' };
  if (at.isDone) return { blocked: '이미 끝까지 익혔다. 더 오를 곳이 없다.' };
  if (state.hp <= HEALTHY[at.atWall ? 'wall' : 'train']) return { blocked: '몸이 너무 상했다. 이대로 힘을 돌리면 쓰러진다. 먼저 쉬어야 한다.' };
  return {
    text: at.atWall ? `‘${art.name}’의 ${at.n}성 벽을 넘으려 한다.` : `자리를 잡고 앉아 ‘${art.name}’을 수련한다.`, tag: 'open', act: { type: 'train' }, roll: true,
    stat: TRAIN_STAT[art.source], dc: 10 + Math.floor(at.n / 2) + (at.atWall ? 3 : 0) + (isTired(state) ? 3 : 0), path: null, foe: null, duel: null,
    note: `${at.atWall ? '벽 넘기' : '수련'} · ${TRAIN_HOURS}시간${isTired(state) ? ' · 오늘은 이미 지쳤다' : ''}`
  };
}
/** Whether the next training is a trial at a wall: the great moment with the three symbols. */
export const isAtWall = state => { const art = isOpen(state) && mainArt(state); return Boolean(art) && stageOf(state, art).atWall; };

/** What a training brings: { art, from, to, wall, tell }, `to` being { n, points }. Changes nothing. */
export function trainResult(state, roll) {
  const { blocked } = trainChoice(state);
  if (blocked || !roll) return { tell: blocked || '잠시 앉아 숨을 고른다.' };
  const art = mainArt(state);
  const at = stageOf(state, art);
  const from = { n: at.n, points: at.points };
  const won = roll.outcome.includes('success');
  const luck = roll.fortune?.kind;
  if (at.atWall) {
    if (won) {
      const to = practise(art, { n: at.n + 1, points: 0 }, luck === 'triple' ? Math.ceil(needOf(at.n + 1) / 2) : 0);
      return { art, from, to, wall: true, tell: `막혀 있던 곳이 터진다. 오래 두드리던 문이 안쪽에서 열리는 것 같다. 힘이 가 본 적 없는 길로 흐르고, 숨 한 번이 끝없이 길어진다. ‘${art.name}’ ${to.n}성. 벽을 넘었다.` };
    }
    const lost = luck === 'triple' ? 0 : Math.ceil(at.need / (luck === 'pair' ? 6 : 3));
    return { art, from, to: { n: at.n, points: at.points - lost }, wall: true, tell: `벽은 꿈쩍도 하지 않는다. 밀어 올린 힘이 되돌아와 가슴을 친다. 입안에 피 맛이 돈다. ‘${art.name}’은 아직 ${at.n}성이다.` };
  }
  const gain = won ? (roll.outcome === 'crit_success' ? 10 : 7) : roll.outcome === 'crit_fail' ? 0 : 2;
  const to = practise(art, from, isTired(state) ? Math.ceil(gain / 2) : gain);
  const reached = to.n > at.n ? ` 어느 순간 숨이 한 단 깊어진다. ‘${art.name}’ ${to.n}성에 올랐다.` : '';
  const now = stageOf({ ...state, story: { ...state.story, hearts: { ...state.story.hearts, stages: { [art.id]: to } } } }, art);
  return { art, from, to, wall: false, tell: `${won ? `네 시간을 앉아 책에 적힌 대로 숨을 돌린다. ${art.isSignature ? '' : `${art.text.split('. ').at(-1)} `}흩어져 있던 힘이 조금씩 한 길로 모인다.` : '숨이 자꾸 끊긴다. 딴생각이 끼어들 때마다 모으던 힘이 흩어진다. 네 시간이 지났지만 얻은 것은 적다.'}${reached}${now.atWall ? ` 그리고 ${to.n}성의 끝에서 벽을 만난다. 여기서부터는 앉아 있는 것만으로는 넘을 수 없다.` : ''}` };
}

// ----- When 공력 comes in -----

const rolled = c => Boolean(c.roll);
const type = (c, ...types) => types.includes(c.act.type);
const place = (c, words) => words.test(`${c.spot.name} ${c.spot.desc}`);
const bondUp = c => c.after.story.bond > c.before.story.bond;
const newClue = c => c.after.story.open.clues.length > c.before.story.open.clues.length;
const metNew = c => c.after.story.open.met.length > c.before.story.open.met.length;
const START_HOUR = 22; // as in openWorld.js
const hourOf = open => (START_HOUR + open.hours) % 24;
const isNight = c => hourOf(c.after.story.open) >= 20 || hourOf(c.after.story.open) < 6;
const passed = (c, ...marks) => { for (let h = c.before.story.open.hours + 1; h <= c.after.story.open.hours; h++) if (marks.includes((START_HOUR + h) % 24)) return true; return false; };
const servants = c => c.after.story.souls?.servants?.length || 0;

/** The words of the book for each way of filling, what they mean in the game, how it is seen, and how much more the rare ones bring. */
export const FILL_RULES = {
  '가까운 사람의 마음이 크게 흔들릴 때 찬다': ['사람의 신뢰가 4 이상 오르거나 내릴 때', c => c.after.npcs.some(n => { const was = c.before.npcs.find(x => x.id === n.id); return was && n.id !== 'sujeong' && Math.abs(n.trust - was.trust) >= 4; })],
  '두려움을 똑바로 마주할 때 찬다': ['위험한 곳에 다가가거나 사건에 맞설 때', c => type(c, 'gate', 'front', 'hunt', 'scene') || (type(c, 'event') && rolled(c))],
  '화를 내지 않고 삼킬 때 찬다': ['주사위에 졌지만 힘으로 하지 않았을 때', c => rolled(c) && !c.success && c.path !== 'demon' && !type(c, 'fight', 'steal')],
  '누군가의 슬픔 곁에 머물 때 찬다': ['사람과 이야기하거나 부탁을 들어줄 때', c => type(c, 'talk', 'take', 'case')],
  '몸을 다칠 때 찬다': ['체력이 줄었을 때', c => c.after.hp < c.before.hp],
  '한계를 넘겨 버틸 때 찬다': ['체력이 60% 아래일 때 주사위를 굴리면', c => rolled(c) && c.before.hp < c.before.maxHp * 0.6, 2],
  '오래된 상처가 쑤실 때 찬다': ['다친 채(체력 70% 아래)로 움직일 때', c => c.before.hp <= c.before.maxHp * 0.7 && !type(c, 'rest')],
  '남이 받을 아픔을 대신 받을 때 찬다': ['누군가를 지키거나 돕는 행동을 할 때', c => c.path === 'angel'],
  '지난 일을 또렷이 떠올릴 때 찬다': ['딸과의 유대가 오르거나 딸, 지난 일을 말할 때', c => bondUp(c) || /떠올|기억|수정이|딸/.test(c.text)],
  '잊고 있던 이름을 되찾을 때 찬다': ['처음 보는 사람을 만나거나 실마리를 얻을 때', c => metNew(c) || newClue(c)],
  '오래된 물건을 손에 쥘 때 찬다': ['둘러보거나 무언가를 찾아냈을 때', c => (type(c, 'search') && c.success) || c.after.inventory.length > c.before.inventory.length],
  '누군가의 이야기를 끝까지 들을 때 찬다': ['사람과 이야기할 때', c => type(c, 'talk') && c.success],
  '말없이 앉아 숨을 고를 때 찬다': ['쉬거나 기다리거나 수련하거나 조용히 둘러볼 때', c => type(c, 'rest', 'wait', 'train') || (type(c, 'search') && c.path !== 'demon')],
  '싸우지 않고 일을 끝낼 때 찬다': ['힘을 쓰지 않는 행동으로 주사위에 이겼을 때', c => rolled(c) && c.success && c.path !== 'demon' && !type(c, 'fight', 'steal') && !c.skill],
  '혼자 밤을 지새울 때 찬다': ['동료 없이 밤에 움직일 때', c => !c.after.story.open.companions.length && isNight(c)],
  '서두르고 싶은 마음을 멈출 때 찬다': ['지켜보거나 기다리거나 쉬거나 수련할 때', c => c.path === 'watcher' || type(c, 'rest', 'wait', 'train')],
  '비를 맞거나 바람을 받을 때 찬다': ['다른 곳으로 걸어가거나 길을 떠날 때', c => type(c, 'go', 'travel')],
  '해가 뜨고 질 때 찬다': ['아침 6시나 저녁 6시를 지날 때', c => passed(c, 6, 18)],
  '흙을 맨발로 밟을 때 찬다': ['산길, 숲, 공원, 무덤 같은 곳에 있거나 일을 할 때', c => type(c, 'work') || place(c, /산길|산속|뒷산|야산|능선|숲|공원|정원|운봉사|사찰|사원|무덤|고분|들판|텃밭|언덕|흙/)],
  '물가에 머물 때 찬다': ['강가, 바닷가, 항구처럼 물이 있는 곳에 있을 때', c => place(c, /강가|개울|강변|강물|강둑|한강|바다|바닷가|항구|부두|호수|호숫가|연못|해변|운하|나루|물가|우물|시냇|계곡/), 3],
  '떠도는 넋이 가까이 올 때 찬다': ['영혼이 나타났거나 게이트 곁에 있을 때', c => Boolean(c.spot.gate) || (Boolean(c.after.story.souls?.now?.soul) && !c.before.story.souls?.now?.soul), 2],
  '죽은 이의 부탁을 들어줄 때 찬다': ['부탁을 맡거나 들어줄 때', c => type(c, 'take', 'case'), 2],
  '묶어 둔 영혼이 잠들 때 찬다': ['종으로 묶은 영혼이 있는 밤에', c => servants(c) > 0 && isNight(c)],
  '무덤이나 폐허를 지날 때 찬다': ['게이트 곁, 무덤, 위험한 곳에 있을 때', c => Boolean(c.spot.gate) || c.spot.danger >= 3 || place(c, /무덤|고분|폐허|무너|불탄|버려진/)]
};

// ----- What it takes -----

const step = by => (by < 0 ? `${by}` : `+${by}`);
/** What each source takes, every fourth use of an ability; `n` is 1 for the lowest grade, 5 for the highest. */
const PRICES = {
  emotion: { words: n => `가장 가까운 사람의 신뢰 -${n}`, take: (s, n) => {
    const met = s.story.open.met;
    const npc = s.npcs.filter(x => x.isAlive && x.id !== 'sujeong' && met.includes(x.id)).sort((a, b) => b.trust - a.trust)[0];
    if (!npc) return '';
    const was = npc.trust;
    npc.trust = Math.max(0, was - n);
    return was === npc.trust ? '' : `${npc.name} 신뢰 ${step(npc.trust - was)}`;
  } },
  pain: { words: n => `체력 -${n * 2}`, take: (s, n) => hurt(s, n * 2) },
  memory: { words: n => `딸과의 유대 -${n}`, take: (s, n) => gauge(s, 'bond', '딸과의 유대', n) },
  calm: { words: n => `공력 -${n * 3}`, take: (s, n) => { const was = s.mp; s.mp = Math.max(0, was - n * 3); return was === s.mp ? '' : `공력 ${s.mp - was}`; } },
  nature: { words: n => `세계 안정 -${n}`, take: (s, n) => gauge(s, 'stability', '세계 안정', n) },
  soul: { words: n => `체력 -${n}, 딸과의 유대 -${Math.ceil(n / 2)}`, take: (s, n) => [hurt(s, n), gauge(s, 'bond', '딸과의 유대', Math.ceil(n / 2))].filter(Boolean).join(', ') }
};
function hurt(s, by) { const was = s.hp; s.hp = Math.max(Math.min(1, was), was - by); return was === s.hp ? '' : `체력 ${s.hp - was}`; } // Never kills
function gauge(s, key, label, by) { const was = s.story[key]; s.story[key] = Math.max(0, was - by); return was === s.story[key] ? '' : `${label} ${s.story[key] - was}`; }

/** What the art does at a 성, the last one if none is given: { fill, amount, saving, price, every, most }. */
export function rulesOf(art, n = art.stages) {
  const level = LEVEL[art.grade];
  return { fill: FILL_RULES[art.fill][0], amount: amountOf(art, n), saving: savingOf(art, n), price: PRICES[art.source].words(level + 1), every: priceEvery(art, n), most: GROW_MOST[level] };
}

/** Whether spending this much strains the body: null, or { upTo, chance } on a die of 20. */
export function strainOf(state, cost) {
  if (!isOpen(state) || !cost) return null;
  const art = mainArt(state);
  if ((state.mp - cost) / (state.maxMp || 100) >= (art ? EDGE.art : EDGE.none)) return null;
  const upTo = art ? Math.max(1, HURT_UP_TO.arts[LEVEL[art.grade]] - (stageOf(state, art).isDone ? 1 : 0)) : HURT_UP_TO.none;
  return { upTo, chance: upTo / 20 };
}

// ----- Coming by one -----

/** Out of 100 for each grade, by how far the story has come and how hard the thing done was. */
const ODDS = [[64, 28, 7, 1, 0], [45, 35, 15, 4, 1], [28, 36, 24, 9, 3], [12, 30, 33, 18, 7]];
const LINES = { angel: ['jeong', 'bul', 'jeong'], demon: ['ma', 'ma', 'igye'], watcher: ['do', 'do', 'gwi'], human: ['jeong', 'do', 'bul'] };

/** Learns one that is not known yet. Changes the given state; returns the art. */
function draw(state, { depth, lines, number }) {
  const odds = ODDS[Math.min(ODDS.length - 1, depth)];
  let left = number(1) * 100;
  const level = Math.max(0, odds.findIndex(o => (left -= o) < 0));
  const grade = Object.keys(ART_GRADES)[level];
  const line = lines[Math.floor(number(2) * lines.length)];
  const known = heartsOf(state).known;
  const list = HEART_ARTS.filter(a => a.grade === grade && a.line === line && !known.includes(a.id));
  return list[Math.floor(number(3) * list.length)] || null;
}

const MASTER_TRUST = 60;
const subject = word => { const code = word.charCodeAt(word.length - 1) - 0xAC00; return `${word}${code >= 0 && code < 11172 && code % 28 ? '이' : '가'}`; };

function found(c) {
  const { before, after, act, fx, spot } = c;
  const { open } = after.story;
  const hearts = after.story.hearts;
  const number = n => seeded(open.seed, 500000 + before.turn * 10 + n);
  const depth = Math.floor(open.clues.length / 2);
  // Somebody who trusts the player and happens to know one
  const master = type(c, 'talk', 'join') && c.success && after.npcs.find(n => n.id === act.who && n.isAlive && !n.young && n.id !== 'sujeong' && n.trust >= MASTER_TRUST && !hearts.taught.includes(n.id));
  if (master) {
    hearts.taught.push(master.id);
    if (!hearts.known.length || number(4) < 0.5) {
      const art = draw(after, { depth: depth + 1, lines: ['jeong', 'do', 'bul', 'jeong', 'gwi'], number });
      if (art) return { art, how: `${subject(master.name)} 당신의 숨소리를 한참 듣는다. “힘은 있는데 길이 없군요. 그러다 몸이 먼저 무너집니다.” 그리고 자기가 배운 숨 쉬는 법을 처음부터 끝까지 천천히 보여 준다.` };
    }
  }
  const foughtOff = c.success && ['creature', 'siege', 'sent'].includes(fx.eventEnd) && !fx.left;
  const kept = fx.step?.to === 'done';
  const looked = type(c, 'search') && c.success;
  const late = !hearts.known.length && before.turn >= LONG_WITHOUT && c.success && !after.story.open.event;
  if (!foughtOff && !kept && !looked && !late) return null;
  hearts.tries += 1;
  // The first one comes soon; later ones are rarer
  const odds = late ? 1 : hearts.known.length ? (looked ? 0.08 : 0.25) : looked ? 0.3 + hearts.tries * 0.1 : 1;
  if (number(5) >= odds) return null;
  const level = before.story.open.event?.level || 0;
  const lines = spot.gate || fx.eventEnd === 'siege' ? ['igye', 'igye', 'gwi', ...LINES[c.path || 'human']] : LINES[c.path || 'human'];
  const art = draw(after, { depth: depth + (level >= 4 ? 1 : 0), lines, number });
  if (!art) return null;
  const giver = NAMES[Math.floor(number(6) * NAMES.length)];
  return { art, how: foughtOff ? '쓰러진 것의 곁에 먼저 싸우다 간 이의 봇짐이 있다. 기름종이로 여러 번 싼 얇은 책이 나온다.'
    : kept ? `일을 마치고 돌아서는데 ${subject(giver)} 당신을 불러 세운다. “돈으로는 모자란 것 같아서요.” 낡은 책 한 권을 두 손으로 내민다.`
      : !looked ? `길가에 앉아 있던 ${subject(giver)} 당신의 걸음을 보고 손짓한다. “그렇게 숨을 쉬면 오래 못 갑니다.” 품에서 얇은 책을 꺼내 무릎 위에 올려 준다. 고개를 들었을 때는 이미 사람들 틈으로 사라진 뒤다.`
      : '틈새에 손을 넣자 마른 종이가 만져진다. 누군가 찾지 못하게 숨겨 둔 얇은 책이다.' };
}

function learn(state, art) {
  const hearts = state.story.hearts;
  hearts.known.push(art.id);
  if (!hearts.main) hearts.main = art.id;
}

/**
 * What a turn of the open world does to 공력. Changes `after`; returns { deltas, text }.
 * `spot`: where the player is now. `cost`: what was paid for the ability used this turn, 0 for none.
 */
export function settleHearts(before, after, { verdict, roll, text, spot, cost = 0 }) {
  if (!isOpen(before) || !isOpen(after) || verdict?.kind !== 'open') return { deltas: [], text: '' };
  after.story.hearts = structuredClone(heartsOf(after));
  const hearts = after.story.hearts;
  const deltas = [];
  const texts = [];
  const bad = label => deltas.push({ label, kind: 'neg' });
  const art = mainArt(after);
  const level = art ? LEVEL[art.grade] : 0;
  const was = art && stageOf(before, art);
  const c = { before, after, act: verdict.act, fx: verdict.fx, path: verdict.path, success: verdict.success, skill: verdict.skill, roll, text, spot };

  const fills = art && FILL_RULES[art.fill][1](c); // Before the art takes its price, or the price would feed it

  if (cost) {
    const strain = strainOf(before, cost);
    if (strain) {
      const die = 1 + Math.floor(seeded(after.story.open.seed, 400000 + before.turn) * 20);
      const why = `공력을 바닥까지 썼다 · 주사위 ${die}`;
      if (die > strain.upTo) deltas.push({ label: `${why}, 버텼다`, kind: 'div' });
      else if (die === 1) {
        after.mp = 0;
        bad(`${why}, 폭주 · 공력이 모두 흩어짐 ${[hurt(after, HURT * 2), gauge(after, 'stability', '세계 안정', 2)].filter(Boolean).join(', ')}`);
        texts.push('갈 곳을 잃은 힘이 몸 안에서 한꺼번에 터진다. 가까운 유리창이 모두 금 간다. 정신을 차렸을 때 당신은 무릎을 꿇고 있고, 몸은 텅 비어 있다.');
      } else bad(`${why}, 내상 ${hurt(after, HURT)}`);
    }
    if (art && ++hearts.used % priceEvery(art, was.n) === 0) {
      const took = PRICES[art.source].take(after, level + 1);
      if (took) bad(`심법의 대가: ${art.cost} · ${took}`);
    }
  }

  if (fills) {
    hearts.taken += Math.round(amountOf(art, was.n) * (1 + art.growth / 100));
    const more = Math.min(GROW_MOST[level], Math.floor(hearts.taken / GROW_EVERY) * GROW_BY) - hearts.grown;
    if (more > 0) { hearts.grown += more; after.maxMp += more; deltas.push({ label: `최대 공력 +${more}`, kind: 'pos' }); }
    const filled = Math.min(after.maxMp - after.mp, amountOf(art, was.n));
    if (filled > 0) { after.mp += filled; deltas.push({ label: `공력 +${filled} · ${art.name}`, kind: 'pos' }); }
  }

  // Practice: by training, and a little by every use and every filling
  if (art) {
    const train = type(c, 'train') ? trainResult(before, roll) : {};
    const to = practise(art, train.to || was, train.wall ? 0 : cost || fills ? 1 : 0);
    hearts.stages = { ...hearts.stages, [art.id]: to };
    if (train.art) hearts.trained = dayOf(before);
    if (to.n > was.n) deltas.push({ label: `${art.name} ${to.n}성 · 공력 ${savingOf(art, to.n)}% 아낌`, kind: 'pos' });
    else if (train.to && to.points !== was.points) deltas.push({ label: `수련 ${to.points > was.points ? '+' : ''}${to.points - was.points} (${to.points}/${was.need})`, kind: to.points > was.points ? 'pos' : 'neg' });
  }

  const got = found(c);
  if (got) {
    const first = !hearts.main;
    learn(after, got.art);
    deltas.push({ label: `새 심법: ${got.art.name}`, kind: 'pos' });
    texts.push(`── 심법 ──\n\n${got.how}\n\n‘${got.art.name}’. ${got.art.mean}. ${ART_LINES[got.art.line].name}의 ${ART_GRADES[got.art.grade].name} 심법이다.\n\n${first ? '적힌 대로 숨을 쉬어 본다. 몸속을 떠돌던 힘이 처음으로 한 길을 따라 흐른다.' : '지금 익힌 것과는 길이 다르다. 바꾸려면 쌓은 힘의 절반을 흩어야 한다.'}`);
  }
  return { deltas, text: texts.join('\n\n') };
}

/** Uses another art that is known. Half of the 공력 is lost. Returns the same state when that is not possible. */
export function changeArt(state, id) {
  const hearts = heartsOf(state);
  if (!hearts.known.includes(id) || hearts.main === id || state.story.open?.event || state.isEnding) return state;
  const next = structuredClone(state);
  next.story.hearts.main = id;
  next.story.hearts.used = 0;
  const lost = Math.floor(next.mp / 2);
  next.mp -= lost;
  next.log.push({ type: 'system', deltas: [{ label: `심법을 ‘${artById(id).name}’으로 바꿈`, kind: 'div' }, ...(lost ? [{ label: `공력 -${lost}`, kind: 'neg' }] : [])] });
  return next;
}

/** Tells the AI what the player has learned. */
export function heartDirective(state) {
  if (!isOpen(state)) return '';
  const art = mainArt(state);
  return `능력을 쓰는 힘은 ‘공력’이라고 부른다. ${art
    ? `주인공이 익힌 심법은 ‘${art.name}’이고, 이번 행동 전까지 ${art.stages}성 가운데 ${stageOf(state, art).n}성이었다. ${art.mean}. 능력을 쓸 때 이 심법의 느낌이 한 문장쯤 비쳐도 좋다. 대가: ${art.cost}.`
    : '주인공은 아직 심법을 익히지 못해 공력을 제대로 다루지 못한다.'} 성이 오르는 일과 새 심법이나 비급을 얻는 장면은 시스템이 따로 보여 준다. 미리 쓰거나 지어내지 마라.`;
}
