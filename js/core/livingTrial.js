// Living Trial: lets a world of its own live for some days by the very rules of the game, to look at what the living engines do.
import { WORLDS } from '../worlds.js?v=5.19.0';
import { adventureWorld, newOpenGame } from './adventure.js?v=1.133.0';
import { comfort, troubleOf } from './livingPeople.js?v=1.9.0';
import { PEOPLE } from './earthStory.js?v=1.7.0';
import { dayAlone, trialAt } from './openWorld.js?v=1.127.0';
import { drink } from './soulBinding.js?v=1.49.0';
import { getStoryEpilogue } from './storyArc.js?v=1.145.0';
import { createCampaignState, settleGift } from './turnPipeline.js?v=2.147.0';

export const TRIAL = { number: 1, days: 30, stability: 50, help: false };

/** The same number always makes the same world. */
const diceOf = number => { let a = number; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Whoever the player would go to: somebody troubled who can still be found. */
const inNeed = (open, npc) => { const trouble = troubleOf(open, npc); return trouble && (trouble !== 'missing' || open.lives.people[npc.id].seenAt); };

/** A world of its own, a moment after the first night, with nobody playing. */
export function newWorld({ number }) {
  const dice = diceOf(number);
  const world = newOpenGame(WORLDS[0], dice);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', dice), world);
  trialAt(state, null);
  return { state, world, dice };
}

/**
 * `help`: the player goes to one troubled person a day and always gets through to them.
 * Everybody of the story counts as known. Returns { days: [{ day, moods, powers }], people, state, world }.
 */
export function runTrial(options = {}) {
  const { number, days, stability, help } = { ...TRIAL, ...options };
  const { state, world } = newWorld({ number });
  const { open } = state.story;
  state.story.stability = stability;
  open.met = [...new Set([...open.met, ...PEOPLE.map(p => p.id)])];
  const people = state.npcs.filter(n => PEOPLE.some(p => p.id === n.id)).map(({ id, name, role, faction }) => ({ id, name, role, faction }));
  const seen = [];
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    seen.push({
      day,
      moods: Object.fromEntries(people.filter(p => open.lives.people[p.id]).map(({ id }) => { const { fear, hope, grudge } = open.lives.people[id]; return [id, { fear, hope, grudge, isHere: state.npcs.find(n => n.id === id).isAlive && open.lives.people[id].is !== 'missing' }]; })),
      powers: Object.fromEntries(Object.entries(open.powers.f).map(([id, f]) => [id, f.gone ? 0 : f.power])),
      houses: Object.fromEntries(Object.entries(open.chaebol?.f || {}).map(([id, f]) => [id, f.gone ? 0 : Math.round(f.cash)]))
    });
    if (help) { const npc = state.npcs.find(n => inNeed(open, n)); if (npc) comfort(open, npc, day); }
  }
  return { days: seen, people, state, world };
}

const countKinds = log => log.reduce((sum, { kind }) => ({ ...sum, [kind]: (sum[kind] || 0) + 1 }), {});
/** How often each thing happened: { lives: { grown: 3, … }, powers: { war: 1, … } }. */
export const countsOf = ({ state }) => ({ lives: countKinds(state.story.open.lives.log), powers: countKinds(state.story.open.powers.log), houses: countKinds(state.story.open.chaebol?.log || []) });

/** The same over several worlds, for one world alone may be a strange one. */
export function averageOf(options = {}, worlds = 10) {
  const all = Array.from({ length: worlds }, (_, i) => countsOf(runTrial({ ...options, number: i + 1 })));
  const mean = part => Object.fromEntries([...new Set(all.flatMap(c => Object.keys(c[part])))].map(kind => [kind, all.reduce((sum, c) => sum + (c[part][kind] || 0), 0) / worlds]));
  return { lives: mean('lives'), powers: mean('powers'), houses: mean('houses') };
}

/** How the story would end today: what getStoryEpilogue tells, with the ending each person was first written. */
export function endingOf({ state, world }) {
  const ended = structuredClone(state);
  Object.assign(ended.story, { ending: 'openHuman' });
  ended.story.open.settled = { path: 'human', ok: true };
  const epilogue = getStoryEpilogue(adventureWorld(world, ended), ended);
  return { ...epilogue, cast: epilogue.cast.map(c => { const after = PEOPLE.find(p => p.id === c.id)?.after; return { ...c, written: after ? after[['good', 'middle', 'bad'].indexOf(c.to)] : '' }; }) };
}
