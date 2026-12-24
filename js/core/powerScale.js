// NANIP 100-Stage Omniverse Power Scale, Pyramid Rebalancer & Cultivation-to-CP Engine (v7.1.0)
// 10 Major Realms x 10 Stars = 100 Stages (Lv.1 ~ Lv.100). Bestiary hard cap = 94 (95~100 reserved as Uncharted Absolute Realm).

export const MAX_BESTIARY_STAGE = 94;

export const OMNIVERSE_REALMS = [
  { grade: 'F', min: 1, max: 10, murim: '범인', magic: '견습생', scifi: '민수 기체', cosmic: '하급 망령', gapja: '0.1~0.3갑자', circle: '0~1서클', years: '1~10년', cpRange: '90~280' },
  { grade: 'E', min: 11, max: 20, murim: '삼류', magic: '1~2서클', scifi: '경량 드론', cosmic: '하급 마수', gapja: '0.3~0.6갑자', circle: '1~2서클', years: '10~30년', cpRange: '310~950' },
  { grade: 'D', min: 21, max: 30, murim: '이류', magic: '3~4서클', scifi: '전투 안드로이드', cosmic: '원령·살수', gapja: '0.6~0.9갑자', circle: '3~4서클', years: '30~80년', cpRange: '1,100~3,300' },
  { grade: 'C', min: 31, max: 40, murim: '일류', magic: '5서클', scifi: '엘리트 전사', cosmic: '고위 악령', gapja: '1.0~1.6갑자', circle: '5서클', years: '80~200년', cpRange: '3,700~1.1만' },
  { grade: 'B', min: 41, max: 50, murim: '절정', magic: '6서클', scifi: '전술 메카', cosmic: '암흑 군단장', gapja: '1.7~2.8갑자', circle: '6서클', years: '200~450년', cpRange: '1.3만~3.9만' },
  { grade: 'A', min: 51, max: 60, murim: '초절정', magic: '7서클', scifi: '성계 사령관', cosmic: '흡혈귀 군주', gapja: '2.9~4.0갑자', circle: '7서클', years: '450~900년', cpRange: '4.5만~13.6만' },
  { grade: 'S', min: 61, max: 70, murim: '화경', magic: '8서클', scifi: '오메가 AI', cosmic: '대악마', gapja: '4.3~7.0갑자', circle: '8서클', years: '1,000~2,500년', cpRange: '15만~47만' },
  { grade: 'SS', min: 71, max: 80, murim: '현경', magic: '9서클', scifi: '외계 군주', cosmic: '마왕', gapja: '7.3~10.0갑자', circle: '9서클', years: '2,500~6,000년', cpRange: '53만~162만' },
  { grade: 'SSS', min: 81, max: 90, murim: '생사경·천마', magic: '10서클 대현자', scifi: '행성 병기', cosmic: '대원령·대신격', gapja: '11~20갑자', circle: '10서클', years: '6,000~15,000년', cpRange: '183만~559만' },
  { grade: 'EX', min: 91, max: 94, murim: '등선·초월', magic: '신위 마법', scifi: '차원 지배자', cosmic: '태고 창세신', gapja: '21~24갑자', circle: '신위(EX)', years: '만년+ 태고', cpRange: '633만~919만' }
];

// Exponential Combat Power (CP) Engine (v7.1.0)
export function computeCombatPower(rawStage = 15, stats6 = null) {
  const stage = Math.max(1, Math.min(100, Number(rawStage) || 15));
  const base = 80 * Math.pow(1.132, stage);
  let mult = 1.0;
  if (stats6 && typeof stats6 === 'object') {
    const sum = ['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'].reduce((a, k) => a + (Number(stats6[k]) || 0), 0);
    if (sum > 0) {
      mult = Math.max(0.85, Math.min(1.18, sum / Math.max(6, stage * 6)));
    }
  }
  return Math.max(50, Math.round(base * mult));
}

export function formatCombatPower(cp = 100) {
  const n = Math.max(0, Math.round(Number(cp) || 0));
  if (n >= 100000000) return `${(n / 100000000).toFixed(2)}억 CP`;
  if (n >= 10000) return `${(n / 10000).toFixed(1)}만 CP`;
  return `${n.toLocaleString()} CP`;
}

