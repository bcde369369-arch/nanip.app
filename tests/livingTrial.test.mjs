import test from 'node:test';
import assert from 'node:assert/strict';
import { NANIP_ENGINES } from '../js/core/engineRegistry.js';
import { LIFE_RULES } from '../js/core/livingPeople.js';
import { POWER_RULES } from '../js/core/livingFactions.js';
import * as T from '../js/core/livingTrial.js';

const ofKind = (log, ...kinds) => log.filter(e => kinds.includes(e.kind));

test('the same number is the same world, and another number is another one', () => {
  const log = number => T.runTrial({ number }).state.story.open.lives.log;
  assert.deepEqual(log(3), log(3));
  assert.notDeepEqual(log(3), log(4));
});

test('a world alone keeps to the limits the page tells of', () => {
  for (let number = 1; number <= 6; number++) {
    const { days, people, state } = T.runTrial({ number, days: 60 });
    const { lives, powers } = state.story.open;
    assert.equal(days.length, 60);
    assert.ok(ofKind(lives.log, 'dead', 'lost', 'wraith').length <= LIFE_RULES.MOST_DEAD);
    assert.ok(ofKind(powers.log, 'fall').length <= POWER_RULES.MOST_FALLEN);
    assert.ok(!people.some(p => p.id === 'sujeong') && state.npcs.find(n => n.id === 'jisu').isAlive);
    for (const d of days) for (const m of Object.values(d.moods)) for (const key of ['fear', 'hope', 'grudge']) assert.ok(m[key] >= 0 && m[key] <= 100);
  }
});

test('going to people keeps more of them alive', () => {
  const lost = help => { const { lives } = T.averageOf({ help }, 5); return (lives.dead || 0) + (lives.wraith || 0) + (lives.missing || 0); };
  assert.ok(lost(true) < lost(false) / 2);
});

test('looking at the ending does not end the world that ran', () => {
  const trial = T.runTrial({ number: 2 });
  const before = JSON.stringify(trial.state);
  const ending = T.endingOf(trial);
  assert.equal(JSON.stringify(trial.state), before);
  assert.ok(ending.cast.every(c => c.text && (c.guest || c.written)));
  assert.ok(ending.cast.some(c => c.text !== c.written));
  assert.ok(ending.chronicle.length > 3);
});

test('all the living engines are on the list with a page of their own', () => {
  assert.deepEqual(NANIP_ENGINES.filter(e => e.tool?.startsWith('living-')).map(e => e.id), ['hidden-sects', 'sect-clash', 'sect-rule', 'sect-keeper', 'sect-muster', 'sect-league', 'living-people', 'living-factions', 'living-records', 'chaebol', 'house-intrigue', 'house-market', 'house-group', 'house-ally', 'three-powers', 'ghost-power', 'book-trade', 'magic', 'earth-war', 'real-time', 'live-world', 'power-heads', 'living-beasts', 'five-clans', 'seal-houses', 'strong-houses', 'faction-mind', 'blood-and-cold', 'nine-schools', 'dragon-council', 'news-tales', 'breaking-news', 'sect-rumors', 'ability-souls', 'soul-drink', 'creature-level']);
});
