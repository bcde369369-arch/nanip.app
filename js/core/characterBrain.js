// Character Brain: 10 Living NPCs, Knowledge Isolation & Autonomous Utility Tick

export const NEO_KANGHO_NPCS = [
  {
    id: 'ryeon',
    name: '검선 소련',
    role: '무림 연합 최후의 검객',
    faction: '무림 연합',
    locationId: 'central-rift-plaza',
    trust: 30,
    isAlive: true,
    goal: '차원 균열로부터 강호 백성 수호',
    knownFacts: ['광장 상공에 외계 모함이 나타났다']
  },
  {
    id: 'unit7',
    name: '유닛-07 아이리스',
    role: '자아를 각성한 안드로이드',
    faction: '각성 기계단',
    locationId: 'central-rift-plaza',
    trust: 25,
    isAlive: true,
    goal: '폭주한 AI 중앙 코어 해방',
    knownFacts: ['로봇 군단이 1시간 뒤 광장을 포격할 예정이다']
  },
  {
    id: 'baekun',
    name: '장로 백운',
    role: '화산파 원로',
    faction: '무림 연합',
    locationId: 'cheonma-pavilion',
    trust: 25,
    isAlive: true,
    goal: '고대 봉인 진법 복원',
    knownFacts: ['천마검각 지하에 고대 진법석이 숨겨져 있다']
  },
  {
    id: 'blood-blade',
    name: '혈영 도객',
    role: '혈교 선봉 정찰대장',
    faction: '혈교',
    locationId: 'cheonma-pavilion',
    trust: 10,
    isAlive: true,
    goal: '차원 핵의 힘 탈취',
    knownFacts: ['혈교 본대가 곧 네오-강호에 합류한다']
  },
  {
    id: 'marco',
    name: '고철상 마르코',
    role: '암시장 보급 상인',
    faction: '중립 상단',
    locationId: 'cyber-scrap-market',
    trust: 35,
    isAlive: true,
    goal: '희귀 외계 파편과 영약 거래',
    knownFacts: ['시장에 치유 나노팩과 금창약 재고가 있다']
  },
  {
    id: 'lin',
    name: '해커 린',
    role: '지하 정보 브로커',
    faction: '중립 정보망',
    locationId: 'cyber-scrap-market',
    trust: 20,
    isAlive: true,
    goal: '외계 함대 암호 주파수 해독',
    knownFacts: ['외계 함대의 약점은 추락선 잔해의 중계기에 있다']
  },
  {
    id: 'zerak',
    name: '사령관 제라크',
    role: '외계 함대 지휘관',
    faction: '성간 원정군',
    locationId: 'orbital-wreckage',
    trust: 5,
    isAlive: true,
    goal: '네오-강호 차원 핵 회수',
    knownFacts: ['이 행성의 토착 에너지(내공·마력)가 함선 방어막을 교란한다']
  },
  {
    id: 'scout-x9',
    name: '정찰체 X-9',
    role: '외계 생체 드론',
    faction: '성간 원정군',
    locationId: 'orbital-wreckage',
    trust: 0,
    isAlive: true,
    goal: '침입자 스캔 및 제거',
    knownFacts: ['추락선 주변에 미확인 생명체가 접근 중이다']
  },
  {
    id: 'elara',
    name: '대현자 엘라라',
    role: '차원 마탑 수석 마법사',
    faction: '아카이브 성소',
    locationId: 'archive-sanctum',
    trust: 30,
    isAlive: true,
    goal: '차원 붕괴 원인과 원작 타임라인 분석',
    knownFacts: ['난입자의 선택이 세계선을 영구적으로 바꿀 수 있다']
  },
  {
    id: 'noah',
    name: '기록관 노아',
    role: '고대 서고 수호자',
    faction: '아카이브 성소',
    locationId: 'archive-sanctum',
    trust: 35,
    isAlive: true,
    goal: '멸망 전 모든 역사의 기록 보존',
    knownFacts: ['성소 깊숙한 곳에 차원 안정화 주문서가 있다']
  }
];

export function createInitialNpcs(world) {
  if (world.id === 'neo-kangho-rift') {
    return NEO_KANGHO_NPCS.map(n => ({ ...n, knownFacts: [...n.knownFacts] }));
  }
  const defaultLoc = world.locations?.[0]?.id || `${world.id}-hub`;
  return (world.npcs || []).map(n => ({
    ...n,
    faction: n.faction || '원작 인물',
    locationId: n.locationId || defaultLoc,
    isAlive: n.isAlive !== false,
    goal: n.goal || '원작의 위기 극복',
    knownFacts: Array.isArray(n.knownFacts) ? [...n.knownFacts] : [world.originalFate]
  }));
}

export function getNpcsAtLocation(npcs, locationId) {
  return npcs.filter(n => n.isAlive && n.locationId === locationId);
}

export function validateNpcConstraints(npcs, actionText) {
  for (const npc of npcs) {
    if (!npc.isAlive && actionText.includes(npc.name)) {
      return {
        ok: false,
        reason: `${npc.name}은(는) 이미 사망하여 상호작용할 수 없습니다.`
      };
    }
  }
  return { ok: true };
}

export function recordNpcFact(npcs, locationId, fact) {
  if (!fact) return;
  for (const npc of npcs) {
    if (npc.isAlive && npc.locationId === locationId) {
      if (!npc.knownFacts.includes(fact)) {
        npc.knownFacts.push(fact);
        if (npc.knownFacts.length > 12) npc.knownFacts.shift();
      }
    }
  }
}

// Lightweight Utility AI tick: off-screen alive NPCs occasionally shift between neighbor zones
export function runAutonomousNpcTick(npcs, locations, currentLocId, turnNumber) {
  if (locations.length <= 1) return [];
  const updates = [];
  for (const npc of npcs) {
    if (!npc.isAlive || npc.locationId === currentLocId) continue;
    // Deterministic lightweight cadence based on turn + id hash
    const hash = npc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    if ((turnNumber + hash) % 5 === 0) {
      const loc = locations.find(l => l.id === npc.locationId);
      if (loc && loc.neighbors.length > 0) {
        const nextLocId = loc.neighbors[(turnNumber + hash) % loc.neighbors.length];
        const nextLoc = locations.find(l => l.id === nextLocId);
        if (nextLoc) {
          npc.locationId = nextLoc.id;
          updates.push(`${npc.name}이(가) ${nextLoc.name}(으)로 이동했습니다.`);
        }
      }
    }
  }
  return updates;
}
