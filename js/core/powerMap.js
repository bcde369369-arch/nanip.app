// Power Map: which power is strongest in every country today. It only reads the game and changes nothing.
// A power has three seats somewhere on earth. Its hold reaches as far as its strength carries, so borders move with every war.
// This is what everybody can see. It says nothing of who took the child: that power is treated like all the others.
import { COUNTRIES, distanceKm, getCity } from './earthAtlas.js?v=1.0.0';
import { FACTIONS } from './earthStory.js?v=1.0.0';
import { heirOf, isGone, POWER_RULES } from './livingFactions.js?v=1.0.0';
import { isHeld } from './earthWar.js?v=1.1.0';
import { factionName, powerIds } from './openWorld.js?v=1.24.0';
import { seeded } from './soulEngine.js?v=1.5.0';

const SEATS = 3;
const REACH = 900; // Kilometres that count like nothing: next door is as good as home
const TAKEN = 0.6; // How much a country leans to the one who took all its cities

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

/** { owner: { KR: 'clan' }, held: { FR: 'horn' }, taken: [{ city, by }], seats: [{ id, city }] }: seats of the fallen belong to who took their place. */
export function powerMap(state) {
  const { open } = state.story;
  const seats = seatsOf(open, powerIds(open)).map(s => ({ id: heirOf(open, s.id), city: s.city }));
  const taken = Object.entries(open.powers?.land || {}).map(([city, land]) => ({ city: getCity(city), by: heirOf(open, land.to), from: heirOf(open, land.from) })).filter(t => t.city);
  const owner = {};
  const held = {};
  for (const country of COUNTRIES) {
    const [capital] = country.cities;
    const score = {};
    for (const s of seats) score[s.id] = Math.max(score[s.id] || 0, powerOf(open, s.id) / (distanceKm(s.city, capital) + REACH));
    for (const t of taken.filter(x => x.city.country === country.code)) {
      const share = TAKEN / country.cities.length;
      const best = Math.max(...Object.values(score));
      score[t.by] = (score[t.by] || 0) + best * share;
    }
    owner[country.code] = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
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
    id, name: name(id), about: FACTIONS[id]?.about || '', power: isGone(open, id) ? 0 : powerOf(open, id), rep: state.factions.find(f => f.id === id)?.rep || 0,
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
