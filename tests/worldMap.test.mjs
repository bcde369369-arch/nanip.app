import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CITIES, COUNTRIES, TRAVEL, getCity, journey } from '../js/core/earthAtlas.js';
import { FACTION_IDS } from '../js/core/earthStory.js';
import { SHAPES } from '../js/core/earthShapes.js';
import { runTrial } from '../js/core/livingTrial.js';
import { CLOSEST, MAP, fitView, nearestTo, placeLabels, project, toMap, toScreen, zoomAt } from '../js/core/mapView.js';
import { NANIP_ENGINES } from '../js/core/engineRegistry.js';
import { contestOf, powerCard, powerMap, rulerHere } from '../js/core/powerMap.js';
import { truthOf } from '../js/core/openWorld.js';

const near = (a, b) => Math.abs(a - b) < 1e-6;

test('zooming keeps the place under the finger, and the window never leaves the map', () => {
  const at = project(getCity('KR0'));
  const view = fitView({ ...at, w: 90 }, 1);
  const [before, after] = [view, zoomAt(view, at, 2, 1)].map(v => toScreen(v, 1, 390, at));
  assert.ok(near(before.x, after.x) && near(before.y, after.y));
  const back = toMap(view, 1, 390, toScreen(view, 1, 390, at));
  assert.ok(near(back.x, at.x) && near(back.y, at.y));
  for (const tall of [0.5625, 1]) for (const v of [{ x: -50, y: 900, w: 9999 }, { x: 400, y: -9, w: 1 }]) {
    const f = fitView(v, tall);
    assert.ok(f.w >= CLOSEST && f.x - f.w / 2 >= -1e-6 && f.x + f.w / 2 <= MAP.w + 1e-6 && f.y - f.w * tall / 2 >= -1e-6 && f.y + f.w * tall / 2 <= MAP.h + 1e-6);
  }
});

test('names do not cover each other, and the most important one stays', () => {
  const kept = placeLabels([{ x: 100, y: 100, text: '대구', rank: 5 }, { x: 104, y: 102, text: '의성', rank: 0 }, { x: 300, y: 100, text: '도쿄', rank: 5 }], 13);
  assert.deepEqual(kept.map(k => k.text), ['의성', '도쿄']);
  assert.equal(nearestTo([{ x: 0, y: 0 }], { x: 30, y: 0 }, 24), null);
});

test('the outlines are there for all but the smallest countries, and Korea lies where it should', () => {
  assert.ok(COUNTRIES.filter(c => !SHAPES[c.code]).length <= 14);
  const [x, y] = /^M([\d.]+) ([\d.]+)/.exec(SHAPES.KR).slice(1).map(Number);
  const seoul = project(getCity('KR0'));
  assert.ok(Math.hypot(x - seoul.x, y - seoul.y) < 6);
  for (const id of [...FACTION_IDS, 'world', 'asia']) assert.ok(existsSync(new URL(`../assets/map/${id}.webp`, import.meta.url)), id);
});

test('every country has a strongest power, and the fallen hold nothing', () => {
  let fallen = 0;
  for (let number = 1; number <= 6; number++) {
    const { state } = runTrial({ number, days: 40 });
    const { open } = state.story;
    const before = JSON.stringify(state);
    const map = powerMap(state);
    assert.equal(JSON.stringify(state), before);
    for (const c of COUNTRIES) assert.ok(map.owner[c.code] && !open.powers.f[map.owner[c.code]].gone, c.name);
    for (const [id, f] of Object.entries(open.powers.f)) if (f.gone) { fallen += 1; assert.equal(powerCard(state, map, id).countries, 0); assert.ok(powerCard(state, map, id).gone.by); }
    assert.ok(new Set(Object.values(map.owner)).size >= 4);
    assert.ok(rulerHere(state, 'KR') || map.held.KR);
  }
  assert.ok(fallen);
});

test('the map does not give away who took the child', () => {
  let [mine, all] = [0, 0];
  for (let number = 1; number <= 24; number++) {
    const { state } = runTrial({ number, days: 1 });
    const owners = Object.values(powerMap(state).owner);
    mine += owners.filter(id => id === truthOf(state.story.open).faction).length;
    all += owners.length;
  }
  assert.ok(mine / all < 0.25, `${mine / all}`); // One of seven would be 0.14
});

test('a power that grows strong spreads', () => {
  const { state } = runTrial({ number: 2, days: 3 });
  const size = () => powerCard(state, powerMap(state), 'clan').countries;
  state.story.open.powers.f.clan.power = 20;
  const weak = size();
  state.story.open.powers.f.clan.power = 95;
  assert.ok(size() > weak);
  assert.ok(CITIES.length > 300);
});

test('the page tells the same owner as the map, and why', () => {
  const { state } = runTrial({ number: 3, days: 30 });
  const map = powerMap(state);
  for (const c of COUNTRIES) {
    const rows = contestOf(state, map, c.code);
    assert.equal(rows[0].id, map.owner[c.code]);
    assert.ok(rows.every((r, i) => r.score > 0 && (!i || r.score <= rows[i - 1].score)));
  }
  const trip = journey(getCity('KR3'), getCity('KR1'));
  assert.deepEqual([trip.by, trip.hours, trip.cost], ['기차', Math.max(1, Math.round(trip.km / TRAVEL.roadKmPerHour)), Math.max(1, Math.round(trip.km / TRAVEL.roadKmPerMoney))]);
  assert.deepEqual(NANIP_ENGINES.filter(e => e.tool?.startsWith('map-')).map(e => e.id), ['world-map', 'power-map']);
});
