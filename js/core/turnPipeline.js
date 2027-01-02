// Unified Turn Pipeline (Phase 1 Core Engine Orchestrator)
import {
  createInitialWorldTime,
  advanceWorldTime,
  getWorldLocations,
  getLocationById,
  canTravel
} from './worldBrain.js?v=2.0.0';
import {
  createInitialNpcs,
  getNpcsAtLocation,
  validateNpcConstraints,
  recordNpcFact,
  runAutonomousNpcTick
} from './characterBrain.js?v=2.0.0';
import {
  clamp,
  inferStatFromText,
  rollD20Check,
  applyXpAndLevel
} from './gameBrain.js';
import { withHouses } from './chaebol.js?v=1.9.0';
import { POWERS, changePower, fillPowers, hasPowers, powerOf, usesInner, withPowers } from './powers.js?v=1.3.0';
import { settleVenture } from './venture.js?v=1.29.0';
import { settleIntrigue } from './intrigue.js?v=1.26.0';
import { settleSects } from './hiddenSects.js?v=1.9.0';
import { settleHunt } from './bookHunt.js?v=1.9.0';
import { settleTrade } from './bookTrade.js?v=1.7.0';
import { settleMagic } from './magic.js?v=1.8.0';
import { settleGrowth } from './growth.js?v=1.2.0';
import { learnedRise } from './learned.js?v=1.5.0';
import { settlePrice } from './closeCall.js?v=1.149.0';
import { crestNews, schoolWound } from './nineSchools.js?v=1.17.0';
import { strongWound } from './strongHouses.js?v=1.3.0';
import { darkWound } from './bloodCold.js?v=1.2.0';
import { guarded, openForms, paidFor, settleMastery } from './forms.js?v=1.39.0';
import { settleFortune, settleReels } from './fateReels.js?v=1.8.0';
import { isReal } from './realClock.js?v=1.1.0';
import { creatureOf, shareWound, showTurned } from './servantBody.js?v=1.9.0';
import { keepNear } from './ghostPower.js?v=1.0.0';
import { demonDid, freedWords, guardWound, settleDemons } from './demonGrowth.js?v=1.2.0';
import { bindingStatus, callingOf, LEARNED, learnedNow, openBook, stirLate, takeGift, settleCalling, settleFallen } from './soulBinding.js?v=1.49.0';
import { answerSoul, createSouls, meetSoul, settleSoulPrice, soulStatus } from './soulEngine.js?v=1.9.0';
import { marginOf } from './contest.js?v=1.151.0';
import { createMemoryEntry } from './memoryBrain.js';
import { createInitialSkills, advanceSkillProficiency } from './skillBrain.js?v=1.4.0';
import {
  createInitialFactions,
  createInitialQuests,
  updateQuestProgress,
  updateFactionReputation,
  resolveTacticalCombat
} from './questBrain.js?v=2.152.0';
import { settleGroup } from './ownHouse.js?v=1.23.0';
import { settleLeague } from './sectLeague.js?v=1.13.0';
import { settleMuster } from './sectMuster.js?v=1.14.0';
import { settleRule } from './sectRule.js?v=1.16.0';
import { settleClash } from './sectClash.js?v=1.17.0';
import { LEAST_HP } from './tomb.js?v=1.6.0';
import { beginOpen, callWay, findClue, isOpen, powerIds, refresh, spotOf } from './openWorld.js?v=1.140.0';
import { settleColor } from './coloring.js?v=1.11.0';
import { settleCarving } from './carving.js?v=1.22.0';
import { isTrial, settleHearts } from './heartRules.js?v=1.25.0';
import {
  createStoryState,
  placeInScene,
  getScene,
  getStoryStatus,
  formatScene,
  learnSkillsBefore,
  buildStoryChoices,
  judgeStoryTurn,
  describeStoryTurn,
  applyStoryTurn
} from './storyArc.js?v=1.158.0';

export function createCampaignState(world, playerName, cls, customStats) {
  const stats = customStats ? { ...customStats } : { ...cls.stats };
  const maxHp = clamp(75 + (stats.VIT - 10) * 5, 70, 130);
  const maxMp = clamp(70 + (stats.ARC - 10) * 5, 60, 130);
  const locations = getWorldLocations(world);
  const npcs = createInitialNpcs(world);
  const name = playerName.trim() || world.defaultPlayerName || '이방인';

  const state = {
    schemaVersion: 2,
    worldId: world.id,
    playerName: name,
    originName: cls.origin,
    classId: cls.id,
    roleName: cls.name,
    stats,
    level: 1,
    xp: 0,
    gold: 120,
    turn: 1,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    divergence: 8,
    worldTime: createInitialWorldTime(),
    locationId: locations[0].id,
    npcs,
    skills: world.story ? [] : createInitialSkills(cls.origin), // A story teaches skills as it goes
    quests: createInitialQuests(world),
    factions: createInitialFactions(world),
    inventory: [...cls.items],
    memories: [
      createMemoryEntry({
        turn: 1,
        kind: 'fate',
        locationId: locations[0].id,
        summary: `${name}(${cls.origin} · ${cls.name})이(가) ${locations[0].name}에 난입했다.`,
        importance: 0.9,
        tags: [cls.origin, locations[0].name]
      })
    ],
    processedTurnIds: [],
    currentOmen: world.originalFate,
    choices: world.initialChoices,
    isEnding: false,
    endingTitle: '',
    log: [
      {
        type: 'narrator',
        turn: 1,
        text: world.opening(name, cls)
      }
    ]
  };
  if (world.story) {
    // A game keeps the scenario it began with, so a later edit cannot shift the scenes under it
    if (world.scenario) state.scenario = structuredClone(world.scenario);
    openStoryScene(state, world, 0);
  }
  return state;
}

