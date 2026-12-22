import { STAT_DEFS, ORIGINS, WORLDS, UPCOMING_WORLDS } from './worlds.js';
import {
  getStatMod,
  formatMod,
  loadWorldSave,
  clearWorldSave,
  createInitialState,
  inferStatFromText,
  rollD20Check,
  runDemoTurn,
  applyTurnResult,
  exportNovelSummary
} from './engine.js';
import { loadAISettings, saveAISettings, requestAITurn } from './ai.js';

let currentWorld = null;
let currentState = null;
let selectedEntryWorld = null;
let selectedOriginId = ORIGINS[0].id;
let selectedClass = ORIGINS[0].classes[0];
let allocatedStats = { ...ORIGINS[0].classes[0].stats };
let bonusPoints = 5;
let aiSettings = loadAISettings();
let isBusy = false;

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function updateAIBadge() {
  const btn = $('aiSettingsBtn');
  const label = $('aiModeLabel');
  if (aiSettings.mode === 'byok' && aiSettings.apiKey) {
    btn.classList.add('active-ai');
    label.textContent = `실시간 AI (${aiSettings.provider === 'gemini' ? 'Gemini' : 'OpenAI'})`;
  } else if (aiSettings.mode === 'server') {
    btn.classList.add('active-ai');
    label.textContent = '실시간 AI (서버)';
  } else {
    btn.classList.remove('active-ai');
    label.textContent = '스토리 엔진 (무료)';
  }
}

function renderLobby() {
  document.body.removeAttribute('data-theme');
  $('lobbyView').classList.remove('hidden');
  $('gameView').classList.add('hidden');
  $('backToLobbyBtn').classList.add('hidden');

  const grid = $('worldGrid');
  grid.innerHTML = '';

  for (const world of WORLDS) {
    const saved = loadWorldSave(world.id);
    const card = document.createElement('article');
    card.className = 'world-card';
    card.innerHTML = `
      <div>
        <div class="world-top">
          <span class="genre-tag ${world.theme}">${world.genreLabel}</span>
          ${saved ? `<span class="save-badge">저장됨 · Turn ${saved.turn}</span>` : ''}
        </div>
        <h3>${world.title}</h3>
        <p class="world-premise">${world.premise}</p>
        <div class="world-meta">
          <span class="meta-chip">5대 기원 크로스오버</span>
          <span class="meta-chip">🎲 D20 판정</span>
          <span class="meta-chip">자유입력 지원</span>
        </div>
      </div>
      <div class="world-actions">
        ${saved
          ? `<button class="btn btn-primary" data-continue="${world.id}">이어하기</button>
             <button class="btn btn-secondary" data-new="${world.id}">새로 난입</button>`
          : `<button class="btn btn-primary" data-new="${world.id}">세계관에 난입하기</button>`}
      </div>
    `;
    grid.appendChild(card);
  }

  for (const up of UPCOMING_WORLDS) {
    const card = document.createElement('article');
    card.className = 'world-card coming-soon';
    card.innerHTML = `
      <div>
        <div class="world-top">
          <span class="genre-tag">${up.genreLabel}</span>
          <span class="meta-chip">오픈 예정</span>
        </div>
        <h3>${up.title}</h3>
        <p class="world-premise">${up.premise}</p>
      </div>
      <div class="world-actions">
        <button class="btn btn-secondary" disabled>준비 중</button>
      </div>
    `;
    grid.appendChild(card);
  }

  grid.querySelectorAll('[data-continue]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = WORLDS.find(w => w.id === btn.dataset.continue);
      const saved = loadWorldSave(world.id);
      if (world && saved) enterGame(world, saved);
    });
  });

  grid.querySelectorAll('[data-new]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = WORLDS.find(w => w.id === btn.dataset.new);
      if (world) openEntryModal(world);
    });
  });
}

function selectClassPreset(cls) {
  selectedClass = cls;
  allocatedStats = { ...cls.stats };
  bonusPoints = 5;
  renderStatAllocator();
}

function renderOriginTabs() {
  const box = $('originTabs');
  box.innerHTML = '';
  for (const origin of ORIGINS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `origin-tab ${origin.id === selectedOriginId ? 'active' : ''}`;
    btn.textContent = origin.label;
    btn.addEventListener('click', () => {
      selectedOriginId = origin.id;
      selectClassPreset(origin.classes[0]);
      renderOriginTabs();
      renderClassOptions();
    });
    box.appendChild(btn);
  }
}

