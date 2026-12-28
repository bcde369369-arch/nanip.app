// The hidden sects: signs first, then a name, one meeting with a price, and a house at the end of the earth.
// The rules decide who is met, what is gained and what it costs. Nothing is ever drawn for money. The AI only tells it.
import { getCity } from './earthAtlas.js?v=1.1.0';
import { withParticle } from './particles.js?v=1.0.0';
import { fitSkill, isOpened, openPower, widenPower } from './powers.js?v=1.2.0';
import { SECTS, SECT_IDS } from './sectStory.js?v=1.3.0';
import { RUMORS, rumorText, rumorsOf, seeRumor } from './sectRumors.js?v=1.1.0';
import { makeAbility, seeded } from './soulEngine.js?v=1.8.0';

export { SECTS, SECT_IDS };
/** `FROM`: the first day. `GAP`: days between two signs of any sect. `AGAIN`: days until a second one comes, when the first was sent away. */
export const SECT = { FROM: 4, GAP: 2, SIGNS: 3, CHANCE: 0.3, FOLLOW: 0.75, TRAILS: 2, MEET: 0.35, WAIT: 1, SEEK: 4, AGAIN: 6, MEETINGS: 2, STEP_DC: [15, 16], WAY_DC: 14, CORE_DC: 18, HELP: 2, WARM: 80, DIE: 16 };
/** What the temptation brings and takes. */
export const OFFER = {
  magyo: { stat: ['PWR', 2], room: 15, trust: 25, bond: 12 },
  hyeolgyo: { hp: 0.4, bond: 8, back: 15 },
  bingung: { days: 10 },
  light: { times: 3, part: 0.5, bond: 10, stat: ['INF', 1] },
  yeok: { stat: ['ARC', 2], times: 2, low: 0.25, hp: 0.6, stability: 8, more: 6 },
  odok: { stat: ['INF', 2], times: 5, gain: 10, loss: 6, bond: 6 },
  yasu: { stats: [['AGI', 2], ['VIT', 2]], speech: ['INF', 2], bond: 8, times: 5, heal: 0.2 }
};
/** Sworn enemies. Nobody holds the hands of both: the later bargain ends the earlier one. When one side is won over, the other listens. */
export const RIVALS = { light: 'yeok', yeok: 'light' };
const BOONS = { light: { key: 'shields', name: '은빛 줄' }, yeok: { key: 'miracles', name: '거꾸로 된 기적' } };
const RIVAL_REP = -25;
const REP = { takes: 25, angel: -20, demon: -20, human: 6, watcher: 0, core: { broken: -100, mine: 80, turned: 60, left: 10 } };
export const SECT_RULES = { ...SECT, OFFER, REP, RIVAL_REP };

const START_HOUR = 22; // as in openWorld.js
const DAUGHTER = 'sujeong';
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const seatId = id => `${SECTS[id].city}:sect-${id}`;
const blank = () => ({ signs: 0, day: 0, known: 0, met: 0, last: 0, step: 0, rest: 0, took: false, learnt: false, end: null });
export const sectOf = (open, id) => open?.sects?.[id] || blank();
export const knownSects = open => SECT_IDS.filter(id => sectOf(open, id).known);
export const seatOf = id => ({ id: seatId(id), city: SECTS[id].city, name: SECTS[id].place, faction: id, danger: 3, made: true, guest: true, desc: SECTS[id].desc });
const sectAt = spot => SECT_IDS.find(id => seatId(id) === spot?.id) || null;
/** What a clash with another sect left behind: a house that was beaten, or one that has listened once. */
const clashes = open => Object.entries(open?.sects?.clash?.done || {});
export const isWeak = (open, id) => clashes(open).some(([, d]) => d.lost === id);
export const hasHeard = (open, id) => clashes(open).some(([pair, d]) => d.how === 'truce' && pair.split('|').includes(id));
/** Its name comes out, with its seat and its place among the powers. Changes `state`; returns { text, label }. */
export function revealSect(state, id, day) {
  const { open } = state.story;
  const sect = SECTS[id];
  open.sects[id] = { ...blank(), ...open.sects[id], signs: SECT.SIGNS, known: day };
  if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: sect.name, rep: 0 });
  if (!open.made.some(m => m.id === seatId(id))) open.made.push(seatOf(id));
  return { text: `── ${sect.name} ──\n\n${sect.reveal}`, label: `숨은 세력을 알게 됨 · ${sect.name}` };
}
/** While the ice of 북해빙궁 lasts: days left, or 0. */
export const frozenDays = open => Math.max(0, (open?.sects?.frozen || 0) - dayOf(open));

