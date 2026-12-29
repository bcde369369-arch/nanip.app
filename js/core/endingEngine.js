// Ending Engine: tells a scenario's writer what the endings will look like, by calculation only.
// Everything here is deterministic, and it plays by the rules of the real turn engine.
import { answerSoul, drawSoul, soulStatus } from './soulEngine.js?v=1.9.0';
import { getSkillBonus } from './skillBrain.js?v=1.4.0';
import { pullReels, reelStatus } from './fateReels.js?v=1.8.0';
import { openPrices, payFor } from './closeCall.js?v=1.126.0';
import { bestStance, duelHabit, playExchange, startDuel } from './duel.js?v=1.126.0';
import { autoMeeting, bindingStatus } from './soulBinding.js?v=1.49.0';
import { addFortune, rollAction } from './contest.js?v=1.128.0';
import { CITY_STATES, FATES, allEndings, applyStoryTurn, cityState, createStoryState, extraEndingKey, fitsLastMoment, getScene, getStoryEpilogue, judgeStoryTurn, supportingCast } from './storyArc.js?v=1.135.0';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome } from './turnPipeline.js?v=2.137.0';

const GOOD_PATHS = ['angel', 'human']; // First one present in the scene is suggested
const BAD_PATHS = ['demon', 'watcher'];
const MAX_TURNS = 400;

const sceneList = scenario => scenario.acts.flatMap((act, a) => act.scenes.map((scene, s) => ({ scene, a, s })));

/**
 * Suggests whose life each unlinked choice could change. Links the writer already made are kept.
 * Returns [{ a, s, c, npc, to, reason }], where a/s/c are act, scene and choice positions.
 */
export function suggestFates(scenario, world) {
  const cast = supportingCast(world);
  const routes = {};
  const count = (npc, to) => routes[`${npc}:${to}`] || 0;
  const add = (npc, to) => { routes[`${npc}:${to}`] = count(npc, to) + 1; };
  const scenes = sceneList(scenario);
  for (const { scene } of scenes) for (const { fate } of scene.choices) if (fate) add(fate.npc, fate.to);

  const suggestions = [];
  for (const { scene, a, s } of scenes) {
    const present = cast.filter(npc => scene.npcs.includes(npc.id));
    const untouched = scene.choices.every(choice => !choice.fate);
    for (const [to, paths] of [['good', GOOD_PATHS], ['bad', BAD_PATHS]]) {
      const path = paths.find(p => scene.choices.some(choice => choice.path === p && !choice.fate));
      if (!path || scene.choices.some(choice => choice.fate?.to === to)) continue;
      const c = scene.choices.findIndex(choice => choice.path === path);
      const words = `${scene.choices[c].text} ${scene.choices[c].win}`;
      // In a scene the writer has linked already, only fill what nobody can reach otherwise
      const candidates = present.filter(npc => untouched || !count(npc.id, to));
      const named = candidates.filter(npc => words.includes(npc.name));
      const [npc] = (named.length ? named : candidates).sort((x, y) => count(x.id, to) - count(y.id, to));
      if (!npc) continue;
      const reason = named.length ? '선택지 글에 이름이 나옵니다' : !count(npc.id, to) ? '이 앞날로 가는 선택지가 아직 없습니다' : '이 장면에 나옵니다';
      suggestions.push({ a, s, c, npc: npc.id, to, reason });
      add(npc.id, to);
    }
  }
  return suggestions;
}

// ----- Which combinations can be reached -----

// Enough for an exact answer up to about 14 scenes. Longer stories get a lower bound, so the wait stays short
const positionLimit = world => Math.max(5000, Math.min(25000, Math.floor(360000 / sceneList(world.story).length)));

const byRoll = success => ({ outcome: success ? 'success' : 'fail' });
const COUNTED = ['angel', 'demon', 'watcher']; // Awakening on the human path costs nothing, so its count cannot matter
const FULL = 3; // Choices that awaken a path. More change nothing

/**
 * Walks every mix of choices the buttons offer, with successes only or with failures as well.
 *
 * What a choice does to the gauges never depends on anyone's fate. So each gauge position carries the
 * set of all fate combinations that can arrive there. The set is one big integer with a bit per combination,
 * and a combination is a base-3 number with one digit per character (0 good, 1 middle, 2 bad, as in FATES).
 */
