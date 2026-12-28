// Small stories that run over several turns: somebody asks for something, it does not add up, the truth comes out,
// the player chooses between two losses, and what came of it returns later. The truth is settled before the first word
// is told, so that every odd thing on the way is a true sign of it. An AI left to make it up turn by turn circles.
// The rules decide when a story starts, how far it is, and what the player chose; the AI writes it. Words only: no number,
// nobody's life and no place of the game is changed by one. Pure: no DOM, no storage, no network.
import { BANK } from './askBank.js?v=1.0.0';
import { thingsOf } from './sceneFlow.js?v=1.2.0';
import { readThread } from './sceneThreads.js?v=1.1.0';

const REST = 2; // Turns of ordinary life between two stories
const LEFT = 8; // Turns away after which it ends without the player
const BACK = 9; // Turns after which what came of it returns
const AGAIN = 14; // Turns before one person asks for something again
const KEPT = 10; // So many are remembered

export const BEATS = ['ask', 'crack', 'truth', 'pay'];

// How the truth lies under what is seen. The AI fills one of these with people and things of the place
export const SHAPES = [
  { id: 'cover', ask: '누군가를 여기서 내쫓는 일에 이름을 보태 달라', say: '나쁜 사람처럼 구는 까닭이 있다. 남의 잘못을 덮어 주느라 욕을 대신 먹고 있다.' },
  { id: 'late', ask: '기다리는 사람에게 말을 대신 전해 달라', say: '부탁한 일은 이미 늦었다. 부탁한 사람도 알고 있지만 차마 그 말을 하지 못한다.' },
  { id: 'foe', ask: '미운 사람이 여기 발을 못 들이게 막아 달라', say: '미워하는 상대가 있다. 그런데 어려울 때 몰래 도와준 사람이 바로 그 상대다.' },
  { id: 'count', ask: '사람 수를 다시 세어 여기 사람이 아닌 하나를 골라 달라', say: '여기 있는 사람 수가 하나 많다. 사람이 아닌 것이 사람인 척 섞여 제 몫의 일을 누구보다 착실히 하고 있다.' },
  { id: 'one', ask: '누가 그것을 가져야 하는지 심판을 봐 달라', say: '둘이 함께 쓸 수 없는 것 하나를 두고 두 집이 저마다 자기 것이라고 믿는다. 둘 다 거짓말은 하지 않았다.' },
  { id: 'self', ask: '누가 그랬는지 오늘 안에 잡아 달라', say: '누가 그랬는지 찾아 달라고 하지만, 그 일을 한 사람은 부탁한 사람 자신이다.' },
  { id: 'rule', ask: '규칙을 어긴 집에 찾아가 대신 말려 달라', say: '어리석어 보이는 규칙이 하나 있다. 그 규칙은 어떤 것이 지나가는 시각에 사람을 숨기려고 만든 것이다.' },
  { id: 'standin', ask: '손님이 오면 자기가 진짜라고 거들어 달라', say: '없어진 사람인 척 그 사람의 일을 대신하고 있다. 기다리는 이들이 실망할까 봐 말하지 못했다.' },
  { id: 'price', ask: '그것을 부수려는 사람을 말려 달라', say: '모두가 고마워하는 편한 것이 있다. 그것은 쓸 때마다 쓰는 사람에게서 작은 것을 하나씩 가져간다.' },
  { id: 'brave', ask: '영웅을 맞는 자리에 함께 서 달라', say: '모두가 영웅이라고 부르는 사람이 그날 도망쳤다. 정작 남아서 사람들을 내보낸 이는 욕을 먹고 있다.' },
  { id: 'both', ask: '저쪽 사람을 해가 질 때까지만 붙잡아 달라', say: '서로 맞서는 두 쪽에 똑같은 약속을 해 버렸다. 오늘이 두 약속의 날이다.' },
  { id: 'guest', ask: '밤마다 문 앞에 놓이는 것을 대신 치워 달라', say: '금 너머에서 온 것이 한 사람에게 빚을 졌고, 사람보다 꼼꼼하게 갚고 있다. 갚는 방법이 끔찍하다.' }
];

