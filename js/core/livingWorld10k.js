// Living World 10K Cognitive NPC Engine (v2.3.0)
// 10,000 Independent Autonomous NPCs with:
// - GOAP (Goal-Oriented Action Planning: Revenge, Trade Empire, Martial Ascension, Survival)
// - Relationship & Butterfly Vendetta Graph (Allies avenge slain comrades by hunting killers)
// - Geographic Rumor Propagation Network (Information Asymmetry across regions)
// - Real-Time Emotion Matrix (평온, 야망, 경계, 분노, 공포)
// Pure TypedArray-backed simulation — ~3-7ms per 10,000-NPC tick, ZERO AI cost.

export const POPULATION_10K = 10000;

export const NPC_ROLES_10K = [
  '무사', '상인', '약초상', '마법사', '기사', '정보상',
  '대장장이', '용병', '학자', '성직자', '모험가', '시민'
];

export const NPC_STATES_10K = [
  '이동 중', '거래·상업', '수련·연구', '전투·교전', '탐색·정보', '휴식', '사망'
];

export const NPC_TRAITS_10K = [
  '냉철', '야망', '의협', '탐욕', '신중', '호전', '자비', '교활'
];

export const NPC_GOALS_10K = [
  '거상 등극', '경지 돌파', '복수 추적', '세력 확장', '비밀 탐색', '생존·은신'
];

export const NPC_EMOTIONS_10K = [
  '평온', '야망', '경계', '분노', '공포'
];

const SURNAMES = [
  '강', '고', '곽', '구', '권', '김', '남', '노', '류', '문', '민', '박', '배', '백', '서',
  '석', '선', '설', '성', '손', '송', '신', '심', '안', '양', '엄', '연', '오', '우', '유',
  '윤', '이', '임', '장', '전', '정', '조', '주', '진', '차', '채', '천', '최', '하', '한', '허', '홍', '황'
];

const GIVEN_A = [
  '가', '건', '경', '규', '기', '다', '도', '동', '라', '린', '명', '무', '민', '백', '비',
  '사', '상', '서', '선', '설', '성', '세', '소', '수', '시', '아', '연', '영', '예', '오',
  '우', '운', '원', '유', '윤', '은', '이', '인', '재', '정', '지', '진', '찬', '청', '태', '하', '한', '현', '혜', '호', '화', '휘'
];

const GIVEN_B = [
  '검', '경', '곤', '광', '규', '기', '담', '도', '랑', '령', '룡', '림', '명', '무', '민',
  '빈', '산', '서', '석', '선', '성', '솔', '수', '아', '안', '암', '연', '영', '오', '우',
  '운', '원', '월', '유', '윤', '율', '은', '인', '일', '재', '정', '조', '준', '지', '진', '천', '철', '풍', '하', '혁', '현', '호', '화', '환', '훈'
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || 'nanip-10k');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getNpc10kName(seedVal) {
  const s = SURNAMES[seedVal % SURNAMES.length];
  const a = GIVEN_A[((seedVal >>> 6) + 7) % GIVEN_A.length];
  const b = GIVEN_B[((seedVal >>> 13) + 19) % GIVEN_B.length];
  return `${s}${a}${b}`;
}

