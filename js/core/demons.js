// The four ancient demons in the bottles, since adventure.v 6: the player opens one of them, and it becomes the first servant.
// Everything about them is kept here: how a bottle sounds, how each comes out, its power, its looks, its manner and what it does in the rooms of deepStory.js.
// They come out knee-high and weak and grow by souls as every servant does. Once they hunted the 108 beasts; who put them into the bottles nobody says.

const art = (id, what) => `/assets/demon/${id}-${what}.webp?v=1`;
/** The level at which one is what it was before the bottle. */
import { guided } from './demonGuide.js?v=1.0.0';
export const WHOLE = 100;
/** A soul won with its own power is worth more to a demon: it did what it is for. */
export const OWN_WAY = 1.25;
/** What the power of each does besides the roll. */
export const GIFTS = { reckless: 2, shield: 2 / 3, stitch: 4, tip: 2 };

export const DEMONS = {
  varkadum: {
    name: '바르카둠', epithet: '만군을 도살한 자', bottle: '검붉은 병', color: '#a8302a', kind: 'martial', stat: 'PWR', path: 'demon', bonus: 1,
    sound: '귀에 대면 발소리가 난다. 한 사람이 아니다. 수만 명이 발을 맞추고 있다.', vow: '그대의 적을 멸할 것이다.',
    power: '왕살참 한 토막', does: '한 뼘 남은 칼로 막아선 것을 한 번 벤다', extra: `힘 보정 +1. 대신 빗나가면 당신도 스쳐 체력이 ${GIFTS.reckless} 더 줄어듭니다`,
    legend: '일곱 왕이 그를 불렀다. 일곱 왕국이 이겼다. 일곱 왕국이 사라졌다.',
    comes: `붉은 병의 마개를 뽑는다. 행군 소리가 멎는다. 수만 명이 한꺼번에 발을 멈춘 것이다.

재가 쏟아진다. 쇠 냄새가 난다. 재 속에서 무언가 몸을 일으킨다. 어둠이 그만큼 뒤로 밀려난다. 당신은 저도 모르게 한 걸음 물러서서 고개를 든다.

도로 내린다.

무릎까지 온다.

“천칠백 년 만이군.” 목소리만은 산이 무너지는 것 같다. 붉은 눈 넷이 당신의 신발을 본다. 무릎을 본다. 한참 더 올라간다. “이번 주인은 제법…… 크구나.”

아무도 말하지 않는다.

그가 부러진 칼을 어깨에 멘다. 날이 한 뼘 남았다. “좋다. 그대의 적을 말해라. 그 이름이 역사에 남지 않도록 해 주마.”

당신은 뒤쪽 문지방을 본다. 그를 본다. 문지방이 더 높다.

“보지 마라.”`,
    looks: [
      '무릎까지 오는 검은 갑옷. 투구 안에서 붉은 눈 넷이 번갈아 깜빡이고, 부러진 칼은 날이 한 뼘 남았다.',
      '키는 아직 무릎이다. 걸음마다 재가 떨어지고, 칼날은 저 혼자 한 뼘 더 길어졌다.',
      '허리까지 자랐다. 어깨에 찌그러진 왕관이 하나 걸려 있다. 누구 것이냐고 물으면 기억나지 않는다고 한다.',
      '눈높이가 당신과 같다. 그가 멈추면 그림자 안에서 수만 명이 한 발 늦게 멈춘다.',
      '문틀보다 크다. 어깨의 왕관이 셋이 되었고, 그가 칼을 짚으면 먼 데서 북소리가 난다.',
      '이층 창문에 붉은 눈 넷이 비친다. 등에 꺾인 칼이 자라기 시작했다. 새들이 그 위로는 날지 않는다.',
      '왕관을 어깨에 박은 거대한 기사. 등에는 꺾인 칼이 숲처럼 꽂혔고, 붉은 눈 넷이 지평선 쪽을 본다.'
    ],
    grown: [
      { name: '왕살참', does: '부러진 칼이 다시 길어져, 막아선 것을 단칼에 벤다', fx: { bonus: 1 }, says: '“칼이 돌아온다.” 그가 날을 엄지로 쓸어 본다. “그대가 먹인 만큼.”' },
      { name: '흑철돌진', does: '맞서는 상대가 있으면 +1', fx: { foe: 1 }, says: '“이제 걸어서 싸우지 않아도 되겠군.” 벽에 그의 어깨 모양으로 구멍이 난다. 문은 그 옆에 있었다.' },
      { name: '전장의 포식자', does: '이 힘으로 성공하면 귀력 +6', fx: { ghost: 6 }, says: '쓰러진 것에서 붉은 김이 올라와 투구 안으로 들어간다. “천칠백 년 만에 배가 부르다.” 잠깐 있다가 덧붙인다. “반쯤.”' },
      { name: '만군멸진', does: '여럿을 상대할 때 +3', fx: { many: 3 }, says: '그가 땅에 칼을 꽂는다. 그림자에서 부러진 칼들이 줄지어 일어선다. “많을수록 좋다. 하나씩 이름을 물을 필요가 없으니.”' },
      { name: '진명 해방', does: '보정이 2 더 오른다', fx: { bonus: 3 }, says: '그가 제 이름을 끝까지 말한다. 바르카둠은 앞의 네 글자일 뿐이다. 나머지를 듣는 동안 온 거리의 쇠붙이가 떤다.' },
      { name: '만군을 도살한 자', does: '보정이 2 더, 여럿을 상대할 때 2 더 오른다', fx: { bonus: 5, many: 5 }, says: '그가 당신 앞에 한쪽 무릎을 꿇는다. 무릎을 꿇었는데도 올려다보아야 한다. “일곱 왕은 나를 불렀다. 그대는 나를 키웠다. 그 차이를 이제 보여 주마.”' }
    ],
    freed: '손등의 글자가 꺼진다. 바르카둠이 부러진 사슬을 내려다본다. 자유다. 그는 가지 않는다. 당신 앞에 칼을 꽂고, 등을 돌리고 선다. 다가오던 것들이 멈춘다. “이름을 대라.”',
    mind: '만군을 도살했다는 고대 악마. 대장군 같은 낮고 짧은 해라체로 말하고 주인을 ‘주인’이라 부른다. 강한 자를 존중하고 약한 자에게는 관심이 없다. 분명히 말해 주지 않으면 봐주는 법을 모른다.',
    farewell: '그가 하늘을 올려다본다. “저기에도 왕이 있나.” 있을 것이라고 하자 칼을 고쳐 멘다. 서두르는 걸음이다. 한 번도 돌아보지 않는다. 발소리만은 군대다.',
    rooms: {
      fork: {
        follow: '뒤에서 {종:이} 따라온다. 철컥, 철컥. 발소리만은 군대다. 다리가 짧아서 당신이 한 번 걸을 때 네 번 철컥거린다.',
        beside: '{종:이} 앞장선다. 갈림길에서 한 번도 망설이지 않는다. “소리가 없는 쪽에 적이 숨어 있다.” 그러고는 그쪽으로 간다. 당신은 그 말의 뜻을 조금 늦게 깨닫는다.'
      },
      trap: {
        beside: '쇠가 떨어진다. {종:이} 부러진 칼을 든다. 한 번 벤다. 쇠가 둘로 갈라져 양옆에 따로 박힌다. 그가 돌아서서 팔을 주무른다. 당신은 못 본 척한다.',
        tail: '마지막 줄에서 {종:이} 돌아본다. “약한 적이었다.” 쇠를 두고 하는 말이다. 숨이 턱까지 차 있다.',
        lose: `{종:이} 건너간다. 쇠가 떨어진다. 피하지 않는다. 그쪽으로 뛰어간다. “왔구나!”

둘째 쇠가 당신의 귀 옆으로 떨어진다. 귀가 있는지 만져 본다. 있다.

“하나 놓쳤군.” 그가 말한다. 쇠 이야기다. 당신 이야기가 아니다.`
      },
      bones: { beside: '{종:이} 걸어 나간다. “이름을 대라.” 해골귀신이 턱을 딱딱 부딪친다. “좋은 이름이다.” 부러진 칼이 한 번 지나간다. 손가락뼈 세 개가 공중에 뜬다. 칼이 무거워서 그는 한 바퀴를 더 돈다.' },
      nail: { back: '{종:이} 칼을 든다. 들었다가 내린다. 붉은 눈 넷이 남자의 그림자를 센다. 세다가 만다. “……지금은 아니다.”' },
      court: { beside: '{종:이} 투구를 숙인다. 등을 보이지 않고 쓰러진 사람에게 하는 인사다.\n\n그러고는 바닥의 커다란 발자국 안에 들어가 선다. “컸군.” 아는 놈을 두고 하는 말투다.' },
      monk: { seen: '스님의 눈이 당신의 무릎께로 내려간다. 붉은 눈 넷이 마주 본다. “……그 병도 열렸소.” 놀라지는 않는다. 놀랄 힘이 없는 것이다.' },
      breath: { reads: '{종:이} 책을 들여다본다. “적이 안 나온다.” 두 장을 더 넘긴다. “끝까지 안 나온다.”' },
      door: { says: '“돌이군.” {종:이} 실망한다. “피가 안 나겠어.”' }
    }
  },
  gramorr: {
    name: '그라모르', epithet: '산 자들의 영원한 감옥', bottle: '잿빛 병', color: '#8b98a6', kind: 'body', stat: 'VIT', path: 'angel', bonus: 0,
    sound: '귀에 대면 아무 소리도 나지 않는다. 당신의 숨소리까지 나지 않는다.', vow: '그대의 죽음을 가로막을 것이다.',
    power: '돌 손바닥', does: '날아드는 것을 돌로 된 손바닥으로 한 번 막아 낸다', extra: '이 힘을 쓰다 다치면 상처의 셋 가운데 둘을 그가 대신 받습니다',
    legend: '도시 세르반의 문을 그가 닫았다. 밖은 위험하다고 했다. 서른두 만 명이 아직 안에 있다.',
    comes: `잿빛 병의 마개를 뽑는다. 아무 소리도 나지 않는다. 마개가 바닥에 떨어지는 소리도 나지 않는다.

당신의 숨소리가 없다. 심장 소리도 없다. 죽었는지 확인하려고 뺨을 때려 본다. 아프다. 소리만 없다.

바닥이 한 번 내려앉는다. 돌이 하나 놓여 있다. 아까는 없던 돌이다. 돌에 손이 달려 있다. 손바닥이 몸보다 크다.

“작고…… 연약한 존재여.” 눈을 감은 돌이 말한다. 무릎 높이에서, 당신을 올려다보면서 그렇게 말한다. “이제 두려워할 필요가 없다. 네가 죽을 일은 없을 것이다.”

한참 쉰다.

“설령 네가, 나가고 싶어 해도.”

돌의 가슴에 작은 성문이 있다. 자물쇠가 일곱 개 걸려 있다. 안에서 누가 똑똑, 두드린다.

“바람이다.” 돌이 말한다.

이 밑에는 바람이 없다.`,
    looks: [
      '무릎까지 오는 둥근 돌. 눈을 감았고 손바닥이 몸보다 크다. 가슴의 작은 성문에 자물쇠 일곱 개가 걸려 있다.',
      '키는 아직 무릎이다. 머리 위의 성루에 이끼가 돋았고, 밤이면 가슴의 문 안에서 누가 두 번 두드린다.',
      '허리까지 자랐다. 앉아 있으면 벽인 줄 안다. 그가 앉은 자리로는 바람도 지나가지 않는다.',
      '눈높이가 당신과 같다. 이마의 푸른 눈이 실금만큼 열렸다. 가슴의 문 안에서 여러 사람이 동시에 숨을 죽인다.',
      '문틀보다 크다. 그의 그늘에 들어서면 비가 그친다. 나가는 길은 그가 보고 있는 쪽뿐이다.',
      '이층 창문을 어깨로 막고 선다. 가슴의 문이 진짜 성문만 해졌고, 안쪽에서 저녁마다 종이 울린다.',
      '산 하나만 한 성벽. 가슴의 성문은 사슬로 감겼고, 이마의 세로 눈이 푸르게 내려다본다.'
    ],
    grown: [
      { name: '불락성벽', does: '이 힘을 쓰다 다치면 상처의 넷 가운데 셋을 대신 받는다', fx: { shield: 3 / 4 }, says: '“조금, 넓어졌다.” 그가 팔을 벌려 보인다. 당신이 다 가려진다. 그것이 만족스러운 모양이다.' },
      { name: '고통의 대리인', does: '불러 두기만 해도 상처의 넷 가운데 하나를 대신 받는다', fx: { guard: 1 / 4 }, says: '당신이 책상 모서리에 정강이를 찧는다. 아프지 않다. 저쪽에서 돌이 낮게 앓는 소리를 낸다. “이제, 멀리 있어도 된다.”' },
      { name: '절대정박', does: '그가 대신 받는 상처가 절반만 아프다', fx: { tough: 1 / 2 }, says: '그가 발을 딛는다. 바람이 비켜 간다. 물이 비켜 간다. 그 자리는 그날부터 지도에서 조금 어긋난다.' },
      { name: '영겁의 요새', does: '당신이 쓰러질 상처를 이레에 한 번 막는다', fx: { save: 7 }, says: '“네가 죽는 날을, 하나 막아 두었다.” 어느 날이냐고 묻는다. 그가 고개를 젓는다. “알면, 그날 밖에 안 나갈 것이다.” 그것도 괜찮다고 생각하는 얼굴이다.' },
      { name: '진명 해방', does: '쓰면 열 가운데 아홉, 불러 두면 셋 가운데 하나를 대신 받는다', fx: { shield: 9 / 10, guard: 1 / 3 }, says: '이마의 푸른 눈이 반쯤 떠진다. 제 이름을 말한다. 말하는 데 하루가 걸린다. 다 듣고 나니 그것은 이름이 아니라 도시에 살던 사람들의 명단이다.' },
      { name: '산 자들의 영원한 감옥', does: '당신이 쓰러질 상처를 사흘에 한 번 막는다', fx: { save: 3 }, says: '자물쇠 일곱 개 가운데 여섯이 떨어진다. 그가 마지막 하나를 손으로 감싼다. “이것은…… 네가 열어라.” 안에서 서른두 만 명이 숨을 죽인다.' }
    ],
    freed: '손등의 글자가 꺼진다. 그라모르가 처음으로 눈을 뜬다. 푸른 눈이 당신을 오래 본다. “안에…… 있었어야 했다.” 그가 당신 위로 천천히 몸을 굽힌다. 비가 그친다. 바람이 그친다. 문이 닫히는 소리가 난다.',
    mind: '도시 하나를 지킨다며 영원히 가두었다는 고대 악마. 말수가 적고, 느리고 짧은 해라체로 끊어 말한다. 주인의 안전이 첫째다. 그래서 주인이 위험한 데로 가려 하면 길을 막거나 문을 닫으려 든다.',
    farewell: '그가 가슴의 문을 한 손으로 누른 채 일어선다. “그곳에는…… 문이 있는가.” 모른다고 하자 고개를 끄덕인다. “없으면, 달겠다.” 그가 사라진 자리에 숨소리가 돌아온다.',
    rooms: {
      fork: {
        follow: '뒤에서 {종:이} 따라온다. 소리는 없다. 당신이 넘어질 것 같으면 먼저 그 자리에 와 있다. 그래서 두 번, 그에게 걸려 넘어진다.',
        beside: '{종:이} 앞장선다. 좁은 곳이 나오면 어깨로 민다. 벽이 비킨다. 지나간 다음에는 돌아서서 벽을 제자리에 돌려놓는다. “뒤는, 닫아야 한다.” 돌아갈 길이 없어졌다.'
      },
      trap: {
        beside: '{종:이} 돌 위에 올라선다. 쇠가 떨어진다. 손바닥을 든다. 쇠가 휜다. 휜 쇠를 옆에 내려놓고 다음 돌로 간다. 또 손바닥을 든다.',
        tail: '마지막 줄에서 {종:이} 양손으로 당신을 번쩍 들어 건너편에 내려놓는다. 당신은 마흔셋이다. 들려 본 것은 오래간만이다.',
        lose: `{종:이} 당신 앞을 막아선다. 하필 돌 위에서 막아선다. 딸깍. 쇠가 떨어진다. 그가 막는다. 또 막아선다. 딸깍.

“위험하다.”

당신은 그를 들어 옮기려 한다. 들리지 않는다. 쇠가 귀 옆으로 떨어진다. 귀가 있는지 만져 본다. 있다.`
      },
      bones: { beside: '해골귀신의 팔이 떨어진다. 돌 손바닥이 받는다. 딱 한 번. 부러진 것은 때린 쪽이다. {종:이} 부러진 뼈를 주워 해골귀신에게 돌려준다. “밖은, 위험하다.”' },
      nail: { back: '{종:이} 당신과 남자 사이에 선다. 손바닥 두 개를 다 든다. “이쪽은, 안 된다.” 돌로 된 손가락이 조금 떨린다.' },
      court: { beside: '{종:이} 끊어진 사슬을 들어 이어 보려 한다. 이어지지 않는다. “안에서, 닫았어야 했다.”\n\n한참 뒤에 덧붙인다. “전에는 그렇게 했다.”' },
      monk: { seen: '스님이 {종:을} 본다. “문지기 양반도…… 나왔소.” 돌이 고개를 숙인다. 둘이 어떻게 아는 사이인지는 묻지 못한다.' },
      breath: { reads: '{종:이} 옆에 앉아 함께 들이쉰다. 내쉬지 않는다. 한참을 기다려도 내쉬지 않는다.' },
      door: { says: '{종:이} 눈을 감은 채 석상을 올려다본다. 석상도 잠깐 내려다본다. 문을 지키는 것들끼리 하는 인사 같다.' }
    }
  },
  nervia: {
    name: '네르비아', epithet: '죽음을 허락하지 않는 어머니', bottle: '우윳빛 병', color: '#d9cfb8', kind: 'magic', stat: 'ARC', path: 'human', bonus: 0,
    sound: '귀에 대면 자장가가 들린다. 아는 노래 같다. 어디서 들었는지는 떠오르지 않는다.', vow: '그대의 생명을 이어갈 것이다.',
    power: '검은 실 한 땀', does: '벌어진 것을 검은 실로 한 땀 꿰맨다. 상처도, 틈도, 입도 꿰맨다', extra: `이 힘으로 성공하면 당신의 체력이 ${GIFTS.stitch} 돌아옵니다`,
    legend: '한 왕국에서 그녀가 죽음을 없앴다. 사람들은 사흘 동안 춤을 추었다. 나흘째부터는 멈출 수가 없었다.',
    comes: `우윳빛 병의 마개를 뽑는다. 자장가가 방 안으로 나온다. 백합 냄새가 난다. 이 밑에 백합이 있을 리 없다.

손등이 간지럽다. 내려다본다. 검은 실이 긁힌 상처를 꿰매고 있다. 아프지 않다. 그게 이상하다.

“어머.”

무릎 높이에 작은 도자기 인형 같은 것이 떠 있다. 눈은 비단으로 가렸다. 치마 밑에는 발 대신 검은 뿌리가 있다. 손이 여섯이다. 둘은 기도한다. 둘은 바느질한다. 남은 둘은 당신의 바짓단을 꼭 쥐고 있다.

“많이 지치셨군요. 이렇게 약한 몸으로 여기까지 오시다니.” 그녀가 실을 끊는다. “괜찮아요. 제가 곁에 있는 동안에는 죽으실 수 없답니다.”

당신은 고맙다고 하려다가 그 말을 다시 생각해 본다.

죽지 않는다고는 하지 않았다. 죽을 수 없다고 했다.`,
    looks: [
      '무릎 높이에 떠 있는 도자기 인형. 비단으로 눈을 가린 채 웃고, 여섯 손 가운데 둘은 늘 바느질을 한다.',
      '키는 아직 무릎이다. 하얀 뺨에 실금이 하나 갔다. 그 금도 제 손으로 꿰매 놓았다.',
      '허리까지 자랐다. 치마 밑의 검은 뿌리가 닿은 자리마다 백합이 핀다. 꺾으면 붉은 것이 나온다.',
      '눈높이가 당신과 같다. 머리 뒤에 부러진 빛의 고리가 떴다. 자장가를 부르는 목소리가 둘로 늘었다.',
      '문틀보다 높이 떠 있다. 등에 얇은 날개뼈가 돋았다. 웃는 얼굴의 금이 이제 셋이고, 셋 다 검게 꿰매져 있다.',
      '이층 창문으로 들여다본다. 뿌리가 지나간 길에는 백합이 줄지어 핀다. 시든 것이 한 송이도 없다.',
      '여섯 팔을 벌리고 떠 있는 거대한 성녀. 등에는 얇은 뼈 같은 날개가 겹겹이 펴졌고, 발밑의 뿌리가 땅을 덮었다.'
    ],
    grown: [
      { name: '백화치유', does: '이 힘으로 성공하면 체력이 8 돌아온다', fx: { heal: 8 }, says: '바늘 끝에서 하얀 꽃잎이 떨어진다. “어머, 이제 꽃도 피네요.” 그녀가 꽃잎을 주워 당신의 상처에 붙인다. 상처가 꽃잎을 먹는다.' },
      { name: '생명직조', does: '실패해도 체력이 4 돌아온다', fx: { healLost: 4 }, says: '“실수하셔도 괜찮아요.” 실이 당신의 옷에서 피부로, 피부에서 옷으로 드나든다. 어디까지가 옷이었는지 잠깐 만져 본다.' },
      { name: '역병포식', does: '이 힘으로 성공하면 귀력 +5', fx: { ghost: 5 }, says: '그녀가 병든 비둘기를 두 손으로 감싼다. 비둘기가 날아간다. 그녀의 입가가 검다. “달아요.” 손수건으로 얌전히 닦는다.' },
      { name: '거짓된 축복', does: '체력이 절반도 안 남으면 불러 둔 동안 행동마다 3씩 돌아온다', fx: { low: 3 }, says: '“이제 안 부르셔도 돼요.” 당신은 부르지 않았다. 손등의 상처가 저 혼자 닫힌다. 고맙다고 해야 하는데 말이 늦게 나온다.' },
      { name: '불사의 정원', does: '당신이 쓰러질 상처를 닷새에 한 번 되돌린다', fx: { save: 5 }, says: '그녀가 제 이름을 노래로 부른다. 끝나지 않는 노래다. 발밑에 백합이 핀다. 한 송이마다 누군가의 얼굴이 자고 있다. 하나는 비어 있다. 당신을 닮은 자리다.' },
      { name: '죽음을 허락하지 않는 어머니', does: '성공하면 체력이 20 돌아오고, 쓰러질 상처를 사흘에 한 번 되돌린다', fx: { heal: 20, save: 3 }, says: '비단이 풀린다. 눈이 있다. 울고 있다. 언제부터 울고 있었는지 아무도 몰랐던 것이다. “여기까지 데려와 주셨네요.” 여섯 팔이 당신을 안지 않고, 처음으로 허락을 기다린다.' }
    ],
    freed: '손등의 글자가 꺼진다. 네르비아가 바늘을 든다. 꿰맨다. 또 꿰맨다. 당신은 일어나지 않는다. 그녀가 손을 멈춘다. “……쉬고 싶으셨군요.” 자장가를 끝까지 부른다. 끝이 있는 노래였다.',
    mind: '한 왕국에서 죽음을 빼앗아 영영 죽지 못하게 만들었다는 고대 악마. 상냥한 존댓말로 주인을 어린아이 달래듯 대한다. 진심으로 돌본다. 다만 그녀가 꿰맨 것은 조금씩 사람과 달라지는데, 그 이야기는 스스로 하지 않는다.',
    farewell: '그녀가 당신의 단추 하나를 다시 달아 준다. 떨어진 적 없는 단추다. “그곳에서는 아무도 아프지 않다지요.” 실을 끊는다. “그럼 저는…… 무엇을 하면 되나요.” 대답을 찾기 전에 자장가만 남는다.',
    rooms: {
      fork: {
        follow: '옆에서 {종:이} 떠서 따라온다. 자장가를 흥얼거린다. 졸리지 않은데 눈꺼풀이 내려간다. “어머, 아직은 안 돼요.”',
        beside: '{종:이} 실 끝을 당신의 손목에 묶고 어둠 속으로 먼저 들어간다. “길을 잃으시면 당기세요.” 한참 뒤에 실이 먼저 당겨진다. 길을 찾은 모양이다. 매듭 푸는 법은 가르쳐 주지 않는다.'
      },
      trap: {
        beside: '{종:이} 돌 사이를 떠간다. 실을 올려 천장의 구멍을 하나씩 꿰매 버린다. 상처인 줄 아는 모양이다. “아프셨겠어요.” 천장에게 하는 말이다.',
        tail: '마지막 줄에서 {종:이} 당신의 머리를 쓰다듬는다. 손이 닿을 만큼 떠오르느라 한참 걸린다. “참 잘하셨어요.”',
        lose: `“이쪽이에요.” {종:이} 손짓한다. 눈은 비단으로 가려져 있다. 당신은 그것을 두 걸음 뒤에 떠올린다.

쇠가 귀 옆으로 떨어진다. 귀가 있는지 만져 본다. 있다.

“없어도 괜찮아요.” 그녀가 실을 꺼낸다. “다시 만들어 드릴게요.”`
      },
      bones: { beside: '{종:이} 해골귀신에게 다가간다. “어머, 갈비 하나는 남의 것이네요.” 검은 실이 뼈 사이를 지나간다. 친절하게 꿰맨다. 팔과 다리를 한데 꿰맨다.' },
      nail: { back: '{종}의 자장가가 뚝 끊긴다. “저분은…… 제가 꿰맬 수 없어요. 안에 남은 분이 없는걸요.”' },
      court: { beside: '{종:이} 누운 사람들 사이를 지나간다. 손이 여섯이라 한 번에 여섯 사람의 이마를 짚는다. 바늘을 꺼냈다가 멈춘다.\n\n“이분들은…… 보내 드려야겠지요.” 묻는 말이다. 당신이 고개를 끄덕일 때까지 실을 놓지 않는다.' },
      monk: { seen: '{종:이} 바늘을 들고 스님 곁에 앉는다. 스님이 고개를 젓는다. “나는…… 됐소.” 그녀는 오래 바늘을 내려놓지 못한다.' },
      breath: { reads: '{종:이} 당신의 등을 토닥인다. 들이쉬고, 토닥. 내쉬고, 토닥. 졸지 않으려고 배에 힘을 준다. 그게 도움이 된다.' },
      door: { says: '“손이 여덟이시네요.” {종:이} 제 손을 내려다본다. 여섯이다. 조금 분한 얼굴이다.' }
    }
  },
  velkasion: {
    name: '벨카시온', epithet: '천 개의 왕좌를 무너뜨린 자', bottle: '보랏빛 병', color: '#7d52b8', kind: 'psychic', stat: 'SNS', path: 'watcher', bonus: 0,
    sound: '귀에 대면 책장 넘기는 소리가 난다. 귀를 떼면 멎는다. 저쪽도 듣고 있다.', vow: '그대가 알지 못하는 진실을 보여줄 것이다.',
    power: '약점 하나', does: '상대가 감추고 싶어 하는 것을 하나 읽어 준다', extra: `이 힘으로 성공하면 바로 다음 행동에 +${GIFTS.tip}`,
    legend: '아홉 제국이 차례로 망했다. 그는 단 한 번도 전쟁을 명령하지 않았다.',
    comes: `보랏빛 병에 손을 댄다. 책장 넘기는 소리가 멎는다. 마개가 안에서 열린다. 당신이 뽑기 전이다.

“윤대성 님.”

당신은 이름을 말한 적이 없다.

“예상보다 조금 늦으셨군요.”

넘어진 병 위에 작은 까마귀가 앉아 있다. 제 몸만 한 책을 펴 들고 다리를 꼬려고 한다. 짧아서 꼬아지지 않는다. 세 번 해 보고, 처음부터 그럴 생각이 없었다는 듯 그만둔다.

“세 가지 질문이 있으시겠군요. 제가 누구인지. 저를 믿어도 되는지. 따님이 어디 있는지.”

숨이 멎는다.

“첫째는 곧 아시게 됩니다. 둘째는, 아니요입니다. 셋째는 여기 적혀 있었습니다만.” 그가 책을 돌려 보여 준다. 빈 종이다. “천 년 사이에 잉크가 날아갔군요. 제가 자라면 글자도 돌아올 겁니다.”

“그 ‘아니요’는 믿어도 돼?”

까마귀가 웃는다. 부리로 어떻게 웃는지는 알 수 없다.`,
    looks: [
      '무릎까지 오는 까마귀. 나뭇가지 같은 뿔이 났고, 이마의 금빛 눈은 감겨 있다. 제 몸만 한 빈 책을 안고 다닌다.',
      '키는 아직 무릎이다. 빈 책의 첫 장에 글자가 한 줄 돌아왔다. 무엇이 적혀 있는지는 보여 주지 않는다.',
      '허리까지 자랐다. 이제 다리가 꼬아진다. 목에 건 열쇠 가운데 하나가 가끔 저 혼자 돌아간다.',
      '눈높이가 당신과 같다. 이마의 금빛 눈이 반쯤 떠졌다. 어깨의 까마귀 세 마리가 당신이 할 말을 먼저 한다.',
      '문틀보다 크다. 고개를 숙여 들어와서 고개를 숙인 채로 웃는다. 책의 반이 글자로 찼다.',
      '이층 창문에 금빛 눈이 하나 뜬다. 다 떠진 눈이다. 그가 책장을 넘기면 창밖의 사람들이 걸음을 멈춘다.',
      '까마귀 가면을 쓴 재상. 무너진 왕좌에 앉아 턱을 괴었고, 이마의 금빛 눈은 다 떠져 있다.'
    ],
    grown: [
      { name: '만상해석', does: '이 힘으로 성공하면 다음 행동에 +3', fx: { tip: 3 }, says: '“첫 줄이 돌아왔습니다.” 무엇이라고 쓰여 있느냐고 묻는다. “제가 틀렸다고 쓰여 있군요.” 어디가 틀렸는지는 다음 쪽에 있다고 한다. 다음 쪽은 비어 있다.' },
      { name: '천기백산', does: '실패해도 다음 행동에 +1', fx: { tipLost: 1 }, says: '그가 콩을 한 줌 쏟는다. 백 알이다. 어디로 굴러갈지 아흔아홉 개를 맞힌다. 하나는 당신의 신발 밑에 있다. “그 하나 때문에 제가 여기 있습니다.”' },
      { name: '악마의 도서관', does: '맞서는 상대가 있으면 +1', fx: { foe: 1 }, says: '책을 덮어도 책장 넘기는 소리가 난다. 등 뒤에 서가가 서 있다. 끝이 없다. “아무거나 꺼내 보시지요. 한 칸만 빼고요.” 어느 칸인지는 말해 주지 않는다.' },
      { name: '허상회랑', does: '이 힘을 쓰다 실패해도 상처가 절반', fx: { dodge: 1 / 2 }, says: '당신이 둘로 보인다. 거울이 아니다. 저쪽의 당신이 손을 흔든다. “둘 중 하나는 맞으실 겁니다.” 벨카시온이 말한다. “되도록 저쪽이요.”' },
      { name: '왕좌의 설계자', does: '이 힘으로 성공하면 다음 행동에 +5', fx: { tip: 5 }, says: '그가 제 이름을 적어 당신에게 준다. 읽는 순간 당신이 부른 것이 된다. “이제 저를 배신자로 만들 수 있는 분은 한 분뿐이군요.” 종이는 백지로 돌아간다.' },
      { name: '천 개의 왕좌를 무너뜨린 자', does: '보정 +2, 실패해도 다음 행동에 +3', fx: { bonus: 2, tipLost: 3 }, says: '마지막 쪽이 돌아온다. 그가 읽는다. 오래 읽는다. 책을 덮고, 처음으로 가면을 고쳐 쓴다. “세 가지 질문이 있으셨지요. 둘째 것은 답이 바뀌었습니다.” 믿어도 되느냐는 질문이었다.' }
    ],
    freed: '손등의 글자가 꺼진다. 벨카시온이 책장을 넘긴다. 앞으로, 다시 뒤로. “……이 쪽은 읽지 못했습니다.” 처음으로 거짓말이 아니다. 그가 펜을 들어 한 줄을 긋는다. 당신의 이름은 그 줄 위에 남는다.',
    mind: '아홉 제국을 말만으로 무너뜨렸다는 고대 악마. 품위 있는 존댓말에 웃음을 섞고 주인을 ‘윤대성 님’이라 부른다. 진실의 일부만 말하고, 무엇이 빠졌는지는 묻기 전에 말하지 않는다. 누가 희생되는지도 묻지 않으면 말하지 않는다.',
    farewell: '그가 책을 덮는다. “여기까지가 제가 읽은 대로입니다.” 언제부터 알았느냐고 묻자 모자도 없는 머리에서 모자를 벗는 시늉을 한다. “곧 뵙겠습니다, 윤대성 님.” 깃털 하나가 떨어진다. 글씨가 적혀 있다. 읽기 전에 재가 된다.',
    rooms: {
      fork: {
        follow: '{종:이} 당신의 어깨에 앉아 있다. 언제 올라왔는지 모른다. “걸으시지요. 저는 생각하는 쪽입니다.”',
        beside: '{종:이} 벽의 줄을 쓰다듬는다. “열두 번 도셨군요. 열두 번째에는 물어보실 줄 알았습니다.” 처음부터 알고 있었다는 뜻이다. 그가 가운데 길로 앞장선다.'
      },
      trap: {
        beside: '{종:이} 책을 머리에 이고 앞서 건넌다. 한 걸음에 책장이 한 장 넘어간다. “저 돌은 작년에 등산객께서 먼저 확인해 주셨습니다.” 돌 옆에 지팡이가 하나 부러져 있다.',
        tail: '마지막 줄에서 {종:이} 묻는다. “돌이 모두 몇 개였습니까?” 당신은 세지 않았다. 그가 책에 무언가 적는다. 빈 책이라더니.',
        lose: `“왼쪽입니다.” {종:이} 말한다. 당신은 왼쪽을 밟는다. 쇠가 귀 옆으로 떨어진다. 귀가 있는지 만져 본다. 있다.

“제 왼쪽 말입니다.”

그는 당신을 마주 보고 서 있었다.`
      },
      bones: { beside: '“셋째 갈비입니다.” {종:이} 하품을 참으며 말한다. “본인 것이 아니에요. 늘 그쪽을 신경 쓰지요.” 해골귀신이 저도 모르게 셋째 갈비를 손으로 가린다.' },
      nail: { back: '“뛰실 준비를 하시지요.” {종:이} 귓가에 속삭인다. 이번에는 웃지 않는다. 책도 덮었다.' },
      court: { beside: '{종:이} 사슬의 끊긴 자리를 들여다본다. “허락 없이 풀려난 것은 이번이 처음이군요.”\n\n누구의 허락이냐고 묻자 그가 책장을 넘긴다. 빈 쪽이다. “무엇이 말입니까?”' },
      monk: { seen: '스님이 당신의 어깨 위를 본다. “그 까마귀는…… 세 번 묻고, 한 번만 믿으시오.” “두 번이면 충분합니다.” {종:이} 바로잡는다.' },
      breath: { reads: '{종:이} 제 빈 책을 그 옆에 나란히 펴 놓는다. 한참 견주어 보더니, 제 것만 조용히 덮는다.' },
      door: { says: '“저것 앞에서는 저도 입을 다물겠습니다.” {종:이} 부리를 여민다. “제 말은 대개 쥐일 만한 것이라서요.”' }
    }
  }
};
export const DEMON_IDS = Object.keys(DEMONS);

