// What the dying monk asked for: that the head of the temple is told. The player may tell it, tell it otherwise, or never go; each is remembered.
// story.open.words = { day: when it was asked, end: 'told' | 'hidden' | 'late', at: the day it ended }. Pure rules, no AI.
export const WORDS = { HEAD: 'haewol', SPOT: 'temple', LATE: 20 };

const TOLD = `해월은 비질을 멈추지 않는다. 당신이 다 말할 때까지 재를 쓴다. 쓴 자리에 재가 다시 앉는다.

“열한 명이 다 거기 있었습니까.”

“예.”

“신발은요.”

“열두 켤레였습니다.”

비질이 멎는다. 당신은 그의 발을 본다. 맨발이다. 발톱 밑에 아직 재가 박혀 있다.

“저녁 종을 치러 올라왔습니다.” 해월이 말한다. “그날은 제가 칠 차례가 아니었습니다. 바람이 쐬고 싶었습니다. 내려가 보니 문이 안에서 잠겨 있더군요. 사제들이 잠갔습니다. 저를 못 들어오게 하려고.”

그가 댓돌 있던 자리를 본다. 신발은 없다.

“열두 번째 자리가 비어 있었다고요.” 해월이 웃는다. 처음 보는 웃음이고, 다시 보고 싶은 웃음은 아니다. “그 사람은 끝까지 저를 탓하지 않고 갔군요.”

그가 빗자루를 당신에게 맡기고 종각으로 간다. 종을 열한 번 친다. 한참 있다가, 한 번을 더 친다.`;
const HIDDEN = `“아무도 없었습니다.”

해월이 비질을 멈춘다. 당신의 소매를 본다. 소매에 묻은 것은 재가 아니다.

“그렇습니까.” 그가 다시 쓴다. “그럼 제가 잘못 들은 모양입니다. 밤마다 밑에서 저를 부르기에.”

한참을 쓸다가 덧붙인다.

“열한 명이서.”`;
export const LATE_NEWS = '운봉사의 해월이 맨손으로 땅을 팠다. 아흐레 만에 열한 사람을 안고 올라왔다. 누가 먼저 다녀갔더라고, 눈을 보면 안다고 했다. 왜 말해 주지 않았는지는 묻지 않았다.';

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const isOpenYet = open => Boolean(open.words && !open.words.end);
export function askWords(open, day) { open.words = { day }; }

/** Only where the monk can be found, and only while it is still news. */
export function wordChoices(state, spot) {
  const { open } = state.story;
  if (!isOpenYet(open) || open.event || open.finale || open.piece !== null || spot.id !== WORDS.SPOT) return [];
  if (!state.npcs.find(n => n.id === WORDS.HEAD)?.isAlive) return [];
  return [
    { ...plain, act: { type: 'word', how: 'told' }, text: '맨발의 스님에게 지하에서 들은 마지막 말을 전한다.', note: '마지막 스님의 부탁' },
    { ...plain, act: { type: 'word', how: 'hidden' }, text: '지하에는 아무도 없었다고 말한다.', note: '마지막 스님의 부탁' }
  ];
}
/** The same in the player's own words. */
export const saysWords = (state, text, who, spot) => (who === WORDS.HEAD && wordChoices(state, spot).length && /(지하|땅 ?밑|아래에서|전각|열두 번째|마지막 말|스님들|아르가쉬)/.test(text) ? { type: 'word', how: /(없었|못 봤|모른다고)/.test(text) ? 'hidden' : 'told' } : null);

export function judgeWord(state, act, spot) {
  if (!wordChoices(state, spot).some(c => c.act.how === act.how)) return { tell: '그 말은 이미 할 때를 지났다.', fx: {} };
  return act.how === 'told'
    ? { tell: TOLD, fx: { words: 'told', trust: { [WORDS.HEAD]: 25 }, mem: [{ id: WORDS.HEAD, words: '땅 밑에서 죽은 스님의 마지막 말을 전해 주었다' }], rep: { keeper: 10 }, deed: { text: '땅 밑에서 들은 마지막 말을 해월에게 전했다', good: 2 } } }
    : { tell: HIDDEN, fx: { words: 'hidden', trust: { [WORDS.HEAD]: -15 }, mem: [{ id: WORDS.HEAD, words: '땅 밑에 아무도 없었다고 거짓말했다' }], rep: { keeper: -6 }, deed: { text: '땅 밑에서 본 것을 해월에게 숨겼다', good: -2 } } };
}
export function wordsAfter(open, how, day) { if (isOpenYet(open)) Object.assign(open.words, { end: how, at: day }); }
/** After too long he finds them himself. Returns the news, or ''. */
export function wordsDay(open, day) {
  if (!isOpenYet(open) || day - open.words.day < WORDS.LATE) return '';
  Object.assign(open.words, { end: 'late', at: day });
  return LATE_NEWS;
}
