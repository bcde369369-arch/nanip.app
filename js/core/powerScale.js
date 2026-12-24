// NANIP 100-Stage Omniverse Power Scale & Unified 6-Stat Engine (v4.5.0)
// 10 Major Realms x 10 Stars = 100 Stages (Lv.1 ~ Lv.100) across Murim, Magic, Sci-Fi/Alien, and Dark/Cosmic Horror.

export const OMNIVERSE_REALMS = [
  { grade: 'F', min: 1, max: 10, murim: '범인', magic: '견습생', scifi: '민수 기체', cosmic: '하급 망령' },
  { grade: 'E', min: 11, max: 20, murim: '삼류', magic: '1~2서클', scifi: '경량 드론', cosmic: '하급 마수' },
  { grade: 'D', min: 21, max: 30, murim: '이류', magic: '3~4서클', scifi: '전투 안드로이드', cosmic: '원령·살수' },
  { grade: 'C', min: 31, max: 40, murim: '일류', magic: '5서클', scifi: '엘리트 전사', cosmic: '고위 악령' },
  { grade: 'B', min: 41, max: 50, murim: '절정', magic: '6서클', scifi: '전술 메카', cosmic: '암흑 군단장' },
  { grade: 'A', min: 51, max: 60, murim: '초절정', magic: '7서클', scifi: '성계 사령관', cosmic: '흡혈귀 군주' },
  { grade: 'S', min: 61, max: 70, murim: '화경', magic: '8서클', scifi: '오메가 AI', cosmic: '대악마' },
  { grade: 'SS', min: 71, max: 80, murim: '현경', magic: '9서클', scifi: '외계 군주', cosmic: '마왕' },
  { grade: 'SSS', min: 81, max: 90, murim: '생사경·천마', magic: '대현자', scifi: '행성 병기', cosmic: '타락 신성' },
  { grade: 'EX', min: 91, max: 100, murim: '등선·초월', magic: '창세 신격', scifi: '차원 지배자', cosmic: '고대 외신' }
];

export function resolvePowerStage(rawStage = 15, genreHint = '') {
  const stage = Math.max(1, Math.min(100, Math.round(Number(rawStage) || 15)));
  const realmIdx = Math.min(9, Math.floor((stage - 1) / 10));
  const realm = OMNIVERSE_REALMS[realmIdx];
  const star = ((stage - 1) % 10) + 1;
  const phase = star <= 3 ? '초기' : star <= 6 ? '중기' : star <= 9 ? '후기' : '극의';

  const g = String(genreHint || '');
  const primaryTitle = /외신|심연|마왕|악마|원령|유령|괴물|코즈믹|COSMIC|흡혈|타락|사신|사이코/i.test(g)
    ? realm.cosmic
    : /해커|드론|로봇|안드로이드|기계|외계|SCI|사이버|정비/i.test(g)
    ? realm.scifi
    : /마법|서클|연금|네크로|정령|성직|기사|FANTASY|마도/i.test(g)
    ? realm.magic
    : realm.murim;
  const awakening = getRealmAwakeningTitle(stage, g);

  return {
    stage,
    grade: realm.grade,
    star,
    phase,
    realm,
    primaryTitle,
    awakening,
    badge: `${stage}단계 · ${realm.grade}급 (${primaryTitle} ${star}성)`,
    shortBadge: `${realm.grade}${star} · ${stage}단계`
  };
}

