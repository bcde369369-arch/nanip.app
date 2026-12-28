// Who minds a sect while its master is away: a friend, a bound soul, or the one who has always been there.
// Each has a bent and follows it. How far the people lean to the keeper is a number the player can see, and nobody takes a sect without a sign.
// Pure rules on `sects[id].rule.keeper`. The AI only tells it.
import { YOUNG } from './earthStory.js?v=1.5.0';
import { SECTS, seatOf } from './hiddenSects.js?v=1.8.0';
import { BENTS, KEEPER_WORDS, KEPT } from './keeperStory.js?v=1.0.0';
import { fill, withParticle } from './particles.js?v=1.0.0';
import { RULERS } from './ruleStory.js?v=1.0.0';

export { BENTS };
/** `EVERY`: days without a word until the keeper gives an order. `ORDER`: what such an order does to the loyalty, beside one of the player. `CAP`: the most a keeper can raise it to. `LEAN`: how much a day the people lean to each kind of keeper. */
export const KEEPER = {
  TRUST: 40, FRIENDS: 3, EVERY: 4, GOLD: 0.6, BOND: -1, WAY: 1,
  LIKES: 1, HATES: -1, ORDER: 0.5, CLOSE: 60, KIND: 1, CAP: 80, SOUL: -1, SOUL_EVERY: 2,
  LEAN: { close: 1, near: 2, far: 4, own: 4, soul: 0 }, GREED: 1, CALL: -10, SHARE: -20, SIGN: 60, TAKES: 100,
  THANKS: 3, AGAINST: -3, GONE: -8, TAKEN_REP: -60
};
const AGAINST = { guard: 'strike', strike: 'guard', find: 'gather', gather: 'find' };
const BENT_OF = { malsun: 'guard', hayun: 'guard', haewol: 'guard', dokyeom: 'strike', jisu: 'find', minjae: 'gather', dusik: 'gather', gangto: 'strike', seorin: 'find', taeho: 'gather', raon: 'gather', yuna: 'find' };
const BY_STAT = { PWR: 'strike', AGI: 'strike', VIT: 'guard', SNS: 'find', ARC: 'find', INF: 'gather' };
const BY_PATH = { demon: 'strike', angel: 'guard', human: 'find' };
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const bentOf = npc => BENT_OF[npc.id] || BY_STAT[Object.entries(npc.stats || {}).sort((a, b) => b[1] - a[1])[0]?.[0]] || 'guard';
const soulBent = s => BY_PATH[s.skill?.path] || (s.size === 'wisp' || s.size === 'grudge' ? 'find' : 'strike');
export const servantsOf = state => state.story.souls?.servants || [];

/** Everybody who could be left there: [{ kind, id, name, bent, trust }]. Children never. */
export function candidates(state, sect) {
  const { open } = state.story;
  const friends = state.npcs.filter(n => n.isAlive && n.id !== 'sujeong' && !n.young && !YOUNG.test(n.role || '') && !n.away && !n.post && n.id !== 'event-foe' && open.met.includes(n.id) && n.trust >= KEEPER.TRUST)
    .sort((a, b) => Number(open.companions.includes(b.id)) - Number(open.companions.includes(a.id)) || b.trust - a.trust).slice(0, KEEPER.FRIENDS)
    .map(n => ({ kind: 'friend', id: n.id, name: n.name, bent: bentOf(n), trust: n.trust }));
  const soul = servantsOf(state).find(s => !s.post && !s.awake);
  const { deputy, likes } = RULERS[sect];
  return [...friends, ...(soul ? [{ kind: 'soul', id: soul.id, name: soul.name, bent: soulBent(soul) }] : []), { kind: 'own', id: 'own', name: deputy.name, bent: likes }];
}
/** How much more the people lean to this keeper with each day. */
export function leanOf({ kind, bent }, trust = 0) {
  const { LEAN } = KEEPER;
  if (kind !== 'friend') return LEAN[kind];
  return (trust >= KEEPER.CLOSE ? LEAN.close : trust >= 50 ? LEAN.near : LEAN.far) + (bent === 'gather' || bent === 'strike' ? KEEPER.GREED : 0);
}
/** What the sect's loyalty does each day under this keeper. */
export function loyalOf({ kind, bent }, sect, trust = 0) {
  const { likes, hates } = RULERS[sect];
  return (bent === likes ? KEEPER.LIKES : bent === hates ? KEEPER.HATES : 0) + (kind === 'friend' && trust >= KEEPER.CLOSE ? KEEPER.KIND : 0) + (kind === 'soul' ? KEEPER.SOUL / KEEPER.SOUL_EVERY : 0);
}
/** Somebody the player trusts deeply will not make the sect do what it hates. They only keep the seat. */
const holdsBack = ({ kind, bent }, sect, trust = 0) => kind === 'friend' && trust >= KEEPER.CLOSE && bent === RULERS[sect].hates;
const wordsOf = (id, keeper) => ({ k: keeper?.name || '', n: SECTS[id].name, p: SECTS[id].place, d: RULERS[id].deputy.name });

