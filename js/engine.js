const SAVE_PREFIX = 'nanip_save_v1_';

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function loadWorldSave(worldId) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + worldId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveWorldState(state) {
  localStorage.setItem(SAVE_PREFIX + state.worldId, JSON.stringify(state));
}

export function clearWorldSave(worldId) {
  localStorage.removeItem(SAVE_PREFIX + worldId);
}

export function createInitialState(world, playerName, role) {
  return {
    worldId: world.id,
    playerName: playerName.trim() || '이방인',
    roleId: role.id,
    roleName: role.name,
    turn: 1,
    hp: role.hp,
    mp: role.mp,
    divergence: 8,
    npcs: world.npcs.map(n => ({ ...n })),
    inventory: [...role.items],
    currentOmen: world.originalFate,
    choices: world.initialChoices,
    isEnding: false,
    endingTitle: '',
    log: [
      {
        type: 'narrator',
        turn: 1,
        text: world.opening(playerName.trim() || '이방인', role)
      }
    ]
  };
}

function detectTagFromFreeText(text) {
  if (/공격|싸운|벤다|검|때린|막아|제압|전투|덮친/.test(text)) return 'fight';
  if (/마법|내공|결계|치유|전력|해킹|룬|기술/.test(text)) return 'magic';
  if (/경고|알린|미래|원작|예언|폭로|말한다/.test(text)) return 'warn';
  if (/설득|협상|대화|신뢰|동맹|합석|진정/.test(text)) return 'trust';
  if (/조사|살핀|숨어|증거|함정|거짓|우회/.test(text)) return 'scheme';
  return 'custom';
}

export function runDemoTurn(world, state, actionText, choiceTag = null) {
  const beatIndex = Math.min(state.turn - 1, world.beats.length - 1);
  const beat = world.beats[beatIndex];
  const tag = choiceTag || detectTagFromFreeText(actionText);

  const isFinalTurn =
    tag === 'true_end' ||
    tag === 'wild_end' ||
    tag === 'escape_end' ||
    state.turn >= world.beats.length + 1 ||
    state.divergence >= 95;

  if (isFinalTurn) {
    let endingTitle = '세계선을 뒤튼 난입자';
    let narrative = '';
    if (tag === 'true_end' || state.divergence >= 70) {
      endingTitle = '원작 파괴자 · 숨겨진 진엔딩';
      narrative = `${state.playerName}의 마지막 선택이 원작의 비극적인 결말을 완전히 지워냈다.\n\n"${actionText}"\n\n${state.npcs[0].name}은(는) 믿기지 않는다는 듯 미소 지으며 당신에게 손을 내민다. 원작에서는 결코 기록되지 않았던 새로운 새벽이 밝아온다. 이제 이 소설의 진짜 주인공은 당신이다.`;
    } else if (tag === 'wild_end') {
      endingTitle = '이단의 개척자 · 폭주 엔딩';
      narrative = `당신은 원작의 법칙마저 부수고 스스로 새로운 질서의 중심에 섰다.\n\n"${actionText}"\n\n${state.npcs[0].name}과(와) ${state.npcs[1].name} 모두 압도된 시선으로 당신을 바라본다. 이 세계는 이제 누구도 예측할 수 없는 전혀 다른 이야기로 흘러가기 시작한다.`;
    } else {
      endingTitle = '운명의 목격자 · 생존 엔딩';
      narrative = `치열한 밤을 지나 당신은 핵심 인물들과 함께 절체절명의 위기를 벗어났다.\n\n"${actionText}"\n\n비록 모든 수수께끼가 풀린 것은 아니지만, 원작의 파멸은 분명히 막아냈다. 다음 장에서 또 어떤 운명이 당신을 기다리고 있을까.`;
    }

    return {
      narrative,
      hpDelta: 0,
      mpDelta: 0,
      divergenceDelta: Math.max(10, 100 - state.divergence),
      npcTrustDelta: [{ id: state.npcs[0].id, delta: 15 }],
      newItem: '세계선 변동의 증표',
      omen: '원작의 운명이 완전히 재작성되었습니다.',
      choices: [],
      isEnding: true,
      endingTitle
    };
  }

  const baseNarrative = beat.events[tag] || beat.events.custom;
  const customPrefix =
    choiceTag === null
      ? `[${state.playerName}의 자유 난입] "${actionText}"\n\n`
      : '';

  let hpDelta = 0;
  let mpDelta = -5;
  let divergenceDelta = 16;
  let npc0Delta = 8;
  let npc1Delta = 4;
  let newItem = '';

  if (tag === 'fight' || tag === 'sacrifice') {
    hpDelta = -12;
    mpDelta = -10;
    divergenceDelta = 24;
    npc0Delta = 16;
    newItem = state.turn === 2 ? '전리품 인장' : '';
  } else if (tag === 'magic') {
    hpDelta = -4;
    mpDelta = -18;
    divergenceDelta = 22;
    npc0Delta = 12;
    npc1Delta = 8;
  } else if (tag === 'warn' || tag === 'persuade') {
    divergenceDelta = 26;
    npc0Delta = 14;
    npc1Delta = 6;
  } else if (tag === 'trust' || tag === 'coop') {
    hpDelta = 5;
    mpDelta = 0;
    divergenceDelta = 18;
    npc0Delta = 12;
    npc1Delta = 14;
  } else if (tag === 'investigate' || tag === 'scheme') {
    mpDelta = -8;
    divergenceDelta = 20;
    npc1Delta = 10;
    newItem = state.turn === 1 ? '암호 쪽지' : '핵심 단서';
  }

  return {
    narrative: `${customPrefix}${baseNarrative}`,
    hpDelta,
    mpDelta,
    divergenceDelta,
    npcTrustDelta: [
      { id: state.npcs[0].id, delta: npc0Delta },
      { id: state.npcs[1].id, delta: npc1Delta }
    ],
    newItem,
    omen: beat.omen,
    choices: beat.choices,
    isEnding: false,
    endingTitle: ''
  };
}