// The first story of those met early, settled word by word. what: what is asked. lie: what is said about it.
// sign: what does not fit. a, b: the two ways out, as the player would write them; ra, rb: what comes of each
export const FIRST = {
  haewol: { want: '오늘 안에 땅에 박힌 종을 망치로 깨뜨려 달라고 한다', hurry: '아랫마을 사람들이 내일 새 종각 자리를 보러 올라온다', lie: '깨진 종이라 두면 사람이 다친다고 한다', sign: '해월의 두 손바닥에 밧줄에 쓸린 생채기가 새로 나 있다', slip: '새벽마다 종소리를 들었다면서 어느 쪽에서 나는지는 모른다고 한다', truth: '산불이 난 밤 해월은 잠이 들어 종을 치지 못했다. 아랫마을 노인 둘이 늦게 피하다 다쳤다. 그 뒤로 새벽마다 밧줄로 통나무를 당겨 땅에 박힌 종을 혼자 치고, 사람들은 그것을 귀신의 종소리라고 무서워한다', a: '해월에게 마을 사람들 앞에서 그 밤의 일을 말하라고 한다.', ra: '해월이 노인들에게 말한다. 노인 하나가 그날 자기가 먼저 연기를 보고도 종이 울리겠거니 하고 기다렸다고 털어놓는다', b: '종을 깨서 해월의 부끄러움을 함께 묻어 준다.', rb: '종이 깨진 다음 날부터 새벽 종소리가 그친다. 마을 사람들은 좋아하는데 해월만 잠을 이루지 못한다' },
  malsun: { want: '뒷방 손님에게 국밥 한 그릇을 갖다주되 얼굴은 보지 말라고 한다', hurry: '본부 사람들이 저녁에 집집마다 살피러 온다', lie: '고뿔 걸린 먼 친척이라고 한다', sign: '물린 국그릇의 숟가락이 엿가락처럼 휘어 있다', slip: '친척이라면서 이름을 대지 못한다', truth: '뒷방에 있는 것은 금 너머에서 온 다친 병사다. 불이 난 밤 쓰러진 기둥 밑에서 말순을 꺼내 업고 나온 것이 그 병사였다', a: '본부 사람들이 돌아갈 때까지 뒷방 문 앞을 지킨다.', ra: '병사는 그대로 남는다. 다음 날부터 국밥집 장작이 밤새 패어 있고, 단골 하나가 그것을 보고 발길을 끊는다', b: '뒷방 손님에게 오늘 안에 떠나 달라고 말한다.', rb: '병사는 휘어진 숟가락을 도로 펴 놓고 떠난다. 말순은 그날 저녁 국을 한 그릇 더 뜨고는 한참 들고 서 있다' },
  hayun: { want: '밤 배급 전까지 약이 어디로 새는지 찾아 달라고 한다', hurry: '본부가 장부를 걷어 가는 시각이 오늘 저녁이다', lie: '숫자를 잘못 적은 것 같다고 한다', sign: '명단의 이름 하나만 다른 색 볼펜으로 날마다 새로 적혀 있다', slip: '약이 언제 얼마나 없어졌는지 아무도 말하지 않았는데 먼저 말한다', truth: '약을 빼돌린 사람은 하윤 자신이다. 이미 숨을 거둔 노인의 이름을 지우지 않고, 등록이 안 되어 쫓겨난 환자에게 그 몫을 주고 있다', a: '장부의 숫자를 함께 맞추어 하윤의 일을 덮어 준다.', ra: '환자는 약을 받는다. 그런데 노인의 아들이 명단에서 아버지의 이름을 보고 살아 계신 줄 알고 찾아온다', b: '하윤에게 노인의 이름을 지우고 사실을 밝히라고 한다.', rb: '본부는 약을 끊는다. 대신 배급 줄에 섰던 사람들이 제 약을 한 알씩 떼어 탁자에 놓고 간다' },
  dokyeom: { want: '본부 차가 오기 전에 재 속에 묻힌 무전기를 찾아 달라고 한다', hurry: '한 시간 뒤면 본부가 이 자리를 갈아엎는다', lie: '분실물은 규정대로 거두어야 한다고 한다', sign: '도겸은 제 무전기의 소리를 끝까지 줄여 두고 있다', slip: '규정에는 분실물을 본부로 보내라고 적혀 있는데 자기에게 달라고 한다', truth: '무전기에는 불 속에 남은 동료가 도움을 청하는 목소리가 들어 있다. 도겸은 허가가 떨어질 때까지 기다리라고 대답했고, 허가는 오지 않았다. 동료는 살았지만 다시 걷지 못한다', a: '녹음을 지우지 말고 동료에게 직접 들려주라고 한다.', ra: '동료는 끝까지 듣고 나서, 그날 기다리라는 말 덕분에 무너지는 쪽으로 가지 않았다고 말한다. 용서한다는 말은 하지 않는다', b: '무전기를 재 속에 도로 묻고 못 본 것으로 한다.', rb: '본부 차가 자리를 갈아엎는다. 도겸은 고맙다고 하고, 그 뒤로 당신과 있을 때도 무전기를 켜지 않는다' },
  minjae: { want: '하루만 승합차를 맡아 주되 짐칸은 열지 말라고 한다', hurry: '오후에 회사 사람이 차를 가지러 온다', lie: '거래처에 넘길 견본이라 구겨지면 큰일이라고 한다', sign: '목에 사원증 줄만 걸려 있고 사원증이 없다', slip: '거래처가 어디냐고 묻자 지난달에 문 닫은 곳을 댄다', truth: '민재는 회사에서 나오지 말라는 통보를 받고도 아침마다 출근하는 척했다. 짐칸에는 당신의 책상에서 챙겨 온 짐이 들어 있다. 당신 자리도 없어졌다는 말을 못 하고 있었다', a: '짐칸을 열고 민재와 함께 짐을 나누어 버린다.', ra: '둘은 이름표를 떼어 버리며 웃는다. 짐 밑에서 민재가 당신 대신 써 낸 휴가 신청서 뭉치가 나온다', b: '모르는 척하고 민재가 먼저 말할 때까지 기다린다.', rb: '민재는 말하지 않는다. 대신 다음 날 아침 당신 몫까지 도시락을 두 개 싸 들고 출근하러 가자고 한다' },
  dusik: { want: '손님 앞에서 감정사 행세를 하며 항아리가 가짜라고 말해 달라고 한다', hurry: '손님이 문밖에서 구두를 털고 있다', lie: '비싸게 부르면 안 살 손님이라 그런다고 한다', sign: '손님이 깎지도 않았는데 두식이 스스로 값을 내린다', slip: '가짜라면서 항아리를 두 손으로 받쳐 들고 숨도 쉬지 않는다', truth: '항아리는 진짜다. 두식이 젊을 때 바로 이 할머니의 집에서 훔쳤다. 돌려주고 싶은데 훔쳤다는 말은 못 해서 싸구려라고 팔려는 것이다', a: '할머니에게 항아리의 임자가 누구인지 사실대로 말한다.', ra: '할머니는 문을 열어 둔 사람이 자기였다고 말한다. 그때 두식의 집에 쌀이 떨어진 것을 알고 있었다', b: '가짜라고 거짓말을 해서 항아리를 싸게 가져가게 한다.', rb: '할머니는 가짜라니 다행이라며 그 항아리에 김치를 담근다. 두식은 가게 문을 닫고 혼자 웃다가 운다' },
  gangto: { want: '도전자가 오기 전에 신발장에서 이름표 하나를 떼어 달라고 한다', hurry: '도전자가 정오에 오기로 했다', lie: '그만둔 제자의 이름이라고 한다', sign: '먼지 앉은 신발장에서 낡은 운동화 한 켤레만 깨끗하다', slip: '그만둔 제자라면서 언제 돌아오느냐는 물음에 오늘이라고 대답한다', truth: '이름표의 임자가 바로 도전자다. 강토의 선배였고, 강토가 묻는 말에 거짓말을 못 해서 도장에서 쫓겨났다. 강토는 날마다 그 운동화를 닦았다', a: '도전자에게 신발장의 운동화를 보여 준다.', ra: '선배는 운동화를 신어 본다. 발이 커져서 들어가지 않는다. 겨루기는 그대로 하고, 둘 다 온 힘을 다한다', b: '이름표를 떼어 주고 겨루기를 조용히 지켜본다.', rb: '선배는 빈자리를 먼저 본다. 아무 말 없이 이기고, 이긴 사람 같지 않은 얼굴로 돌아간다' },
  seorin: { want: '약속해 둔 제보자를 대신 만나 이야기를 들어 달라고 한다', hurry: '제보자는 해가 지면 이 도시를 떠난다', lie: '마감이 겹쳐서 못 간다고 한다', sign: '서린의 수첩 한 장이 찢어졌다가 테이프로 도로 붙어 있다', slip: '마감이라던 기사는 이미 어제 날짜로 붙어 있다', truth: '제보자는 예전에 서린이 이름을 그대로 실어 버려서 일터와 집을 잃은 사람이다. 서린은 그 얼굴을 볼 자신이 없다', a: '서린에게 직접 나가서 그 사람을 만나라고 한다.', ra: '제보자는 서린의 뺨을 때리고, 그다음에 서류를 건넨다. 믿어서가 아니라 달리 줄 데가 없어서라고 한다', b: '서린이 보낸 사람이라는 말을 숨기고 이야기를 듣는다.', rb: '제보자는 다 말한다. 헤어질 때 그 기자에게는 주지 말라고 당부한다. 서류는 이미 당신 손에 있다' },
  taeho: { want: '접수대에 맡겨진 봉투를 열지 말고 가져다 달라고 한다', hurry: '저녁이면 접수대의 물건이 모두 태워진다', lie: '사내 기밀이라고 한다', sign: '늘 맨손이던 태호가 봉투를 받을 때만 장갑을 낀다', slip: '기밀이라면서 누가 보냈는지는 묻지 않고 그 사람의 안부를 묻는다', truth: '봉투는 태호 대신 책임을 지고 쫓겨난 경비원이 보낸 것이다. 안에는 원망이 아니라, 그날 밤 태호의 이름을 뺀 근무표 원본이 들어 있다', a: '봉투를 뜯어 태호가 보는 앞에서 읽어 준다.', ra: '태호는 유감이라는 말을 하려다 멈춘다. 그날로 경비원의 이름을 찾아 달라는 서류를 쓰고, 자기 이름을 처음으로 적는다', b: '봉투를 그대로 경비원에게 돌려보내자고 한다.', rb: '봉투는 다음 날 다시 접수대에 와 있다. 이번에는 받는 사람 칸에 당신의 이름도 적혀 있다' },
  raon: { want: '문을 닫을 때까지 셋째 의자에 아무도 앉지 못하게 해 달라고 한다', hurry: '오늘따라 손님이 몰려 자리가 하나도 없다', lie: '예약된 자리라고 한다', sign: '빈 의자 앞의 잔에 술이 저절로 조금씩 줄어든다', slip: '예약한 사람이 언제 오느냐고 묻자 오면 안 된다고 한다', truth: '단골이던 사람이 내일 와서 갚겠다고 했고, 라온의 세상에서는 자리를 비워 두는 동안 약속한 이가 죽지 않는다. 그 사람은 병이 깊은데도 떠나지 못하고 누워 있다', a: '약속을 풀어 그 사람을 보내 주라고 라온에게 말한다.', ra: '라온이 의자를 돌려놓는다. 잔이 한 번에 비고, 문의 종이 나가는 사람도 없이 한 번 울린다', b: '그대로 자리를 비워 두고 약속을 지키게 한다.', rb: '라온은 고맙다며 웃는다. 그날 밤 전화가 한 통 온다. 제발 그만 놓아 달라는 식구의 목소리다' },
  yuna: { want: '역 보관함 열쇠를 다른 신도에게 대신 건네 달라고 한다', hurry: '그 신도가 십 분 뒤 기차를 탄다', lie: '빌린 옷이라고 한다', sign: '유나는 지나가는 사람들의 이름을 본인이 말하기도 전에 안다', slip: '빌린 옷이라면서 열쇠를 건네는 손을 놓지 못한다', truth: '유나는 신도를 끌어들이던 모집책이었다. 보관함에는 그 사람들에게서 걷은 돈이 들어 있다. 동생을 빼내는 값으로 바치려는 돈이다', a: '돈을 낸 사람들에게 돌려주라고 유나를 설득한다.', ra: '돌려받은 사람 하나가 고마워하며, 그 돈을 고스란히 다시 교단에 바치러 간다', b: '동생을 데려오는 데 그 돈을 쓰라고 한다.', rb: '교단은 돈을 받고 문을 연다. 나온 동생은 유나를 보고 왜 데리러 왔느냐고 묻는다' }
};