export function inferRoleStats100(role = '', baseStageOverride = 0, hintText = '') {
  const text = `${role} ${hintText}`;
  let stage = Number(baseStageOverride) || 0;

  if (!stage) {
    if (/고대 외신|Outer God|인식재해|신격|등선/.test(text)) stage = 95;
    else if (/타락 천사|고대 사신|천마|대현자|공허의 전령/.test(text)) stage = 86;
    else if (/마왕|대악마|별의 촉수체|심연의 사도|9서클|현경/.test(text)) stage = 76;
    else if (/흡혈귀 군주|문파 장로|헌터 길드장|화경|8서클/.test(text)) stage = 65;
    else if (/심연의 괴물|네크로맨서|이단심문관|광신도 교주|암흑가 보스|초절정|7서클/.test(text)) stage = 55;
    else if (/식인 마수|마법사|검객|암살자|용병 대장|절정|6서클/.test(text)) stage = 45;
    else if (/기사|무사|도사|연금술사|사이버 해커|드론 파일럿|일류/.test(text)) stage = 34;
    else if (/원령|유령|저주받은 인형|연쇄 살인귀|사이코패스|현상금 사냥꾼|표사|용병/.test(text)) stage = 28;
    else if (/상인|대장장이|약초상|정보상|의원|학자|도박사|밀수업자/.test(text)) stage = 18;
    else stage = 12;
  }
  stage = Math.max(1, Math.min(100, Math.round(stage)));

  // Role-specific stat distribution around stage
  let m = { PWR: 1.0, AGI: 1.0, VIT: 1.0, ARC: 1.0, SNS: 1.0, INF: 1.0 };
  if (/외신|마법|네크로|연금|정령|도사|점성|해커|심연|인식/.test(text)) {
    m = { PWR: 0.72, AGI: 0.9, VIT: 0.82, ARC: 1.25, SNS: 1.18, INF: 1.12 };
  } else if (/암살|살수|궁수|사냥꾼|도적|정보|드론/.test(text)) {
    m = { PWR: 0.92, AGI: 1.24, VIT: 0.82, ARC: 0.88, SNS: 1.22, INF: 0.92 };
  } else if (/마왕|군주|교주|보스|장로|길드장|집사|성직|음유/.test(text)) {
    m = { PWR: 1.02, AGI: 0.92, VIT: 1.02, ARC: 1.12, SNS: 0.98, INF: 1.25 };
  } else if (/무사|검객|기사|용병|괴물|마수|대장장이|약탈/.test(text)) {
    m = { PWR: 1.22, AGI: 1.05, VIT: 1.18, ARC: 0.88, SNS: 0.92, INF: 0.85 };
  } else if (/상인|브로커|경매|사채|주모|도박/.test(text)) {
    m = { PWR: 0.78, AGI: 0.95, VIT: 0.88, ARC: 0.85, SNS: 1.2, INF: 1.25 };
  }

  const clamp = (v) => Math.max(1, Math.min(100, Math.round(v)));
  const stats = {
    PWR: clamp(stage * m.PWR),
    AGI: clamp(stage * m.AGI),
    VIT: clamp(stage * m.VIT),
    ARC: clamp(stage * m.ARC),
    SNS: clamp(stage * m.SNS),
    INF: clamp(stage * m.INF)
  };
  const info = resolvePowerStage(stage, text);
  return { powerStage: stage, stats6: stats, powerInfo: info };
}

export function computePowerGapRule(stageA = 15, stageB = 15) {
  const gap = Math.abs((Number(stageA) || 15) - (Number(stageB) || 15));
  if (gap < 15) {
    return { gap, isAbsoluteGap: false, directive: '' };
  }
  return {
    gap,
    isAbsoluteGap: true,
    directive: `[⚖️ 100단계 절대 경지 격차 규칙 (${gap}단계 차이)] 경지 차이가 15단계 이상 나는 하급 존재는 정면 대결로 상급 존재를 절대 쉽게 쓰러뜨릴 수 없습니다. 상급자의 압도적 위압감과 차원을 달리하는 위력을 생생히 묘사하고, 약자가 맞서려면 치명적 약점·금기 유물·지형·기책 등 합당한 대가와 개연성이 반드시 필요합니다.`
  };
}

