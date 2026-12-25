// World Brain: World State Machine, Geography & Time Engine

export const TIME_PHASES = ['새벽', '낮', '황혼', '심야'];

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
