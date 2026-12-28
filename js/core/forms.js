// Forms (초식): what an ability looks like from outside. The heart art (심법) says how much of its strength is really in it.
// The ability from the bottle has four forms. The 성 of the art in use opens them one by one, and once opened they stay.
import { costOf, mainArt, stageOf, vesselOf } from './heartRules.js?v=1.25.0';
import { affinityOf, FIT_WORDS } from './affinity.js?v=1.4.0';
import { changeSum, CUTS_FROM, eatenBy, eatenOf, levelOf, THIN } from './heartDepths.js?v=1.2.0';
import { isThin, matchOf, SHAPES, shapeOf } from './matchup.js?v=1.2.0';
import { isDown } from './servantBody.js?v=1.9.0';
import { useRate } from './ghostPower.js?v=1.0.0';
import { HOLD, MASTERY, masteryOf, pour, practiseForm } from './pour.js?v=1.1.0';
import { amountOf, canPay, powerName, powerOf, usesInner } from './powers.js?v=1.3.0';
import { ART_GRADES } from './heartArts.js?v=1.7.0';
import { seeded } from './soulEngine.js?v=1.9.0';

/** The four forms. `from`: the 성 that opens it. `by`: change to the roll. `cost`: how much more 공력. */
export const FORMS = [
  { id: 'base', name: '기본', from: 1, by: 0, cost: 1, about: '배운 그대로 쓴다' },
  { id: 'guard', name: '막기', from: 2, by: 0, cost: 1.2, about: '실패해도 상처가 절반' },
  { id: 'heavy', name: '강하게', from: 4, by: 2, cost: 1.5, about: '힘을 실어 성공이 쉬워짐' },
  { id: 'last', name: '끝내기', from: 7, by: 4, cost: 2.2, about: '남은 힘을 모두 건다' }
];
const TOO_SHALLOW = -2; // A form opened with a deeper art than the one in use now

/** What a form is called depends on the kind of the ability. */
const CALLED = { martial: '초식', psychic: '단계', magic: '주문', body: '동작', exorcism: '법식', summon: '명령' };

/** Names for the forms after the first, by kind. In martial arts they follow one syllable for the energy. */
const NAMES = {
  martial: { guard: ['회류벽', '반원막', '귀로식', '수렴세'], heavy: ['낙산격', '중천압', '만근보', '첩첩세'], last: ['귀일식', '무회결', '종언세', '일숨단'] },
  psychic: { guard: ['밀어내는 마음', '닫힌 생각', '고요한 막'], heavy: ['짓누르는 마음', '겹친 생각', '가라앉는 시선'], last: ['꿰뚫는 마음', '마지막 생각', '감지 않는 눈'] },
  magic: { guard: ['감싸는 고리', '되돌리는 글', '닫힌 문'], heavy: ['무거운 글', '세 겹의 고리', '내려앉는 별자리'], last: ['마지막 글', '다 타는 고리', '열린 문'] },
  body: { guard: ['버티는 몸', '흘리는 어깨', '낮은 자세'], heavy: ['온몸 싣기', '깊은 걸음', '두 번째 숨'], last: ['돌아보지 않기', '마지막 숨', '끝까지 가기'] },
  exorcism: { guard: ['막아서는 부름', '소금 울타리', '닫는 방울'], heavy: ['내리누르는 부름', '세 번 부르기', '붉은 못'], last: ['돌려보내는 부름', '이름 지우기', '마지막 방울'] },
  summon: { guard: ['막아서라', '내 앞에 서라', '감싸라'], heavy: ['덮쳐라', '짓눌러라', '모두 풀어라'], last: ['끝내라', '전부 삼켜라', '돌아오지 마라'] }
};
const SYLLABLES = Object.fromEntries('빛광 새벽효 샘물천 연꽃련 종소리종 향불향 달빛월 눈꽃설 금빛금 무지개홍 피혈 그림자영 불꽃염 벼락뢰 독독 뼈골 연기연 용암용 가시극 쇠철 흙토 나무목 먹물묵 종이지 실사 돌석 바람풍 물결파 소금염 온기온 안개무 거울경 서리상 모래사 재회 유리유 이끼태 메아리향 별성 밤야'
  .split(' ').map(word => [word.slice(0, -1), word.at(-1)]));
