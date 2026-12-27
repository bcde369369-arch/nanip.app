import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as M from '../js/core/magic.js';
import * as O from '../js/core/openWorld.js';
import * as P from '../js/core/powers.js';

const rngOf = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Out of the tomb, standing at a place, with an ability of this kind. */
function at(spot, kind = 'summon') {
  for (let seed = 7919; ; seed += 7919) {
    const rng = rngOf(seed);
    const world = newOpenGame(WORLDS[0], rng);
    const cls = world.origins[0].classes[0];
    const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', () => 0.3), world);
    if (state.skills[0].kind !== kind) continue;
    Object.assign(state.story.open, { spot, piece: null, event: null, quiet: 9, hours: 40 });
    state.gold = 500;
    O.refresh(state);
    return state;
  }
}
const spotOf = state => adventureWorld(WORLDS[0], state).locations.find(l => l.id === state.locationId) || null;
const here = state => ({ id: state.story.open.spot, gate: ['dongseong', 'hangang', 'ridge'].includes(state.story.open.spot), faction: spotOf(state)?.faction });
const roll = outcome => ({ outcome, d20: 15, total: 20, dc: 10, mod: 0, statKey: 'ARC' });
const turn = (state, choice, outcome = 'success') => {
  const world = adventureWorld(WORLDS[0], state);
  const r = choice.roll === false ? null : roll(outcome);
  return executeTurnCommit(state, world, { turnId: `m${state.turn}`, actionText: choice.text, roll: r, skillId: choice.skillId, choiceMeta: choice, outcome: generateOfflineOutcome(world, state, choice.text, choice, r) }).state;
};
const calm = state => { state.story.open.event = null; state.story.open.quiet = 9; state.story.souls.now = null; return state; };
const said = state => state.log.filter(l => l.type === 'system').at(-1).deltas.map(d => d.label).join(' | ');
const withBook = (state, id, noted) => { state.story.magic = { books: [{ id, noted }], taught: [], casts: 0, looks: 0 }; return state; };

test('there are 24 spells, six of each grade, all with their own name', () => {
  assert.equal(new Set(M.SPELLS.map(s => s.name)).size, 24);
  for (const grade of [0, 1, 2, 3]) assert.equal(M.SPELLS.filter(s => s.grade === grade).length, 6);
  for (const s of M.SPELLS) assert.ok(['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'].includes(s.stat) && s.path && s.does.endsWith('다'), s.name);
});

test('the first book opens 마력 and gives a spell that can be used at once', () => {
  const start = withBook(at('home'), 'm1');
  assert.equal(P.amountOf(start, 'mana').max, 0);
  const next = turn(start, M.readChoice(start));
  assert.deepEqual([P.amountOf(next, 'mana').max >= 50, next.story.magic.books.length], [true, 0]);
  const spell = M.knownSpells(next)[0];
  assert.equal(spell.name, '불씨 던지기');
  assert.ok(P.canPay(next, spell, spell.mpCost));
  assert.match(said(next), /새 마법: 불씨 던지기 \| 마력이 열림 · 50/);
  calm(next).story.magic.books.push({ id: 'm2' });
  assert.match(M.readChoice(next).blocked, /오늘은/);
  assert.equal(start.skills.length, 1, 'the given state is untouched');
});

test('a failed reading hurts a little, keeps the book and waits for the next day', () => {
  const start = withBook(at('home'), 'm1');
  const next = turn(start, M.readChoice(start), 'fail');
  assert.ok(!M.knownSpells(next).length && next.story.magic.books.length === 1 && next.hp < start.hp);
  assert.ok(M.readChoice(calm(next)).blocked);
  next.story.open.hours += 24;
  assert.equal(M.readChoice(next).dc, M.readChoice(start).dc - M.MAGIC_RULES.TRIED);
});

test('a deeper book needs more 마력, and notes in the margin make it easier', () => {
  const state = at('home', 'magic');
  assert.match(M.readChoice(withBook(state, 'm7')).blocked, /70/);
  P.widenPower(state, 'mana', 20);
  const plain = M.readChoice(withBook(state, 'm7'));
  const noted = M.readChoice(withBook(state, 'm7', true));
  assert.equal(plain.dc - noted.dc, M.MAGIC_RULES.NOTED);
});

