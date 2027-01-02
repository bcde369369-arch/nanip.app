import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/core/factionMind.js';
import { CARDS, readCard, TEMPERS, TRAITS } from '../js/core/factionCards.js';
import { CLANS } from '../js/core/clanStory.js';
import { SCHOOLS } from '../js/core/schoolStory.js';
import { SEAL_HOUSES } from '../js/core/sealStory.js';
import { STRONG_HOUSES } from '../js/core/strongStory.js';
import { DARK_HOUSES } from '../js/core/bloodColdStory.js';
import { FACTIONS } from '../js/core/earthStory.js';
import { SECTS } from '../js/core/sectStory.js';
import * as P from '../js/core/livingFactions.js';
import * as O from '../js/core/openWorld.js';
import { powerCard, powerMap } from '../js/core/powerMap.js';
import { checkCast, emptyCast, CAST_MOST } from '../js/core/worldCast.js';
import { watchTrial } from '../js/core/watchTrial.js';
import { openDirective } from '../js/core/openDirective.js';
import { adventureWorld } from '../js/core/adventure.js';
import { WORLDS } from '../js/worlds.js';
import { powerColors } from '../js/worldMap.js';

const worlds = [1, 2, 3, 4].map(number => watchTrial({ number, days: 90 }));
const copy = () => structuredClone(worlds[0].state);
const NEW = { id: 'newone', name: '묵룡회', kind: '조직', about: '도시를 하나씩 사들여 땅과 돈을 모은다. 비밀을 파는 자를 증오한다.', side: 'foe', city: 'KR4' };

test('every power of the world has a whole card that says the same as its story', () => {
  const houses = { ...CLANS, ...SCHOOLS, ...SEAL_HOUSES, ...STRONG_HOUSES, ...DARK_HOUSES };
  for (const [id, h] of Object.entries({ ...FACTIONS, ...SECTS, ...houses })) assert.equal(CARDS[id]?.name, h.name, id);
  for (const [id, h] of Object.entries(houses)) assert.equal(CARDS[id].city, h.city, id);
  assert.equal(Object.keys(CARDS).length, Object.keys(FACTIONS).length + Object.keys(SECTS).length + Object.keys(houses).length);
  for (const c of Object.values(CARDS)) { assert.ok(TEMPERS[c.temper]); for (const t of [...c.wants, ...c.hates]) assert.ok(TRAITS[t], t); assert.ok(!c.wants.some(t => c.hates.includes(t))); }
});

test('two cards give the same feeling from both sides, with reasons', () => {
  const ids = Object.keys(CARDS);
  for (const a of ids) for (const b of ids) if (a !== b) assert.equal(M.natureOf({}, a, b), M.natureOf({}, b, a), `${a} ${b}`);
  assert.ok(M.natureOf({}, 'bongma', 'haegeum') < -40 && M.natureOf({}, 'sorim', 'mudang') > 5);
  assert.ok(M.weigh(CARDS.pacheon, CARDS.gongdong).bad.includes('land'));
  assert.ok(M.because({}, 'pacheon', 'gongdong', 'tense') && M.because({}, 'sorim', 'bongma', 'pact'));
});

test('all houses live among the powers, and the world stays readable', () => {
  let wars = 0, pacts = 0, storied = 0;
  for (const { state, open } of worlds) {
    const { f, log, wars: now } = open.powers;
    for (const id of ['sorim', 'gaebang', 'bongma', 'pacheon', 'cheonghan']) assert.ok(f[id] && !f[id].gone);
    assert.ok(now.length <= 2 && Object.values(f).filter(x => x.gone).length <= 2);
    const count = kind => log.filter(e => e.kind === kind).length;
    wars += count('war'); pacts += count('pact');
    storied += log.filter(e => CARDS[e.a]?.city || CARDS[e.b]?.city).length;
    assert.ok(Object.values(open.powers.mem || {}).every(m => Math.abs(m.v) <= M.MIND.MEMORY));
    const map = powerMap(state);
    for (const id of ['pacheon', 'sorim']) { const card = powerCard(state, map, id); assert.ok(card.about && card.mind.wants, id); }
  }
  assert.ok(wars >= 4 && pacts >= 2 && storied > 20, `${wars} wars, ${pacts} pacts, ${storied} of the houses`);
});

test('what was done is remembered, and feelings go back to it', () => {
  const { open } = copy().story;
  const p = open.powers;
  p.mem = {}; p.pacts = [];
  const key = M.pairOf('sorim', 'mudang');
  M.keep(p, 'sorim', 'mudang', 'war', 5);
  M.keep(p, 'mudang', 'sorim', 'broken', 9);
  M.keep(p, 'mudang', 'sorim', 'battle', 11);
  assert.deepEqual(p.mem[key], { v: -27, kind: 'broken', day: 9 });
  assert.match(M.because(open, 'sorim', 'mudang', 'tense'), /약속/);
  const root = M.natureOf(open, 'sorim', 'mudang') - 27;
  p.ties[key] = 90;
  for (let day = 3; day <= 600; day += 3) M.settle(open, day, () => 0);
  assert.equal(p.ties[key], root);
});

