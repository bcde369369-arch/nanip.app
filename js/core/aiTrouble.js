// Says in plain words why the AI did not answer. `stop` means that asking again now cannot help.
const TROUBLES = [
  [/밤 12시에 다시|관리자로 로그인/, { stop: true }], // the site's own no, already in plain words
  [/HTTP 402|\(402\)/, { stop: true, text: 'AI 사용 요금이 떨어져 AI가 답하지 않습니다. Google AI Studio에서 결제를 충전하면 다시 됩니다.' }],
  [/HTTP 40[13]|\(40[13]\)|API key/i, { stop: true, text: 'AI 키가 거절되었습니다. 키가 맞는지 확인해 주세요.' }],
  [/HTTP 429|\(429\)/, { stop: true, text: 'AI를 짧은 시간에 너무 많이 썼습니다. 잠시 뒤에 다시 눌러 주세요.' }],
  [/timeout/, { stop: false, text: 'AI가 제때 답하지 못했습니다. 다시 눌러 주세요.' }]
];

export function aiTrouble(reason) {
  const words = String(reason || '');
  const known = TROUBLES.find(([sign, trouble]) => sign.test(words) || words === trouble.text)?.[1];
  return known ? { text: words, ...known } : { stop: false, text: words || 'AI에 연결하지 못했습니다.' };
}
