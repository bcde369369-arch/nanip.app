// Contest: an action against somebody is weighed against that character's own ability.
// The die is always a fair 1 to 20. Abilities and the situation only change what is added to it.
import { STAT_DEFS } from '../worlds.js';
import { getStatMod, inferStatFromText, rollD20Check } from './gameBrain.js';
import { momentBonus } from './soulEngine.js?v=1.9.0';
import { rivalHelp } from './demonRivals.js?v=1.2.0';
import { demonPress } from './demonGrowth.js?v=1.2.0';
import { helpAtLast } from './soulBinding.js?v=1.49.0';
import { spinSymbols } from './fateReels.js?v=1.8.0';
import { colorPress } from './coloring.js?v=1.11.0';
import { pressOf } from './forms.js?v=1.39.0';
import { helpFrom, isOpen, readAct } from './openWorld.js?v=1.133.0';
import { schoolHelp } from './nineSchools.js?v=1.15.0';
import { pactHelp } from './sealHouses.js?v=1.17.0';
import { strongHelp } from './strongHouses.js?v=1.3.0';
import { getScene, isTurningPoint } from './storyArc.js?v=1.151.0';

/** What the other side answers with: a blow is met with strength, hiding with sharp eyes. */
export const ANSWERED_BY = { PWR: 'PWR', AGI: 'SNS', VIT: 'PWR', ARC: 'ARC', SNS: 'INF', INF: 'SNS' };
export const EVEN = 11; // Equal abilities succeed on 11 to 20, half of the time
export const NORMAL_DC = 13; // The writer's difficulty for an ordinary situation; every point away from it tips the scale by one
const CRUSHING = 7;
const MOST_KNOWN = 4; // However much the player knows, the abilities still matter
const FREE_WORDS = new Set(['INF', 'SNS']); // Acts on which being trusted helps

const statName = key => STAT_DEFS.find(s => s.key === key).name;

/** Share of dice that succeed. 1 always fails and 20 always succeeds. */
export const successChance = (bonus, dc) => Math.min(19, Math.max(1, 21 - (dc - bonus))) / 20;

/** Who this action is against, and how favourable the writer made it. Null when nobody stands in the way. */
function findFoe(world, state, meta, actionText) {
  // Games begun before contests existed keep their fixed difficulties
  if (!world.story || !state.story?.contests || meta?.tag === 'explore') return null;
  const scene = getScene(world, state.story);
  if (scene.isFinale) return null;
  if (state.story.open) return meta?.foe ? { npc: world.npcs.find(n => n.id === meta.foe && n.stats), dc: meta.dc } : null;
  const known = id => world.npcs.find(n => n.id === id && n.stats);
  if (meta?.skillId) {
    const against = scene.choices.find(c => c.foe && c.path === meta.path) || (meta.tag === 'fight' && scene.choices.find(c => c.foe && c.isFight));
    return against ? { npc: known(against.foe), dc: NORMAL_DC } : null;
  }
  if (meta?.path) {
    const choice = scene.choices.find(c => c.path === meta.path);
    return choice?.foe ? { npc: known(choice.foe), dc: choice.dc } : null;
  }
  const named = scene.npcs.map(known).find(npc => npc && (actionText || '').includes(npc.name));
  return named ? { npc: named, dc: NORMAL_DC } : null;
}

/**
 * Everything that decides a roll, before it is rolled:
 * { stat, dc, bonus, chance, contest }. contest is null, or { npcId, name, stat, theirs, mine, reasons: [{ label, by }] }.
 */
export function weighAction(world, state, actionText, meta) {
  const inferred = inferStatFromText(actionText || '');
  if (isOpen(state) && !getScene(world, state.story).isFinale) meta = readAct(state, actionText || '', meta);
  const stat = meta?.stat || inferred.stat;
  const mine = state.stats?.[stat] ?? 10;
  const skillBonus = meta?.skillBonus || 0;
  const foe = findFoe(world, state, meta, actionText);
  // Looking around never uses up a finishing move
  const charge = meta?.tag !== 'explore' && state.story?.charge || null;
  const moment = momentBonus(state, meta?.skillId, foe?.npc?.id);
  const theirsNow = foe?.npc ? foe.npc.stats[ANSWERED_BY[stat]] : null;
  const school = isOpen(state) && !getScene(world, state.story).isFinale ? schoolHelp(state, { stat, act: meta?.act, theirs: theirsNow, mine }) : null;
  const press = [...pressOf(state, meta), ...colorPress(state, meta), ...(school ? [school] : []), ...(isOpen(state) ? [pactHelp(state), rivalHelp(state), strongHelp(state, { stat }), ...demonPress(state, meta)].filter(Boolean) : [])];
  if (!foe?.npc) {
    const dc = meta?.dc || inferred.dc;
    const help = meta?.path && !meta.skillId && world.story && getScene(world, state.story).isFinale ? helpAtLast(state) : null;
    const bonus = skillBonus + press.reduce((sum, p) => sum + p.by, 0) + moment + (charge?.by || 0) + (help?.by || 0) + (helpFrom(state, stat)?.by || 0);
    return { stat, dc, bonus, help, chance: charge?.sure ? 1 : successChance(getStatMod(mine) + bonus, dc), contest: null, charge };
  }

  const reasons = [];
  const add = (label, by) => { if (by) reasons.push({ label, by }); };
  add('기술', skillBonus);
  for (const p of press) add(p.label, p.by);
  add('알맞은 때', moment);
  add('세 문양', charge?.by || 0);
  add(foe.dc < NORMAL_DC ? '유리한 상황' : '불리한 상황', NORMAL_DC - foe.dc);
  const trust = state.npcs?.find(n => n.id === foe.npc.id)?.trust ?? foe.npc.trust;
  if (FREE_WORDS.has(stat)) add('쌓인 신뢰', trust >= 75 ? 2 : trust >= 50 ? 1 : 0);
  const health = state.hp / (state.maxHp || 100);
  const known = Math.max(-MOST_KNOWN, Math.min(MOST_KNOWN, (state.story.marks || []).filter(m => m.npc === foe.npc.id).reduce((sum, m) => sum + m.by, 0)));
  add(known > 0 ? '약점' : '경계', known);
  const friend = helpFrom(state, stat);
  if (friend) add(friend.label, friend.by);
  add('부상', health < 0.25 ? -2 : health < 0.5 ? -1 : 0);
  add('두 번째 시도', state.story.tries > 0 ? 1 : 0);

  const answer = ANSWERED_BY[stat];
  const theirs = foe.npc.stats[answer];
  const bonus = reasons.reduce((sum, r) => sum + r.by, 0);
  const dc = EVEN + getStatMod(theirs);
  return { stat, dc, bonus, chance: charge?.sure ? 1 : successChance(getStatMod(mine) + bonus, dc), charge, contest: { npcId: foe.npc.id, name: foe.npc.name, stat: answer, theirs, mine, reasons } };
}