// ----- Signs -----

/** Which kind of moment a turn was: 'people', 'fight', 'still' or null. */
export function momentOf(verdict) {
  const { act, fx = {}, success } = verdict;
  if (fx.eventEnd) return ['creature', 'ambush', 'feud', 'siege', 'patrol', 'hunter', 'houseMen', 'sent', 'clash', 'sectRise'].includes(fx.eventEnd) && success ? 'fight' : null;
  if (fx.event || fx.eventStay) return null;
  if (act.type === 'fight') return 'fight';
  if (['talk', 'work', 'take', 'case', 'deal'].includes(act.type)) return 'people';
  return ['train', 'rest', 'wait', 'travel', 'gate'].includes(act.type) ? 'still' : null;
}
/** The sect whose sign is seen now, or null. */
function signNow(open, moment, turn) {
  const day = dayOf(open);
  const lastDay = Math.max(0, ...SECT_IDS.map(id => sectOf(open, id).day));
  if (!moment || day < SECT.FROM || (lastDay && day - lastDay < SECT.GAP)) return null;
  if (seeded(open.seed, 770000 + turn) >= SECT.CHANCE) return null;
  const list = SECT_IDS.filter(id => !sectOf(open, id).known && SECTS[id].signs[sectOf(open, id).signs]?.when === moment);
  // A trail once begun is mostly followed further, and only so many are open at once, so that they do not all stay half seen
  const begun = list.filter(id => sectOf(open, id).signs);
  const isFull = SECT_IDS.filter(id => sectOf(open, id).signs && !sectOf(open, id).known).length >= SECT.TRAILS;
  const from = isFull || (begun.length && seeded(open.seed, 772000 + turn) < SECT.FOLLOW) ? begun : list;
  return from[Math.floor(seeded(open.seed, 771000 + turn) * from.length)] || null;
}

// ----- The meeting -----

/** The one the player is closest to, whose place in the heart is turned over. Never a child. */
export const dearest = state => state.npcs.filter(n => n.isAlive && !n.young && n.id !== DAUGHTER && state.story.open.met.includes(n.id) && n.trust >= 30).sort((a, b) => b.trust - a.trust)[0] || null;

/** What stands on the button of the temptation, so that nobody pays without knowing. */
export function offerNote(state, id) {
  if (id === 'magyo') {
    const who = dearest(state);
    const { stat, room, trust, bond } = OFFER.magyo;
    return `무력 +${stat[1]}, ${isOpened(state, 'inner') ? '공력' : '귀력'} 그릇 +${room} · 잃는 것: ${who ? `${who.name} 신뢰 -${trust}, ` : ''}딸과의 유대 -${bond}`;
  }
  if (id === 'hyeolgyo') return `죽을 상처에서 한 번 살아남, 죽은 이의 기억 하나 · 잃는 것: 딸과의 유대 -${OFFER.hyeolgyo.bond}, 살아날 때 다시 -${OFFER.hyeolgyo.back}`;
  const { open } = state.story;
  const breaks = RIVALS[id] && sectOf(open, RIVALS[id])[BOONS[RIVALS[id]].key] ? `, ${SECTS[RIVALS[id]].name}의 약속이 깨짐` : '';
  if (id === 'light') return `실패해서 다칠 때 ${OFFER.light.times}번, 잃은 체력의 절반을 되찾음 · 잃는 것: 딸과의 유대 -${OFFER.light.bond}, 영향력 -${OFFER.light.stat[1]}${breaks}`;
  if (id === 'yeok') return `이능 +${OFFER.yeok.stat[1]}, 체력이 4분의 1 아래로 떨어지면 ${OFFER.yeok.times}번 크게 회복 · 잃는 것: 세계 안정 -${OFFER.yeok.stability}, 회복할 때마다 다시 -${OFFER.yeok.more}${breaks}`;
  if (id === 'odok') return `영향력 +${OFFER.odok.stat[1]}, 누군가의 신뢰를 얻을 때 ${OFFER.odok.times}번 +${OFFER.odok.gain} 더 · 잃는 것: 그때마다 가장 믿어 주던 다른 사람의 신뢰 -${OFFER.odok.loss}, 딸과의 유대 -${OFFER.odok.bond}`;
  if (id === 'yasu') return `기동 +${OFFER.yasu.stats[0][1]}, 내구 +${OFFER.yasu.stats[1][1]}, 싸움에서 이기면 ${OFFER.yasu.times}번 체력 회복 · 잃는 것: 말이 줄어 영향력 -${OFFER.yasu.speech[1]}, 딸과의 유대 -${OFFER.yasu.bond}`;
  return `잠식 0, 역류 경고 사라짐, ${OFFER.bingung.days}일 동안 잠식 없음 · 잃는 것: 그동안 딸과의 유대가 오르지 않음`;
}