export function applyTurnResult(state, world, actionText, result) {
  const next = structuredClone(state);
  next.log.push({ type: 'player', text: actionText });

  const deltas = [];
  if (result.hpDelta) {
    next.hp = clamp(next.hp + result.hpDelta, 0, 100);
    deltas.push({ label: `체력 ${result.hpDelta > 0 ? '+' : ''}${result.hpDelta}`, kind: result.hpDelta > 0 ? 'pos' : 'neg' });
  }
  if (result.mpDelta) {
    next.mp = clamp(next.mp + result.mpDelta, 0, 100);
    deltas.push({ label: `${world.mpLabel} ${result.mpDelta > 0 ? '+' : ''}${result.mpDelta}`, kind: result.mpDelta > 0 ? 'pos' : 'neg' });
  }
  if (result.divergenceDelta) {
    next.divergence = clamp(next.divergence + result.divergenceDelta, 0, 100);
    deltas.push({ label: `원작 이탈 +${result.divergenceDelta}%`, kind: 'div' });
  }
  if (Array.isArray(result.npcTrustDelta)) {
    for (const change of result.npcTrustDelta) {
      const npc = next.npcs.find(n => n.id === change.id);
      if (npc && change.delta) {
        npc.trust = clamp(npc.trust + change.delta, 0, 100);
        deltas.push({
          label: `${npc.name} 신뢰 ${change.delta > 0 ? '+' : ''}${change.delta}`,
          kind: change.delta > 0 ? 'pos' : 'neg'
        });
      }
    }
  }
  if (result.newItem && !next.inventory.includes(result.newItem)) {
    next.inventory.push(result.newItem);
    deltas.push({ label: `아이템 획득: ${result.newItem}`, kind: 'pos' });
  }

  if (deltas.length > 0) {
    next.log.push({ type: 'system', deltas });
  }

  next.turn += 1;
  next.currentOmen = result.omen || next.currentOmen;
  next.log.push({
    type: 'narrator',
    turn: next.turn,
    text: result.narrative
  });

  if (next.hp <= 0) {
    next.isEnding = true;
    next.endingTitle = '쓰러진 난입자 · 배드 엔딩';
    next.choices = [];
  } else if (result.isEnding) {
    next.isEnding = true;
    next.endingTitle = result.endingTitle || '새로운 운명의 주인공';
    next.choices = [];
  } else {
    next.choices = Array.isArray(result.choices) && result.choices.length > 0
      ? result.choices
      : world.beats[world.beats.length - 1].choices;
  }

  saveWorldState(next);
  return next;
}

export function exportNovelSummary(world, state) {
  const lines = [
    `[난입(NANIP) 외전 기록]`,
    `세계관: ${world.title}`,
    `주인공: ${state.playerName} (${state.roleName})`,
    `최종 원작 이탈률: ${state.divergence}% | 엔딩: ${state.endingTitle || '진행 중'}`,
    `----------------------------------------`
  ];
  for (const entry of state.log) {
    if (entry.type === 'player') {
      lines.push(`\n▶ [선택] ${entry.text}`);
    } else if (entry.type === 'narrator') {
      lines.push(`\n${entry.text}`);
    }
  }
  lines.push(`\n----------------------------------------\n나도 소설 속으로 난입하기 👉 https://nanip.app`);
  return lines.join('\n');
}
