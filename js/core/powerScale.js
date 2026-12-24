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

  return {
    stage,
    grade: realm.grade,
    star,
    phase,
    realm,
    primaryTitle,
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