/** The sect that steps out in this turn, or null. `number` is from 0 to 1. */
export function sectNow(state, number) {
  const { open } = state.story;
  const day = dayOf(open);
  if (number >= SECT.MEET) return null;
  return knownSects(open).find(id => {
    const s = sectOf(open, id);
    return !s.end && !s.took && s.met < SECT.MEETINGS && day - (s.last || s.known) >= (s.met ? SECT.AGAIN : SECT.WAIT);
  }) || null;
}
/** The event without the person in it, as for the hunters: { type, sect, title, text, habit, ways, foe }. */
export function sectEvent(state, id) {
  const foe = SECTS[id].foes[Math.min(sectOf(state.story.open, id).met, SECTS[id].foes.length - 1)];
  return {
    type: 'sect', sect: id, title: foe.name, text: foe.look, habit: 'hold', foe,
    ways: SECTS[id].ways.map(w => ({ ...w, ...(w.easy ? {} : { dc: SECT.WAY_DC }), ...(w.takes ? { note: offerNote(state, id) } : w.learns ? { note: '약점을 들을 수 있다' } : {}) }))
  };
}
/** What the end of the meeting does, beside the words. */
export function judgeSect(state, { event, way, path, success }) {
  const id = event.sect;
  if (!success) return { sect: { id, met: true } };
  if (way?.takes) return { sect: { id, met: true, took: true }, rep: { [id]: REP.takes }, ...(id === 'hyeolgyo' ? { mark: '피가 보여 준 버릇' } : {}) };
  const by = REP[way?.leaves ? 'watcher' : path] ?? 0;
  return {
    sect: { id, met: true, learnt: Boolean(way?.learns) || path === 'human' }, ...(by ? { rep: { [id]: by } } : {}),
    ...(path === 'angel' ? { stability: 2, deed: { text: `${withParticle(event.title, '이')} 붙잡은 사람들을 풀어 주었다`, good: 2 } } : {})
  };
}