const DOES = {
  guard: '힘을 겹겹이 세워 밀려오는 것을 흘려보낸다',
  heavy: '흩어진 힘을 한곳에 모아 무게로 누른다',
  last: '물러설 힘을 남기지 않고 한 번에 모두 쏟는다'
};

const hashOf = text => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
const isOpen = state => Boolean(state.story?.open);
const giftOf = state => (isOpen(state) && (state.skills || []).find(s => s.gift)) || null;
const calledOf = skill => CALLED[skill.kind] || CALLED.martial;

/** One form of an ability: { index, id, order, title, text, by, cost, from, about }. */
export function formOf(skill, index) {
  const form = FORMS[index];
  const called = calledOf(skill);
  const order = ['초식', '단계'].includes(called) ? `${index + 1}${called}` : `${['첫째', '둘째', '셋째', '넷째'][index]} ${called}`;
  if (!index) return { ...form, index, order, title: skill.name, text: skill.desc };
  const element = skill.name.split(' ')[0];
  const names = (NAMES[skill.kind] || NAMES.martial)[form.id];
  const name = names[Math.floor(seeded(hashOf(skill.name), index) * names.length)];
  const title = skill.kind === 'martial' ? `${SYLLABLES[element] || element}${name}` : skill.kind === 'summon' ? name : `${element}, ${name}`;
  return { ...form, index, order, title, text: `${element}의 기운. ${DOES[form.id]}.` };
}

/** Magic and spirits owe nothing to a heart art: their forms open with practice. */
const BY_USES = [0, 5, 15, 40];
const openedBy = n => FORMS.filter(f => f.from <= n).length;
const depthStage = state => { const art = mainArt(state); return art ? stageOf(state, art).n : 1; };

/** The forms that can be used now: [{ ...form, isShallow }], and the next one still closed or null. */
export function formsOf(state) {
  const gift = giftOf(state);
  if (!gift) return { open: [], next: null };
  const count = Math.max(1, state.story.hearts?.forms || 1);
  const forms = FORMS.slice(0, count).map((f, i) => formOf(gift, i));
  if (!usesInner(gift)) return { open: forms.map(f => ({ ...f, isShallow: false })), next: FORMS[count] ? { ...formOf(gift, count), more: Math.max(1, BY_USES[count] - (gift.uses || 0)), isBeyond: false } : null };
  const n = depthStage(state);
  const art = mainArt(state);
  return {
    open: forms.map(f => ({ ...f, isShallow: f.from > n })),
    next: FORMS[count] ? { ...formOf(gift, count), isBeyond: Boolean(art) && FORMS[count].from > art.stages } : null
  };
}

/** How much strength the art puts into every ability: -1 without one, then from 0 up to 1 for the lowest grade and 5 for the highest, learned to the end. */
export function depthBonus(state) {
  if (!isOpen(state)) return 0;
  const art = mainArt(state);
  if (!art) return -1;
  const { n, most } = stageOf(state, art);
  const level = Object.keys(ART_GRADES).indexOf(art.grade);
  return Math.floor(((n - 1) / (most - 1)) * (1 + level) + 1e-9);
}

/** How well an ability goes with the art in use, or with another one: see affinity.js. Null when it owes nothing to an art. */
export const fitOf = (state, skill, index = 0, art = mainArt(state)) => (isOpen(state) && skill && usesInner(skill) ? affinityOf(art, skill, masteryOf(skill, index).level) : null);
/** The same for the ability from the bottle, for looking at an art before it is chosen. */
export const giftFit = (state, art) => fitOf(state, giftOf(state), 0, art);

/** What the change of the art, 잠식 and a foe without a body add to anything done with 공력: [{ label, by }]. */
export function depthsOf(state) {
  if (!isOpen(state)) return [];
  const thin = isThin(state.story.open.event);
  const cuts = levelOf(mainArt(state)) >= CUTS_FROM;
  return [
    { label: '변성', by: changeSum(state, mainArt(state)).by },
    { label: '잠식', by: eatenBy(eatenOf(state)) },
    { label: cuts ? '형체 없는 것을 벰' : '형체가 없어 닿지 않음', by: !thin ? 0 : cuts ? THIN.cut : THIN.by }
  ].filter(r => r.by);
}

