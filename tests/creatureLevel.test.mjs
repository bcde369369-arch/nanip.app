import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../js/worlds.js';
import { adventureWorld, newOpenGame } from '../js/core/adventure.js';
import { createCampaignState, executeTurnCommit, settleGift } from '../js/core/turnPipeline.js';
import { drink, lossesOf, setAwake } from '../js/core/soulBinding.js';
import { getSkillBonus } from '../js/core/skillBrain.js';
import { payOf } from '../js/core/forms.js';
import * as B from '../js/core/servantBody.js';

function game() {
  let seed = 7919;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const world = newOpenGame(WORLDS[0], rng);
  const cls = world.origins[0].classes[0];
  const s = settleGift(drink(createCampaignState(world, '', cls, { ...cls.stats }), 'sip', () => 0.3), world);
  const skill = name => ({ name, kind: 'martial', stat: 'PWR', bonus: 3, mpCost: 4, dc: 13, desc: '벤다.', price: {}, priceText: '대가 없음' });
  s.story.souls.servants = ['a', 'b'].map(id => ({ id, name: `종${id}`, size: 'wisp', loyal: id === 'b', story: '', awake: false, skill: skill(`칼${id}`) }));
  s.skills.push({ ...skill('돌늑대'), id: 'wolf', kind: 'summon', kindName: '소환수', soul: true, level: 1, uses: 0, power: 'ghost', win: '이긴다.', lose: '진다.' });
  s.powers.ghost = { now: 9999, max: 9999 };
  Object.assign(s.story.open, { event: null, piece: null, quiet: 9 });
  return setAwake(setAwake(s, 'a', true), 'b', true);
}
const servant = (s, id) => s.story.souls.servants.find(x => x.id === id);
const skillOf = (s, id) => s.skills.find(k => k.servant === id || k.id === id);
/** One act with the power of `id`: a fight against somebody or something harmless. */
function act(s, id, won, { hpDelta = 0, type = 'gate' } = {}) {
  s.hp = s.maxHp;
  s.story.open.event = null;
  const skill = skillOf(s, id);
  return executeTurnCommit(s, adventureWorld(WORLDS[0], s), {
    turnId: `t${s.turn}`, actionText: '부른다.', skillId: skill.id, choiceMeta: { tag: 'open', act: { type }, skillId: skill.id, mpCost: 1 },
    roll: { outcome: won ? 'success' : 'fail', d20: won ? 15 : 3, total: won ? 15 : 3, dc: 12, mod: 0, statKey: 'ARC' },
    outcome: { narrative: '', hpDelta, mpDelta: -1, goldDelta: 0, xpGain: 0, divergenceDelta: 0 }
  }).state;
}
const labels = s => s.log.flatMap(l => (l.deltas || []).map(d => d.label)).join(' | ');

test('a won fight teaches all who stand there, the one that won it twice as much; peace and defeat teach nothing', () => {
  const learnt = who => (who?.xp || 0) + (who?.lv > 1 ? B.needOf({ size: who.size, lv: 1 }) : 0);
  let s = act(game(), 'a', true);
  assert.deepEqual([learnt(servant(s, 'a')), learnt(servant(s, 'b')), skillOf(s, 'wolf').beast], [20, 10, undefined]);
  s = act(s, 'a', false);
  s = act(s, 'a', true, { type: 'free' });
  assert.deepEqual([learnt(servant(s, 'a')), learnt(servant(s, 'b'))], [20, 10]);
  s = act(s, 'wolf', true);
  assert.deepEqual([servant(s, 'a').lv, learnt(servant(s, 'b')), learnt(skillOf(s, 'wolf').beast)], [2, 20, 20]);
  assert.match(labels(s), /종a Lv\.2 · 최대 체력 \+10/);
});

test('five levels add one to the roll, never more than five, and bigger souls grow slower', () => {
  assert.deepEqual([1, 4, 5, 10, 25, 300].map(B.growthOf), [0, 0, 1, 2, 5, 5]);
  assert.ok(B.needOf({ size: 'god' }) > B.needOf({ size: 'great' }) && B.needOf({ size: 'great' }) > B.needOf({ size: 'wisp' }));
  let s = game();
  const before = getSkillBonus({ ...skillOf(s, 'a'), level: 1 });
  while (B.levelOf(servant(s, 'a')) < 5) s = act(s, 'a', true);
  assert.equal(getSkillBonus({ ...skillOf(s, 'a'), level: 1 }), before + 1);
  assert.equal(B.bodyOf(s, servant(s, 'a')).max, B.BODY.wisp + 40);
  assert.ok(s.log.some(l => /── 종a Lv\.5 ──/.test(l.text || '')));
});

test('one that falls comes back at the first level with its ability and its heart', () => {
  for (const id of ['b', 'wolf']) {
    let s = game();
    for (let i = 0; i < 20; i++) s = act(s, id, true);
    const { uses } = skillOf(s, id);
    const who = () => B.creatureOf(s, skillOf(s, id) || { servant: id });
    assert.ok(B.levelOf(who()) >= 5 && skillOf(s, id).growth);
    for (let i = 0; i < 60 && !who().fell; i++) s = act(s, id, false, { hpDelta: -20 });
    assert.deepEqual([B.levelOf(who()), who().xp, who().fell], [1, 0, true], id);
    assert.match(labels(s), /위태로움.*Lv\.\d+ → Lv\.1/);
    const skill = id === 'b' ? servant(s, 'b').skill : skillOf(s, 'wolf');
    assert.ok(!skill.growth && skill.uses > uses);
    if (id === 'b') {
      assert.equal(setAwake(s, 'b', true), s);
      s.story.open.hours += 24;
      s = setAwake(s, 'b', true);
      assert.ok(servant(s, 'b').awake && servant(s, 'b').loyal);
      assert.match(s.log.at(-1).text, /다시 일어난 종b/);
    } else {
      assert.equal(payOf(s, skill, null, 'once').canUse, false);
      s.story.open.hours += 24;
      assert.equal(payOf(s, skill, null, 'once').canUse, true);
      s = act(s, 'wolf', false, { hpDelta: -10 });
      assert.equal(who().fell, undefined);
    }
  }
});

test('time alone mends and never harms; what is lost with a servant names its level', () => {
  let s = game();
  for (let i = 0; i < 3; i++) s = act(s, 'a', true);
  s = act(s, 'wolf', false, { hpDelta: -20 });
  const { hp } = B.creatureStatus(s, skillOf(s, 'wolf'));
  s.story.open.hours += 6;
  assert.ok(B.creatureStatus(s, skillOf(s, 'wolf')).hp > hp);
  assert.match(lossesOf(s, 'a').join(), /Lv\.\d/);
  assert.equal(B.creatureOf({ story: {}, skills: [] }, skillOf(s, 'wolf')), null, 'a fixed story knows no bodies');
});
