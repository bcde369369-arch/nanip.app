import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the broadcast screen reads the saved world of this browser and shows no menu', () => {
  const html = readFileSync(new URL('../live.html', import.meta.url), 'utf8');
  assert.ok(html.includes("const PREFIX = 'nanip_save_v3_'"));
  assert.ok(html.includes('story?.open?.wire'));
  assert.ok(!/<button|<a /.test(html));
  assert.ok(html.includes('noindex'));
});