function renderClassOptions() {
  const origin = ORIGINS.find(o => o.id === selectedOriginId) || ORIGINS[0];
  const roleList = $('roleOptions');
  roleList.innerHTML = '';
  for (const cls of origin.classes) {
    const div = document.createElement('div');
    div.className = `role-option ${cls.id === selectedClass.id ? 'selected' : ''}`;
    const topStats = STAT_DEFS
      .map(s => ({ name: s.name, val: cls.stats[s.key] }))
      .sort((a, b) => b.val - a.val)
      .slice(0, 2)
      .map(s => `${s.name} ${s.val}`)
      .join(' · ');
    div.innerHTML = `
      <strong>${cls.name}</strong>
      <span>${cls.desc} (특화: ${topStats})</span>
    `;
    div.addEventListener('click', () => {
      selectClassPreset(cls);
      renderClassOptions();
    });
    roleList.appendChild(div);
  }
}

function renderStatAllocator() {
  $('bonusPointsBadge').textContent = `남은 포인트: ${bonusPoints}`;
  const box = $('statAllocator');
  box.innerHTML = '';
  for (const def of STAT_DEFS) {
    const base = selectedClass.stats[def.key];
    const current = allocatedStats[def.key];
    const row = document.createElement('div');
    row.className = 'alloc-row';
    row.innerHTML = `
      <span class="alloc-label">${def.name}<small>${def.key}</small></span>
      <div class="alloc-ctrl">
        <button type="button" class="alloc-btn" data-minus="${def.key}" ${current <= base ? 'disabled' : ''}>-</button>
        <span class="alloc-val">${current}</span>
        <button type="button" class="alloc-btn" data-plus="${def.key}" ${bonusPoints <= 0 || current >= 20 ? 'disabled' : ''}>+</button>
      </div>
    `;
    row.querySelector('[data-minus]').addEventListener('click', () => {
      if (allocatedStats[def.key] > base) {
        allocatedStats[def.key] -= 1;
        bonusPoints += 1;
        renderStatAllocator();
      }
    });
    row.querySelector('[data-plus]').addEventListener('click', () => {
      if (bonusPoints > 0 && allocatedStats[def.key] < 20) {
        allocatedStats[def.key] += 1;
        bonusPoints -= 1;
        renderStatAllocator();
      }
    });
    box.appendChild(row);
  }
}

function openEntryModal(world) {
  selectedEntryWorld = world;
  selectedOriginId = world.theme === 'murim' ? 'murim' : world.id === 'neo-kangho-rift' ? 'robot' : 'fantasy';
  const origin = ORIGINS.find(o => o.id === selectedOriginId) || ORIGINS[0];
  selectClassPreset(origin.classes[0]);

  $('entryWorldTitle').textContent = world.title;
  $('entryWorldPremise').textContent = world.premise;
  $('playerNameInput').value = localStorage.getItem('nanip_last_name') || '';

  renderOriginTabs();
  renderClassOptions();
  renderStatAllocator();

  $('entryModal').classList.remove('hidden');
  $('playerNameInput').focus();
}

function closeEntryModal() {
  $('entryModal').classList.add('hidden');
}

function enterGame(world, state) {
  currentWorld = world;
  currentState = state;
  document.body.setAttribute('data-theme', world.theme);
  $('lobbyView').classList.add('hidden');
  $('gameView').classList.remove('hidden');
  $('backToLobbyBtn').classList.remove('hidden');
  renderGame();
}

