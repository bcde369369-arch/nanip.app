// What keeps a turn worth reading: something happens at once, somebody wants something, one thing turns, and it breaks off early.
// The rules choose the turn and the ending, so that no two scenes in a row are built alike. The AI only writes them.
// Pure: no DOM, no storage, no network.

/** How long a turn is told, in letters. A turn is ended when its thing has happened, never filled up. */
export const GRIP_LENGTH = { calm: [450, 750], novel: [650, 1000], epic: [1300, 2000], fast: [350, 550] };
export const gripLength = (length, isRolled) => (GRIP_LENGTH[!isRolled && length !== 'fast' ? 'calm' : length] || GRIP_LENGTH.novel);

export const ENDINGS = [
  '누군가의 말 한마디에서 끊는다. 그 말에 대답하지 않은 채로 끝낸다.',
  '아까 나온 물건이 조금 달라져 있는 것을 보는 데서 끊는다.',
  '당신이 무언가를 알아차리는 데서 끊는다. 알아차린 것만 적고, 놀랐다고 쓰지 않는다.',
  '들려서는 안 될 쪽에서 나는 소리 하나로 끊는다.',
  '짧은 우스갯소리나 어이없는 사실 하나로 끊는다. 읽고 나서야 서늘하다.'
];

/** Goes through a whole list before anything comes twice, in an order of its own for every game. */
export function inTurn(list, seed, turn) {
  const n = list.length;
  const step = [5, 3, 7, 2].find(p => n % p && p % n !== 1) || 1; // Shares no divisor with the length, so that every one is met
  return list[(Math.floor(Math.abs(seed || 0)) + turn * step) % n];
}

/** Where the scene stands and how it ends. What turns in it comes from the store of ways. */
export function gripOf(state, { hasPeople = false } = {}) {
  const { open } = state.story;
  const where = open.piece !== null ? 'below' : hasPeople ? 'person' : 'alone';
  return { where, ending: inTurn(ENDINGS, open.seed + 3, state.turn) };
}

/** One turn told the way it should be: something happens in the first line, and the last one turns it over. */
export const GRIP_SAMPLE = `당신은 이발소 의자에 앉는다. 사흘째 감지 않은 머리다.
“어떻게 잘라 드려요?”
“그냥 단정하게요.”
가위가 사각거린다. 이발사는 솜씨가 좋고 말이 없다. 당신은 깜빡 졸다가 거울을 본다.
“저, 뒤는 안 자르셨는데요.”
“거긴 손님이 자르지 말라고 하셔서요.”
“제가요?”
“아뇨.”
이발사가 가위 끝으로 당신의 뒤통수를 가리킨다.
“이분이요.”`;

/** Written before the scene itself, so that the scene knows where it goes. Nobody sees it. */
export const GRIP_PLAN = '"plan": "바라는 것 → 뒤집히는 것 → 실제로 쓸 마지막 문장을 짧게 적는다",';

/** Puts back together what was broken in the middle of a sentence. */
export const mendBreaks = text => String(text || '').replace(/([가-힣,])\s*\n+\s*(?=([가-힣]+)([.!?…,]?))/g, (_, end, word, mark) => end + (end !== ',' && mark && word.length <= 2 ? '' : ' '));

// What the AI falls back on when nothing happens in its scene
export const WORN = ['서늘', '차가운', '미세하게', '희미하게', '정적', '고요', '침묵', '냉기', '코끝을 스치', '귓가를 맴돌', '파고든다', '소름', '묵직', '가라앉은 목소리', '흩날리'];

