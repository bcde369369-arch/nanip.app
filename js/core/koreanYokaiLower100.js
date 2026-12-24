// NANIP Korean Lower-Tier Yokai & Dokkaebi — 100 Original Procedural Yokai (v6.5.0)
// 100 mathematically unique F~C stage (Lv.6~38) Korean folklore yokai, dokkaebi & minor ghosts across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Korean folklore yokai names
const KR_PREFIXES = [
  ['먹구름', 'Meokgureum'], ['도깨비', 'Dokkaebi'], ['여우', 'Yeowoo'], ['서낭', 'Seonang'], ['우물', 'Umul'],
  ['장독', 'Jangdok'], ['버드', 'Beodeu'], ['솔숲', 'Solsup'], ['안개', 'Angae'], ['달빛', 'Dalbit'],
  ['잿빛', 'Jaetbit'], ['부뚜막', 'Buttumat'], ['기와', 'Giwa'], ['돌담', 'Doldam'], ['억새', 'Eoksae'],
  ['고개', 'Gogae'], ['황토', 'Hwangto'], ['초가', 'Choga'], ['늪지', 'Neupji'], ['까마귀', 'Kkamagwi']
];
const KR_SUFFIXES = [
  ['도령', 'doryeong'], ['각시', 'gaksi'], ['아재', 'ajae'], ['잡귀', 'japgwi'], ['꼬마', 'kkoma']
];

const KR_BIOMES = [
  {
    subLabel: '🏺 부뚜막·장독대·고택 도구 잡귀',
    count: 25,
    minStage: 6,
    maxStage: 18,
    places: ['오래된 한옥 부뚜막', '이끼 낀 장독대 뒤편', '먼지 쌓인 사랑방 다락', '낡은 대청마루 밑', '버려진 곳간 구석'],
    objects: ['금 간 옹기 단지', '100년 묵은 빗자루', '낡은 짚신 한 짝', '녹슨 놋쇠 촛대', '찢어진 창호지 문짝', '검게 그을린 무쇠 솥뚜껑', '부러진 대나무 부채', '낡은 사기 밥그릇'],
    skills: ['도구 달그락 소음 교란', '부뚜막 불씨 튀기기', '집안 물건 숨기기 장난', '장독대 그림자 놀래키기', '재 먼지 회오리 시야 차단'],
    weaks: ['메밀묵과 막걸리 한 잔을 올려두면 얌전히 장난을 멈춤', '붉은 팥 한 줌이나 굵은 소금을 뿌리면 즉시 도망침', '낡은 물건을 정성껏 닦아 쓰면 작은 복을 주는 집안 영물로 변함']
  },
  {
    subLabel: '🌲 조선 팔도 고갯길·서낭당 하급 요괴',
    count: 25,
    minStage: 15,
    maxStage: 28,
    places: ['안개 낀 밤 고갯길', '오색 천 걸린 서낭당 뒤', '인적 끊긴 소나무 숲', '달빛 비치는 억새밭', '낡은 돌무더기 삼거리'],
    objects: ['푸른 도깨비불 꼬마', '여우 탈 쓴 산길 요괴', '짚망태 멘 작은 도깨비', '돌멩이 던지는 산중 잡귀', '메아리 흉내 내는 산여우', '솔방울 갑옷 꼬마 도깨비'],
    skills: ['고갯길 방향 착각 유도', '도깨비불 길 잃게 하기', '돌멩이 기습 투척', '사람 목소리 메아리 기만', '안개 속 발걸음 따라오기'],
    weaks: ['서낭당에 돌 세 개를 올리고 침을 뱉지 않으면 무사히 지나감', '굵은 횃불과 꽹과리 소리에 겁을 먹고 숲으로 달아남', '속곳이나 겉옷을 뒤집어 입으면 산길 홀림이 즉시 풀림']
  },
  {
    subLabel: '💧 우물가·빨래터·나루터 하급 수괴',
    count: 25,
    minStage: 14,
    maxStage: 27,
    places: ['이끼 낀 마을 옛 우물', '버드나무 드리운 빨래터', '안개 낀 강변 나루터', '장마철 불어난 개울가', '폐가 연못 수초 사이'],
    objects: ['우물 속 젖은 그림자 손', '버드나무 가지 물도깨비', '물안개 뒤집어쓴 아이 귀신', '강자갈 눈알 수괴', '갈대 갓 쓴 꼬마 물귀신'],
    skills: ['물가 미끄럼 넘어뜨리기', '우물 속 목소리 유인', '발목 수초 휘감기', '강안개 시야 차단', '차가운 물보라 기습'],
    weaks: ['햇볕이 쨍한 한낮과 불길 앞에서는 기운이 급격히 꺾임', '맑은 청주 한 잔을 물가에 붓고 빌면 발목을 놓아줌', '말 피나 붉은 팥 주머니를 지니면 물가에서 접근하지 못함']
  },
  {
    subLabel: '🕯️ 폐가·무덤가·심야 골목 하급 원귀',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['자정의 인적 없는 기와 골목', '비 오는 날 폐가 안채', '안개 낀 공동묘지 돌담', '불 꺼진 옛 주막 마당', '낡은 사당 뒤편 대숲'],
    objects: ['문풍지 틈으로 엿보는 창백한 눈', '기와 위를 뛰어다니는 검은 그림자', '꺼지지 않는 청사초롱 귀화', '담장 너머 웃는 하얀 얼굴', '낡은 종이 부적에서 풀려난 잡귀'],
    skills: ['심야 가위눌림 압박', '문풍지 속삭임 공포 유발', '그림자 발목 붙잡기', '등불 꺼뜨리기 암전 기습', '원혼 한기 오한 전파'],
    weaks: ['새벽 첫닭이 울면 어둠 속으로 흔적 없이 흩어짐', '복숭아나무 가지나 경면주사 부적 앞에서 즉시 퇴산', '바가지에 밥과 소금을 담아 던지는 객귀 물리기에 무력화됨']
  }
];