export function formatUnifiedStatsCompact(stats = {}) {
  return `무력 ${stats.PWR || 10} · 기동 ${stats.AGI || 10} · 내구 ${stats.VIT || 10} · 이능 ${stats.ARC || 10} · 감각 ${stats.SNS || 10} · 영향 ${stats.INF || 10}`;
}

// 4-System Omniverse Power Counter Matrix (v4.6.0)
// murim > magic > scifi > cosmic > murim (+8% tactical counter bonus)
export const POWER_SYSTEMS = {
  murim: { id: 'murim', label: '⚔️ 무협', beats: 'magic', reason: '초고속 근접 돌파로 영창·마탑을 압박', breakthrough: '⚡ 천겁·심마 돌파' },
  magic: { id: 'magic', label: '✨ 마법', beats: 'scifi', reason: '법칙·결계 왜곡으로 기계·연산 체계를 무력화', breakthrough: '✨ 서클 공명 승급' },
  scifi: { id: 'scifi', label: '🤖 기계·외계', beats: 'cosmic', reason: '정신 오염 면역·정밀 광학 분석으로 인식 공포를 차단', breakthrough: '🔋 코어 오버클럭' },
  cosmic: { id: 'cosmic', label: '👁️ 다크·코즈믹', beats: 'murim', reason: '심마·이성 침식으로 무인의 정신 수양을 붕괴', breakthrough: '👁️ 심연 각성 돌파' }
};

export function detectPowerSystem(text = '') {
  const s = String(text || '');
  if (/외신|심연|마왕|악마|원령|유령|괴물|코즈믹|COSMIC|흡혈|타락|사신|사이코|혈족/i.test(s)) return 'cosmic';
  if (/해커|드론|로봇|안드로이드|기계|외계|SCI|사이버|정비|MECHA|ALIEN/i.test(s)) return 'scifi';
  if (/마법|서클|연금|네크로|정령|성직|기사|FANTASY|마도|팔라딘|위저드/i.test(s)) return 'magic';
  return 'murim';
}

export function evaluateSystemCounter(sysA, sysB) {
  const a = POWER_SYSTEMS[sysA] || POWER_SYSTEMS.murim;
  const b = POWER_SYSTEMS[sysB] || POWER_SYSTEMS.murim;
  if (a.beats === b.id) {
    return { advantage: 'A', bonusPct: 8, label: `${a.label} > ${b.label} (+8%)`, reason: a.reason };
  }
  if (b.beats === a.id) {
    return { advantage: 'B', bonusPct: 8, label: `${b.label} > ${a.label} (+8%)`, reason: b.reason };
  }
  return { advantage: 'none', bonusPct: 0, label: '상성 대등 (0%)', reason: '순수 경지와 6대 능력치 정면 승부' };
}

const STAT_KO_NAMES = { PWR: '무력', AGI: '기동', VIT: '내구', ARC: '이능', SNS: '감각', INF: '영향력' };

export function diagnoseStatProfile(stats6 = {}) {
  const entries = Object.entries(STAT_KO_NAMES).map(([k, name]) => ({ key: k, name, val: Number(stats6[k]) || 10 }));
  const sorted = [...entries].sort((a, b) => b.val - a.val);
  const cp = entries.reduce((acc, e) => acc + e.val, 0);
  return {
    cp,
    strongest: sorted[0],
    weakest: sorted[sorted.length - 1]
  };
}

export function getBreakthroughInfo(rawStage = 15, systemHint = '') {
  const sysId = POWER_SYSTEMS[systemHint] ? systemHint : detectPowerSystem(systemHint);
  const sys = POWER_SYSTEMS[sysId];
  const cur = resolvePowerStage(rawStage, sysId);
  const nextStage = Math.min(100, cur.stage + 5);
  const nextInfo = resolvePowerStage(nextStage, sysId);
  const dc = Math.min(19, 11 + Math.floor(cur.stage / 14));
  return {
    currentStage: cur.stage,
    nextStage,
    currentBadge: cur.badge,
    nextBadge: nextInfo.badge,
    eventName: sys.breakthrough,
    systemLabel: sys.label,
    dc
  };
}

