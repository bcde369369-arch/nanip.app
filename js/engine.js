// Engine Facade: Persistence + Core Engine Re-exports
import { STAT_DEFS } from './worlds.js';
import {
  clamp,
  getStatMod,
  formatMod,
  getXpToNextLevel,
  inferStatFromText,
  rollD20Check,
  useInventoryItem,
  buyShopItem,
  ITEM_EFFECTS,
  SHOP_CATALOG
} from './core/gameBrain.js';
import {
  createCampaignState,
  generateOfflineOutcome,
  executeTurnCommit,
  travelToRegion,
  restAtLocation,
  preValidateAction
} from './core/turnPipeline.js?v=2.148.0';
import { validateAIOutcome } from './core/outcomeValidator.js?v=2.148.0';
import { formatWorldTime, getWorldLocations, getLocationById } from './core/worldBrain.js?v=2.0.0';
import { getNpcsAtLocation } from './core/characterBrain.js?v=2.0.0';
import { retrieveRelevantMemories } from './core/memoryBrain.js';
import { getSkillBonus } from './core/skillBrain.js?v=1.4.0';

const SAVE_PREFIX = 'nanip_save_v3_';

export {
  clamp,
  getStatMod,
  formatMod,
  getXpToNextLevel,
  inferStatFromText,
  rollD20Check,
  useInventoryItem,
  buyShopItem,
  ITEM_EFFECTS,
  SHOP_CATALOG,
  formatWorldTime,
  getWorldLocations,
  getLocationById,
  getNpcsAtLocation,
  retrieveRelevantMemories,
  getSkillBonus,
  travelToRegion,
  restAtLocation,
  preValidateAction,
  validateAIOutcome
};

export { openStoryScene, settleGift, settleSoulAnswer } from './core/turnPipeline.js?v=2.148.0';
export { getStoryStatus } from './core/storyArc.js?v=1.146.0';

export function loadWorldSave(worldId) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + worldId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let notifyLocalSaveError = () => {};
export function onLocalSaveError(handler) {
  notifyLocalSaveError = handler;
}

/** Returns false when this device could not store the game (for example, storage is full). */
export function saveWorldState(state) {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(SAVE_PREFIX + state.worldId, JSON.stringify(state));
    return true;
  } catch (err) {
    notifyLocalSaveError(err);
    return false;
  }
}

/** Updates only the cloud link of the stored game, so an old tab never overwrites newer progress. */
export function saveCloudLink(state) {
  // Keys starting with "_" are the link itself or values the screen derives while rendering
  const progress = game => JSON.stringify(Object.entries(game).filter(([key]) => !key.startsWith('_')));
  const stored = loadWorldSave(state.worldId);
  if (!stored || progress(stored) !== progress(state)) return false;
  return saveWorldState(state);
}

export function clearWorldSave(worldId) {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(SAVE_PREFIX + worldId);
  }
}

export function createInitialState(world, playerName, cls, customStats) {
  return createCampaignState(world, playerName, cls, customStats);
}

export function runDemoTurn(world, state, actionText, choiceMeta = null, roll = null) {
  const inferred = inferStatFromText(actionText);
  // In the open world everyday things need no die
  const dice = roll || state.story?.open ? roll : rollD20Check(state.stats, choiceMeta?.stat || inferred.stat, choiceMeta?.dc || inferred.dc);
  return generateOfflineOutcome(world, state, actionText, choiceMeta, dice);
}

export function applyTurnResult(state, world, actionText, result, roll, turnId = null, choiceMeta = null) {
  const committed = executeTurnCommit(state, world, {
    turnId: turnId || `t-${state.turn}-${Date.now()}`,
    actionText,
    roll,
    outcome: result,
    skillId: choiceMeta?.skillId || null,
    choiceMeta
  });
  saveWorldState(committed.state);
  return committed.state;
}

export function exportNovelSummary(world, state) {
  const statLine = STAT_DEFS.map(s => `${s.name}(${s.key}) ${state.stats?.[s.key] ?? 10}`).join(' · ');
  const lines = [
    `[난입(NANIP) 외전 기록]`,
    `세계관: ${world.title}`,
    `주인공: ${state.playerName} (${state.originName} · ${state.roleName} · Lv.${state.level || 1})`,
    `통합 능력치: ${statLine}`,
    `최종 원작 이탈률: ${state.divergence}% | 보유 골드: ${state.gold || 0}G | 엔딩: ${state.endingTitle || '진행 중'}`,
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
