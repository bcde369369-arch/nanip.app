// The 24 spells and their four grades. Only the list: what can be done with them is in magic.js.

/** The four grades. `need`: the 마력 it takes to read one. Nobody sells the highest. */
export const SPELL_GRADES = [
  { name: '하급', need: 0, dc: 10, bonus: 3, mp: 8 },
  { name: '중급', need: 70, dc: 12, bonus: 4, mp: 13 },
  { name: '상급', need: 110, dc: 14, bonus: 6, mp: 19 },
  { name: '최상급', need: 160, dc: 16, bonus: 8, mp: 28 }
];

/** 최대 마력 that makes each 서클, from the first to the ninth. The grades of the books begin at the 1st, 3rd, 5th and 7th. */
export const CIRCLES = [1, 60, 70, 90, 110, 135, 160, 230, 300];
export const GRADE_CIRCLES = [1, 3, 5, 7];
export const circleOf = mana => CIRCLES.filter(c => c <= mana).length;

const PATHS = { 빛: 'angel', 불: 'demon', 물: 'human', 바람: 'watcher', 땅: 'human', 어둠: 'demon' };
/** name | element | what is rolled | fight or story | what it does. Six of each grade, from the lowest. */
export const SPELLS = `
불씨 던지기|불|ARC|f|손끝에 모은 불씨를 던져 눈앞의 것을 물러서게 한다
고인 물 거울|물|SNS|s|물 한 줌에 조금 전 이 자리에서 있었던 일을 비춘다
등을 미는 바람|바람|AGI|s|등 뒤에 바람을 세워 한달음에 거리를 벌린다
발목 잡는 흙|땅|ARC|f|땅이 솟아올라 달려드는 것의 발을 붙든다
작은 등불|빛|INF|s|꺼지지 않는 빛을 띄워 두려워하는 사람들을 이끈다
그늘에 숨기|어둠|AGI|s|그늘 한 겹을 덮어쓰고 보는 눈을 지나친다
붉은 채찍|불|ARC|f|불길을 길게 뽑아 여럿을 한꺼번에 후려친다
얼어붙는 숨|물|ARC|f|내쉰 숨이 서리가 되어 상대의 움직임을 늦춘다
소리 지우기|바람|AGI|s|둘레의 소리를 거두어 아무도 눈치채지 못하게 한다
돌로 만든 어깨|땅|VIT|f|몸 앞에 돌을 겹쳐 세워 덮쳐 오는 힘을 받아 낸다
상처를 덮는 빛|빛|INF|s|빛으로 상처를 덮어 숨이 돌아올 때까지 붙든다
빌린 그림자|어둠|INF|s|상대의 그림자를 잠시 빌려 숨긴 말을 듣는다
꺼지지 않는 원|불|ARC|f|불의 원을 그려 안으로 들어오는 것을 태운다
거꾸로 흐르는 강|물|ARC|f|쏟아지는 힘을 물길처럼 돌려 온 곳으로 보낸다
칼날이 된 바람|바람|AGI|f|보이지 않는 바람을 얇게 벼려 여러 번 긋는다
땅의 기억|땅|SNS|s|딛고 선 땅이 본 것을 발바닥으로 읽어 낸다
새벽의 문장|빛|INF|f|빛으로 쓴 한 줄이 이 세상의 것이 아닌 것을 밀어낸다
이름을 삼키는 밤|어둠|ARC|f|어둠이 상대를 감싸 제가 누구인지 잊게 만든다
하늘에 켠 화로|불|ARC|f|하늘에 불을 켜고 그 열을 한 점으로 떨어뜨린다
바닥 없는 우물|물|ARC|f|발밑에 깊은 물을 열어 큰 것을 가라앉힌다
멈춘 태풍의 눈|바람|SNS|s|모든 것이 멈춘 한가운데에 서서 다음에 올 일을 먼저 본다
일어서는 산|땅|VIT|f|땅을 산처럼 일으켜 도시 하나를 등 뒤에 둔다
첫 아침|빛|INF|s|첫 아침의 빛을 불러 꺼져 가던 것들을 다시 깨운다
별이 없는 방|어둠|ARC|f|빛도 소리도 없는 방에 상대를 홀로 가둔다`.trim().split('\n').map((line, i) => {
  const [name, element, stat, tag, does] = line.split('|');
  return { id: `m${i + 1}`, name, element, stat, tag: tag === 'f' ? 'fight' : 'story', does, path: PATHS[element], grade: Math.floor(i / 6) };
});
const BY_ID = new Map(SPELLS.map(s => [s.id, s]));
export const spellById = id => BY_ID.get(id) || null;