function walkStory(world, { maxPositions, failures }) {
  const cast = supportingCast(world).map(npc => npc.id);
  const digit = cast.map((_, k) => 3 ** k);
  const size = 3 ** cast.length;
  const scenes = sceneList(world.story).map((place, i) => {
    const scene = getScene(world, { scene: i });
    // A world with only this scene, which is quicker to look up
    return { ...place, choices: scene.choices, stage: { ...world, story: { ...world.story, acts: [{ ...scene.act, scenes: [scene] }] } } };
  });
  let exact = true;

  // For each character, the combinations in which that character's digit is 0
  const zeroDigit = digit.map(p => {
    let bits = '';
    for (let i = size - 1; i >= 0; i--) bits += Math.floor(i / p) % 3 === 0 ? '1' : '0';
    return BigInt(`0b${bits}`);
  });
  const withFate = (npc, to) => zeroDigit[cast.indexOf(npc)] << BigInt(FATES.indexOf(to) * digit[cast.indexOf(npc)]);
  const setFate = (set, { npc, to }) => {
    const k = cast.indexOf(npc);
    const p = BigInt(digit[k]);
    const others = (set | (set >> p) | (set >> (2n * p))) & zeroDigit[k];
    return others << (BigInt(FATES.indexOf(to)) * p);
  };
  const keyOf = story => COUNTED.reduce((n, path) => n * (FULL + 1) + Math.min(FULL, story.paths[path]), 0) * 1e6 + story.bond * 1e3 + story.stability;
  const merge = (layer, story, set) => {
    const old = layer.get(keyOf(story));
    if (old) old.set |= set;
    else layer.set(keyOf(story), { story, set });
  };
  /**
   * Drops what the same position with more stability already offers: lower stability is always one look around away.
   * Bond has no such rule, because some endings only come with a low bond.
   */
  const prune = layer => {
    for (const keys of groupBy(layer.keys(), key => Math.floor(key / 1e3)).values()) {
      let better = 0n;
      for (const key of keys.sort((x, y) => y - x)) {
        const position = layer.get(key);
        position.set &= ~better;
        if (position.set) better |= position.set;
        else layer.delete(key);
      }
    }
    if (layer.size <= maxPositions) return layer;
    exact = false;
    const kept = [...layer];
    return new Map(Array.from({ length: maxPositions }, (_, i) => kept[Math.floor(i * kept.length / maxPositions)]));
  };
  const step = (stage, story, choice, success) => {
    const state = { story: { ...story, scene: 0, tries: 0, paths: { ...story.paths }, awakened: [...story.awakened], fates: {} }, stats: {}, npcs: [] };
    applyStoryTurn(state, stage, judgeStoryTurn(stage, state, choice.text, choice, byRoll(success)));
    return state.story;
  };

  const nobody = 1n << BigInt(digit.reduce((sum, p) => sum + p, 0)); // Everyone in the middle
  let layer = new Map();
  merge(layer, createStoryState(), nobody);
  const layers = [layer];
  for (const { stage, choices } of scenes) {
    const next = new Map();
    const move = (from, failed) => {
      for (const { story, set } of from.values()) for (const choice of choices) {
        merge(next, step(stage, story, choice, true), choice.fate ? setFate(set, choice.fate) : set);
        if (failed) merge(failed, step(stage, story, choice, false), set);
      }
    };
    if (failures) {
      const retry = new Map();
      move(layer, retry);
      move(prune(retry), next); // The second failure moves on as well
    } else {
      move(layer, null);
    }
    layer = prune(next);
    layers.push(layer);
  }
  return { cast, digit, zeroDigit, withFate, setFate, keyOf, step, scenes, layers, exact };
}

