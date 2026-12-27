// What the hero has learned, in one list: the servants of the scripture, the heart arts, the martial arts, the magic, the summoning, and other powers.
// The 성 of a martial art comes from how often it was used, the 서클 from the size of 마력, the 혼 from the size of 귀력. All are names for what the rules already count: they change no roll.
import { ART_GRADES } from './heartArts.js?v=1.5.0';
import { knownArts, mainArt, stageOf } from './heartRules.js?v=1.22.0';
import { usesOf } from './pour.js?v=1.1.0';
import { amountOf, hasPowers } from './powers.js?v=1.2.0';
import { AWAKE_MOST, SOUL_SIZES, awakeServants, drainOf } from './soulBinding.js?v=1.33.0';
import { CIRCLES, GRADE_CIRCLES, circleOf, spellById } from './spells.js?v=1.1.0';

/** Uses that lead to each 성, from the first to the twelfth. Every form of an ability counts. */
export const STARS = [0, 3, 8, 13, 18, 24, 31, 39, 47, 55, 63, 72];
/** 최대 귀력 that makes each 혼, from the first to the seventh, as the scripture has seven places. */
export const SOULS = [100, 130, 170, 220, 280, 350, 450];
const RANK_CIRCLES = { wild: 3, low: 1, middle: 3, high: 5, highest: 7, legend: 9 };

const isOpen = state => Boolean(state?.story?.open);
const mostOf = (state, id) => (hasPowers(state) ? amountOf(state, id).max : 0);
export const soulsOf = state => SOULS.filter(s => s <= mostOf(state, 'ghost')).length;
const usedOf = skill => (skill.formUses ? skill.formUses.reduce((sum, _, i) => sum + usesOf(skill, i), 0) : skill.uses || 0);
/** Where an ability stands: { n, most, uses, more }, `more` uses to the next, or 0 at the end. */
export function starOf(skill) {
  const uses = usedOf(skill);
  const n = STARS.filter(s => s <= uses).length;
  return { n, most: STARS.length, uses, more: n < STARS.length ? STARS[n] - uses : 0 };
}
/** 'martial', 'magic', 'summon' or 'other'. Null for what a servant does and for plain knacks. */
export function groupOf(skill) {
  if (skill.servant || !(skill.kind || skill.spell || skill.soul)) return null;
  if (skill.spell || skill.kind === 'magic') return 'magic';
  if (['summon', 'exorcism'].includes(skill.kind) && skill.kindName !== '무공') return 'summon';
  return skill.kindName === '무공' || ['martial', 'body'].includes(skill.kind) ? 'martial' : 'other';
}
/** The word for the steps of an ability. */
export const starWord = skill => (groupOf(skill) === 'martial' ? '성' : '단계');
export const circleOfSkill = skill => (skill.spell ? GRADE_CIRCLES[spellById(skill.spell)?.grade ?? 0] : RANK_CIRCLES[skill.rank] || 1);

/** For the panel: { servants, awake, hearts, martial, magic, summon, other, circle, soul }, or null outside the open world. */
export function learnedStatus(state) {
  if (!isOpen(state)) return null;
  const of = group => state.skills.filter(s => groupOf(s) === group);
  const main = mainArt(state);
  const mana = mostOf(state, 'mana');
  const souls = soulsOf(state);
  const n = circleOf(mana);
  return {
    awake: awakeServants(state).length, places: AWAKE_MOST,
    servants: (state.story.souls?.servants || []).map(s => ({ id: s.id, name: s.name, size: SOUL_SIZES[s.size]?.name || '', awake: Boolean(s.awake), drain: drainOf(s), skill: s.skill && !s.awake ? s.skill : state.skills.find(k => k.servant === s.id) || s.skill || null }))
      .sort((a, b) => b.awake - a.awake),
    hearts: knownArts(state).map(art => ({ id: art.id, name: art.name, grade: ART_GRADES[art.grade].name, isMain: art.id === main?.id, at: stageOf(state, art) })),
    hasHeart: Boolean(main),
    martial: of('martial').map(skill => ({ skill, star: starOf(skill) })),
    magic: of('magic').map(skill => ({ skill, star: starOf(skill), circle: circleOfSkill(skill) })),
    summon: of('summon').map(skill => ({ skill, star: starOf(skill) })),
    other: of('other').map(skill => ({ skill, star: starOf(skill) })),
    circle: { n, mana, most: CIRCLES.length, next: CIRCLES[n] || null },
    soul: { n: souls, ghost: mostOf(state, 'ghost'), most: SOULS.length, next: SOULS[souls] || null }
  };
}

