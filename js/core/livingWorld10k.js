// Living World 10K Cognitive NPC Engine (v4.5.0)
import { inferRoleStats100 } from './powerScale.js?v=4.9.0';
// 10,000 Independent Autonomous NPCs with:
// - GOAP (Goal-Oriented Action Planning: Revenge, Trade Empire, Martial Ascension, Survival)
// - Relationship & Butterfly Vendetta Graph (Allies avenge slain comrades by hunting killers)
// - Geographic Rumor Propagation Network (Information Asymmetry across regions)
// - Real-Time Emotion Matrix (평온, 야망, 경계, 분노, 공포)
// Pure TypedArray-backed simulation — ~3-7ms per 10,000-NPC tick, ZERO AI cost.

export const POPULATION_10K = 10000;

// 80 Multi-Genre + Dark/Supernatural + Cosmic Horror Entities & Professions (v3.4.0)
export const NPC_ROLES_10K = [
  // 기본 12종 (호환 유지)
  '무사', '상인', '약초상', '마법사', '기사', '정보상',
  '대장장이', '용병', '학자', '성직자', '모험가', '시민',
  // 무협 확장 (12종)
  '검객', '암살자', '의원', '표사', '객잔 주모', '점소이',
  '문파 장로', '도사', '거지 방주', '독사', '화타 제자', '무림 낭인',
  // 판타지 확장 (12종)
  '연금술사', '음유시인', '궁수', '네크로맨서', '이단심문관', '왕실 집사',
  '길드 접수원', '보석 세공사', '점성술사', '사냥꾼', '정령사', '마도 공학자',
  // 뒷골목 · 생활 (10종)
  '도박사', '밀수업자', '고물상', '사채업자', '유물 감정사',
  '요리사', '뱃사공', '현상금 사냥꾼', '거리의 악사', '암시장 경매사',
  // 현대 · SF 확장 (8종)
  '사이버 해커', '기계 정비공', '드론 파일럿', '암시장 브로커',
  '헌터 길드장', '정보 분석가', '용병 대장', '유적 탐사가',
  // 다크 악역 · 인외 · 초자연 (16종: indices 54..69)
  '마왕', '대악마', '원령(귀신)', '떠도는 유령', '심연의 괴물', '식인 마수',
  '저주받은 인형', '고대 사신', '흡혈귀 군주', '타락 천사',
  '냉혈 사이코패스', '연쇄 살인귀', '광신도 교주', '암흑가 보스', '무자비한 약탈자', '심문·고문관',
  // 코즈믹 호러 · 심연의 외신 (10종: indices 70..79)
  '고대 외신(Outer God)', '심연의 사도', '별의 촉수체', '인식재해(무형체)', '공허의 전령',
  '금서 해독가', '광기의 천문학자', '비유클리드 기하학자', '심해교단 사제', '꿈의 경계 감시자'
];

export const NPC_STATES_10K = [
  '이동 중', '거래·상업', '수련·연구', '전투·교전', '탐색·정보', '휴식', '사망'
];

export const NPC_TRAITS_10K = [
  '냉철', '야망', '의협', '탐욕', '신중', '호전', '자비', '교활'
];

export const NPC_GOALS_10K = [
  '거상 등극', '경지 돌파', '복수 추적', '세력 확장', '비밀 탐색', '생존·은신'
];

export const NPC_EMOTIONS_10K = [
  '평온', '야망', '경계', '분노', '공포'
];

// 6-Axis Combinatorial Personality & Voice Genome (v3.4.0)
// 28 x 24 x 22 x 10 x 10 = 1,478,400 unique combinations (50KB RAM for 10,000 NPCs)
export const NPC_PERSONALITIES_10K = [
  '냉철한', '다혈질', '교활한', '의리파', '염세적', '쾌활한', '편집증적', '허세꾼',
  '과묵한', '야심가', '낭만주의자', '속물적', '경건한', '냉소적', '호기심 많은', '겁쟁이',
  // 다크 · 인외 전용 성격 (8종: indices 16..23)
  '공감 결여(사이코패스)', '광기 어린', '오만한 절대자', '원한에 사무친',
  '기괴하고 섬뜩한', '포식자 본능', '냉혹한 가학성', '허무적 파괴자',
  // 코즈믹 호러 전용 성격 (4종: indices 24..27)
  '초월적 무관심(인간 불가해)', '금기 지식에 미친', '이성 붕괴 직전', '우주적 허무·숭배'
];

