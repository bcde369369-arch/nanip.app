// The names and cities somebody keeps an eye on: every line about them is kept as their own story, and their news comes first.
// `open.follow` = [{ id, kind: 'name' | 'city', name, role, c, w, since, log: [{ d, h, m, t }], end: null | { d, w } }]. `c`, `w`: a city or a word one of which must stand in the line too, since a first name alone may belong to two people.
import { getCity } from './earthAtlas.js?v=1.1.0';
import { warAt } from './earthWar.js?v=1.8.0';
import { headsOf } from './powerHeads.js?v=1.0.0';
import { beastStatus } from './livingBeasts.js?v=1.0.0';
import { legendsOf } from './warFigures.js?v=1.1.0';

export const FOLLOW = { MOST: 8, LOG: 60 };
export const followsOf = open => open?.follow || [];
export const idOf = x => (x.kind === 'city' ? `city:${x.c}` : `name:${x.name}:${x.c || x.w || ''}`);
export const isFollowed = (open, x) => followsOf(open).some(f => f.id === idOf(x));
/** Whether a line of the news is about somebody who is followed. */
export function matches(f, line) {
  if (f.kind === 'city') return line.c === f.c;
  if (f.end && line.d > f.end.d) return false;
  return line.t.includes(f.name) && ((!f.c && !f.w) || Boolean(f.c && line.c === f.c) || Boolean(f.w && line.t.includes(f.w)));
}
export const followOf = (open, line) => followsOf(open).find(f => matches(f, line)) || null;
/** Keeps a line for those it is about. Called for every line of the news; the fighting itself is not kept. */
export function keep(open, line) {
  for (const f of followsOf(open)) if (matches(f, line)) f.log = [...f.log, { d: line.d, h: line.h, m: line.m, t: line.t }].sort((a, b) => a.d - b.d || a.h - b.h || a.m - b.m).slice(-FOLLOW.LOG);
}
/** Puts a star on somebody, or takes it away. Changes `open.follow`; returns 'on', 'off' or 'full'. */
export function toggleFollow(open, x, day) {
  const id = idOf(x);
  if (isFollowed(open, x)) { open.follow = followsOf(open).filter(f => f.id !== id); return 'off'; }
  if (followsOf(open).filter(f => !f.end).length >= FOLLOW.MOST) return 'full';
  const f = { id, kind: x.kind, name: x.name, role: x.role || '', c: x.c || null, w: x.w || null, since: day, log: [], end: null };
  f.log = (open.wire || []).filter(l => l.h !== null && matches(f, l)).slice(-12).map(({ d, h, m, t }) => ({ d, h, m, t }));
  open.follow = [...followsOf(open), f];
  return 'on';
}
/** Those who have fallen since: their story ends. */
export function endFollows(open) {
  for (const f of followsOf(open)) { const b = f.kind === 'name' && !f.end && open.wilds?.fallen.findLast(x => x.n === f.name); if (b) f.end = { d: b.d, w: b.by }; }
  if (!open.legends) return;
  const { dead } = open.legends || { dead: [] };
  for (const f of followsOf(open)) {
    if (f.kind !== 'name' || f.end) continue;
    const x = dead.findLast(d => d.n === f.name && d.d >= f.since && (!f.c || d.c === f.c || d.s === 'head'));
    if (x) f.end = { d: x.d, w: x.w };
  }
}
/** Where they are now, in words, and who might be followed after them: { now, next }. */
export function whereabouts(open, f) {
  if (f.kind === 'city') {
    const at = warAt(open.war, f.c);
    const lord = beastStatus(open).lords.find(b => b.c === f.c);
    if (lord && !['siege', 'held'].includes(at?.state)) return { now: `‘${lord.name}’의 도시가 되었다`, next: null };
    return { now: !at ? '아직 조용한 도시다' : at.rise ? '봉기가 일어났다' : at.state === 'siege' ? '공격받고 있다' : at.state === 'held' ? '빼앗긴 도시다' : '지켜 낸 도시다', next: null };
  }
  const beast = f.kind === 'name' && !f.end && beastStatus(open).named.find(b => b.name === f.name);
  if (beast) return { now: beast.lord ? `${beast.city}의 주인이다 · 잡아먹은 괴수 ${beast.ate}` : `${beast.city}에 있다 · 잡아먹은 괴수 ${beast.ate}`, next: null };
  const all = legendsOf(open);
  if (f.end) {
    const heir = all.owed.find(o => o.for === f.name);
    return { now: `${f.end.d}일째에 쓰러졌다${f.end.w ? ` · ${f.end.w}` : ''}`, next: heir ? { kind: 'name', name: heir.name, role: heir.tie, w: all.champs && Object.values(all.champs).flat().find(c => c.id === heir.champ)?.name } : null };
  }
  const front = Object.entries(all.fronts).find(([city, x]) => (f.c === city && x.cap.name === f.name) || x.avenger?.name === f.name || Object.values(all.champs).flat().some(c => c.id === x.champ && c.name === f.name));
  if (front) return { now: `지금 ${getCity(front[0]).name}에서 싸우고 있다`, next: null };
  const champ = Object.values(all.champs).flat().find(c => c.name === f.name);
  if (champ) return { now: `다음 도시를 고르고 있다 · 무너뜨린 도시 ${champ.took}곳`, next: null };
  if (all.owed.some(o => o.name === f.name)) return { now: '아직 찾아다니고 있다', next: null };
  if (f.c && all.caps[f.c]?.name === f.name) return { now: `${getCity(f.c).name}에 서 있다 · ${all.caps[f.c].wins}번 지켜 냄`, next: null };
  if (f.c && all.hidden[f.c]?.name === f.name) return { now: '빼앗긴 도시에 숨어 있다', next: null };
  const head = Object.values(headsOf(open).f).find(h => h.name === f.name) || Object.values(open.chaebol?.f || {}).find(h => h.head === f.name);
  if (head) return { now: '아직 그 자리에 앉아 있다', next: null };
  const { plot } = open.heads || {};
  if (plot && [plot.a?.name, plot.b?.name].includes(f.name)) return { now: '빈 의자를 두고 다투고 있다', next: null };
  return { now: '지금은 소식이 없다', next: null };
}
