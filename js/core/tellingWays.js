// The store of ways to tell: how a scene is made worth reading, apart from how its sentences sound (that is the style).
// All of it is written for this game. The rules choose from here; the AI only follows. Pure: no DOM, no storage, no network.

/** What a way tastes of. The author says how much of each the game gets. */
export const FLAVOURS = { fear: '공포', laugh: '웃음', heart: '감정', tense: '긴장', talk: '말맛', seed: '떡밥' };
export const AMOUNTS = ['적게', '보통', '많이'];
const PLAIN = 1;

/** { fear: 0..2, ..., shelf: 0..2 }, or null when everything is as usual. */
export function readMix(raw) {
  const mix = Object.fromEntries([...Object.keys(FLAVOURS), 'shelf'].map(id => [id, [0, 1, 2].includes(raw?.[id]) ? raw[id] : PLAIN]));
  return Object.values(mix).every(v => v === PLAIN) ? null : mix;
}
export const amountOf = (mix, id) => mix?.[id] ?? PLAIN;

// part: 'turn' overturns something in the scene, 'how' is a manner of telling it. A scene gets one of each, so that two never fight.
// at: a alone, p with somebody, b under the ground. suits: the style it sounds best in. after: turns that must have been told before.
const way = (id, part, flavour, at, name, say, more = {}) => ({ id, part, flavour, at, name, say, ...more });
const turn = (id, ...rest) => way(id, 'turn', ...rest);
const how = (id, ...rest) => way(id, 'how', ...rest);
const fight = (id, ...rest) => way(id, 'fight', ...rest);

