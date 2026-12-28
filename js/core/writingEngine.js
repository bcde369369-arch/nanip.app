// The writing engine: lays the style (how sentences sound) and the ways of telling (what makes a scene worth reading)
// into one order for the AI. What is told first when they disagree: the rules and the result, then the ways, then the style.
// Pure: no DOM, no storage, no network.
import { WAYS, amountOf } from './tellingWays.js?v=1.0.0';
import { WORN, gripLength } from './grip.js?v=1.1.0';

const RECENT = 12; // So many ways back nothing comes again
const WEIGHT = [1, 3, 9];
const HARD = new Set(['battle', 'horror']);

/** A number from 0 to 1 that is the same for the same turn of the same game. */
function chance(seed, turn, salt) {
  let h = (Math.floor(Math.abs(seed || 0)) ^ Math.imul(turn + 1, 0x9E3779B1) ^ Math.imul(salt + 1, 0x85EBCA6B)) >>> 0;
  for (const k of [0xCC9E2D51, 0x1B873593]) { h = Math.imul(h ^ (h >>> 15), k) >>> 0; h = (h ^ (h >>> 13)) >>> 0; }
  return h / 4294967296;
}

/** What a style is good at, read from its numbers. */
export function gaitOf(numbers) {
  if (!numbers) return [];
  return [numbers.sentence < 20 || numbers.short >= 45 ? 'short' : numbers.sentence >= 28 ? 'long' : '', numbers.talk >= 35 ? 'talk' : ''].filter(Boolean);
}

/**
 * The ways this turn is told in. A calm scene gets one that turns and one manner; a fight or a horror, which have musts of
 * their own, only one. told: ids of the ways of the last turns, the newest last.
 */
export function pickWays({ seed = 0, turn = 0, told = [], kinds = ['mood'], where = 'alone', numbers = null, mix = null, isChildHere = false, turnsTold = turn }) {
  const at = { alone: 'a', person: 'p', below: 'b' }[where];
  const gait = gaitOf(numbers);
  const recent = told.slice(-RECENT);
  const chosen = [];
  const pick = (part, allowed = () => true) => {
    const fits = WAYS.filter(w => w.part === part && w.at.includes(at) && allowed(w) && (w.after || 0) <= turnsTold && !(isChildHere && w.flavour === 'fear') && !chosen.some(c => c.flavour === w.flavour));
    const fresh = fits.filter(w => !recent.includes(w.id));
    // When all were met lately, the one that was met longest ago comes back
    const from = fresh.length ? fresh : [...fits].sort((x, y) => recent.lastIndexOf(x.id) - recent.lastIndexOf(y.id)).slice(0, 1);
    const heavy = from.map(w => WEIGHT[amountOf(mix, w.flavour)] * (w.suits && gait.includes(w.suits) ? 2 : 1));
    let left = chance(seed, turn, chosen.length) * heavy.reduce((a, b) => a + b, 0);
    const found = from.find((_, i) => (left -= heavy[i]) < 0) || from.at(-1);
    if (found) chosen.push(found);
  };
  if (kinds[0] === 'battle') pick('fight');
  else if (kinds[0] === 'horror') pick('how', w => ['fear', 'tense', 'heart', 'seed'].includes(w.flavour));
  else { pick('turn'); pick('how'); }
  return chosen;
}

// Rules of a style that would undo what makes a scene worth reading, or the way the game is told
const CLASH = [
  /(풍경|하늘|날씨|배경|넓은 곳|먼 곳|원경|전경|거리)[^.]{0,24}(시작|먼저|부터|연다|열고)/,
  /(시작|첫 문장|첫머리)[^.]{0,20}(풍경|하늘|날씨|배경|넓은 곳|원경|전경)/,
  /과거형|1인칭|‘나’|'나'/,
  /(대사|대화)[^.]{0,10}(없이|쓰지 않|넣지 않|거의 없)/,
  /(길게|자세히|세세하게|여러 문장으로)[^.]{0,16}(묘사|설명|늘어)/
];
/** The style without the rules that clash with the ways. At least three stay, so that it is still that style. */
export function settleStyle(craft) {
  if (!craft?.scenes) return craft;
  return { ...craft, scenes: Object.fromEntries(Object.entries(craft.scenes).map(([id, s]) => {
    const kept = s.how.filter(h => !CLASH.some(c => c.test(h)));
    return [id, HARD.has(id) || kept.length < 3 ? s : { ...s, how: kept }];
  })) };
}

/** The ways, as they are told to the AI. */
export function waysInWords(ways) {
  return ways.map(w => `- ${w.part === 'turn' ? '이번 장면에서 뒤집히는 것' : '이번 장면을 들려주는 법'}: ${w.say}`).join('\n');
}

// ----- what came back -----

export const FAULTS = {
  scenery: '풍경으로 시작', silent: '말이 한마디도 없음', worn: '닳은 말이 많음', again: '앞에 쓴 글을 되풀이', long: '너무 김', short: '너무 짧음', trailing: '끝이 늘어짐', felt: '느낀다고만 씀'
};
const bare = s => s.replace(/[^가-힣0-9]/g, '');
const sentences = text => String(text || '').split(/(?<=[.!?…]["”’」』]?)\s+|\n+/).map(s => s.trim()).filter(Boolean);

/** Whether two sentences say nearly the same: most pairs of letters are shared. */
function isAlike(x, y) {
  if (x === y) return true;
  const pairs = s => new Set(Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)));
  const [p, q] = [pairs(x), pairs(y)];
  let same = 0;
  for (const v of p) if (q.has(v)) same += 1;
  return (2 * same) / (p.size + q.size) > 0.8;
}

/** What is wrong with a told scene, without asking an AI: ids of FAULTS. before: what was told lately. */
export function checkText(text, { before = '', length = gripLength('novel', true) } = {}) {
  const all = sentences(text);
  if (!all.length) return ['short'];
  const paragraphs = String(text).split(/\n+/).map(p => p.trim()).filter(Boolean);
  const old = sentences(before).map(bare).filter(s => s.length >= 12);
  const mine = all.map(bare).filter(s => s.length >= 12);
  const size = text.length;
  const wrong = {
    scenery: !/당신|["“『]/.test(all[0]) && /(하늘|바람|안개|어둠|햇빛|달빛|구름|거리|건물|공기|비가|눈이|밤이|새벽)/.test(all[0]),
    silent: !/["“『「]/.test(text),
    worn: WORN.filter(w => text.includes(w)).length >= 4,
    again: mine.some((s, i) => old.some(o => isAlike(s, o)) || mine.slice(0, i).some(o => isAlike(s, o))),
    long: size > length[1] * 1.4,
    short: size < length[0] * 0.55,
    trailing: sentences(paragraphs.at(-1)).length > 3 || paragraphs.at(-1).length > 130,
    felt: (text.match(/(느낀다|느껴진다|느낌이 든다)/g) || []).length >= 3
  };
  return Object.keys(FAULTS).filter(id => wrong[id]);
}

/** Keeps count over many turns: { n, clean, by: { fault: times } }. */
export function countCheck(log, faults) {
  const by = { ...(log?.by || {}) };
  for (const f of faults) by[f] = (by[f] || 0) + 1;
  return { n: (log?.n || 0) + 1, clean: (log?.clean || 0) + (faults.length ? 0 : 1), by };
}
export const tellWays = (told, ways) => [...(told || []), ...ways.map(w => w.id)].slice(-RECENT);