/** Starts the story at a scene. Used for a new game, and by the editor to try out a later scene. */
export function openStoryScene(state, world, sceneIndex) {
  state.story = { ...createStoryState(), learnsSkills: true, contests: true, marks: [], resolve: 0, pulledIn: [], charge: null, scene: sceneIndex };
  state.skills = [];
  learnSkillsBefore(state, world, sceneIndex);
  const scene = getScene(world, state.story);
  if (world.story.hasSouls) {
    // An adventure is built around the ability its own seed gives, so both must use the same one
    const { plan } = world.story;
    if (plan) state.story.adventure = plan;
    if (plan?.v >= 2) openBook(state, plan.seed, { withBottle: sceneIndex === 0 });
    else {
      state.story.souls = createSouls(plan ? () => plan.seed / 2 ** 31 : undefined);
      meetSoul(state, scene);
    }
  }
  if (world.story.open) beginOpen(state, world);
  // The angel and demon choices of the finale are normally earned on the way
  if (scene.isFinale) state.story.awakened = ['angel', 'demon'];
  placeInScene(state, world);
  // An adventure's first scene follows once the player has the first ability
  if (!awaitsFirstSoul(state)) state.log.push({ type: 'narrator', turn: 1, text: formatScene(scene) });
  state.choices = buildStoryChoices(world, state);
  state.currentOmen = storyOmen(world, state);
}

const awaitsFirstSoul = state => Boolean(state.story.adventure && state.story.scene === 0 && (soulStatus(state) || (bindingStatus(state)?.bottle && !bindingStatus(state).late)));

/** Answers the soul that is near. The first one of an adventure opens its first scene. */
export function settleSoulAnswer(state, world, answer) {
  const isFirst = awaitsFirstSoul(state);
  const next = answerSoul(state, answer);
  if (next !== state && isFirst) next.log.push({ type: 'narrator', turn: next.turn, text: formatScene(getScene(world, next.story)) });
  return next;
}

/** Takes the ability out of the bottle and opens the first scene. */
export function settleGift(state, world) {
  const isLate = Boolean(bindingStatus(state)?.late);
  const next = takeGift(state);
  if (next !== state && !isLate) next.log.push({ type: 'narrator', turn: next.turn, text: formatScene(getScene(world, next.story)) });
  return next;
}

function storyOmen(world, state) {
  const status = getStoryStatus(world, state);
  return `${status.actLabel} · ${status.goal}`;
}

export function buildDynamicChoices(world, state, locations) {
  if (world.story && state.story) return buildStoryChoices(world, state);
  const loc = getLocationById(locations, state.locationId);
  const localNpcs = getNpcsAtLocation(state.npcs, state.locationId);
  const npcA = localNpcs[0];
  const baseDc = clamp(11 + loc.danger, 12, 16);

  const choices = [];
  if (npcA) {
    choices.push({
      text: `${npcA.name}과(와) 현재 위기와 목표(${npcA.goal})에 대해 협력을 제안한다.`,
      hint: `영향력(INF) DC ${baseDc}`,
      tag: 'trust',
      stat: 'INF',
      dc: baseDc
    });
  }
  choices.push({
    text: `${loc.name} 주변을 정밀 탐색해 숨겨진 단서와 자원을 확보한다.`,
    hint: `감각(SNS) DC ${baseDc}`,
    tag: 'investigate',
    stat: 'SNS',
    dc: baseDc
  });
  choices.push({
    text: `${loc.name}의 적대 세력 및 균열 파동에 정면으로 맞서 전선을 연다.`,
    hint: `무력(PWR) DC ${baseDc + 1}`,
    tag: 'fight',
    stat: 'PWR',
    dc: baseDc + 1
  });

  return choices;
}

