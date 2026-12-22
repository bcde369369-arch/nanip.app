import { WORLDS, UPCOMING_WORLDS } from './worlds.js';
import {
  loadWorldSave,
  clearWorldSave,
  createInitialState,
  runDemoTurn,
  applyTurnResult,
  exportNovelSummary
} from './engine.js';
import { loadAISettings, saveAISettings, requestAITurn } from './ai.js';

let currentWorld = null;
let currentState = null;
let selectedEntryWorld = null;
let selectedRoleId = null;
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
          <span class="meta-chip">역할 ${world.roles.length}종</span>
          <span class="meta-chip">주요 인물 ${world.npcs.length}명</span>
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

function openEntryModal(world) {
  selectedEntryWorld = world;
  selectedRoleId = world.roles[0].id;
  $('entryWorldTitle').textContent = world.title;
  $('entryWorldPremise').textContent = world.premise;
  $('playerNameInput').value = localStorage.getItem('nanip_last_name') || '';

  const roleList = $('roleOptions');
  roleList.innerHTML = '';
  for (const role of world.roles) {
    const div = document.createElement('div');
    div.className = `role-option ${role.id === selectedRoleId ? 'selected' : ''}`;
    div.innerHTML = `
      <strong>${role.name}</strong>
      <span>${role.desc} (체력 ${role.hp} · ${world.mpLabel} ${role.mp})</span>
    `;
    div.addEventListener('click', () => {
      selectedRoleId = role.id;
      roleList.querySelectorAll('.role-option').forEach(el => el.classList.remove('selected'));
      div.classList.add('selected');
    });
    roleList.appendChild(div);
  }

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
  $('gamePlayerMeta').textContent = `${s.playerName} (${s.roleName}) · Turn ${s.turn}`;

  // Divergence
  $('divergencePercent').textContent = `${s.divergence}%`;
  $('divergenceBar').style.width = `${s.divergence}%`;
  $('divergenceStatus').textContent =
    s.divergence >= 75 ? '원작 붕괴 임박' : s.divergence >= 40 ? '세계선 변동 중' : '원작 유지 중';

  // Stats
  $('hpVal').textContent = `${s.hp} / 100`;
  $('hpBar').style.width = `${s.hp}%`;
  $('mpName').textContent = w.mpLabel;
  $('mpVal').textContent = `${s.mp} / 100`;
  $('mpBar').style.width = `${s.mp}%`;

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
    ? s.inventory.map(item => `<span class="item-chip">${item}</span>`).join('')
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
      btn.addEventListener('click', () => handleAction(choice.text, choice.tag || null));
      choicesBox.appendChild(btn);
    });

    $('freeInput').disabled = isBusy;
    $('freeSubmitBtn').disabled = isBusy;
    $('freeSubmitBtn').textContent = isBusy ? '전개 중...' : '난입 실행';
  }
}

async function handleAction(actionText, choiceTag = null) {
  if (isBusy || !actionText.trim()) return;
  isBusy = true;
  renderGame();

  try {
    let result = null;
    if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
      try {
        result = await requestAITurn(currentWorld, currentState, actionText, aiSettings);
      } catch (err) {
        showToast(`실시간 AI 연결 실패 → 스토리 엔진으로 자동 전환 (${err.message})`);
      }
    }
    if (!result) {
      await new Promise(r => setTimeout(r, 320));
      result = runDemoTurn(currentWorld, currentState, actionText, choiceTag);
    }
    currentState = applyTurnResult(currentState, currentWorld, actionText, result);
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

  $('closeEntryModal').addEventListener('click', closeEntryModal);
  $('entryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selectedEntryWorld) return;
    const name = $('playerNameInput').value.trim() || '이방인';
    localStorage.setItem('nanip_last_name', name);
    const role = selectedEntryWorld.roles.find(r => r.id === selectedRoleId) || selectedEntryWorld.roles[0];
    const state = createInitialState(selectedEntryWorld, name, role);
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
      showToast('내가 만든 외전 소설 로그가 클립보드에 복사되었습니다!');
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
