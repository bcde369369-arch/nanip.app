// The arts of a single heir: word of one goes round, it lies somewhere on earth, and it tries whoever comes three times.
// What the maker left is a breath from the natural end of a long life. Pure: nothing here changes a state.
import { ART_GRADES, ART_LINES, HEART_ARTS } from './heartArts.js?v=1.2.0';
import { isTaken, makerOf, object } from './engraving.js?v=1.2.0';
import { seeded } from './soulEngine.js?v=1.6.0';

export const HEIR = { FROM_DAY: 8, STAYS: 21, REST: 10, MEMORIES: 2, DC: [12, 13, 14], EASIER: 2 };
const SOLE = HEART_ARTS.filter(a => a.grade === 'sole');
/** Which roads an art is looked for on, by what the world calls the player. The road of the art in use comes first. */
const CALLS = { savior: ['jeong', 'bul'], conqueror: ['ma', 'igye'], watcher: ['do', 'gwi'] };

const read = text => Object.fromEntries(text.trim().split('\n\n').map(part => {
  const [head, title, scene, ...ways] = part.split('\n');
  return [head, { title, text: scene, ways: ways.map(line => { const [path, stat, words, win, lose] = line.split('|'); return { path, stat, text: words, win, lose }; }) }];
}));

/** The first trial is of the body, by the road of the art. */
const DOORS = read(`
jeong
닫힌 대문
이끼 낀 대문 앞이다. 기둥에 글이 새겨져 있다. ‘서두르는 이는 돌아가라.’ 문을 밀자 문이 당신을 민다. 힘을 줄수록 같은 힘이 돌아온다.
angel|VIT|밀지도 물러서지도 않고, 문이 지칠 때까지 버티고 선다.|다리가 떨리고 해가 기운다. 어느 순간 문이 먼저 숨을 내쉰다. 빗장이 안쪽에서 풀린다.|무릎이 꺾인다. 문은 당신을 천천히 마당 끝까지 밀어 놓는다.
human|SNS|문이 미는 박자를 읽고 그 숨에 맞추어 민다.|문도 숨을 쉰다. 들이쉴 때 손을 얹자 문은 스스로 열린다. 기다리던 손님을 맞듯이.|박자가 한 번 어긋난다. 어깨가 문에 부딪히고, 숨이 막혀 주저앉는다.
demon|PWR|문이 미는 힘보다 더 세게 밀어 부순다.|돌쩌귀가 비명을 지른다. 문이 갈라지고 먼지 속에서 누군가 혀를 차는 소리가 난다. 그래도 길은 열렸다.|힘이 그대로 돌아와 가슴을 친다. 당신은 계단 아래까지 굴러떨어진다.

ma
피가 식지 않은 계단
내려가는 계단이 끝나지 않는다. 한 계단마다 몸이 뜨거워지고, 당신이 화냈던 순간이 하나씩 떠오른다. 아래에서 북소리가 난다. 당신의 심장 소리다.
demon|PWR|떠오르는 화를 모두 끌어안고 뛰어 내려간다.|몸이 불덩이가 된다. 그 불이 앞을 비춘다. 마지막 계단을 밟자 북소리가 뚝 그친다.|화가 당신보다 먼저 뛰어 내려간다. 발을 헛디디고, 뜨거운 돌이 등을 때린다.
watcher|SNS|남의 일을 보듯 지나간 화를 바라보며 한 계단씩 내려간다.|화난 사람이 옆을 지나쳐 간다. 당신의 얼굴이다. 당신은 고개를 끄덕여 준다. 계단이 끝난다.|보고만 있으려 했는데, 한 장면에서 발이 멈춘다. 계단이 거꾸로 흐른다.
human|VIT|수정이의 이름을 숨처럼 세며 뜨거움을 견딘다.|이름을 천 번쯤 불렀을 때 바닥이 닿는다. 발바닥이 데었지만 당신은 웃는다.|이름이 끊긴다. 그 사이로 뜨거운 것이 밀려든다. 당신은 벽을 짚고 다시 올라온다.

do
안개 낀 벼랑
벼랑과 벼랑 사이에 다리가 없다. 안개만 있다. 건너편에서 누군가 마당을 쓰는 소리가 난다. 급할 것 없다는 듯이 느리다.
watcher|SNS|벼랑 끝에 앉아 안개가 길을 보여 줄 때까지 기다린다.|안개는 숨처럼 들고 난다. 물러날 때마다 돌 하나가 드러난다. 당신은 세 번째 물러남에 일어나 건넌다.|기다리는 척만 한 것을 안개가 안다. 돌은 보이지 않고, 옷이 다 젖는다.
human|AGI|비질 소리에 발을 맞추어 안개 위를 걷는다.|한 번 쓸 때 한 걸음. 발밑에 무언가 닿는다. 돌아보면 아무것도 없다. 돌아보지 않는다.|소리보다 반걸음 빨랐다. 허공을 밟고 벼랑의 뿌리를 붙잡는다.
demon|ARC|이능력으로 안개를 얼려 다리를 놓는다.|안개가 하얗게 굳는다. 비질 소리가 멈춘다. “거 참, 성미하고는.” 웃음 섞인 목소리다.|얼음은 세 걸음 만에 깨진다. 안개는 다치지 않고 당신만 손이 튼다.

bul
천 개의 등
절터에 꺼진 등이 천 개 놓여 있다. 불씨는 하나다. 하나를 켜면 옆의 하나가 꺼진다. 처마 밑 풍경이 한 번 운다.
angel|VIT|꺼지면 다시 켠다. 밤새 그것만 한다.|몇 번째인지 잊었을 때 불이 꺼지지 않는다. 천 개가 한꺼번에 켜져 있다. 당신의 손등이 그을렸다.|새벽이 먼저 온다. 등은 모두 꺼져 있고 당신은 앉은 채 잠들어 있다.
watcher|SNS|켜지 않고, 꺼진 등들 사이에 가만히 앉는다.|어둠에 눈이 익는다. 등은 처음부터 필요하지 않았다. 앞에 길이 있다.|어둠이 무섭다. 당신은 결국 불씨를 찾아 더듬고, 불씨마저 꺼진다.
human|INF|꺼진 등마다 아는 사람의 이름을 하나씩 붙여 부른다.|이름을 부른 등은 꺼지지 않는다. 아는 이름이 모자라자 오늘 만난 사람들을 부른다. 천 개가 찬다.|이름 하나가 떠오르지 않는다. 그 등에서부터 어둠이 번진다.

gwi
손님이 많은 빈집
빈집 마당에 상이 차려져 있다. 자리마다 그릇이 있고 앉은 이는 보이지 않는다. 빈자리가 하나 있다. 당신이 들어서자 수저 소리가 모두 멈춘다.
human|INF|늦어서 미안하다고 말하고 빈자리에 앉는다.|수저 소리가 다시 난다. 누가 당신의 그릇에 밥을 더 얹어 준다. 대청의 문이 열린다.|말끝이 떨린다. 상이 물러난다. 다음에 오라는 뜻이다.
angel|SNS|비어 가는 그릇을 찾아 말없이 물을 따른다.|그릇마다 물이 줄어든다. 마지막 자리에서 고맙다는 소리가 난다. 산 사람 목소리와 다르지 않다.|물이 넘친다. 옆자리의 한기가 팔을 타고 올라온다.
demon|ARC|이 집의 주인은 이제 나라고 이능력을 펼쳐 말한다.|상이 흔들린다. 하나둘 일어나 벽 쪽으로 물러선다. 대청까지 길이 난다. 등이 서늘하다.|웃음소리가 난다. 여럿이다. 당신은 대문 밖에 서 있고 신발이 한 짝 없다.

igye
거꾸로 열린 금
허공의 금이 안쪽으로 열려 있다. 다가가면 몸이 무거워지고 물러나면 가벼워진다. 금 너머에서 심장 소리가 들린다. 사람의 것보다 느리다.
watcher|SNS|멀리 서서 느린 심장 소리를 외운다.|외운 박자로 숨을 쉬자 금이 당신을 알아본다. 무거움이 사라진다.|박자가 너무 느리다. 숨이 막혀 기침이 터지고, 금이 놀란 듯 오므라든다.
demon|PWR|무거워지는 몸을 끌고 금 가장자리를 붙잡아 벌린다.|손바닥이 푸르게 물든다. 금이 벌어진다. 너머에서 누군가 같은 자리를 잡고 함께 벌려 준다.|손이 미끄러진다. 금에 스친 자리가 타는 듯 차갑다.
human|VIT|맥이 뛰는 손목을 금에 대고, 여기 사람이 왔다고 알린다.|두 박자가 어긋나다가 한 번 겹친다. 그 순간에 당신은 들어가 있다.|손목에서 온기가 빠져나간다. 당신은 손을 떼고 물러선다. 맥이 한참 뒤에 돌아온다.
`);

