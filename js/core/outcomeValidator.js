// Outcome Validator: the engine referees every AI-written turn before it is committed.
// The AI may propose integers inside these ranges. Anything else (out of range, strings,
// decimals, missing) is replaced by the engine's own value for the same roll.
import { STAT_DEFS } from '../worlds.js';
import { getNpcsAtLocation } from './characterBrain.js?v=2.0.0';
import { getWorldLocations } from './worldBrain.js?v=2.0.0';
import { clamp, ITEM_EFFECTS } from './gameBrain.js';
import { cutForetold, stripGameNotes, tidyProse } from './plainProse.js?v=1.2.0';
import { describeStoryTurn, judgeStoryTurn, sceneToWrite } from './storyArc.js?v=1.135.0';
import { isOpen } from './openWorld.js?v=1.118.0';
import { placeToTell } from './openDirective.js?v=1.120.0';
import { buildDynamicChoices, generateOfflineOutcome } from './turnPipeline.js?v=2.137.0';

export const AI_OUTCOME_LIMITS = {
  hpDelta: [-20, 10],
  mpDelta: [-15, 10],
  xpGain: [15, 60],
  goldDelta: [0, 50],
  divergenceDelta: [3, 20]
};
export const AI_TRUST_LIMITS = [-10, 15];
export const AI_CHOICE_DC_LIMITS = [10, 18];

const DEFAULT_CHOICE_DC = 13;
const MAX_CHOICES = 4;
const MAX_ITEM_NAME = 30;
const EMPTY_ITEM_NAMES = new Set(['없음', '빈 문자열', 'none', 'null', '-']);

const inRange = (value, [min, max]) => Number.isInteger(value) && value >= min && value <= max;
const cleanText = value => (typeof value === 'string' ? value.trim() : '');

function validateTrust(proposed, fallback, localNpcs) {
  const allowed = new Set(localNpcs.map(n => n.id));
  const isList = Array.isArray(proposed);
  const result = [];
  for (const change of isList ? proposed : fallback) {
    if (!change || !allowed.has(change.id)) continue;
    const delta = isList ? change.delta : clamp(change.delta, ...AI_TRUST_LIMITS);
    if (!inRange(delta, AI_TRUST_LIMITS)) continue;
    allowed.delete(change.id); // One change per NPC per turn
    result.push({ id: change.id, delta });
  }
  return result;
}

function validateItem(proposed, roll) {
  const name = cleanText(proposed);
  if (!name || name.length > MAX_ITEM_NAME || /[\r\n]/.test(name)) return '';
  if (EMPTY_ITEM_NAMES.has(name.toLowerCase())) return '';
  // Consumables have real value, so a failed roll cannot hand them out
  const isSuccess = roll?.outcome === 'success' || roll?.outcome === 'crit_success';
  if (Object.hasOwn(ITEM_EFFECTS, name) && !isSuccess) return '';
  return name;
}

function validateChoices(proposed) {
  if (!Array.isArray(proposed)) return [];
  const choices = [];
  for (const choice of proposed) {
    const text = cleanText(choice?.text);
    if (!text) continue;
    const def = STAT_DEFS.find(s => s.key === choice.stat);
    const dc = inRange(choice.dc, AI_CHOICE_DC_LIMITS) ? choice.dc : DEFAULT_CHOICE_DC;
    // Rebuild from known fields only, so skillBonus, mpCost or ending tags cannot be injected
    choices.push(def
      ? { text, hint: `${def.name}(${def.key}) DC ${dc}`, stat: def.key, dc }
      : { text, hint: '' });
    if (choices.length === MAX_CHOICES) break;
  }
  return choices;
}

const TOLD_SCENE = [150, 4000];
const TOLD_CHOICE = [6, 100];
const within = (text, [min, max]) => text.length >= min && text.length <= max;

/** The AI's wording of the coming scene. Whatever is missing or leaves out a person of the scene is told in the author's words. */
function validateTold(world, state, actionText, choiceMeta, roll, raw) {
  const verdict = world.story?.plan ? judgeStoryTurn(world, state, actionText, choiceMeta, roll) : null;
  const coming = verdict && sceneToWrite(world, state, verdict);
  if (!coming) return null;
  const text = tidyProse(stripGameNotes(cleanText(raw.nextScene)));
  const people = world.npcs.filter(npc => coming.scene.text.includes(npc.name));
  const scene = coming.isNew && within(text, TOLD_SCENE) && people.every(npc => text.includes(npc.name)) ? text : '';
  const choices = {};
  for (const { path } of coming.choices) {
    const words = cleanText(raw.nextChoices?.[path]).replace(/\s+/g, ' ');
    if (within(words, TOLD_CHOICE) && !/DC|D20|주사위/i.test(words) && !Object.values(choices).includes(words)) choices[path] = words;
  }
  return { scene, choices, skeleton: coming.isNew ? coming.scene.text : '', soFar: `${verdict.scene.text} ${state.story.told?.scene || ''} ${actionText} ${describeStoryTurn(verdict, actionText)}` };
}

