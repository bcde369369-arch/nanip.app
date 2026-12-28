// What keeps a turn worth reading: something happens at once, somebody wants something, one thing turns, and it breaks off early.
// The rules choose the turn and the ending, so that no two scenes in a row are built alike. The AI only writes them.
// Pure: no DOM, no storage, no network.

/** How long a turn is told, in letters. A turn is ended when its thing has happened, never filled up. */
export const GRIP_LENGTH = { calm: [450, 750], novel: [650, 1000], epic: [1300, 2000], fast: [350, 550] };
export const gripLength = (length, isRolled) => (GRIP_LENGTH[!isRolled && length !== 'fast' ? 'calm' : length] || GRIP_LENGTH.novel);

/** What turns in the scene. None of them brings a foe, a clue, a wound or a thing to keep: those are the engine's. */
export const TURNS = {
  alone: [
    '여기 있던 어른이 남긴 물건 하나로 그 사람의 하루를 짐작하게 한다. 처음에는 우습고, 끝에 가서 왜 그랬는지 알면 웃을 수 없다.',
    '당신이 처음에 그렇다고 믿은 작은 것이 틀렸다는 것을 물건 하나로 뒤집는다. 뒤집는 문장은 짧게 혼자 선다.',
    '당신이 세어 본 것이 하나 맞지 않는다. 다시 세어도 맞지 않는다. 까닭은 적지 않는다.',
    '당신이 하려던 일이 볼품없이 어긋난다. 회사원이던 몸과 버릇이 튀어나온다. 우습고 조금 짠하다.',
    '누군가 당신보다 먼저 똑같은 일을 했다는 자국이 있다. 그 사람은 끝까지 하지 못했다.',
    '낡은 안내문이나 쪽지에 적힌 말이 지금 이 자리에서 다른 뜻이 된다. 적힌 글을 그대로 보여 준다.'
  ],
  person: [
    '상대가 대답보다 먼저 작은 것 하나를 달라고 한다. 왜 하필 그것인지는 말끝에 드러난다.',
    '상대가 별것 아닌 거짓말을 하고, 손이나 물건이 그것을 들통낸다. 당신은 모른 척할 수도 있다. 수정이의 일로는 거짓말하지 않는다.',
    '상대가 이 상황에 어울리지 않는 엉뚱한 것을 묻는다. 그 사람에게는 그것이 제일 급하다.',
    '상대가 당신을 다른 사람으로 잘못 알거나 당신의 행색을 잘못 읽는다. 바로잡기 전에 한마디가 더 나온다.',
    '상대가 농담을 한다. 다 듣고 나면 농담이 아니다.',
    '두 사람이 서로 다른 이야기를 하고 있었다는 것이 대화 끝에 드러난다.'
  ],
  below: [
    '머릿속 음성이 당신의 행동을 두고 한마디 한다. 엉뚱하고 우스운데, 그 말 때문에 앞에 있는 것이 새로 보인다.',
    '어둠 속의 것이 당신이 한 일을 서툴게 흉내 낸다. 하나가 틀렸고, 그 틀린 것 때문에 더 가깝게 느껴진다.',
    '음성과 당신이 짧게 다툰다. 다투는 사이에 소리 하나가 멎은 것을 둘 다 늦게 안다.',
    '당신이 한 일에 돌이나 바람이나 뼈가 있어서는 안 될 때 대답한다. 한 박자 늦게, 한 번 더.'
  ]
};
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

/** What this turn is built on: { turn, ending }. */
export function gripOf(state, { hasPeople = false } = {}) {
  const { open } = state.story;
  const where = open.piece !== null ? 'below' : hasPeople ? 'person' : 'alone';
  return { where, turn: inTurn(TURNS[where], open.seed, state.turn), ending: inTurn(ENDINGS, open.seed + 3, state.turn) };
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
const WORN = ['서늘', '차가운', '미세하게', '희미하게', '정적', '고요', '침묵', '냉기', '코끝을 스치', '귓가를 맴돌', '파고든다', '소름', '묵직', '가라앉은 목소리', '흩날리'];

/** The last thing the AI reads before it writes. `isFight`: a fight has rules of its own for what must happen. */
export function gripCheck(state, { hasPeople = false, isFight = false, length = [650, 1000], isWon = true, text = '' } = {}) {
  const grip = gripOf(state, { hasPeople });
  const isBelow = grip.where === 'below';
  return `

[재미. 다른 연출 지침과 부딪치면 이것이 먼저다]
- 이 글은 읽는 놀이다. 읽는 사람은 “그래서 어떻게 됐는데?”를 알고 싶어 한다. 무엇이 일어났는지가 먼저이고 풍경은 거든다.
- 첫 문장부터 당신의 행동이 벌어진다. 날씨, 하늘, 건물 설명으로 시작하지 않는다. ${isWon ? '한 일이 무엇을 바꾸었는지' : '왜 안 되었고 무엇이 나빠졌는지'} 셋째 문단 안에 나온다.
- 풍경은 한 장면에 세 문장까지다. 물건은 둘까지만 고르고, 나온 물건은 뒤에서 한 번 더 쓰인다. 다시 쓰이지 않을 것은 적지 않는다.
- 문장마다 새로운 것을 하나씩 알려 준다. 앞 문장을 다른 말로 되풀이한 문장, 빼도 이야기가 이어지는 문장은 지운다.
- ${hasPeople ? '말을 세 번 넘게 주고받는다. 묻는 말에 곧이곧대로 답하지 않는다. 저마다 바라는 것이 있고, 그것을 숨기거나 엉뚱하게 드러낸다.' : isBelow ? '머릿속 음성과 말을 두 번 넘게 주고받는다. 음성은 해설자가 아니라 성격 있는 한 사람이다. 투덜대고, 놀리고, 가끔 틀린다.' : '혼자여도 말이나 글씨가 한 번은 나온다. 혼잣말, 쪽지, 방송, 적힌 이름 같은 것이다.'}
- 당신은 평범한 아버지였던 회사원이다. 무서울수록 엉뚱하고 살림살이 같은 생각을 한다. 그런 생각이 한 번 나온다.
${isFight ? '' : `- 이번 장면에서 뒤집히는 것: ${grip.turn}\n`}- 끝맺음: ${grip.ending} 마지막 문단은 짧은 한 문장이다.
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