const KR_CLANS = [
  '비형랑 도깨비 군단 말단',
  '태백산 구미호파 정찰',
  '지하국대적 수하 졸개',
  '서낭당 떠돌이 객귀 무리',
  '조선 팔도 야생 민담 잡귀'
];

const KR_PERSONALITIES = [
  '허세는 크지만 막상 큰소리로 호통치면 금세 꽁무니를 빼는 겁쟁이 기질',
  '밤길 나그네의 깜짝 놀라는 표정을 보며 낄낄대는 짓궂은 장난꾸러기',
  '막걸리 한 잔이나 메밀묵 한 접시면 금세 친구가 되는 단순하고 정 많은 성격',
  '오래 잊혀진 서러움 때문에 누군가 자신을 알아봐 주길 바라는 외로운 영혼',
  '상급 도깨비나 대요괴의 눈치를 보며 소소한 공적을 세우려는 잔꾀꾼',
  '심술궂게 길을 막다가도 재치 있게 받아치면 오히려 지름길을 알려주는 양면 기질'
];

const KR_SPEECH_STYLES = [
  '“헤헤, 거기 서봐라! 메밀묵 하나만 내놓으면 보내주마!” 능청스러운 도깨비 반말',
  '“아이고… 나 좀 보고 가소… 여기 오래 혼자 있었네…” 구슬픈 옛 사투리',
  '“어이 김서방! 밤길 혼자 가다간 큰일 나지!” 호탕하게 낄낄거리는 말투',
  '“스르륵… 뒤돌아보지 마라…” 어둠 속에서 목덜미를 스치는 음산한 속삭임',
  '“에잉, 이 고개는 내 구역이란 말이다!” 허세 가득한 꼬마 호통체'
];

let _cachedKoreanYokaiLower100 = null;

export function getKoreanYokaiLower100() {
  if (_cachedKoreanYokaiLower100) return _cachedKoreanYokaiLower100;
  const list = [];
  let cursor = 0;

  for (const biome of KR_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = KR_PREFIXES[i % 20];
      const s = KR_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 31, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = KR_CLANS[(h >>> 18) % KR_CLANS.length];
      const pers = KR_PERSONALITIES[(h >>> 21) % KR_PERSONALITIES.length];
      const speech = KR_SPEECH_STYLES[(h >>> 24) % KR_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `KL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `korean_yokai_lower_${i + 1}`,
        region: 'korean_yokai_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'korean_yokai_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 한국 하급 요괴·잡귀. 작지만 음산하고 기묘한 요기를 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedKoreanYokaiLower100 = list;
  return _cachedKoreanYokaiLower100;
}
