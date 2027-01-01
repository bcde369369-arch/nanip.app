// Watch Trial: lets the world run on the clock of the real one with nobody playing, and notes what the news, the war, the named and the heads of powers do.
// And what souls bring: how fast the hero and those who are called grow, and how hard a soul is to bind. All by the very rules of the game; no AI, no game is touched.
import { getCity } from './earthAtlas.js?v=1.1.0';
import { RACE_IDS, warStatus } from './earthWar.js?v=1.9.0';
import { endFollows, followsOf, toggleFollow } from './follow.js?v=1.5.0';
import { newWorld } from './livingTrial.js?v=1.121.0';
import { alertOf, heardBy, missedSince, timeOf } from './newsWire.js?v=1.13.0';
import { factionName, passHours, spotOf } from './openWorld.js?v=1.136.0';
import { bornPowers, headStatus } from './powerHeads.js?v=1.1.0';
import { RATE, START_HOUR, dayAt, startReal } from './realClock.js?v=1.1.0';
import { rumorsOf } from './sectRumors.js?v=1.2.0';
import { SECTS } from './hiddenSects.js?v=1.9.0';
import { BODY, GROWTH, growCalled, growthOf, levelOf, needOf } from './servantBody.js?v=1.9.0';
import { amountOf, levelPowers } from './powers.js?v=1.3.0';
import { SOUL_SIZES, takeFallen, weighBinding } from './soulBinding.js?v=1.49.0';
import { SHARE, beastWorth } from './soulDrink.js?v=1.1.0';
import { figureStatus } from './warFigures.js?v=1.3.0';

export const WATCH = { number: 1, days: 30, worlds: 8 };
export const FOLLOWING = { '': '아무도 안 따라간다', city: '내가 있는 도시', champ: '가장 두려운 선봉장' };
const NOON = Date.UTC(2026, 0, 1, 3);
export const REAL_DAY = 24 * RATE / 24; // Days of the game in one of the real world

/** One world: { days: [{ day, held: { race }, all, rising, lost, freed }], wire, alerts, dead, open, state, from }. `wire` holds every line, the oldest first. */
export function watchTrial(options = {}) {
  const { number, days, follow } = { ...WATCH, follow: '', ...options };
  const { state } = newWorld({ number });
  const { open } = state.story;
  startReal(open, NOON);
  const from = open.hours;
  const lines = new Map();
  const dead = new Map();
  const rumors = new Map();
  const seen = [];
  const alerts = [];
  for (let i = 1; i <= days; i++) {
    if (follow === 'city' && i === 1) { const { city } = spotOf(open, open.spot); toggleFollow(open, { kind: 'city', name: getCity(city).name, c: city, role: '도시' }, dayAt(open.hours)); }
    if (follow === 'champ' && !followsOf(open).some(f => !f.end) && open.war) {
      open.follow = []; // One life after another: the next to be feared takes the star
      const champ = figureStatus(open).champs[0];
      if (champ) toggleFollow(open, { kind: 'name', name: champ.name, role: `${champ.raceName}의 선봉장` }, dayAt(open.hours));
    }
    const was = open.hours;
    passHours(state, from + i * 24);
    if (follow) endFollows(open);
    for (const x of open.wire || []) if (timeOf(x) >= from) lines.set(`${x.d}|${x.t}`, x);
    for (const x of open.legends?.dead || []) dead.set(`${x.d}|${x.n}|${x.c}`, { ...x, city: getCity(x.c)?.name || '' });
    for (const r of rumorsOf(open)) rumors.set(`${r.day}|${r.sect}`, { ...r, name: SECTS[r.sect].name, where: getCity(r.city).name });
    for (let h = was; h < open.hours; h += 0.5) { const x = alertOf(open, h, h + 0.5); if (x) alerts.push(x); } // Seven minutes of the real world at a time
    const war = open.war && warStatus(open.war);
    seen.push({ day: dayAt(open.hours), held: Object.fromEntries(RACE_IDS.map(id => [id, war?.races.find(r => r.id === id).held || 0])), all: war?.held.length || 0, rising: war?.rising.length || 0, lost: open.war?.lost || 0, freed: war?.freed || 0 });
  }
  return { days: seen, wire: [...lines.values()].sort((a, b) => timeOf(a) - timeOf(b)), alerts, dead: [...dead.values()].sort((a, b) => a.d - b.d), rumors: [...rumors.values()].sort((a, b) => a.day - b.day), open, state, from };
}

/** How many lines of each kind, and how many alerts of each: { wire: { war: 3 }, alerts: { fell: 1 } }. */
const countBy = (list, of) => list.reduce((sum, x) => ({ ...sum, [of(x)]: (sum[of(x)] || 0) + 1 }), {});
export const watchCounts = trial => ({ wire: countBy(trial.wire, x => x.k), alerts: countBy(trial.alerts, x => x.a) });

