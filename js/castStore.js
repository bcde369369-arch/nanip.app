// What the author has sent into every game: read by all, sent by accounts in the admins list.
// It lies beside the official scenario (worlds/{id}-live), so the same Firestore rules keep it.
import { parseScenarioDocument } from './scenarioStore.js?v=1.12.0';
import { checkCast, emptyCast } from './core/worldCast.js?v=1.11.0';

const CACHE_KEY = 'nanip_live_cast_v1';
export const castDocId = worldId => `${worldId}-live`;

/** { version, publishedAt, cast }. Without a connection the last one seen is used. Version 0: nothing was ever sent. */
export async function loadLiveCast(worldId, fetchDocument) {
  try {
    const document = await fetchDocument(castDocId(worldId));
    if (!document) return { version: 0, publishedAt: 0, cast: emptyCast() };
    const { version, publishedAt, scenario } = parseScenarioDocument(document);
    const live = { version, publishedAt, cast: checkCast(scenario).cast };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(live)); } catch { /* it is read again next time */ }
    return live;
  } catch {
    try {
      const seen = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (seen?.version > 0) return { ...seen, cast: checkCast(seen.cast).cast };
    } catch { /* nothing kept */ }
    return null;
  }
}