export const NPC_SPEECH_STYLES_10K = [
  { label: '단호한 반말', rule: '짧고 단호한 반말(~다, ~해라)로 결론부터 말함', end: '다.' },
  { label: '고풍 하오체', rule: '점잖은 하오체(~하오, ~그려)로 격식을 갖춤', end: '하오.' },
  { label: '비꼬는 존댓말', rule: '겉은 존댓말이지만 비아냥거리는 어조(~하시죠, ~신가요?)', end: '하시죠.' },
  { label: '거친 장터체', rule: '거칠고 직설적인 구어체(~야, ~임마, ~라고)', end: '임마!' },
  { label: '속삭이는 단답형', rule: '말수가 극도로 적고 말끝을 흐리는 단답형(...그래, ...글쎄)', end: '...' },
  { label: '장황한 학자체', rule: '논리적이고 설명조의 학자 말투(~라 볼 수 있소)', end: '라 볼 수 있소.' },
  { label: '유쾌한 감탄형', rule: '호탕하고 감탄사가 많은 말투(허허! ~라네)', end: '라네!' },
  { label: '경박한 말장난형', rule: '가볍고 농담 섞인 반말(~잖아?, ~거든?)', end: '잖아?' },
  { label: '무인·병사 보고체', rule: '군더더기 없는 딱딱한 보고체(~합니다! ~이상!)', end: '합니다!' },
  { label: '신비주의 비유형', rule: '은유와 비유를 섞는 몽환적 어조(~의 그림자가 드리웠군)', end: '군.' },
  { label: '소심한 더듬체', rule: '눈치를 보며 더듬거리는 소심한 말투(저, 저기... ~해요)', end: '해요...' },
  { label: '귀족 명령체', rule: '상대를 내려다보는 오만한 지시체(~하도록 해, ~거라)', end: '거라.' },
  // 다크 · 인외 전용 특수 말투 (8종: indices 12..19)
  { label: '무감정·소름 경어체', rule: '감정이 완전히 비어 있는 지나치게 정중한 경어체(사이코패스 톤)', end: '군요.' },
  { label: '압도적 고어·하대체', rule: '마왕·군주처럼 필멸자를 깔보는 위압적 고어체(~느냐, ~지어다)', end: '지어다.' },
  { label: '끊기는 원한·반복체', rule: '귀신·원령처럼 단어가 끊기고 원한을 되뇌는 기괴한 말투(...왜...)', end: '...왜...' },
  { label: '공허한 메아리체', rule: '유령·망령처럼 멀리서 울리는 듯 공허하고 서늘한 속삭임', end: '...이미 늦었어...' },
  { label: '짐승 포효·파편체', rule: '괴물·마수처럼 의성어와 짧은 단어 파편을 뱉는 포식자 말투', end: '...찢는다!' },
  { label: '히스테릭 조롱체', rule: '광기 어린 웃음과 함께 상대를 비웃으며 몰아붙이는 말투', end: '하하하!' },
  { label: '나른한 협박체', rule: '암흑가 보스처럼 힘 빼고 나른하게 목숨을 위협하는 구어체', end: '텐데.' },
  { label: '초월적 기괴체', rule: '고대 신·인외 존재처럼 인간을 찰나의 존재로 보는 초월적 어조', end: '되리라.' },
  // 코즈믹 호러 전용 말투 (4종: indices 20..23)
  { label: '외신·심연 신탁체', rule: '인간을 먼지처럼 내려다보며 우주적 배열과 심연을 선고하는 초월 어조', end: '뿐이로다.' },
  { label: '광기·금서 중얼거림체', rule: '비유클리드 각도·열린 눈·별빛을 횡설수설 되뇌며 이성이 무너지는 말투', end: '...보면 안 돼!' },
  { label: '인식재해·노이즈체', rule: '[인식]·기억 왜곡·문장 균열이 섞여 읽는 이의 이성을 갉아먹는 기괴한 어조', end: '...원래부터 없었다.' },
  { label: '심해교단 광신 숭배체', rule: '잠든 심연의 외신을 황홀하고 경건하게 찬미하는 광신적 기도 어조', end: '깨어나리니!' }
];

export const NPC_CATCHPHRASES_10K = [
  '흥,', '솔직히,', '어허,', '젠장,', '쉿,', '딱 잘라 말하지.',
  '글쎄...', '하긴,', '맙소사,', '내 말은,', '허허,', '잠깐,',
  '어라,', '크르르...', '하하하!', '추워...', '미천한 것,', '기억나니...?',
  '별들이 속삭이길,', '각도가 틀렸어...', '오오, 심연이여...', '[인식 경고]'
];

export const NPC_CORE_VALUES_10K = [
  '황금(돈)', '명예', '복수', '가족·혈연', '자유', '권력', '금지된 지식', '생존', '신앙', '비밀 사랑'
];

export const NPC_SECRETS_10K = [
  '몰락 가문의 마지막 후예', '이중 스파이', '거액의 빚을 숨김', '금지된 비급을 몰래 소지',
  '과거 동료를 배신한 전과', '원수의 가족을 몰래 보호 중', '불치의 내상을 감춤',
  '가짜 신분으로 위장 중', '암시장 밀거래 주모자', '고대 유물의 열쇠를 가짐'
];

const SURNAMES = [
  '강', '고', '곽', '구', '권', '김', '남', '노', '류', '문', '민', '박', '배', '백', '서',
  '석', '선', '설', '성', '손', '송', '신', '심', '안', '양', '엄', '연', '오', '우', '유',
  '윤', '이', '임', '장', '전', '정', '조', '주', '진', '차', '채', '천', '최', '하', '한', '허', '홍', '황'
];

const GIVEN_A = [
  '가', '건', '경', '규', '기', '다', '도', '동', '라', '린', '명', '무', '민', '백', '비',
  '사', '상', '서', '선', '설', '성', '세', '소', '수', '시', '아', '연', '영', '예', '오',
  '우', '운', '원', '유', '윤', '은', '이', '인', '재', '정', '지', '진', '찬', '청', '태', '하', '한', '현', '혜', '호', '화', '휘'
];

const GIVEN_B = [
  '검', '경', '곤', '광', '규', '기', '담', '도', '랑', '령', '룡', '림', '명', '무', '민',
  '빈', '산', '서', '석', '선', '성', '솔', '수', '아', '안', '암', '연', '영', '오', '우',
  '운', '원', '월', '유', '윤', '율', '은', '인', '일', '재', '정', '조', '준', '지', '진', '천', '철', '풍', '하', '혁', '현', '호', '화', '환', '훈'
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || 'nanip-10k');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getNpc10kName(seedVal) {
  const s = SURNAMES[seedVal % SURNAMES.length];
  const a = GIVEN_A[((seedVal >>> 6) + 7) % GIVEN_A.length];
  const b = GIVEN_B[((seedVal >>> 13) + 19) % GIVEN_B.length];
  return `${s}${a}${b}`;
}