/** The second is of the heart: a day of the maker's, by what the 공력 comes from. `{기억}` is what the engraving shows. */
const DAYS = read(`
emotion
남의 가슴
{기억}
human|INF|부치지 못한 편지를 소리 내어 끝까지 읽는다.|목이 메어도 멈추지 않는다. 마지막 줄을 읽자 손에서 편지가 사라진다. 들어야 할 사람에게 간 것이다.|두 번째 줄에서 목소리가 끊긴다. 장면이 처음으로 돌아간다.
angel|SNS|편지를 접어, 웃음과 울음을 둘 다 그대로 둔다.|둘 다 참지 않아도 된다는 것을 가슴이 안다. 심장이 천천히 제자리를 찾는다.|접으려는데 손이 떨린다. 종이가 찢어지고 장면이 흩어진다.
demon|ARC|이 가슴의 불을 한 번에 다 태운다.|편지가 타며 방이 환해진다. 그 빛으로 다음 문이 보인다.|불이 당신의 옷에 옮겨붙는다. 뒹굴며 끄고 나니 방은 비어 있다.

pain
일곱 번째
{기억}
angel|VIT|여덟 번째도 대신 맞아 준다.|아프다. 그런데 때리던 손이 멈춘다. 때리던 쪽이 먼저 지친 것이다.|여덟 번째에 정신이 끊긴다. 깨어 보니 문밖이다.
human|INF|맞은 이유를 때린 사람에게 묻는다.|오래 대답이 없다가, 모른다는 말이 돌아온다. 그 말을 듣고서야 몸이 가벼워진다.|묻는 말이 끝나기 전에 바닥이 눈앞에 와 있다.
demon|PWR|이번에는 이쪽에서 먼저 친다.|한 번이다. 그 한 번을 만든 이는 평생 하지 못했다. 등 뒤에서 누군가 길게 숨을 내쉰다.|주먹이 빗나간다. 때리던 얼굴이 당신의 얼굴로 바뀐다.

memory
두드리지 못한 문
{기억}
human|INF|만든 이 대신 문을 두드린다.|문이 열린다. 빈집이 아니다. 기다리던 사람이 “늦었네.” 하고 비켜선다.|손이 문에 닿기 전에 멈춘다. 당신에게도 두드리지 못한 문이 있다. 장면이 멀어진다.
angel|SNS|문 앞에 앉아, 안에서 나올 때까지 하지 못한 말을 고른다.|고르고 보니 한마디다. 미안하다. 문 너머에서 신발 끄는 소리가 다가온다.|말을 고르는 사이 집의 불이 꺼진다.
watcher|AGI|발소리를 죽이고 지나치며, 만든 이가 돌아선 걸음을 그대로 밟는다.|열 번 지나간 길이 발에 새겨진다. 열한 번째 골목 끝에 문이 하나 더 있다.|돌 하나를 찬다. 소리에 골목 전체가 깨어난다.

calm
차 한 잔
{기억}
watcher|SNS|바깥의 큰일을 들으면서 찻물이 끓기를 기다린다.|물이 끓는다. 당신은 한 잔을 따른다. 바깥이 조용해진 것은 그다음이다.|비명 소리에 엉덩이가 먼저 들린다. 찻잔이 엎어진다.
angel|AGI|찻잔을 놓고 뛰어나갔다가, 식기 전에 돌아온다.|한 사람을 업어 내려놓고 자리에 앉는다. 차에서 아직 김이 오른다.|돌아오니 차가 식어 있다. 앞자리의 빈 잔이 뒤집어져 있다.
human|INF|잔을 하나 더 꺼내 앞자리에 놓고 말을 건넨다.|한참 뒤 앞자리의 잔이 비어 있다. “오래 혼자 마셨는데.” 하는 소리가 난다.|할 말이 떨어진다. 앞자리는 끝내 비어 있다.

nature
산의 대답
{기억}
watcher|SNS|신을 벗고 흙 위에 서서 바람이 바뀌기를 기다린다.|발바닥으로 비가 오는 것을 안다. 첫 방울이 이마에 떨어질 때 산이 길을 비킨다.|바람은 바뀌었는데 당신은 몰랐다. 비가 쏟아지고 길이 물에 잠긴다.
human|VIT|산을 떠나지 못했다는 그 사람의 자리에 앉아 하룻밤을 샌다.|새벽에 알게 된다. 떠나지 못한 것이 아니라 떠나지 않은 것이다. 옆자리의 흙이 따뜻하다.|밤이 너무 길다. 이가 부딪치고, 당신은 해 뜨기 전에 산을 내려온다.
demon|ARC|이능력으로 바람의 방향을 바꾼다.|산이 한 번 크게 운다. 바람이 당신의 뒤로 돌아선다. 산도 가끔은 져 준다.|바람이 되돌아와 당신을 눕힌다. 산은 아무 일도 없었다는 듯 조용하다.

soul
옆자리
{기억}
human|INF|옆자리에 앉은 이에게 어디로 가는 길이냐고 묻는다.|“당신이 가는 쪽으로.” 대답이 온다. 둘이 걷자 길이 짧다.|대답 대신 어깨가 무거워진다. 당신은 혼자 걸어 나온다.
angel|SNS|배웅하는 쪽이 되어, 옆 사람이 떠날 때까지 손을 흔든다.|멀어지던 이가 한 번 돌아본다. 얼굴은 없지만 웃은 것을 안다. 그 사람이 지나간 자리가 길이 된다.|손을 흔들다 따라가고 만다. 찬물에 발이 닿고서야 정신이 든다.
demon|ARC|옆자리의 이를 붙잡아 길잡이로 삼는다.|손목이 잡힌다. 차다. 끌려가는 것이 어느 쪽인지 모르겠지만 문 앞에는 닿았다.|잡은 것은 소매뿐이다. 빈 소매가 당신의 목을 한 번 감았다가 놓는다.
`);

