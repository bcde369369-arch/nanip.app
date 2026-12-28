// The body and the level of those who are called: the servants of the scripture, and the beasts the hero summons.
// They have no power of their own: all they do is paid with the hero's 귀력. Only the open world counts this.
// They grow by souls alone, as the hero does. One that falls starts again at the first level.
import { lookOf, shapeOf } from './creatureLook.js?v=1.3.0';
import { demonFx, demonNamed, dressDemon, levelAfterFall, stageTold } from './demons.js?v=1.1.0';
import { hasPowers } from './powers.js?v=1.3.0';

/** 체력 at the first level, by the size of the soul. A summoned beast is one size. */
export const BODY = { wisp: 30, grudge: 60, beast: 60, great: 120, king: 220, god: 400 };
export const MEND_HOURS = 24; // From nothing to whole, and how long one that fell cannot be called
export const LOW = 0.3; // The part of 체력 at which a warning comes
/** What a level brings, and what it takes. `hurt`: how many times the shared wound falls on it. `slow`: the bigger the soul, the more it takes. */
export const GROWTH = { hp: 10, step: 5, most: 5, first: 10, each: 5, hurt: 2, slow: { wisp: 1, grudge: 1.3, beast: 1.3, great: 2, king: 3, god: 4 } };

export const hasBody = state => Boolean(state.story?.open) && hasPowers(state);
export const isBeast = skill => skill?.kind === 'summon' && !skill.servant && !skill.spell && skill.kindName !== '무공';
/** What it is called: ‘잿빛 이리 부르기’ calls 잿빛 이리. */
const nameOf = (skill, who) => who.name || skill.name.replace(/ (부르기|소환|불러내기)$/, '');
export const levelOf = who => who?.lv || 1;
/** What the level adds to a roll: one for every five, and no more than five. */
export const growthOf = level => Math.min(GROWTH.most, Math.floor(level / GROWTH.step));
export const needOf = who => Math.round(GROWTH.slow[who.size] * (GROWTH.first + GROWTH.each * levelOf(who)));

/** Who acts when `skill` is used: the servant, or what is kept of a beast. With `keep`, a beast's is made part of the skill. Null for any other ability. */
export function creatureOf(state, skill, keep = false) {
  if (!skill || !hasBody(state)) return null;
  if (skill.servant) return state.story.souls?.servants.find(s => s.id === skill.servant) || null;
  if (!isBeast(skill)) return null;
  return skill.beast || (keep ? (skill.beast = { size: 'beast' }) : { size: 'beast' });
}

/** { hp, max, wait } now: `wait` hours until one that fell can be called again. */
export function bodyOf(state, who) {
  const max = BODY[who.size] + GROWTH.hp * (levelOf(who) - 1);
  const rested = who.awake || who.since === undefined ? 0 : Math.max(0, state.story.open.hours - who.since);
  return { hp: Math.min(max, Math.round((who.hp ?? max) + max * rested / MEND_HOURS)), max, wait: who.fell ? Math.max(0, MEND_HOURS - rested) : 0 };
}
/** Whether the one behind this ability lies fallen and cannot answer. */
export const isDown = (state, skill) => { const who = creatureOf(state, skill); return Boolean(who && !who.awake && bodyOf(state, who).wait); };

/** Mends those who walk along while everybody rests. Changes the servant. */
export function mend(servant, hours) {
  const { max } = bodyOf({ story: { open: { hours: 0 } } }, { ...servant, awake: true });
  if (servant.hp !== undefined) servant.hp = Math.min(max, Math.round(servant.hp + max * hours / MEND_HOURS));
}

/**
 * Half of a wound taken while a creature's power was used falls on the creature, twice as hard since it stands in front, and harder still on a big one.
 * 그라모르 takes two thirds of it. Changes it; returns { hpDelta, deltas } with what is left for the hero.
 */
export function shareWound(state, skill, hpDelta) {
  const who = hpDelta < 0 && creatureOf(state, skill, true);
  if (!who || (skill.servant && !who.awake)) return { hpDelta, deltas: [] };
  const { hp, max } = bodyOf(state, who);
  const { shield = 1 / 2, tough = 1 } = skill.demon ? demonFx(skill.demon, levelOf(who)) : {};
  const by = Math.min(hp, Math.floor(-hpDelta * shield));
  if (!by) return { hpDelta, deltas: [] };
  const name = nameOf(skill, who);
  const hurt = Math.min(hp, Math.round(by * tough * GROWTH.hurt * Math.max(1, Math.sqrt(max / BODY.grudge))));
  who.hp = hp - hurt;
  if (!skill.servant) { who.since = state.story.open.hours; delete who.fell; }
  const deltas = [{ label: `${name} 체력 -${hurt} · 상처를 나누어 받음`, kind: 'neg' }];
  if (who.hp && who.hp <= max * LOW && levelOf(who) > 1) deltas.push({ label: `${name} 위태로움 · 지금 ${skill.servant ? '재우면' : '쉬게 하면'} Lv.${levelOf(who)}을 지킬 수 있음`, kind: 'neg' });
  return { hpDelta: hpDelta + by, deltas };
}

