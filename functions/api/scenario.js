// Stores the scenario every visitor plays. Reading is public; every write and the history need the admin password.
// Needs a KV namespace bound as SCENARIO_KV. Without it the site plays the scenario shipped in the code.
import { checkScenario, SCENARIO_LIMITS } from '../../js/core/scenario.js';
import { URBAN_CHRONICLE } from '../../js/core/urbanChronicle.js';

const LIVE = 'scenario:live';
const VERSION = 'scenario:v:';
const versionKey = version => VERSION + String(version).padStart(6, '0');
const fail = (status, error, extra = {}) => Response.json({ ok: false, error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });
const ok = data => Response.json({ ok: true, ...data }, { headers: { 'Cache-Control': 'no-store' } });

async function samePassword(given, expected) {
  const digest = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  return a.every((byte, i) => byte === b[i]);
}

export async function onRequestGet({ env }) {
  if (!env.SCENARIO_KV) return ok({ version: 0, connected: false });
  const live = await env.SCENARIO_KV.get(LIVE, 'json');
  return ok({ version: 0, ...live, connected: true });
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (raw.length > SCENARIO_LIMITS.bytes) return fail(413, '시나리오가 너무 깁니다.');
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, '잘못된 요청입니다.');
  }
  if (!env.ADMIN_PASSWORD) return fail(503, '관리자 인증 설정이 필요합니다.');
  if (!(await samePassword(String(body?.password || ''), env.ADMIN_PASSWORD))) return fail(401, '관리자 비밀번호가 일치하지 않습니다.');
  const kv = env.SCENARIO_KV;
  if (!kv) return fail(503, '시나리오 저장 공간(SCENARIO_KV)이 아직 연결되지 않았습니다.', { connected: false });

  if (body.action === 'history') {
    const { keys } = await kv.list({ prefix: VERSION });
    return ok({ versions: keys.map(k => k.metadata).filter(Boolean).sort((a, b) => b.version - a.version) });
  }
  if (body.action === 'version') {
    const saved = Number.isInteger(body.version) ? await kv.get(versionKey(body.version), 'json') : null;
    return saved ? ok(saved) : fail(404, '그 버전을 찾을 수 없습니다.');
  }
  if (body.action !== 'publish') return fail(400, '잘못된 요청입니다.');

  const { scenario, errors } = checkScenario(body.scenario, URBAN_CHRONICLE);
  if (errors.length) return fail(400, errors[0].message, { errors });
  const base = Number.isInteger(body.baseVersion) && body.baseVersion >= 0 && body.baseVersion < 999999 ? body.baseVersion : 0;
  const current = (await kv.get(LIVE, 'json'))?.version || 0;
  if (current > base) return fail(409, '다른 곳에서 먼저 올린 버전이 있습니다.', { version: current });
  // KV can return the previous value for up to a minute, so the writer's own version may be ahead of it
  const version = Math.max(current, base) + 1;
  const info = { version, publishedAt: Date.now(), note: String(body.note || '').trim().slice(0, 60) };
  const saved = JSON.stringify({ ...info, scenario });
  await kv.put(versionKey(version), saved, { metadata: info });
  await kv.put(LIVE, saved);
  return ok(info);
}
