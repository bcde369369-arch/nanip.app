// The news of the world as it comes in: what happened at which hour, how strong everybody was on which day, and what was missed while nobody played.
// `open.wire` = [{ d: day, h: hour, m: minute, k: kind, b: 1 for something large, t: text, c: city }], the newest last.
// `open.tides` = one sample a day of who holds how much, thinned out as it grows older, so that twenty years fit into a save.
// Pure: whoever calls brings the time.
import { dawnOf } from './realClock.js?v=1.1.0';
import { followOf, followsOf, keep } from './follow.js?v=1.5.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const WIRE = { KEEP: 220, BIG: 160, SAMPLES: 140, FRESH: 40, MISSED: 5 };
export const WIRE_KINDS = { war: '전쟁', power: '세력', money: '재벌', people: '사람', dead: '전사', front: '중계', rumor: '소문', beast: '괴수', clan: '세가', school: '문파', world: '세계' };
/** Adds a line. Without an hour it is given one of its day later on, by `spread`. */
export function report(open, line) {
  const { d, h = null, m = null, k = 'world', b = false, t, c = null, a = null, img = null } = line;
  open.wire = [...(open.wire || []), { d, h, m, k, t, ...(b ? { b: 1 } : {}), ...(c ? { c } : {}), ...(a ? { a } : {}), ...(img ? { img } : {}) }];
  if (h !== null) keep(open, open.wire.at(-1));
  if (open.wire.length <= WIRE.KEEP) return;
  // The large things stay longer than the small ones: that is the history of this world
  const old = open.wire.slice(0, -WIRE.KEEP + WIRE.BIG / 2);
  const large = old.filter(x => x.b).slice(-WIRE.BIG / 2);
  open.wire = [...large, ...open.wire.slice(-WIRE.KEEP + WIRE.BIG / 2)];
}
/** Gives every line of a day that has no hour yet one of its own, in the order in which they came. */
export function spread(open, seed, day) {
  const bare = (open.wire || []).filter(x => x.h === null);
  const times = bare.map((x, i) => Math.floor(seeded(seed, 560000 + day * 50 + i) * 1440)).sort((a, b) => a - b);
  bare.forEach((x, i) => { x.h = Math.floor(times[i] / 60); x.m = times[i] % 60; keep(open, x); });
}
/** Gives what the player just caused the hour it is now. */
export function stamp(open, hour) { for (const x of open.wire || []) if (x.h === null) { x.h = hour; x.m = open.real?.minute || 0; keep(open, x); } }

/** In hours of the game, with the minutes as a part. */
export const timeOf = x => dawnOf(x.d) + (x.h ?? 0) + (x.m ?? 0) / 60;
/** What has come in by now, the newest first. `now`: hours of the game, with the minutes as a part. */
export const heardBy = (open, now) => (open.wire || []).filter(x => timeOf(x) <= now).sort((a, b) => timeOf(b) - timeOf(a));
/** What breaks into whatever somebody is reading: how much each kind weighs. Every one has a picture, assets/news/<kind>.webp. */
export const ALERTS = { split: 9, head: 8, ruin: 7, crown: 6, lord: 7, argash: 8, slain: 7, clans: 5, council: 6, champ: 6, war: 5, cap: 4, freed: 3, fell: 3, rose: 2 };
export const ALERT_NAMES = { split: '세력이 갈라지다', lord: '도시의 새 주인', argash: '땅울림', slain: '괴수의 죽음', clans: '오대세가', council: '오룡회의 결정', head: '우두머리의 죽음', ruin: '무너진 이름', crown: '새 주인', champ: '쓰러진 선봉장', war: '세력 전쟁', cap: '쓰러진 대장', freed: '해방', fell: '함락', rose: '봉기' };
/** The one thing between two hours that is worth breaking in for, or null. Whoever is followed comes first. */
export function alertOf(open, since, now) {
  const list = heardBy(open, now).filter(x => timeOf(x) > since).map(x => ({ x, star: followOf(open, x) }));
  const loud = list.filter(({ x, star }) => x.a || (star && ['war', 'dead'].includes(x.k))).map(({ x, star }) => ({ ...x, a: x.a || (x.k === 'dead' ? 'cap' : 'fell'), star: star?.name || '', weight: (ALERTS[x.a] || 1) + (star ? 10 : 0) }));
  return loud.sort((p, q) => q.weight - p.weight || timeOf(q) - timeOf(p))[0] || null;
}
/** What the followed lived through since an hour, in the order it happened: [{ d, h, m, t, name }], one or two of each. */
export const starredSince = (open, since) => followsOf(open).flatMap(f => f.log.filter(x => timeOf(x) > since).slice(-2).map(x => ({ ...x, name: f.name }))).filter((x, i, all) => all.findIndex(y => y.t === x.t) === i).sort((p, q) => timeOf(p) - timeOf(q)).slice(-6);
/** The largest things since an hour, the newest first. */
export function missedSince(open, since, now, most = WIRE.MISSED) {
  const list = heardBy(open, now).filter(x => timeOf(x) > since);
  const weight = x => (x.b ? 2 : 0) + ({ war: 0.6, power: 0.5, people: 0.4, dead: 0.7, rumor: 0.65, beast: 0.55, clan: 0.62, school: 0.58 }[x.k] || 0);
  const sorted = list.map((x, i) => ({ x, i })).sort((a, b) => weight(b.x) - weight(a.x) || a.i - b.i);
  const isExtra = p => sorted.filter(q => q.x.k === p.x.k).indexOf(p) >= 2; // Not five times the same kind of thing
  const rank = p => (isExtra(p) ? 2 : 0) + (p.x.b ? 0 : 1);
  return sorted.map(p => ({ ...p, rank: rank(p) })).sort((a, b) => a.rank - b.rank).slice(0, most).sort((a, b) => a.i - b.i).map(p => p.x);
}

/** One sample of a day: `w` cities by people, `f` powers, `m` houses of money, `s` how steady the world is. */
export function sampleDay(open, sample) {
  const list = [...(open.tides || []).filter(x => x.d !== sample.d), sample];
  if (list.length > WIRE.SAMPLES) { const old = list.length - WIRE.FRESH; open.tides = list.filter((x, i) => i >= old || i % 2 === 0); } else open.tides = list;
}
/** One line of the picture: [[day, number], …]. */
export const lineOf = (open, group, id) => (open.tides || []).filter(x => x[group]?.[id] !== undefined).map(x => [x.d, x[group][id]]);
/** What has changed since about so many days ago, as a number. */
export function changeOf(line, days = 30) {
  if (line.length < 2) return 0;
  const last = line.at(-1);
  const from = line.findLast(p => p[0] <= last[0] - days) || line[0];
  return last[1] - from[1];
}
