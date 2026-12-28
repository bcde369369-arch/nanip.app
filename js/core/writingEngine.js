// The writing engine: lays the style (how sentences sound) and the ways of telling (what makes a scene worth reading)
// into one order for the AI. What is told first when they disagree: the rules and the result, then the ways, then the style.
// Pure: no DOM, no storage, no network.
import { WAYS, amountOf, wayById } from './tellingWays.js?v=1.2.0';
import { dueThread, keepThreads, mayLeave, threadInWords } from './sceneThreads.js?v=1.1.0';
import { WORN, gripLength } from './grip.js?v=1.5.0';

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
 * What the last scenes lacked. After two of dread the reader needs a breath, after three quiet ones a tightening:
 * dread every turn stops being dread. Returns how much heavier each flavour weighs now.
 */
export function beatOf(told = []) {
  const last = told.map(wayById).filter(Boolean);
  const isDark = w => ['fear', 'tense'].includes(w.flavour);
  if (last.length >= 3 && last.slice(-3).every(isDark)) return { fear: 0.2, tense: 0.4, laugh: 2, heart: 2 };
  if (last.length >= 5 && !last.slice(-5).some(isDark)) return { fear: 3, tense: 3 };
  return {};
}

/** { way id: score from -3 to 3 }, only for ways there are. */
export const readLikes = raw => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([id, n]) => wayById(id) && Number.isFinite(n)).map(([id, n]) => [id, Math.max(-3, Math.min(3, n))]));
export const scoreLikes = (likes, ids, by) => { const now = readLikes(likes); return readLikes({ ...now, ...Object.fromEntries(ids.map(id => [id, (now[id] || 0) + by])) }); };
/** What the player liked, as a weight: from a half to double. likes: { way id: score }. */
export const likedBy = (likes, id) => 2 ** (Math.max(-3, Math.min(3, Number(likes?.[id]) || 0)) / 3);

/**
 * The ways this turn is told in. A calm scene gets one that turns and one manner; a fight or a horror, which have musts of
 * their own, only one. told: ids of the ways of the last turns, the newest last.
 */