const STAR_LINES = {
  2: '같은 동작을 몇 번째 하는지 잊었다. 손이 먼저 움직이고 생각이 뒤에 온다.',
  3: '발밑의 먼지가 당신이 선 자리를 비켜 둥글게 밀려나 있다. 언제 그랬는지는 모른다.',
  4: '숨을 내쉬자 앞에 놓인 물이 떨린다. 손은 대지 않았다.',
  5: '예전에 다친 자리가 뜨겁다가 식는다. 그 자리로 힘이 지나갈 길이 났다.',
  6: '벽에 비친 그림자가 당신보다 반 박자 먼저 움직인다. 돌아보니 그림자는 제자리에 있다.',
  7: '귀에서 소리가 사라진다. 피가 도는 소리만 남는다. 그 소리에 맞추어 움직이면 어긋나는 것이 없다.',
  8: '손끝이 스친 돌에 금이 간다. 금은 한참 뒤에야 소리를 낸다.',
  9: '빗속에 서 있는데 어깨가 젖지 않는다. 세어 보니 숨을 세 번 쉬는 동안이다.',
  10: '누가 가르친 적 없는 움직임이 나온다. 이것을 만든 사람도 여기까지 왔다가 이 자리에서 멈추었다는 것을, 몸이 먼저 안다.',
  11: '개들이 짖지 않는다. 당신이 지나간 골목은 한참 동안 조용하다.',
  12: '더는 배울 것이 없다. 이름을 붙인 사람도 보지 못한 끝이다. 거기에는 아무것도 없고, 당신 혼자 서 있다.'
};
const STEP_LINES = [
  '부르지 않았는데 힘이 먼저 고개를 든다. 이제 당신의 버릇까지 안다.',
  '눈을 감으면 힘이 있는 자리가 보인다. 어제보다 조금 더 안쪽이다.',
  '힘이 지나간 자리가 차갑다. 전에는 손끝뿐이었는데 지금은 팔꿈치까지다.'
];
const CIRCLE_LINES = {
  1: '심장 둘레에 가느다란 고리 하나가 생긴다. 뛸 때마다 고리가 갈비뼈 안쪽을 긁는다. 아프지는 않다.',
  2: '고리가 하나 더 생긴다. 두 고리는 서로 반대쪽으로 돈다. 밤에 누우면 그 소리가 들린다.',
  3: '세 번째 고리가 닫힌다. 간판의 글자가 잠깐 다른 말로 읽혔다가 돌아온다.',
  4: '네 번째 고리가 돈다. 가까이 있던 촛불이 당신 쪽으로 눕는다. 바람은 없다.',
  5: '다섯 번째 고리가 자리를 잡는다. 거울 속의 당신이 눈을 한 번 덜 깜박인다.',
  6: '여섯 번째 고리가 닫히는 순간 둘레의 소리가 모두 멎는다. 멀리서 무엇인가가 이쪽을 돌아본 것 같다.',
  7: '일곱 번째 고리. 비어 있던 하늘의 금 하나가 당신의 맥박에 맞추어 밝아졌다 어두워진다.',
  8: '여덟 번째 고리가 돈다. 말하지 않은 낱말이 방 안에서 먼저 울린다. 유리컵에 실금이 간다.',
  9: '아홉 번째 고리가 닫힌다. 심장이 한 번 멈추고, 고리들이 그 일을 대신한다. 그리고 심장이 다시 뛴다. 이제 어느 쪽이 당신을 살리고 있는지 알 수 없다.'
};

const SOUL_LINES = {
  1: '경전의 첫 장이 저절로 넘어간다. 빈 종이에 손자국 하나가 배어 나온다. 당신의 손보다 작다.',
  2: '등 뒤의 발소리가 하나 늘었다. 돌아보면 아무도 없고, 멈추면 한 걸음 늦게 멈춘다.',
  3: '그림자의 수를 센다. 셋이다. 불빛은 하나뿐이다.',
  4: '무덤가의 풀이 당신이 지나가는 쪽으로 눕는다. 밑에서 누가 이름을 묻는다. 대답하지 않는 편이 좋다.',
  5: '이제 부르지 않아도 온다. 새벽마다 문밖에 젖은 발자국이 줄을 선다. 모두 안쪽을 보고 서 있다.',
  6: '숨을 들이쉬면 다른 사람들이 함께 들이쉰다. 가슴 안이 붐빈다. 그중 몇은 아직 자기가 죽은 줄 모른다.',
  7: '경전의 마지막 장이 열린다. 일곱 자리가 모두 당신을 바라본다. 여덟 번째 자리가 하나 더 보인다. 거기에는 당신의 이름이 적혀 있다.'
};

/** What rose in a turn. Pure; returns { deltas, text }. */
export function learnedRise(before, after) {
  if (!isOpen(before) || !isOpen(after)) return { deltas: [], text: '' };
  const deltas = [];
  const texts = [];
  for (const skill of after.skills) {
    const was = groupOf(skill) && !skill.spell && before.skills.find(s => s.id === skill.id);
    if (!was) continue;
    const from = starOf(was).n;
    const { n } = starOf(skill);
    if (n <= from) continue;
    const word = starWord(skill);
    deltas.push({ label: `${skill.name} ${n}${word}`, kind: 'div' });
    texts.push(`── ${skill.name} ${n}${word} ──\n\n${word === '성' ? STAR_LINES[n] : STEP_LINES[n % STEP_LINES.length]}`);
  }
  const souls = soulsOf(after);
  if (souls > soulsOf(before)) {
    deltas.push({ label: `소환술 ${souls}혼에 오름`, kind: 'div' });
    texts.push(`── 소환술 ${souls}혼 ──\n\n${SOUL_LINES[souls]}`);
  }
  const circle = circleOf(mostOf(after, 'mana'));
  if (circle > circleOf(mostOf(before, 'mana'))) {
    deltas.push({ label: `${circle}서클에 오름`, kind: 'div' });
    texts.push(`── ${circle}서클 ──\n\n${CIRCLE_LINES[circle]}`);
  }
  return { deltas, text: texts.join('\n\n') };
}

/** Tells the AI how far everything is, so that it makes up no other number. */
export function learnedDirective(state) {
  const l = learnedStatus(state);
  if (!l) return '';
  const words = [
    ...l.hearts.filter(h => h.isMain).map(h => `심법 ‘${h.name}’ ${h.at.n}성`),
    ...[...l.martial, ...l.summon, ...l.other].map(({ skill, star }) => `‘${skill.name}’ ${star.n}${starWord(skill)}`),
    ...(l.circle.n ? [`마법 ${l.circle.n}서클`] : []),
    ...(l.soul.n ? [`소환술 ${l.soul.n}혼`] : [])
  ];
  return words.length ? `주인공이 익힌 정도: ${words.join(', ')}. 이 정도에 맞는 솜씨로 그리고, 숫자를 바꾸거나 더 올랐다고 쓰지 마라.` : '';
}