export function keeperEvent(state, id) {
  const { deputy } = RULERS[id];
  const day = n => `${n > 0 ? '+' : ''}${n}`;
  const ways = candidates(state, id).map(c => {
    const words = wordsOf(id, c);
    const lean = leanOf(c, c.trust);
    const loyal = loyalOf(c, id, c.trust);
    return {
      text: fill(KEEPER_WORDS[c.kind][0], words), win: fill(KEEPER_WORDS[c.kind][1], words), how: 'keep', keeper: { kind: c.kind, id: c.id, name: c.name, bent: c.bent }, path: { guard: 'angel', find: 'human' }[c.bent] || 'demon', easy: true,
      note: `${BENTS[c.bent].name} · 충성 날마다 ${day(loyal)} · ${lean ? `사람들이 날마다 ${lean}씩 그쪽으로 기운다` : '세력을 빼앗지 않는다'}${holdsBack(c, id, c.trust) ? ' · 이 세력이 싫어하는 일이라 스스로 명령하지 않는다' : ''}`
    };
  });
  return {
    type: 'sectKeeper', sect: id, title: '남겨 둘 사람', text: fill(KEPT.ask, wordsOf(id)), habit: 'hold', foe: null,
    ways: [...ways, { text: KEPT.later[0], win: fill(KEPT.later[1], { d: deputy.name }), how: 'wait', path: 'watcher', easy: true, note: '다음에 다시 고를 수 있다' }]
  };
}
export const judgeKeeper = (event, { way, success }) => ({ rule: success && way?.how === 'keep' ? { id: event.sect, how: 'keep', keeper: way.keeper } : { id: event.sect, how: 'wait' } });
/** What stands on the list of orders about the keeper. */
export const keeperWay = (rule, id) => {
  const { keeper } = rule;
  const [text, win] = keeper ? KEPT.recall : KEPT.choose;
  return { text: fill(text, wordsOf(id, keeper)), win: fill(win, wordsOf(id, keeper)), how: keeper ? 'recall' : 'keeper', path: 'watcher', easy: true, note: keeper ? `자리가 다시 빈다 · 그쪽으로 기운 정도 ${keeper.hold}` : '믿는 사람, 묶은 영혼, 본래 맡던 사람 가운데' };
};
export const keeperLetter = (rule, id) => (rule.keeper ? `\n\n${fill(rule.keeper.sign ? KEPT.cold : BENTS[rule.keeper.bent].letter, wordsOf(id, rule.keeper))}` : '');

const npcOf = (state, keeper) => (keeper?.kind === 'friend' ? state.npcs.find(n => n.id === keeper.id) : null);
/** Lets the keeper go from the post. Changes the state. */
export function release(state, rule) {
  const { keeper } = rule;
  if (!keeper) return null;
  const npc = npcOf(state, keeper);
  if (npc) delete npc.post;
  if (keeper.kind === 'soul') { state.story.souls = structuredClone(state.story.souls); const s = servantsOf(state).find(x => x.id === keeper.id); if (s) delete s.post; }
  rule.keeper = null;
  return npc;
}
/** Puts somebody there. Changes the state. */
export function install(state, rule, id, keeper, day) {
  release(state, rule);
  const { open } = state.story;
  rule.keeper = { ...keeper, day, hold: 0, sign: 0 };
  const npc = npcOf(state, keeper);
  if (npc) { npc.post = seatOf(id).id; npc.trust = clamp(npc.trust + KEEPER.THANKS); open.companions = open.companions.filter(x => x !== npc.id); }
  if (keeper.kind === 'soul') { state.story.souls = structuredClone(state.story.souls); const s = servantsOf(state).find(x => x.id === keeper.id); if (s) s.post = id; }
}
/** The word of the player that came to the keeper: 'order' of a kind, 'share'. Returns the badge of what the keeper thought of it, or null. */
export function heard(state, rule, how) {
  const { keeper } = rule;
  if (!keeper) return null;
  keeper.hold = clamp(keeper.hold + (how === 'share' ? KEEPER.SHARE : KEEPER.CALL));
  if (keeper.hold < KEEPER.SIGN) keeper.sign = 0;
  const npc = npcOf(state, keeper);
  if (!npc || how !== AGAINST[keeper.bent]) return null;
  npc.trust = clamp(npc.trust + KEEPER.AGAINST);
  return `${npc.name} 신뢰 ${KEEPER.AGAINST}`;
}