export function createLivingWorld10k({
  worldId = 'default',
  regions = ['중앙 광장', '암시장', '외곽 숲', '고대 유적', '성채'],
  factions = ['자유 상단', '수호 기사단', '암영 길드', '무림 맹주부', '무소속'],
  population = POPULATION_10K
} = {}) {
  const count = Math.max(100, Math.min(POPULATION_10K, Number(population) || POPULATION_10K));
  const regionNames = regions.length ? regions.map(r => (typeof r === 'string' ? r : r.name || '지역')) : ['중앙 지역'];
  const factionNames = factions.length ? factions.map(f => (typeof f === 'string' ? f : f.name || '세력')) : ['무소속'];

  const rng = mulberry32(hashSeed(worldId));
  const regionIdx = new Uint8Array(count);
  const factionIdx = new Uint8Array(count);
  const roleIdx = new Uint8Array(count);
  const stateIdx = new Uint8Array(count);
  const hp = new Uint8Array(count);
  const gold = new Uint32Array(count);
  const power = new Uint16Array(count);
  const tier = new Uint8Array(count);
  const age = new Uint8Array(count);
  const traitIdx = new Uint8Array(count);
  const nameSeed = new Uint32Array(count);

  // Cognitive Intelligence Arrays (v2.3.0)
  const goalIdx = new Uint8Array(count);
  const emotionIdx = new Uint8Array(count);
  const rivalId = new Int32Array(count).fill(-1);
  const allyId = new Int32Array(count).fill(-1);
  const rumorId = new Int16Array(count).fill(-1);

  const rLen = regionNames.length;
  const fLen = factionNames.length;
  const roleLen = NPC_ROLES_10K.length;
  const traitLen = NPC_TRAITS_10K.length;

  for (let i = 0; i < count; i++) {
    regionIdx[i] = Math.floor(rng() * rLen);
    factionIdx[i] = Math.floor(rng() * fLen);
    const role = Math.floor(rng() * roleLen);
    roleIdx[i] = role;
    stateIdx[i] = Math.floor(rng() * 6);
    hp[i] = 65 + Math.floor(rng() * 36);
    const isNotable = i < Math.min(200, Math.floor(count * 0.02));
    tier[i] = isNotable ? 2 : 3;
    gold[i] = isNotable ? 400 + Math.floor(rng() * 1600) : 15 + Math.floor(rng() * 280);
    power[i] = isNotable ? 45 + Math.floor(rng() * 55) : 10 + Math.floor(rng() * 40);
    age[i] = 17 + Math.floor(rng() * 48);
    traitIdx[i] = Math.floor(rng() * traitLen);
    nameSeed[i] = Math.floor(rng() * 0x7fffffff) ^ (i * 2654435761);

    // Role-aligned initial GOAP life goal
    if (role === 1 || role === 2 || role === 6) goalIdx[i] = 0; // 거상 등극
    else if (role === 0 || role === 3 || role === 4 || role === 7) goalIdx[i] = rng() < 0.7 ? 1 : 3; // 경지 돌파 / 세력 확장
    else if (role === 5 || role === 8 || role === 10) goalIdx[i] = 4; // 비밀 탐색
    else goalIdx[i] = rng() < 0.5 ? 5 : 0; // 생존·은신 / 거상

    emotionIdx[i] = traitIdx[i] === 1 || traitIdx[i] === 3 ? 1 : 0; // 야망 / 평온
  }

  // Pair up allies & seed a few initial rivalries among Notables so dynamic drama starts alive
  for (let i = 0; i < count - 1; i += 2) {
    if (rng() < 0.45) {
      allyId[i] = i + 1;
      allyId[i + 1] = i;
    }
  }
  const notableCap = Math.min(200, count);
  for (let i = 0; i < notableCap; i++) {
    if (rng() < 0.12) {
      const target = Math.floor(rng() * notableCap);
      if (target !== i && target !== allyId[i]) {
        rivalId[i] = target;
        goalIdx[i] = 2; // 복수 추적
        emotionIdx[i] = 3; // 분노
      }
    }
  }

  const initialRumors = [
    { id: 0, text: `${regionNames[0]} 지하에 고대 비급이 잠들어 있다는 소문`, originRegion: 0, spreadCount: 18 }
  ];
  for (let i = 0; i < Math.min(80, count); i++) {
    if (regionIdx[i] === 0) rumorId[i] = 0;
  }

  return {
    worldId,
    count,
    tick: 0,
    rngState: hashSeed(`${worldId}-sim-tick`),
    regionNames,
    factionNames,
    regionIdx,
    factionIdx,
    roleIdx,
    stateIdx,
    hp,
    gold,
    power,
    tier,
    age,
    traitIdx,
    nameSeed,
    goalIdx,
    emotionIdx,
    rivalId,
    allyId,
    rumorId,
    rumors: initialRumors,
    personalLogs: new Map(),
    worldFeed: [],
    lastTickMs: 0,
    aliveCount: count,
    deadCount: 0,
    activeCombats: 0,
    vendettaCount: 0
  };
}

