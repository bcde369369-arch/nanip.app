// Quest & Faction & Tactical Combat Brain

export function createInitialFactions(world) {
  if (Array.isArray(world.factions) && world.factions.length > 0) {
    return world.factions.map((name, idx) => ({
      id: `fac-${idx}`,
      name: typeof name === 'string' ? name : name.name,
      rep: idx === 0 ? 10 : 0
    }));
  }
  return [{ id: 'canon-world', name: '원작 세력', rep: 0 }];
}

export function createInitialQuests(world) {
  if (Array.isArray(world.quests)) return structuredClone(world.quests);
  return [
    {
      id: 'q-change-fate',
      title: '원작의 운명 비틀기',
      desc: '원작 이탈률 50% 이상 달성',
      kind: 'divergence',
      goal: 50,
      progress: 8,
      completed: false,
      reward: { xp: 100, gold: 100, item: '' }
    }
  ];
}

export function updateQuestProgress(state, { isSuccess, locationId }) {
  const completedNow = [];
  for (const q of state.quests || []) {
    if (q.completed) continue;
    if (q.kind === 'divergence') {
      q.progress = state.divergence || 0;
    } else if (isSuccess && (!q.targetLoc || q.targetLoc === locationId)) {
      q.progress += 1;
    }
    if (q.progress >= q.goal) {
      q.completed = true;
      completedNow.push(q);
    }
  }
  return completedNow;
}

export function updateFactionReputation(state, localNpcs, isSuccess) {
  if (!Array.isArray(state.factions) || !localNpcs.length) return [];
  const changes = [];
  const factionName = localNpcs[0].faction;
  const fac = state.factions.find(f => f.name === factionName);
  if (fac) {
    const delta = isSuccess ? 8 : -4;
    fac.rep = Math.max(-100, Math.min(100, fac.rep + delta));
    changes.push({ name: fac.name, delta });
  }
  return changes;
}

export function resolveTacticalCombat(roll, locDanger = 2) {
  if (roll.outcome === 'crit_success') {
    return { hpDelta: 0, bonusXp: 25, bonusGold: 30, note: '치명타 일격! 적의 방어를 완벽히 뚫었다.' };
  }
  if (roll.outcome === 'success') {
    return { hpDelta: -Math.max(0, locDanger - 1) * 3, bonusXp: 12, bonusGold: 15, note: '우세한 교전으로 전선을 장악했다.' };
  }
  if (roll.outcome === 'crit_fail') {
    return { hpDelta: -(14 + locDanger * 4), bonusXp: 0, bonusGold: 0, note: '치명적 반격! 큰 피해를 입었다.' };
  }
  return { hpDelta: -(6 + locDanger * 3), bonusXp: 0, bonusGold: 0, note: '적의 반격에 밀려 피해를 입었다.' };
}
