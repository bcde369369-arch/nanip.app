// NANIP Chinese Lower-Tier Ghosts, Underworld Imps & Ghost-Festival Spirits — 100 Original Procedural Ghosts (v7.0.0)
// 100 mathematically unique F~C stage (Lv.8~38) Chinese minor ghosts & Sinosphere urban-legend spirits across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Chinese ghost names (0% overlap with chineseYokaiLower100.js)
const CG_PREFIXES = [
  ['황천', 'Huangquan'], ['음부', 'Yinfu'], ['홍등', 'Hongdeng'], ['객잔', 'Kezhan'], ['흉가', 'Xiongjia'],
  ['중원', 'Zhongyuan'], ['내하', 'Naihe'], ['폐원', 'Feiyuan'], ['고성', 'Gucheng'], ['야로', 'Yelu'],
  ['백지', 'Baizhi'], ['옥패', 'Yupei'], ['청의', 'Qingyi'], ['홍의', 'Hongyi'], ['관짝', 'Guancai'],
  ['향로', 'Xianglu'], ['형장', 'Xingchang'], ['강변', 'Jiangbian'], ['안개', 'Wuyin'], ['심야', 'Shenye']
];
const CG_SUFFIXES = [
  ['고혼', 'Guhun'], ['음귀', 'Yingui'], ['원귀', 'Yuangui'], ['사령', 'Siling'], ['야귀', 'Yegui']
];

const CG_BIOMES = [
  {
    subLabel: '🏮 명부 황천길·내하교·귀문관 하급 사신귀',
    count: 25,
    minStage: 8,
    maxStage: 20,
    places: ['안개 자욱한 황천길 입구', '내하교 돌다리 난간 아래', '귀문관 철문 틈새', '맹파 정자 옆 대기열', '명부 생사부 서고 복도'],
    objects: ['혼백 등불을 든 꼬마 사신', '쇠사슬을 끄는 명부 말단 졸개', '종이돈을 줍는 굶주린 고혼', '망각의 강물 속 창백한 손', '생사부 찢어진 쪽지 영체'],
    skills: ['구혼 쇠사슬 발목 걸기', '황천 안개 시야 가리기', '혼백 등불 유인', '명부 한기 오한 전파', '종이돈 미끼 현혹'],
    weaks: ['종이돈(지전)을 태워 길을 빌리면 순순히 지나가게 해줌', '종규의 초상화나 도교 황색 부적 앞에서 즉시 물러남', '아침 닭 울음소리와 강한 양기에 기운이 흩어짐']
  },
  {
    subLabel: '🏚️ 옛 객잔·사합원·흉가 하급 원귀',
    count: 25,
    minStage: 14,
    maxStage: 27,
    places: ['비 오는 날 폐허가 된 객잔', '오래된 베이징 낡은 사합원', '붉은 등불 꺼진 옛 극장 무대', '먼지 쌓인 골동품 창고', '버려진 옛 감옥 형장 터'],
    objects: ['붉은 치파오 자락의 창백한 그림자', '옥비녀에 깃든 흐느끼는 영체', '객잔 2층 난간에서 내려다보는 얼굴', '경극 가면을 쓴 무대 원혼', '술항아리 옆에 웅크린 주귀'],
    skills: ['객잔 문 잠금 공간 봉쇄', '경극 노랫소리 최면', '귀타장(길막귀) 복도 루프', '거울 속 옛 주인 시선 압박', '흉가 온도 급강하 마비'],
    weaks: ['복숭아나무 목검과 붉은 팥·소금 결계 앞에서 급격히 약화', '도사의 진언과 향불을 피우면 원한이 가라앉아 물러남', '낮의 햇빛이 창문으로 들어오면 그림자 속으로 숨음']
  },
  {
    subLabel: '🕯️ 중원절(귀신절) 밤거리·강변 하급 고혼',
    count: 25,
    minStage: 16,
    maxStage: 29,
    places: ['중원절 밤 붉은 등불 골목', '안개 낀 양쯔강 옛 나루터', '연등 떠내려가는 밤강가', '종이돈 재가 날리는 삼거리', '인적 끊긴 대나무 숲길'],
    objects: ['물가에서 손짓하는 젖은 수귀', '종이 가마를 멘 작은 종이인형 귀신', '강물 위 떠도는 푸른 인불 고혼', '어깨 뒤에서 이름을 부르는 그림자', '진흙 발자국을 남기는 어귀'],
    skills: ['어깨 양화(불꽃) 끄기 기습', '강변 구조 요청 목소리 유인', '종이 가마 행렬 환각', '진흙 발목 속박', '밤거리 길 잃게 하기'],
    weaks: ['누군가 어깨를 두드려도 고개만 돌리지 않고 몸 전체를 돌리면 방어', '길가 제사 음식과 종이돈을 밟지 않고 예를 갖추면 해치지 않음', '폭죽 소리와 붉은 천·강한 불빛에 즉시 흩어짐']
  },
  {
    subLabel: '🚌 중화권 심야 버스·터널·산악 괴담 하급 귀신',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['한겨울 베이징 심야 막차 종점', '안개 낀 대만 깊은 산악 등산로', '홍콩 외곽 폐철로 터널', '불 꺼진 낡은 아파트 엘리베이터', '자정의 옛 양옥 지하실'],
    objects: ['발 없이 떠서 타는 청나라 관복 그림자', '붉은 우비를 입은 작은 산악 괴이', '철로 위 기차놀이 투명한 아이', '안개 속 흙을 밥으로 속이는 산귀', '지하실 거울 너머 웃는 원령'],
    skills: ['심야 막차 이계 노선 이탈', '산악 이름 호명 정신 혼란', '미각 환각 흙 먹이기', '터널 안개 시야 완전 차단', '지하실 한기 공포 마비'],
    weaks: ['등 뒤에서 이름을 불러도 절대 뒤돌아보지 않으면 홀리지 않음', '징·폭죽·차량 경적 같은 큰 소음에 환술이 즉시 깨짐', '밝은 시내와 사당의 정화 향불 아래에서는 접근 불가']
  }
];

