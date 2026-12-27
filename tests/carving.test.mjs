import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { autoMeeting, bindingStatus, drink } from '../js/core/soulBinding.js';
import { HEART_ARTS } from '../js/core/heartArts.js';
import * as C from '../js/core/carving.js';
import * as O from '../js/core/openWorld.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
function turn(state, meta, roll = WIN) {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state;
}
const artOf = grade => HEART_ARTS.find(a => a.grade === grade && a.line === 'jeong');
/** Walking with 서민재, who trusts the hero, knowing these arts to the full. */
function together(...arts) {
  const rng = rngOf(5);
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  let state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  while (state.story.open.piece !== null) { state = turn(state, state.choices[0]); while (bindingStatus(state)) state = autoMeeting(state, rng); }
  Object.assign(state.story.open, { spot: 'dongseong', event: null, quiet: 9, hours: 40, companions: ['minjae'] });
  state.npcs.find(n => n.id === 'minjae').trust = 80;
  state.hp = state.maxHp = 200;
  state.mp = state.maxMp = Math.max(75, state.maxMp);
  const main = HEART_ARTS.find(a => a.grade === 'low' && a.line === 'do');
  state.story.hearts = { main: main.id, known: [main.id, ...arts.map(a => a.id)], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stages: Object.fromEntries(arts.map(a => [a.id, { n: a.stages, points: 0 }])) };
  O.refresh(state);
  return state;
}
const said = state => state.log.filter(l => l.type === 'system').at(-1)?.deltas.map(d => d.label).join(' | ') || '';
const later = (state, days) => { state.story.open.hours += days * 24; state.story.open.event = null; state.story.open.quiet = 9; return state; };

test('a light art costs only blood, stays with the giver and makes the companion a better help', () => {
  const art = artOf('low');
  let state = together(art);
  const act = C.carveChoice(state, { art: art.id, to: 'minjae' });
  assert.ok(!act.blocked && act.dc >= 11);
  state = turn(state, act);
  assert.doesNotMatch(said(state), /최대 공력 -/);
  assert.ok(state.story.hearts.known.includes(art.id));
  assert.match(O.helpFrom(state, act.stat).label, /새긴/);
  assert.equal(O.helpFrom(state, act.stat).by, C.CARVE.low.by);
  assert.match(C.carvingWords(state), /서민재/);
  assert.ok(C.carveChoice(later(state, 1), { art: art.id, to: 'minjae' }).blocked, 'one engraving for one person');
  state.story.open.companions = [];
  assert.equal(C.carvedHelp(state, [], act.stat), null);
});

test('a failed engraving costs half the blood and nothing else', () => {
  const art = artOf('mid');
  const before = together(art);
  const state = turn(before, C.carveChoice(before, { art: art.id, to: 'minjae', memory: 'drawing' }), LOSS);
  assert.match(said(state), /새기는 값: 체력 -8/);
  assert.doesNotMatch(said(state), /최대 공력 -|떼어 준 기억/);
  assert.deepEqual(C.giftsNow(state), []);
  assert.equal(C.memoriesLeft(state).length, 3);
});

test('a high art goes over whole, takes a memory, and the memory is told back later', () => {
  const art = artOf('high');
  let state = together(art);
  assert.match(C.carveChoice(state, { art: art.id, to: 'minjae' }).blocked, /기억/);
  state.story.bond = 50;
  const act = C.carveChoice(state, { art: art.id, to: 'minjae', memory: 'ramen' });
  state = turn(state, act);
  assert.match(said(state), new RegExp(`최대 공력 -${C.CARVE.high.maxMp}`));
  assert.ok(!state.story.hearts.known.includes(art.id) && state.story.hearts.gone.includes(art.id));
  assert.equal(C.giftsNow(state)[0].by, 3);
  assert.equal(C.giftsNow(state)[0].took, 6);
  assert.match(C.carvingWords(state), /떠올리지 못한다/);
  const bond = later(state, C.CARVE_RULES.BACK_DAYS).story.bond;
  const talk = { text: '서민재에게 말을 건다.', tag: 'open', act: { type: 'talk', who: 'minjae' }, roll: false, stat: 'INF', dc: 10 };
  state = turn(state, talk);
  assert.ok(C.giftsNow(state)[0].isBack, said(state));
  assert.ok(state.story.bond >= bond + 6);
  assert.match(state.log.map(l => l.text || '').join('\n'), /돌아온 기억/);
});

