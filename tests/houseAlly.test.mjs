import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from '../js/core/turnPipeline.js';
import { drink } from '../js/core/soulBinding.js';
import * as C from '../js/core/chaebol.js';
import * as I from '../js/core/intrigue.js';
import * as O from '../js/core/openWorld.js';

const WIN = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'INF', d20: 15, modifier: 0, total: 15, dc: 10 };
const LOSS = { ...WIN, outcome: 'fail', outcomeLabel: '판정 실패', d20: 3, total: 3 };
/** Ten days in, a rich player, and one takeover under way. */
function at(gold = 100000, seed = 5) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', rng), world);
  const { open } = state.story;
  Object.assign(open, { spot: 'dongseong', piece: null, event: null, quiet: 9, hours: 12, step: 5 });
  for (let i = 0; i < 9; i++) O.dayAlone(state);
  Object.assign(open.chaebol, { bids: [{ by: 'greyhorn', from: 'manjo', firm: 'manjo-0', day: 10 }], debts: [], quarrel: null, ill: null });
  state.gold = gold;
  O.refresh(state);
  return state;
}
const calm = s => { s.story.open.event = null; s.story.open.quiet = 9; O.refresh(s); return s; };
const turn = (state, meta, roll = WIN) => {
  const world = adventureWorld(WORLDS[0], state);
  const used = meta.roll === false ? null : roll;
  return calm(executeTurnCommit(state, world, { turnId: `t${state.turn}`, actionText: meta.text, roll: used, outcome: generateOfflineOutcome(world, state, meta.text, meta, used), choiceMeta: meta }).state);
};
const act = (s, how, id, roll) => { const choice = O.houseChoice(s, `v-${how}`, id); assert.ok(choice, `${how} ${id}`); return turn(s, choice, roll); };
const no = (s, how, id) => assert.equal(O.houseChoice(s, `v-${how}`, id), null, `${how} ${id}`);
import * as V from '../js/core/venture.js';
import * as G from '../js/core/ownHouse.js';
import { openDirective } from '../js/core/openDirective.js';

const gact = (s, how, id, roll) => { const choice = O.houseChoice(s, `g-${how}`, id); assert.ok(choice, `${how} ${id}`); return turn(s, choice, roll); };
const gno = (s, how, id) => assert.equal(O.houseChoice(s, `g-${how}`, id), null, `${how} ${id}`);
const g = s => s.story.open.venture.group;
/** Days go by for the group alone. */
const days = (s, n, tools = { gauge() {}, badge() {}, tell() {} }) => { for (let i = 0; i < n; i++) { s.story.open.hours += 24; G.groupDay(s, Math.floor((22 + s.story.open.hours) / 24) + 1, tools); } return s; };
const founded = (gold = 900000) => gact(act(act(at(gold), 'own', 'store'), 'own', 'guard'), 'found', '새벽상단');
const FIRM = 'manjo-1';
/** A company bought and voted for. */
const owner = () => gact(days(gact(founded(), 'take', FIRM), G.GROUP.READY), 'vote', 'fair');
import { groupTrial } from '../js/core/groupTrial.js';
import * as A from '../js/core/houseAlly.js';

/** An owner whose friend is 만조: it costs nothing to say who. */
const HOUSE = 'morwick';
const allied = () => gact(owner(), 'ally', HOUSE);
const mine = (s, id = HOUSE) => g(s).allies[id];
const tools = { gauge() {}, badge() {}, tell() {} };
const quiet = s => { g(s).raided = 99; Object.assign(s.story.open.chaebol, { bids: [], ties: {} }); return s; };
const heard = (s, n) => { const said = []; days(s, n, { ...tools, tell: (title, text) => said.push(`${title}: ${text}`) }); return said; };

test('a house joins hands only with a group that has something, and by a check', () => {
  const bare = founded();
  assert.match(A.askOf(bare.story.open, HOUSE).no, /회사가 하나/);
  gno(bare, 'ally', HOUSE);
  const s = owner();
  const won = gact(s, 'ally', HOUSE);
  assert.equal(mine(won).trust, A.ALLY.START);
  assert.equal(G.judgeGroup(s, { how: 'ally', id: HOUSE }, true).fx.gold, -A.allyKind(HOUSE).gift);
  const lost = gact(s, 'ally', HOUSE, LOSS);
  assert.equal(G.judgeGroup(s, { how: 'ally', id: HOUSE }, false).fx.gold, undefined);
  assert.deepEqual(A.alliesIn(lost.story.open), []);
  gno(lost, 'ally', HOUSE);
  assert.match(A.askOf(s.story.open, 'manjo').no || '원한', /원한/);
});

test('two allies at most, and no hand for one who is fought or was left', () => {
  const s = allied();
  const other = Object.values(G.groupStatus(s).ally.rows).flat()[0].id;
  const two = gact(s, 'ally', other);
  assert.equal(A.alliesIn(two.story.open).length, 2);
  assert.match(A.askOf(two.story.open, 'quintlo').no, /2곳/);
  const left = gact(s, 'leave', HOUSE);
  assert.match(A.askOf(left.story.open, HOUSE).no, /다시 맺지/);
  assert.equal(g(left).broken, 1);
});

