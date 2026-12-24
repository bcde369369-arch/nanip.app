// NANIP Japanese Lower-Tier Ghosts & Urban-Legend Spirits — 100 Original Procedural Ghosts (v6.9.0)
// 100 mathematically unique F~C stage (Lv.8~38) Japanese minor ghosts & urban-legend spirits across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Japanese ghost names (0% overlap with yokaiLower100.js)
const JG_PREFIXES = [
  ['유메', 'Yume'], ['카게', 'Kage'], ['마도', 'Mado'], ['에키', 'Eki'], ['이도', 'Ido'],
  ['하시', 'Hashi'], ['테라', 'Tera'], ['야미', 'Yami'], ['코에', 'Koe'], ['히토', 'Hito'],
  ['카미', 'Kami'], ['키리', 'Kiri'], ['츠키', 'Tsuki'], ['아메', 'Ame'], ['후유', 'Fuyu'],
  ['카제', 'Kaze'], ['오토', 'Oto'], ['로지', 'Roji'], ['무라', 'Mura'], ['미치', 'Michi']
];
const JG_SUFFIXES = [
  ['유레이', 'yurei'], ['온료', 'onryo'], ['레콘', 'reikon'], ['시료', 'shiryo'], ['카이이', 'kaii']
];

const JG_BIOMES = [
  {
    subLabel: '🏮 에도 폐가·옛 우물·신사 하급 유령',
    count: 25,
    minStage: 8,
    maxStage: 20,
    places: ['이끼 낀 에도 옛 우물', '비 오는 날 폐사찰 본당', '낡은 다다미방 안쪽', '붉은 토리이 무너진 신사', '안개 낀 옛 성곽 해자'],
    objects: ['젖은 기모노 자락의 창백한 유령', '우물 속 접시 조각 그림자', '종이 등불에 어른거리는 슬픈 얼굴', '다다미 밑에서 들리는 한숨 영체', '오래된 거울에 비친 에도 여인'],
    skills: ['옛 우물 한기 방출', '종이 등불 꺼뜨리기', '구슬픈 통곡 정신 교란', '다다미 발목 한기 속박', '오래된 거울 시선 고정'],
    weaks: ['소금 한 줌을 뿌리고 정중히 합장해 진혼하면 조용히 물러남', '신토 오후다(부적)와 밝은 아침 햇살 앞에서 즉시 소멸', '원한을 비웃지 않고 사연을 들어주면 온순해짐']
  },
  {
    subLabel: '🏫 일본 학교·화장실·과학실 하급 괴담귀',
    count: 25,
    minStage: 14,
    maxStage: 27,
    places: ['방과 후 3층 낡은 화장실', '해 질 녘 음악실 피아노 앞', '인적 끊긴 과학실 표본실', '비 오는 날 학교 수영장', '자정의 교실 사물함 복도'],
    objects: ['화장실 세 번째 칸 노크 그림자', '스스로 움직이는 석고상 눈동자', '칠판 지우개 먼지 속 작은 손', '교복 치마 자락의 투명한 소녀', '계단 13번째 칸의 붉은 발자국'],
    skills: ['세 번 노크 공포 유발', '학교 방송 스피커 괴음', '계단 단수 왜곡 루프', '거울 속 뒷모습 지연 반응', '수영장 발목 물귀신 잡기'],
    weaks: ['학교 수위 아저씨의 손전등이나 밝은 복도 조명에 약해짐', '괴담의 규칙을 침착하게 거절하면 힘을 쓰지 못함', '만점 시험지나 정화 소금을 지니면 접근 불가']
  },
  {
    subLabel: '🚃 일본 심야 전철·무인역·터널 하급 원령',
    count: 25,
    minStage: 16,
    maxStage: 29,
    places: ['막차 끊긴 지방 무인역', '안개 낀 구형 산악 터널', '철길 건널목 경보기 아래', '심야 전철 마지막 칸 창가', '비 오는 날 고속도로 휴게소'],
    objects: ['건널목 너머 서 있는 투명한 통근객', '터널 천장에 매달린 검은 그림자', '전철 유리창에 비치는 낯선 얼굴', '무인역 벤치에 놓인 낡은 가방 영체', '철로 위를 긁는 쇳소리 원혼'],
    skills: ['건널목 경보기 최면', '터널 시야 암전 기습', '이계 정거장 방향 혼란', '차창 두드림 공포 돌진', '안내방송 왜곡 공포 전파'],
    weaks: ['터널과 건널목에서 절대 뒤돌아보지 않고 통과하면 안전', '전철 경적과 밝은 역 조명 아래서는 형체가 흐려짐', '소금과 신사 부적(오마모리)을 지니면 칸 안으로 못 들어옴']
  },
  {
    subLabel: '📱 강령술·틈새·인터넷 괴담 하급 괴이',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['장롱과 벽 사이 어두운 틈새', '자정의 공중전화 부스', '불 꺼진 원룸 컴퓨터 화면 앞', '심야 욕실 거울과 배수구', '안개 낀 시골 논밭 외길'],
    objects: ['문틈 사이로 엿보는 창백한 눈동자', '전화기 수화기 속 낮은 속삭임', '버려진 인형에 깃든 작은 잡령', '모니터 팝업에서 새어 나오는 검은 연기', '종이 위 10엔 동전을 움직이는 손'],
    skills: ['틈새 시선 압박 마비', '수화기 위치 추적 공포', '강령술 퇴장 방해 빙의', '디지털 화면 왜곡 환각', '인식 혼란 어지럼증 유발'],
    weaks: ['틈새를 종이로 막고 전원을 차단하면 연결이 즉시 끊어짐', '소금물을 뿌리고 강령 종료 선언을 하면 본래 세계로 퇴산', '정체를 호기심으로 파고들지 않고 무시하면 힘을 잃음']
  }
];

