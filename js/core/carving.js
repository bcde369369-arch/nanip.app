// Carving: the player cuts a piece out of their own 공력 and memory and engraves an art in a companion or a servant.
// What it takes stays taken, except the memory: the one who carries it can tell it back.
import { ART_GRADES } from './heartArts.js?v=1.2.0';
import { isOnly, object } from './engraving.js?v=1.3.0';
import { YOUNG } from './earthStory.js?v=1.3.0';
import { TRAIN_STAT, knownArts, mainArt, stageOf } from './heartRules.js?v=1.17.0';

const GRADES = Object.keys(ART_GRADES);
const levelOf = art => GRADES.indexOf(art.grade);

/** What it takes from the one who engraves, by grade. `whole`: the only one there is goes over and is lost to the giver. */
export const CARVE = {
  low: { hp: 12, maxMp: 0, by: 1 },
  mid: { hp: 15, maxMp: 4, by: 1 },
  high: { hp: 20, maxMp: 6, by: 2, memory: true, whole: true },
  peak: { hp: 25, maxMp: 10, by: 2, memory: true, whole: true, last: true },
  sole: { hp: 30, maxMp: 14, by: 3, memory: true, whole: true, last: true, stored: true }
};
export const CARVE_RULES = { TRUST: 60, PART: 0.6, HOURS: 4, DC: 11, BACK_DAYS: 5, MOST: 4, LEAST_MP: 40, WARMTH: 12 };

/** The memories that can be given away, each once. `lost`: how it feels. `told`: how the one who carries it tells it back. */
export const MEMORIES = {
  office: {
    name: '첫 출근 날', about: '새 구두를 신고 지하철을 탄 아침', by: 0, gauge: 'maxHp', label: '최대 체력', cost: 6,
    lost: '새 구두가 발뒤꿈치를 물던 아침이 지워진다. 날마다 드나들던 곳인데, 처음 문을 열던 날만 없다.',
    told: '지하철에서 넥타이를 세 번이나 고쳐 맸다고 한다. 유리창에 비친 얼굴이 아주 젊었다고 한다. 남의 입으로 듣는 당신의 첫날이다. 웃음이 난다.'
  },
  ramen: {
    name: '라면을 끓이던 저녁', about: '월세방에서 수정이와 냄비 하나를 놓고 먹던 저녁', by: 1, gauge: 'bond', label: '딸과의 유대', cost: 6,
    lost: '냄비에서 오르던 김이 사라진다. 마주 앉은 아이가 무슨 말을 하며 웃었는지 떠오르지 않는다. 젓가락이 두 벌이었다는 것만 안다.',
    told: '면은 불어 있었고, 아이는 국물부터 마셨다고 한다. 뜨겁다고 하면서 웃었다고. 당신은 달걀을 아이 쪽으로 밀어 주었다고. 잊었던 웃음소리가 돌아온다.'
  },
  drawing: {
    name: '설날에 받은 그림', about: '‘아빠랑 나’라고 삐뚤빼뚤하게 적힌 도화지', by: 2, gauge: 'bond', label: '딸과의 유대', cost: 10,
    lost: '도화지 한가운데 사람 둘이 있었다. 하나는 크고 하나는 작았다. 밑에 적힌 글씨가 읽히지 않는다. 가장 중요한 말이었던 것 같다.',
    told: '‘아빠랑 나.’ 손가락이 그 글씨를 허공에 그려 보인다. ‘아’ 자가 거의 동그라미였고, 당신은 그걸 보고 웃었다가 혼이 났다고 한다. 당신은 고개를 숙인다. 한참 뒤에야 고맙다고 말한다.'
  }
};

const heartsOf = state => state.story?.hearts || {};
const START_HOUR = 22; // as in openWorld.js
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const code = word => word.charCodeAt(word.length - 1) - 0xAC00;
const subject = word => `${word}${code(word) >= 0 && code(word) < 11172 && code(word) % 28 ? '이' : '가'}`;
const giftsOf = state => heartsOf(state).gifts || [];
export const givenTo = (state, id) => giftsOf(state).find(g => g.to === id) || null;

