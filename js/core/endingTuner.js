// Ending Tuner: finds the smallest change of difficulties and needed gauges that brings an ending to the wanted share of games.
import { SCENARIO_LIMITS, SCENARIO_PATHS, applyScenario } from './scenario.js?v=1.10.0';
import { ENDING_PATHS, allEndings } from './storyArc.js?v=1.135.0';
import { simulatePlays } from './endingEngine.js?v=1.135.0';

const TRIAL = 3; // How far a group is moved to see whether it matters
const STRONGEST = 8;
const MAX_GROUPS = 2; // Fewer kinds of change are easier for the writer to follow
const GAUGE_STEP = 2; // One step of a needed bond or stability, against 1 for a difficulty

/**
 * What can be moved. Each group lists { place, from, min, max, step, set(scenario, value) }:
 * the last choice, the scene choices of one path, or a gauge the ending asks for.
 */
function groupsFor(scenario, key) {
  const [min, max] = SCENARIO_LIMITS.dc;
  const difficulty = (place, read) => ({ place, from: read(scenario).dc, min, max, step: 1, set: (s, value) => { read(s).dc = value; } });
  const gauge = (place, read, name) => ({ place: { ...place, gauge: name }, from: read(scenario)[name], min: 0, max: 100, step: GAUGE_STEP, set: (s, value) => { read(s)[name] = value; } });

  const e = scenario.extraEndings.findIndex(x => `extra-${x.no}` === key);
  const path = e < 0 ? ENDING_PATHS[key] : scenario.extraEndings[e].when.path;
  const groups = scenario.finale.choices.flatMap((choice, c) => (!path || choice.path === path ? [[difficulty({ c }, s => s.finale.choices[c])]] : []));
  for (const scenePath of SCENARIO_PATHS) {
    groups.push(scenario.acts.flatMap((act, a) => act.scenes.flatMap((scene, s) => scene.choices.flatMap((choice, c) =>
      (choice.path === scenePath ? [difficulty({ a, s, c }, x => x.acts[a].scenes[s].choices[c])] : [])))));
  }
  if (key === 'wayHome' || key === 'twoOfUs') {
    groups.push(['bond', 'stability'].map(name => gauge({}, s => s.trueEnding, name)));
  }
  for (const name of ['minBond', 'minStability', 'maxBond', 'maxStability']) {
    if (e >= 0 && scenario.extraEndings[e].when[name] !== null) groups.push([gauge({ e }, s => s.extraEndings[e].when, name)]);
  }
  return groups.filter(group => group.length);
}

function applyMoves(scenario, moves) {
  const next = structuredClone(scenario);
  const changes = [];
  for (const { group, by } of moves) for (const { place, from, min, max, step, set } of group) {
    const to = Math.min(max, Math.max(min, from + by * step));
    if (to === from) continue;
    set(next, to);
    changes.push({ ...place, from, to });
  }
  return { scenario: next, changes };
}

/**
 * target is a share of all games, such as 0.04.
 * Returns { before, after, reached, changes, scenario }. before and after are measured with fresh dice, not those of
 * the search. A change is { a, s, c } for a scene choice, { c } for a last choice, or has `gauge` for a needed value.
 */
export function tuneEnding(scenario, world, key, target, { runs = 600, onProgress = () => {} } = {}) {
  if (!(key in allEndings(applyScenario(world, scenario)))) throw new Error('없는 결말입니다.');
  const groups = groupsFor(scenario, key);
  const mostSteps = 1 + groups.length + MAX_GROUPS * Math.ceil(Math.log2(STRONGEST + 1)) + 2;
  let done = 0;
  const share = (candidate, seed) => {
    const count = simulatePlays(applyScenario(world, candidate), runs, undefined, seed).endings[key] / runs;
    onProgress(Math.min(++done, mostSteps), mostSteps);
    return count;
  };
  // The dice allow no finer answer than this
  const closeEnough = Math.max(0.015, target / 4);

  const inScenes = ({ group }) => 'a' in group[0].place;

  const ease = x => (inScenes(x) ? 1 : 5);
  const now = share(scenario);
  const wanted = Math.sign(target - now);
  // The last choice and the needed gauges leave the game before them untouched, so only scene changes are noisy
  const noise = 2 * Math.sqrt((now * (1 - now) + 1 / runs) / runs);
  const useful = groups.map(group => {
    const gain = (share(applyMoves(scenario, [{ group, by: -TRIAL }]).scenario) - now) * wanted;
    return { group, direction: gain >= 0 ? -1 : 1, gain: Math.abs(gain) };
  }).filter(x => x.gain > (inScenes(x) ? noise : 1 / runs))
    // Changing one or two places is worth more to the writer than changing many scenes
    .sort((x, y) => y.gain * ease(y) - x.gain * ease(x));

  const plan = [];
  let best = { distance: Math.abs(target - now), moves: [] };
  for (const { group, direction } of useful.slice(0, MAX_GROUPS)) {
    if (best.distance <= closeEnough) break; // Within what the dice can tell apart, so leave the other places alone
    let low = 1;
    let high = STRONGEST;
    while (low <= high) {
      const strength = Math.floor((low + high) / 2);
      const moves = [...plan, { group, by: direction * strength }];
      const result = share(applyMoves(scenario, moves).scenario);
      if (Math.abs(target - result) < best.distance) best = { distance: Math.abs(target - result), moves };
      if ((target - result) * wanted > 0) low = strength + 1;
      else high = strength - 1;
    }
    plan.splice(0, plan.length, ...best.moves);
  }

  const result = applyMoves(scenario, best.moves);
  const FRESH = 777000000;
  const before = share(scenario, FRESH);
  const after = result.changes.length ? share(result.scenario, FRESH) : before;
  onProgress(mostSteps, mostSteps);
  return { before, after, reached: Math.abs(after - target) <= closeEnough, ...result };
}
