// Matchup (초식 상성): the shape of what stands in the way, and which of the four forms works against it.

/** `sign`: how it shows. */
export const SHAPES = {
  big: { name: '큰 상대', sign: '몸이 크고 단단하다. 가벼운 공격은 스며들지 않는다' },
  swift: { name: '빠른 상대', sign: '눈으로 좇기 어렵다. 크게 휘두르면 이미 거기 없다' },
  many: { name: '여럿', sign: '한 곳만 볼 수 없다. 힘을 한 번에 다 쓰면 다음이 온다' },
  lone: { name: '맞수', sign: '서로를 재고 있다. 지키기만 하면 수를 읽힌다' }
};
/** What each form is good and bad against, and what that looks like. */
export const FORM_MATCHES = {
  base: { good: 'swift', bad: 'big', won: '군더더기 없는 움직임이 빠른 상대를 따라잡는다', lost: '크고 단단한 몸에 닿아도 깊이 들어가지 않는다' },
  guard: { good: 'many', bad: 'lone', won: '사방에서 오는 것을 한 겹으로 흘려보낸다', lost: '막고만 있는 사이 상대가 수를 읽는다' },
  heavy: { good: 'big', bad: 'swift', won: '무게가 큰 몸을 안에서부터 흔든다', lost: '무거운 한 수가 빠른 상대의 뒤를 따라간다' },
  last: { good: 'lone', bad: 'many', won: '단 한 사람에게 모든 것을 건다. 피할 틈이 없다', lost: '모두 쏟은 자리로 다음 상대가 들어온다' }
};
/** `by`: change to the roll. `cost`: the price in percent, so that the choice still matters where success is already as sure as it can be. */
export const MATCH = { good: { by: 2, cost: -30 }, bad: { by: -2, cost: 30 } };

/** Shapes that the event itself decides, whatever the numbers of the one in front. */
const BY_TYPE = { chase: 'many', ambush: 'many', guard: 'many', feud: 'many', boss: 'lone' };
const BY_RACE = { legion: 'lone', horn: 'big', winter: 'swift', swarm: 'many' };
const CROWD = /무리(?![하한해])|(?:^|[\s‘“])떼(?![어고지내])|여럿|수십|수백|손들이/;

/** The shape of whoever stands in the way of an event: a key of SHAPES, or null when nobody does. */
export function shapeOf(event) {
  if (!event?.foe) return null;
  if (SHAPES[event.shape]) return event.shape;
  if (BY_TYPE[event.type]) return BY_TYPE[event.type];
  if (event.type === 'siege' && BY_RACE[event.race]) return BY_RACE[event.race];
  if (event.type === 'creature' && CROWD.test(`${event.title} ${event.text}`)) return 'many';
  const { PWR = 10, VIT = 10, AGI = 10 } = event.foe.stats || {};
  const body = Math.max(PWR, VIT);
  return AGI - body >= 2 ? 'swift' : body - AGI >= 4 ? 'big' : 'lone';
}

/** How a form does against a shape: { id: 'good' | 'bad', by, cost, words }, or null when it makes no difference. `known`: how many forms are open; one who knows only one is not blamed for using it. */
export function matchOf(shape, formId, known = 4) {
  const form = FORM_MATCHES[formId];
  if (!SHAPES[shape] || !form) return null;
  if (form.good === shape) return { id: 'good', ...MATCH.good, words: form.won };
  return form.bad === shape && known > 1 ? { id: 'bad', ...MATCH.bad, words: form.lost } : null;
}

const THIN_WORDS = /유령|영혼|귀신|원혼|원귀|망령|악령|혼백|몸이 없|형체가 없|실체가 없/;
/** Whether whoever stands in the way has no body, so that a blade finds nothing. */
export const isThin = event => Boolean(event?.foe) && (event.thin === true || (event.type === 'creature' && THIN_WORDS.test(`${event.title} ${event.text}`)));
