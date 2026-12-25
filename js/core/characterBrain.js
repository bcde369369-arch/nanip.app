// Character Brain: Living NPCs, Knowledge Isolation & Autonomous Utility Tick

export function createInitialNpcs(world) {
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
