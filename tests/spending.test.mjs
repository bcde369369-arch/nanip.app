import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost } from '../functions/api/turn.js';
import { onRequestPost as admin } from '../functions/api/admin.js';
import { issueToken, isValidToken } from '../functions/_lib/adminToken.mjs';
import { dayOf, houseOf, report, wonOf } from '../functions/_lib/spending.mjs';
import { aiTrouble } from '../js/core/aiTrouble.js';

/** D1 as Cloudflare gives it, over the SQLite of Node. */
function database() {
  const db = new DatabaseSync(':memory:');
  return { prepare(sql) {
    const run = args => ({ first: async () => db.prepare(sql).get(...args) || null, run: async () => db.prepare(sql).run(...args), bind: (...more) => run(more) });
    return run([]);
  } };
}
const base = { GEMINI_API_KEY: 'site', ADMIN_PASSWORD: 'right' };
let ip = 0;
const ask = (env, body = {}, from = '1.1.1.1') => onRequestPost({ env, request: new Request('https://x/api/turn', { method: 'POST', headers: { 'CF-Connecting-IP': from }, body: JSON.stringify({ systemPrompt: 's', userPrompt: 'u', ...body }) }) });
const google = (t, answer = () => Response.json({ candidates: [{ content: { parts: [{ text: 'told' }] } }], usageMetadata: { promptTokenCount: 5000, candidatesTokenCount: 600 } })) => t.mock.method(globalThis, 'fetch', async (url, o) => answer(String(url), o));
const modelsOf = calls => calls.mock.calls.map(c => /models\/([^:]+)/.exec(String(c.arguments[0]))[1]);

for (const kind of ['database', 'memory']) {
  const envOf = more => ({ ...base, ...(kind === 'database' ? { USAGE_DB: database() } : {}), ...more });

  test(`${kind}: one person has a share for the day, and others still have theirs`, async t => {
    const calls = google(t);
    const env = envOf({ DAILY_TURNS: '3' });
    const me = `9.9.9.${ip++}`;
    const left = [];
    for (let i = 0; i < 3; i++) left.push((await (await ask(env, {}, me)).json()).left);
    assert.deepEqual(left, [2, 1, 0]);
    const no = await ask(env, {}, me);
    assert.equal(no.status, 429);
    const { error } = await no.json();
    assert.ok(aiTrouble(error).stop && aiTrouble(error).text === error);
    assert.equal(calls.mock.callCount(), 3);
    assert.equal((await ask(env, {}, `9.9.9.${ip++}`)).status, 200);
    assert.equal((await ask(env, { userApiKey: 'mine' }, me)).status, 200, 'a key of their own is theirs to spend');
  });

  test(`${kind}: an answer that never came costs nothing`, async t => {
    google(t, () => Response.json({}, { status: 503 }));
    const env = envOf({ DAILY_TURNS: '1' });
    const me = `9.9.8.${ip++}`;
    for (let i = 0; i < 3; i++) assert.equal((await ask(env, {}, me)).status, 500);
  });
}

test('everybody together has a limit in won, which does not stop the owner', async t => {
  google(t);
  const env = { ...base, USAGE_DB: database(), DAILY_WON: '20' };
  const all = [];
  for (let i = 0; i < 8; i++) all.push((await ask(env, {}, `2.2.2.${i}`)).status);
  assert.ok(all[0] === 200 && all.at(-1) === 429, String(all));
  const adminToken = await issueToken(env);
  assert.equal((await ask(env, { adminToken })).status, 200);
  const { days } = await report(env);
  assert.ok(days[0].all.won <= 20 && days[0].owner.n === 1);
  assert.equal(days[0].all.n, all.filter(s => s === 200).length);
  assert.ok(Math.abs(days[0].all.won - days[0].all.n * wonOf('gemini-2.5-flash', { in: 5000, out: 600 })) < 1e-6);
});

test('a hundred at once cannot slip past the limit', async t => {
  google(t);
  const env = { ...base, USAGE_DB: database(), DAILY_TURNS: '10' };
  const all = await Promise.all(Array.from({ length: 100 }, () => ask(env, {}, '3.3.3.3')));
  assert.equal(all.filter(r => r.status === 200).length, 10);
});

test('players cannot pick a dear model, read novels or send a whole book', async t => {
  const calls = google(t);
  const env = { ...base, USAGE_DB: database() };
  await ask(env, { model: 'gemini-3.1-pro-preview', tier: 'pro', provider: 'claude' });
  assert.deepEqual(modelsOf(calls), ['gemini-2.5-flash']);
  for (const task of ['dna', 'book', 'skim', 'plan']) assert.equal((await ask(env, { task })).status, 403);
  assert.equal((await ask(env, { userPrompt: 'a'.repeat(50000) })).status, 413);
  assert.equal(calls.mock.callCount(), 1);
  const adminToken = await issueToken(env);
  assert.equal((await ask(env, { adminToken, tier: 'pro', task: 'plan', userPrompt: 'a'.repeat(50000) })).status, 200);
  assert.equal(modelsOf(calls).at(-1), 'gemini-3.1-pro-preview');
});

test('the second model is a cheap one, and used up credits are called by their name', async t => {
  let calls = google(t, url => (url.includes('2.5-flash') ? Response.json({}, { status: 503 }) : Response.json({ candidates: [{ content: { parts: [{ text: 'told' }] } }] })));
  const env = { ...base, USAGE_DB: database() };
  assert.equal((await (await ask(env)).json()).modelUsed, 'gemini-3.1-flash-lite');
  assert.ok(wonOf('gemini-3.1-flash-lite', { in: 6000, out: 700 }) < 6);
  t.mock.restoreAll();
  calls = google(t, () => Response.json({ error: { message: 'Your prepayment credits are depleted.' } }, { status: 429 }));
  const { error } = await (await ask(env)).json();
  assert.match(aiTrouble(error).text, /충전/);
  assert.equal(calls.mock.callCount(), 1);
});

test('nobody is written down: an address is kept as a name that changes every day', async t => {
  google(t);
  const env = { ...base, USAGE_DB: database() };
  await ask(env, {}, '203.0.113.77');
  const seen = [];
  for (let i = 0; i < 9; i++) { const r = await env.USAGE_DB.prepare('SELECT * FROM spending LIMIT 1 OFFSET ?1').bind(i).first(); if (r) seen.push(r.who); }
  assert.equal(seen.length, 2);
  assert.doesNotMatch(seen.join(), /203/);
  const from = a => houseOf(new Request('https://x', { headers: { 'CF-Connecting-IP': a } }));
  assert.equal(from('2001:db8:1:2:3::1'), from('2001:db8:1:2:9::9'));
  assert.equal(dayOf(Date.parse('2026-12-28T14:59:00Z')), '2026-12-28');
  assert.equal(dayOf(Date.parse('2026-12-28T15:00:00Z')), '2026-12-29');
});

test('what it cost is shown to the owner only, and no password means no owner', async () => {
  const env = { ...base, USAGE_DB: database() };
  const tell = async token => admin({ env, request: new Request('https://x', { method: 'POST', body: JSON.stringify({ token, spending: true }) }) });
  assert.equal((await tell('x')).status, 401);
  const { spending } = await (await tell(await issueToken(env))).json();
  assert.equal(spending.days.length, 7);
  assert.equal(await isValidToken({}, await issueToken({})), false);
});