function renderGame() {
  if (!currentWorld || !currentState) return;
  const w = currentWorld;
  const s = currentState;

  $('gameWorldTitle').textContent = w.title;
  $('gamePlayerMeta').textContent = `${s.playerName} (${s.originName || '이방인'} · ${s.roleName}) · Turn ${s.turn}`;

  // Divergence
  $('divergencePercent').textContent = `${s.divergence}%`;
  $('divergenceBar').style.width = `${s.divergence}%`;
  $('divergenceStatus').textContent =
    s.divergence >= 75 ? '원작 붕괴 임박' : s.divergence >= 40 ? '세계선 변동 중' : '원작 유지 중';

  // HP / MP
  const maxHp = s.maxHp || 100;
  const maxMp = s.maxMp || 100;
  $('hpVal').textContent = `${s.hp} / ${maxHp}`;
  $('hpBar').style.width = `${Math.round((s.hp / maxHp) * 100)}%`;
  $('mpName').textContent = w.mpLabel;
  $('mpVal').textContent = `${s.mp} / ${maxMp}`;
  $('mpBar').style.width = `${Math.round((s.mp / maxMp) * 100)}%`;

  // Omni 6 Stats
  $('originBadge').textContent = s.originName || '통합';
  const statGrid = $('omniStatGrid');
  statGrid.innerHTML = STAT_DEFS.map(def => {
    const val = s.stats?.[def.key] ?? 10;
    const mod = formatMod(getStatMod(val));
    return `
      <div class="omni-stat-cell" title="${def.desc}">
        <span class="omni-stat-name">${def.name}</span>
        <span class="omni-stat-val">${val}</span><span class="omni-stat-mod">${mod}</span>
      </div>
    `;
  }).join('');

  // NPCs
  const npcBox = $('npcList');
  npcBox.innerHTML = '';
  for (const npc of s.npcs) {
    const div = document.createElement('div');
    div.className = 'npc-item';
    div.innerHTML = `
      <div class="npc-head">
        <span class="npc-name">${npc.name}</span>
        <span class="npc-role">신뢰 ${npc.trust}%</span>
      </div>
      <div class="bar-track"><div class="bar-fill npc" style="width:${npc.trust}%"></div></div>
    `;
    npcBox.appendChild(div);
  }

  // Inventory
  const inv = $('inventoryList');
  inv.innerHTML = s.inventory.length
    ? s.inventory.map(item => `<span class="item-chip">${escapeHtml(item)}</span>`).join('')
    : '<span class="npc-role">소지품 없음</span>';

  // Omen
  $('omenText').textContent = s.currentOmen;

  // Story Feed
  const feed = $('storyFeed');
  feed.innerHTML = '';
  for (const entry of s.log) {
    const wrap = document.createElement('div');
    wrap.className = 'entry';
    if (entry.type === 'narrator') {
      wrap.classList.add('entry-narrator');
      wrap.innerHTML = `<span class="entry-turn-tag">SCENE ${entry.turn || 1}</span><div>${escapeHtml(entry.text)}</div>`;
    } else if (entry.type === 'player') {
      wrap.classList.add('entry-player');
      wrap.textContent = entry.text;
    } else if (entry.type === 'dice') {
      const r = entry.roll;
      wrap.classList.add('entry-dice', r.outcome);
      wrap.innerHTML = `
        <div class="dice-left">
          <div class="dice-die">${r.d20}</div>
          <div class="dice-detail">
            <strong>🎲 ${escapeHtml(r.statName)}(${r.statKey}) D20 판정</strong>
            <span>주사위 ${r.d20} ${formatMod(r.mod)} = <b>${r.total}</b> (목표 DC ${r.dc})</span>
          </div>
        </div>
        <span class="dice-outcome">${escapeHtml(r.outcomeLabel)}</span>
      `;
    } else if (entry.type === 'system') {
      wrap.classList.add('entry-system');
      wrap.innerHTML = entry.deltas
        .map(d => `<span class="delta-badge delta-${d.kind}">${escapeHtml(d.label)}</span>`)
        .join('');
    }
    feed.appendChild(wrap);
  }
  feed.scrollTop = feed.scrollHeight;

  // Action Deck vs Ending Card
  if (s.isEnding) {
    $('actionDeck').classList.add('hidden');
    $('endingCard').classList.remove('hidden');
    $('endingTitle').textContent = s.endingTitle;
    $('endingSummary').textContent = `최종 원작 이탈률 ${s.divergence}% · 총 ${s.turn}턴 만에 당신만의 결말을 완성했습니다.`;
  } else {
    $('endingCard').classList.add('hidden');
    $('actionDeck').classList.remove('hidden');

    const choicesBox = $('choicesList');
    choicesBox.innerHTML = '';
    s.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.disabled = isBusy;
      btn.innerHTML = `
        <span>${idx + 1}. ${escapeHtml(choice.text)}</span>
        ${choice.hint ? `<span class="choice-hint">${escapeHtml(choice.hint)}</span>` : ''}
      `;
      btn.addEventListener('click', () => handleAction(choice.text, choice));
      choicesBox.appendChild(btn);
    });

    $('freeInput').disabled = isBusy;
    $('freeSubmitBtn').disabled = isBusy;
    $('freeSubmitBtn').textContent = isBusy ? '🎲 판정 중...' : '🎲 난입 실행';
  }
}

