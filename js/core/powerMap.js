// Power Map: which power is strongest in every country today. It only reads the game and changes nothing.
// A power has three seats somewhere on earth. Its hold reaches as far as its strength carries, so borders move with every war.
// This is what everybody can see. It says nothing of who took the child: that power is treated like all the others.
import { COUNTRIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { FACTIONS } from './earthStory.js?v=1.6.0';
import { CLANS } from './fiveClans.js?v=1.4.0';
import { homeCity, mindOf } from './factionMind.js?v=1.0.0';
import { knownSects, SECTS } from './hiddenSects.js?v=1.9.0';
import { heirOf, isGone, POWER_RULES } from './livingFactions.js?v=1.12.0';
import { isHeld } from './earthWar.js?v=1.9.0';
import { factionName, powerIds } from './openWorld.js?v=1.103.0';
import { bornPowers } from './powerHeads.js?v=1.1.0';
import { DARK_HOUSES } from './bloodCold.js?v=1.2.0';
import { SCHOOLS } from './schoolStory.js?v=1.0.0';
import { SEAL_HOUSES } from './sealStory.js?v=1.0.0';
import { STRONG_HOUSES } from './strongStory.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

const HOUSES = { ...SCHOOLS, ...SEAL_HOUSES, ...STRONG_HOUSES, ...DARK_HOUSES };
const SEATS = 3;
const REACH = 900; // Kilometres that count like nothing: next door is as good as home
const TAKEN = 0.6; // How much a country leans to the one who took all its cities

/** The numbers of this engine, for its page. */
export const MAP_RULES = { SEATS, REACH, TAKEN };

const HOMES = COUNTRIES.filter(c => c.part !== '남극').map(c => c.cities[0]);
const kept = new Map();
/** Where each power sits, far from the seats of the others. The same for the whole game. */
export function seatsOf(open, ids) {
  const key = `${open.seed}|${ids.join()}`;
  if (kept.has(key)) return kept.get(key);
  const seats = [];
  for (let round = 0; round < SEATS; round++) {
    ids.forEach((id, i) => {
      const tries = Array.from({ length: 7 }, (_, n) => HOMES[Math.floor(seeded(open.seed, 88000 + round * 997 + i * 61 + n) * HOMES.length)]);
      const alone = city => Math.min(9e9, ...seats.map(s => distanceKm(s.city, city)));
      seats.push({ id, city: tries.sort((a, b) => alone(b) - alone(a))[0] });
    });
  }
  kept.clear();
  kept.set(key, seats);
  return seats;
}

const powerOf = (open, id) => open.powers?.f[id]?.power ?? 50;

/** How strongly each power holds a country, the strongest first: [{ id, score, from, km }], `from` being the seat that reaches it best. */
function holdsOf(open, country, seats, taken) {
  const [capital] = country.cities;
  const best = {};
  for (const s of seats) {
    const km = distanceKm(s.city, capital);
    const score = powerOf(open, s.id) / (km + REACH);
    if (!best[s.id] || score > best[s.id].score) best[s.id] = { id: s.id, score, from: s.city, km, taken: 0 };
  }
  for (const t of taken.filter(x => x.city.country === country.code)) {
    const top = Math.max(...Object.values(best).map(b => b.score));
    best[t.by] ||= { id: t.by, score: 0, from: t.city, km: 0, taken: 0 };
    best[t.by].score += top * TAKEN / country.cities.length;
    best[t.by].taken += 1;
  }
  return Object.values(best).sort((a, b) => b.score - a.score);
}
/** The same for one country, for the engine page. */
export const contestOf = (state, map, code) => holdsOf(state.story.open, COUNTRIES.find(c => c.code === code), map.seats, map.taken);

/** { owner: { KR: 'clan' }, held: { FR: 'horn' }, taken: [{ city, by }], seats: [{ id, city }] }: seats of the fallen belong to who took their place. */
export function powerMap(state) {
  const { open } = state.story;
  // A hidden sect has one house, always at the same place, so nobody else's borders jump when its name is learned
  const sects = knownSects(open);
  const clans = powerIds(open).filter(id => homeCity(open, id)); // Those with one house, whoever made them
  const born = bornPowers(open); // Nor when a power breaks in two
  const homes = [...seatsOf(open, powerIds(open).filter(id => !sects.includes(id) && !clans.includes(id) && !born.some(b => b.id === id))), ...clans.map(id => ({ id, city: getCity(homeCity(open, id)) })), ...born.map(b => ({ id: b.id, city: getCity(b.city) })), ...sects.map(id => ({ id, city: getCity(SECTS[id].city) }))];
  const seats = homes.map(s => ({ id: heirOf(open, s.id), city: s.city }));
  const taken = Object.entries(open.powers?.land || {}).map(([city, land]) => ({ city: getCity(city), by: heirOf(open, land.to), from: heirOf(open, land.from) })).filter(t => t.city);
  const owner = {};
  const held = {};
  for (const country of COUNTRIES) {
    owner[country.code] = holdsOf(open, country, seats, taken)[0].id;
    const lost = country.cities.filter(c => isHeld(open.war, c.id));
    if (lost.length * 2 > country.cities.length) held[country.code] = open.war.cities[lost[0].id].by;
  }
  return { owner, held, taken, seats };
}

/** One power for the panel under the map. */
export function powerCard(state, map, id) {
  const { open } = state.story;
  const p = open.powers;
  const name = x => factionName(open, x);
  const tie = other => p?.ties[[id, other].sort().join('|')] ?? 0;
  const others = powerIds(open).filter(x => x !== id && !isGone(open, x));
  const countries = COUNTRIES.filter(c => map.owner[c.code] === id && !map.held[c.code]);
  return {
    id, name: name(id), mind: isGone(open, id) ? null : mindOf(open, id, name), about: FACTIONS[id]?.about || SECTS[id]?.about || CLANS[id]?.about || HOUSES[id]?.about || bornPowers(open).find(b => b.id === id)?.about || [...(open.guests?.factions || []), ...(open.cast?.factions || [])].find(f => f.id === id)?.about || '', power: isGone(open, id) ? 0 : powerOf(open, id), rep: state.factions.find(f => f.id === id)?.rep || 0,
    gone: isGone(open, id) ? { day: p.f[id].gone.day, by: name(p.f[id].gone.by) } : null,
    countries: countries.length, places: countries.slice(0, 6).map(c => c.name), taken: map.taken.filter(t => t.by === id).map(t => t.city.name),
    wars: (p?.wars || []).filter(w => w.a === id || w.b === id).map(w => ({ foe: name(w.a === id ? w.b : w.a), city: getCity(w.city)?.name || '' })),
    allies: (p?.pacts || []).filter(x => x.split('|').includes(id)).map(x => name(x.split('|').find(y => y !== id))),
    foes: isGone(open, id) ? [] : others.filter(x => tie(x) <= POWER_RULES.HATE / 2).sort((a, b) => tie(a) - tie(b)).slice(0, 3).map(name)
  };
}

/** The strongest power of the country the player is in, for the writer of the scenes. */
export function rulerHere(state, code) {
  const map = powerMap(state);
  return map.held[code] ? '' : factionName(state.story.open, map.owner[code]);
}