// Convert stage (1..100) to intuitive genre cultivation/mastery metric
export function getGenreMasteryEquivalent(rawStage = 15, sysHint = '') {
  const stage = Math.max(1, Math.min(100, Math.round(Number(rawStage) || 15)));
  const sysId = POWER_SYSTEMS[sysHint] ? sysHint : detectPowerSystem(sysHint);

  let gapja = 0.1;
  if (stage <= 35) gapja = +(Math.max(0.1, (stage / 35) * 1.0)).toFixed(1);
  else if (stage <= 60) gapja = +(1.0 + ((stage - 35) / 25) * 3.0).toFixed(1);
  else if (stage <= 80) gapja = +(4.0 + ((stage - 60) / 20) * 6.0).toFixed(1);
  else if (stage <= 94) gapja = +(10.0 + ((stage - 80) / 14) * 14.0).toFixed(1);
  else gapja = +(24.0 + (stage - 94) * 3.0).toFixed(1);

  const circleNum = stage <= 10 ? 1 : stage <= 20 ? 2 : stage <= 25 ? 3 : stage <= 30 ? 4 : stage <= 40 ? 5 : stage <= 50 ? 6 : stage <= 60 ? 7 : stage <= 70 ? 8 : stage <= 80 ? 9 : stage <= 90 ? 10 : 11;
  const circleLabel = circleNum >= 11 ? (stage >= 95 ? '초월 신위(미지)' : '신위 마법(EX)') : `${circleNum}서클`;

  const years = stage <= 20 ? Math.round(stage * 1.5)
    : stage <= 40 ? Math.round(30 + (stage - 20) * 8.5)
    : stage <= 60 ? Math.round(200 + (stage - 40) * 35)
    : stage <= 80 ? Math.round(900 + (stage - 60) * 255)
    : stage <= 94 ? Math.round(6000 + (stage - 80) * 1000)
    : Math.round(20000 + (stage - 94) * 15000);
  const yearsLabel = years >= 10000 ? `${(years / 10000).toFixed(1)}만년 영력` : `${years.toLocaleString()}년 수련`;

  const mw = stage <= 20 ? `${Math.round(stage * 2.5)} kW`
    : stage <= 50 ? `${Math.round(Math.pow(1.16, stage - 18))} MW`
    : stage <= 80 ? `${Math.round(Math.pow(1.15, stage - 48))} GW`
    : `${Math.round(Math.pow(1.22, stage - 78))} TW`;

  const primary = sysId === 'murim'
    ? `내공 ${gapja}갑자`
    : sysId === 'magic'
    ? `마법 ${circleLabel}`
    : sysId === 'scifi'
    ? `출력 ${mw}`
    : yearsLabel;

  return { sysId, gapja, circleNum, circleLabel, years, yearsLabel, mw, primary };
}

// 5-Factor Precision Combat Power (CP) Multiplier Tables (v7.2.0)
export const MASTERY_QUALITY_TIERS = {
  murim: [
    { id: 'q0', label: '초식 미숙 (×0.80)', mult: 0.80 },
    { id: 'q1', label: '검기·강기 개방 (×1.00)', mult: 1.00 },
    { id: 'q2', label: '검강·초식 대성 (×1.25)', mult: 1.25 },
    { id: 'q3', label: '이기어검·허공답보 (×1.55)', mult: 1.55 },
    { id: 'q4', label: '심검·무검 경지 (×1.95)', mult: 1.95 },
    { id: 'q5', label: '자연경·무극 (×2.40)', mult: 2.40 }
  ],
  magic: [
    { id: 'q0', label: '풀 영창·초보 (×0.85)', mult: 0.85 },
    { id: 'q1', label: '단축 영창 (×1.00)', mult: 1.00 },
    { id: 'q2', label: '이중 영창·속성 융합 (×1.28)', mult: 1.28 },
    { id: 'q3', label: '무영창·즉발 마법 (×1.55)', mult: 1.55 },
    { id: 'q4', label: '고유결계 전개 (×1.95)', mult: 1.95 },
    { id: 'q5', label: '아카식 법칙개변 (×2.40)', mult: 2.40 }
  ],
  cosmic: [
    { id: 'q0', label: '산발 잡령·하급 (×0.85)', mult: 0.85 },
    { id: 'q1', label: '지박·금기 원귀 (×1.00)', mult: 1.00 },
    { id: 'q2', label: '적의(홍의)·천년 요단 (×1.35)', mult: 1.35 },
    { id: 'q3', label: '대원령·신수 혈통 (×1.75)', mult: 1.75 },
    { id: 'q4', label: '인식재해·태고 신격 (×2.30)', mult: 2.30 }
  ],
  scifi: [
    { id: 'q0', label: '구세대 민수 기체 (×0.85)', mult: 0.85 },
    { id: 'q1', label: '표준 전술기 (×1.00)', mult: 1.00 },
    { id: 'q2', label: '신경직결·오버클럭 (×1.30)', mult: 1.30 },
    { id: 'q3', label: '양자 예지 AI (×1.70)', mult: 1.70 },
    { id: 'q4', label: '특이점 차원 병기 (×2.35)', mult: 2.35 }
  ]
};

export const TRAIT_BLOODLINE_TIERS = [
  { id: 'normal', label: '평범한 체질 (×1.00)', mult: 1.00 },
  { id: 'refined', label: '만독불침·마나친화 (×1.18)', mult: 1.18 },
  { id: 'genius', label: '선천도태·정령왕 축복 (×1.28)', mult: 1.28 },
  { id: 'mythic', label: '고대 신수·천마 혈맥 (×1.45)', mult: 1.45 }
];

export const WEAPON_GEAR_TIERS = [
  { id: 'common', label: '맨몸·범품 무기 (×1.00)', mult: 1.00 },
  { id: 'masterwork', label: '명검·고급 스태프 (×1.12)', mult: 1.12 },
  { id: 'treasure', label: '보검·영물 보패 (×1.28)', mult: 1.28 },
  { id: 'divine', label: '신기·전설 유물 (×1.50)', mult: 1.50 }
];

