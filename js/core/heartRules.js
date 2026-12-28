// Heart Rules: how a way of raising 공력 (심법) is come by in the open world, and what it does turn by turn.
// Everything is decided here from the state before and after a turn. The AI only tells of it.
import { ART_GRADES, ART_LINES, BREATH_ART, HEART_ARTS } from './heartArts.js?v=1.7.0';
import { booksIn, RARE, findOdds, knowsTrade, loseArt } from './bookTrade.js?v=1.7.0';
import { engravingWords, goodsAt, isOnly, isStall, isTaken, nextMemory, periodOf, soldToOthers } from './engraving.js?v=1.9.0';
import { heirWords } from './heirs.js?v=1.9.0';
import { canChange, CHANGE, CHANGES, changeDc, changesOf, changeSum, EAT, EAT_SIGNS, eatenOf, eatOf, GRADE_FLOW, GRADE_TURN, levelOf, nextChange, roomTimes, shareOut, TURN_COST } from './heartDepths.js?v=1.2.0';
import { HOLLOW } from './pour.js?v=1.1.0';
import { amountOf as powerAmount, changePower, hasPowers, isOpened, openPower, POWERS, powerDirective } from './powers.js?v=1.3.0';
import { seeded } from './soulEngine.js?v=1.9.0';

const BY_ID = new Map([...HEART_ARTS, BREATH_ART].map(a => [a.id, a]));
const LEVEL = Object.fromEntries(Object.keys(ART_GRADES).map((id, i) => [id, i])); // 0 for the lowest grade, 4 for the highest
const PRICE_EVERY = 4; // uses of an ability
const FILLS = [6, 8, 10, 12, 14];
/** On a die of 20: up to this number and the body is hurt. Without an art, and with one of each grade. */
const HURT_UP_TO = { none: 6, arts: [5, 4, 3, 2, 1] };
const EDGE = { none: 0.3, art: 0.12 }; // Less than this part of all 공력 left after a use strains the body
const HURT = 6;

const isOpen = state => Boolean(state.story?.open);
/** What the hero knows of 심법. The default is never kept until something changes. */
export const heartsOf = state => state.story?.hearts || { main: null, known: [], used: 0, taken: 0, grown: 0, taught: [], tries: 0 };
export const artById = id => BY_ID.get(id) || null;
/** How many of an art's three memories have come up. */
export const memoriesOf = (state, art) => heartsOf(state).memories?.[art.id] || 0;
export const mainArt = state => artById(heartsOf(state).main);
/** What has been learned in this game, the one in use first. */
export const knownArts = state => heartsOf(state).known.map(artById).filter(Boolean).sort((a, b) => (b.id === heartsOf(state).main) - (a.id === heartsOf(state).main));

/** What an ability really costs with the art in use. */
export function costOf(state, mpCost) {
  const art = mainArt(state);
  return art && mpCost ? Math.max(1, Math.round(mpCost * (1 - savingNow(state, art) / 100))) : mpCost;
}

// ----- Training: from the first 성 to the last -----

/** At the first 성 an art does half of what the book says, at the last all of it. */
const share = (art, n) => 0.5 + 0.5 * (n - 1) / (art.stages - 1);
export const savingOf = (art, n = art.stages) => Math.round(art.saving * share(art, n));
/** The same with what its changes (변성) have added. */
export const savingNow = (state, art) => savingOf(art, stageOf(state, art).n) + changeSum(state, art).saving;
const amountOf = (art, n = art.stages) => Math.max(1, Math.round(FILLS[LEVEL[art.grade]] * (FILL_RULES[art.fill][2] || 1) * share(art, n)));
const priceEvery = (art, n) => (n >= art.stages ? PRICE_EVERY + 2 : n > art.stages / 2 ? PRICE_EVERY + 1 : PRICE_EVERY);
const needOf = n => 4 + 2 * n;
const isWall = (art, n) => n % 3 === 0 && n < art.stages;
export const TRAIN_HOURS = 4;
export const TRAIN_STAT = { emotion: 'INF', pain: 'VIT', memory: 'SNS', calm: 'SNS', nature: 'ARC', soul: 'ARC' };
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
  const vessel = vesselOf(state);
  if (at.isDone && vessel.isFull && (!vessel.isBeyond || vessel.over >= OVER_MOST)) return { blocked: `그릇이 가득 찼다. 이 심법으로는 더 오를 곳도, 더 담을 곳도 없다.${canChange(art) ? ' 심법이 변할 때가 되었다.' : ''}` };
  if (state.hp <= HEALTHY[at.atWall ? 'wall' : 'train']) return { blocked: '몸이 너무 상했다. 이대로 힘을 돌리면 쓰러진다. 먼저 쉬어야 한다.' };
  return {
    text: at.atWall ? `‘${art.name}’의 ${at.n}성 벽을 넘으려 한다.` : at.isDone ? `‘${art.name}’을 돌려 공력을 쌓는다.` : `자리를 잡고 앉아 ‘${art.name}’을 수련한다.`, tag: 'open', act: { type: 'train' }, roll: true,
    stat: TRAIN_STAT[art.source], dc: 10 + Math.floor(at.n / 2) + (at.atWall ? 3 : 0) + (isTired(state) ? 3 : 0), path: null, foe: null, duel: null,
    note: `${at.atWall ? '벽 넘기' : '수련'} · ${TRAIN_HOURS}시간${isTired(state) ? ' · 오늘은 이미 지쳤다' : ''}`
  };
}
/** Making the body stronger, for an art that is too deep for it. Like trainChoice. */
export function hardenChoice(state) {
  if (!isOpen(state)) return { blocked: '지금은 할 수 없다.' };
  if (state.story.open.event) return { blocked: '눈앞의 일이 먼저다.' };
  if (state.stats.VIT >= 20) return { blocked: '몸은 더 단단해질 수 없다.' };
  if (state.hp <= HEALTHY.train) return { blocked: '몸이 너무 상했다. 먼저 쉬어야 한다.' };
  return {
    text: '숨이 턱에 찰 때까지 몸을 단련한다.', tag: 'open', act: { type: 'train', body: true }, roll: true, stat: 'VIT', dc: 10 + (isTired(state) ? 3 : 0), path: null, foe: null, duel: null,
    note: `단련 · ${TRAIN_HOURS}시간${isTired(state) ? ' · 오늘은 이미 지쳤다' : ''}`
  };
}
export const hardenedOf = state => ({ done: heartsOf(state).hardened || 0, need: HARDEN_NEED });

