// How a demon grows into its powers and how it stands to its master. The levels are counted in servantBody.js, the powers are listed in demons.js.
// A demon cannot refuse a plain order, but it reads the order its own way: `heart` says how far its reading and the master's go together.
// servant.heart: -5 to 5. servant.saved: the hour in which it last kept the master from dying. Changes only the given state; no AI.
import { DEMONS, DEMON_STAGES, demonFx, demonNamed, stageAt } from './demons.js?v=1.2.0';
import { bodyOf, levelOf } from './servantBody.js?v=1.6.0';
import { changePower } from './powers.js?v=1.3.0';
import { shapeOf } from './matchup.js?v=1.0.0';

export const HEART = { MOST: 5, TRUE: 5, KEPT: 3, NEAR: 3, ABOVE: 3 }; // `ABOVE`: so many levels above its master, and it no longer waits to be told
const HEARTS = [[5, '진심으로 따른다'], [3, '뜻이 맞는다'], [1, '조금 인정한다'], [0, '재어 보는 중이다'], [-2, '못마땅해한다'], [-5, '등을 돌리고 서 있다']];

/** The demons that are out now: [{ id, who }]. */
export const demonsOut = state => (state.story?.souls?.servants || []).filter(s => s.awake).map(who => ({ id: demonNamed(who.name), who })).filter(d => d.id);
export const heartOf = who => who.heart || 0;
export const heartWords = who => HEARTS.find(([from]) => heartOf(who) >= from)[1];
/** Whether it has outgrown its master and goes its own way. */
export const isWillful = (state, who) => levelOf(who) - state.level >= HEART.ABOVE && heartOf(who) < HEART.NEAR;

/** Changes how it stands to its master. Returns badges. */
export function moveHeart(who, by) {
  const was = heartOf(who);
  who.heart = Math.max(-HEART.MOST, Math.min(HEART.MOST, was + by));
  if (who.heart >= HEART.TRUE) who.loyal = true;
  else if (who.heart < HEART.KEPT) who.loyal = false;
  return who.heart === was ? [] : [{ label: `${who.name} · ${heartWords(who)}`, kind: who.heart > was ? 'pos' : 'neg' }];
}

const usedNow = (state, skillId) => { const skill = skillId && state.skills?.find(k => k.id === skillId && k.demon); return skill ? demonsOut(state).find(d => d.who.id === skill.servant) || null : null; };
/** For the roll: what the powers and the heart of the demon add, and what 벨카시온 read a turn ago. */
export function demonPress(state, meta) {
  const list = [];
  const { tip } = state.story?.souls || {};
  if (tip?.turn === state.turn) list.push({ label: '벨카시온이 읽은 약점', by: tip.by });
  const used = usedNow(state, meta?.skillId);
  if (!used) return list;
  const fx = demonFx(used.id, levelOf(used.who));
  const event = state.story.open?.event;
  const add = (label, by) => { if (by) list.push({ label, by }); };
  add('깨어난 권능', fx.bonus);
  if (event?.foe) add(used.id === 'varkadum' ? '흑철돌진' : '악마의 도서관', fx.foe);
  if (event?.foe && shapeOf(event) === 'many') add('만군멸진', fx.many);
  if (isWillful(state, used.who)) add('명령을 제 식대로 풀이함', -1);
  else if (heartOf(used.who) >= HEART.NEAR) add('뜻이 맞음', 1);
  return list;
}

/** How the power of a demon went, before the wound is shared. Returns { hpDelta, deltas }. */
export function demonDid(state, skill, success, hpDelta) {
  const used = success !== null && state.story?.open && usedNow(state, skill?.id);
  if (!used) return { hpDelta, deltas: [] };
  const { name } = DEMONS[used.id];
  const fx = demonFx(used.id, levelOf(used.who));
  const deltas = [];
  let left = hpDelta;
  if (!success && left < 0 && fx.reckless) { left -= fx.reckless; deltas.push({ label: `${name}의 칼이 당신도 스침 · 체력 -${fx.reckless}`, kind: 'neg' }); }
  if (!success && left < 0 && fx.dodge) { const by = Math.floor(-left * fx.dodge); if (by) { left += by; deltas.push({ label: `허상회랑 · 상처 ${by}만큼 비켜 감`, kind: 'pos' }); } }
  const heal = Math.min(success ? fx.heal || 0 : fx.healLost || 0, (state.maxHp || 100) - state.hp);
  if (heal > 0) { state.hp += heal; deltas.push({ label: `${name}가 꿰맴 · 체력 +${heal}`, kind: 'pos' }); }
  if (success && fx.ghost) { const got = changePower(state, 'ghost', fx.ghost); if (got) deltas.push({ label: `${used.id === 'varkadum' ? '전장의 포식자' : '역병포식'} · 귀력 +${got}`, kind: 'pos' }); }
  const tip = success ? fx.tip : fx.tipLost;
  if (tip) { state.story.souls.tip = { turn: state.turn + 1, by: tip }; deltas.push({ label: `벨카시온이 읽은 약점 · 다음 행동 +${tip}`, kind: 'pos' }); }
  return { hpDelta: left, deltas };
}