/** The heads of the powers as the trial left them: [{ name, power, head, since, isNew, isEmpty, isBorn }]. */
export const headsAfter = ({ open }) => headStatus(open, id => open.powers?.f[id] && !open.powers.f[id].gone)
  .map(h => ({ ...h, power: factionName(open, h.id), isBorn: bornPowers(open).some(b => b.id === h.id) }));

/** The player shuts the game on day `begin` and comes back `away` hours of the real world later. */
export function awayTrial({ number = 1, begin = 20, away = 24 } = {}) {
  const { state } = newWorld({ number });
  const { open } = state.story;
  startReal(open, NOON);
  const left = open.hours + (begin - 1) * 24;
  passHours(state, left);
  const held = open.war ? warStatus(open.war).held.length : 0;
  const lines = new Map();
  const to = left + away * RATE;
  for (let h = left; h < to;) { h = Math.min(to, h + 24); passHours(state, h); for (const x of open.wire) if (timeOf(x) > left) lines.set(`${x.d}|${x.t}`, x); }
  return { hours: to - left, days: dayAt(to) - dayAt(left), clock: [left, to].map(h => ({ day: dayAt(h), hour: (START_HOUR + h) % 24 })), count: lines.size, kept: heardBy(open, to).length, told: missedSince(open, left, to), held: [held, open.war ? warStatus(open.war).held.length : 0] };
}

// ----- Souls -----

export const SOUL_TRIAL = { number: 1, days: 30, worlds: 1, perDay: 3, kinds: 5, strength: 72, path: 'demon' };
export const PATHS = { demon: '숨을 끊고 들이켠다', angel: '보내 준다 (절반만 남는다)' };
/** One size of servant is out all the time, and one beast wins every fight. */
function hero(size) {
  const { state } = newWorld({ number: 1 });
  const skill = (id, more) => ({ id, name: id, kind: 'summon', power: 'ghost', stat: 'ARC', bonus: 0, level: 1, ...more });
  if (size) {
    state.story.souls.servants = [{ id: 'trial', name: '종', size, awake: true, loyal: false, story: '' }];
    state.skills = [...state.skills.filter(s => !s.gift), skill('trial-servant', { servant: 'trial' }), skill('trial-beast', {})];
    state.story.souls.last = 'trial-beast';
  }
  return state;
}
/** So many fallen beasts a day: [{ day, level, xp, ghost, servant, beast }]. `size` adds a servant who stands by and a beast that wins. */
export function drinkTrial(options = {}) {
  const { days, perDay, kinds, strength, path, size, feed } = { ...SOUL_TRIAL, size: null, feed: 0, ...options };
  const state = hero(size);
  const each = strength / 6;
  const foe = { stats: Object.fromEntries(['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'].map(k => [k, each])) };
  const seen = [];
  let n = 0;
  for (let day = 1; day <= days; day++) {
    for (let i = 0; i < perDay; i++, n++) {
      const name = `괴수 ${n % kinds}`;
      if (feed && i < feed) { growCalled(state, skill => (skill.servant ? beastWorth(foe) * SHARE.fed : 0)); continue; }
      takeFallen(state, { name, foe: { name, ...foe }, size: 'grudge', human: false, part: path === 'demon' ? 1 : 0.5, worth: beastWorth(foe), ask: false, beast: true }, false);
      state.turn += 1;
    }
    const beast = state.skills.find(s => s.id === 'trial-beast')?.beast;
    seen.push({ day, level: state.level, xp: Math.round(state.xp || 0), ghost: amountOf(state, 'ghost').max, servant: size ? levelOf(state.story.souls.servants[0]) : 0, beast: beast ? levelOf(beast) : 1 });
  }
  return seen;
}
/** What each level brings, by size: [{ level, hp, need, judge }]. */
export const levelsOf = (size, levels) => levels.map(lv => ({ level: lv, hp: BODY[size] + GROWTH.hp * (lv - 1), need: needOf({ size, lv }), judge: growthOf(lv) }));

/** How each size answers the binding of a hero: [{ size, dc, bonus, chance, cost, loss, tries }]. */
export function bindTrial({ level = 1, weak = true, heard = false, known = false } = {}) {
  const { state } = newWorld({ number: 1 });
  for (let i = 1; i < level; i++) { state.level += 1; levelPowers(state); }
  const ghost = amountOf(state, 'ghost').max;
  return Object.keys(SOUL_SIZES).map(size => {
    state.story.souls.now = { soul: { id: 'trial', size, name: '혼', known }, weak, heard: heard ? '들음' : null, seized: false };
    const w = weighBinding(state);
    return { size, ...w, tries: Math.min(Math.ceil(1 / w.chance), 99), ghost };
  });
}

