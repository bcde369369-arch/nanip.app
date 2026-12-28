import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The screens are never loaded by the other tests, and one name used twice stops the whole app
test('every file of the screens can be read by a browser', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nanip-'));
  try {
    for (const name of ['app.js', 'ai.js', 'castEditor.js', 'castBooks.js', 'studio.js', 'vaultPanel.js'].filter(n => readdirSync('js').includes(n))) {
      const copy = join(dir, name.replace('.js', '.mjs'));
      copyFileSync(join('js', name), copy);
      const { status, stderr } = spawnSync(process.execPath, ['--check', copy], { encoding: 'utf8' });
      assert.equal(status, 0, `${name}: ${stderr.slice(0, 300)}`);
    }
  } finally { rmSync(dir, { recursive: true }); }
});