export function createLivingWorld10k({
  worldId = 'default',
  regions = ['중앙 광장', '암시장', '외곽 숲', '고대 유적', '성채'],
  factions = ['자유 상단', '수호 기사단', '암영 길드', '무림 맹주부', '무소속'],
  population = POPULATION_10K
} = {}) {
  const count = Math.max(100, Math.min(POPULATION_10K, Number(population) || POPULATION_10K));
  const regionNames = regions.length ? regions.map(r => (typeof r === 'string' ? r : r.name || '지역')) : ['중앙 지역'];
  const factionNames = factions.length ? factions.map(f => (typeof f === 'string' ? f : f.name || '세력')) : ['무소속'];

  const rng = mulberry32(hashSeed(worldId));
  const regionIdx = new Uint8Array(count);
  const factionIdx = new Uint8Array(count);
  const roleIdx = new Uint8Array(count);
  const stateIdx = new Uint8Array(count);
  const hp = new Uint8Array(count);
  const gold = new Uint32Array(count);
  const power = new Uint16Array(count);
  const tier = new Uint8Array(count);
  const age = new Uint8Array(count);
  const traitIdx = new Uint8Array(count);
  const nameSeed = new Uint32Array(count);

  // Cognitive Intelligence Arrays (v2.3.0)
  const goalIdx = new Uint8Array(count);
  const emotionIdx = new Uint8Array(count);
  const rivalId = new Int32Array(count).fill(-1);
  const allyId = new Int32Array(count).fill(-1);
  const rumorId = new Int16Array(count).fill(-1);

  // 6-Axis Personality & Voice Genome Arrays (v3.1.0 — 50KB total)
  const personalityIdx = new Uint8Array(count);
  const speechIdx = new Uint8Array(count);
  const catchphraseIdx = new Uint8Array(count);
  const valueIdx = new Uint8Array(count);
  const secretIdx = new Uint8Array(count);

  const rLen = regionNames.length;
  const fLen = factionNames.length;
  const roleLen = NPC_ROLES_10K.length;
  const traitLen = NPC_TRAITS_10K.length;
  const persLen = NPC_PERSONALITIES_10K.length;
  const speechLen = NPC_SPEECH_STYLES_10K.length;
  const catchLen = NPC_CATCHPHRASES_10K.length;
  const valLen = NPC_CORE_VALUES_10K.length;
  const secLen = NPC_SECRETS_10K.length;

  for (let i = 0; i < count; i++) {
    regionIdx[i] = Math.floor(rng() * rLen);
    factionIdx[i] = Math.floor(rng() * fLen);
    const isDarkEntity = rng() < 0.08;
    const role = isDarkEntity
      ? 54 + Math.floor(rng() * (roleLen - 54))
      : Math.floor(rng() * 54);
    roleIdx[i] = role;
    stateIdx[i] = Math.floor(rng() * 6);
    hp[i] = 65 + Math.floor(rng() * 36);
    const isNotable = i < Math.min(200, Math.floor(count * 0.02));
    tier[i] = isNotable ? 2 : 3;
    gold[i] = isNotable ? 400 + Math.floor(rng() * 1600) : 15 + Math.floor(rng() * 280);
    power[i] = isNotable ? 45 + Math.floor(rng() * 55) : 10 + Math.floor(rng() * 40);
    age[i] = 17 + Math.floor(rng() * 48);
    traitIdx[i] = Math.floor(rng() * traitLen);
    nameSeed[i] = Math.floor(rng() * 0x7fffffff) ^ (i * 2654435761);

    // Role-aligned initial GOAP life goal
    if (role === 1 || role === 2 || role === 6) goalIdx[i] = 0; // 거상 등극
    else if (role === 0 || role === 3 || role === 4 || role === 7) goalIdx[i] = rng() < 0.7 ? 1 : 3; // 경지 돌파 / 세력 확장
    else if (role === 5 || role === 8 || role === 10) goalIdx[i] = 4; // 비밀 탐색
    else goalIdx[i] = rng() < 0.5 ? 5 : 0; // 생존·은신 / 거상

    emotionIdx[i] = isDarkEntity ? 3 : (traitIdx[i] === 1 || traitIdx[i] === 3 ? 1 : 0);
    personalityIdx[i] = isDarkEntity ? (16 + Math.floor(rng() * (persLen - 16))) : Math.floor(rng() * 16);
    speechIdx[i] = isDarkEntity ? (12 + Math.floor(rng() * (speechLen - 12))) : Math.floor(rng() * 12);
    catchphraseIdx[i] = isDarkEntity ? (12 + Math.floor(rng() * (catchLen - 12))) : Math.floor(rng() * 12);
    valueIdx[i] = Math.floor(rng() * valLen);
    secretIdx[i] = Math.floor(rng() * secLen);
  }

  // Pair up allies & seed a few initial rivalries among Notables so dynamic drama starts alive
  for (let i = 0; i < count - 1; i += 2) {
    if (rng() < 0.45) {
      allyId[i] = i + 1;
      allyId[i + 1] = i;
    }
  }
  const notableCap = Math.min(200, count);
  for (let i = 0; i < notableCap; i++) {
    if (rng() < 0.12) {
      const target = Math.floor(rng() * notableCap);
      if (target !== i && target !== allyId[i]) {
        rivalId[i] = target;
        goalIdx[i] = 2; // 복수 추적
        emotionIdx[i] = 3; // 분노
      }
    }
  }

  const initialRumors = [
    { id: 0, text: `${regionNames[0]} 지하에 고대 비급이 잠들어 있다는 소문`, originRegion: 0, spreadCount: 18 }
  ];
  for (let i = 0; i < Math.min(80, count); i++) {
    if (regionIdx[i] === 0) rumorId[i] = 0;
  }

  return {
    worldId,
    count,
    tick: 0,
    rngState: hashSeed(`${worldId}-sim-tick`),
    regionNames,
    factionNames,
    regionIdx,
    factionIdx,
    roleIdx,
    stateIdx,
    hp,
    gold,
    power,
    tier,
    age,
    traitIdx,
    nameSeed,
    goalIdx,
    emotionIdx,
    rivalId,
    allyId,
    rumorId,
    personalityIdx,
    speechIdx,
    catchphraseIdx,
    valueIdx,
    secretIdx,
    rumors: initialRumors,
    personalLogs: new Map(),
    customProfiles: new Map(),
    customIds: [],
    worldFeed: [],
    lastTickMs: 0,
    aliveCount: count,
    deadCount: 0,
    activeCombats: 0,
    vendettaCount: 0
  };
}