/** Whether the next training is a trial at a wall: the great moment with the three symbols. */
export const isAtWall = state => { const art = isOpen(state) && mainArt(state); return Boolean(art) && stageOf(state, art).atWall; };
/** The same for the change of an art. `act`: what was chosen. */
export const isTrial = (state, act) => act?.type === 'train' && !act.body && (act.change ? !changeChoice(state).blocked : isAtWall(state));

/** 변성: a full art of the upper grades tries to become something larger. Like trainChoice. */
export function changeChoice(state) {
  const art = isOpen(state) && mainArt(state);
  if (!art) return { blocked: '익힌 심법이 없다.' };
  if (levelOf(art) > 3) return { blocked: '이 심법은 끝이 없어 변할 까닭이 없다.' };
  if (!canChange(art)) return { blocked: '이 심법은 여기까지다. 상급부터만 스스로 변한다.' };
  if (state.story.open.event) return { blocked: '눈앞의 일이 먼저다.' };
  const at = stageOf(state, art);
  if (!at.isDone) return { blocked: `${at.most}성까지 익혀야 변할 수 있다.` };
  const vessel = vesselOf(state);
  if (!vessel.isFull) return { blocked: '한계까지 가득 차야 변할 수 있다.' };
  if (state.hp <= CHANGE.hp) return { blocked: '몸이 너무 상했다. 먼저 쉬어야 한다.' };
  return {
    text: `‘${art.name}’의 변성을 받아들인다.`, tag: 'open', act: { type: 'train', change: true }, roll: true, stat: TRAIN_STAT[art.source],
    dc: changeDc(state, art) + (isTired(state) ? 3 : 0) + Math.ceil(vessel.short / 2), path: null, foe: null, duel: null, note: `변성 · ${TRAIN_HOURS}시간${isTired(state) ? ' · 오늘은 이미 지쳤다' : ''}`
  };
}
/** What can be chosen for an act of training: see trainChoice, hardenChoice and changeChoice. */
export const choiceFor = (state, act) => (act.body ? hardenChoice : act.change ? changeChoice : trainChoice)(state);

/** What a training brings: { art, from, to, wall, tell }, `to` being { n, points }. Changes nothing. */
export function trainResult(state, roll, act = {}) {
  if (act.change) {
    const { blocked } = changeChoice(state);
    if (blocked || !roll) return { tell: blocked || '잠시 앉아 숨을 고른다.' };
    const art = mainArt(state);
    if (!roll.outcome.includes('success')) return { change: null, tell: `가득 찬 힘이 껍데기를 두드린다. 금이 갔다가, 도로 붙는다. ‘${art.name}’은 아직 변하려 하지 않는다. 귀에서 피가 흐른다.` };
    const id = nextChange(state);
    return { change: id, tell: `그릇이 깨진다. 이번에는 힘이 쏟아지지 않는다. 깨진 자리마다 더 넓은 벽이 자라난다. ${CHANGES[id].words} ‘${art.name}’은 이제 책에 적힌 그 심법이 아니다.` };
  }
  if (act.body) {
    const { blocked } = hardenChoice(state);
    if (blocked || !roll) return { tell: blocked || '잠시 앉아 숨을 고른다.' };
    return { body: roll.outcome.includes('success') && !isTired(state) ? 1 : 0, tell: roll.outcome.includes('success') ? '계단을 오르내리고, 돌을 옮기고, 엎드려 바닥을 민다. 팔이 떨려도 멈추지 않는다. 몸은 거짓말을 하지 않는다.' : '얼마 못 가 다리가 풀린다. 오늘은 몸이 말을 듣지 않는다.' };
  }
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
      return { art, from, to, wall: true, won, tell: `막혀 있던 곳이 터진다. 오래 두드리던 문이 안쪽에서 열리는 것 같다. 힘이 가 본 적 없는 길로 흐르고, 숨 한 번이 끝없이 길어진다. ‘${art.name}’ ${to.n}성. 벽을 넘었다.` };
    }
    const lost = luck === 'triple' ? 0 : Math.ceil(at.need / (luck === 'pair' ? 6 : 3));
    return { art, from, to: { n: at.n, points: at.points - lost }, wall: true, tell: `벽은 꿈쩍도 하지 않는다. 밀어 올린 힘이 되돌아와 가슴을 친다. 입안에 피 맛이 돈다. ‘${art.name}’은 아직 ${at.n}성이다.` };
  }
  if (at.isDone) return { art, from, to: from, wall: false, won, tell: won ? '이미 끝까지 아는 길을 천천히 다시 걷는다. 숨 한 번마다 힘이 한 겹씩 쌓인다.' : '아는 길인데도 자꾸 발을 헛디딘다. 쌓인 것이 적다.' };
  const gain = won ? (roll.outcome === 'crit_success' ? 10 : 7) : roll.outcome === 'crit_fail' ? 0 : 2;
  const to = practise(art, from, isTired(state) ? Math.ceil(gain / 2) : gain);
  const reached = to.n > at.n ? ` 어느 순간 숨이 한 단 깊어진다. ‘${art.name}’ ${to.n}성에 올랐다.` : '';
  const now = stageOf({ ...state, story: { ...state.story, hearts: { ...state.story.hearts, stages: { [art.id]: to } } } }, art);
  return { art, from, to, wall: false, won, tell: `${won ? `네 시간을 앉아 책에 적힌 대로 숨을 돌린다. ${art.isSignature ? '' : `${art.text.split('. ').at(-1)} `}흩어져 있던 힘이 조금씩 한 길로 모인다.` : '숨이 자꾸 끊긴다. 딴생각이 끼어들 때마다 모으던 힘이 흩어진다. 네 시간이 지났지만 얻은 것은 적다.'}${reached}${now.atWall ? ` 그리고 ${to.n}성의 끝에서 벽을 만난다. 여기서부터는 앉아 있는 것만으로는 넘을 수 없다.` : ''}` };
}