export const WAYS = [
  // ----- what turns -----
  turn('count', 'fear', 'ab', '맞지 않는 수', '당신이 세어 본 것이 하나 맞지 않는다. 다시 세어도 맞지 않는다. 까닭은 적지 않는다.', { suits: 'short' }),
  turn('before', 'fear', 'a', '먼저 온 사람', '누군가 당신보다 먼저 똑같은 일을 했다는 자국이 있다. 그 사람은 끝까지 하지 못했다.'),
  turn('rule', 'fear', 'a', '이미 어긴 규칙', '적혀 있는 규칙 하나를 읽는다. 다 읽고 나서야 당신이 이미 그것을 어겼다는 것을 안다. 벌은 적지 않는다.'),
  turn('mimic', 'fear', 'b', '서툰 흉내', '어둠 속의 것이 당신이 한 일을 서툴게 흉내 낸다. 하나가 틀렸고, 그 틀린 것 때문에 더 가깝게 느껴진다.'),
  turn('answer', 'fear', 'b', '늦은 대답', '당신이 한 일에 돌이나 바람이나 뼈가 있어서는 안 될 때 대답한다. 한 박자 늦게, 한 번 더.', { suits: 'short' }),
  turn('clumsy', 'laugh', 'apb', '볼품없는 실패', '당신이 하려던 일이 볼품없이 어긋난다. 회사원이던 몸과 버릇이 튀어나온다. 우습고 조금 짠하다. 결과는 위에 적힌 그대로다.'),
  turn('joke', 'laugh', 'p', '농담이 아닌 농담', '상대가 농담을 한다. 다 듣고 나면 농담이 아니다.', { suits: 'talk' }),
  turn('wrongman', 'laugh', 'p', '사람을 잘못 봄', '상대가 당신을 다른 사람으로 잘못 알거나 당신의 행색을 잘못 읽는다. 바로잡기 전에 한마디가 더 나온다.', { suits: 'talk' }),
  turn('odd', 'laugh', 'p', '엉뚱한 급한 일', '상대가 이 상황에 어울리지 않는 엉뚱한 것을 묻는다. 그 사람에게는 그것이 제일 급하다.', { suits: 'talk' }),
  turn('remark', 'laugh', 'b', '음성의 한마디', '머릿속 음성이 당신의 행동을 두고 한마디 한다. 엉뚱하고 우스운데, 그 말 때문에 앞에 있는 것이 새로 보인다.', { suits: 'talk' }),
  turn('dayof', 'heart', 'a', '남긴 물건', '여기 있던 어른이 남긴 물건 하나로 그 사람의 하루를 짐작하게 한다. 처음에는 우습고, 끝에 가서 왜 그랬는지 알면 웃을 수 없다.', { suits: 'long' }),
  turn('gift', 'heart', 'p', '저도 필요한 것', '상대가 하찮아 보이는 것 하나를 나누어 준다. 그 사람에게도 하나뿐이었다는 것을 받은 뒤에 안다. 먹거나 쓰면 없어지는 것이다.', { suits: 'long' }),
  turn('habit', 'heart', 'p', '아직 하는 버릇', '상대가 이제 필요 없어진 일을 여전히 한다. 누구를 위해 하던 일인지 말끝에 드러난다. 그 누구는 어른이다.', { suits: 'long' }),
  turn('kept', 'heart', 'a', '못 버린 것', '버렸어야 할 어른의 물건이 가장 좋은 자리에 놓여 있다. 까닭은 물건이 스스로 말하게 한다.', { suits: 'long' }),
  turn('soft', 'heart', 'b', '놀리지 않는 음성', '늘 놀리던 음성이 이번 한 번은 놀리지 않는다. 당신도 그것을 알고 아무 말 하지 않는다.', { suits: 'long' }),
  turn('price', 'tense', 'p', '먼저 부르는 값', '상대가 대답보다 먼저 작은 것 하나를 해 달라고 한다. 왜 하필 그것인지는 말끝에 드러난다.', { suits: 'talk' }),
  turn('wrongsafe', 'tense', 'a', '틀린 안심', '당신이 처음에 그렇다고 믿은 작은 것이 틀렸다는 것을 물건 하나로 뒤집는다. 뒤집는 문장은 짧게 혼자 선다.', { suits: 'short' }),
  turn('stopped', 'tense', 'ab', '멎은 소리', '당신이 다른 일에 정신이 팔린 사이 내내 들리던 소리 하나가 멎는다. 멎었다는 것을 늦게 안다.', { suits: 'short' }),
  turn('knows', 'tense', 'p', '아는 척하지 않는 사람', '상대가 당신이 말하지 않은 하찮은 것 하나를 알고 있다. 어떻게 알았는지는 평범하고, 그 평범함이 더 개운하지 않다. 수정이의 일은 아니다.'),
  turn('lie', 'talk', 'p', '들통나는 거짓말', '상대가 별것 아닌 거짓말을 하고, 손이나 물건이 그것을 들통낸다. 당신은 모른 척할 수도 있다. 수정이의 일로는 거짓말하지 않는다.', { suits: 'talk' }),
  turn('cross', 'talk', 'p', '서로 다른 이야기', '두 사람이 서로 다른 이야기를 하고 있었다는 것이 대화 끝에 드러난다.', { suits: 'talk' }),
  turn('slip', 'talk', 'p', '너무 나간 말', '상대가 하지 않으려던 말을 하나 흘린다. 바로 다른 이야기로 덮는데, 덮는 솜씨가 서툴다.', { suits: 'talk' }),
  turn('notice', 'talk', 'a', '다시 읽는 글', '낡은 안내문이나 쪽지에 적힌 말이 지금 이 자리에서 다른 뜻이 된다. 적힌 글을 그대로 보여 준다.'),
  turn('quarrel', 'talk', 'b', '음성과 다툼', '음성과 당신이 하찮은 것을 두고 짧게 다툰다. 이긴 쪽이 이긴 것 같지 않게 끝난다.', { suits: 'talk' }),
  turn('return', 'seed', 'apb', '돌아온 물건', '[최근 전개]에 나왔던 물건 하나가 다른 뜻으로 돌아온다. 그때는 아무것도 아니었다. 처음 나온 듯이 쓰지 않는다. 수정이의 물건은 고르지 않는다.', { after: 3 }),
  turn('oldword', 'seed', 'apb', '돌아온 말', '[최근 전개]에서 누가 했던 말 한마디가 이 자리에서 뒤늦게 이해된다. 그 말을 짧게 그대로 옮긴다.', { after: 3 }),

  // ----- how it is told -----
  how('near', 'fear', 'ab', '세 걸음', '소리나 자국 하나를 세 번 나누어 보인다. 나올 때마다 조금 더 가깝다. 정체는 적지 않는다.', { suits: 'short' }),
  how('absent', 'fear', 'apb', '없는 소리', '이 자리에서 들려야 할 소리 하나가 들리지 않는다는 것을 지나가는 말처럼 적고, 끝에 가서 한 번 더 건드린다.'),
  how('part', 'fear', 'ab', '일부만', '이상한 것은 한 부분만 보인다. 전체가 어떻게 생겼는지는 읽는 사람이 맞추게 둔다.'),
  how('flat', 'fear', 'p', '담담한 말투', '가장 무서운 사실을 가장 담담한 말투로, 다른 이야기 하는 김에 말하게 한다. 말한 사람은 무서운 줄 모른다.'),
  how('thrice', 'laugh', 'apb', '세 번째에 깨짐', '비슷한 짧은 문장을 두 번 되풀이하고 세 번째에서 깨뜨린다. 깨진 것이 우습다.', { suits: 'short' }),
  how('ledger', 'laugh', 'apb', '살림 걱정', '가장 급한 순간에 당신은 값, 영수증, 빨래, 회사 결재 같은 살림 걱정을 한다. 그 걱정이 뜻밖에 이 자리의 일과 맞물린다.'),
  how('deadpan', 'laugh', 'pb', '큰일을 작게', '모두가 큰일을 하찮은 일처럼 말한다. 아무도 웃지 않는다. 놀라는 사람은 당신뿐이다.', { suits: 'talk' }),
  how('hand', 'heart', 'ap', '손으로 보이는 마음', '마음을 가리키는 말을 하나도 쓰지 않는다. 물건을 만지는 손만 보인다.', { suits: 'long' }),
  how('unsaid', 'heart', 'pb', '하다 만 말', '누군가 말을 꺼내다 만다. 무슨 말이었는지는 그다음 행동이 알려 준다.'),
  how('warm', 'heart', 'ap', '따뜻한 것 하나', '이 자리에 따뜻한 것이 딱 하나 있다. 그것이 식지 않았는지 끝에 한 번 더 확인한다.', { suits: 'long' }),
  how('clock', 'tense', 'apb', '줄어드는 것', '줄어드는 것 하나를 정해 두고 세 번 보인다(불빛, 물, 남은 자리, 발밑의 폭). 마지막에는 거의 없다. 다 없어지지는 않는다.', { suits: 'short' }),
  how('reader', 'tense', 'apb', '읽는 사람이 먼저', '당신이 보고도 지나친 것을 읽는 사람은 알아차리게 적는다. 당신은 장면 끝까지 그것을 말하지 않는다.'),
  how('slow', 'tense', 'apb', '느려지는 순간', '가장 중요한 한순간만 느리게 쓴다. 손, 닿은 것, 바뀐 것을 한 문장씩 적는다. 나머지는 빠르게 지나간다.', { suits: 'long' }),
  how('handlie', 'talk', 'p', '말과 다른 손', '말하는 사람의 손이 말과 다르게 움직이는 것을 두 번 보인다. 왜 다른지 풀이하지 않는다.'),
  how('askback', 'talk', 'pb', '되묻기', '묻는 말에 되묻거나 묻지 않은 것을 답한다. 말은 한 줄을 넘기지 않는다. 짧을수록 좋다.', { suits: 'talk' }),
  how('exact', 'talk', 'ap', '너무 정확한 수', '누군가 말하거나 적어 둔 수가 쓸데없이 정확하다(열한 걸음, 나흘 하고 반나절). 왜 그렇게 정확한지 끝에서 짐작된다.'),
  how('plant', 'seed', 'apb', '지나치는 물건', '물건 하나를 짧게 스쳐 보이고 까닭을 말하지 않는다. 읽는 사람이 나중에 떠올릴 만큼만 이상하다.'),
  how('echo', 'seed', 'apb', '첫 줄과 끝 줄', '첫 문단에 나온 말이나 물건이 마지막 문단에 다시 나온다. 같은 말인데 뜻이 바뀌어 있다.', { suits: 'long' }),

  // ----- fights: who wins and who is hurt is the engine's -----
  fight('tell', 'tense', 'apb', '상대의 버릇', '상대가 움직이기 전에 꼭 하는 작은 버릇 하나를 먼저 보여 준다. 승패를 가르는 순간에 그 버릇이 다시 나온다.'),
  fight('place', 'tense', 'apb', '자리의 물건', '이 자리에 있던 하찮은 물건 하나가 싸움의 흐름을 바꾼다. 물건은 첫머리에 미리 보여 둔다.'),
  fight('breath', 'tense', 'apb', '한 번의 숨', '싸움 한가운데 모든 것이 멎는 한 순간을 둔다. 숨소리만 있다. 그다음 문장은 한 단어다.', { suits: 'short' }),
  fight('banter', 'talk', 'pb', '싸우다 하는 말', '상대가 엉뚱하게 들리는 말을 한 번 한다. 맞붙은 뒤에야 그것이 이 싸움을 두고 한 말이었음을 안다.', { suits: 'talk' }),
  fight('office', 'laugh', 'apb', '회사원의 싸움', '당신은 무술가처럼 싸우지 않는다. 짐을 나르고 문을 밀던 몸으로 싸운다. 그 엉성함이 한 번 통하거나 한 번 발목을 잡는다. 어느 쪽인지는 결과를 따른다.'),
  fight('dread', 'fear', 'apb', '아파하지 않음', '맞은 상대의 반응이 하나 어긋난다. 아파해야 할 때 다른 것을 한다. 까닭은 적지 않는다.')
];
export const wayById = id => WAYS.find(w => w.id === id) || null;