function recordPersonalLog(sim, npcId, entry) {
  let list = sim.personalLogs.get(npcId);
  if (!list) {
    list = [];
    sim.personalLogs.set(npcId, list);
  }
  list.push(entry);
  if (list.length > 6) list.shift();
}

export function injectPlayerRumor(sim, regionIdx, rumorText) {
  if (!sim || !rumorText) return -1;
  const clean = String(rumorText).trim().slice(0, 90);
  if (!clean) return -1;
  const id = sim.rumors.length;
  const rIdx = Math.max(0, Math.min(sim.regionNames.length - 1, Number(regionIdx) || 0));
  let witnesses = 0;
  for (let i = 0; i < sim.count; i++) {
    if (sim.hp[i] > 0 && sim.regionIdx[i] === rIdx && (i % 4 === 0 || sim.tier[i] <= 2)) {
      sim.rumorId[i] = id;
      witnesses += 1;
    }
  }
  sim.rumors.push({ id, text: clean, originRegion: rIdx, spreadCount: witnesses });
  if (sim.rumors.length > 40) {
    // Keep registry bounded while preserving IDs
    sim.rumors[sim.rumors.length - 41] = null;
  }
  return id;
}

export function tickLivingWorld10k(sim, steps = 1) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const count = sim.count;
  const rLen = sim.regionNames.length;
  const fLen = sim.factionNames.length;
  const {
    regionIdx, factionIdx, roleIdx, stateIdx, hp, gold, power, tier, traitIdx, nameSeed,
    goalIdx, emotionIdx, rivalId, allyId, rumorId
  } = sim;

  let rngSeed = sim.rngState >>> 0;
  const fastRand = () => {
    rngSeed ^= rngSeed << 13;
    rngSeed ^= rngSeed >>> 17;
    rngSeed ^= rngSeed << 5;
    return (rngSeed >>> 0) / 4294967296;
  };

  const newEvents = [];
  let aliveCount = 0;
  let deadCount = 0;
  let activeCombats = 0;
  let vendettaCount = 0;
  const regionActiveRumor = new Int16Array(rLen).fill(-1);

  for (let s = 0; s < steps; s++) {
    sim.tick += 1;
    aliveCount = 0;
    deadCount = 0;
    activeCombats = 0;
    vendettaCount = 0;
    regionActiveRumor.fill(-1);
    let tickEventBudget = 4;

    for (let i = 0; i < count; i++) {
      const curHp = hp[i];
      if (curHp === 0) {
        deadCount += 1;
        stateIdx[i] = 6;
        continue;
      }
      aliveCount += 1;

      const r = fastRand();
      const role = roleIdx[i];
      const goal = goalIdx[i];
      const curR = regionIdx[i];

      // Rumor network: broadcast / receive local rumors in the same region
      if (rumorId[i] >= 0 && sim.rumors[rumorId[i]]) {
        if (regionActiveRumor[curR] < 0) regionActiveRumor[curR] = rumorId[i];
      } else if (regionActiveRumor[curR] >= 0 && r < 0.08) {
        rumorId[i] = regionActiveRumor[curR];
        const rm = sim.rumors[rumorId[i]];
        if (rm) rm.spreadCount += 1;
      }

      // 1. Survival Override: severely injured NPC feels fear & rests
      if (curHp < 35) {
        emotionIdx[i] = 4; // 공포
        stateIdx[i] = 5; // 휴식
        hp[i] = Math.min(100, curHp + 7 + Math.floor(r * 10));
        continue;
      }

      // 2. GOAP Goal = 복수 추적 (Revenge Hunting!)
      if (goal === 2 && rivalId[i] >= 0) {
        const target = rivalId[i];
        if (hp[target] === 0) {
          // Rival already dead -> vendetta resolved
          rivalId[i] = -1;
          goalIdx[i] = 1; // 경지 돌파
          emotionIdx[i] = 0; // 평온
        } else {
          vendettaCount += 1;
          emotionIdx[i] = 3; // 분노
          if (power[i] + 5 < power[target] && r < 0.65) {
            // Strategic GOAP: train first before confronting stronger rival!
            stateIdx[i] = 2;
            power[i] = Math.min(999, power[i] + 2);
            continue;
          }
          if (regionIdx[i] !== regionIdx[target]) {
            // Actively track and move toward rival's exact region
            regionIdx[i] = regionIdx[target];
            stateIdx[i] = 0;
            continue;
          }
          // Same region as rival -> Execute Vendetta Duel!
          stateIdx[i] = 3;
          activeCombats += 1;
          const myRoll = power[i] + Math.floor(fastRand() * 30);
          const enemyRoll = power[target] + Math.floor(fastRand() * 30);
          if (myRoll >= enemyRoll) {
            const dmg = 22 + Math.floor(fastRand() * 30);
            if (dmg >= hp[target]) {
              // Revenge achieved! Target slain permanently
              hp[target] = 0;
              stateIdx[target] = 6;
              rivalId[i] = -1;
              goalIdx[i] = 1;
              emotionIdx[i] = 1; // 야망
              power[i] = Math.min(999, power[i] + 3);
              const myName = getNpc10kName(nameSeed[i]);
              const tName = getNpc10kName(nameSeed[target]);
              const reg = sim.regionNames[curR];
              recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 원수 ${tName}에게 복수 성공!`);
              recordPersonalLog(sim, target, `[틱 ${sim.tick}] ${reg}에서 ${myName}의 복수에 당해 전사.`);

              // Butterfly Vendetta: slain target's ally vows revenge on killer!
              const tAlly = allyId[target];
              if (tAlly >= 0 && hp[tAlly] > 0 && tAlly !== i) {
                rivalId[tAlly] = i;
                goalIdx[tAlly] = 2;
                emotionIdx[tAlly] = 3;
                recordPersonalLog(sim, tAlly, `[틱 ${sim.tick}] 동료 ${tName}을 죽인 ${myName}에게 복수를 맹세함.`);
              }

              if (tickEventBudget > 0) {
                const msg = `🩸 [복수 결착] ${reg}에서 ${myName}(전투력 ${power[i]}), 원수 ${tName}을 추적 끝에 처단!`;
                const rId = injectPlayerRumor(sim, curR, `${myName}이 ${reg}에서 ${tName}을 처단했다는 소문`);
                if (rId >= 0) rumorId[i] = rId;
                newEvents.push({ tick: sim.tick, kind: 'vendetta', npcId: i, npcName: myName, region: reg, text: msg });
                tickEventBudget -= 1;
              }
            } else {
              hp[target] = Math.max(5, hp[target] - dmg);
              emotionIdx[target] = 3;
              if (rivalId[target] < 0) {
                rivalId[target] = i;
                goalIdx[target] = 2;
              }
            }
          } else {
            hp[i] = Math.max(10, curHp - (14 + Math.floor(fastRand() * 20)));
            emotionIdx[i] = hp[i] < 35 ? 4 : 3;
          }
          continue;
        }
      }

      // 3. GOAP Goal = 거상 등극 (Trade Empire)
      if (goal === 0 || role === 1 || role === 2 || role === 6) {
        if (r < 0.16 && rLen > 1) {
          regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
          stateIdx[i] = 0;
        } else {
          stateIdx[i] = 1;
          emotionIdx[i] = 1; // 야망
          const profit = 6 + Math.floor(fastRand() * (tier[i] <= 2 ? 55 : 22));
          gold[i] += profit;
          if (tickEventBudget > 0 && fastRand() < 0.00045) {
            const name = getNpc10kName(nameSeed[i]);
            const reg = sim.regionNames[regionIdx[i]];
            gold[i] += profit * 5;
            const msg = `💰 [거상 행보] ${reg}의 ${NPC_ROLES_10K[role]} ${name}, 대형 상단 계약 성사 (자산 ${gold[i].toLocaleString()}G)`;
            recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 대형 상단 계약을 성사시켰다.`);
            newEvents.push({ tick: sim.tick, kind: 'trade', npcId: i, npcName: name, region: reg, text: msg });
            tickEventBudget -= 1;
          }
        }
        continue;
      }

      // 4. GOAP Goal = 경지 돌파 / 세력 확장 (Martial Training & Faction Skirmish)
      if (goal === 1 || goal === 3) {
        if (r < 0.12 && rLen > 1) {
          regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
          stateIdx[i] = 0;
        } else if (r > 0.74 || traitIdx[i] === 5) {
          stateIdx[i] = 3;
          activeCombats += 1;
          const dmg = Math.floor(fastRand() * 22);
          if (dmg >= curHp && fastRand() < 0.08) {
            hp[i] = 0;
            stateIdx[i] = 6;
            aliveCount -= 1;
            deadCount += 1;
            if (tickEventBudget > 0 && (tier[i] <= 2 || fastRand() < 0.05)) {
              const name = getNpc10kName(nameSeed[i]);
              const reg = sim.regionNames[curR];
              const fac = sim.factionNames[factionIdx[i] % fLen];
              const msg = `⚔️ ${reg} 세력 충돌 중 ${fac} ${NPC_ROLES_10K[role]} ${name}(전투력 ${power[i]}) 전사`;
              recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg} 세력 충돌에서 전사.`);
              newEvents.push({ tick: sim.tick, kind: 'combat', npcId: i, npcName: name, region: reg, text: msg });
              tickEventBudget -= 1;
            }
          } else {
            hp[i] = Math.max(12, curHp - Math.floor(dmg * 0.45));
            if (fastRand() < 0.28) {
              power[i] = Math.min(999, power[i] + 1);
              emotionIdx[i] = 1;
              if (tickEventBudget > 0 && tier[i] <= 2 && fastRand() < 0.008) {
                const name = getNpc10kName(nameSeed[i]);
                const reg = sim.regionNames[curR];
                const msg = `🔥 [경지 돌파] ${reg}의 ${NPC_ROLES_10K[role]} ${name}, 실전 끝에 경지 돌파 (전투력 ${power[i]})`;
                recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 전투력 ${power[i]} 경지 돌파.`);
                newEvents.push({ tick: sim.tick, kind: 'growth', npcId: i, npcName: name, region: reg, text: msg });
                tickEventBudget -= 1;
              }
            }
          }
        } else {
          stateIdx[i] = 2;
          emotionIdx[i] = 2; // 경계
          if (fastRand() < 0.1) power[i] = Math.min(999, power[i] + 1);
        }
        continue;
      }

      // 5. Intel / Exploration / Survival
      if (r < 0.15 && rLen > 1) {
        regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
        stateIdx[i] = 0;
      } else {
        stateIdx[i] = goal === 4 ? 4 : 5;
        emotionIdx[i] = goal === 4 ? 2 : 0;
        if (goal === 4 && fastRand() < 0.08) gold[i] += 12;
      }
    }
  }

  sim.rngState = rngSeed >>> 0;
  sim.aliveCount = aliveCount;
  sim.deadCount = deadCount;
  sim.activeCombats = activeCombats;
  sim.vendettaCount = vendettaCount;

  if (newEvents.length) {
    sim.worldFeed = [...newEvents.reverse(), ...sim.worldFeed].slice(0, 25);
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  sim.lastTickMs = Math.max(0.1, Number((t1 - t0).toFixed(2)));

  return {
    tick: sim.tick,
    aliveCount,
    deadCount,
    activeCombats,
    vendettaCount,
    tickMs: sim.lastTickMs,
    newEvents
  };
}

