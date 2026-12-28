// The shelf of the writing engine: for a plain turn a scene written beforehand is taken down instead of asking an AI.
// The rules decide whether the turn is plain, which scene fits best, that none is told twice, and that the AI gets its turn again soon.
// What happens in the turn stays the engine's: the scene only stands in for the bare sentence that tells it.
// open.shelf = { seen: [ids], run: how many in a row, turn: the last one }. Pure: no DOM, no storage, no network.
import { SHELF } from './shelfScenes.js?v=1.0.0';
import { clockOf, spotOf, tripTo } from './openWorld.js?v=1.0.0';
import { judgeStoryTurn } from './storyArc.js?v=1.0.0';
import { isChildHere, peopleAt } from './openDirective.js?v=1.0.0';
import { awakeServants } from './soulBinding.js?v=1.0.0';
import { getCity } from './earthAtlas.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { dueThread, keepThreads } from './sceneThreads.js?v=1.0.0';
import { WAYS, amountOf } from './tellingWays.js?v=1.0.0';
import { tellWays } from './writingEngine.js?v=1.0.0';

export const SHELF_AMOUNTS = ['안 씀', '보통', '많이'];
/** How many may come one after another before an AI has to tell a scene again. */
export const IN_A_ROW = [0, 2, 4];
const PLAIN = new Set(['travel', 'rest', 'go', 'work', 'wait']);
const FIRST = 3; // Scenes above the ground that are always told anew: the beginning belongs to the player

/** Whether a plain turn has nothing in it that only an AI can tell. Returns the reason why not, or ''. */
export function whyNot(world, state, verdict, roll) {
  const { open } = state.story;
  const { act, fx } = verdict;
  if (!PLAIN.has(act?.type) || roll) return 'act';
  if (open.piece !== null || open.finale || open.event || fx.event || fx.eventStay || fx.finale || verdict.reveal || verdict.skill) return 'event';
  if (open.tale || (open.fight && state.turn - open.fight.turn <= 1) || dueThread({ ...open, spot: fx.spot || open.spot }, state.turn)) return 'story';
  if ((open.told || []).length < FIRST) return 'first';
  if (isChildHere(state)) return 'child';
  // Meeting one of the story's own people for the first time is worth its own scene, and nobody sits in silence beside them.
  // Somebody of the town is everywhere: they can be spoken to on the next turn
  const isKnown = n => (world.npcs.some(w => w.id === n.id) || n.guest || n.id.startsWith('w-')) && !open.companions.includes(n.id);
  if (peopleAt(world, state, verdict).some(n => isKnown(n) && (act.type === 'wait' || (fx.spot && !open.mem[n.id])))) return 'people';
  // So is the house of a faction
  if (fx.made) return 'house'; // A place the player has made up is only in their mind yet
  const to = spotOf(open, fx.spot || open.spot);
  if (to.isNest || (to.faction && !open.seen.includes(to.id))) return 'house';
  return '';
}

/** What is true of this turn, for choosing. */
function factsOf(state, act) {
  const { open } = state.story;
  const spot = spotOf(open, open.spot);
  const phase = clockOf(open.hours).phaseIndex;
  const friend = open.companions.map(id => state.npcs.find(n => n.id === id)).find(n => n && n.isAlive !== false);
  const servant = awakeServants(state)[0];
  const to = act.spot ? spotOf(open, act.spot) : null;
  const trip = act.type === 'travel' ? tripTo(state, act.city) : null;
  return {
    by: trip?.by, at: open.base === spot.id ? 'base' : !spot.safe ? 'rough' : spot.id.endsWith(':inn') ? 'inn' : 'safe',
    night: [0, 3].includes(phase), hurt: state.hp < state.maxHp * 0.5,
    abroad: Boolean(trip) && getCity(act.city).country !== getCity(spot.city).country,
    back: Boolean(to && open.seen.includes(to.id)), alone: !friend && !servant, friend, servant,
    words: { c: trip ? getCity(act.city).name : getCity(spot.city).name, s: to?.name || act.name || spot.name }
  };
}

const LISTS = new Set(['by', 'at']);
export const fits = (scene, facts) => Object.entries(scene.when).every(([key, want]) => (LISTS.has(key) ? want.includes(facts[key]) : Boolean(facts[key]) === want));

/** Every scene that could be told of this turn, the best first. */
export function shelfFor(state, act) {
  const { open } = state.story;
  const facts = factsOf(state, act);
  const seen = new Set(open.shelf?.seen || []);
  const lately = new Set((open.told || []).slice(-6));
  // The more a scene asks for, the more it is of this very turn; and what was tasted lately comes later
  const weigh = s => Object.keys(s.when).length - s.ways.filter(w => lately.has(w)).length * 1.5 + seeded(open.seed, state.turn * 31 + SHELF.indexOf(s)) * 1.5;
  return SHELF.filter(s => s.act === act.type && !seen.has(s.id) && fits(s, facts)).map(s => [weigh(s), s]).sort((a, b) => b[0] - a[0])
    .map(([, s]) => ({ ...s, text: fill(s.text, { ...facts.words, n: s.when.friend ? facts.friend.name : facts.servant?.name || '' }) }));
}

/** The bare sentences of the rules with the scene in their midst, so that no fact is lost. */
export function setIn(tell, text, act, { isBack = false } = {}) {
  if (act.type === 'travel') {
    const cut = tell.search(/\d+시간 뒤, /);
    return cut < 0 ? null : `${tell.slice(0, cut).trim()}\n\n${text}\n\n${tell.slice(cut)}`;
  }
  if (act.type === 'go') {
    const [first, ...rest] = tell.split('\n\n');
    return [first, text, ...(isBack ? [] : rest)].join('\n\n');
  }
  return text;
}

/**
 * The scene for this turn, or null when an AI should tell it. Only for what was chosen from the buttons and the map:
 * words the player wrote deserve their own answer. mix: what the author wants, see tellingWays.js.
 * { id, name, narrative, ways, keep }: keep holds fields for `open`.
 */
export function takeFromShelf(world, state, actionText, meta, roll, { mix = null } = {}) {
  const { open } = state.story || {};
  const most = IN_A_ROW[amountOf(mix, 'shelf')];
  if (!open || !most) return null;
  const shelf = open.shelf || { seen: [], run: 0, turn: -1 };
  const run = shelf.turn === state.turn - 1 ? shelf.run : 0;
  if (run >= most) return null;
  const verdict = judgeStoryTurn(world, state, actionText, meta, roll);
  if (verdict?.kind !== 'open' || whyNot(world, state, verdict, roll)) return null;
  const [scene] = shelfFor(state, verdict.act);
  const narrative = scene && setIn(verdict.tell, scene.text, verdict.act, { isBack: open.seen.includes(verdict.fx.spot) });
  if (!narrative) return null;
  const ways = scene.ways.map(id => WAYS.find(w => w.id === id));
  return { id: scene.id, name: scene.name, narrative, ways, keep: { shelf: { seen: [...shelf.seen, scene.id], run: run + 1, turn: state.turn }, told: tellWays(open.told, ways), threads: keepThreads(open, state.turn) } };
}

/** How many plain and other scenes came from where: { shelf, ai }. */
export const countShelf = (log, from) => ({ shelf: 0, ai: 0, ...log, [from]: (log?.[from] || 0) + 1 });