const JG_CLANS = [
  '오이와·에도 괴담 원념 무리',
  '학교 7대 불가사의 하급 괴이',
  '키사라기 이계 노선 떠돌이 영',
  '코쿠리상·강령술 미귀환 잡령',
  '일본 지방 무연고 하급 유령'
];

const JG_PERSONALITIES = [
  '규칙과 질문을 지켜주면 물러나지만 어기면 집요하게 쫓아오는 규칙형 영혼',
  '생전의 작은 억울함 때문에 같은 장소에서 같은 행동을 되풀이하는 지박 기질',
  '인간의 호기심과 소문을 먹고 자라며 관심을 받을수록 강해지는 괴담형 영체',
  '강한 신사 부적이나 담력 큰 사람 앞에서는 금세 틈새로 숨는 소심한 유령',
  '어둠과 정적을 틈타 귓가에 속삭이며 공포를 끌어올리는 음습한 성향',
  '진심으로 위로하고 예를 갖추면 의외로 조용히 성불하는 애처로운 원혼'
];

const JG_SPEECH_STYLES = [
  '“저기… 나 보여…? 눈 마주쳤지…” 틈새 너머에서 들리는 서늘한 속삭임',
  '“한 장… 두 장… 왜 하나가 모자라지…” 끝없이 되뇌는 구슬픈 혼잣말',
  '“네… 여기 있어요… 같이 놀래요?” 문 너머에서 울리는 섬뜩한 소녀 어조',
  '“다음 역은… 돌아갈 수 없는 역입니다…” 잡음 섞인 기괴한 안내방송체',
  '“여보세요? 나야… 지금 네 문 앞이야…” 수화기 너머 차분한 전화 괴담체'
];

let _cachedJapaneseGhostLower100 = null;

export function getJapaneseGhostLower100() {
  if (_cachedJapaneseGhostLower100) return _cachedJapaneseGhostLower100;
  const list = [];
  let cursor = 0;

  for (const biome of JG_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = JG_PREFIXES[i % 20];
      const s = JG_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 89, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = JG_CLANS[(h >>> 18) % JG_CLANS.length];
      const pers = JG_PERSONALITIES[(h >>> 21) % JG_PERSONALITIES.length];
      const speech = JG_SPEECH_STYLES[(h >>> 24) % JG_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `JGL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `japanese_ghost_lower_${i + 1}`,
        region: 'japanese_ghost_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'japanese_ghost_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 일본 하급 유령·괴담귀. 서늘한 원념과 기괴한 분위기를 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedJapaneseGhostLower100 = list;
  return _cachedJapaneseGhostLower100;
}
