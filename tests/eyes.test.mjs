import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SKY, THRONE, lidStyle } from '../js/eyesFx.js';

test('every eyelid lies exactly over its own eye', () => {
  assert.equal(THRONE.eyes.length, 18);
  assert.ok(SKY.eyes.length > 30);
  for (const { lids, stare } of [SKY, THRONE]) for (const src of [lids, stare]) assert.ok(existsSync(new URL(`..${src.split('?')[0]}`, import.meta.url)));
  for (const [x, y, w, h] of [...SKY.eyes, ...THRONE.eyes]) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 100);
    const style = lidStyle([x, y, w, h]);
    const [sw, sh] = style.match(/background-size:([\d.]+)% ([\d.]+)%/).slice(1).map(Number);
    const [px, py] = style.match(/background-position:([\d.]+)% ([\d.]+)%/).slice(1).map(Number);
    // As CSS works it out: offset = (box - picture) * position. In percent of the whole picture that must be -x and -y
    const at = (part, size, pos) => (part - part * size / 100) * pos / 100;
    assert.ok(Math.abs(at(w, sw, px) + x) < 0.02 && Math.abs(at(h, sh, py) + y) < 0.02);
  }
});
