// The three powers of the open world: 귀력 calls servants and spirits, 공력 moves the body, 마력 works magic.
// 공력 stays in `mp` and `maxMp`, where every heart art looks for it. The other two are in `state.powers`.
// A game without `state.powers` (a fixed story) has one power for everything, as before.

export const POWERS = {
  ghost: { name: '귀력', use: '종, 소환수, 퇴마술', closed: '아직 열리지 않음' },
  inner: { name: '공력', use: '무공, 신체 능력', closed: '무공을 배우지 않음' },
  mana: { name: '마력', use: '마법, 초능력', closed: '마법을 배우지 않음' }
};
export const POWER_IDS = Object.keys(POWERS);
export const POWER_START = { ghost: 100, opened: 50, level: 10, gate: 6 };
const OF_KIND = { martial: 'inner', body: 'inner', magic: 'mana', psychic: 'mana', summon: 'ghost', exorcism: 'ghost' };

export const hasPowers = state => Boolean(state.powers);

/** { now, max } of one power. */
export const amountOf = (state, id) => (id === 'inner' || !state.powers ? { now: state.mp, max: state.maxMp } : state.powers[id]);
export const isOpened = (state, id) => amountOf(state, id).max > 0;
/** What an ability is paid with. */
export const powerOf = skill => skill?.power || 'inner';
export const usesInner = skill => powerOf(skill) === 'inner';
export const powerName = skill => POWERS[powerOf(skill)].name;
export const canPay = (state, skill, cost) => amountOf(state, powerOf(skill)).now >= cost;
/** What holds a soul: 귀력, or the one power of a fixed story. */
export const soulPower = state => (hasPowers(state) ? 'ghost' : 'inner');
export const opened = state => (hasPowers(state) ? POWER_IDS.filter(id => isOpened(state, id)) : ['inner']);

function put(state, id, now, max) {
  if (id === 'inner' || !state.powers) { state.mp = now; state.maxMp = max; } else state.powers[id] = { now, max };
}

// The functions below change the given state and return by how much.
export function changePower(state, id, by) {
  const { now, max } = amountOf(state, id);
  const to = Math.max(0, Math.min(max, Math.round(now + by)));
  put(state, id, to, max);
  return to - now;
}

export function widenPower(state, id, by) {
  const { now, max } = amountOf(state, id);
  put(state, id, now + by, max + by);
}

/** Opens a power that was not learned yet. Returns a badge or null. */
export function openPower(state, id) {
  if (!hasPowers(state) || isOpened(state, id)) return null;
  put(state, id, POWER_START.opened, POWER_START.opened);
  return { label: `${POWERS[id].name}이 열림 · ${POWER_START.opened}`, kind: 'div' };
}

/** Fills every opened power: by a number, or by a part of each. Returns badges. */
export function fillPowers(state, by, { part = false } = {}) {
  return opened(state).flatMap(id => {
    const got = changePower(state, id, part ? amountOf(state, id).max * by : by);
    return got > 0 ? [{ label: `${POWERS[id].name} +${got}`, kind: 'pos' }] : [];
  });
}

/** A level comes from souls, so it widens 귀력 alone. Everything opened is full again. */
export function levelPowers(state) {
  widenPower(state, 'ghost', POWER_START.level);
  for (const id of opened(state)) changePower(state, id, Infinity);
}

/** An ability told and paid in its own power. Changes and returns the skill. */
export function fitSkill(state, skill, power = null) {
  if (!hasPowers(state)) return skill;
  skill.power = power || OF_KIND[skill.kind] || 'inner';
  for (const key of ['whenText', 'priceText']) if (skill[key]) skill[key] = skill[key].replace(/공력|귀력|마력/g, POWERS[skill.power].name);
  return skill;
}

/** A new game: nothing learned yet, only what the scripture lends. Changes the given state. */
export function beginPowers(state) {
  state.powers = { ghost: { now: POWER_START.ghost, max: POWER_START.ghost }, mana: { now: 0, max: 0 } };
  state.mp = 0;
  state.maxMp = 0;
}

/** A game from before the three powers. It keeps all the 공력 it has. Returns the same state when there is nothing to do. */
export function withPowers(state) {
  if (!state?.story?.open || state.powers) return state;
  const next = structuredClone(state);
  next.powers = { ghost: { now: POWER_START.ghost, max: POWER_START.ghost }, mana: { now: 0, max: 0 } };
  for (const skill of next.skills || []) {
    fitSkill(next, skill, skill.servant ? 'ghost' : null);
    openPower(next, skill.power);
  }
  const offer = next.story.souls?.now?.offer;
  if (offer) fitSkill(next, offer);
  return next;
}

/** For the status window: [{ id, name, use, now, max, note }], or null for a game with one power. */
export function powerRows(state) {
  if (!hasPowers(state)) return null;
  return POWER_IDS.map(id => ({ id, ...POWERS[id], ...amountOf(state, id), note: isOpened(state, id) ? '' : POWERS[id].closed }));
}

/** Tells the AI which power is which. */
export function powerDirective(state, canTurn = false) {
  if (!hasPowers(state)) return '';
  const closed = POWER_IDS.filter(id => !isOpened(state, id)).map(id => POWERS[id].name);
  return `힘은 세 가지다. ${POWER_IDS.map(id => `${POWERS[id].name}(${POWERS[id].use})`).join(', ')}. ${canTurn ? '심법이 깊어 공력을 귀력이나 마력으로 바꿀 수 있다. 바꾸는 일은 시스템이 한다.' : '서로 바꿔 쓰지 못한다.'}${closed.length ? ` 주인공은 아직 ${closed.join('과 ')}이 없으니, 그 힘을 쓰는 장면을 쓰지 마라.` : ''}`;
}
