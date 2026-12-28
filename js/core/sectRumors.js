// Rumours without a name: the first thing anybody hears of the hidden sects. Word goes round about a city, and whoever goes there sees one sign with their own eyes.
// `open.sects.rumors` = { list: [{ sect, n, city, day, until }], last: day of the last one, heard: { sect: how many so far } }. The name still takes three signs, see hiddenSects.js.
// No text here says who it is. No child is harmed or afraid in them, and nobody hurts themselves.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { SECTS, SECT_IDS } from './sectStory.js?v=1.3.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const RUMOR = { FROM: 2, GAP: 2, STAY: 8, MOST: 2, TRAILS: 2, NEAR: 0.65, AROUND: 10 };
/** [what is said, what is seen there]. The first of every sect has a picture: assets/rumor/<sect>.webp */
export const RUMORS = {
  magyo: [
    ['{c}의 한 아파트에서 사람들이 4층 복도로 다니지 않는다. 웃는 소리가 난다고 한다. 4층에는 아무도 살지 않는다.',
      '엘리베이터가 누르지 않은 4층에 선다. 문이 열린다.\n\n복도 끝에 얼굴이 있다. 바닥부터 천장까지 얼굴 하나다. 젖은 머리카락이 바닥에 끌리고, 벽을 짚은 손이 여러 개다. 웃고 있다. 눈은 검고, 검은 것이 그득 고여 있다.\n\n오른쪽 문틈에서 누가 속삭인다. “웃어 주면 그냥 가요. 저 사람, 남편 장례식에서도 저렇게 웃었어요.”\n\n당신은 웃지 않는다. 얼굴이 조금 다가온다. 벽지에 손톱으로 그린 그림이 보인다. 뒤집힌 심장이다. 문이 닫힌다. 1층까지 내려오는 동안 볼이 저리다. 당신은 자신이 웃고 있었다는 것을 안다.'],
    ['{c}의 예식장에서 하객 이백 명이 한꺼번에 자리를 떴다. 신랑과 신부가 가장 먼저 나갔다고 한다.',
      '예식장 문은 잠겨 있지 않다. 케이크가 그대로 있다. 칼이 꽂힌 채다.\n\n의자마다 같은 종이가 놓여 있다. 축하한다는 말이 적혀 있던 자리를 누가 전부 긁어냈다. 종이가 뚫릴 때까지 긁었다. 그 밑에 다른 글씨가 있다. ‘가벼워졌습니다.’ 이백 장의 글씨가 모두 다르다.\n\n방명록의 마지막 장에 심장이 하나 그려져 있다. 거꾸로다. 가운데에 눈이 셋이다. 셋 다 당신이 선 쪽을 보고 있다.'],
    ['{c}의 우체국에 부치지 않은 편지가 쌓인다. 모두 같은 말로 시작한다. ‘이제 네가 밉다.’',
      '우체국 직원이 상자를 밀어 준다. 읽어 보라고 한다. 자기는 이제 못 읽겠다고 한다.\n\n첫 장은 삼십 년을 함께 산 사람에게 쓴 것이다. 밉다는 말이 마흔 번 나온다. 뒤로 갈수록 글씨가 힘차고 반듯해진다. 마지막 줄에는 아픈 허리가 다 나았다고 적혀 있다.\n\n직원이 웃는다. 이가 가지런하다. “저도 어제 한 통 썼어요.” 소매 끝으로 뒤집힌 심장이 보인다. 잉크가 아직 젖어 있다.']
  ],
  hyeolgyo: [
    ['{c}의 오래된 목욕탕이 문을 닫았다. 물을 아무리 갈아도 붉어진다고 한다.',
      '탈의실에 옷이 가지런히 개켜져 있다. 스물두 벌이다. 주인은 오지 않는다.\n\n탕의 물은 붉다. 냄새가 나지 않는다. 가까이 가자 물이 한쪽으로 몰린다. 당신이 선 쪽이다. 수면이 둥글게 말리더니 가운데가 뻥 뚫린다. 바닥의 타일이 보인다. 타일은 말라 있다.\n\n뚫린 자리에서 여러 사람의 목소리가 한 번에 말한다. “들어오면 덜 외로워요.” 당신이 물러서자 물이 천천히 제자리로 돌아간다. 거울에 김이 서린다. 스물두 개의 손자국이 안쪽에서 찍힌다.'],
    ['{c}에 밤마다 헌혈 버스가 온다. 줄이 길다. 그 버스는 어디에도 등록되어 있지 않다.',
      '버스는 가로등이 없는 쪽에 서 있다. 줄 선 사람들은 말이 없다. 앞사람이 한 발 가면 모두가 한 발 간다. 같은 발이다.\n\n창문 안에서 붉은 장갑이 손짓한다. 나온 사람은 팔뚝의 솜을 떼어 낸다. 상처가 없다. 그 사람이 당신을 알아본다. 처음 보는 사람이다.\n\n“아버지시군요.” 줄 전체가 고개를 돌린다. “아버지시군요.” 버스 문이 닫히고, 문짝에 그려진 붉은 원이 보인다. 가운데가 비어 있다.'],
    ['{c}의 한 병동에서 환자 열두 명이 같은 꿈을 이야기했다. 꿈속에서 들어간 집의 주소까지 같다.',
      '주소를 찾아가니 문이 열려 있다. 식탁에 밥이 열세 그릇 차려져 있다. 김이 오른다.\n\n벽에 사진이 붙어 있다. 병동의 환자들이다. 어릴 때, 군대에서, 결혼식에서. 본인도 잃어버렸다던 사진들이다. 사진과 사진 사이를 붉은 실이 잇는다. 만져 보니 실이 따뜻하고, 안에서 무언가 흐른다.\n\n실 하나는 아직 아무 데도 닿지 않았다. 끝이 빈 못에 걸려 있다. 못 밑에 누가 연필로 적어 두었다. 오늘 날짜다.']
  ],
  bingung: [
    ['{c}의 지하상가에서 시계가 모두 3시 12분에 멎었다. 그때 거기 있던 사람들은 아직 그 자리에 있다고 한다.',
      '계단을 내려갈수록 발소리가 작아진다. 맨 밑에서는 나지 않는다.\n\n상가에 사람들이 서 있다. 거스름돈을 내미는 손, 웃다 만 입, 떨어지다 만 동전. 숨은 쉰다. 아주 느리다. 속눈썹마다 서리가 앉았다. 사이를 지나가는데 옷깃이 스친 자리에서 얇은 얼음이 깨지는 소리가 난다.\n\n맨 끝에 흰옷 입은 사람이 하나 있다. 그 사람만 움직인다. 멎은 얼굴을 하나씩 들여다보고 고개를 젓는다. 누군가를 찾고 있다. 당신과 눈이 마주치자, 시계들이 한꺼번에 3시 13분이 된다.'],
    ['{c}의 어느 골목에만 눈이 쌓였다. 눈 위에 들어간 발자국은 있고 나온 발자국은 없다.',
      '골목 어귀는 덥다. 한 발 안쪽은 겨울이다.\n\n발자국을 따라간다. 스무 걸음, 서른 걸음. 막다른 벽 앞에서 끝난다. 벽에 서리가 사람 모양으로 끼어 있다. 하나가 아니다. 여럿이 차례로 벽에 기대어 섰던 것 같다. 모두 편안한 자세다.\n\n손을 대자 가슴이 조용해진다. 걱정하던 것이 하나씩 떠오르지 않는다. 당신은 손을 뗀다. 떼는 데 오래 걸렸다. 돌아 나오면서 보니, 당신의 발자국도 들어간 것만 있다.'],
    ['{c}의 온실에서 꽃이 핀 채로 얼었다. 온도계는 31도를 가리킨다.',
      '유리문을 밀자 더운 공기가 얼굴에 닿는다. 그런데 꽃잎마다 얼음이 얇게 덮여 있다. 녹지 않는다.\n\n정원사가 물뿌리개를 들고 서 있다. 물이 나오다 공중에서 멎었다. 정원사의 눈동자만 움직인다. 화단 쪽을 본다. 거기에 의자 하나가 놓여 있고, 방석에 앉았던 자국이 있다. 자국에서 김이 오른다. 차가운 김이다.\n\n의자 등받이에 흰 실로 수가 놓여 있다. 글자를 읽는다. ‘따뜻한 것은 모두 상한다.’']
  ],
  light: [
    ['{c}의 문 닫은 병원에 밤마다 불이 켜진다. 웃으며 걸어 나오는 사람들이 가족을 알아보지 못한다고 한다.',
      '복도의 등이 하나씩 켜지며 길을 낸다. 바닥이 희다. 밟으니 소금이다.\n\n열린 병실마다 사람이 앉아 있다. 은빛 장갑을 낀 이가 그 앞에 무릎을 꿇고 눈가에 작은 병을 댄다. 병에 빛나는 것이 한 방울 떨어진다. 앉은 사람의 얼굴이 펴진다. 주름이 펴지고, 표정이 펴지고, 아무것도 남지 않는다.\n\n“고맙습니다.” 그가 말한다. 창밖에서 아내가 이름을 부른다. 그는 돌아보고 예의 바르게 웃는다. 처음 보는 사람에게 하는 인사다.'],
    ['{c}의 유리 가게에 작은 병 이만 개의 주문이 들어왔다. 받는 곳을 적는 칸은 비어 있다.',
      '가게 뒷마당에 상자가 산처럼 쌓여 있다. 상자마다 소금이 반쯤 채워져 있다.\n\n주인이 병 하나를 보여 준다. 어제 돌아온 불량품이라고 한다. 안에 물이 한 방울 들어 있다. 귀에 대자 울음소리가 난다. 어른 남자의 울음이다. 미안하다고 한다. 누구에게인지는 말하지 않는다.\n\n이름표가 붙어 있다. 가게 주인의 이름이다. 주인은 그 글자를 한참 본다. “제가 뭘 미안해했을까요.” 정말로 모르는 얼굴이다.'],
    ['{c}의 지하 주차장 바닥에 흰 원이 생겼다. 동네 개들이 그 원을 넘지 못한다.',
      '원은 소금으로 그려져 있다. 한가운데에 검은 것이 웅크리고 있다. 죽지 않았다. 은못 열두 개가 그림자를 바닥에 박아 두었다.\n\n그것이 고개를 든다. 사람의 말을 한다. “나는 숨어 살았어. 아무도 안 해쳤어.” 우는데 눈물이 나오지 않는다. 누가 이미 가져간 것이다.\n\n위층에서 기도 소리가 내려온다. 흰 망토 자락이 난간 사이로 지나간다. 기도가 끝날 때쯤 원 안은 비어 있다. 못만 열두 개 남았다. 깨끗하게 닦여 있다.']
  ],
  yeok: [
    ['{c}의 지하철 막차에 종점이 지나도 내리지 않는 사람들이 있다. 그 열차는 거기서부터 뒤로 간다고 한다.',
      '종점 안내가 나온다. 거꾸로 나온다. 끝 글자부터다.\n\n열차가 다시 움직인다. 창밖으로 지나온 역들이 돌아온다. 역마다 승강장이 위에 있고 천장이 아래에 있다. 천장에 사람들이 거꾸로 서서 기다린다. 손에 든 촛불이 모두 아래로 탄다.\n\n건너편 자리의 열두 명이 일제히 일어나 등을 돌린다. 창에 비친 얼굴들은 당신을 보고 있다. “한 번은 돌려받아야지.” 누군가 말한다. 불이 꺼졌다 켜진다. 처음 탄 역이다. 막차는 아직 오지 않았다.'],
    ['{c}의 호수가 하룻밤 사이에 말랐다. 같은 밤 호숫가 병원에서는 아무도 죽지 않았다.',
      '호수 바닥이 거북 등처럼 갈라졌다. 배들이 옆으로 누워 있다. 물고기는 한 마리도 없다. 뼈도 없다.\n\n한가운데에 구덩이가 있다. 내려다보니 계단이다. 계단 끝에 물이 고여 있고, 물속에 병원이 비친다. 거꾸로 선 병원이다. 창마다 불이 켜져 있다. 침대에서 일어난 사람들이 춤을 춘다.\n\n고개를 들어 진짜 병원을 본다. 춤추는 사람은 없다. 모두 창가에 서서 호수를 내려다보고 있다. 무엇과 바꾸었는지 아는 얼굴들이다.'],
    ['{c}의 종탑에서 새벽마다 종이 울린다. 그 종은 작년에 떼어 갔다.',
      '종탑 안은 비어 있다. 줄만 매달려 있다. 줄이 위에서 아래로가 아니라 아래에서 위로 늘어져 있다.\n\n당기자 소리가 난다. 발밑에서 난다. 마룻장을 뜯어 보니 구멍이 깊다. 저 아래, 땅속에서 종이 하늘을 향해 입을 벌리고 있다. 종 안에 사람들이 둘러앉았다. 등을 맞대고 앉아 끝에서부터 노래를 부른다.\n\n한 사람이 고개를 젖혀 당신을 올려다본다. 턱이 위에, 이마가 아래에 있다. “거기가 아래요.” 그가 친절하게 알려 준다.']
  ],
  odok: [
    ['{c}의 작은 극장에서 매일 밤 같은 연극을 한다. 관객이 모두 가면을 쓰고 있었다고 한다. 막이 내린 뒤에도 벗지 않는다고 한다.',
      '무대에는 배우 하나뿐이다. 그가 운다. 관객석에서 누군가 웃음을 그친다. 배우가 웃는다. 다른 누군가가 울기 시작한다.\n\n알아차리는 데 시간이 걸린다. 배우가 연기하는 것이 아니다. 관객의 것을 하나씩 가져다 쓰고, 쓴 것을 옆자리에 놓고 있다. 객석의 흰 가면들이 천천히 한쪽으로 기운다. 당신의 자리 쪽이다.\n\n갑자기 무섭다. 무서워할 까닭이 없는데 손이 떨린다. 옆자리의 가면이 편안하게 숨을 내쉰다. 방금까지 떨고 있던 사람이다. 무릎에 노란 가루가 떨어져 있다.'],
    ['{c}의 한 계단에서 까닭 없이 우는 사람이 늘었다. 다 내려오면 왜 울었는지 아무도 모른다.',
      '일흔두 계단이다. 서른 번째에서 눈이 뜨거워진다.\n\n누가 떠난 것 같다. 이름도 얼굴도 모르는 사람인데, 그 사람의 밥그릇이 어디 있는지는 안다. 오른쪽 찬장 둘째 칸이다. 당신은 난간을 잡고 운다. 마흔 번째 계단까지 운다.\n\n다 내려오자 아무렇지도 않다. 계단 밑에 노란 가루가 쓸려 있다. 옆집 문이 열리고 할머니가 나온다. 콧노래를 부른다. “어제 우리 영감을 묻었는데 말이야. 이상하게 하나도 안 슬프네.”'],
    ['{c}의 시장에서 ‘걱정 삽니다’라는 간판을 봤다는 사람이 여럿이다. 그 가게를 다시 찾은 사람은 없다.',
      '간판은 있다. 분필로 쓴 것이다. 가게 안에는 저울과 의자 하나뿐이다.\n\n흰 가면이 저울을 가리킨다. 당신은 앉지 않는다. 그래도 저울이 움직인다. 바늘이 끝까지 간다. 가면이 처음으로 놀란 듯 고개를 든다. “이건 못 삽니다. 옮길 사람이 없어요. 받는 사람이 먼저 부서집니다.”\n\n가면이 문을 가리킨다. 나와서 돌아보니 벽이다. 분필 자국만 남았다. 자국 밑에 걱정을 판 사람들의 이름이 적혀 있고, 그 옆에 받은 사람들의 이름이 적혀 있다. 받은 쪽은 아무도 모르고 있을 것이다.']
  ],
  yasu: [
    ['{c}의 동물원에 빈 우리가 하나 늘었다. 달아난 것은 없다. 밤마다 스스로 들어오는 것이 있다고 한다.',
      '밤의 동물원은 조용하다. 모든 짐승이 한쪽 벽에 붙어 있다. 가장 끝의 우리에서 먼 쪽이다.\n\n그 우리는 문이 열려 있다. 안에 넥타이를 맨 것이 네발로 엎드려 있다. 등이 사람의 두 배다. 바닥에 가방과 구두가 가지런히 놓여 있다. 매일 벗어 두던 자리인 것 같다.\n\n눈이 켜진다. 하나가 아니다. 뒤쪽 어둠에서 한 쌍씩, 스무 쌍이 켜진다. 앞의 것이 입을 연다. 말을 찾는 데 오래 걸린다. “퇴근.” 그것이 말한다. 그 말만 남은 것 같다.'],
    ['{c}의 어느 회사 한 층이 하룻밤 사이에 비었다. 비상계단에 구두 쉰 켤레가 줄지어 있다고 한다.',
      '책상마다 컴퓨터가 켜져 있다. 커피가 아직 미지근하다. 벽에 발톱 자국이 있다. 천장에도 있다.\n\n비상계단의 구두는 모두 문밖을 향해 있다. 옆에 흙 묻은 맨발 자국이 이어진다. 한 층을 내려가면 발가락이 줄고, 두 층을 내려가면 뒤꿈치가 땅에 닿지 않는다.\n\n1층 문은 안에서 부서졌다. 문틀에 사원증 쉰 장이 못 하나에 꿰어 걸려 있다. 사진마다 이름만 이빨로 뜯겨 있다.'],
    ['{c}의 하수도에서 짐승이 사람 이름을 부른다. 밤마다 같은 이름이다.',
      '맨홀 밑으로 검은 이끼가 자라 있다. 이끼가 발소리를 먹는다. 당신의 숨소리까지 먹는다.\n\n이름이 들린다. 짐승의 목으로 부르는 여자 이름이다. 발음이 자꾸 무너진다. 물가에 커다란 것이 웅크리고 있다. 앞발로 진흙에 글자를 쓴다. 한 획을 쓰고, 지우고, 다시 쓴다.\n\n당신을 보고 그것이 멈춘다. 진흙의 글자를 가리킨다. 읽어 달라는 것이다. 당신이 소리 내어 읽는다. 그것이 고개를 갸웃한다. 처음 듣는 말이라는 듯이. 그러고는 숲이 있는 쪽으로 간다. 다시 부르지 않는다.']
  ]
};
const GONE = ['{c}의 소문이 끊겼다. 떠들던 사람들이 하나같이 기억나지 않는다고 한다.', '{c}에서 이상한 것을 봤다던 사람들이 이사를 갔다. 모두 같은 날이다.', '{c}의 소문을 적던 블로그가 지워졌다. 마지막 글은 제목뿐이다. ‘별일 아니었습니다.’'];

