// Open World: after the bottle the whole earth is the stage and anything may be tried.
// The engine decides where everybody is, what an act brings and how time passes. The AI only tells it.
// Every function that changes a state changes the one it is given; the caller hands over a copy.
import { clamp, inferStatFromText } from './gameBrain.js';
import { makeAbility, seeded } from './soulEngine.js?v=1.9.0';
import { beginPowers, changePower, fillPowers, fitSkill, isOpened, openPower, POWER_START } from './powers.js?v=1.3.0';
import { SOUL_KINDS } from './soulBook.js?v=1.1.0';
import { callingOf, isBoundFoe, meetFoeSoul, meetInScene, meetStray, settleCalling, takeFallen } from './soulBinding.js?v=1.49.0';
import { TOMB_ROAD, asideTold, isAside, judgeRoom, outsideFor, tombNews, FIRST_NEWS } from './tomb.js?v=1.6.0';
import { OPENING_HINT } from './tombStory.js?v=1.0.0';
import { fallenOf, sizeOf, WORTH } from './soulDrink.js?v=1.1.0';
import { CITIES, COUNTRIES, cityNamed, distanceKm, findDestination, getCity, getCountry, journey } from './earthAtlas.js?v=1.1.0';
import { YOUNG, CASES, FACTIONS, FACTION_IDS, NEWS, OPEN_CITY, OPEN_ENDINGS, PEOPLE, SITUATIONS, SPOTS, TRUTHS } from './earthStory.js?v=1.7.0';
import { AMBUSH, AMBUSH_WAYS, BOSS_SHADOW, BOSS_WAYS, BREAK_IN, CHASE, CHASERS, CHASE_WAYS, CREATURES, CREATURE_WAYS, GUARD_WAYS, JOBS, MEMBERS, NAMES, NOTHING, REFUSES, STRANGERS, TRAIL, SMALL_TALK } from './earthLife.js?v=1.4.0';
import { RACES, WAR_DAY, WAYS, REVOLT, beginWar, calledNow, TIDE, endOf, endRising, endSiege, isBesieged, isHeld, isRising, luckOf, markWay, revoltWays, patrolWays, siegeWays, turnedAway, warAt, warDay, warStatus } from './earthWar.js?v=1.9.0';
import { WRAITH_WAYS, comfort, feel, lifeWords, livePeople, note, troubleOf } from './livingPeople.js?v=1.9.0';
import { warm, FEUD_WAYS, POWER_NEWS, endPower, feudIn, heirOf, isGone, makePeace, powerStatus, powersDay, powersOf, sway, warsOf } from './livingFactions.js?v=1.15.0';
import { PLOT_NEWS, PLOT_RULES, PLOT_SEEN, YOU, YOU_NEWS, plotsDay, plotsOf } from './factionPlots.js?v=1.2.0';
import { darkResult } from './darkScenes.js?v=1.1.0';
import { RATE, dawnOf, dayAt, hourOf, isReal, lastActed, moveClock } from './realClock.js?v=1.1.0';
import { heardBy, report, sampleDay, spread, stamp, timeOf } from './newsWire.js?v=1.13.0';
import { FIGURES, frontOf, legendsOf, settleFigures } from './warFigures.js?v=1.3.0';
import { beatsOf, gaugeAt, mingle, spanOf } from './frontLine.js?v=1.2.0';
import { fill, hasFinal, withParticle } from './particles.js?v=1.0.0';
import { areMenSent, fadeGrudge, grudgeOf, houseAct, intrigueStatus, jobNow, judgeHouse, judgeMen, menEvent, offersFrom, sellPay, workChoices } from './intrigue.js?v=1.26.0';
import { groupAct, groupAfter, groupChoices, groupDay, groupJobs, groupStatus, judgeGroup } from './ownHouse.js?v=1.23.0';
import { guardHelp, holdHelp, judgeVenture, squeezeChoices, squeezeJob, ventureAct, ventureAfter, ventureDay, ventureStatus } from './venture.js?v=1.29.0';
import { HOUSES, CHAEBOL_NEWS, chaebolDay, chaebolStatus, chaebolWords, houseOf, countryOf, topHouses } from './chaebol.js?v=1.9.0';
import { chronicleOf, isEventful, lastOf, recordOf } from './livingRecords.js?v=1.6.0';
import { formLine } from './forms.js?v=1.39.0';
import { COLOR, losesDay } from './coloring.js?v=1.11.0';
import { heirArt, heirDays, heirDue, heirGone, heirNews, heirNow, heirPlace, heirTrial, judgeHeir } from './heirs.js?v=1.9.0';
import { errandChoices, errandNow, errandOffer, fadeWord, huntStatus, hunterEvent, isHunted, judgeErrand, judgeHunter, takeErrand } from './bookHunt.js?v=1.9.0';
import { coreEvent, judgeCore, judgeSect, judgeStep, knownSects, sectAfter, sectChoices, sectEvent, sectHeir, sectNow, SECTS, sectStatus } from './hiddenSects.js?v=1.9.0';
import { LEAVES, asBeast, beastDay, dragOf, driveOut, endBeast, feedOn, greeting, knownIn, letLoose, youngIn } from './livingBeasts.js?v=1.3.0';
import { CLAN, CLANS, campEvent, clanAfter, clanChoices, clanDay, clanStatus, clansUp, huntIn, huntOf, huntTaken, judgeCamp, judgeClan, raiseClans } from './fiveClans.js?v=1.6.0';
import { councilAfter, councilChoices, councilDay, councilStatus, isTold, knowsCouncil, tableEvent, turnEvent } from './dragonCouncil.js?v=1.5.0';
import { SCHOOL, SCHOOLS, SCHOOL_IDS, judgeKey, judgeSchool, keyAway, keyEvent, raiseSchools, schoolAfter, schoolChoices, schoolDay, schoolHeal, schoolSeat, schoolStatus, schoolTrip } from './nineSchools.js?v=1.15.0';
import { SEAL, SEAL_HOUSES, SEAL_IDS, brokenBy, caseAway, caseEvent, enforceEvent, isEnforced, judgeCase, judgeEnforce, judgeSeal, raiseSeals, sealAfter, sealChoices, sealDay, sealSeat, sealStatus } from './sealHouses.js?v=1.17.0';
import { demonTale, judgeTale, taleBegins } from './demonTales.js?v=1.2.0';
import { judgeRival, keptIn, rivalAfter, rivalChoices, rivalComes, rivalDay, rivalEvent, rivalStatus } from './demonRivals.js?v=1.2.0';
import { beastsDay } from './beastCycle.js?v=1.11.0';
import { argashAfter, argashChoices, argashComes, argashDay, argashEvent, argashStatus, goesToIt, judgeArgash, letOut } from './argash.js?v=1.0.0';
import { askWords, judgeWord, saysWords, wordChoices, wordsAfter, wordsDay } from './lastWords.js?v=1.0.0';
import { STRONG, STRONG_HOUSES, STRONG_IDS, isShutIn, isWalled, judgeStrong, judgeStrongEvent, raiseStrong, strongAfter, strongChoices, strongDay, strongDoor, strongSeat, strongStatus, wallText } from './strongHouses.js?v=1.3.0';
import { DARK, DARK_HOUSES, DARK_IDS, darkAfter, darkChoices, darkDay, darkHeal, darkNight, darkSeat, darkStatus, judgeDark, judgeDarkEvent, raiseDark, wellAway } from './bloodCold.js?v=1.2.0';
import { CARDS } from './factionCards.js?v=1.2.0';
import { because, homeCity, mindOf, ripple } from './factionMind.js?v=1.3.0';
import { COUNCIL_WORDS } from './councilStory.js?v=1.0.1';
import { endSiegeTale, openRecord, taleDay, titleOf, visitRecord } from './tales.js?v=1.4.0';
import { rumorDay, rumorsOf, signHere } from './sectRumors.js?v=1.2.0';
import { bornPowers, headStatus, headsDay } from './powerHeads.js?v=1.1.0';
import { endFollows } from './follow.js?v=1.5.0';
import { seatsOf } from './powerMap.js?v=1.114.0';
import { canGather, judgeLeague, leagueAfter, leagueChoices, leagueEvent, leagueWords } from './sectLeague.js?v=1.11.0';
import { LEAGUE_WORDS } from './leagueStory.js?v=1.0.0';
import { MUSTER, canMuster, helpFor, judgeMuster, marchWords, musterChoices, musterDay, musterEvent, warKey } from './sectMuster.js?v=1.12.0';
import { judgeKeeper, keeperEvent } from './sectKeeper.js?v=1.7.0';
import { judgeOrder, judgeRise, orderEvent, riseEvent, riseLost, risingNow, ruleAfter, ruleChoices, ruleOf, ruleWords } from './sectRule.js?v=1.14.0';
import { clashEvent, clashStatus, isClashing, judgeClash } from './sectClash.js?v=1.15.0';
import { offersOf } from './bookTrade.js?v=1.7.0';
import { moneyText } from './money.js?v=1.0.0';
import { booksOnSale, buyChoice, gatherChoice, judgeMagic, magicChoice, readChoice } from './magic.js?v=1.8.0';
import { carvedEnd, carvedHelp, judgeCarving } from './carving.js?v=1.20.0';
import { dealChoice, judgeDeal, stallOf } from './engraving.js?v=1.9.0';
import { changeChoice, choiceFor, learnBreath, TRAIN_HOURS, trainChoice, trainResult } from './heartRules.js?v=1.25.0';
import { EVENT_WAYS, beastGold, beastStats } from './worldCast.js?v=1.29.0';

export { fill, withParticle };
export const DAUGHTER = 'sujeong';
export const MAX_HEAT = 5;
const START_HOUR = 22; // The night of the fire
const PLAN_EVERY = 36; // Hours between two steps of the hidden plan
const PLAN_REAL = 24 * 30; // The same by the clock that goes on by itself, about a week of the real world: nobody is hurried
const TAKES_TIME = new Set(['travel', 'rest', 'work', 'wait', 'forge']); // What moves that clock ahead. Everything else happens while it runs
const MAX_COMPANIONS = 3;
const MAX_TRIES = 2;
const LEAD_DONE = '하고 싶은 일을 하며 산다. 안전한 곳에서 언제든 이야기를 맺을 수 있다';
const TRUST = { joins: 50, ally: 70, foe: 15, good: 60 };
export const BASE_COST = 100;
const INN_COST = 3;
const HOURS = { talk: 1, search: 2, fight: 1, steal: 1, event: 1, go: 1, rest: 8, train: TRAIN_HOURS, work: 6, wait: 4, deal: 1, errand: 2, sect: 2, rule: 1, carve: 4, spell: 4, heir: 1, free: 1, gate: 1, join: 1, part: 1, take: 1, case: 2, base: 1, band: 2, end: 1, refuse: 0, front: 1, hunt: 1, scene: 1 };

const openOf = state => state.story?.open || null;
/** The factions that came later: brought by the player, or sent into every game by the author. */
const houses = open => [...(open.guests?.factions || []), ...(open.cast?.factions || []), ...bornPowers(open)];
/** A faction of this world, or one the player brought along from the vault. */
export const factionName = (open, id) => FACTIONS[id]?.name || SECTS[id]?.name || CLANS[id]?.name || SCHOOLS[id]?.name || SEAL_HOUSES[id]?.name || STRONG_HOUSES[id]?.name || DARK_HOUSES[id]?.name || houses(open).find(f => f.id === id)?.name || '';
export const isOpen = state => Boolean(openOf(state));
export const truthOf = open => TRUTHS.find(t => t.id === open.truth);
const pick = (list, number) => list[Math.floor(number * list.length)];
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
/** A fixed number from 0 to 1 for a thing of this game. */
const chance = (open, name) => seeded(open.seed, codeOf(name));

// ----- Time -----

export function clockOf(hours) {
  const total = START_HOUR + hours;
  const hour = total % 24;
  return { day: Math.floor(total / 24) + 1, hour, phaseIndex: hour < 6 ? 0 : hour < 17 ? 1 : hour < 20 ? 2 : 3 };
}
const isNight = hours => [0, 3].includes(clockOf(hours).phaseIndex);

// ----- Places -----

export function situationOf(open, code) {
  if (code === 'KR') return { id: 'guarded', ...SITUATIONS.guarded };
  const ids = Object.keys(SITUATIONS);
  const id = pick(ids, chance(open, `situation-${code}`));
  return { id, ...SITUATIONS[id] };
}

const HAND_CITIES = new Map(SPOTS.map(s => [cityNamed(s.city).id, s.city]));
const nestCity = open => cityNamed(truthOf(open).nest[0]);
const nestSpot = open => {
  const { nest: [, name, desc], faction } = truthOf(open);
  return { id: 'nest', city: nestCity(open).id, name, desc, danger: 4, faction, isNest: true };
};

/** The factions with a house in a city nobody wrote by hand. */
function housesIn(open, cityId) {
  const mine = truthOf(open).faction;
  const first = chance(open, `house1-${cityId}`) < 0.5 ? mine : pick(FACTION_IDS, chance(open, `house2-${cityId}`));
  const second = pick(FACTION_IDS, chance(open, `house3-${cityId}`));
  const born = second !== first && chance(open, `house4-${cityId}`) < 0.5 ? [first, second] : [first];
  const land = open.powers?.land[cityId];
  if (!open.powers) return born;
  // What was taken in a war, and what is left of the fallen. The ones who took the child never lose a house: the clues are there
  const kept = born.filter(f => f === mine || f !== land?.from).concat(land && FACTIONS[land.to] ? [land.to] : []).map(f => (f === mine ? f : heirOf(open, f))).filter(f => FACTIONS[f]);
  return [...new Set(kept)].slice(0, 3);
}

function writtenSpot(open, spot) { return { ...spot, city: cityNamed(spot.city).id }; }

/** Cities that may be attacked but never fall by themselves: the story takes place there. */
const moneyPlace = open => ({ city: spotOf(open, open.spot).city, safe: safeCities(open) });
const safeCities = open => new Set([...HAND_CITIES.keys(), nestCity(open).id]);
const raceIn = (open, cityId) => RACES[warAt(open.war, cityId)?.by] || null;

function ordinarySpots(open, city) {
  const situation = situationOf(open, city.country);
  const taken = isHeld(open.war, city.id) ? raceIn(open, city.id) : null;
  const spots = [
    { id: `${city.id}:center`, city: city.id, name: `${city.name} 중심가`, danger: taken ? 3 : Math.min(2, situation.danger), shop: true, desc: `${city.name}의 한복판. ${taken ? `${withParticle(taken.name, '이')} 차지한 도시다. ${taken.held}` : situation.text}` },
    { id: `${city.id}:inn`, city: city.id, name: `${city.name}의 여관`, danger: 0, safe: true, desc: '간판이 반쯤 꺼진 오래된 여관. 이름을 묻지 않고 열쇠를 준다. 창문에 십자로 테이프가 붙어 있다.' },
    ...housesIn(open, city.id).map(f => ({ id: `${city.id}:${f}`, city: city.id, name: FACTIONS[f].place, faction: f, danger: 1, desc: FACTIONS[f].about }))
  ];
  if (chance(open, `gate-${city.id}`) < 0.3 + situation.danger * 0.15) spots.push({ id: `${city.id}:gate`, city: city.id, name: `${city.name}의 게이트`, gate: true, danger: 3, desc: '하늘과 땅 사이가 세로로 벌어져 있다. 틈에서 계절이 다른 바람이 분다.' });
  return spots;
}

/** Every place known in a city, those the story made on the way included. */
export function spotsIn(open, cityId) {
  const spots = HAND_CITIES.has(cityId) ? SPOTS.filter(s => s.city === HAND_CITIES.get(cityId)).map(s => writtenSpot(open, s)) : ordinarySpots(open, getCity(cityId));
  const made = open.made.filter(s => s.city === cityId);
  const nest = open.clues.includes(4) && nestCity(open).id === cityId ? [nestSpot(open)] : [];
  const named_ = spot => (open.descs[spot.id] ? { ...spot, desc: open.descs[spot.id] } : spot);
  const told = spot => (spot.faction && !spot.isNest && isGone(open, spot.faction) ? { ...named_(spot), faction: heirOf(open, spot.faction), desc: `${factionName(open, spot.faction)}의 간판은 내려가고 ${factionName(open, heirOf(open, spot.faction))}의 표식이 걸려 있다. ${named_(spot).desc}` } : named_(spot));
  return [...spots, ...made, ...nest].map(told);
}

export function spotOf(open, id) {
  if (id === 'nest') return nestSpot(open);
  const hand = SPOTS.find(s => s.id === id);
  const cityId = hand ? cityNamed(hand.city).id : id.split(':')[0];
  return spotsIn(open, cityId).find(s => s.id === id) || spotsIn(open, cityId)[0];
}
export const cityOf = open => getCity(spotOf(open, open.spot).city);

// ----- People -----

const STAT_KEYS = ['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'];
function statsFor(open, id, high) {
  const stats = Object.fromEntries(STAT_KEYS.map(key => [key, 8 + Math.floor(chance(open, `${id}-${key}`) * 6)]));
  if (high) stats[high] = 14 + Math.floor(chance(open, `${id}-high`) * 4);
  return stats;
}

/** The one person who belongs to a place nobody wrote by hand. */
function residentOf(open, spot) {
  if (!spot.id.includes(':') || spot.made || spot.gate) return null;
  const { country } = getCity(spot.city);
  const names = NAMES[country] || NAMES[getCountry(country).part];
  const id = `p-${spot.id}`;
  const stranger = pick(STRANGERS, chance(open, `${id}-role`));
  return {
    id, name: pick(names, chance(open, `${id}-name`)), at: spot.id, trust: 20 + clamp(open.fame * 4 + ({ savior: 5, conqueror: -5 }[calledNow(open.war)?.way] || 0) * (calledNow(open.war)?.level || 0), -15, 30),
    ...(spot.faction ? { role: MEMBERS[spot.faction], faction: FACTIONS[spot.faction].name, voice: '공손하지만 빈틈이 없다', goal: `${FACTIONS[spot.faction].name}의 일을 밖에 알리지 않는다`, stats: statsFor(open, id, 'SNS') }
      : { role: stranger.role, faction: `${getCountry(country).name} 사람`, voice: stranger.voice, goal: stranger.goal, stats: statsFor(open, id, stranger.high) })
  };
}

const newPerson = person => ({ secret: '', knownFacts: [], isAlive: true, ...person });

/** Where somebody is at this hour. */
function whereIs(open, npc) {
  if (npc.id === DAUGHTER) return open.found ? open.spot : 'offstage';
  if (open.companions.includes(npc.id)) return open.spot;
  if (npc.away) return npc.away.spot || 'offstage'; // Fled, or gone missing
  if (npc.post) return npc.post; // Minds a sect for the player
  if (npc.at) return npc.at;
  const written = PEOPLE.find(p => p.id === npc.id);
  return written ? (isNight(open.hours) ? written.night : written.day) : 'offstage';
}

const personOf = (state, id) => state.npcs.find(n => n.id === id);
const hereIn = state => state.npcs.filter(n => n.isAlive && n.locationId === openOf(state).spot);
/** People the player has met who would come when called. */
export const alliesOf = state => state.npcs.filter(n => n.isAlive && n.id !== DAUGHTER && n.trust >= TRUST.ally && openOf(state).met.includes(n.id));

// ----- Clues -----

/** Every place and person that can still give a clue, near ones first: [{ spot }, { who, spot }]. */
export function sourcesOf(state, index) {
  const open = openOf(state);
  const { clues, faction } = truthOf(open);
  const clue = clues[index];
  const here = cityOf(open);
  const fresh = id => !open.used.includes(id);
  const spots = clue.spots.flatMap(id => {
    if (id !== `f:${faction}`) return [id];
    const near = spotsIn(open, here.id).filter(s => s.faction === faction && !s.isNest && isFarEnough(index, here.id)).map(s => s.id);
    const korean = SPOTS.filter(s => s.faction === faction && index < 4).map(s => s.id);
    const abroad = [...CITIES].sort((a, b) => distanceKm(here, a) - distanceKm(here, b))
      .filter(c => !HAND_CITIES.has(c.id) && c.id !== here.id && isFarEnough(index, c.id)).find(c => housesIn(open, c.id).includes(faction) && fresh(`${c.id}:${faction}`));
    return [...near, ...korean, ...(abroad ? [`${abroad.id}:${faction}`] : [])];
  });
  const people = clue.who.map(id => personOf(state, id)).filter(n => n?.isAlive).map(n => ({ who: n.id, spot: whereIs(open, n) })).filter(p => p.spot !== 'offstage');
  const far = source => { const city = getCity(spotOf(open, source.spot).city); return distanceKm(here, city) + (source.spot === open.spot ? -1 : 0); };
  return [...[...new Set(spots)].filter(fresh).map(spot => ({ spot })), ...people.filter(p => fresh(p.who))].sort((a, b) => far(a) - far(b));
}

const KNOWN_BEFORE = [0, 0, 0, 2, 3]; // How much has to be known before somebody can make sense of a clue
/** No house in Korea knows the last place. */
const isFarEnough = (index, cityId) => index < 4 || getCity(cityId).country !== 'KR';

/** Clues that can be found right here: [{ index, who }], who missing when the place itself tells. */
function cluesHere(state) {
  const open = openOf(state);
  if (open.found) return [];
  const { faction, clues } = truthOf(open);
  const spot = spotOf(open, open.spot);
  const fresh = id => !open.used.includes(id);
  const list = [];
  const left = clues.map((clue, index) => ({ clue, index })).filter(({ index }) => !open.clues.includes(index) && open.clues.length >= KNOWN_BEFORE[index]);
  const isPlace = ({ clue, index }) => clue.spots.includes(spot.id) || (clue.spots.includes(`f:${faction}`) && spot.faction === faction && !spot.isNest && isFarEnough(index, spot.city));
  const place = fresh(spot.id) && left.find(isPlace);
  if (place) list.push({ index: place.index });
  for (const npc of hereIn(state)) {
    const told = fresh(npc.id) && left.find(({ clue }) => clue.who.includes(npc.id));
    if (told) list.push({ index: told.index, who: npc.id });
  }
  return list;
}

/** What the people of a sect could still find out: never the last piece, which the player has to find alone. */
const clueForThem = open => { const index = nextClue(open); return !open.found && index >= 0 && index < 4 && open.clues.length >= KNOWN_BEFORE[index] ? index : null; };
/** Something new about the child, found by others. Changes `state`; returns its text, or null. */
export function findClue(state, by) {
  const open = openOf(state);
  const index = clueForThem(open);
  if (index === null) return null;
  open.clues.push(index);
  open.found_at.push({ index, by, day: clockOf(open.hours).day });
  state.story.tries = 0;
  if (index >= 3) state.story.marks = [...state.story.marks, { npc: 'boss', by: 1, label: '그들의 약한 고리' }];
  return truthOf(open).clues[index].text;
}
/** What the world thinks of the player after an order was carried out. */
export const callWay = (state, way, by) => { const { war } = openOf(state); if (war) markWay(war, way, by); };
const nextClue = open => truthOf(open).clues.findIndex((_, i) => !open.clues.includes(i));

/** What the player is after now, and the nearest place where it may be found. */
export function leadOf(state) {
  const open = openOf(state);
  if (open.settled) return { text: LEAD_DONE, spot: null };
  if (open.piece !== null) return { text: '산 채로 이곳을 나가 수정이를 찾는다', spot: null };
  if (open.clues.includes(4)) return { text: `${nestCity(open).name}의 ${withParticle(nestSpot(open).name, '으로')} 가서 수정이를 만난다`, spot: 'nest' };
  const index = nextClue(open);
  const source = sourcesOf(state, index)[0] || null;
  return { text: truthOf(open).clues[index].lead, spot: source?.spot || null, index };
}

// ----- Travel -----

/** What a trip costs now: { km, hours, cost, by, short, closed }. */
export function tripTo(state, cityId) {
  const open = openOf(state);
  const from = cityOf(open);
  const to = getCity(cityId);
  const trip = journey(from, to);
  const situation = situationOf(open, to.country);
  const abroad = from.country !== to.country;
  const closed = abroad && situation.id === 'closed';
  const taken = isHeld(open.war, cityId); // No road leads straight into a taken city
  const folded = schoolTrip(state);
  const hours = Math.max(1, Math.round((taken || (abroad && situation.id === 'fallen') ? Math.round(trip.hours * 1.5) : trip.hours) * (folded?.hours || 1)));
  const cost = Math.round((closed ? trip.cost * 2 : trip.cost) * (folded?.cost || 1));
  return { ...trip, hours, cost, closed, short: state.gold < cost, situation, war: taken ? 'held' : isBesieged(open.war, cityId) ? 'siege' : '' };
}

// ----- Reading what the player wants -----