// ----- What has been stored, and how much an art can hold -----

/** 공력 stored over time. An art of the highest grade has no end. The middle grade differs from art to art. */
const LIMITS = [2000, 7000, 30000, 60000, null];
/** The same for the player: every change has doubled it. */
export const limitIn = (state, art) => { const limit = limitOf(art); return limit && limit * roomTimes(state, art); };
export function limitOf(art) {
  const level = LEVEL[art.grade];
  return level === 1 ? LIMITS[1] + 500 * ([...art.id].reduce((sum, c) => sum + c.codePointAt(0), 0) % 7) : LIMITS[level];
}
const WARNINGS = 2; // The deepest backflow only warns, this many times
const VIT_NEEDED = [8, 10, 12, 14, 16];
const OVER_MOST = 0.5; // Past the limit there is room for half as much again
const KEPT = 0.8; // of what is stored, when the art is changed
const HARDEN_NEED = 3; // Good days of hardening for one more 내구
const speedOf = art => (1 + LEVEL[art.grade] * 1.5) * (1 + art.growth / 100);
const STORE = { fill: 10, train: 120, poor: 30 };
/** What is stored makes the bar longer, less and less. */
export const growthAt = stored => Math.floor(Math.sqrt(stored / 60000) * 20) * 2;

/** Games from before there were limits have only what was taken in. */
const storedOf = (hearts, art) => hearts.stored ?? Math.min(limitOf(art) ?? Infinity, Math.round((hearts.taken || 0) * STORE.fill * speedOf(art)));

/**
 * How full the player is: { stored, limit, over, isFull, isBeyond, need, short, by, risk }. `limit` null: no end.
 * `isDeadly`: warned twice already, and as far past the limit again: turning back now kills.
 * `over`: the part above the limit, 0 to 0.5. `short`: 내구 missing for this art. `by`: strength from going beyond. `risk`: of every use.
 */
export function vesselOf(state) {
  const art = isOpen(state) && mainArt(state);
  if (!art) return null;
  const hearts = heartsOf(state);
  const stored = storedOf(hearts, art);
  const limit = limitIn(state, art);
  const over = limit ? Math.max(0, Math.round((stored / limit - 1) * 1e4) / 1e4) : 0;
  const need = VIT_NEEDED[LEVEL[art.grade]];
  const short = Math.max(0, need - (state.stats?.VIT ?? need));
  const upTo = over > 0 ? Math.min(12, 1 + Math.floor(over * 10) + Math.ceil(short / 2)) : 0;
  return { stored, limit, over, isFull: limit !== null && stored >= limit, isBeyond: hearts.beyond === art.id, need, short, by: over >= 0.25 ? 2 : over > 0 ? 1 : 0, upTo, risk: upTo / 20, warned: hearts.warned || 0, isDeadly: severityOf(over) === 'fall' && hearts.warned >= WARNINGS };
}

/** Goes on past the limit, or stops and lets go of what is too much. Returns the same state when that is not possible. */
export function setBeyond(state, isOn) {
  const vessel = vesselOf(state);
  if (!vessel || vessel.isBeyond === isOn || (isOn && !vessel.isFull) || state.story.open.event || state.isEnding) return state;
  const next = structuredClone(state);
  const { hearts } = next.story;
  hearts.beyond = isOn ? hearts.main : null;
  hearts.stored = isOn ? vessel.stored : Math.min(vessel.stored, vessel.limit);
  next.log.push({ type: 'system', deltas: [{ label: isOn ? '한계를 넘기로 했다. 이제부터 힘을 쓸 때마다 역류할 수 있다' : '넘친 힘을 흩고 한계 안으로 돌아왔다', kind: isOn ? 'neg' : 'div' }] });
  return next;
}

