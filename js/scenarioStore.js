// Fetches the scenario published from the admin page. Falls back to the last one seen, then to the built-in story.
import { checkScenario } from './core/scenario.js';

const CACHE_KEY = 'nanip_live_scenario_v1';
const TIMEOUT_MS = 4000;

const usable = (live, world) => Boolean(live?.version > 0 && live.scenario && !checkScenario(live.scenario, world).errors.length);

function cached(world) {
  try {
    const live = JSON.parse(localStorage.getItem(CACHE_KEY));
    return usable(live, world) ? live : null;
  } catch {
    return null;
  }
}

/** Returns { version, publishedAt, scenario, connected }. scenario is null for the built-in story. */
export async function loadLiveScenario(world) {
  try {
    const res = await fetch('/api/scenario', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(String(res.status));
    const live = await res.json();
    if (usable(live, world)) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(live)); } catch {}
      return live;
    }
    if (live.connected && !live.version) localStorage.removeItem(CACHE_KEY);
    return { version: live.version || 0, scenario: null, connected: live.connected === true };
  } catch {
    return { version: 0, scenario: null, connected: null, ...cached(world) };
  }
}

/** Admin calls: publish, history and version. Throws an Error carrying the server's reply in `data`. */
export async function callScenarioApi(body) {
  const res = await fetch('/api/scenario', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).catch(() => { throw new Error('서버에 연결하지 못했습니다. 수정한 내용은 이 브라우저에 남아 있습니다.'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw Object.assign(new Error(data.error || `서버 오류 (${res.status})`), { status: res.status, data });
  return data;
}
