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

/** How a good turn is built, step by step. Told as steps and not as a text: a sample text is copied, lines and all. */
export const GRIP_STEPS = {
  person: '상대가 뜻밖의 말로 가로막거나 엉뚱하게 받는다 → 당신이 눈에 보이는 것을 들어 따진다 → 상대가 태연하게 더 이상한 대답을 한다 → 당신이 그 말을 물건으로 확인한다 → 물건에서 상대가 말하지 않은 사정이 드러난다 → 상대가 마지못해 한 가지를 털어놓는다',
  alone: '하려던 일이 생각대로 되지 않는다 → 까닭을 찾다가 적힌 글이나 남은 자국을 읽는다 → 먼저 왔던 누군가가 여기서 같은 일을 겪었다는 것을 안다 → 그 사람이 어디서 틀렸는지 보인다 → 당신도 이미 똑같이 하고 있다',
  fight: '몸이 먼저 위험을 알아챈다 → 부딪친다 → 생각과 다른 일이 벌어진다 → 그 때문에 자리나 손에 든 것이 바뀐다 → 한 번 더 부딪쳐 갈린다 → 끝난 뒤에 남은 것이 보인다',
  below: '음성이 엉뚱한 때 끼어든다 → 당신이 따진다 → 음성이 아무렇지 않게 자기도 모른다고 한다 → 그 말대로 해 보거나 거꾸로 해 본다 → 눈앞의 것이 음성의 말과 뜻밖의 데서 들어맞는다 → 둘 다 잠깐 말이 없다'
};

/** Written before the scene itself, so that the scene knows where it goes. Nobody sees it. */
export const GRIP_PLAN = '"plan": {"want": "누가 무엇을 바라는가", "turn": "무엇이 어떻게 뒤집히는가", "why": "그렇게 되는 까닭. 앞부분의 어느 물건이나 말 때문인가", "last": "실제로 쓸 마지막 문장"},';
/** Written after the scene: what was left open in it. */
export const GRIP_AFTER = '"left": "본문에 나왔는데 왜 그런지 말하지 않아 읽는 사람이 궁금해할 것 하나. 무엇이 어디에 있었고 무엇이 이상했는지 한 구절로. 평범한 물건은 적지 않는다. 없으면 빈 문자열",';

/** Puts back together what was broken in the middle of a sentence. */
export const mendBreaks = text => String(text || '').replace(/([가-힣,])\s*\n+\s*(?=([가-힣]+)([.!?…,]?))/g, (_, end, word, mark) => end + (end !== ',' && mark && word.length <= 2 ? '' : ' '));

// What the AI falls back on when nothing happens in its scene
export const WORN = ['서늘', '차가운', '미세하게', '희미하게', '정적', '고요', '침묵', '냉기', '코끝을 스치', '귓가를 맴돌', '파고든다', '소름', '묵직', '가라앉은 목소리', '흩날리'];