export function generateNpc10kInstantBark(profile) {
  if (!profile) return '';
  const cp = profile.catchphrase || '';
  const sIdx = profile.speechIdx || 0;
  const style = NPC_SPEECH_STYLES_10K[sIdx] || NPC_SPEECH_STYLES_10K[0];

  // Dedicated eerie / terrifying / inhuman speech templates (indices 12..19)
  if (sIdx === 12) return `${cp} 아직 숨이 붙어 계시네요? 겁에 질린 눈동자가 참 흥미롭${style.end}`;
  if (sIdx === 13) return `${cp} 감히 내 앞에서 고개를 들었느냐. ${profile.region || '이 땅'}의 모든 것이 곧 내 발아래 무릎 꿇을 ${style.end}`;
  if (sIdx === 14) return `${cp} 아파... 돌아와... 왜 나만 여기에 두고 갔어${style.end}`;
  if (sIdx === 15) return `${cp} 차가운 어둠이 ${profile.region || '이곳'}을 덮고 있어... 너도 곧 이쪽 편이 될 거야${style.end}`;
  if (sIdx === 16) return `${cp} 피... 냄새... 살아있는... 살점... 산 채로${style.end}`;
  if (sIdx === 17) return `${cp} 그 절망한 표정 좀 봐! 진짜 예술인데? 한 번 더 발버둥 쳐보라고, ${style.end}`;
  if (sIdx === 18) return `${cp} 계산을 잘못했어. ${profile.coreValue || '대가'}을 못 치르면 오늘 밤 손가락 하나로 안 끝날 ${style.end}`;
  if (sIdx === 19) return `${cp} 필멸자의 시간은 찰나. 너희가 지키는 모든 것은 곧 빈 껍질이 ${style.end}`;
  // Dedicated Cosmic Horror speech templates (indices 20..23)
  if (sIdx === 20) return `${cp} 별들의 배열이 어긋났다. 네 작은 두개골은 심연의 진실을 담기엔 너무 좁은 먼지일 ${style.end}`;
  if (sIdx === 21) return `${cp} 저 벽의 모서리 너머에 거대한 눈이 열렸어... 이성이 녹아내려${style.end}`;
  if (sIdx === 22) return `${cp} 나를 [인식]하지 마... 아, 이미 보았구나. 네 기억 속 그 얼굴은${style.end}`;
  if (sIdx === 23) return `${cp} 검은 바다가 뒤집히는 밤, 잠든 외신의 이름 아래 우리의 살갗이 새로이 ${style.end}`;

  let core = '';
  if (profile.emotion === '분노' && profile.rivalName) {
    core = `${profile.rivalName} 그 녀석 목을 따기 전엔 못 멈춘`;
  } else if (profile.emotion === '공포') {
    core = `지금은 몸을 사려야 할 때`;
  } else if (profile.knownRumor) {
    core = `"${profile.knownRumor.slice(0, 26)}" 얘기 들었는가 모르겠`;
  } else if (profile.goal === '거상 등극') {
    core = `${profile.coreValue}만 확실하다면 거래는 얼마든지 가능하`;
  } else if (profile.goal === '경지 돌파') {
    core = `${profile.region}의 기운이 심상치 않으니 수련을 늦출 수 없`;
  } else if (profile.goal === '비밀 탐색') {
    core = `${profile.region} 뒷골목에 숨겨진 진실이 분명 있`;
  } else {
    core = `${profile.faction} 소속 ${profile.role}으로서 ${profile.coreValue}만큼은 절대 포기 못 하`;
  }
  const prefix = style.label === '소심한 더듬체' ? '저, 저기... ' : '';
  return `${prefix}${cp} ${core}${style.end}`.replace(/\s+/g, ' ').trim();
}