test('allies make a vote and a defence easier, and one call ends a raid', () => {
  const s = owner();
  const t = allied();
  const other = G.groupStatus(t).targets.small.find(x => t.story.open.chaebol.firms[x.id] !== HOUSE).id;
  assert.equal(G.voteOf(t.story.open, other).why.filter(w => /동맹이 표/.test(w)).length, 1);
  assert.equal(G.voteOf(s.story.open, other).why.filter(w => /동맹이 표/.test(w)).length, 0);
  for (const x of [s, t]) g(x).raid = { firm: FIRM, house: 'greyhorn', until: 99 };
  const dc = x => O.houseChoice(x, 'g-raid', 'fight').dc;
  assert.equal(dc(t), dc(s) - A.ALLY.GUARD[1]);
  gno(t, 'raid', 'ally');
  mine(t).trust = 70;
  const safe = gact(t, 'raid', 'ally');
  assert.equal(g(safe).raid, null);
  assert.equal(mine(safe).trust, 70 + A.ALLY.CALLED);
});

test('an ally under attack asks for help, and remembers the answer', () => {
  const s = quiet(allied());
  const { chaebol } = s.story.open;
  const firm = Object.keys(chaebol.firms).find(f => chaebol.firms[f] === HOUSE);
  chaebol.bids = [{ by: 'greyhorn', from: HOUSE, firm, day: 99 }];
  const said = heard(s, 1);
  assert.equal(g(s).plea.kind, 'guard');
  assert.match(said.join(), /부탁/);
  const yes = gact(s, 'plea', 'yes');
  assert.equal(mine(yes).trust, mine(s).trust + A.ALLY.TRUST.guard);
  assert.equal(yes.story.open.chaebol.bids[0].push, A.ALLY.PUSH);
  assert.equal(yes.gold, s.gold - A.allyKind(HOUSE).help);
  assert.equal(mine(gact(s, 'plea', 'no')).trust, mine(s).trust + A.ALLY.TRUST.no);
  const was = mine(s).trust;
  days(s, A.ALLY.PLEA_DAYS + 1);
  assert.equal(g(s).plea, null);
  assert.ok(mine(s).trust <= was + A.ALLY.TRUST.silent + 2);
});

test('money lent comes back with a little more, even after the hands part', () => {
  const s = quiet(allied());
  s.story.open.chaebol.f[HOUSE].cash = 3;
  days(s, A.ALLY.PLEA_REST);
  assert.equal(g(s).plea.kind, 'loan');
  const { sum } = g(s).plea;
  for (const end of [x => x, x => gact(x, 'leave', HOUSE)]) {
    const lent = end(gact(s, 'plea', 'yes'));
    const said = heard(lent, A.ALLY.LOAN_DAYS + 1);
    assert.ok(said.some(t => /돌아온 돈/.test(t) && t.includes('갚았다')));
    assert.ok(!g(lent).owed.length && !mine(lent)?.lent);
  }
  assert.ok(Math.round(sum * A.ALLY.LOAN_BACK) > sum);
});

test('one whose trust is gone warns first, and can be won back', () => {
  const s = quiet(allied());
  mine(s).trust = 10;
  assert.match(heard(s, 1).join(), /식은 찻잔/);
  assert.ok(A.allyJobs(s.story.open).length);
  assert.ok(O.houseChoice(s, 'g-mend', HOUSE).roll);
  const back = gact(s, 'mend', HOUSE);
  assert.equal(mine(back).turn, null);
  assert.ok(mine(back).trust > A.ALLY.COLD);
  assert.match(heard(s, A.ALLY.TURN + 1).join(), /찢어진 종이/);
  assert.equal(mine(s), undefined);
  assert.deepEqual([g(s).raid.house, g(s).raid.inside], [HOUSE, true]);
});

test('taking a company of an ally ends the alliance and is not forgotten', () => {
  const s = allied();
  const { open } = s.story;
  const firm = Object.keys(open.chaebol.firms).find(f => open.chaebol.firms[f] === HOUSE);
  assert.ok(G.voteOf(open, firm).why.some(w => /동맹이 깨진다/.test(w)));
  const t = gact(s, 'take', firm);
  assert.equal(mine(t), undefined);
  assert.ok(I.grudgeOf(t.story.open, HOUSE) >= A.ALLY.BROKE.grudge - 5);
  assert.equal(g(t).fame, g(s).fame + A.ALLY.BROKE.fame);
});

test('a fallen ally that trusted the player leaves something behind', () => {
  const s = quiet(allied());
  const c = s.story.open.chaebol;
  const firms = Object.keys(c.firms).filter(f => c.firms[f] === HOUSE);
  for (const f of firms) c.firms[f] = 'quintlo';
  c.f[HOUSE].gone = { by: 'quintlo', day: 12 };
  const low = structuredClone(s);
  mine(s).trust = 90;
  const had = G.ownFirms(s.story.open).length;
  assert.match(heard(s, 1).join(), /이 사람에게/);
  assert.equal(G.ownFirms(s.story.open).length, had + 1);
  heard(low, 1);
  assert.equal(G.ownFirms(low.story.open).length, had);
});

test('the AI and the last page know the allies, and an old group has none', () => {
  const s = allied();
  assert.match(G.groupDirective(s), /동맹: /);
  assert.match(G.groupAfter(s.story.open), /금고/);
  assert.doesNotMatch(JSON.stringify([G.groupStatus(s), G.groupJobs(s)]), /undefined|NaN|\{\w(:|\})/);
  const old = owner();
  assert.equal(g(old).allies, undefined);
  days(old, 5);
  assert.deepEqual(G.groupStatus(old).ally.list, []);
});

test('a trial with allies is the same each time and keeps them when they are helped', () => {
  const run = friends => groupTrial({ number: 2, days: 30, friends });
  const loyal = run('loyal');
  assert.deepEqual(loyal, run('loyal'));
  assert.equal(loyal.counts.turned, 0);
  assert.ok(loyal.allies > 0 && loyal.counts.pleas > 0);
  assert.equal(run('none').counts.allied, 0);
});
