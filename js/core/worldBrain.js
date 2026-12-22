// World Brain: World State Machine, 5-Region Geography & Time Engine

export const TIME_PHASES = ['새벽', '낮', '황혼', '심야'];

export const NEO_KANGHO_LOCATIONS = [
  {
    id: 'central-rift-plaza',
    name: '중앙 균열 광장',
    danger: 2,
    priceMultiplier: 1.0,
    safeRest: false,
    neighbors: ['cheonma-pavilion', 'cyber-scrap-market', 'orbital-wreckage', 'archive-sanctum'],
    desc: '네온사인과 기와지붕이 뒤섞인 네오-강호의 중심. 상공의 붉은 차원 균열에서 에너지 파동이 쏟아진다.'
  },
  {
    id: 'cheonma-pavilion',
    name: '천마검각',
    danger: 3,
    priceMultiplier: 1.1,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'archive-sanctum'],
    desc: '무림 연합과 혈교 정찰대가 대치 중인 고층 누각. 차가운 검기와 고대 진법이 감돈다.'
  },
  {
    id: 'cyber-scrap-market',
    name: '사이버 고철 시장',
    danger: 1,
    priceMultiplier: 0.9,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'orbital-wreckage'],
    desc: '로봇 부품, 영약, 외계 유물이 거래되는 지하 암시장. 휴식과 보급에 적합하다.'
  },
  {
    id: 'orbital-wreckage',
    name: '궤도 추락선 잔해',
    danger: 4,
    priceMultiplier: 1.3,
    safeRest: false,
    neighbors: ['central-rift-plaza', 'cyber-scrap-market'],
    desc: '외계 함선 선봉대가 추락한 금지 구역. 강력한 외계 병기와 차원 코어 파편이 흩어져 있다.'
  },
  {
    id: 'archive-sanctum',
    name: '지하 아카이브 성소',
    danger: 2,
    priceMultiplier: 1.0,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'cheonma-pavilion'],
    desc: '차원의 기록과 마법 서적이 잠든 고대 지하 도서관. 세계선의 비밀을 분석할 수 있다.'
  }
];

export function createInitialWorldTime() {
  return { day: 1, phaseIndex: 3, ticks: 0 }; // 1일차 심야 시작
}

export function formatWorldTime(wt) {
  const phase = TIME_PHASES[wt.phaseIndex % TIME_PHASES.length];
  return `${wt.day}일차 · ${phase}`;
}

export function advanceWorldTime(wt, ticks = 1) {
  const totalPhase = wt.phaseIndex + ticks;
  const addedDays = Math.floor(totalPhase / TIME_PHASES.length);
  return {
    day: wt.day + addedDays,
    phaseIndex: totalPhase % TIME_PHASES.length,
    ticks: wt.ticks + ticks
  };
}

export function getLocationById(locations, locId) {
  return locations.find(l => l.id === locId) || locations[0];
}

export function canTravel(locations, fromId, toId) {
  if (fromId === toId) return { ok: false, reason: '이미 해당 지역에 있습니다.' };
  const from = getLocationById(locations, fromId);
  const target = locations.find(l => l.id === toId);
  if (!target) return { ok: false, reason: '존재하지 않는 지역입니다.' };
  if (!from.neighbors.includes(toId)) {
    return { ok: false, reason: `${from.name}에서 ${target.name}(으)로 직접 이동할 수 없습니다.` };
  }
  return { ok: true, target };
}

export function getWorldLocations(world) {
  if (Array.isArray(world.locations) && world.locations.length > 0) return world.locations;
  if (world.id === 'neo-kangho-rift') return NEO_KANGHO_LOCATIONS;
  return [
    {
      id: `${world.id}-hub`,
      name: `${world.title.split(':')[0].trim()} 중심지`,
      danger: 2,
      priceMultiplier: 1.0,
      safeRest: true,
      neighbors: [],
      desc: world.premise
    }
  ];
}