// ----- The house at the end of the earth -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
/** What can be done in the seat of a sect. */
export function sectChoices(state, spot) {
  const id = sectAt(spot);
  const { open } = state.story;
  if (!id || isBusy(open)) return [];
  const s = sectOf(open, id);
  if (!s.known || s.end || s.rest === dayOf(open)) return [];
  const step = SECTS[id].steps[s.step];
  if (!step) return [{ ...plain, act: { type: 'sect', how: 'core', id }, text: `${SECTS[id].place}의 가장 깊은 방 앞에 선다.`, note: `${SECTS[id].name} · 마지막 문` }];
  return [{ ...plain, act: { type: 'sect', how: 'step', id }, roll: true, path: 'watcher', stat: step.stat, dc: SECT.STEP_DC[s.step], text: step.text, note: `${SECTS[id].name} · ${s.step + 1}/3` }];
}
/** The last room. What was taken before makes it easier to rule, and harder to break. */
export function coreEvent(state, id) {
  const { open } = state.story;
  const s = sectOf(open, id);
  const { foe, look, ways } = SECTS[id].core;
  const dcOf = w => SECT.CORE_DC - (s.learnt ? SECT.HELP : 0) + (s.took ? (w.path === 'demon' ? -SECT.HELP : w.path === 'angel' ? SECT.HELP : 0) : 0) - (w.warm && state.story.bond >= SECT.WARM ? SECT.HELP : 0) - (w.end === 'turned' && RIVALS[id] && sectOf(open, RIVALS[id]).end === 'turned' ? SECT.HELP : 0)
    - (isWeak(open, id) ? SECT.HELP : 0) - (w.end === 'turned' && hasHeard(open, id) ? SECT.HELP : 0);
  const noteOf = w => ({ broken: '세력이 끝난다', mine: '세력을 갖는다', turned: '세력이 바뀐다', left: '손대지 않는다' }[w.end]);
  return { type: 'sectCore', sect: id, title: foe.name, text: look, habit: 'press', foe, ways: ways.map(w => ({ ...w, ...(w.easy ? {} : { dc: dcOf(w) }), note: noteOf(w) })) };
}
export function judgeCore(event, { way, path, success }) {
  const id = event.sect;
  if (!success) return { sect: { id, rest: true } };
  const { ways, foe } = SECTS[id].core;
  const { end } = way || ways.find(w => w.path === path) || ways.find(w => w.path === 'human');
  const name = SECTS[id].name;
  return {
    sect: { id, end }, rep: { [id]: REP.core[end] },
    ...{
      broken: { stability: 7, way: ['savior', 5], deed: { text: `${withParticle(name, '을')} 끝냈다`, good: 3 } },
      mine: { stability: -5, way: ['conqueror', 5], deed: { text: `${withParticle(foe.name, '을')} 꺾고 ${name}의 주인이 되었다`, good: 0 } },
      turned: { stability: 6, way: ['savior', 4], deed: { text: `${name}의 마음을 돌려놓았다`, good: 3 } },
      left: { stability: -1, way: ['watcher', 5] }
    }[end]
  };
}
/** The author's version of a step in the seat, and what it does. */
export function judgeStep(state, act, success, spot) {
  const choice = sectChoices(state, spot).find(c => c.act.how === act.how && c.act.id === act.id);
  if (!choice) return { tell: '지금 여기서 할 수 있는 일이 아니다. 문은 내일 다시 두드려 볼 수 있다.', fx: {} };
  if (act.how === 'core') return { tell: '문에는 손잡이가 없다. 손을 대자 문이 먼저 물러난다.', fx: { core: act.id } };
  const step = SECTS[act.id].steps[sectOf(state.story.open, act.id).step];
  return success ? { tell: step.win, fx: { hours: 2, sect: { id: act.id, step: true } } } : { tell: `${step.lose}\n\n오늘은 더 들어갈 수 없다.`, fx: { hours: 4, sect: { id: act.id, rest: true } } };
}

// ----- After the turn -----

function learnArt(state, id, day) {
  const { art, name } = SECTS[id];
  let n = 0;
  const base = makeAbility(SECT.DIE, () => seeded(state.story.open.seed, 780000 + SECT_IDS.indexOf(id) * 100 + n++), 'martial');
  const skill = { ...base, ...art, id: `sect-${id}`, soul: true, level: 1, uses: 0, owner: name, kindName: '무공', got: day };
  state.skills.push(skill);
  fitSkill(state, skill, 'inner');
  return openPower(state, 'inner');
}

