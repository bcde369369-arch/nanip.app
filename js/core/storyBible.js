// Pure Long-Form Story Bible Engine (4-Layer Memory for 50~200+ Chapter Novels)
// Zero DOM dependencies — 100% deterministic & unit-testable.

export function createEmptyStoryBible() {
  return {
    chapterSummaries: [],
    characterStates: [],
    foreshadowing: [],
    worldChanges: []
  };
}

export function normalizeStoryBible(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyStoryBible();
  return {
    chapterSummaries: Array.isArray(raw.chapterSummaries) ? [...raw.chapterSummaries] : [],
    characterStates: Array.isArray(raw.characterStates) ? [...raw.characterStates] : [],
    foreshadowing: Array.isArray(raw.foreshadowing) ? [...raw.foreshadowing] : [],
    worldChanges: Array.isArray(raw.worldChanges) ? [...raw.worldChanges] : []
  };
}

export function mergeChapterMemoryIntoBible(prevBible, chapterNo, chapterTitle, extracted = {}) {
  const bible = normalizeStoryBible(prevBible);

  // 1. Upsert chapter summary
  const summaryText = String(extracted.summary || '').trim();
  if (summaryText) {
    const idx = bible.chapterSummaries.findIndex(s => s.chapterNo === chapterNo);
    const entry = { chapterNo, title: chapterTitle || `제${chapterNo}화`, summary: summaryText };
    if (idx >= 0) bible.chapterSummaries[idx] = entry;
    else bible.chapterSummaries.push(entry);
    bible.chapterSummaries.sort((a, b) => a.chapterNo - b.chapterNo);
  }

  // 2. Upsert character states (preserve death irreversibility unless explicitly overridden later)
  if (Array.isArray(extracted.characterUpdates)) {
    for (const u of extracted.characterUpdates) {
      const name = String(u?.name || '').trim();
      if (!name) continue;
      const status = ['생존', '부상', '실종', '사망'].includes(u.status) ? u.status : '생존';
      const note = String(u.note || '').trim();
      const idx = bible.characterStates.findIndex(c => c.name === name);
      if (idx >= 0) {
        bible.characterStates[idx] = {
          name,
          status: bible.characterStates[idx].status === '사망' ? '사망' : status,
          note: note || bible.characterStates[idx].note,
          updatedChapter: chapterNo
        };
      } else {
        bible.characterStates.push({ name, status, note, updatedChapter: chapterNo });
      }
    }
  }

  // 3. Mark resolved foreshadowing clues
  if (Array.isArray(extracted.resolvedClues)) {
    for (const clue of extracted.resolvedClues) {
      const clean = String(clue || '').trim();
      if (!clean) continue;
      for (const item of bible.foreshadowing) {
        if (item.text === clean || item.text.includes(clean) || clean.includes(item.text)) {
          item.resolved = true;
          item.resolvedChapter = chapterNo;
        }
      }
    }
  }

  // 4. Add new foreshadowing clues (deduped)
  if (Array.isArray(extracted.newForeshadowing)) {
    for (const f of extracted.newForeshadowing) {
      const clean = String(f || '').trim();
      if (!clean) continue;
      if (!bible.foreshadowing.some(item => item.text === clean)) {
        bible.foreshadowing.push({ text: clean, resolved: false, chapterNo });
      }
    }
  }

  // 5. Append unique world changes (cap at 15 most recent)
  if (Array.isArray(extracted.worldChanges)) {
    for (const wc of extracted.worldChanges) {
      const clean = String(wc || '').trim();
      if (clean && !bible.worldChanges.includes(clean)) {
        bible.worldChanges.push(clean);
      }
    }
    if (bible.worldChanges.length > 15) {
      bible.worldChanges = bible.worldChanges.slice(-15);
    }
  }

  return bible;
}

export function buildLongFormContextPrompt(rawBible, chapters = [], currentIndex = 0) {
  const bible = normalizeStoryBible(rawBible);
  const currentNo = currentIndex + 1;
  const sections = [];

  // Layer 1: Compressed past episode summaries (before current chapter)
  const pastSummaries = bible.chapterSummaries.filter(s => s.chapterNo < currentNo);
  if (pastSummaries.length) {
    const recent = pastSummaries.slice(-15);
    const lines = recent.map(s => `- ${s.chapterNo}화(${s.title}): ${s.summary}`);
    sections.push(`[장편 줄거리 기억 (1화~${currentNo - 1}화 핵심 요약)]\n${lines.join('\n')}`);
  }

  // Layer 2: Character survival & state sheet (strict dead-character guard)
  if (bible.characterStates.length) {
    const dead = bible.characterStates.filter(c => c.status === '사망');
    const alive = bible.characterStates.filter(c => c.status !== '사망');
    const lines = [];
    if (alive.length) {
      lines.push(...alive.map(c => `- ${c.name} [${c.status}]: ${c.note || '특이사항 없음'}`));
    }
    if (dead.length) {
      lines.push(
        `※ 절대 재등장 금지 (이미 사망한 인물): ${dead.map(c => `${c.name}(${c.updatedChapter || '?'}화 사망)`).join(', ')}`
      );
    }
    sections.push(`[인물 생존 · 상태 장부]\n${lines.join('\n')}`);
  }

  // Layer 3: Unresolved foreshadowing & world changes
  const openClues = bible.foreshadowing.filter(f => !f.resolved);
  if (openClues.length) {
    sections.push(
      `[미해결 복선 목록 — 자연스럽게 암시하거나 적절한 시점에 회수하세요]\n${openClues.map(f => `- (${f.chapterNo || 1}화) ${f.text}`).join('\n')}`
    );
  }
  if (bible.worldChanges.length) {
    sections.push(`[세계관 주요 변화 기록]\n- ${bible.worldChanges.slice(-6).join('\n- ')}`);
  }

  // Layer 4: Immediate continuity anchor (end of previous chapter when starting a new chapter)
  const currentContent = (chapters[currentIndex]?.content || '').trim();
  const prevChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  if (!currentContent && prevChapter?.content?.trim()) {
    sections.push(
      `[직전 회차(${currentNo - 1}화 · ${prevChapter.title}) 마지막 장면 — 이 바로 뒤로 자연스럽게 이어 쓰세요]\n${prevChapter.content.trim().slice(-1500)}`
    );
  }

  return sections.join('\n\n');
}

export function compileChaptersToText(chapters = []) {
  const list = (chapters || []).filter(c => (c?.content || '').trim().length > 0);
  if (!list.length) return '';
  if (list.length === 1) return list[0].content.trim();
  return list
    .map((c, idx) => `=== ${c.title || `제${idx + 1}화`} ===\n\n${c.content.trim()}`)
    .join('\n\n\n');
}