export function generateOfflineOutcome(world, state, actionText, choiceMeta, roll) {
  if (isOpen(state)) return openOutcome(world, state, actionText, choiceMeta, roll);
  const locations = getWorldLocations(world);
  const loc = getLocationById(locations, state.locationId);
  const localNpcs = getNpcsAtLocation(state.npcs, state.locationId);
  const primaryNpc = localNpcs[0] || state.npcs.find(n => n.isAlive);

  const inferred = inferStatFromText(actionText);
  const tag = choiceMeta?.tag || inferred.tag;

  const isSuccess = roll.outcome === 'success' || roll.outcome === 'crit_success';
  const isCritSuccess = roll.outcome === 'crit_success';
  const isCritFail = roll.outcome === 'crit_fail';

  const isExplicitEnding = tag === 'true_end' || tag === 'wild_end' || tag === 'escape_end';
  const isOpenWorld = world.openWorld === true || world.isCustom === true;
  const isLegacyShortWorldEnd = !isOpenWorld && state.turn >= (world.beats?.length || 2) + 1;

  if (isExplicitEnding || isLegacyShortWorldEnd) {
    const endingTitle = isCritSuccess
      ? '신화적 원작 파괴자 · 기적의 진엔딩'
      : isSuccess
      ? '원작 파괴자 · 새로운 세계선 엔딩'
      : '미완의 난입 · 고전 엔딩';
    const narrative = isSuccess
      ? `${state.originName} 출신 ${state.playerName}의 마지막 결단이 ${loc.name}의 운명을 완전히 재작성했다.\n\n"${actionText}"\n\n${primaryNpc ? primaryNpc.name + '이(가) 경이로운 눈빛으로 당신을 바라본다. ' : ''}원작의 파멸은 끝났고, 이제 이 세계는 당신이 쓴 새로운 역사로 나아간다.`
      : `마지막 순간 주사위 판정이 빗나가며 거센 역풍이 몰아쳤다!\n\n"${actionText}"\n\n간신히 위기는 넘겼으나 원작의 그림자가 남아 있다. 다시 도전해 세계선을 완벽히 뒤집어 보자.`;

    return {
      narrative,
      hpDelta: isSuccess ? 0 : isCritFail ? -24 : -12,
      mpDelta: -10,
      xpGain: isSuccess ? 80 : 35,
      goldDelta: isSuccess ? 100 : 20,
      divergenceDelta: isSuccess ? Math.max(12, 100 - state.divergence) : 6,
      npcTrustDelta: primaryNpc ? [{ id: primaryNpc.id, delta: isSuccess ? 18 : -5 }] : [],
      newItem: isCritSuccess ? '차원의 성유물' : isSuccess ? '세계선 변동의 증표' : '',
      omen: '원작의 운명이 결말에 도달했습니다.',
      choices: [],
      isEnding: true,
      endingTitle
    };
  }

  // Open-ended regional narrative (supports 100+ continuous turns)
  const beat = world.beats?.[Math.min(state.turn - 1, (world.beats?.length || 1) - 1)];
  let baseText = '';

  if (isOpenWorld && state.turn > 1) {
    const npcLine = primaryNpc
      ? `${primaryNpc.name}(${primaryNpc.faction})이(가) 당신의 움직임에 즉각 반응한다. "${isSuccess ? '훌륭한 판단이군. 이 기세를 이어가자!' : '조심해! 상황이 예기치 않게 흔들리고 있어!'}"`
      : `${loc.name}의 적막 속에 새로운 사건의 전조가 낮게 울려 퍼진다.`;
    baseText = `[${loc.name}] ${npcLine}\n\n${loc.desc}`;
  } else if (beat?.events) {
    baseText = beat.events[tag] || beat.events.custom;
  } else {
    baseText = `[${loc.name}] 당신의 난입 행동이 현장의 흐름을 바꾼다.`;
  }

  let narrative = baseText;
  if (isCritSuccess) {
    narrative = `[대성공 · ${roll.statName} 극한 발휘!] 완벽을 넘어선 기적이 일어났다!\n\n${baseText}`;
  } else if (isCritFail) {
    narrative = `[대실패 · 예상치 못한 역풍!] "${actionText}" — 결정적인 순간에 변수가 터지며 발이 꼬였다!\n\n적대 세력의 반격이 밀려오며 현장이 혼란에 빠진다.`;
  } else if (!isSuccess) {
    narrative = `[판정 실패 · 고전] "${actionText}" 시도가 목표 난이도(DC ${roll.dc})에 미치지 못했다.\n\n절반의 성과에 그쳤지만, 원작의 흐름에는 분명한 균열이 남았다.`;
  }

  if (world.story && state.story) {
    const verdict = judgeStoryTurn(world, state, actionText, choiceMeta, roll);
    const crit = isCritSuccess ? '[대성공] ' : isCritFail ? '[대실패] ' : '';
    narrative = crit + describeStoryTurn(verdict, actionText);
  }

  const isCombat = tag === 'fight' || (choiceMeta?.skillId && tag !== 'story');
  const combat = isCombat ? resolveTacticalCombat(roll, loc.danger) : null;

  const hpDelta = roll?.charge?.sure ? 0 : combat ? combat.hpDelta : isSuccess ? 0 : isCritFail ? -20 : roll?.contest && marginOf(roll) === 'narrow' ? -5 : -10;
  const mpDelta = choiceMeta?.mpCost ? -choiceMeta.mpCost : tag === 'magic' ? -14 : -5;
  const xpGain = (isCritSuccess ? 55 : isSuccess ? 35 : 15) + (combat?.bonusXp || 0);
  const goldDelta = (isCritSuccess ? 45 : isSuccess ? 20 : 5) + (combat?.bonusGold || 0);
  const divergenceDelta = isCritSuccess ? 14 : isSuccess ? 8 : 3;
  const npcTrustDelta = localNpcs.slice(0, 2).map(n => ({
    id: n.id,
    delta: isCritSuccess ? 14 : isSuccess ? 7 : -3
  }));

  if (combat) {
    narrative = `${narrative}\n\n[전술 교전] ${combat.note}`;
  }

  const lootPool = ['금창약', '마나 결정', '전술 보급팩'];
  const newItem = isCritSuccess ? lootPool[state.turn % lootPool.length] : '';

  const nextChoices =
    isOpenWorld && state.turn >= 2
      ? buildDynamicChoices(world, state, locations)
      : beat?.choices || buildDynamicChoices(world, state, locations);

  return {
    narrative,
    hpDelta,
    mpDelta,
    xpGain,
    goldDelta,
    divergenceDelta,
    npcTrustDelta,
    newItem,
    omen: beat?.omen || `원작 타임라인: ${loc.name}의 균열 압력이 점차 높아지고 있습니다.`,
    choices: nextChoices,
    isEnding: false,
    endingTitle: ''
  };
}