/** The seven stages of a demon and the level each begins at. One that falls goes back one stage, and no further. */
export const DEMON_STAGES = [
  { from: 1, name: '각성' }, { from: 5, name: '현신' }, { from: 10, name: '동조' }, { from: 20, name: '해방' }, { from: 35, name: '군림' }, { from: 60, name: '진명' }, { from: WHOLE, name: '완성' }
];
export const stageAt = level => DEMON_STAGES.filter(s => s.from <= level).length - 1;
/** Where one that fell at `level` begins again. */
export const levelAfterFall = level => DEMON_STAGES[Math.max(0, stageAt(level) - 1)].from;
const FIRST_FX = { varkadum: { reckless: GIFTS.reckless }, gramorr: { shield: GIFTS.shield }, nervia: { heal: GIFTS.stitch }, velkasion: { tip: GIFTS.tip } };
/** What its powers do together at a level. A later one takes the place of an earlier one of the same kind. */
export const demonFx = (id, level) => Object.assign({}, FIRST_FX[id], ...DEMONS[id].grown.slice(0, stageAt(level)).map(g => g.fx));
/** Its ability is called by the whole name once it has a body again. Changes the skill. */
export function dressDemon(skill, level) {
  const d = DEMONS[skill.demon];
  const [first] = d.grown;
  const isWhole = stageAt(level) > 0;
  skill.name = isWhole ? first.name : d.power;
  skill.desc = `${isWhole ? first.does : d.does}.`;
}
/** What is told when a stage is reached. */
export function stageTold(id, level) {
  const at = stageAt(level);
  const g = DEMONS[id].grown[at - 1];
  return g ? `${g.says}\n\n✦ ${DEMON_STAGES[at].name} · 권능 ‘${g.name}’\n${g.does}.` : '';
}
const NAMED = new Map(DEMON_IDS.map(id => [DEMONS[id].name, id]));
/** Which demon a servant is, by its name; null for everybody else. */
export const demonNamed = name => NAMED.get(name) || null;