/** 고통의 대리인: one that only stands by takes its part of the wound as well. Returns { hpDelta, deltas }. */
export function guardWound(state, skill, hpDelta) {
  for (const { id, who } of hpDelta < 0 && state.story?.open ? demonsOut(state) : []) {
    const { guard, tough = 1 } = demonFx(id, levelOf(who));
    if (!guard || skill?.servant === who.id) continue;
    const { hp } = bodyOf(state, who);
    const by = Math.min(hp, Math.floor(-hpDelta * guard));
    if (!by) continue;
    const hurt = Math.max(1, Math.round(by * tough));
    who.hp = Math.max(0, hp - hurt);
    return { hpDelta: hpDelta + by, deltas: [{ label: `고통의 대리인 · ${DEMONS[id].name} 체력 -${hurt}`, kind: 'neg' }] };
  }
  return { hpDelta, deltas: [] };
}

const SAVES = {
  gramorr: '── 막아 둔 날 ──\n\n오늘이 그날이었던 모양이다.\n\n어둠이 닫힌다. 돌의 손바닥이다. 바깥에서 무언가 계속 부딪치는데 여기는 조용하다. 그라모르의 등에 금이 가는 소리만 난다.\n\n“괜찮다.” 그가 말한다. “바람이다.”',
  nervia: '── 허락하지 않은 죽음 ──\n\n하얀 꽃밭이다. 빈자리가 하나 있다. 당신은 거기 누우려고 한다. 졸리다.\n\n“어머, 아직은 안 돼요.”\n\n목덜미가 따끔하다. 눈을 뜬다. 가슴에 모르는 솔기가 한 줄 길게 나 있다. 심장이 뛴다. 박자가 조금 다르다.'
};
/** At the end of a turn: the slow mending, and the wound that would have been the last. Returns { deltas, text }. */
export function settleDemons(state, { verdict = null } = {}) {
  const deltas = [];
  const texts = [];
  if (!state.story?.open) return { deltas, text: '' };
  const did = verdict?.fx?.demon;
  if (did) {
    const who = state.story.souls?.servants.find(s => s.id === did.who);
    if (who) {
      who.tales = [...(who.tales || []), did.tale];
      deltas.push(...moveHeart(who, did.heart || 0));
      const hp = Math.max(1, Math.min(state.maxHp, state.hp + (did.hp || 0)));
      if (state.hp > 0 && hp !== state.hp) { deltas.push({ label: `체력 ${hp > state.hp ? '+' : ''}${hp - state.hp}`, kind: hp > state.hp ? 'pos' : 'neg' }); state.hp = hp; }
    }
  }
  for (const { id, who } of demonsOut(state)) {
    const fx = demonFx(id, levelOf(who));
    const { hours } = state.story.open;
    if (state.hp <= 0 && fx.save && who.hp !== 0 && (who.saved === undefined || hours - who.saved >= fx.save * 24)) {
      who.saved = hours;
      state.hp = Math.max(1, Math.round(state.maxHp * 0.3));
      deltas.push({ label: `${id === 'gramorr' ? '영겁의 요새' : '불사의 정원'} · 체력 ${state.hp}`, kind: 'div' });
      texts.push(SAVES[id]);
    } else if (fx.low && state.hp > 0 && state.hp < state.maxHp / 2) {
      state.hp += fx.low;
      deltas.push({ label: `거짓된 축복 · 체력 +${fx.low}`, kind: 'pos' });
    }
  }
  return { deltas, text: texts.join('\n\n') };
}
/** What the demon does when its master is gone and the writing on the hand goes out. */
export const freedWords = state => demonsOut(state).map(d => `── 풀려난 이름 ──\n\n${DEMONS[d.id].freed}`).join('\n\n');

/** For the panels: { powers: [{ name, does }], next, heart, willful } or null. */
export function demonStatus(state, who) {
  const id = who && demonNamed(who.name);
  if (!id) return null;
  const n = stageAt(levelOf(who));
  const next = DEMONS[id].grown[n];
  return { powers: DEMONS[id].grown.slice(0, n), next: next ? { ...next, from: DEMON_STAGES[n + 1].from } : null, heart: heartWords(who), willful: isWillful(state, who) };
}
/** For the AI: how each stands to its master now. */
export const heartDirectiveOf = state => demonsOut(state).map(({ who }) => `${who.name}은(는) 지금 주인을 두고 ${heartWords(who)}.${isWillful(state, who) ? ' 주인보다 강해져서 명령을 제 식대로 풀이하는 일이 잦다.' : ''}`).join(' ');
