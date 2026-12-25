import { URBAN_CHRONICLE } from './core/urbanChronicle.js?v=1.11.0';

export const STAT_DEFS = [
  { key: 'PWR', name: '무력', desc: '근력·외공·로봇 출력·물리 파괴' },
  { key: 'AGI', name: '기동', desc: '민첩·경공·부스터·회피·은신' },
  { key: 'VIT', name: '내구', desc: '체력·기혈·합금 장갑·외계 재생' },
  { key: 'ARC', name: '이능', desc: '마력·내공·AI 해킹·사이오닉' },
  { key: 'SNS', name: '감각', desc: '직감·심안·레이더·초감각 분석' },
  { key: 'INF', name: '영향력', desc: '매력·위엄·지휘·정신 감응' }
];

export const ORIGINS = [
  {
    id: 'murim',
    label: '무림인',
    badge: 'MURIM',
    classes: [
      {
        id: 'murim-sword',
        origin: '무림인',
        name: '정파 검객 (화산·무당)',
        desc: '외공과 신법의 조화. 검기를 두르고 정면으로 운명을 베는 무림 고수.',
        stats: { PWR: 14, AGI: 14, VIT: 12, ARC: 13, SNS: 11, INF: 10 },
        items: ['청강검', '금창약']
      },
      {
        id: 'murim-blood',
        origin: '무림인',
        name: '혈교 무인 (마교)',
        desc: '압도적인 내공과 위엄으로 강호의 질서를 뒤흔드는 패도의 무인.',
        stats: { PWR: 15, AGI: 11, VIT: 13, ARC: 14, SNS: 9, INF: 12 },
        items: ['혈마도', '혈단']
      },
      {
        id: 'murim-shadow',
        origin: '무림인',
        name: '암영 살수 (당가·살수막)',
        desc: '신법과 심안에 특화. 암기와 독, 은신으로 표적을 제압한다.',
        stats: { PWR: 11, AGI: 16, VIT: 10, ARC: 11, SNS: 15, INF: 11 },
        items: ['비수 7자루', '만독해독단']
      }
    ]
  },
  {
    id: 'fantasy',
    label: '판타지',
    badge: 'FANTASY',
    classes: [
      {
        id: 'fantasy-paladin',
        origin: '판타지',
        name: '성기사 (팔라딘)',
        desc: '강인한 내구와 신성한 영향력으로 아군을 지키는 최전선의 수호자.',
        stats: { PWR: 14, AGI: 9, VIT: 15, ARC: 12, SNS: 10, INF: 14 },
        items: ['성광의 대검', '치유 성수']
      },
      {
        id: 'fantasy-wizard',
        origin: '판타지',
        name: '대마법사 (위저드)',
        desc: '압도적인 이능과 마법 분석력으로 세계의 법칙을 비트는 마탑의 이단아.',
        stats: { PWR: 8, AGI: 11, VIT: 10, ARC: 17, SNS: 15, INF: 13 },
        items: ['고대 룬 지팡이', '마나 결정']
      }
    ]
  },
  {
    id: 'robot',
    label: '기계·로봇',
    badge: 'MECHA',
    classes: [
      {
        id: 'robot-android',
        origin: '기계·로봇',
        name: '전투 안드로이드 (MK-IX)',
        desc: '티타늄 합금 장갑과 고출력 액추에이터를 탑재한 차원 투입형 전투 기체.',
        stats: { PWR: 16, AGI: 12, VIT: 16, ARC: 11, SNS: 12, INF: 7 },
        items: ['플라즈마 블레이드', '자가수복 나노팩']
      },
      {
        id: 'robot-ai',
        origin: '기계·로봇',
        name: '전술 해킹 드론 코어',
        desc: '양자 연산과 정밀 레이더로 적의 약점과 시스템을 완전히 장악한다.',
        stats: { PWR: 9, AGI: 14, VIT: 11, ARC: 16, SNS: 16, INF: 8 },
        items: ['양자 해킹 모듈', '광학 위장막']
      }
    ]
  },
  {
    id: 'alien',
    label: '외계인',
    badge: 'ALIEN',
    classes: [
      {
        id: 'alien-psionic',
        origin: '외계인',
        name: '성간 사이오닉 (에테르 종족)',
        desc: '염동력과 정신 감응으로 시공간의 경계를 넘나드는 고등 외계 지성체.',
        stats: { PWR: 9, AGI: 12, VIT: 10, ARC: 17, SNS: 14, INF: 15 },
        items: ['공명 수정체', '차원 도약 장치']
      },
      {
        id: 'alien-hunter',
        origin: '외계인',
        name: '은하 현상금 사냥꾼',
        desc: '외계 생체 강화와 초감각 추적술로 어떤 차원의 표적도 놓치지 않는다.',
        stats: { PWR: 14, AGI: 15, VIT: 13, ARC: 11, SNS: 14, INF: 9 },
        items: ['중력 포획망', '생체 재생 앰플']
      }
    ]
  },
  {
    id: 'modern',
    label: '현대인',
    badge: 'MODERN',
    classes: [
      {
        id: 'modern-specops',
        origin: '현대인',
        name: '특수부대 출신 각성자',
        desc: '실전 전술과 냉철한 판단력으로 어떤 극한 상황에서도 돌파구를 연다.',
        stats: { PWR: 14, AGI: 13, VIT: 14, ARC: 10, SNS: 13, INF: 12 },
        items: ['전술 단검', '응급 처치 키트']
      },
      {
        id: 'modern-negotiator',
        origin: '현대인',
        name: '차원 협상가 · 전략가',
        desc: '인간 심리와 정보전에 통달해 말 한마디로 세력 구도를 뒤집는다.',
        stats: { PWR: 9, AGI: 11, VIT: 11, ARC: 12, SNS: 15, INF: 17 },
        items: ['위조 신분증 세트', '암호 단말기']
      }
    ]
  },
  {
    id: 'cosmic',
    label: '심연·인외',
    badge: 'ABYSS',
    classes: [
      {
        id: 'cosmic-apostle',
        origin: '심연·인외',
        name: '심연의 사도 (코즈믹 호러)',
        desc: '금기의 별빛과 비유클리드 이능을 다루며 적의 이성을 침식하는 이계의 사도.',
        stats: { PWR: 10, AGI: 12, VIT: 11, ARC: 17, SNS: 15, INF: 9 },
        items: ['봉인된 금서 단편', '별빛 잉크병']
      },
      {
        id: 'cosmic-vampire',
        origin: '심연·인외',
        name: '혈족 군주 (다크 인외)',
        desc: '압도적 신체 재생과 밤의 위압감으로 인간 세계의 질서를 내려다보는 고위 인외.',
        stats: { PWR: 15, AGI: 14, VIT: 13, ARC: 12, SNS: 9, INF: 11 },
        items: ['진홍의 인장 반지', '밤안개 망토']
      }
    ]
  }
];

export function getAllClasses() {
  return ORIGINS.flatMap(o => o.classes);
}

export const WORLDS = [URBAN_CHRONICLE];
