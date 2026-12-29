// The one engine of all powers: from two cards it knows how they feel about each other, why, what they still remember, and whom a deed of the player pleases or angers.
// Rules only, no AI. Reads `open.powers`; what it keeps there: `mem` = { 'a|b': { v, kind, day } } and `mine` = { id: [{ day, by, text }] }.
import { CARDS, readCard, TEMPERS, TRAITS } from './factionCards.js?v=1.1.0';

export const MIND = {
  CLASH: 15, SAME_FOE: 7, ROOT: [-45, 36], DRIFT: 3, MEMORY: 30, SPREAD: 8, SIDES: 12,
  KEEPS: { war: -6, battle: -1, broken: -20, pact: 10, peace: 3 },
  NEAR: 25, RIPPLE: 5, PART: 0.25, RIPPLE_MOST: 4, HEARD: 2, DEED: 8, DEEDS: 5, MOOD: 0.08, LOYAL: 25, SLY: 10
};
/** Pairs whose story is already told. They stand above the cards. */
export const NATURE = {
  'agency|cult': -36, 'cult|keeper': -32, 'agency|demon': -22, 'clan|demon': -32, 'clan|corp': -20, 'corp|keeper': -20, 'cult|clan': -12, 'clan|cult': -12,
  // The hidden sects, once their names are known
  'bingung|magyo': -45, 'bingung|hyeolgyo': -42, 'clan|magyo': -34, 'agency|hyeolgyo': -32, 'keeper|magyo': -24, 'hyeolgyo|magyo': -8, 'bingung|keeper': 16, 'magyo|market': 26,
  'light|yeok': -48, 'light|magyo': -30, 'cult|light': -34, 'demon|light': -36, 'hyeolgyo|light': -26, 'agency|light': 18, 'keeper|light': 12, 'cult|yeok': -14, 'demon|yeok': 14,
  'light|odok': -40, 'clan|odok': -28, 'agency|odok': -26, 'magyo|odok': 10, 'market|odok': 14, 'bingung|yasu': -34, 'clan|yasu': -22, 'agency|yasu': -24, 'corp|yasu': -26, 'demon|yasu': 10,
  // The five great houses
  'namgung|tang': -38, 'tang|zhuge': -20, 'hwangbo|zhuge': -24, 'gold|hwangbo': -18, 'gold|namgung': -26, 'gold|tang': 14, 'namgung|zhuge': 18, 'hwangbo|namgung': 8, 'gold|zhuge': 10,
  'clan|namgung': 22, 'agency|zhuge': 20, 'odok|tang': -40, 'corp|gold': -14, 'gold|market': 22, 'agency|tang': -18, 'hwangbo|yasu': -22, 'magyo|namgung': -30,
  'agency|corp': 28, 'clan|keeper': 32, 'demon|market': 24, 'corp|market': 18, 'cult|demon': 8, 'agency|clan': 6
};
export const pairOf = (a, b) => [a, b].sort().join('|');
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const cap = MIND.MEMORY;
const read = new Map();

const comers = open => [...(open?.guests?.factions || []), ...(open?.cast?.factions || [])];
/** The card of a power, whoever made it. One that broke away has the card of the one it left. */
export function cardOf(open, id) {
  if (CARDS[id]) return CARDS[id];
  const own = comers(open).find(f => f.id === id);
  if (own) {
    const key = JSON.stringify([own.name, own.kind, own.about, own.want, own.hate, own.temper, own.side]);
    if (read.size > 300) read.clear();
    if (!read.has(key)) read.set(key, readCard(own));
    return read.get(key);
  }
  const rift = open?.heads?.born?.find(b => b.id === id);
  return rift && rift.of !== id ? cardOf(open, rift.of) : null;
}
/** The one city a power lives in, or null for those with houses all over the earth. */
export function homeCity(open, id) {
  if (CARDS[id]) return CARDS[id].city || null;
  return comers(open).find(f => f.id === id)?.spot?.split(':')[0] || null;
}