const isKnown = (open, id) => Boolean(open.sects?.[id]?.known);
const stateOf = open => open.sects?.rumors || { list: [], last: 0, heard: {} };
/** What goes round now: [{ sect, n, city, day, until }]. */
export const rumorsOf = open => stateOf(open).list.filter(r => !isKnown(open, r.sect));
export const rumorAt = (open, cityId) => rumorsOf(open).find(r => r.city === cityId) || null;
export const rumorText = r => RUMORS[r.sect][r.n][0].replace('{c}', getCity(r.city).name);

/** A day of talk. `here`: the player's city, `safe`: what may not be picked. Changes `open.sects`; returns lines for the news: [{ t, c }]. */
export function rumorDay(open, day, { here, shut = () => false }) {
  if (day < RUMOR.FROM || open.finale) return [];
  const all = structuredClone(stateOf(open));
  const out = [];
  const num = n => seeded(open.seed, 790000 + day * 10 + n);
  const alive = all.list.filter(r => !isKnown(open, r.sect));
  for (const r of alive.filter(x => x.until < day)) out.push({ t: GONE[Math.floor(num(5) * GONE.length)].replace('{c}', getCity(r.city).name), c: r.city });
  all.list = alive.filter(r => r.until >= day);
  if (all.list.length < RUMOR.MOST && (!all.last || day - all.last >= RUMOR.GAP)) {
    const unknown = SECT_IDS.filter(id => !isKnown(open, id) && !all.list.some(r => r.sect === id));
    // A trail that is begun goes on before many new ones are opened
    const begun = unknown.filter(id => open.sects?.[id]?.signs);
    const pool = begun.length && (begun.length >= RUMOR.TRAILS || num(0) < 0.6) ? begun : unknown;
    const taken = new Set([here, ...all.list.map(r => r.city), ...SECT_IDS.map(id => SECTS[id].city)]);
    const cities = CITIES.filter(c => !taken.has(c.id) && !shut(c.id));
    const home = getCity(here);
    const near = cities.map(c => ({ c, far: distanceKm(home, c) })).sort((a, b) => a.far - b.far).slice(0, RUMOR.AROUND).map(x => x.c);
    const from = !all.last || num(1) < RUMOR.NEAR ? near : cities;
    if (pool.length && from.length) {
      const sect = pool[Math.floor(num(2) * pool.length)];
      const n = (all.heard[sect] || 0) % RUMORS[sect].length;
      const r = { sect, n, city: from[Math.floor(num(3) * from.length)].id, day, until: day + RUMOR.STAY };
      all.heard[sect] = (all.heard[sect] || 0) + 1;
      all.list.push(r);
      all.last = day;
      out.push({ t: rumorText(r), c: r.city, isNew: true });
    }
  }
  open.sects = { ...open.sects, rumors: all };
  return out;
}

/** Puts a sign of a sect where the player stands, to be seen this very turn. */
export function signHere(open, sect, city, day) {
  const all = structuredClone(stateOf(open));
  all.list = [...all.list.filter(r => r.city !== city), { sect, n: (all.heard[sect] || 0) % RUMORS[sect].length, city, day, until: day }];
  all.heard[sect] = (all.heard[sect] || 0) + 1;
  open.sects = { ...open.sects, rumors: all };
}

/** The player stands where word went round, and nothing else is going on: { sect, text, picture }, or null. The rumour is used up. Changes `open.sects`, which is a copy already. */
export function seeRumor(open, cityId) {
  const r = rumorAt(open, cityId);
  if (!r) return null;
  open.sects.rumors = { ...open.sects.rumors, list: open.sects.rumors.list.filter(x => x.sect !== r.sect) };
  return { sect: r.sect, n: r.n, text: RUMORS[r.sect][r.n][1], picture: r.n ? null : `/assets/rumor/${r.sect}.webp?v=1`, city: getCity(r.city).name };
}