/** What a turn of the open world costs and brings. Money, trust and everything else follow from the verdict itself. */
function openOutcome(world, state, actionText, choiceMeta, roll) {
  const verdict = judgeStoryTurn(world, state, actionText, choiceMeta, roll);
  const isDangerous = verdict.kind === 'open' && (['event', 'fight', 'gate'].includes(verdict.act.type) || Boolean(choiceMeta?.skillId) || isTrial(state, verdict.act));
  const lost = roll && !roll.outcome.includes('success');
  const paid = choiceMeta?.load ? paidFor(state, choiceMeta) : null; // Reckoned here again: more power in it always costs more
  return {
    narrative: describeStoryTurn(verdict, actionText),
    hpDelta: !lost || roll.charge?.sure ? 0 : isDangerous ? (roll.outcome === 'crit_fail' ? -20 : roll.contest && marginOf(roll) === 'narrow' ? -6 : -12) : roll.outcome === 'crit_fail' ? -8 : 0,
    mpDelta: paid ? -paid.cost : choiceMeta?.mpCost ? -choiceMeta.mpCost : 0,
    xpGain: !roll ? 5 : roll.outcome === 'crit_success' ? 55 : lost ? 15 : 35,
    goldDelta: 0, divergenceDelta: 0, npcTrustDelta: [], newItem: '', omen: '', choices: [], isEnding: false, endingTitle: ''
  };
}

const NUMERIC_OUTCOME_FIELDS = ['hpDelta', 'mpDelta', 'goldDelta', 'xpGain', 'divergenceDelta'];

// Last line of defence: a string or NaN must never reach the save ("30" + 120 gold became 12030)
function withIntegerDeltas(outcome) {
  const safe = { ...outcome };
  for (const field of NUMERIC_OUTCOME_FIELDS) {
    if (!Number.isInteger(safe[field])) safe[field] = 0;
  }
  safe.npcTrustDelta = Array.isArray(safe.npcTrustDelta)
    ? safe.npcTrustDelta.filter(change => change && Number.isInteger(change.delta))
    : [];
  return safe;
}

/** The ability on 공력 that was used this turn: chosen, or unfolded in a duel. */
function wieldedOf(state, chosen, roll) {
  const skill = chosen || (roll?.duel?.some(r => r.held) ? state.skills?.find(s => s.gift) : null);
  return skill && usesInner(skill) ? skill : null;
}

