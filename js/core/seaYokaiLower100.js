// NANIP Southeast Asian Lower-Tier Yokai, Jungle Imps & Village Spirits — 100 Original Procedural Yokai (v6.8.0)
// 100 mathematically unique F~C stage (Lv.8~38) Southeast Asian minor yokai & spirits across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique SEA folklore yokai names
const SEA_PREFIXES = [
  ['바나나', 'Banana'], ['정글', 'Jungle'], ['늪지', 'Swamp'], ['야자', 'Palm'], ['사원', 'Temple'],
  ['맹그로브', 'Mangrove'], ['반얀', 'Banyan'], ['대나무', 'Bamboo'], ['수상', 'Stilt'], ['몬순', 'Monsoon'],
  ['향불', 'Incense'], ['붉은', 'Red'], ['검은', 'Black'], ['안개', 'Mist'], ['달밤', 'Moonlit'],
  ['강변', 'River'], ['고목', 'Grove'], ['해안', 'Coast'], ['밀림', 'Rainforest'], ['폐허', 'Ruin']
];
const SEA_SUFFIXES = [
  ['피(Phi)', 'Phi'], ['한투', 'Hantu'], ['정령', 'Spirit'], ['괴수', 'Beast'], ['주술귀', 'Hex']
];

const SEA_BIOMES = [
  {
    subLabel: '🍌 바나나숲·야자마을·수상가옥 하급 정령',
    count: 25,
    minStage: 8,
    maxStage: 20,
    places: ['달빛 비치는 바나나 농장', '수상가옥 나무 다리 밑', '오래된 야자수 마을 어귀', '향불 피어오르는 마을 사당', '열대 우기 처마 밑'],
    objects: ['바나나 잎 그림자 정령', '수상가옥 물밑 작은 손', '코코넛 껍질 장난꾸러기 귀신', '향불 연기 속 작은 아이 영혼', '야자수 꼭대기 엿보는 눈'],
    skills: ['바나나 잎 시야 가리기', '물가 미끄럼 넘어뜨리기', '향불 최면 연기 뿜기', '물건 숨기기 야간 장난', '열대 빗소리 방향 교란'],
    weaks: ['오색 천과 꽃·향불을 바치며 정중히 인사하면 순순히 물러남', '집 문턱에 가시 돋은 판다누스 잎과 소금을 두면 접근 불가', '밝은 아침 햇살과 닭 울음소리에 즉시 흩어짐']
  },
  {
    subLabel: '🌿 열대 밀림·맹그로브·늪지 하급 괴수',
    count: 25,
    minStage: 15,
    maxStage: 28,
    places: ['안개 낀 맹그로브 늪지', '깊은 열대 밀림 폭포수 뒤', '반얀나무 거대 뿌리 굴', '인적 끊긴 대나무 숲길', '열대 강변 진흙 여울'],
    objects: ['반얀나무 뿌리 꼬마 괴수', '늪지 진흙 도마뱀 요수', '대나무 숲 메아리 원숭이 요괴', '푸른 불빛 날벌레 군집 괴이', '덩굴을 두른 작은 늪지 야수'],
    skills: ['밀림 덩굴 발목 휘감기', '독개구리 점액 투척', '정글 아기 울음소리 모방', '진흙 늪지 끌어당기기', '습지 독안개 시야 차단'],
    weaks: ['옷을 뒤집어 입고 걸으면 밀림 홀림 환술이 즉시 풀림', '붉은 횃불과 유황 연기·대나무 터지는 소리에 겁먹고 도주', '“따비따비 포” 예의 인사와 마늘 주머니에 위축됨']
  },
  {
    subLabel: '🏛️ 밀림 고대 사원·폐탑 하급 수호·원령',
    count: 25,
    minStage: 16,
    maxStage: 29,
    places: ['밀림에 묻힌 석조 폐사원', '이끼 낀 고대 불탑 계단', '무너진 왕궁 연못가', '금빛 조각상 뒤편 어둠', '폐사찰 옛 무용 무대'],
    objects: ['이끼 낀 석상 눈동자 원령', '전통 방울 소리만 남기는 무희 그림자', '오래된 사원 등불 정령', '금박이 벗겨진 수호 원숭이 영체', '부러진 석주 위의 작은 야차'],
    skills: ['고대 사원 방울 최면', '석상 그림자 포박', '성역 침입자 방향 루프', '향로 재 회오리 교란', '폐탑 한기 압박'],
    weaks: ['사원 유물을 훔치지 않고 합장하며 경의를 표하면 공격하지 않음', '승려의 성실(실타래)과 성수·불경 암송에 즉시 정화됨', '한낮의 태양빛 아래서는 석상 속으로 숨어 움직이지 못함']
  },
  {
    subLabel: '🕯️ 동남아 야간 주술·흑마술 하급 사역귀',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['자정의 인적 없는 정글 오두막', '검은 촛불 켜진 주술 제단', '안개 낀 공동묘지 바나나 나무 아래', '버려진 어촌 폐선박 안', '비 오는 밤 삼거리 사당'],
    objects: ['검은 기름이 흐르는 작은 사역귀', '식초 냄새 풍기는 새끼 비행 요괴', '짚으로 엮은 저주 인형 사역마', '붉은 눈의 흙인형 쿠만 사역귀', '독충 항아리에서 깨어난 주술 귀신'],
    skills: ['흑마술 바늘 통증 저주', '기름 미끄럼 회피 기습', '야간 촛불 암전 습격', '독충 떼 소환 교란', '주술 빙의 오한 전파'],
    weaks: ['주술사의 검은 촛불을 끄거나 저주 인형을 태우면 즉시 무력화', '바틱 천·가오리 꼬리 채찍·붉은 부적에 흑마술이 깨짐', '성수와 굵은 소금 원 안으로는 절대 발을 들이지 못함']
  }
];

