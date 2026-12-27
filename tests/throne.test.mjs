import test from 'node:test';
import assert from 'node:assert/strict';
import { EYES, lidStyle } from '../js/throneFx.js';

test('every eyelid lies exactly over its own eye', () => {
  assert.equal(EYES.length, 18);
  for (const [x, y, w, h] of EYES) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 100);
    const style = lidStyle([x, y, w, h]);
    const [sw, sh] = style.match(/background-size:([\d.]+)% ([\d.]+)%/).slice(1).map(Number);
    const [px, py] = style.match(/background-position:([\d.]+)% ([\d.]+)%/).slice(1).map(Number);
    // As CSS works it out: offset = (box - picture) * position. In percent of the whole picture that must be -x and -y
    const at = (part, size, pos) => (part - part * size / 100) * pos / 100;
    assert.ok(Math.abs(at(w, sw, px) + x) < 0.02 && Math.abs(at(h, sh, py) + y) < 0.02);
  }
});
