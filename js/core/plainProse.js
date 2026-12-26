// Plain prose: keeps the numbers of the game out of the story's text.
import { STAT_DEFS } from '../worlds.js';

const KEYS = STAT_DEFS.map(s => s.key).join('|');
// Only notes in brackets are taken out, because the sentence around them stands without them
const BRACKETED = new RegExp(`\\s*[(\\[（](?=[^)\\]）]*(?:\\b(?:${KEYS}|DC|HP|MP|XP)\\b|D20|주사위|판정|난이도))[^)\\]）]{1,60}[)\\]）]`, 'gi');

const STEP_MARK = /[ \t]*[(\[（]\s*\d+\s*단계\s*[)\]）]/g;

export const stripGameNotes = text => text.replace(BRACKETED, '').replace(STEP_MARK, '');

const LONG_BLOCK = 320;
const SENTENCES_PER_BLOCK = 3;

/** Same quotation marks everywhere, and a break every few sentences where the AI wrote one long block. */
export function tidyProse(text) {
  return text.replace(/"([^"\n]+)"/g, '“$1”').split(/\n+/).map(block => block.trim()).filter(Boolean).map(block => {
    if (block.length < LONG_BLOCK) return block;
    const sentences = block.match(/[^.!?…]+[.!?…]+[”』’"]*\s*/g) || [block];
    if (sentences.join('').length < block.length) sentences.push(block.slice(sentences.join('').length));
    const blocks = [];
    let open = '';
    let count = 0;
    for (const sentence of sentences) {
      open += sentence;
      count += 1;
      const isQuoted = /[“『]/.test(open) && (open.match(/[“『]/g).length > (open.match(/[”』]/g) || []).length);
      if (count >= SENTENCES_PER_BLOCK && !isQuoted) { blocks.push(open.trim()); open = ''; count = 0; }
    }
    return [...blocks, open.trim()].filter(Boolean).join('\n\n');
  }).join('\n\n');
}

const TELLTALE_WORDS = 4;
const stems = text => new Set((text.match(/[가-힣]{2,}/g) || []).map(word => word.slice(0, 2)));

/**
 * Takes off the end of a narrative that already tells the scene to come, which is shown on its own.
 * Such a paragraph shows by its words: several that belong to the next scene and that nothing before it (`soFar`) used.
 */
export function cutForetold(narrative, sceneText, soFar) {
  const before = stems(soFar);
  const telltale = [...stems(sceneText)].filter(stem => !before.has(stem));
  const blocks = narrative.split('\n\n');
  const at = blocks.findIndex((block, i) => {
    const words = stems(block);
    return i > 0 && telltale.filter(stem => words.has(stem)).length >= TELLTALE_WORDS;
  });
  const kept = blocks.slice(0, Math.max(at, 0)).join('\n\n');
  return kept.length >= 200 ? kept : narrative;
}

const RESULT_WORDS = { crit_success: '기대를 넘는 큰 성공', success: '성공', fail: '실패', crit_fail: '최악의 실패' };
export const resultInWords = roll => (roll ? RESULT_WORDS[roll.outcome] : '정해진 결과 없음');

export function conditionInWords(state) {
  const share = state.hp / (state.maxHp || 100);
  return share < 0.25 ? '서 있기도 힘들 만큼 크게 다쳤다' : share < 0.5 ? '다쳐서 움직임이 무겁다' : share < 0.8 ? '여기저기 상처가 있다' : '크게 다친 곳은 없다';
}

export const PROSE_RULE = '본문은 소설이다. 주사위, 판정, 난이도, 능력치, 스탯, 보정, 턴, 체력 수치, ‘1합’처럼 합을 세는 말, PWR나 D20 같은 영문 약어를 절대 쓰지 마라. 성공과 실패는 몸의 움직임과 상황으로만 보여 줘라. ‘1단계’, ‘2막’, ‘장면’처럼 글의 짜임을 가리키는 말도 쓰지 마라. 이 지시문의 문장을 그대로 옮기지 마라. 인물 이름은 적힌 글자 그대로 쓴다.';