/** The last thing the AI reads before it writes. ways: what the writing engine chose, in words. */
export function gripCheck(state, { hasPeople = false, ways = '', length = [650, 1000], isWon = true, text = '' } = {}) {
  const grip = gripOf(state, { hasPeople });
  const isBelow = grip.where === 'below';
  return `

[재미. 문체나 다른 연출 지침과 부딪치면 이것이 먼저다]
- 이 글은 읽는 놀이다. 읽는 사람은 “그래서 어떻게 됐는데?”를 알고 싶어 한다. 무엇이 일어났는지가 먼저이고 풍경은 거든다.
- 첫 문장부터 당신의 행동이 벌어진다. 날씨, 하늘, 건물 설명으로 시작하지 않는다. ${isWon ? '한 일이 무엇을 바꾸었는지' : '왜 안 되었고 무엇이 나빠졌는지'} 셋째 문단 안에 나온다.
- 풍경은 한 장면에 세 문장까지다. 물건은 둘까지만 고르고, 나온 물건은 뒤에서 한 번 더 쓰인다. 다시 쓰이지 않을 것은 적지 않는다.
- 문장마다 새로운 것을 하나씩 알려 준다. 앞 문장을 다른 말로 되풀이한 문장, 빼도 이야기가 이어지는 문장은 지운다.
- ${hasPeople ? '말을 세 번 넘게 주고받는다. 묻는 말에 곧이곧대로 답하지 않는다. 저마다 바라는 것이 있고, 그것을 숨기거나 엉뚱하게 드러낸다.' : isBelow ? '머릿속 음성과 말을 두 번 넘게 주고받는다. 음성은 해설자가 아니라 성격 있는 한 사람이다. 투덜대고, 놀리고, 가끔 틀린다. 존댓말인지 반말인지는 위에 적힌 말투를 끝까지 지킨다.' : '혼자여도 말이나 글씨가 한 번은 나온다. 혼잣말, 쪽지, 방송, 적힌 이름 같은 것이다.'}
- 당신은 평범한 아버지였던 회사원이다. 무서울수록 엉뚱하고 살림살이 같은 생각을 한다. 그런 생각이 한 번 나온다.
${ways && `${ways}\n`}- 끝맺음: ${grip.ending} 마지막 문단은 짧은 한 문장이다.
- 닳은 말을 쓰지 않는다: ${WORN.join(', ')}. ‘당신은 ~을 느낀다’도 쓰지 않는다.
- 앞 문장과 뒤 문장은 까닭으로 이어진다. 갑자기 나온 물건이나 소리는 바로 다음에 쓰임이 있어야 한다. 말이 되지 않는 멋진 문장보다 말이 되는 쉬운 문장을 쓴다.
- 사람은 위에 적힌 성격과 말투 그대로다. 점잖은 사람은 점잖게 우습고, 따뜻한 사람은 따뜻하게 우습다. 사람을 괴물처럼 굴리거나 끔찍한 말을 시켜 뒤집지 않는다.
- 당신도 말을 한다. 당신의 말은 큰따옴표 안에 짧게 쓴다.
- 이미 나온 글의 문장과 물건을 되풀이하지 않는다.${isBelow ? '\n- 여기는 땅 밑이다. 바깥의 거리, 자동차, 도시 사람은 보이지도 들리지도 않는다.' : ''}
- 수정이의 이름, 물건, 목소리, 발자국, 전화, 그림은 뒤집기나 무서운 끝맺음에 쓰지 않는다. 누가 수정이를 보았다는 말도 지어내지 않는다. 딸을 찾는 사람에게 거짓 흔적을 주면 이야기가 망가진다. 당신이 딸을 떠올리는 것은 괜찮고, 그때는 따뜻하거나 우습다.
- 실제 상표와 가게 이름은 쓰지 않는다.
- 새 적, 새 단서, 큰 부상, 얻는 물건은 위에 적힌 것 말고는 지어내지 않는다. 재미는 말과 행동과 뒤집힘에서 나온다.
- 분량은 공백까지 ${length[0]}~${length[1]}자다. 일이 다 일어났으면 거기서 끝낸다. 채우려고 늘리지 않는다.${/이발|미용|머리를 (?:자|깎)/.test(text) ? '' : `

[재미의 본보기. 짧은 말이 오가다 마지막 말이 모두 뒤집는 짜임만 배운다. 이발소, 가위, 거울, 뒤통수 이야기는 쓰지 않는다]
${GRIP_SAMPLE}`}`;
}