/** How bad it is when the force turns back, by how far past the limit: 'hurt', 'burst' or 'fall'. */
export const severityOf = over => (over < 0.2 ? 'hurt' : over < 0.4 ? 'burst' : 'fall');

/** The force turns back on the body. Changes the given state; returns the words. Kills only one who was warned twice and went as far again. */
function turnBack(state, art, { over, limit, isDeadly }) {
  const { hearts } = state.story;
  const lose = to => { hearts.stored = Math.min(hearts.stored, Math.round(to)); };
  const severity = severityOf(over);
  if (isDeadly) { state.hp = 0; return ['역류, 그릇이 깨짐', '', '두 번 들은 소리다. 안에서 금이 가는 소리. 이번에는 멎지 않는다. 가득하던 힘이 한꺼번에 빛이 되어 빠져나가고, 당신은 그 빛 속에서 누군가의 작은 손을 본 것 같다고 생각한다.']; }
  if (severity === 'hurt') { lose(hearts.stored * 0.95); return ['역류, 내상', hurt(state, 8), '']; }
  const hurtBy = [hurt(state, 12), gauge(state, 'stability', '세계 안정', 2)].filter(Boolean).join(', ');
  state.mp = 0;
  if (severity === 'burst') { lose(limit); return ['역류, 폭주 · 공력이 모두 흩어짐', hurtBy, '담을 수 없는 힘이 왔던 길을 거꾸로 달린다. 핏줄이 하나씩 끊어지는 소리가 난다. 넘쳤던 힘이 모두 빠져나간 뒤에야 숨이 돌아온다.']; }
  const { n } = stageOf(state, art);
  lose(limit * 0.9);
  hearts.warned = (hearts.warned || 0) + 1;
  hearts.beyond = null;
  if (n > 1) hearts.stages = { ...hearts.stages, [art.id]: { n: n - 1, points: 0 } };
  return [`역류, 경지 하락 · ${art.name} ${Math.max(1, n - 1)}성`, hurtBy, `그릇이 깨진다. 몸 안에 세워 둔 것이 한 층 무너져 내린다. 어제까지 되던 숨이 되지 않는다. 다시 쌓아야 한다. 그래도 살아 있다.${hearts.warned === 1 ? ' 몸이 분명하게 말한다. 여기까지 다시 오지 말라고.' : ' 이번이 마지막이었다는 것을 안다. 한 번 더 이 깊이까지 오면, 돌아가지 못한다.'}`];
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
  return { fill: FILL_RULES[art.fill][0], amount: amountOf(art, n), saving: savingOf(art, n), price: PRICES[art.source].words(level + 1), every: priceEvery(art, n), limit: limitOf(art), most: limitOf(art) && growthAt(limitOf(art)), vit: VIT_NEEDED[level] };
}

/** Whether spending this much strains the body: null, or { upTo, chance } on a die of 20. */
export function strainOf(state, cost) {
  if (!isOpen(state) || !cost) return null;
  const art = mainArt(state);
  if ((state.mp - cost) / (state.maxMp || 1) >= (art ? EDGE.art : EDGE.none)) return null;
  const upTo = art ? Math.max(1, HURT_UP_TO.arts[LEVEL[art.grade]] - (stageOf(state, art).isDone ? 1 : 0)) + Math.ceil(vesselOf(state).short / 2) : HURT_UP_TO.none;
  const most = Math.min(20, upTo + (cost > state.mp ? HOLLOW.strain : 0)); // Reaching for what is not there
  return { upTo: most, chance: most / 20 };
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
  const list = HEART_ARTS.filter(a => a.grade === grade && a.line === line && !isTaken(state, a.id));
  return list[Math.floor(number(3) * list.length)] || null;
}

const subject = word => { const code = word.charCodeAt(word.length - 1) - 0xAC00; return `${word}${code >= 0 && code < 11172 && code % 28 ? '이' : '가'}`; };

