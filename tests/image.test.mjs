import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/image.js';
import { issueToken } from '../functions/_lib/adminToken.mjs';

const env = { GEMINI_API_KEY: 'mock', ADMIN_PASSWORD: 'right' };
const adminToken = await issueToken(env);

for (const fallback of [false, true]) {
  test(fallback ? 'Portrait falls back after model error' : 'Portrait uses Nano Banana 3 first', async t => {
    const models = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      models.push(new URL(url).pathname.split('/').pop());
      assert.equal(JSON.parse(options.body).contents[0].parts[0].text, 'portrait');
      if (fallback && models.length === 1) return Response.json({}, { status: 503 });
      return Response.json({ candidates: [{ content: { parts: [
        { inlineData: { mimeType: 'image/png', data: 'YQ==' } }
      ] } }] });
    });
    const response = await onRequestPost({
      request: new Request('https://example.test/api/image', {
        method: 'POST', body: JSON.stringify({ prompt: 'portrait', adminToken })
      }),
      env
    });
    assert.equal(response.headers.get('X-Nanip-Image-Primary'), 'gemini-nano-banana-3');
    const expected = ['gemini-nano-banana-3'];
    if (fallback) expected.push('gemini-2.5-flash-image');
    assert.deepEqual(models, expected.map(name => name + ':generateContent'));
    assert.deepEqual(await response.json(), { modelUsed: expected.at(-1), imageDataUrl: 'data:image/png;base64,YQ==' });
  });
}

const ask = body => onRequestPost({
  request: new Request('https://example.test/api/image', { method: 'POST', body: JSON.stringify({ adminToken, ...body }) }),
  env
});

test('Reference pictures and the shape of the picture reach the model', async t => {
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = JSON.parse(options.body);
    return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'YQ==' } }] } }] });
  });
  assert.equal((await ask({ prompt: 'scene', references: ['data:image/jpeg;base64,YWJj'], aspectRatio: '3:2' })).status, 200);
  assert.deepEqual(sent.contents[0].parts, [{ text: 'scene' }, { inlineData: { mimeType: 'image/jpeg', data: 'YWJj' } }]);
  assert.deepEqual(sent.generationConfig.imageConfig, { aspectRatio: '3:2' });
});

test('Unusable reference pictures are refused before any model is called', async t => {
  const calls = t.mock.method(globalThis, 'fetch', async () => { throw new Error('must not be called'); });
  const good = 'data:image/png;base64,YWJj';
  for (const references of ['x', ['https://example.test/a.png'], ['data:text/html;base64,YWJj'], [good, good, good, good]]) {
    assert.equal((await ask({ prompt: 'scene', references })).status, 400);
  }
  assert.equal(calls.mock.callCount(), 0);
});

test('A model that cannot see the reference pictures is not used instead', async t => {
  const models = [];
  t.mock.method(globalThis, 'fetch', async url => { models.push(String(url)); return Response.json({}, { status: 503 }); });
  const refused = await ask({ prompt: 'scene', references: ['data:image/png;base64,YWJj'] });
  assert.equal(refused.status, 500); // a 502 would lose the reason on the way
  assert.ok((await refused.json()).error);
  assert.ok(models.length && !models.some(url => url.includes('imagen')));
});

test('The site draws for the owner only, but anybody may draw with a key of their own', async t => {
  const calls = t.mock.method(globalThis, 'fetch', async () => Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: 'YQ==' } }] } }] }));
  for (const token of [undefined, '', 'x', `1.${'0'.repeat(64)}`]) assert.equal((await ask({ prompt: 'scene', adminToken: token })).status, 403);
  assert.equal(calls.mock.callCount(), 0);
  assert.equal((await ask({ prompt: 'scene', adminToken: undefined, userApiKey: 'mine' })).status, 200);
  assert.match(String(calls.mock.calls[0].arguments[0]), /key=mine/);
});