/** Everybody an art could be engraved in: [{ id, name, kind: 'friend' | 'servant', blocked }]. Children are never asked. */
export function receivers(state) {
  const { open, souls } = state.story;
  const friends = open.companions.map(id => state.npcs.find(n => n.id === id)).filter(n => n?.isAlive && n.id !== 'sujeong' && !n.young && !YOUNG.test(n.role || ''))
    .map(n => ({ id: n.id, name: n.name, kind: 'friend', blocked: givenTo(state, n.id) ? '이미 당신의 각인을 지녔다' : n.trust < CARVE_RULES.TRUST ? `신뢰 ${CARVE_RULES.TRUST}부터 받는다 (지금 ${n.trust})` : '' }));
  const servants = (souls?.servants || []).map(s => ({ id: s.id, name: s.name, kind: 'servant', blocked: givenTo(state, s.id) ? '이미 당신의 각인을 지녔다' : '' }));
  return [...friends, ...servants];
}
/** The arts known, and why one cannot be engraved yet. */
export function carvable(state) {
  return knownArts(state).map(art => {
    const { n } = stageOf(state, art);
    const need = Math.ceil(art.stages * CARVE_RULES.PART);
    return { art, n, need, whole: isOnly(art), blocked: n < need ? `${need}성부터 새길 수 있다 (지금 ${n}성)` : isOnly(art) && mainArt(state) === art ? '쓰고 있는 심법은 통째로 넘길 수 없다. 먼저 다른 심법으로 바꾼다' : '' };
  });
}
export const memoriesLeft = state => Object.entries(MEMORIES).filter(([id]) => !giftsOf(state).some(g => g.memory === id)).map(([id, m]) => ({ id, ...m }));

/** What an engraving would take and give: { hp, maxMp, whole, last, stored, memory, by, stat }. */
export function carveCost(state, art, memoryId) {
  const cost = CARVE[art.grade];
  const memory = MEMORIES[memoryId] || null;
  return { ...cost, needsMemory: Boolean(cost.memory), maxMp: Math.max(0, Math.min(cost.maxMp, state.maxMp - CARVE_RULES.LEAST_MP)), memory, by: Math.min(CARVE_RULES.MOST, cost.by + (memory?.by || 0)), stat: TRAIN_STAT[art.source] };
}

/** Whether anything can be engraved at all now: '' or the reason why not. */
export function carveBlocked(state) {
  const { open } = state.story;
  if (!open || open.piece !== null || open.event || open.finale) return '눈앞의 일이 먼저다.';
  if (heartsOf(state).spent) return '심맥이 상해 다시는 새길 수 없다.';
  if (heartsOf(state).trained === dayOf(open)) return '오늘은 이미 힘을 다 썼다. 내일 새길 수 있다.';
  if (!receivers(state).some(r => !r.blocked)) return '새겨 줄 사람이 없다. 함께 다니며 깊이 믿는 동료나 종이 있어야 한다.';
  if (!carvable(state).some(a => !a.blocked)) return '남에게 새길 만큼 깊이 익힌 심법이 없다.';
  return '';
}

/** The act of engraving, ready to be weighed, or { blocked }. */
export function carveChoice(state, { art: artId, to, memory = null }) {
  const why = carveBlocked(state);
  if (why) return { blocked: why };
  const item = carvable(state).find(a => a.art.id === artId);
  const who = receivers(state).find(r => r.id === to);
  if (!item || !who) return { blocked: '받을 사람과 심법을 고른다.' };
  if (item.blocked || who.blocked) return { blocked: item.blocked || who.blocked };
  if (memory && !memoriesLeft(state).some(m => m.id === memory)) return { blocked: '이미 떼어 준 기억이다.' };
  const cost = carveCost(state, item.art, memory);
  if (cost.needsMemory && !memory) return { blocked: '상급부터는 기억 하나를 함께 떼어야 한다.' };
  if (state.hp <= cost.hp + 5) return { blocked: `체력이 ${cost.hp + 5}보다 많아야 한다. 먼저 쉬어야 한다.` };
  return {
    text: `${who.name}에게 ‘${item.art.name}’${object(item.art.name).slice(item.art.name.length)} ${item.whole ? '통째로 넘겨 ' : ''}새긴다.`, tag: 'open', act: { type: 'carve', art: artId, to, memory }, roll: true, path: 'angel',
    stat: cost.stat, dc: CARVE_RULES.DC + levelOf(item.art), foe: null, duel: null
  };
}