/** What two cards say: { score, bad: [traits], good: [traits] }. */
export function weigh(a, b) {
  const bad = [], good = [];
  let score = 0;
  for (const t of a.wants) {
    if (b.wants.includes(t)) { const { rival = 0, join = 0 } = TRAITS[t]; score += join - rival; (join ? good : bad).push(t); }
    if (b.hates.includes(t)) { score -= MIND.CLASH; bad.push(t); }
  }
  for (const t of b.wants) if (a.hates.includes(t)) { score -= MIND.CLASH; bad.push(t); }
  for (const t of a.hates) if (b.hates.includes(t)) { score += MIND.SAME_FOE; good.push(t); }
  return { score: clamp(score, ...MIND.ROOT), bad, good };
}
/** How two of them feel before anything happens. */
export function natureOf(open, a, b) {
  const key = pairOf(a, b);
  if (NATURE[key] !== undefined) return NATURE[key];
  const [x, y] = [cardOf(open, a), cardOf(open, b)];
  if (!x || !y) return 0;
  return x.with?.[b] ?? y.with?.[a] ?? weigh(x, y).score;
}
export const memoryOf = (open, a, b) => open.powers?.mem?.[pairOf(a, b)] || null;

/** Something large happened between two of them. */
export function keep(p, a, b, kind, day) {
  const by = MIND.KEEPS[kind];
  if (!by) return;
  const mem = (p.mem ||= {});
  const had = mem[pairOf(a, b)];
  const isLarger = !had || Math.abs(by) >= Math.abs(MIND.KEEPS[had.kind]);
  mem[pairOf(a, b)] = { v: clamp((had?.v || 0) + by, -cap, cap), kind: isLarger ? kind : had.kind, day: isLarger ? day : had.day };
}
/** Feelings go slowly back to where cards and memory put them. `start(a, b)`: the chance that was in it from the first day. */
export function settle(open, day, start) {
  const p = open.powers;
  if (day % MIND.DRIFT) return;
  for (const key of Object.keys(p.ties)) {
    const [a, b] = key.split('|');
    const root = clamp(natureOf(open, a, b) + start(a, b) + (memoryOf(open, a, b)?.v || 0), -100, 100);
    p.ties[key] += Math.sign(root - p.ties[key]);
  }
}
/** Others take sides: whoever breaks a word is trusted less by all who hate that, and friends of the one struck turn away. */
export function takeSides(open, kind, a, b, warm) {
  const p = open.powers;
  const up = Object.keys(p.f).filter(id => id !== a && id !== b && !p.f[id].gone);
  const isWith = (x, y) => p.pacts.includes(pairOf(x, y));
  if (kind === 'broken') for (const id of up) if (cardOf(open, id)?.hates.includes('betray')) warm(open, a, id, -MIND.SPREAD);
  if (kind === 'war') for (const id of up) { if (isWith(id, b)) warm(open, a, id, -MIND.SIDES); if (isWith(id, a)) warm(open, b, id, -MIND.SIDES); }
}
/** How much sooner two of them quarrel. */
export const moodOf = (open, a, b) => [a, b].reduce((sum, id) => sum + ({ fierce: MIND.MOOD, calm: -MIND.MOOD }[cardOf(open, id)?.temper] || 0), 0);
/** How low a feeling has to fall before this one leaves an ally. */
export const leavesAt = (open, id, usual) => usual + ({ loyal: -MIND.LOYAL, sly: MIND.SLY }[cardOf(open, id)?.temper] || 0);

/** One sentence on why, or ''. */
export function because(open, a, b, kind) {
  const isGood = kind === 'pact';
  const mem = memoryOf(open, a, b);
  if (!isGood && mem?.v <= -15) return mem.kind === 'broken' ? '한 번 깨진 약속을 아직 아무도 잊지 않았다.' : '지난 싸움에 죽은 사람들의 이름이 아직 벽에 있다.';
  const [x, y] = [cardOf(open, a), cardOf(open, b)];
  if (!x || !y) return '';
  const { bad, good } = weigh(x, y);
  const [t] = isGood ? good : bad;
  if (!t) return '';
  if (isGood) return x.hates.includes(t) ? '같은 것을 미워하는 사이가 가장 빨리 친해진다.' : TRAITS[t].why;
  if (x.wants.includes(t) && y.wants.includes(t)) return TRAITS[t].why;
  return '한쪽이 평생 바란 것을 다른 쪽은 평생 미워했다.';
}

// ----- The player -----