/** The same as lookOf in creatureLook.js, for a demon. Until it is whole there is one picture of it. */
export function demonLook(id, level) {
  const at = stageAt(level);
  return { kind: 'demon', shape: at + 1, name: DEMON_STAGES[at].name, about: DEMONS[id].looks[at], src: art(id, level >= WHOLE ? 'full-face' : 'face'), next: DEMON_STAGES[at + 1]?.from || null };
}
/** The pictures for the choice and for the story. */
export const demonArt = id => ({ now: art(id, 'face'), whole: art(id, 'whole') });

/** The die decides how much of the power is awake; right after a thousand years it is never more than 상급. */
export const DEMON_RANKS = [
  { id: 'low', name: '하급', from: 1, to: 9 }, { id: 'middle', name: '중급', from: 10, to: 15 }, { id: 'high', name: '상급', from: 16, to: 20 }
];
/** The first ability of a demon, from an ordinary one of the same rank: { size, name, look, story, kind, demon, skill }. */
export function demonSoul(id, die, makeAbility) {
  const d = DEMONS[id];
  const rank = DEMON_RANKS.find(r => die >= r.from && die <= r.to);
  const made = makeAbility(Math.max(2, Math.min(18, die)));
  const skill = { ...made, baseId: `demon-${id}`, kindName: '권능', rank: rank.id, rankName: rank.name, die, owner: d.name, name: d.power, desc: `${d.does}.`, stat: d.stat, path: d.path, bonus: made.bonus + d.bonus, demon: id };
  return { size: 'grudge', name: d.name, look: d.looks[0], story: d.legend, kind: d.kind, demon: id, skill };
}