export function executeTurnCommit(state, world, { turnId, actionText, roll, outcome: rawOutcome, skillId = null, choiceMeta = null }) {
  // Idempotency check: prevent duplicate rewards if same turnId is re-submitted
  if (turnId && Array.isArray(state.processedTurnIds) && state.processedTurnIds.includes(turnId)) {
    return { state, duplicate: true };
  }

  state = withHouses(withPowers(state));
  const outcome = withIntegerDeltas(rawOutcome);
  const paidWith = choiceMeta?.skillId ? state.skills?.find(s => s.id === choiceMeta.skillId) : null;
  const innerCost = paidWith && usesInner(paidWith) ? -outcome.mpDelta : 0; // Only 공력 has to do with a heart art
  const next = structuredClone(state);
  if (!Array.isArray(next.processedTurnIds)) next.processedTurnIds = [];
  if (turnId) {
    next.processedTurnIds.push(turnId);
    if (next.processedTurnIds.length > 200) next.processedTurnIds.shift();
  }

  // Judged on the state before this turn, so the narrative and the commit always agree
  const verdict = world.story && state.story ? judgeStoryTurn(world, state, actionText, choiceMeta, roll) : null;
  if (verdict && verdict.kind !== 'explore') placeInScene(next, world);

  const locations = getWorldLocations(world);
  next.log.push({ type: 'player', text: actionText });
  if (roll) next.log.push({ type: 'dice', roll });

  const deltas = [];
  if (verdict && roll?.fortune) {
    const settled = settleFortune(next, { fortune: roll.fortune, won: verdict.success, hpDelta: outcome.hpDelta });
    outcome.hpDelta = settled.hpDelta;
    deltas.push(...settled.deltas);
  }
  const spared = guarded(state, choiceMeta, outcome.hpDelta, roll);
  if (spared !== outcome.hpDelta) {
    outcome.hpDelta = spared;
    deltas.push({ label: '막아 냈다: 상처가 절반', kind: 'pos' });
  }
  const learnt = isOpen(state) ? schoolWound(state, outcome.hpDelta) : { label: '' }; // How this school takes a blow
  if (learnt.label) { outcome.hpDelta = learnt.hp; deltas.push({ label: learnt.label, kind: 'pos' }); }
  const forged = isOpen(state) ? strongWound(state, outcome.hpDelta) : { label: '' }; // A body hammered in the mountain
  if (forged.label) { outcome.hpDelta = forged.hp; deltas.push({ label: forged.label, kind: 'pos' }); }
  const scaled = isOpen(state) ? darkWound(state, outcome.hpDelta) : { label: '' };
  if (scaled.label) { outcome.hpDelta = scaled.hp; deltas.push({ label: scaled.label, kind: 'pos' }); }
  const used = paidWith || (roll?.duel?.some(r => r.held) ? state.skills?.find(s => s.gift) : null); // Chosen, or unfolded in a duel
  const acting = used && next.skills.find(s => s.id === used.id);
  const own = demonDid(next, acting, roll ? roll.outcome.includes('success') : null, outcome.hpDelta);
  outcome.hpDelta = own.hpDelta;
  keepNear(next, acting);
  deltas.push(...own.deltas);
  const shared = shareWound(next, acting, outcome.hpDelta);
  const eased = guardWound(next, acting, shared.hpDelta);
  outcome.hpDelta = eased.hpDelta;
  deltas.push(...shared.deltas, ...eased.deltas);
  if (outcome.hpDelta) {
    next.hp = clamp(next.hp + outcome.hpDelta, isOpen(state) && state.story.open.piece !== null ? Math.min(state.hp, LEAST_HP) : 0, next.maxHp || 100);
    deltas.push({ label: `체력 ${outcome.hpDelta > 0 ? '+' : ''}${outcome.hpDelta}`, kind: outcome.hpDelta > 0 ? 'pos' : 'neg' });
  }
  if (outcome.mpDelta && hasPowers(next)) {
    const id = powerOf(paidWith);
    const by = changePower(next, id, outcome.mpDelta);
    if (by) deltas.push({ label: `${POWERS[id].name} ${by > 0 ? '+' : ''}${by}`, kind: by > 0 ? 'pos' : 'neg' });
  } else if (outcome.mpDelta) {
    next.mp = clamp(next.mp + outcome.mpDelta, 0, next.maxMp || 100);
    deltas.push({ label: `${world.mpLabel} ${outcome.mpDelta > 0 ? '+' : ''}${outcome.mpDelta}`, kind: outcome.mpDelta > 0 ? 'pos' : 'neg' });
  }
  if (outcome.goldDelta) {
    next.gold = Math.max(0, (next.gold || 0) + outcome.goldDelta);
    deltas.push({ label: `골드 ${outcome.goldDelta > 0 ? '+' : ''}${outcome.goldDelta}G`, kind: outcome.goldDelta > 0 ? 'pos' : 'neg' });
  }
  const learned = learnedNow(next, outcome.xpGain);
  if (learned) {
    const levelNotices = applyXpAndLevel(next, learned);
    deltas.push({ label: `${LEARNED(next)} +${learned}`, kind: 'pos' });
    for (const notice of levelNotices) {
      deltas.push({ label: notice, kind: 'div' });
    }
  }
  if (outcome.divergenceDelta) {
    next.divergence = clamp(next.divergence + outcome.divergenceDelta, 0, 100);
    deltas.push({ label: `원작 이탈 +${outcome.divergenceDelta}%`, kind: 'div' });
  }

  if (Array.isArray(outcome.npcTrustDelta)) {
    for (const change of outcome.npcTrustDelta) {
      // The story keeps its own bond with this character, so ordinary trust must not drift from it
      if (verdict && change.id === world.story.bondNpcId) continue;
      const npc = next.npcs.find(n => n.id === change.id && n.isAlive);
      if (npc && change.delta) {
        npc.trust = clamp(npc.trust + change.delta, 0, 100);
        deltas.push({
          label: `${npc.name} 신뢰 ${change.delta > 0 ? '+' : ''}${change.delta}`,
          kind: change.delta > 0 ? 'pos' : 'neg'
        });
      }
    }
  }

  if (outcome.newItem) {
    next.inventory.push(outcome.newItem);
    deltas.push({ label: `아이템 획득: ${outcome.newItem}`, kind: 'pos' });
  }

  // Skill proficiency growth
  if (skillId && Array.isArray(next.skills)) {
    const skillUp = advanceSkillProficiency(next.skills, skillId);
    if (skillUp) deltas.push({ label: creatureOf(next, paidWith) ? `${paidWith.name} 솜씨가 늘어남 · 판정 +1` : skillUp, kind: 'div' }); // Its level is another thing
  }

  const held = (roll?.duel || []).filter(r => r.held);
  if (held.length) deltas.push({ label: `대결에 쓴 ${held[0].held.power} -${held.reduce((sum, r) => sum + r.held.cost, 0)}`, kind: 'neg' });
  deltas.push(...settleMastery(state, next, choiceMeta, held.map(r => r.held.index || 0)));

  // Faction reputation & Dynamic Quest tracking
  const isSuccess = roll ? (roll.outcome === 'success' || roll.outcome === 'crit_success') : true;
  const localNpcsNow = isOpen(next) ? [] : getNpcsAtLocation(next.npcs || [], next.locationId); // There the verdict moves the factions
  const facChanges = updateFactionReputation(next, localNpcsNow, isSuccess);
  for (const fc of facChanges) {
    deltas.push({ label: `${fc.name} 평판 ${fc.delta > 0 ? '+' : ''}${fc.delta}`, kind: fc.delta > 0 ? 'pos' : 'neg' });
  }

  const completedQuests = updateQuestProgress(next, { isSuccess, locationId: next.locationId });
  for (const q of completedQuests) {
    deltas.push({ label: `퀘스트 완료: ${q.title}`, kind: 'div' });
    if (q.reward?.gold) {
      next.gold = (next.gold || 0) + q.reward.gold;
      deltas.push({ label: `보상 +${q.reward.gold}G`, kind: 'pos' });
    }
    const reward = learnedNow(next, q.reward?.xp || 0);
    if (reward) {
      const lvUps = applyXpAndLevel(next, reward);
      deltas.push({ label: `보상 +${reward}XP`, kind: 'pos' });
      for (const n of lvUps) deltas.push({ label: n, kind: 'div' });
    }
    if (q.reward?.item) {
      next.inventory.push(q.reward.item);
      deltas.push({ label: `보상 아이템: ${q.reward.item}`, kind: 'pos' });
    }
  }

  // Advance World Time & Autonomous NPC Tick
  next.worldTime = advanceWorldTime(next.worldTime || createInitialWorldTime(), 1);
  // In an authored story people are where the scene puts them
  const npcMoves = world.story ? [] : runAutonomousNpcTick(next.npcs, locations, next.locationId, next.turn);

  // Record Knowledge Isolation fact for NPCs currently in the same location
  recordNpcFact(next.npcs, next.locationId, `Turn ${next.turn}: ${actionText.slice(0, 60)}`);

  // Record Memory Brain causal event
  if (!Array.isArray(next.memories)) next.memories = [];
  const lastMemId = next.memories.length ? next.memories[next.memories.length - 1].id : null;
  next.memories.push(
    createMemoryEntry({
      turn: next.turn,
      kind: outcome.divergenceDelta >= 10 ? 'fate' : 'event',
      locationId: next.locationId,
      summary: `[T${next.turn}] ${actionText.slice(0, 50)} → ${roll ? roll.outcomeLabel : '진행'}`,
      importance: roll?.outcome === 'crit_success' || roll?.outcome === 'crit_fail' ? 0.9 : 0.6,
      tags: [next.locationId, roll?.statKey || 'ACTION'],
      causeEventId: lastMemId
    })
  );
  if (next.memories.length > 200) {
    // Preserve high-importance fate memories while pruning oldest routine ones
    const idx = next.memories.findIndex(m => m.kind !== 'fate');
    if (idx !== -1) next.memories.splice(idx, 1);
  }

  if (verdict) {
    // Whatever was being decided before this turn is now decided
    delete next.story.duel;
    delete next.story.pending;
    deltas.push(...settlePrice(next, roll));
  }
  deltas.push(...settleSoulPrice(next, choiceMeta?.skillId));
  if (verdict) deltas.push(...settleReels(next, { roll, hpDelta: outcome.hpDelta, used: Boolean(roll?.charge) }));
  if (isOpen(next) && next.story.souls) { if (creatureOf(next, acting)) next.story.souls.last = acting.id; else delete next.story.souls.last; } // Whose power won what falls now
  const storyResult = verdict ? applyStoryTurn(next, world, verdict, outcome.told || null) : null;
  if (next.story?.adventure && verdict?.kind === 'scene') {
    const result = describeStoryTurn(verdict, actionText).replace(/\s+/g, ' ');
    next.story.history = [...(next.story.history || []), {
      scene: verdict.scene.title, did: actionText.slice(0, 80), ok: verdict.success, result: result.length > 110 ? `${result.slice(0, 110)}…` : result
    }].slice(-24);
  }
  if (storyResult) deltas.push(...storyResult.deltas);
  let sectPicture = null;
  const hearts = isOpen(next) && !storyResult?.ending
    ? settleHearts(state, next, { verdict, roll, text: actionText, spot: spotOf(next.story.open, next.story.open.spot), cost: innerCost, wielded: wieldedOf(state, paidWith, roll) }) : { deltas: [], text: '' };
  if (isOpen(next) && !storyResult?.ending) {
    const carving = settleCarving(state, next, { verdict, skillId: choiceMeta?.skillId });
    const color = settleColor(state, next, { verdict, cost: innerCost });
    hearts.deltas.push(...carving.deltas, ...color.deltas);
    hearts.text = [hearts.text, carving.text, color.text].filter(Boolean).join('\n\n');
    const magic = settleMagic(state, next, { verdict, skill: paidWith, spot: spotOf(state.story.open, state.story.open.spot) });
    hearts.deltas.push(...magic.deltas);
    hearts.text = [hearts.text, magic.text].filter(Boolean).join('\n\n');
    const trade = settleTrade(state, next, { verdict, text: actionText, spot: spotOf(state.story.open, state.story.open.spot) });
    hearts.deltas.push(...trade.deltas);
    hearts.text = [hearts.text, trade.text].filter(Boolean).join('\n\n');
    const hunt = settleHunt(state, next, { verdict });
    hearts.deltas.push(...hunt.deltas);
    hearts.text = [hearts.text, hunt.text].filter(Boolean).join('\n\n');
    const intrigue = settleIntrigue(state, next, { verdict });
    hearts.deltas.push(...intrigue.deltas);
    hearts.text = [hearts.text, intrigue.text].filter(Boolean).join('\n\n');
    hearts.deltas.push(...settleVenture(next, { verdict }).deltas);
    const group = settleGroup(next, { verdict });
    hearts.deltas.push(...group.deltas);
    hearts.text = [hearts.text, group.text].filter(Boolean).join('\n\n');
    const sects = settleSects(state, next, { verdict, city: spotOf(next.story.open, next.story.open.spot).city });
    sectPicture = sects.picture || null; // The last to touch the bond, and the one that may call back from death
    hearts.deltas.push(...sects.deltas);
    hearts.text = [hearts.text, sects.text].filter(Boolean).join('\n\n');
    const clash = settleClash(state, next, { verdict, powerIds });
    hearts.deltas.push(...clash.deltas);
    hearts.text = [hearts.text, clash.text].filter(Boolean).join('\n\n');
    const muster = settleMuster(next, { verdict, powerIds });
    hearts.deltas.push(...muster.deltas);
    hearts.text = [hearts.text, muster.text].filter(Boolean).join('\n\n');
    const rule = settleRule(state, next, { verdict, powerIds, findClue, callWay });
    hearts.deltas.push(...rule.deltas);
    hearts.text = [hearts.text, rule.text].filter(Boolean).join('\n\n');
    const league = settleLeague(next, { verdict });
    hearts.deltas.push(...league.deltas);
    hearts.text = [hearts.text, league.text].filter(Boolean).join('\n\n');
    const forms = openForms(next);
    hearts.deltas.push(...forms.deltas);
    hearts.text = [hearts.text, forms.text].filter(Boolean).join('\n\n');
    const demons = settleDemons(next, { verdict });
    hearts.deltas.push(...demons.deltas);
    hearts.text = [hearts.text, demons.text].filter(Boolean).join('\n\n');
    const fallen = settleFallen(next);
    hearts.deltas.push(...fallen.deltas);
    hearts.text = [hearts.text, fallen.text].filter(Boolean).join('\n\n');
    const growth = settleGrowth(next); // Last: whatever this turn taught is in it
    const rise = learnedRise(state, next);
    const stirs = stirLate(next);
    hearts.deltas.push(...rise.deltas, ...growth.deltas, ...stirs.deltas);
    hearts.text = [hearts.text, rise.text, growth.text, stirs.text].filter(Boolean).join('\n\n');
  }
  deltas.push(...hearts.deltas);
  if (isOpen(next) && !storyResult?.ending) deltas.push(...settleCalling(next, { hours: hoursOut(state, next, verdict), isAway: Boolean(verdict?.fx?.rest) || verdict?.act?.type === 'travel' }));
  if (isOpen(next) && !storyResult?.ending && !next.story.open.finale) refresh(next); // What can be trained may have changed

  if (deltas.length > 0) {
    next.log.push({ type: 'system', deltas });
  }

  next.turn += 1;
  next.currentOmen = outcome.omen || next.currentOmen;
  const worldPulse = npcMoves.length && !storyResult?.ending ? `\n\n[세계 동향] ${npcMoves[0]}` : '';
  next.log.push({
    type: 'narrator',
    turn: next.turn,
    text: `${outcome.narrative}${worldPulse}`
  });
  if (storyResult?.sceneText) next.log.push({ type: 'narrator', turn: next.turn, text: storyResult.sceneText });
  if (hearts.text) next.log.push({ type: 'narrator', turn: next.turn, text: hearts.text });
  const crest = isOpen(next) ? crestNews(state, next) : null;
  if (crest) next.log.push({ type: 'picture', turn: next.turn, ...crest });
  if (sectPicture) next.log.push({ type: 'picture', turn: next.turn, isWide: true, ...sectPicture });
  showTurned(next);

  // Cap visible log length safely for 100+ turn performance while preserving full memories[]
  if (next.log.length > 160) {
    next.log = next.log.slice(-160);
  }

  if (storyResult?.ending) {
    next.isEnding = true;
    next.endingTitle = storyResult.ending.title;
    next.choices = [];
  } else if (next.hp <= 0) {
    next.isEnding = true;
    const freed = freedWords(next);
    if (freed) next.log.push({ type: 'narrator', turn: next.turn, text: freed });
    next.endingTitle = world.story?.deathTitle || '쓰러진 난입자 · 배드 엔딩';
    next.choices = [];
  } else if (outcome.isEnding) {
    next.isEnding = true;
    next.endingTitle = outcome.endingTitle || '새로운 운명의 주인공';
    next.choices = [];
  } else {
    if (verdict) next.currentOmen = storyOmen(world, next);
    next.choices = !verdict && Array.isArray(outcome.choices) && outcome.choices.length > 0
      ? outcome.choices
      : buildDynamicChoices(world, next, locations);
  }

  return { state: next, duplicate: false };
}