export const BATTLEFIELD_TERRAINS = {
  neutral: { id: 'neutral', label: '☀️ 중립 평지', boost: null, bonusPct: 0 },
  mountain: { id: 'mountain', label: '🏔️ 영맥·명산 (⚔️ 무협 +10%)', boost: 'murim', bonusPct: 10 },
  mana_storm: { id: 'mana_storm', label: '🗼 마력 폭풍 (✨ 마법 +10%)', boost: 'magic', bonusPct: 10 },
  cyber_city: { id: 'cyber_city', label: '🏙️ 사이버 도시 (🤖 기계·외계 +10%)', boost: 'scifi', bonusPct: 10 },
  abyss_night: { id: 'abyss_night', label: '🌙 심야·심연의 틈 (👁️ 코즈믹 +10%)', boost: 'cosmic', bonusPct: 10 }
};

const REALM_AWAKENINGS = {
  murim: { B: '검강 개방', A: '허공답보', S: '일검파만법', SS: '천인합일', SSS: '천마군림', EX: '무극초월' },
  magic: { B: '이중영창', A: '고유결계', S: '무영창', SS: '법칙개변', SSS: '성좌공명', EX: '창세언령' },
  scifi: { B: '전술링크', A: '광학위장', S: '양자예지', SS: '행성포격', SSS: '특이점각성', EX: '차원도약' },
  cosmic: { B: '공포오라', A: '심마유발', S: '이성침식', SS: '심연강림', SSS: '공허섭리', EX: '인식불가' }
};

export function getRealmAwakeningTitle(rawStage = 15, systemHint = '') {
  const stage = Math.max(1, Math.min(100, Math.round(Number(rawStage) || 15)));
  const realmIdx = Math.min(9, Math.floor((stage - 1) / 10));
  const grade = OMNIVERSE_REALMS[realmIdx].grade;
  const sysId = POWER_SYSTEMS[systemHint] ? systemHint : detectPowerSystem(systemHint);
  const title = REALM_AWAKENINGS[sysId]?.[grade] || '';
  return title ? { grade, title, label: `👑 《${title}》` } : null;
}

export const LEGENDARY_ARTIFACTS = [
  { id: 'none', name: '미장착 (맨몸 경지)', stageBonus: 0, bonuses: {} },
  { id: 'cheonma_sword', name: '🗡️ 천마신검', stageBonus: 5, bonuses: { PWR: 14, INF: 6 } },
  { id: 'plum_scroll', name: '📜 화산 매화비급', stageBonus: 4, bonuses: { AGI: 12, ARC: 8 } },
  { id: 'poison_box', name: '☠️ 당가 만독함', stageBonus: 4, bonuses: { SNS: 12, ARC: 10 } },
  { id: 'akashic_tome', name: '📖 아카식 마도서', stageBonus: 6, bonuses: { ARC: 16, SNS: 8 } },
  { id: 'holy_grail', name: '🏆 성광의 성배', stageBonus: 4, bonuses: { VIT: 12, INF: 10 } },
  { id: 'archmage_staff', name: '🪄 영원의 마탑 지팡이', stageBonus: 5, bonuses: { ARC: 14, INF: 6 } },
  { id: 'omega_exosuit', name: '🤖 오메가 엑소수트', stageBonus: 5, bonuses: { PWR: 10, VIT: 14 } },
  { id: 'quantum_core', name: '💻 양자 해킹 코어', stageBonus: 5, bonuses: { ARC: 14, SNS: 12 } },
  { id: 'phase_blade', name: '⚡ 차원 위상 검', stageBonus: 4, bonuses: { AGI: 14, PWR: 8 } },
  { id: 'outer_god_eye', name: '👁️ 봉인된 외신의 눈', stageBonus: 7, bonuses: { ARC: 18, INF: 10 } },
  { id: 'necronomicon', name: '📕 네크로노미콘 단편', stageBonus: 6, bonuses: { ARC: 15, SNS: 10 } },
  { id: 'crimson_ring', name: '💍 진홍의 군주 반지', stageBonus: 5, bonuses: { VIT: 12, INF: 12 } }
];