async function handleAction(actionText, choiceMeta = null) {
  if (isBusy || !actionText.trim()) return;
  isBusy = true;
  renderGame();

  const inferred = inferStatFromText(actionText);
  const statKey = choiceMeta?.stat || inferred.stat;
  const dc = choiceMeta?.dc || inferred.dc;
  const roll = rollD20Check(currentState.stats, statKey, dc);

  try {
    let result = null;
    if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
      try {
        result = await requestAITurn(currentWorld, currentState, actionText, aiSettings, roll);
      } catch (err) {
        showToast(`실시간 AI 연결 실패 → 스토리 엔진으로 자동 전환 (${err.message})`);
      }
    }
    if (!result) {
      await new Promise(r => setTimeout(r, 340));
      result = runDemoTurn(currentWorld, currentState, actionText, choiceMeta, roll);
    }
    currentState = applyTurnResult(currentState, currentWorld, actionText, result, roll);
  } finally {
    isBusy = false;
    $('freeInput').value = '';
    renderGame();
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function initEvents() {
  $('brandBtn').addEventListener('click', renderLobby);
  $('backToLobbyBtn').addEventListener('click', renderLobby);

  const heroAiBtn = $('heroAiBtn');
  if (heroAiBtn) {
    heroAiBtn.addEventListener('click', () => $('aiSettingsBtn').click());
  }

  const heroRollBtn = $('heroRollBtn');
  if (heroRollBtn) {
    heroRollBtn.addEventListener('click', () => {
      const n = Math.floor(Math.random() * 20) + 1;
      const msg =
        n === 20
          ? '크리티컬 대성공! 오늘 어떤 세계관도 지배할 운명입니다.'
          : n === 1
          ? '크리티컬 대실패! 파란만장한 하드코어 전개가 기다립니다.'
          : n >= 14
          ? '상승 기류! 원작을 뒤틀기에 완벽한 타이밍입니다.'
          : '변수의 조짐. 전략적인 선택이 운명을 가릅니다.';
      $('heroDiceCaption').innerHTML = `<strong>D20 · ${n}</strong> ${msg}`;
    });
  }

  $('closeEntryModal').addEventListener('click', closeEntryModal);
  $('entryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selectedEntryWorld) return;
    const name = $('playerNameInput').value.trim() || '이방인';
    localStorage.setItem('nanip_last_name', name);
    const state = createInitialState(selectedEntryWorld, name, selectedClass, allocatedStats);
    closeEntryModal();
    enterGame(selectedEntryWorld, state);
  });

  $('freeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('freeInput').value.trim();
    if (val) handleAction(val, null);
  });

  $('resetWorldBtn').addEventListener('click', () => {
    if (!currentWorld) return;
    clearWorldSave(currentWorld.id);
    openEntryModal(currentWorld);
  });

  $('copyLogBtn').addEventListener('click', async () => {
    if (!currentWorld || !currentState) return;
    const text = exportNovelSummary(currentWorld, currentState);
    try {
      await navigator.clipboard.writeText(text);
      showToast('주사위 기록이 포함된 외전 소설 로그가 복사되었습니다!');
    } catch {
      showToast('복사에 실패했습니다. 브라우저 권한을 확인해 주세요.');
    }
  });

  $('endingCopyBtn').addEventListener('click', () => $('copyLogBtn').click());
  $('endingRestartBtn').addEventListener('click', () => {
    clearWorldSave(currentWorld.id);
    openEntryModal(currentWorld);
  });
  $('endingLobbyBtn').addEventListener('click', renderLobby);

  // AI Settings Modal
  $('aiSettingsBtn').addEventListener('click', () => {
    $('aiModeSelect').value = aiSettings.mode;
    $('aiProviderSelect').value = aiSettings.provider;
    $('aiApiKeyInput').value = aiSettings.apiKey || '';
    toggleByokFields();
    $('aiModal').classList.remove('hidden');
  });

  $('closeAiModal').addEventListener('click', () => $('aiModal').classList.add('hidden'));
  $('aiModeSelect').addEventListener('change', toggleByokFields);

  $('aiForm').addEventListener('submit', (e) => {
    e.preventDefault();
    aiSettings = {
      mode: $('aiModeSelect').value,
      provider: $('aiProviderSelect').value,
      apiKey: $('aiApiKeyInput').value.trim(),
      model: $('aiProviderSelect').value === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'
    };
    saveAISettings(aiSettings);
    updateAIBadge();
    $('aiModal').classList.add('hidden');
    showToast('AI 설정이 저장되었습니다.');
  });
}

function toggleByokFields() {
  const isByok = $('aiModeSelect').value === 'byok';
  $('byokFields').classList.toggle('hidden', !isByok);
}

function initPWA() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  let deferredPrompt = null;
  const installBtn = $('installAppBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add('hidden');
    if (choice.outcome === 'accepted') {
      showToast('난입(NANIP) 앱이 설치되었습니다!');
    }
  });

  window.addEventListener('appinstalled', () => {
    installBtn.classList.add('hidden');
  });
}

initEvents();
initPWA();
updateAIBadge();
renderLobby();