/** The author's version of what happened, and what it does to the open world. Everything is checked again. */
export function judgeCarving(state, act, success) {
  const choice = carveChoice(state, act);
  if (choice.blocked) return { tell: `손끝을 대려다 멈춘다. ${choice.blocked}`, fx: {} };
  const { art, whole } = carvable(state).find(a => a.art.id === act.art);
  const who = receivers(state).find(r => r.id === act.to);
  const place = who.kind === 'servant' ? `${who.name}의 흐릿한 손등` : `${who.name}의 손등`;
  if (!success) return { tell: `당신은 손끝을 베어 ${place}에 첫 획을 긋는다. 숨이 흔들린다. 글자가 번지고, 새기던 힘이 바닥에 떨어져 꺼진다. 오늘은 여기까지다. 아직 잃은 것은 피뿐이다.`, fx: { carve: { failed: true, art: art.id } } };
  const memory = MEMORIES[act.memory];
  return {
    tell: `당신은 손끝을 베어 ${place}에 ‘${art.name}’의 첫 글자를 쓴다. 한 획마다 몸 안에서 무언가 끊어져 나간다.${memory ? ` ${memory.lost}` : ''}\n\n마지막 획이 닿자 글자가 살 속으로 스민다. ${who.kind === 'servant' ? `${who.name}의 윤곽이 조금 또렷해진다.` : `${subject(who.name)} 천천히 숨을 들이켠다. 당신의 숨과 같은 빠르기다.`}${whole ? ' 이제 그 숨은 당신에게 없다.' : ''}`,
    fx: { carve: { art: art.id, to: act.to, memory: act.memory || null, kind: who.kind }, ...(who.kind === 'friend' ? { trust: { [act.to]: CARVE_RULES.WARMTH }, mem: [{ id: act.to, words: `당신이 자기 공력${memory ? `과 ‘${memory.name}’의 기억` : ''}을 떼어 ‘${art.name}’을 새겨 주었다` }] } : {}) }
  };
}

const change = (state, memory, by) => {
  if (memory.gauge === 'bond') { const was = state.story.bond; state.story.bond = Math.min(100, Math.max(0, was + by)); return state.story.bond - was; }
  state.maxHp += by;
  state.hp = Math.min(state.hp + Math.max(0, by), state.maxHp);
  return by;
};
const signed = by => `${by > 0 ? '+' : ''}${by}`;
const skillOf = (state, id) => state.skills.find(s => s.servant === id) || state.story.souls?.servants.find(s => s.id === id)?.skill;

/** What a turn does with engravings of the player's own: a new one, or a memory told back. Changes `after`; returns { deltas, text }. */
export function settleCarving(before, after, { verdict, skillId = null }) {
  const deltas = [];
  const texts = [];
  if (verdict?.kind !== 'open' || !after.story.hearts) return { deltas, text: '' };
  const { carve } = verdict.fx;
  const { open } = after.story;
  const hearts = after.story.hearts = structuredClone(after.story.hearts);
  if (carve) {
    const art = knownArts(before).find(a => a.id === carve.art);
    const cost = carveCost(before, art, carve.memory);
    const hp = carve.failed ? Math.ceil(cost.hp / 2) : cost.hp;
    after.hp = Math.max(1, after.hp - hp);
    hearts.trained = dayOf(before.story.open);
    deltas.push({ label: `새기는 값: 체력 -${hp}`, kind: 'neg' });
    if (!carve.failed) {
      if (cost.maxMp) { after.maxMp -= cost.maxMp; after.mp = Math.min(after.mp, after.maxMp); deltas.push({ label: `최대 공력 -${cost.maxMp}`, kind: 'neg' }); }
      if (cost.stored && hearts.stored) { hearts.stored = 0; hearts.beyond = null; hearts.full = null; deltas.push({ label: '쌓은 공력이 모두 넘어감', kind: 'neg' }); }
      if (cost.last) { hearts.spent = true; deltas.push({ label: '심맥이 상해 다시는 새길 수 없다', kind: 'neg' }); }
      const took = cost.memory ? -change(after, cost.memory, -cost.memory.cost) : 0;
      if (cost.memory) deltas.push({ label: `떼어 준 기억: ${cost.memory.name}${took ? ` · ${cost.memory.label} -${took}` : ''}`, kind: 'neg' });
      if (cost.whole) {
        hearts.known = hearts.known.filter(id => id !== art.id);
        for (const key of ['stages', 'memories']) if (hearts[key]) delete hearts[key][art.id];
        hearts.gone = [...new Set([...(hearts.gone || []), art.id])];
      }
      hearts.gifts = [...(hearts.gifts || []), { to: carve.to, art: art.id, name: art.name, by: cost.by, stat: cost.stat, memory: carve.memory, took, day: dayOf(open), kind: carve.kind }];
      if (carve.kind === 'servant') { const skill = skillOf(after, carve.to); skill.bonus += cost.by; deltas.push({ label: `종의 힘 ‘${skill.name}’ 보정 +${cost.by}`, kind: 'pos' }); }
      else {
        const npc = after.npcs.find(n => n.id === carve.to);
        npc.stats = { ...npc.stats, [cost.stat]: Math.min(20, Math.max(14, (npc.stats?.[cost.stat] || 10) + 2)) };
        deltas.push({ label: `${npc.name}의 도움 +${cost.by} · ‘${art.name}’`, kind: 'pos' });
      }
    }
  }
  // A memory comes back when the one who carries it tells it
  const used = skillId && before.skills.find(s => s.id === skillId)?.servant;
  const talked = verdict.act.type === 'talk' && verdict.success && verdict.act.who;
  const back = (hearts.gifts || []).find(g => g.memory && !g.isBack && dayOf(open) - g.day >= CARVE_RULES.BACK_DAYS && (g.kind === 'servant' ? g.to === used : g.to === talked) && nameOf(after, g));
  if (back) {
    back.isBack = true;
    const memory = MEMORIES[back.memory];
    const by = change(after, memory, back.took);
    texts.push(`── 돌아온 기억 ──\n\n${nameOf(after, back)}의 손등에서 당신이 새긴 글자가 희미하게 빛난다.\n\n${memory.told}`);
    deltas.push({ label: `돌아온 기억: ${memory.name}${by ? ` · ${memory.label} ${signed(by)}` : ''}`, kind: 'pos' });
  }
  return { deltas, text: texts.join('\n\n') };
}