const FIELDS = ['want', 'hurry', 'lie', 'sign', 'slip', 'truth', 'a', 'ra', 'b', 'rb'];
const BAD = /수정이|윤수정|아이|딸|아들|어린|유치원|초등|자살|자해|목을 매|강간|성폭|인육|사람 고기|[a-z<>{}]{2}/i;
const clean = (raw, most) => {
  const text = typeof raw === 'string' ? raw.replace(/[“”"`\[\]]/g, '').replace(/\s+/g, ' ').trim() : '';
  return text.length >= 6 && text.length <= most && /[가-힣]/.test(text) && !BAD.test(text) ? text : null;
};
/** A name without the trade in front of it (‘마을 주민 박상구’). */
export function readName(raw) {
  const words = String(raw || '').replace(/[^가-힣 ·]/g, ' ').split(/ +/).filter(Boolean);
  while (words.length > 1 && /^(마을|동네|이웃)$|(주민|주인|직원|노인|사내|아저씨|아주머니|장|원|꾼)$/.test(words[0])) words.shift();
  const name = words.slice(-2).join(' ');
  return name.length >= 2 && name.length <= 12 ? name : null;
}

/** ‘이 사람’ of a written story as the name of whoever asks, with the particle the name takes. */
export function withName(tale, who) {
  const code = who.charCodeAt(who.length - 1) - 0xac00;
  const isOpenEnd = code >= 0 && code % 28 === 0;
  const put = text => text.replace(/이 사람(은|이|을|과)?(?![가-힣])/g, (_, p = '') => who + (isOpenEnd ? { 은: '는', 이: '가', 을: '를', 과: '와' }[p] || '' : p)).replaceAll('이 사람', who);
  return Object.fromEntries(Object.entries(tale).map(([k, v]) => [k, typeof v === 'string' && k !== 'id' ? put(v) : v]));
}

/** What the AI settled before it told the first scene, or null when a piece is missing or cannot be used. */
export function readTale(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const kept = {};
  for (const f of FIELDS) {
    kept[f] = clean(raw[f], f === 'truth' ? 220 : f === 'a' || f === 'b' ? 60 : 140);
    if (!kept[f]) return null;
  }
  // Looking at a thing is no choice
  if (/(가리킨다|들여다|살펴|바라본|지켜본|만져|만진)/.test(kept.a + kept.b) || kept.a === kept.b) return null;
  const who = readName(raw.who);
  return who ? { who, ...kept } : null;
}

const bare = s => String(s || '').replace(/[^가-힣0-9]/g, '');
/** Whether what the player does is about this story: it speaks of the one who asked, or of a thing in it. */
export function isAbout(tale, text) {
  const its = thingsOf(FIELDS.map(f => tale[f]).join('. '));
  return text.includes(tale.who) || [...thingsOf(text)].some(w => its.has(w));
}
const isHere = (tale, open, people) => (tale.id ? people.some(p => p.id === tale.id) : tale.spot === open.spot);

/** Which of the two ways out the player took: 'a', 'b' or 'own'. */
export const pickOf = (tale, text) => (bare(text) === bare(tale.a) ? 'a' : bare(text) === bare(tale.b) ? 'b' : 'own');

/** The stories that are over. `open.tales` belongs to the news; saves from before the two were parted may hold them there. */
export const asksOf = open => open.asks || (Array.isArray(open.tales) ? open.tales : []);

/** What this scene has to do with a story of several turns, or null.
 *  { kind: 'start', id?, who?, shape?, plan? } | { kind: 'beat', beat, tale, pick } | { kind: 'back', done }.
 * people: who is here, { id, name }. isBusy: a fight, a great event or a revelation goes first. */
export function planTale({ open, turn, text = '', people = [], isBusy = false, isWon = true }) {
  const tale = open.tale;
  const below = open.piece !== null;
  if (isBusy || below) return null;
  if (tale) {
    const beat = BEATS[tale.beat];
    const pick = beat === 'pay' ? pickOf(tale, text) : null;
    // Whoever goes away leaves it as it is; a choice that was made counts wherever it leads
    const isMoved = !isHere(tale, open, people);
    if (isMoved && !['a', 'b'].includes(pick) && (tale.id || !isAbout(tale, text))) return null;
    return { kind: 'beat', beat, tale, pick, isWon, isMoved };
  }
  const done = asksOf(open);
  const last = done.at(-1);
  if (last && turn - last.turn < REST) return null;
  const back = done.find(d => !d.isBack && turn - d.turn >= BACK && (d.spot === open.spot || turn - d.turn >= BACK * 2));
  if (back) return { kind: 'back', done: back };
  // Whom the player speaks of comes first, then whoever has something of their own to tell
  const by = people.filter(p => !done.some(d => (d.id ? d.id === p.id : d.who === p.name) && turn - d.turn < AGAIN)).sort((x, y) => (text.includes(y.name) - text.includes(x.name)) || (Boolean(FIRST[y.id]) - Boolean(FIRST[x.id])));
  const who = by[0] || null;
  if (who && FIRST[who.id] && !done.some(d => d.id === who.id)) return { kind: 'start', id: who.id, who: who.name, plan: FIRST[who.id] };
  // One written beforehand that this game has not met; only when all are told does the AI settle one itself
  const left = BANK.filter(b => !(open.asked || []).includes(b.id));
  if (left.length) return { kind: 'start', id: who?.id || null, who: who?.name || null, plan: left[(Math.abs(open.seed || 0) + (open.asked || []).length * 7) % left.length], isNew: !who && people.length > 0 };
  const shape = SHAPES[(Math.abs(open.seed || 0) + done.length * 5) % SHAPES.length];
  return { kind: 'start', id: who?.id || null, who: who?.name || null, shape, goal: who?.goal || '', isNew: !who && people.length > 0 };
}

/** Who asked, when somebody new does. */
export const ASKER = '"asker": "부탁한 사람의 이름만",';
/** Whether the AI has to name whoever asks. */
export const isNameless = plan => plan?.kind === 'start' && Boolean(plan.plan) && !plan.who;
/** The field the AI fills before it writes, when it is the one who settles the story. Nobody sees it. */
export const TALE_FIELD = `"tale": {"who": "부탁하는 어른의 이름", "want": "당신에게 부탁하는 일. 이 자리에서 할 수 있는 구체적인 일", "hurry": "오늘 안에 해야 하는 까닭", "lie": "부탁하면서 둘러대는 까닭", "sign": "둘러댄 말과 맞지 않는, 눈에 보이는 것 하나", "slip": "둘러댄 말이 거짓임을 스스로 들키는 말이나 행동", "truth": "숨긴 사실. 누가 언제 무엇을 왜 했는지 한두 문장", "a": "사실을 안 뒤 당신이 할 수 있는 일 하나(20~50자, ~한다.)", "ra": "그렇게 했을 때 얻는 것과 잃는 것", "b": "a와 정반대로 가는 일(20~50자, ~한다.)", "rb": "그렇게 했을 때 얻는 것과 잃는 것"},`;

const askWords = t => `부탁: ${t.want}. 급한 까닭: ${t.hurry}. 둘러대는 말: ${t.lie}. 맞지 않는 것: ${t.sign}.`;
const LIMITS = '이 일은 이 자리 사람들의 일이다. 수정이, 산불의 진짜 까닭, 큰 세력의 비밀과 잇지 않고, 이름 있는 사람을 죽이지 않는다.';

/** What the AI is told about it. */
export function taleInWords(plan) {
  if (!plan) return '';
  const HEAD = '- 여러 장면에 걸친 이야기(이번 장면의 뼈대다. 플레이어가 한 일의 결과를 먼저 쓰고, 그 일을 통해 이 이야기로 들어간다): ';
  if (plan.kind === 'back') {
    const d = plan.done;
    return `${HEAD}전에 겪은 일의 뒤끝이 돌아온다. 전에 있었던 일: ${d.who}의 일. ${d.text}. ${d.pick === 'left' ? '당신이 자리를 비운 동안 그렇게 되었다.' : '당신이 고른 대로 되었다.'} 그 일이 정말 그렇게 되어 있는 모습 하나가 오늘 눈앞에 나타난다. 전해 들은 말, 찾아온 사람, 남겨진 물건 가운데 하나다. 잘된 일에는 치른 값이 보이고, 잘못된 일에는 뜻밖의 덕이 보인다. ${LIMITS}`;
  }
  if (plan.kind === 'start') {
    const who = plan.who ? `${plan.who}이(가)` : `${plan.isNew ? '이곳을 찾아온 새 사람' : '이곳에 있는 어른'} 하나(이름이 드러난다)가`;
    return plan.plan
      ? `${HEAD}${who} 당신에게 부탁을 한다. ${askWords(plan.plan)} 부탁과 급한 까닭은 말로 똑똑히 나온다. 맞지 않는 것은 당신 눈에 한 번 띄기만 하고 까닭은 적지 않는다. ${LIMITS}`
      : `${HEAD}${who} 당신에게 부탁을 한다. "tale"에 이 이야기를 먼저 끝까지 정한다. 밑에 깔린 사실의 꼴: ${plan.shape.say} 부탁의 보기: ${plan.shape.ask}. 이 꼴을 이곳의 사람 이름, 하던 일, 다친 데, 빚진 것으로 새로 채운다. 하지 않으면 오늘 안에 누군가 집, 일, 몸, 사이 가운데 하나를 잃는다.${plan.goal ? ` ${plan.who}이(가) 평소 바라는 것: ${plan.goal}. 이미 밝혀진 일과 어긋나지 않게 짓는다.` : ''} "want"는 물건을 들여다보는 일이 아니라 사람을 돕거나 막거나 속이는 일이다. "a"와 "b"는 어느 쪽을 골라도 누군가 잃는 것이 있어야 하고, 싸우거나 다른 도시로 가는 일이 아니다. 이번 장면에는 부탁, 급한 까닭, 둘러대는 말, 맞지 않는 것만 나온다. 숨긴 사실은 본문에 적거나 암시하지 않는다. 어른들의 일로만 짓는다. ${LIMITS}`;
  }
  const { beat, pick, isWon, isMoved } = plan;
  const t = plan.tale;
  if (beat === 'ask' || beat === 'crack') {
    return `${HEAD}${isMoved ? `${t.who}도 함께 따라왔다. ` : ''}${t.who}의 부탁이 꼬인다. 지금까지: ${askWords(t)} 이번 장면에서 일이 실제로 한 걸음 나아가다가 걸린다. 급한 까닭이 눈앞에 닥쳐 온다(부탁과 때는 바꾸지 않는다). ${t.who}이(가) 스스로 들킨다: ${t.slip}. 당신이 그것을 알아챈다. 물으면 화를 내거나 말을 바꾼다. 밑에 다른 사정이 있다는 것까지만 드러나고 무엇인지는 적지 않는다. ${LIMITS}`;
  }
  if (beat === 'truth') {
    return `${HEAD}${isMoved ? `${t.who}도 함께 따라왔다. ` : ''}숨긴 사실이 드러난다. 지금까지: ${askWords(t)} 숨긴 사실: ${t.truth}. 당신이 맞지 않는 것을 들이대거나 일이 터져서 ${t.who}이(가) 제 입으로 말한다. 누가 무엇을 왜 했는지 읽는 사람이 한 번에 알아듣게 쓴다. 앞에서 이상했던 것이 왜 그랬는지 이때 맞아떨어진다. 그다음 당신 앞에 두 길이 놓인다: ① ${t.a} ② ${t.b} 어느 쪽이 옳다고 말하지 않고, 저마다 누가 무엇을 잃는지 한 번씩 보인다. 두 길을 대사로 읊지 않는다. ${t.who}이(가) 제 말투로 무엇을 두려워하는지 말하게 한다. 고르지 않은 채 끝낸다. ${LIMITS}`;
  }
  const did = pick === 'own' ? `당신은 둘 다 아닌 제 길을 골랐다. 플레이어가 한 일 그대로 결과를 낸다. 아무 일도 하지 않았으면 때를 놓쳐 이렇게 된다: ${t.rb}`
    : `당신이 고른 일: ${t[pick]} 그래서 이렇게 된다: ${t[`r${pick}`]}`;
  return `${HEAD}고른 일의 결과가 난다. 있었던 일: ${t.truth}. ${did}. ${isWon ? '' : '다만 서툴러서 값을 조금 더 치른다. '}말로 설명하지 말고 눈앞에서 벌어지는 일로 쓴다. 얻은 것과 잃은 것이 둘 다 보인다. 때를 건너뛰지 않는다. ‘다음 날’이나 ‘사흘 뒤’의 일은 오늘 그럴 낌새만 보이고, 나중에 돌아온다. 잘했다거나 잘못했다고 말해 주지 않는다. 이 일은 여기서 끝난다. 새 부탁이나 새 수수께끼를 꺼내지 않는다. ${LIMITS}`;
}

/** How the scene is built and where it breaks off, in place of the common ones. */
export const TALE_STEPS = {
  ask: '한 일이 뜻밖의 사람을 건드린다 → 그 사람이 급하게 부탁한다 → 당신이 왜 나냐고 묻는다 → 둘러대는 까닭을 말한다 → 부탁을 들어주려는 참에 맞지 않는 것이 눈에 띈다',
  crack: '하던 일이 걸린다 → 때가 닥쳐 온다 → 상대가 앞의 말과 다른 말을 한다 → 당신이 따진다 → 상대가 화를 내거나 말을 돌리다가 들킨다',
  truth: '숨길 수 없는 일이 터진다 → 상대가 말한다 → 앞에서 이상했던 것이 맞아떨어진다 → 당신이 대꾸한다 → 두 길이 놓인다',
  pay: '고른 일을 한다 → 바라던 것이 이루어진다 → 생각지 못한 값이 보인다 → 상대가 당신을 전과 다르게 대한다',
  back: '하던 일 사이로 전의 일이 끼어든다 → 무엇이 달라졌는지 안다 → 당신이 고른 일 때문이라는 것이 드러난다 → 짧게 대꾸한다'
};
export const TALE_ENDS = {
  ask: '맞지 않는 것을 당신이 보는 데서 끊는다. 까닭은 묻지도 적지도 않는다.',
  crack: '상대가 앞의 말과 어긋나는 말을 한 바로 뒤에서 끊는다.',
  truth: '상대가 큰따옴표 안에서 당신에게 묻거나 매달리는 말 한마디에서 끊는다.',
  pay: '고른 일이 남긴 모습 하나에서 끊는다. 교훈을 적지 않는다.',
  back: '달라진 것 하나를 보는 데서 끊는다.'
};
/** 'ask' | 'crack' | 'truth' | 'pay' | 'back' for a plan. */
export const beatOf = plan => (!plan ? null : plan.kind === 'start' ? 'ask' : plan.kind === 'back' ? 'back' : plan.beat);

/** The one sentence kept of how it ended. */
export const TALE_END = '"end": "이 이야기가 어떻게 끝났는지 한 문장(90자 안). 누가 무엇을 얻고 무엇을 잃었는가",';

/** What was between the player and those who are here: people do not forget. */
export function pastInWords(open, people) {
  const known = asksOf(open).filter(d => people.some(p => (d.id ? d.id === p.id : d.who === p.name))).slice(-2);
  return known.length ? `- 이 사람과 전에 있었던 일(잊지 않고 있다. 대하는 태도에 배어 있되 줄줄이 말하지 않는다): ${known.map(d => `${d.who} — ${d.text}`).join(' / ')}` : '';
}

/** The two ways out stand among what the player may do, word for word, so that the choice is told apart later. */
export function taleIdeas(plan, ideas) {
  if (beatOf(plan) !== 'truth') return ideas;
  const list = Array.isArray(ideas) ? ideas : [];
  const { a, b } = plan.tale;
  const same = i => [a, b].some(x => bare(x) === bare(i?.text));
  return [{ text: a, path: 'human' }, { text: b, path: 'watcher' }, ...list.filter(i => !same(i)).slice(2, 3)];
}

/** Said of the ways to go on while a story is open. */
export const taleIdeasInWords = plan => (['ask', 'crack'].includes(beatOf(plan)) ? '- "ideas"의 첫째는 부탁받은 일을 이 자리에서 이어 가는 일, 둘째는 부탁한 사람의 말을 의심하고 따지는 일이다.' : '');

/** What the game remembers after the scene: fields for `open`. told: what the AI answered. */
export function keepTale(open, turn, plan, told = {}) {
  let { tale = null } = open;
  let asks = asksOf(open);
  const close = (t, pick, text) => [...asks, { id: t.id, who: t.who, spot: t.spot, turn, pick, text: text.replace(/[.\s]+$/, ''), isBack: false }].slice(-KEPT);
  if (!plan) {
    // Nobody waits for ever: it ended without the player
    if (tale && turn - tale.last > LEFT) { asks = close(tale, 'left', tale.rb); tale = null; }
    return { tale, asks };
  }
  if (plan.kind === 'back') return { tale, asks: asks.map(d => (d === plan.done ? { ...d, isBack: true } : d)) };
  if (plan.kind === 'start') {
    const asker = plan.who || readName(told.asker) || '그 사람';
    const made = plan.plan ? { ...withName(plan.plan, asker), who: asker } : readTale(told.tale);
    if (!made) return { tale: null, asks };
    return { tale: { ...made, id: plan.id, who: plan.who || made.who, spot: open.spot, beat: 1, last: turn }, asks, ...(plan.plan?.id ? { asked: [...(open.asked || []), plan.plan.id] } : {}) };
  }
  if (plan.beat !== 'pay') return { tale: { ...tale, spot: tale.id ? tale.spot : open.spot, beat: tale.beat + 1, last: turn }, asks };
  return { tale: null, asks: close(tale, plan.pick, (plan.pick === 'own' && readThread(told.end)) || (plan.pick === 'a' ? tale.ra : tale.rb)) };
}