/** All that the art, how well it fits and going beyond its limit add. `index`: the form. */
export const strengthOf = (state, skill, index = 0) => (skill && !usesInner(skill) ? 0 : depthBonus(state) + (fitOf(state, skill, index)?.by || 0) + (vesselOf(state)?.by || 0) + depthsOf(state).reduce((sum, r) => sum + r.by, 0));

const chosen = (state, meta) => { const gift = giftOf(state); return gift && meta?.skillId === gift.id ? formsOf(state).open[meta.form || 0] || null : null; };

/** What stands in the way now: { id, name, sign, good, bad }, the open forms that work against it and the one that does not. Null when nobody does. */
export function foeShape(state) {
  const id = isOpen(state) && shapeOf(state.story.open.event);
  const { open } = formsOf(state);
  if (!id || !open.length) return null;
  const one = kind => open.find(f => matchOf(id, f.id, open.length)?.id === kind) || null;
  return { id, ...SHAPES[id], good: one('good'), bad: one('bad') };
}
/** How a form of the ability from the bottle does against it: see matchup.js. */
export const matchNow = (state, form) => (form && isOpen(state) ? matchOf(shapeOf(state.story.open.event), form.id, formsOf(state).open.length) : null);

/** What the art and the form add to a roll with an ability: [{ label, by }]. */
export function pressOf(state, meta) {
  if (isOpen(state) && meta?.hold) return [{ label: '펼친 힘', by: meta.hold }];
  if (!isOpen(state) || !meta?.skillId) return [];
  const form = chosen(state, meta);
  const isInner = usesInner(state.skills?.find(s => s.id === meta.skillId));
  const skill = state.skills?.find(s => s.id === meta.skillId);
  const paid = skill && payOf(state, skill, form, meta.load);
  const depth = isInner ? depthBonus(state) : 0;
  return [
    { label: depth < 0 ? '심법 없음' : '심법의 깊이', by: depth },
    { label: '궁합', by: fitOf(state, skill, form?.index)?.by || 0 },
    { label: '한계를 넘은 힘', by: isInner && vesselOf(state)?.by || 0 },
    ...(isInner ? depthsOf(state) : []),
    { label: form ? `${form.order}` : '', by: form?.by || 0 },
    { label: '초식 상성', by: matchNow(state, form)?.by || 0 },
    { label: '심법이 얕음', by: form?.isShallow ? TOO_SHALLOW : 0 },
    { label: '숙련', by: skill ? masteryOf(skill, form?.index).by : 0 },
    { label: paid?.isHollow ? '힘이 모자람' : '더 실은 힘', by: paid?.by || 0 }
  ].filter(r => r.by);
}

/** One line for the player: what the art does to the strength, and what opens next. */
export function formNote(state) {
  const { open, next } = formsOf(state);
  if (!open.length) return '';
  if (next?.more) return `${next.order}${next.order.endsWith('단계') ? '는' : '은'} 이 힘을 ${next.more}번 더 쓰면 열립니다.`;
  const depth = depthBonus(state);
  const subject = next && `${next.order}${next.order.endsWith('단계') ? '는' : '은'}`;
  return [
    depth < 0 ? '심법이 없어 힘이 덜 실립니다(보정 -1).' : depth ? `심법이 깊어 힘이 더 실립니다(보정 +${depth}).` : '',
    !next ? `${calledOf(giftOf(state))}을 모두 열었습니다.`.replace('단계을', '단계를')
      : depth < 0 ? `${subject} 심법을 익혀 ${next.from}성에 오르면 열립니다.`
        : next.isBeyond ? `${subject} ${next.from}성까지 있는 더 깊은 심법이 있어야 열립니다.` : `${subject} 심법 ${next.from}성에서 열립니다.`
  ].filter(Boolean).join(' ');
}