/** Those who could be given a soul now: [{ id, name, skill, who }], the servants who are out and the beasts that can come. */
export const eaters = state => (hasBody(state) ? state.skills || [] : []).map(skill => ({ skill, who: creatureOf(state, skill) }))
  .filter(({ skill, who }) => who && !isDown(state, skill)).map(({ skill, who }) => ({ id: skill.id, name: nameOf(skill, who), skill, who }));

/** Souls make them grow. `gives(skill)`: how much one gets, 0 for nothing. Changes the state; returns { deltas, text }. */
export function growCalled(state, gives) {
  if (!hasBody(state)) return { deltas: [], text: '' };
  const deltas = [];
  const texts = [];
  for (const skill of state.skills || []) {
    const by = creatureOf(state, skill) ? Math.round(gives(skill)) : 0;
    if (by <= 0) continue;
    const who = creatureOf(state, skill, true);
    const before = levelOf(who);
    const { hp } = bodyOf(state, who);
    who.xp = (who.xp || 0) + by;
    while (who.xp >= needOf(who)) { who.xp -= needOf(who); who.lv = levelOf(who) + 1; }
    const level = levelOf(who);
    if (level === before) continue;
    if (who.hp !== undefined) { who.hp = hp + GROWTH.hp * (level - before); if (!skill.servant) who.since = state.story.open.hours; }
    const name = nameOf(skill, who);
    const more = growthOf(level) - growthOf(before);
    skill.growth = growthOf(level);
    deltas.push({ label: `${name} Lv.${level} · 최대 체력 +${GROWTH.hp * (level - before)}${more ? `, 판정 +${more}` : ''}`, kind: 'div' });
    const look = lookOf(name, level, !skill.servant, skill.kind);
    if (look.shape !== lookOf(name, before, !skill.servant, skill.kind).shape) {
      if (!skill.demon || !look.next) who.turned = true; // A demon has a picture of its first and of its last body
      texts.push(`── ${name} · ${look.name} ──\n\n${look.about}${skill.demon ? `\n\n${stageTold(skill.demon, level)}` : ''}`);
      if (skill.demon) dressDemon(skill, level);
    }
  }
  return { deltas, text: texts.join('\n\n') };
}

/** Back to the first level; a demon only to the stage before. The name, the ability, the skill in using it and the heart stay. Changes both; returns the level that was lost. */
export function resetLevel(who, skill) {
  const lost = levelOf(who);
  const demon = demonNamed(who.name);
  if (!demon && shapeOf(lost) > 1) who.turned = true;
  who.lv = demon ? levelAfterFall(lost) : 1;
  who.xp = 0;
  who.fell = true;
  delete skill.growth;
  if (demon) { if (growthOf(who.lv)) skill.growth = growthOf(who.lv); if (skill.demon) dressDemon(skill, who.lv); }
  return lost;
}

/** Puts the picture of everybody whose shape changed into the story, below what was told of it. Changes the state. */
export function showTurned(state) {
  if (!hasBody(state)) return;
  const all = [...(state.story.souls?.servants || []).map(s => ({ who: s, skill: (state.skills || []).find(k => k.servant === s.id) })), ...(state.skills || []).filter(k => k.beast).map(k => ({ who: k.beast, skill: k }))];
  for (const { who, skill } of all) {
    if (!who.turned) continue;
    delete who.turned;
    const name = nameOf(skill, who);
    const look = lookOf(name, levelOf(who), !who.id, skill?.kind);
    state.log.push({ type: 'picture', turn: state.turn, src: look.src, name, words: `Lv.${levelOf(who)} · ${look.name}` });
  }
}

/** For the panels: { name, level, xp, need, growth, hp, max, wait, isLow }. */
export function creatureStatus(state, skill, who = creatureOf(state, skill)) {
  if (!who) return null;
  const body = bodyOf(state, who);
  return { look: lookOf(nameOf(skill, who), levelOf(who), !skill.servant && !who.id, skill.kind), name: nameOf(skill, who), level: levelOf(who), xp: who.xp || 0, need: needOf(who), growth: growthOf(levelOf(who)), ...body, isLow: !body.wait && body.hp <= body.max * LOW };
}
