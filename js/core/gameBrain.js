// Game Brain: Authoritative D20, Level/XP, Gold, Usable Items & Turn Idempotency

import { STAT_DEFS } from '../worlds.js';
import { fillPowers, hasPowers, levelPowers } from './powers.js?v=1.2.0';

export const ITEM_EFFECTS = {
  '금창약': { hp: 30, desc: '체력 +30 회복' },
  '치유 성수': { hp: 35, desc: '체력 +35 회복' },
  '자가수복 나노팩': { hp: 35, desc: '체력 +35 회복' },
  '생체 재생 앰플': { hp: 35, desc: '체력 +35 회복' },
  '응급 처치 키트': { hp: 30, desc: '체력 +30 회복' },
  '응급 치유약': { hp: 30, desc: '체력 +30 회복' },
  '만독해독단': { hp: 20, mp: 15, desc: '체력 +20, 에너지 +15 회복' },
  '혈단': { hp: 15, mp: 30, desc: '체력 +15, 에너지 +30 회복' },
  '마나 결정': { mp: 35, desc: '에너지 +35 회복' },
  '전술 보급팩': { hp: 25, mp: 25, desc: '체력 +25, 에너지 +25 회복' }
};

export const SHOP_CATALOG = [
  { name: '금창약', price: 45, desc: '체력 +30 회복' },
  { name: '마나 결정', price: 50, desc: '에너지 +35 회복' },
  { name: '전술 보급팩', price: 75, desc: '체력 +25, 에너지 +25 회복' }
];

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function getStatMod(score) {
  return Math.floor((score - 10) / 2);
}

export function formatMod(mod) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getXpToNextLevel(level) {
  return 100 + (level - 1) * 60;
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

export function rollD20Check(stats, statKey, dc = 13, rng = Math.random, extraBonus = 0) {
  const def = STAT_DEFS.find(s => s.key === statKey) || STAT_DEFS[0];
  const statVal = stats?.[def.key] ?? 10;
  const mod = getStatMod(statVal) + extraBonus;
  const d20 = Math.floor(rng() * 20) + 1;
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
    extraBonus,
    d20,
    total,
    dc,
    outcome,
    outcomeLabel
  };
}

export function applyXpAndLevel(state, xpGain) {
  if (!xpGain || xpGain <= 0) return [];
  const notices = [];
  state.xp = (state.xp || 0) + xpGain;
  let need = getXpToNextLevel(state.level || 1);
  while (state.xp >= need) {
    state.xp -= need;
    state.level = (state.level || 1) + 1;
    state.maxHp = (state.maxHp || 100) + 10;
    if (!hasPowers(state)) state.maxMp = (state.maxMp || 100) + 10;
    state.hp = state.maxHp;
    if (hasPowers(state)) levelPowers(state); else state.mp = state.maxMp;
    notices.push(`레벨 업! Lv.${state.level} (최대 체력${hasPowers(state) ? '과 열린 힘' : '·에너지'} +10, 완전 회복)`);
    need = getXpToNextLevel(state.level);
  }
  return notices;
}

export function useInventoryItem(state, itemName) {
  const idx = state.inventory.indexOf(itemName);
  if (idx === -1) return { ok: false, reason: '보유하지 않은 아이템입니다.' };
  const effect = ITEM_EFFECTS[itemName];
  if (!effect) return { ok: false, reason: `${itemName}은(는) 전투·탐험용 장비입니다.` };

  const next = structuredClone(state);
  next.inventory.splice(idx, 1);
  const deltas = [];
  if (effect.hp) {
    const before = next.hp;
    next.hp = clamp(next.hp + effect.hp, 0, next.maxHp || 100);
    deltas.push({ label: `체력 +${next.hp - before}`, kind: 'pos' });
  }
  if (effect.mp && hasPowers(next)) deltas.push(...fillPowers(next, effect.mp));
  else if (effect.mp) {
    const before = next.mp;
    next.mp = clamp(next.mp + effect.mp, 0, next.maxMp || 100);
    deltas.push({ label: `에너지 +${next.mp - before}`, kind: 'pos' });
  }
  next.log.push({
    type: 'system',
    deltas: [{ label: `아이템 사용: ${itemName}`, kind: 'div' }, ...deltas]
  });
  return { ok: true, state: next };
}

export function buyShopItem(state, itemName, priceMultiplier = 1.0) {
  const entry = SHOP_CATALOG.find(i => i.name === itemName);
  if (!entry) return { ok: false, reason: '판매하지 않는 물품입니다.' };
  const cost = Math.round(entry.price * priceMultiplier);
  const [purse, unit] = state.story?.open ? ['돈', '만 원'] : ['골드', 'G'];
  if ((state.gold || 0) < cost) {
    return { ok: false, reason: `${purse === '돈' ? '돈이' : '골드가'} 부족합니다. (필요: ${cost}${unit})` };
  }
  const next = structuredClone(state);
  next.gold -= cost;
  next.inventory.push(entry.name);
  next.log.push({
    type: 'system',
    deltas: [
      { label: `구매: ${entry.name}`, kind: 'pos' },
      { label: `${purse} -${cost}${unit}`, kind: 'neg' }
    ]
  });
  return { ok: true, state: next, cost };
}