export const COMBAT_EXP_TIERS = [
  { id: 'injured', label: '🩸 중상 상태 (×0.78)', mult: 0.78 },
  { id: 'novice', label: '온실 수련 (×0.88)', mult: 0.88 },
  { id: 'seasoned', label: '표준 실전 (×1.00)', mult: 1.00 },
  { id: 'veteran', label: '실전 베테랑 (×1.12)', mult: 1.12 },
  { id: 'warlord', label: '백전노장·전쟁 영웅 (×1.25)', mult: 1.25 },
  { id: 'berserk', label: '⚡ 금기 각성·광폭 (×1.35)', mult: 1.35 }
];

// Reverse Calculator: Cultivation (갑자 / 서클 / 요괴 연수 / SF MW) x 5-Factor Precision Formula -> Stage + 6-Stats + Exponential CP
export function calculatePowerFromMastery({
  system = 'murim',
  value = 1,
  qualityId = 'q1',
  traitId = 'normal',
  gearId = 'common',
  expId = 'seasoned',
  bonusPct = 0
} = {}) {
  const sysId = POWER_SYSTEMS[system] ? system : 'murim';
  const v = Math.max(0.05, Number(value) || 0.1);
  let baseStage = 10;

  if (sysId === 'murim') {
    if (v <= 1.0) baseStage = Math.round(v * 35);
    else if (v <= 4.0) baseStage = Math.round(35 + ((v - 1.0) / 3.0) * 25);
    else if (v <= 10.0) baseStage = Math.round(60 + ((v - 4.0) / 6.0) * 20);
    else if (v <= 24.0) baseStage = Math.round(80 + ((v - 10.0) / 14.0) * 14);
    else baseStage = Math.round(94 + Math.min(6, (v - 24.0) / 3.0));
  } else if (sysId === 'magic') {
    if (v <= 1) baseStage = 10;
    else if (v <= 2) baseStage = Math.round(10 + (v - 1) * 10);
    else if (v <= 4) baseStage = Math.round(20 + (v - 2) * 5);
    else if (v <= 10) baseStage = Math.round(30 + (v - 4) * 10);
    else baseStage = Math.round(90 + Math.min(10, (v - 10) * 4));
  } else if (sysId === 'cosmic') {
    if (v <= 30) baseStage = Math.round(Math.max(1, (v / 30) * 20));
    else if (v <= 200) baseStage = Math.round(20 + ((v - 30) / 170) * 20);
    else if (v <= 900) baseStage = Math.round(40 + ((v - 200) / 700) * 20);
    else if (v <= 6000) baseStage = Math.round(60 + ((v - 900) / 5100) * 20);
    else if (v <= 20000) baseStage = Math.round(80 + ((v - 6000) / 14000) * 14);
    else baseStage = Math.round(94 + Math.min(6, Math.log10(v / 20000) * 4));
  } else {
    baseStage = Math.round(20 + Math.log10(Math.max(0.01, v) * 100) * 9.5);
  }

  baseStage = Math.max(1, Math.min(100, baseStage));
  const qList = MASTERY_QUALITY_TIERS[sysId] || MASTERY_QUALITY_TIERS.murim;
  const quality = qList.find(q => q.id === qualityId) || qList[1] || qList[0];
  const trait = TRAIT_BLOODLINE_TIERS.find(t => t.id === traitId) || TRAIT_BLOODLINE_TIERS[0];
  const gear = WEAPON_GEAR_TIERS.find(g => g.id === gearId) || WEAPON_GEAR_TIERS[0];
  const exp = COMBAT_EXP_TIERS.find(e => e.id === expId) || COMBAT_EXP_TIERS[2];

  const totalMult = quality.mult * trait.mult * gear.mult * exp.mult * (1 + (Number(bonusPct) || 0) / 100);
  const roleHint = sysId === 'murim' ? '무인' : sysId === 'magic' ? '마법사' : sysId === 'scifi' ? '안드로이드' : '요괴';
  const baseSc = inferRoleStats100(roleHint, baseStage, sysId);
  const baseCp = computeCombatPower(baseStage, baseSc.stats6);
  const cp = Math.max(50, Math.round(baseCp * totalMult));
  const cpFormatted = formatCombatPower(cp);

  // Back-calculate effective stage when multipliers shift total combat power significantly
  const stage = Math.abs(totalMult - 1.0) < 0.001
    ? baseStage
    : Math.max(1, Math.min(100, Math.round(Math.log(Math.max(81, cp) / 80) / Math.log(1.132))));
  const sc = stage === baseStage ? baseSc : inferRoleStats100(roleHint, stage, sysId);
  const mastery = getGenreMasteryEquivalent(stage, sysId);
  const isUncharted = stage >= 95;
  const inputLabel = sysId === 'murim'
    ? `내공 ${v}갑자`
    : sysId === 'magic'
    ? `${v}서클 마법`
    : sysId === 'scifi'
    ? `출력 ${v.toLocaleString()} MW`
    : `${v.toLocaleString()}년 수련 영력`;

  const breakdown = `기초 ${formatCombatPower(baseCp)} × 숙련(×${quality.mult.toFixed(2)}) × 체질(×${trait.mult.toFixed(2)}) × 장비(×${gear.mult.toFixed(2)}) × 실전(×${exp.mult.toFixed(2)}) = ${cpFormatted}`;

  return {
    system: sysId,
    inputLabel,
    baseStage,
    stage,
    stageDelta: stage - baseStage,
    isUncharted,
    baseCp,
    totalMult: +totalMult.toFixed(2),
    cp,
    cpFormatted,
    breakdown,
    factors: { quality, trait, gear, exp },
    powerInfo: sc.powerInfo,
    stats6: sc.stats6,
    mastery,
    studioDirective: `[⚡ 정밀 전투력 설정: ${inputLabel} (${quality.label.split(' ')[0]} · ${trait.label.split(' ')[0]} · ${gear.label.split(' ')[0]}) → ${sc.powerInfo.badge} · ⚡ ${cpFormatted}${isUncharted ? ' (🔒 95+ 미지의 절대 영역)' : ''}]\n- 전투력 공식: ${breakdown}\n- 통합 6대 능력치: ${formatUnifiedStatsCompact(sc.stats6)}\n- 타 장르 환산: ⚔️ ${mastery.gapja}갑자 · ✨ ${mastery.circleLabel} · 👁️ ${mastery.yearsLabel}`
  };
}