function found(c) {
  const { before, after, act, fx, spot } = c;
  const { open } = after.story;
  const hearts = after.story.hearts;
  const number = n => seeded(open.seed, 500000 + before.turn * 10 + n);
  const depth = Math.floor(open.clues.length / 2);
  // Somebody who trusts the player and happens to know one
  const master = type(c, 'talk', 'join') && c.success && after.npcs.find(n => n.id === act.who && n.isAlive && !n.young && n.id !== 'sujeong' && n.trust >= RARE.TRUST && !hearts.taught.includes(n.id));
  if (master) {
    hearts.taught.push(master.id);
    if (number(4) < (booksIn(hearts) ? RARE.TOLD_AGAIN : RARE.TOLD)) {
      const art = draw(after, { depth: depth + 1, lines: ['jeong', 'do', 'bul', 'jeong', 'gwi'], number });
      if (art) return { art, isTold: true, how: `${subject(master.name)} 당신의 숨소리를 한참 듣는다. “힘은 있는데 길이 없군요. 그러다 몸이 먼저 무너집니다.” 그리고 자기가 배운 숨 쉬는 법을 처음부터 끝까지 천천히 보여 준다.${isOnly(art) ? ' 다 보여 주고 나서 손끝이 떨린다. 이제 그 숨은 그 사람에게 없다. “하나뿐인 것이라서요. 제게는 충분히 오래 있었습니다.”' : ''}` };
    }
  }
  const foughtOff = c.success && ['creature', 'siege', 'sent'].includes(fx.eventEnd) && !fx.left;
  const looked = type(c, 'search') && c.success && (spot.gate || spot.danger >= 2); // Nobody leaves such a book lying where people live
  if (!foughtOff && !looked) return null;
  hearts.tries += 1;
  if (number(5) >= findOdds(hearts.tries, booksIn(hearts) > 0)) return null;
  const level = before.story.open.event?.level || 0;
  const lines = spot.gate || fx.eventEnd === 'siege' ? ['igye', 'igye', 'gwi', ...LINES[c.path || 'human']] : LINES[c.path || 'human'];
  const art = draw(after, { depth: depth + (level >= 4 ? 1 : 0), lines, number });
  if (!art) return null;
  return { art, how: foughtOff ? '쓰러진 것의 곁에 먼저 싸우다 간 이의 봇짐이 있다. 기름종이로 여러 번 싼 얇은 책이 나온다. 그 사람은 죽는 순간까지 이것을 품고 있었다.'
    : '무너진 틈새에 손을 넣자 마른 종이가 만져진다. 누군가 목숨을 걸고 숨겨 둔 얇은 책이다.' };
}

const PASSED = '글자가 하나씩 종이에서 떨어져 손등으로 옮겨 온다. 마지막 장을 넘겼을 때 책은 빈 종이가 되어 있다. 각인은 한 사람에게만 머문다.';
const FIRST = '적힌 대로 숨을 쉬어 본다. 몸속을 떠돌던 힘이 처음으로 한 길을 따라 흐른다.';
const ANOTHER = '지금 익힌 것과는 길이 다르다. 바꾸려면 쌓은 힘의 절반을 흩어야 한다.';

/** The book from under the temple. Changes the given state; returns badges. */
export function learnBreath(state) {
  const hearts = state.story.hearts = structuredClone(heartsOf(state));
  if (hearts.known.includes(BREATH_ART.id)) return [];
  const isNew = !isOpened(state, 'inner');
  learn(state, BREATH_ART);
  return [{ label: `전승 심법 《${BREATH_ART.name}》을 익힘`, kind: 'div' }, ...(isNew && isOpened(state, 'inner') ? [{ label: `공력이 열림 · ${powerAmount(state, 'inner').max}`, kind: 'div' }] : [])];
}

function learn(state, art) {
  const hearts = state.story.hearts;
  hearts.known.push(art.id);
  if (!hearts.main) hearts.main = art.id;
  openPower(state, 'inner'); // The first art is where 공력 begins
}

/**
 * What a turn of the open world does to 공력. Changes `after`; returns { deltas, text }.
 * `spot`: where the player is now. `cost`: what was paid for the ability used this turn, 0 for none. `wielded`: the ability on 공력 used this turn, in a duel too.
 */
