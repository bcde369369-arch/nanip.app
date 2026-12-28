// What one does is what one becomes. Souls raise the level (귀력 and the body), a heart art 공력, gates 마력, and this file the six
// abilities: learning a martial art or a spell, and growing used to it, raises the ability that it works with.
// The higher an ability stands, the more it takes. story.open.grown = { steps: { skill id: steps counted }, part: { stat: steps on the
// way to the next }, by: { martial: { stat: n }, magic: { stat: n } } }. What was learned before this file counts once, on the next turn.
import { widenPower } from './powers.js?v=1.0.0';
import { groupOf, starOf } from './learned.js?v=1.4.0';

export const GROWTH_STARS = [1, 4, 8, 12]; // Learned, and then grown used to
export const STAT_MOST = 20;
export const POWER_STEP = 10; // More room for 공력 or 마력 with every step, now that a level gives none
const NAMES = { PWR: '무력', AGI: '기동', VIT: '내구', ARC: '이능', SNS: '감각', INF: '영향력' };
/** Steps that an ability takes from where it stands to the next. */
export const stepsFor = value => (value >= STAT_MOST ? 0 : value >= 18 ? 4 : value >= 16 ? 3 : value >= 14 ? 2 : 1);
/** How many steps a skill has been good for so far. */
export const stepsOf = skill => (['martial', 'magic'].includes(groupOf(skill)) && NAMES[skill.stat] ? GROWTH_STARS.filter(n => n <= starOf(skill).n).length : 0);

export const GROWTH_LINES = {
  PWR: [
    '문고리를 돌렸는데 문고리가 떨어졌다. 힘을 준 기억이 없다.\n\n도로 끼워 놓고 나온다. 등 뒤에서 문짝이 넘어진다.',
    '병뚜껑을 열려다 병목을 뽑았다. 안에 든 것은 한 방울도 흐르지 않았다.\n\n뚜껑은 아직 닫혀 있다.',
    '악수한 사람이 손을 오래 주무른다. 웃고는 있다.\n\n“무슨 일 하세요?”\n\n“회사 다닙니다.”\n\n그 사람이 다른 손도 주머니에 넣는다.'
  ],
  AGI: [
    '떨어뜨린 숟가락을 잡았다. 잡고 나서야 떨어뜨린 것을 알았다.\n\n국은 아직 공중에 있다.',
    '계단을 내려왔는데 발소리가 뒤늦게 따라온다. 당신은 맨 아래에서 기다린다.\n\n발소리가 두 칸을 남기고 멈춘다.',
    '빗속을 몇 걸음 걸었는데 어깨가 말랐다.\n\n돌아보니 빗줄기 사이에 사람이 지나간 틈이 나 있다. 천천히 메워진다.'
  ],
  VIT: [
    '넘어졌다. 무릎을 털고 보니 깨진 것은 보도블록이다.\n\n지나던 사람이 보도블록을 보고 괜찮으냐고 묻는다.',
    '어제 멍들었던 자리를 눌러 본다. 아프지 않다. 더 세게 눌러 본다.\n\n이제는 손가락이 아프다.',
    '상처가 아무는 소리를 들었다. 마른 종이를 접는 소리 비슷했다.\n\n다 접히고 나자 흉터가 접힌 자리처럼 곧다.'
  ],
  ARC: [
    '꺼진 전구가 당신이 지나갈 때만 켜진다. 되돌아가 본다. 켜진다.\n\n세 번째에는 가기도 전에 켜진다.',
    '물 잔에 손을 얹었다. 물이 잔 밖으로 나와 있다. 잔은 그대로고 물도 잔 모양 그대로다.\n\n놀라서 손을 떼자 그제야 쏟아진다.',
    '그림자가 불빛 쪽으로 진다. 당신은 자리를 옮겨 본다.\n\n그림자가 잠깐 망설이다 제자리로 간다.'
  ],
  SNS: [
    '옆방 시계 소리가 들린다. 그 옆방 것도 들린다. 세 번째 시계는 조금 느리다.\n\n그 방에는 시계만 있는 것이 아니다.',
    '냄새로 비를 알았다. 어디까지 왔는지도 알았다. 우산을 편다.\n\n옆 사람이 맑은 하늘을 보고, 당신을 보고, 첫 방울을 맞는다.',
    '등 뒤에 선 사람이 몇인지 안다. 셋이다. 돌아보니 둘이다.\n\n당신은 다시 세지 않는다. 셋이 맞다.'
  ],
  INF: [
    '줄을 서 있는데 앞사람이 비켜 준다. 그 앞사람도 비켜 준다.\n\n괜찮다고 했더니 모두가 괜찮다고 한다. 똑같은 말투로.',
    '“앉으세요.”\n\n한 사람에게 한 말인데 방 안의 사람이 모두 앉는다. 의자가 모자란 사람은 바닥에 앉는다.',
    '짖던 개가 조용해진다. 개 주인도 조용해진다. 당신은 길을 물으려던 것뿐이다.\n\n“왼쪽입니다.”\n\n아직 묻지 않았다.'
  ]
};

