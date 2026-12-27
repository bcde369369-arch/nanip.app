// Coloring: whoever breathes a deep art for long begins to turn into the one who made it. The rules lean the player's hand; they never take the choice.
import { HEART_ARTS } from './heartArts.js?v=1.5.0';
import { FEELINGS } from './artMakers.js?v=1.1.0';
import { makerOf } from './engraving.js?v=1.6.0';

export const COLOR = {
  GRADES: { high: 1, peak: 1.5, sole: 2 }, USE: 2, TRAIN: 3, HEARD: 0.5, MISSING: 1.5,
  TALK: -5, BOND: -3, HOME: -4, BACK: -15, LIGHT: -3,
  HABIT: 30, HEART: 60, SIGN: 85, FULL: 100, AFTER: 55, HOURS: 5, LOSS: 4, TRUST: 50
};
/** Where the feeling left in an art leans, and what goes against it. */
export const LEANS = { grudge: 'demon', longing: 'human', regret: 'angel', peace: 'watcher' };
const AGAINST = { demon: 'angel', angel: 'demon', human: 'watcher', watcher: 'human' };
export const PATH_NAMES = { angel: '지키는 길', demon: '빼앗는 길', human: '사람의 길', watcher: '지켜보는 길' };

const HABITS = {
  grudge: ['이를 악무는 버릇이 생겼다. 당신에게 없던 버릇이다.', '모르는 사람의 뒷모습에 화가 난다. 왜인지는 만든 사람만 안다.'],
  longing: ['창가에 서는 버릇이 생겼다. 기다리는 사람이 누구인지 모르겠다.', '모르는 이름을 부르며 잠에서 깬다. 수정이의 이름이 아니다.'],
  regret: ['자꾸 두 손을 내려다본다. 씻어도 무언가 묻어 있는 것 같다.', '하지 않은 일을 사과하고 싶어진다. 사과할 사람의 얼굴이 떠오르지 않는다.'],
  peace: ['말수가 줄었다. 급한 일이 급하게 느껴지지 않는다.', '누가 울고 있는데 당신은 구름을 보고 있었다. 한참 뒤에야 놀란다.']
};
const LOST = {
  grudge: '정신이 들었을 때 당신은 모르는 골목에 서 있다. 주먹이 까져 있고 벽에 금이 가 있다. 다섯 시간이 비어 있다. 다친 사람은 없다. 당신이 누구를 찾아다녔는지, 그 이름만 입안에 남아 있다.',
  longing: '정신이 들었을 때 당신은 낯선 역의 의자에 앉아 있다. 손에 두 사람분의 표가 있다. 다섯 시간이 비어 있다. 누구를 기다렸는지 모르겠다. 수정이의 얼굴이 한순간 떠오르지 않아 숨이 멎는다.',
  regret: '정신이 들었을 때 당신은 모르는 집 대문 앞에 무릎을 꿇고 있다. 다섯 시간이 비어 있다. 문을 연 사람이 누구시냐고 묻는다. 당신도 그것을 묻고 싶다.',
  peace: '정신이 들었을 때 해가 져 있다. 당신은 강가에 앉아 있다. 다섯 시간이 비어 있다. 휴대폰에 부재중 전화가 쌓여 있다. 받아야 한다는 생각이 들지 않았다는 것이 가장 무섭다.'
};
const SIGN = '거울 속의 사람이 당신보다 한 박자 늦게 눈을 감는다. 이대로 더 깊이 들어가면 하루의 일부를 그 사람에게 내주게 될 것 같다. 가까운 사람의 목소리를 듣고 싶다.';

const main = state => HEART_ARTS.find(a => a.id === state.story?.hearts?.main) || null;
const weightOf = art => COLOR.GRADES[art?.grade] || 0;
export const levelOf = n => (n >= COLOR.SIGN ? 3 : n >= COLOR.HEART ? 2 : n >= COLOR.HABIT ? 1 : 0);
export const LEVELS = ['맑음', '버릇이 섞임', '마음이 섞임', '경계에 섬'];