export function settleHearts(before, after, { verdict, roll, text, spot, cost = 0, wielded = null }) {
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

  const trained = type(c, 'train') ? trainResult(before, roll, c.act) : {};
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

  if (wielded) eat({ before, after, art, rank: wielded.rank, deltas, texts });
  const healed = c.fx.rest && c.fx.rest !== 'little' ? EAT.rest : trained.won ? EAT.train : 0;
  if (healed && eatenOf(after)) { const from = eatenOf(after); hearts.eaten = Math.max(0, from - healed); deltas.push({ label: `잠식 ${hearts.eaten - from} (${hearts.eaten}/${EAT.most})`, kind: 'pos' }); }
  const flow = art && before.story.open.event?.foe && type(c, 'event', 'fight') ? Math.min(after.maxMp - after.mp, GRADE_FLOW[level]) : 0;
  if (flow > 0) { after.mp += flow; deltas.push({ label: `공력 +${flow} · 싸우는 동안에도 돈다`, kind: 'pos' }); }

  if (fills) {
    const filled = Math.min(after.maxMp - after.mp, Math.round(amountOf(art, was.n) * (1 + changeSum(before, art).fill / 100)));
    if (filled > 0) { after.mp += filled; deltas.push({ label: `공력 +${filled} · ${art.name}`, kind: 'pos' }); }
  }

  // Practice: by training, and a little by every use and every filling
  if (art) {
    const train = trained;
    const to = practise(art, train.to || was, train.wall ? 0 : cost || fills ? 1 : 0);
    hearts.stages = { ...hearts.stages, [art.id]: to };
    if (to.n > was.n) deltas.push({ label: `${art.name} ${to.n}성 · 공력 ${savingNow(after, art)}% 아낌`, kind: 'pos' });
    else if (train.to && to.points !== was.points) deltas.push({ label: `수련 ${to.points > was.points ? '+' : ''}${to.points - was.points} (${to.points}/${was.need})`, kind: to.points > was.points ? 'pos' : 'neg' });
  }

  if (art) storeUp({ before, after, art, deltas, texts, trained, fills, cost, n: was.n });
  if (trained.change !== undefined) settleChange(after, art, trained.change, deltas);
  if (trained.body) {
    hearts.hardened = (hearts.hardened || 0) + 1;
    if (hearts.hardened >= HARDEN_NEED) { hearts.hardened = 0; after.stats.VIT = Math.min(20, after.stats.VIT + 1); deltas.push({ label: '내구 +1', kind: 'pos' }); }
    else deltas.push({ label: `단련 ${hearts.hardened}/${HARDEN_NEED}`, kind: 'pos' });
  }
  if (trained.art || trained.body !== undefined || trained.change !== undefined) hearts.trained = dayOf(before);

  if (c.fx.heir?.got) {
    const line = artById(c.fx.heir.got);
    learn(after, line);
    deltas.push({ label: `일인전승을 이어받음: ${line.name}`, kind: 'div' });
    texts.push(`── 일인전승 ──\n\n${heirWords(line)}`);
  }
  if (c.fx.deal && isStall(spot)) lookAt(after, spot, periodOf(before.story.open));
  if (c.fx.deal) settleDeal(after, c.fx.deal, deltas, texts);
  const now = mainArt(after);
  const memory = now && after.hp > 0 && (cost || fills || trained.art) && nextMemory(now, stageOf(after, now).n, hearts.memories?.[now.id]);
  if (memory) {
    hearts.memories = { ...hearts.memories, [now.id]: memory.number };
    texts.push(memory.text);
    const felt = !memory.by ? '' : memory.gauge === 'hp' ? heal(after, memory.by) : rise(after, memory.gauge, memory.label, memory.by);
    deltas.push({ label: `새겨진 기억 ${memory.number}/3 · ${memory.feeling}${felt ? ` · ${felt}` : ''}`, kind: 'div' });
  }
  for (const id of soldToOthers(hearts, after.story.open)) {
    hearts.gone = [...(hearts.gone || []), id];
    deltas.push({ label: `붉은 시장의 ‘${artById(id).name}’은 다른 사람에게 새겨졌다`, kind: 'div' });
  }
  if (hearts.stall && hearts.stall.period < periodOf(after.story.open)) delete hearts.stall;
  if (isStall(spot) && knowsTrade(after)) lookAt(after, spot);

  const got = found(c);
  if (got) {
    const first = !hearts.main;
    learn(after, got.art);
    deltas.push({ label: `새 심법: ${got.art.name}`, kind: 'pos' });
    texts.push(`── 심법 ──\n\n${got.how}\n\n‘${got.art.name}’. ${got.art.mean}. ${ART_LINES[got.art.line].name}의 ${ART_GRADES[got.art.grade].name} 심법이다.\n\n${got.isTold ? '' : `${PASSED}\n\n`}${first ? FIRST : ANOTHER}`);
  }
  return { deltas, text: texts.join('\n\n') };
}

const heal = (s, by) => { const was = s.hp; s.hp = Math.min(s.maxHp, was + by); return was === s.hp ? '' : `체력 +${s.hp - was}`; };
const rise = (s, key, label, by) => { const was = s.story[key]; s.story[key] = Math.min(100, Math.max(0, was + by)); return was === s.story[key] ? '' : `${label} ${step(s.story[key] - was)}`; };

/** Remembers the stall the player stands at, so that what is sold to others in the meantime is really gone. */
function lookAt(state, spot, period = periodOf(state.story.open)) {
  const { hearts, open } = state.story;
  const key = `${spot.id}@${period}`;
  if (hearts.stall?.key !== key) hearts.stall = { key, period, ids: goodsAt(open.seed, spot.id, period).map(g => g.id) };
}

/** An engraving goes from one to another. Changes the given state. */
function settleDeal(state, { how, art: id, success }, deltas, texts) {
  const { hearts } = state.story;
  const art = artById(id);
  const mark = key => { hearts.stall = { ...hearts.stall, [key]: [...(hearts.stall?.[key] || []), id] }; };
  if (how === 'sell') {
    loseArt(hearts, id);
    deltas.push({ label: `각인을 넘김: ${art.name}`, kind: 'neg' });
  } else if (how === 'ask') {
    mark('tried');
    if (success) { mark('heard'); deltas.push({ label: `사연을 들음 · ‘${art.name}’의 값이 내렸다`, kind: 'pos' }); }
  } else if (how === 'steal' && !success) {
    hearts.stall = { ...hearts.stall, shut: true };
    deltas.push({ label: '뒷방이 문을 닫음', kind: 'neg' });
  } else {
    const first = !hearts.main;
    learn(state, art);
    deltas.push({ label: `새 심법: ${art.name}`, kind: 'pos' });
    texts.push(`── 심법 ──\n\n‘${art.name}’. ${art.mean}. ${ART_LINES[art.line].name}의 ${ART_GRADES[art.grade].name} 심법이다.\n\n${PASSED}\n\n${first ? FIRST : ANOTHER}`);
  }
}

