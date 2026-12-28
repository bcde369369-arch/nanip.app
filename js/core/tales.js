// Stories told by the news, scene by scene: one of a city that holds out, one of a beast or of something strange, and what somebody left behind.
// The rules only choose who, where and when. How a siege or a beast ends is never decided here: it follows the war and the lives of the beasts.
// open.tales = { n, seen: { id: number of the story }, list: [{ i, id, kind, c, v, at, gap, end: null | { how, at }, seen }] }. Texts stay in taleScenes.js and foundRecords.js.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { RACES } from './earthWar.js?v=1.9.0';
import { RECORDS } from './foundRecords.js?v=1.0.0';
import { spanOf } from './frontLine.js?v=1.2.0';
import { beastStatus } from './livingBeasts.js?v=1.3.0';
import { withParticle } from './particles.js?v=1.0.0';
import { dawnOf, hourOf, dayAt } from './realClock.js?v=1.1.0';
import { seeded } from './soulEngine.js?v=1.9.0';
import { TALES } from './taleScenes.js?v=1.0.0';
import { legendsOf, someoneOf } from './warFigures.js?v=1.3.0';

export const TALE = {
  EVERY: 2, REST: 3, // Days between two sieges; a strange story one day, a record the next
  GAP: 3.2, PIECE: 10, BEAST: 3, // Hours of the game between two scenes, two pieces and two scenes with a beast
  SIEGE: [14, 44], // A siege is told when so many hours are left
  KEEP: 14, OPEN_DAYS: 6, NEAR: 0.6, AROUND: 12 // Finished stories that stay; how long a place can be visited; how often a record is found near the player
};
const FRAMES = new Map([...Object.entries(TALES).flatMap(([kind, list]) => list.map(f => [f.id, { ...f, kind }])), ...RECORDS.map(r => [`r-${r.id}`, { ...r, kind: 'record', scenes: r.pieces }])]);
export const frameOf = tale => FRAMES.get(tale.id) || null;
export const taleCounts = () => ({ siege: TALES.siege.length, beast: TALES.beast.length, still: TALES.still.length, record: RECORDS.length, scenes: [...FRAMES.values()].reduce((n, f) => n + f.scenes.length + Object.keys(f.ends || {}).length, 0) });

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 23);
const chance = (open, name) => seeded(open.seed, codeOf(`tale-${name}`));
const pick = (list, number) => list[Math.floor(number * list.length)];
export const talesOf = open => open.tales?.list || [];
const running = (open, kind) => talesOf(open).filter(t => t.kind === kind && !t.end);

/** What was told longest ago comes first, so nothing comes back before the others were told. */
function choose(open, kinds) {
  const { seen, n } = open.tales;
  const pool = [...FRAMES.values()].filter(f => kinds.includes(f.kind));
  const key = f => (f.kind === 'record' ? `r-${f.id}` : f.id);
  const last = pool.map(key).sort((a, b) => (seen[a] || 0) - (seen[b] || 0) || chance(open, `order-${a}`) - chance(open, `order-${b}`));
  return pick(last.slice(0, Math.ceil(last.length / 4)), chance(open, `frame-${n}-${kinds[0]}`));
}
function begin(open, id, day, tale) {
  const all = open.tales;
  all.n += 1;
  all.seen[id] = all.n;
  const { kind } = FRAMES.get(id);
  const t = { i: all.n, id, kind, end: null, ...tale, v: { ...tale.v, p: someoneOf(open, tale.c, `tale-p-${all.n}`) } };
  if (t.v.p === t.v.k) t.v.p = someoneOf(open, tale.c, `tale-q-${all.n}`);
  all.list = [...all.list, t].slice(-TALE.KEEP);
  return t;
}
const at = (t, i) => t.at + t.gap * (i + (i ? 0.3 * Math.sin(t.i * 7 + i * 5) : 0));
const lastAt = t => at(t, frameOf(t).scenes.length - 1);

/**
 * A new day: begins what there is room for. `isFought(city)`, `here`: the city of the player. `late`: hours by which the first stories began before now.
 * Changes `open.tales`. A story of a beast ends with what became of the beast.
 */
