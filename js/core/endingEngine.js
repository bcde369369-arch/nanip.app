// Ending Engine: tells a scenario's writer what the endings will look like, by calculation only.
// Everything here is deterministic, and it plays by the rules of the real turn engine.
import { rollD20Check } from './gameBrain.js';
import { CITY_STATES, FATES, allEndings, applyStoryTurn, cityState, createStoryState, extraEndingKey, fitsLastMoment, getScene, getStoryEpilogue, judgeStoryTurn, supportingCast } from './storyArc.js?v=1.3.0';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome } from './turnPipeline.js?v=2.3.0';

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
 * Walks every mix of choices, successes and failures the buttons offer.
 *
 * What a choice does to the gauges never depends on anyone's fate. So each gauge position carries the
 * set of all fate combinations that can arrive there. The set is one big integer with a bit per combination,
 * and a combination is a base-3 number with one digit per character (0 good, 1 middle, 2 bad, as in FATES).
 */
export function findReachable(world, { maxPositions = positionLimit(world) } = {}) {
  const cast = supportingCast(world).map(npc => npc.id);
  const digit = cast.map((_, k) => 3 ** k);
  const size = 3 ** cast.length;
  const sceneCount = sceneList(world.story).length;
  const extras = world.story.extraEndings || [];
  // Usually a higher bond offers everything a lower one does, unless an ending asks for a low bond
  const bondMayBeTooHigh = extras.some(e => e.when.maxBond !== null);
  let exact = true;

  // For each character, the combinations in which that character's digit is 0
  const zeroDigit = digit.map(p => {
    let bits = '';
    for (let i = size - 1; i >= 0; i--) bits += Math.floor(i / p) % 3 === 0 ? '1' : '0';
    return BigInt(`0b${bits}`);
  });
  const setFate = (set, { npc, to }) => {
    const k = cast.indexOf(npc);
    const p = BigInt(digit[k]);
    const others = (set | (set >> p) | (set >> (2n * p))) & zeroDigit[k];
    return others << (BigInt(FATES.indexOf(to)) * p);
  };
  const merge = (layer, story, set) => {
    const counts = COUNTED.reduce((n, path) => n * (FULL + 1) + Math.min(FULL, story.paths[path]), 0);
    const key = counts * 1e6 + story.bond * 1e3 + story.stability;
    const old = layer.get(key);
    if (old) old.set |= set;
    else layer.set(key, { story, set });
  };
  /** Drops what a position with better gauges already offers. Lower stability is always one look around away. */
  const prune = layer => {
    const byStability = [k => Math.floor(k / 1e3), k => k % 1e3];
    const byBond = [k => Math.floor(k / 1e6) * 1e3 + (k % 1e3), k => Math.floor(k / 1e3) % 1e3];
    for (const [group, order] of bondMayBeTooHigh ? [byStability] : [byStability, byBond]) {
      const lines = groupBy(layer.keys(), group);
      for (const keys of lines.values()) {
        let better = 0n;
        for (const key of keys.sort((x, y) => order(y) - order(x))) {
          const position = layer.get(key);
          position.set &= ~better;
          if (position.set) better |= position.set;
          else layer.delete(key);
        }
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
  for (let i = 0; i < sceneCount; i++) {
    const scene = getScene(world, { scene: i });
    const { choices } = scene;
    const stage = { ...world, story: { ...world.story, acts: [{ ...scene.act, scenes: [scene] }] } }; // Only this scene, which is quicker to look up
    let next = new Map();
    let retry = new Map();
    const walk = (from, failed) => {
      for (const { story, set } of from.values()) for (const choice of choices) {
        merge(next, step(stage, story, choice, true), choice.fate ? setFate(set, choice.fate) : set);
        merge(failed, step(stage, story, choice, false), set);
      }
    };
    walk(layer, retry);
    retry = prune(retry);
    walk(retry, next); // The second failure moves on as well
    layer = prune(next);
  }

  const found = new Map(); // ending|city -> fate combinations
  const add = (ending, city, set) => {
    if (set) found.set(`${ending}|${city}`, (found.get(`${ending}|${city}`) || 0n) | set);
  };
  const asked = extras.map(({ when }) => Object.entries(when.fates).reduce((set, [npc, to]) => {
    const k = cast.indexOf(npc);
    return set & (zeroDigit[k] << BigInt(FATES.indexOf(to) * digit[k]));
  }, (1n << BigInt(size)) - 1n));
  const plain = { ...world, story: { ...world.story, extraEndings: [] } };
  // One stability from every stretch in which the city and all conditions stay the same
  const levels = [...new Set([100, 49, 39, 24, ...extras.flatMap(({ when }) => [when.maxStability ?? 100, (when.minStability || 101) - 1])])];
  for (const { story, set } of layer.values()) {
    for (const choice of world.story.finale.choices) for (const success of [true, false]) {
      for (const lower of levels) {
        const at = { story: { ...story, scene: sceneCount, stability: Math.min(lower, story.stability) } };
        const verdict = judgeStoryTurn(plain, at, choice.text, choice, byRoll(success));
        if (verdict.kind !== 'final') continue;
        const city = cityState(at.story.stability);
        let rest = set;
        extras.forEach((extra, i) => {
          if (!fitsLastMoment(extra, at.story, choice.path, success)) return;
          add(extraEndingKey(extra), city, rest & asked[i]);
          rest &= ~asked[i];
        });
        add(verdict.endingKey, city, rest);
      }
    }
  }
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
export function simulatePlays(world, runs, onProgress = () => {}) {
  const rng = seededRandom(20261225);
  const pick = list => list[Math.floor(rng() * list.length)];
  const plain = { ...world, scenario: undefined }; // Copying the scenario every turn would only cost time
  const classes = world.origins.flatMap(origin => origin.classes);
  const leanings = ['angel', 'demon', 'human', 'watcher', null];
  const endings = Object.fromEntries(Object.keys(allEndings(world)).map(key => [key, 0]));
  const fates = {};
  const cities = Object.fromEntries(CITY_STATES.map(to => [to, 0]));
  const seen = new Set();
  let died = 0;
  let turns = 0;

  for (let run = 0; run < runs; run++) {
    const cls = classes[run % classes.length];
    const leaning = leanings[Math.floor(run / classes.length) % leanings.length];
    let state = createCampaignState(plain, '', cls, { ...cls.stats });
    for (let t = 0; t < MAX_TURNS && !state.isEnding; t++) {
      const offered = state.choices.filter(choice => choice.path);
      const choice = (rng() < 0.6 && offered.find(c => c.path === leaning)) || pick(offered);
      const roll = rollD20Check(state.stats, choice.stat, choice.dc, rng);
      const outcome = generateOfflineOutcome(plain, state, choice.text, choice, roll);
      state = executeTurnCommit(state, plain, { turnId: `sim-${t}`, actionText: choice.text, roll, outcome, choiceMeta: choice }).state;
      state.log = [];
      turns += 1;
    }
    const epilogue = getStoryEpilogue(plain, state);
    if (epilogue) {
      endings[epilogue.key] += 1;
      cities[epilogue.city.to] += 1;
      for (const { id, to } of epilogue.cast) fates[`${id}:${to}`] = (fates[`${id}:${to}`] || 0) + 1;
      seen.add(epilogue.number);
    } else {
      died += 1;
    }
    if (run % 50 === 49) onProgress(run + 1);
  }
  return { runs, finished: runs - died, died, averageTurns: turns / runs, endings, fates, cities, distinct: seen.size };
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
    else if (plays.endings[key] < plays.runs * 0.01) advice.push({ at: 'endings', message: `${name(key)} 결말은 100명 중 1명도 보기 어렵습니다.${key === 'wayHome' ? ' 인간 선택지를 늘리거나 난이도를 낮추면 더 자주 나옵니다.' : ''}` });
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
  const labels = { good: '세계 안정이 50 이상', middle: '세계 안정이 25~49', bad: '세계 안정이 25 미만' };
  for (const to of CITY_STATES) {
    if (reachable.exact && !reachable.cities.includes(to)) advice.push({ at: 'fates', message: `${labels[to]}일 때의 서울 뒷이야기는 아무도 볼 수 없습니다.` });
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