test('the strongest engraving ends the art of engraving, and the art in use cannot be given whole', () => {
  const art = artOf('peak');
  let state = together(art);
  const mine = structuredClone(state);
  mine.story.hearts.main = art.id;
  assert.match(C.carveChoice(mine, { art: art.id, to: 'minjae', memory: 'office' }).blocked, /쓰고 있는|깊이 익힌/);
  state = turn(state, C.carveChoice(state, { art: art.id, to: 'minjae', memory: 'office' }));
  assert.match(C.carveBlocked(later(state, 2)), /심맥/);
});

test('a servant grows stronger, asleep or awake', () => {
  const art = artOf('low');
  for (const awake of [true, false]) {
    let state = together(art);
    const skill = { name: '그림자 손', baseId: 'x', stat: 'STR', bonus: 2, mpCost: 5, desc: '', price: {}, priceText: '대가 없음' };
    state.story.souls.servants.push({ id: 'soul-t', name: '우물지기', size: 'small', awake, skill: awake ? null : skill });
    if (awake) state.skills.push({ ...skill, id: 'soul-t', servant: 'soul-t', soul: true, owner: '우물지기' });
    state = turn(state, C.carveChoice(state, { art: art.id, to: 'soul-t' }));
    const now = awake ? state.skills.find(s => s.servant === 'soul-t') : state.story.souls.servants.at(-1).skill;
    assert.equal(now.bonus, 3);
    assert.equal(C.carvedHelp(state, ['minjae'], 'STR'), null);
  }
});

test('children, strangers and shallow arts are left out, and a forged act does nothing', () => {
  const art = artOf('mid');
  const state = together(art);
  const minjae = state.npcs.find(n => n.id === 'minjae');
  const forged = { text: '새긴다', tag: 'open', act: { type: 'carve', art: art.id, to: 'minjae', memory: null }, stat: 'INF', dc: 5 };
  minjae.trust = 30;
  assert.deepEqual(C.giftsNow(turn(state, forged)), []);
  minjae.trust = 80;
  state.story.hearts.stages[art.id].n = 1;
  assert.deepEqual(C.giftsNow(turn(state, forged)), []);
  minjae.role = '열두 살 소년';
  assert.deepEqual(C.receivers(state).filter(r => r.id === 'minjae'), []);
  state.story.open.companions = ['sujeong'];
  assert.deepEqual(C.receivers(state).filter(r => r.kind === 'friend'), []);
});

test('no engraving takes more 공력 than the hero can live with', () => {
  const art = artOf('sole') || HEART_ARTS.find(a => a.grade === 'sole');
  const state = together(art);
  state.maxMp = C.CARVE_RULES.LEAST_MP + 3;
  assert.equal(C.carveCost(state, art, 'office').maxMp, 3);
  assert.ok(C.carveCost(state, art, 'drawing').by <= C.CARVE_RULES.MOST);
});

test('going home means the hero\'s own room, and never makes a place called home', () => {
  const state = together(artOf('low'));
  const read = text => O.readAct(state, text).act;
  assert.deepEqual(read('집으로 간다.'), { type: 'go', spot: 'home' });
  assert.equal(read('일단 집으로 돌아간다.').spot, 'home');
  assert.equal(read('서문시장으로 간다.').spot, 'seomun');
  for (const text of ['밖으로 간다.', '대구로 간다.', '안으로 들어간다.']) assert.ok(!read(text).name && read(text).type !== 'go', text);
  assert.equal(read('박말순 집으로 간다.').spot === 'home', false);
  state.story.open.spot = 'home';
  assert.notEqual(read('집으로 간다.').type, 'go');
});