export const COMBAT_CONDITIONS = {
  normal: { id: 'normal', label: '✅ 최상 컨디션', mult: 1.0, stageDelta: 0 },
  injured: { id: 'injured', label: '🩸 중상 (-18%)', mult: 0.82, stageDelta: -6 },
  berserk: { id: 'berserk', label: '🔥 광폭화 (+12%)', mult: 1.12, stageDelta: 4 },
  awakened: { id: 'awakened', label: '⚡ 금기 각성 (+10단계)', mult: 1.24, stageDelta: 10 }
};

export function applyArtifactToStats(baseStage = 15, stats6 = {}, artifactId = 'none') {
  const art = LEGENDARY_ARTIFACTS.find(a => a.id === artifactId) || LEGENDARY_ARTIFACTS[0];
  const clamp = (v) => Math.max(1, Math.min(100, Math.round(v)));
  const effStage = clamp((Number(baseStage) || 15) + (art.stageBonus || 0));
  const boosted = {
    PWR: clamp((Number(stats6.PWR) || 10) + (art.bonuses.PWR || 0)),
    AGI: clamp((Number(stats6.AGI) || 10) + (art.bonuses.AGI || 0)),
    VIT: clamp((Number(stats6.VIT) || 10) + (art.bonuses.VIT || 0)),
    ARC: clamp((Number(stats6.ARC) || 10) + (art.bonuses.ARC || 0)),
    SNS: clamp((Number(stats6.SNS) || 10) + (art.bonuses.SNS || 0)),
    INF: clamp((Number(stats6.INF) || 10) + (art.bonuses.INF || 0))
  };
  return { effectiveStage: effStage, stats6: boosted, artifact: art };
}

