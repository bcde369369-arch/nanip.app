// NANIP Korean Lower-Tier Ghosts & Modern Urban-Legend Spirits — 100 Original Procedural Ghosts (v6.7.0)
// 100 mathematically unique F~C stage (Lv.8~38) Korean minor ghosts & urban-legend spirits across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Korean ghost names (0% overlap with Korean Yokai Lower 100)
const KG_PREFIXES = [
  ['복도', 'Bokdo'], ['거울', 'Geoul'], ['지하', 'Jiha'], ['막차', 'Makcha'], ['폐교', 'Pyegyo'],
  ['계단', 'Gyedan'], ['옥상', 'Oksang'], ['병실', 'Byeongsil'], ['터널', 'Teoneol'], ['상가', 'Sangga'],
  ['자정', 'Jajeong'], ['안개', 'Angae'], ['새벽', 'Saebyeok'], ['창가', 'Changga'], ['칠판', 'Chilpan'],
  ['승강', 'Seunggang'], ['화장', 'Hwajang'], ['골목', 'Golmok'], ['빈집', 'Binjip'], ['공동', 'Gongdong']
];
const KG_SUFFIXES = [
  ['원령', 'Wollyeong'], ['괴귀', 'Goegwi'], ['악령', 'Akryeong'], ['망령', 'Mangnyeong'], ['유령', 'Yuryeong']
];

const KG_BIOMES = [
  {
    subLabel: '🏫 심야 학교·화장실·음악실 하급 괴담귀',
    count: 25,
    minStage: 8,
    maxStage: 20,
    places: ['불 꺼진 학교 3층 복도', '심야 음악실 피아노 앞', '화장실 마지막 칸', '폐교 과학실 해부 모형 옆', '늦은 밤 교실 칠판 앞'],
    objects: ['저절로 울리는 피아노 건반 손', '칠판에 분필 글씨를 쓰는 창백한 팔', '화장실 문틈으로 엿보는 눈동자', '교복 입은 투명한 뒷모습', '사물함 안에서 똑똑 두드리는 그림자'],
    skills: ['심야 분필 긁는 공포 음파', '화장실 문 잠금 가두기', '교실 등불 깜빡임 환각', '발소리 따라오기 심리 압박', '거울 속 순간 포착 기습'],
    weaks: ['새벽 아침 종소리나 환한 형광등 불빛 아래서 즉시 흩어짐', '두려워하지 않고 큰소리로 이름을 부르며 밖으로 나오면 약화', '붉은 팥 주머니나 작은 퇴마 부적에 금세 물러남']
  },
  {
    subLabel: '🏢 아파트 엘리베이터·주차장·복도 하급 도시귀',
    count: 25,
    minStage: 14,
    maxStage: 27,
    places: ['자정 아파트 엘리베이터', '어두운 지하 3층 주차장', '복도식 아파트 끝 비상계단', '비어 있는 윗집 현관 앞', '깜빡이는 센서등 복도'],
    objects: ['센서등만 켜지면 사라지는 검은 실루엣', '엘리베이터 거울 속 웃는 뒷모습', '지하주차장 기둥 뒤 엿보는 얼굴', '현관 도어락을 누르는 창백한 손가락', '새벽에 구슬을 굴리는 투명한 아이'],
    skills: ['센서등 암전 순간이동', '도어락 오작동 공포 유발', '엘리베이터 4층 강제 정지', '천장 층간소음 정신 교란', '주차장 메아리 방향 착각'],
    weaks: ['현관문 안쪽에 굵은 소금을 뿌려두면 문턱을 넘지 못함', '밝은 휴대전화 손전등과 통화 목소리에 기운이 크게 꺾임', '뒤돌아보지 않고 밝은 로비로 빠져나가면 추격을 멈춤']
  },
  {
    subLabel: '🚇 심야 지하철·폐역·터널 하급 원혼',
    count: 25,
    minStage: 16,
    maxStage: 29,
    places: ['심야 지하철 막차 마지막 칸', '안개 낀 국도 옛 터널', '폐쇄된 간이역 승강장', '밤늦은 지하보도 끝', '비 오는 날 버스 정류장'],
    objects: ['창문에만 비치는 낯선 승객', '터널 벽면에 붙어 달리는 검은 그림자', '막차 끝자리에 고개 숙인 흰 코트', '폐역 벤치에 우산 없이 앉은 원혼', '차창을 두드리는 젖은 손자국'],
    skills: ['터널 시야 차단 환각', '유리창 반사상 눈맞춤 최면', '안내방송 왜곡 공포 전파', '선로 발목 한기 속박', '막차 루프 방향 상실'],
    weaks: ['창문 반사상과 절대 눈을 마주치지 않고 밝은 역에서 내리면 해제', '차량 경적이나 큰 쇠붙이 소리에 순간적으로 흩어짐', '맑은 물과 소금, 부적을 지니면 열차 칸 안으로 접근 불가']
  },
  {
    subLabel: '🪦 옛 상가·폐가·공동묘지·무속 하급 잡귀',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['비 오는 날 폐병원 2층 복도', '인적 끊긴 옛 공동묘지 진입로', '불 꺼진 재개발 빈집 골목', '상가 건물 닫힌 지하실', '무속 신당 뒤편 어두운 숲'],
    objects: ['상복 자락을 끄는 회색 그림자', '폐가 장판 밑에서 기어 나오는 한기', '공동묘지 비석 뒤 웅크린 원귀', '가위눌림을 부르는 천장 그림자', '젖은 머리카락을 늘어뜨린 우물가 잡귀'],
    skills: ['상문 한기 오한 전파', '심야 가위눌림 신체 마비', '폐가 문 닫힘 공간 봉쇄', '귓가 속삭임 정신 침식', '원혼 그림자 발목 붙잡기'],
    weaks: ['복숭아나무 가지나 경면주사 부적 앞에서 즉시 퇴산', '바가지에 밥과 소금·팥을 담아 던지는 객귀 물리기에 무력화', '동이 트고 아침 햇살이 비추면 흔적 없이 사라짐']
  }
];