/** How long the servants were out in a turn. Most acts do not move the clock that goes on by itself, but they take as much of them as before. */
function hoursOut(before, after, verdict) {
  if (!isReal(after.story.open) || !callingOf(after)?.perHour) return after.story.open.hours - before.story.open.hours;
  return (verdict?.fx?.hours || 0) + (verdict?.fx?.extraHours || 0);
}

export function travelToRegion(state, world, targetLocId) {
  const locations = getWorldLocations(world);
  const check = canTravel(locations, state.locationId, targetLocId);
  if (!check.ok) return { ok: false, reason: check.reason };

  const next = structuredClone(state);
  next.locationId = check.target.id;
  next.worldTime = advanceWorldTime(next.worldTime || createInitialWorldTime(), 1);
  const localNpcs = getNpcsAtLocation(next.npcs, check.target.id);
  const npcNames = localNpcs.map(n => n.name).join(', ') || '인기척 없음';

  next.log.push({
    type: 'system',
    deltas: [
      { label: `이동: ${check.target.name}`, kind: 'div' },
      { label: `현장 인물: ${npcNames}`, kind: 'pos' }
    ]
  });
  next.log.push({
    type: 'narrator',
    turn: next.turn,
    text: `[지역 이동 · ${check.target.name}]\n${check.target.desc}\n\n이곳에서 마주친 인물: ${npcNames}`
  });
  next.choices = buildDynamicChoices(world, next, locations);
  return { ok: true, state: next };
}