/** Calls found(endingKey, city, set, { position, choice, success, looks }) for every way the story can end. */
function eachFinish(world, { layers, scenes, withFate }, found) {
  const extras = world.story.extraEndings || [];
  const everyone = (1n << BigInt(3 ** supportingCast(world).length)) - 1n;
  const asked = extras.map(({ when }) => Object.entries(when.fates).reduce((set, [npc, to]) => set & withFate(npc, to), everyone));
  const plain = { ...world, story: { ...world.story, extraEndings: [] } };
  // One stability from every stretch in which the city and all conditions stay the same
  const levels = [...new Set([100, 49, 24, Math.max(0, world.story.trueEnding.stability - 1), ...extras.flatMap(({ when }) => [when.maxStability ?? 100, (when.minStability || 101) - 1])])];
  for (const position of layers.at(-1).values()) {
    const { story, set } = position;
    for (const choice of world.story.finale.choices) for (const success of [true, false]) for (const level of levels) {
      const stability = Math.min(level, story.stability);
      const at = { story: { ...story, scene: scenes.length, stability } };
      const verdict = judgeStoryTurn(plain, at, choice.text, choice, byRoll(success));
      if (verdict.kind !== 'final') continue;
      const how = { position, choice, success, looks: story.stability - stability };
      const city = cityState(stability);
      let rest = set;
      extras.forEach((extra, i) => {
        if (!fitsLastMoment(extra, at.story, choice.path, success)) return;
        if (rest & asked[i]) found(extraEndingKey(extra), city, rest & asked[i], how);
        rest &= ~asked[i];
      });
      if (rest) found(verdict.endingKey, city, rest, how);
    }
  }
}

/** Too many different states (very long scenarios) are thinned out, and then `exact` is false. */
export function findReachable(world, { maxPositions = positionLimit(world) } = {}) {
  const walk = walkStory(world, { maxPositions, failures: true });
  const { cast, digit, zeroDigit, exact } = walk;
  const found = new Map(); // ending|city -> fate combinations
  eachFinish(world, walk, (ending, city, set) => found.set(`${ending}|${city}`, (found.get(`${ending}|${city}`) || 0n) | set));
  let combinations = 0;
  const fates = new Set();
  for (const set of found.values()) {
    combinations += set.toString(2).replaceAll('0', '').length;
    cast.forEach((id, k) => FATES.forEach((to, d) => {
      if ((set >> BigInt(d * digit[k])) & zeroDigit[k]) fates.add(`${id}:${to}`);
    }));
  }
  const parts = [...found.keys()].map(key => key.split('|'));
  return { combinations, exact, endings: [...new Set(parts.map(x => x[0]))], fates: [...fates], cities: [...new Set(parts.map(x => x[1]))] };
}

/**
 * One way to an ending in which every scene choice works: { steps: [{ a, s, c }], last: { path, success }, looks }.
 * `looks` is how often to look around first, to bring the world's stability down. Null when no such way is found.
 */
export function findRoute(world, endingKey) {
  const walk = walkStory(world, { maxPositions: positionLimit(world), failures: false });
  let best = null;
  eachFinish(world, walk, (ending, city, set, how) => {
    if (ending === endingKey && (!best || how.looks < best.looks)) best = { ...how, set };
  });
  if (!best) return null;

  // Any one of the combinations will do. Follow it back scene by scene, over the easiest choices
  let wanted = best.set & -best.set;
  let target = best.position;
  const steps = [];
  for (let i = walk.scenes.length - 1; i >= 0; i--) {
    const { a, s, stage, choices } = walk.scenes[i];
    const byEase = choices.map((choice, c) => ({ choice, c })).sort((x, y) => x.choice.dc - y.choice.dc);
    let from = null;
    for (const { choice, c } of byEase) {
      for (const position of walk.layers[i].values()) {
        if (walk.keyOf(walk.step(stage, position.story, choice, true)) !== walk.keyOf(target.story)) continue;
        const before = position.set & (choice.fate ? sourcesOf(walk, wanted, choice.fate) : wanted);
        if (!before) continue;
        from = { position, set: before & -before };
        steps.unshift({ a, s, c });
        break;
      }
      if (from) break;
    }
    target = from.position;
    wanted = from.set;
  }
  return { steps, last: { path: best.choice.path, success: best.success }, looks: best.looks };
}

/** The combinations that become `wanted` once this fate is set: any earlier fate of that character. */
function sourcesOf({ cast, digit, withFate }, wanted, { npc, to }) {
  if (!(wanted & withFate(npc, to))) return 0n;
  const p = BigInt(digit[cast.indexOf(npc)]);
  const base = wanted >> (BigInt(FATES.indexOf(to)) * p);
  return base | (base << p) | (base << (2n * p));
}