test('a broken word and a war turn others away', () => {
  const { open } = copy().story;
  const p = open.powers;
  for (const id of ['clan', 'namgung', 'pacheon', 'gaebang']) p.f[id].gone = null;
  p.ties[M.pairOf('corp', 'clan')] = 0;
  M.takeSides(open, 'broken', 'corp', 'agency', P.warm);
  assert.equal(p.ties[M.pairOf('corp', 'clan')], -M.MIND.SPREAD);
  p.pacts = [M.pairOf('pacheon', 'namgung')];
  p.ties[M.pairOf('gaebang', 'namgung')] = 0;
  M.takeSides(open, 'war', 'gaebang', 'pacheon', P.warm);
  assert.equal(p.ties[M.pairOf('gaebang', 'namgung')], -M.MIND.SIDES);
});

test('a deed for one pleases its friends and angers its enemies, and is remembered', () => {
  const state = copy();
  const { open } = state.story;
  const p = open.powers;
  for (const f of state.factions) f.rep = 0;
  if (p.f.market) p.f.market.gone = null; // the 90-day world can lose 붉은 시장 now that 야미카게 joins the simulation
  for (const key of Object.keys(p.ties)) if (key.split('|').includes('haegeum')) p.ties[key] = 0;
  p.ties[M.pairOf('haegeum', 'bongma')] = -60;
  p.ties[M.pairOf('haegeum', 'market')] = 60;
  const before = Object.fromEntries(state.factions.map(f => [f.id, f.rep]));
  const of = id => state.factions.find(f => f.id === id);
  of('haegeum').rep = 12;
  const told = M.ripple(state, before, 30, '봉인을 열어 주었다');
  assert.deepEqual([of('bongma').rep, of('market').rep, told.length], [-3, 3, 2]);
  assert.match(M.mindOf(open, 'haegeum', id => CARDS[id]?.name || id).mine[0], /30일째 봉인을 열어/);
  const quiet = Object.fromEntries(state.factions.map(f => [f.id, f.rep]));
  of('haegeum').rep += 2;
  assert.deepEqual(M.ripple(state, quiet, 31), []);
});

test('a power written by the author reads its own card and goes to work by itself', () => {
  const own = readCard(NEW);
  assert.ok(own.wants.includes('land') && own.wants.includes('money') && own.hates.includes('secret') && !own.wants.includes('secret') && own.isGuess);
  assert.deepEqual(readCard({ ...NEW, want: '사람, 의리', hate: '피', temper: '의리 있다' }), { name: '묵룡회', wants: ['people', 'honor'], hates: ['blood'], temper: 'loyal', isGuess: false });
  const { cast, problems } = checkCast({ ...emptyCast(), factions: [NEW] });
  assert.deepEqual(problems, []);
  assert.equal(CAST_MOST.factions, 30);
  assert.ok(checkCast({ ...emptyCast(), factions: [{ ...NEW, name: '패천문' }] }).problems.length, 'a name that is taken');
  const state = copy();
  const held = state.story.open;
  held.war.cities = {};
  O.syncCast(state, cast, 3);
  const id = held.cast.factions[0].id;
  assert.ok(O.powerIds(held).includes(id));
  P.powersOf(held, O.powerIds(held));
  assert.equal(M.homeCity(held, id), 'KR4');
  assert.ok(held.powers.ties[M.pairOf(id, 'pacheon')] < 10);
  assert.ok(powerMap(state).seats.some(s => s.id === id && s.city.id === 'KR4'));
  const preview = M.previewOf(NEW);
  assert.ok(preview.foes.length && preview.wants.includes('땅'));
});

test('the AI hears what the house it is in wants, and colors never repeat', () => {
  const state = copy();
  const { open } = state.story;
  open.event = null;
  open.spot = open.made.find(m => m.faction === 'cheonsan').id;
  O.refresh(state);
  const world = adventureWorld(WORLDS.find(w => w.id === 'seven-souls'), state);
  assert.match(openDirective(world, state, { kind: 'open', act: { type: 'free' }, fx: {}, tell: '', success: true }, null), /천산문의 속내/);
  const colors = Object.values(powerColors([...Object.keys(CARDS), 'w-a', 'w-b', 'w-c', 'w-d']));
  assert.equal(new Set(colors).size, colors.length);
  assert.ok(colors.every(c => /^#[0-9a-f]{6}$/i.test(c)));
});