// Live Bestiary 2,332 Rank Percentile & Closest 3 Rivals Matcher (v7.2.0)
export function evaluateBestiaryRankAndRivals(cp = 1000, bestiaryList = []) {
  const list = Array.isArray(bestiaryList) ? bestiaryList : [];
  if (!list.length) return { rank: 1, total: 0, topPct: 100, rivals: [], summary: '' };
  const targetCp = Math.max(50, Number(cp) || 100);
  const targetLog = Math.log(targetCp);
  let stronger = 0;
  const scored = list.map(c => {
    const cCp = Number(c.combatPower) || computeCombatPower(c.powerStage || 15);
    if (cCp > targetCp) stronger++;
    return { creature: c, cp: cCp, dist: Math.abs(Math.log(Math.max(50, cCp)) - targetLog) };
  });
  scored.sort((a, b) => a.dist - b.dist);
  const rank = stronger + 1;
  const total = list.length;
  const topPct = Math.max(0.1, +((rank / total) * 100).toFixed(1));
  const rivals = scored.slice(0, 3).map(s => ({
    id: s.creature.id,
    name: s.creature.name,
    powerStage: s.creature.powerStage,
    cp: s.cp,
    cpLabel: s.creature.combatPowerLabel || formatCombatPower(s.cp)
  }));
  const rivalNames = rivals.map(r => `《${r.name}(${r.powerStage}단계 · ${r.cpLabel})》`).join(', ');
  return {
    rank,
    total,
    topPct,
    rivals,
    summary: `🏆 전 세계 ${total.toLocaleString()}종 중 #${rank.toLocaleString()}위 (상위 ${topPct}%) · 호각 라이벌: ${rivalNames}`
  };
}

// Omniverse Power Pyramid Rebalancer (v7.1.0): Hard cap at 94 (ZERO entities >= 95).
// Reserves EX (91~94) exclusively for ~18 supreme primordial/pantheon-head deities (< 0.8% of 2,332).
const SUPREME_STAGE_OVERRIDES = {
  // 94단계: 태초 창세 근원 4종 (절대 상한)
  olympus_chaos: 94,
  chinese_pangu: 94,
  korean_mago: 94,
  chinese_yuanshi_tianzun: 94,
  // 93단계: 태초 모신·천황 5종
  korean_hwanin: 93,
  chinese_taishang_laojun: 93,
  chinese_nuwa: 93,
  olympus_gaia: 93,
  shinto_izanagi: 93,
  // 92단계: 6대 신화 최고 주신·수장 6종
  olympus_zeus: 92,
  norse_odin: 92,
  chinese_jade_emperor: 92,
  shinto_amaterasu: 92,
  sea_bathala: 92,
  olympus_typhon: 92,
  // 91단계: 태고 거신·삼청·창세신 5종
  norse_ymir: 91,
  chinese_tongtian_jiaozhu: 91,
  korean_cheonjiwang: 91,
  olympus_nyx: 91,
  sea_batara_guru: 91
};

export function rebalanceOmniverseStage(rawStage = 15, region = '', id = '') {
  if (id && Object.prototype.hasOwnProperty.call(SUPREME_STAGE_OVERRIDES, id)) {
    return SUPREME_STAGE_OVERRIDES[id];
  }
  const s = Math.max(1, Math.min(100, Math.round(Number(rawStage) || 15)));
  const r = String(region || '');

  // Lower-tier procedural catalogs & demon legion stay cleanly in F~A (max 56)
  if (r.endsWith('_lower') || r === 'demon_legion') {
    return Math.max(1, Math.min(56, Math.round(s * 0.92)));
  }
  // 6 Major Pantheons (non-supreme): cap at 90 (SSS極)
  if (['olympus', 'norse', 'shinto', 'korean', 'chinese', 'sea_myth'].includes(r)) {
    return Math.max(1, Math.min(90, Math.round(s * 0.90)));
  }
  // Solomon 72 Demons: cap at 88 (King tier 85~88)
  if (r === 'demon') {
    return Math.max(1, Math.min(88, Math.round(s * 0.90)));
  }
  // All Yokai, Ghosts & World Folklore Monsters: cap at 87 (Great Yokai / Great Onryo / Yama)
  return Math.max(1, Math.min(87, Math.round(s * 0.90)));
}

