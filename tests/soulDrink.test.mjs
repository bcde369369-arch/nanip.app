import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { actOnSoul, bindingActions, bindingStatus, drink, LEARNED, learnedNow, takeFallen } from '../js/core/soulBinding.js';
import { WILD_SOULS } from '../js/core/wildSouls.js';
import { BOTTLE_PROLOGUE } from '../js/core/oldManScenes.js';
import * as D from '../js/core/soulDrink.js';
import * as O from '../js/core/openWorld.js';

const rngOf = seed => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
const dice = d20 => () => (d20 - 0.5) / 20;
const labels = r => r.deltas.map(d => d.label).join(' | ');
const lastLabels = s => s.log.filter(l => l.deltas).at(-1).deltas.map(d => d.label).join(' | ');
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'PWR', d20: 15, modifier: 0, total: 15, dc: 10 };
function act(state, choice, roll = WIN) {
  const world = adventureWorld(WORLDS[0], state);
  const m = O.readAct(state, choice.text, choice);
  const used = m.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: choice.text, choiceMeta: m, roll: used, outcome: generateOfflineOutcome(world, state, choice.text, m, used) }).state;
}
function begin(seed = 5) {
  const rng = rngOf(seed);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
}
const DOG = { name: '되돌아온 개', stats: { PWR: 13, AGI: 15, VIT: 12, ARC: 10, SNS: 17, INF: 9 }, faction: '게이트 너머' };
const KILLER = { name: '검은 두루마기', stats: { PWR: 15, AGI: 13, VIT: 14, ARC: 10, SNS: 12, INF: 11 }, faction: '비급을 노리는 사람' };

test('the prologue shows the status, and the game starts with the one soul of the heap', () => {
  assert.match(BOTTLE_PROLOGUE.at(-1), /\[ 윤대성 \]\n귀력 100\n공력 0\n마력 0\n흡수한 혼 0\n묶은 종 0 \/ 7\n깨어난 힘 \?\?\?/);
  const s = begin();
  assert.equal(s.xp, 1);
  assert.equal(LEARNED(s), '흡수한 혼');
  assert.ok(s.log.some(l => /물음표 셋이/.test(l.text || '')));
  assert.equal(learnedNow(s, 35), 0);
  assert.deepEqual([learnedNow({}, 35), LEARNED({})], [35, 'XP'], 'a fixed story keeps its own way');
});

test('what falls is read from the event: beasts, the strong, people, and those who live on', () => {
  const beast = D.fallenOf({ type: 'creature', foe: DOG }, null, 'demon');
  assert.deepEqual([beast.part, beast.ask, beast.human, beast.beast], [1, false, false, true]);
  assert.equal(D.fallenOf({ type: 'creature', foe: DOG }, null, 'angel').part, 0.5);
  assert.equal(D.fallenOf({ type: 'creature', foe: DOG }, null, 'watcher').part, 0.3);
  assert.deepEqual([D.fallenOf({ type: 'siege', foe: DOG }, {}, 'demon').ask, D.fallenOf({ type: 'siege', foe: DOG }, { leave: true }, 'watcher')], [true, null]);
  assert.equal(D.fallenOf({ type: 'creature', level: 5, foe: DOG }, null, 'demon').size, 'king');
  const man = D.fallenOf({ type: 'hunter', foe: KILLER }, null, 'demon');
  assert.deepEqual([man.human, man.ask], [true, true]);
  assert.equal(D.fallenOf({ type: 'hunter', foe: KILLER }, null, 'human').ask, false);
  const wraith = D.fallenOf({ type: 'creature', wraith: true, foe: DOG }, null, 'demon');
  assert.deepEqual([wraith.part, wraith.ask], [0.5, false], 'one who was lost is only sent off');
  const boss = D.fallenOf({ type: 'sectCore', foe: KILLER }, null, 'demon');
  assert.deepEqual([boss.part, boss.ask], [0.5, false], 'they live on');
});

test('a beast is drunk at once, and the same kind feeds less and less', () => {
  const s = begin();
  const fallen = D.fallenOf({ type: 'creature', foe: DOG }, null, 'demon');
  const got = Array.from({ length: 12 }, () => { const r = takeFallen(s, fallen, true); return [Number(r.deltas[0].label.match(/\+(\d+)/)[1]), r.text]; });
  assert.equal(got[0][0], fallen.worth);
  assert.match(got[0][1], /되돌아온 개/);
  assert.equal(got[1][1], '', 'told once');
  assert.ok(got[5][0] < got[1][0]);
  assert.equal(got[11][0], Math.round(fallen.worth * D.TIRES.least));
  assert.ok(s.level > 1 && s.powers.ghost.max > 100);
  assert.equal(bindingStatus(s), null);
  for (let i = 0; i < 80; i++) D.countDrunk(s.story.souls, `k${i}`);
  assert.equal(Object.keys(s.story.souls.drunk).length, D.TIRES.kinds);
});