/** Counts what is new in the skills of an open game. Changes `state`; returns { deltas, text }. */
export function settleGrowth(state) {
  const open = state.story?.open;
  if (!open || !state.powers) return { deltas: [], text: '' };
  const deltas = [];
  const texts = [];
  const isFirst = !open.grown; // A game from before keeps the room that its levels gave, and gets none on top
  for (const skill of state.skills) {
    const steps = stepsOf(skill);
    const had = open.grown?.steps[skill.id] || 0;
    if (steps <= had) continue;
    const { stat } = skill;
    const grown = open.grown ||= { steps: {}, part: {}, by: { martial: {}, magic: {} } };
    grown.steps[skill.id] = steps;
    if (!isFirst) {
      const isMartial = groupOf(skill) === 'martial';
      const by = POWER_STEP * (steps - had);
      widenPower(state, isMartial ? 'inner' : 'mana', by);
      deltas.push({ label: `최대 ${isMartial ? '공력' : '마력'} +${by}`, kind: 'pos' });
    }
    if (state.stats[stat] >= STAT_MOST) continue;
    let part = (grown.part[stat] || 0) + steps - had;
    let more = 0;
    for (let need = stepsFor(state.stats[stat]); need && part >= need; need = stepsFor(state.stats[stat])) { part -= need; state.stats[stat] += 1; more += 1; }
    grown.part[stat] = state.stats[stat] >= STAT_MOST ? 0 : part;
    if (!more) { deltas.push({ label: `${NAMES[stat]}에 한 걸음 (${part}/${stepsFor(state.stats[stat])})`, kind: 'pos' }); continue; }
    const by = grown.by[groupOf(skill)];
    by[stat] = (by[stat] || 0) + more;
    deltas.push({ label: `${skill.name} · ${NAMES[stat]} +${more}`, kind: 'div' });
    // One scene a turn is enough, and none twice in a row for the same ability
    const lines = GROWTH_LINES[stat];
    if (!texts.length) texts.push(`── ${NAMES[stat]} ${state.stats[stat]} ──\n\n${lines[(by[stat] - 1) % lines.length]}`);
  }
  open.grown ||= { steps: {}, part: {}, by: { martial: {}, magic: {} } };
  return { deltas, text: texts.join('') };
}

/** For the panel, by stat: { more, part, need, words }, or null outside the open world. */
export function growthRows(state) {
  if (!state.story?.open || !state.powers) return null;
  const { part = {}, by = { martial: {}, magic: {} } } = state.story.open.grown || {};
  return Object.fromEntries(Object.keys(NAMES).map(stat => {
    const from = [['무공', by.martial[stat]], ['마법', by.magic[stat]]].filter(([, n]) => n);
    return [stat, { more: from.reduce((sum, [, n]) => sum + n, 0), part: part[stat] || 0, need: stepsFor(state.stats[stat]), words: from.map(([w, n]) => `${w} +${n}`).join(' · ') }];
  }));
}