/** Where in the rooms a demon has its own words: the line that stands there for any other servant, or the one it comes before. */
const PLACES = {
  fork: { follow: '뒤에서 {종:이} 따라온다. 소리는 없다. 당신이 멈추면 반 박자 늦게 등이 서늘해진다.', beside: '{곁}' },
  trap: { beside: '{곁}', tail: '마지막 줄에서 {종:이} 멈춰 기다린다. 당신이 제대로 밟는지 보고 있다. 누가 누구를 데리고 가는 것인지 잠깐 헷갈린다.' },
  bones: { beside: '{곁}' },
  nail: { back: '{종:이} 당신 뒤로 물러난다.' },
  court: { beside: '{곁}' },
  breath: { reads: '{종:이} 책을 들여다본다. 저도 해 보려는 모양이다. 쉴 숨이 없다.' }
};
const BEFORE = { monk: { seen: '재가 스님의 가슴에 앉는다.' }, door: { says: '손가락이 하나씩 접히기 시작한다.' } };
/** Puts a demon's own words into one text of a room. */
export function demonWords(id, room, text) {
  const words = DEMONS[id].rooms[room] || {};
  let told = guided(id, room, text);
  for (const [key, line] of Object.entries(PLACES[room] || {})) told = told.replace(line, () => words[key]);
  for (const [key, line] of Object.entries(BEFORE[room] || {})) told = told.replace(line, () => `${words[key]}\n\n${line}`);
  return told;
}
/** What it tells when it was sent ahead and failed. */
export const demonLoss = (id, room) => DEMONS[id].rooms[room]?.lose || '';

/** For the AI: how the demons who are out behave. */
export function demonDirective(ids) {
  if (!ids.length) return '';
  return `${ids.map(id => `${DEMONS[id].name}의 성격: ${DEMONS[id].mind}`).join(' ')} 고대 악마는 주인의 분명한 명령을 거부하지 못하고 주인을 해치지 못한다. 대신 명령을 제 식대로 풀이한다. 작은 몸과 거창한 말투의 차이가 우습지만 스스로는 모른다. 자라면 모습 설명만큼 커진다. 사람의 아이처럼 그리지 마라. 누가 병에 가두었는지는 아무도 말해 주지 않는다.`;
}