function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

// ----- How often each ending comes up -----

/** Small seeded generator, so the same scenario always gives the same report. */
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const playCount = world => (sceneList(world.story).length > 24 ? 500 : 1000);

/**
 * Plays whole games with the real turn engine. Each player leans to one path (or none) and never rests.
 * onProgress(done) is called now and then.
 */
export function simulatePlays(world, runs, onProgress = () => {}, seed = 20261225) {
  let rng;
  const pick = list => list[Math.floor(rng() * list.length)];
  const plain = { ...world, scenario: undefined }; // Copying the scenario every turn would only cost time
  const classes = world.origins.flatMap(origin => origin.classes);
  const leanings = ['angel', 'demon', 'human', 'watcher', null];
  const endings = Object.fromEntries(Object.keys(allEndings(world)).map(key => [key, 0]));
  const fates = {};
  const cities = Object.fromEntries(CITY_STATES.map(to => [to, 0]));
  const links = (world.story.links || []).map(() => 0);
  let linked = 0;
  const seen = new Set();
  let died = 0;
  let turns = 0;

  for (let run = 0; run < runs; run++) {
    rng = seededRandom(seed + run * 7919); // Its own dice per game, so two scenarios can be compared game by game
    const cls = classes[run % classes.length];
    const leaning = leanings[Math.floor(run / classes.length) % leanings.length];
    let state = createCampaignState(plain, '', cls, { ...cls.stats });
    if (state.story.souls && state.story.souls.v !== 2) state.story.souls.seed = Math.floor(rng() * 2 ** 31);
    for (let t = 0; t < MAX_TURNS && !state.isEnding; t++) {
      while (soulStatus(state)) state = answerSoul(drawSoul(state), soulStatus(state).mayRefuse && rng() < 0.3 ? pick(['absorb', 'release']) : 'bind');
      while (bindingStatus(state)) state = autoMeeting(state, rng);
      const offered = state.choices.filter(choice => choice.path);
      const powers = state.story.souls && !getScene(plain, state.story).isFinale ? state.skills.filter(sk => sk.mpCost <= state.mp) : [];
      const power = powers.length && rng() < 0.25 ? pick(powers) : null;
      const choice = power ? { ...power, text: power.name, skillId: power.id, skillBonus: getSkillBonus(power) } : (rng() < 0.6 && offered.find(c => c.path === leaning)) || pick(offered);
      const { actIndex } = getScene(plain, state.story);
      if (reelStatus(state, actIndex)?.ready) state = pullReels(state, actIndex, rng);
      let roll = null;
      if (duelHabit(plain, state, choice)) {
        state = startDuel(plain, state, choice.text, choice);
        while (!roll) ({ state, roll } = playExchange(plain, state, bestStance(plain, state), rng));
      } else roll = rollAction(plain, state, choice.text, choice, rng);
      roll = addFortune(plain, state, choice, roll, rng);
      const prices = openPrices(plain, state, choice, roll);
      if (prices.length && rng() < 0.5) roll = payFor(roll, pick(prices)); // Half of the players would rather step back
      const outcome = generateOfflineOutcome(plain, state, choice.text, choice, roll);
      state = executeTurnCommit(state, plain, { turnId: `sim-${t}`, actionText: choice.text, roll, outcome, choiceMeta: choice }).state;
      state.log = [];
      state.memories = [];
      turns += 1;
    }
    const epilogue = getStoryEpilogue(plain, state);
    if (epilogue) {
      endings[epilogue.key] += 1;
      cities[epilogue.city.to] += 1;
      for (const { id, to } of epilogue.cast) fates[`${id}:${to}`] = (fates[`${id}:${to}`] || 0) + 1;
      for (const { index } of epilogue.links) links[index] += 1;
      if (epilogue.links.length) linked += 1;
      seen.add(epilogue.number);
    } else {
      died += 1;
    }
    if (run % 50 === 49) onProgress(run + 1);
  }
  return { runs, finished: runs - died, died, averageTurns: turns / runs, endings, fates, cities, links, linked, distinct: seen.size };
}

