// Runs one Ending Engine task outside the page, so the editor never freezes.
import { WORLDS } from './worlds.js?v=5.3.0';
import { applyScenario } from './core/scenario.js?v=1.1.0';
import { findReachable, playCount, simulatePlays } from './core/endingEngine.js?v=1.0.0';

self.onmessage = ({ data: { task, scenario } }) => {
  const world = applyScenario(WORLDS[0], scenario);
  const result = task === 'reach'
    ? findReachable(world)
    : simulatePlays(world, playCount(world), done => self.postMessage({ done, total: playCount(world) }));
  self.postMessage({ result });
};