function recordPersonalLog(sim, npcId, entry) {
  let list = sim.personalLogs.get(npcId);
  if (!list) {
    list = [];
    sim.personalLogs.set(npcId, list);
  }
  list.push(entry);
  if (list.length > 6) list.shift();
}

export function injectPlayerRumor(sim, regionIdx, rumorText) {
  if (!sim || !rumorText) return -1;
  const clean = String(rumorText).trim().slice(0, 90);
  if (!clean) return -1;
  const id = sim.rumors.length;
  const rIdx = Math.max(0, Math.min(sim.regionNames.length - 1, Number(regionIdx) || 0));
  let witnesses = 0;
  for (let i = 0; i < sim.count; i++) {
    if (sim.hp[i] > 0 && sim.regionIdx[i] === rIdx && (i % 4 === 0 || sim.tier[i] <= 2)) {
      sim.rumorId[i] = id;
      witnesses += 1;
    }
  }
  sim.rumors.push({ id, text: clean, originRegion: rIdx, spreadCount: witnesses });
  if (sim.rumors.length > 40) {
    // Keep registry bounded while preserving IDs
    sim.rumors[sim.rumors.length - 41] = null;
  }
  return id;
}

export function tickLivingWorld10k(sim, steps = 1) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const count = sim.count;
  const rLen = sim.regionNames.length;
  const fLen = sim.factionNames.length;
  const {
    regionIdx, factionIdx, roleIdx, stateIdx, hp, gold, power, tier, traitIdx, nameSeed,
    goalIdx, emotionIdx, rivalId, allyId, rumorId
  } = sim;

  let rngSeed = sim.rngState >>> 0;
  const fastRand = () => {
    rngSeed ^= rngSeed << 13;
    rngSeed ^= rngSeed >>> 17;
    rngSeed ^= rngSeed << 5;
    return (rngSeed >>> 0) / 4294967296;
  };

  const newEvents = [];
  let aliveCount = 0;
  let deadCount = 0;
  let activeCombats = 0;
  let vendettaCount = 0;
  const regionActiveRumor = new Int16Array(rLen).fill(-1);

  for (let s = 0; s < steps; s++) {
    sim.tick += 1;
    aliveCount = 0;
    deadCount = 0;
    activeCombats = 0;
    vendettaCount = 0;
    regionActiveRumor.fill(-1);
    let tickEventBudget = 4;

    for (let i = 0; i < count; i++) {
      const curHp = hp[i];
      if (curHp === 0) {
        deadCount += 1;
        stateIdx[i] = 6;
        continue;
      }
      aliveCount += 1;

      const r = fastRand();
      const role = roleIdx[i];
      const goal = goalIdx[i];
      const curR = regionIdx[i];

      // Rumor network: broadcast / receive local rumors in the same region
      if (rumorId[i] >= 0 && sim.rumors[rumorId[i]]) {
        if (regionActiveRumor[curR] < 0) regionActiveRumor[curR] = rumorId[i];
      } else if (regionActiveRumor[curR] >= 0 && r < 0.08) {
        rumorId[i] = regionActiveRumor[curR];
        const rm = sim.rumors[rumorId[i]];
        if (rm) rm.spreadCount += 1;
      }

      // 1. Survival Override: severely injured NPC feels fear & rests
      if (curHp < 35) {
        emotionIdx[i] = 4; // 공포
        stateIdx[i] = 5; // 휴식
        hp[i] = Math.min(100, curHp + 7 + Math.floor(r * 10));
        continue;
      }

      // 2. GOAP Goal = 복수 추적 (Revenge Hunting!)
      if (goal === 2 && rivalId[i] >= 0) {
        const target = rivalId[i];
        if (hp[target] === 0) {
          // Rival already dead -> vendetta resolved
          rivalId[i] = -1;
          goalIdx[i] = 1; // 경지 돌파
          emotionIdx[i] = 0; // 평온
        } else {
          vendettaCount += 1;
          emotionIdx[i] = 3; // 분노
          if (power[i] + 5 < power[target] && r < 0.65) {
            // Strategic GOAP: train first before confronting stronger rival!
            stateIdx[i] = 2;
            power[i] = Math.min(999, power[i] + 2);
            continue;
          }
          if (regionIdx[i] !== regionIdx[target]) {
            // Actively track and move toward rival's exact region
            regionIdx[i] = regionIdx[target];
            stateIdx[i] = 0;
            continue;
          }
          // Same region as rival -> Execute Vendetta Duel!
          stateIdx[i] = 3;
          activeCombats += 1;
          const myRoll = power[i] + Math.floor(fastRand() * 30);
          const enemyRoll = power[target] + Math.floor(fastRand() * 30);
          if (myRoll >= enemyRoll) {
            const dmg = 22 + Math.floor(fastRand() * 30);
            if (dmg >= hp[target]) {
              // Revenge achieved! Target slain permanently
              hp[target] = 0;
              stateIdx[target] = 6;
              rivalId[i] = -1;
              goalIdx[i] = 1;
              emotionIdx[i] = 1; // 야망
              power[i] = Math.min(999, power[i] + 3);
              const myName = getNpc10kName(nameSeed[i]);
              const tName = getNpc10kName(nameSeed[target]);
              const reg = sim.regionNames[curR];
              recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 원수 ${tName}에게 복수 성공!`);
              recordPersonalLog(sim, target, `[틱 ${sim.tick}] ${reg}에서 ${myName}의 복수에 당해 전사.`);

              // Butterfly Vendetta: slain target's ally vows revenge on killer!
              const tAlly = allyId[target];
              if (tAlly >= 0 && hp[tAlly] > 0 && tAlly !== i) {
                rivalId[tAlly] = i;
                goalIdx[tAlly] = 2;
                emotionIdx[tAlly] = 3;
                recordPersonalLog(sim, tAlly, `[틱 ${sim.tick}] 동료 ${tName}을 죽인 ${myName}에게 복수를 맹세함.`);
              }

              if (tickEventBudget > 0) {
                const msg = `🩸 [복수 결착] ${reg}에서 ${myName}(전투력 ${power[i]}), 원수 ${tName}을 추적 끝에 처단!`;
                const rId = injectPlayerRumor(sim, curR, `${myName}이 ${reg}에서 ${tName}을 처단했다는 소문`);
                if (rId >= 0) rumorId[i] = rId;
                newEvents.push({ tick: sim.tick, kind: 'vendetta', npcId: i, npcName: myName, region: reg, text: msg });
                tickEventBudget -= 1;
              }
            } else {
              hp[target] = Math.max(5, hp[target] - dmg);
              emotionIdx[target] = 3;
              if (rivalId[target] < 0) {
                rivalId[target] = i;
                goalIdx[target] = 2;
              }
            }
          } else {
            hp[i] = Math.max(10, curHp - (14 + Math.floor(fastRand() * 20)));
            emotionIdx[i] = hp[i] < 35 ? 4 : 3;
          }
          continue;
        }
      }

      // 3. GOAP Goal = 거상 등극 (Trade Empire)
      if (goal === 0 || role === 1 || role === 2 || role === 6) {
        if (r < 0.16 && rLen > 1) {
          regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
          stateIdx[i] = 0;
        } else {
          stateIdx[i] = 1;
          emotionIdx[i] = 1; // 야망
          const profit = 6 + Math.floor(fastRand() * (tier[i] <= 2 ? 55 : 22));
          gold[i] += profit;
          if (tickEventBudget > 0 && fastRand() < 0.00045) {
            const name = getNpc10kName(nameSeed[i]);
            const reg = sim.regionNames[regionIdx[i]];
            gold[i] += profit * 5;
            const msg = `💰 [거상 행보] ${reg}의 ${NPC_ROLES_10K[role]} ${name}, 대형 상단 계약 성사 (자산 ${gold[i].toLocaleString()}G)`;
            recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 대형 상단 계약을 성사시켰다.`);
            newEvents.push({ tick: sim.tick, kind: 'trade', npcId: i, npcName: name, region: reg, text: msg });
            tickEventBudget -= 1;
          }
        }
        continue;
      }

      // 4. GOAP Goal = 경지 돌파 / 세력 확장 (Martial Training & Faction Skirmish)
      if (goal === 1 || goal === 3) {
        if (r < 0.12 && rLen > 1) {
          regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
          stateIdx[i] = 0;
        } else if (r > 0.74 || traitIdx[i] === 5) {
          stateIdx[i] = 3;
          activeCombats += 1;
          const dmg = Math.floor(fastRand() * 22);
          if (dmg >= curHp && fastRand() < 0.08) {
            hp[i] = 0;
            stateIdx[i] = 6;
            aliveCount -= 1;
            deadCount += 1;
            if (tickEventBudget > 0 && (tier[i] <= 2 || fastRand() < 0.05)) {
              const name = getNpc10kName(nameSeed[i]);
              const reg = sim.regionNames[curR];
              const fac = sim.factionNames[factionIdx[i] % fLen];
              const msg = `⚔️ ${reg} 세력 충돌 중 ${fac} ${NPC_ROLES_10K[role]} ${name}(전투력 ${power[i]}) 전사`;
              recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg} 세력 충돌에서 전사.`);
              newEvents.push({ tick: sim.tick, kind: 'combat', npcId: i, npcName: name, region: reg, text: msg });
              tickEventBudget -= 1;
            }
          } else {
            hp[i] = Math.max(12, curHp - Math.floor(dmg * 0.45));
            if (fastRand() < 0.28) {
              power[i] = Math.min(999, power[i] + 1);
              emotionIdx[i] = 1;
              if (tickEventBudget > 0 && tier[i] <= 2 && fastRand() < 0.008) {
                const name = getNpc10kName(nameSeed[i]);
                const reg = sim.regionNames[curR];
                const msg = `🔥 [경지 돌파] ${reg}의 ${NPC_ROLES_10K[role]} ${name}, 실전 끝에 경지 돌파 (전투력 ${power[i]})`;
                recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 전투력 ${power[i]} 경지 돌파.`);
                newEvents.push({ tick: sim.tick, kind: 'growth', npcId: i, npcName: name, region: reg, text: msg });
                tickEventBudget -= 1;
              }
            }
          }
        } else {
          stateIdx[i] = 2;
          emotionIdx[i] = 2; // 경계
          if (fastRand() < 0.1) power[i] = Math.min(999, power[i] + 1);
        }
        continue;
      }

      // 5. Intel / Exploration / Survival
      if (r < 0.15 && rLen > 1) {
        regionIdx[i] = (curR + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
        stateIdx[i] = 0;
      } else {
        stateIdx[i] = goal === 4 ? 4 : 5;
        emotionIdx[i] = goal === 4 ? 2 : 0;
        if (goal === 4 && fastRand() < 0.08) gold[i] += 12;
      }
    }
  }

  sim.rngState = rngSeed >>> 0;
  sim.aliveCount = aliveCount;
  sim.deadCount = deadCount;
  sim.activeCombats = activeCombats;
  sim.vendettaCount = vendettaCount;

  if (newEvents.length) {
    sim.worldFeed = [...newEvents.reverse(), ...sim.worldFeed].slice(0, 25);
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  sim.lastTickMs = Math.max(0.1, Number((t1 - t0).toFixed(2)));

  return {
    tick: sim.tick,
    aliveCount,
    deadCount,
    activeCombats,
    vendettaCount,
    tickMs: sim.lastTickMs,
    newEvents
  };
}