const SAYS = {
  refuse: /(성관계|섹스|야한|벗기|벗긴다|애무|키스|강간|추행)/,
  rest: /(잔다|잠을 |잠든|쉰다|쉬자|휴식|눈을 붙|묵는다|묵고)/,
  harden: /(몸을|몸이|체력을|체질을|근육을).{0,8}(단련|기르|기른|키우|키운|만든)|단련(한|을 한)/,
  change: /변성/,
  train: /(수련|\d성의? 벽을|운기조식|운공|내공을 쌓|공력을 (쌓|모|돌)|심법을 (익히|연마|돌|닦)|좌선|명상)/,
  spellRead: /(마법서|마도서|주문서).{0,8}(읽|펼|익)|마법을 (배운|배우|익힌|익히)/,
  spellGather: /(마력을|마나를).{0,8}(모은|모으|모아|기른|기르|키운|키우|쌓)/,
  part: /(헤어진|헤어지|두고 간다|돌려보낸|따로 가)/,
  join: /(같이 가|함께 가|같이 다니|동료가|동료로|따라와|합류|힘을 합치)/,
  kill: /(죽인|죽여|살해|목숨을 끊|목을 벤)/,
  fight: /(공격|(?:팔|손목|목|손가락)\S* (?:꺾|비튼|비틀|조른|졸라)|걷어찬|걷어차|메어친|메친|덮친|들이받|때린|때려|벤다|찌른|찔러|싸운|싸워|쓰러뜨|주먹|덤빈|쏜다|제압|베어|겨룬|겨루)/,
  steal: /(훔친|훔쳐|훔치|빼앗|털어|턴다|소매치기|슬쩍)/,
  work: /(일자리|일을 구|일을 한다|돈을 벌|돈을 번|알바|품을 판)/,
  wait: /(기다린다|시간을 보낸|때를 기다)/,
  base: /(본거지|거점|아지트)/,
  band: /(세력을|모임을|조직을|단체를|문파를).{0,12}(만든|만들|세운|세우|꾸린|이룬)/,
  gate: /금 가까이 다가|게이트.{0,10}(들어|안쪽|안을|넘어|건너)/,
  front: /(방어선|전선|성벽|최전방|침략군|(도시|사람들|시민|주민)(을|를) (지키|지킨|구하|구한)|막으러|싸우러|지키러)/,
  search: /(찾는|찾아|찾기|살핀|살펴|살피|뒤진|뒤져|조사|단서|흔적|엿듣|엿본|캐낸|캐묻|알아낸|추적)/,
  press: /(설득|협박|위협|속인|속여|부탁|캐묻|추궁|털어놓|따진|따져|사정한)/,
  talk: /(묻는|물어|말을 건|말한다|말을 한|대화|이야기를 나|이야기한|인사|“|"|전화)/
};
const RISKY = /(뛰어내|뛰어넘|기어오|오른다|잠입|숨어|숨는|몰래|부순|부수|훔|도망|달아|던진|걷어차|발로 차|강제로|밀어 올|막아|버틴|헤엄|타고 넘|마법|이능|내공|열어젖|폭파|불을 지|협상|명령한|경고한)/;
const LOCAL_GO = /(?:^|[\s,.])([가-힣A-Za-z0-9·' ]{2,24}?)(?:으로|로|에)\s*(?:간다|가자|가서|가 본다|가본다|향한다|들어간다|들른다|걸어간다|달려간다|찾아간다|올라간다|내려간다|이동한다)/;
const NOT_PLACES = /^(나|너|안|밖|위|아래|뒤|앞|옆|집|거기|여기|저기|그곳|이곳|어디|그쪽|저쪽|다시|바로|곧바|스스|따|서|홀|새|그대|억지|몰래|천천히|혼자|함께)$/;

// "집으로 간다": the hero's own room, unless it is somebody's house
const HOMEWARD = /(?:^|[,.]\s*|(?:내|우리|다시|이제|바로|일단|그만|대성의)\s)집(?:으로|에)\s/;

const plainly = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // names from outside may hold signs

// A corner of the place where the player already stands (‘종 앞’, ‘마당 구석’, ‘뒷방’): a few steps, not a journey that leaves everybody behind
const PLACES = /(집|역|시장|마을|동네|병원|여관|호텔|모텔|학교|가게|상가|상점|백화점|편의점|약국|거리|골목|시내|공원|산|강|바다|해변|항구|부두|공항|터미널|정류장|식당|카페|술집|서점|도서관|박물관|미술관|성당|교회|사원|회사|사무실|건물|빌딩|아파트|본부|대피소|피난처|검문소|공장|농장|숲|섬|광장|궁|성|시청|구청|경찰서|소방서|연구소|은행|극장|체육관|경기장|묘지|능선|계곡|호수|국밥|도장|신전|유적|기지|부대|타워|센터|마켓|스트리트|파크|하우스|저택|클럽|교|철길|도로|길)$/;
const NEARBY = /(마당|종각|대웅전|법당|뒷방|안방|방|부엌|주방|문|현관|계단|창문|창가|복도|화장실|마루|책상|탁자|침대|카운터|기둥|벽|불가|아궁이|장독대)$/;
export function isNearby(name) {
  const [, base, part] = /^(.+?)\s*(앞|옆|곁|뒤|밑|아래|위|구석|가운데|한가운데|안쪽|쪽|끝)$/.exec(name) || [];
  return part ? !PLACES.test(base) : NEARBY.test(name);
}

function placeWanted(state, text) {
  const open = openOf(state);
  const here = cityOf(open);
  // A place of this city, by its name or the last word of it
  const going = /(간다|가자|가서|가 본다|향한|들어간|들른|걸어간|달려간|찾아간|올라간|내려간|이동)/.test(text);
  if (!going) return null;
  if (HOMEWARD.test(text)) { const home = SPOTS.find(s => s.id === 'home'); const city = cityNamed(home.city).id; return open.spot === home.id ? null : city === here.id ? { type: 'go', spot: home.id } : { type: 'travel', city, spot: home.id }; }
  const local = spotsIn(open, here.id).filter(s => s.id !== open.spot);
  const found = local.find(s => text.includes(s.name)) || local.find(s => { const last = s.name.split(' ').at(-1); return last.length > 1 && new RegExp(`${last}(으로|로|에)`).test(text); });
  if (found) return { type: 'go', spot: found.id };
  // Somebody brought from the vault is known to be there, wherever on earth that is
  const guest = (state.npcs || []).find(n => n.guest && n.isAlive && n.at && n.at !== open.spot && new RegExp(`${plainly(n.name)}(에게|한테|을 만나|를 만나|을 찾아|를 찾아|이 있는|가 있는)`).test(text));
  if (guest && !open.companions.includes(guest.id)) { const { city } = spotOf(open, guest.at); return city === here.id ? { type: 'go', spot: guest.at } : { type: 'travel', city, spot: guest.at }; }
  const known = SPOTS.find(s => s.id !== open.spot && text.includes(s.name));
  if (known) return { type: 'travel', city: cityNamed(known.city).id, spot: known.id };
  const far = findDestination(text);
  if (far && far.city.id !== here.id && !(far.country && far.country.code === here.country)) return { type: 'travel', city: far.city.id };
  const named = LOCAL_GO.exec(text)?.[1].trim().replace(/^.*(?:에서|하고|타고|데리고|나와|나가|찾아|찾으러|만나러|위해|함께|같이|들고|메고)\s+/, '').replace(/^(.)으$/, '$1'); // "밖으로" is no place called 밖으
  // "박말순 국밥집으로", "박말순에게 간다": where that person is, not a new place
  const sought = (state.npcs || []).find(n => n.locationId && spotsIn(open, here.id).some(s => s.id === n.locationId) && (named?.includes(n.name) || new RegExp(`${plainly(n.name)}(에게|한테|을 만나|를 만나|을 찾아|를 찾아)\\S*\\s*(간다|가자|가서|향한|찾아간|이동)`).test(text)));
  if (sought) return sought.locationId === open.spot ? null : { type: 'go', spot: sought.locationId };
  if (!named || named.length < 2 || named.split(' ').length > 4 || NOT_PLACES.test(named) || isNearby(named) || [here.name, spotOf(open, open.spot).name].includes(named)) return null;
  return { type: 'go', name: named.slice(0, 20) };
}

const namedIn = (state, text) => hereIn(state).find(n => text.includes(n.name) || (n.name.length > 2 && text.includes(n.name.slice(1)))) || null;

/** The act a sentence asks for. Never changes anything. */
function actOf(state, text) {
  const open = openOf(state);
  if (SAYS.refuse.test(text) && (/(수정|아이|소녀|소년|딸|어린|학생)/.test(text) || open.found)) return { type: 'refuse' };
  if ((SAYS.kill.test(text) || SAYS.fight.test(text)) && /(수정|아이를|소녀를|소년을|딸을)/.test(text) && !/(지키|구하|위해|괴롭힌)/.test(text)) return { type: 'refuse' };
  if ((SAYS.refuse.test(text) || SAYS.kill.test(text) || SAYS.fight.test(text)) && namedIn(state, text)?.young && !/(지키|구하|위해|괴롭힌)/.test(text)) return { type: 'refuse' };
  if (open.event) return { type: 'event' };
  if (SAYS.front.test(text) && (isBesieged(open.war, cityOf(open).id) || isRising(open.war, cityOf(open).id))) return { type: 'front' };
  if (SAYS.front.test(text) && feudIn(open, cityOf(open).id)) return { type: 'front', feud: true };
  const beast = beastsIn(open, cityOf(open).id).find(b => text.includes(b.name));
  if (beast) return { type: 'hunt', beast: beast.id };
  const sent = sentIn(open, cityOf(open).id).find(e => text.includes(e.name));
  if (sent) return { type: 'scene', event: sent.id };
  const who = namedIn(state, text)?.id;
  if (SAYS.spellGather.test(text)) return { type: 'spell', how: 'gather' };
  if (SAYS.spellRead.test(text) && state.story.magic?.books.length) return { type: 'spell', how: 'read' };
  const place = placeWanted(state, text);
  if (place && !SAYS.join.test(text)) return place;
  if (who && SAYS.part.test(text) && open.companions.includes(who)) return { type: 'part', who };
  if (who && SAYS.join.test(text)) return { type: 'join', who };
  if (SAYS.kill.test(text) && who) return { type: 'fight', who, kill: true };
  if (SAYS.fight.test(text) && who) return { type: 'fight', who };
  if (SAYS.steal.test(text)) return { type: 'steal', who };
  if (SAYS.harden.test(text)) return { type: 'train', body: true };
  if (SAYS.change.test(text)) return { type: 'train', change: true };
  if (SAYS.train.test(text)) return { type: 'train' };
  if (SAYS.band.test(text)) return { type: 'band', name: /[‘'“"]([^’'”"]{2,16})[’'”"]/.exec(text)?.[1] };
  if (SAYS.base.test(text)) return { type: 'base' };
  if (SAYS.rest.test(text)) return { type: 'rest' };
  if (SAYS.work.test(text)) return { type: 'work' };
  if (spotOf(open, open.spot).gate && SAYS.gate.test(text)) return { type: 'gate' };
  if (who && (SAYS.press.test(text) || SAYS.search.test(text))) return { type: 'talk', who, press: true };
  if (SAYS.search.test(text)) return { type: 'search' };
  if (who && SAYS.talk.test(text)) return { type: 'talk', who };
  if (SAYS.wait.test(text)) return { type: 'wait' };
  return { type: 'free', who, risky: RISKY.test(text) || Boolean(SAYS.press.test(text)) || !['custom', 'trust'].includes(inferStatFromText(text).tag) };
}

const FREE_PATHS = [['watcher', /지켜본|지켜보|기다린|외면|모른 척|숨|물러|몰래/], ['angel', /구한|구해|지킨|지켜|보호|치료|살린|막아선|나누/], ['demon', /부순|부수|죽|위협|협박|빼앗|훔|때리|때린|힘으로|불을 지/], ['human', /설득|대화|말|묻|부탁|사과|찾|함께|같이/]];
const pathIn = text => FREE_PATHS.find(([, words]) => words.test(text))?.[0] || null;

const ALWAYS_ROLLS = new Set(['event', 'fight', 'steal', 'search', 'gate', 'case']);

/**
 * An act made ready to be weighed: { tag: 'open', act, roll, stat, dc, path, foe, duel }. `roll` is false for everyday things.
 * Buttons already bring all of it; words typed by the player and skills are read here.
 */
export function readAct(state, text, meta = null) {
  if (meta?.act) return meta;
  const open = openOf(state);
  const inferred = inferStatFromText(text);
  const { event } = open;
  if (meta?.skillId) {
    const act = event ? { type: 'event' } : cluesHere(state).some(c => !c.who) ? { type: 'search' } : { type: 'free', risky: true };
    return { ...meta, tag: 'open', act, roll: true, foe: event?.foe?.id || null, duel: null };
  }
  if (isAside(event, text, state.story.adventure?.first?.name)) return { tag: 'open', act: { type: 'aside' }, roll: false, path: null, foe: null, duel: null };
  const act = actOf(state, text);
  if (act.type === 'train') { const train = choiceFor(state, act); return train.blocked ? { tag: 'open', act, roll: false, path: null, foe: null, duel: null } : train; }
  if (act.type === 'spell') { const magic = magicChoice(state, act, spotOf(open, open.spot)); return magic.blocked ? { tag: 'open', act, roll: false, path: null, foe: null, duel: null } : magic; }
  const spot = spotOf(open, open.spot);
  const said = act.type === 'talk' && saysWords(state, text, act.who, spot);
  if (said) return { tag: 'open', act: said, roll: false, path: null, foe: null, duel: null };
  const clue = ['talk', 'search'].includes(act.type) && cluesHere(state).find(c => c.who === act.who);
  const npc = act.who && personOf(state, act.who);
  if (act.type === 'talk' && !act.press && clue) act.press = /(수정|딸|불|그날|아이|교단|본부|노바렌|청산회|시장|악마|계약|문지기|어디|누구)/.test(text);
  if (act.type === 'talk' && !act.press && npc && troubleOf(open, npc)) act.comfort = true;
  const trip = act.type === 'travel' && tripTo(state, act.city);
  if (trip?.short) act.sneak = true;
  const roll = ALWAYS_ROLLS.has(act.type) || Boolean(act.sneak || act.press || act.comfort || act.risky) || (act.type === 'join' && !joinsGladly(state, npc));
  const stat = act.sneak || act.type === 'steal' ? 'AGI' : act.type === 'fight' ? (inferred.tag === 'fight' ? 'PWR' : inferred.stat) : ['join', 'talk'].includes(act.type) ? 'INF' : act.type === 'search' ? 'SNS' : act.type === 'gate' ? 'VIT' : inferred.stat;
  return { tag: 'open', act, roll, stat, dc: act.type === 'event' ? 13 : 11 + Math.min(3, spot.danger), path: pathIn(text), foe: event?.foe?.id || (roll && act.who) || null, duel: null };
}

const joinsGladly = (state, npc) => Boolean(npc) && npc.trust >= TRUST.joins + 10;

// ----- What an act brings -----

const COMFORT = {
  fear: '{n:이} 무엇을 보았는지 처음부터 말한다. 당신은 끼어들지 않는다. 다 듣고 나서 함께 문과 창을 하나씩 확인한다. {n:이} 싸 두었던 짐을 푼다.',
  despair: '한참 동안 둘 다 말이 없다. 당신은 가지 않는다. {n:이} 먼저 입을 연다. 별것 아닌 이야기다. 그러다 별것인 이야기가 된다. 돌아설 때, 꺼져 있던 불이 켜진다.',
  grudge: '{n:이} 쌓아 둔 말을 모두 쏟는다. 틀린 말이 하나도 없다. 당신은 변명하지 않는다. 한참 뒤 {n:이} 한숨을 쉰다. 그 말 하나면 됐다고 한다.',
  missing: '{n:이} 거기 있다. 며칠을 헤맨 얼굴이다. 당신은 이름을 부르고, 옆에 앉아 기다린다. 해가 옮겨 가고 나서야 {n:이} 고개를 든다. 누가 찾으러 올 줄은 몰랐다고 한다. 당신은 집 앞까지 함께 걷는다.',
  no: '{n:이} 무언가 말하려다 만다. 아무것도 아니라고 한다. 아무것도 아닌 얼굴이 아니다. 오늘은 여기까지다. 다시 오면 달라질지도 모른다.'
};
const REVEALING = new Set(['search', 'talk']);

/** The work open here, or the one that could be taken: { id, title, ask, steps, spot, reward, ... }. */
function jobHere(open) {
  const spot = spotOf(open, open.spot);
  const written = CASES.find(c => c.spot === spot.id && open.jobs[c.id] !== 'done');
  if (written) return written;
  if (!spot.id.endsWith(':center')) return null;
  const count = Object.keys(open.jobs).filter(id => id.startsWith(`${spot.city}-`) && open.jobs[id] === 'done').length;
  if (count >= 3) return null;
  const at = Math.floor(chance(open, `job-${spot.city}`) * JOBS.length);
  return { ...JOBS[(at + count * 3) % JOBS.length], id: `${spot.city}-${count}`, spot: spot.id };
}
export function jobsOf(state) {
  const open = openOf(state);
  return Object.entries(open.jobs).filter(([, step]) => step !== 'done').map(([id, step]) => {
    const written = CASES.find(c => c.id === id);
    const spot = spotOf(open, written ? written.spot : `${id.split('-')[0]}:center`);
    const job = written || jobAt(open, id);
    return { id, title: job.title, step: job.steps[step], at: `${getCity(spot.city).name} · ${spot.name}`, done: step, of: job.steps.length };
  });
}
function jobAt(open, id) {
  const [cityId, count] = id.split('-');
  const at = Math.floor(chance(open, `job-${cityId}`) * JOBS.length);
  return JOBS[(at + Number(count) * 3) % JOBS.length];
}

const isGood = roll => !roll || roll.outcome === 'success' || roll.outcome === 'crit_success';

/**
 * Everything an act leads to, worked out without changing anything:
 * { kind: 'open', scene, success, act, path, skill, tell, reveal, fx }. `tell` is the author's version of what happened.
 */
export function judgeOpen(world, state, text, meta, roll) {
  const open = openOf(state);
  const plan = readAct(state, text, meta);
  const { act } = plan;
  const spot = spotOf(open, open.spot);
  const success = isGood(roll);
  const skill = meta?.skillId ? (state.skills || []).find(s => s.id === meta.skillId) || null : null;
  const number = seeded(open.seed, 300000 + state.turn);
  const fx = { hours: HOURS[act.type] ?? 1, trust: {}, mem: [] };
  const npc = act.who ? personOf(state, act.who) : null;
  const said = `“${text}”`;
  let tell = said;
  let reveal = '';
  const remember = (id, words) => fx.mem.push({ id, words });

  if (act.type === 'refuse') {
    tell = '손이 움직이지 않는다. 그런 일은 이 이야기 안에서 일어나지 않는다.';
  } else if (act.type === 'aside') {
    fx.hours = 0;
    tell = asideTold(open.event, text, state.story.adventure.first?.name, state.turn);
  } else if (isWalled(open, act)) {
    tell = wallText;
  } else if (act.type === 'event') {
    Object.assign(fx, { ...judgeEvent(state, plan, success, skill, text), hours: open.event.room && open.event.room !== 'door' ? 0 : 1, trust: {}, mem: [] });
    if (success && fx.eventEnd && !fx.tomb && !fx.argash && !fx.seal && !fx.strong && !fx.dark && !fx.rival) fx.fallen = fallenOf(open.event, plan.way !== undefined ? open.event.ways[plan.way] : null, plan.path);
    tell = fx.tell;
  } else if (act.type === 'talk' && act.comfort && roll) {
    const trouble = troubleOf(open, npc);
    if (success) { fx.comfort = npc.id; fx.trust[npc.id] = 8; remember(npc.id, '힘들 때 끝까지 들어 주었다'); }
    tell = fill(COMFORT[success ? trouble || 'fear' : 'no'], { n: npc.name });
  } else if (act.type === 'travel') {
    const trip = tripTo(state, act.city);
    const city = getCity(act.city);
    const arrive = act.spot || (HAND_CITIES.has(city.id) ? spotsIn(open, city.id).find(s => ['station', 'dongseong', 'seoulstation'].includes(s.id))?.id ?? `${city.id}:center` : `${city.id}:center`);
    const country = getCountry(city.country);
    if (success) {
      Object.assign(fx, { spot: arrive, hours: trip.hours, gold: act.sneak ? 0 : -trip.cost, heat: act.sneak ? 1 : 0 });
      const isNewCountry = !open.seen.some(id => getCity(spotOf(open, id).city).country === city.country);
      const first = open.deeds.length && !open.seen.some(id => spotOf(open, id).city === city.id) ? ` 당신의 이야기가 먼저 와 있다. ${open.deeds.at(-1).text}는 소문이다.` : '';
      tell = `${act.sneak ? '돈이 모자라 짐칸에 숨어 떠난다.' : trip.closed ? `${country.name}의 공항은 닫혀 있다. 두 배의 값을 치르고 길 아닌 길로 넘어간다.` : `${withParticle(trip.by, '을')} 타고 떠난다.`} ${trip.hours}시간 뒤, ${city.name}에 닿는다.${isNewCountry && city.country !== 'KR' && !arrive.endsWith(':center') ? ` ${trip.situation.text}` : ''}${first}\n\n${spotOf(open, arrive).desc}`;
    } else {
      Object.assign(fx, { heat: 1, hours: 4 });
      tell = '짐칸 문이 열리고 손전등 불빛이 얼굴에 닿는다. 떠나기도 전에 끌려 나온다. 몇 시간을 붙잡혀 있다가 풀려난다.';
    }
  } else if (act.type === 'hunt') {
    const beast = beastsIn(open, spot.city).find(b => b.id === act.beast);
    if (beast) { fx.event = beastEvent(beast); tell = `사람들이 가리키는 쪽으로 간다. 가까워질수록 거리가 빈다. 문마다 안에서 빗장을 거는 소리가 난다. ${withParticle(beast.name, '이')} 저 앞에 있다.`; }
    else tell = '그런 것은 이제 여기에 없다. 부서진 담장만 남아 있다.';
  } else if (act.type === 'record') {
    const seen = openRecord(open, spot.city)?.i === act.tale ? visitRecord(open, act.tale) : null;
    if (seen) {
      Object.assign(fx, { tale: { i: act.tale, sect: seen.to === 'sect' ? seen.sect : null }, hours: 1 });
      if (seen.to === 'beast') fx.event = creatureEvent(open, number);
      if (!seen.to) { fx.gold = 20 + Math.floor(number * 40); fx.stability = 1; }
      tell = seen.text;
    } else tell = '적힌 주소에는 이제 아무것도 없다. 벽에 종이를 뗀 자국만 남아 있다.';
  } else if (act.type === 'scene') {
    const sent = sentIn(open, spot.city).find(e => e.id === act.event);
    if (sent) { fx.event = sentEvent(state, sent); tell = '사람들이 모여 웅성거리는 쪽으로 간다. 누군가 손가락으로 앞을 가리킨다.'; }
    else tell = '이미 끝난 일이다. 테이프를 걷는 사람들만 남아 있다.';
  } else if (act.type === 'front' && act.feud) {
    const war = feudIn(open, spot.city);
    if (war) { fx.event = feudEvent(open, war); tell = '유리가 깨지는 소리를 따라간다. 뛰어오는 사람들과 어깨가 부딪친다. 아무도 사과하지 않고, 아무도 뒤돌아보지 않는다.'; }
    else tell = '싸움은 끝났다. 사람들이 유리를 쓸고 있다. 어느 쪽이 이겼느냐고 묻자 아무도 대답하지 않는다.';
  } else if (act.type === 'front' && isRising(open.war, spot.city)) {
    fx.event = revoltEvent(open, spot.city);
    tell = '당신은 불빛이 많은 쪽으로 걷는다. 누군가 말없이 젖은 수건을 건넨다. 얼굴에 두르라는 뜻이다.';
  } else if (act.type === 'front') {
    const race = isBesieged(open.war, spot.city) && raceIn(open, spot.city);
    if (race) {
      fx.event = siegeEvent(open, spot.city);
      tell = `당신은 사이렌이 울리는 쪽으로 간다. 사람들은 모두 반대쪽으로 뛴다. 방어선이라고 해 봐야 뒤집힌 버스와 모래주머니다. 그 너머에 ${withParticle(race.name, '이')} 있다.`;
    } else tell = '방어선은 조용하다. 사람들이 모래주머니를 거두고 있다.';
  } else if (act.type === 'go') {
    if (act.spot) {
      const to = spotOf(open, act.spot);
      Object.assign(fx, { spot: to.id, hours: 1 });
      tell = `${withParticle(to.name, '으로')} 간다.${to.isNest ? '' : `\n\n${to.desc}`}`;
      if (to.isNest) fx.event = guardEvent(open);
    } else {
      fx.made = { id: `${spot.city}:m${open.made.length + 1}`, city: spot.city, name: act.name, danger: 1, made: true, desc: `${getCity(spot.city).name}의 ${act.name}.` };
      fx.spot = fx.made.id;
      tell = `${withParticle(act.name, '으로')} 간다. 처음 와 보는 곳이다.`;
    }
  } else if (act.type === 'rest') {
    const pays = spot.id.endsWith(':inn') && open.base !== spot.id;
    if (spot.safe && (!pays || state.gold >= INN_COST)) {
      Object.assign(fx, { rest: open.base === spot.id ? 'full' : 'half', gold: pays ? -INN_COST : 0, heat: -1 });
      tell = `${withParticle(spot.name, '은')} 조용하다. 당신은 신발을 벗지 않은 채 잠든다. 눈을 떴을 때는 여덟 시간이 지나 있다.`;
    } else {
      Object.assign(fx, { rest: 'little', hours: 4 });
      tell = '벽에 기대어 잠깐씩 존다. 소리가 날 때마다 눈을 뜬다. 쉰 것 같지 않지만 다리는 조금 가벼워졌다.';
    }
  } else if (act.type === 'train') {
    tell = trainResult(state, roll, act).tell;
    if (!roll) fx.hours = 1;
  } else if (act.type === 'work') {
    fx.gold = 8 + Math.floor(number * 9) + (situationOf(open, getCity(spot.city).country).id === 'boom' ? 8 : 0);
    tell = '짐을 나르고, 유리를 쓸고, 줄을 선 사람들에게 물을 나누어 준다. 해가 옮겨 간다. 손바닥에 물집이 잡히고 주머니에 돈이 들어온다.';
  } else if (act.type === 'wait') {
    tell = '당신은 자리를 지키고 앉아 시간이 지나가게 둔다. 사람들이 오고, 간다. 세상은 당신을 기다려 주지 않는다.';
  } else if (act.type === 'join') {
    if (success) { Object.assign(fx, { join: npc.id }); tell = `${withParticle(npc.name, '이')} 잠시 생각하더니 가방을 든다. “…갑시다.”`; remember(npc.id, '함께 길을 나섰다'); }
    else { fx.trust[npc.id] = -2; tell = `${withParticle(npc.name, '이')} 고개를 젓는다. 아직은 이곳을 떠날 수 없다고 한다. 아직은, 이라고 했다.`; }
    const rival = success && rivalOf(state, npc);
    if (rival) { fx.join = null; fx.mem = []; tell = `${withParticle(npc.name, '이')} ${withParticle(rival.name, '을')} 보고 걸음을 멈춘다. “저 사람과는 같은 길을 걷지 않습니다.” 둘 중 하나를 골라야 한다.`; }
    else if (success && open.companions.length >= MAX_COMPANIONS) { fx.join = null; tell = `${withParticle(npc.name, '은')} 함께 가고 싶어 하지만 일행이 이미 많다. 먼저 누군가와 헤어져야 한다.`; }
  } else if (act.type === 'part') {
    fx.part = npc.id;
    tell = `${withParticle(npc.name, '과')} 여기서 길이 갈라진다. 악수가 조금 길다. “부르면 갑니다.”`;
    remember(npc.id, '웃으며 헤어졌다');
  } else if (act.type === 'fight') {
    Object.assign(fx, { heat: success && act.kill ? 2 : 1, violent: act.who });
    fx.trust[npc.id] = -40;
    remember(npc.id, '당신이 먼저 덤볐다');
    if (success && act.kill && !open.companions.includes(npc.id)) { fx.dies = npc.id; if (!YOUNG.test(`${npc.role} ${npc.about || ''}`)) fx.fallen = { name: npc.name, foe: { name: npc.name, stats: npc.stats }, size: sizeOf(npc), human: true, part: 1, ask: true, worth: WORTH[sizeOf(npc)] }; fx.deed = { text: `${withParticle(npc.name, '을')} 쓰러뜨리고 돌아서지 않았다`, good: -2 }; }
    tell = success ? `${withParticle(npc.name, '이')} 바닥에 쓰러진다. 보던 사람들이 한 걸음씩 물러선다.` : `${withParticle(npc.name, '이')} 당신의 손목을 꺾는다. 구경하던 사람이 어딘가로 전화를 건다.`;
  } else if (act.type === 'steal') {
    const gold = 10 + Math.floor(number * 30);
    Object.assign(fx, success ? { gold } : { heat: 1 });
    if (npc) { fx.trust[npc.id] = success ? -3 : -20; remember(npc.id, success ? '당신이 다녀간 뒤 물건이 없어졌다' : '당신이 훔치려다 들켰다'); }
    tell = success ? '손이 들어갔다 나온다. 아무도 보지 못했다. 본 사람이 있다면 못 본 척한 것이다.' : '손목이 잡힌다. “도둑이야!” 고개들이 한꺼번에 돌아온다.';
  } else if (act.type === 'heir') {
    if (heirHere(state)) { fx.event = heirTrial(heirNow(state).art, heirNow(state).step || 0); tell = '낮은 숨소리가 들린다. 당신이 멈추면 함께 멈춘다. 소리가 나는 쪽으로 걷는다. 뒤를 돌아보면 온 길이 보이지 않는다.'; }
    else tell = '귀를 기울이지만 아무 소리도 나지 않는다. 오늘은 여기까지다.';
  } else if (act.type === 'spell') {
    const magic = judgeMagic(state, act, roll, spot);
    Object.assign(fx, magic.fx);
    tell = magic.tell;
  } else if (act.type === 'errand') {
    const errand = judgeErrand(state, act, success, spot, spotsIn(open, spot.city), toneOf(open));
    Object.assign(fx, errand.fx);
    tell = errand.tell;
  } else if (act.type === 'sect') {
    const step = judgeStep(state, act, success, spot);
    const { core, ...rest } = step.fx;
    Object.assign(fx, rest, core ? { event: sectWithFoe(coreEvent(state, core), SECTS[core].name) } : {});
    tell = step.tell;
  } else if (act.type === 'rule') {
    const isFree = ruleOf(open, act.id) && !open.event;
    if (isFree) fx.event = orderEvent(state, act.id, clueForThem(open) !== null, canMuster(open, act.id));
    tell = isFree ? '짧은 전갈을 보낸다. 대답은 생각보다 빨리 온다.' : '전갈을 보냈지만 아무도 오지 않는다.';
  } else if (act.type === 'league') {
    const isReady = canGather(open);
    if (isReady) fx.event = leagueEvent(state);
    tell = isReady ? LEAGUE_WORDS.invite : '탁자를 빌렸지만 오겠다는 사람이 모자란다.';
  } else if (act.type === 'muster') {
    const isFree = canMuster(open, act.id) && !open.event;
    if (isFree) fx.event = musterEvent(state, act.id);
    tell = isFree ? '사람들이 하나씩 들어온다. 다들 신발을 벗지 않는다.' : '싸움은 이미 끝났다. 모인 사람들이 하나씩 돌아간다.';
  } else if (act.type === 'house') {
    const house = judgeHouse(state, act, success, spot, spotsIn(open, spot.city));
    Object.assign(fx, house.fx);
    tell = house.tell;
  } else if (act.type === 'five' && ['hear', 'table'].includes(act.how)) {
    const isOpen = councilChoices(state, spot).some(c => c.act.how === act.how);
    if (!isOpen) tell = '찻집의 문은 잠겨 있다. 안에는 의자도 식탁도 없다. 처음부터 없었던 것처럼 먼지가 고르다.';
    else if (act.how === 'table') { tell = COUNCIL_WORDS.door; fx.event = tableEvent(state, id => factionName(open, id)); }
    else { tell = success ? COUNCIL_WORDS.hear : COUNCIL_WORDS.heard; fx.council = success ? { known: true } : { heard: true }; }
  } else if (act.type === 'five') {
    const { tell: told, fx: { camp, ...rest } } = judgeClan(state, act, success, spot);
    tell = told;
    Object.assign(fx, rest, camp ? { event: campEvent(state) } : {});
  } else if (act.type === 'school') {
    const { tell: told, fx: { keyOf, ...rest } } = judgeSchool(state, act, success, spot);
    tell = told;
    Object.assign(fx, rest, keyOf ? { event: keyEvent(open, keyOf, withFoe) } : {});
  } else if (act.type === 'strong' || act.type === 'forge') {
    const did = judgeStrong(state, act, spot, withFoe);
    tell = did.tell;
    Object.assign(fx, did.fx);
  } else if (act.type === 'dark') {
    const did = judgeDark(state, act, spot, withFoe);
    tell = did.tell;
    Object.assign(fx, did.fx);
  } else if (act.type === 'seal') {
    const { tell: told, fx: { sealed, ...rest } } = judgeSeal(state, act, spot);
    tell = told;
    Object.assign(fx, rest, sealed ? { event: caseEvent(open, withFoe) } : {});
  } else if (act.type === 'argash') {
    tell = goesToIt(open);
    if (argashChoices(open, spot.city).length) fx.event = argashEvent(open, withFoe);
  } else if (act.type === 'rival') {
    const isThere = rivalChoices(open, spot.city).some(c => c.act.id === act.id);
    tell = isThere ? '사람들이 그쪽 길을 비워 두었다. 청소차도 그 골목만 건너뛰었다. 당신은 비어 있는 길을 따라 걷는다.' : '늦었다. 그 자리에는 치우던 사람들만 있다.';
    if (isThere) fx.event = rivalEvent(state, act.id, withFoe);
  } else if (act.type === 'word') {
    const did = judgeWord(state, act, spot);
    tell = did.tell;
    Object.assign(fx, did.fx);
  } else if (act.type === 'group') {
    const group = judgeGroup(state, act, success);
    Object.assign(fx, group.fx);
    tell = group.tell;
  } else if (act.type === 'venture') {
    const venture = judgeVenture(state, act, success, moneyPlace(open));
    Object.assign(fx, venture.fx);
    tell = venture.tell;
  } else if (act.type === 'carve') {
    const carving = judgeCarving(state, act, success);
    Object.assign(fx, carving.fx);
    tell = carving.tell;
  } else if (act.type === 'deal') {
    const deal = judgeDeal(state, spot, act, success);
    Object.assign(fx, deal.fx);
    tell = deal.tell;
  } else if (act.type === 'gate') {
    fx.event = creatureEvent(open, number);
    tell = '당신은 금 가까이 다가간다. 바람의 냄새가 바뀐다. 저쪽에서도 무언가 이쪽을 보고 있었다.';
  } else if (act.type === 'take') {
    const job = jobHere(open);
    fx.take = job.id;
    tell = `${job.ask}\n\n당신은 고개를 끄덕인다.`;
  } else if (act.type === 'case') {
    Object.assign(fx, workOn(open, act.id, success, spot));
    tell = fx.tell;
  } else if (act.type === 'base') {
    if (spot.safe && state.gold >= BASE_COST && open.base !== spot.id) { Object.assign(fx, { base: spot.id, gold: -BASE_COST }); tell = `${withParticle(spot.name, '을')} 돌아올 곳으로 정한다. 문고리를 새로 달고, 창틀에 물건을 하나 올려놓는다. 이제 여기가 집이다.`; }
    else tell = spot.safe ? '이곳을 빌리려면 돈이 더 있어야 한다. 주인이 열쇠를 도로 서랍에 넣는다.' : '여기서는 오래 머물 수 없다. 밤마다 무언가 문을 긁을 것이다.';
  } else if (act.type === 'band') {
    const allies = alliesOf(state);
    if (allies.length >= 3 && !open.band) { fx.band = act.name || '새벽이 오기 전에'; tell = `${allies.slice(0, 3).map(a => a.name).join(', ')}. 믿을 수 있는 사람들이 한자리에 앉는다. 이름을 정한다. ‘${fx.band}’. 작은 이름이다. 작은 이름에서 시작한다.`; }
    else tell = open.band ? `‘${open.band.name}’의 사람들이 당신의 말을 기다린다.` : '아직 이름을 함께 쓸 사람이 모자라다. 당신을 진심으로 믿는 사람이 셋은 있어야 한다.';
  } else if (act.type === 'end') {
    fx.finale = true;
    tell = '당신은 걸음을 멈춘다. 이제 정할 때가 되었다. 이 힘으로, 이 세상에서, 어떤 아버지로 살 것인지.';
  } else {
    // search, talk and everything else the player thinks of
    const target = npc ? npc.id : undefined;
    const found = REVEALING.has(act.type) || skill ? cluesHere(state).find(c => c.who === target) || (act.type === 'search' && !npc && cluesHere(state).find(c => !c.who)) : null;
    const rolled = Boolean(roll);
    if (found && rolled && success) {
      fx.clue = { index: found.index, by: found.who || spot.id, name: found.who ? npc.name : spot.name };
      reveal = truthOf(open).clues[found.index].text;
      if (spot.faction && !found.who) fx.rep = { [spot.faction]: -6 };
      if (found.who) { fx.trust[found.who] = 5; remember(found.who, '수정이에 대해 아는 것을 털어놓았다'); }
      tell = reveal;
    } else if (found && rolled) {
      fx.missed = true;
      if (found.who) fx.trust[found.who] = -2;
      tell = fill(pick(found.who ? REFUSES : NOTHING, number), { n: npc?.name || '' });
    } else if (npc) {
      fx.trust[npc.id] = success ? (rolled ? 7 : 4) : -4;
      if (rolled || !open.mem[npc.id]) remember(npc.id, !rolled && success ? '당신과 이야기를 나누었다' : success ? `“${text.slice(0, 40)}”에 마음이 움직였다` : `“${text.slice(0, 40)}”가 마음에 들지 않았다`);
      const knows = cluesHere(state).some(c => c.who === npc.id);
      tell = success ? `${smallTalk(npc, state.turn, open.found)}${knows ? ' 더 할 말이 있는 얼굴이다. 물으면 대답해 줄지도 모른다.' : ''}` : `${withParticle(npc.name, '이')} 말없이 자리에서 일어선다. 말이 상한 자리에는 침묵이 앉는다.`;
      if (!rolled) fx.once = `talk-${npc.id}`;
    } else {
      const working = rolled && open.jobs[jobHere(open)?.id] >= 0 ? jobHere(open) : null;
      if (working) { Object.assign(fx, workOn(open, working.id, success, spot)); tell = fx.tell; }
      else if (act.type === 'search') { fx.look = success; tell = success ? '구석구석을 살핀다. 수정이의 흔적은 없지만 쓸 만한 것을 하나 찾는다.' : pick(NOTHING, number); if (success) fx.gold = 3 + Math.floor(number * 8); }
      else tell = skill ? (success ? skill.win : skill.lose) : rolled ? (success ? `${said}\n\n생각한 대로 몸이 움직인다. 보던 사람들이 작게 숨을 내쉰다.` : `${said}\n\n뜻대로 되지 않는다. 무언가 깨지는 소리가 난다.`) : said;
      if (rolled && !success && /(훔|부순|부수|몰래|불을 지|폭파)/.test(text)) fx.heat = 1;
    }
    if (act.force) { fx.heat = 1; fx.rep = { ...fx.rep, [spot.faction]: -12 }; }
  }

  // What is done in the house of a faction from the vault is remembered by it
  if (spot.guest && spot.faction && !fx.rep) {
    const by = act.type === 'fight' ? -20 : act.type === 'steal' && !success ? -12 : roll && ['talk', 'free', 'join'].includes(act.type) ? (success ? 5 : -2) : 0;
    if (by) fx.rep = { [spot.faction]: by };
  }

  // Leaving a city under attack is an answer too
  if (act.type === 'travel' && success && isBesieged(open.war, spot.city)) {
    fx.left = spot.city;
    tell = `등 뒤에서 ${getCity(spot.city).name}의 사이렌이 울린다. ${withParticle(raceIn(open, spot.city).name, '이')} 오고 있다. 당신은 떠난다.\n\n${tell}`;
  }
  if (act.type === 'travel' && success) {
    const there = raceIn(open, act.city);
    if (isBesieged(open.war, act.city)) tell += `\n\n도시가 공격받고 있다. ${withParticle(there.name, '이')} 방어선 앞까지 와 있다.`;
    else if (isHeld(open.war, act.city)) tell += `\n\n이곳은 ${withParticle(there.name, '이')} 차지한 도시다. 검문을 피해 뒷길로 들어간다.`;
  }

  // Trouble that comes by itself, never twice in a row and never where one can sleep
  if (!fx.event && !fx.eventStay && !fx.finale && !fx.spot && !open.event && act.type !== 'refuse') fx.event = troubleAt(state, spot, act, fx);
  if (!fx.finale && losesDay(state, act)) { fx.lostDay = true; fx.extraHours = (fx.extraHours || 0) + COLOR.HOURS; }
  const broke = brokenBy(state, { path: roll || act.type === 'event' ? plan.path : null, act, seal: fx.seal });
  if (broke) fx.seal = { ...fx.seal, broke };
  if (skill) tell = formLine(state, meta) + tell;
  return { kind: 'open', scene: open.scene, success, act, did: text.slice(0, 80), path: roll || act.type === 'event' ? plan.path : null, skill, rolled: Boolean(roll), tell, reveal, fx };
}

const GUEST_TALK = ['{n:이} 당신의 말을 끝까지 듣고, 묻지 않은 제 이야기를 조금 꺼낸다. 바라는 것이 하나 있다고 한다. {g}.', '{n:이} 잠시 말을 고른다. 세상이 바뀐 뒤로 겪은 일을 하나 들려준다. 끝에 가서야 당신의 이름을 묻는다.', '{n:이} 당신의 손바닥에 있는 문양을 본다. 아는 체하지 않고, 대신 자리를 조금 내준다.'];
const smallTalk = (npc, turn, found) => {
  if (npc.guest) return fill(GUEST_TALK[turn % GUEST_TALK.length], { n: npc.name, g: npc.goal.replace(/[.…]+$/, '') });
  const lines = (!(found && npc.id === 'jisu') && SMALL_TALK[npc.id]) || SMALL_TALK.any; return fill(lines[turn % lines.length], { n: npc.name, g: npc.goal }); };

function workOn(open, id, success, spot) {
  const job = CASES.find(c => c.id === id) || jobAt(open, id);
  const step = open.jobs[id];
  if (!success) return { tell: `${job.steps[step]}. 거의 될 뻔했다. 거의였다. 다시 해 볼 수 있다.` };
  if (step + 1 < job.steps.length) return { step: { id, to: step + 1 }, tell: `${job.steps[step]}. 해냈다. 이제 남은 일은 하나씩 줄어든다.` };
  return {
    step: { id, to: 'done' }, gold: job.reward, rep: job.favour ? { [job.favour]: 15 } : {}, stability: 2, stat: job.stat || null, trust: job.who ? { [job.who]: 25 } : {},
    mem: job.who ? [{ id: job.who, words: `‘${job.title}’ 일을 끝까지 도와주었다` }] : [], deed: { text: `${getCity(spot.city).name}에서 ‘${job.title}’ 일을 끝냈다`, good: 1 }, tell: `${job.steps[step]}. ${job.done}`
  };
}

// ----- Events: the moments when something stands in the way -----

const waysFrom = (ways, words) => ways.map(w => ({ ...w, text: fill(w.text, words), win: fill(w.win, words), lose: fill(w.lose || '', words) }));
const withFoe = (foe, extra) => newPerson({ ...foe, id: 'event-foe', faction: extra, trust: 5, locationId: 'offstage' });

/** The beasts the author sent to a city, less those this player has put down, and the wild ones people speak of. Its lord and those that beat the player come first. */
export const beastsIn = (open, cityId) => [...(open.wraiths || []).filter(w => w.city === cityId), ...(open.cast?.beasts || []).filter(b => b.city === cityId && !open.cast.beaten.includes(b.id)), ...(cityId ? knownIn(open, cityId) : [])].sort((a, b) => Number(Boolean(b.lord || b.won)) - Number(Boolean(a.lord || a.won)));
const wraithEvent = b => ({ type: 'creature', beast: b.id, wraith: true, thin: true, title: b.name, text: b.look, foe: withFoe({ name: b.name, role: '제때 찾지 못한 사람', voice: '끝맺지 못한 말을 되풀이한다', goal: '하지 못한 말을 끝까지 하고 싶다', stats: beastStats(b) }, '게이트 너머'), habit: b.habit, ways: waysFrom(WRAITH_WAYS, { n: b.name }) });
const beastEvent = b => (b.of ? wraithEvent(b) : { type: 'creature', beast: b.id, level: b.level, title: b.name, ...(b.wild ? { kind: b.kind, wild: true, isNamed: b.isNamed, lord: b.lord } : {}), text: [b.look, b.wild ? greeting(b) : ''].filter(Boolean).join('\n\n'), foe: withFoe({ name: b.name, role: '게이트에서 나온 것', voice: '말하지 않는다. 소리만 낸다', goal: '이곳을 제 자리로 삼는다', stats: { ...beastStats(b), ...(b.wild ? { INF: 6 + b.level } : {}) } }, '게이트 너머'), habit: b.habit, ways: waysFrom(b.lord ? CREATURE_WAYS.map(w => ({ ...w, win: LEAVES[w.path] || w.win })) : CREATURE_WAYS, { n: b.name }) });
/** The author's events that can be met in a city: those of the city itself, and those that may happen anywhere. */
export const sentIn = (open, cityId) => (open.cast?.events || []).filter(e => (!e.city || e.city === cityId) && !open.cast.done.includes(e.id));
/** Who stands in the way of an event: a beast, somebody of the people, or the hand of a faction. */
function foeOfSent(state, { foe, level }) {
  const open = openOf(state);
  const beast = foe && open.cast.beasts.find(b => b.id === foe && !open.cast.beaten.includes(b.id));
  if (beast) return beastEvent(beast).foe;
  const npc = foe && personOf(state, `w-${foe}`);
  if (npc?.isAlive) return withFoe({ name: npc.name, role: npc.role, voice: npc.voice, goal: npc.goal, stats: npc.stats }, npc.faction);
  const house = foe && open.cast.factions.find(f => f.id === `w-${foe}`);
  return house ? withFoe({ name: `${house.name}의 사람`, role: `${house.name}에서 보낸 사람`, voice: '낮고 짧은 존댓말', goal: `${house.name}의 일을 끝낸다`, stats: beastStats({ level, habit: 'press' }) }, house.name) : null;
}
function sentEvent(state, e) {
  const foe = foeOfSent(state, e);
  return { type: 'sent', sent: e.id, level: e.level, title: e.name, text: e.text, foe, habit: 'press',
    ways: e.ways.map(w => ({ path: w.path, stat: EVENT_WAYS[w.path].stat, dc: 10 + e.level, text: w.text, win: w.win, lose: w.lose, ...(foe && w.path === 'demon' ? { duel: true } : {}) })) };
}
function judgeSent(open, event, success, violent, end, words) {
  const e = open.cast?.events.find(x => x.id === event.sent);
  if (!success) return { ...end, thrown: true, stability: -1, tell: `${words}\n\n아직 끝난 일이 아니다. 숨을 고르고 다시 올 수 있다.` };
  const reward = e?.reward;
  return { ...end, done: event.sent, beaten: open.cast?.beasts.some(b => b.id === e?.foe) ? e.foe : null, gold: reward === 'gold' ? beastGold(event.level) : 0, stability: reward === 'calm' ? 3 + event.level : 1, soul: Boolean(event.foe && violent),
    ...(open.cast?.factions.some(f => f.id === `w-${e?.foe}`) ? { rep: { [`w-${e.foe}`]: violent ? -10 : 5 } } : {}),
    deed: { text: `${cityOf(open).name}에서 ‘${event.title}’ 일을 끝냈다`, good: violent ? 0 : reward === 'fame' ? 2 + Math.ceil(event.level / 2) : 1 } };
}
function creatureEvent(open, number) {
  const roaming = beastsIn(open, '');
  if (roaming.length && (number * 1000) % 1 < 0.6) return beastEvent(roaming[Math.floor(number * roaming.length)]);
  const young = youngIn(open, cityOf(open).id)[0];
  if (young) return beastEvent(young);
  const c = CREATURES[Math.floor(number * CREATURES.length)];
  return { type: 'creature', ...(c.thin ? { thin: true } : {}), title: c.name, text: c.look, foe: withFoe({ name: c.name, role: '게이트에서 나온 것', voice: '말하지 않는다. 소리만 낸다', goal: '배를 채운다', stats: c.stats }, '게이트 너머'), habit: c.habit, ways: waysFrom(CREATURE_WAYS, { n: c.name }) };
}
const LINE = { savior: ' 방어선의 사람들이 당신을 알아본다. “그 사람이다. 그 사람이 왔다.”', conqueror: ' 방어선의 사람들이 당신을 알아본다. 아무도 말을 걸지 않는다.', watcher: ' 누군가 당신을 알아보고 고개를 돌린다. “저 사람은 어차피 갈 거야.”' };
/** Who else stands at this line, by name. */
const frontWords = (open, cityId) => { const f = frontOf(open, cityId); return f ? ` 맨 앞줄에는 선봉장 ‘${f.champ.name}’의 깃발이 보인다. 이쪽을 지키는 사람은 ${f.cap.role} ${f.cap.name}이다.`.replace(`${f.cap.name}이다`, withParticle(f.cap.name, '이다')) : ''; };
function siegeEvent(open, cityId) {
  const race = raceIn(open, cityId);
  const { by, day } = warAt(open.war, cityId);
  const called = calledNow(open.war);
  return { type: 'siege', city: cityId, race: by, title: `${getCity(cityId).name} 방어선`, text: `${pick(race.looks, chance(open, `siege-${cityId}-${day}`))}\n\n${race.captain.name}. ${race.captain.role}이다. 이 도시의 운명이 오늘 정해진다.${frontWords(open, cityId)}${called ? LINE[called.way] : ''}`,
    foe: withFoe(race.captain, race.name), habit: race.habit, ways: waysFrom(siegeWays(by), { n: race.captain.name }) };
}
function revoltEvent(open, cityId) {
  const race = raceIn(open, cityId);
  const { by } = warAt(open.war, cityId);
  return { type: 'revolt', city: cityId, race: by, title: `${getCity(cityId).name}의 봉기`, text: fill(REVOLT, { r: race.name, n: race.captain.name }), foe: withFoe(race.captain, race.name), habit: race.habit, ways: waysFrom(revoltWays(), { n: race.captain.name }) };
}
function patrolEvent(open, cityId) {
  const race = raceIn(open, cityId);
  const { by } = warAt(open.war, cityId);
  const name = `${race.name} 순찰병`;
  return { type: 'patrol', city: cityId, race: by, title: name, text: `모퉁이를 돌자 ${withParticle(name, '이')} 있다. 줄에 묶인 사람들이 그 뒤를 걷고 있다. 줄 중간에 묶인 매듭 셋이 비어 있다. 빈 매듭은 검게 젖어 있다.`, habit: race.habit,
    foe: withFoe({ name, role: '점령한 도시를 도는 자', voice: race.captain.voice, goal: '밤에 다니는 사람을 잡아 간다', stats: { PWR: 13, AGI: 12, VIT: 13, ARC: 10, SNS: 13, INF: 8 } }, race.name), ways: waysFrom(patrolWays(by), { n: name }) };
}
/** Somebody who heard of a book and has been following. */
function huntEvent(state) {
  const { hunter: { name, role, voice, goal, stats }, ways, ...event } = hunterEvent(state);
  return { ...event, foe: withFoe({ name, role, voice, goal, stats }, '비급을 노리는 사람'), ways: waysFrom(ways, { n: name }) };
}
const clashOf = open => { const event = clashEvent(open); return { ...event, foe: withFoe(event.foe, '숨은 세력') }; };
const sectWithFoe = (event, name) => ({ ...event, foe: withFoe(event.foe, name), ways: waysFrom(event.ways, { n: event.foe.name }) });
/** Those a great house sends. */
function houseMenEvent(state) {
  const { men, ...event } = menEvent(state);
  const help = guardHelp(state.story.open); // The player's own guards stand by
  if (help) event.ways = event.ways.map(w => (w.dc ? { ...w, dc: w.dc - help } : w));
  return { ...event, foe: withFoe(men, houseOf(event.house).name) };
}
const chaseEvent = () => ({ type: 'chase', title: '추격', text: CHASE, foe: withFoe(CHASERS, '경찰'), habit: 'press', ways: CHASE_WAYS });
function ambushEvent(open, faction) {
  const name = factionName(open, faction);
  return { type: 'ambush', faction, title: `${name}의 그림자`, text: AMBUSH[faction] || CLANS[faction]?.ambush || SCHOOLS[faction]?.ambush || SEAL_HOUSES[faction]?.ambush || STRONG_HOUSES[faction]?.ambush || DARK_HOUSES[faction]?.ambush || `낯선 사람들이 앞뒤 길을 막는다. 옷깃마다 같은 표식이 있다. ${withParticle(name, '이다')}. 맨 앞의 사람이 말없이 손짓한다.`, habit: 'feint', foe: withFoe({ name: `${name}의 사냥꾼`, role: '당신을 막으러 온 사람', voice: '감정 없는 존댓말', goal: '당신이 더 알아내지 못하게 한다', stats: { PWR: 14, AGI: 14, VIT: 12, ARC: 12, SNS: 13, INF: 11 } }, name), ways: AMBUSH_WAYS };
}
function guardEvent(open) {
  const spot = nestSpot(open);
  return { type: 'guard', title: spot.name, text: `${spot.desc}\n\n입구에 사람들이 서 있다. 안쪽 어딘가에 수정이가 있다. 여기까지 와서 처음으로 다리가 떨린다.`, habit: 'hold', ways: GUARD_WAYS,
    foe: withFoe({ name: '문을 지키는 사람', role: `${FACTIONS[spot.faction].name}의 파수꾼`, voice: '낮고 짧은 존댓말', goal: '아무도 들이지 않는다', stats: { PWR: 15, AGI: 12, VIT: 15, ARC: 12, SNS: 13, INF: 12 } }, FACTIONS[spot.faction].name) };
}
const reunionEvent = open => ({ type: 'reunion', title: '수정이', text: truthOf(open).reunion, foe: null, ways: truthOf(open).meeting || [
  { path: 'human', easy: true, text: '무릎을 꿇고 수정이를 안는다.', win: '작은 심장이 당신의 가슴에 대고 뛴다. 재 냄새와 크레파스 냄새가 난다. “아빠, 숨 막혀.” 그러면서 놓지 않는다.' },
  { path: 'angel', easy: true, text: '다친 곳은 없는지 손부터 살핀다.', win: '손가락을 하나씩 세어 본다. 열 개다. 수정이가 한숨을 쉰다. “아빠, 나 열한 살이야.” 그러면서 반대쪽 손도 내민다.' },
  { path: 'watcher', easy: true, text: '아무 말도 하지 못하고 그 앞에 서 있다.', win: '하려던 말이 모두 사라진다. 수정이가 먼저 걸어와 당신의 소매를 잡는다. “울어도 돼. 나도 울었어.”' }
] });
function bossEvent(open) {
  const { boss, faction, dilemma } = truthOf(open);
  return { type: 'boss', title: boss.name, faction, habit: 'press', text: `등 뒤에서 발소리가 멈춘다. ${boss.role}, ${withParticle(boss.name, '이다')}.\n\n${dilemma}`, foe: { ...withFoe(boss, FACTIONS[faction].name), id: 'boss' }, ways: waysFrom(BOSS_WAYS, { n: boss.name }) };
}

/** What the next hour throws at the player, or null. */
function troubleAt(state, spot, act, fx) {
  const open = openOf(state);
  if (open.piece !== null || open.quiet > 0) return null;
  const night = isShutIn(open) ? null : darkNight(state, withFoe); // These come home as well
  if (night) return night;
  const tale = demonTale(state);
  if (tale) return tale;
  if (spot.safe) return null;
  const number = seeded(open.seed, 200000 + state.turn);
  const other = seeded(open.seed, 210000 + state.turn);
  const heat = open.heat + (fx.heat || 0);
  if (heat >= 3 && number < 0.1 * heat) return chaseEvent();
  if (isHunted(state, seeded(open.seed, 215000 + state.turn))) return huntEvent(state);
  if (areMenSent(state, seeded(open.seed, 216000 + state.turn))) return houseMenEvent(state);
  if (isClashing(open, seeded(open.seed, 218000 + state.turn))) return clashOf(open);
  const rising = risingNow(open, seeded(open.seed, 219000 + state.turn));
  if (rising) { const event = riseEvent(open, rising); return { ...event, foe: withFoe(event.foe, SECTS[rising].name) }; }
  const sect = sectNow(state, seeded(open.seed, 217000 + state.turn));
  if (sect) return sectWithFoe(sectEvent(state, sect), SECTS[sect].name);
  if (isBesieged(open.war, spot.city) && other < 0.3) return siegeEvent(open, spot.city);
  if (isHeld(open.war, spot.city) && calledNow(open.war)?.way !== 'watcher' && other < 0.25) return patrolEvent(open, spot.city);
  const beast = beastsIn(open, spot.city)[0];
  if (beast && other > 0.75) return beastEvent(beast);
  const sent = sentIn(open, spot.city);
  if (sent.length && number > 0.75) return sentEvent(state, pick(sent, chance(open, `sent-${state.turn}`)));
  const { faction } = truthOf(open);
  if (open.clues.length >= 3 && !open.settled && number < 0.12) return ambushEvent(open, faction);
  if (argashComes(open, spot.city, clockOf(open.hours).day, other)) return argashEvent(open, withFoe);
  const rival = rivalComes(open, spot.city, clockOf(open.hours).day, other);
  if (rival) return rivalEvent(state, rival, withFoe);
  if (isEnforced(state, number)) return enforceEvent(state, withFoe);
  const hater = powerIds(open).find(f => !isGone(open, f) && (state.factions.find(x => x.id === f)?.rep || 0) <= -30);
  if (hater && number < 0.12) return ambushEvent(open, hater);
  if (spot.gate && (['search', 'wait', 'free', 'train'].includes(act.type) || act.how === 'gather') && other < 0.35) return creatureEvent(open, number);
  return null;
}

/** A street where two powers fight. */
function feudEvent(open, war) {
  const words = { a: factionName(open, war.a), b: factionName(open, war.b) };
  return { type: 'feud', a: war.a, b: war.b, city: war.city, title: `${words.a} 대 ${words.b}`, habit: 'press',
    text: `${getCity(war.city).name}의 큰길 양쪽에 다른 표식이 걸려 있다. 이쪽은 ${words.a}, 저쪽은 ${withParticle(words.b, '이다')}. 가운데에 뒤집힌 차와 버려진 신발이 있다. 어떤 신발은 아직 젖어 있고, 젖은 데로 파리가 모인다. 창문마다 커튼이 닫혀 있고, 커튼마다 눈이 하나씩 있다.`,
    foe: withFoe({ name: '전선의 지휘관', role: '이 거리를 맡은 사람', voice: '쉰 목소리로 짧게 말한다', goal: '오늘 안에 이 거리를 갖는다', stats: { PWR: 15, AGI: 12, VIT: 14, ARC: 11, SNS: 12, INF: 13 } }, words.b), ways: waysFrom(FEUD_WAYS.map(w => (w.side && helpFor(open, 'war', warKey(war), war[w.side]) ? { ...w, dc: w.dc - MUSTER.EASIER, note: `내 사람들이 함께 있어 목표값 -${MUSTER.EASIER}` } : w)), words) };
}
/** A rumour that somebody plots against the player: the way to answer it is chosen when it is met. */
const PLOT_WAYS = [
  { path: 'human', stop: true, stat: 'INF', dc: 13, text: '음모를 미리 찾아 막는다', win: '{a}의 연락책을 붙잡아 입을 연다. 누가 누구를 노리는지 종이에 적힌다. 당신은 그 종이를 불태운다.', lose: '연락책은 이미 도망쳤다. 다음 날 아침, 당신의 이름이 적힌 쪽지가 문 앞에 붙어 있다.' },
  { path: 'demon', side: true, stat: 'PWR', dc: 13, text: '{a}의 편에 서서 함께 칼을 든다', win: '{a}의 사람들이 당신을 우두머리처럼 대한다. 음모는 이제 당신의 것이다.', lose: '{a}의 사람들이 당신의 칼을 보고 웃는다. 당신을 믿지 않는다.' },
  { path: 'watcher', ignore: true, stat: 'SNS', dc: 12, text: '모르는 척 지나간다', win: '아무 일 없다는 얼굴로 골목을 나온다. 등 뒤가 오래 따갑다.', lose: '눈이 마주친다. 상대가 웃는다. 이미 들켰다.' }
];
function plotEvent(open, a) {
  const name = factionName(open, a);
  const here = cityOf(open);
  return { type: 'plot', a, city: here.id, title: `${name}의 음모`, habit: 'press', tries: 0,
    text: `${here.name}의 골목에서 ${withParticle(name, '이')} 당신을 가리키는 것을 본다. 누군가 당신의 이름을 적은 종이를 발밑에 떨어뜨린다.`,
    ways: waysFrom(PLOT_WAYS, { a: name }) };
}
const dropPlot = (open, a) => { open.powers.plots = plotsOf(open).filter(pl => !(pl.a === a && pl.b === YOU)); };
function judgePlot(open, event, way, success) {
  const name = factionName(open, event.a);
  const place = getCity(event.city).name;
  if (!success) { dropPlot(open, event.a); return { rep: { [event.a]: -6 }, tell: `${way?.lose || ''}\n\n${place}에서 ${name}의 사람들이 당신의 뒤를 쳤다. 평판이 떨어졌다.`.trim() }; }
  if (way?.stop) { dropPlot(open, event.a); return { rep: { [event.a]: 5 }, deed: { text: `${place}에서 ${name}의 음모를 미리 막았다`, good: 2 }, tell: way.win }; }
  if (way?.side) { dropPlot(open, event.a); return { rep: { [event.a]: 8 }, tell: way.win }; }
  return { tell: way?.win || '모르는 척 지나간다. 음모는 아직 살아 있다.' };
}

function judgeFeud(open, way, plan, success, end, words) {
  const { a, b, city } = open.event;
  const place = getCity(city).name;
  if (!success) return { ...end, thrown: true, stability: -1, tell: `${words}\n\n누군가 당신을 골목으로 끌어당긴다. 싸움은 당신 없이 이어진다.` };
  const side = way ? way.side : { demon: 'a', human: null, angel: null, watcher: null }[plan.path];
  if (side) {
    const [won, lost] = side === 'a' ? [a, b] : [b, a];
    return { ...end, feud: { won, lost }, rep: { [won]: 18, [lost]: -18 }, gold: 20, deed: { text: `${place}에서 ${factionName(open, won)}의 편에 서서 싸웠다`, good: 0 } };
  }
  if (way?.peace || plan.path === 'human') return { ...end, feud: { peace: true }, rep: { [a]: 8, [b]: 8 }, stability: 4, deed: { text: `${place}에서 ${withParticle(factionName(open, a), '과')} ${factionName(open, b)}의 싸움을 멈추게 했다`, good: 2 } };
  if (way?.loot) return { ...end, gold: 45 };
  return { ...end, stability: 2, deed: { text: `${place}의 싸움터에서 갇힌 주민들을 빼냈다`, good: 2 } };
}

/** How a day on the line ends, for the city and for the name of the player. */
function judgeSiege(open, state, way, plan, success, end, words) {
  const { city, race } = open.event;
  const { name } = getCity(city);
  const child = kind => (open.found ? `\n\n${WAYS[kind].child}` : '');
  if (way?.leave) return { ...end, left: city, tell: `${words}${child('watcher')}` };
  const keeps = safeCities(open).has(city);
  if (!success) return { ...end, war: { city, saved: keeps, way: 'savior', by: 2 }, thrown: true, stability: keeps ? 0 : -2,
    tell: `${words}\n\n${keeps ? `방어선이 무너지기 직전에 군대가 온다. ${withParticle(name, '은')} 버텼다. 당신이 버틴 것은 아니다.` : `방어선이 무너진다. ${withParticle(name, '은')} ${RACES[race].name}의 것이 되었다. 당신은 누군가의 등에 업혀 빠져나온다.`}` };
  if (way?.flee) return { ...end, war: { city, saved: keeps, way: 'savior', by: 4 }, stability: 1, deed: { text: `${name}에서 수천 명을 지하도로 빼냈다`, good: 2 }, tell: `${keeps ? words.replace('도시는 잃었다. 사람은 잃지 않았다.', '그사이 군대가 방어선을 되찾았다. 돌아갈 집이 남아 있다.') : words}${child('savior')}` };
  const violent = plan.path === 'demon';
  return { ...end, war: { city, saved: true, mine: true, way: violent ? 'conqueror' : 'savior', by: 5 }, stability: violent ? 2 : 4, soul: violent, gold: violent ? 60 : 0, heat: violent ? 1 : 0, rep: violent ? {} : { agency: 6 },
    deed: { text: violent ? `${name}에서 ${withParticle(RACES[race].captain.name, '을')} 무릎 꿇렸다` : `${withParticle(name, '을')} ${RACES[race].name}에게서 지켜 냈다`, good: violent ? 0 : 2 }, tell: `${words}${child(violent ? 'conqueror' : 'savior')}` };
}

function judgeRevolt(open, way, plan, success, end, words) {
  const { city, race } = open.event;
  const { name } = getCity(city);
  if (way?.leave) return end;
  if (way?.sells) return success ? { ...end, war: { rise: city, freed: false, way: 'conqueror', by: 4 }, stability: -3, gold: 200, heat: 1, deed: { text: `${name}의 저항군이 모이는 곳을 ${RACES[race].name}에게 알려 주었다`, good: -3 } } : { ...end, thrown: true };
  if (!success) return { ...end, war: { rise: city, freed: false, way: 'savior', by: 2 }, thrown: true, stability: -2, tell: `${words}\n\n봉기는 날이 밝기 전에 꺾인다. ${name}의 깃발은 그대로다. 누군가 당신을 하수구 뚜껑 밑으로 밀어 넣고 자기는 들어오지 않았다.` };
  const violent = plan.path === 'demon';
  return { ...end, war: { rise: city, freed: true, way: violent ? 'conqueror' : 'savior', by: 5 }, stability: violent ? 2 : 4, soul: violent, gold: violent ? 60 : 0, rep: violent ? {} : { agency: 6 }, deed: { text: `${withParticle(name, '을')} ${RACES[race].name}에게서 되찾았다`, good: violent ? 1 : 3 } };
}

/** How dark the written scenes are told: what the player chose, and always gently while the child is there. */
const toneOf = open => (open.found && open.scene.npcs.includes(DAUGHTER) ? 'soft' : open.dark || 'dark');

/** What one step against the event does. */
function judgeEvent(state, plan, success, skill, text) {
  const open = openOf(state);
  const { event } = open;
  const way = plan.way !== undefined ? event.ways[plan.way] : null;
  const words = event.type.startsWith('rival') && way ? (success ? way.win : way.lose) : event.type === 'demon' ? (way ? way.win : `“${text}”\n\n묶인 것이 당신의 말을 끝까지 듣는다. 고개를 숙인다. 알아들었다는 뜻인지, 기억해 두겠다는 뜻인지는 나중에 알게 될 것이다.`) : way ? darkResult({ event, way, success, first: success ? way.win : way.lose, level: toneOf(open), number: seeded(open.seed, 221000 + state.turn) }) : skill ? (success ? skill.win : skill.lose)
    : success ? `“${text}”\n\n통한다. ${event.foe ? `${withParticle(event.foe.name, '이')} 길을 내준다.` : '길이 열린다.'}` : `“${text}”\n\n통하지 않는다. 다시 해 볼 틈은 아직 있다.`;
  const lost = !success && event.tries + 1 >= MAX_TRIES;
  if (event.room && (success || lost)) return { eventEnd: event.type, nextPiece: true, ...judgeRoom(event, { way, path: plan.path, success, words, usedSkill: Boolean(skill) }) }; // Hardly any time goes by down there
  if (!success && !lost) return { eventStay: true, tried: way?.text, tell: event.room && way ? (event.tried?.includes(way.text) ? '같은 방법은 두 번 통하지 않는다.' : way.lose) : words };
  const end = { eventEnd: event.type, tell: words };
  const violent = plan.path === 'demon';
  if (event.type === 'demon') return { ...end, ...judgeTale(event, way) };
  if (event.type === 'piece') return { ...end, nextPiece: true };
  if (event.wraith && success) return { ...end, beaten: event.beast, stability: 2, deed: { text: `${withParticle(event.title, '을')} 떠나보냈다`, good: violent ? 0 : 1 } };
  if (event.lord && success && !violent) return { ...end, drives: event.beast, stability: 6, rep: { agency: 6 }, deed: { text: `${withParticle(event.title, '을')} ${cityOf(open).name}에서 몰아냈다`, good: 2 } };
  if (event.type === 'creature') return success
    ? { ...end, beaten: event.beast || null, gold: event.level ? beastGold(event.level) * (event.lord ? 4 : event.isNamed ? 2 : 1) : 30 + Math.floor(seeded(open.seed, 220000 + state.turn) * 50), stability: event.lord ? 8 : 2, soul: true, rep: { agency: 4 }, deed: { text: `${cityOf(open).name}에서 ‘${event.title}’ 앞을 막아섰다`, good: event.lord ? 4 : event.level >= 4 ? 2 : 1 } }
    : { ...end, thrown: true, stability: -2, tell: `${words}\n\n누군가 당신을 끌어낸다. 깨어 보니 거리 한쪽이다. ${withParticle(event.title, '은')} 아직 저기 있다.` };
  if (event.type === 'hunter') return { ...end, ...judgeHunter(state, { way, path: plan.path, success }), ...(success ? {} : { thrown: true, tell: `${words}\n\n정신을 차렸을 때 가방이 열려 있다. 몸에 새긴 것은 아무도 가져가지 못한다. 가방에 든 것은 가져갈 수 있다.` }) };
  if (event.type === 'houseMen') return { ...end, ...judgeMen(state, { way, path: plan.path, success }), ...(success ? {} : { thrown: true, tell: `${words}\n\n눈을 떴을 때 지갑이 얇아져 있다. 명함 한 장이 가슴 위에 놓여 있다. ‘이자는 받았습니다.’` }) };
  if (event.type === 'sect') return { ...end, ...judgeSect(state, { event, way, path: plan.path, success }), ...(success ? {} : { thrown: true }) };
  if (event.type === 'argash') { const { fallen, ...did } = judgeArgash(open, { way, success, words }); return { ...end, ...did, ...(fallen ? { fallen } : {}) }; }
  if (event.type.startsWith('rival')) return { ...end, ...judgeRival(open, event, { way, success, words }) };
  if (event.type === 'council') return { ...end, ...(way?.whom ? { event: turnEvent(state, way.whom) } : {}) };
  if (event.type === 'councilTurn') return { ...end, ...(way?.back ? { event: tableEvent(state, id => factionName(open, id)) } : { council: { whom: event.whom, how: way?.how || 'talk', ok: success }, ...(way?.cost && success ? { gold: -way.cost } : {}) }) };
  if (event.type === 'clans') { const did = judgeCamp(event, { way, success }); const prey = did.five.trick && beastsIn(open, spotOf(open, open.spot).city).find(b => b.id === huntOf(open)?.b); return { ...end, ...did, ...(prey ? { event: beastEvent(prey) } : {}) }; }
  if (event.type === 'sealCase') {
    const { loose, ...did } = judgeCase(event, { way, success });
    return { ...end, ...did, ...(loose ? { event: { type: 'creature', title: event.title, text: '그것이 다가온다. 갇혀 있던 세월만큼 느리고, 굶은 만큼 똑바르다.', foe: event.foe, habit: 'press', ways: waysFrom(CREATURE_WAYS, { n: event.title }) } } : {}) };
  }
  if (event.type.startsWith('dark')) return { ...end, ...judgeDarkEvent(event, { way, success }) };
  if (event.type.startsWith('strong')) return { ...end, ...judgeStrongEvent(event, { way, path: plan.path, success }) };
  if (event.type === 'sealEnforce') return { ...end, ...judgeEnforce(event, { way, success }) };
  if (event.type === 'schoolKey') return { ...end, ...judgeKey(event, { way, success }) };
  if (event.type === 'sectCore') return { ...end, ...judgeCore(event, { way, path: plan.path, success }), ...(success ? {} : { thrown: true }) };
  if (event.type === 'clash') return { ...end, ...judgeClash(event, { way, path: plan.path, success }), ...(success ? {} : { thrown: true, tell: `${words}\n\n당신은 길가로 밀려난다. 두 무리는 저희끼리 끝을 낸다.` }) };
  if (event.type === 'sectKeeper') return { ...end, ...judgeKeeper(event, { way, success }) };
  if (event.type === 'sectOrder' && way?.how === 'keeper' && success) return { ...end, event: keeperEvent(state, event.sect) };
  if (event.type === 'sectLeague') return { ...end, ...judgeLeague(event, { way, path: plan.path, success }) };
  if (event.type === 'sectMuster') return { ...end, ...judgeMuster(event, { way, success }) };
  if (event.type === 'sectOrder' && way?.how === 'muster' && success) return { ...end, event: musterEvent(state, event.sect) };
  if (event.type === 'sectOrder') return { ...end, ...judgeOrder(event, { way, path: plan.path, success }) };
  if (event.type === 'sectRise') return { ...end, ...judgeRise(event, { way, path: plan.path, success }), ...(success ? {} : { thrown: true, tell: riseLost(words) }) };
  if (event.type === 'heir') return { ...end, ...judgeHeir(event, success, words) };
  if (event.type === 'sent') return judgeSent(open, event, success, violent, end, words);
  if (event.type === 'plot') return { ...end, ...judgePlot(open, event, way, success) };
  if (event.type === 'feud') return judgeFeud(open, way, plan, success, end, words);
  if (event.type === 'siege') return judgeSiege(open, state, way, plan, success, end, words);
  if (event.type === 'revolt') return judgeRevolt(open, way, plan, success, end, words);
  if (event.type === 'patrol') return success
    ? { ...end, gold: violent ? 25 : 0, war: { way: violent ? 'conqueror' : plan.path === 'watcher' ? null : 'savior', by: 2 }, deed: plan.path === 'angel' ? { text: `${cityOf(open).name}에서 끌려가던 사람들을 풀어 주었다`, good: 1 } : null }
    : { ...end, robbed: true, thrown: true, extraHours: 5, tell: `${words}\n\n당신은 줄 끝에 묶인다. 몇 시간 뒤, 앞사람이 이로 끊은 매듭을 당신의 손에 쥐여 준다.` };
  if (event.type === 'chase') return success ? { ...end, heat: violent ? 1 : -2 }
    : { ...end, caught: true, heat: -MAX_HEAT, extraHours: 11, tell: `${words}\n\n철창 안에서 열두 시간을 보낸다. 벌금을 내고 나왔을 때 해의 위치가 바뀌어 있다.` };
  if (event.type === 'ambush') return success ? { ...end, gold: violent ? 20 : 0, rep: { [event.faction]: violent ? -5 : 2 }, mark: violent ? null : `${withParticle(factionName(open, event.faction), '이')} 두려워하는 것` }
    : { ...end, robbed: true, thrown: true, tell: `${words}\n\n정신을 차렸을 때 주머니가 비어 있다. 죽이지는 않았다. 경고인 것이다.` };
  if (event.type === 'guard') return success ? { ...end, event: reunionEvent(open), reunion: true, mark: violent ? null : '몰래 들어온 길' }
    : { ...end, thrown: true, tell: `${words}\n\n당신은 문밖으로 내던져진다. 안쪽에서 아주 작게 “아빠?” 하는 소리가 들린 것 같다. 다시 와야 한다.` };
  if (event.type === 'reunion') return { ...end, event: bossEvent(open) };
  // The one behind it all
  return {
    ...end, settled: { path: plan.path || 'human', ok: success }, stability: success ? 15 : -12, spot: `${nestCity(open).id}:inn`, extraHours: 5, violentBoss: violent && success,
    deed: { text: success ? `${truthOf(open).boss.name}의 일을 끝내고 딸을 데려왔다` : `딸을 안고 ${truthOf(open).boss.name}에게서 달아났다`, good: success ? 3 : 0 },
    tell: `${words}\n\n${success ? '당신은 수정이의 손을 잡고 밖으로 나온다. 뒤에서 무언가 큰 것이 천천히 멈춘다.' : '더 버틸 수 없다. 당신은 수정이를 안고 뛴다. 멈추게 하지는 못했다. 그래도 이 손은 놓치지 않았다.'}`
  };
}

// ----- Carrying it out -----

/** What one step on each way changes. Smaller than in the old story, because a free life takes many more steps. */
const STEPS = { angel: { stability: 3, bond: -1 }, demon: { stability: -2, bond: -1 }, human: { stability: 0, bond: 3 }, watcher: { stability: -1, bond: 0 } };

/** Applies what judgeOpen worked out. `paths` is STORY_PATHS, `told` the AI's checked additions. Returns { deltas, ending, sceneText }. */
export function applyOpen(state, world, verdict, told, paths) {
  const { story } = state;
  const { open } = story;
  const { fx, act, success } = verdict;
  const liked = Object.fromEntries(state.factions.map(f => [f.id, f.rep]));
  const deltas = [];
  const badge = (label, by) => deltas.push({ label, kind: by > 0 ? 'pos' : by < 0 ? 'neg' : 'div' });
  const gauge = (key, label, by) => {
    const before = story[key];
    story[key] = clamp(before + by, 0, 100);
    if (story[key] !== before) badge(`${label} ${story[key] > before ? '+' : ''}${story[key] - before}`, story[key] - before);
  };
  const spotBefore = spotOf(open, open.spot);
  const texts = [];

  // The way walked
  const path = paths[verdict.path];
  if (path) {
    // Under the ground nobody knows these gauges yet, and nothing is taken there without a word
    const effect = value => (open.piece !== null ? Math.max(0, success ? value : 0) : success ? value : Math.min(0, value));
    gauge('stability', '세계 안정', effect(STEPS[verdict.path].stability));
    gauge('bond', '딸과의 유대', effect(STEPS[verdict.path].bond));
    story.paths[verdict.path] += 1;
    if (story.paths[verdict.path] >= 4 && !story.awakened.includes(verdict.path)) {
      story.awakened.push(verdict.path);
      state.stats[path.stat] = Math.min(20, state.stats[path.stat] + 2);
      badge(`${path.label}의 길에 들어섰다 · ${path.gift} +2`, 0);
      if (path.cost.bond) gauge('bond', '딸과의 유대', path.cost.bond);
      if (path.cost.stability) gauge('stability', '세계 안정', path.cost.stability);
    }
  }
  if (fx.stability) gauge('stability', '세계 안정', fx.stability);

  // Money, trouble with the law, factions
  const pay = by => { const before = state.gold; state.gold = Math.max(0, before + by); if (state.gold !== before) badge(`돈 ${state.gold > before ? '+' : ''}${moneyText(state.gold - before)}`, state.gold - before); };
  if (fx.gold) pay(fx.gold);
  if (fx.caught) pay(-Math.ceil(state.gold * 0.3));
  if (fx.robbed) pay(-Math.min(20, state.gold));
  if (fx.heat) {
    const before = open.heat;
    open.heat = clamp(before + fx.heat, 0, MAX_HEAT);
    if (open.heat !== before) badge(`쫓기는 정도 ${open.heat}`, before - open.heat);
  }
  for (const [id, by] of Object.entries(fx.rep || {})) {
    const faction = state.factions.find(f => f.id === id);
    faction.rep = clamp(faction.rep + by, -100, 100);
    // An enemy of theirs is glad of their loss, and the other way round
    for (const tie of open.guests?.factions.find(f => f.id === id)?.ties || []) {
      const other = state.factions.find(f => f.id === open.guests.factions.find(g => g.key === tie.key)?.id);
      const step = Math.trunc(by / 2) * (tie.type === 'foe' ? -1 : 1);
      if (!other || !step || tie.type === 'other') continue;
      other.rep = clamp(other.rep + step, -100, 100);
      badge(`${other.name} ${step > 0 ? '+' : ''}${step}`, step);
    }
    badge(`${faction.name} ${by > 0 ? '+' : ''}${by}`, by);
    if (!fx.feud) sway(open, id, Math.trunc(by / 4));
  }

  // People remember
  for (const [id, by] of Object.entries(fx.trust || {})) {
    const npc = personOf(state, id);
    if (!npc || (fx.once && open.talked[id] === clockOf(open.hours).day)) continue; // Small talk warms once a day
    npc.trust = clamp(npc.trust + by, 0, 100);
    if (npc.ties && !fx.once && Math.abs(by) >= 4 && !fx.dies) wordSpreads(state, npc, by, badge);
    if (fx.once) open.talked[id] = clockOf(open.hours).day;
    else if (id !== DAUGHTER && by) feel(open, npc, by);
    badge(`${npc.name} 신뢰 ${by > 0 ? '+' : ''}${by}`, by);
  }
  for (const { id, words } of fx.mem || []) open.mem[id] = [...(open.mem[id] || []), `${clockOf(open.hours).day}일째 ${spotBefore.name}: ${words}`].slice(-6);
  const today = clockOf(open.hours).day;
  if (fx.dies) { note(open, personOf(state, fx.dies), today, 'killed'); personOf(state, fx.dies).isAlive = false; badge(`${personOf(state, fx.dies).name} 사망`, -1); if (personOf(state, fx.dies).ties) wordSpreads(state, personOf(state, fx.dies), -75, badge); }
  if (fx.violent) for (const id of open.companions) if (id !== fx.violent) personOf(state, id).trust = clamp(personOf(state, id).trust - (fx.dies ? 25 : 8), 0, 100);
  if (fx.comfort) { const npc = personOf(state, fx.comfort); if (comfort(open, npc, clockOf(open.hours).day)) badge(`${npc.name}의 마음을 붙잡았다`, 1); }
  if (fx.join) { note(open, personOf(state, fx.join), today, 'joined'); delete personOf(state, fx.join).away; delete personOf(state, fx.join).post; open.companions.push(fx.join); badge(`${withParticle(personOf(state, fx.join).name, '이')} 함께 간다`, 1); }
  if (fx.part) note(open, personOf(state, fx.part), today, 'parted');
  if (fx.part) open.companions = open.companions.filter(id => id !== fx.part);
  for (const id of [...open.companions]) {
    const npc = personOf(state, id);
    if (npc.isAlive && npc.trust > TRUST.foe + 5) continue;
    open.companions = open.companions.filter(x => x !== id);
    if (npc.isAlive) texts.push(`${withParticle(npc.name, '이')} 걸음을 멈춘다. “여기까지입니다. 당신이 무서워졌습니다.” 그리고 돌아보지 않고 간다.`);
  }

  // What was found out and done
  if (fx.clue) {
    open.clues.push(fx.clue.index);
    open.used.push(fx.clue.by);
    open.found_at.push({ index: fx.clue.index, by: fx.clue.name, day: clockOf(open.hours).day });
    story.tries = 0;
    badge(`알아낸 것 ${open.clues.length}/5`, 1);
    if (fx.clue.index >= 3) story.marks = [...story.marks, { npc: 'boss', by: 1, label: '그들의 약한 고리' }];
  }
  if (fx.missed) story.tries += 1;
  if (fx.mark) { story.marks = [...story.marks.filter(m => m.label !== fx.mark), { npc: 'boss', by: 1, label: fx.mark }]; badge(`알아낸 것: ${fx.mark}`, 1); }
  if (fx.take) { open.jobs[fx.take] = 0; badge('부탁을 맡았다', 0); }
  if (fx.step) {
    open.jobs[fx.step.id] = fx.step.to;
    badge(fx.step.to === 'done' ? '부탁을 끝냈다' : '부탁이 한 걸음 나아갔다', 1);
    if (fx.stat) { state.stats[fx.stat] = Math.min(20, state.stats[fx.stat] + 1); badge('무력 +1', 1); }
  }
  if (fx.deed) { open.deeds = [...open.deeds, { day: clockOf(open.hours).day, ...fx.deed }].slice(-40); open.fame += fx.deed.good; }
  if (fx.base) { open.base = fx.base; badge('돌아올 곳이 생겼다', 1); }
  if (fx.band) { open.band = { name: fx.band, day: clockOf(open.hours).day }; state.factions.push({ id: 'mine', name: fx.band, rep: 50 }); badge(`‘${fx.band}’ 세움`, 1); }
  if (fx.rest) {
    const [hp, by, part] = { full: [state.maxHp, 1, true], half: [Math.round(state.maxHp * 0.45), 0.6, true], little: [8, 15, false] }[fx.rest];
    const healed = Math.min(state.maxHp - state.hp, hp);
    state.hp += healed;
    if (healed) badge(`체력 +${healed}`, 1);
    for (const { label } of fillPowers(state, by, { part })) badge(label, 1);
  }

  // The war, and what the world says about it
  const called = (way, by) => { const now = markWay(open.war, way, by); if (now) { badge(`세상이 부르는 이름 ‘${now.name}’ · ${now.label}`, 0); texts.push(CALLED[now.way].replace('{name}', now.name)); } };
  if (fx.way && open.war) called(...fx.way);
  const everyday = { angel: 'savior', demon: 'conqueror', watcher: 'watcher' }[verdict.path]; // Small acts add up as well
  if (open.war && everyday && success && !fx.war && !fx.left && open.piece === null) called(everyday, 1);
  if (fx.war) {
    const { day: warDayNow, hour: warHour } = clockOf(open.hours);
    const settled = (city, kind, isMine) => { if (warAt(open.war, city)) tellFigures(open, { kind, city, by: warAt(open.war, city).by }, { day: warDayNow, hour: warHour, minute: open.real?.minute || 0 }, isMine ? state.playerName : ''); };
    if (fx.war.city) { settled(fx.war.city, fx.war.saved ? 'held' : 'fell', fx.war.saved && fx.war.mine); endSiege(open.war, fx.war.city, fx.war.saved, clockOf(open.hours).day, Boolean(fx.war.mine)); const { name } = getCity(fx.war.city); badge(`${name} ${fx.war.mine ? '지켜 냄' : fx.war.saved ? '버텨 냄' : '함락'}`, fx.war.saved ? 1 : -1); }
    if (fx.war.rise && isRising(open.war, fx.war.rise)) { settled(fx.war.rise, fx.war.freed ? 'freed' : 'crushed', fx.war.freed); endRising(open.war, fx.war.rise, fx.war.freed, clockOf(open.hours).day); const { name } = getCity(fx.war.rise); badge(`${name} ${fx.war.freed ? '되찾음' : '봉기가 꺾임'}`, fx.war.freed ? 1 : -1); addNews(open, `${name}${fx.war.freed ? '의 깃발이 내려왔다. 사람들은 앞장선 이의 얼굴을 기억한다고 한다.' : '의 봉기가 하룻밤 만에 꺾였다.'}`, true, 'war'); }
    if (fx.war.way) called(fx.war.way, fx.war.by);
  }
  if (fx.left && turnedAway(open.war, fx.left)) called('watcher', 4);

  if (fx.done && open.cast) open.cast.done = [...open.cast.done, fx.done].slice(-60);
  const let_go = fx.beaten && personOf(state, (open.wraiths || []).find(w => w.id === fx.beaten)?.of);
  if (let_go) note(open, let_go, today, 'released');
  if (fx.beaten) open.wraiths = (open.wraiths || []).filter(w => w.id !== fx.beaten);
  const driven = fx.drives && driveOut(open, fx.drives, today, state.playerName);
  if (driven) { report(open, { d: today, k: 'beast', b: true, ...driven }); badge(`${getCity(driven.c).name}, 주인이 떠났다`, 1); }
  const slain = fx.beaten && endBeast(open, fx.beaten, today, state.playerName);
  const ringed = fx.beaten || fx.drives ? huntTaken(state, fx.beaten || fx.drives, today, fx.beaten ? 'slain' : 'left') : null;
  if (ringed) { deltas.push(...ringed.deltas); report(open, { d: today, k: 'clan', ...ringed.news }); }
  if (fx.five) {
    const five = clanAfter(state, fx.five, today);
    deltas.push(...five.deltas);
    for (const { won, ...n } of five.news) { addNews(open, n.t, true, 'clan', true, { c: n.c, a: n.a }); if (won) texts.push(`── ${CLANS[won].name}의 뜻대로 ──\n\n${n.t}`); }
    endFollows(open);
  }
  const heals = success && fx.eventEnd && open.event?.foe && !fx.thrown ? Math.min(schoolHeal(state), (state.maxHp || 100) - state.hp) : 0;
  if (heals > 0) { state.hp += heals; badge(`연꽃 바늘: 체력 +${heals}`, 1); }
  const boils = success && fx.eventEnd && open.event?.foe && !fx.thrown ? Math.min(darkHeal(state), (state.maxHp || 100) - state.hp) : 0;
  if (boils > 0) { state.hp += boils; badge(`끓는 피: 체력 +${boils}`, 1); }
  const prey = open.schools?.mine && success && fx.eventEnd === 'creature' && !open.event?.wraith ? { name: open.event.title, isNamed: Boolean(open.event.isNamed || open.event.lord), bloody: verdict.path === 'demon' } : null;
  const schooled = fx.school || prey || fx.five?.helped ? schoolAfter(state, { ...fx.school, ...(prey ? { beast: prey } : {}), ...(fx.five?.ok ? { helped: fx.five.helped } : {}) }, today) : null;
  if (schooled) { deltas.push(...schooled.deltas); texts.push(...schooled.texts); }
  if (fx.dark) {
    const dark = darkAfter(state, fx.dark, today);
    deltas.push(...dark.deltas);
    texts.push(...dark.texts);
    if (dark.weakened && open.powers?.f[dark.weakened]) sway(open, dark.weakened, -14);
    for (const n of dark.news) report(open, { d: today, k: 'school', ...n });
  }
  if (fx.strong) {
    const strong = strongAfter(state, fx.strong, today);
    deltas.push(...strong.deltas);
    for (const n of strong.news) report(open, { d: today, k: 'school', ...n });
  }
  if (fx.seal) {
    const sealed = sealAfter(state, fx.seal, today);
    deltas.push(...sealed.deltas);
    texts.push(...sealed.texts);
    for (const n of sealed.news) report(open, { d: today, k: 'school', ...n });
  }
  if (fx.council) deltas.push(...councilAfter(state, fx.council, today).deltas);
  if (fx.five?.meet || fx.five?.keeps) {
    if (isTold(open)) { deltas.push(...councilAfter(state, { known: true }, today).deltas); texts.push(fill(COUNCIL_WORDS.told, { h: CLANS[fx.five.meet || fx.five.keeps].head })); }
  }
  if (slain) { report(open, { d: today, k: 'beast', ...slain }); endFollows(open); }
  if (fx.eventEnd === 'creature' && fx.thrown && open.event && !open.event.wraith) { // What won goes on living, and remembers
    const { beast, title, wild } = open.event;
    if (wild) feedOn(open, beast); else if (!beast) letLoose(open, today, title, spotBefore.city);
  }
  if (fx.beaten && open.cast?.beasts.some(b => b.id === fx.beaten)) open.cast.beaten = [...open.cast.beaten, fx.beaten].slice(-60);

  if (fx.tale) {
    const tale = open.tales?.list?.find(t => t.i === fx.tale.i);
    if (tale) tale.seen = today;
    // What the record told of was the work of a sect: here is a sign of it, seen by hiddenSects.js as any rumour is
    const { sect } = fx.tale;
    if (sect && !open.sects?.[sect]?.known) signHere(open, sect, spotBefore.city, today);
    badge(`기록의 끝을 보았다`, 1);
  }

  if (fx.feud) {
    const { a, b } = open.event;
    const war = open.powers.wars.find(w => w.a === a && w.b === b);
    if (fx.feud.peace) { if (war) makePeace(open, war, clockOf(open.hours).day); badge('두 세력의 싸움을 멈췄다', 1); }
    else { sway(open, fx.feud.won, 10); sway(open, fx.feud.lost, -14); badge(`${factionName(open, fx.feud.lost)}의 힘이 꺾였다`, 0); }
  }

  if (fx.sect?.end) {
    const { id, end } = fx.sect;
    powersOf(open, powerIds(open));
    if (end === 'broken') endPower(open, id, sectHeir(id, x => open.powers.f[x] && !isGone(open, x)), clockOf(open.hours).day);
    else sway(open, id, { mine: 20, turned: 5, left: 10 }[end]);
    const after = SECTS[id].after[end];
    addNews(open, after, end !== 'left');
  }

  // Events
  if (fx.tomb) open.tomb = { ...open.tomb, [fx.tomb.room]: fx.tomb.path };
  if (fx.asked) askWords(open, today);
  if (fx.learns) deltas.push(...learnBreath(state));
  if (fx.words) { wordsAfter(open, fx.words, today); badge(fx.words === 'told' ? '마지막 말을 전했다' : '마지막 말을 삼켰다', fx.words === 'told' ? 1 : 0); }
  if (fx.argash) { const n = argashAfter(open, fx.argash, { day: today, city: spotBefore.city, who: state.playerName }); if (n) addNews(open, n.t, true, 'beast', true, { c: n.c, a: n.a }); }
  if (fx.rival) { const n = rivalAfter(open, fx.rival, { day: today, city: spotBefore.city, isMore: Boolean(fx.event) }); if (n) addNews(open, n.t, true, 'beast', true, { c: n.c }); }
  if (fx.item) { state.inventory = [...(state.inventory || []), fx.item]; badge(`${withParticle(fx.item, '을')} 얻었다`, 1); }
  if (fx.eventStay) { open.event.tries += 1; if (fx.tried) open.event.tried = [...(open.event.tried || []), fx.tried]; }
  if (fx.eventEnd) { open.event = null; open.quiet = 3; }
  else if (open.quiet > 0) open.quiet -= 1;
  if (fx.nextPiece) stepPiece(state, world, texts);
  if (fx.reunion) { const mother = personOf(state, 'jisu'); if (mother?.away) comfort(open, mother, clockOf(open.hours).day); if (mother) delete mother.away; open.found = true; badge('수정이를 만났다', 1); gauge('bond', '딸과의 유대', 20); }
  if (fx.settled) { open.settled = fx.settled; open.quiet = 8; }
  if (fx.finale) open.finale = true;

  // Moving
  if (fx.made) { const own = open.made.filter(s => s.guest); open.made = [...own, ...[...open.made.filter(s => !s.guest), fx.made].slice(-60)]; }
  if (fx.heir && open.heir) Object.assign(open.heir, fx.heir.got ? { got: fx.heir.got } : fx.heir.failed ? { rest: clockOf(open.hours).day } : { step: fx.heir.step });
  if (fx.thrown) open.spot = HAND_CITIES.has(spotBefore.city) ? spotsIn(open, spotBefore.city).find(s => s.safe).id : `${spotBefore.city}:center`;
  if (fx.spot) open.spot = fx.spot;
  const now = spotOf(open, open.spot);
  if (told?.place && !open.descs[now.id] && (now.made || !open.seen.includes(now.id))) open.descs[now.id] = told.place;
  for (const person of told?.people || []) addPerson(state, person, now);
  open.ideas = told?.ideas || [];

  // Whoever was helped or hurt has friends and enemies
  for (const r of ripple(state, liked, clockOf(open.hours).day, fx.deed?.text)) badge(`${factionName(open, r.id)} ${r.by > 0 ? '+' : ''}${r.by} (${factionName(open, r.of)}의 ${r.isFoe ? '적' : '친구'})`, r.by);

  // Time goes on, with or without the player
  if (isReal(open)) { // Most things happen while the clock runs, and only long ones move it ahead
    stamp(open, hourOf(open.hours));
    const by = (TAKES_TIME.has(act.type) ? fx.hours || 0 : 0) + (fx.extraHours || 0);
    if (by && open.piece === null) {
      moveClock(open, by);
      runWorld(state, open.hours + by, { badge, gauge, texts, called, isHere: true });
      planGoesOn(open, gauge, texts);
    }
    open.real.acted = open.hours;
  } else {
    const dayBefore = clockOf(open.hours).day;
    open.hours += (fx.hours || 0) + (fx.extraHours || 0);
    for (let day = dayBefore + 1; day <= clockOf(open.hours).day; day++) newDay(state, day, badge, gauge, texts, called);
    planGoesOn(open, gauge, texts);
  }

  if (fx.event) {
    open.event = { ...fx.event, tries: 0 };
    const kept = keptIn(open, spotBefore.city);
    if (kept) open.event.kept = kept;
    if (fx.event.type === 'demon') taleBegins(state, fx.event);
    if (isReal(open)) dropEvent(open, texts); // It may have ended on the way there
    if (open.event) texts.push(`── ${open.event.title} ──\n\n${open.event.text}`);
  }

  const teacher = state.npcs.find(n => n.guest && n.isAlive && n.trust >= TRUST.good && open.met.includes(n.id) && open.guests?.skills.some(k => !k.got && k.owner && k.owner === n.name));
  if (teacher || fx.step?.to === 'done' || (['creature', 'siege'].includes(fx.eventEnd) && success && !fx.left)) learnFromVault(state, teacher, badge, texts);

  // Souls belong to what happened here: a fallen thing, a place near the other side, the one behind it all
  story.scene = Math.min(10, open.clues.length * 2);
  const near = fx.violentBoss || (fx.settled?.ok) ? meetFoeSoul(state, { foeSoul: { npc: 'boss', name: `${truthOf(open).boss.name}의 그림자`, ...BOSS_SHADOW } }, verdict.path)
    : fx.soul && !fx.fallen?.ask && !open.event ? meetInScene(state, { soul: seeded(open.seed, 230000 + state.turn) < 0.6 })
      : fx.look && spotBefore.gate && !open.event ? meetStray(state) : null;
  if (near) deltas.push(near);
  const drunk = takeFallen(state, fx.fallen, (!open.event || fx.fallen?.soon) && !state.isEnding);
  deltas.push(...drunk.deltas);
  if (drunk.text) texts[fx.tomb ? 'unshift' : 'push'](drunk.text); // What stood at the last door is drunk before the daylight
  // The other side leaks through, and magic drinks it
  if (spotBefore.gate && !fx.rest && isOpened(state, 'mana')) { const by = changePower(state, 'mana', POWER_START.gate); if (by) badge(`마력 +${by} · 게이트에서 새어 나온 기운`, 1); }

  open.log = [...open.log, { at: `${getCity(spotBefore.city).name} ${spotBefore.name}`, did: verdict.did, ok: verdict.rolled ? success : null, result: verdict.tell.replace(/\s+/g, ' ').slice(0, 110) }].slice(-10);
  refresh(state);
  const daughter = personOf(state, DAUGHTER);
  if (daughter) daughter.trust = story.bond;
  return { deltas, ending: null, sceneText: texts.join('\n\n') };
}

/** `isLasting`: whether it belongs to the history of this world, and not only to the day. */
function addNews(open, text, big = false, kind = 'world', isLasting = big, more = {}) {
  const { day } = clockOf(open.hours);
  open.news = [{ day, text, big }, ...open.news].slice(0, 16);
  if (kind) report(open, { d: day, k: kind, b: isLasting, t: text, ...more });
}
/** The hidden plan of those who took the daughter takes its next step. */
function planGoesOn(open, gauge, texts) {
  while (!open.settled && open.piece === null && open.step < 5 && open.hours >= (open.step + 1) * (isReal(open) ? PLAN_REAL : PLAN_EVERY)) {
    addNews(open, truthOf(open).plan[open.step], true);
    open.step += 1;
    gauge('stability', '세계 안정', open.step === 5 ? -20 : -6);
    texts.push(`── 뉴스 속보 ──\n\n${truthOf(open).plan[open.step - 1]}`);
  }
}
const WAR_WORDS = {
  besieged: ['{n:이} {c} 앞에 나타났다. 도시는 사흘쯤 버틸 것이다.', '{c}에 사이렌이 울린다. {n:이다}.'],
  near: ['{n:이} {c} 앞까지 왔다. 당신이 있는 도시다.'],
  held: ['{c:이} 버텨 냈다. {n:이} 물러간다.', '{c}의 방어선이 아침까지 서 있었다. {n:이} 물러갔다.'],
  fell: ['{c:이} {n}에게 넘어갔다.', '{c}과 연락이 끊겼다. 마지막 방송에는 {n}의 깃발이 보였다.'],
  rose: ['{c}에서 저항군이 일어났다. {n}의 깃발이 불탄다.', '{c}의 골목마다 불이 켜졌다. 사람들이 {n}에 맞서 거리로 나왔다.'],
  freed: ['{c:이} 해방되었다. {n:이} 문을 버리고 달아났다.', '{c}의 종이 다시 울린다. 저항군이 {n:을} 몰아냈다.'],
  crushed: ['{c}의 봉기가 꺾였다. 거리가 다시 조용하다.', '{c}의 저항군이 무너졌다. {n:은} 이름을 하나씩 부른다.'],
  taken: ['{n:이} {f}에게서 {c:을} 빼앗았다. 침략자들끼리의 싸움이다.']
};

const CALLED = {
  savior: '사람들이 당신을 부르는 이름이 생겼다. ‘{name}’. 골목의 벽에 누가 분필로 그렇게 적어 두었다. 그 밑에 다른 글씨가 하나 더 있다. ‘고맙습니다.’',
  conqueror: '사람들이 당신을 부르는 이름이 생겼다. ‘{name}’. 모두 목소리를 낮추어 부른다. 당신이 지나가면 가게의 불이 하나씩 꺼진다.',
  watcher: '사람들이 당신을 부르는 이름이 생겼다. ‘{name}’. 욕도 칭찬도 아니다. 그냥 그렇게 부른다.'
};

/** How likely a city holds out alone. */
const holdOf = (state, id) => clamp({ guarded: 0.6, closed: 0.5, boom: 0.45, pact: 0.45, quiet: 0.35, fallen: 0.15 }[situationOf(state.story.open, getCity(id).country).id] + (state.story.stability - 50) / 250, 0.05, 0.85) + holdHelp(state.story.open, id) + dragOf(state.story.open, id);
/** What the war did, for those who have a name: who fell, and who comes after them. */
function tellFigures(open, move, at, mine = '') {
  for (const x of settleFigures(open, move, at, mine)) report(open, { d: at.day, h: at.hour, m: at.minute, k: x.k, b: x.b, c: x.c, t: x.t, a: x.a });
  if (['held', 'fell'].includes(move.kind)) {
    const lead = open.tales?.list?.find(t => t.kind === 'siege' && t.c === move.city && !t.end)?.v.k;
    const died = open.legends?.dead.some(x => x.n === lead && x.c === move.city && x.d === at.day);
    if (lead) endSiegeTale(open, move.city, died ? 'died' : move.kind === 'held' ? 'held' : open.legends?.hidden[move.city]?.name === lead ? 'fled' : 'lost', dawnOf(at.day) + at.hour + at.minute / 60);
  }
  endFollows(open);
}
/** A city that is fought over right now: { cap, champ, avenger, isRising, raceName, gauge, from, to, left }, or null. `now`: hours with the minutes as a part. */
export function frontNow(state, cityId, now) {
  const { open } = state.story;
  const front = frontOf(open, cityId);
  if (!front) return null;
  const at = open.war.cities[cityId];
  const { from, to } = spanOf(at);
  const chanceToHold = at.rise ? TIDE.FREES : safeCities(open).has(cityId) ? 2 : holdOf(state, cityId);
  const over = chanceToHold - luckOf(open.seed, endOf(at).day, cityId);
  const lean = Math.sign(over || -1) * Math.min(1, 0.45 + Math.abs(over));
  return { ...front, raceName: RACES[at.by].name, by: at.by, lean, from, to, left: Math.max(0, to - now), gauge: gaugeAt(open.seed, cityId, at, lean, now) };
}
/** Everything that comes in from the whole world since an hour, the oldest first: the news and the fights as they go. */
export function liveFeed(state, since, now, only = null) {
  const { open } = state.story;
  const news = heardBy(open, now).filter(x => timeOf(x) > since && (!only || x.c === only)).map(x => ({ ...x, at: timeOf(x) }));
  const fights = Object.keys(open.war?.cities || {}).filter(id => !only || id === only).flatMap(id => {
    const front = frontNow(state, id, now);
    return front ? beatsOf(open.seed, id, open.war.cities[id], front, front.lean, since, now) : [];
  });
  return mingle([...news, ...fights], only ? 6 : 24);
}

/** A day of the invasion. The player hears of it, wherever they are. */
function warNews(state, day, gauge, texts, called, { from = 0, to = 24 } = {}) {
  const { open } = state.story;
  if (day < WAR_DAY) return null;
  if (!open.war) {
    open.war = beginWar(open.seed, day, safeCities(open));
    const homes = Object.entries(open.war.homes).map(([race, id]) => `${getCity(id).name}에 ${withParticle(RACES[race].name, '이')}`);
    addNews(open, `하늘의 금이 넓어졌다. ${homes.join(', ')} 내려왔다. 네 도시와 연락이 끊겼다.`, true, 'war');
    texts.push(`── 긴급 속보 ──\n\n하늘의 금이 한꺼번에 넓어졌다. 이번에 넘어온 것은 길 잃은 괴물이 아니다. 군대다.\n\n${homes.join('. ')}. 하룻밤 사이에 네 도시가 넘어갔다. 화면 속 기자가 묻는다. 누가 막을 것이냐고. 화면이 꺼진다. 손바닥의 문양이 뜨겁다.\n\n막을 수도 있다. 이 틈에 무언가를 가질 수도 있다. 못 본 척할 수도 있다. 그것은 당신이 정한다.`);
    return null;
  }
  const here = cityOf(open).id;
  const holds = id => holdOf(state, id);
  const went = warDay(open.war, open.seed, day, { here, safe: safeCities(open), facing: ['siege', 'revolt'].includes(open.event?.type) ? open.event.city : null, holds, from, to, slow: isReal(open) });
  for (const m of went.moves) {
    const words = { c: getCity(m.city).name, n: RACES[m.by].name, f: m.from ? RACES[m.from].name : '' };
    const minute = Math.floor(chance(open, `minute-${m.city}-${day}`) * 60);
    report(open, { d: day, h: m.hour, m: minute, k: 'war', b: m.kind === 'near' || (['fell', 'freed'].includes(m.kind) && m.city === here), c: m.city, a: ['fell', 'freed', 'rose'].includes(m.kind) && getCity(m.city).country === getCity(here).country ? m.kind : null, t: fill(pick(WAR_WORDS[m.kind], chance(open, `war-${m.city}-${day}`)), words) });
    tellFigures(open, m, { day, hour: m.hour, minute: Math.min(59, minute + 1) });
  }
  const cityNames = ids => ids.slice(0, 2).map(id => getCity(id).name).join(', ');
  const by = id => RACES[warAt(open.war, id).by].name;
  const parts = [
    went.fell.length ? `${withParticle(cityNames(went.fell), '이')} ${by(went.fell[0])}에게 넘어갔다` : '',
    went.held.length ? `${withParticle(cityNames(went.held), '은')} 스스로 버텨 냈다` : '',
    went.besieged.length ? `${withParticle(by(went.besieged[0]), '이')} ${getCity(went.besieged[0]).name} 앞에 나타났다` : '',
    went.freed.length ? `${withParticle(cityNames(went.freed), '이')} 해방되었다` : '',
    went.rose.length ? `${getCity(went.rose[0]).name}에서 저항군이 일어났다` : ''
  ].filter(Boolean);
  if (parts.length) addNews(open, `${parts.join('. ')}.`, false, null);
  open.war.fallen = (open.war.fallen || 0) + went.fell.length;
  while (open.war.fallen >= 3) { open.war.fallen -= 3; gauge('stability', '세계 안정', -1); }
  if (went.rose.includes(here)) texts.push(`── 봉기 ──\n\n밤새 누군가 벽마다 같은 말을 적어 놓았다. ‘오늘.’ 첫 번째 창문이 깨지는 소리가 난다. ${getCity(here).name}의 사람들이 거리로 나온다. 손에 든 것은 대걸레 자루와 부엌칼이다. 이틀 안에 끝이 날 것이다.`);
  if (went.freed.includes(here)) texts.push(`── 해방 ──\n\n${getCity(here).name}의 깃발이 바뀌었다. 사람들은 웃지 않고 먼저 사람을 센다. 다 센 다음에야 운다.`);
  if (went.near) {
    const race = raceIn(open, here);
    addNews(open, `${withParticle(race.name, '이')} ${getCity(here).name} 앞까지 왔다. 도시는 사흘쯤 버틸 것이라고 한다.`, true, null);
    texts.push(`── 공습경보 ──\n\n${getCity(here).name}에 사이렌이 울린다. ${withParticle(race.name, '이')} 이 도시 앞에 와 있다. 사람들이 방어선으로 가거나 역으로 간다. 도시는 사흘쯤 버틸 것이다.`);
  }
  if (went.hereFell) {
    const race = raceIn(open, here);
    texts.push(`── 함락 ──\n\n${getCity(here).name}의 사이렌이 멎었다. 지켜서가 아니다. ${race.held}`);
    called('watcher', 2);
  }
  const now = calledNow(open.war);
  if (now?.way === 'conqueror' && to === 24) { state.gold += now.level * 5; addNews(open, `누군가 ${withParticle(state.playerName, '이')} 묵는 곳 문 앞에 돈 봉투를 두고 갔다. 이름은 없었다.`); }
  return went;
}

// ----- People who live on their own -----

const homeOf = npc => npc.post || npc.at || PEOPLE.find(p => p.id === npc.id)?.day || null;
const lives = (open, npc) => npc.isAlive && npc.id !== DAUGHTER && !(open.found && npc.id === 'jisu') && !npc.young && !YOUNG.test(npc.role) && Boolean(homeOf(npc)) && (!npc.id.startsWith('p-') || Boolean(open.mem[npc.id]));
const UNHEARD = /^sign-|^(calmed|returned|sighted)$/; // Of strangers only the larger things reach the news

/** A day in the life of everybody. The player hears of those they know, and of the larger things. */
function peopleDay(state, day, went, texts) {
  const { open } = state.story;
  if (open.piece !== null) return;
  const placeWords = spot => (spot.name.startsWith(getCity(spot.city).name) ? spot.name : `${getCity(spot.city).name} ${spot.name}`);
  const isLost = city => isHeld(open.war, city) || isBesieged(open.war, city);
  const world = {
    refuge(npc) {
      const from = spotOf(open, homeOf(npc)).city;
      const near = CITIES.filter(c => c.id !== from && !isLost(c.id)).sort((a, b) => distanceKm(getCity(from), a) - distanceKm(getCity(from), b)).slice(0, 4);
      const city = pick(near, chance(open, `refuge-${npc.id}-${day}`));
      const spot = spotsIn(open, city.id).find(s => s.safe);
      return { spot: spot.id, city: city.id, text: placeWords(spot) };
    },
    hiding(npc, city) {
      const spots = spotsIn(open, city).filter(s => !s.safe && !s.isNest && !s.made && s.id !== 'tomb' && s.id !== homeOf(npc));
      const spot = pick(spots, chance(open, `hiding-${npc.id}-${day}`));
      return { spot: spot.id, city, text: placeWords(spot) };
    },
    side: npc => pick(['cult', 'agency', 'corp', 'demon'].filter(id => !isGone(open, id)).map(id => FACTIONS[id].name).filter(name => name !== npc.faction), chance(open, `side-${npc.id}`))
  };
  const fighting = new Set((open.powers?.wars || []).flatMap(w => [factionName(open, w.a), factionName(open, w.b)]));
  const where = npc => {
    const home = spotOf(open, homeOf(npc)).city;
    const isWith = open.companions.includes(npc.id);
    const city = isWith ? cityOf(open).id : npc.away?.spot ? spotOf(open, npc.away.spot).city : home;
    return { city, isWith, met: open.met.includes(npc.id), siege: isBesieged(open.war, city), held: isHeld(open.war, city), fell: Boolean(went?.fell.includes(city)), homeLost: isHeld(open.war, home), feud: fighting.has(npc.faction) };
  };
  for (const e of livePeople(open, state.npcs.filter(n => lives(open, n)), day, { stability: state.story.stability, where, world })) {
    if (!e.met && UNHEARD.test(e.kind)) continue;
    const text = fill(e.text, { n: e.met ? e.npc.name : `${e.npc.role} ${e.npc.name}` });
    if (e.letter && !(open.found && e.npc.id === 'jisu')) { texts.push(`── ${e.npc.name}의 문자 ──\n\n${e.letter}`); continue; }
    addNews(open, text, Boolean(e.big), 'people');
    if (e.met && !UNHEARD.test(e.kind) || e.kind === 'sighted') texts.push(`── 들려온 소식 ──\n\n${text}`);
  }
}

// ----- Factions that live on their own -----

/** The houses with a story of their own, once they have shown themselves. */
const storied = open => [...(open.schools ? SCHOOL_IDS : []), ...(open.seals ? SEAL_IDS : []), ...(open.streets ? STRONG_IDS : []), ...(open.blood ? DARK_IDS : [])];
export const powerIds = open => [...FACTION_IDS, ...houses(open).map(f => f.id), ...knownSects(open), ...clansUp(open), ...storied(open)];
/** A day of the powers: threats, wars, pacts and falls, heard as news. */
function factionDay(state, day, texts, gauge) {
  const { open } = state.story;
  if (open.piece !== null) return;
  const here = cityOf(open);
  const isQuiet = c => !isHeld(open.war, c.id) && !isBesieged(open.war, c.id) && !feudIn(open, c.id) && c.id !== nestCity(open).id;
  const places = {
    /** Mostly near the player, so that it can be stepped into. */
    front(a, b) {
      const near = CITIES.filter(isQuiet).sort((x, y) => distanceKm(here, x) - distanceKm(here, y));
      return pick(chance(open, `front-${a}-${b}-${day}`) < 0.7 ? near.slice(0, 5) : near.slice(5, 60), chance(open, `front2-${a}-${b}-${day}`)).id;
    },
    /** A city where the loser had a house. Not the one the player is in. */
    taken(from) {
      const start = Math.floor(chance(open, `taken-${from}-${day}`) * CITIES.length);
      return [...CITIES.slice(start), ...CITIES.slice(0, start)].find(c => c.id !== here.id && !HAND_CITIES.has(c.id) && !open.powers.land[c.id] && housesIn(open, c.id).includes(from))?.id || null;
    }
  };
  const kept = id => !FACTIONS[id] || (id === truthOf(open).faction && !open.settled?.ok);
  const helped = (war, id) => helpFor(open, 'war', warKey(war), id);
  const moves = powersDay(open, powerIds(open), day, { kept, places, helped });
  musterDay(open, moves);
  // Plots run beside the wars: a rumour is news, a strike and a betrayal are news at once, a plan being made is not
  const hostile = id => (state.factions.find(f => f.id === id)?.rep ?? 0) <= PLOT_RULES.HOSTILE;
  for (const e of plotsDay(open, powerIds(open), day, { hostile })) {
    if (e.b === YOU) {
      // Against the player: a rumour offers a way to answer it, and a strike costs reputation with the plotter
      if (e.kind === 'heard' && !open.event) {
        open.event = { ...plotEvent(open, e.a), tries: 0 };
        addNews(open, fill(pick(YOU_NEWS.heard, chance(open, `you-say-${e.a}-${day}`)), { a: factionName(open, e.a) }), false, 'power', false, { a: null, c: null });
      }
      if (e.kind === 'strike') {
        state.factions.filter(f => f.id === e.a).forEach(f => { f.rep = (f.rep || 0) - 6; });
        const text = fill(YOU_NEWS.strike[0], { a: factionName(open, e.a) });
        addNews(open, text, true, 'power', true, { a: null, c: null });
        texts.push(`── 세력 소식 ──\n\n${text}`);
      }
      continue;
    }
    if (!PLOT_SEEN.includes(e.kind)) continue;
    const text = fill(pick(PLOT_NEWS[e.kind], chance(open, `plot-say-${e.kind}-${e.a}-${e.b}-${day}`)), { a: factionName(open, e.a), b: factionName(open, e.b) });
    addNews(open, text, e.kind !== 'heard', 'power', e.kind === 'betray', { a: null, c: null });
    if (e.kind !== 'heard') texts.push(`── 세력 소식 ──\n\n${text}`);
  }
  for (const e of moves) {
    const words = { a: factionName(open, e.a), b: factionName(open, e.b), c: e.city ? getCity(e.city).name : '' };
    const why = ['tense', 'pact'].includes(e.kind) ? because(open, e.a, e.b, e.kind) : '';
    const text = [fill(pick(POWER_NEWS[e.kind], chance(open, `say-${e.kind}-${day}`)), words), why].filter(Boolean).join(' ');
    addNews(open, text, Boolean(e.big), 'power', ['war', 'fall', 'pact', 'broken'].includes(e.kind), { a: { war: 'war', fall: 'ruin' }[e.kind] || null, c: e.city || null });
    if (e.big) texts.push(`── 세력 소식 ──\n\n${text}`);
    if (e.kind === 'war') {
      gauge('stability', '세계 안정', -2);
      const friend = [e.a, e.b].map(id => state.factions.find(f => f.id === id)).filter(f => f && f.rep >= 15).sort((x, y) => y.rep - x.rep)[0];
      if (friend) texts.push(`── ${friend.name}의 전갈 ──\n\n“당신을 우리 사람으로 여기고 적습니다. ${withParticle(words.c, '으로')} 와 주십시오. 오지 않으셔도 원망하지 않겠습니다. 다만 기억은 하겠습니다.”`);
    }
    if (e.kind === 'fall') for (const npc of state.npcs.filter(n => n.isAlive && n.faction === words.b)) {
      npc.faction = '무소속';
      if (lives(open, npc)) note(open, npc, day, 'orphaned', words.b);
      if (lives(open, npc)) feel(open, npc, 0, { fear: 12, hope: -15, grudge: 15 });
    }
  }
}
/** Who sits at the head of the powers and of the great houses, and who dies there. */
function headDay(state, day) {
  const { open } = state.story;
  if (open.piece !== null || !open.powers) return;
  const born = new Set(bornPowers(open).map(b => b.id));
  const c = open.chaebol;
  const hears = housesHeard(open);
  const tie = (a, b) => open.powers.ties[[a, b].sort().join('|')] ?? 0;
  const truth = truthOf(open).faction;
  const { lines, dead } = headsDay(open, day, {
    nameOf: id => factionName(open, id), isUp: id => Boolean(open.powers.f[id]) && !isGone(open, id), kept: id => id === truth && !open.settled?.ok, beaten: open.settled?.ok ? truth : null,
    ids: Object.keys(open.powers.f), tie, sway: (id, by) => sway(open, id, by), warm: (a, b, by) => warm(open, a, b, by),
    /** The house of a power, or with `n` another of its houses that nobody who broke away has taken. */
    seat(id, n = 0) {
      const rift = bornPowers(open).find(b => b.id === id);
      if (rift && !n) return rift.city;
      if (homeCity(open, id)) return homeCity(open, id);
      const all = seatsOf(open, powerIds(open).filter(x => !born.has(x) && !SECTS[x] && !homeCity(open, x))).filter(s => s.id === (rift?.root || id)).map(s => s.city.id);
      return (n ? all.slice(1).find(c => !bornPowers(open).some(b => b.city === c)) : all[0]) || all[0] || cityOf(open).id;
    },
    join(power) {
      if (!state.factions.some(f => f.id === power.id)) state.factions.push({ id: power.id, name: power.name, rep: 0 });
      powersOf(open, powerIds(open));
      open.powers.f[power.id].power = 30;
      warm(open, power.id, power.of, -60);
    },
    houses: c ? {
      c, list: HOUSES.filter(h => !h.small).map(h => ({ id: h.id, name: h.name, city: h.city, first: { head: h.head, heirs: h.heirs }, isHeard: hears(h.id) })),
      foe(id) {
        const key = Object.keys(c.ties).filter(k => k.split('|').includes(id) && k.split('|').every(x => !c.f[x].gone)).sort((x, y) => c.ties[x] - c.ties[y])[0];
        if (!key || c.ties[key] > -15) return null;
        const by = key.split('|').find(x => x !== id);
        return { name: houseOf(by).name, hate: () => { c.ties[key] = Math.max(-100, c.ties[key] - 50); } };
      }
    } : null
  });
  for (const x of lines) addNews(open, x.t, x.b, x.k, x.b, { a: x.a, c: x.c });
  if (dead.length) {
    const all = legendsOf(open, true);
    dead.forEach((x, i) => { all.dead = [...all.dead, { d: day, h: Math.floor(chance(open, `head-dead-${day}-${i}`) * 24), m: 0, n: x.n, r: x.r, s: 'head', c: x.c, w: x.w }].slice(-FIGURES.DEAD); });
    endFollows(open);
  }
}
// ----- The houses of money -----

const HOUSE_HEARD = /^(due|ill)$/; // Small things that are signs of larger ones. The rest is only read in the book of houses
const isLarge = id => !id || Boolean(houseOf(id).wide);
/** One saying for the large houses, one for those at home, and one for each small one, so that two things of one day do not sound alike. */
const voiceOf = e => ([e.a, e.b].every(isLarge) ? '' : [e.a, e.b].some(id => id && houseOf(id).small) ? `-${e.a}` : '-home');
export const houseText = (open, e, day) => fill(pick(CHAEBOL_NEWS[e.kind], chance(open, `house-${e.kind}-${day}${voiceOf(e)}`)), chaebolWords(e, id => getCity(id).name));
/** Which houses the player hears of, as a test for an id: those of this country, the first ten of the world, and whoever the player has to do with. */
export function housesHeard(open) {
  if (!open.chaebol) return () => true;
  const here = countryOf(spotOf(open, open.spot).city);
  const known = new Set([...topHouses(open), ...Object.keys(open.venture?.stakes || {}).map(firm => open.chaebol.firms[firm]), ...Object.keys(open.intrigue?.favour || {}), ...Object.keys(open.intrigue?.grudge || {})]);
  if (open.venture?.squeeze) known.add(open.venture.squeeze.house);
  if (open.intrigue?.job) { known.add(open.intrigue.job.client); known.add(open.intrigue.job.target); }
  return id => known.has(id) || countryOf(houseOf(id).city) === here;
}
/** A day of the great houses, heard as news. */
function houseDay(state, day, went, texts, gauge) {
  const { open } = state.story;
  if (open.piece !== null) return [];
  const events = [];
  const world = {
    lost: city => isHeld(open.war, city), fell: went?.fell.length || 0,
    kept: id => Boolean(houseOf(id).faction) && !isGone(open, houseOf(id).faction), ends: id => Boolean(houseOf(id).faction) && isGone(open, houseOf(id).faction)
  };
  const moves = chaebolDay(open, day, world);
  const isHeard = housesHeard(open);
  for (const e of moves) {
    const hears = [e.a, e.b].filter(Boolean).some(isHeard);
    events.push(e);
    const text = houseText(open, e, day);
    if ((e.big || HOUSE_HEARD.test(e.kind)) && hears) addNews(open, text, Boolean(e.big), 'money', ['won', 'fall', 'betrayed', 'crowned', 'spite'].includes(e.kind), { a: e.kind === 'fall' && !houseOf(e.b).small ? 'ruin' : e.kind === 'crowned' ? 'crown' : null, c: houseOf(e.kind === 'fall' ? e.b : e.a).city });
    if (e.kind === 'fall' && (hears || !houseOf(e.b).small)) { texts.push(`── 경제 속보 ──\n\n${text}`); if (!houseOf(e.b).small) gauge('stability', '세계 안정', houseOf(e.b).wide ? -2 : -1); }
    // A house that is also a power grows and shrinks with its companies
    if (e.firm && /^(won|seized|betrayed|spite)$/.test(e.kind)) {
      const [to, from] = e.kind === 'spite' ? [e.b, e.a] : [e.a, e.b];
      if (houseOf(to).faction) sway(open, houseOf(to).faction, 3);
      if (houseOf(from).faction) sway(open, houseOf(from).faction, -3);
    }
  }
  return events;
}
/** What became of the houses, for the last page. */
function houseAfter(open) {
  if (!open.chaebol) return '';
  const list = chaebolStatus(open);
  const lost = list.filter(h => h.gone).sort((x, y) => x.small - y.small).map(h => h.name);
  const gone = lost.length > 4 ? [...lost.slice(0, 3), `그 밖의 ${lost.length - 3}집`] : lost;
  return ` ${gone.length ? `${withParticle(gone.join(', '), '은')} 간판까지 팔렸다. ` : ''}세상의 돈은 ${withParticle(list[0].name, '으로')} 가장 많이 흐른다.`;
}

/** What became of the powers, for the last page. */
function powerAfter(open) {
  const list = powerStatus(open);
  if (!list.length) return '';
  const gone = list.filter(f => f.gone).map(f => factionName(open, f.id));
  const top = factionName(open, list[0].id);
  const wars = open.powers.wars.map(w => `${withParticle(factionName(open, w.a), '과')} ${factionName(open, w.b)}`);
  return `\n\n${gone.length ? `${withParticle(gone.join(', '), '은')} 이제 이름만 남았다. ` : ''}${wars.length ? `${wars[0]}의 싸움은 아직 끝나지 않았다. ` : ''}거리에서 가장 자주 보이는 표식은 ${top}의 것이다.`;
}

/**
 * A day begins. `went`: the war of the day before, when the hours of the war are told one by one. `isAway`: the player was not there the day before,
 * so what is theirs stands still.
 */
function newDay(state, day, badge, gauge, texts, called, { went: told = null, isAway = false } = {}) {
  const { open } = state.story;
  const city = pick(COUNTRIES, seeded(open.seed, 400000 + day)).cities[0];
  const late = houses(open);
  if (late.length && day % 3 === 0) {
    const f = late[(day / 3) % late.length];
    addNews(open, `${city.name}에서 ${withParticle(f.name, '이')} ${pick(['새 사람을 모으고 있다', '게이트 앞을 막아섰다', '누군가와 비밀리에 만났다', '오래된 물건을 찾고 있다'], seeded(open.seed, 420000 + day))}.`, false, 'power');
  }
  addNews(open, fill(pick(NEWS, seeded(open.seed, 410000 + day)), { c: city.name }));
  for (const n of tombNews(open, day)) {
    addNews(open, n.text, Boolean(n.big));
    if (n.by) gauge('stability', '세계 안정', n.by);
    if (n.say) texts.push(`── 하늘 ──\n\n${n.say}`);
  }
  const dug = wordsDay(open, day);
  if (dug) { addNews(open, dug, true); const head = personOf(state, 'haewol'); if (head) head.trust = Math.max(0, head.trust - 20); }
  const loose = argashDay(open, day, { here: cityOf(open).id, isBusy: open.event?.type === 'argash' });
  for (const n of loose.news) { report(open, { d: day, k: 'beast', ...n }); if (!isAway && n.c === cityOf(open).id) texts.push(`── 땅울림 ──\n\n${n.t}`); }
  const woken = beastsDay(open, day);
  for (const n of woken.news) { report(open, { d: day, k: 'beast', ...n }); if (!isAway && n.c === cityOf(open).id) texts.push(`── 짐승 소식 ──\n\n${n.t}`); }
  if (loose.shakes) gauge('stability', '세계 안정', loose.shakes);
  const others = rivalDay(state, day, { here: cityOf(open).id, isBusy: open.event?.type.startsWith('rival') });
  for (const n of others.news) { addNews(open, n.t, true, null); report(open, { d: day, k: 'beast', ...n }); if (!isAway && n.c === cityOf(open).id) texts.push(`── 병 하나의 소식 ──\n\n${n.t}`); }
  if (others.shakes) gauge('stability', '세계 안정', others.shakes);
  const went = told || warNews(state, day, gauge, texts, called);
  factionDay(state, day, texts, gauge);
  const tools = { gauge, badge, tell: (title, text) => texts.push(`── ${title} ──\n\n${text}`), way: (way, by) => callWay(state, way, by) };
  headDay(state, day);
  ventureDay(state, day, houseDay(state, day, went, texts, gauge), tools);
  if (!isAway) groupDay(state, day, tools);
  peopleDay(state, day, went, texts);
  endSent(open, day, gauge);
  heirDay(state, day, texts);
  const fought = new Set(Object.entries(open.war?.cities || {}).filter(([, x]) => x.rise || ['held', 'siege'].includes(x.state)).map(([id]) => id));
  const safe = safeCities(open);
  for (const n of beastDay(open, day, { isFought: id => fought.has(id), isShut: id => safe.has(id), isBusy: open.event?.wild ? open.event.beast : null, ringed: huntOf(open)?.b || null })) {
    report(open, { d: day, k: 'beast', b: n.b, c: n.c, t: n.t, a: n.a });
    if (!isAway && n.c === cityOf(open).id && n.b) texts.push(`── ${n.a ? '도시의 주인' : '괴수의 소식'} ──\n\n${n.t}`);
  }
  if (open.clans) {
    const isTold = id => Boolean(open.tales?.list?.some(t => t.b === id && !t.end));
    const busy = open.event?.type === 'clans' || (open.event?.wild && open.event.beast === huntOf(open)?.b); // Nobody moves while the player stands between them
    for (const { won, ...n } of busy ? [] : clanDay(open, day, { here: cityOf(open).id, isFought: id => fought.has(id), isTold })) {
      report(open, { d: day, k: 'clan', ...n });
      if (!isAway && n.b) texts.push(`── 육대세가 ──\n\n${n.t}`);
    }
    if (!['council', 'councilTurn'].includes(open.event?.type)) {
      const here = cityOf(open).id;
      const lost = Object.entries(open.war?.cities || {}).filter(([id, x]) => x.state === 'held' && !x.rise && id !== here).map(([id]) => id);
      const powers = Object.keys(open.powers?.f || {}).filter(id => !CARDS[id]?.city && !isGone(open, id) && (!SECTS[id] || knownSects(open).includes(id)));
      const free = city => { tellFigures(open, { kind: 'freed', city, by: warAt(open.war, city).by }, { day, hour: 5, minute: 0 }); endRising(open.war, city, true, day); };
      for (const n of councilDay(state, day, { here, lost, powers, free, nameOf: id => factionName(open, id), busy: id => fought.has(id) }).news) {
        report(open, { d: day, k: 'clan', ...n });
        if (!isAway && (n.b || (n.c === here && !knowsCouncil(open)))) texts.push(`── ${knowsCouncil(open) ? '오룡회' : '들려온 소식'} ──\n\n${n.t}`);
      }
    }
  } else if (day >= CLAN.FROM && open.war && open.piece === null) { const n = raiseClans(state, day); report(open, { d: day, k: 'clan', ...n }); if (!isAway) texts.push(`── 다섯 가문 ──\n\n${n.t}`); }
  if (open.blood) {
    const { news, texts: told } = darkDay(state, day, { isFought: id => fought.has(id), isBusy: Boolean(open.event?.type.startsWith('dark')), foes: open.cold.hit || day < open.cold.next ? [] : state.factions.filter(f => !isGone(open, f.id)).map(f => ({ id: f.id, name: factionName(open, f.id) || f.name })) });
    for (const n of news) report(open, { d: day, k: 'school', ...n });
    if (!isAway) for (const t of told) texts.push(`── 얼어 있는 물 ──\n\n${t}`);
  } else if (day >= DARK.FROM && open.war && open.piece === null) for (const n of raiseDark(state, day)) { report(open, { d: day, k: 'school', ...n }); if (!isAway && n.b) texts.push(`── 용혈문 ──\n\n${n.t}`); }
  if (open.streets) {
    const { news, deltas: got, texts: told } = strongDay(state, day, { isFought: id => fought.has(id), isBusy: Boolean(open.event?.type.startsWith('strong')) });
    for (const n of news) { report(open, { d: day, k: 'school', ...n }); if (!isAway && n.b && open.streets.raid?.day === day) texts.push(`── 패천문 ──\n\n${n.t}`); }
    for (const d of got) badge(d.label, d.kind === 'pos' ? 1 : -1);
    if (!isAway) for (const t of told) texts.push(`── 패천문 ──\n\n${t}`);
  } else if (day >= STRONG.FROM && open.war && open.piece === null) for (const n of raiseStrong(state, day)) { report(open, { d: day, k: 'school', ...n }); if (!isAway && n.b) texts.push(`── 패천문 ──\n\n${n.t}`); }
  if (open.seals) {
    const { news, deltas: got, texts: told } = sealDay(state, day, { isFought: id => fought.has(id), isBusy: open.event?.type === 'sealCase' });
    for (const n of news) report(open, { d: day, k: 'school', ...n });
    for (const d of got) badge(d.label, d.kind === 'pos' ? 1 : -1);
    if (!isAway) for (const t of told) texts.push(`── 봉마검류 ──\n\n${t}`);
  } else if (day >= SEAL.FROM && open.war && open.piece === null) { const n = raiseSeals(state, day); report(open, { d: day, k: 'school', ...n }); if (!isAway) texts.push(`── 닫는 자와 여는 자 ──\n\n${n.t}`); }
  if (open.schools) {
    for (const { near, ...n } of open.event?.type === 'schoolKey' ? [] : schoolDay(state, day, { isFought: id => fought.has(id) })) {
      report(open, { d: day, k: 'school', ...n });
      if (!isAway && n.b) texts.push(`── 구파일방 ──\n\n${n.t}`);
    }
  } else if (day >= SCHOOL.FROM && open.war && open.piece === null) { const n = raiseSchools(state, day); report(open, { d: day, k: 'school', ...n }); if (!isAway) texts.push(`── 구파일방 ──\n\n${n.t}`); }
  endFollows(open);
  for (const r of rumorDay(open, day, { here: cityOf(open).id, shut: id => ['held', 'siege'].includes(open.war?.cities[id]?.state) })) {
    report(open, { d: day, k: 'rumor', c: r.c, t: r.t });
    if (!isAway && r.isNew) texts.push(`── 이상한 소문 ──\n\n${r.t}`);
  }
  tellTales(open, day);
  if (day % 2 === 0 && open.heat) open.heat -= 1;
  // The world finds its level again, a lower one the more of it is lost
  const level = clamp(78 - (open.war ? warStatus(open.war).held.length / 3 : 0) - (open.settled ? 0 : 6), 15, 85);
  const off = level - state.story.stability;
  if (Math.abs(off) > 3 && (isReal(open) || day % 2 === 0)) gauge('stability', '세계 안정', isReal(open) ? Math.sign(off) * Math.ceil(Math.abs(off) / 12) : open.settled ? 0 : -1);
  if (isReal(open) && open.war) sampleDay(open, daySample(state, day));
  spread(open, open.seed, day);
  if (open.band && !isAway) { const by = alliesOf(state).length * 3; state.gold += by; if (by) badge(`‘${open.band.name}’에서 온 돈 +${by}만 원`, 1); }
}

/** Word of an art for a single heir begins, and ends when nobody came. */
/** The stories of the news. `late`: a game that has none yet gets its first ones as if they had begun some hours ago. */
function tellTales(open, day, late = 0) {
  if (!isReal(open)) return;
  taleDay(open, day, { late, here: cityOf(open).id, isFought: id => Boolean(open.war?.cities[id]?.rise) || ['held', 'siege'].includes(open.war?.cities[id]?.state) });
}
function heirDay(state, day, texts) {
  const { open } = state.story;
  const heir = heirNow(state);
  if (heir && heirDays(heir, day) <= 0 && open.event?.type !== 'heir') {
    addNews(open, heirGone(heir.art), true);
    open.heir = { ...open.heir, over: day };
    state.story.hearts.gone = [...new Set([...(state.story.hearts.gone || []), heir.art.id])];
  } else if (heirDue(state, day)) {
    const art = heirArt(state, seeded(open.seed, 440000 + day), calledNow(open.war)?.way);
    if (!art) return;
    const spot = homeFor(open, heirPlace(open));
    open.heir = { art: art.id, spot: spot.id, day, step: 0 };
    const news = heirNews(art, `${getCity(spot.city).name} ${spot.name}`);
    addNews(open, news, true);
    texts.push(`── 숨의 소문 ──\n\n${news}\n\n손등의 각인이 한 번 뜨거워진다. 당신을 부르는 것 같다.`);
  }
}
/** Whether the breath can be followed here and now. */
const heirHere = state => { const open = openOf(state); const heir = heirNow(state); return Boolean(heir) && heir.spot === open.spot && heir.rest !== clockOf(open.hours).day; };

/** Who holds how much today: cities by people, the strength of the powers, the worth of the larger houses. */
function daySample(state, day) {
  const { open } = state.story;
  const war = warStatus(open.war);
  return {
    d: day, s: state.story.stability, b: war.besieged.length, w: Object.fromEntries(war.races.map(r => [r.id, r.held])),
    f: Object.fromEntries(powerStatus(open).filter(f => !f.gone).map(f => [f.id, Math.round(f.power)])),
    ...(open.chaebol ? { m: Object.fromEntries(chaebolStatus(open).filter(h => !h.small && !h.gone).map(h => [h.id, Math.round(h.worth)])) } : {})
  };
}

/** The dates of what the player promised, owns and rules stand still for a day nobody played. */
function holdMine(state) {
  const { story } = state;
  const { open } = story;
  const later = (thing, ...keys) => { for (const key of keys) if (typeof thing?.[key] === 'number') thing[key] += 1; };
  const own = open.venture && (open.venture = structuredClone(open.venture));
  later(story.trade?.errand, 'until');
  if (open.intrigue?.job) { later(open.intrigue.job, 'until'); for (const b of open.chaebol?.bids || []) if (b.firm === open.intrigue.job.firm) later(b, 'day', 'until'); }
  if (own) {
    later(own, 'eased'); later(own.squeeze, 'until');
    for (const o of Object.values(own.own || {})) later(o, 'shut');
    const g = own.group;
    later(g, 'day', 'turned', 'raided'); later(g?.bid, 'day'); later(g?.raid, 'until'); later(g?.plea, 'until', 'day');
    for (const a of Object.values(g?.allies || {})) { later(a, 'day', 'asked', 'gift'); later(a.lent, 'due'); }
    for (const o of g?.owed || []) later(o, 'due');
  }
  for (const s of Object.values(open.sects || {})) if (s?.rule && !s.rule.over) { later(s.rule, 'day', 'next', 'idle', 'mute'); if (s.rule.sign) s.rule.sign += 1; later(s.rule.order, 'day'); }
  later(open.sects?.league, 'day', 'next', 'asked');
  later(open.heir && !open.heir.over && !open.heir.got ? open.heir : null, 'day');
}

/**
 * The world goes on to an hour, whether anybody played or not. Only the real clock needs this. Changes `state`; returns { days, away, texts }:
 * `away` days went by without the player, `texts` is what somebody who stands there would have heard.
 */
export function passHours(state, to) {
  const open = openOf(state);
  const texts = [];
  const nothing = () => {};
  const gauge = (key, label, by) => { state.story[key] = clamp(state.story[key] + by, 0, 100); };
  const from = open.hours;
  const isBusy = Boolean(state.story.duel || state.story.pending);
  const event = open.event;
  if (open.piece !== null) { // Under the ground nobody hears of the world, and it waits
    moveClock(open, from - to);
    return { days: 0, away: 0, texts };
  }
  // Nobody stands on that line any more, unless a blow is just being struck or the player was here within the hour
  const isThere = isBusy || to - lastActed(open) <= RATE;
  if (!isThere && ['siege', 'revolt'].includes(event?.type)) open.event = null;
  const away = runWorld(state, to, { badge: nothing, gauge, texts, called: nothing });
  if (event) open.event = event;
  if (!isThere && open.event) dropEvent(open, texts);
  if (!open.tales?.list && open.war) tellTales(open, clockOf(open.hours).day, 26 - (open.hours - dawnOf(clockOf(open.hours).day)));
  planGoesOn(open, gauge, texts);
  const hours = to - from;
  if (hours > 0) {
    state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * REST_BY_HOUR * hours));
    for (const id of ['qi', 'mana']) if (state.powers?.[id]?.max) changePower(state, id, Math.round(state.powers[id].max * REST_BY_HOUR * hours));
    if (!callingOf(state)?.perHour) settleCalling(state, { hours });
  }
  refresh(state);
  state.choices = open.scene.choices;
  return { days: clockOf(to).day - clockOf(from).day, away, texts };
}
const REST_BY_HOUR = 0.015;
/** The war hour by hour and the days as they begin, up to an hour. `isHere`: it goes by in what the player is doing. Returns the days without the player. */
function runWorld(state, to, { badge, gauge, texts, called, isHere = false }) {
  const open = openOf(state);
  let away = 0;
  open.sects &&= structuredClone(open.sects);
  const blank = { fell: [], held: [], besieged: [], rose: [], freed: [] };
  let told = open.war?.today || null;
  while (open.hours < to) {
    const { day, hour } = clockOf(open.hours);
    const end = Math.min(to, dawnOf(day + 1));
    if (open.war) {
      // Always hour by hour, so that the world is the same however often somebody looks in
      for (let h = hour; h < hour + end - open.hours; h++) {
        const went = warNews(state, day, gauge, texts, called, { from: h, to: h + 1 }) || {};
        told = { fell: [...(told?.fell || []), ...(went.fell || [])] };
      }
    }
    open.hours = end;
    if (end !== dawnOf(day + 1)) break;
    const isAway = !isHere && dayAt(lastActed(open)) !== day;
    if (isAway) { away += 1; holdMine(state); }
    newDay(state, day + 1, badge, gauge, texts, called, { went: open.war ? { ...blank, ...told } : null, isAway });
    if (!isHere) { fadeWord(state); fadeGrudge(open); } // In a turn the ones who count them do so themselves
    told = null;
  }
  if (open.war) open.war.today = told;
  return away;
}
/** What stood before the player ends without them when its time is over. */
function dropEvent(open, texts) {
  const { type, city } = open.event;
  const isOver = type === 'siege' ? !isBesieged(open.war, city) : type === 'revolt' ? !isRising(open.war, city) : type === 'patrol' ? !isHeld(open.war, city) : type === 'feud' ? !feudIn(open, cityOf(open).id) : type === 'plot' ? !plotsOf(open).some(pl => pl.a === open.event.a && pl.b === YOU) : false;
  if (!isOver) return;
  open.event = null;
  open.quiet = 3;
  texts.push(type === 'siege' ? `당신이 없는 사이에 ${getCity(city).name}의 싸움이 끝났다. ${isHeld(open.war, city) ? '도시는 넘어갔다.' : '도시는 버텼다.'}` : '당신이 돌아왔을 때 거리는 비어 있다. 그 일은 당신 없이 끝났다.');
}

/** One day of the world with nobody playing, by the same rules as the game. For the engine pages. Returns the day. */
export function dayAlone(state) {
  const open = openOf(state);
  open.hours += 24;
  const { day } = clockOf(open.hours);
  const nothing = () => {};
  newDay(state, day, nothing, (key, label, by) => { state.story[key] = clamp(state.story[key] + by, 0, 100); }, [], nothing);
  return day;
}

/** Somebody the AI brought in: kept from now on, with abilities given by the engine. */
function addPerson(state, { name, role, voice, goal }, spot) {
  const open = openOf(state);
  if (state.npcs.some(n => n.name === name) || open.persons >= 80) return;
  open.persons += 1;
  const id = `m-${open.persons}`;
  state.npcs.push(newPerson({ id, name, role, voice, goal, at: spot.id, made: true, faction: spot.faction ? factionName(open, spot.faction) : `${getCountry(getCity(spot.city).country).name} 사람`, trust: 25, stats: statsFor(open, id, pick(STAT_KEYS, chance(open, `${id}-key`))) }));
}

// ----- Guests from the vault -----

const isFriend = type => ['teacher', 'love', 'family', 'ally'].includes(type);
/** The ties of a guest to others who are in this game too: [{ npc, label, type }]. */
export function tiesHere(state, npc) {
  const guests = openOf(state)?.guests;
  return (npc.ties || []).map(t => ({ npc: personOf(state, guests?.people.find(g => g.key === t.key)?.id), label: t.label, type: t.type })).filter(t => t.npc);
}
/** A companion this person would not walk with, or null. */
const rivalOf = (state, npc) => tiesHere(state, npc).find(t => t.type === 'foe' && openOf(state).companions.includes(t.npc.id))?.npc || null;

/** What is done to one is heard by those tied to them. */
function wordSpreads(state, npc, by, badge) {
  for (const { npc: other, label, type } of tiesHere(state, npc)) {
    if (!other.isAlive || !(isFriend(type) || type === 'foe')) continue;
    const step = Math.max(1, Math.round(Math.abs(by) / (type === 'foe' ? 4 : 3))) * Math.sign(by) * (type === 'foe' ? -1 : 1);
    const before = other.trust;
    other.trust = clamp(before + step, 0, 100);
    if (other.trust !== before) badge(`${other.name} 신뢰 ${step > 0 ? '+' : ''}${other.trust - before} · ${npc.name} 소식`, step);
  }
}

const GUEST_MOST = { people: 5, factions: 2, skills: 5 };
const KIND_OF = { 무공: 'martial', 무기: 'martial', 마법: 'magic', 이능력: 'psychic', 영물: 'summon', '신조·교리': 'exorcism', 도구: 'magic' };

/** How many more of each this game can take in. */
/** The vault keys of those already here. */
export function guestKeys(state) {
  const guests = openOf(state)?.guests;
  return guests ? [...guests.people, ...guests.factions, ...guests.skills].map(g => g.key) : [];
}

export function guestRoom(state) {
  const guests = openOf(state)?.guests;
  return Object.fromEntries(Object.entries(GUEST_MOST).map(([group, most]) => [group, most - (guests?.[group].length || 0)]));
}

/** Somewhere to live: the first one near, the next ones in other cities of the story, the rest anywhere on earth. */
function homeFor(open, number, nearTo = null) {
  const here = cityOf(open);
  const near = [here, ...[...HAND_CITIES.keys()].map(getCity).filter(c => c.id !== here.id && c.country === here.country).sort((a, b) => distanceKm(here, a) - distanceKm(here, b))];
  const city = nearTo || near[number] || pick(CITIES, chance(open, `guest-city-${number}`));
  const free = spotsIn(open, city.id).filter(s => s.id !== 'tomb' && !s.isNest && !s.made && s.id !== open.spot && !['home', 'exwife'].includes(s.id));
  const calm = free.filter(s => !s.gate && !s.faction);
  const busy = free.filter(s => s.shop || s.gate); // rather the market than somebody else's house
  const spots = calm.length ? calm : busy.length ? busy : free;
  return pick(spots, chance(open, `guest-spot-${number}`));
}

/** What an earlier game left behind is felt, but trust still has to be earned. */
const livedStep = lived => ({ friend: 6 + 2 * Math.min(3, lived?.times || 0), foe: -8 }[lived?.bond] || 0);

/** What the guests lived through in this game: [{ key, name, run, bond, dead, end, lines }]. Those who were never met are left out. */
export function livedOf(state) {
  const open = openOf(state);
  return (open?.guests?.people || []).flatMap(({ id, key }) => {
    const npc = personOf(state, id);
    const lines = [...new Set(open.mem[id] || [])];
    if (!npc || (!lines.length && npc.isAlive)) return [];
    const bond = npc.trust >= TRUST.good ? 'friend' : npc.trust <= TRUST.foe && lines.length ? 'foe' : '';
    lines.push(!npc.isAlive ? '그 길에서 목숨을 잃었다' : open.companions.includes(id) ? '당신과 끝까지 같은 길을 걸었다' : bond === 'friend' ? '당신을 깊이 믿게 되었다' : bond === 'foe' ? '당신을 원수로 여기게 되었다' : '당신을 알게 되었다');
    return [{ key, name: npc.name, run: `r${open.seed}`, bond, dead: !npc.isAlive, end: state.isEnding ? state.endingTitle || '' : '', lines }];
  });
}

/**
 * Brings people, factions and powers of the player's own making into the game. `party` holds words only (see partyOf); every number is given here.
 * Changes the given state. Returns { people, factions, skills, left }: what came, and the names of what did not.
 */
export function bringGuests(state, party) {
  const open = openOf(state);
  const came = { people: [], factions: [], skills: [], left: [] };
  if (!open || open.finale || state.isEnding) return came;
  const guests = open.guests ||= { people: [], factions: [], skills: [] };
  const room = guestRoom(state);
  const isNew = (group, item, taken) => {
    if (guests[group].some(g => g.key === item.key)) return false; // is here already
    if (room[group] > 0 && !taken.includes(item.name)) { room[group] -= 1; return true; }
    came.left.push(item.name);
    return false;
  };

  for (const f of party.factions || []) {
    if (!isNew('factions', f, state.factions.map(x => x.name))) continue;
    const id = `g${guests.factions.length + 1}`;
    const { city } = homeFor(open, guests.factions.length ? 9 : 2);
    const spot = { id: `${city}:${id}`, city, name: `${f.name} 본거지`, faction: id, danger: 1, made: true, guest: true, desc: f.about };
    guests.factions.push({ id, key: f.key, name: f.name, kind: f.kind, about: f.about, spot: spot.id, ties: f.ties || [] });
    open.made.push(spot);
    state.factions.push({ id, name: f.name, rep: 0 });
    came.factions.push(f.name);
  }
  for (const p of party.people || []) {
    if (!isNew('people', p, [state.playerName, ...state.npcs.map(n => n.name), ...PEOPLE.map(n => n.name)])) continue;
    const number = guests.people.length;
    const id = `g-${number + 1}`;
    const house = guests.factions.find(f => p.faction && (p.faction.includes(f.name) || f.name.includes(p.faction)));
    // Those who are close live in the same city
    const friend = (p.ties || []).filter(t => isFriend(t.type)).map(t => personOf(state, guests.people.find(g => g.key === t.key)?.id)).find(n => n?.at);
    const at = house ? house.spot : homeFor(open, number, friend ? getCity(spotOf(open, friend.at).city) : null).id;
    const read = inferStatFromText(`${p.skill} ${p.role}`);
    const stats = statsFor(open, id, read.tag === 'custom' ? pick(STAT_KEYS, chance(open, `${id}-key`)) : read.stat);
    if (['주연', '적'].includes(p.kind)) for (const key of STAT_KEYS) stats[key] = Math.min(17, stats[key] + 2);
    state.npcs.push(newPerson({
      id, guest: true, at, name: p.name, role: p.role, faction: p.faction || '무소속', voice: p.voice, goal: p.goal, about: p.about, skill: p.skill, ties: p.ties || [], trust: clamp(({ 주연: 35, 적: 12 }[p.kind] ?? 25) + livedStep(p.lived), 5, TRUST.joins - 5), stats,
      ...(p.lived ? { lived: p.lived } : {}),
      ...(YOUNG.test(`${p.role} ${p.about}`) ? { young: true } : {})
    }));
    guests.people.push({ id, key: p.key });
    const spot = spotOf(open, at);
    addNews(open, `${getCity(spot.city).name} ${spot.name}에 ${withParticle(p.name, '이')} 나타났다는 소문이 돈다.`);
    came.people.push(p.name);
  }
  // A house stands empty without somebody to open the door
  for (const f of guests.factions) keepDoor(state, f);
  for (const k of party.skills || []) {
    if (!isNew('skills', k, guests.skills.map(x => x.name))) continue;
    guests.skills.push({ key: k.key, name: k.name, kind: k.kind, desc: k.desc, owner: k.owner, got: false });
    came.skills.push(k.name);
  }
  refresh(state);
  return came;
}

/** Somebody who opens the door, where nobody lives yet. */
function keepDoor(state, f) {
  const open = openOf(state);
  if (state.npcs.some(n => n.at === f.spot)) return;
  const { country } = getCity(f.spot.split(':')[0]);
  const names = (NAMES[country] || NAMES[getCountry(country).part]).filter(n => !state.npcs.some(x => x.name === n));
  addPerson(state, { name: pick(names, chance(open, `${f.spot}-door`)), role: `${f.name}의 문을 지키는 사람`, voice: '짧고 조심스러운 존댓말', goal: `${f.name}에 들일 사람인지 살핀다` }, spotOf(open, f.spot));
}

// ----- What the author sends into every game -----

const SIDE = { friend: { trust: 40, rep: 15 }, neutral: { trust: 25, rep: 0 }, foe: { trust: 10, rep: -35 } };

/** Days an event still waits for the player, or null when it waits for good. */
const daysLeft = (open, e) => (e.days ? Math.max(0, (open.cast.since[e.id] ?? 1) + e.days - clockOf(open.hours).day) : null);

/** What nobody came for ends without the player. */
function endSent(open, day, gauge) {
  for (const e of (open.cast?.events || []).filter(x => x.days && !open.cast.done.includes(x.id) && day >= (open.cast.since[x.id] ?? day) + x.days)) {
    if (open.event?.sent === e.id) continue;
    open.cast.done = [...open.cast.done, e.id].slice(-60);
    addNews(open, `‘${e.name}’ 일은 끝났다. ${e.city ? `${getCity(e.city).name} 사람들은` : '사람들은'} 아무도 오지 않았다고 말한다.`);
    gauge('stability', '세계 안정', -1);
  }
}

/**
 * Brings the running game up to date with what the author has sent. `cast` has been through checkCast.
 * Whoever the player has met, and whatever they have been to, stays even when the author takes it back.
 * Changes the given state. Returns { came, gone }: names.
 */
export function syncCast(state, cast, version) {
  const open = openOf(state);
  const told = { came: [], gone: [] };
  if (!open || open.finale || state.isEnding || open.cast?.v === version) return told;
  const had = { people: [], beasts: [], factions: [], events: [], beaten: [], done: [], since: {}, ...open.cast };
  const names = [state.playerName, ...PEOPLE.map(p => p.name)];
  const isFree = name => !names.includes(name) && !state.npcs.some(n => n.name === name) && !state.factions.some(f => f.name === name) && !houses(open).some(f => f.name === name);
  const news = [];

  // Factions first: people live in their houses
  const factions = had.factions.filter(f => {
    if (cast.factions.some(x => `w-${x.id}` === f.id)) return true;
    const known = open.seen.includes(f.spot) || open.spot === f.spot || state.npcs.some(n => n.at === f.spot && open.met.includes(n.id));
    if (known) return true;
    open.made = open.made.filter(s => s.id !== f.spot);
    state.factions = state.factions.filter(x => x.id !== f.id);
    state.npcs = state.npcs.filter(n => n.at !== f.spot || !n.made);
    told.gone.push(f.name);
    return false;
  });
  open.cast = { v: version, people: had.people, beasts: cast.beasts, factions, events: cast.events || [], beaten: had.beaten, done: had.done, since: had.since };
  for (const f of cast.factions) {
    const id = `w-${f.id}`;
    const old = factions.find(x => x.id === id);
    if (old) { Object.assign(old, { about: f.about, want: f.want, hate: f.hate, temper: f.temper, side: f.side }); const spot = open.made.find(s => s.id === old.spot); if (spot) spot.desc = f.about; continue; }
    if (!isFree(f.name)) continue;
    const { city } = homeFor(open, 100 + Math.abs(codeOf(f.id)) % 5000, f.city ? getCity(f.city) : null);
    const spot = { id: `${city}:${id}`, city, name: `${f.name} 본거지`, faction: id, danger: 1, made: true, guest: true, desc: f.about };
    factions.push({ id, name: f.name, kind: f.kind, about: f.about, want: f.want, hate: f.hate, temper: f.temper, side: f.side, spot: spot.id });
    open.made.push(spot);
    state.factions.push({ id, name: f.name, rep: SIDE[f.side].rep });
    told.came.push(f.name);
    news.push([`${getCity(city).name}에 ${withParticle(f.name, '이')} 문을 열었다.${f.side === 'foe' ? ' 사람들이 그 앞을 피해 다닌다.' : ''}`, false]);
  }

  // People
  const people = [];
  for (const id of had.people) {
    const npc = personOf(state, id);
    if (cast.people.some(p => `w-${p.id}` === id) || !npc) { if (npc) people.push(id); continue; }
    if (open.met.includes(id) || open.companions.includes(id)) { people.push(id); continue; }
    state.npcs = state.npcs.filter(n => n.id !== id);
    told.gone.push(npc.name);
  }
  for (const p of cast.people) {
    const id = `w-${p.id}`;
    const words = { role: p.role, faction: p.faction || '무소속', voice: p.voice || '말수가 적다', goal: p.goal || '자기 길을 간다', about: p.about, skill: p.skill, young: YOUNG.test(`${p.role} ${p.about}`) };
    const old = personOf(state, id);
    if (old) { // the name and the place stay as the player knows them
      Object.assign(old, words);
      if (old.at.includes(':w-') && !open.made.some(s => s.id === old.at)) old.at = homeFor(open, 100, getCity(old.at.split(':')[0])).id;
      continue;
    }
    if (!isFree(p.name)) continue;
    const house = p.faction && factions.find(f => p.faction.includes(f.name) || f.name.includes(p.faction));
    const at = house && (!p.city || spotOf(open, house.spot).city === p.city) ? house.spot : homeFor(open, 100 + Math.abs(codeOf(p.id)) % 5000, p.city ? getCity(p.city) : null).id;
    const read = inferStatFromText(`${p.skill} ${p.role}`);
    state.npcs.push(newPerson({ id, guest: true, cast: true, at, locationId: 'offstage', name: p.name, ...words, trust: SIDE[p.side].trust, ties: [], stats: statsFor(open, id, read.tag === 'custom' ? pick(STAT_KEYS, chance(open, `${id}-key`)) : read.stat) }));
    people.push(id);
    told.came.push(p.name);
    const spot = spotOf(open, at);
    news.push([`${getCity(spot.city).name} ${spot.name}에 ${withParticle(p.name, '이')} 나타났다는 소문이 돈다.`, false]);
  }
  open.cast.people = people;
  for (const f of factions) keepDoor(state, f);

  // Beasts
  told.gone.push(...had.beasts.filter(b => !cast.beasts.some(x => x.id === b.id)).map(b => b.name));
  for (const b of cast.beasts.filter(x => !had.beasts.some(h => h.id === x.id))) {
    told.came.push(b.name);
    news.push([b.city ? `${getCity(b.city).name}에 ${withParticle(b.name, '이')} 나타났다. ${b.level >= 4 ? '군대가 물러났다.' : '거리가 비었다.'}` : `여러 나라의 게이트에서 ${withParticle(b.name, '을')} 보았다는 사람이 늘고 있다.`, Boolean(b.city)]);
  }
  // Events. The days are counted from the hour the player hears of them
  const { day } = clockOf(open.hours);
  open.cast.since = Object.fromEntries(open.cast.events.map(e => [e.id, had.since[e.id] ?? day]));
  told.gone.push(...had.events.filter(e => !open.cast.events.some(x => x.id === e.id)).map(e => e.name));
  for (const e of open.cast.events.filter(x => !had.events.some(h => h.id === x.id))) {
    told.came.push(e.name);
    news.push([`${e.city ? `[${getCity(e.city).name}] ` : ''}${e.news || `‘${e.name}’ 소식이 들려온다.`}`, true]);
  }
  // The news holds twelve lines; the rest is found on the road
  for (const [text, big] of news.sort((a, b) => a[1] - b[1]).slice(-5)) addNews(open, text, big);
  if (!open.event) showNow(state);
  return told;
}

/** The scene as it is now, with what can be done in it, between two turns. */
function showNow(state) {
  refresh(state);
  if (openOf(state).piece === null) state.choices = structuredClone(openOf(state).scene.choices);
}

/** What is said on the streets: whom and what the author sent, as far as the player has not found it yet. */
function rumoursOf(state) {
  const open = openOf(state);
  const at = id => { const spot = spotOf(open, id); return { city: spot.city, text: `${getCity(spot.city).name} ${spot.name}` }; };
  const own = [
    ...(open.powers?.wars || []).map(w => ({ name: `${factionName(open, w.a)} 대 ${factionName(open, w.b)}`, what: '세력 전쟁', city: w.city, at: getCity(w.city).name })),
    ...state.npcs.filter(n => n.isAlive && n.away?.spot && open.met.includes(n.id)).map(n => ({ name: n.name, what: troubleOf(open, n) === 'missing' ? '실종 · 보았다는 사람이 있음' : '피난 중', city: at(n.away.spot).city, at: at(n.away.spot).text })),
    ...(open.wraiths || []).map(w => ({ name: w.name, what: '떠나지 못한 사람', city: w.city, at: getCity(w.city).name })),
    ...(open.wilds?.list || []).filter(b => b.lord || b.won).map(asBeast).map(b => ({ name: b.name, what: `${b.lord ? '도시의 주인' : '당신을 기억하는 놈'} ${'★'.repeat(b.level)}`, city: b.city, at: getCity(b.city).name }))
  ];
  const beast = argashStatus(open);
  if (beast && !beast.end) own.unshift({ name: beast.name, what: `백여덟 짐승 가운데 하나${beast.seen ? ' · 당신을 쫓는다' : ''}${beast.hurt ? ` · 끊은 사슬 ${beast.hurt}/3` : ''}`, city: beast.at, at: beast.city });
  own.unshift(...rivalStatus(open));
  const heir = heirNow(state);
  if (heir) own.unshift({ name: heir.art.name, what: `일인전승의 숨 · 시험 ${heir.step}/3 · ${heirDays(heir, clockOf(open.hours).day)}일 남음`, city: at(heir.spot).city, at: at(heir.spot).text });
  if (!open.cast) return own;
  return [
    ...own,
    ...(open.cast.events || []).filter(e => e.city && !open.cast.done.includes(e.id)).map(e => ({ name: e.name, what: `사건 ${'★'.repeat(e.level)}${daysLeft(open, e) === null ? '' : ` · ${daysLeft(open, e)}일 남음`}`, city: e.city, at: getCity(e.city).name })),
    ...open.cast.beasts.filter(b => b.city && !open.cast.beaten.includes(b.id)).map(b => ({ name: b.name, what: `괴수 ${'★'.repeat(b.level)}`, city: b.city, at: getCity(b.city).name })),
    ...open.cast.people.map(id => personOf(state, id)).filter(n => n?.isAlive && !open.met.includes(n.id)).map(n => ({ name: n.name, what: n.role, city: at(n.at).city, at: at(n.at).text })),
    ...open.cast.factions.filter(f => !open.seen.includes(f.spot)).map(f => ({ name: f.name, what: '세력', city: at(f.spot).city, at: at(f.spot).text }))
  ];
}

/** Puts a trial game above the ground in a city, so that the author can look at what was made. */
export function trialAt(state, cityId) {
  const open = openOf(state);
  Object.assign(open, { piece: null, event: null, quiet: 2, hours: 12 });
  open.spot = !cityId ? 'temple' : HAND_CITIES.has(cityId) ? spotsIn(open, cityId).find(s => !s.isNest && s.id !== 'tomb').id : `${cityId}:center`;
  state.gold = 500;
  showNow(state);
  state.log = [{ type: 'narrator', turn: state.turn, text: spotOf(open, open.spot).desc }];
}

/** A power from the vault becomes the player's: taught by the one it belongs to, or won by something done well. */
function learnFromVault(state, teacher, badge, texts) {
  const open = openOf(state);
  const list = open.guests?.skills.filter(k => !k.got) || [];
  // What belongs to somebody who is here is only learned from them
  const free = list.filter(k => !state.npcs.some(n => n.guest && n.isAlive && n.name === k.owner));
  const power = teacher ? list.find(k => k.owner === teacher.name) : free[0];
  if (!power) return;
  power.got = true;
  let n = 0;
  const number = open.guests.skills.indexOf(power);
  const base = makeAbility(12, () => chance(open, `vault-${number}-${n++}`), KIND_OF[power.kind] in SOUL_KINDS ? KIND_OF[power.kind] : null);
  const read = inferStatFromText(power.desc);
  state.skills.push({
    ...base, id: `vault-${number + 1}`, soul: true, level: 1, uses: 0, name: power.name, desc: power.desc, owner: teacher?.name || power.owner || state.playerName, kindName: power.kind, ...(read.tag === 'custom' ? {} : { stat: read.stat }),
    win: `${withParticle(power.name, '이')} 몸에서 깨어난다. ${power.desc} 막혀 있던 길이 열린다.`, lose: `${withParticle(power.name, '이')} 반쯤 모습을 갖추다 흩어진다. 아직 손에 익지 않았다.`
  });
  const mine = state.skills.at(-1);
  fitSkill(state, mine, KIND_OF[power.kind] ? null : 'inner');
  badge(`새 힘: ${power.name}`, 1);
  const isNew = openPower(state, mine.power);
  if (isNew) badge(isNew.label, 0);
  texts.push(`── 새 힘 ──\n\n${teacher ? `${withParticle(teacher.name, '이')} 당신을 한참 바라보다가 입을 연다. “이제 보여 줘도 되겠군요.”` : ['무기', '도구'].includes(power.kind) ? '일을 마치고 돌아서는데 발끝에 무언가 걸린다. 누가 두고 간 것이 아니다. 당신을 기다린 것이다.' : '일을 마치고 돌아서는 길, 손바닥의 문양이 천천히 뜨거워진다. 배운 적 없는 것을 몸이 먼저 기억해 낸다.'}\n\n✦ ${power.kind} ‘${power.name}’\n${power.desc}`);
}

/** The guests as the notebook shows them. */
export function guestList(state) {
  const open = openOf(state);
  if (!open?.guests) return null;
  const where = id => { const spot = spotOf(open, id); return `${getCity(spot.city).name} · ${spot.name}`; };
  return {
    people: open.guests.people.map(g => personOf(state, g.id)).filter(Boolean).map(n => ({ name: n.name, role: n.role, trust: n.trust, isAlive: n.isAlive, at: open.companions.includes(n.id) ? '함께 있음' : n.away ? (n.away.spot ? where(n.away.spot) : '알 수 없음') : where(n.at), ties: tiesHere(state, n).map(t => `${t.npc.name}(${t.label})`) })),
    factions: open.guests.factions.map(f => ({ name: f.name, at: where(f.spot), rep: state.factions.find(x => x.id === f.id)?.rep || 0 })),
    skills: open.guests.skills.map(({ name, kind, owner, got }) => ({ name, kind, got, owner: state.npcs.some(n => n.guest && n.isAlive && n.name === owner) ? owner : '' }))
  };
}

const GUEST_AFTER = {
  good: '{n:은} 자기 길로 돌아갔다. 가끔 모르는 번호로 전화가 온다. 받으면 {n}의 목소리다. 별일 없다는 말을 하려고 거는 것이다.',
  middle: '{n:은} 어디론가 떠났다. 어느 도시에서 보았다는 사람이 해마다 하나씩 나타난다.',
  bad: '{n}의 이름은 더 불리지 않는다. 당신만 그 이름을 기억한다.'
};

// ----- The way out of the tomb -----

const PIECES = ['opening', 'obstacle'];
const pieceEvent = (world, id) => {
  const room = world.story.rooms?.[id];
  if (room) return { type: 'piece', room: id, ...(room.guide ? { guide: room.guide } : {}), title: room.title, text: room.text, hint: room.hint, foe: room.foe ? withFoe(room.foe, '게이트 너머') : null, habit: room.habit || null, tries: 0, ways: room.ways.map(w => ({ ...w })) };
  const piece = world.story.pieces[id];
  return { type: 'piece', title: piece.title, text: piece.text, ...(world.story.rooms ? { hint: OPENING_HINT } : {}), foe: null, tries: 0, ways: piece.choices.map(({ path, stat, dc, text, win, lose }) => ({ path, stat, dc, text, win, lose })) };
};
function stepPiece(state, world, texts) {
  const { open } = state.story;
  open.piece += 1;
  const { rooms } = world.story;
  const id = (world.story.road || (rooms ? TOMB_ROAD : PIECES))[open.piece];
  if (id) {
    open.event = pieceEvent(world, id);
    texts.push(`── ${open.event.title} ──\n\n${open.event.text}`);
    return;
  }
  goUp(state, texts, rooms ? outsideFor(open.tomb?.door, isDeep(state), demonBeside(state)) : world.story.outside);
}
/** The chosen demon, as long as it is out. */
const demonBeside = state => { const { first } = state.story.adventure || {}; return first?.demon && state.story.souls?.servants?.some(s => s.awake && s.name === first.name) ? first.demon : null; };
const isDeep = state => state.story.adventure?.v >= 5;
function goUp(state, texts, outside) {
  const { open } = state.story;
  open.piece = null;
  open.spot = 'temple';
  if (open.tomb) { open.tomb.day = clockOf(open.hours).day; open.tomb.turn = state.turn; addNews(open, FIRST_NEWS, true); }
  if (isDeep(state)) letOut(open, clockOf(open.hours).day, spotOf(open, 'temple').city, spotOf(open, 'home').city);
  texts.push(`── 땅 위 ──\n\n${outside}`);
}
/** For those who have been through the rooms before: straight up to the daylight, with a soul worth as much as the first one. Returns a new state. */
export function skipTomb(state) {
  if (openOf(state)?.piece == null || !(state.story.adventure?.v >= 4)) return state;
  const next = structuredClone(state);
  const { open } = next.story;
  const texts = [];
  open.event = null;
  open.tomb = { door: 'known', ...(isDeep(next) ? { deep: 1 } : {}) };
  const got = isDeep(next) ? learnBreath(next) : [];
  if (isDeep(next)) askWords(open, clockOf(open.hours).day);
  goUp(next, texts, outsideFor('known', isDeep(next), demonBeside(next)));
  const drunk = takeFallen(next, { name: '지하의 넋', foe: { name: '지하의 넋', stats: {} }, size: 'grudge', worth: 220, part: 1, ask: false, human: false }, false);
  refresh(next);
  next.log.push({ type: 'narrator', turn: next.turn, text: texts.join('\n\n') });
  if (got.length + drunk.deltas.length) next.log.push({ type: 'system', deltas: [...got, ...drunk.deltas] });
  if (drunk.text) next.log.push({ type: 'narrator', turn: next.turn, text: drunk.text });
  showNow(next);
  return next;
}

// ----- The scene as it stands -----

const joinable = npc => PEOPLE.some(p => p.id === npc.id) || npc.made || npc.guest || npc.id.startsWith('p-');

function choicesNow(state) {
  const open = openOf(state);
  const spot = spotOf(open, open.spot);
  const list = [];
  const add = (text, act, more = {}) => list.push({ text, tag: 'open', act, roll: true, path: null, foe: null, duel: null, ...more });
  if (open.event) {
    open.event.ways.forEach((w, way) => add(w.text, { type: 'event' }, w.easy ? { roll: false, way, path: w.path, ...(w.note ? { note: w.note } : {}) }
      : { way, path: w.path, stat: w.stat, dc: w.dc, foe: open.event.foe?.id || null, duel: w.duel ? open.event.habit : null, ...(w.note ? { note: w.note } : {}) }));
    return list;
  }
  if (isShutIn(open)) {
    list.push(...strongChoices(state, spot));
    if (state.hp < state.maxHp * 0.6) add('벽에 기대어 눈을 붙인다.', { type: 'rest' }, { roll: false, note: '쉬기 · 8시간' });
    return list;
  }
  const words = who => ({ p: spot.name, n: who?.name });
  for (const clue of cluesHere(state).slice(0, 2)) {
    const npc = clue.who && personOf(state, clue.who);
    if (npc) add(fill(TRAIL[clue.index].talk, words(npc)), { type: 'talk', who: npc.id, press: true }, { path: 'human', stat: 'INF', dc: 13, foe: npc.id, note: '실마리' });
    else {
      add(fill(TRAIL[clue.index].search, words()), { type: 'search' }, { path: 'human', stat: 'SNS', dc: 11 + Math.min(3, spot.danger), note: '실마리' });
      if (spot.faction && spot.faction !== 'keeper') add(fill(BREAK_IN, words()), { type: 'search', force: true }, { path: 'demon', stat: 'PWR', dc: 12 + spot.danger, note: '실마리 · 쫓기게 된다' });
    }
  }
  list.push(...errandChoices(state, spot));
  const errand = errandNow(state);
  const errandTo = errand && !list.some(c => c.act.type === 'errand' && c.act.how !== 'keep') && (errand.box ? spotsIn(open, spot.city).find(s => s.faction === 'market') : errand.spot !== spot.id && spotOf(open, errand.spot).city === spot.city && spotOf(open, errand.spot));
  if (errandTo && errandTo.id !== spot.id) add(`${withParticle(errandTo.name, '으로')} 간다.`, { type: 'go', spot: errandTo.id }, { roll: false, note: `시장의 부탁${errand.box ? ' · 상자를 가져간다' : ''}` });
  const NOTES = { pay: j => `받을 돈 ${moneyText(j.pay)}`, sell: j => `받을 돈 ${moneyText(sellPay(j))} · 배신`, press: () => '두 집의 원한 · 세상이 안다' };
  const work = jobNow(state);
  list.push(...workChoices(state, spot).map(c => (NOTES[c.note] ? { ...c, note: NOTES[c.note](work) } : c)));
  list.push(...squeezeChoices(state, moneyPlace(open)), ...groupChoices(state));
  if (work && !work.has && work.spot !== spot.id && spotOf(open, work.spot).city === spot.city) add(`${withParticle(work.place, '으로')} 간다.`, { type: 'go', spot: work.spot }, { roll: false, note: '재벌의 일' });
  if (isBesieged(open.war, spot.city)) add('사이렌이 울리는 방어선으로 간다.', { type: 'front' }, { roll: false, note: `침략 · ${raceIn(open, spot.city).name}` });
  if (isRising(open.war, spot.city)) add('봉기한 사람들이 모인 광장으로 간다.', { type: 'front' }, { roll: false, note: `봉기 · ${raceIn(open, spot.city).name}에게서 되찾기` });
  for (const sent of sentIn(open, spot.city).filter(e => e.city).slice(0, 1)) add(`‘${sent.name}’, 그 현장으로 간다.`, { type: 'scene', event: sent.id }, { roll: false, note: `사건 · 위험 ${'★'.repeat(sent.level)}${daysLeft(open, sent) === null ? '' : ` · ${daysLeft(open, sent)}일 남음`}` });
  const worried = hereIn(state).find(n => troubleOf(open, n));
  if (worried) add(`${worried.name}의 곁에 앉아 이야기를 끝까지 듣는다.`, { type: 'talk', who: worried.id, comfort: true }, { path: 'human', stat: 'INF', dc: 11, foe: worried.id, note: '위태로운 사람' });
  list.push(...sectChoices(state, spot), ...musterChoices(state, spot), ...leagueChoices(state, spot), ...ruleChoices(state, spot));
  const sect = sectStatus(state).list.find(x => x.isKnown && x.isMet && !x.isOver && x.seat !== spot.id); // First somebody of theirs comes with an offer
  if (sect && sect.city === spot.city) add(`${withParticle(SECTS[sect.id].place, '으로')} 간다.`, { type: 'go', spot: sect.seat }, { roll: false, note: `숨은 세력 · ${sect.name}` });
  else if (sect && list.length < 3 && state.turn % 3 === 0) list.push({ ...tripChoice(state, sect.city, sect.seat), note: `${sect.name}의 근거지 · ${tripNote(tripTo(state, sect.city))}` });
  const sit = knowsCouncil(open) && open.clans.council.sit;
  if (sit && sit.c !== spot.city && list.length < 3 && state.turn % 3 === 0) list.push({ ...tripChoice(state, sit.c), note: `오룡회가 열린 찻집 · ${tripNote(tripTo(state, sit.c))}` });
  const hunt = huntOf(open);
  if (hunt && hunt.c !== spot.city && list.length < 3 && state.turn % 3 === 2) list.push({ ...tripChoice(state, hunt.c), note: `‘${hunt.name}’ 둘레의 다섯 가문 · ${tripNote(tripTo(state, hunt.c))}` });
  const other = rivalStatus(open).find(r => r.isLoose && r.at !== spot.city);
  if (other && list.length < 3 && state.turn % 4 === 3) list.push({ ...tripChoice(state, other.at), note: `${other.name} · ${other.what} · ${tripNote(tripTo(state, other.at))}` });
  const talk = rumorsOf(open).find(r => r.city !== spot.city);
  if (talk && list.length < 3 && state.turn % 3 === 1) list.push({ ...tripChoice(state, talk.city), note: `이상한 소문 · ${tripNote(tripTo(state, talk.city))}` });
  const heir = heirNow(state);
  if (heirHere(state)) add(`‘${heir.art.name}’의 숨소리를 따라간다.`, { type: 'heir' }, { roll: false, note: `일인전승 · 시험 ${heir.step + 1}/3` });
  else if (heir && heir.spot !== spot.id && heir.rest !== clockOf(open.hours).day) {
    const to = spotOf(open, heir.spot);
    if (to.city === spot.city) add(`숨소리가 들린다는 ${withParticle(to.name, '으로')} 간다.`, { type: 'go', spot: to.id }, { roll: false, note: '일인전승의 소문' });
    else if (list.length < 3 && state.turn % 2) list.push({ ...tripChoice(state, to.city, heir.spot), note: `일인전승의 소문 · ${tripNote(tripTo(state, to.city))}` });
  }
  const lost = state.npcs.find(n => n.isAlive && n.away?.spot && n.away.spot !== spot.id && troubleOf(open, n) === 'missing' && spotOf(open, n.away.spot).city === spot.city);
  if (lost) add(`${withParticle(lost.name, '을')} 보았다는 ${withParticle(spotOf(open, lost.away.spot).name, '으로')} 간다.`, { type: 'go', spot: lost.away.spot }, { roll: false, note: '사라진 사람' });
  const record = openRecord(open, spot.city);
  if (record) add(`‘${titleOf(record)}’, 그 기록이 가리키는 곳으로 간다.`, { type: 'record', tale: record.i }, { roll: false, note: '발견된 기록' });
  for (const beast of beastsIn(open, spot.city).slice(0, 1)) add(`${withParticle(beast.name, '이')} 나타난 곳으로 간다.`, { type: 'hunt', beast: beast.id }, { roll: false, note: beast.of ? '떠나지 못한 사람' : `${beast.lord ? '도시의 주인' : beast.won ? '당신을 기억하는 놈' : '괴수'} · 위험 ${'★'.repeat(beast.level)}` });
  list.push(...councilChoices(state, spot), ...clanChoices(state, spot), ...schoolChoices(state, spot), ...sealChoices(state, spot), ...strongChoices(state, spot), ...darkChoices(state, spot), ...argashChoices(open, spot.city), ...rivalChoices(open, spot.city));
  list.unshift(...wordChoices(state, spot));
  const den = list.length < 3 && state.turn % 3 === 0 && open.blood && DARK_IDS.find(id => DARK_HOUSES[id].city === spot.city && darkSeat(id) !== spot.id);
  if (den) add(`${withParticle(DARK_HOUSES[den].place, '으로')} 간다.`, { type: 'go', spot: darkSeat(den) }, { roll: false, note: DARK_HOUSES[den].name });
  const cold = open.cold?.hit && list.length < 3 && state.turn % 4 === 1 && spot.city !== DARK_HOUSES.cheonghan.city && !open.cold.met;
  if (cold) list.push({ ...tripChoice(state, DARK_HOUSES.cheonghan.city, darkSeat('cheonghan')), note: `청한곡 · 누가 돈을 냈는지 묻는다 · ${tripNote(tripTo(state, DARK_HOUSES.cheonghan.city))}` });
  const well = wellAway(open, spot.city);
  if (well && list.length < 3 && state.turn % 3 === 2) list.push({ ...tripChoice(state, well.c), note: `‘${well.name}’이 있다는 곳 · ${tripNote(tripTo(state, well.c))}` });
  const strong = list.length < 3 && state.turn % 3 === 1 && strongDoor(open, spot);
  if (strong && strongSeat(strong) !== spot.id) add(`${withParticle(STRONG_HOUSES[strong].place, '으로')} 간다.`, { type: 'go', spot: strongSeat(strong) }, { roll: false, note: STRONG_HOUSES[strong].name });
  const cracked = caseAway(open, spot.city);
  if (cracked && list.length < 3 && state.turn % 3 === 2) list.push({ ...tripChoice(state, cracked.c), note: `‘${cracked.name}’의 봉인이 갈라졌다는 곳 · ${tripNote(tripTo(state, cracked.c))}` });
  const porch = open.seals && list.length < 3 && state.turn % 3 === 0 && SEAL_IDS.find(id => SEAL_HOUSES[id].city === spot.city && !open.seals.met[id]);
  if (porch && sealSeat(porch) !== spot.id) add(`${withParticle(SEAL_HOUSES[porch].place, '으로')} 간다.`, { type: 'go', spot: sealSeat(porch) }, { roll: false, note: SEAL_HOUSES[porch].name });
  const away = keyAway(open, spot.city);
  if (away && list.length < 3 && state.turn % 3 === 1) list.push({ ...tripChoice(state, away.c), note: `‘${away.thing}’가 있다는 곳 · ${tripNote(tripTo(state, away.c))}` });
  const gate = open.schools && !open.schools.mine && list.length < 3 && state.turn % 4 === 0 && SCHOOL_IDS.find(id => SCHOOLS[id].city === spot.city && !open.schools.met[id]);
  if (gate && schoolSeat(gate) !== spot.id) add(`${withParticle(SCHOOLS[gate].place, '으로')} 간다.`, { type: 'go', spot: schoolSeat(gate) }, { roll: false, note: `구파일방 · ${SCHOOLS[gate].name}` });
  const feud = feudIn(open, spot.city);
  if (feud) add(`${withParticle(factionName(open, feud.a), '과')} ${withParticle(factionName(open, feud.b), '이')} 싸우는 거리로 간다.`, { type: 'front', feud: true }, { roll: false, note: '세력 전쟁' });
  const job = jobHere(open);
  if (job && open.jobs[job.id] === undefined) add(`‘${job.title}’, 도움이 필요하다는 말을 들어 본다.`, { type: 'take' }, { roll: false, note: `부탁 · 보수 ${job.reward}만 원` });
  else if (job) add(`‘${job.title}’ — ${withoutDa(job.steps[open.jobs[job.id]])}.`, { type: 'case', id: job.id }, { path: 'angel', stat: job.stat || ['SNS', 'AGI', 'INF'][open.jobs[job.id]], dc: 13, note: '부탁' });
  const people = hereIn(state).filter(n => n.id !== DAUGHTER);
  const friend = open.companions.length < MAX_COMPANIONS && people.find(n => !open.companions.includes(n.id) && n.trust >= TRUST.joins && !n.post && joinable(n) && !rivalOf(state, n));
  if (friend) add(`${friend.name}에게 함께 가자고 한다.`, { type: 'join', who: friend.id }, joinsGladly(state, friend) ? { roll: false, note: '동료' } : { path: 'human', stat: 'INF', dc: 11, foe: friend.id, note: '동료' });
  for (const idea of open.ideas) {
    if (list.length >= 5) break;
    const read = readAct(state, idea.text);
    // No ability is shown for what needs no die
    add(idea.text, null, { ...read, ...(read.roll ? {} : { stat: null, dc: null }), ...(idea.path ? { path: idea.path } : {}) });
  }
  const talker = people.find(n => !list.some(c => c.act.who === n.id) && !open.companions.includes(n.id));
  if (talker && list.length < 5) add(`${withParticle(talker.name, '과')} 이야기를 나눈다.`, { type: 'talk', who: talker.id }, { roll: false, note: '대화' });
  if (spot.gate && list.length < 6) add('금 가까이 다가가 건너오는 것과 마주한다.', { type: 'gate' }, { roll: false, note: '위험 · 돈과 영혼' });
  const { spot: goal } = leadOf(state);
  if (goal && goal !== open.spot && !list.some(c => c.note?.startsWith('실마리'))) {
    const to = spotOf(open, goal);
    if (to.city === spot.city) add(`${withParticle(to.name, '으로')} 간다.`, { type: 'go', spot: to.id }, { roll: false, note: '실마리가 있을 곳' });
    else list.push({ ...tripChoice(state, to.city, to.isNest || HAND_CITIES.has(to.city) ? to.id : null), note: `실마리가 있을 곳 · ${tripNote(tripTo(state, to.city))}` });
  }
  if (list.length < 4 && !list.some(c => c.act.type === 'search')) add(`${withParticle(spot.name, '을')} 천천히 살펴본다.`, { type: 'search' }, { path: 'human', stat: 'SNS', dc: 11 + Math.min(3, spot.danger), note: '둘러보기' });
  if (list.length < 5 && spot.id.endsWith(':center')) add('하루 품을 팔 일자리를 구한다.', { type: 'work' }, { roll: false, note: '돈벌이 · 6시간' });
  const train = trainChoice(state);
  if (!train.blocked && (train.note.startsWith('벽') ? list.length < 6 : spot.safe && list.length < 5 && !train.note.includes('지쳤다'))) list.push(train);
  const change = changeChoice(state);
  if (!change.blocked && list.length < 6) list.push(change);
  const magic = spot.gate ? gatherChoice(state, spot) : { blocked: true };
  const reading = spot.safe ? readChoice(state) : { blocked: true };
  for (const choice of [reading, magic]) if (!choice.blocked && list.length < 6) list.push(choice);
  if (spot.safe && state.hp < state.maxHp * 0.5) add('문을 잠그고 눈을 붙인다.', { type: 'rest' }, { roll: false, note: '쉬기 · 8시간' });
  if (open.settled && spot.safe) add('여기서 이야기를 맺는다.', { type: 'end' }, { roll: false, note: '결말' });
  return list;
}
const withoutDa = text => (text.endsWith('다') ? text : `${text}다`);
export const tripNote = trip => `${trip.by} ${trip.hours}시간 · ${trip.cost}만 원${trip.closed ? ' · 닫힌 나라' : ''}${{ held: ' · 점령당함', siege: ' · 공격받는 중' }[trip.war] || ''}`;

/** The act of leaving for a city, for the map and the suggestions. */
export function tripChoice(state, cityId, spotId = null) {
  const trip = tripTo(state, cityId);
  const city = getCity(cityId);
  const act = { type: 'travel', city: cityId, ...(spotId && spotId !== 'nest' ? { spot: spotId } : {}), ...(trip.short ? { sneak: true } : {}) };
  const where = spotId && spotId !== 'nest' && HAND_CITIES.has(cityId) ? `${city.name} ${spotOf(openOf(state), spotId).name}` : city.name;
  return trip.short
    ? { text: `돈이 모자라다. ${withParticle(where, '으로')} 가는 짐칸에 몰래 숨는다.`, tag: 'open', act, roll: true, path: 'watcher', stat: 'AGI', dc: 13, foe: null, duel: null }
    : { text: `${withParticle(trip.by, '을')} 타고 ${withParticle(where, '으로')} 간다.`, tag: 'open', act, roll: false, path: null, foe: null, duel: null, note: tripNote(trip) };
}
export function goChoice(state, spotId) {
  return { text: `${withParticle(spotOf(openOf(state), spotId).name, '으로')} 간다.`, tag: 'open', act: { type: 'go', spot: spotId }, roll: false, path: null, foe: null, duel: null };
}
/** The back room of the red market here with its `books` of magic and the `offers` the player can lay on the scale, or null. */
export function stallHere(state) {
  const open = openOf(state);
  if (!open || open.piece !== null || open.event || open.finale) return null;
  const spot = spotOf(open, open.spot);
  const stall = stallOf(state, spot);
  return stall && { ...stall, books: booksOnSale(state, spot) || [], offers: offersOf(state), errand: errandOffer(state, spot, spotsIn(open, spot.city)), hunt: huntStatus(state) };
}
/** What the houses want of the player here, for the book of houses: { offers, … } with what intrigueStatus tells. */
export function housesHere(state) {
  const open = openOf(state);
  const spot = spotOf(open, open.spot);
  return { ...intrigueStatus(state), offers: offersFrom(state, spot.city, spotsIn(open, spot.city)), money: ventureStatus(state, moneyPlace(open)), group: groupStatus(state) };
}
/** 'v-buy' and the like are for the player's own money. */
export function houseChoice(state, how, id) {
  const open = openOf(state);
  if (how.startsWith('g-')) return groupAct(state, how.slice(2), id);
  if (how.startsWith('v-')) return ventureAct(state, how.slice(2), id, moneyPlace(open));
  const spot = spotOf(open, open.spot);
  return houseAct(state, how, id, spotsIn(open, spot.city), spot.city);
}
/** What can be done in it, or null. 'spell' buys a book of magic. */
export function dealAt(state, how, id, give = []) {
  const spot = spotOf(openOf(state), openOf(state).spot);
  if (how === 'errand') { const offer = errandOffer(state, spot, spotsIn(openOf(state), spot.city)); return offer && takeErrand(offer); }
  if (how !== 'spell') return dealChoice(state, spot, how, id, give);
  const act = buyChoice(state, spot, id, give);
  return act.blocked ? null : act;
}
export const plainChoice = (text, type) => ({ text, tag: 'open', act: { type }, roll: false, path: null, foe: null, duel: null });

/** Puts everybody where they are at this hour and writes down the scene. */
export function refresh(state) {
  const open = openOf(state);
  const spot = spotOf(open, open.spot);
  if (!open.seen.includes(spot.id)) open.seen.push(spot.id);
  const resident = residentOf(open, spot);
  if (resident && !personOf(state, resident.id)) state.npcs.push(newPerson(resident));
  for (const npc of state.npcs) npc.locationId = whereIs(open, npc);
  const inTomb = open.piece !== null;
  const people = inTomb ? [] : hereIn(state);
  for (const { id } of people) if (!open.met.includes(id)) open.met.push(id);
  if (inTomb) for (const npc of state.npcs) if (npc.locationId === spot.id) npc.locationId = 'offstage';
  // Strangers met once on the road and never spoken to are forgotten
  if (state.npcs.length > 110) state.npcs = state.npcs.filter(n => !n.id.startsWith('p-') || open.mem[n.id] || open.companions.includes(n.id) || n.locationId === spot.id);
  const { day, phaseIndex } = clockOf(open.hours);
  state.locationId = spot.id;
  state.worldTime = { day, phaseIndex, ticks: open.hours };
  const city = getCity(spot.city);
  open.scene = {
    loc: spot.id, title: open.event?.title || spot.name, city: city.name, country: getCountry(city.country).name, text: open.event?.text || spot.desc,
    npcs: people.map(n => n.id), choices: choicesNow(state), goal: leadOf(state).text
  };
}

/** The scene for the rest of the game. */
export function openScene(world, { open }) {
  if (open.finale) return { ...world.story.finale, act: world.story.finale, actIndex: 9, isFinale: true, npcs: open.scene.npcs };
  const { scene } = open;
  return { ...scene, act: { title: `${scene.country} ${scene.city}`, goal: scene.goal, scenes: [] }, actIndex: open.piece === null ? 1 + open.clues.length + (open.found ? 1 : 0) : 0, isFinale: false };
}

/** Starts the open world in the tomb, right after the bottle. Changes the given state. */
export function beginOpen(state, world) {
  const { seed, truth } = world.story.plan;
  state.story.open = {
    v: 1, seed, truth, spot: 'tomb', hours: 0, piece: 0, clues: [], used: [], found_at: [], seen: [], met: [], companions: [], mem: {}, talked: {}, heat: 0, fame: 0,
    deeds: [], news: [], step: 0, jobs: {}, made: [], descs: {}, persons: 0, ideas: [], event: pieceEvent(world, world.story.road?.[0] || 'opening'), quiet: 6, base: null, band: null,
    found: false, settled: null, finale: false, log: [], scene: null
  };
  state.factions = FACTION_IDS.map(id => ({ id, name: FACTIONS[id].name, rep: 0 }));
  state.quests = [];
  beginPowers(state);
  refresh(state);
}

/** What the world looks like for the state it is in: this city's places, and everybody the player knows of. */
export function worldNow(world, state) {
  const open = openOf(state);
  if (!open) return world;
  const here = spotOf(open, open.spot);
  const spots = spotsIn(open, here.city);
  const price = { boom: 0.9, fallen: 1.6, closed: 1.4 }[situationOf(open, getCity(here.city).country).id] || 1;
  const locations = [here, ...spots.filter(s => s.id !== here.id)].map(s => ({ ...s, safeRest: Boolean(s.safe), shop: Boolean(s.shop), priceMultiplier: price, neighbors: spots.filter(x => x.id !== s.id).map(x => x.id) }));
  return { ...world, locations, npcs: open.event?.foe ? [...state.npcs, open.event.foe] : state.npcs };
}

/** What walking together adds to an act: { label, by } or null. */
export function helpFrom(state, stat) {
  const open = openOf(state);
  const carved = open && carvedHelp(state, open.companions, stat);
  if (carved) return carved;
  const friend = open?.companions.map(id => personOf(state, id)).find(n => n?.stats?.[stat] >= 14);
  return friend ? { label: `함께 있는 ${friend.name}`, by: 1 } : null;
}

// ----- For the screen -----

/** The balance of power for the notebook, in names. */
function powersNow(state) {
  const open = openOf(state);
  const name = id => factionName(open, id);
  return powerStatus(open).filter(f => name(f.id)).map(f => ({
    id: f.id, name: name(f.id), mind: f.gone ? null : mindOf(open, f.id, name), power: f.power, strength: f.strength, isGone: Boolean(f.gone), rep: state.factions.find(x => x.id === f.id)?.rep || 0,
    now: f.gone ? `${f.gone.day}일째 ${name(f.gone.by)}에게 무너짐` : [...f.wars.map(w => `${withParticle(name(w.foe), '과')} 전쟁 중(${getCity(w.city).name})`), ...f.tense.map(id => `${withParticle(name(id), '과')} 일촉즉발`), ...f.allies.map(id => `${withParticle(name(id), '과')} 동맹`)].join(' · ')
  }));
}

/** How those the player knows are doing, for the notebook: the worst off first. */
function livesNow(state) {
  const open = openOf(state);
  return state.npcs.filter(n => n.id !== DAUGHTER && open.met.includes(n.id)).map(n => ({ name: n.name, role: n.role, record: recordOf(open, n), ...lifeWords(open, n) })).filter(l => l.mood || l.now)
    .sort((a, b) => Number(b.isWorry) - Number(a.isWorry) || Number(Boolean(b.now)) - Number(Boolean(a.now))).slice(0, 14);
}

const withRule = (state, status) => ({ ...status, league: leagueWords(state), list: status.list.map(x => { const rule = ruleWords(openOf(state), x.id); return { ...x, ...(rule ? { ...rule, next: [marchWords(state, x.id), rule.next].filter(Boolean).join(' ') } : {}) }; }) });
export function openStatus(state) {
  const open = openOf(state);
  const spot = spotOf(open, open.spot);
  const city = getCity(spot.city);
  return {
    place: spot.name, city, country: getCountry(city.country).name, situation: situationOf(open, city.country), hour: clockOf(open.hours), gold: state.gold,
    heat: open.heat, clues: open.found_at.map(f => ({ ...f, text: truthOf(open).clues[f.index].text })), lead: leadOf(state), news: open.news, lives: livesNow(state), powers: powersNow(state),
    companions: open.companions.map(id => personOf(state, id)), jobs: [...jobsOf(state), ...(huntStatus(state).errand ? [huntStatus(state).errand] : []), ...(jobNow(state) ? [intrigueStatus(state).job] : []), ...(squeezeJob(state) ? [squeezeJob(state)] : []), ...groupJobs(state)], hunt: huntStatus(state), sects: { ...withRule(state, sectStatus(state)), clash: clashStatus(open) }, clans: clanStatus(state), schools: schoolStatus(state), seals: sealStatus(state), strong: strongStatus(state), dark: darkStatus(state), council: councilStatus(state, id => factionName(open, id)), mem: open.mem, base: open.base ? spotOf(open, open.base) : null, band: open.band, deeds: open.deeds,
    spots: spotsIn(open, spot.city).filter(s => s.id !== spot.id && (open.piece === null)), isOutside: open.piece === null, canLeave: open.piece === null && !open.event && !open.finale, rumours: rumoursOf(state), war: warStatus(open.war), warHere: warAt(open.war, city.id) ? { ...warAt(open.war, city.id), race: raceIn(open, city.id).name } : null, settled: Boolean(open.settled), allies: alliesOf(state).length,
    canBase: Boolean(spot.safe) && open.base !== spot.id && state.gold >= BASE_COST, canRest: Boolean(spot.safe) && !open.event && open.piece === null
  };
}

// ----- The end -----

export const openEndings = () => Object.fromEntries(Object.entries(OPEN_ENDINGS).flatMap(([key, e]) => [
  [key, { title: e.title, text: e.good, path: e.path }], [`${key}Bad`, { title: e.badTitle, text: e.bad, path: e.path }]]));
export const openEndingKey = (path, success) => `open${path[0].toUpperCase()}${path.slice(1)}${success ? '' : 'Bad'}`;

const FATE_ORDER = ['good', 'middle', 'bad'];
/** The whole ending: the last choice, what became of the secret, of everybody met, and of the earth. */
/** ‘막아선 사람’이라고, ‘문 앞의 아버지’라고 */
export const named = called => (called ? `‘${called.name}’${hasFinal(called.name) ? '이라고' : '라고'}` : '');

/** What became of the invasion, for the last page. */
function warAfter(open) {
  const war = warStatus(open.war);
  if (!war) return '';
  const saved = war.saved.slice(-3).map(id => getCity(id).name).join(', ');
  const last = { savior: `사람들은 당신을 ${named(war.called)} 부른다. 부를 때 웃는다.`, conqueror: `사람들은 당신을 ${named(war.called)} 부른다. 부를 때 주위를 살핀다.`, watcher: `사람들은 당신을 ${named(war.called)} 부른다. 부르고는 금방 잊는다.` }[war.called?.way] || '';
  return `\n\n침략은 아직 끝나지 않았다. 지도 위의 도시 ${war.held.length}곳에 다른 깃발이 걸려 있다. ${saved ? `그러나 ${saved}에는 걸리지 않았다. 당신이 거기 있었기 때문이다. ` : ''}${last}`.trimEnd();
}

export function openEpilogue(state, cityState, soulText) {
  const open = openOf(state);
  const key = state.story.ending;
  const endings = openEndings();
  const truth = truthOf(open);
  const met = PEOPLE.filter(p => open.met.includes(p.id));
  /** The written ending, unless their life went another way. */
  const endOf = (npc, written) => {
    const last = lastOf(open, npc, npc.trust >= TRUST.good);
    return !last ? written : last.instead ? fill(last.text, { n: npc.name }) : `${written} ${last.text}`;
  };
  const cast = met.map(({ id, name, after }) => {
    const npc = personOf(state, id);
    const to = !npc.isAlive || npc.trust <= TRUST.foe || troubleOf(open, npc) === 'missing' ? 'bad' : npc.trust >= TRUST.good ? 'good' : 'middle';
    const last = open.mem[id]?.at(-1);
    return { id, name, to, text: endOf(npc, after[FATE_ORDER.indexOf(to)]) + carvedEnd(state, id), record: recordOf(open, npc), cause: last ? { scene: last.split(': ')[0], choice: last.split(': ').slice(1).join(': ') } : null };
  });
  const others = state.npcs.filter(n => !n.guest && n.id !== DAUGHTER && !PEOPLE.some(p => p.id === n.id) && open.met.includes(n.id) && isEventful(open, n)).slice(0, 5);
  for (const npc of [...state.npcs.filter(n => n.guest && open.met.includes(n.id)), ...others]) {
    const to = !npc.isAlive || npc.trust <= TRUST.foe ? 'bad' : npc.trust >= TRUST.good ? 'good' : 'middle';
    const last = open.mem[npc.id]?.at(-1);
    cast.push({ id: npc.id, name: npc.name, guest: true, to, text: endOf(npc, fill(GUEST_AFTER[to], { n: npc.name })) + carvedEnd(state, npc.id), record: recordOf(open, npc), cause: last ? { scene: last.split(': ')[0], choice: last.split(': ').slice(1).join(': ') } : null });
  }
  if (isBoundFoe(state, 'boss')) cast.push({ id: 'boss', name: truth.boss.name, to: 'bad', bound: true, text: `${truth.boss.name}의 그림자는 경전 안에서 문을 연다. 이제는 당신이 열라고 한 문만 연다.`, cause: null });
  const place = cityState(state.story.stability);
  // Everybody not met counts as a fourth way things can be
  let index = TRUTHS.indexOf(truth) * 2 + (open.settled.ok ? 0 : 1);
  index = index * 8 + Object.keys(endings).indexOf(key);
  for (const { id } of PEOPLE) index = index * 4 + (cast.find(c => c.id === id) ? FATE_ORDER.indexOf(cast.find(c => c.id === id).to) : 3);
  index = index * 3 + FATE_ORDER.indexOf(place);
  return {
    chronicle: chronicleOf(open, { nameOf: id => factionName(open, id), met: open.met }),
    key, title: endings[key].title, text: endings[key].text, number: index + 1, cast, links: [], city: { id: 'earth', to: place, text: `${OPEN_CITY[place]}\n\n${truth.after[open.settled.ok ? 0 : 1]}${warAfter(open)}${powerAfter(open)}${sectAfter(open, ruleAfter)}${leagueAfter(open)}${houseAfter(open)}${ventureAfter(open)}${groupAfter(open)}` },
    souls: [soulText, open.band ? `‘${open.band.name}’의 이름은 이제 여러 나라 말로 불린다. 뜻은 모두 같다. 부르면 온다는 뜻이다.` : ''].filter(Boolean).join('\n\n')
  };
}

/** Everybody and every ending the open world can bring, for the collection. */
export const openBook = () => ({ endings: openEndings(), cast: PEOPLE.map(({ id, name, after }) => ({ id, name, fates: { good: after[0], middle: after[1], bad: after[2] } })), cities: [{ id: 'earth', name: '지구', city: OPEN_CITY }] });
export const truthIds = TRUTHS.map(t => t.id);
