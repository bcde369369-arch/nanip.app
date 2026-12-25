import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestPost } from '../functions/api/admin.js';
import { ADMIN_SESSION_KEY, isAdminAuthenticated, logoutAdminSession, recheckAdminSession, verifyAdminPassword } from '../js/clairvoyance.js';

const env = { ADMIN_PASSWORD: 'right', GEMINI_API_KEY: 'server-only' };
const ask = (body, e = env) => onRequestPost({ env: e, request: new Request('https://x/api/admin', { method: 'POST', body: JSON.stringify(body) }) });
const login = async (e = env) => (await (await ask({ password: e.ADMIN_PASSWORD }, e)).json()).token;

test('The password gives a token that keeps working without the password', async () => {
  const token = await login();
  assert.ok(!token.includes('right'));
  assert.notEqual(token, await login());
  const res = await ask({ token });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'private, no-store');
  assert.ok((await res.json()).roadmap);
});

test('A wrong password, a made-up token or an altered one gets nothing', async () => {
  const token = await login();
  for (const body of [{ password: 'wrong' }, { token: 'x' }, { token: `1.${'0'.repeat(64)}` }, { token: `9${token}` }, { token: `${token}0` }, { password: 'right', token: 'x' }]) {
    const res = await ask(body);
    assert.equal(res.status, 401, JSON.stringify(body));
    assert.equal((await res.json()).roadmap, undefined);
  }
  assert.equal((await ask({})).status, 400);
  assert.equal((await ask({ token }, {})).status, 503);
});

test('Changing the password ends every login', async () => {
  assert.equal((await ask({ token: await login() }, { ...env, ADMIN_PASSWORD: 'new' })).status, 401);
});

test('The browser stays logged in until logout or a clear no from the server', async t => {
  const values = new Map();
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: k => values.delete(k) };
  for (const key of ['localStorage', 'sessionStorage']) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value: storage, configurable: true, writable: true });
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]));
  }
  let server = env;
  let down = null;
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    if (down === 'offline') throw new TypeError('offline');
    if (down) return new Response('oops', { status: 502 });
    return ask(JSON.parse(init.body), server);
  });
  assert.equal((await verifyAdminPassword('wrong')).ok, false);
  assert.equal(isAdminAuthenticated(), false);
  assert.equal((await verifyAdminPassword('right')).ok, true);
  assert.ok(!JSON.parse(values.get(ADMIN_SESSION_KEY)).token.includes('right'));
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 90 * 86400000 });
  assert.equal(isAdminAuthenticated(), true);
  for (down of ['offline', 'error', null]) {
    assert.equal(await recheckAdminSession(), true);
    assert.equal(isAdminAuthenticated(), true);
  }
  server = { ...env, ADMIN_PASSWORD: 'new' };
  assert.equal(await recheckAdminSession(), false);
  assert.equal(isAdminAuthenticated(), false);
  await verifyAdminPassword('new');
  logoutAdminSession();
  assert.equal(isAdminAuthenticated(), false);
});