/** The last is asked by what is left of the maker, by the feeling left in the art. The first way answers it best. */
const ASKED = read(`
grudge
마지막 물음
흐린 사람 하나가 앉아 있다. {만든이}의 마지막 숨이다. 오래 화를 낸 얼굴이다. “이것으로 누구를 벨 텐가. 나는 끝내 베지 못했네. 자네가 대신 베어 줄 텐가.”
human|INF|베어 주겠다고는 하지 않는다. 대신 무슨 일이 있었는지 묻는다.|아무도 그것을 묻지 않았다고 한다. 이야기가 끝날 때쯤 화난 얼굴이 평범한 노인의 얼굴이 되어 있다. “됐네. 그거면 됐어.”|“묻지만 말고 대답을 하게.” 숨이 거칠어지고 방이 닫힌다.
demon|PWR|그 원한까지 내가 가져가겠다고 말하고 손을 내민다.|손이 맞잡힌다. 뜨겁다. “후회할 걸세.” 그러면서 놓지 않는다.|손을 잡자 뼈가 울린다. 당신의 화는 아직 이 사람의 것보다 얕다.
angel|VIT|원한은 여기 두고 가라며 고개를 젓는다.|긴 침묵 끝에 노인이 웃는다. “내가 그 말을 들으려고 여기 앉아 있었나 보네.”|“쉽게 말하는군.” 눈빛이 닿은 가슴이 무겁다. 당신은 밀려난다.

longing
마지막 물음
흐린 사람 하나가 창밖을 보고 있다. {만든이}의 마지막 숨이다. “자네도 누구를 찾는 얼굴이군. 찾으면 무슨 말부터 할 텐가.”
human|INF|밥은 먹었느냐고 묻겠다고 대답한다.|흐린 어깨가 들썩인다. 웃는 것인지 우는 것인지 모르겠다. “그래. 나도 그 말이었네.” 창밖이 환해진다.|대답하려는데 수정이의 얼굴이 먼저 떠올라 목이 막힌다. “다음에 듣지.”
angel|SNS|창밖을 함께 보며, 그 사람이 찾던 이의 이름을 묻는다.|이름을 말한 지가 너무 오래되었다고 한다. 그래도 정확히 말한다. 당신이 따라 부르자 창이 열린다.|이름이 기억나지 않는다고 한다. 방 안의 빛이 줄어든다.
watcher|VIT|아무 대답도 하지 않고, 대답을 찾을 때까지 옆에 서 있다.|“그것도 답이지.” 해가 한 번 지고 뜬 뒤에야 노인이 일어나 자리를 내준다.|서 있는 동안 다리가 저려 온다. 노인이 먼저 고개를 돌린다.

regret
마지막 물음
흐린 사람 하나가 두 손을 내려다보고 있다. {만든이}의 마지막 숨이다. “되돌리고 싶은 날이 있는가. 있다면 이걸 배우지 말게. 배우면 더 또렷해지니.”
angel|INF|받지 못한 전화가 있다고 털어놓는다. 그래서 더 배워야 한다고.|“두 통이었겠군.” 말하지 않은 것을 안다. 노인이 두 손을 당신의 손 위에 포갠다.|말이 변명처럼 나온다. 노인이 손을 거둔다. “아직 자네에게도 숨기고 있네.”
human|VIT|또렷해지는 쪽이 낫다고 대답하고 자리에 앉는다.|“잊으면 편할 텐데.” 노인이 웃는다. 처음으로 손이 아니라 당신을 본다.|그날이 눈앞에 온다. 생각보다 가깝다. 당신은 숨을 놓친다.
demon|ARC|이 힘으로 그날을 부수겠다고 말한다.|“부서지지는 않네. 금은 가지.” 노인이 책을 밀어 준다.|책이 저절로 덮인다. “그날이 자네를 부술 걸세.”

peace
마지막 물음
흐린 사람 하나가 마루에 누워 있다. {만든이}의 마지막 숨이다. 눈도 뜨지 않는다. “가져가게. 그런데 다 가진 뒤에는 무얼 할 텐가.”
watcher|SNS|딸을 데리고 집에 가서 낮잠이나 자겠다고 대답한다.|노인이 처음으로 눈을 뜬다. “옳거니.” 옆으로 돌아누우며 책을 베개 밑에서 꺼내 준다.|말은 그렇게 했는데 주먹이 쥐어져 있다. 노인은 도로 잠든다.
human|INF|아직 모르겠다고 솔직하게 말한다.|“모르는 사람한테 주려고 남겨 두었지.” 노인의 숨이 가벼워진다.|“모르면 좀 더 살아 보고 오게.” 마루가 멀어진다.
demon|PWR|끝까지 가 보고 나서 생각하겠다고 말한다.|노인이 배를 잡고 웃는다. “그것도 한세상이지.” 책이 날아와 가슴에 안긴다.|“끝이 있는 줄 아는구먼.” 하품 한 번에 당신은 마당까지 밀려난다.
`);