const CG_CLANS = [
  '명부 흑백무상 직속 말단',
  '홍의여귀 원념 추종 무리',
  '음병차도 낙오 유령 졸개',
  '중원절 귀문관 탈주 고혼',
  '중화권 야담·괴담 야생 잡귀'
];

const CG_PERSONALITIES = [
  '제사상과 종이돈을 그리워하며 밤거리에서 애처롭게 손을 내미는 외로운 고혼',
  '명부 법도와 금기를 내세워 산 자를 겁주려 하지만 정통 도사 앞엔 약한 겁쟁이',
  '밤길 나그네를 귀타장으로 빙빙 돌리며 당황하는 모습을 즐기는 짓궂은 잡귀',
  '생전의 억울함과 미련 때문에 옛 객잔이나 막차 정류장을 떠나지 못하는 집착형',
  '붉은 옷과 향불 냄새에 민감하게 반응하며 욕심 많은 자를 노리는 음습한 원귀',
  '예의를 지키고 종이돈 한 묶음만 태워주면 의외로 밤길을 지켜주는 양면적 고혼'
];

const CG_SPEECH_STYLES = [
  '“종이돈 한 장만 태워주고 가시오…” 밤바람 속에 흐느끼는 구슬픈 고혼체',
  '“어이, 아까 그 자리로 또 돌아왔군! 히히!” 귀타장 속 능청스러운 비웃음',
  '“다음 정류장은… 황천길입니다…” 심야 막차에서 울리는 서늘한 안내체',
  '“낭군님… 길가의 붉은 봉투를 주우셨군요…” 섬뜩하게 나긋한 명혼 어투',
  '“명부의 명이다! 수명이 다한 자는 따라오라!” 허세 가득한 소귀 호령체'
];

let _cachedChineseGhostLower100 = null;

export function getChineseGhostLower100() {
  if (_cachedChineseGhostLower100) return _cachedChineseGhostLower100;
  const list = [];
  let cursor = 0;

  for (const biome of CG_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = CG_PREFIXES[i % 20];
      const s = CG_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 101, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = CG_CLANS[(h >>> 18) % CG_CLANS.length];
      const pers = CG_PERSONALITIES[(h >>> 21) % CG_PERSONALITIES.length];
      const speech = CG_SPEECH_STYLES[(h >>> 24) % CG_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `CGL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `chinese_ghost_lower_${i + 1}`,
        region: 'chinese_ghost_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'chinese_ghost_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 중국 하급 원귀·고혼. 음산한 음기와 옛 전승의 한기를 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedChineseGhostLower100 = list;
  return _cachedChineseGhostLower100;
}