/** How far the player is coloured, or null when the art in use is too light for it: { n, level, name, feeling, lean, against, bonus, malus, isDue }. */
export function colorOf(state) {
  const art = main(state);
  if (!weightOf(art)) return null;
  const n = state.story.hearts.color || 0;
  const level = levelOf(n);
  const { feeling, name } = makerOf(art);
  const lean = LEANS[feeling];
  return { n, level, name: LEVELS[level], maker: name || '만든 사람', feeling, feelingName: FEELINGS[feeling].name, lean, against: AGAINST[lean], bonus: Math.min(2, level), malus: level >= 2 ? -2 : 0, isDue: n >= COLOR.FULL };
}
/** What it adds to a roll on one of the four ways: [{ label, by }]. */
export function colorPress(state, meta) {
  const color = colorOf(state);
  if (!color?.level || !meta?.path) return [];
  if (meta.path === color.lean) return [{ label: `물듦 · ${color.feelingName}`, by: color.bonus }];
  return meta.path === color.against && color.malus ? [{ label: `물듦 · ${color.feelingName}`, by: color.malus }] : [];
}
/** The act during which part of a day is given up: never in the middle of something. */
export const losesDay = (state, act) => Boolean(colorOf(state)?.isDue) && !state.story.open.event && !['event', 'end', 'refuse', 'carve', 'heir'].includes(act.type);

/** What a turn does to it. Changes `after`; returns { deltas, text }. `cost`: what was paid for an ability. */
export function settleColor(before, after, { verdict, cost = 0 }) {
  const nothing = { deltas: [], text: '' };
  if (verdict?.kind !== 'open' || !after.story.hearts?.main) return nothing;
  const hearts = after.story.hearts;
  const was = before.story.hearts?.color || 0;
  const { act, fx, success } = verdict;
  const art = main(after);
  const weight = weightOf(art);
  const hasTurned = before.story.hearts?.main !== hearts.main;
  if (fx.lostDay) {
    const { feeling } = makerOf(main(before));
    hearts.color = COLOR.AFTER;
    const bond = after.story.bond;
    after.story.bond = Math.max(0, bond - COLOR.LOSS);
    const lost = bond - after.story.bond;
    return { deltas: [{ label: `남의 하루${after.story.open?.real ? '' : ` · ${COLOR.HOURS}시간을 잃음`}${lost ? ` · 딸과의 유대 -${lost}` : ''}`, kind: 'neg' }], text: `── 남의 하루 ──\n\n${LOST[feeling]}` };
  }
  if (!weight && !was) return nothing;
  const seen = hearts.memories?.[hearts.main] || 0;
  const missing = (hearts.gifts || []).some(g => g.memory && !g.isBack);
  let up = weight && !hasTurned ? ((cost ? COLOR.USE : 0) + (act.type === 'train' && !act.body && success ? COLOR.TRAIN : 0)) * weight * (seen >= 3 ? COLOR.HEARD : 1) * (missing ? COLOR.MISSING : 1) : 0;
  const day = Math.floor((22 + before.story.open.hours) / 24) + 1;
  let down = weight ? 0 : COLOR.LIGHT;
  const warm = act.type === 'talk' && success !== false && act.who && (after.npcs.find(n => n.id === act.who)?.trust ?? 0) >= COLOR.TRUST;
  if (warm && hearts.warmed !== day) { hearts.warmed = day; down += COLOR.TALK; }
  if (after.story.bond > before.story.bond) down += COLOR.BOND;
  if (act.type === 'rest' && [before.story.open.base, 'home', 'exwife'].includes(before.story.open.spot)) down += COLOR.HOME;
  if ((hearts.gifts || []).filter(g => g.isBack).length > (before.story.hearts?.gifts || []).filter(g => g.isBack).length) down += COLOR.BACK;
  hearts.color = Math.round(Math.min(COLOR.FULL, Math.max(0, was + up + down)));
  const by = hearts.color - was;
  const level = weight ? levelOf(hearts.color) : 0;
  const deltas = by ? [{ label: `물듦 ${by > 0 ? '+' : ''}${by} (${hearts.color}/100)`, kind: by > 0 ? 'neg' : 'pos' }] : [];
  if (level <= levelOf(was) || by <= 0) return { deltas, text: '' };
  const { feeling } = makerOf(art);
  return { deltas, text: `── 물듦 ──\n\n${level === 3 ? SIGN : HABITS[feeling][level - 1]}` };
}

/** Tells the AI how far it has gone. */
export function colorWords(state) {
  const color = colorOf(state);
  if (!color?.level) return '';
  return `주인공은 심법을 만든 사람(${color.maker})의 마음에 물들고 있다: ${color.name}, ${color.feelingName}. 모르는 버릇이나 말투가 ${color.level === 1 ? '아주 가끔' : '한 번씩'} 비친다. 주인공의 선택과 딸을 찾는 마음은 그대로다. 주인공 대신 결정하지 마라.`;
}