export function getNpc10kProfile(sim, id) {
  if (!sim || id < 0 || id >= sim.count) return null;
  const alive = sim.hp[id] > 0;
  const rId = sim.rivalId[id];
  const aId = sim.allyId[id];
  const rmId = sim.rumorId[id];
  const sIdx = sim.speechIdx ? sim.speechIdx[id] : 0;
  const speechObj = NPC_SPEECH_STYLES_10K[sIdx] || NPC_SPEECH_STYLES_10K[0];
  const personality = sim.personalityIdx ? NPC_PERSONALITIES_10K[sim.personalityIdx[id]] : NPC_TRAITS_10K[sim.traitIdx[id]];
  const catchphrase = sim.catchphraseIdx ? NPC_CATCHPHRASES_10K[sim.catchphraseIdx[id]] : '음,';
  const coreValue = sim.valueIdx ? NPC_CORE_VALUES_10K[sim.valueIdx[id]] : '생존';
  const secret = sim.secretIdx ? NPC_SECRETS_10K[sim.secretIdx[id]] : '';

  const custom = sim.customProfiles?.get(id) || null;
  const finalRole = custom?.role || NPC_ROLES_10K[sim.roleIdx[id] % NPC_ROLES_10K.length];
  const mappedStage = Math.max(1, Math.min(100, Math.round((sim.power[id] / 100) * 100)));
  const scaled = inferRoleStats100(finalRole, custom?.powerStage || mappedStage, custom?.personality || '');
  const profile = {
    id,
    name: custom?.name || getNpc10kName(sim.nameSeed[id]),
    role: finalRole,
    faction: custom?.faction || sim.factionNames[sim.factionIdx[id] % sim.factionNames.length],
    regionIdx: sim.regionIdx[id],
    region: sim.regionNames[sim.regionIdx[id] % sim.regionNames.length],
    state: NPC_STATES_10K[sim.stateIdx[id]],
    trait: NPC_TRAITS_10K[sim.traitIdx[id]],
    personality: custom?.personality || personality,
    speechIdx: custom?.speechIdx ?? sIdx,
    speechStyle: custom?.speechStyle || speechObj.label,
    speechRule: custom?.speechRule || speechObj.rule,
    catchphrase: custom?.catchphrase || catchphrase,
    coreValue: custom?.coreValue || coreValue,
    secret: custom?.secret ?? secret,
    voiceGuide: custom?.voiceGuide || `${personality} 성격 · ${speechObj.label} (${speechObj.rule}) · 말버릇 "${catchphrase}"`,
    goal: custom?.goal || NPC_GOALS_10K[sim.goalIdx[id]],
    emotion: NPC_EMOTIONS_10K[sim.emotionIdx[id]],
    rivalId: rId,
    rivalName: rId >= 0 ? getNpc10kName(sim.nameSeed[rId]) : '',
    allyId: aId,
    allyName: aId >= 0 ? getNpc10kName(sim.nameSeed[aId]) : '',
    knownRumor: rmId >= 0 && sim.rumors[rmId] ? sim.rumors[rmId].text : '',
    hp: sim.hp[id],
    isAlive: alive,
    gold: sim.gold[id],
    power: sim.power[id],
    powerStage: scaled.powerStage,
    powerGrade: scaled.powerInfo.grade,
    powerBadge: scaled.powerInfo.shortBadge,
    stats6: scaled.stats6,
    age: sim.age[id],
    tier: sim.tier[id],
    isCustom: Boolean(custom),
    tierLabel: sim.tier[id] === 1 ? '1계층·주연' : sim.tier[id] === 2 ? '2계층·네임드' : '3계층·시민',
    history: sim.personalLogs.get(id) || []
  };
  profile.instantBark = generateNpc10kInstantBark(profile);
  return profile;
}