/** What this turn adds to what is stored, up to the limit or beyond it. Changes `after`. */
function storeUp({ before, after, art, deltas, texts, trained, fills, cost, n }) {
  const { hearts } = after.story;
  const was = vesselOf(before);
  if (!was) return; // Learned on this very turn
  const { limit, isBeyond } = was;
  hearts.stored = was.stored;
  // First the danger of what was there already, for every use and every training
  const die = 1 + Math.floor(seeded(after.story.open.seed, 600000 + before.turn) * 20);
  if (was.upTo && (cost || trained.art) && die <= was.upTo) {
    const [name, hurtBy, text] = turnBack(after, art, was);
    deltas.push({ label: `한계를 넘은 힘 · 주사위 ${die}, ${name} ${hurtBy}`.trim(), kind: 'neg' });
    if (text) texts.push(text);
    return;
  }
  const trainGain = trained.art ? (trained.won ? STORE.train : STORE.poor) * (isTired(before) ? 0.5 : 1) : 0;
  const more = Math.round(((fills ? amountOf(art, n) * (1 + changeSum(before, art).fill / 100) * STORE.fill : 0) + trainGain) * speedOf(art));
  if (more > 0) {
    const most = limit === null ? Infinity : isBeyond ? limit * (1 + OVER_MOST) : Math.max(limit, was.stored);
    hearts.stored = Math.min(most, was.stored + more);
    const got = hearts.stored - was.stored;
    if (got > 0) deltas.push({ label: `쌓은 공력 +${got.toLocaleString('ko-KR')}`, kind: 'pos' });
  }
  const longer = growthAt(hearts.stored) - hearts.grown;
  if (longer > 0) { hearts.grown += longer; after.maxMp += longer; deltas.push({ label: `최대 공력 +${longer}`, kind: 'pos' }); }
  if (limit !== null && hearts.stored >= limit && hearts.full !== art.id) {
    hearts.full = art.id;
    deltas.push({ label: `${art.name}의 한계 ${limit.toLocaleString('ko-KR')}에 닿음`, kind: 'div' });
    texts.push(`── 한계 ──\n\n숨을 들이켜도 더는 들어오지 않는다. 그릇이 찼다. ‘${art.name}’을 만든 사람도 여기까지였을 것이다.\n\n${canChange(art) ? '그런데 가득 찬 힘이 가만히 있지 않는다. 안쪽에서 무언가가 껍데기를 두드린다. 이 심법은 끝까지 익힌 사람의 몸에서 다른 것으로 변할 수 있다.\n\n' : ''}여기서 멈출 수도 있다. 더 깊은 심법을 찾아 떠날 수도 있다. 아니면, 깨질 것을 알면서도 더 부을 수도 있다.`);
  }
}

/** An art becomes something larger, or loses a little of what it held. Changes `state`. */
function settleChange(state, art, id, deltas) {
  const { hearts } = state.story;
  if (!id) {
    const was = vesselOf(state).stored;
    hearts.stored = Math.round(was * (1 - CHANGE.lost));
    deltas.push({ label: `변성 실패 · 쌓은 공력 ${(hearts.stored - was).toLocaleString('ko-KR')}`, kind: 'neg' });
    return;
  }
  hearts.changes = { ...hearts.changes, [art.id]: [...changesOf(state, art), id] };
  Object.assign(hearts, { full: null, beyond: null });
  const n = changesOf(state, art).length;
  const isFelt = changesOf(state, art).filter(x => x === id).length <= CHANGE.counts;
  deltas.push({ label: `${art.name} ${n}번째 변성 · ${CHANGES[id].name} · 한계 ${limitIn(state, art).toLocaleString('ko-KR')}`, kind: 'div' });
  if (isFelt) deltas.push({ label: CHANGES[id].about, kind: 'pos' });
}

/** 잠식: what a technique too great for the art takes, from 귀력 first and then from the body. Changes `after`. Never kills. */
function eat({ before, after, art, rank, deltas, texts }) {
  const { hearts } = after.story;
  const by = eatOf(rank, art);
  if (!by) return;
  const { ghost, body } = shareOut(by, hasPowers(after) ? powerAmount(after, 'ghost').now : 0);
  if (ghost) { changePower(after, 'ghost', -ghost); deltas.push({ label: `경전이 잠식을 대신 받음 · 귀력 -${ghost}`, kind: 'neg' }); }
  if (!hearts.held) { hearts.held = true; texts.push(`‘${art ? art.name : '심법 없는 몸'}’으로는 담을 수 없는 힘이다. 검은 것이 손목을 타고 오르다가, 품 안의 칠혼기록경 앞에서 멈춘다. 책장이 저절로 한 장 넘어간다. 경전이 대신 받아 주고 있다. 언제까지일지는 모른다.`); }
  if (!body) return;
  const was = eatenOf(before);
  hearts.eaten = Math.min(EAT.most, was + body);
  deltas.push({ label: `잠식 +${hearts.eaten - was} (${hearts.eaten}/${EAT.most}) · 귀력이 바닥나 몸이 받음`, kind: 'neg' });
  for (const [mark, words] of EAT_SIGNS) if (was < mark && hearts.eaten >= mark) texts.push(`── 잠식 ──\n\n${words}`);
  if (hearts.eaten < EAT.most) return;
  hearts.eaten = EAT.after;
  const took = [hurt(after, after.hp - 1), gauge(after, 'stability', '세계 안정', 5), gauge(after, 'bond', '딸과의 유대', 5)].filter(Boolean).join(', ');
  after.mp = 0;
  deltas.push({ label: `몸을 빼앗겼다 · ${took}, 공력이 모두 흩어짐`, kind: 'neg' });
  texts.push('── 잠식 ──\n\n얼마 동안인지 모른다. 정신이 들었을 때 당신은 모르는 벽 앞에 서 있고, 벽에는 손톱자국이 가득하다. 손톱은 당신의 것이다. 품속의 경전이 뜨겁다. 그것이 당신을 도로 끌고 왔다.');
}

