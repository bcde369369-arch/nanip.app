// NANIP Chinese Lower-Tier Yokai, Jiangshi & Demon Foot-Soldiers — 100 Original Procedural Yokai (v6.6.0)
// 100 mathematically unique F~C stage (Lv.6~38) Chinese folklore yokai, minor jiangshi & Shan Hai Jing imps across 4 biomes (25 each).

// 20 prefixes x 5 suffixes = 100 guaranteed unique Chinese-folklore style yokai names
const CN_PREFIXES = [
  ['청동', 'Qingdong'], ['백골', 'Baigu'], ['흑풍', 'Heifeng'], ['황사', 'Huangsha'], ['자금', 'Zijin'],
  ['벽옥', 'Biyu'], ['적염', 'Chiyan'], ['음산', 'Yinshan'], ['고분', 'Gufen'], ['죽림', 'Zhulin'],
  ['연못', 'Lianchi'], ['안개', 'Wuyun'], ['주막', 'Kezhan'], ['도사', 'Daoshi'], ['천년', 'Qiannian'],
  ['강호', 'Jianghu'], ['화염', 'Huoyan'], ['냉월', 'Lengyue'], ['금빛', 'Jinguang'], ['철갑', 'Tiejia']
];
const CN_SUFFIXES = [
  ['요졸', 'Yaozu'], ['강시', 'Jiangshi'], ['호리', 'Huli'], ['소요', 'Xiaoyao'], ['목귀', 'Mugui']
];

const CN_BIOMES = [
  {
    subLabel: '⚰️ 중원 고분·의장(義莊) 하급 강시·백골졸',
    count: 25,
    minStage: 8,
    maxStage: 20,
    places: ['달빛 스미는 옛 의장(시체 보관소)', '이끼 낀 중원 고분 입구', '폐사찰 지하 납골당', '안개 낀 공동묘지 돌비석', '버려진 관짝 창고'],
    objects: ['부적이 반쯤 떨어진 하급 강시', '녹슨 청동창을 든 백골 병졸', '붉은 수의를 입은 도약 시체', '관 뚜껑을 두드리는 창백한 손', '시독을 머금은 회색 좀비견'],
    skills: ['양팔 도약 강시 돌진', '시독 손톱 할퀴기', '관짝 뚜껑 방패 막기', '음기 한기 숨결 뿜기', '심야 시체 떼 포위'],
    weaks: ['숨을 참고 움직이지 않으면 산 자의 기운을 못 느껴 지나침', '이마에 모산파 황색 부적을 붙이거나 찹쌀·먹줄을 튕기면 정지', '복숭아나무 목검과 닭 울음소리(아침 햇살)에 즉시 무력화']
  },
  {
    subLabel: '🏔️ 서유기 마왕군·요산(妖山) 하급 요졸',
    count: 25,
    minStage: 16,
    maxStage: 29,
    places: ['평정산 순찰 바위길', '화염산 외곽 동굴 초소', '사타령 요괴 군영 입구', '반사동 거미줄 협곡', '흑풍산 안개 망루'],
    objects: ['북을 치며 순찰하는 멧돼지 요졸', '창을 든 늑대 머리 소대장', '깃발을 흔드는 원숭이 척후병', '쇠몽둥이를 멘 들소 말단병', '작은 호리병을 찬 여우 심부름꾼'],
    skills: ['순찰 징 울리기 증원 요청', '산적 떼 창검 협공', '작은 요풍 모래 뿌리기', '바위 굴리기 매복 함정', '허술한 둔갑술 기습'],
    weaks: ['상급 대왕의 이름을 대며 호통치면 겁을 먹고 길을 열어줌', '술항아리나 구운 고기를 던져주면 순찰을 잊고 달려듦', '화안금정이나 작은 거울로 비추면 서툰 변장이 바로 들통남']
  },
  {
    subLabel: '🎋 강남 죽림·폐주막·연못 하급 화형 정령',
    count: 25,
    minStage: 12,
    maxStage: 26,
    places: ['안개 낀 강남 대나무숲', '인적 끊긴 비 오는 날 폐주막', '연꽃 시든 고택 연못가', '버드나무 늘어진 석교 아래', '오래된 서생의 빈 서재'],
    objects: ['50년 묵은 꼬마 여우 정령', '붓과 벼루에 깃든 먹물 소요', '비단 등불을 든 어린 혼령', '연잎 우산을 쓴 개구리 요괴', '오래된 비파 줄의 음률 정령'],
    skills: ['서툰 미녀·서생 둔갑술', '먹물 안개 시야 가리기', '대숲 메아리 길 잃게 하기', '주막 술잔 최면 환각', '연못 물보라 발목 잡기'],
    weaks: ['꼬리나 그림자가 본체 모양으로 비쳐 쉽게 정체가 드러남', '사냥개 짖는 소리나 도교 퇴마 향불 앞에서 즉시 본체로 도주', '예의를 갖춰 시를 읊어주면 감동해 오히려 길을 안내해 줌']
  },
  {
    subLabel: '📜 산해경 변방 협곡·황사 하급 이수·독충',
    count: 25,
    minStage: 22,
    maxStage: 38,
    places: ['황사 몰아치는 서역 협곡', '산해경 기록 속 붉은 바위산', '독안개 피어오르는 남방 늪지', '곤륜산 외곽 절벽 동굴', '고대 제단이 무너진 폐허'],
    objects: ['날개 달린 새끼 독사 이수', '얼굴이 두 개인 작은 산양 요수', '불씨를 뱉는 꼬마 까마귀 괴조', '바위 껍질을 두른 독전갈 요충', '비늘 돋은 새끼 교룡 변종'],
    skills: ['변방 독침 연사', '황사 회오리 시야 봉쇄', '작은 화구 토해내기', '절벽 음파 괴성 교란', '독늪 진흙 속박'],
    weaks: ['웅황 가루와 강한 유황 불길 앞에서 독기가 즉시 중화됨', '백택도(요괴 도감)의 이름을 정확히 불러 파훼하면 요력이 반감', '대나무 터지는 폭죽 소리와 붉은 천에 본능적으로 위축됨']
  }
];