/** The last thing the AI reads before it writes. ways: what the writing engine chose, in words. */
export function gripCheck(state, { hasPeople = false, ways = '', opening = null, aside = null, isPaid = false, voices = [], length = [650, 1000], isWon = true, isFight = false, steps = '', ending = '' } = {}) {
  const grip = gripOf(state, { hasPeople });
  const isBelow = grip.where === 'below';
  return `

[재미. 문체나 다른 연출 지침과 부딪치면 이것이 먼저다]
- 이 글은 읽는 놀이다. 읽는 사람은 “그래서 어떻게 됐는데?”를 알고 싶어 한다. 무엇이 일어났는지가 먼저이고 풍경은 거든다.
- ${opening ? `${opening.say} ` : '첫 문장부터 일이 벌어진다. '}날씨, 하늘, 건물 설명으로 시작하지 않는다. ${isWon ? '한 일이 무엇을 바꾸었는지' : '왜 안 되었고 무엇이 나빠졌는지'} 셋째 문단 안에 나온다.
- 풍경은 한 장면에 세 문장까지다. 물건은 둘까지만 고르고, 나온 물건은 뒤에서 한 번 더 쓰인다. 다시 쓰이지 않을 것은 적지 않는다.
- 문장마다 새로운 것을 하나씩 알려 준다. 앞 문장을 다른 말로 되풀이한 문장, 빼도 이야기가 이어지는 문장은 지운다.
- ${isFight ? '싸움은 말로 설명하지 않고 몸과 물건으로 보여 준다. 한 움직임이 다음 움직임의 까닭이 된다. 힘이 세다, 빠르다고 적지 않고 무엇이 어떻게 되었는지 적는다.' : hasPeople ? '말을 세 번 넘게 주고받는다. 저마다 바라는 것이 있다. 묻는 말을 피하는 것은 한 장면에 한 번까지다. 그다음에는 알아들을 수 있게 대답한다. 모든 말은 바로 앞의 말을 듣고 하는 말이다. 말마다 손짓을 붙이지 않는다. 서로 말만 주고받는 데가 있어야 한다.\n- 대답은 사람, 날짜, 물건 이름이 든 쉬운 말이다. 속담이나 선문답처럼 말하지 않는다. 나쁜 보기: ‘끝은 늘 밥을 다 먹은 뒤에 옵니다.’ 좋은 보기: ‘주방 보던 김 씨가 그믐날 솥을 두고 갔습니다.’ 당신은 묻기만 하지 않는다. 적어도 한 번은 제 사정을 말하거나, 짐작을 말하거나, 싫다고 한다.' : isBelow ? '머릿속 음성과 말을 두 번 넘게 주고받는다. 음성은 해설자가 아니라 성격 있는 한 사람이다. 투덜대고, 놀리고, 가끔 틀린다. 존댓말인지 반말인지는 위에 적힌 말투를 끝까지 지킨다.' : '혼자여도 말이나 글씨가 한 번은 나온다. 혼잣말, 쪽지, 방송, 적힌 이름 같은 것이다.'}
- ${aside ? `당신은 평범한 아버지였던 회사원이다. 급한 가운데 엉뚱하게 ‘${aside}’ 생각이 한 문장 스친다. 그 생각이 눈앞의 일과 맞물린다. 당신의 생각일 뿐, 다른 사람의 입에서도 눈앞의 물건으로도 나오지 않는다. 다른 회사나 집 이야기는 덧붙이지 않는다.` : '이번에는 회사, 아파트, 살림살이를 떠올리지 않는다. 눈앞의 일만 쓴다.'} 수정이의 엄마와는 이혼했다. 아내가 해 주던 일을 지어내지 않는다.
${ways && `${ways}\n`}- 끝맺음: ${ending ? ending : isPaid ? '까닭을 알게 된 사람의 짧은 말이나 손짓에서 끊는다.' : isFight ? '싸움이 남긴 것 하나를 보는 데서 끊는다. 떨어진 물건, 못 쓰게 된 손, 상대의 낯빛 가운데 하나다.' : grip.ending} 끝에 나오는 것은 앞에서 이미 나온 물건이나 사람이다. 마지막에 새 물건, 새 글자, 새 소리를 갑자기 내놓지 않는다. 마지막 문단은 짧은 한 문장이다.
- 닳은 말을 쓰지 않는다: ${WORN.join(', ')}. ‘당신은 ~을 느낀다’도 쓰지 않는다.
- 앞 문장과 뒤 문장은 까닭으로 이어진다. 갑자기 나온 물건이나 소리는 바로 다음에 쓰임이 있어야 한다. 말이 되지 않는 멋진 문장보다 말이 되는 쉬운 문장을 쓴다.
- 사람은 위에 적힌 성격과 말투 그대로다. 점잖은 사람은 점잖게 우습고, 따뜻한 사람은 따뜻하게 우습다. 사람을 괴물처럼 굴리거나 끔찍한 말을 시켜 뒤집지 않는다. 존댓말을 쓰던 사람은 끝까지 존댓말, 반말을 쓰던 사람은 끝까지 반말이다. 말투 설명을 본문에 옮겨 적지 않는다.${voices.length ? ` ${voices.map(v => `${v.name}: ${v.voice}`).join(' / ')}` : ''}
- 당신도 말을 한다. 당신의 말은 큰따옴표 안에 짧게 쓴다.
- 이미 나온 글의 문장과 몸짓을 되풀이하지 않는다.${isBelow ? '\n- 여기는 땅 밑이다. 바깥의 거리, 자동차, 도시 사람은 보이지도 들리지도 않는다.' : ''}
- 수정이의 이름, 물건, 목소리, 발자국, 전화, 그림, 그리고 누구 것인지 모를 작은 발자국이나 작은 손은 뒤집기나 무서운 끝맺음에 쓰지 않는다. 누가 수정이를 보았다거나 어떤 아이가 여기 있었다, 지나갔다는 말도 지어내지 않는다. 딸을 찾는 사람에게 거짓 흔적을 주면 이야기가 망가진다. 당신이 딸을 떠올리는 것은 괜찮고, 그때는 따뜻하거나 우습다.
- 실제 상표와 가게 이름은 쓰지 않는다.
- 새 적, 새 단서, 큰 부상, 얻는 물건은 위에 적힌 것 말고는 지어내지 않는다. 재미는 말과 행동과 뒤집힘에서 나온다.
- 분량은 공백까지 ${length[0]}~${length[1]}자다. ${length[0]}자가 안 되면 일이 덜 일어난 것이다. 풍경을 늘리지 말고 말을 한 번 더 주고받거나 한 번 더 어긋나게 한다. 일이 다 일어났으면 거기서 끝낸다.
- 어려운 말로 멋을 부린 문장보다 누구나 한 번에 알아듣는 문장을 쓴다. 주어와 풀이가 맞아야 한다.

[재미의 짜임. 이 차례를 이 장면의 사람과 물건으로 새로 채운다]
${steps || GRIP_STEPS[isFight ? 'fight' : grip.where]}`;
}