// ----- Advice -----

/** Things worth fixing: [{ at, message }]. `at` is the same place name the editor uses. */
export function adviseScenario(world, reachable, plays) {
  const advice = [];
  const scenes = sceneList(world.story);
  const all = allEndings(world);
  const name = key => `‘${all[key].title}’`;
  for (const extra of world.story.extraEndings || []) {
    const key = extraEndingKey(extra);
    if (reachable.endings.includes(key)) {
      if (plays.endings[key] < plays.runs * 0.01) advice.push({ at: 'extras', message: `${name(key)} 결말은 100명 중 1명도 보기 어렵습니다. 숨은 결말로 둘 것이 아니면 조건을 줄여 보세요.` });
    } else if (reachable.exact) advice.push({ at: 'extras', message: `${name(key)} 결말은 아무도 볼 수 없습니다. 조건이 함께 이루어질 수 없거나, 위에 있는 추가 결말이 먼저 나옵니다.` });
  }
  for (const key of Object.keys(world.story.endings)) {
    if (reachable.exact && !reachable.endings.includes(key)) advice.push({ at: 'endings', message: `${name(key)} 결말은 아무도 볼 수 없습니다.` });
    else if (plays.endings[key] < plays.runs * 0.01) advice.push({ at: 'endings', message: `${name(key)} 결말은 100명 중 1명도 보기 어렵습니다.${key === 'wayHome' ? ' ‘확률 맞춤’에서 고칠 방법을 찾을 수 있습니다.' : ''}` });
    else if (plays.endings[key] > plays.runs * 0.4) advice.push({ at: 'finale', message: `${name(key)} 결말에 너무 몰립니다. 마지막 막의 난이도를 조절해 보세요.` });
  }
  if (plays.died > plays.runs * 0.3) advice.push({ at: 'intro', message: '끝까지 가지 못하고 쓰러지는 사람이 많습니다. 전투를 줄이거나 난이도를 낮춰 보세요.' });
  for (const npc of supportingCast(world)) {
    for (const [to, label] of [['good', '좋은 쪽'], ['middle', '바뀌지 않는'], ['bad', '나쁜 쪽']]) {
      if (reachable.fates.includes(`${npc.id}:${to}`)) continue;
      const linked = scenes.some(({ scene }) => scene.choices.some(c => c.fate?.npc === npc.id && c.fate.to === to));
      if (!reachable.exact && (to === 'middle' || linked)) continue; // Not found is not proof here
      const home = scenes.find(({ scene }) => scene.npcs.includes(npc.id) && scene.choices.some(c => !c.fate));
      advice.push({
        at: home && to !== 'middle' ? `scene:${home.a}:${home.s}` : 'fates',
        message: `${npc.name}의 ${label} 뒷이야기는 아무도 볼 수 없습니다.${to === 'middle' ? '' : ' 선택지를 하나 연결해 주세요.'}`
      });
    }
  }
  (world.story.links || []).forEach((link, i) => {
    if (!plays.links[i]) advice.push({ at: 'links', message: `이어지는 뒷이야기 ${i + 1}은 ${plays.runs}판 동안 한 번도 나오지 않았습니다.` });
  });
  const labels = { good: '세계 안정이 50 이상', middle: '세계 안정이 25~49', bad: '세계 안정이 25 미만' };
  for (const to of CITY_STATES) {
    if (reachable.exact && !reachable.cities.includes(to)) advice.push({ at: 'fates', message: `${labels[to]}일 때의 세상 뒷이야기는 아무도 볼 수 없습니다.` });
  }
  for (const { scene, a, s } of scenes) {
    if (supportingCast(world).some(npc => scene.npcs.includes(npc.id)) && scene.choices.every(c => !c.fate)) {
      advice.push({ at: `scene:${a}:${s}`, message: '조연이 나오지만 누구의 앞날도 바꾸지 않는 장면입니다.' });
    }
  }
  return advice;
}

/** Highest number of combinations the texts allow. */
export const possibleCombinations = world =>
  Object.keys(allEndings(world)).length * FATES.length ** supportingCast(world).length * CITY_STATES.length;
