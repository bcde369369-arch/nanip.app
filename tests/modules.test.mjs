import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

/** The screens are never loaded by the other tests, and one name taken in twice keeps the whole site from opening. */
test('no module takes in the same name twice', () => {
  for (const dir of ['js', 'js/core']) for (const file of readdirSync(dir).filter(f => f.endsWith('.js'))) {
    const names = [...readFileSync(`${dir}/${file}`, 'utf8').matchAll(/^import\s*\{([^}]*)\}\s*from/gm)].flatMap(m => m[1].split(',').map(n => n.trim().split(/\s+as\s+/).at(-1)).filter(Boolean));
    assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], file);
  }
});
