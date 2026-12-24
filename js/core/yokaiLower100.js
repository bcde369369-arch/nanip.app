// NANIP Japanese Lower-Tier Yokai — 100 Original Procedural Yokai (v6.4.0)
// 100 mathematically unique F~C stage (Lv.6~38) Japanese folklore yokai across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Japanese-style yokai names
const YOKAI_PREFIXES = [
  ['코가사', 'Kogasa'], ['츠유', 'Tsuyu'], ['카게', 'Kage'], ['야마', 'Yama'], ['스즈', 'Suzu'],
  ['아메', 'Ame'], ['호타루', 'Hotaru'], ['키리', 'Kiri'], ['스미', 'Sumi'], ['후루', 'Furu'],
  ['네코', 'Neko'], ['타케', 'Take'], ['이시', 'Ishi'], ['시모', 'Shimo'], ['유키', 'Yuki'],
  ['아카', 'Aka'], ['아오', 'Ao'], ['쿠로', 'Kuro'], ['시로', 'Shiro'], ['모리', 'Mori']
];
const YOKAI_SUFFIXES = [
  ['보즈', 'bozu'], ['마루', 'maru'], ['비메', 'bime'], ['코조', 'kozo'], ['가미', 'gami']
];

const BIOMES = [
  {
    id: 'yokai_lower',
    subLabel: '🏮 쓰쿠모가미 도구 하급요괴',
    count: 25,
    minStage: 6,
    maxStage: 18,
    places: ['오래된 다다미방', '버려진 골동품 창고', '고택의 마루 밑', '폐사찰 종루', '낡은 찻집 다락'],
    objects: ['금 간 찻잔', '찢어진 종이 등불', '100년 묵은 나막신', '녹슨 문고리', '부러진 대나무 부채', '먹물이 마른 벼루', '낡은 거울 조각', '해어진 비단 방석'],
    skills: ['도구 빙의 놀래키기', '작은 불씨 튀기기', '물건 숨기기 장난', '야간 덜컹거림 교란', '먼지 회오리 시야 차단'],
    weaks: ['깨끗이 닦아 정성껏 대접하면 온순한 집안 수호령이 됨', '새 물건이나 소금 한 줌을 뿌리면 구석으로 도망침', '종이와 나무 재질이라 작은 불꽃에도 크게 겁먹음']
  },
  {
    id: 'yokai_lower',
    subLabel: '🌿 산길·대나무숲 하급 요수',
    count: 25,
    minStage: 15,
    maxStage: 28,
    places: ['안개 낀 대나무숲', '이끼 낀 산신당 뒤편', '인적 끊긴 고갯길', '달빛 비치는 계곡', '낡은 삼나무 뿌리'],
    objects: ['이끼 덮인 꼬마 두꺼비', '작은 푸른 여우불', '산울림 흉내 족제비', '대나무 마디 뱀', '낙엽 망토 너구리', '뿔 돋은 새끼 멧돼지'],
    skills: ['산길 방향 착각 유도', '나뭇잎 환각 흩뿌리기', '새끼 여우불 투척', '메아리 소리 기만', '이끼 미끄럼 함정'],
    weaks: ['주먹밥이나 유부를 길가에 놓아두면 얌전히 길을 비켜줌', '쇠방울 소리와 밝은 횃불을 몹시 꺼림', '옷을 뒤집어 입고 걸으면 산길 환술이 즉시 풀림']
  },
  {
    id: 'yokai_lower',
    subLabel: '💧 우물·빗물·강변 하급 수괴',
    count: 25,
    minStage: 14,
    maxStage: 27,
    places: ['이끼 낀 옛 우물', '장맛비 내리는 처마 밑', '안개 낀 늪지대', '돌다리 아래 여울', '폐가 연못가'],
    objects: ['빗방울로 빚은 작은 아이', '우물물 그림자 손', '강바닥 눈 달린 조약돌', '연잎 모자 물도깨비', '수초 엉킨 작은 게 요괴'],
    skills: ['빗물 미끄럼 넘어뜨리기', '우물 속 메아리 최면', '물안개 은신 기습', '발목 물줄기 묶기', '차가운 물보라 실명'],
    weaks: ['마른 햇볕과 화염 부적 앞에서는 금세 증발해 약해짐', '오이나 맑은 청주를 물가에 부어주면 장난을 멈춤', '우물 뚜껑을 닫고 소금을 뿌리면 올라오지 못함']
  },
  {
    id: 'yokai_lower',
    subLabel: '🕯️ 폐가·골목·심야 하급 괴이',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['자정의 인적 없는 골목', '비 오는 날 폐가 복도', '촛불 꺼진 신사 계단', '낡은 여관 천장 위', '안개 낀 공동묘지 담장'],
    objects: ['문틈 사이로 엿보는 창백한 손', '천장을 기어 다니는 발소리 그림자', '꺼지지 않는 푸른 양초 요괴', '벽에 붙은 웃는 그림자', '낡은 종이인형 식신'],
    skills: ['심야 속삭임 공포 유발', '그림자 발목 잡기', '촛불 암전 기습', '문틈 시선 압박', '천장 발소리 정신 교란'],
    weaks: ['닭이 울거나 동이 트면 어둠 속으로 흔적 없이 사라짐', '음양사의 작은 정화 부적이나 팥을 던지면 즉시 퇴산', '두려워하지 않고 큰 소리로 호통치면 요력이 급감']
  }
];

const CLANS = [
  '누라리횬 백귀야행 말단',
  '오에산 슈텐도지파 졸개',
  '구라마산 텐구파 정찰병',
  '나스노 여우파 심부름꾼',
  '야생 지방 기담 요괴'
];

const PERSONALITIES = [
  '겁이 많지만 어둠 속에서는 허세를 부리는 장난꾸러기 기질',
  '인간의 깜짝 놀라는 표정을 수집하는 짓궂은 호기심쟁이',
  '먹을 것이나 칭찬 한마디에 금세 마음을 여는 단순한 성격',
  '오래 방치된 서러움 때문에 관심을 끌려 하는 외로운 영혼',
  '상급 요괴의 눈치를 보며 소소한 공적을 세우려는 잔꾀꾼',
  '밤길 나그네에게 소소한 시련을 내고 통과하면 돕는 기묘한 기질'
];

const SPEECH_STYLES = [
  '“히히, 나 봤지? 나 봤지?!” 까불거리는 작은 목소리',
  '“저기… 오래된 물건 버리지 마…” 기어들어가는 소심한 속삭임',
  '“어이, 지나가려면 주먹밥 하나 내놔!” 허세 가득한 꼬마 반말',
  '“사각사각… 발밑 조심해…” 어둠 속에서 울리는 스산한 속삭임',
  '“크크크, 이 골목은 내 구역이라고!” 얄밉게 낄낄거리는 말투'
];

let _cachedYokaiLower100 = null;

export function getYokaiLower100() {
  if (_cachedYokaiLower100) return _cachedYokaiLower100;
  const list = [];
  let cursor = 0;

  for (const biome of BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = YOKAI_PREFIXES[i % 20];
      const s = YOKAI_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}${s[1]}`;

      const h = (Math.imul(i + 17, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = CLANS[(h >>> 18) % CLANS.length];
      const pers = PERSONALITIES[(h >>> 21) % PERSONALITIES.length];
      const speech = SPEECH_STYLES[(h >>> 24) % SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `YL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `yokai_lower_${i + 1}`,
        region: 'yokai_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'yokai_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 하급 요괴. 작지만 기묘한 요기를 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedYokaiLower100 = list;
  return _cachedYokaiLower100;
}
