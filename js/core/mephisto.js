// Mephisto on the main screen: what he makes of the number. Only words; it changes nothing in the game.

export const FATES = [
  { key: 'one', from: 1, name: '그가 기다리던 숫자', face: 'one', outcome: 'crit_fail', words: ['기다리고 있었네.', '아. 드디어 자네로군.', '그 숫자를 보려고 천 년을 앉아 있었지.'] },
  { key: 'low', from: 2, name: '그가 웃는 숫자', face: 'offer', outcome: 'fail', words: ['괜찮아. 다들 그렇게 시작하지.', '낮은 숫자일수록 이야기는 길어지는 법이야.', '걱정 말게. 떨어질 곳은 아직 많으니까.'] },
  { key: 'high', from: 11, name: '그가 눈썹을 올린 숫자', face: 'high', outcome: 'success', words: ['나쁘지 않군. 들어가 보게.', '호오. 문이 저절로 열리는데.', '운이 좋군. 운은 빚이라는 것도 알고 있겠지?'] },
  { key: 'top', from: 20, name: '그가 웃음을 거둔 숫자', face: 'top', outcome: 'crit_success', words: ['……누가 네 뒤에 있지?', '잠깐. 그 주사위에 손댄 것은 내가 아니야.', '돌아보지 말게. 아직 자네를 보고 있어.'] }
];

export const FIRST_WORDS = ['굴려 보게. 손해 볼 것은 없으니.', '자네 차례야. 늘 그랬듯이.', '어서 오게. 자리는 데워 두었네.'];

/** What the number means to him. `pick` is 0 to 1. */
export function fateOf(number, pick = 0) {
  const n = Math.min(20, Math.max(1, Math.round(Number(number)) || 1));
  const fate = FATES.findLast(f => n >= f.from);
  return { ...fate, number: n, says: fate.words[Math.min(fate.words.length - 1, Math.floor(pick * fate.words.length))] };
}
