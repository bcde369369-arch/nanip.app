// Living World 10K Engine: 10,000 Independent Autonomous NPCs Simulated in Real Time
// Architecture: 3-Tier LOD (Tier 1 Active Stage / Tier 2 200 Notable / Tier 3 9,800 Citizens)
// Pure TypedArray-backed Utility AI — 10,000 entities simulated in ~2-5ms with ZERO AI cost.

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

  const rLen = regionNames.length;
  const fLen = factionNames.length;
  const roleLen = NPC_ROLES_10K.length;
  const traitLen = NPC_TRAITS_10K.length;

  for (let i = 0; i < count; i++) {
    regionIdx[i] = Math.floor(rng() * rLen);
    factionIdx[i] = Math.floor(rng() * fLen);
    roleIdx[i] = Math.floor(rng() * roleLen);
    stateIdx[i] = Math.floor(rng() * 6); // 0..5 alive states
    hp[i] = 65 + Math.floor(rng() * 36); // 65..100
    const isNotable = i < Math.min(200, Math.floor(count * 0.02));
    tier[i] = isNotable ? 2 : 3;
    gold[i] = isNotable ? 400 + Math.floor(rng() * 1600) : 15 + Math.floor(rng() * 280);
    power[i] = isNotable ? 45 + Math.floor(rng() * 55) : 10 + Math.floor(rng() * 40);
    age[i] = 17 + Math.floor(rng() * 48);
    traitIdx[i] = Math.floor(rng() * traitLen);
    nameSeed[i] = Math.floor(rng() * 0x7fffffff) ^ (i * 2654435761);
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
    personalLogs: new Map(),
    worldFeed: [],
    lastTickMs: 0,
    aliveCount: count,
    deadCount: 0,
    activeCombats: 0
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

export function tickLivingWorld10k(sim, steps = 1) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const count = sim.count;
  const rLen = sim.regionNames.length;
  const fLen = sim.factionNames.length;
  const { regionIdx, factionIdx, roleIdx, stateIdx, hp, gold, power, tier, traitIdx, nameSeed } = sim;

  let rngSeed = sim.rngState >>> 0;
  const fastRand = () => {
    // Xorshift32: ultra-fast deterministic PRNG for 10,000-entity loop
    rngSeed ^= rngSeed << 13;
    rngSeed ^= rngSeed >>> 17;
    rngSeed ^= rngSeed << 5;
    return (rngSeed >>> 0) / 4294967296;
  };

  const newEvents = [];
  let aliveCount = 0;
  let deadCount = 0;
  let activeCombats = 0;

  for (let s = 0; s < steps; s++) {
    sim.tick += 1;
    aliveCount = 0;
    deadCount = 0;
    activeCombats = 0;
    let tickEventBudget = 3; // cap feed entries per tick for crisp readability

    for (let i = 0; i < count; i++) {
      const curHp = hp[i];
      if (curHp === 0) {
        deadCount += 1;
        stateIdx[i] = 6; // 사망
        continue;
      }
      aliveCount += 1;

      const r = fastRand();
      const role = roleIdx[i];
      const trait = traitIdx[i];

      // Utility AI decision per independent entity
      if (curHp < 35) {
        // Injured: prioritize rest & recovery
        stateIdx[i] = 5;
        hp[i] = Math.min(100, curHp + 6 + Math.floor(r * 10));
        continue;
      }

      if (r < 0.14 && rLen > 1) {
        // Autonomous inter-region travel
        const nextR = (regionIdx[i] + 1 + Math.floor(fastRand() * (rLen - 1))) % rLen;
        regionIdx[i] = nextR;
        stateIdx[i] = 0;
      } else if (role === 1 || role === 2 || role === 6) {
        // Merchant / Herbalist / Blacksmith: independent economy & wealth accumulation
        stateIdx[i] = 1;
        const profit = 4 + Math.floor(fastRand() * (tier[i] <= 2 ? 45 : 18));
        gold[i] += profit;
        if (tickEventBudget > 0 && fastRand() < 0.00045) {
          const name = getNpc10kName(nameSeed[i]);
          const reg = sim.regionNames[regionIdx[i]];
          const msg = `${reg}의 ${NPC_ROLES_10K[role]} ${name}, 대형 거래 성사 (+${profit * 5}G · 자산 ${(gold[i] + profit * 4).toLocaleString()}G)`;
          gold[i] += profit * 4;
          recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 대형 거래를 성사시켰다.`);
          newEvents.push({ tick: sim.tick, kind: 'trade', npcId: i, npcName: name, region: reg, text: msg });
          tickEventBudget -= 1;
        }
      } else if ((role === 0 || role === 3 || role === 4 || role === 7) && (trait === 5 || r > 0.72)) {
        // Warrior / Mage / Knight / Mercenary: autonomous skirmish or duel
        stateIdx[i] = 3;
        activeCombats += 1;
        const dmg = Math.floor(fastRand() * 24);
        if (dmg >= curHp && fastRand() < 0.12) {
          // Permanent death in autonomous world clash
          hp[i] = 0;
          stateIdx[i] = 6;
          aliveCount -= 1;
          deadCount += 1;
          if (tickEventBudget > 0 && (tier[i] <= 2 || fastRand() < 0.06)) {
            const name = getNpc10kName(nameSeed[i]);
            const reg = sim.regionNames[regionIdx[i]];
            const fac = sim.factionNames[factionIdx[i] % fLen];
            const msg = `⚔️ ${reg} 교전 중 ${fac} 소속 ${NPC_ROLES_10K[role]} ${name}(전투력 ${power[i]}) 전사`;
            recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg}에서 적대 세력과 교전 중 전사.`);
            newEvents.push({ tick: sim.tick, kind: 'combat', npcId: i, npcName: name, region: reg, text: msg });
            tickEventBudget -= 1;
          }
        } else {
          hp[i] = Math.max(10, curHp - Math.floor(dmg * 0.5));
          if (fastRand() < 0.25) {
            power[i] = Math.min(999, power[i] + 1);
            if (tickEventBudget > 0 && tier[i] <= 2 && fastRand() < 0.008) {
              const name = getNpc10kName(nameSeed[i]);
              const reg = sim.regionNames[regionIdx[i]];
              const msg = `🔥 ${reg}에서 ${NPC_ROLES_10K[role]} ${name}, 격전 끝에 경지 돌파 (전투력 ${power[i]})`;
              recordPersonalLog(sim, i, `[틱 ${sim.tick}] ${reg} 전투에서 승리하며 전투력 ${power[i]} 달성.`);
              newEvents.push({ tick: sim.tick, kind: 'growth', npcId: i, npcName: name, region: reg, text: msg });
              tickEventBudget -= 1;
            }
          }
        }
      } else if (role === 5 || role === 8 || role === 10) {
        // Spy / Scholar / Adventurer: intel & exploration
        stateIdx[i] = 4;
        if (fastRand() < 0.08) gold[i] += 10;
      } else {
        // Training / study / daily rest
        stateIdx[i] = r < 0.5 ? 2 : 5;
        if (stateIdx[i] === 2 && fastRand() < 0.06) {
          power[i] = Math.min(999, power[i] + 1);
        }
      }
    }
  }

  sim.rngState = rngSeed >>> 0;
  sim.aliveCount = aliveCount;
  sim.deadCount = deadCount;
  sim.activeCombats = activeCombats;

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
    tickMs: sim.lastTickMs,
    newEvents
  };
}

export function getNpc10kProfile(sim, id) {
  if (!sim || id < 0 || id >= sim.count) return null;
  const alive = sim.hp[id] > 0;
  return {
    id,
    name: getNpc10kName(sim.nameSeed[id]),
    role: NPC_ROLES_10K[sim.roleIdx[id]],
    faction: sim.factionNames[sim.factionIdx[id] % sim.factionNames.length],
    regionIdx: sim.regionIdx[id],
    region: sim.regionNames[sim.regionIdx[id] % sim.regionNames.length],
    state: NPC_STATES_10K[sim.stateIdx[id]],
    trait: NPC_TRAITS_10K[sim.traitIdx[id]],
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
      if (!name.includes(q) && !role.includes(q) && !fac.includes(q) && String(i) !== q) continue;
    }
    out.push(getNpc10kProfile(sim, i));
  }
  return out;
}