const SEA_CLANS = [
  '발리 랑다·레악 흑마술파 말단',
  '태국 매 낙·피(Phi) 원념 무리',
  '필리핀 아스왕·티야낙 정글 패거리',
  '말레이 페낭갈란·한투 야간 정찰',
  '인도차이나 밀림 야생 고대 정령'
];

const SEA_PERSONALITIES = [
  '정글의 금기를 어긴 이방인을 골탕 먹이는 짓궂은 열대 정령 기질',
  '달콤한 과일과 향불 공양 한 번에 금세 마음을 여는 단순하고 정 많은 성격',
  '주인 주술사의 명령만 따르느라 허세를 부리지만 햇볕을 무서워하는 겁쟁이',
  '무더운 밤 정글에서 여행자의 놀라는 표정을 즐기는 장난꾸러기 요괴',
  '오래된 사원과 고목을 지키며 예의 바른 이에게는 숨겨진 길을 열어주는 수호 기질',
  '피와 향불 냄새에 이끌려 밤마다 마을 어귀를 배회하는 굶주린 하급 요괴'
];

const SEA_SPEECH_STYLES = [
  '“따비따비 인사도 없이 지나가다니!” 풀숲에서 앙칼지게 쏘아붙이는 소리',
  '“향불 하나만 켜주고 가…” 달밤 바나나숲에서 울리는 구슬픈 속삭임',
  '“키히히… 아기 울음소리에 속았지?” 어둠 속에서 낄낄대는 정글 요괴 말투',
  '“쉬잇… 촛불이 꺼지면 안 돼…” 주술 냄새와 함께 새어 나오는 음산한 중얼거림',
  '“어이, 망고 하나 놓고 가면 지름길을 알려주지!” 능청스러운 열대 정령 반말'
];

let _cachedSeaYokaiLower100 = null;

export function getSeaYokaiLower100() {
  if (_cachedSeaYokaiLower100) return _cachedSeaYokaiLower100;
  const list = [];
  let cursor = 0;

  for (const biome of SEA_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = SEA_PREFIXES[i % 20];
      const s = SEA_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 73, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = SEA_CLANS[(h >>> 18) % SEA_CLANS.length];
      const pers = SEA_PERSONALITIES[(h >>> 21) % SEA_PERSONALITIES.length];
      const speech = SEA_SPEECH_STYLES[(h >>> 24) % SEA_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `SL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `sea_yokai_lower_${i + 1}`,
        region: 'sea_yokai_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'sea_yokai_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 동남아 하급 요괴·정령. 습하고 신비로운 열대 요기를 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedSeaYokaiLower100 = list;
  return _cachedSeaYokaiLower100;
}