/** What a form really costs: a form used often needs less, so does one that works against what stands in the way, and a heart art makes 공력 go further. */
export function formCost(state, skill, form) {
  const { saving } = isOpen(state) ? masteryOf(skill, form?.index) : MASTERY[0];
  const price = Math.max(1, Math.round(skill.mpCost * (form?.cost || 1) * (1 - saving / 100) * (1 + (matchNow(state, form)?.cost || 0) / 100) * useRate(state, skill).rate));
  return usesInner(skill) ? Math.max(1, Math.round(costOf(state, price) * (1 + (fitOf(state, skill, form?.index)?.cost || 0) / 100))) : price;
}
/** The same with more power poured in, or with too little left: { cost, by, isHollow, canUse, load }. */
export function payOf(state, skill, form, load) {
  const paid = pour(formCost(state, skill, form), amountOf(state, powerOf(skill)).now, load);
  return isDown(state, skill) ? { ...paid, canUse: false } : paid; // Who lies fallen does not come
}
/** The same for what the player chose. Null when it was no ability. */
export function paidFor(state, meta) {
  const skill = isOpen(state) && meta?.skillId && state.skills?.find(s => s.id === meta.skillId);
  return skill ? payOf(state, skill, chosen(state, meta), meta.load) : null;
}

/** Counts one use of the form of this turn, or of each form unfolded in its duel (`held`: their numbers). A hollow one teaches nothing. Changes `after`; returns badges. */
export function settleMastery(before, after, meta, held = []) {
  const id = meta?.skillId || (held.length && giftOf(before)?.id);
  const was = isOpen(before) && before.skills?.find(s => s.id === id);
  const skill = was && after.skills.find(s => s.id === id);
  if (!skill || (meta?.skillId && paidFor(before, meta).isHollow)) return [];
  let from = was;
  return (meta?.skillId ? [chosen(before, meta)] : [...new Set(held)].map(i => formOf(skill, i))).flatMap(form => {
    const rose = practiseForm(from, skill, form?.index);
    from = { ...skill };
    return rose ? [{ label: `${form?.index ? form.title : skill.name} ${rose.name} · 드는 힘 -${rose.saving}%${rose.by ? `, 보정 +${rose.by}` : ''}`, kind: 'div' }] : [];
  });
}

/**
 * A form of the ability from the bottle unfolded through a duel: { skill, form, match, cost, by, power, left, canUse }, `left` for how many exchanges it lasts.
 * Null without the ability or without that form.
 */
export function holdOf(state, index = 0) {
  const skill = giftOf(state);
  const form = skill && formsOf(state).open[index];
  if (!form) return null;
  const cost = formCost(state, skill, form);
  const match = matchNow(state, form);
  const strength = HOLD.by + strengthOf(state, skill, index) + masteryOf(skill, index).by + form.by + (form.isShallow ? TOO_SHALLOW : 0);
  return { skill, form, match, cost, by: Math.max(1, Math.min(HOLD.most + form.by / 2, strength) + (match?.by || 0)), power: powerName(skill), left: Math.floor(amountOf(state, powerOf(skill)).now / cost), canUse: canPay(state, skill, cost) && !isDown(state, skill) };
}

/** A wound taken while guarding, in the last exchange of a duel too, or with more power around the body than was needed, is halved. Returns the new wound. */
export const guarded = (state, meta, hpDelta, roll = null) => (hpDelta < 0 && (roll?.duel?.at(-1).held?.form === 'guard' || chosen(state, meta)?.id === 'guard' || paidFor(state, meta)?.by > 0) ? Math.ceil(hpDelta / 2) : hpDelta);

/** The first words of a turn told without the AI. */
export function formLine(state, meta) {
  const form = chosen(state, meta);
  const paid = paidFor(state, meta);
  const words = paid?.isHollow ? '모양은 그대로인데 속이 비어 있다. 힘이 끝까지 따라오지 못하고 바람만 남는다.' : { twice: '숨을 한 번 더 들이쉬고, 실을 수 있는 것보다 더 싣는다.', all: '아끼지 않는다. 남은 것을 바닥까지 긁어 한 번에 싣는다.' }[paid?.load] || '';
  const match = matchNow(state, form);
  return [form?.index ? `${form.order}, ‘${form.title}’. ${form.text}` : '', match ? `${match.words}.` : '', words].filter(Boolean).map(line => `${line}\n\n`).join('');
}