const PATH_IDS = new Set(['angel', 'demon', 'human', 'watcher']);
const NAME = /^[가-힣A-Za-z· ]{2,14}$/;
const oneLine = value => cleanText(value).replace(/\s+/g, ' ');

/** What the AI may add to the open world: how a new place looks, one new person, and things to try. Nothing with a number. */
function validateOpenAdditions(world, state, actionText, choiceMeta, roll, raw) {
  const verdict = judgeStoryTurn(world, state, actionText, choiceMeta, roll);
  if (verdict.kind !== 'open') return { place: '', people: [], ideas: [] };
  const place = tidyProse(stripGameNotes(oneLine(raw.place)));
  const isBusy = Boolean(verdict.fx.event || (state.story.open.event && !verdict.fx.eventEnd));
  const taken = new Set([...world.npcs, ...state.npcs].map(n => n.name));
  const people = (isBusy || !Array.isArray(raw.people) ? [] : raw.people).slice(0, 1).map(p => ({ name: oneLine(p?.name), role: oneLine(p?.role), voice: oneLine(p?.voice), goal: oneLine(p?.goal) }))
    .filter(p => NAME.test(p.name) && !taken.has(p.name) && !/수정|대성/.test(p.name) && within(p.role, [2, 40]) && within(p.voice, [2, 60]) && within(p.goal, [2, 80]) && raw.narrative.includes(p.name));
  const ideas = [];
  for (const idea of isBusy || !Array.isArray(raw.ideas) ? [] : raw.ideas.slice(0, 5)) {
    const text = oneLine(idea?.text);
    if (within(text, TOLD_CHOICE) && !/DC|D20|주사위|결말/i.test(text) && !ideas.some(i => i.text === text)) ideas.push({ text, path: PATH_IDS.has(idea.path) ? idea.path : null });
    if (ideas.length === 3) break;
  }
  return { place: placeToTell(state, verdict) && within(place, [15, 300]) ? place : '', people, ideas };
}

/** Returns an outcome safe to commit, or null when the AI gave no usable narrative. */
export function validateAIOutcome(world, state, actionText, choiceMeta, roll, raw) {
  const text = cleanText(raw?.narrative);
  const narrative = world.story ? stripGameNotes(text) : text;
  if (!narrative) return null;

  const engine = generateOfflineOutcome(world, state, actionText, choiceMeta, roll);
  const outcome = { narrative };
  for (const [field, limits] of Object.entries(AI_OUTCOME_LIMITS)) {
    outcome[field] = inRange(raw[field], limits) ? raw[field] : clamp(engine[field], ...limits);
  }
  // What a contest costs follows from the two abilities, not from the AI
  // In an authored story nothing does, or a success would hurt and a finishing move would cost its price twice
  if (roll?.contest || world.story) outcome.hpDelta = engine.hpDelta;
  // A skill always costs what its button shows
  if (choiceMeta?.mpCost) outcome.mpDelta = -choiceMeta.mpCost;

  if (isOpen(state)) {
    // There the engine alone moves numbers, people and time
    return { ...engine, narrative: tidyProse(narrative).replace(/주인공(?=(?:은|이|을|의|에게|과|도)[^가-힣])/g, '당신').replace(/([가-힣]) [a-z]{2,4} (?=[가-힣])/g, '$1 '), newItem: validateItem(raw.newItem, roll), told: validateOpenAdditions(world, state, actionText, choiceMeta, roll, raw) };
  }
  const localNpcs = getNpcsAtLocation(state.npcs || [], state.locationId).filter(n => n.isAlive);
  outcome.npcTrustDelta = validateTrust(raw.npcTrustDelta, engine.npcTrustDelta, localNpcs);
  outcome.newItem = validateItem(raw.newItem, roll);
  outcome.omen = cleanText(raw.omen);
  // An authored story reaches its ending through its own final scene
  outcome.isEnding = raw.isEnding === true && !world.story;
  outcome.endingTitle = outcome.isEnding ? cleanText(raw.endingTitle) : '';

  const told = validateTold(world, state, actionText, choiceMeta, roll, raw);
  if (world.story?.plan) outcome.narrative = tidyProse(narrative);
  if (told?.skeleton) outcome.narrative = cutForetold(outcome.narrative, told.skeleton, told.soFar);
  if (told) outcome.told = { scene: told.scene, choices: told.choices };
  outcome.choices = outcome.isEnding ? [] : validateChoices(raw.choices);
  if (!outcome.isEnding && !outcome.choices.length) {
    outcome.choices = engine.choices.length
      ? engine.choices
      : buildDynamicChoices(world, state, getWorldLocations(world));
  }
  return outcome;
}