export function pickWays({ seed = 0, turn = 0, told = [], kinds = ['mood'], where = 'alone', numbers = null, mix = null, likes = null, isChildHere = false, turnsTold = turn, hasTurn = false }) {
  const at = { alone: 'a', person: 'p', below: 'b' }[where];
  const gait = gaitOf(numbers);
  const recent = told.slice(-RECENT);
  const beat = beatOf(told);
  const chosen = [];
  const pick = (part, allowed = () => true) => {
    const fits = WAYS.filter(w => w.part === part && w.at.includes(at) && allowed(w) && (w.after || 0) <= turnsTold && !(isChildHere && w.flavour === 'fear') && !chosen.some(c => c.flavour === w.flavour));
    const fresh = fits.filter(w => !recent.includes(w.id));
    // When all were met lately, the one that was met longest ago comes back
    const from = fresh.length ? fresh : [...fits].sort((x, y) => recent.lastIndexOf(x.id) - recent.lastIndexOf(y.id)).slice(0, 1);
    const heavy = from.map(w => WEIGHT[amountOf(mix, w.flavour)] * (w.suits && gait.includes(w.suits) ? 2 : 1) * (beat[w.flavour] || 1) * likedBy(likes, w.id));
    let left = chance(seed, turn, chosen.length) * heavy.reduce((a, b) => a + b, 0);
    const found = from.find((_, i) => (left -= heavy[i]) < 0) || from.at(-1);
    if (found) chosen.push(found);
  };
  if (kinds[0] === 'battle') pick('fight');
  else if (kinds[0] === 'horror') pick('how', w => ['fear', 'tense', 'heart', 'seed'].includes(w.flavour));
  else { if (!hasTurn) pick('turn'); pick('how'); }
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

/** How a scene opens. Scenes that all begin with what the player just typed read like a report of it. */
export const OPENINGS = [
  { id: 'act', at: 'apb', say: '첫 문장은 행동이 이미 끝난 뒤의 결과다. 무엇을 하기로 했는지 되풀이하지 않는다.' },
  { id: 'said', at: 'p', say: '첫 문장은 상대가 하는 말이다. 당신이 한 일은 그 말로 짐작된다.' },
  { id: 'mine', at: 'pb', say: '첫 문장은 당신이 하는 말이다. 큰따옴표로 연다.' },
  { id: 'voice', at: 'b', say: '첫 문장은 『 』 안의 음성이 끼어드는 말이다.' },
  { id: 'thing', at: 'ab', say: '첫 문장의 주어는 당신의 손이 닿은 물건이다. 물건이 뜻밖의 짓을 한다.' },
  { id: 'wrong', at: 'apb', say: '첫 문장은 생각과 다른 점 하나를 짧게 말한다. 열다섯 글자 안팎이다.' },
  { id: 'sound', at: 'ab', say: '첫 줄은 소리 하나다. 다음 문장에서 당신이 한 일이 그 소리를 냈다는 것이 드러난다.' }
];
// What crosses the mind of an ordinary father. One at a time and not in every scene, or it becomes a tic
export const ASIDES = ['층간 소음', '분리수거 요일', '라면 물 맞추기', '치과 예약', '우산을 두고 온 일', '냉장고 안의 반찬 통', '엘리베이터에서 이웃과 단둘이 있던 일', '주차 자리', '세탁소에 맡긴 바지', '손톱깎이를 못 찾던 일', '약국 줄', '관리비 고지서', '이어폰 줄 풀기', '회식에서 고기 굽던 일', '명절 고속도로', '건전지 크기'];
const KEEPS_HOUSE = new Set(['ledger', 'clumsy', 'office']);

/** Everything about how one scene is told: { ways, opening, aside, due, canLeave }. */
export function planScene({ open, turn, kinds, where, numbers, mix, likes, isChildHere, turnsTold, hasTale = false, guide = '' }) {
  const isHard = HARD.has(kinds[0]);
  const due = dueThread(open, turn, { isBusy: isHard || hasTale || Boolean(open.event) });
  const ways = pickWays({ seed: open.seed, turn, told: open.told, kinds, where, numbers, mix, likes, isChildHere, turnsTold, hasTurn: Boolean(due) || hasTale });
  const at = { alone: 'a', person: 'p', below: 'b' }[where];
  const openings = OPENINGS.filter(o => o.at.includes(at) && !(open.openings || []).includes(o.id));
  let opening = isHard ? null : openings[Math.floor(chance(open.seed, turn, 7) * openings.length)] || null;
  if (guide && opening?.id === 'voice') opening = { ...opening, say: `첫 문장은 곁에 있는 ${guide}의 말이다. 큰따옴표로 연다.` }; // Nobody speaks inside the head of who chose a demon
  const topics = ASIDES.filter(a => !(open.asides || []).includes(a));
  const aside = kinds[0] === 'battle' ? null : ways.some(w => KEEPS_HOUSE.has(w.id)) || (!due && !hasTale && chance(open.seed, turn, 8) < 0.3) ? topics[Math.floor(chance(open.seed, turn, 9) * topics.length)] || null : null;
  return { ways, opening, aside, due, canLeave: !due && !hasTale && !isHard && !open.event && mayLeave(open, turn) };
}

/** What the game remembers of how the scene was told: fields for `open`. */
export function rememberScene(open, turn, { ways, opening, aside, due }, left) {
  return {
    told: tellWays(open.told, ways),
    openings: opening ? [...(open.openings || []), opening.id].slice(-2) : open.openings || [],
    asides: aside ? [...(open.asides || []), aside].slice(-8) : open.asides || [],
    threads: keepThreads(open, turn, { due, left })
  };
}

/** The plan as it is told to the AI. */
export const planInWords = ({ ways, due }) => [due && threadInWords(due), ways.length && waysInWords(ways)].filter(Boolean).join('\n');

/** The ways, as they are told to the AI. */
export function waysInWords(ways) {
  return ways.map(w => `- ${w.part === 'turn' ? '이번 장면에서 뒤집히는 것' : '이번 장면을 들려주는 법'}: ${w.say}`).join('\n');
}

// ----- what came back -----

export const FAULTS = {
  scenery: '풍경으로 시작', silent: '말이 한마디도 없음', worn: '닳은 말이 많음', again: '앞에 쓴 글을 되풀이', long: '너무 김', short: '너무 짧음', trailing: '끝이 늘어짐', felt: '느낀다고만 씀', opening: '첫 문장이 늘 같음', order: '지시문이 새어 나옴', knot: '꼬인 문장', broken: '끊긴 문장', trace: '수정이의 거짓 흔적'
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

/** Takes off a last line that has ended or stood in one of the scenes before: an AI falls in love with its endings. */
export function dropEcho(text, before) {
  const parts = String(text || '').split(/\n+/).filter(s => s.trim());
  const last = parts.at(-1) || '';
  const lines = sentences(last);
  const old = sentences(before).map(bare).filter(s => s.length >= 8);
  if (parts.length < 4 || lines.length !== 1 || /[“"]/.test(last) || bare(last).length < 8 || !old.some(s => isAlike(s, bare(last)))) return text;
  return String(text).slice(0, String(text).lastIndexOf(last)).trimEnd();
}

/** Whether a run of so many letters of one stands in the other. */
function sharesRun(text, from, size) {
  for (let i = 0; i + size <= from.length; i += 1) if (text.includes(from.slice(i, i + size))) return true;
  return false;
}

/** Closes a speech the AI forgot to close: that is no reason to pay for the scene again. */
export const closeSpeech = text => String(text || '').split(/(\n+)/).map(p => ([['“', '”'], ['『', '』']].reduce((t, [a, b]) => (t.split(a).length - t.split(b).length === 1 && t.lastIndexOf(a) > t.lastIndexOf(b) ? `${t}${b}` : t), p)))
  .map(p => (/^"[^"]+$/.test(p) ? `“${p.slice(1)}”` : p)).join('');

/** The player is ‘당신’ wherever nobody is speaking. */
export const callYou = text => String(text || '').split(/([“"『‘][^”"』’]*[”"』’])/).map((p, i) => (i % 2 ? p : p.replace(/(?<![가-힣])(?:윤\s?)?대성(?=(?:은|이|을|의|에게|과|도)(?![가-힣]))/g, '당신'))).join('');

/** Takes out the sentences in which the AI repeated its orders instead of following them. Speech is never touched. */
export function dropOrders(text, ways = []) {
  const orders = ways.map(w => bare(w.say));
  const isOrder = s => {
    if (/["“”『』「」]/.test(s)) return false;
    const plain = bare(s).slice(0, -1);
    return (plain.length >= 6 && orders.some(o => o.includes(plain) || (o.length >= 10 && isAlike(o, bare(s))))) || /^(?:그것이 )?.{0,12}되묻는 (?:버릇|말투)(?:이다|대로다)/.test(s) || /(이번 장면|뒤집히는 것은|끝맺음)/.test(s);
  };
  const kept = String(text || '').split(/(\n+)/).map(p => (/^\n+$/.test(p) ? p : p.split(/(?<=[.!?…]["”’」』]?)\s+/).filter(s => !isOrder(s)).join(' '))).join('').replace(/\n{3,}/g, '\n\n').trim();
  return kept || String(text || '');
}

const GRAVE = new Set(['silent', 'again', 'knot', 'broken', 'trace']);
/** Whether a scene is poor enough to pay for a second telling. */
export const isPoor = faults => faults.some(f => GRAVE.has(f)) || faults.length >= 3;
const WISHES = {
  scenery: '첫 문장에서 풍경을 빼고 일부터 벌인다', silent: '사람이나 음성의 말을 세 번 넘게 넣는다', worn: '닳은 말을 모두 뺀다', again: '전에 쓴 문장을 되풀이하지 않는다', long: '짧게 줄인다', short: '말을 더 주고받아 분량을 채운다',
  trailing: '마지막 문단을 짧은 한 문장으로 끝낸다', felt: '느낀다는 말을 뺀다', opening: '‘당신은’으로 시작하지 않는다', order: '지시문의 말을 본문에 옮기지 않는다', knot: '꼬인 문장을 쉬운 문장으로 쓴다', broken: '문장을 끝까지 쓴다', trace: '수정이의 흔적을 지어내지 않는다'
};
/** What the second telling is asked to do otherwise. */
export const wishesFor = faults => `\n\n[다시 쓴다. 앞서 쓴 글이 이래서 버려졌다]\n${faults.map(f => `- ${WISHES[f]}`).join('\n')}`;

/** What is wrong with a told scene, without asking an AI: ids of FAULTS. before: what was told lately. */
export function checkText(text, { before = '', length = gripLength('novel', true), ways = [], needsTalk = true, isRevealed = false } = {}) {
  const all = sentences(text);
  if (!all.length) return ['short'];
  const paragraphs = String(text).split(/\n+/).map(p => p.trim()).filter(Boolean);
  const old = sentences(before).map(bare).filter(s => s.length >= 12);
  const mine = all.map(bare).filter(s => s.length >= 12);
  const twice = mine.filter((s, i) => old.some(o => isAlike(s, o)) || mine.slice(0, i).some(o => isAlike(s, o)));
  const size = text.length;
  const wrong = {
    scenery: !/당신|["“『]/.test(all[0]) && /(하늘|바람|안개|어둠|햇빛|달빛|구름|거리|건물|공기|비가|눈이|밤이|새벽)/.test(all[0]),
    silent: needsTalk && !/["“『「]/.test(text),
    worn: WORN.filter(w => text.includes(w)).length >= 4,
    again: twice.length >= 2 || twice.some(s => s.length >= 20),
    long: size > length[1] * 1.4,
    short: size < length[0] * 0.55,
    trailing: sentences(paragraphs.at(-1)).length > 3 || paragraphs.at(-1).length > 130,
    opening: /^당신은/.test(all[0]) && String(before).split(/\n\n\n/).slice(-2).filter(t => /^당신은/.test(t.trim())).length === 2,
    order: /(대답 대신 되묻는 (?:버릇|대신|것이)|뒤집히는 것|끝맺음|이번 장면|읽는 사람)/.test(text) || ways.some(w => sharesRun(bare(text), bare(w.say), 14)),
    knot: /지 않(?:은|는) (?:적|것|일)[이은도] (?:없|아니)|대신 [^.]{0,14} 대신/.test(text),
    trace: /크레파스[^.]{0,8}(?:자국|흠집|가루|조각|냄새)|수정이의 (?:목소리|발자국|신발|머리핀)[^.]{0,20}(?:들린|들려|보인|찍혀|놓여|떨어져)/.test(text) || (!isRevealed && /(?:아이|여자애|꼬마)(?:가|는|들이|들은|들도)? [^.”]{0,16}(?:있었습|있었어|있었지|있었다|머물렀|숨어 있|지나갔|다녀갔|내려갔|달렸|달아났)/.test(text)),
    broken: paragraphs.some(p => !/[.!?…”’』」"')]$/.test(p)),
    felt: (text.match(/(느낀다|느껴진다|느낌이 든다)/g) || []).length >= 3
  };
  return Object.keys(FAULTS).filter(id => wrong[id]);
}

/** Keeps count over many turns: { n, clean, again, by: { fault: times } }. */
export function countCheck(log, faults, isAgain = false) {
  const by = { ...(log?.by || {}) };
  for (const f of faults) by[f] = (by[f] || 0) + 1;
  return { n: (log?.n || 0) + 1, clean: (log?.clean || 0) + (faults.length ? 0 : 1), by, again: (log?.again || 0) + (isAgain ? 1 : 0) };
}
export const tellWays = (told, ways) => [...(told || []), ...ways.map(w => w.id)].slice(-RECENT);
