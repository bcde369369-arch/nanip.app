// Pure Long-Form Story Bible Engine (4-Layer Memory for 50~200+ Chapter Novels)
// Zero DOM dependencies — 100% deterministic & unit-testable.

export function createEmptyStoryBible() {
  return {
    canonPins: [],
    arcSummaries: [],
    chapterSummaries: [],
    characterStates: [],
    foreshadowing: [],
    worldChanges: []
  };
}

export function normalizeStoryBible(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyStoryBible();
  return {
    canonPins: Array.isArray(raw.canonPins) ? [...raw.canonPins] : [],
    arcSummaries: Array.isArray(raw.arcSummaries) ? [...raw.arcSummaries] : [],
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
      const voice = String(u.voice || '').trim();
      const subtext = String(u.subtext || '').trim();
      const idx = bible.characterStates.findIndex(c => c.name === name);
      if (idx >= 0) {
        bible.characterStates[idx] = {
          name,
          status: bible.characterStates[idx].status === '사망' ? '사망' : status,
          note: note || bible.characterStates[idx].note,
          voice: voice || bible.characterStates[idx].voice || '',
          subtext: subtext || bible.characterStates[idx].subtext || '',
          updatedChapter: chapterNo
        };
      } else {
        bible.characterStates.push({ name, status, note, voice, subtext, updatedChapter: chapterNo });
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

  return compressArcsIfNeeded(bible);
}

export function compressArcsIfNeeded(rawBible, arcSize = 10) {
  const bible = normalizeStoryBible(rawBible);
  if (bible.chapterSummaries.length < arcSize) return bible;

  const maxChapter = Math.max(...bible.chapterSummaries.map(s => s.chapterNo || 0));
  const completedArcs = Math.floor(maxChapter / arcSize);

  for (let arcNo = 1; arcNo <= completedArcs; arcNo++) {
    const startNo = (arcNo - 1) * arcSize + 1;
    const endNo = arcNo * arcSize;
    const slice = bible.chapterSummaries.filter(s => s.chapterNo >= startNo && s.chapterNo <= endNo);
    if (slice.length < Math.min(5, arcSize)) continue;

    const existing = bible.arcSummaries.find(a => a.arcNo === arcNo);
    if (existing && existing.chapterCount === slice.length) continue;

    // Pick first, middle, and climactic chapter highlights for compact 10-chapter arc memory
    const picks = [slice[0], slice[Math.floor(slice.length / 2)], slice[slice.length - 1]]
      .filter((v, i, arr) => v && arr.findIndex(x => x.chapterNo === v.chapterNo) === i);
    const condensed = picks.map(p => `${p.chapterNo}화:${p.summary.slice(0, 55)}`).join(' → ');
    const entry = {
      arcNo,
      range: `${startNo}~${endNo}화`,
      chapterCount: slice.length,
      summary: condensed
    };
    const idx = bible.arcSummaries.findIndex(a => a.arcNo === arcNo);
    if (idx >= 0) bible.arcSummaries[idx] = entry;
    else bible.arcSummaries.push(entry);
  }

  bible.arcSummaries.sort((a, b) => a.arcNo - b.arcNo);
  return bible;
}

const RAG_STOPWORDS = new Set([
  '그리고', '하지만', '그러나', '그래서', '그때', '다시', '모든', '자신', '그녀', '그들',
  '우리', '지금', '오늘', '여기', '저기', '이것', '저것', '위해', '통해', '대한', '것이다'
]);

export function retrieveRelevantPastChapters(rawBible, queryText = '', currentNo = 1, topK = 5) {
  const bible = normalizeStoryBible(rawBible);
  const cutoff = currentNo - 10;
  if (cutoff <= 1) return [];

  const older = bible.chapterSummaries.filter(s => s.chapterNo < cutoff);
  if (!older.length) return [];

  const tokens = (String(queryText || '').match(/[가-힣A-Za-z0-9]{2,}/g) || [])
    .map(t => t.replace(/(?:은|는|이|가|을|를|의|에|에서|으로|로|과|와|도|만)$/, ''))
    .filter(t => t.length >= 2 && !RAG_STOPWORDS.has(t));

  const uniqueTokens = [...new Set(tokens)];
  if (!uniqueTokens.length) return [];

  const scored = older
    .map(item => {
      const hay = `${item.title} ${item.summary}`;
      let score = 0;
      for (const tok of uniqueTokens) {
        if (hay.includes(tok)) score += tok.length >= 3 ? 3 : 2;
      }
      return { item, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.chapterNo - a.item.chapterNo)
    .slice(0, topK)
    .map(x => x.item);

  return scored.sort((a, b) => a.chapterNo - b.chapterNo);
}

export function buildLongFormContextPrompt(rawBible, chapters = [], currentIndex = 0, queryHint = '') {
  const bible = compressArcsIfNeeded(rawBible);
  const currentNo = currentIndex + 1;
  const sections = [];

  // Layer 0: Immutable Canon Pins (permanent across 1,000+ chapters)
  if (bible.canonPins.length) {
    sections.push(
      `[영구 고정 설정 (Canon Pin — 1,000화가 지나도 절대 위배 금지)]\n${bible.canonPins.map(p => `- ${p}`).join('\n')}`
    );
  }

  // Layer 1: 10-Chapter Arc Summaries (scales cleanly to 1,000+ chapters)
  const pastArcs = bible.arcSummaries.filter(a => a.arcNo * 10 < currentNo);
  if (pastArcs.length) {
    const arcSlice = pastArcs.slice(-20);
    sections.push(
      `[장편 권별 대요약 (10화 단위 압축 기억)]\n${arcSlice.map(a => `- ${a.arcNo}권(${a.range}): ${a.summary}`).join('\n')}`
    );
  }

  // Layer 2: Keyword RAG Recall from older chapters (10+ chapters ago)
  const currentContent = (chapters[currentIndex]?.content || '').trim();
  const prevChapter = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  const ragQuery = `${queryHint} ${currentContent.slice(-600)} ${(prevChapter?.content || '').slice(-400)}`;
  const recalled = retrieveRelevantPastChapters(bible, ragQuery, currentNo, 5);
  if (recalled.length) {
    sections.push(
      `[관련 과거 기억 자동 소환 (RAG)]\n${recalled.map(s => `- ${s.chapterNo}화(${s.title}): ${s.summary}`).join('\n')}`
    );
  }

  // Layer 3: Recent 10 chapters detailed summaries
  const recentSummaries = bible.chapterSummaries
    .filter(s => s.chapterNo < currentNo)
    .slice(-10);
  if (recentSummaries.length) {
    sections.push(
      `[최근 회차 상세 줄거리]\n${recentSummaries.map(s => `- ${s.chapterNo}화(${s.title}): ${s.summary}`).join('\n')}`
    );
  }

  // Layer 4: Character survival & state sheet (strict dead-character guard)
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

    const voiced = alive.filter(c => c.voice || c.subtext);
    if (voiced.length) {
      sections.push(
        `[🎭 캐릭터별 고유 말투 & 속내 규칙 — 대사 작성 시 캐릭터별 말투를 명확히 구분하세요]\n` +
        voiced.map(c => `- ${c.name}: 말투(${c.voice || '기본'})${c.subtext ? ` / 숨겨진 속내(${c.subtext})` : ''}`).join('\n')
      );
    }
  }

  // Layer 5: Unresolved foreshadowing & world changes
  const openClues = bible.foreshadowing.filter(f => !f.resolved);
  if (openClues.length) {
    sections.push(
      `[미해결 복선 목록 — 자연스럽게 암시하거나 적절한 시점에 회수하세요]\n${openClues.map(f => `- (${f.chapterNo || 1}화) ${f.text}`).join('\n')}`
    );
  }
  if (bible.worldChanges.length) {
    sections.push(`[세계관 주요 변화 기록]\n- ${bible.worldChanges.slice(-8).join('\n- ')}`);
  }

  // Layer 6: Immediate continuity anchor (end of previous chapter when starting a new chapter)
  if (!currentContent && prevChapter?.content?.trim()) {
    sections.push(
      `[직전 회차(${currentNo - 1}화 · ${prevChapter.title}) 마지막 장면 — 이 바로 뒤로 자연스럽게 이어 쓰세요]\n${prevChapter.content.trim().slice(-1500)}`
    );
  }

  return sections.join('\n\n');
}

export const TENSION_CURVES = {
  wave: {
    label: '🌊 정석 완급 (이완→위기→절정)',
    directive: '초반에는 차분한 분위기와 대사로 숨을 고른 뒤, 중반부터 불길한 징조와 갈등을 계단식으로 끌어올리고 후반에 강한 절정과 절단신공으로 마무리하세요.'
  },
  storm: {
    label: '🔥 폭풍 액션 (고긴장 연속)',
    directive: '첫 문장부터 숨 돌릴 틈 없는 위기와 격전으로 몰아붙이세요. 빠른 호흡, 연속된 공방, 치명적 변수와 역전으로 독자의 심박수를 끝까지 끌어올리세요.'
  },
  mystery: {
    label: '🕵️ 미스터리·복선 빌드업',
    directive: '직접적인 싸움보다 엇갈리는 증언, 숨겨진 단서, 인물들의 속내와 심리전에 집중하세요. 겉과 속이 다른 복선을 촘촘히 깔고 마지막에 소름 돋는 반전을 배치하세요.'
  },
  emotion: {
    label: '💔 감정·인물 심화',
    directive: '인물 간의 갈등, 과거의 상처, 신뢰와 배신의 미묘한 감정선을 깊은 대사와 시선·침묵 묘사로 섬세하게 파고들어 여운이 남게 쓰세요.'
  },
  cosmic: {
    label: '👁️ 코즈믹 호러 (이성 붕괴·인식 공포)',
    directive: '단순한 물리적 괴물 싸움보다 비유클리드적 기괴함, 이해할 수 없는 우주적 존재의 무관심, 주인공의 이성과 기억이 서서히 침식되는 서늘한 인식 공포와 무력한 경외감을 정통 러브크래프트식으로 극대화하세요.'
  }
};

export const CLIFFHANGER_STYLES = {
  twist: {
    label: '⚡ 충격 반전 컷',
    directive: '마지막 3문장은 사건을 절대 정리하지 말고, 믿었던 사실이 뒤집히거나 예상 밖의 배후·반전이 터지는 바로 그 찰나에 칼같이 끊으세요.'
  },
  crisis: {
    label: '🔥 절체절명 위기 컷',
    directive: '마지막 3문장은 치명적 공격이 날아들거나 퇴로가 완전히 끊기는 절체절명의 위기 직전에서 호흡을 멈추듯 칼같이 끊으세요.'
  },
  dialogue: {
    label: '💬 의미심장한 대사 컷',
    directive: '마지막 문장을 다음 화의 판도를 뒤흔들 서늘하고 의미심장한 한 줄 대사로 강렬하게 끊으세요. 그 뒤에 설명 문장을 붙이지 마세요.'
  },
  reveal: {
    label: '🎭 정체 폭로 컷',
    directive: '마지막 3문장에서 숨겨져 있던 인물의 진짜 정체, 비밀 능력, 또는 금기의 진실이 드러나는 순간에 칼같이 끊으세요.'
  },
  none: {
    label: '🌿 자연스러운 여운',
    directive: '강제 절단 대신 장면의 여운과 다음 행보를 암시하는 자연스러운 호흡으로 마무리하세요.'
  }
};

export function buildProseCraftDirective({
  cliffhangerStyle = 'twist',
  povCharacter = '',
  showDontTell = true,
  actNo = 0,
  lastChapterEnding = ''
} = {}) {
  const parts = [];

  if (showDontTell) {
    parts.push(
      `[🎨 Show, Don't Tell & 웹소설 호흡 리듬 규칙]\n` +
      `- "분노했다", "두려웠다", "긴장감이 감돌았다", "놀랐다" 같은 추상 감정 요약(Telling)을 금지하고, 굳어지는 턱뼈·떨리는 손끝·거친 숨소리·시선·행동·오감(소리·냄새·온도)으로 생생하게 보여주세요(Showing).\n` +
      `- 모바일 웹소설 가독성을 위해 전투·긴박·충격 구간은 1~2줄짜리 짧고 날카로운 단문 호흡으로 몰아치고, 세계관·심리 구간은 밀도 있는 서술로 완급을 조절하세요.`
    );
  }

  const cleanPov = String(povCharacter || '').trim();
  if (cleanPov) {
    parts.push(
      `[👁️ 시점 잠금(POV Lock) & 정보 비대칭 규칙 — 현재 시점 인물: ${cleanPov}]\n` +
      `- 이번 장면은 오직 '${cleanPov}'의 시선과 인식 안에서만 서술하세요.\n` +
      `- '${cleanPov}'가 직접 보거나 듣거나 추측할 수 없는 타인의 속마음이나 다른 장소의 사건을 전지적으로 서술하지 말고, 상대의 표정·어조·미세한 행동으로만 속내를 암시하세요.`
    );
  }

  const cleanEnding = String(lastChapterEnding || '').trim();
  if (cleanEnding && (actNo === 0 || actNo === 1)) {
    parts.push(
      `[🔗 이전 화 바통 터치(Scene Baton Pass)]\n` +
      `- 직전 화가 끊긴 바로 그 순간의 여파와 감정에서 자연스럽게 첫 문장을 이어받으세요. 앞 내용을 설명조로 다시 요약하지 마세요.\n` +
      `- 직전 화 마지막 대목: ${cleanEnding.slice(-360)}`
    );
  }

  const cliff = CLIFFHANGER_STYLES[cliffhangerStyle] || CLIFFHANGER_STYLES.twist;
  if (cliffhangerStyle !== 'none' && (actNo === 0 || actNo >= 4)) {
    parts.push(
      `[✂️ 화말 절단신공(Cliffhanger) 규칙 — ${cliff.label}]\n` +
      `- "그렇게 새로운 여정이 시작된다", "결의를 다졌다" 같은 맥빠진 마무리 요약 문장을 절대 쓰지 마세요.\n` +
      `- ${cliff.directive}`
    );
  }

  return parts.length ? `\n${parts.join('\n')}` : '';
}

const AI_CLICHE_PATTERNS = [
  '순간 정적이 흘렀다',
  '알 수 없는 기운',
  '심장이 두근거렸다',
  '인 듯했다',
  '형언할 수 없는'
];

export function runLocalConsistencyAudit(chapterText = '', rawBible = null) {
  const text = String(chapterText || '').trim();
  const bible = normalizeStoryBible(rawBible);
  const issues = [];
  let score = 100;

  // 1. Dead character reappearance check
  const deadChars = bible.characterStates.filter(c => c.status === '사망');
  for (const dc of deadChars) {
    if (!dc.name) continue;
    const hitRe = new RegExp(`${dc.name}[이가은는]\\s*(?:말했|말하|외쳤|외치|웃었|웃으|검을|공격|다가|나타|서\\s*있)`);
    if (hitRe.test(text)) {
      issues.push({
        severity: 'error',
        title: `사망 인물 재등장 의심: ${dc.name}`,
        detail: `기억장부에 '${dc.name}'은(는) ${dc.updatedChapter || '?'}화에서 사망 처리되어 있습니다. 회상 장면이 아니라면 수정이 필요합니다.`
      });
      score -= 22;
    }
  }

  // 2. AI cliché & repetition check
  const foundCliches = AI_CLICHE_PATTERNS.filter(p => text.includes(p));
  if (foundCliches.length >= 2) {
    issues.push({
      severity: 'warn',
      title: `AI 상투적 표현 감지 (${foundCliches.length}종)`,
      detail: `감지된 표현: ${foundCliches.join(', ')} — 감각적·구체적 행동 묘사로 바꾸면 필력이 확 올라갑니다.`
    });
    score -= foundCliches.length * 5;
  }

  // 3. Very short draft warning
  if (text.length > 0 && text.length < 400) {
    issues.push({
      severity: 'warn',
      title: '회차 분량 부족',
      detail: `현재 ${text.length}자입니다. [➕ 다음 장면 이어쓰기]나 [🔥 1만 자 풀 1화] 모드로 장면을 확장해 보세요.`
    });
    score -= 8;
  }

  return {
    score: Math.max(20, Math.min(100, score)),
    issues
  };
}

export function compileChaptersToText(chapters = []) {
  const list = (chapters || []).filter(c => (c?.content || '').trim().length > 0);
  if (!list.length) return '';
  if (list.length === 1) return list[0].content.trim();
  return list
    .map((c, idx) => `=== ${c.title || `제${idx + 1}화`} ===\n\n${c.content.trim()}`)
    .join('\n\n\n');
}

// One-Click Web-Novel Paragraph & Dialogue Formatter (v4.0.0)
export function formatWebNovelParagraphs(rawText = '') {
  let text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  // Normalize trailing spaces on each line
  text = text.split('\n').map(l => l.trim()).join('\n');
  // Put standalone dialogues on their own breathing paragraphs when glued to prose
  text = text.replace(/([.!?…다요까])\s*(["“][^"”\n]{2,}["”])/g, '$1\n\n$2');
  text = text.replace(/(["“][^"”\n]{2,}["”])\s*([^\s\n"“”])/g, '$1\n\n$2');
  // Collapse 3+ blank lines to clean double newline
  text = text.replace(/\n{3,}/g, '\n\n');
  // Ensure single newlines between regular paragraphs become clean double-line web-novel spacing
  const blocks = text.split(/\n+/).map(b => b.trim()).filter(Boolean);
  return blocks.join('\n\n');
}