export function resolvePowerStage(rawStage = 15, genreHint = '') {
  const stage = Math.max(1, Math.min(100, Math.round(Number(rawStage) || 15)));
  const realmIdx = Math.min(9, Math.floor((stage - 1) / 10));
  const realm = OMNIVERSE_REALMS[realmIdx];
  const star = ((stage - 1) % 10) + 1;
  const phase = star <= 3 ? '초기' : star <= 6 ? '중기' : star <= 9 ? '후기' : '극의';

  const g = String(genreHint || '');
  const primaryTitle = /외신|심연|마왕|악마|원령|유령|괴물|코즈믹|COSMIC|흡혈|타락|사신|사이코|수마|요괴|귀신|흉수|강시/i.test(g)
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
  if (gap <= 5) {
    return {
      gap,
      tier: 'equal',
      tierLabel: '⚖️ 호각 격돌 (±5)',
      isAbsoluteGap: false,
      directive: `[🎬 4단계 전투 연출 — 호각 격돌 (${gap}단계 차)] 동급의 강자 간 승부입니다. 수십 합에 걸친 치열한 공방, 체력 소모, 미세한 심리전과 필살기 한 수로 승부가 갈리도록 팽팽하게 묘사하세요.`
    };
  }
  if (gap < 15) {
    return {
      gap,
      tier: 'edge',
      tierLabel: '⚔️ 경지 우세 (±6~14)',
      isAbsoluteGap: false,
      directive: `[🎬 4단계 전투 연출 — 경지 우세 (${gap}단계 차)] 상급자가 확실한 주도권을 쥐고 압박합니다. 하급자는 방어와 회피 위주로 버티되, 지형·상성·치명적 필살기를 노려야만 역전할 수 있는 긴박한 구도로 묘사하세요.`
    };
  }
  if (gap < 35) {
    return {
      gap,
      tier: 'absolute',
      tierLabel: '⚠️ 절대 경지 격차 (±15~34)',
      isAbsoluteGap: true,
      directive: `[⚖️ 100단계 절대 경지 격차 규칙 (${gap}단계 차)] 경지 차이가 15단계 이상 나는 하급 존재는 정면 대결로 상급 존재를 절대 쉽게 쓰러뜨릴 수 없습니다. 상급자의 기압·살기만으로 숨이 막히고 일반 공격이 무효화되는 압도적 차이를 묘사하며, 약자가 맞서려면 협공·금기 유물·약점 공략 등 합당한 대가가 반드시 필요합니다.`
    };
  }
  return {
    gap,
    tier: 'calamity',
    tierLabel: '🌌 신적 재앙 격차 (±35+)',
    isAbsoluteGap: true,
    directive: `[🌌 신적 재앙 경지 격차 (${gap}단계 차)] 인간과 자연재해 수준의 차원 격차입니다. 상급자의 존재만으로 공간이 왜곡되고 물리 법칙이 흔들리며, 하급자는 쳐다보는 것만으로 무릎이 꺾이고 이성이 흔들리는 경외와 공포를 압도적으로 묘사하세요.`
  };
}

export function buildCombatChoreographyDirective(playerStage = 15, opponentStages = []) {
  const valid = (opponentStages || []).map(Number).filter(n => Number.isFinite(n) && n > 0);
  if (!valid.length) return '';
  const maxOpp = Math.max(...valid);
  const rule = computePowerGapRule(playerStage, maxOpp);
  return `\n${rule.directive}`;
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
  if (/외신|심연|마왕|악마|원령|유령|괴물|코즈믹|COSMIC|흡혈|타락|사신|사이코|혈족|수마|요괴|귀신|흉수|강시/i.test(s)) return 'cosmic';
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
  { id: 'none', name: '미장착 (맨몸 경지)', system: null, stageBonus: 0, bonuses: {} },
  { id: 'cheonma_sword', name: '🗡️ 천마신검', system: 'murim', stageBonus: 5, bonuses: { PWR: 14, INF: 6 } },
  { id: 'plum_scroll', name: '📜 화산 매화비급', system: 'murim', stageBonus: 4, bonuses: { AGI: 12, ARC: 8 } },
  { id: 'poison_box', name: '☠️ 당가 만독함', system: 'murim', stageBonus: 4, bonuses: { SNS: 12, ARC: 10 } },
  { id: 'akashic_tome', name: '📖 아카식 마도서', system: 'magic', stageBonus: 6, bonuses: { ARC: 16, SNS: 8 } },
  { id: 'holy_grail', name: '🏆 성광의 성배', system: 'magic', stageBonus: 4, bonuses: { VIT: 12, INF: 10 } },
  { id: 'archmage_staff', name: '🪄 영원의 마탑 지팡이', system: 'magic', stageBonus: 5, bonuses: { ARC: 14, INF: 6 } },
  { id: 'omega_exosuit', name: '🤖 오메가 엑소수트', system: 'scifi', stageBonus: 5, bonuses: { PWR: 10, VIT: 14 } },
  { id: 'quantum_core', name: '💻 양자 해킹 코어', system: 'scifi', stageBonus: 5, bonuses: { ARC: 14, SNS: 12 } },
  { id: 'phase_blade', name: '⚡ 차원 위상 검', system: 'scifi', stageBonus: 4, bonuses: { AGI: 14, PWR: 8 } },
  { id: 'outer_god_eye', name: '👁️ 봉인된 외신의 눈', system: 'cosmic', stageBonus: 7, bonuses: { ARC: 18, INF: 10 } },
  { id: 'necronomicon', name: '📕 네크로노미콘 단편', system: 'cosmic', stageBonus: 6, bonuses: { ARC: 15, SNS: 10 } },
  { id: 'crimson_ring', name: '💍 진홍의 군주 반지', system: 'cosmic', stageBonus: 5, bonuses: { VIT: 12, INF: 12 } }
];