const step = by => clamp(Math.trunc(by * MIND.PART), -MIND.RIPPLE_MOST, MIND.RIPPLE_MOST);
/** What a deed for or against one of them does to its friends and enemies. `before`: { id: rep }. Changes the reps; returns [{ id, by, of }]. */
export function ripple(state, before, day, text = '') {
  const { open } = state.story;
  const p = open.powers;
  if (!p) return [];
  const isUp = id => p.f[id] && !p.f[id].gone;
  const done = state.factions.filter(f => isUp(f.id) && before[f.id] !== undefined).map(f => ({ id: f.id, by: f.rep - before[f.id] })).filter(x => Math.abs(x.by) >= MIND.RIPPLE);
  const out = [];
  for (const { id, by } of done) {
    if (Math.abs(by) >= MIND.DEED) {
      const mine = (p.mine ||= {});
      mine[id] = [...(mine[id] || []), { day, by, text }].sort((x, y) => Math.abs(y.by) - Math.abs(x.by) || y.day - x.day).slice(0, MIND.DEEDS);
    }
    const others = state.factions.filter(f => f.id !== id && isUp(f.id) && !done.some(d => d.id === f.id)).map(f => ({ f, tie: p.ties[pairOf(id, f.id)] ?? 0 })).sort((x, y) => x.tie - y.tie);
    const foes = others.filter(o => o.tie <= -MIND.NEAR).slice(0, MIND.HEARD);
    const friends = others.filter(o => o.tie >= MIND.NEAR).slice(-MIND.HEARD);
    for (const { f, tie } of [...friends, ...foes]) {
      const was = f.rep;
      f.rep = clamp(was + step(by) * Math.sign(tie), -100, 100);
      const had = out.find(o => o.id === f.id);
      if (had) had.by += f.rep - was; else if (f.rep !== was) out.push({ id: f.id, by: f.rep - was, of: id, isFoe: tie < 0 });
    }
  }
  return out.filter(o => o.by);
}

const names = keys => keys.map(k => TRAITS[k].name).join(', ');
/** One power in words. `nameOf(id)`. */
export function mindOf(open, id, nameOf) {
  const p = open.powers;
  const own = cardOf(open, id);
  if (!p?.f[id] || !own) return null;
  const others = Object.keys(p.f).filter(x => x !== id && !p.f[x].gone).map(x => ({ x, tie: p.ties[pairOf(id, x)] ?? 0 })).sort((a, b) => b.tie - a.tie);
  return {
    wants: names(own.wants), hates: names(own.hates), temper: own.temper,
    friends: others.filter(o => o.tie >= MIND.NEAR).slice(0, 3).map(o => nameOf(o.x)), foes: others.filter(o => o.tie <= -MIND.NEAR).reverse().slice(0, 3).map(o => nameOf(o.x)),
    mine: (p.mine?.[id] || []).map(m => `${m.day}일째 ${m.text || (m.by > 0 ? '도와주었다' : '등을 돌렸다')}`)
  };
}
/** What the AI has to know at a house of one of them. */
export function mindLine(state, id, nameOf) {
  const m = mindOf(state.story.open, id, nameOf);
  if (!m) return '';
  return `${nameOf(id)}의 속내(설명하지 말고 태도와 말끝에만 비친다): 바라는 것 ${m.wants}${m.hates ? `, 못 견디는 것 ${m.hates}` : ''}.${m.friends.length ? ` 가까운 곳 ${m.friends.join(', ')}.` : ''}${m.foes.length ? ` 사이가 나쁜 곳 ${m.foes.join(', ')}.` : ''}${m.mine.length ? ` 주인공에 대해 기억하는 일: ${m.mine.slice(0, 2).join(' / ')}.` : ''}`;
}

/** What the engine makes of a power written by the author, before it is sent: { wants, hates, temper, isGuess, friends: [{ name, why }], foes }. */
export function previewOf(item) {
  const own = readCard(item);
  const all = Object.values(CARDS).map(c => ({ name: c.name, ...weigh(own, c) })).sort((a, b) => b.score - a.score);
  const tell = (list, key) => list.slice(0, 4).map(x => ({ name: x.name, why: x[key].slice(0, 2).map(t => TRAITS[t].name).join(', ') }));
  return { wants: names(own.wants), hates: names(own.hates), temper: TEMPERS[own.temper].name, isGuess: own.isGuess, friends: tell(all.filter(x => x.score >= 10), 'good'), foes: tell(all.filter(x => x.score <= -10).reverse(), 'bad') };
}
