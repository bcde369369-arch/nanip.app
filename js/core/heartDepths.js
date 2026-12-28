// Heart Depths: what the grade of a 심법 means beyond its numbers. Only rules and words; heartRules.js puts them to use.
// 변성: an art of the upper grades changes when it is full, and holds twice as much. 잠식: a technique too great for the art eats the one who uses it.
import { ART_GRADES } from './heartArts.js?v=1.7.0';

const GRADES = Object.keys(ART_GRADES);
export const levelOf = art => (art ? GRADES.indexOf(art.grade) : -1); // 0 for the lowest grade, 4 for the highest, -1 without an art

// ----- What each grade can do -----

/** By level. `flow`: 공력 that comes back in every turn of a fight. `turn`: what 20 of 공력 become in another power. */
export const GRADE_FLOW = [0, 3, 4, 5, 6];
export const GRADE_TURN = [0, 0, 10, 14, 20];
export const TURN_COST = 20;
/** From this level what has no body can be cut. */
export const CUTS_FROM = 3;
export const THIN = { by: -2, cut: 1 };
export const GRADE_GIFTS = [
  { from: 1, name: '도는 공력', about: '싸우는 동안에도 공력이 조금씩 돌아온다' },
  { from: 2, name: '바꾸는 공력', about: '공력을 귀력이나 마력으로 바꾼다' },
  { from: CUTS_FROM, name: '형체 없는 것을 베는 힘', about: '몸이 없는 상대에게도 무공이 닿는다' }
];
export const giftsOf = art => GRADE_GIFTS.filter(g => g.from <= levelOf(art));

// ----- 변성: an art that is full becomes something larger -----

/** `first`: the difficulty of the first, `more` for each one after it. `lost`: the part of what is stored that a failure costs. */
export const CHANGE = { first: 15, more: 2, hardest: 21, times: 2, lost: 0.05, counts: 2, hp: 25 };
/** What it becomes follows from how the player has lived. Each counts twice at most; the room doubles every time. */
export const CHANGES = {
  angel: { name: '감싸는 숨', fill: 20, saving: 0, by: 0, about: '공력이 차는 양 +20%', words: '지켜 온 사람들의 숨소리가 당신의 숨에 섞인다. 힘은 밖으로 나가지 않고 둘레를 감싼다.' },
  demon: { name: '누르는 숨', fill: 0, saving: 0, by: 1, about: '무공 보정 +1', words: '짓밟고 온 길이 한 줄로 이어진다. 숨을 내쉬자 방 안의 물건이 모두 바닥으로 한 뼘 눌린다.' },
  watcher: { name: '비껴가는 숨', fill: 0, saving: 4, by: 0, about: '무공에 드는 공력 4% 더 아낌', words: '보고도 지나친 일들이 물처럼 갈라져 흐른다. 힘은 막는 것을 만나도 부딪치지 않고 돌아간다.' }
};
export const canChange = art => [2, 3].includes(levelOf(art));
export const changesOf = (state, art) => (art && state.story?.hearts?.changes?.[art.id]) || [];
export const roomTimes = (state, art) => CHANGE.times ** changesOf(state, art).length;
export const changeDc = (state, art) => Math.min(CHANGE.hardest, CHANGE.first + CHANGE.more * changesOf(state, art).length);
/** What all the changes of an art add up to: { fill, saving, by }. */
export function changeSum(state, art) {
  const list = changesOf(state, art);
  const sum = { fill: 0, saving: 0, by: 0 };
  for (const [id, change] of Object.entries(CHANGES)) {
    const n = Math.min(CHANGE.counts, list.filter(x => x === id).length);
    for (const key of Object.keys(sum)) sum[key] += change[key] * n;
  }
  return sum;
}
/** The way walked most so far. */
export function nextChange(state) {
  const paths = state.story?.paths || {};
  return ['watcher', 'angel', 'demon'].reduce((best, id) => ((paths[id] || 0) > (paths[best] || 0) ? id : best));
}

// ----- 잠식: what a technique takes when no art holds it -----

/** How great each rank of ability is, on the scale of the arts. */
export const WEIGHTS = { low: 0, middle: 1, high: 2, wild: 2, highest: 3, legend: 4 };
export const EAT = { step: 2, ghost: 2, most: 100, after: 60, rest: 10, train: 10 };
export const EAT_SIGNS = [
  [25, '손톱 밑이 검다. 씻어도 지워지지 않는다. 아무도 부르지 않았는데 자꾸 돌아보게 된다.'],
  [50, '거울 속의 당신이 반 박자 늦게 고개를 든다. 무공을 쓰면 팔이 당신보다 먼저 움직인다. 쉬어야 한다. 아니면 이 힘을 담을 심법이 있어야 한다.'],
  [75, '수정이의 얼굴을 떠올리는 데 숨이 세 번 걸렸다. 검은 것이 팔꿈치를 넘었다. 여기서 더 쓰면 몸을 내어 주게 된다.']
];
/** How much one use eats: 0 when the art is no more than one grade below. */
export function eatOf(rank, art) {
  const gap = (WEIGHTS[rank] ?? 0) - levelOf(art);
  return gap >= 2 ? (gap - 1) * EAT.step : 0;
}
export const eatenOf = state => state.story?.hearts?.eaten || 0;
export const eatenBy = eaten => (eaten >= 75 ? -2 : eaten >= 50 ? -1 : 0);
/** The scripture stands in as long as there is 귀력. Returns { ghost, body }: what is taken from each. */
export function shareOut(eat, ghost) {
  const paid = Math.min(ghost, eat * EAT.ghost);
  return { ghost: paid, body: Math.ceil((eat * EAT.ghost - paid) / EAT.ghost) };
}