export function evaluateArtifactResonance(artifactId = 'none', charSystem = 'murim') {
  const art = LEGENDARY_ARTIFACTS.find(a => a.id === artifactId) || LEGENDARY_ARTIFACTS[0];
  if (!art || art.id === 'none' || !art.system) {
    return { type: 'none', bonusMult: 1.0, label: '' };
  }
  if (art.system === charSystem) {
    return { type: 'resonance', bonusMult: 1.06, label: '✨ 체계 공명 (+6%)' };
  }
  return { type: 'cross', bonusMult: 1.02, label: '🌀 이계 융합 (+2% 변칙)' };
}

const SIGNATURE_SKILL_POOL = {
  murim: {
    low: ['쾌속 삼연참', '유성보법', '강기 파열장'],
    mid: ['매화만개검(梅花滿開劍)', '혈마쇄혼장', '허공섬전보'],
    high: ['천마멸세검(天魔滅世劍)', '만검귀종(萬劍歸宗)', '일검단공'],
    ex: ['무극개천(無極開天)', '태극귀일·천지붕괴', '천마군림·절대영역']
  },
  magic: {
    low: ['아케인 미사일 연사', '플레임 랜스', '마력 역장 전개'],
    mid: ['6서클 체인 라이트닝', '빙결 고유결계', '시간 가속 영창'],
    high: ['9서클 메테오 스웜', '차원 단절 슬래시', '아카식 법칙 개변'],
    ex: ['창세언령·세계재구축', '별의 종말(슈퍼노바)', '영원의 시간 정지']
  },
  scifi: {
    low: ['플라즈마 펄스 사격', '광학 위장 기습', '전술 드론 포화'],
    mid: ['양자 위상 절단', 'EMP 광역 마비', '오버클럭 고속 기동'],
    high: ['궤도 양자 포격 요청', '나노 분해 폭풍', '특이점 중력 붕괴포'],
    ex: ['차원 도약 함대 일제사격', '엔트로피 역전 필드', '은하 소멸 광선']
  },
  cosmic: {
    low: ['원령의 저주 속삭임', '피의 갈고리', '그림자 늪 침식'],
    mid: ['심마 환각 전개', '진홍의 혈액 폭풍', '망자의 군세 소환'],
    high: ['심연의 눈 개안', '비유클리드 공간 붕괴', '이성 붕괴의 광기 합창'],
    ex: ['인식재해·존재 말소', '공허 외신 강림', '인과율 역행 포식']
  }
};

