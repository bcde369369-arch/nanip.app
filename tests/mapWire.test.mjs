import test from 'node:test';
import assert from 'node:assert/strict';
import { watchTrial } from '../js/core/watchTrial.js';
import { heardBy } from '../js/core/newsWire.js';

// The live strip on the world map reads the people lines of the wire. They must exist in a game that runs for a while.
test('a game that runs for a while has people lines the map strip can show, newest first', () => {
  let total = 0;
  for (let number = 1; number <= 6; number++) {
    const open = watchTrial({ number, days: 30 }).state.story.open;
    const now = open.hours;
    const people = heardBy(open, now).filter(x => x.k === 'people');
    total += people.length;
    for (let i = 1; i < people.length; i++) {
      const a = people[i - 1];
      const b = people[i];
      assert.ok((a.d * 24 + (a.h ?? 0)) >= (b.d * 24 + (b.h ?? 0)), 'newest first');
    }
  }
  assert.ok(total > 0, 'some people lines are heard');
});