const CN_CLANS = [
  '우마왕 평천군단 말단',
  '평정산 금각·은각파 순찰졸',
  '난약사 수목요괴 수하',
  '모산파 탈주 고분 강시단',
  '산해경 변방 야생 이수 무리'
];

const CN_PERSONALITIES = [
  '대왕의 위세만 믿고 허세를 부리지만 강자 앞에선 즉시 무릎 꿇는 잔꾀꾼',
  '삼장법사 고기 한 점이면 신선이 된다는 소문을 철석같이 믿는 단순한 야심가',
  '인간 서생이나 도사의 풍류를 동경해 어설프게 흉내 내는 호기심쟁이',
  '오래된 고분과 폐주막을 지키며 지나가는 나그네를 놀래키는 외로운 영혼',
  '술과 고기 뇌물 한 번에 동굴 비밀 통로까지 술술 불어버리는 허술한 말단',
  '수행을 막 시작한 50~100년 차 초보 요괴라 변신술이 자주 풀리는 덜렁이'
];

const CN_SPEECH_STYLES = [
  '“대왕께서 순찰하라셨다! 거기 누구냐!” 징을 울리며 외치는 허세 요졸체',
  '“크르르… 산 자의 숨결이 느껴진다…” 뻣뻣하게 팔을 뻗는 강시 신음',
  '“공자님, 비도 오는데 소녀의 주막에서 차 한 잔…” 어설픈 꼬리 감춤 존댓말',
  '“히히, 이 산을 지나려면 통행료로 술 한 병 내놓아라!” 능글맞은 산적 요괴 반말',
  '“쉭쉭… 백택도에도 없는 내 이름을 알 리 없지!” 쇳소리 섞인 변방 요수 어투'
];

let _cachedChineseYokaiLower100 = null;

export function getChineseYokaiLower100() {
  if (_cachedChineseYokaiLower100) return _cachedChineseYokaiLower100;
  const list = [];
  let cursor = 0;

  for (const biome of CN_BIOMES) {
    for (let k = 0; k < biome.count; k++) {
      const i = cursor++;
      const p = CN_PREFIXES[i % 20];
      const s = CN_SUFFIXES[Math.floor(i / 20) % 5];
      const koName = `${p[0]}${s[0]}`;
      const enName = `${p[1]}-${s[1]}`;

      const h = (Math.imul(i + 47, 2654435761) >>> 0);
      const place = biome.places[(h >>> 2) % biome.places.length];
      const obj = biome.objects[(h >>> 6) % biome.objects.length];
      const skill = biome.skills[(h >>> 10) % biome.skills.length];
      const weak = biome.weaks[(h >>> 14) % biome.weaks.length];
      const clan = CN_CLANS[(h >>> 18) % CN_CLANS.length];
      const pers = CN_PERSONALITIES[(h >>> 21) % CN_PERSONALITIES.length];
      const speech = CN_SPEECH_STYLES[(h >>> 24) % CN_SPEECH_STYLES.length];
      const span = biome.maxStage - biome.minStage + 1;
      const powerStage = biome.minStage + ((h >>> 27) % span);
      const code = `CL${String(i + 1).padStart(3, '0')}`;

      list.push({
        id: `chinese_yokai_lower_${i + 1}`,
        region: 'chinese_yokai_lower',
        code,
        name: koName,
        enName,
        origin: `${place} · ${clan}`,
        category: 'chinese_yokai_lower',
        role: biome.subLabel,
        powerStage,
        signatureSkill: skill,
        appearance: `${place}에 출몰하는 ${obj} 형상의 중국 하급 요괴·강시. 작지만 기묘한 요기와 도술 흔적을 풍긴다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `퇴치·금기: ${weak}. (${clan})`,
        ability: `${skill} · ${place} 출몰`
      });
    }
  }

  _cachedChineseYokaiLower100 = list;
  return _cachedChineseYokaiLower100;
}