/**
 * The days that went by with a keeper. Changes the rule and what belongs to the keeper.
 * Returns { loyal, order, texts: [], badges: [[label, kind]], taken }: `order` is the kind the keeper gives on their own.
 */
export function keepDays(state, rule, id, { day, days, isQuiet }) {
  const out = { loyal: 0, order: null, texts: [], badges: [], taken: false };
  const { keeper } = rule;
  if (!keeper) return out;
  const words = wordsOf(id, keeper);
  const npc = npcOf(state, keeper);
  const isLost = keeper.kind === 'friend' ? !npc?.isAlive || Boolean(npc.away) || !npc.post : keeper.kind === 'soul' && !servantsOf(state).some(s => s.id === keeper.id);
  if (isLost) {
    release(state, rule);
    out.loyal = KEEPER.GONE;
    out.texts.push(fill(KEPT.gone, words));
    out.badges.push([`${SECTS[id].name}의 자리가 비었다`, 'neg']);
    return out;
  }
  if (days) {
    const by = loyalOf(keeper, id, npc?.trust);
    const steps = keeper.kind === 'soul' ? Math.floor((day - keeper.day) * by) - Math.floor((day - days - keeper.day) * by) : Math.round(days * by);
    out.loyal = steps > 0 ? Math.min(steps, Math.max(0, KEEPER.CAP - rule.loyal)) : steps;
    keeper.hold = clamp(keeper.hold + days * leanOf(keeper, npc?.trust));
  }
  if (keeper.sign && keeper.hold >= KEEPER.TAKES && isQuiet) { out.taken = true; return out; }
  if (!keeper.sign && keeper.hold >= KEEPER.SIGN) {
    keeper.sign = day;
    out.texts.push(`── ${SECTS[id].name}에서 온 편지 ──\n\n${fill(KEEPER_WORDS[keeper.kind][2], words)}`);
    out.badges.push([`${SECTS[id].name} 사람들이 ${keeper.name} 쪽으로 기운다 · ${keeper.hold}`, 'neg']);
  }
  if (!rule.order && isQuiet && !holdsBack(keeper, id, npc?.trust) && day - Math.max(rule.idle, keeper.day) >= KEEPER.EVERY) out.order = keeper.bent;
  return out;
}
/** The day the keeper becomes the master. Changes the state; returns the text. */
export function takeOver(state, rule, id) {
  const { keeper } = rule;
  const text = `── 새 주인 ──\n\n${fill(KEEPER_WORDS[keeper.kind][3], wordsOf(id, keeper))}`;
  const npc = release(state, rule);
  if (npc) npc.trust = clamp(npc.trust - 25);
  rule.taker = keeper.name;
  return text;
}

export const keeperNow = rule => {
  const { keeper } = rule;
  if (!keeper) return '';
  return `${withParticle(keeper.name, '이')} 대신 맡고 있다(${BENTS[keeper.bent].name}). ${keeper.kind === 'soul' ? '종은 세력을 빼앗지 않지만 사람들이 무서워한다.' : `사람들이 그쪽으로 기운 정도 ${keeper.hold}/${KEEPER.TAKES}.${keeper.sign ? ' 불러들여 명령하거나 돈을 나누면 돌아온다. 그대로 두면 빼앗긴다.' : ''}`}`;
};
export const takenAfter = (rule, id) => fill(KEPT.after, { ...wordsOf(id), k: rule.taker || RULERS[id].deputy.name });
