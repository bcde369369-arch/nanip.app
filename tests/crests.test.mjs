import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CRESTS, SCHOOLS, crestNews } from '../js/core/nineSchools.js';

const at = (met, mine = null) => ({ story: { open: { schools: { met, mine } } } });

test('a painted crest is there for the story and for the map', () => {
  const map = readFileSync(new URL('../js/worldMap.js', import.meta.url), 'utf8').match(/SCHOOL_COLORS = \{(.*)\}/)[1];
  for (const id of Object.keys(CRESTS)) {
    assert.ok(SCHOOLS[id] && map.includes(`${id}:`), id);
    for (const dir of ['crest', 'map']) assert.ok(existsSync(new URL(`../assets/${dir}/${id}.webp`, import.meta.url)), `${dir}/${id}`);
  }
});

test('the crest is shown once when the school is met and once when it is joined', () => {
  assert.match(crestNews(at({}), at({ sorim: 3 })).src, /crest\/sorim/);
  assert.equal(crestNews(at({ sorim: 3 }), at({ sorim: 3 })), null);
  assert.match(crestNews(at({ sorim: 3 }), at({ sorim: 3 }, { id: 'sorim' })).words, /소매/);
  assert.equal(crestNews(at({ sorim: 3 }, { id: 'sorim' }), at({ sorim: 3 }, { id: 'sorim', merit: 9 })), null);
  assert.equal(crestNews(at({}), at({ gaebang: 3 })), null, 'no crest yet');
  assert.equal(crestNews({ story: {} }, { story: {} }), null);
});