/** Rolls for an action. The result is an ordinary D20 roll, with `contest` added when it was against somebody. */
export function rollAction(world, state, actionText, meta, rng = Math.random) {
  const { stat, dc, bonus, chance, contest, charge } = weighAction(world, state, actionText, meta);
  let roll = rollD20Check(state.stats, stat, dc, rng, bonus);
  if (charge) roll.charge = charge;
  if (charge?.sure && !roll.outcome.includes('success')) roll = { ...roll, outcome: 'success', outcomeLabel: '필살기 성공' };
  const margin = charge?.sure ? Math.max(CRUSHING, roll.total - roll.dc) : roll.total - roll.dc;
  return contest ? { ...roll, contest: { ...contest, chance, margin } } : roll;
}

/** At the great moments three symbols say how well it goes. Added once, to the roll that decides the turn. */
export function addFortune(world, state, meta, roll, rng = Math.random) {
  return isTurningPoint(world, state, meta) ? { ...roll, fortune: spinSymbols(state.story.paths, rng) } : roll;
}

/** 'crushed', 'narrow' or 'clear': how far apart the two sides ended up. */
export function marginOf(roll) {
  const { margin } = roll.contest;
  if (roll.outcome.startsWith('crit')) return 'clear';
  return Math.abs(margin) >= CRUSHING ? 'crushed' : margin >= -2 && margin <= 1 ? 'narrow' : 'clear';
}

/** One line for a button: who it is against and how likely it is to work. */
export function oddsLabel(world, state, actionText, meta) {
  const { stat, dc, chance, contest, help } = weighAction(world, state, actionText, meta);
  const percent = `성공 ${Math.round(chance * 100)}%`;
  if (!contest) return [`${statName(stat)}(${stat}) DC ${dc}`, help && `곁에 선 ${help.name} +${help.by}`, percent].filter(Boolean).join(' · ');
  const both = contest.stat === stat ? `${statName(stat)} 대결` : `${statName(stat)} 대 ${statName(contest.stat)}`;
  const known = contest.reasons.find(r => ['약점', '경계'].includes(r.label));
  return [contest.name, both, known && `${known.label} ${known.by > 0 ? '+' : ''}${known.by}`, percent].filter(Boolean).join(' · ');
}

/** What decided a contest, for the record of the roll. */
export function contestSummary({ contest, statName: mineName }) {
  const parts = [`나 ${mineName} ${contest.mine}`, `${contest.name} ${statName(contest.stat)} ${contest.theirs}`];
  return [parts.join(' 대 '), ...contest.reasons.map(r => `${r.label} ${r.by > 0 ? '+' : ''}${r.by}`)].join(' · ');
}

// The rest is bookkeeping, which the model would only copy into the text
const IN_WORDS = { 기술: '주인공이 익힌 기술', '쌓인 신뢰': '두 사람 사이의 믿음', 약점: '주인공이 미리 알아낸 것', 경계: '상대가 주인공을 경계하는 마음', 부상: '주인공의 상처' };

/** Tells the AI how the contest went, so the text fits the distance between the two. */
export function contestDirective(roll) {
  if (!roll?.contest) return '';
  const won = roll.outcome.includes('success');
  const told = roll.contest.reasons.map(r => IN_WORDS[r.label]).filter(Boolean);
  const how = { crushed: won ? '압도적으로 이겼다' : '크게 밀렸다', narrow: won ? '아슬아슬하게 이겼다' : '아깝게 졌다', clear: won ? '이겼다' : '졌다' }[marginOf(roll)];
  return `대결 상대는 ${roll.contest.name}이다. ${told.length ? `영향을 준 것: ${told.join(', ')}. ` : ''}주인공이 ${how}. 이 차이가 느껴지게 써라.`;
}