const text2number = text => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7);
const memories = hearts => Math.max(0, ...Object.values(hearts?.memories || {}));

/** Whether word of an art should begin to go round: once the player has looked deep enough into somebody else's memory. */
export function heirDue(state, day) {
  const { hearts, open } = state.story;
  const { heir } = open;
  if (open.piece !== null || !hearts?.main || day < HEIR.FROM_DAY || memories(hearts) < HEIR.MEMORIES) return false;
  if (hearts.known.some(id => SOLE.some(a => a.id === id))) return false; // One life carries one such line
  return !heir || Boolean(!heir.got && heir.over && day >= heir.over + HEIR.REST);
}
/** The art that calls for this player. Never a matter of money or of luck bought. */
export function heirArt(state, number, called = null) {
  const { hearts } = state.story;
  const own = HEART_ARTS.find(a => a.id === hearts.main)?.line;
  const roads = [own, ...(CALLS[called] || [])];
  const free = SOLE.filter(a => !isTaken(state, a.id));
  const fit = free.filter(a => roads.includes(a.line));
  const list = fit.length ? fit : free;
  return list[Math.floor(number * list.length)] || null;
}
export const heirNow = state => { const heir = state.story?.open?.heir; return heir && !heir.got && !heir.over ? { ...heir, art: SOLE.find(a => a.id === heir.art) } : null; };
export const heirDays = (heir, day) => heir.day + HEIR.STAYS - day;