test('마력 grows by gathering once a day at a gate, and by use', () => {
  const state = at('dongseong', 'magic');
  assert.ok(M.gatherChoice(at('home', 'magic'), { id: 'home' }).blocked);
  assert.match(M.gatherChoice(at('dongseong'), here(state)).blocked, /열리지/);
  const next = turn(state, M.gatherChoice(state, here(state)));
  assert.match(said(next), new RegExp(`최대 마력 \\+${M.MAGIC_RULES.GATHER}`));
  assert.match(M.gatherChoice(calm(next), here(next)).blocked, /이미/);
  let s = at('home', 'magic');
  const [gift] = s.skills;
  const max = P.amountOf(s, 'mana').max;
  const level = s.level;
  for (let i = 0; i < 3; i++) { calm(s); P.changePower(s, 'mana', 999); s.xp = 0; s = turn(s, { skillId: gift.id, mpCost: 5, stat: gift.stat, dc: 10, tag: 'fight', text: '힘을 쓴다.' }); }
  assert.equal(P.amountOf(s, 'mana').max, max + M.MAGIC_RULES.CAST + (s.level - level) * 10);
});

test('the red market seldom has a book for money, and never the highest', () => {
  const state = at('seomun');
  assert.equal(M.booksOnSale(state, here(state)), null, 'nobody who does not know sees them');
  state.story.trade = { heard: 'dusik' };
  state.gold = 5000000;
  const { open } = state.story;
  let weeks = 0;
  for (open.seed = 1; open.seed <= 400; open.seed++) weeks += M.booksOnSale(state, here(state)).length > 0;
  assert.ok(weeks > 0 && weeks < 80, `${weeks} of 400`);
  for (open.seed = 1; M.booksOnSale(state, here(state)).length < 2;) open.seed += 1;
  const sale = M.booksOnSale(state, here(state));
  assert.equal(sale[0].spell.grade, 0);
  assert.ok(sale.every(b => b.price >= 10000));
  const next = turn(state, M.buyChoice(state, here(state), sale[0].spell.id));
  assert.equal(next.gold, state.gold - sale[0].price);
  assert.deepEqual(next.story.magic.books.map(b => b.id), [sale[0].spell.id]);
  assert.ok(!M.booksOnSale(calm(next), here(next)).some(b => b.spell.id === sale[0].spell.id));
  state.gold = 1;
  assert.match(M.buyChoice(state, here(state), sale[0].spell.id).blocked, /값/);
  assert.ok(M.buyChoice(at('home'), { id: 'home' }, 'm1').blocked);
});

test('looking around a gate brings the first book after many days, one that can be read', () => {
  let s = at('dongseong');
  let i = 0;
  for (; i < 90 && !s.story.magic?.books.length; i++) s = turn(calm(s), { text: '둘레를 천천히 살펴본다.', tag: 'open', act: { type: 'search' }, roll: true, stat: 'SNS', dc: 11, path: 'human', foe: null, duel: null });
  assert.ok(i >= 5 && i < 90, `${i}`);
  assert.equal(M.spellById(s.story.magic.books[0].id).grade, 0);
});

test('typed words read a book or gather 마력', () => {
  const state = withBook(at('dongseong', 'magic'), 'm1');
  assert.equal(O.readAct(state, '마법서를 펼쳐 읽는다.').act.how, 'read');
  assert.equal(O.readAct(state, '게이트 앞에서 마력을 모은다.').act.how, 'gather');
  assert.notEqual(O.readAct(at('home'), '마법서를 찾아 읽는다.').act.type, 'spell');
});

test('a forged act gives nothing', () => {
  const state = at('home');
  const next = turn(state, { text: '배운다.', tag: 'open', act: { type: 'spell', how: 'read', id: 'm24' }, roll: true, stat: 'ARC', dc: 1, path: null, foe: null, duel: null });
  assert.ok(!M.knownSpells(next).length && P.amountOf(next, 'mana').max === 0);
});

test('the AI hears only of the spells that were learned', () => {
  const state = withBook(at('home'), 'm1');
  assert.match(M.magicDirective(state), /아직 없다/);
  assert.match(M.magicDirective(turn(state, M.readChoice(state))), /‘불씨 던지기’뿐이다/);
});

test('somebody wise who trusts the hero hands over a book with notes, once', () => {
  let state = at('home');
  const wise = state.npcs.find(n => n.isAlive && !n.young && (n.stats?.ARC || 0) >= M.MAGIC_RULES.WISE && n.id !== 'sujeong');
  wise.trust = M.MAGIC_RULES.TRUST - 10;
  const talk = { text: `${wise.name}에게 말을 건다.`, tag: 'open', act: { type: 'talk', who: wise.id, press: true }, roll: true, stat: 'INF', dc: 10, path: 'human', foe: null, duel: null };
  assert.equal(turn(state, talk).story.magic.books.length, 0, 'not to a mere friend');
  wise.trust = M.MAGIC_RULES.TRUST;
  state = turn(state, talk);
  assert.equal(state.story.magic.books.length, 1);
  assert.ok(state.story.magic.books[0].noted);
  assert.ok(state.log.some(l => l.text?.includes(`${wise.name}의 책이다`)));
  assert.equal(turn(calm(state), talk).story.magic.books.length, 1);
});