export function taleDay(open, day, { here = null, isFought = () => false, late = 0 } = {}) {
  if (Array.isArray(open.tales)) open.asks ||= open.tales; // The stories people ask one into once stood under this name
  if (!open.tales?.list) open.tales = { n: 0, seen: {}, list: [] };
  const from = dawnOf(day) - late;
  const free = () => CITIES.filter(c => !isFought(c.id) && !talesOf(open).some(t => t.c === c.id));

  for (const t of running(open, 'beast')) {
    if (from < lastAt(t) + 1) continue;
    const b = open.wilds?.list.find(x => x.id === t.b);
    t.end = { how: !b ? 'fell' : b.c === t.c ? 'stays' : 'gone', at: from + 1 };
  }
  for (const t of running(open, 'siege')) if (!isFought(t.c) || from > t.to + 6) t.end = { how: open.war?.cities[t.c]?.state === 'saved' ? 'held' : 'lost', at: Math.min(from, t.to) };

  const before = talesOf(open).findLast(t => t.kind === 'siege');
  if (open.war && !running(open, 'siege').length && (!before || from - before.at >= (TALE.REST - 0.5) * 24)) {
    const [least, most] = TALE.SIEGE;
    const { fronts, champs } = legendsOf(open);
    const list = Object.entries(open.war.cities).filter(([id, x]) => x.state === 'siege' && !x.rise && fronts[id] && !talesOf(open).some(t => t.c === id && !t.end))
      .map(([id, x]) => ({ id, by: x.by, to: spanOf(x).to })).filter(x => x.to - dawnOf(day) >= least && x.to - dawnOf(day) <= most);
    const x = list.length && pick(list, chance(open, `siege-${day}`));
    if (x) {
      const { cap, champ } = fronts[x.id];
      const id = choose(open, ['siege']);
      const began = from + chance(open, `hour-${day}`) * 2;
      begin(open, id, day, { c: x.id, at: began, to: x.to, gap: (x.to - 1.5 - began) / FRAMES.get(id).scenes.length, v: { k: cap.name, r: cap.role, x: champs[x.by].find(c => c.id === champ)?.name || champs[x.by][0].name, s: RACES[x.by].name } });
    }
  }
  const strange = () => {
    if (running(open, 'beast').length + talesOf(open).filter(t => t.kind === 'still' && lastAt(t) > from).length > 1) return;
    const beasts = beastStatus(open).named.filter(b => open.clans?.hunt?.b !== b.id && !isFought(b.c) && !talesOf(open).some(t => t.b === b.id || t.c === b.c));
    const b = beasts.length && !running(open, 'beast').length && chance(open, `beast-${day}`) < 0.34 ? pick(beasts, chance(open, `which-${day}`)) : null;
    const id = choose(open, [b ? 'beast' : 'still']);
    const c = b ? b.c : pick(free(), chance(open, `city-${day}`)).id;
    const t = begin(open, id, day, { c, at: from + chance(open, `strange-${day}`) * 5, gap: b ? TALE.BEAST : TALE.GAP, v: { k: someoneOf(open, c, `tale-k-${day}`), ...(b ? { b: b.name } : {}) }, ...(b ? { b: b.id } : {}) });
    if (!b) t.end = { how: chance(open, `end-${day}`) < 0.5 ? 'a' : 'b', at: at(t, frameOf(t).scenes.length) };
  };
  const found = () => {
    const home = here && getCity(here);
    const near = home ? free().filter(c => c.id !== here).sort((a, b) => distanceKm(home, a) - distanceKm(home, b)).slice(0, TALE.AROUND) : [];
    const c = pick(near.length && (open.tales.n < 4 || chance(open, `near-${day}`) < TALE.NEAR) ? near : free(), chance(open, `place-${day}`)).id;
    const id = choose(open, ['record']);
    const t = begin(open, id, day, { c, at: from + chance(open, `found-${day}`) * 6, gap: TALE.PIECE, v: { k: someoneOf(open, c, `tale-r-${day}`) } });
    t.end = { how: 'open', at: lastAt(t) };
  };
  if (late) { strange(); found(); } else if (day % TALE.EVERY) strange(); else found();
}

/** The fate of a city is settled at an hour: its story ends the way the war went. `how`: held, died, fled or lost. */
export function endSiegeTale(open, cityId, how, hour) {
  const t = talesOf(open).find(x => x.kind === 'siege' && x.c === cityId && !x.end);
  if (t) t.end = { how, at: hour };
}

/** The particle follows the name as it is. */
const fill = (text, w) => text.replace(/\{(\w)(?::([^}]+))?\}/g, (_, key, particle) => (particle ? withParticle(w[key] || '', particle) : w[key] || ''));
const wordsOf = t => ({ ...t.v, c: getCity(t.c).name });
export const titleOf = t => frameOf(t)?.title || '';

/** A story as far as it is told by now: { tale, kind, title, form, city, scenes: [{ n, at, day, hour, minute, lines, isEnd }], isOver, next }. `next`: when the next scene comes, or null if nobody knows. */
export function tellTale(t, now) {
  const f = frameOf(t);
  if (!f) return null;
  const words = wordsOf(t);
  const until = t.end ? t.end.at : Infinity;
  const isRecord = t.kind === 'record';
  const times = f.scenes.map((lines, i) => ({ lines, at: at(t, i) })).filter(x => isRecord || x.at < until);
  if (t.end && !isRecord) times.push({ lines: f.ends[t.end.how] || Object.values(f.ends)[0], at: until + 0.4, isEnd: true });
  const scenes = times.filter(x => x.at <= now).map((x, i) => { const all = Math.floor(x.at * 60); return { n: i + 1, at: x.at, day: dayAt(Math.floor(x.at)), hour: hourOf(Math.floor(x.at)), minute: ((all % 60) + 60) % 60, lines: x.lines.map(l => fill(l, words)), isEnd: Boolean(x.isEnd) }; });
  const next = times.find(x => x.at > now)?.at ?? null;
  return { tale: t, kind: t.kind, title: f.title, form: f.form || '', c: t.c, city: words.c, scenes, isOver: Boolean(t.end) && next === null, next };
}
/** All that was told so far, what goes on first, the newest first. */
export const toldBy = (open, now) => talesOf(open).map(t => tellTale(t, now)).filter(x => x?.scenes.length)
  .sort((a, b) => Number(a.isOver) - Number(b.isOver) || b.scenes.at(-1).at - a.scenes.at(-1).at);

/** A record whose last piece was found, and which leads to this city. */
export const openRecord = (open, cityId = null) => talesOf(open).find(t => t.kind === 'record' && frameOf(t) && !t.seen && (!cityId || t.c === cityId) && open.hours >= lastAt(t) && open.hours < lastAt(t) + TALE.OPEN_DAYS * 24) || null;
export const isVisitable = (open, t) => openRecord(open, t.c) === t;
/** What is found there: { text, to, sect, title }. */
export function visitRecord(open, i) {
  const t = talesOf(open).find(x => x.i === i && x.kind === 'record');
  const f = t && frameOf(t);
  return f ? { text: fill(f.visit, wordsOf(t)), to: f.to, sect: f.sect || null, title: f.title } : null;
}
