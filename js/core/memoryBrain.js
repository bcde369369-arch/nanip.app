// Memory Brain: Structured Memory, Causal Event Log & Hybrid Top-K Retrieval

export function createMemoryEntry({ turn, kind, locationId, summary, importance = 0.6, tags = [], causeEventId = null }) {
  return {
    id: `mem-${turn}-${Math.random().toString(36).slice(2, 7)}`,
    turn,
    kind, // 'event' | 'fate' | 'npc' | 'foreshadow'
    locationId,
    summary,
    importance,
    tags,
    causeEventId
  };
}

export function retrieveRelevantMemories(memories, { queryText = '', locationId = '', currentTurn = 1, topK = 5 }) {
  if (!Array.isArray(memories) || memories.length === 0) return [];
  const tokens = queryText
    .toLowerCase()
    .split(/[\s,."'!?\-]+/)
    .filter(t => t.length >= 2);

  const scored = memories.map(mem => {
    const text = `${mem.summary} ${(mem.tags || []).join(' ')}`.toLowerCase();
    let keywordHits = 0;
    for (const tok of tokens) {
      if (text.includes(tok)) keywordHits += 1;
    }
    const keywordScore = tokens.length ? Math.min(1, keywordHits / Math.max(1, tokens.length)) : 0;
    const locScore = mem.locationId === locationId ? 0.25 : 0;
    const age = Math.max(0, currentTurn - (mem.turn || 1));
    const recency = mem.kind === 'fate' ? Math.max(0.4, 1 / (1 + age * 0.08)) : 1 / (1 + age * 0.15);
    const total = keywordScore * 0.4 + (mem.importance || 0.5) * 0.25 + recency * 0.15 + locScore * 0.2;
    return { mem, total };
  });

  return scored
    .sort((a, b) => b.total - a.total)
    .slice(0, topK)
    .map(s => s.mem);
}
