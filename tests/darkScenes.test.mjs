import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DARK_AFTER, DARK_BEASTS, DARK_LINES, darkResult } from '../js/core/darkScenes.js';
import { CREATURES, CREATURE_WAYS } from '../js/core/earthLife.js';
import { WORLDS } from '../js/worlds.js';
import { fill } from '../js/core/particles.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import { refresh } from '../js/core/openWorld.js';

const all = [...DARK_LINES.flatMap(l => [l.won, l.lost]), ...Object.values(DARK_BEASTS), ...Object.values(DARK_AFTER).flat()].filter(Boolean);
const source = readdirSync('js/core').filter(f => f.endsWith('.js') && f !== 'darkScenes.js').map(f => readFileSync(`js/core/${f}`, 'utf8')).join('\n');

test('every dark line belongs to a way that is really offered', () => {
  for (const l of DARK_LINES) assert.ok(source.includes(l.key), l.key);
  for (const name of Object.keys(DARK_BEASTS)) assert.ok(CREATURES.some(c => c.name === name), name);
  assert.equal(Object.keys(DARK_BEASTS).length, CREATURES.length);
  assert.equal(new Set(DARK_LINES.map(l => l.key)).size, DARK_LINES.length);
});

test('no line hurts a child, names the daughter in a wound or shows what is never shown', () => {
  for (const text of all) assert.doesNotMatch(text, /자살|자해|목을 맨|강간|겁탈|알몸|인육|식인|고문|윤대성/, text);
  for (const text of all.filter(t => /아이|수정이|다온/.test(t))) assert.match(text, /눈을 가리고 이름을 묻는다|아이를 집에 보냈다|수정이의 얼굴이 떠오르는데/, text);
});

test('the darkness that was chosen decides which words are told', () => {
  const event = { type: 'creature', title: '되돌아온 개', foe: { name: '되돌아온 개' } };
  const way = { path: 'demon', duel: true, text: '되돌아온 개를 정면에서 쓰러뜨린다.' };
  const tell = (level, success = true, more = {}) => darkResult({ event, way, success, first: '처음 글', level, ...more });
  assert.equal(tell('soft'), '처음 글');
  assert.equal(tell('dark'), DARK_BEASTS['되돌아온 개']);
  assert.match(tell('dark', false), /되돌아온 개가/);
  assert.ok(tell('grim', true, { number: 0.99 }).endsWith(DARK_AFTER.creature.at(-1)));
  assert.equal(tell('grim', false), tell('dark', false)); // Nothing is added to a fight that was lost
  assert.equal(darkResult({ event, way: { path: 'human', text: '모르는 길' }, success: true, first: '처음 글' }), '처음 글');
  for (const l of DARK_LINES) for (const success of [true, false]) {
    const text = l.key.replace(/\{[^}]*\}/g, '낯선 것');
    const told = darkResult({ event: { type: 'sect', title: '낯선 것' }, way: { path: 'angel', text }, success, first: '처음 글' });
    assert.doesNotMatch(told, /[{}]|undefined/, l.key);
    assert.equal(told === '처음 글', !(success ? l.won : l.lost), l.key);
  }
});

test('a fight in the game is told in the chosen darkness, and the numbers stay the same', () => {
  const play = (dark, d20) => {
    let seed = 9;
    const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const world = newOpenGame(WORLDS[0], rng);
    const cls = world.origins[0].classes[0];
    const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
    const beast = CREATURES[4];
    const w = CREATURE_WAYS.find(x => x.path === 'demon');
    const words = { n: beast.name };
    Object.assign(state.story.open, { piece: null, quiet: 9, hours: 40, dark, event: { type: 'creature', title: beast.name, text: beast.look, tries: 0, beast: null, foe: { id: 'f', name: beast.name, stats: { PWR: 10 } }, ways: [{ ...w, dc: 10, text: fill(w.text, words), win: fill(w.win, words), lose: fill(w.lose, words) }] } });
    refresh(state);
    const now = adventureWorld(WORLDS[0], state);
    const meta = state.story.open.scene.choices.find(c => c.way === 0);
    const roll = { outcome: d20 > 10 ? 'success' : 'fail', outcomeLabel: '판정', statKey: 'PWR', d20, modifier: 0, total: d20, dc: 10 };
    const outcome = generateOfflineOutcome(now, state, meta.text, meta, roll);
    const next = executeTurnCommit(state, now, { turnId: 't', actionText: meta.text, roll, outcome, choiceMeta: meta }).state;
    return { next, text: outcome.narrative };
  };
  const [soft, dark, grim] = ['soft', 'dark', 'grim'].map(d => play(d, 15));
  assert.doesNotMatch(soft.text, /퍼석/);
  assert.match(dark.text, /퍼석/);
  assert.ok(grim.text.length > dark.text.length);
  for (const x of [dark, grim]) for (const key of ['gold', 'hp', 'turn', 'stability']) assert.equal(x.next[key], soft.next[key], key);
  assert.match(play('dark', 3).text, /알아챘을 때는/);
});