export function generateRandomCharacterSpec({ factions = ['자유 상단', '무소속'], regions = ['중앙 광장'], darkMode = false, cosmicMode = false } = {}) {
  const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rolePool = cosmicMode
    ? NPC_ROLES_10K.slice(70)
    : darkMode
    ? NPC_ROLES_10K.slice(54, 70)
    : NPC_ROLES_10K;
  const persPool = cosmicMode
    ? NPC_PERSONALITIES_10K.slice(24)
    : darkMode
    ? NPC_PERSONALITIES_10K.slice(16, 24)
    : NPC_PERSONALITIES_10K;
  const speechIdx = cosmicMode
    ? 20 + Math.floor(Math.random() * (NPC_SPEECH_STYLES_10K.length - 20))
    : darkMode
    ? 12 + Math.floor(Math.random() * 8)
    : Math.floor(Math.random() * NPC_SPEECH_STYLES_10K.length);
  const catchPool = cosmicMode
    ? NPC_CATCHPHRASES_10K.slice(18)
    : darkMode
    ? NPC_CATCHPHRASES_10K.slice(12, 18)
    : NPC_CATCHPHRASES_10K;
  const speechObj = NPC_SPEECH_STYLES_10K[speechIdx];
  const spec = {
    name: getNpc10kName(seed),
    role: pick(rolePool),
    faction: cosmicMode
      ? pick(['심해교단', '별의 심연', '금서 도서관', '공허의 경계', ...factions])
      : darkMode
      ? pick(['심연 교단', '마왕군', '암흑가', '저주받은 영지', ...factions])
      : pick(factions.length ? factions : ['무소속']),
    region: pick(regions.length ? regions : ['중앙 광장']),
    personality: pick(persPool),
    speechIdx,
    speechStyle: speechObj.label,
    speechRule: speechObj.rule,
    catchphrase: pick(catchPool),
    coreValue: pick(NPC_CORE_VALUES_10K),
    secret: pick(NPC_SECRETS_10K),
    goal: cosmicMode ? '비밀 탐색' : darkMode ? pick(['복수 추적', '세력 확장', '비밀 탐색']) : pick(NPC_GOALS_10K),
    emotion: cosmicMode ? '경계' : darkMode ? '분노' : '평온'
  };
  spec.voiceGuide = `${spec.personality} 성격 · ${spec.speechStyle} (${spec.speechRule}) · 말버릇 "${spec.catchphrase}"`;
  spec.instantBark = generateNpc10kInstantBark(spec);
  return spec;
}

