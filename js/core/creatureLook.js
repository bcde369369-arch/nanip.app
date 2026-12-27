// How those who are called look: five kinds of bodies, and four shapes that come with the levels.
// The shape changes no roll. It is what the pictures, the cards and the AI tell of. One that falls has its first shape again.

/** The level a shape begins at. */
export const SHAPES = [
  { from: 1, name: '희미한 넋' },
  { from: 5, name: '단단한 몸' },
  { from: 10, name: '사나운 모습' },
  { from: 20, name: '하늘을 가리는 모습' }
];

export const LOOKS = {
  human: [
    '젖은 종이처럼 뒤가 비친다. 어깨가 굽었고, 손목의 글자 사슬이 몸보다 무거워 보인다. 얼굴이 있던 자리는 비어 있다.',
    '발밑에 그림자가 생겼다. 검은 옷자락이 바람에 제 무게로 흔들린다. 빈 얼굴 속에 작은 불빛 두 개가 켜져 당신을 따라온다.',
    '뿔 달린 검은 가면 속에서 눈 여러 개가 따로 깜박인다. 등 뒤의 그림자가 팔처럼 갈라져, 시키지 않은 것을 자꾸 만지려 한다.',
    '머리 뒤에 검은 해가 떠 있다. 옷자락을 열면 그 안이 밤하늘이고, 별마다 눈이 하나씩 박혀 있다. 끊어진 금 사슬이 손목에서 울린다. 풀려난 것이 아니라 남아 있는 것이다.'
  ],
  beast: [
    '재로 빚은 짐승이다. 갈비뼈가 비치고, 걸을 때마다 꼬리 끝이 조금씩 부서져 날린다.',
    '털이 검게 돋았다. 발을 디디면 바닥이 눌린다. 숨을 내쉴 때마다 보랏빛 연기가 이빨 사이로 샌다.',
    '등뼈가 살갗을 뚫고 나와 가시가 되었다. 눈이 넷이다. 둘은 앞을 보고, 둘은 당신을 본다.',
    '산등성이가 그 무릎에 닿는다. 털 사이로 별이 뜨고, 별 사이에서 작은 눈들이 깜박인다. 뿔에 검은 해가 걸려 있다. 이제 이것이 짐승이었다는 것을 아는 사람은 당신뿐이다.'
  ],
  wing: [
    '재로 된 깃이 날갯짓마다 한 줌씩 빠진다. 앉을 가지가 없는데도 허공을 움켜쥐고 있다.',
    '깃이 검게 여물었다. 날개를 펴면 등 뒤의 불빛이 꺼진다. 우는 소리가 사람의 말끝을 닮았다.',
    '깃 하나하나가 칼날이다. 가슴뼈가 밖으로 드러났고, 그 안에서 보랏빛이 심장 대신 뛴다.',
    '날개를 펴자 낮이 끝난다. 깃마다 눈이 하나씩 떠서 서로 다른 곳을 내려다본다. 발톱 밑으로 구름이 지나간다. 도시 하나가 숨을 죽인다.'
  ],
  serpent: [
    '재로 된 비늘이 지나간 자리에 가루로 남는다. 몸을 세우려다 자꾸 무너진다.',
    '비늘이 검은 기름처럼 번들거린다. 고개를 당신의 눈높이까지 들고, 당신이 숨을 쉴 때 함께 쉰다.',
    '머리에 뼈로 된 볏과 뿔이 돋았다. 비늘 틈마다 보랏빛이 새고, 벌린 턱에서 검은 연기가 쏟아진다.',
    '구름 속에서 몸이 끝없이 이어진다. 머리가 지나가고 한참 뒤에도 비늘은 아직 지나가는 중이다. 비늘마다 눈이 있다. 천둥은 그것이 숨을 쉬는 소리다.'
  ],
  flame: [
    '손바닥만 한 창백한 불이다. 가까이 가면 차갑고, 말을 걸면 조금 커진다.',
    '불이 푸르게 여물었다. 작은 불티들이 둘레를 돈다. 가만히 보면 도는 순서가 있다.',
    '사람 키의 몇 배로 솟은 보랏빛 불기둥이다. 한가운데가 검고, 둘레의 안개와 소리가 그 안으로 빨려 든다.',
    '하늘에 해가 하나 더 떴다. 차가운 해다. 한가운데 세로로 갈라진 검은 틈이 있고, 그것이 잠든 눈이라는 것을 모두가 안다. 아무도 소리 내어 말하지 않는다.'
  ],
  // The young ones never become something to be afraid of
  gentle: [
    '손바닥만 한 창백한 불이다. 당신의 소매 곁에 떠 있다.',
    '불이 따뜻한 푸른빛으로 여물었다. 어두운 길에서는 반걸음 앞서 간다.',
    '불이 밝아졌다. 비가 와도 젖지 않고, 둘레에 선 사람들의 손이 녹는다.',
    '멀리서도 보이는 밝은 불이다. 길을 잃은 사람들이 이 불을 보고 돌아왔다고 말한다.'
  ]
};

const YOUNG = /막내|신발|새끼|아기|소년|소녀|꼬마|동자|동녀/;
const NAMES = [
  ['human', /무사|기병|궁수|장승|각시|대왕|공주|할아버지|궁녀|무상|대감|물귀신|비형랑|원혼|해골/],
  ['wing', /까마귀|삼족오|올빼미|부엉이|봉황|주작|박쥐|나비|말벌|매의|두루미|학의|날개|깃/],
  ['serpent', /구렁이|뱀(?!사)|이무기|[청흑백적황]룡|강철이|독사|지네/],
  ['beast', /늑대|이리|백호|호랑|범$|(^|\s)개($|의| )|여우|구미호|곰|멧돼지|노루|고라니|사슴|해태|불가사리|수달|고양이|원숭이|쥐|짐승|괴수|네발/],
  ['flame', /불$|불꽃|도깨비불|반딧불|성냥|우산|라디오|연의 혼|것$|이빨$|손$|종$/]
];
/** The kind of body, from the name. Servants were people as a rule, and what is summoned has no shape of its own unless its name tells it. */
export function bodyKind(name, isBeast = false) {
  if (YOUNG.test(name)) return 'gentle';
  const bare = name.replace(/의 (혼|그림자)$/, '');
  return NAMES.find(([, words]) => words.test(name) || words.test(bare))?.[0] || (isBeast ? 'flame' : 'human');
}
export const shapeOf = level => SHAPES.filter(s => s.from <= level).length;

/** { kind, shape, name, about, src, next } of somebody at a level. `next`: the level of the next shape, or null. */
export function lookOf(name, level, isBeast = false) {
  const kind = bodyKind(name, isBeast);
  const shape = shapeOf(level);
  const isGentle = kind === 'gentle';
  return {
    kind, shape, name: isGentle ? ['작은 불', '따뜻한 불', '밝은 불', '길을 비추는 불'][shape - 1] : SHAPES[shape - 1].name, about: LOOKS[kind][shape - 1],
    src: `/assets/creature/${isGentle ? 'flame' : kind}-${isGentle ? Math.min(2, shape) : shape}.webp?v=1`, next: SHAPES[shape]?.from || null
  };
}