/** The name of the one who carries an engraving, or '' when they are gone. */
function nameOf(state, gift) {
  if (gift.kind === 'servant') return state.story.souls?.servants.find(s => s.id === gift.to)?.name || '';
  const npc = state.npcs.find(n => n.id === gift.to);
  return npc?.isAlive ? npc.name : '';
}
/** What the player has engraved in others: [{ ..., who, isLost }]. */
export const giftsNow = state => giftsOf(state).map(g => ({ ...g, who: nameOf(state, g) || state.npcs.find(n => n.id === g.to)?.name || '사라진 종', isLost: !nameOf(state, g) }));

/** The help of a companion who carries an engraving, for one ability: { label, by } or null. */
export function carvedHelp(state, companions, stat) {
  const gift = giftsOf(state).filter(g => g.kind === 'friend' && g.stat === stat && companions.includes(g.to) && nameOf(state, g)).sort((a, b) => b.by - a.by)[0];
  return gift ? { label: `${nameOf(state, gift)}에게 새긴 ‘${gift.name}’`, by: gift.by } : null;
}

/** Tells the AI who carries what, and what the player no longer remembers. */
export function carvingWords(state) {
  const gifts = giftsNow(state).filter(g => !g.isLost);
  const missing = giftsOf(state).filter(g => g.memory && !g.isBack).map(g => `‘${MEMORIES[g.memory].name}’(${MEMORIES[g.memory].about})`);
  return [
    gifts.length ? `주인공이 자기 공력을 떼어 새겨 준 무공: ${gifts.map(g => `${g.who} — ${g.name}`).join(', ')}. 함께 있을 때 숨이 닮은 것이 가끔 비친다.` : '',
    missing.length ? `주인공은 이 기억을 떼어 주어 떠올리지 못한다: ${missing.join(', ')}. 회상으로 쓰지 마라. 딸을 잊은 것은 아니며 찾으려는 마음은 그대로다.` : ''
  ].filter(Boolean).join('\n');
}
/** A line for the last page about somebody who carries an engraving. */
export function carvedEnd(state, id) {
  const gift = giftsNow(state).find(g => g.to === id && !g.isLost);
  if (!gift) return '';
  return ` 손등에는 당신이 새긴 글자가 남아 있다.${gift.memory && !gift.isBack ? ` 당신이 잊은 날을 그 사람이 대신 기억한다. ‘${MEMORIES[gift.memory].name}’이다.` : ''}`;
}