/** Signs, names, prices and ends. Runs last of all, since it may call somebody back from death. Changes `after`; returns { deltas, text }. */
export function settleSects(before, after, { verdict, city = null }) {
  const deltas = [];
  const texts = [];
  if (verdict?.kind !== 'open' || !after.story?.open) return { deltas, text: '' };
  const { story } = after;
  const { open } = story;
  const all = open.sects = structuredClone(open.sects || {});
  const day = dayOf(open);
  const { fx } = verdict;
  const badge = (label, kind) => deltas.push({ label, kind });
  const bond = by => { const was = story.bond; story.bond = Math.max(0, Math.min(100, was + by)); if (story.bond !== was) badge(`딸과의 유대 ${story.bond > was ? '+' : ''}${story.bond - was}`, by > 0 ? 'pos' : 'neg'); };

  const world = by => { const was = story.stability; story.stability = Math.max(0, Math.min(100, was + by)); if (story.stability !== was) badge(`세계 안정 ${story.stability > was ? '+' : ''}${story.stability - was}`, by > 0 ? 'pos' : 'neg'); };

  // The ice holds what eats the body, and what warms it
  if (all.frozen && (day >= all.frozen || fx.reunion)) {
    delete all.frozen;
    badge('가슴의 얼음이 녹음', 'div');
    texts.push(fx.reunion ? '가슴 안에서 무언가 깨지는 소리가 난다. 열흘을 버틴다던 얼음이 한순간에 녹는다. 따뜻함을 본 순간, 이라던 말이 이런 뜻이었다.' : '아침에 일어나니 뺨이 젖어 있다. 가슴의 얼음이 녹은 것이다. 며칠 동안 미뤄 둔 그리움이 한꺼번에 온다.');
  } else if (all.frozen) {
    const was = before.story.hearts?.eaten || 0;
    if ((story.hearts?.eaten || 0) > was) { story.hearts.eaten = was; badge('얼음이 잠식을 막음', 'div'); }
    if (story.bond > before.story.bond) { story.bond = before.story.bond; badge('마음이 멎어 유대가 오르지 않음', 'neg'); }
  }

  // A heart carried over: one grows warmer, and the one who trusted most grows colder. Never a child
  if (all.odok?.moves && !fx.sect) {
    const adults = after.npcs.filter(n => n.isAlive && !n.young && n.id !== DAUGHTER);
    const rise = n => n.trust - (before.npcs.find(b => b.id === n.id)?.trust ?? n.trust);
    const to = adults.filter(n => rise(n) > 0 && n.trust < 100).sort((a, b) => rise(b) - rise(a))[0];
    const from = to && adults.filter(n => n !== to && open.met.includes(n.id) && n.trust >= 30).sort((a, b) => b.trust - a.trust)[0];
    if (from) {
      const { gain, loss } = OFFER.odok;
      all.odok.moves -= 1;
      to.trust = Math.min(100, to.trust + gain);
      from.trust -= loss;
      all.odok.moved = { ...all.odok.moved, [from.id]: (all.odok.moved?.[from.id] || 0) + loss };
      badge(`옮겨 온 마음 · ${to.name} 신뢰 +${gain}, ${all.odok.moves}번 남음`, 'pos');
      badge(`${from.name} 신뢰 -${loss}`, 'neg');
      if (!all.odok.moves) texts.push(`손금의 노란 가루가 다 떨어졌다. ${to.name}의 웃는 얼굴이 낯익다. ${from.name}의 웃는 얼굴이다.`);
    }
  }
  // The blood of the beast closes the wounds of the one who won
  if (all.yasu?.hunts && verdict.success && momentOf(verdict) === 'fight' && after.hp > 0 && after.hp < after.maxHp) {
    all.yasu.hunts -= 1;
    const back = Math.min(after.maxHp - after.hp, Math.round(after.maxHp * OFFER.yasu.heal));
    after.hp += back;
    badge(`짐승의 피 · 체력 +${back}, ${all.yasu.hunts}번 남음`, 'pos');
    if (!all.yasu.hunts) texts.push('몸속에서 기지개를 켜던 것이 돌아눕는다. 상처가 이제 사람의 속도로 아문다. 밤은 여전히 조금 밝다.');
  }

  const did = fx.sect;
  if (did) {
    const s = all[did.id] = { ...blank(), ...all[did.id] };
    const { name, place } = SECTS[did.id];
    if (did.met) { s.met += 1; s.last = day; }
    if (did.learnt && !s.learnt) { s.learnt = true; badge(`${name}의 약점을 들음 · 마지막 방이 쉬워짐`, 'pos'); }
    if (did.rest) { s.rest = day; badge(`${place}에서 물러남 · 내일 다시`, 'neg'); }
    if (did.step) { s.step += 1; badge(`${place} ${s.step}/3`, 'pos'); }
    if (did.took) take(did.id, s);
    if (did.end) finish(did.id, s, did.end);
  }

  const moment = !open.event && !open.finale && open.piece === null ? momentOf(verdict) : null;
  // Where word went round there is something to see, whatever the player came for
  const isCalm = !did && !open.event && !open.finale && open.piece === null;
  const sight = isCalm && city ? seeRumor(open, city) : null;
  const id = did ? null : sight ? sight.sect : signNow(open, moment, before.turn);
  if (id) {
    const s = all[id] = { ...blank(), ...all[id] };
    texts.push(sight ? `── ${sight.city}의 소문 ──\n\n${sight.text}` : `── 이상한 것 ──\n\n${SECTS[id].signs[s.signs].text}`);
    if (sight) s.saw = sight.n; else delete s.saw;
    s.signs += 1;
    s.day = day;
    badge(`이름 모를 흔적 ${s.signs}/${SECT.SIGNS}`, 'div');
    if (s.signs >= SECT.SIGNS) { const shown = revealSect(after, id, day); texts.push(shown.text); badge(shown.label, 'pos'); }
  }

  // The silver lines stand before the body; the miracle takes from the world instead
  if (all.light?.shields && !verdict.success && after.hp < before.hp) {
    const back = Math.round((before.hp - after.hp) * OFFER.light.part);
    if (back) {
      all.light.shields -= 1;
      after.hp = Math.min(after.maxHp, after.hp + back);
      badge(`은빛 줄이 막음 · 체력 +${back}, ${all.light.shields}번 남음`, 'pos');
      if (!all.light.shields) texts.push('손목의 마지막 은빛 줄이 끊어진다. 맡긴 마음은 돌아오지 않는다. 병에 이름만 적혀 있을 것이다.');
    }
  }
  if (all.yeok?.miracles && after.hp > 0 && after.hp <= after.maxHp * OFFER.yeok.low) {
    all.yeok.miracles -= 1;
    after.hp = Math.round(after.maxHp * OFFER.yeok.hp);
    badge(`거꾸로 된 기적 · 체력 ${after.hp}, ${all.yeok.miracles}번 남음`, 'div');
    world(-OFFER.yeok.more);
    texts.push('── 거꾸로 된 기적 ──\n\n손바닥의 불이 아래로 탄다. 상처가 닫힌다. 아프지 않다. 다음 날 신문 한 귀퉁이에 작은 기사가 실린다. 먼 나라의 호수 하나가 하룻밤 사이에 말랐다고 한다. 까닭은 모른다고 적혀 있다.');
  }
  // The promise of the blood
  if (after.hp <= 0 && all.hyeolgyo?.saves) {
    all.hyeolgyo.saves = 0;
    after.hp = Math.max(1, Math.round(after.maxHp * OFFER.hyeolgyo.hp));
    badge(`피의 약속 · 되살아남, 체력 ${after.hp}`, 'div');
    bond(-OFFER.hyeolgyo.back);
    texts.push('── 피의 약속 ──\n\n멎었던 심장이 남의 박자로 다시 뛴다. 흘린 피가 바닥에서 되돌아온다. 당신은 숨을 들이쉰다. 살았다. 그런데 수정이가 처음 걸은 날이 떠오르지 않는다. 멀리 바위 속에서, 누군가 그날을 떠올리며 웃고 있을 것이다.');
  }
  return { deltas, text: texts.join('\n\n'), picture: sight?.picture ? { src: sight.picture, name: `${sight.city}의 소문`, words: '아직 이름을 아는 사람이 없다' } : null };

  function take(id, s) {
    s.took = true;
    const rival = RIVALS[id];
    if (rival) {
      const foe = after.factions.find(f => f.id === rival);
      if (foe) { foe.rep = Math.max(-100, foe.rep + RIVAL_REP); badge(`${SECTS[rival].name} ${RIVAL_REP}`, 'neg'); }
      endBoon(rival);
    }
    if (id === 'magyo') {
      const { stat: [key, by], room, trust, bond: cost } = OFFER.magyo;
      after.stats[key] = Math.min(20, after.stats[key] + by);
      const power = isOpened(after, 'inner') ? 'inner' : 'ghost';
      widenPower(after, power, room);
      badge(`무력 +${by}, ${power === 'inner' ? '공력' : '귀력'} 그릇 +${room}`, 'pos');
      const who = dearest(after);
      if (who) { who.trust = Math.max(0, who.trust - trust); s.turned = who.id; badge(`${who.name} 신뢰 -${trust}`, 'neg'); }
      bond(-cost);
    } else if (id === 'hyeolgyo') {
      s.saves = 1;
      badge('피의 약속 · 죽을 상처에서 한 번 살아남', 'pos');
      bond(-OFFER.hyeolgyo.bond);
    } else if (id === 'light') {
      const { times, bond: cost, stat: [key, by] } = OFFER.light;
      s.shields = times;
      after.stats[key] = Math.max(1, after.stats[key] - by);
      badge(`손목에 은빛 줄 ${times}개`, 'pos');
      badge(`영향력 -${by}`, 'neg');
      bond(-cost);
    } else if (id === 'yeok') {
      const { times, stability, stat: [key, by] } = OFFER.yeok;
      s.miracles = times;
      after.stats[key] = Math.min(20, after.stats[key] + by);
      badge(`이능 +${by}, 거꾸로 된 기적 ${times}번`, 'pos');
      world(-stability);
    } else if (id === 'odok') {
      const { times, bond: cost, stat: [key, by] } = OFFER.odok;
      s.moves = times;
      after.stats[key] = Math.min(20, after.stats[key] + by);
      badge(`영향력 +${by}, 마음 옮기기 ${times}번`, 'pos');
      bond(-cost);
    } else if (id === 'yasu') {
      const { times, bond: cost, stats, speech: [key, by] } = OFFER.yasu;
      s.hunts = times;
      for (const [stat, more] of stats) after.stats[stat] = Math.min(20, after.stats[stat] + more);
      s.speech = after.stats[key] - Math.max(1, after.stats[key] - by);
      after.stats[key] -= s.speech;
      badge(`기동 +${stats[0][1]}, 내구 +${stats[1][1]}, 짐승의 피 ${times}번`, 'pos');
      badge(`말이 줄어 영향력 -${s.speech}`, 'neg');
      bond(-cost);
    } else {
      all.frozen = day + OFFER.bingung.days;
      if (story.hearts) { story.hearts.eaten = 0; story.hearts.warned = 0; }
      badge(`가슴에 얼음을 품음 · ${OFFER.bingung.days}일`, 'div');
    }
  }
  function endBoon(id) {
    const { key, name } = BOONS[id];
    if (!all[id]?.[key]) return;
    all[id][key] = 0;
    badge(`${withParticle(name, '이')} 사라짐`, 'div');
  }
  function finish(id, s, end) {
    const { art, name } = SECTS[id];
    s.end = end;
    s.day = day;
    if (end === 'left') return;
    const isNew = learnArt(after, id, day);
    badge(`새 무공: ${art.name}`, 'pos');
    if (isNew) badge(isNew.label, 'div');
    texts.push(`── ${art.name} ──\n\n${{ broken: `무너진 자리에서 ${name}의 마지막 무공이 당신의 손에 남는다.`, mine: `${name}의 주인만 아는 무공이 이제 당신의 것이다.`, turned: '고맙다는 말 대신, 한 번만 보여 준다. 한 번이면 되었다.' }[end]} ${art.desc}`);
    if (end === 'mine') return;
    // What was taken comes back when the one who took it is gone or changed
    const turned = after.npcs.find(n => n.id === s.turned && n.isAlive);
    if (turned) { turned.trust = Math.min(100, turned.trust + OFFER.magyo.trust); badge(`${turned.name} 신뢰 +${OFFER.magyo.trust} · 뒤집힌 마음이 돌아옴`, 'pos'); delete s.turned; }
    if (id === 'magyo' && s.took) bond(OFFER.magyo.bond);
    if (id === 'hyeolgyo' && s.took) { bond(OFFER.hyeolgyo.bond); if (s.saves) { s.saves = 0; badge('피의 약속이 사라짐', 'div'); } }
    if (id === 'light' && s.took) { bond(OFFER.light.bond); const [key, by] = OFFER.light.stat; after.stats[key] = Math.min(20, after.stats[key] + by); badge(`영향력 +${by} · 맡긴 마음이 돌아옴`, 'pos'); endBoon(id); }
    if (id === 'yeok' && s.took) { world(OFFER.yeok.stability); endBoon(id); }
    if (id === 'odok' && s.took) {
      bond(OFFER.odok.bond);
      s.moves = 0;
      for (const [who, by] of Object.entries(s.moved || {})) {
        const npc = after.npcs.find(n => n.id === who && n.isAlive);
        if (npc) { npc.trust = Math.min(100, npc.trust + by); badge(`${npc.name} 신뢰 +${by} · 옮긴 마음이 돌아감`, 'pos'); }
      }
      delete s.moved;
    }
    if (id === 'yasu' && s.took) { bond(OFFER.yasu.bond); s.hunts = 0; after.stats.INF = Math.min(20, after.stats.INF + (s.speech || 0)); badge(`영향력 +${s.speech || 0} · 말이 돌아옴`, 'pos'); }
    if (id === 'bingung' && all.frozen) { delete all.frozen; badge('가슴의 얼음이 녹음', 'div'); }
  }
}

