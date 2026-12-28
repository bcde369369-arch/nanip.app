// Affinity (궁합): how well a heart art and an ability of the body go together.
// The line of the art meets the energy of the ability, and what the art draws 공력 from meets the ability score it uses.
import { STAT_DEFS } from '../worlds.js';
import { ART_LINES, ART_SOURCES } from './heartArts.js?v=1.7.0';

export const ENERGIES = { angel: '맑은 기운', demon: '거친 기운', human: '땅의 기운', watcher: '고요한 기운' };
export const LINE_FITS = {
  jeong: { good: ['angel', 'human'], bad: ['demon'] },
  ma: { good: ['demon'], bad: ['angel'] },
  do: { good: ['human', 'watcher'], bad: [] },
  bul: { good: ['angel', 'watcher'], bad: ['demon'] },
  gwi: { good: ['demon', 'watcher'], bad: ['human'] },
  igye: { good: ['demon'], bad: ['watcher'] }
};
export const SOURCE_FITS = {
  emotion: ['PWR', 'INF'], pain: ['PWR', 'VIT'], memory: ['AGI', 'SNS'], calm: ['VIT', 'SNS'], nature: ['AGI', 'ARC'], soul: ['ARC', 'INF']
};

/** `by`: change to the roll, `cost`: the price in percent. */
export const FITS = {
  born: { name: '천생', by: 2, cost: -10 },
  good: { name: '맞음', by: 1, cost: -5 },
  plain: { name: '무난', by: 0, cost: 0 },
  clash: { name: '상극', by: -1, cost: 15 }
};
/** What becomes of a clash with the practice of the form, by the level of its mastery. */
export const TAMED = [-1, -1, 0, 2];

const statName = key => STAT_DEFS.find(s => s.key === key)?.name || key;

/** { id, name, by, cost, why, isTamed }. `level`: how far the form is practised, 0 to 3. Null without an art. */
export function affinityOf(art, skill, level = 0) {
  if (!art || !skill) return null;
  const line = LINE_FITS[art.line];
  const goes = line.good.includes(skill.path) ? 1 : line.bad.includes(skill.path) ? -1 : 0;
  const feeds = SOURCE_FITS[art.source].includes(skill.stat);
  // What feeds the ability does not make up for two energies that fight each other
  const id = goes < 0 ? 'clash' : ['plain', 'good', 'born'][goes + (feeds ? 1 : 0)];
  const fit = FITS[id];
  const why = [
    goes > 0 ? `${ART_LINES[art.line].name}의 숨이 ${ENERGIES[skill.path]}을 반긴다` : goes < 0 ? `${ART_LINES[art.line].name}의 숨이 ${ENERGIES[skill.path]}과 부딪친다` : '',
    feeds ? `‘${ART_SOURCES[art.source].name}’에서 나온 힘이 ${statName(skill.stat)}의 움직임을 살린다` : ''
  ].filter(Boolean).join('. ');
  return { id, name: fit.name, by: id === 'clash' ? TAMED[level] : fit.by, cost: fit.cost, why: why || '돕지도 막지도 않는다', isTamed: id === 'clash' && TAMED[level] >= 0 };
}

const signed = n => `${n > 0 ? '+' : ''}${n}`;
/** One line for the player: '궁합 천생 · 보정 +2, 드는 공력 -10%'. */
export const fitLabel = fit => `궁합 ${fit.name}${fit.isTamed ? '(다스림)' : ''}${fit.by || fit.cost ? ` · ${[fit.by && `보정 ${signed(fit.by)}`, fit.cost && `드는 공력 ${signed(fit.cost)}%`].filter(Boolean).join(', ')}` : ''}`;

/** For the AI: how it feels to use the two together. */
export const FIT_WORDS = {
  born: '심법과 무공이 한 몸처럼 맞물린다. 힘이 걸리는 데 없이 흐른다. ',
  good: '심법이 이 무공을 자연스럽게 밀어 준다. ',
  plain: '',
  clash: '심법과 무공의 기운이 몸 안에서 부딪친다. 쓸 때마다 어딘가 걸리고 쓰라리다. ',
  tamed: '서로 부딪치는 심법과 무공을 오랜 숙련으로 함께 다룬다. 두 기운이 맞부딪치는 힘까지 끌어다 쓴다. '
};