export function generateSignatureTechniques(char = {}, stage = 15, sysHint = '') {
  const sysId = POWER_SYSTEMS[sysHint] ? sysHint : detectPowerSystem(`${char.role || ''} ${char.ability || ''} ${char.faction || ''} ${sysHint}`);
  const pool = SIGNATURE_SKILL_POOL[sysId] || SIGNATURE_SKILL_POOL.murim;
  const tierKey = stage >= 81 ? 'ex' : stage >= 61 ? 'high' : stage >= 35 ? 'mid' : 'low';
  const tierLabel = tierKey === 'ex' ? '신화급 권능' : tierKey === 'high' ? '초절정 오의' : tierKey === 'mid' ? '상급 비기' : '실전 초식';
  const list = pool[tierKey];
  const seed = String(char.name || char.role || 'npc').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const autoPrimary = list[seed % list.length];
  const autoUltimate = list[(seed + 1) % list.length];
  const custom = String(char.signatureSkill || '').trim();
  return {
    sysId,
    tierLabel,
    primary: custom || autoPrimary,
    ultimate: custom ? autoPrimary : autoUltimate,
    display: custom ? `⚡ ${custom} (${tierLabel})` : `⚡ ${autoPrimary} · ${autoUltimate}`
  };
}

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
    return `<tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
      <td style="padding:5px; font-weight:800; color:var(--gold-bright);">${r.grade}</td>
      <td style="padding:5px;">${r.min}~${r.max}</td>
      <td style="padding:5px;">${r.murim} <span style="color:#fcd34d; font-size:0.67rem;">(${r.gapja})</span></td>
      <td style="padding:5px;">${r.magic} <span style="color:#93c5fd; font-size:0.67rem;">(${r.circle})</span></td>
      <td style="padding:5px;">${r.cosmic} <span style="color:#fda4af; font-size:0.67rem;">(${r.years})</span></td>
      <td style="padding:5px; font-weight:700; color:#6ee7b7;">⚡ ${r.cpRange}</td>
      <td style="padding:5px; color:#c4b5fd; font-size:0.67rem;">${aw}</td>
    </tr>`;
  }).join('');
  const sealedRow = `<tr style="background:rgba(244,63,94,0.12); border-top:1px solid rgba(244,63,94,0.35);">
    <td style="padding:6px 5px; font-weight:900; color:#fda4af;">🔒 미지</td>
    <td style="padding:6px 5px; font-weight:800; color:#fda4af;">95~100</td>
    <td style="padding:6px 5px; color:#fda4af;" colspan="3">도감 0종 (공석) — 무극초월 · 창세 너머 · 플레이어 최종 각성 전용 영역</td>
    <td style="padding:6px 5px; font-weight:800; color:#fda4af;">⚡ 1,040만~1,932만</td>
    <td style="padding:6px 5px; color:#fda4af; font-size:0.67rem;">👑 절대 공석</td>
  </tr>`;
  return `<div style="overflow-x:auto;"><table style="width:100%; border-collapse:collapse; font-size:0.72rem; text-align:left;">
    <thead><tr style="border-bottom:1px solid rgba(223,192,138,0.35); color:var(--gold-bright);">
      <th style="padding:5px;">등급</th><th style="padding:5px;">단계</th><th style="padding:5px;">⚔️ 무협 (갑자)</th><th style="padding:5px;">✨ 마법 (서클)</th><th style="padding:5px;">👁️ 요괴·신화 (연수)</th><th style="padding:5px;">⚡ 전투력 (CP)</th><th style="padding:5px;">👑 고유 각성</th>
    </tr></thead>
    <tbody>${rows}${sealedRow}</tbody>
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

  const resA = evaluateArtifactResonance(charA.artifactId || 'none', sysA);
  const resB = evaluateArtifactResonance(charB.artifactId || 'none', sysB);
  const skillsA = generateSignatureTechniques(charA, stageA, sysA);
  const skillsB = generateSignatureTechniques(charB, stageB, sysB);

  let effA = diagA.cp * (1 + stageA * 0.012) * condA.mult * resA.bonusMult;
  let effB = diagB.cp * (1 + stageB * 0.012) * condB.mult * resB.bonusMult;
  if (counter.advantage === 'A') effA *= 1.08;
  if (counter.advantage === 'B') effB *= 1.08;
  if (terrain.boost === sysA) effA *= 1.1;
  if (terrain.boost === sysB) effB *= 1.1;

  const ratio = effA / Math.max(1, effA + effB);
  const winRateA = Math.max(3, Math.min(97, Math.round(ratio * 100)));
  const winRateB = 100 - winRateA;
  const favorite = winRateA >= winRateB ? (charA.name || 'A') : (charB.name || 'B');
  const underdog = winRateA >= winRateB ? (charB.name || 'B') : (charA.name || 'A');
  const favSkill = winRateA >= winRateB ? skillsA.primary : skillsB.primary;
  const underSkill = winRateA >= winRateB ? skillsB.primary : skillsA.primary;
  const favDiag = winRateA >= winRateB ? diagA : diagB;
  const underDiag = winRateA >= winRateB ? diagB : diagA;

  const artNoteA = artA.artifact.id !== 'none' ? ` [${artA.artifact.name}${resA.label ? ` · ${resA.label}` : ''}]` : '';
  const artNoteB = artB.artifact.id !== 'none' ? ` [${artB.artifact.name}${resB.label ? ` · ${resB.label}` : ''}]` : '';
  const battleLog = [
    `1합: ${charA.name}이(가) [${skillsA.primary}] 전개 ↔ ${charB.name}이(가) [${skillsB.primary}]으로 맞대응`,
    `2합: ${terrain.label} · ${counter.label} 변수 작동 → ${favorite} 측이 ${underdog}의 약점(${underDiag.weakest.name}) 압박`,
    `결착: ${favorite}의 결정타 [${favSkill}] 적중! (${underdog}의 [${underSkill}] 반격 여부로 승부 분기)`
  ];
  const summary = `${favorite} 우세 (${Math.max(winRateA, winRateB)}%) · ${gapRule.tierLabel} · ${counter.label} · 역전 열쇠: ${favorite}의 약점(${favDiag.weakest.name} ${favDiag.weakest.val}) 공략`;
  const writeDirective =
    `[⚔️ 1:1 격전 구도: ${charA.name}${artNoteA}(${infoA.badge}, ${condA.label}) vs ${charB.name}${artNoteB}(${infoB.badge}, ${condB.label})]\n` +
    `- 필살기 격돌: ${charA.name} 《${skillsA.primary}》 vs ${charB.name} 《${skillsB.primary}》\n` +
    `- 전장 환경: ${terrain.label} | 예상 승률: ${charA.name} ${winRateA}% vs ${charB.name} ${winRateB}% | 상성: ${counter.label}\n` +
    `- ${charA.name} 강점/약점: ${diagA.strongest.name}(${diagA.strongest.val}) / ${diagA.weakest.name}(${diagA.weakest.val})\n` +
    `- ${charB.name} 강점/약점: ${diagB.strongest.name}(${diagB.strongest.val}) / ${diagB.weakest.name}(${diagB.weakest.val})\n` +
    `${gapRule.directive}`;

  return {
    winRateA, winRateB,
    stageA, stageB, infoA, infoB,
    statsA, statsB, artA: artA.artifact, artB: artB.artifact, resA, resB, condA, condB,
    skillsA, skillsB, battleLog,
    sysA: POWER_SYSTEMS[sysA], sysB: POWER_SYSTEMS[sysB],
    terrain, counter, diagA, diagB, gapRule,
    summary, writeDirective
  };
}

// Party vs Boss Raid Simulator (2v1 / 3v1 Cooperation & Synergy, v4.9.0)
export function simulateBossRaid(party = [], boss = {}, terrainId = 'neutral') {
  const allies = (party || []).filter(Boolean).slice(0, 3);
  if (!allies.length || !boss?.name) return null;
  const terrain = BATTLEFIELD_TERRAINS[terrainId] || BATTLEFIELD_TERRAINS.neutral;

  const evalUnit = (u) => {
    const sc = inferRoleStats100(u.role || '', u.powerStage || 0, `${u.ability || ''} ${u.appearance || ''}`);
    const art = applyArtifactToStats(u.powerStage || sc.powerStage, u.stats6 || sc.stats6, u.artifactId || 'none');
    const cond = COMBAT_CONDITIONS[u.condition || 'normal'] || COMBAT_CONDITIONS.normal;
    const stage = Math.max(1, Math.min(100, art.effectiveStage + cond.stageDelta));
    const sys = detectPowerSystem(`${u.role || ''} ${u.ability || ''} ${u.faction || ''}`);
    const res = evaluateArtifactResonance(u.artifactId || 'none', sys);
    const diag = diagnoseStatProfile(art.stats6);
    const skills = generateSignatureTechniques(u, stage, sys);
    let power = diag.cp * (1 + stage * 0.012) * cond.mult * res.bonusMult;
    if (terrain.boost === sys) power *= 1.1;
    return { char: u, stage, info: resolvePowerStage(stage, sys), sys, diag, skills, power };
  };

  const evalAllies = allies.map(evalUnit);
  const evalBoss = evalUnit(boss);

  const coopBonusPct = allies.length >= 3 ? 20 : allies.length === 2 ? 12 : 0;
  const hasFront = evalAllies.some(a => a.diag.strongest.key === 'PWR' || a.diag.strongest.key === 'VIT');
  const hasBack = evalAllies.some(a => a.diag.strongest.key === 'ARC' || a.diag.strongest.key === 'SNS' || a.diag.strongest.key === 'INF');
  const roleBonusPct = (hasFront && hasBack && allies.length >= 2) ? 6 : 0;

  let partyPower = evalAllies.reduce((sum, a) => sum + a.power, 0) * (1 + (coopBonusPct + roleBonusPct) / 100);
  // Boss gets slight solo-aura weight when facing multiple lower foes
  const maxAllyStage = Math.max(...evalAllies.map(a => a.stage));
  const gapRule = computePowerGapRule(maxAllyStage, evalBoss.stage);
  let bossPower = evalBoss.power * (allies.length >= 3 ? 1.55 : allies.length === 2 ? 1.25 : 1.0);
  if (evalBoss.stage - maxAllyStage >= 15) bossPower *= 1.15;

  const partyWinRate = Math.max(5, Math.min(95, Math.round((partyPower / Math.max(1, partyPower + bossPower)) * 100)));
  const bossWinRate = 100 - partyWinRate;
  const partyNames = evalAllies.map(a => `${a.char.name}(${a.info.shortBadge})`).join(' + ');
  const synergyLabel = `🤝 ${allies.length}인 협공 (+${coopBonusPct}%)${roleBonusPct ? ` · 🛡️ 전위/후위 조합 (+${roleBonusPct}%)` : ''}`;

  const writeDirective =
    `[🐉 보스 레이드 협공 구도: 파티 ${partyNames} (${partyWinRate}%) vs 보스 ${boss.name}(${evalBoss.info.badge}, ${bossWinRate}%)]\n` +
    `- 협공 시너지: ${synergyLabel} | 전장: ${terrain.label}\n` +
    `- 필살기 연계: 아군(${evalAllies.map(a => `《${a.skills.primary}》`).join(' + ')}) vs 보스 《${evalBoss.skills.primary}》\n` +
    `${gapRule.directive}`;

  return {
    partyWinRate, bossWinRate,
    evalAllies, evalBoss,
    coopBonusPct, roleBonusPct, synergyLabel,
    terrain, gapRule, writeDirective
  };
}

// Combat Aftermath & Loot Progression (v4.9.0)
export function computeCombatAftermath(winner = {}, loser = {}, options = {}) {
  const winBase = Number(winner.powerStage) || inferRoleStats100(winner.role || '').powerStage;
  const loseBase = Number(loser.powerStage) || inferRoleStats100(loser.role || '').powerStage;
  const gain = loseBase >= winBase ? 2 : 1;
  const nextStage = Math.min(100, winBase + gain);
  const lootedId = (options.lootArtifact && loser.artifactId && loser.artifactId !== 'none') ? loser.artifactId : null;
  const lootedArt = lootedId ? LEGENDARY_ARTIFACTS.find(a => a.id === lootedId) : null;

  const winnerPatch = {
    powerStage: nextStage,
    ...(lootedId ? { artifactId: lootedId } : {})
  };
  const loserPatch = {
    condition: 'injured',
    ...(lootedId ? { artifactId: 'none' } : {})
  };
  const logText = `💥 ${winner.name} 승리! 실전 깨달음으로 경지 +${gain}단계 (${winBase}→${nextStage}단계)${lootedArt ? ` · ${loser.name}의 ${lootedArt.name} 약탈!` : ''} / ${loser.name}은(는) 🩸 중상 상태 전환`;
  return { winnerPatch, loserPatch, gain, nextStage, lootedArtifact: lootedArt, logText };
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