export function addCustomNpcTo10k(sim, spec = {}, regionIdx = 0) {
  if (!sim) return null;
  const slot = Math.max(0, sim.count - 1 - (sim.customIds?.length || 0));
  const rIdx = Math.max(0, Math.min(sim.regionNames.length - 1, Number(regionIdx) || 0));
  const speechIdx = typeof spec.speechIdx === 'number'
    ? spec.speechIdx
    : Math.max(0, NPC_SPEECH_STYLES_10K.findIndex(s => s.label === spec.speechStyle));
  const speechObj = NPC_SPEECH_STYLES_10K[speechIdx] || NPC_SPEECH_STYLES_10K[0];

  sim.regionIdx[slot] = rIdx;
  sim.hp[slot] = 100;
  sim.tier[slot] = 1;
  sim.power[slot] = Math.max(55, Number(spec.power) || 68);
  sim.gold[slot] = Math.max(200, Number(spec.gold) || 500);
  sim.speechIdx[slot] = speechIdx;

  const personality = String(spec.personality || NPC_PERSONALITIES_10K[0]).trim();
  const catchphrase = String(spec.catchphrase || NPC_CATCHPHRASES_10K[0]).trim();
  const customObj = {
    name: String(spec.name || getNpc10kName(sim.nameSeed[slot])).trim(),
    role: String(spec.role || NPC_ROLES_10K[0]).trim(),
    faction: String(spec.faction || sim.factionNames[0] || '무소속').trim(),
    personality,
    speechIdx,
    speechStyle: speechObj.label,
    speechRule: speechObj.rule,
    catchphrase,
    coreValue: String(spec.coreValue || NPC_CORE_VALUES_10K[0]).trim(),
    secret: String(spec.secret || '').trim(),
    goal: String(spec.goal || NPC_GOALS_10K[0]).trim(),
    voiceGuide: `${personality} 성격 · ${speechObj.label} (${speechObj.rule}) · 말버릇 "${catchphrase}"`
  };
  sim.customProfiles.set(slot, customObj);
  if (!sim.customIds.includes(slot)) sim.customIds.unshift(slot);
  recordPersonalLog(sim, slot, `[틱 ${sim.tick}] 작가 커스텀 캐릭터로 ${sim.regionNames[rIdx]}에 합류함.`);
  sim.worldFeed.unshift({
    tick: sim.tick,
    kind: 'custom',
    npcId: slot,
    npcName: customObj.name,
    region: sim.regionNames[rIdx],
    text: `✨ [신규 합류] ${sim.regionNames[rIdx]}에 ${customObj.faction} ${customObj.role} '${customObj.name}'(${customObj.personality}·${customObj.speechStyle}) 등장!`
  });
  sim.worldFeed = sim.worldFeed.slice(0, 25);
  return getNpc10kProfile(sim, slot);
}

export function promoteNpc10kToActiveStage(sim, id) {
  const profile = getNpc10kProfile(sim, id);
  if (!profile) return null;
  sim.tier[id] = 1;
  recordPersonalLog(sim, id, `[틱 ${sim.tick}] 플레이어와 조우하여 1계층 주연으로 승격됨.`);
  return getNpc10kProfile(sim, id);
}

export function getRegionPopulationSummary(sim) {
  const counts = new Uint32Array(sim.regionNames.length);
  for (let i = 0; i < sim.count; i++) {
    if (sim.hp[i] > 0) counts[sim.regionIdx[i]] += 1;
  }
  return sim.regionNames.map((name, idx) => ({ regionIdx: idx, name, count: counts[idx] }));
}

export function queryNpcs10k(sim, { regionIdx = -1, query = '', limit = 12 } = {}) {
  const q = String(query || '').trim();
  const out = [];
  const seen = new Set();

  const matches = (i) => {
    if (sim.hp[i] === 0) return false;
    if (regionIdx >= 0 && sim.regionIdx[i] !== regionIdx) return false;
    if (!q) return true;
    const custom = sim.customProfiles?.get(i);
    const name = custom?.name || getNpc10kName(sim.nameSeed[i]);
    const role = custom?.role || NPC_ROLES_10K[sim.roleIdx[i] % NPC_ROLES_10K.length];
    const fac = custom?.faction || sim.factionNames[sim.factionIdx[i] % sim.factionNames.length];
    const goal = custom?.goal || NPC_GOALS_10K[sim.goalIdx[i]];
    const pers = custom?.personality || (sim.personalityIdx ? NPC_PERSONALITIES_10K[sim.personalityIdx[i]] : '');
    const sp = custom?.speechStyle || (sim.speechIdx ? (NPC_SPEECH_STYLES_10K[sim.speechIdx[i]]?.label || '') : '');
    return name.includes(q) || role.includes(q) || fac.includes(q) || goal.includes(q) || pers.includes(q) || sp.includes(q) || String(i) === q;
  };

  // Show user-created custom NPCs at the top so they are immediately visible
  for (const cid of (sim.customIds || [])) {
    if (out.length >= limit) break;
    if (matches(cid)) {
      seen.add(cid);
      out.push(getNpc10kProfile(sim, cid));
    }
  }
  for (let i = 0; i < sim.count && out.length < limit; i++) {
    if (seen.has(i)) continue;
    if (matches(i)) out.push(getNpc10kProfile(sim, i));
  }
  return out;
}

// Live Top-N Strongest Champions Ranking across all 10,000 NPCs (v4.8.0)
export function getTopStrongestNpcs10k(sim, limit = 5) {
  if (!sim) return [];
  const top = [];
  for (let i = 0; i < sim.count; i++) {
    if (sim.hp[i] === 0) continue;
    const pwr = sim.power[i];
    if (top.length < limit || pwr > top[top.length - 1].pwr) {
      top.push({ id: i, pwr });
      top.sort((a, b) => b.pwr - a.pwr);
      if (top.length > limit) top.pop();
    }
  }
  return top.map((item, idx) => ({ rank: idx + 1, ...getNpc10kProfile(sim, item.id) }));
}