export function restAtLocation(state, world) {
  const locations = getWorldLocations(world);
  const loc = getLocationById(locations, state.locationId);
  if (!loc.safeRest) {
    return { ok: false, reason: `${loc.name}은(는) 위험 구역이라 휴식할 수 없습니다. 안전 지역으로 이동하세요.` };
  }
  const next = structuredClone(state);
  const hpHeal = Math.min(next.maxHp - next.hp, 30);
  const filled = hasPowers(next) ? fillPowers(next, 35) : null;
  const mpHeal = filled ? 0 : Math.min(next.maxMp - next.mp, 35);
  next.hp += hpHeal;
  next.mp += mpHeal;
  next.worldTime = advanceWorldTime(next.worldTime || createInitialWorldTime(), 1);
  next.log.push({
    type: 'system',
    deltas: [
      { label: `${loc.name} 휴식`, kind: 'div' },
      { label: `체력 +${hpHeal}`, kind: 'pos' },
      ...(filled || [{ label: `에너지 +${mpHeal}`, kind: 'pos' }])
    ]
  });
  return { ok: true, state: next };
}

/** Whether these words can be done. What the game itself offered (`offered`) always can: a dead man may well have left a shadow. */
export function preValidateAction(state, actionText, offered = false) {
  if (offered) return { ok: true };
  return validateNpcConstraints(state.npcs || [], actionText);
}