export function getNpc10kProfile(sim, id) {
  if (!sim || id < 0 || id >= sim.count) return null;
  const alive = sim.hp[id] > 0;
  const rId = sim.rivalId[id];
  const aId = sim.allyId[id];
  const rmId = sim.rumorId[id];
  return {
    id,
    name: getNpc10kName(sim.nameSeed[id]),
    role: NPC_ROLES_10K[sim.roleIdx[id]],
    faction: sim.factionNames[sim.factionIdx[id] % sim.factionNames.length],
    regionIdx: sim.regionIdx[id],
    region: sim.regionNames[sim.regionIdx[id] % sim.regionNames.length],
    state: NPC_STATES_10K[sim.stateIdx[id]],
    trait: NPC_TRAITS_10K[sim.traitIdx[id]],
    goal: NPC_GOALS_10K[sim.goalIdx[id]],
    emotion: NPC_EMOTIONS_10K[sim.emotionIdx[id]],
    rivalId: rId,
    rivalName: rId >= 0 ? getNpc10kName(sim.nameSeed[rId]) : '',
    allyId: aId,
    allyName: aId >= 0 ? getNpc10kName(sim.nameSeed[aId]) : '',
    knownRumor: rmId >= 0 && sim.rumors[rmId] ? sim.rumors[rmId].text : '',
    hp: sim.hp[id],
    isAlive: alive,
    gold: sim.gold[id],
    power: sim.power[id],
    age: sim.age[id],
    tier: sim.tier[id],
    tierLabel: sim.tier[id] === 1 ? '1계층·주연' : sim.tier[id] === 2 ? '2계층·네임드' : '3계층·시민',
    history: sim.personalLogs.get(id) || []
  };
}

