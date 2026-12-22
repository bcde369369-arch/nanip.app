import { STAT_DEFS } from './worlds.js';

const SAVE_PREFIX = 'nanip_save_v2_';

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function getStatMod(score) {
  return Math.floor((score - 10) / 2);
}

export function formatMod(mod) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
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

export function createInitialState(world, playerName, cls, customStats) {
  const stats = customStats ? { ...customStats } : { ...cls.stats };
  const maxHp = clamp(75 + (stats.VIT - 10) * 5, 70, 130);
  const maxMp = clamp(70 + (stats.ARC - 10) * 5, 60, 130);

  return {
    worldId: world.id,
    playerName: playerName.trim() || '이방인',
    originName: cls.origin,
    classId: cls.id,
    roleName: cls.name,
    stats,
    turn: 1,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    divergence: 8,
    npcs: world.npcs.map(n => ({ ...n })),
    inventory: [...cls.items],
    currentOmen: world.originalFate,
    choices: world.initialChoices,
    isEnding: false,
    endingTitle: '',
    log: [
      {
        type: 'narrator',
        turn: 1,
        text: world.opening(playerName.trim() || '이방인', cls)
      }
    ]
  };
}

export function inferStatFromText(text) {
  if (/공격|벤다|검|파괴|때린|제압|전투|힘|돌파|무력/.test(text)) return { stat: 'PWR', tag: 'fight', dc: 14 };
  if (/회피|은신|기습|달려|도약|탈출|침투|경공|기동|피한/.test(text)) return { stat: 'AGI', tag: 'scheme', dc: 13 };
  if (/버틴|막아|방어|견딘|보호|장갑|내구|체력/.test(text)) return { stat: 'VIT', tag: 'sacrifice', dc: 13 };
  if (/마법|내공|해킹|이능|사이오닉|결계|초능력|충전|룬|에너지/.test(text)) return { stat: 'ARC', tag: 'magic', dc: 14 };
  if (/조사|살핀|감지|스캔|분석|간파|단서|찾아|레이더|심안/.test(text)) return { stat: 'SNS', tag: 'investigate', dc: 13 };
  if (/설득|협상|경고|동맹|대화|위엄|명령|외교|말한다|진정/.test(text)) return { stat: 'INF', tag: 'trust', dc: 13 };
  return { stat: 'SNS', tag: 'custom', dc: 13 };
}

export function rollD20Check(stats, statKey, dc = 13) {
  const def = STAT_DEFS.find(s => s.key === statKey) || STAT_DEFS[0];
  const statVal = stats?.[def.key] ?? 10;
  const mod = getStatMod(statVal);
  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + mod;

  let outcome = 'fail';
  let outcomeLabel = '판정 실패';
  if (d20 === 20) {
    outcome = 'crit_success';
    outcomeLabel = '크리티컬 대성공!';
  } else if (d20 === 1) {
    outcome = 'crit_fail';
    outcomeLabel = '크리티컬 대실패!';
  } else if (total >= dc) {
    outcome = 'success';
    outcomeLabel = '판정 성공';
  }

  return {
    statKey: def.key,
    statName: def.name,
    statVal,
    mod,
    d20,
    total,
    dc,
    outcome,
    outcomeLabel
  };
}