const quote = art => `‘${art.name}’`;
export const heirNews = (art, place) => `${ART_LINES[art.line].name}의 일인전승 ${quote(art)}의 숨이 ${place}에서 다시 들린다는 소문이 돈다. ${art.text.split('. ')[0].replace(/\.?$/, '.')}`;
export const heirGone = art => `${quote(art)}의 숨이 그쳤다. 누군가 먼저 이어받았다고도 하고, 스스로 흩어졌다고도 한다.`;

/** One of the three trials as an event of the open world. */
export function heirTrial(art, step) {
  const { feeling, name, first } = makerOf(art);
  const { title, text, ways } = [DOORS[art.line], DAYS[art.source], ASKED[feeling]][step];
  const maker = name || '이 숨을 남긴 사람';
  return {
    type: 'heir', art: art.id, step, title: `${title} · ${step + 1}/3`, foe: null,
    text: `${step ? '' : `${quote(art)}. ${art.text}\n\n`}${text.replace('{기억}', first).replace('{만든이}', maker)}${step === 1 ? '\n\n만든 사람의 하루다. 당신은 그 몸 안에 서 있다. 여기서 어떻게 하느냐를 누군가 지켜보고 있다.' : ''}`,
    ways: ways.map((w, i) => ({ ...w, dc: HEIR.DC[step] - (step === 2 && i === 0 ? HEIR.EASIER : 0) }))
  };
}
/** What a trial leads to: { tell, more } where `more` goes into what the open world does. */
export function judgeHeir(event, success, words) {
  const art = SOLE.find(a => a.id === event.art);
  if (!success) return { thrown: true, heir: { failed: true }, tell: `${words}\n\n숨소리가 멀어진다. 오늘은 더 들리지 않는다. 내일이면 다시 들릴 것이다.` };
  if (event.step < 2) return { heir: { step: event.step + 1 }, event: heirTrial(art, event.step + 1), tell: words };
  return { heir: { got: art.id }, tell: `${words}\n\n흐린 사람이 자리에서 일어난다. 남은 숨을 당신에게 건네고, 오래 앉아 있던 자리를 한 번 돌아본다. 서운한 얼굴이 아니다. 문턱을 넘는 뒷모습이 아침 빛에 옅어진다.`,
    deed: { text: `일인전승 ${quote(art)}${object(art.name).slice(art.name.length)} 이어받았다`, good: 0 } };
}
/** How the art is handed over, in the words of the scene. */
export const heirWords = art => `손등에 글자가 떠오른다. 이번에는 책이 없다. 숨에서 숨으로 옮겨 온 것이다.\n\n${quote(art)}. ${art.mean}. ${ART_LINES[art.line].name}의 ${ART_GRADES[art.grade].name} 심법이다. 이제 이 숨을 쉬는 사람은 세상에 당신 하나다.\n\n깊은 숨일수록 만든 사람이 진하게 남아 있다. 오래 쓰면 그 사람에게 물든다.`;

/** For the pages of the engines and the tests. */
export const HEIR_TRIALS = { DOORS, DAYS, ASKED };
export const heirPlace = open => 1 + Math.floor(seeded(open.seed, text2number(`heir-${open.heir?.over || 0}`)) * 3);