test('the soul of a person always waits for an answer, and drinking it costs', () => {
  const s = begin();
  const fallen = D.fallenOf({ type: 'hunter', foe: KILLER }, null, 'demon');
  assert.match(labels(takeFallen(s, fallen, true)), /두루마기의 혼이 남았다/);
  assert.equal(s.xp, 1, 'nothing before the answer');
  const ids = bindingActions(s).map(a => a.id);
  for (const id of ['bind', 'absorb', 'release']) assert.ok(ids.includes(id), id);
  assert.match(bindingActions(s).find(a => a.id === 'absorb').hint, /잠식 \+4/);
  s.story.bond = 50;
  const eaten = s.story.hearts?.eaten || 0;
  const drunk = actOnSoul(s, 'absorb').state;
  assert.match(lastLabels(drunk), /흡수한 혼 \+158/);
  assert.equal(drunk.story.bond, 48);
  assert.equal(drunk.story.hearts.eaten, eaten + 4);
  const sent = actOnSoul(s, 'release').state;
  assert.match(lastLabels(sent), /흡수한 혼 \+53/);
  assert.equal(sent.story.bond, 50);
  assert.equal(actOnSoul({ ...s, mp: s.maxMp }, 'bind', dice(20)).state.story.souls.servants[0].name, '검은 두루마기의 혼');
  const full = structuredClone(s);
  full.story.hearts = { ...drunk.story.hearts, eaten: 98 };
  assert.equal(actOnSoul(full, 'absorb').state.story.hearts.eaten, 99, 'a drink alone never takes the body');
});

test('when no soul can stand up now, a person is not drunk unasked', () => {
  const s = begin();
  const r = takeFallen(s, D.fallenOf({ type: 'hunter', foe: KILLER }, null, 'demon'), false);
  assert.match(labels(r), /\+53 · 그 자리에 남은 넋/);
  assert.equal(bindingStatus(s), null);
});

test('a big soul has to be weakened before it can be drunk', () => {
  const s = begin();
  takeFallen(s, D.fallenOf({ type: 'siege', foe: DOG }, {}, 'demon'), true);
  assert.ok(!bindingActions(s).find(a => a.id === 'absorb').blocked, 'it was just beaten');
  s.story.souls.now.weak = null;
  assert.equal(bindingActions(s).find(a => a.id === 'absorb').blocked, true);
  assert.equal(actOnSoul(s, 'absorb').event, null);
});

test('souls never run out: once all of the road are met, the beasts themselves stay', () => {
  const s = begin();
  s.story.souls.seen = Object.values(WILD_SOULS).flat().map(w => w.name);
  let stood = 0;
  for (let i = 0; i < 60; i++) {
    s.turn = i;
    takeFallen(s, D.fallenOf({ type: 'creature', foe: DOG }, null, 'demon'), true);
    if (bindingStatus(s)) { stood += 1; assert.equal(bindingStatus(s).soul.name, '되돌아온 개의 혼'); s.story.souls.now = null; }
  }
  assert.ok(stood > 5 && stood < 35, stood);
});

test('in play: a beaten creature feeds the hero in the same turn, also in an old save', () => {
  const fresh = seed => {
    let x = begin(seed);
    while (x.story.open.piece !== null) x = act(x, x.choices[0]);
    x.story.souls.now = null;
    delete x.story.souls.drunk;
    return x;
  };
  let seed = 9;
  let s = fresh(seed);
  let fights = 0;
  for (let i = 0; i < 400 && !fights; i++) {
    if (!s.choices.length) s = fresh(seed += 2); // This walk came to the end of its story before it met a creature
    if (bindingStatus(s)) { s = actOnSoul(s, bindingActions(s).some(a => a.id === 'release') ? 'release' : 'spill').state; continue; }
    const isBeast = s.story.open.event?.type === 'creature' && !s.story.open.event.wraith;
    const c = (isBeast && s.choices.find(x => x.path === 'demon')) || s.choices[(i * 5 + (i >> 2)) % s.choices.length];
    const isKill = isBeast && c.path === 'demon';
    s = act(s, c);
    if (isKill && !s.story.open.event) { fights += 1; assert.ok(s.log.filter(l => l.deltas).slice(-2).some(l => l.deltas.some(d => /^흡수한 혼 \+\d+ · /.test(d.label)))); }
  }
  assert.equal(fights, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