export function runDemoTurn(world, state, actionText, choiceMeta = null, roll = null) {
  const beatIndex = Math.min(state.turn - 1, world.beats.length - 1);
  const beat = world.beats[beatIndex];
  const inferred = inferStatFromText(actionText);
  const tag = choiceMeta?.tag || inferred.tag;
  const dice = roll || rollD20Check(state.stats, choiceMeta?.stat || inferred.stat, choiceMeta?.dc || inferred.dc);

  const isSuccess = dice.outcome === 'success' || dice.outcome === 'crit_success';
  const isCritSuccess = dice.outcome === 'crit_success';
  const isCritFail = dice.outcome === 'crit_fail';

  const isFinalTurn =
    tag === 'true_end' ||
    tag === 'wild_end' ||
    tag === 'escape_end' ||
    state.turn >= world.beats.length + 1 ||
    state.divergence >= 95;

  if (isFinalTurn) {
    let endingTitle = '세계선을 뒤튼 난입자';
    let narrative = '';
    if (isCritSuccess || (isSuccess && (tag === 'true_end' || state.divergence >= 65))) {
      endingTitle = isCritSuccess ? '신화적 원작 파괴자 · 기적의 진엔딩' : '원작 파괴자 · 숨겨진 진엔딩';
      narrative = `주사위의 운명이 당신의 편을 들었다! ${state.originName} 출신 ${state.playerName}의 결정적인 한 수가 원작의 비극을 완전히 지워냈다.\n\n"${actionText}"\n\n${state.npcs[0].name}은(는) 경이로운 눈빛으로 당신에게 손을 내민다. 원작에서는 결코 기록되지 않았던 새로운 새벽이 밝아온다.`;
    } else if (isSuccess && tag === 'wild_end') {
      endingTitle = '차원의 패왕 · 독자 노선 엔딩';
      narrative = `당신은 원작의 법칙마저 부수고 스스로 새로운 질서의 중심에 섰다.\n\n"${actionText}"\n\n${state.npcs[0].name}과(와) ${state.npcs[1].name} 모두 압도된 시선으로 당신을 바라본다. 이 세계는 이제 누구도 예측할 수 없는 전혀 다른 이야기로 흘러가기 시작한다.`;
    } else if (isSuccess) {
      endingTitle = '운명의 목격자 · 생존 엔딩';
      narrative = `치열한 난입 끝에 당신은 핵심 인물들과 함께 절체절명의 위기를 벗어났다.\n\n"${actionText}"\n\n원작의 파멸은 막아냈고, 이제 새로운 장이 열린다.`;
    } else {
      endingTitle = isCritFail ? '차원 붕괴 · 비극의 반전 엔딩' : '미완의 난입 · 고전 엔딩';
      narrative = `마지막 순간, 판정이 빗나가며 상황이 급격히 꼬였다!\n\n"${actionText}"\n\n간신히 목숨은 건졌으나 원작의 그림자가 완전히 사라지지는 않았다. 다음 회차에는 더 강한 능력치와 선택으로 운명을 다시 뒤집어야 한다.`;
    }

    return {
      narrative,
      hpDelta: isSuccess ? 0 : isCritFail ? -25 : -12,
      mpDelta: -10,
      divergenceDelta: isSuccess ? Math.max(15, 100 - state.divergence) : 8,
      npcTrustDelta: [{ id: state.npcs[0].id, delta: isSuccess ? 18 : -5 }],
      newItem: isCritSuccess ? '차원의 성유물' : isSuccess ? '세계선 변동의 증표' : '',
      omen: '원작의 운명이 결말에 도달했습니다.',
      choices: [],
      isEnding: true,
      endingTitle
    };
  }

  const baseNarrative = beat.events[tag] || beat.events.custom;
  let outcomeNarrative = baseNarrative;

  if (isCritSuccess) {
    outcomeNarrative = `[대성공 · ${dice.statName} 극한 발휘!] 완벽을 넘어선 기적이 일어났다!\n\n${baseNarrative}\n\n주변 인물들이 당신의 초월적인 역량에 완전히 압도된다.`;
  } else if (isCritFail) {
    outcomeNarrative = `[대실패 · 예상치 못한 역풍!] "${actionText}" — 결정적인 순간에 변수가 터지며 발이 꼬였다!\n\n적의 반격이 거세게 밀려오며 ${state.npcs[0].name}이(가) 다급하게 당신의 이름을 외친다. 지금 당장 위기를 수습해야 한다!`;
  } else if (!isSuccess) {
    outcomeNarrative = `[판정 실패 · 고전] "${actionText}" 시도가 목표 난이도(DC ${dice.dc})에 미치지 못해 절반의 성과만 거두었다.\n\n상황이 뜻대로 풀리지 않았지만, 당신의 개입 자체는 분명히 원작의 흐름에 미세한 균열을 남겼다.`;
  } else if (!choiceMeta) {
    outcomeNarrative = `[${state.playerName}의 자유 난입 성공] "${actionText}"\n\n${baseNarrative}`;
  }

  let hpDelta = isSuccess ? 0 : isCritFail ? -22 : -12;
  let mpDelta = tag === 'magic' ? -16 : -6;
  let divergenceDelta = isCritSuccess ? 32 : isSuccess ? 22 : 9;
  let npc0Delta = isCritSuccess ? 18 : isSuccess ? 10 : -4;
  let npc1Delta = isCritSuccess ? 14 : isSuccess ? 8 : -2;
  let newItem = '';

  if (isCritSuccess) {
    newItem = state.turn === 1 ? '차원 각성 코어' : '전설의 전리품';
  } else if (isSuccess && (tag === 'investigate' || tag === 'scheme')) {
    newItem = state.turn === 1 ? '기밀 데이터칩' : '숨겨진 열쇠';
  }

  return {
    narrative: outcomeNarrative,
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

export function applyTurnResult(state, world, actionText, result, roll) {
  const next = structuredClone(state);
  next.log.push({ type: 'player', text: actionText });

  if (roll) {
    next.log.push({ type: 'dice', roll });
  }

  const deltas = [];
  if (result.hpDelta) {
    next.hp = clamp(next.hp + result.hpDelta, 0, next.maxHp || 100);
    deltas.push({ label: `체력 ${result.hpDelta > 0 ? '+' : ''}${result.hpDelta}`, kind: result.hpDelta > 0 ? 'pos' : 'neg' });
  }
  if (result.mpDelta) {
    next.mp = clamp(next.mp + result.mpDelta, 0, next.maxMp || 100);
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
  const statLine = STAT_DEFS.map(s => `${s.name}(${s.key}) ${state.stats?.[s.key] ?? 10}`).join(' · ');
  const lines = [
    `[난입(NANIP) 외전 기록]`,
    `세계관: ${world.title}`,
    `주인공: ${state.playerName} (${state.originName} · ${state.roleName})`,
    `통합 능력치: ${statLine}`,
    `최종 원작 이탈률: ${state.divergence}% | 엔딩: ${state.endingTitle || '진행 중'}`,
    `----------------------------------------`
  ];
  for (const entry of state.log) {
    if (entry.type === 'player') {
      lines.push(`\n▶ [선택] ${entry.text}`);
    } else if (entry.type === 'dice') {
      const r = entry.roll;
      lines.push(`🎲 [${r.statName}(${r.statKey}) 판정] D20(${r.d20}) ${formatMod(r.mod)} = ${r.total} vs DC ${r.dc} → ${r.outcomeLabel}`);
    } else if (entry.type === 'narrator') {
      lines.push(`\n${entry.text}`);
    }
  }
  lines.push(`\n----------------------------------------\n나도 소설 속으로 난입하기 👉 https://nanip.app`);
  return lines.join('\n');
}
