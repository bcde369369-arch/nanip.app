import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { weighAction } from '../js/core/contest.js';
import * as O from '../js/core/openWorld.js';
import { DEEP, DEEP_DOOR, DEEP_ROOMS } from '../js/core/deepStory.js';
import { DEMONS, DEMON_IDS, DEMON_RANKS, GIFTS, WHOLE, demonArt, demonLook, demonNamed, demonWords } from '../js/core/demons.js';
import { demonDid, demonPress } from '../js/core/demonGrowth.js';
import { bindingDirective, drink, letGo, rankOfServant } from '../js/core/soulBinding.js';
import { bodyOf, creatureStatus, growCalled, shareWound } from '../js/core/servantBody.js';
import { lookOf } from '../js/core/creatureLook.js';

const base = WORLDS[0];
const rngOf = seed => { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'SNS', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'critical_fail', outcomeLabel: '대실패', d20: 1, total: 1 };
function start(demon, seed = 3) {
  const rng = rngOf(seed);
  const world = newOpenGame(base, rng, { isDeep: true, demon });
  const cls = world.origins[0].classes[0];
  return settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), demon, rng), world);
}
function turn(state, text, luck, meta) {
  const world = adventureWorld(base, state);
  const read = O.readAct(state, text, meta);
  const roll = read.roll === false ? null : luck;
  return executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: text, roll, outcome: generateOfflineOutcome(world, state, text, read, roll), choiceMeta: read }).state;
}
const go = (state, path, luck = WIN) => { const c = state.choices.find(x => x.path === path) || state.choices[0]; return turn(state, c.text, luck, c); };
const told = state => state.log.map(l => l.text || '').join('\n');
const above = id => { let s = start(id); for (let i = 0; i < 24 && s.story.open.piece !== null; i += 1) s = go(s, 'human'); return s; };

test('whoever is chosen comes out as the first servant, at the first level and with its own power', () => {
  for (const id of DEMON_IDS) for (let seed = 1; seed <= 12; seed += 1) {
    const s = start(id, seed);
    const [first, ...more] = s.story.souls.servants;
    assert.ok(first.name === DEMONS[id].name && first.awake && !more.length && s.skills.length === 1);
    assert.ok(s.skills[0].demon === id && s.skills[0].name === DEMONS[id].power && s.skills[0].power === 'ghost' && s.skills[0].stat === DEMONS[id].stat);
    assert.ok(DEMON_RANKS.some(r => r.id === s.skills[0].rank) && s.skills[0].bonus >= 3 && s.skills[0].bonus <= 14, String(s.skills[0].bonus));
    assert.equal(s.story.adventure.v, 6);
    assert.equal(creatureStatus(s, s.skills[0]).level, 1);
    assert.equal(rankOfServant(first), '고대 악마');
    assert.ok(told(s).includes(DEMONS[id].comes) && s.log.some(l => l.type === 'picture'));
    assert.match(told(s), /당신은 같은 곳을 돌고 있다/);
    assert.doesNotMatch(told(s), /\{|undefined|NaN/);
  }
});

test('each has words of its own in every room, and nothing is left unfilled whether all goes well or badly', () => {
  for (const id of DEMON_IDS) for (const luck of [WIN, LOSS]) for (const path of ['angel', 'human']) {
    let s = start(id, 7);
    const seen = [];
    for (let i = 0; i < 30 && s.story.open.piece !== null; i += 1) {
      const { event } = s.story.open;
      if (!seen.includes(event.room)) seen.push(event.room);
      assert.doesNotMatch(event.text + JSON.stringify(event.ways), /\{[종곁]|undefined/);
      s = go(s, path, luck);
    }
    assert.deepEqual(seen, DEEP_ROOMS);
    assert.equal(s.story.open.piece, null);
    assert.doesNotMatch(told(s), /\{[종곁]|undefined|NaN/);
  }
  for (const id of DEMON_IDS) for (const [room, words] of Object.entries(DEMONS[id].rooms)) {
    const { text, ways } = DEEP[room] || DEEP_DOOR;
    const all = [text, ...ways.map(w => w.win)].map(t => demonWords(id, room, t)).join('\n');
    for (const [key, line] of Object.entries(words)) if (key !== 'lose') assert.ok(all.includes(line), `${id} ${room} ${key}`);
  }
});

test('the four powers each do one thing more, and none of them is far ahead', () => {
  const [v, g, n, k] = DEMON_IDS.map(above);
  assert.deepEqual(demonDid(v, v.skills[0], false, -6), { hpDelta: -6 - GIFTS.reckless, deltas: demonDid(v, v.skills[0], false, -6).deltas });
  assert.equal(demonDid(v, v.skills[0], true, 0).hpDelta, 0);
  assert.equal(shareWound(g, g.skills[0], -9).hpDelta, -3);
  assert.equal(shareWound(v, v.skills[0], -9).hpDelta, -5);
  n.hp = 50;
  demonDid(n, n.skills[0], true, 0);
  assert.equal(n.hp, 50 + GIFTS.stitch);
  n.hp = n.maxHp;
  assert.ok(!demonDid(n, n.skills[0], true, 0).deltas.length && n.hp === n.maxHp);
  assert.deepEqual(demonPress(k), []);
  demonDid(k, k.skills[0], true, 0);
  k.turn += 1;
  assert.equal(demonPress(k)[0].by, GIFTS.tip);
  const world = adventureWorld(base, k);
  const now = weighAction(world, k, '주위를 살핀다', { stat: 'SNS', dc: 12 }).bonus;
  k.turn += 1;
  assert.equal(now - weighAction(world, k, '주위를 살핀다', { stat: 'SNS', dc: 12 }).bonus, GIFTS.tip);
});

test('they grow by souls, look their part, and are whole only at the hundredth level', () => {
  const s = above('gramorr');
  const who = s.story.souls.servants[0];
  who.lv = 4; who.xp = 0;
  const { max } = bodyOf(s, who);
  const { text } = growCalled(s, () => 60);
  assert.equal(who.lv, 5);
  assert.ok(bodyOf(s, who).max > max && text.includes(DEMONS.gramorr.looks[1]));
  for (const id of DEMON_IDS) {
    assert.equal(demonNamed(DEMONS[id].name), id);
    assert.equal(DEMONS[id].looks.length, 7);
    assert.equal(lookOf(DEMONS[id].name, 1).about, DEMONS[id].looks[0]);
    assert.equal(demonLook(id, WHOLE - 1).src, demonLook(id, 1).src);
    assert.notEqual(demonLook(id, WHOLE).src, demonLook(id, 1).src);
    assert.equal(demonLook(id, WHOLE).next, null);
    for (const src of [...Object.values(demonArt(id)), demonLook(id, 1).src, demonLook(id, WHOLE).src]) assert.ok(existsSync(new URL(`..${src.split('?')[0]}`, import.meta.url)), src);
  }
  assert.equal(demonNamed('무당'), null);
});

test('the AI is told how the demon behaves while it is out, and it leaves in its own way', () => {
  for (const id of DEMON_IDS) {
    const s = above(id);
    assert.ok(bindingDirective(s).includes(DEMONS[id].mind));
    assert.ok(adventureWorld(base, s).story.about.includes(`${DEMONS[id].name}`));
    s.story.open.event = null;
    const after = letGo(s, 's0');
    if (after !== s) assert.ok(told(after).includes(DEMONS[id].farewell));
  }
});