export function promoteNpc10kToActiveStage(sim, id) {
  const profile = getNpc10kProfile(sim, id);
  if (!profile) return null;
  sim.tier[id] = 1;
  recordPersonalLog(sim, id, `[틱 ${sim.tick}] 플레이어와 조우하여 1계층 주연으로 승격됨.`);
  return getNpc10kProfile(sim, id);
}

export function getRegionPopulationSummary(sim) {
  const counts = new Uint32Array(sim.regionNames.length);
  for (let i = 0; i < sim.count; i++) {
    if (sim.hp[i] > 0) counts[sim.regionIdx[i]] += 1;
  }
  return sim.regionNames.map((name, idx) => ({ regionIdx: idx, name, count: counts[idx] }));
}

export function queryNpcs10k(sim, { regionIdx = -1, query = '', limit = 12 } = {}) {
  const q = String(query || '').trim();
  const out = [];
  for (let i = 0; i < sim.count && out.length < limit; i++) {
    if (sim.hp[i] === 0) continue;
    if (regionIdx >= 0 && sim.regionIdx[i] !== regionIdx) continue;
    if (q) {
      const name = getNpc10kName(sim.nameSeed[i]);
      const role = NPC_ROLES_10K[sim.roleIdx[i]];
      const fac = sim.factionNames[sim.factionIdx[i] % sim.factionNames.length];
      const goal = NPC_GOALS_10K[sim.goalIdx[i]];
      if (!name.includes(q) && !role.includes(q) && !fac.includes(q) && !goal.includes(q) && String(i) !== q) continue;
    }
    out.push(getNpc10kProfile(sim, i));
  }
  return out;
}