/** 공력 of an upper grade becomes 귀력 or 마력: { cost, gain } or { blocked }. */
export function turnInto(state, id) {
  const art = isOpen(state) && mainArt(state);
  const gain = GRADE_TURN[levelOf(art || null)] || 0;
  if (!gain || !hasPowers(state)) return { blocked: '상급 심법부터 할 수 있다.' };
  if (!['ghost', 'mana'].includes(id) || !isOpened(state, id)) return { blocked: `${POWERS[id]?.name || '그 힘'}이 아직 열리지 않았다.` };
  const { now, max } = powerAmount(state, id);
  if (now >= max) return { blocked: `${POWERS[id].name}이 이미 가득하다.` };
  if (state.mp < TURN_COST) return { blocked: `공력이 ${TURN_COST}은 있어야 한다.` };
  if (state.story.duel || state.isEnding) return { blocked: '지금은 할 수 없다.' };
  return { cost: TURN_COST, gain: Math.min(gain, max - now) };
}
/** Does it. Returns the same state when that is not possible. */
export function turnPower(state, id) {
  const { blocked, cost, gain } = turnInto(state, id);
  if (blocked) return state;
  const next = structuredClone(state);
  next.mp -= cost;
  changePower(next, id, gain);
  next.log.push({ type: 'system', deltas: [{ label: `공력 -${cost}`, kind: 'neg' }, { label: `${POWERS[id].name} +${gain}`, kind: 'pos' }] });
  return next;
}

/** Uses another art that is known. Half of the 공력 is lost, and a part of what is stored. Returns the same state when that is not possible. */
export function changeArt(state, id) {
  const hearts = heartsOf(state);
  if (!hearts.known.includes(id) || hearts.main === id || state.story.open?.event || state.isEnding) return state;
  const next = structuredClone(state);
  next.story.hearts.main = id;
  next.story.hearts.used = 0;
  next.story.hearts.color = Math.round((hearts.color || 0) / 2);
  const { stored } = vesselOf(state);
  const isKept = Boolean(artById(hearts.main)?.isKept);
  const kept = Math.min(limitIn(state, artById(id)) ?? Infinity, Math.round(stored * (isKept ? 1 : KEPT)));
  Object.assign(next.story.hearts, { stored: kept, beyond: null, full: null });
  const lost = isKept ? 0 : Math.floor(next.mp / 2);
  next.mp -= lost;
  next.log.push({ type: 'system', deltas: [{ label: `심법을 ‘${artById(id).name}’으로 바꿈`, kind: 'div' }, ...(lost ? [{ label: `공력 -${lost}`, kind: 'neg' }] : []), ...(stored > kept ? [{ label: `쌓은 공력 -${(stored - kept).toLocaleString('ko-KR')}`, kind: 'neg' }] : [])] });
  return next;
}

function depthWords(state, art) {
  const list = art ? changesOf(state, art) : [];
  const eaten = eatenOf(state);
  return `${list.length ? ` 이 심법은 ${list.length}번 변해 ‘${CHANGES[list.at(-1)].name}’의 성질을 띤다. ${CHANGES[list.at(-1)].words}` : ''}${eaten >= 25 ? ` 주인공은 담지 못할 힘에 잠식되고 있다(${eaten}/100). ${eaten >= 75 ? '검은 것이 팔꿈치를 넘었고 자기 몸이 남의 것 같다' : eaten >= 50 ? '손이 자기보다 먼저 움직인다' : '손톱 밑이 검고 자꾸 뒤를 돌아본다'}. 짧게 비치기만 하고, 심해지거나 낫게 하지 마라.` : ''}`;
}
function vesselWords(state) {
  const { isFull, over, short } = vesselOf(state);
  return `${over ? ' 주인공은 이 심법이 담을 수 있는 한계를 넘겼다. 힘은 세졌지만 몸이 금 간 그릇처럼 위태롭다.' : isFull ? ' 이 심법으로 담을 수 있는 공력은 가득 찼다.' : ''}${short ? ' 이 심법은 아직 몸이 따라가기 벅차다.' : ''}`;
}

/** Tells the AI what the player has learned. */
export function heartDirective(state) {
  if (!isOpen(state)) return '';
  const art = mainArt(state);
  return `${powerDirective(state, Boolean(GRADE_TURN[levelOf(art)])) || '능력을 쓰는 힘은 ‘공력’이라고 부른다.'} ${art
    ? `주인공이 익힌 심법은 ‘${art.name}’이고, 이번 행동 전까지 ${art.stages}성 가운데 ${stageOf(state, art).n}성이었다. ${art.mean}. 능력을 쓸 때 이 심법의 느낌이 한 문장쯤 비쳐도 좋다. 대가: ${art.cost}.${vesselWords(state)}${engravingWords(state, art)}`
    : '주인공은 아직 심법을 익히지 못해 공력을 제대로 다루지 못한다.'}${depthWords(state, art)} 성이 오르는 일과 새 심법이나 비급을 얻는 장면은 시스템이 따로 보여 준다. 미리 쓰거나 지어내지 마라.`;
}
