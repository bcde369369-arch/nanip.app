// Runs one Ending Engine task outside the page, so the editor never freezes.
import { WORLDS } from './worlds.js?v=5.19.0';
import { applyScenario } from './core/scenario.js?v=1.10.0';
import { findReachable, findRoute, playCount, simulatePlays } from './core/endingEngine.js?v=1.112.0';
import { tuneEnding } from './core/endingTuner.js?v=1.110.0';

const onProgress = total => (done, of = total) => self.postMessage({ done, total: of });

const TASKS = {
  reach: world => findReachable(world),
  plays: world => simulatePlays(world, playCount(world), onProgress(playCount(world))),
  route: (world, { key }) => findRoute(world, key),
  tune: (world, { scenario, key, target }) => tuneEnding(scenario, WORLDS[0], key, target, { onProgress: onProgress() })
};

self.onmessage = ({ data }) => {
  self.postMessage({ result: TASKS[data.task](applyScenario(WORLDS[0], data.scenario), data) });
};
