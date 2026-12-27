// The scenario visitors get: the published one, else the last one seen, else the built-in story.
import { checkScenario } from './core/scenario.js?v=1.10.0';

const CACHE_KEY = 'nanip_live_scenario_v1';

const usable = (live, world) => Boolean(live?.version > 0 && live.scenario && !checkScenario(live.scenario, world).errors.length);

function cached(world) {
  try {
    const live = JSON.parse(localStorage.getItem(CACHE_KEY));
    return usable(live, world) ? live : null;
  } catch {
    return null;
  }
}

/** Reads a document in the Firestore REST format. */
export function parseScenarioDocument({ fields }) {
  return {
    version: Number(fields.version.integerValue),
    publishedAt: Date.parse(fields.updatedAt.timestampValue),
    note: fields.note?.stringValue || '',
    scenario: JSON.parse(fields.scenarioJson.stringValue)
  };
}

/** fetchDocument returns the REST document, or null when nothing was published. scenario is null for the built-in story, also after a take-down. isUnsure: the site did not answer. */
export async function loadLiveScenario(world, fetchDocument) {
  try {
    const document = await fetchDocument(world.id);
    if (!document) {
      localStorage.removeItem(CACHE_KEY);
      return { version: 0, scenario: null };
    }
    const live = parseScenarioDocument(document);
    if (!live.scenario) localStorage.removeItem(CACHE_KEY); // Taken down
    if (!usable(live, world)) return { version: live.version, scenario: null };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(live)); } catch {}
    return live;
  } catch {
    return { ...(cached(world) || { version: 0, scenario: null }), isUnsure: true };
  }
}