export function renderOmniverseRealmChartHtml() {
  const rows = OMNIVERSE_REALMS.map(r => {
    const aw = [REALM_AWAKENINGS.murim[r.grade], REALM_AWAKENINGS.magic[r.grade], REALM_AWAKENINGS.cosmic[r.grade]].filter(Boolean).join(' · ') || '기초 수련';
    return `<tr>
      <td style="font-weight:800; color:var(--gold-bright);">${r.grade}</td>
      <td>${r.min}~${r.max}</td>
      <td>${r.murim}</td>
      <td>${r.magic}</td>
      <td>${r.scifi}</td>
      <td>${r.cosmic}</td>
      <td style="color:#c4b5fd; font-size:0.68rem;">${aw}</td>
    </tr>`;
  }).join('');
  return `<div style="overflow-x:auto;"><table style="width:100%; border-collapse:collapse; font-size:0.73rem; text-align:left;">
    <thead><tr style="border-bottom:1px solid rgba(223,192,138,0.35); color:var(--gold-bright);">
      <th style="padding:5px;">등급</th><th style="padding:5px;">단계</th><th style="padding:5px;">⚔️ 무협</th><th style="padding:5px;">✨ 마법</th><th style="padding:5px;">🤖 기계·외계</th><th style="padding:5px;">👁️ 코즈믹</th><th style="padding:5px;">👑 고유 각성</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

export function simulateDuel1v1(charA = {}, charB = {}, terrainId = 'neutral', condAId = 'normal', condBId = 'normal') {
  const scA = inferRoleStats100(charA.role || '', charA.powerStage || 0, `${charA.ability || ''} ${charA.appearance || ''}`);
  const scB = inferRoleStats100(charB.role || '', charB.powerStage || 0, `${charB.ability || ''} ${charB.appearance || ''}`);
  const artA = applyArtifactToStats(charA.powerStage || scA.powerStage, charA.stats6 || scA.stats6, charA.artifactId || 'none');
  const artB = applyArtifactToStats(charB.powerStage || scB.powerStage, charB.stats6 || scB.stats6, charB.artifactId || 'none');
  const condA = COMBAT_CONDITIONS[condAId] || COMBAT_CONDITIONS.normal;
  const condB = COMBAT_CONDITIONS[condBId] || COMBAT_CONDITIONS.normal;
  const stageA = Math.max(1, Math.min(100, artA.effectiveStage + condA.stageDelta));
  const stageB = Math.max(1, Math.min(100, artB.effectiveStage + condB.stageDelta));
  const statsA = artA.stats6;
  const statsB = artB.stats6;
  const infoA = resolvePowerStage(stageA, `${charA.role || ''} ${charA.ability || ''}`);
  const infoB = resolvePowerStage(stageB, `${charB.role || ''} ${charB.ability || ''}`);
  const sysA = detectPowerSystem(`${charA.role || ''} ${charA.ability || ''} ${charA.faction || ''}`);
  const sysB = detectPowerSystem(`${charB.role || ''} ${charB.ability || ''} ${charB.faction || ''}`);
  const counter = evaluateSystemCounter(sysA, sysB);
  const terrain = BATTLEFIELD_TERRAINS[terrainId] || BATTLEFIELD_TERRAINS.neutral;
  const diagA = diagnoseStatProfile(statsA);
  const diagB = diagnoseStatProfile(statsB);
  const gapRule = computePowerGapRule(stageA, stageB);

  let effA = diagA.cp * (1 + stageA * 0.012) * condA.mult;
  let effB = diagB.cp * (1 + stageB * 0.012) * condB.mult;
  if (counter.advantage === 'A') effA *= 1.08;
  if (counter.advantage === 'B') effB *= 1.08;
  if (terrain.boost === sysA) effA *= 1.1;
  if (terrain.boost === sysB) effB *= 1.1;

  const ratio = effA / Math.max(1, effA + effB);
  const winRateA = Math.max(3, Math.min(97, Math.round(ratio * 100)));
  const winRateB = 100 - winRateA;
  const favorite = winRateA >= winRateB ? (charA.name || 'A') : (charB.name || 'B');
  const underdog = winRateA >= winRateB ? (charB.name || 'B') : (charA.name || 'A');
  const favDiag = winRateA >= winRateB ? diagA : diagB;
  const underDiag = winRateA >= winRateB ? diagB : diagA;

  const artNoteA = artA.artifact.id !== 'none' ? ` [${artA.artifact.name}]` : '';
  const artNoteB = artB.artifact.id !== 'none' ? ` [${artB.artifact.name}]` : '';
  const summary = `${favorite} 우세 (${Math.max(winRateA, winRateB)}%) · ${counter.label} · 전장: ${terrain.label} · ${underdog}의 역전 열쇠: ${favorite}의 약점(${favDiag.weakest.name} ${favDiag.weakest.val}) 공략`;
  const writeDirective =
    `[⚔️ 1:1 격전 구도: ${charA.name}${artNoteA}(${infoA.badge}, ${condA.label}) vs ${charB.name}${artNoteB}(${infoB.badge}, ${condB.label})]\n` +
    `- 전장 환경: ${terrain.label} | 예상 승률: ${charA.name} ${winRateA}% vs ${charB.name} ${winRateB}% | 상성: ${counter.label}\n` +
    `- ${charA.name} 강점/약점: ${diagA.strongest.name}(${diagA.strongest.val}) / ${diagA.weakest.name}(${diagA.weakest.val})\n` +
    `- ${charB.name} 강점/약점: ${diagB.strongest.name}(${diagB.strongest.val}) / ${diagB.weakest.name}(${diagB.weakest.val})\n` +
    `${gapRule.directive || '- 호각의 승부: 서로의 강점과 약점, 유물·전장 지형을 파고드는 치밀한 공방과 심리전으로 묘사하세요.'}`;

  return {
    winRateA, winRateB,
    stageA, stageB, infoA, infoB,
    statsA, statsB, artA: artA.artifact, artB: artB.artifact, condA, condB,
    sysA: POWER_SYSTEMS[sysA], sysB: POWER_SYSTEMS[sysB],
    terrain, counter, diagA, diagB, gapRule,
    summary, writeDirective
  };
}

// Faction vs Faction Large-Scale War Simulator (v4.7.0)
export function simulateFactionWar(factionA = {}, factionB = {}, allChars = [], terrainId = 'neutral') {
  const nameA = typeof factionA === 'string' ? factionA : (factionA.name || '세력 A');
  const nameB = typeof factionB === 'string' ? factionB : (factionB.name || '세력 B');
  const rosterA = (allChars || []).filter(c => c.faction === nameA);
  const rosterB = (allChars || []).filter(c => c.faction === nameB);

  const scoreRoster = (roster, facObj) => {
    const text = `${facObj.name || ''} ${facObj.doctrine || ''} ${facObj.summary || ''} ${roster.map(r => r.role).join(' ')}`;
    const sys = detectPowerSystem(text);
    const stages = roster.map(c => c.powerStage || inferRoleStats100(c.role).powerStage);
    const aceIdx = stages.length ? stages.indexOf(Math.max(...stages)) : -1;
    const ace = aceIdx >= 0 ? roster[aceIdx] : null;
    const aceStage = aceIdx >= 0 ? stages[aceIdx] : 35;
    const totalPower = stages.reduce((a, b) => a + b * 12, 0) + 240 + (aceStage * 18);
    return { sys, ace, aceStage, totalPower, memberCount: roster.length };
  };

  const a = scoreRoster(rosterA, factionA);
  const b = scoreRoster(rosterB, factionB);
  const counter = evaluateSystemCounter(a.sys, b.sys);
  const terrain = BATTLEFIELD_TERRAINS[terrainId] || BATTLEFIELD_TERRAINS.neutral;

  let effA = a.totalPower;
  let effB = b.totalPower;
  if (counter.advantage === 'A') effA *= 1.08;
  if (counter.advantage === 'B') effB *= 1.08;
  if (terrain.boost === a.sys) effA *= 1.1;
  if (terrain.boost === b.sys) effB *= 1.1;

  const winRateA = Math.max(5, Math.min(95, Math.round((effA / Math.max(1, effA + effB)) * 100)));
  const winRateB = 100 - winRateA;
  const aceAInfo = resolvePowerStage(a.aceStage, a.sys);
  const aceBInfo = resolvePowerStage(b.aceStage, b.sys);
  const aceALabel = a.ace ? `${a.ace.name}(${aceAInfo.shortBadge})` : `지휘관(${aceAInfo.shortBadge})`;
  const aceBLabel = b.ace ? `${b.ace.name}(${aceBInfo.shortBadge})` : `지휘관(${aceBInfo.shortBadge})`;

  const writeDirective =
    `[🏰 대규모 세력 전쟁: ${nameA} (${winRateA}%) vs ${nameB} (${winRateB}%)]\n` +
    `- 전장 환경: ${terrain.label} | 세력 상성: ${counter.label}\n` +
    `- 에이스 격돌: ${nameA} 최강자 ${aceALabel} vs ${nameB} 최강자 ${aceBLabel}\n` +
    `- 연출 지침: 양측 세력의 진형 충돌, 병력 희생, 최강자 간의 대결이 전쟁 전체의 판도를 뒤흔드는 장대한 전쟁 씬으로 묘사하세요.`;

  return {
    nameA, nameB, winRateA, winRateB,
    memberCountA: a.memberCount, memberCountB: b.memberCount,
    aceALabel, aceBLabel, counter, terrain, writeDirective
  };
}