const KG_CLANS = [
  '왕신 당산 원령 무리',
  '곤지암·폐가 원념 집단',
  '심야 학교괴담 잡귀 패거리',
  '지하철·도로 떠돌이 객귀',
  '조선 팔도 무연고 하급 원혼'
];

const KG_PERSONALITIES = [
  '억울한 사연을 누군가 들어주길 바라며 밤마다 똑같은 장면을 되풀이하는 외로운 영혼',
  '산 자가 깜짝 놀라 얼어붙는 순간의 공포를 양식으로 삼는 음습한 괴담 귀신',
  '생전의 작은 미련 때문에 특정 장소(교실·엘리베이터·정류장)를 떠나지 못하는 집착형 원혼',
  '강한 퇴마사나 담력 큰 사람 앞에서는 금세 그림자 속으로 숨어버리는 소심한 잡귀',
  '혼자서는 약하지만 어둠과 침묵 속에서는 집요하게 발소리를 따라오는 끈질긴 성격',
  '원한을 풀어주거나 예의를 갖추면 의외로 위험을 경고해 주는 양면적 원혼'
];

const KG_SPEECH_STYLES = [
  '“저기… 지금 몇 시예요…?” 어둠 속에서 차갑게 묻는 나지막한 속삭임',
  '“뒤돌아보지 마… 나랑 눈 마주치면 안 돼…” 귓가를 스치는 서늘한 목소리',
  '“똑, 똑, 똑… 문 좀 열어줘…” 문 너머에서 반복되는 음산한 노크와 신음',
  '“왜 나만 두고 갔어…” 비 오는 밤 흐느끼듯 울리는 구슬픈 원망체',
  '“히히… 거울 속에 내가 보이지?” 장난기 섞인 섬뜩한 도시괴담 어투'
];

let _cachedKoreanGhostLower100 = null;

export function getKoreanGhostLower100() {
  if (_cachedKoreanGhostLower100) return _cachedKoreanGhostLower100;
  const list = [];
  let cursor = 0;

  for (const biome of KG_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = KG_PREFIXES[i % 20];
      const s = KG_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 61, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = KG_CLANS[(h >>> 18) % KG_CLANS.length];
      const pers = KG_PERSONALITIES[(h >>> 21) % KG_PERSONALITIES.length];
      const speech = KG_SPEECH_STYLES[(h >>> 24) % KG_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `KGL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `korean_ghost_lower_${i + 1}`,
        region: 'korean_ghost_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'korean_ghost_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 한국 하급 원귀·괴담 귀신. 서늘한 한기와 원념을 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedKoreanGhostLower100 = list;
  return _cachedKoreanGhostLower100;
}
