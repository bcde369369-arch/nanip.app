import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/image.js';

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
        method: 'POST', body: JSON.stringify({ prompt: 'portrait' })
      }),
      env: { GEMINI_API_KEY: 'mock' }
    });
    assert.equal(response.headers.get('X-Nanip-Image-Primary'), 'gemini-nano-banana-3');
    const expected = ['gemini-nano-banana-3'];
    if (fallback) expected.push('gemini-2.5-flash-image');
    assert.deepEqual(models, expected.map(name => name + ':generateContent'));
    assert.deepEqual(await response.json(), { modelUsed: expected.at(-1), imageDataUrl: 'data:image/png;base64,YQ==' });
  });
}