const OPENED = {
  guard: '같은 힘인데 이번에는 앞으로 나가지 않는다. 몸 둘레를 한 바퀴 돌아 제자리로 온다. 막는 법을 알겠다.',
  heavy: '힘을 더 쓴 것이 아니다. 흩어지던 것이 흩어지지 않았을 뿐이다. 가벼운 손짓 하나에 바닥의 돌이 내려앉는다.',
  last: '숨이 끝나는 자리에 한 걸음이 더 있다. 그 걸음을 디디면 돌아올 힘은 남지 않는다. 그래도 디딜 수 있다는 것을 안다.'
};

/** Opens what the art has grown deep enough for. Changes `state`; returns { deltas, text }. */
export function openForms(state) {
  const gift = giftOf(state);
  if (!gift || !state.story.hearts || (usesInner(gift) && !mainArt(state))) return { deltas: [], text: '' };
  const had = Math.max(1, state.story.hearts.forms || 1);
  const has = usesInner(gift) ? openedBy(depthStage(state)) : BY_USES.filter(uses => uses <= (gift.uses || 0)).length;
  if (has <= had) return { deltas: [], text: '' };
  state.story.hearts.forms = has;
  const fresh = FORMS.slice(had, has).map((f, i) => formOf(gift, had + i));
  return {
    deltas: fresh.map(f => ({ label: `새 ${calledOf(gift)}: ${f.order} ${f.title}`, kind: 'pos' })),
    text: fresh.map(f => `── ${f.order} ──\n\n${OPENED[f.id]}\n\n‘${f.title}’. ${f.text}.`.replace('..', '.')).join('\n\n')
  };
}

/** Tells the AI how much strength is in what is done now. */
export function formDirective(state, meta) {
  if (!isOpen(state) || !meta?.skillId) return '';
  const form = chosen(state, meta);
  const paid = paidFor(state, meta);
  const load = paid?.isHollow ? `${powerName(state.skills.find(s => s.id === meta.skillId))}이 모자란 채로 썼다. 이름만 있는 빈 껍데기처럼, 본래 위력에 한참 못 미치고 금방 꺼진다. ` : { twice: '평소의 두 배가 넘는 힘을 실었다. 평소보다 무겁고 넓게 뻗는다. ', all: '남은 힘을 모두 쏟았다. 쓰고 난 뒤 몸이 텅 빈다. ' }[paid?.load] || '';
  const naming = `${load}${form?.index ? `이번에 쓰는 것은 ${form.order} ‘${form.title}’이다. ${form.text} ` : ''}`;
  const match = matchNow(state, form);
  const against = match ? `상대는 ${SHAPES[shapeOf(state.story.open.event)].name}다. ${match.words}. ` : '';
  const last = `${against}성공과 실패는 위에서 정해진 대로 쓴다. 새 ${form ? calledOf(giftOf(state)) : '기술'} 이름을 지어내지 마라.`;
  if (!usesInner(state.skills?.find(s => s.id === meta.skillId))) return `${naming}${last}`;
  const depth = depthBonus(state);
  const fit = fitOf(state, state.skills?.find(s => s.id === meta.skillId), form?.index);
  const together = fit ? FIT_WORDS[fit.isTamed ? 'tamed' : fit.id] : '';
  const how = depth < 0 || form?.isShallow ? '겉모습은 갖추었지만 속이 비어 있다. 힘이 제대로 실리지 않는 느낌을 보여 준다'
    : depth >= 2 ? '움직임은 단순하고 작지만 그 안에 실린 힘은 깊고 무겁다. 요란하게 꾸미지 않는다'
      : '겉모습과 속의 힘이 막 맞아 들기 시작한다';
  return `${naming}능력의 겉모습은 형식이고, 심법은 거기에 담기는 힘이다. 지금은 ${how}. ${together}${last}`;
}