// ----- For the screen and the writer -----

const END_WORDS = { broken: '당신이 끝냈다', mine: '당신이 주인이다', turned: '당신이 마음을 돌려놓았다', left: '손대지 않고 떠났다' };
const tookWords = (id, s) => ({
  magyo: '마음 하나를 뒤집었다', bingung: '얼음을 받아들였다', hyeolgyo: s.saves ? '피의 약속을 했다. 한 번 살아난다' : '피의 약속을 다 썼다',
  light: s.shields ? `마음 한 조각을 맡겼다. 은빛 줄 ${s.shields}개` : '마음 한 조각을 맡겼다. 은빛 줄은 없다', yeok: s.miracles ? `거꾸로 된 기적 ${s.miracles}번` : '거꾸로 된 기적은 이제 없다',
  odok: s.moves ? `마음 옮기기 ${s.moves}번` : '마음 옮기는 법을 다 썼다', yasu: s.hunts ? `짐승의 피를 받았다. 회복 ${s.hunts}번` : '짐승의 피를 받았다'
}[id]);
/** { list: [{ id, name, about, now, next, seat, city, isKnown }], frozen }: those without a name only as signs. */
export function sectStatus(state) {
  const { open } = state.story;
  const list = SECT_IDS.filter(id => sectOf(open, id).signs).map(id => {
    const s = sectOf(open, id);
    const sect = SECTS[id];
    if (!s.known) return { id, isKnown: false, name: '이름 모를 흔적', about: (s.saw === undefined ? sect.signs[s.signs - 1].text : RUMORS[id][s.saw][1].replace(/\n+/g, ' ')).split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.'), now: `흔적 ${s.signs}/${SECT.SIGNS}`, next: '' };
    const canSeek = s.met > 0 || dayOf(open) - s.known >= SECT.SEEK; // Somebody of theirs comes first, unless that takes too long
    const now = s.end ? END_WORDS[s.end] : [s.took ? tookWords(id, s) : '', s.learnt ? '약점을 들었다' : '', isWeak(open, id) ? '싸움에 져서 약해졌다' : '', hasHeard(open, id) ? '당신의 말을 들은 적이 있다' : ''].filter(Boolean).join(', ') || '아직 손을 잡지 않았다';
    return { id, isKnown: true, name: sect.name, about: sect.about, now, next: s.end ? '' : !canSeek ? '그쪽에서도 당신을 알아본 것 같다. 곧 누군가 찾아올 것이다.' : `${getCity(sect.city).name} ${sect.place}에 근거지가 있다. 들어간 깊이 ${s.step}/3`, seat: seatId(id), city: sect.city, isMet: canSeek, isOver: Boolean(s.end) };
  });
  return { list, frozen: frozenDays(open) };
}
/** Tells the AI what is known, and nothing of what is not. */
export function sectDirective(state) {
  const { open } = state.story || {};
  if (!open?.sects) return '';
  const talk = rumorsOf(open).map(rumorText);
  const known = knownSects(open);
  const lines = known.map(id => { const s = sectOf(open, id); const { name, place, about, city } = SECTS[id]; return `${name}(근거지 ${getCity(city).name} ${place}) — ${s.end ? `${END_WORDS[s.end]}.` : about}`; });
  return [
    lines.length ? `보통 사람은 모르는 숨은 세력: ${lines.join(' / ')} 소문과 흔적으로만 비친다. 그들과의 거래, 싸움, 끝은 시스템이 정하니 지어내지 마라. 실제 종교나 나라에 빗대지 마라.` : '',
    talk.length ? `요즘 사람들 사이에 도는 소문: ${talk.join(' / ')} 누가 한 일인지 아무도 모른다. 사람들이 수군거리는 정도로만 비치고, 정체나 이름을 지어내지 마라.` : '',
    frozenDays(open) ? '주인공은 지금 가슴에 얼음을 품고 있다. 기쁨도 슬픔도 흐릿하다. 서술에서 감정을 말하지 않고, 본 것만 건조하게 적는다.' : ''
  ].filter(Boolean).join(' ');
}
/** What became of them, for the last page. */
export const sectAfter = (open, more = () => null) => { const text = SECT_IDS.map(id => sectOf(open, id).end && (more(open, id) || SECTS[id].after[sectOf(open, id).end])).filter(Boolean).join(' '); return text && `\n\n${text}`; };
/** Who takes over when a sect is broken: a power that still stands. */
export const sectHeir = (id, stands) => [{ magyo: 'clan', hyeolgyo: 'agency', bingung: 'keeper', light: 'agency', yeok: 'keeper', odok: 'market', yasu: 'clan' }[id], 'agency', 'clan', 'keeper', 'corp', 'market', 'demon', 'cult'].find(stands) || null;
