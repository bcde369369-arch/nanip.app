import { STAT_DEFS, ORIGINS, WORLDS } from './worlds.js?v=5.19.0';
import { catalogLines } from './core/mysteries.js?v=1.2.0';
import { ilinCatalogLines } from './core/ilin.js?v=1.2.0';
import { weaponCatalogLines } from './core/legendWeapons.js?v=1.0.0';
import {
  getStatMod,
  formatMod,
  getXpToNextLevel,
  loadWorldSave,
  saveWorldState,
  saveCloudLink,
  getStoryStatus,
  openStoryScene,
  settleGift,
  settleSoulAnswer,
  onLocalSaveError,
  clearWorldSave,
  createInitialState,
  runDemoTurn,
  applyTurnResult,
  useInventoryItem,
  buyShopItem,
  ITEM_EFFECTS,
  SHOP_CATALOG,
  formatWorldTime,
  getWorldLocations,
  getLocationById,
  getNpcsAtLocation,
  getSkillBonus,
  travelToRegion,
  restAtLocation,
  preValidateAction,
  validateAIOutcome,
  exportNovelSummary
} from './engine.js?v=1.164.0';
import {
  AI_MODEL_CATALOG,
  ACT_BLUEPRINTS_10K,
  loadAISettings,
  saveAISettings,
  requestAITurn,
  requestAIDraftPrologue,
  requestAIStoryDnaExtraction,
  requestAIJson,
  requestAIMetered,
  requestAIPlotSuggestions,
  requestAIRewriteText,
  requestAIPersonaFusion,
  requestAIChapterMemorySync,
  requestAISelfReflectionPolish,
  requestAIConsistencyAudit,
  requestAIAutoFixFromAudit,
  requestAINextSentenceHints,
  requestAIBeatSheetPlan,
  requestAIBetaReaders,
  requestAIDeAiPolish,
  requestAIEmergentEpilogue,
  requestAICodexPortrait,
  requestAICodexExpandLore,
  requestAICodexAudition,
  mergeStoryMemory
} from './ai.js?v=5.167.0';
import {
  createEmptyStoryBible,
  normalizeStoryBible,
  mergeChapterMemoryIntoBible,
  compressArcsIfNeeded,
  buildLongFormContextPrompt,
  runLocalConsistencyAudit,
  compileChaptersToText,
  formatWebNovelParagraphs
} from './core/storyBible.js?v=4.0.0';
import {
  loadAuthorImprint,
  saveAuthorImprint,
  analyzeHumanScore
} from './core/humanizerEngine.js?v=3.6.0';
import {
  TOTAL_ENDING_COMBINATIONS,
  HIDDEN_SECRET_ENDINGS,
  evaluateGameDestiny,
  evaluateStudioDestiny,
  diffButterflyShift,
  computeWhatIfBranches,
  loadEndingGallery,
  saveEndingToGallery,
  deleteEndingFromGallery,
  loadTimelineForks,
  saveTimelineFork,
  deleteTimelineFork,
  renderEndingPosterSvg,
  renderDestinyRadarSvg,
  buildDestinyCrucibleChoices,
  buildNewGamePlusSeed
} from './core/destinyEngine.js?v=3.8.0';
import {
  saveSerialProject,
  loadSerialProject,
  serializeProjectBackup,
  parseProjectBackup
} from './core/serialStorage.js?v=1.10.0';
import {
  saveBookToShelf,
  listShelfBooks,
  deleteShelfBook,
  calculatePageCharBudget
} from './core/readerStorage.js?v=2.0.0';
import {
  NPC_ROLES_10K,
  NPC_PERSONALITIES_10K,
  NPC_SPEECH_STYLES_10K,
  NPC_CORE_VALUES_10K,
  createLivingWorld10k,
  tickLivingWorld10k,
  promoteNpc10kToActiveStage,
  injectPlayerRumor,
  generateNpc10kInstantBark,
  generateRandomCharacterSpec,
  addCustomNpcTo10k,
  queryNpcs10k,
  getTopStrongestNpcs10k
} from './core/livingWorld10k.js?v=4.9.0';
import {
  NANIP_PLATFORM_VERSION,
  ENGINE_CATEGORIES,
  NANIP_ENGINES,
  formatEngineRegistryMarkdown
} from './core/engineRegistry.js?v=7.96.1';
import { openCarving, openEngraving, openStall } from './engravingPanel.js?v=1.115.0';
import { digestOf, openNews, renderTicker } from './newsPanel.js?v=1.87.0';
import { canAlert, pictureOf, showAlert } from './newsAlert.js?v=1.10.0';
import { alertOf } from './core/newsWire.js?v=1.13.0';
import { FOLLOW, toggleFollow } from './core/follow.js?v=1.5.0';
import { clockAge, serverNow, syncClock } from './worldClock.js?v=1.0.0';
import { hourOf, hoursAt, isReal, isTied, lastActed, minuteAt, startReal } from './core/realClock.js?v=1.1.0';
import { openMapEngine } from './mapPanel.js?v=1.138.0';
import { openLiving } from './livingPanel.js?v=1.148.0';
import { openHeartCalc } from './heartCalcPanel.js?v=1.125.0';
import {
  CODEX_RELATION_TYPES,
  createEmptyCodex,
  loadCodex,
  saveCodex,
  upsertCodexCharacter,
  upsertCodexFaction,
  mergePersonaIntoCodex,
  linkCodexRelation,
  removeCodexRelation,
  buildMultiCastSummonDirective,
  buildPortraitPrompt,
  compressImageToDataUrl,
  exportCodexJson,
  importCodexJson,
  renderCodexRelationGraphSvg,
  renderCharacterProfileCardSvg
} from './core/npcCodex.js?v=4.10.0';
import {
  BATTLEFIELD_TERRAINS,
  LEGENDARY_ARTIFACTS,
  COMBAT_CONDITIONS,
  resolvePowerStage,
  inferRoleStats100,
  applyArtifactToStats,
  formatUnifiedStatsCompact,
  renderOmniverseRealmChartHtml,
  evaluateArtifactResonance,
  generateSignatureTechniques,
  detectPowerSystem,
  simulateDuel1v1,
  simulateBossRaid,
  computeCombatAftermath,
  simulateFactionWar,
  getBreakthroughInfo,
  computeCombatPower,
  formatCombatPower,
  getGenreMasteryEquivalent,
  calculatePowerFromMastery,
  evaluateBestiaryRankAndRivals,
  MASTERY_QUALITY_TIERS,
  TRAIT_BLOODLINE_TIERS,
  WEAPON_GEAR_TIERS,
  COMBAT_EXP_TIERS
} from './core/powerScale.js?v=7.2.0';
import {
  BESTIARY_CATEGORIES,
  OMNIVERSE_BESTIARY,
  filterBestiary,
  buildBestiaryCodexPayload,
  buildBestiaryStudioDirective
} from './core/bestiaryCatalog.js?v=7.2.0';
import {
  initFirebaseCloud,
  signInWithGoogleCloud,
  signOutCloud,
  pushCampaign,
  peekCampaign,
  listCampaigns,
  deleteCampaignSlot,
  loadCampaignFromCloud,
  publishWorldToCloud,
  fetchScenarioDocument,
  publishScenario,
  deleteScenarioVersion,
  listScenarioVersions,
  readLibraryIndex,
  readLibraryItem,
  writeLibraryItem,
  dropLibraryItem,
  getCloudUser
} from './cloud.js?v=1.9.0';
import { applyScenario } from './core/scenario.js?v=1.10.0';
import { STORY_PATHS, getScene, getStoryEpilogue } from './core/storyArc.js?v=1.156.0';
import { PRICES, openPrices, payFor } from './core/closeCall.js?v=1.147.0';
import { STANCES, STANCE_IDS, duelChance, duelHabit, duelLines, foeLean, heldNow, playExchange, setHold, stanceChance, startDuel } from './core/duel.js?v=1.147.0';
import { drawSoul, soulStatus } from './core/soulEngine.js?v=1.9.0';
import { actOnSoul, awakeServants, bindingStatus, canLetGo, drink, letGo, lossesOf, setAwake } from './core/soulBinding.js?v=1.49.0';
import { reelIcon, showSpin, turnReels } from './reelFx.js?v=1.7.0';
import { notesHtml, recordHtml, showNotes, openEarthMap, renderEarthBar } from './earthPanel.js?v=1.161.0';
import { openChaebol } from './chaebolPanel.js?v=1.111.0';
import { housesHere, houseChoice, dealAt, stallHere, bringGuests, goChoice, guestKeys, guestRoom, isOpen, livedOf, openStatus, passHours, plainChoice, readAct, skipTomb, syncCast, trialAt, withParticle } from './core/openWorld.js?v=1.138.0';
import { DEEP_ART, deepPicture } from './core/deepStory.js?v=1.1.0';
import { hintNow, isInTomb } from './core/tomb.js?v=1.6.0';
import { adventureBook, adventureWorld, newOpenGame } from './core/adventure.js?v=1.144.0';
import { openPrologue, soulRollShown } from './prologue.js?v=1.58.0';
import { collectArts, openHeartArts, renderHeartPanel } from './heartPanel.js?v=1.122.0';
import { fitOf, foeShape, formNote, formsOf, matchNow, giftFit, holdOf, payOf, strengthOf } from './core/forms.js?v=1.39.0';
import { fitLabel } from './core/affinity.js?v=1.4.0';
import { EAT, eatOf } from './core/heartDepths.js?v=1.2.0';
import { LOADS, LOAD_IDS, masteryOf } from './core/pour.js?v=1.1.0';
import { withHouses } from './core/chaebol.js?v=1.9.0';
import { isDrinking } from './core/soulDrink.js?v=1.1.0';
import { amountOf, powerName, powerOf, powerRows, usesInner, withPowers } from './core/powers.js?v=1.3.0';
import { portraitOf } from './core/heroPortrait.js?v=1.6.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { creatureStatus } from './core/servantBody.js?v=1.9.0';
import { renderLearned } from './learnedPanel.js?v=1.33.0';
import { growthRows } from './core/growth.js?v=1.2.0';
import { renderMagicPanel } from './magicPanel.js?v=1.8.0';
import { changeArt, mainArt, setBeyond, strainOf, turnPower, vesselOf } from './core/heartRules.js?v=1.25.0';
import { DEMONS, demonArt } from './core/demons.js?v=1.3.0';
import { collectSoul, renderBinding, renderGift, renderServants, renderSoulBook, renderSoulMeeting, spinSoulReels } from './soulPanel.js?v=1.59.0';
import { FORTUNE_TEXT, RESOLVE_FULL, PULL_BONUS, ULTIMATES, pullReels, reelOdds, reelStatus } from './core/fateReels.js?v=1.8.0';
import { addFortune, contestSummary, weighAction, oddsLabel, rollAction } from './core/contest.js?v=1.149.0';
import { collectEpilogue, formatEndingNumber, loadCollection, renderCollection } from './storyCollection.js?v=1.153.0';
import { loadLiveScenario } from './scenarioStore.js?v=1.13.0';
import { castDocId, loadLiveCast } from './castStore.js?v=1.31.0';
import { blendCalls, buildAdjustPrompt, buildBlendPrompt, buildJudgePrompt, readAdjusted, readBlend, readJudge, shuffled } from './core/styleBlend.js?v=1.3.0';
import { trialScene } from './core/styleTrial.js?v=1.132.0';
import { countShelf, takeFromShelf } from './core/sceneShelf.js?v=1.38.0';
import { countCheck, readLikes, scoreLikes } from './core/writingEngine.js?v=1.7.0';
import { createCastEditor } from './castEditor.js?v=1.144.0';
import { createGameMode } from './gameMode.js?v=1.0.0';
import { createScenarioEditor } from './scenarioEditor.js?v=1.165.0';
import {
  chapterBrief,
  chapterLength,
  pourNovel,
  realignSummaries,
  scenarioBible,
  scenarioCast,
  scenarioChapters,
  writeChapters
} from './core/scenarioChapters.js?v=1.146.0';
import { createCloudSync } from './core/cloudSync.js';
import {
  COVER_PALETTES,
  COVER_EMBLEMS,
  renderCoverSvg,
  extractPersonaFromNovel,
  mergePersonasLocal,
  generateDraftPrologue,
  analyzeNovelText,
  buildPublishedWorld,
  hydrateWorld,
  encodeWorldShareCode,
  decodeWorldShareCode,
  exportPublishedNovelHtml
} from './core/storyDna.js?v=1.20.0';
import {
  loadPublishedWorlds,
  savePublishedWorld,
  deletePublishedWorld,
  loadSavedPersonas,
  savePersonaToMemory,
  deleteSavedPersona,
  exportPersonaVaultJson,
  importPersonaVaultJson,
  putPersona,
  dropPersona,
  personaStamp,
  MAX_PERSONAS
} from './studio.js?v=3.10.0';
import {
  isSfxEnabled,
  setSfxEnabled,
  playD20RollAnimation
} from './diceFx.js?v=1.6.0';
import { playMephisto } from './mephistoFx.js?v=1.2.0';
import { SKY, THRONE, wakeEyes } from './eyesFx.js?v=1.0.0';
import { createPlanNote } from './planNote.js?v=1.1.0';
import { createLibrarySync } from './core/librarySync.js?v=1.0.0';
import { loadLink, saveLink, onLibraryChange } from './libraryStore.js?v=1.0.0';
import { dropWork, listWorks, loadText, putWork, saveText, workStamp } from './workStore.js?v=1.1.0';
import { aiTrouble } from './core/aiTrouble.js?v=1.1.0';
import { createWorkPanel, workSkillsHtml } from './workPanel.js?v=1.20.0';
import { createVaultPanel } from './vaultPanel.js?v=1.9.0';
import { budgetEstimate } from './core/budgetRead.js?v=1.5.0';
import { DARKNESS, readDarkness } from './core/houseStyle.js?v=1.3.0';
import { SCENE_KINDS, compareStyle, hasCraft, kindLabel, mergeCraft, numbersInWords } from './core/styleEngine.js?v=1.4.0';
import { readingCost } from './core/personaVault.js?v=1.9.0';
import { cleanNovel, fromQuickLook, hasEntries, isRead, publicPersona, splitNovel, styleOnly } from './core/workBook.js?v=1.8.0';
import { importNovelFile, paginateChapterText } from './core/novelImporter.js?v=1.3.3';
import {
  TOOL_DEFS,
  trackPageView,
  trackToolActivity,
  getClairvoyanceRange,
  getLivePulseEvents,
  summarizeClairvoyance,
  exportClairvoyanceCsv,
  clearClairvoyanceData,
  ADMIN_SESSION_KEY,
  isAdminAuthenticated,
  getAdminRoadmap,
  logoutAdminSession,
  recheckAdminSession,
  loadSpending,
  verifyAdminPassword
} from './clairvoyance.js?v=1.5.0';

let currentWorld = null;

// The official world as visitors get it: the published scenario, or the built-in story
let liveScenario = { version: 0, scenario: null };
const officialWorlds = () => WORLDS.map(w => (liveScenario.scenario ? applyScenario(w, liveScenario.scenario) : w));
const scenarioReady = loadLiveScenario(WORLDS[0], fetchScenarioDocument).then(live => {
  liveScenario = live;
  if (live.scenario && !$('lobbyView').classList.contains('hidden')) renderLobby();
});

/** A saved game continues with the scenario it was started with. */
// ----- What the author sends into every running game -----

const CAST_EVERY_MS = 90000;
let liveCast = null; // null until it was read once
let castReadAt = 0;

async function readLiveCast() {
  castReadAt = Date.now();
  liveCast = (await loadLiveCast(WORLDS[0].id, fetchScenarioDocument)) || liveCast;
  return liveCast;
}
const castReady = readLiveCast();

/** Between two turns: looks for news now and then, and lets it into the game that is running. */
async function followCast() {
  if (Date.now() - castReadAt > CAST_EVERY_MS) await readLiveCast();
  if (!liveCast || isBusy || !currentState || currentState.isEnding || !isOpen(currentState) || currentWorld?.isPreview || $('gameView').classList.contains('hidden')) return;
  if ((currentState.story.open.cast?.v || 0) === liveCast.version || currentState.story.open.event) return; // never in the middle of something
  const next = structuredClone(currentState);
  const { came } = syncCast(next, liveCast.cast, liveCast.version);
  keepState(next);
  renderGame();
  if (came.length) showToast(`세상에 새 소문이 돕니다: ${came.slice(0, 3).join(', ')}${came.length > 3 ? ` 외 ${came.length - 3}` : ''}`);
}

function worldForState(world, state) {
  if (!world.story) return world;
  if (state.scenario) return applyScenario(world, state.scenario);
  const base = WORLDS.find(w => w.id === world.id) || world;
  return adventureWorld(base, state) || base;
}

/** The official game: the prologue, the first die, and then this player's own story. A published scenario is played as it was written. */
async function startOfficialGame() {
  await Promise.all([scenarioReady, castReady]);
  const party = await vaultPanel.party().catch(() => null);
  const [base] = officialWorlds();
  let world = base;
  const hasBottle = !liveScenario.scenario;
  openPrologue({
    hasBottle,
    replacesSave: Boolean(loadWorldSave(base.id)),
    escapeHtml,
    onRoll: how => {
      world = hasBottle ? newOpenGame(base, Math.random, { isDeep: true, demon: how }) : base;
      const cls = world.origins[0].classes[0];
      clearWorldSave(world.id);
      currentWorld = world;
      const state = createInitialState(world, '', cls, { ...cls.stats });
      if (party && isOpen(state)) bringGuests(state, party);
      if (liveCast?.version && isOpen(state)) syncCast(state, liveCast.cast, liveCast.version);
      keepState(hasBottle ? drink(state, how) : drawSoul(state));
      return hasBottle ? bindingStatus(currentState) : soulStatus(currentState);
    },
    onAnswer: answer => (hasBottle ? acceptGift() : answerSoulMeeting(answer)),
    onDone: () => enterGame(currentWorld, currentState),
    onLeave: renderLobby
  });
}

const startAgain = world => (world.story && !world.isPreview ? startOfficialGame() : (clearWorldSave(world.id), openEntryModal(world)));
let currentState = null;
let livingWorld10k = null;
let sim10kTimer = null;
let sim10kRunning = true;
let selectedEntryWorld = null;
let selectedOriginId = ORIGINS[0].id;
let selectedClass = ORIGINS[0].classes[0];
let allocatedStats = { ...ORIGINS[0].classes[0].stats };
let bonusPoints = 5;
let aiSettings = loadAISettings();
let isBusy = false;
let toldTrouble = ''; // why the AI last did not answer, as told to the player
let studioStep = 1;
let studioWriteMode = 'ai'; // 'ai' | 'direct'
let studioExtractedPersona = extractPersonaFromNovel('');
let studioInjectSelection = { protagonist: false, factions: new Set(), npcs: new Set() };
let studioStoryMemory = { summaries: [], foreshadowing: [] };
let studioChapters = [{ title: '제1화', content: '' }];
let studioCurrentChapterIdx = 0;
let studioStoryBible = createEmptyStoryBible();
let studioUndoStack = [];
let studioFullNovelText = '';
let studioFullNovelMeta = '';
let studioLastSourceTitle = '';
let studioPaletteId = COVER_PALETTES[0].id;
let studioEmblemId = COVER_EMBLEMS[0].id;
let viewerBook = null;
let viewerFontSize = Number(localStorage.getItem('nanip_viewer_font') || 17);
let viewerLineHeight = Number(localStorage.getItem('nanip_viewer_lh') || 2.0);
let viewerFontFamily = localStorage.getItem('nanip_viewer_ff') || 'serif'; // 'serif' | 'sans'
let viewerMargin = localStorage.getItem('nanip_viewer_margin') || 'normal'; // 'narrow' | 'normal' | 'wide'
let viewerTtsRate = Number(localStorage.getItem('nanip_viewer_tts_rate') || 1.1);
let viewerTheme = localStorage.getItem('nanip_viewer_theme') || 'sepia';
let viewerMode = localStorage.getItem('nanip_viewer_mode') || (window.innerWidth > 860 ? 'double' : 'single'); // 'single' | 'double' | 'scroll'
if (viewerMode === 'book') viewerMode = 'double';
let ttsSpeaking = false;
let autoScrollRaf = null;
let adminRangeDays = 7;
let adminSelectedDate = null;
let adminEngineCategory = 'all';

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  // A scenario has scenes and endings, not numbered chapters
  if (studioScenario) msg = msg.replace(/제[\d,]+화/g, '이 글');
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function updateAIBadge() {
  const btn = $('aiSettingsBtn');
  const label = $('aiModeLabel');
  if (aiSettings.mode === 'byok' && aiSettings.apiKey) {
    btn.classList.add('active-ai');
    const pName = aiSettings.provider === 'claude' ? 'Claude' : aiSettings.provider === 'openai' ? 'ChatGPT' : 'Gemini';
    label.textContent = `실시간 AI (${pName})`;
  } else if (aiSettings.mode === 'server') {
    btn.classList.add('active-ai');
    const tierName = aiSettings.tier === 'pro' ? '3.1 Pro' : aiSettings.tier === 'fast' ? '2.5 Flash' : '하이브리드';
    label.textContent = `실시간 AI (${tierName})`;
  } else {
    btn.classList.remove('active-ai');
    label.textContent = '스토리 엔진 (무료)';
  }
}

function populateAIModelOptions(provider, selectedModel = '') {
  const select = $('aiModelSelect');
  if (!select) return;
  const list = AI_MODEL_CATALOG[provider] || AI_MODEL_CATALOG.gemini;
  select.innerHTML = list
    .map(m => `<option value="${m.id}" ${m.id === selectedModel ? 'selected' : ''}>${escapeHtml(m.label)}</option>`)
    .join('');
}

function stopViewerActiveTools() {
  document.body.classList.remove('viewer-zen');
  document.body.classList.remove('reader-active');
  const exitBtn = $('viewerExitZenBtn');
  if (exitBtn) exitBtn.classList.add('hidden');
  stopViewerTts();
  stopViewerAutoScroll();
}

function stopViewerTts() {
  ttsSpeaking = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
  const btn = $('viewerTtsBtn');
  if (btn) {
    btn.classList.remove('active-ai');
    btn.textContent = '🎧 듣기';
  }
}

function toggleViewerTts() {
  if (!viewerBook || !viewerBook.chapters.length) {
    showToast('먼저 소설 파일을 열어주세요.');
    return;
  }
  if (!('speechSynthesis' in window)) {
    showToast('현재 브라우저는 음성 읽어주기(TTS)를 지원하지 않습니다.');
    return;
  }
  if (ttsSpeaking) {
    stopViewerTts();
    return;
  }
  const ch = viewerBook.chapters[viewerBook.currentIndex];
  const pages = getCurrentChapterPages();
  const pageIdx = viewerBook.pageIndex || 0;
  const textToRead =
    viewerMode !== 'scroll'
      ? [pages[pageIdx], isBookDoubleSpread() ? pages[pageIdx + 1] : ''].filter(Boolean).join(' ')
      : ch.content.slice(0, 4000);

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(textToRead);
  utter.lang = 'ko-KR';
  utter.rate = viewerTtsRate;
  utter.onend = () => stopViewerTts();
  utter.onerror = () => stopViewerTts();

  ttsSpeaking = true;
  const btn = $('viewerTtsBtn');
  if (btn) {
    btn.classList.add('active-ai');
    btn.textContent = '⏹ 중지';
  }
  window.speechSynthesis.speak(utter);
}

function stopViewerAutoScroll() {
  if (autoScrollRaf) {
    cancelAnimationFrame(autoScrollRaf);
    autoScrollRaf = null;
  }
  const btn = $('viewerAutoScrollBtn');
  if (btn) {
    btn.classList.remove('active-ai');
    btn.textContent = '⏬ 자동';
  }
}

function toggleViewerAutoScroll() {
  if (!viewerBook || !viewerBook.chapters.length) {
    showToast('먼저 소설 파일을 열어주세요.');
    return;
  }
  if (autoScrollRaf) {
    stopViewerAutoScroll();
    return;
  }
  if (viewerMode !== 'scroll') {
    viewerMode = 'scroll';
    localStorage.setItem('nanip_viewer_mode', 'scroll');
    renderViewer();
  }
  const btn = $('viewerAutoScrollBtn');
  if (btn) {
    btn.classList.add('active-ai');
    btn.textContent = '⏸ 정지';
  }
  let lastTs = performance.now();
  const tick = (now) => {
    const dt = now - lastTs;
    lastTs = now;
    window.scrollBy(0, (dt / 1000) * 42);
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      stopViewerAutoScroll();
      return;
    }
    autoScrollRaf = requestAnimationFrame(tick);
  };
  autoScrollRaf = requestAnimationFrame(tick);
  showToast('⏬ 자동 스크롤 시작 (화면을 스크롤하거나 클릭하면 정지)');
}

// The library (서재), where people write and publish their own works, is closed to visitors for now.
// Set this to true to open it to everyone. Until then nobody sees the main-screen buttons (library-front):
// the admin opens it from the admin page, and is the only one who sees the smaller tools marked library-only.
const LIBRARY_OPEN = false;

function renderLibraryAccess() {
  document.body.classList.toggle('library-open', LIBRARY_OPEN);
  document.body.classList.toggle('library-admin', isAdminAuthenticated());
}

function renderLobby() {
  renderLibraryAccess();
  stopViewerActiveTools();
  document.body.removeAttribute('data-theme');
  $('lobbyView').classList.remove('hidden');
  $('gameView').classList.add('hidden');
  $('viewerView').classList.add('hidden');
  $('adminView').classList.add('hidden');
  $('backToLobbyBtn').classList.add('hidden');

  const grid = $('worldGrid');
  grid.innerHTML = '';

  renderPublishedWorldsSection();

  for (const world of officialWorlds()) {
    const saved = loadWorldSave(world.id);
    const card = document.createElement('article');
    card.className = `world-card featured${world.art ? ' has-art' : ''}`;
    card.innerHTML = `
      ${world.art ? `<div class="world-art"><img src="${world.art.src}" alt="${escapeHtml(world.art.alt)}" width="1344" height="756"><i class="world-glow"></i></div>` : ''}
      <div>
        <div class="world-top">
          <span class="genre-tag ${world.theme}">${world.genreLabel}</span>
          ${saved ? `<span class="save-badge">저장됨 · Turn ${saved.turn}</span>` : ''}
        </div>
        ${world.cover && !world.art ? `<div class="pub-card-cover">${renderCoverSvg({ title: world.title, author: world.author || 'NANIP', genreLabel: world.genreLabel, ...world.cover })}</div>` : ''}
        <h3>${escapeHtml(world.title)}</h3>
        <p class="world-premise">${escapeHtml(world.premise)}</p>
        <div class="world-meta">
          ${(world.tags || []).map(tag => `<span class="meta-chip">${tag}</span>`).join('')}
        </div>
      </div>
      <div class="world-actions">
        ${saved
          ? `<button class="btn btn-primary" data-continue="${world.id}">이어하기</button>
             <button class="btn btn-secondary" data-new="${world.id}">새로 난입</button>`
          : `<button class="btn btn-primary" data-new="${world.id}">${world.enterLabel}</button>`}
        ${loadCollection(world.id).endings.length ? '<button class="btn btn-secondary" data-collection>결말 도감</button>' : ''}
      </div>
      <p class="field-help party-line" data-party-line></p>
    `;
    grid.appendChild(card);
    if (world.art?.eyes) wakeEyes(card.querySelector('.world-art'), SKY, card.querySelectorAll('.world-actions .btn-primary'));
  }

  grid.querySelectorAll('[data-continue]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = WORLDS.find(w => w.id === btn.dataset.continue);
      const saved = loadWorldSave(world.id);
      if (world && saved) enterGame(world, saved);
    });
  });

  grid.querySelectorAll('[data-new]').forEach(btn => {
    btn.addEventListener('click', startOfficialGame);
  });

  grid.querySelector('[data-collection]')?.addEventListener('click', () => openStoryCollection(officialWorlds()[0]));
  showVaultButton();
}

let vaultFilled = false; // whether there is anybody in the vault to bring

/** The vault button on the admin page, and on the main screen who goes along into the next new game. */
async function showVaultButton() {
  const { all, party } = await vaultPanel.summary().catch(() => ({ all: 0, party: [] }));
  vaultFilled = all > 0;
  const works = !liveScenario.scenario; // guests live in the open world only
  const button = $('scenarioVaultBtn');
  button.disabled = !all || !works;
  button.textContent = party.length ? `창고에서 데려가기 (${party.length} 함께 감)` : '창고에서 데려가기';
  $('scenarioVaultNote').textContent = !works ? '지금은 수정본이 올라가 있어 새 게임에 데려갈 수 없습니다.' : !all ? '창고가 비어 있습니다. 서재에서 소설을 추출하면 쓸 수 있습니다.' : party.length ? `새로 난입하면 함께 갑니다: ${party.join(', ')}` : '고른 인물, 세력, 능력이 다음 새 게임에 함께 갑니다.';
  const line = document.querySelector('[data-party-line]');
  if (line) line.textContent = party.length && works ? `새로 난입하면 함께: ${party.slice(0, 5).join(', ')}${party.length > 5 ? ` 외 ${party.length - 5}` : ''}` : '';
}

function renderPublishedWorldsSection() {
  const pubGrid = $('publishedWorldGrid');
  if (!pubGrid) return;
  const customWorlds = loadPublishedWorlds();
  pubGrid.innerHTML = '';

  for (const world of customWorlds) {
    const saved = loadWorldSave(world.id);
    const coverSvg = renderCoverSvg({
      title: world.title,
      subtitle: world.cover?.subtitle || 'ENTER THE STORY',
      author: world.author || '작가',
      genreLabel: world.genreLabel || 'ORIGINAL',
      paletteId: world.cover?.paletteId || 'obsidian-gold',
      emblemId: world.cover?.emblemId || 'd20'
    });
    const card = document.createElement('article');
    card.className = 'world-card';
    card.innerHTML = `
      <div>
        <div class="pub-card-cover-row">
          <div class="pub-card-cover">${coverSvg}</div>
          <div>
            <div class="world-top" style="margin-bottom:8px;">
              <span class="genre-tag ${world.theme}">${escapeHtml(world.genreLabel || 'ORIGINAL')}</span>
              ${saved ? `<span class="save-badge">Turn ${saved.turn}</span>` : ''}
            </div>
            <h3 style="margin-bottom:6px;">${escapeHtml(world.title)}</h3>
            <div class="npc-role" style="margin-bottom:8px;">✍️ ${escapeHtml(world.author || '작가')} · 지역 ${(world.locations || []).length}곳 · NPC ${(world.npcs || []).length}명</div>
            <p class="world-premise" style="margin-bottom:0;">${escapeHtml(world.premise)}</p>
          </div>
        </div>
      </div>
      <div class="world-actions" style="flex-wrap:wrap;">
        ${saved
          ? `<button class="btn btn-primary" data-pub-continue="${world.id}">이어하기</button>
             <button class="btn btn-secondary" data-pub-new="${world.id}">새로 난입</button>`
          : `<button class="btn btn-primary" data-pub-new="${world.id}">난입하기</button>`}
        <button class="btn btn-secondary library-only" data-pub-share="${world.id}" title="공유 코드 복사">공유</button>
        <button class="btn btn-secondary library-only" data-pub-edit="${world.id}">수정</button>
        <button class="btn btn-secondary" data-pub-del="${world.id}">삭제</button>
      </div>
    `;
    pubGrid.appendChild(card);
  }

  pubGrid.querySelectorAll('[data-pub-continue]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = loadPublishedWorlds().find(w => w.id === btn.dataset.pubContinue);
      const saved = world && loadWorldSave(world.id);
      if (world && saved) enterGame(world, saved);
    });
  });

  pubGrid.querySelectorAll('[data-pub-new]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = loadPublishedWorlds().find(w => w.id === btn.dataset.pubNew);
      if (world) openEntryModal(world);
    });
  });

  pubGrid.querySelectorAll('[data-pub-share]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const world = loadPublishedWorlds().find(w => w.id === btn.dataset.pubShare);
      if (!world) return;
      if (!(await mayPublish({ ...world, extractedPersona: publicPersona(world.extractedPersona) }, world.privateOnly))) return;
      try {
        const code = encodeWorldShareCode(world);
        await navigator.clipboard.writeText(code);
        showToast('세계관 출판 공유 코드가 클립보드에 복사되었습니다!');
      } catch {
        showToast('공유 코드 복사에 실패했습니다.');
      }
    });
  });

  pubGrid.querySelectorAll('[data-pub-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const world = loadPublishedWorlds().find(w => w.id === btn.dataset.pubEdit);
      if (world) openStudioModal(world);
    });
  });

  pubGrid.querySelectorAll('[data-pub-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.pubDel;
      deletePublishedWorld(id);
      clearWorldSave(id);
      renderPublishedWorldsSection();
      showToast('출판된 세계관이 삭제되었습니다.');
    });
  });
}

// The scenario editor lends its scenario to the studio. Null while the writer works on a novel of their own
let studioScenario = null;
const STUDIO_SCENARIO_KEY = 'nanip_scenario_studio_v1';

/** AI tools write into whichever chapter is open, so chapters and projects must not change while one is working. */
function studioIsBusy(warn = true) {
  const busy = Boolean(document.querySelector('#studioModal button:disabled:not(#undoChapterBtn)'));
  if (busy && warn) showToast('AI가 글을 쓰고 있습니다. 끝난 뒤에 다시 눌러 주세요.');
  return busy;
}

const planNote = createPlanNote({
  ask: prompts => requestAIJson(prompts, aiSettings),
  scope: () => (studioScenario ? 'scenario' : $('studioWorldId').value || 'new'),
  toast: showToast,
  onFilled: () => { if (studioScenario) saveSerialDraftToStorage(); }
});

// What was read out of novels, and the check that keeps other people's work out of anything published
const workPanel = createWorkPanel({
  modal: $('workBookModal'),
  body: $('workBookBody'),
  ask: (prompts, task) => requestAIJson(prompts, aiSettings, task),
  askMetered: (prompts, task) => requestAIMetered(prompts, aiSettings, task),
  onStyle: keepCraft,
  toast: showToast,
  onUse: useWorkEntries,
  onProgress: (text, reading) => {
    $('workProgress').textContent = text;
    $('stopReadingBtn').classList.toggle('hidden', !reading);
  },
  // Personas from before the work book do not say whose novel they came from
  moreSources: () => loadSavedPersonas().filter(p => !p.source).map(p => ({
    title: `${p.sourceTitle || '예전에 뽑은 페르소나'} (예전에 뽑은 페르소나)`,
    names: [p.protagonist, ...(p.npcs || [])].map(n => n?.name || '').filter(name => name.length > 2),
    text: (p.samplePassages || []).join('\n')
  }))
});
setTimeout(() => refreshLibraryWorks(), 0);

// Everything ever read out of novels in one place, to take into a novel or a game
const vaultPanel = createVaultPanel({
  modal: $('vaultModal'),
  body: $('vaultBody'),
  toast: showToast,
  listWorks: () => workPanel.list(),
  remake: (picks, say) => workPanel.remakePicks(picks, say),
  fill: (picks, say) => workPanel.fillPicks(picks, say),
  freshen: (picks, say) => workPanel.freshPicks(picks, say),
  keep: records => workPanel.keepRecords(records),
  forget: (pick, run) => workPanel.forgetRecord(pick, run),
  onShow: show => workPanel.open({ show }),
  onParty: showVaultButton,
  styles: listStyles,
  onStyle: writeInStyle,
  onWrite: (ready, works) => useWorkEntries(ready, { title: works.length === 1 ? works[0].title : '창고에서 고른 것', own: works.every(w => w.own) }),
  onGame: party => {
    if (isBusy || !isOpen(currentState) || currentState.isEnding) { showToast('지금 장면이 끝난 뒤에 데려올 수 있습니다.'); return null; }
    const next = structuredClone(currentState);
    const came = bringGuests(next, party);
    if (came.people.length || came.factions.length || came.skills.length) { keepState(next); renderGame(); }
    return { ...came, room: guestRoom(next), here: guestKeys(next) };
  }
});

// ----- Personas and work books follow the Google account. The novels themselves stay on this device. -----

const LIBRARY_STATUS = {
  signedOut: '이 기기에만 보관 중입니다. Google로 로그인하면 다른 기기에서도 보입니다.',
  working: 'Google 계정과 맞추는 중입니다.',
  done: 'Google 계정에 보관했습니다. 같은 계정으로 로그인한 기기에서 모두 보입니다.',
  failed: 'Google 계정과 맞추지 못했습니다. 이 기기에는 그대로 있습니다. 잠시 뒤 다시 시도합니다.',
  refused: 'Google 계정에 보관할 권한이 없다고 나옵니다. 로그아웃했다가 다시 로그인해 주세요.',
  partly: '일부는 맞추지 못했습니다.'
};

const personaItem = p => ({ kind: 'persona', at: personaStamp(p), title: p.sourceTitle || p.label || '' });
const workItem = w => ({ kind: 'work', at: workStamp(w), title: w.title });
const isWorkId = id => id.startsWith('work-');

const librarySync = createLibrarySync({
  getUser: getCloudUser,
  maxPersonas: MAX_PERSONAS,
  hold: id => isWorkId(id) && workPanel.isBusy(), // a book that is being read is kept when the reading ends
  link: { load: loadLink, save: saveLink },
  cloud: { index: readLibraryIndex, read: readLibraryItem, put: writeLibraryItem, drop: dropLibraryItem },
  local: {
    list: async () => Object.fromEntries([
      ...loadSavedPersonas().filter(p => p.memoryId).map(p => [p.memoryId, personaItem(p)]),
      ...(await listWorks().catch(() => [])).map(w => [w.id, workItem(w)])
    ]),
    async read(id) {
      const data = isWorkId(id) ? (await listWorks()).find(w => w.id === id) : loadSavedPersonas().find(p => p.memoryId === id);
      return data && { ...(isWorkId(id) ? workItem : personaItem)(data), data };
    },
    async put(kind, data) {
      try {
        if (kind === 'work') await putWork(data); else putPersona(data);
      } catch { throw Object.assign(new Error('이 기기에 저장할 공간이 모자랍니다.'), { kind: 'item' }); }
      return (kind === 'work' ? workItem : personaItem)(data).at;
    },
    drop: async id => (isWorkId(id) ? dropWork(id) : dropPersona(id)),
    async split(id) {
      const mine = (await listWorks()).find(w => w.id === id);
      const copy = { ...mine, id: `work-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, title: `${mine.title} (이 기기에서 고친 것)` };
      await putWork(copy);
      const text = await loadText(id);
      if (text) await saveText(copy.id, text);
    }
  },
  onStatus: ({ kind, message }) => {
    $('personaCloudStatus').textContent = [LIBRARY_STATUS[kind], message].filter(Boolean).join(' ');
    $('personaCloudSignIn').classList.toggle('hidden', kind !== 'signedOut');
  },
  onChanged: () => {
    // The persona in use may have been changed on another device
    const newer = loadSavedPersonas().find(p => p.memoryId && p.memoryId === studioExtractedPersona?.memoryId);
    if (newer) studioExtractedPersona = newer;
    if (!$('studioModal').classList.contains('hidden')) {
      renderSavedPersonaVaultSelect();
      if (newer) renderExtractedPersonaCard();
    }
    workPanel.reload();
    refreshLibraryWorks();
    vaultPanel.reload();
    showVaultButton();
  }
});

let libraryTimer = 0;
function syncLibrarySoon(delay = 3000) {
  clearTimeout(libraryTimer);
  libraryTimer = setTimeout(() => {
    librarySync.run();
    if (workPanel.isBusy()) syncLibrarySoon(15000);
  }, delay);
}
onLibraryChange(() => syncLibrarySoon());
window.addEventListener('online', () => syncLibrarySoon(500));
document.addEventListener('visibilitychange', () => { if (!document.hidden && getCloudUser()) syncLibrarySoon(500); });

/** Puts entries of the work book into the writing tools, the plan and the character book. */
async function useWorkEntries(ready, work) {
  if (studioIsBusy()) return;
  const isEmpty = !studioExtractedPersona || studioExtractedPersona.label.startsWith('미추출');
  // An old persona may hold somebody else's people, so only its style goes on
  const base = isEmpty || studioExtractedPersona.source ? studioExtractedPersona : { ...styleOnly(studioExtractedPersona), memoryId: undefined };
  const add = (old = [], next) => [...next, ...old.filter(o => !next.some(n => n.name === (o.name || o) || (n.id && n.id === o.id)))];
  const words = ready.glossary.map(g => g.split(':')[0]);
  const persona = {
    ...base,
    source: base?.source || 'safe',
    label: isEmpty ? `${work.title} 설정` : base.label,
    npcs: add(base?.npcs, ready.npcs),
    factions: add(base?.factions, ready.factions),
    glossary: [...ready.glossary, ...(base?.glossary || []).filter(g => !words.includes(String(g).split(':')[0]))].slice(0, 24)
  };
  studioExtractedPersona = savePersonaToMemory(persona, persona.sourceTitle || `${work.title} 설정`) || persona;
  if (!$('studioModal').classList.contains('hidden')) {
    planNote.change(() => {
      const names = $('studioFactions').value.split(',').map(s => s.trim()).filter(Boolean);
      $('studioFactions').value = [...new Set([...names, ...ready.factions.map(f => f.name)])].join(', ');
      const people = $('studioNpcs').value.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
      const have = people.map(p => p.split(':')[0].trim());
      $('studioNpcs').value = [...people, ...ready.npcs.filter(n => !have.includes(n.name)).map(n => `${n.name}:${n.role}:${n.faction.split(/[,:]/)[0].slice(0, 30)}`)].join(', ');
    });
    renderSavedPersonaVaultSelect();
    renderExtractedPersonaCard();
    renderMemoryInjectPicker();
    if (studioScenario) saveSerialDraftToStorage();
  }
  let codex = await loadCodex();
  const from = work.own ? work.title : '내 것으로 바꾼 설정';
  for (const [list, items, upsert] of [['characters', ready.npcs, upsertCodexCharacter], ['factions', ready.factions, upsertCodexFaction]]) {
    for (const item of items) {
      // The latest wording replaces the earlier one; the picture stays
      const old = codex[list].find(x => x.id === item.id);
      codex[list] = codex[list].filter(x => x.id !== item.id);
      codex = upsert(codex, { ...item, sourceTitle: from, portraitDataUrl: old?.portraitDataUrl, favorite: old?.favorite });
    }
  }
  await saveCodex(codex);
  showToast(`인물 ${ready.npcs.length} · 세력 ${ready.factions.length} · 능력 ${ready.glossary.length}개를 글쓰기와 NPC 도감에 넣었습니다.`);
}

/** A title of its own: a persona saved under a title that is taken replaces the older one. */
function newPersonaTitle() {
  const taken = loadSavedPersonas().map(p => p.sourceTitle);
  let n = taken.length + 1;
  while (taken.includes(`소설 페르소나 ${n}`)) n++;
  return `소설 페르소나 ${n}`;
}

/** Whether this may go out: nothing in it may come from somebody else's novel. */
async function mayPublish(value, privateOnly = false) {
  if (privateOnly) {
    showToast('읽던 책의 장면으로 만든 세계관이라 나만 볼 수 있습니다. 공유하거나 올릴 수 없습니다.');
    return false;
  }
  try {
    return await workPanel.guard(value);
  } catch (err) {
    showToast(`원작과 겹치는지 검사하지 못해 올리지 않았습니다. (${err?.message || '저장소 오류'})`);
    return false;
  }
}

let libraryWorks = []; // the work books, for what the persona cards say about them
const learnFrom = new Map(); // work id -> { memoryId, craft }: a persona that takes the style on top of its own

async function refreshLibraryWorks() {
  libraryWorks = await workPanel.list().catch(() => []);
  if (!$('studioModal').classList.contains('hidden')) renderSavedPersonaVaultSelect();
}

const workOfPersona = p => (p.isFused ? null : libraryWorks.find(w => w.id === p.workId) || libraryWorks.find(w => w.title === p.sourceTitle)) || null;

/** What a persona holds, in words. Of somebody else's novel it holds only the style; the people are in the work book. */
function personaHolds(p) {
  const style = hasCraft(p) ? `문체 ${Object.keys(p.craft.scenes).length}가지` : '문체';
  if (p.source !== 'safe') return `${style} · 세력 ${p.factions?.length || 0} · 인물 ${p.npcs?.length || 0}`;
  const work = workOfPersona(p);
  return work ? `${style} · 작품 도감에 인물 ${work.people.length} · 세력 ${work.factions.length}` : style;
}

/** The styles read so far, for the shelf of the vault. A novel whose persona was deleted still has its own. */
function listStyles() {
  const saved = loadSavedPersonas().map(p => ({ p, work: workOfPersona(p) }));
  const kinds = x => SCENE_KINDS.filter(k => x.craft?.scenes?.[k.id]).map(k => k.label);
  return [
    ...saved.map(({ p, work }) => ({ id: p.memoryId, workId: work?.id || '', title: p.sourceTitle || p.label, kinds: kinds(p), about: p.styleGuide || '', active: p.memoryId === studioExtractedPersona?.memoryId })),
    ...libraryWorks.filter(w => hasCraft(w) && !saved.some(s => s.work?.id === w.id)).map(w => ({ id: `work:${w.id}`, workId: w.id, title: w.title, kinds: kinds(w), about: '', active: false }))
  ].sort((a, b) => b.active - a.active || b.kinds.length - a.kinds.length);
}

/** Makes a style of the vault the one that is written in. People who were brought in before stay with their own persona. */
async function writeInStyle(id) {
  if (studioIsBusy()) return;
  const work = libraryWorks.find(w => `work:${w.id}` === id);
  if (work) await keepCraft(work);
  const found = loadSavedPersonas().find(p => (work ? p.workId === work.id : p.memoryId === id));
  if (!found) { showToast('그 문체를 찾지 못했습니다.'); return; }
  studioExtractedPersona = found;
  resetStudioInjectSelection();
  $('studioPov').value = found.pov || '3인칭';
  renderSavedPersonaVaultSelect();
  renderExtractedPersonaCard();
  renderMemoryInjectPicker();
  showToast(`이제 《${found.sourceTitle || found.label}》의 문체로 씁니다.`);
}

/** Puts the style that was read out of a novel into its persona. */
async function keepCraft(work) {
  if (!hasCraft(work)) return;
  const more = learnFrom.get(work.id);
  const saved = loadSavedPersonas();
  const found = more ? saved.find(p => p.memoryId === more.memoryId) : saved.find(p => p.workId === work.id) || saved.find(p => !p.isFused && p.sourceTitle === work.title);
  const persona = found || { label: `${work.title} 문체`, pov: '3인칭', mood: '', source: work.own ? 'own' : 'safe', styleGuide: numbersInWords(work.craft.numbers).slice(0, 2).join('. '), factions: [], npcs: [], sampleLines: [] };
  const craft = more?.craft ? mergeCraft([{ craft: more.craft }, work]) : work.craft;
  const kept = savePersonaToMemory({ ...persona, craft, ...(more ? {} : { workId: work.id }) }, persona.sourceTitle || work.title);
  if (!kept) return;
  if (!found || studioExtractedPersona?.memoryId === kept.memoryId) studioExtractedPersona = kept;
  renderExtractedPersonaCard();
  await refreshLibraryWorks();
}

function craftHtml(p) {
  if (!hasCraft(p)) return '<div class="dna-section field-help">장면마다 쓰는 법은 아직 뽑지 않았습니다. 작품 도감에서 ‘500원 안에서 뽑기’를 누르면 채워집니다.</div>';
  const { numbers, scenes } = p.craft;
  return `<div class="dna-section"><div class="dna-section-title">✍️ 장면마다 쓰는 법</div>
    ${SCENE_KINDS.filter(k => scenes[k.id]).map(({ id }) => { const s = scenes[id]; return `<details class="craft-kind"><summary><b>${kindLabel(id)}</b> <span>${escapeHtml(s.how[0])}</span></summary>
      <ul>${s.how.map(h => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
      ${s.pace ? `<p><b>호흡</b> ${escapeHtml(s.pace)}</p>` : ''}${s.senses ? `<p><b>감각</b> ${escapeHtml(s.senses)}</p>` : ''}${s.avoid.length ? `<p><b>하지 않는 것</b> ${escapeHtml(s.avoid.join(' / '))}</p>` : ''}
      ${s.sample ? `<p class="field-help">이 방식으로 새로 쓴 본보기 글 (원작의 글이 아닙니다)</p><blockquote>${escapeHtml(s.sample)}</blockquote>` : ''}</details>`; }).join('')}
    ${numbers ? `<details class="craft-kind"><summary><b>숫자로 본 문체</b></summary><ul>${numbersInWords(numbers).map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul></details>` : ''}</div>`;
}

const chosenBudget = () => Number($('sourceDepth').value) || 0;

function renderSourceHint() {
  const size = (studioFullNovelText || $('studioSourceNovel').value || '').trim();
  const calls = size ? splitNovel(size).length : 0;
  $('sourceHint').textContent = [
    $('sourceOwner').value === 'own'
      ? '뽑은 내용을 그대로 글쓰기에 쓸 수 있습니다.'
      : '뽑은 내용은 나만 봅니다. 글쓰기에는 문체의 특징과 ‘내 것으로 바꾸기’로 새로 만든 설정만 들어갑니다.',
    chosenBudget()
      ? `문체와 쓰는 방식을 가장 먼저 뽑고, 주요 인물과 세력을 정리합니다.${size ? (({ won, share }) => ` 이 소설은 약 ${share}%를 고르게 훑습니다. AI 사용료는 약 ${won}원입니다.`)(budgetEstimate(size.length, chosenBudget())) : ''} 고른 금액에 가까워지면 스스로 멈춥니다.`
      : $('sourceDepth').value === 'full'
      ? `소설 전체를 나눠 읽습니다.${calls ? ` AI를 약 ${calls + 2}번 쓰고, 읽은 뒤 설명을 정리할 때 몇 번 더 씁니다. AI 사용료는 어림잡아 ${readingCost(size.length).toLocaleString('ko-KR')}원입니다. 한 번 읽으면 창고에 남아 다시 들지 않습니다.` : ''} 멈춰도 이어서 읽을 수 있습니다.`
      : '여덟 곳만 골라 읽습니다. AI를 한 번 씁니다. 나중에 작품 도감에서 끝까지 읽을 수 있습니다.'
  ].join(' ');
}

function getStudioDraftData() {
  const [theme, genreLabel] = ($('studioGenre').value || 'fantasy|OMNIVERSE').split('|');
  const regions = $('studioRegions').value.split(',').map(s => s.trim()).filter(Boolean);
  const factions = $('studioFactions').value.split(',').map(s => s.trim()).filter(Boolean);
  const npcs = $('studioNpcs').value
    .split(/[,\n]/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(entry => {
      const [name, role, faction] = entry.split(':').map(x => x.trim());
      return { name, role: role || '주요 등장인물', faction: faction || factions[0] || '' };
    });
  syncCurrentChapterFromDom();
  const chapter = studioChapters[studioCurrentChapterIdx];
  const compiledPrologue = (studioScenario ? chapter.content.trim() : compileChaptersToText(studioChapters)) || $('studioPrologue').value.trim();
  return {
    id: $('studioWorldId').value || undefined,
    title: $('studioTitle').value.trim() || '이름 없는 세계관',
    author: $('studioAuthor').value.trim() || '익명 작가',
    extractedPersona: $('studioRules').value.trim()
      ? { ...studioExtractedPersona, worldRules: $('studioRules').value.trim() }
      : studioExtractedPersona,
    personaName: studioExtractedPersona?.label || '추출된 문체 DNA',
    personaTone: studioExtractedPersona?.styleGuide || '',
    pov: $('studioPov').value || studioExtractedPersona?.pov || '3인칭',
    theme,
    genreLabel,
    premise: studioScenario
      ? `${$('studioPremise').value.trim()}\n\n${chapterBrief(studioScenario.current(), studioScenario.world, chapter)}`
      : $('studioPremise').value.trim(),
    originalFate: $('studioFate').value.trim(),
    prologue: compiledPrologue,
    chapters: studioChapters,
    storyBible: studioStoryBible,
    regions,
    factions,
    npcs,
    cover: {
      paletteId: studioPaletteId,
      emblemId: studioEmblemId,
      subtitle: $('studioSubtitle').value.trim() || 'ENTER THE STORY'
    }
  };
}

function formatDnaReportMarkdown(p) {
  const lines = [
    `# 🧬 Story DNA 설정집 (${p.label})`,
    `- 분석 방식: ${p.isAiExtracted ? `✨ AI 정밀 분석 (${p.aiModelUsed || 'Gemini 3.1 Pro'})` : '⚠️ 로컬 분석'}`,
    p.coverageLabel ? `- 분석 범위: ${p.coverageLabel}` : '',
    `- 서술 시점: ${p.pov} | 문장 호흡: ${p.pacing}`,
    `- 대사 비중: ${p.dialogueStyle} | 분위기: ${p.mood}`,
    p.sampleLines?.[0] ? `\n> “${p.sampleLines[0]}”` : '',
    p.synergySummary ? `\n## 🧪 AI 최적 시너지 융합 레시피\n${p.synergySummary}` : '',
    Array.isArray(p.fusionRecipe) && p.fusionRecipe.length
      ? p.fusionRecipe.map(r => `- **${r.book}** [${r.role}]: ${r.adopted}`).join('\n')
      : '',
    p.worldRules ? `\n## ⚡ 세계관 & 능력 체계\n${p.worldRules}` : '',
    Array.isArray(p.glossary) && p.glossary.length
      ? `\n## 📚 세계관 고유 용어집\n${p.glossary.map(g => `- ${g}`).join('\n')}`
      : '',
    p.protagonist?.name
      ? `\n## 👑 주인공 프로필\n- **${p.protagonist.name}** (${p.protagonist.title || '주인공'})\n  - 말투: ${p.protagonist.speechStyle || '-'}\n  - 주력 능력: ${p.protagonist.ability || '-'}\n  - 동기: ${p.protagonist.motivation || '-'}`
      : '',
    Array.isArray(p.writingTraits) && p.writingTraits.length
      ? `\n## ✍️ 문체 핵심 특징\n${p.writingTraits.map(t => `- ${t}`).join('\n')}`
      : '',
    Array.isArray(p.styleRules) && p.styleRules.length
      ? `\n## 🖋️ 작가 고유 문체 복제 규칙\n${p.styleRules.map(r => `- ${r}`).join('\n')}`
      : '',
    p.factions?.length
      ? `\n## 🏛️ 주요 세력 (${p.factions.length})\n${p.factions.map(f =>
          typeof f === 'string'
            ? `- ${f}`
            : `- **${f.name}**${f.alignment ? ` [${f.alignment}]` : ''}${f.summary ? `: ${f.summary}` : ''}`
        ).join('\n')}`
      : '',
    p.npcs?.length
      ? `\n## 👤 주요 등장인물 (${p.npcs.length})\n${p.npcs.map(n => {
          const meta = [n.role, n.faction || '무소속'].filter(Boolean).join(' · ');
          const extra = [n.personality ? `성격: ${n.personality}` : '', n.goal ? `목표: ${n.goal}` : ''].filter(Boolean).join(' / ');
          return `- **${n.name}** (${meta})${extra ? ` — ${extra}` : ''}`;
        }).join('\n')}`
      : ''
  ];
  return lines.filter(Boolean).join('\n');
}

function renderExtractedPersonaCard() {
  const card = $('extractedPersonaCard');
  if (!card) return;
  const p = studioExtractedPersona;
  if (!p || p.label.startsWith('미추출')) {
    card.innerHTML = '<strong>추출된 문체 페르소나 DNA:</strong> 아직 추출 전입니다. 외부 소설 파일을 올리거나 본문을 넣고 추출 버튼을 눌러주세요.';
    return;
  }

  const aiBadge = p.isAiExtracted
    ? `<span class="dna-badge-ai">✨ AI 정밀 분석 완료${p.aiModelUsed ? ` · ${escapeHtml(p.aiModelUsed)}` : ''}</span>`
    : `<span class="dna-badge-local">⚠️ 로컬 분석 (AI 미연결)</span>`;

  const sourceNote = p.isMadeStyle ? '<div class="dna-section field-help">도시괴전기 편집에서 만든 내 문체입니다.</div>' : p.source === 'safe'
    ? '<div class="dna-section field-help">참고용 소설이라 문체의 특징만 남겼습니다. 인물, 세력, 능력은 작품 도감에 있습니다.</div>'
    : p.source ? '' : '<div class="dna-section field-help">예전에 뽑은 페르소나라 누가 쓴 소설인지 모릅니다. 그래서 원작 문단을 AI에 보내지 않습니다. <button id="personaIsMineBtn" type="button" class="rewrite-btn">내가 쓴 소설입니다</button></div>';

  const errNote = !p.isAiExtracted && p.aiErrorReason
    ? `<div class="dna-error-note">AI 전환 사유: ${escapeHtml(p.aiErrorReason)}</div>`
    : '';

  const sampleHtml = p.sampleLines?.length
    ? `<blockquote class="dna-quote">“${escapeHtml(p.sampleLines[0])}”</blockquote>`
    : '';

  const fusionRecipeHtml = Array.isArray(p.fusionRecipe) && p.fusionRecipe.length
    ? `<div class="dna-section">
        <div class="dna-section-title">🧪 AI 최적 시너지 융합 레시피</div>
        ${p.synergySummary ? `<div class="dna-detail-item" style="margin-bottom:6px; border-color:rgba(157,107,255,0.35);">${escapeHtml(p.synergySummary)}</div>` : ''}
        <div class="dna-detail-list">${p.fusionRecipe.map(r => `
          <div class="dna-detail-item">
            <div class="dna-item-head"><b>📖 ${escapeHtml(r.book)}</b><span class="dna-tag">${escapeHtml(r.role)}</span></div>
            <div class="dna-item-desc">${escapeHtml(r.adopted)}</div>
          </div>
        `).join('')}</div>
      </div>`
    : '';

  const worldSection = (p.worldRules || (Array.isArray(p.writingTraits) && p.writingTraits.length) || (Array.isArray(p.glossary) && p.glossary.length))
    ? `<div class="dna-section">
        <div class="dna-section-title">⚡ 세계관 · 용어 · 문체 DNA</div>
        ${p.worldRules ? `<div class="dna-detail-item">${escapeHtml(p.worldRules)}</div>` : ''}
        ${Array.isArray(p.glossary) && p.glossary.length
          ? `<div class="dna-trait-row">${p.glossary.map(g => `<span class="dna-tag">📚 ${escapeHtml(g)}</span>`).join('')}</div>`
          : ''}
        ${Array.isArray(p.writingTraits) && p.writingTraits.length
          ? `<div class="dna-trait-row">${p.writingTraits.map(t => `<span class="dna-tag">✍️ ${escapeHtml(t)}</span>`).join('')}</div>`
          : ''}
        ${Array.isArray(p.styleRules) && p.styleRules.length
          ? `<div class="dna-detail-list" style="margin-top:6px;">${p.styleRules.map(r => `<div class="dna-detail-item">🖋️ ${escapeHtml(r)}</div>`).join('')}</div>`
          : ''}
        ${Array.isArray(p.samplePassages) && p.samplePassages.length
          ? `<div class="field-help" style="margin:6px 0 0; color:var(--gold-bright);">📖 원작 문단 레퍼런스 ${p.samplePassages.length}개 기억됨 (AI 집필 시 필체 복제에 자동 활용)</div>`
          : ''}
      </div>`
    : '';

  const craftSection = craftHtml(p);

  const protHtml = p.protagonist?.name
    ? `<div class="dna-section">
        <div class="dna-section-title">👑 주인공 프로필</div>
        <div class="dna-detail-item">
          <div class="dna-item-head"><b>${escapeHtml(p.protagonist.name)}</b>${p.protagonist.title ? `<span class="dna-tag">${escapeHtml(p.protagonist.title)}</span>` : ''}</div>
          <div class="dna-item-desc">
            ${p.protagonist.speechStyle ? `<div><span>말투</span> ${escapeHtml(p.protagonist.speechStyle)}</div>` : ''}
            ${p.protagonist.ability ? `<div><span>능력</span> ${escapeHtml(p.protagonist.ability)}</div>` : ''}
            ${p.protagonist.motivation ? `<div><span>동기</span> ${escapeHtml(p.protagonist.motivation)}</div>` : ''}
          </div>
        </div>
      </div>`
    : '';

  const facHtml = p.factions?.length
    ? `<div class="dna-section">
        <div class="dna-section-title">🏛️ 주요 세력 (${p.factions.length})</div>
        <div class="dna-detail-list">${p.factions.map(f => {
          if (typeof f === 'string') {
            return `<div class="dna-detail-item"><div class="dna-item-head"><b>${escapeHtml(f)}</b></div></div>`;
          }
          return `<div class="dna-detail-item">
            <div class="dna-item-head"><b>${escapeHtml(f.name)}</b>${f.alignment ? `<span class="dna-tag">${escapeHtml(f.alignment)}</span>` : ''}</div>
            ${f.summary ? `<div class="dna-item-desc">${escapeHtml(f.summary)}</div>` : ''}
          </div>`;
        }).join('')}</div>
      </div>`
    : '';

  const npcHtml = p.npcs?.length
    ? `<div class="dna-section">
        <div class="dna-section-title">👤 주요 등장인물 (${p.npcs.length})</div>
        <div class="dna-detail-list">${p.npcs.map(n => {
          const meta = [n.role, n.faction || '무소속'].filter(Boolean).join(' · ');
          const lines = [
            n.personality ? `<div><span>성격</span> ${escapeHtml(n.personality)}</div>` : '',
            n.goal ? `<div><span>목표</span> ${escapeHtml(n.goal)}</div>` : ''
          ].filter(Boolean).join('');
          return `<div class="dna-detail-item">
            <div class="dna-item-head"><b>${escapeHtml(n.name)}</b><span class="dna-tag">${escapeHtml(meta)}</span></div>
            ${lines ? `<div class="dna-item-desc">${lines}</div>` : ''}
          </div>`;
        }).join('')}</div>
      </div>`
    : '';

  card.innerHTML = `
    <div class="dna-report">
      <div class="dna-report-head">
        <div>
          <div class="dna-report-title">🧬 Story DNA 설정집</div>
          <div class="dna-badge-row">${aiBadge}</div>
        </div>
        <button id="copyDnaReportBtn" type="button" class="dna-copy-btn">📋 설정집 복사</button>
      </div>
      ${p.coverageLabel ? `<div class="dna-coverage">📊 ${escapeHtml(p.coverageLabel)}</div>` : ''}
      ${errNote}
      ${sourceNote}
      <div class="dna-meta-grid">
        <div class="dna-meta-cell"><span>서술 시점</span><b>${escapeHtml(p.pov)}</b></div>
        <div class="dna-meta-cell"><span>문장 호흡</span><b>${escapeHtml(p.pacing)}</b></div>
        <div class="dna-meta-cell"><span>대사 비중</span><b>${escapeHtml(p.dialogueStyle)}</b></div>
        <div class="dna-meta-cell"><span>분위기</span><b>${escapeHtml(p.mood)}</b></div>
      </div>
      ${sampleHtml}
      ${fusionRecipeHtml}
      ${craftSection}
      ${worldSection}
      ${protHtml}
      ${facHtml}
      ${npcHtml}
    </div>
  `;

  $('personaIsMineBtn')?.addEventListener('click', () => {
    if (!confirm('본인이 직접 쓴 소설에서 뽑은 페르소나가 맞습니까? 맞으면 원문 문단을 AI 글쓰기에 함께 씁니다.')) return;
    studioExtractedPersona = { ...studioExtractedPersona, source: 'own' };
    studioExtractedPersona = savePersonaToMemory(studioExtractedPersona, studioExtractedPersona.sourceTitle) || studioExtractedPersona;
    renderExtractedPersonaCard();
  });
  const copyBtn = $('copyDnaReportBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(formatDnaReportMarkdown(p));
        showToast('📋 Story DNA 설정집이 깔끔한 텍스트로 복사되었습니다!');
      } catch {
        showToast('클립보드 복사에 실패했습니다.');
      }
    });
  }
}

function renderCoverControlsAndPreview() {
  const palBox = $('coverPaletteGrid');
  palBox.innerHTML = '';
  for (const pal of COVER_PALETTES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `origin-tab ${pal.id === studioPaletteId ? 'active' : ''}`;
    btn.textContent = pal.name;
    btn.addEventListener('click', () => {
      studioPaletteId = pal.id;
      renderCoverControlsAndPreview();
    });
    palBox.appendChild(btn);
  }

  const embBox = $('coverEmblemGrid');
  embBox.innerHTML = '';
  for (const emb of COVER_EMBLEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `origin-tab ${emb.id === studioEmblemId ? 'active' : ''}`;
    btn.textContent = emb.name;
    btn.addEventListener('click', () => {
      studioEmblemId = emb.id;
      renderCoverControlsAndPreview();
    });
    embBox.appendChild(btn);
  }

  const data = getStudioDraftData();
  const svg = renderCoverSvg({
    title: data.title,
    subtitle: data.cover.subtitle,
    author: data.author,
    genreLabel: data.genreLabel,
    paletteId: data.cover.paletteId,
    emblemId: data.cover.emblemId
  });
  $('studioCoverPreview').innerHTML = svg;
  $('publishCoverPreview').innerHTML = svg;
}

function resetStudioInjectSelection() {
  studioInjectSelection = { protagonist: false, factions: new Set(), npcs: new Set() };
  if ($('injectSceneDirective')) $('injectSceneDirective').value = '';
  if ($('injectOriginalAdapt')) $('injectOriginalAdapt').checked = false;
  if ($('memoryInjectPanel')) $('memoryInjectPanel').open = false;
}

const studioFusionMixState = new Map();

function updateFusionMixSummaryUI() {
  const sumEl = $('fusionMixSummary');
  if (!sumEl) return;
  const rows = [...document.querySelectorAll('#fusionCheckboxList [data-mix-id]')];
  const active = rows.filter(r => r.querySelector('input[type="checkbox"]')?.checked);
  if (active.length < 2) {
    sumEl.textContent = '조합할 페르소나를 2권 이상 체크해 주세요.';
    return;
  }
  const roleMap = { auto: 'AI자동', style: '문체·호흡', dialogue: '대사·캐릭터', world: '세계관·세력', atmosphere: '분위기·긴장' };
  const totalW = active.reduce((acc, r) => acc + (Number(r.querySelector('input[type="range"]')?.value) || 50), 0) || 100;
  const parts = active.map(r => {
    const title = r.dataset.mixTitle || '책';
    const w = Number(r.querySelector('input[type="range"]')?.value) || 50;
    const role = r.querySelector('select')?.value || 'auto';
    const pct = Math.round((w / totalW) * 100);
    return `${title} ${pct}% [${roleMap[role] || 'AI자동'}]`;
  });
  sumEl.textContent = `🎛️ 현재 조합 레시피: ${parts.join(' + ')}`;
}

const DELETE_PERSONA = '이 페르소나를 지울까요? 같은 Google 계정을 쓰는 다른 기기에서도 사라집니다.';

function renderSavedPersonaVaultSelect() {
  const select = $('savedPersonaSelect');
  const delBtn = $('deleteSavedPersonaBtn');
  const fuseBtn = $('toggleFusionPanelBtn');
  const fuseList = $('fusionCheckboxList');
  const cardsEl = $('personaVaultCards');
  if (!select) return;
  const list = loadSavedPersonas();
  if (!list.length) {
    select.innerHTML = '<option value="">저장된 페르소나 없음 (아래에서 소설을 올려 추출하세요)</option>';
    if (delBtn) delBtn.classList.add('hidden');
    if (fuseBtn) fuseBtn.classList.add('hidden');
    if ($('personaFusionPanel')) $('personaFusionPanel').classList.add('hidden');
    if (cardsEl) cardsEl.innerHTML = '';
    return;
  }
  const activeId = studioExtractedPersona?.memoryId || '';
  select.innerHTML =
    `<option value="">— 기억된 페르소나 선택 (${list.length}개 보관 중) —</option>` +
    list.map(p => {
      const prot = p.protagonist?.name ? ` · 👑${p.protagonist.name}` : '';
      const cnt = personaHolds(p);
      return `<option value="${escapeHtml(p.memoryId)}" ${p.memoryId === activeId ? 'selected' : ''}>${escapeHtml(p.sourceTitle || p.label)} (${cnt}${prot})</option>`;
    }).join('');
  if (delBtn) delBtn.classList.toggle('hidden', !activeId);
  if (fuseBtn) fuseBtn.classList.toggle('hidden', list.length < 2);

  // Ensure default mix entries for top 2 books
  list.forEach((p, idx) => {
    if (!studioFusionMixState.has(p.memoryId)) {
      studioFusionMixState.set(p.memoryId, { checked: idx < 2, role: 'auto', weight: 50 });
    }
  });

  // Visual Persona Vault Cards (v3.9.0)
  if (cardsEl) {
    cardsEl.innerHTML = list.map(p => {
      const isActive = p.memoryId === activeId;
      const mix = studioFusionMixState.get(p.memoryId) || { checked: false, role: 'auto', weight: 50 };
      const quote = (p.sampleLines?.[0] || p.styleGuide || '').slice(0, 48);
      return `
        <div class="omen-box" style="margin:0; padding:8px 10px; font-size:0.74rem; border-color:${isActive ? 'var(--gold-bright)' : 'rgba(255,255,255,0.12)'};">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
            <strong style="color:${isActive ? 'var(--gold-bright)' : 'var(--text)'}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.isFused ? '👑 ' : '📖 '}${escapeHtml(p.sourceTitle || p.label)}</strong>
            <span class="dna-tag" style="font-size:0.64rem; padding:0 5px;">${escapeHtml(p.pov || '3인칭')}</span>
          </div>
          <div style="color:var(--text-soft); margin:3px 0; font-size:0.69rem;">${p.mood ? `${escapeHtml(p.mood)} · ` : ''}${escapeHtml(personaHolds(p))}</div>
          ${quote ? `<div style="font-size:0.68rem; opacity:0.8; margin-bottom:6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">“${escapeHtml(quote)}”</div>` : ''}
          <div style="display:flex; gap:4px; flex-wrap:wrap;">
            <button type="button" class="rewrite-btn ${isActive ? 'active-ai' : ''}" data-vault-apply="${escapeHtml(p.memoryId)}" style="padding:2px 7px; font-size:0.68rem;">${isActive ? '✅ 적용중' : '적용'}</button>
            <button type="button" class="rewrite-btn ${mix.checked ? 'active-ai' : ''}" data-vault-mix="${escapeHtml(p.memoryId)}" style="padding:2px 7px; font-size:0.68rem;">${mix.checked ? '🧬 조합됨' : '+ 조합 담기'}</button>
            ${workOfPersona(p) ? `<button type="button" class="rewrite-btn" data-vault-book="${escapeHtml(workOfPersona(p).id)}" style="padding:2px 7px; font-size:0.68rem;">작품 도감</button>` : ''}
            <button type="button" class="rewrite-btn" data-vault-del="${escapeHtml(p.memoryId)}" style="padding:2px 6px; font-size:0.68rem; margin-left:auto;">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    cardsEl.querySelectorAll('[data-vault-apply]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = loadSavedPersonas().find(x => x.memoryId === btn.dataset.vaultApply);
        if (!found) return;
        studioExtractedPersona = found;
        resetStudioInjectSelection();
        $('studioPov').value = found.pov || '3인칭';
        renderSavedPersonaVaultSelect();
        renderExtractedPersonaCard();
        renderMemoryInjectPicker();
        showToast(`✅ 《${found.sourceTitle || found.label}》 페르소나가 적용되었습니다!`);
      });
    });

    cardsEl.querySelectorAll('[data-vault-book]').forEach(btn => btn.addEventListener('click', () => workPanel.open({ show: { work: btn.dataset.vaultBook, group: 'people' } })));

    cardsEl.querySelectorAll('[data-vault-mix]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.vaultMix;
        const cur = studioFusionMixState.get(id) || { checked: false, role: 'auto', weight: 50 };
        cur.checked = !cur.checked;
        studioFusionMixState.set(id, cur);
        if (list.length >= 2) $('personaFusionPanel')?.classList.remove('hidden');
        renderSavedPersonaVaultSelect();
      });
    });

    cardsEl.querySelectorAll('[data-vault-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.vaultDel;
        if (!confirm(DELETE_PERSONA)) return;
        deleteSavedPersona(id);
        studioFusionMixState.delete(id);
        const remain = loadSavedPersonas();
        if (studioExtractedPersona?.memoryId === id) {
          studioExtractedPersona = remain[0] || extractPersonaFromNovel('');
          resetStudioInjectSelection();
        }
        renderSavedPersonaVaultSelect();
        renderExtractedPersonaCard();
        renderMemoryInjectPicker();
        showToast('선택한 페르소나를 보관함에서 삭제했습니다.');
      });
    });
  }

  // Custom Role & Weight Fusion Mixer Rows (v3.9.0)
  if (fuseList) {
    fuseList.innerHTML = list.map(p => {
      const m = studioFusionMixState.get(p.memoryId) || { checked: false, role: 'auto', weight: 50 };
      return `
        <div class="fusion-check-item" data-mix-id="${escapeHtml(p.memoryId)}" data-mix-title="${escapeHtml(p.sourceTitle || p.label)}" style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; justify-content:space-between;">
          <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer; flex:1; min-width:140px;">
            <input type="checkbox" value="${escapeHtml(p.memoryId)}" ${m.checked ? 'checked' : ''} style="width:auto;" />
            <span><strong>${escapeHtml(p.sourceTitle || p.label)}</strong> <small style="opacity:0.75;">(${escapeHtml(p.pov)})</small></span>
          </label>
          <select data-mix-role="${escapeHtml(p.memoryId)}" style="padding:3px 6px; font-size:0.72rem; border-radius:6px; background:rgba(255,255,255,0.06); color:var(--text); border:1px solid rgba(255,255,255,0.14);">
            <option value="auto" ${m.role === 'auto' ? 'selected' : ''}>🤖 AI 자동 배분</option>
            <option value="style" ${m.role === 'style' ? 'selected' : ''}>⚔️ 문체·호흡</option>
            <option value="dialogue" ${m.role === 'dialogue' ? 'selected' : ''}>💬 대사·캐릭터</option>
            <option value="world" ${m.role === 'world' ? 'selected' : ''}>🏛️ 세계관·세력</option>
            <option value="atmosphere" ${m.role === 'atmosphere' ? 'selected' : ''}>🕯️ 분위기·긴장</option>
          </select>
          <div style="display:flex; align-items:center; gap:4px; min-width:105px;">
            <input type="range" min="10" max="100" step="5" value="${m.weight}" data-mix-weight="${escapeHtml(p.memoryId)}" style="width:68px;" />
            <span data-mix-wval="${escapeHtml(p.memoryId)}" style="font-size:0.7rem; color:var(--gold-bright); min-width:26px;">${m.weight}</span>
          </div>
        </div>
      `;
    }).join('');

    fuseList.querySelectorAll('[data-mix-id]').forEach(row => {
      const id = row.dataset.mixId;
      const cb = row.querySelector('input[type="checkbox"]');
      const sel = row.querySelector('select');
      const rng = row.querySelector('input[type="range"]');
      const wval = row.querySelector(`[data-mix-wval="${CSS.escape(id)}"]`);
      const sync = () => {
        studioFusionMixState.set(id, {
          checked: Boolean(cb?.checked),
          role: sel?.value || 'auto',
          weight: Number(rng?.value) || 50
        });
        if (wval && rng) wval.textContent = rng.value;
        updateFusionMixSummaryUI();
      };
      cb?.addEventListener('change', sync);
      sel?.addEventListener('change', sync);
      rng?.addEventListener('input', sync);
    });
    updateFusionMixSummaryUI();
  }
}

function renderMemoryInjectPicker() {
  const p = studioExtractedPersona;
  const emptyNotice = $('injectEmptyNotice');
  const wrap = $('injectPickerWrap');
  const badge = $('injectSummaryBadge');
  if (!emptyNotice || !wrap || !badge) return;

  const hasData = p && !p.label.startsWith('미추출') && (p.protagonist?.name || p.factions?.length || p.npcs?.length);
  emptyNotice.classList.toggle('hidden', Boolean(hasData));
  wrap.classList.toggle('hidden', !hasData);

  const count =
    (studioInjectSelection.protagonist ? 1 : 0) +
    studioInjectSelection.factions.size +
    studioInjectSelection.npcs.size;
  badge.textContent = count > 0 ? `${count}개 투입 예정` : '미선택';

  if (!hasData) return;

  const protBox = $('injectProtagonistChips');
  protBox.innerHTML = '';
  if (p.protagonist?.name) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `inject-chip ${studioInjectSelection.protagonist ? 'selected' : ''}`;
    btn.textContent = `👑 ${p.protagonist.name}${p.protagonist.title ? ` (${p.protagonist.title})` : ''}`;
    btn.addEventListener('click', () => {
      studioInjectSelection.protagonist = !studioInjectSelection.protagonist;
      renderMemoryInjectPicker();
    });
    protBox.appendChild(btn);
  } else {
    protBox.innerHTML = '<span class="field-help" style="margin:0;">추출된 주인공 정보 없음</span>';
  }

  const facBox = $('injectFactionChips');
  facBox.innerHTML = '';
  if (p.factions?.length) {
    for (const f of p.factions) {
      const name = typeof f === 'string' ? f : f.name;
      if (!name) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inject-chip ${studioInjectSelection.factions.has(name) ? 'selected' : ''}`;
      btn.textContent = `🏛️ ${name}${typeof f !== 'string' && f.alignment ? ` · ${f.alignment}` : ''}`;
      btn.addEventListener('click', () => {
        if (studioInjectSelection.factions.has(name)) studioInjectSelection.factions.delete(name);
        else studioInjectSelection.factions.add(name);
        renderMemoryInjectPicker();
      });
      facBox.appendChild(btn);
    }
  } else {
    facBox.innerHTML = '<span class="field-help" style="margin:0;">추출된 세력 없음</span>';
  }

  const npcBox = $('injectNpcChips');
  npcBox.innerHTML = '';
  if (p.npcs?.length) {
    for (const n of p.npcs) {
      if (!n?.name) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inject-chip ${studioInjectSelection.npcs.has(n.name) ? 'selected' : ''}`;
      btn.textContent = `👤 ${n.name}${n.role ? ` (${n.role})` : ''}`;
      btn.addEventListener('click', () => {
        if (studioInjectSelection.npcs.has(n.name)) studioInjectSelection.npcs.delete(n.name);
        else studioInjectSelection.npcs.add(n.name);
        renderMemoryInjectPicker();
      });
      npcBox.appendChild(btn);
    }
  } else {
    npcBox.innerHTML = '<span class="field-help" style="margin:0;">추출된 인물 없음</span>';
  }
}

function renderStoryMemoryBar() {
  const bar = $('storyMemoryBar');
  if (!bar) return;
  const { summaries = [], foreshadowing = [] } = studioStoryMemory || {};
  if (!summaries.length && !foreshadowing.length) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = `
    <div class="story-memory-head">
      <span>🧠 스토리 기억 & 복선 추적 (${summaries.length}건 요약 · ${foreshadowing.length}건 복선)</span>
      <button id="clearStoryMemoryBtn" type="button" class="rewrite-btn" style="padding:2px 7px; font-size:0.7rem;">기억 비우기</button>
    </div>
    ${summaries.length ? `<div><strong>최근 전개:</strong> ${escapeHtml(summaries.slice(-2).join(' → '))}</div>` : ''}
    ${foreshadowing.length ? `<div><strong>미해결 복선:</strong> ${foreshadowing.map(f => `<span class="dna-tag">🧩 ${escapeHtml(f)}</span>`).join(' ')}</div>` : ''}
  `;
  const clearBtn = $('clearStoryMemoryBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      studioStoryMemory = { summaries: [], foreshadowing: [] };
      renderStoryMemoryBar();
      showToast('스토리 기억과 복선 기록을 초기화했습니다.');
    });
  }
}

const SERIAL_DRAFT_KEY = 'nanip_serial_draft_v1';

function syncCurrentChapterFromDom() {
  if (!studioChapters[studioCurrentChapterIdx]) {
    studioChapters[studioCurrentChapterIdx] = { title: `제${studioCurrentChapterIdx + 1}화`, content: '' };
  }
  const ta = $('studioPrologue');
  const titleEl = $('studioChapterTitle');
  if (ta) studioChapters[studioCurrentChapterIdx].content = ta.value;
  if (titleEl && titleEl.value.trim()) {
    studioChapters[studioCurrentChapterIdx].title = titleEl.value.trim();
  }
}

function saveSerialDraftToStorage() {
  syncCurrentChapterFromDom();
  if (studioScenario) return saveScenarioStudio();
  saveSerialProject({
    title: $('studioTitle')?.value?.trim() || '',
    chapters: studioChapters,
    currentIdx: studioCurrentChapterIdx,
    storyBible: studioStoryBible,
    persona: studioExtractedPersona
  }).catch(() => {});
}

function pushStudioUndoSnapshot() {
  const ta = $('studioPrologue');
  if (!ta) return;
  const content = ta.value || '';
  const last = studioUndoStack[studioUndoStack.length - 1];
  if (last && last.chapterIdx === studioCurrentChapterIdx && last.content === content) return;
  studioUndoStack.push({ chapterIdx: studioCurrentChapterIdx, content });
  if (studioUndoStack.length > 10) studioUndoStack.shift();
  updateUndoBtnUI();
}

function updateUndoBtnUI() {
  const btn = $('undoChapterBtn');
  if (!btn) return;
  btn.disabled = studioUndoStack.length === 0;
  btn.textContent = studioUndoStack.length ? `↩️ 되돌리기 (${studioUndoStack.length})` : '↩️ 되돌리기';
}

let studioAuthorImprint = loadAuthorImprint();

function renderAuthorImprintUI() {
  if ($('costStakesCheck')) $('costStakesCheck').checked = studioAuthorImprint.costAndStakes !== false;
  if ($('subtextModeCheck')) $('subtextModeCheck').checked = studioAuthorImprint.subtextMode !== false;

  const bannedEl = $('bannedWordsList');
  if (bannedEl) {
    bannedEl.innerHTML = studioAuthorImprint.bannedWords.length
      ? studioAuthorImprint.bannedWords.map((w, idx) => `
          <button type="button" class="inject-chip selected" data-del-banned="${idx}" title="클릭하여 금지어 삭제">🚫 ${escapeHtml(w)} ×</button>
        `).join('')
      : '<span class="npc-role">등록된 금지어가 없습니다. 싫어하는 AI 클리셰를 추가해 보세요.</span>';
    bannedEl.querySelectorAll('[data-del-banned]').forEach(btn => {
      btn.addEventListener('click', () => {
        studioAuthorImprint.bannedWords.splice(Number(btn.dataset.delBanned), 1);
        saveAuthorImprint(studioAuthorImprint);
        renderAuthorImprintUI();
        updateAuthorMetrics();
      });
    });
  }

  const samplesEl = $('imprintSamplesList');
  if (samplesEl) {
    samplesEl.innerHTML = studioAuthorImprint.signatureSamples.length
      ? studioAuthorImprint.signatureSamples.map((s, idx) => `
          <div class="bible-row">
            <span>🧬 <b>내 필체 ${idx + 1}:</b> ${escapeHtml(s.slice(0, 75))}${s.length > 75 ? '…' : ''}</span>
            <button type="button" class="rewrite-btn" data-del-sample="${idx}" style="padding:1px 6px; font-size:0.68rem;">삭제</button>
          </div>
        `).join('')
      : '<span class="npc-role">아직 각인된 내 필체 문단이 없습니다. 직접 쓴 문단을 드래그한 뒤 [✨ 내 필체로 각인]을 눌러보세요.</span>';
    samplesEl.querySelectorAll('[data-del-sample]').forEach(btn => {
      btn.addEventListener('click', () => {
        studioAuthorImprint.signatureSamples.splice(Number(btn.dataset.delSample), 1);
        saveAuthorImprint(studioAuthorImprint);
        renderAuthorImprintUI();
      });
    });
  }
}

function updateAuthorMetrics() {
  const bar = $('authorMetricsBar');
  const ta = $('studioPrologue');
  if (!bar || !ta) return;
  const text = ta.value || '';
  const withSpaces = text.length;
  const noSpaces = text.replace(/\s+/g, '').length;
  const manuscriptPages = (withSpaces / 200).toFixed(1);
  const readMins = Math.max(1, Math.round(withSpaces / 500));
  bar.textContent = `공백 포함 ${withSpaces.toLocaleString()}자 · 공백 제외 ${noSpaces.toLocaleString()}자 · 200자 원고지 ${manuscriptPages}매 · 예상 읽기 ${readMins}분`;

  const goalTarget = Number($('authorGoalTarget')?.value || 10000);
  const pct = Math.min(100, Math.round((withSpaces / Math.max(1, goalTarget)) * 100));
  if ($('authorGoalFill')) $('authorGoalFill').style.width = `${pct}%`;
  if ($('authorGoalPct')) $('authorGoalPct').textContent = `${pct}%`;

  const human = analyzeHumanScore(text, studioAuthorImprint.bannedWords);
  if ($('humanScoreBadge')) {
    $('humanScoreBadge').textContent = withSpaces > 0 ? `인간미 ${human.humanScore}점` : '인간미 대기';
  }
  if ($('humanScoreDetail')) {
    if (!withSpaces) {
      $('humanScoreDetail').textContent = '원고를 작성하면 AI 냄새·번역투·어미 반복·문장 리듬을 실시간 분석합니다.';
    } else {
      const smellSummary = human.aiSmellHits.length
        ? `AI 냄새 ${human.aiSmellHits.map(h => `"${h.pattern}"`).slice(0, 3).join(', ')}`
        : 'AI 번역투 미감지';
      const banSummary = human.bannedHits.length
        ? ` · 🚫 금지어 ${human.bannedHits.map(b => `"${b.word}"`).join(', ')}`
        : '';
      $('humanScoreDetail').textContent = `${human.verdict} (호흡 변화도 ${human.burstiness} · 어미 3연속 ${human.endingStreakCount}곳 · ${smellSummary}${banSummary})`;
    }
  }

  // Update Studio 6-axis Multi-Ending Destiny Trajectory
  const stDest = evaluateStudioDestiny(studioChapters, studioStoryBible, {
    genreLabel: $('studioGenre')?.value || '',
    premise: $('studioPremise')?.value || '',
    factions: ($('studioFactions')?.value || '').split(',').map(s => s.trim()).filter(Boolean)
  });
  if ($('studioDestinyTitle')) {
    $('studioDestinyTitle').textContent = `🌌 ${stDest.endingCode} — ${stDest.endingTitle}`;
  }
  if ($('studioDestinyDetail')) {
    const a = stDest.axes;
    $('studioDestinyDetail').textContent = `세계: ${a.worldFate.label} · 업보: ${a.karma.label} · 비밀: ${a.secretToll.label} · ${a.npcFateSummary}`;
  }
}

function updateWriteModeUI() {
  const pane = $('studioStep3Pane');
  if (pane) pane.classList.toggle('direct-write-mode', studioWriteMode === 'direct');
  document.querySelectorAll('.write-mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.wmode === studioWriteMode);
  });
}

function renderStudioChaptersUI() {
  const tabs = $('studioChapterTabs');
  const titleEl = $('studioChapterTitle');
  const ta = $('studioPrologue');
  if (!tabs || !ta) return;

  const ch = studioChapters[studioCurrentChapterIdx] || studioChapters[0];
  tabs.innerHTML = '';
  // A scenario has far more pieces of writing than fit: the main ones, and those that belong to the open one
  const shown = !studioScenario ? studioChapters : studioChapters.filter(c => c.main).flatMap(c =>
    (c.group === ch.group ? [c, ...studioChapters.filter(x => !x.main && x.group === c.group)] : [c]));
  shown.forEach(c => {
    const idx = studioChapters.indexOf(c);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chapter-tab ${idx === studioCurrentChapterIdx ? 'active' : ''} ${studioScenario && !c.main ? 'part' : ''}`;
    // Some labels already hold the title: ‘결말 계약의 끝’
    const label = c.tab || `${idx + 1}화`;
    const name = studioScenario && !c.main ? label : (c.title || '').replace(`제${label}`, '').trim();
    btn.append(...[['chapter-tab-no', label === name ? name : label.replace(name, '').trim()], ['chapter-tab-name', label === name ? '' : name]].filter(([, text]) => text)
      .map(([className, textContent]) => Object.assign(document.createElement('span'), { className, textContent })));
    btn.addEventListener('click', () => {
      if (studioIsBusy()) return;
      syncCurrentChapterFromDom();
      studioCurrentChapterIdx = idx;
      renderStudioChaptersUI();
      $('studioPrologue').scrollTop = 0;
      saveSerialDraftToStorage();
    });
    tabs.appendChild(btn);
  });

  if (titleEl) {
    titleEl.value = ch.title || (studioScenario ? '' : `제${studioCurrentChapterIdx + 1}화`);
    titleEl.readOnly = Boolean(studioScenario) && !ch.hasTitle;
  }
  ta.value = ch.content || '';
  renderChapterLength();
  updateAuthorMetrics();
  // The text just changed, so a phone shows it
  showDesk('write');
}

/** Phones show one part of the writing desk at a time: 'list', 'write' or 'tools'. */
function showDesk(view) {
  $('studioStep3Pane').dataset.view = view;
  document.querySelectorAll('.desk-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.desk === view)));
}

function renderChapterLength() {
  const badge = $('studioTotalCharsBadge');
  const ch = studioChapters[studioCurrentChapterIdx] || studioChapters[0];
  const length = (ch.content || '').length;
  const totalChars = studioChapters.reduce((sum, c) => sum + (c.content || '').length, 0);
  badge.textContent = studioScenario
    ? `${length.toLocaleString()} / ${ch.max.toLocaleString()}자${length > ch.max ? ' · 너무 깁니다' : ''} (알맞은 길이 ${chapterLength(ch)}자)`
    : `총 ${studioChapters.length}화 · 현재 ${length.toLocaleString()}자 (전체 ${totalChars.toLocaleString()}자)`;
  badge.classList.toggle('over-limit', Boolean(studioScenario) && length > ch.max);
}

function renderStoryBibleUI() {
  const b = compressArcsIfNeeded(studioStoryBible);
  studioStoryBible = b;
  const openClues = b.foreshadowing.filter(f => !f.resolved).length;
  const badge = $('bibleSummaryBadge');
  if (badge) {
    badge.textContent =
      b.canonPins.length || b.chapterSummaries.length || b.characterStates.length || b.foreshadowing.length
        ? `고정 ${b.canonPins.length} · ${b.arcSummaries.length}권 · ${b.chapterSummaries.length}화 · 인물 ${b.characterStates.length} · 복선 ${openClues}`
        : '비어 있음';
  }

  const pinBox = $('biblePinsList');
  if (pinBox) {
    pinBox.innerHTML = '';
    if (!b.canonPins.length) {
      pinBox.innerHTML = '<span class="field-help" style="margin:0;">고정된 불변 설정이 없습니다.</span>';
    } else {
      b.canonPins.forEach((pin, idx) => {
        const row = document.createElement('div');
        row.className = 'bible-row';
        row.innerHTML = `<span>📌 ${escapeHtml(pin)}</span>`;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'rewrite-btn';
        del.style.padding = '1px 6px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          studioStoryBible.canonPins.splice(idx, 1);
          renderStoryBibleUI();
          saveSerialDraftToStorage();
        });
        row.appendChild(del);
        pinBox.appendChild(row);
      });
    }
  }

  const arcBox = $('bibleArcsList');
  if (arcBox) {
    arcBox.innerHTML = b.arcSummaries.length
      ? b.arcSummaries.map(a => `<div class="bible-row"><span><strong>${a.arcNo}권 (${escapeHtml(a.range)})</strong>: ${escapeHtml(a.summary)}</span></div>`).join('')
      : '<span class="field-help" style="margin:0;">10화 이상 기록되면 1권(1~10화), 2권(11~20화) 단위로 자동 압축됩니다.</span>';
  }

  const sumBox = $('bibleSummariesList');
  if (sumBox) {
    const recentSums = b.chapterSummaries.slice(-15);
    sumBox.innerHTML = recentSums.length
      ? recentSums.map(s => `<div class="bible-row"><span><strong>${s.chapterNo}화</strong> (${escapeHtml(s.title)}): ${escapeHtml(s.summary)}</span></div>`).join('')
      : '<span class="field-help" style="margin:0;">아직 기록된 회차 요약이 없습니다. 회차를 쓰고 [✅ 이 화 기억장부 저장]을 눌러보세요.</span>';
  }

  const charBox = $('bibleCharactersList');
  if (charBox) {
    charBox.innerHTML = '';
    if (!b.characterStates.length) {
      charBox.innerHTML = '<span class="field-help" style="margin:0;">기록된 인물 상태가 없습니다.</span>';
    } else {
      b.characterStates.forEach((c, idx) => {
        const row = document.createElement('div');
        row.className = 'bible-row';
        const cls = c.status === '사망' ? 'bible-status-dead' : 'bible-status-alive';
        const voiceTag = c.voice ? ` <span class="dna-tag" style="padding:0 5px; font-size:0.68rem;">🗣️ ${escapeHtml(c.voice)}</span>` : '';
        row.innerHTML = `<span><b>${escapeHtml(c.name)}</b> <span class="${cls}">${escapeHtml(c.status)}</span>${voiceTag} ${escapeHtml(c.note || '')}</span>`;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'rewrite-btn';
        del.style.padding = '1px 6px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          studioStoryBible.characterStates.splice(idx, 1);
          renderStoryBibleUI();
          saveSerialDraftToStorage();
        });
        row.appendChild(del);
        charBox.appendChild(row);
      });
    }
  }

  const clueBox = $('bibleCluesList');
  if (clueBox) {
    clueBox.innerHTML = '';
    if (!b.foreshadowing.length) {
      clueBox.innerHTML = '<span class="field-help" style="margin:0;">기록된 복선이 없습니다.</span>';
    } else {
      b.foreshadowing.forEach((f, idx) => {
        const row = document.createElement('div');
        row.className = `bible-row ${f.resolved ? 'resolved' : ''}`;
        row.style.cursor = 'pointer';
        row.innerHTML = `<span>${f.resolved ? '✅' : '🧩'} (${f.chapterNo || 1}화) ${escapeHtml(f.text)}</span>`;
        row.addEventListener('click', () => {
          studioStoryBible.foreshadowing[idx].resolved = !studioStoryBible.foreshadowing[idx].resolved;
          renderStoryBibleUI();
          saveSerialDraftToStorage();
        });
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'rewrite-btn';
        del.style.padding = '1px 6px';
        del.textContent = '×';
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          studioStoryBible.foreshadowing.splice(idx, 1);
          renderStoryBibleUI();
          saveSerialDraftToStorage();
        });
        row.appendChild(del);
        clueBox.appendChild(row);
      });
    }
  }
}

function buildInjectOptions(mode = 'draft', directiveOverride = '') {
  syncCurrentChapterFromDom();
  const p = studioExtractedPersona || {};
  const selectedFactions = (p.factions || []).filter(f => {
    const name = typeof f === 'string' ? f : f.name;
    return studioInjectSelection.factions.has(name);
  });
  const selectedNpcs = (p.npcs || []).filter(n => studioInjectSelection.npcs.has(n.name));
  const curCh = studioChapters[studioCurrentChapterIdx] || { title: `제${studioCurrentChapterIdx + 1}화`, content: '' };
  const directive = directiveOverride || ($('injectSceneDirective')?.value || '').trim();
  const authorNote = ($('authorDirectionNote')?.value || '').trim();
  const ragHint = [
    authorNote,
    directive,
    studioInjectSelection.protagonist && p.protagonist?.name ? p.protagonist.name : '',
    ...selectedFactions.map(f => (typeof f === 'string' ? f : f.name)),
    ...selectedNpcs.map(n => n.name)
  ].filter(Boolean).join(' ');
  const prevCh = studioScenario
    ? studioChapters.find(c => c.key === curCh.before) || null
    : studioCurrentChapterIdx > 0 ? studioChapters[studioCurrentChapterIdx - 1] : null;
  // The long-form memory looks at the chapter one place earlier, so the one this really follows goes there
  const inOrder = [...studioChapters];
  if (studioScenario && studioCurrentChapterIdx > 0) inOrder[studioCurrentChapterIdx - 1] = prevCh || { title: '', content: '' };
  const lastChapterEnding = prevCh?.content ? prevCh.content.trim().slice(-500) : '';
  return {
    mode,
    chapterNumber: studioCurrentChapterIdx + 1,
    chapterTitle: curCh.title || `제${studioCurrentChapterIdx + 1}화`,
    longFormContext: buildLongFormContextPrompt(studioStoryBible, inOrder, studioCurrentChapterIdx, ragHint),
    styleStrength: $('studioStyleStrength')?.value || 'strong',
    draftLength: $('studioDraftLength')?.value || 'standard',
    sceneLength: studioScenario ? chapterLength(curCh) : '',
    tensionCurve: $('studioTensionCurve')?.value || 'wave',
    cliffhangerStyle: $('studioCliffhangerStyle')?.value || 'twist',
    povCharacter: ($('studioPovLockInput')?.value || '').trim(),
    showDontTell: $('showDontTellCheck') ? Boolean($('showDontTellCheck').checked) : true,
    lastChapterEnding,
    authorImprint: studioAuthorImprint,
    chapterCostNote: ($('chapterCostNote')?.value || '').trim(),
    studioDestiny: evaluateStudioDestiny(studioChapters, studioStoryBible, {
      genreLabel: $('studioGenre')?.value || '',
      premise: $('studioPremise')?.value || '',
      factions: ($('studioFactions')?.value || '').split(',').map(s => s.trim()).filter(Boolean)
    }),
    selfReflection: Boolean($('selfReflectionCheck')?.checked),
    storyMemory: studioStoryMemory,
    includeProtagonist: studioInjectSelection.protagonist,
    selectedFactions,
    selectedNpcs,
    authorNote,
    sceneDirective: directive,
    originalAdapt: Boolean($('injectOriginalAdapt')?.checked)
  };
}

function updateStudioStepUI(step) {
  studioStep = Math.max(1, Math.min(5, step));
  document.querySelectorAll('.studio-pane').forEach(pane => {
    pane.classList.toggle('hidden', Number(pane.dataset.pane) !== studioStep);
  });
  document.querySelectorAll('#studioStepper .step-tab').forEach(tab => {
    const n = Number(tab.dataset.step);
    tab.classList.toggle('active', n === studioStep);
    tab.classList.toggle('done', n < studioStep);
    // On a phone the steps scroll sideways
    if (n === studioStep) tab.parentElement.scrollLeft = tab.offsetLeft - tab.offsetWidth;
  });

  document.querySelector('.studio-modal').classList.toggle('writing', studioStep === 3);
  showDesk('write');

  $('studioPrevBtn').classList.toggle('hidden', studioStep === 1);
  $('studioNextBtn').classList.toggle('hidden', studioStep === 5);
  $('studioPublishBtn').classList.toggle('hidden', studioStep !== 5);

  if (studioStep === 3) {
    renderStudioChaptersUI();
    renderStoryBibleUI();
    renderAuthorImprintUI();
    renderMemoryInjectPicker();
    const d = getStudioDraftData();
    $('rpgPreviewBox').textContent = `세계관 RPG 상태: 총 ${studioChapters.length}화 · 지역 ${d.regions.length || 2}곳 · NPC ${d.npcs.length || 1}명 · 통합 6대 능력치 & D20 판정 자동 연결`;
  }
  if (studioStep === 4) {
    renderCoverControlsAndPreview();
  }
  if (studioStep === 5) {
    renderCoverControlsAndPreview();
    if (studioScenario) return renderScenarioSummary();
    const d = getStudioDraftData();
    $('publishSummaryBox').innerHTML = `
      <h4>${escapeHtml(d.title)}</h4>
      <div><strong>작가 페르소나:</strong> ${escapeHtml(d.author)} · ${escapeHtml(d.personaName)} (${escapeHtml(d.pov)})</div>
      <div><strong>장르:</strong> ${escapeHtml(d.genreLabel)}</div>
      <div><strong>소개:</strong> ${escapeHtml(d.premise || '입력 필요')}</div>
      <div><strong>탐험 지역:</strong> ${escapeHtml(d.regions.join(', ') || '자동 생성')}</div>
      <div><strong>주요 세력:</strong> ${escapeHtml(d.factions.join(', ') || '자동 생성')}</div>
      <div><strong>등장인물:</strong> ${escapeHtml(d.npcs.map(n => `${n.name}(${n.faction || n.role})`).join(', ') || '자동 생성')}</div>
      <div class="omen-box" style="margin-top:4px;">출판 즉시 로비의 <strong>📚 서재</strong>에 표지와 함께 등록되며, 통합 6대 능력치 + 5대 기원 + D20 주사위로 바로 플레이할 수 있습니다.</div>
    `;
  }
}

function saveScenarioStudio() {
  const { opened } = studioScenario;
  const scenario = studioScenario.current();
  const before = JSON.stringify(scenario);
  writeChapters(scenario, studioChapters);
  // The remembered title is how a summary finds its chapter again after scenes have moved
  for (const summary of studioStoryBible.chapterSummaries) summary.title = studioChapters[summary.chapterNo - 1]?.title || summary.title;
  if ($('studioTitle').value !== opened.title) scenario.title = $('studioTitle').value.trim();
  // A one-line field drops line breaks, so an untouched introduction is not written back
  if ($('studioPremise').value !== opened.premise) scenario.premise = $('studioPremise').value.trim();
  const cover = { paletteId: studioPaletteId, emblemId: studioEmblemId, subtitle: $('studioSubtitle').value.trim() };
  if (JSON.stringify(cover) !== opened.cover) scenario.cover = cover;
  if (JSON.stringify(scenario) !== before) studioScenario.save();
  try {
    localStorage.setItem(STUDIO_SCENARIO_KEY, JSON.stringify({
      storyBible: studioStoryBible, persona: studioExtractedPersona, author: $('studioAuthor').value,
      pov: $('studioPov').value, genre: $('studioGenre').value, regions: $('studioRegions').value,
      factions: $('studioFactions').value, npcs: $('studioNpcs').value, fate: $('studioFate').value, rules: $('studioRules').value
    }));
  } catch {
    showToast('기억장부를 저장하지 못했습니다. 저장 공간을 확인해 주세요.');
  }
}

/** Reads the scenario again after its scenes changed, and opens the chapter with this key. */
function reloadScenarioChapters(key) {
  const { world, current } = studioScenario;
  studioChapters = scenarioChapters(current(), world);
  studioCurrentChapterIdx = Math.max(0, studioChapters.findIndex(ch => ch.key === key));
  studioStoryBible.chapterSummaries = realignSummaries(studioStoryBible.chapterSummaries, studioChapters);
  studioUndoStack = [];
  updateUndoBtnUI();
  renderStudioChaptersUI();
  renderStoryBibleUI();
}

/** Puts another scenario in place of the open one, for backups and branch points. */
function replaceStudioScenario(scenario, key) {
  studioScenario.replace(scenario);
  loadScenarioPlan(studioScenario.current());
  loadStudioCover(studioScenario.current().cover);
  reloadScenarioChapters(key);
  renderCoverControlsAndPreview();
  saveSerialDraftToStorage();
}

function loadScenarioPlan({ title, premise }) {
  $('studioTitle').value = title;
  $('studioPremise').value = premise;
  Object.assign(studioScenario.opened, { title: $('studioTitle').value, premise: $('studioPremise').value });
}

function loadStudioCover(cover) {
  studioPaletteId = cover?.paletteId || COVER_PALETTES[0].id;
  studioEmblemId = cover?.emblemId || COVER_EMBLEMS[0].id;
  $('studioSubtitle').value = cover?.subtitle || 'ENTER THE STORY';
  if (studioScenario) {
    studioScenario.opened.cover = JSON.stringify({ paletteId: studioPaletteId, emblemId: studioEmblemId, subtitle: $('studioSubtitle').value });
  }
}

// Writing options and notes of the novel, put aside while the studio is lent to a scenario
let studioNovelOptions = null;
const STUDIO_NOTES = ['authorDirectionNote', 'chapterCostNote', 'studioPovLockInput'];

/** Labels and options that differ between a novel and a scenario. */
function renderStudioMode() {
  const on = Boolean(studioScenario);
  $('studioHeading').textContent = on ? '✍️ 시나리오 집필실' : '📚 NANIP 서재';
  $('studioScenarioNote').classList.toggle('hidden', !on);
  $('deskSaveNote').textContent = on ? '쓰는 대로 저장됩니다. ‘올리기’를 누르기 전에는 사이트에 나오지 않습니다.' : '쓰는 대로 이 기기에 저장됩니다.';
  document.querySelector('[data-desk="list"]').textContent = on ? '장면 목록' : '회차 목록';
  document.querySelector('#studioStepper [data-step="5"]').textContent = on ? '5. 확인' : '5. 출판';
  $('studioPublishBtn').textContent = on ? '시나리오 편집으로 돌아가기' : '🚀 NANIP 서재에 출판하기';
  $('addChapterBtn').textContent = on ? '+ 새 장면' : '+ 다음 화';
  $('studioForm').noValidate = on;
  const length = $('studioDraftLength');
  length.querySelector('[value="scene"]')?.remove();
  if (on) {
    studioNovelOptions = { length: length.value, autoFill: $('autoFillFromNovel').checked, notes: STUDIO_NOTES.map(id => $(id).value) };
    length.prepend(new Option('🎬 이 칸에 맞는 길이', 'scene'));
  }
  length.value = on ? 'scene' : studioNovelOptions.length;
  $('autoFillFromNovel').checked = !on && studioNovelOptions.autoFill;
  STUDIO_NOTES.forEach((id, i) => { $(id).value = on ? '' : studioNovelOptions.notes[i]; });
  for (const id of ['plotSuggestionsBox', 'beatSheetBox', 'studioWhatIfBox', 'studioForksBox', 'sentenceHintsBox', 'consistencyAuditBox', 'betaReaderBox']) $(id).classList.add('hidden');
}

function renderScenarioSummary() {
  const scenario = studioScenario.current();
  const wrong = studioChapters.filter(ch => !ch.content.trim() || ch.content.length > ch.max);
  $('publishSummaryBox').innerHTML = `
    <h4>${escapeHtml(scenario.title)}</h4>
    <div>${escapeHtml(scenario.premise)}</div>
    <div><strong>장면:</strong> ${scenario.acts.reduce((sum, act) => sum + act.scenes.length, 0)}개</div>
    ${wrong.length ? `<div><strong>비었거나 너무 긴 글 ${wrong.length}개:</strong> ${wrong.slice(0, 8).map(ch => escapeHtml(ch.title || ch.tab)).join(', ')}</div>` : '<div>비었거나 너무 긴 글이 없습니다.</div>'}
    <div class="omen-box" style="margin-top:4px;">시나리오 편집으로 돌아가 <strong>올리기</strong>를 누르면 모든 방문자에게 보입니다.</div>
  `;
}

/** The persona a scenario starts with: the style of its own scenes, told to ‘당신’. */
function scenarioPersona(chapters, world) {
  const scenes = chapters.filter(ch => ch.kind === 'scene').slice(0, 6).map(ch => ch.content).join('\n\n');
  const { label, styleGuide, ...persona } = extractPersonaFromNovel(scenes);
  const told = text => text.replace(/[13]인칭/g, '2인칭');
  return { ...persona, source: 'own', label: told(label), styleGuide: told(styleGuide), pov: '2인칭', ...scenarioCast(world) };
}

/**
 * Opens the studio on a scenario. bridge: { world, current(), save(), replace(scenario), addScene(a), removeScene(a, s), closed(key) }.
 * key: the chapter to open, or 'plan' for the title and introduction.
 */
function openScenarioStudio(bridge, key) {
  if (studioIsBusy()) return;
  studioScenario = { ...bridge, opened: {} };
  const { world } = bridge;
  const scenario = bridge.current();
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(STUDIO_SCENARIO_KEY)); } catch {}
  studioChapters = scenarioChapters(scenario, world);
  studioStoryBible = normalizeStoryBible(kept?.storyBible || scenarioBible(world));
  studioExtractedPersona = kept?.persona || scenarioPersona(studioChapters, world);
  studioStoryMemory = { summaries: [], foreshadowing: [] };
  studioFullNovelText = '';
  studioFullNovelMeta = '';
  $('studioWorldId').value = '';
  $('studioSourceNovel').value = '';
  $('studioAuthor').value = kept?.author || localStorage.getItem('nanip_last_name') || '';
  $('studioPov').value = kept?.pov || '2인칭';
  loadScenarioPlan(scenario);
  $('studioGenre').value = kept?.genre || `${world.theme}|${world.genreLabel}`;
  $('studioRegions').value = kept?.regions || world.locations.map(l => l.name).join(', ');
  $('studioFactions').value = kept?.factions || world.factions.join(', ');
  $('studioNpcs').value = kept?.npcs || world.npcs.map(n => `${n.name}:${n.role}:${n.faction}`).join(', ');
  $('studioFate').value = kept?.fate || world.originalFate;
  $('studioRules').value = kept?.rules || '';
  planNote.open();
  loadStudioCover(scenario.cover);
  resetStudioInjectSelection();
  renderStudioMode();
  reloadScenarioChapters(key);
  renderStoryMemoryBar();
  renderSavedPersonaVaultSelect();
  renderExtractedPersonaCard();
  updateStudioStepUI(key === 'plan' ? 2 : 3);
  $('studioModal').classList.remove('hidden');
}

/** Saves, hands the scenario back to its editor and frees the studio for novels. */
function leaveScenarioStudio() {
  if (!studioScenario) return;
  saveSerialDraftToStorage();
  const { closed } = studioScenario;
  const { key } = studioChapters[studioCurrentChapterIdx];
  studioScenario = null;
  studioUndoStack = [];
  updateUndoBtnUI();
  renderStudioMode();
  closed(key);
}

function closeStudio() {
  // A novel keeps being written while the studio is hidden, but the editor must not change under a working AI
  if (studioScenario && studioIsBusy()) return;
  if ($('editorVoiceBtn').classList.contains('voice-recording')) $('editorVoiceBtn').click();
  leaveScenarioStudio();
  $('studioModal').classList.add('hidden');
}

function openStudioModal(editingWorld = null) {
  if (studioIsBusy(false)) {
    if (studioScenario || editingWorld) return void studioIsBusy();
    $('studioModal').classList.remove('hidden');
    return;
  }
  leaveScenarioStudio();
  if (editingWorld) {
    studioUndoStack = [];
    updateUndoBtnUI();
  }
  $('studioWorldId').value = editingWorld?.id || '';
  $('studioAuthor').value = editingWorld?.author || localStorage.getItem('nanip_last_name') || '';
  $('studioPov').value = editingWorld?.pov || '3인칭';
  const savedList = loadSavedPersonas();
  studioExtractedPersona = editingWorld?.extractedPersona || savedList[0] || extractPersonaFromNovel(editingWorld?.prologue || '');
  resetStudioInjectSelection();
  studioStoryMemory = { summaries: [], foreshadowing: [] };
  if (editingWorld?.chapters?.length) {
    studioChapters = editingWorld.chapters.map((c, i) => ({ title: c.title || `제${i + 1}화`, content: c.content || '' }));
    studioCurrentChapterIdx = 0;
    studioStoryBible = normalizeStoryBible(editingWorld.storyBible);
  } else if (editingWorld?.prologue) {
    studioChapters = [{ title: '제1화', content: editingWorld.prologue }];
    studioCurrentChapterIdx = 0;
    studioStoryBible = createEmptyStoryBible();
  } else {
    studioChapters = [{ title: '제1화', content: '' }];
    studioCurrentChapterIdx = 0;
    studioStoryBible = createEmptyStoryBible();
    loadSerialProject().then(restored => {
      if (!restored?.chapters?.length || $('studioWorldId').value || studioScenario) return;
      studioChapters = restored.chapters;
      studioCurrentChapterIdx = Math.min(restored.currentIdx || 0, studioChapters.length - 1);
      studioStoryBible = normalizeStoryBible(restored.storyBible);
      renderStudioChaptersUI();
      renderStoryBibleUI();
    }).catch(() => {});
  }
  if ($('plotSuggestionsBox')) {
    $('plotSuggestionsBox').classList.add('hidden');
    $('plotSuggestionsBox').innerHTML = '';
  }
  renderStudioChaptersUI();
  renderStoryBibleUI();
  renderStoryMemoryBar();
  studioFullNovelText = editingWorld?.prologue || '';
  studioFullNovelMeta = '';
  loadStudioCover(editingWorld?.cover);

  $('studioSourceNovel').value = editingWorld?.prologue || '';
  $('studioTitle').value = editingWorld?.title || '';
  $('studioGenre').value = editingWorld ? `${editingWorld.theme || 'fantasy'}|${editingWorld.genreLabel || 'ORIGINAL'}` : 'fantasy|OMNIVERSE';
  $('studioRegions').value = editingWorld?.locations ? editingWorld.locations.map(l => l.name).join(', ') : '';
  $('studioFactions').value = editingWorld?.factions ? editingWorld.factions.map(f => typeof f === 'string' ? f : f.name).filter(Boolean).join(', ') : '';
  $('studioPremise').value = editingWorld?.premise || '';
  $('studioFate').value = editingWorld?.originalFate || '';
  $('studioNpcs').value = editingWorld?.npcs ? editingWorld.npcs.map(n => `${n.name}:${n.role}:${n.faction || ''}`).join(', ') : '';
  $('studioRules').value = editingWorld?.extractedPersona?.worldRules || '';
  $('studioPrologue').value = editingWorld?.prologue || '';
  planNote.open();

  renderSavedPersonaVaultSelect();
  renderExtractedPersonaCard();
  renderMemoryInjectPicker();
  renderCoverControlsAndPreview();
  renderSourceHint();
  updateStudioStepUI(1);
  $('studioModal').classList.remove('hidden');
}

function downloadPublishedNovelBook() {
  if (!currentWorld || !currentState) return;
  const html = exportPublishedNovelHtml(currentWorld, currentState);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeTitle = (currentWorld.title || 'nanip-novel').replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `${safeTitle}_${currentState.playerName}_외전소설집.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('외전 소설집(.html)이 출판 다운로드되었습니다! 열어서 PDF로 저장할 수 있습니다.');
}

function selectClassPreset(cls) {
  selectedClass = cls;
  allocatedStats = { ...cls.stats };
  bonusPoints = 5;
  renderStatAllocator();
}

// A world may define its own characters; otherwise every shared origin is available
const entryOrigins = () => selectedEntryWorld?.origins || ORIGINS;

function renderOriginTabs() {
  const box = $('originTabs');
  box.innerHTML = '';
  for (const origin of entryOrigins()) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `origin-tab ${origin.id === selectedOriginId ? 'active' : ''}`;
    btn.textContent = origin.label;
    btn.addEventListener('click', () => {
      selectedOriginId = origin.id;
      selectClassPreset(origin.classes[0]);
      renderOriginTabs();
      renderClassOptions();
    });
    box.appendChild(btn);
  }
}

function renderClassOptions() {
  const origin = entryOrigins().find(o => o.id === selectedOriginId) || entryOrigins()[0];
  const roleList = $('roleOptions');
  roleList.innerHTML = '';
  for (const cls of origin.classes) {
    const div = document.createElement('div');
    div.className = `role-option ${cls.id === selectedClass.id ? 'selected' : ''}`;
    const topStats = STAT_DEFS
      .map(s => ({ name: s.name, val: cls.stats[s.key] }))
      .sort((a, b) => b.val - a.val)
      .slice(0, 2)
      .map(s => `${s.name} ${s.val}`)
      .join(' · ');
    div.innerHTML = `
      <strong>${cls.name}</strong>
      <span>${cls.desc} (특화: ${topStats})</span>
    `;
    div.addEventListener('click', () => {
      selectClassPreset(cls);
      renderClassOptions();
    });
    roleList.appendChild(div);
  }
}

function renderStatAllocator() {
  $('bonusPointsBadge').textContent = `남은 포인트: ${bonusPoints}`;
  const box = $('statAllocator');
  box.innerHTML = '';
  for (const def of STAT_DEFS) {
    const base = selectedClass.stats[def.key];
    const current = allocatedStats[def.key];
    const row = document.createElement('div');
    row.className = 'alloc-row';
    row.innerHTML = `
      <span class="alloc-label">${def.name}<small>${def.key}</small></span>
      <div class="alloc-ctrl">
        <button type="button" class="alloc-btn" data-minus="${def.key}" ${current <= base ? 'disabled' : ''}>-</button>
        <span class="alloc-val">${current}</span>
        <button type="button" class="alloc-btn" data-plus="${def.key}" ${bonusPoints <= 0 || current >= 20 ? 'disabled' : ''}>+</button>
      </div>
    `;
    row.querySelector('[data-minus]').addEventListener('click', () => {
      if (allocatedStats[def.key] > base) {
        allocatedStats[def.key] -= 1;
        bonusPoints += 1;
        renderStatAllocator();
      }
    });
    row.querySelector('[data-plus]').addEventListener('click', () => {
      if (bonusPoints > 0 && allocatedStats[def.key] < 20) {
        allocatedStats[def.key] += 1;
        bonusPoints -= 1;
        renderStatAllocator();
      }
    });
    box.appendChild(row);
  }
}

function openEntryModal(world) {
  selectedEntryWorld = world;
  const origins = entryOrigins();
  const origin = origins.find(o => o.id === (world.theme === 'murim' ? 'murim' : 'fantasy')) || origins[0];
  selectedOriginId = origin.id;
  selectClassPreset(origin.classes[0]);

  $('entryWorldTitle').textContent = world.title;
  $('entryWorldPremise').textContent = world.premise;
  $('entryNameLabel').textContent = world.nameLabel || '난입할 이름 (주인공명)';
  $('entryOriginLabel').textContent = world.originLabel || '기원 (Origin) 선택 — 어떤 존재로 난입할까요?';
  $('playerNameInput').value = world.defaultPlayerName || localStorage.getItem('nanip_last_name') || '';

  renderOriginTabs();
  renderClassOptions();
  renderStatAllocator();

  $('entryModal').classList.remove('hidden');
  $('playerNameInput').focus();
}

function closeEntryModal() {
  $('entryModal').classList.add('hidden');
}

function stopLivingWorld10kLoop() {
  if (sim10kTimer) {
    clearInterval(sim10kTimer);
    sim10kTimer = null;
  }
}

function renderLivingWorld10kUI() {
  const sim = livingWorld10k;
  if (!sim || $('gameView').classList.contains('hidden')) return;

  const statsEl = $('sim10kStats');
  if (statsEl) {
    statsEl.textContent = `생존 ${sim.aliveCount.toLocaleString()} · 사망 ${sim.deadCount.toLocaleString()} · 복수추적 ${sim.vendettaCount || 0} · #${sim.tick} (${sim.lastTickMs}ms)`;
  }

  const topBox = $('sim10kTopRankBox');
  if (topBox) {
    const champs = getTopStrongestNpcs10k(sim, 5);
    topBox.innerHTML = `<div style="font-weight:700; margin-bottom:2px;">👑 10,000명 천하제일 랭킹 Top 5</div>` +
      champs.map(ch => `<div>#${ch.rank} <b>${escapeHtml(ch.name)}</b> (${escapeHtml(ch.role)} · ${escapeHtml(ch.powerBadge)})</div>`).join('');
  }

  const q = ($('sim10kSearchInput')?.value || '').trim();
  const locs = currentWorld ? getWorldLocations(currentWorld) : [];
  const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState?.locationId));
  const list = queryNpcs10k(sim, { regionIdx: q ? -1 : curLocIdx, query: q, limit: 8 });

  const box = $('sim10kLocalList');
  if (box) {
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<div class="sim10k-feed-item">일치하는 생존 NPC가 없습니다.</div>';
    } else {
      for (const npc of list) {
        const row = document.createElement('div');
        row.className = 'sim10k-npc-row';
        const rivalBadge = npc.rivalName ? ` · 🩸원수:${escapeHtml(npc.rivalName)}` : '';
        const rumorBadge = npc.knownRumor ? ' · 🗣️소문' : '';
        row.innerHTML = `
          <div class="sim10k-npc-info">
            <div><b>${escapeHtml(npc.name)}</b> <span class="dna-tag" style="padding:0 4px; font-size:0.65rem;">${escapeHtml(npc.powerBadge || '')} · ${escapeHtml(npc.role)} · ${escapeHtml(npc.personality)}</span></div>
            <div>🎯${escapeHtml(npc.goal)}${rivalBadge}${rumorBadge} · 🗣️${escapeHtml(npc.speechStyle)} · 💰${npc.gold}G</div>
            <div style="font-size:0.69rem; color:var(--gold-bright); opacity:0.9; margin-top:2px;">“${escapeHtml(npc.instantBark || '')}”</div>
          </div>
        `;
        const btnWrap = document.createElement('div');
        btnWrap.style.cssText = 'display:flex; flex-direction:column; gap:3px; flex-shrink:0;';

        const talkBtn = document.createElement('button');
        talkBtn.type = 'button';
        talkBtn.className = 'rewrite-btn';
        talkBtn.style.padding = '3px 7px';
        talkBtn.style.fontSize = '0.7rem';
        talkBtn.textContent = '💬 대화';
        talkBtn.disabled = isBusy;
        talkBtn.addEventListener('click', () => {
          const promoted = promoteNpc10kToActiveStage(sim, npc.id);
          if (!promoted || !currentState) return;
          const mindFacts = [
            `성격·말투: ${promoted.voiceGuide}`,
            `가치관: ${promoted.coreValue}`,
            `장기 목표: ${promoted.goal}`,
            `현재 감정: ${promoted.emotion}`,
            promoted.rivalName ? `원수: ${promoted.rivalName}` : '',
            promoted.allyName ? `동료: ${promoted.allyName}` : '',
            promoted.knownRumor ? `알고 있는 소문: ${promoted.knownRumor}` : '',
            ...promoted.history
          ].filter(Boolean);
          if (!currentState.npcs.some(n => n.name === promoted.name)) {
            currentState.npcs.push({
              id: `npc10k-${promoted.id}`,
              name: promoted.name,
              role: promoted.role,
              faction: promoted.faction,
              locationId: currentState.locationId,
              trust: promoted.emotion === '분노' || promoted.emotion === '경계' ? 30 : 48,
              isAlive: true,
              voice: promoted.voiceGuide,
              secret: promoted.secret,
              goal: `${promoted.goal} (${promoted.personality}·${promoted.emotion} / 전투력 ${promoted.power}, 자산 ${promoted.gold}G)`,
              knownFacts: mindFacts
            });
          }
          renderLivingWorld10kUI();
          const mindPrompt = mindFacts.slice(0, 4).join(', ');
          handleAction(
            `[지능형 NPC 주연 승격] 현장의 ${promoted.faction} 소속 ${promoted.role} '${promoted.name}'(${mindPrompt})에게 다가가 말을 건다.`,
            { stat: 'INF', dc: 12, tag: 'trust' }
          );
        });

        const exportBtn = document.createElement('button');
        exportBtn.type = 'button';
        exportBtn.className = 'rewrite-btn library-only';
        exportBtn.style.padding = '2px 6px';
        exportBtn.style.fontSize = '0.66rem';
        exportBtn.textContent = '📚 집필';
        exportBtn.title = '이 NPC의 고유 말투와 숨긴 비밀을 스튜디오 장편 기억장부(Story Bible)로 내보내기';
        exportBtn.addEventListener('click', () => {
          studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
            characterUpdates: [{
              name: npc.name,
              status: '생존',
              note: `${npc.faction} ${npc.role} · 목표:${npc.goal} · 가치관:${npc.coreValue}`,
              voice: `${npc.personality} / ${npc.speechStyle} (말버릇 "${npc.catchphrase}")`,
              subtext: npc.secret
            }]
          });
          saveSerialDraftToStorage();
          showToast(`📚 '${npc.name}'의 고유 말투(${npc.speechStyle})와 비밀이 집필실 기억장부에 등록되었습니다!`);
        });

        btnWrap.appendChild(talkBtn);
        btnWrap.appendChild(exportBtn);
        row.appendChild(btnWrap);
        box.appendChild(row);
      }
    }
  }

  const feedBox = $('sim10kFeed');
  if (feedBox) {
    feedBox.innerHTML = sim.worldFeed.length
      ? sim.worldFeed.slice(0, 8).map(ev => `<div class="sim10k-feed-item">${escapeHtml(ev.text)}</div>`).join('')
      : '<div class="sim10k-feed-item">10,000명의 세계가 실시간으로 움직이기 시작했습니다...</div>';
  }
}

function startLivingWorld10kLoop() {
  stopLivingWorld10kLoop();
  if (!livingWorld10k || !sim10kRunning) return;
  sim10kTimer = setInterval(() => {
    if (!livingWorld10k || !sim10kRunning || $('gameView').classList.contains('hidden')) return;
    tickLivingWorld10k(livingWorld10k, 1);
    renderLivingWorld10kUI();
  }, 2500);
}

function enterGame(world, state) {
  stopViewerActiveTools();
  world = worldForState(world, state);
  currentWorld = world;
  currentState = withHouses(withPowers(state)); // A game from before the three powers
  document.body.setAttribute('data-theme', world.theme);
  $('lobbyView').classList.add('hidden');
  $('viewerView').classList.add('hidden');
  $('adminView').classList.add('hidden');
  $('gameView').classList.remove('hidden');
  $('backToLobbyBtn').classList.remove('hidden');
  trackToolActivity('play', world.title, world.title);

  // Martial-arts ranks and a made-up crowd do not belong in an authored story
  document.querySelectorAll('.open-world-only').forEach(el => el.classList.toggle('hidden', Boolean(world.story)));
  if (world.story && $('gameView').dataset.mobileTab === 'npc10k') document.querySelector('[data-gtab="story"]').click();
  livingWorld10k = world.story ? null : createLivingWorld10k({
    worldId: world.id,
    regions: getWorldLocations(world),
    factions: (state.factions || world.factions || []).map(f => (typeof f === 'string' ? f : f.name))
  });
  if (livingWorld10k) tickLivingWorld10k(livingWorld10k, 2);
  renderGame();
  renderLivingWorld10kUI();
  startLivingWorld10kLoop();
  cloudSync.resume();
  castReady.then(followCast);
  passWorldTime();
}

function openViewer() {
  stopLivingWorld10kLoop();
  document.body.removeAttribute('data-theme');
  $('lobbyView').classList.add('hidden');
  $('gameView').classList.add('hidden');
  $('adminView').classList.add('hidden');
  $('viewerView').classList.remove('hidden');
  $('backToLobbyBtn').classList.remove('hidden');
  renderViewer();
}

function openAdminPage() {
  stopLivingWorld10kLoop();
  stopViewerActiveTools();
  document.body.removeAttribute('data-theme');
  $('lobbyView').classList.add('hidden');
  $('gameView').classList.add('hidden');
  $('viewerView').classList.add('hidden');
  $('adminView').classList.remove('hidden');
  $('backToLobbyBtn').classList.remove('hidden');

  if (isAdminAuthenticated()) {
    $('adminLoginGate').classList.add('hidden');
    $('adminDashboard').classList.remove('hidden');
    renderAdminDashboard();
  } else {
    $('adminLoginGate').classList.remove('hidden');
    $('adminDashboard').classList.add('hidden');
    $('adminPasswordInput').value = '';
    $('adminLoginError').textContent = '';
    $('adminPasswordInput').focus();
  }
}

/** Takes admin-only parts off the screen once the login has ended. */
function leaveAdminScreens() {
  $('roadmapFrame').removeAttribute('srcdoc');
  if (!$('adminView').classList.contains('hidden') || !$('lobbyView').classList.contains('hidden')) renderLobby();
}

let scenarioEditor = null;
let castEditor = null;
let gameMode = null;

async function mountCastEditor() {
  await Promise.all([scenarioReady, castReady, refreshLibraryWorks()]);
  await readLiveCast();
  castEditor ||= createCastEditor({
    root: $('castEditor'),
    getLive: () => liveCast,
    reload: readLiveCast,
    listWorks: async () => { await refreshLibraryWorks(); return libraryWorks; },
    getUser: getCloudUser,
    signIn: signInWithGoogleCloud,
    ask: prompts => requestAIJson(prompts, aiSettings),
    getStyles: () => [...loadSavedPersonas().filter(hasCraft).map(p => ({ id: p.memoryId, workId: workOfPersona(p)?.id || '', title: p.sourceTitle || p.label, craft: p.craft, isMade: Boolean(p.isMadeStyle) })), ...libraryWorks.filter(w => hasCraft(w) && !loadSavedPersonas().some(p => hasCraft(p) && workOfPersona(p)?.id === w.id)).map(w => ({ id: `work:${w.id}`, workId: w.id, title: w.title, craft: w.craft }))],
    getLoose: () => loadSavedPersonas().filter(p => !workOfPersona(p)).map(p => ({ id: p.memoryId, title: p.sourceTitle || p.label, about: p.styleGuide || '', craft: hasCraft(p) ? p.craft : null, isMade: Boolean(p.isMadeStyle) })),
    remake: (picks, say) => workPanel.remakePicks(picks, say),
    openWork: show => workPanel.open({ show }),
    tryStyles: tellInStyles,
    tryWriting: writeOneScene,
    getChecks: () => readJson('nanip_text_checks'),
    getShelf: () => readJson('nanip_shelf_count'),
    blendStyles,
    adjustStyle,
    saveStyle: saveMadeStyle,
    guard: cast => mayPublish(cast),
    publish: edit => publishScenario(castDocId(WORLDS[0].id), edit),
    toast: showToast,
    onSent: live => { liveCast = live; },
    onTry: startCastTrial,
    isOff: () => Boolean(liveScenario.scenario)
  });
  castEditor.show();
}

let trialStyle = null;
let trialMix = null;
const LIKES_KEY = 'nanip_way_likes';
let lastTold = null; // { turn, ids, said }: the scene the AI told last, for ‘was it fun?’
const readJson = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

const needLiveAI = () => { if (!['byok', 'server'].includes(aiSettings.mode)) throw new Error('실시간 AI를 켠 뒤에 눌러 주세요.'); };

/** One scene told in each of the styles, the last being the new one, and what a reader who knows no names likes best. */
/** How dark this player wants the story: kept on this device, the strongest only for adults. */
const playerDarkness = () => readDarkness(localStorage.getItem('nanip_dark'), localStorage.getItem('nanip_adult') === 'yes');

/** One scene in the style and with the ways the author has picked, and what the check says of it. */
async function writeOneScene({ style, mix, kind }) {
  needLiveAI();
  const { world, state, text, meta, roll } = trialScene(WORLDS[0], kind);
  const told = await requestAITurn(world, state, text, aiSettings, roll, { narrativeLength: 'novel', choiceMeta: meta, style, mix });
  if (!told?.narrative) throw new Error('AI가 글을 다 쓰지 못했습니다. 한 번 더 눌러 주세요.');
  return { text: told.narrative, ways: told.writing?.ways || [], faults: told.writing?.faults || [] };
}

async function tellInStyles(styles, kind) {
  needLiveAI();
  const { world, state, text, meta, roll } = trialScene(WORLDS[0], kind);
  const tell = style => requestAITurn(world, state, text, aiSettings, roll, { narrativeLength: 'novel', choiceMeta: meta, style }).then(r => r?.narrative || '', () => '');
  const texts = await Promise.all(styles.map(tell));
  if (!texts.at(-1) || texts.filter(Boolean).length < 2) throw new Error('AI가 글을 다 쓰지 못했습니다. 한 번 더 눌러 주세요.');
  if (texts.some(t => !t)) return { texts };
  const order = shuffled(texts.length);
  const judged = await requestAIJson(buildJudgePrompt(order.map(i => texts[i])), aiSettings).catch(() => null);
  return { texts, ...readJudge(judged, order) };
}

const askEach = prompts => Promise.all(prompts.map(async p => {
  for (let i = 0; i < 2; i++) { try { const answer = await requestAIJson(p, aiSettings); if (answer?.scenes) return answer; } catch (err) { if (i) console.warn('style', err); } }
  return null;
}));
async function blendStyles(crafts) {
  needLiveAI();
  return readBlend(await askEach(blendCalls(crafts).map(kinds => buildBlendPrompt(crafts, kinds))), crafts);
}
async function adjustStyle(craft, wish) {
  needLiveAI();
  const answers = await askEach(blendCalls([craft]).map(kinds => buildAdjustPrompt(craft, kinds, wish)));
  if (!answers.some(Boolean)) throw new Error('AI가 답하지 못했습니다. 한 번 더 눌러 주세요.');
  return readAdjusted(answers, craft);
}

/** A style made in the editor is kept among the personas, so that novels can be written in it too. */
function saveMadeStyle(name, craft) {
  if (loadSavedPersonas().some(p => p.sourceTitle === name) || libraryWorks.some(w => w.title === name)) return false;
  const kept = savePersonaToMemory({ label: `${name} 문체`, pov: '3인칭', mood: '', source: 'safe', isFused: true, isMadeStyle: true, isAiExtracted: true, styleGuide: numbersInWords(craft.numbers || Object.values(craft.scenes)[0].numbers).slice(0, 2).join('. ') || '아래 쓰는 법을 따른다', factions: [], npcs: [], sampleLines: [], craft }, name);
  renderSavedPersonaVaultSelect();
  return Boolean(kept);
}

/** A game of its own to look at what was made, above the ground from the start. */
function startCastTrial(cast, cityId) {
  trialStyle = cast.style;
  trialMix = cast.mix;
  const base = WORLDS[0];
  const world = { ...newOpenGame({ ...base, id: `${base.id}-preview` }), isPreview: true };
  const cls = world.origins[0].classes[0];
  const state = settleGift(drink(createInitialState(world, '', cls, { ...cls.stats }), 'sip'), world);
  trialAt(state, cityId);
  syncCast(state, cast, 'trial');
  enterGame(world, state);
  showToast('시험 게임입니다. 내 저장은 그대로 있습니다. ‘세계관 로비’를 누르면 편집실로 돌아갑니다.');
}

/** What the site has now; another device may have changed it since this page was opened. */
async function reloadLiveScenario() {
  const next = await loadLiveScenario(WORLDS[0], fetchScenarioDocument);
  if (next.isUnsure) { liveScenario = { ...liveScenario, isUnsure: true }; return; }
  liveScenario = next;
  scenarioEditor?.follow(next);
}

async function mountScenarioEditor() {
  await scenarioReady;
  await reloadLiveScenario();
  scenarioEditor ||= createScenarioEditor({
    root: $('scenarioEditor'),
    world: WORLDS[0],
    live: liveScenario,
    cloud: {
      getUser: getCloudUser,
      signIn: signInWithGoogleCloud,
      publish: async edit => {
        if (edit.scenario && !(await mayPublish(edit.scenario))) throw new Error('올리지 않았습니다. 표시된 곳을 고친 뒤 다시 올려 주세요.');
        return publishScenario(WORLDS[0].id, edit);
      },
      listVersions: () => listScenarioVersions(WORLDS[0].id),
      deleteVersion: version => deleteScenarioVersion(WORLDS[0].id, version)
    },
    toast: showToast,
    onPublished: live => { liveScenario = live; gameMode?.render(); },
    onPreview: startScenarioPreview,
    onWrite: openScenarioStudio
  });
  gameMode ||= createGameMode({
    root: $('gameMode'),
    getLive: () => liveScenario,
    reload: reloadLiveScenario,
    getEditor: () => scenarioEditor,
    getUser: getCloudUser,
    signIn: signInWithGoogleCloud,
    toast: showToast,
    onMode: mode => {
      $('castRoom').open = mode !== 'fixed';
      $('fixedRoom').open = mode === 'fixed';
      castEditor?.show();
    },
    onEdit: () => { $('fixedRoom').open = true; $('fixedRoom').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  gameMode.render();
}

function openScenarioEditor() {
  openAdminPage();
  $('scenarioPanel').open = true;
  $('scenarioPanel').scrollIntoView();
}

// Trial games use their own save, so the writer's real game is never touched
function startScenarioPreview(scenario, sceneIndex, setup = {}) {
  const base = WORLDS[0];
  const world = { ...applyScenario({ ...base, id: `${base.id}-preview` }, scenario), isPreview: true };
  const cls = world.origins[0].classes[0];
  const state = createInitialState(world, '', cls, { ...cls.stats });
  if (sceneIndex > 0) {
    state.log = [];
    openStoryScene(state, world, sceneIndex);
    Object.assign(state.story, setup);
  }
  enterGame(world, state);
  showToast('미리 플레이입니다. ‘세계관 로비’를 누르면 편집기로 돌아갑니다.');
}

/** What the AI cost, day by day. */
async function renderSpending() {
  const box = $('spendingBody');
  const report = await loadSpending();
  if (!report) { box.textContent = '비용을 읽지 못했습니다. 잠시 뒤에 다시 열어 주세요.'; return; }
  const won = n => `${Math.round(n).toLocaleString('ko-KR')}원`;
  const { limits, days, isExact } = report;
  const sum = d => d.all.won + d.owner.won + d.pictures.won;
  $('spendingToday').textContent = `오늘 약 ${won(sum(days[0]))}`;
  box.innerHTML = `<p>플레이어 몫 오늘 ${won(days[0].all.won)} / ${won(limits.won)}. 한 사람은 하루 ${limits.turns}번까지. 넘으면 게임이 써 둔 글로 이어집니다.</p>
    <div class="spending-table"><table><thead><tr><th>날</th><th>합</th><th>플레이어</th><th>관리자</th><th>그림</th></tr></thead><tbody>${days.map(d => `<tr><td>${d.day.slice(5)}</td><td>${won(sum(d))}</td><td>${d.all.n}번 · ${won(d.all.won)}</td><td>${d.owner.n}번 · ${won(d.owner.won)}</td><td>${d.pictures.n}장 · ${won(d.pictures.won)}</td></tr>`).join('')}</tbody></table></div>
    <p class="field-help">공개된 가격으로 셈한 짐작입니다. 실제 청구 금액은 Google AI Studio에서 보세요.${isExact ? '' : ' 지금은 저장소가 연결되지 않아 접속한 통신 센터마다 따로 셉니다. 그래서 실제보다 적게 보일 수 있습니다.'}</p>`;
}

/** A picture costs as much as dozens of turns, so it is drawn only when that is really wanted. */
const wantsPicture = () => confirm('AI로 그림 한 장을 그리면 약 60~200원이 듭니다.\n챗GPT로 그려서 올리면 이 비용이 들지 않습니다.\n\n지금 그릴까요?');

function renderAdminDashboard() {
  renderSpending();
  renderLibraryAccess();
  mountScenarioEditor();
  mountCastEditor();
  const mysteryBox = $('mysteryList');
  if (mysteryBox && !mysteryBox.children.length) mysteryBox.innerHTML = [...catalogLines().map(text => ({ text, image: null })), ...ilinCatalogLines(), ...weaponCatalogLines().map(text => ({ text, image: null }))].map(({ text, image }) => `<li>${image ? `<img class="wire-img" src="${image}" alt="" style="width:56px;height:38px;object-fit:cover;border-radius:6px;margin-right:8px;vertical-align:middle">` : ''}${text}</li>`).join('');
  const frame = $('roadmapFrame');
  const roadmap = getAdminRoadmap();
  if (frame && frame.srcdoc !== roadmap) frame.srcdoc = roadmap;
  const days = getClairvoyanceRange(adminRangeDays);
  const summary = summarizeClairvoyance(days);
  const publishedCount = loadPublishedWorlds().length;

  document.querySelectorAll('.admin-range-btn').forEach(btn => {
    btn.classList.toggle('active-ai', Number(btn.dataset.days) === adminRangeDays);
  });

  // 1. KPI Cards
  const kpis = [
    { label: `방문자 (${adminRangeDays}일 UV)`, val: summary.totalUv },
    { label: `페이지뷰 (${adminRangeDays}일 PV)`, val: summary.totalPv },
    { label: '총 D20 주사위 판정', val: summary.tools.dice || 0 },
    { label: '세계관 난입 세션', val: summary.tools.play || 0 },
    { label: '소설 뷰어 열람', val: summary.tools.viewer || 0 },
    { label: '출판된 내 세계관', val: publishedCount }
  ];
  $('adminKpiGrid').innerHTML = kpis
    .map(k => `<div class="admin-kpi-card"><div class="admin-kpi-label">${k.label}</div><div class="admin-kpi-val">${k.val.toLocaleString()}</div></div>`)
    .join('');

  // 2. Daily UV/PV Trend Chart with clickable drilldown
  const maxVal = Math.max(1, ...days.map(d => Math.max(d.visitors || 0, d.pageviews || 0)));
  const chart = $('adminTrendChart');
  chart.innerHTML = '';
  for (const d of days) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `trend-col ${adminSelectedDate === d.date ? 'selected' : ''}`;
    const uvH = Math.max(3, Math.round(((d.visitors || 0) / maxVal) * 98));
    const pvH = Math.max(3, Math.round(((d.pageviews || 0) / maxVal) * 98));
    btn.innerHTML = `
      <div class="trend-bars">
        <span class="trend-bar-uv" style="height:${uvH}px" title="UV ${d.visitors || 0}"></span>
        <span class="trend-bar-pv" style="height:${pvH}px" title="PV ${d.pageviews || 0}"></span>
      </div>
      <span class="trend-date">${d.date.slice(5)}</span>
    `;
    btn.addEventListener('click', () => {
      adminSelectedDate = adminSelectedDate === d.date ? null : d.date;
      renderAdminDashboard();
    });
    chart.appendChild(btn);
  }

  const drill = adminSelectedDate ? days.find(d => d.date === adminSelectedDate) : days[days.length - 1];
  $('adminSelectedDateBadge').textContent = adminSelectedDate ? `${adminSelectedDate} 상세` : `오늘 (${drill?.date || ''})`;
  if (drill) {
    $('adminDrilldownBox').innerHTML = `
      <strong>📅 ${drill.date} 천리안 브리핑</strong> —
      UV <b>${drill.visitors || 0}</b> · PV <b>${drill.pageviews || 0}</b> ·
      모바일 <b>${drill.devices?.mobile || 0}</b> / PC <b>${drill.devices?.desktop || 0}</b> ·
      난입 <b>${drill.tools?.play || 0}</b> · D20 <b>${drill.tools?.dice || 0}</b> · 뷰어 <b>${drill.tools?.viewer || 0}</b>
    `;
  }

  // 3. Tool Activity Bars
  const maxTool = Math.max(1, ...TOOL_DEFS.map(t => summary.tools[t.key] || 0));
  $('adminToolBars').innerHTML = TOOL_DEFS.map(t => {
    const val = summary.tools[t.key] || 0;
    const pct = Math.round((val / maxTool) * 100);
    return `
      <div class="admin-bar-row">
        <div class="admin-bar-head"><span>${t.label}</span><strong>${val}</strong></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${t.color};"></div></div>
      </div>
    `;
  }).join('');

  // 4. Referrer & Device Bars
  const srcLabels = { direct: '직접 유입', search: '검색 엔진', social: 'SNS / 공유', referral: '외부 링크' };
  const devTotal = Math.max(1, (summary.devices.mobile || 0) + (summary.devices.desktop || 0));
  const srcTotal = Math.max(1, Object.values(summary.sources).reduce((a, b) => a + b, 0));
  const mobPct = Math.round(((summary.devices.mobile || 0) / devTotal) * 100);
  const deskPct = 100 - mobPct;

  $('adminSourceDeviceBox').innerHTML = `
    <div class="admin-bar-row">
      <div class="admin-bar-head"><span>📱 모바일 (${mobPct}%) / 💻 PC (${deskPct}%)</span><strong>${summary.devices.mobile || 0} / ${summary.devices.desktop || 0}</strong></div>
      <div class="bar-track"><div class="bar-fill" style="width:${mobPct}%;"></div></div>
    </div>
    ${Object.entries(srcLabels).map(([k, label]) => {
      const v = summary.sources[k] || 0;
      const pct = Math.round((v / srcTotal) * 100);
      return `
        <div class="admin-bar-row">
          <div class="admin-bar-head"><span>${label}</span><strong>${v} (${pct}%)</strong></div>
          <div class="bar-track"><div class="bar-fill mp" style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join('')}
  `;

  // 5. 24-Hour Heatmap
  const maxHour = Math.max(1, ...Object.values(summary.hourly));
  $('adminHourlyHeatmap').innerHTML = Array.from({ length: 24 }, (_, h) => {
    const key = String(h).padStart(2, '0');
    const val = summary.hourly[key] || 0;
    const alpha = val === 0 ? 0.04 : 0.16 + (val / maxHour) * 0.65;
    return `<div class="heat-cell" style="background:rgba(223,192,138,${alpha.toFixed(2)});"><span>${key}시</span><strong>${val}</strong></div>`;
  }).join('');

  // 6. Popular Worlds
  const worldEntries = Object.entries(summary.worlds).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxW = Math.max(1, worldEntries[0]?.[1] || 1);
  $('adminPopularWorlds').innerHTML = worldEntries.length
    ? worldEntries.map(([title, cnt]) => `
        <div class="admin-bar-row">
          <div class="admin-bar-head"><span>${escapeHtml(title)}</span><strong>${cnt}회</strong></div>
          <div class="bar-track"><div class="bar-fill npc" style="width:${Math.round((cnt / maxW) * 100)}%;"></div></div>
        </div>
      `).join('')
    : '<span class="npc-role">아직 기록된 세계관 플레이 데이터가 없습니다.</span>';

  // 7. Live Pulse
  const events = getLivePulseEvents().slice(0, 15);
  $('adminLivePulse').innerHTML = events.length
    ? events.map(ev => {
        const t = new Date(ev.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        return `<div class="pulse-item"><span><b>[${escapeHtml(ev.pageType)}]</b> ${escapeHtml(ev.label)} (${ev.device === 'mobile' ? '📱' : '💻'})</span><span class="pulse-time">${t}</span></div>`;
      }).join('')
    : '<span class="npc-role">실시간 이벤트 대기 중...</span>';

  // 8. Core Engine Registry
  renderAdminEngineRegistry();
}

const expandedEngines = new Set();
function renderAdminEngineRegistry() {
  const filtersEl = $('adminEngineFilters');
  const gridEl = $('adminEngineGrid');
  const badgeEl = $('adminEngineCountBadge');
  if (!filtersEl || !gridEl) return;

  if (badgeEl) {
    badgeEl.textContent = `Platform v${NANIP_PLATFORM_VERSION} · ${NANIP_ENGINES.length}개 가동 중`;
  }

  filtersEl.innerHTML = '';
  for (const cat of ENGINE_CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pill-btn ${adminEngineCategory === cat.id ? 'active-ai' : ''}`;
    btn.textContent = cat.label;
    btn.addEventListener('click', () => {
      adminEngineCategory = cat.id;
      renderAdminEngineRegistry();
    });
    filtersEl.appendChild(btn);
  }

  const visible = adminEngineCategory === 'all'
    ? NANIP_ENGINES
    : NANIP_ENGINES.filter(e => e.category === adminEngineCategory);

  gridEl.innerHTML = visible.map(eng => `
    <details class="engine-card" data-engine="${escapeHtml(eng.id)}" ${expandedEngines.has(eng.id) ? "open" : ""}>
      <summary class="engine-card-head">
        <div class="engine-card-title">${escapeHtml(eng.name)}</div>
        <span class="engine-ver-badge">🟢 ${escapeHtml(eng.version)}</span>
      </summary>
      <div class="engine-file">${escapeHtml(eng.files.join(' · '))}</div>
      <div class="engine-desc">${escapeHtml(eng.summary)}</div>
      <div class="engine-next-tip"><strong>💡 다음 업데이트 추천:</strong> ${escapeHtml(eng.nextUpdate)}</div>
      ${eng.tool === 'heart' ? '<div><button type="button" class="btn btn-primary" data-heart-calc>관계와 계산기 열기</button></div>' : ''}
      ${eng.tool === 'engraving' ? '<div><button type="button" class="btn btn-primary" data-engraving>규칙과 실험 열기</button></div>' : ''}
      ${eng.tool?.startsWith('map-') ? `<div><button type="button" class="btn btn-primary" data-map-engine="${eng.tool.slice(4)}">규칙과 실험 열기</button></div>` : ''}
      ${eng.tool?.startsWith('living-') ? `<div><button type="button" class="btn btn-primary" data-living="${eng.tool.slice(7)}">규칙과 모의실험 열기</button></div>` : ''}
    </details>
  `).join('');
  gridEl.querySelector('[data-heart-calc]')?.addEventListener('click', () => { openHeartCalc($('heartCalcBody')); $('heartCalcModal').classList.remove('hidden'); });
  gridEl.querySelector('[data-engraving]')?.addEventListener('click', () => { openEngraving($('livingBody'), $('livingTitle')); $('livingModal').classList.remove('hidden'); });
  for (const btn of gridEl.querySelectorAll('[data-map-engine]')) btn.addEventListener('click', () => { openMapEngine($('livingBody'), $('livingTitle'), btn.dataset.mapEngine); $('livingModal').classList.remove('hidden'); });
  for (const btn of gridEl.querySelectorAll('[data-living]')) btn.addEventListener('click', () => { openLiving($('livingBody'), $('livingTitle'), btn.dataset.living); $('livingModal').classList.remove('hidden'); });
  for (const card of gridEl.querySelectorAll('details')) {
    card.addEventListener('toggle', () => {
      if (!card.isConnected) return;
      if (card.open) expandedEngines.add(card.dataset.engine);
      else expandedEngines.delete(card.dataset.engine);
    });
  }
}

function toggleReaderHud(force) {
  const article = $('viewerArticle');
  if (!article) return;
  const next = typeof force === 'boolean' ? force : !article.classList.contains('hud-open');
  article.classList.toggle('hud-open', next);
  if (!next && $('viewerSettingsPanel')) {
    $('viewerSettingsPanel').classList.add('hidden');
  }
}

async function renderRecentShelf() {
  const wrap = $('viewerRecentShelfWrap');
  const grid = $('viewerRecentShelf');
  if (!wrap || !grid) return;
  const books = await listShelfBooks();
  if (!books.length) {
    wrap.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  wrap.classList.remove('hidden');
  grid.innerHTML = '';
  for (const b of books) {
    const card = document.createElement('div');
    card.className = 'reader-shelf-card';
    card.innerHTML = `
      <div class="reader-shelf-head">
        <strong>📖 ${escapeHtml(b.title)}</strong>
        <button type="button" class="rewrite-btn" data-shelf-del="1" style="padding:1px 6px;" title="책장에서 제거">×</button>
      </div>
      <div class="reader-shelf-meta">${escapeHtml(b.format || 'TEXT')} · ${b.currentIndex + 1}/${b.totalChapters}화 (${b.progressPct || 0}%)</div>
      <div class="bar-track" style="height:4px; margin-top:2px;"><div class="bar-fill" style="width:${b.progressPct || 0}%;"></div></div>
    `;
    card.querySelector('[data-shelf-del]').addEventListener('click', async (e) => {
      e.stopPropagation();
      await deleteShelfBook(b.title);
      renderRecentShelf();
      showToast('책장에서 제거했습니다.');
    });
    card.addEventListener('click', () => {
      viewerBook = {
        title: b.title,
        format: b.format,
        chapters: b.chapters,
        currentIndex: Math.min(b.currentIndex || 0, b.chapters.length - 1),
        pageIndex: b.pageIndex || 0
      };
      toggleReaderHud(false);
      renderViewer();
      showToast(`📖 "${b.title}" 읽던 위치(${viewerBook.currentIndex + 1}화)로 이동했습니다!`);
    });
    grid.appendChild(card);
  }
}

function isBookDoubleSpread() {
  return viewerMode === 'double' && typeof window !== 'undefined' && window.innerWidth > 900;
}

function getCharsPerBookPage() {
  return calculatePageCharBudget({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
    fontSize: viewerFontSize,
    lineHeight: viewerLineHeight,
    margin: viewerMargin,
    doubleSpread: isBookDoubleSpread()
  });
}

function getCurrentChapterPages() {
  if (!viewerBook || !viewerBook.chapters.length) return [''];
  const ch = viewerBook.chapters[viewerBook.currentIndex];
  return paginateChapterText(ch.content, getCharsPerBookPage());
}

function renderParagraphsHtml(pageText) {
  if (!pageText || !pageText.trim()) return '';
  return pageText
    .split(/\n+/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p)}</p>`)
    .join('');
}

function saveViewerBookmark() {
  if (!viewerBook) return;
  try {
    localStorage.setItem(
      `nanip_bm_${viewerBook.title}`,
      JSON.stringify({ chapterIndex: viewerBook.currentIndex, pageIndex: viewerBook.pageIndex || 0 })
    );
  } catch {}
  saveBookToShelf(viewerBook).catch(() => {});
}

function triggerBookFlipAnim(dir) {
  const frame = $('bookSpreadFrame');
  if (!frame) return;
  frame.classList.remove('flip-next', 'flip-prev');
  void frame.offsetWidth;
  frame.classList.add(dir === 'prev' ? 'flip-prev' : 'flip-next');
}

function stepViewerPage(delta) {
  if (!viewerBook || !viewerBook.chapters.length) return;
  if (viewerMode === 'scroll') {
    const nextCh = viewerBook.currentIndex + delta;
    if (nextCh >= 0 && nextCh < viewerBook.chapters.length) {
      viewerBook.currentIndex = nextCh;
      viewerBook.pageIndex = 0;
      renderViewer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  const pages = getCurrentChapterPages();
  const step = isBookDoubleSpread() ? 2 : 1;
  let nextPage = (viewerBook.pageIndex || 0) + delta * step;

  if (nextPage < 0) {
    if (viewerBook.currentIndex > 0) {
      viewerBook.currentIndex -= 1;
      const prevPages = getCurrentChapterPages();
      viewerBook.pageIndex = Math.max(0, prevPages.length - step);
      triggerBookFlipAnim('prev');
      renderViewer();
    }
    return;
  }

  if (nextPage >= pages.length) {
    if (viewerBook.currentIndex < viewerBook.chapters.length - 1) {
      viewerBook.currentIndex += 1;
      viewerBook.pageIndex = 0;
      triggerBookFlipAnim('next');
      renderViewer();
    }
    return;
  }

  viewerBook.pageIndex = nextPage;
  triggerBookFlipAnim(delta > 0 ? 'next' : 'prev');
  renderViewer();
}

function renderViewer() {
  const paper = $('viewerArticle');
  paper.setAttribute('data-vtheme', viewerTheme);
  paper.setAttribute('data-vfont', viewerFontFamily);
  paper.setAttribute('data-vmargin', viewerMargin);

  $('viewerContent').style.fontSize = `${viewerFontSize}px`;
  $('viewerContent').style.lineHeight = String(viewerLineHeight);
  $('bookLeftBody').style.fontSize = `${viewerFontSize}px`;
  $('bookLeftBody').style.lineHeight = String(viewerLineHeight);
  $('bookRightBody').style.fontSize = `${viewerFontSize}px`;
  $('bookRightBody').style.lineHeight = String(viewerLineHeight);

  $('vsetFontSizeVal').textContent = `${viewerFontSize}px`;
  $('viewerFontSizeRange').value = String(viewerFontSize);
  $('vsetLineHeightVal').textContent = viewerLineHeight.toFixed(1);
  $('viewerLineHeightRange').value = String(viewerLineHeight);
  $('vsetTtsRateVal').textContent = `${viewerTtsRate.toFixed(1)}x`;
  $('viewerTtsRateRange').value = String(viewerTtsRate);

  document.querySelectorAll('.viewer-mode-btn').forEach(btn => {
    btn.classList.toggle('active-ai', btn.dataset.vmode === viewerMode);
  });
  document.querySelectorAll('.viewer-theme-btn').forEach(btn => {
    btn.classList.toggle('active-ai', btn.dataset.vtheme === viewerTheme);
  });
  document.querySelectorAll('.viewer-font-btn').forEach(btn => {
    btn.classList.toggle('active-ai', btn.dataset.vfont === viewerFontFamily);
  });
  document.querySelectorAll('.viewer-margin-btn').forEach(btn => {
    btn.classList.toggle('active-ai', btn.dataset.vmargin === viewerMargin);
  });

  if (!viewerBook || !viewerBook.chapters.length) {
    document.body.classList.remove('reader-active');
    $('viewerEmpty').classList.remove('hidden');
    paper.classList.add('hidden');
    $('viewerProgressBar').style.width = '0%';
    renderRecentShelf();
    return;
  }

  document.body.classList.add('reader-active');
  $('viewerEmpty').classList.add('hidden');
  paper.classList.remove('hidden');

  const select = $('viewerChapterSelect');
  select.classList.remove('hidden');
  select.innerHTML = viewerBook.chapters
    .map((ch, idx) => `<option value="${idx}" ${idx === viewerBook.currentIndex ? 'selected' : ''}>${idx + 1}. ${escapeHtml(ch.title)}</option>`)
    .join('');

  const ch = viewerBook.chapters[viewerBook.currentIndex];
  const totalCh = viewerBook.chapters.length;
  const pages = getCurrentChapterPages();
  const doubleSpread = isBookDoubleSpread();
  const pageIdx = Math.min(Math.max(0, viewerBook.pageIndex || 0), pages.length - 1);
  viewerBook.pageIndex = pageIdx;

  $('viewerBookMeta').textContent = `${viewerBook.title} · ${ch.title}`;
  $('viewerChapterTitle').textContent = ch.title;

  if (viewerMode !== 'scroll') {
    $('viewerBookSpread').classList.remove('hidden');
    $('viewerContent').classList.add('hidden');
    $('bookSpreadFrame').classList.toggle('single-page', !doubleSpread);

    $('bookLeftHeader').textContent = doubleSpread ? viewerBook.title : ch.title;
    $('bookRightHeader').textContent = ch.title;
    $('bookLeftBody').innerHTML = renderParagraphsHtml(pages[pageIdx]);
    $('bookLeftFooter').textContent = `${pageIdx + 1} / ${pages.length}`;

    if (doubleSpread && pageIdx + 1 < pages.length) {
      $('bookRightBody').innerHTML = renderParagraphsHtml(pages[pageIdx + 1]);
      $('bookRightFooter').textContent = `${pageIdx + 2} / ${pages.length}`;
    } else if (doubleSpread) {
      $('bookRightBody').innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; opacity:0.45; font-size:0.9rem;">✦ ${viewerBook.currentIndex < totalCh - 1 ? '다음 화로 넘기세요' : '이 작품의 마지막 페이지입니다'} ✦</div>`;
      $('bookRightFooter').textContent = '✦';
    }

    $('viewerPrevChapter').textContent = '← 이전';
    $('viewerNextChapter').textContent = '다음 →';
    $('viewerPrevChapter').disabled = viewerBook.currentIndex === 0 && pageIdx === 0;
    $('viewerNextChapter').disabled =
      viewerBook.currentIndex >= totalCh - 1 && pageIdx + (doubleSpread ? 2 : 1) >= pages.length;

    const slider = $('viewerPageSlider');
    slider.max = String(Math.max(0, pages.length - 1));
    slider.value = String(pageIdx);
    $('bookScrubberLabel').textContent = `${pageIdx + 1}/${pages.length}`;

    const pct = Math.min(100, Math.round(((viewerBook.currentIndex + (pageIdx + 1) / pages.length) / totalCh) * 100));
    $('viewerProgressBar').style.width = `${pct}%`;
    if ($('readerMiniRight')) {
      $('readerMiniRight').textContent = `${viewerBook.currentIndex + 1}/${totalCh}화 · ${pageIdx + 1}/${pages.length}쪽 · ${pct}%`;
    }
  } else {
    $('viewerBookSpread').classList.add('hidden');
    $('viewerContent').classList.remove('hidden');
    $('viewerContent').textContent = ch.content;
    $('viewerPrevChapter').textContent = '← 이전 화';
    $('viewerNextChapter').textContent = '다음 화 →';
    $('viewerPrevChapter').disabled = viewerBook.currentIndex <= 0;
    $('viewerNextChapter').disabled = viewerBook.currentIndex >= totalCh - 1;
    const pct = Math.round(((viewerBook.currentIndex + 1) / totalCh) * 100);
    $('viewerProgressBar').style.width = `${pct}%`;
    if ($('readerMiniRight')) {
      $('readerMiniRight').textContent = `${viewerBook.currentIndex + 1}/${totalCh}화 · ${pct}%`;
    }
    const slider = $('viewerPageSlider');
    slider.max = String(Math.max(0, totalCh - 1));
    slider.value = String(viewerBook.currentIndex);
    $('bookScrubberLabel').textContent = `${viewerBook.currentIndex + 1}/${totalCh}화`;
  }

  saveViewerBookmark();
}

async function handleViewerFileUpload(file) {
  if (!file) return;
  try {
    showToast(`📦 "${file.name}" 압축 해제 및 챕터 분석 중...`);
    const imported = await importNovelFile(file);
    let savedCh = 0;
    let savedPg = 0;
    try {
      const bm = JSON.parse(localStorage.getItem(`nanip_bm_${imported.titleSuggestion}`) || 'null');
      if (bm && bm.chapterIndex < imported.chapters.length) {
        savedCh = bm.chapterIndex || 0;
        savedPg = bm.pageIndex || 0;
      }
    } catch {}

    viewerBook = {
      title: imported.titleSuggestion,
      format: imported.format,
      chapters: imported.chapters,
      currentIndex: savedCh,
      pageIndex: savedPg
    };
    openViewer();
    trackToolActivity('viewer', viewerBook.title, viewerBook.title);
    const bmNote = savedCh > 0 || savedPg > 0 ? ' (읽던 위치로 자동 이동)' : '';
    showToast(`📖 "${viewerBook.title}" 열기 완료! (총 ${viewerBook.chapters.length}화)${bmNote}`);
  } catch (err) {
    showToast(err.message || '소설 파일을 여는 중 오류가 발생했습니다.');
  }
}

function nanipFromCurrentViewerScene() {
  if (!viewerBook || !viewerBook.chapters.length) return;
  const ch = viewerBook.chapters[viewerBook.currentIndex];
  const pages = getCurrentChapterPages();
  const pageIdx = viewerBook.pageIndex || 0;
  const spreadText =
    viewerMode !== 'scroll'
      ? [pages[pageIdx], isBookDoubleSpread() ? pages[pageIdx + 1] : ''].filter(Boolean).join('\n\n')
      : ch.content.slice(0, 1400);

  const sampleText = (spreadText || ch.content).slice(0, 2500);
  const persona = extractPersonaFromNovel(ch.content.slice(0, 3000));
  const dna = analyzeNovelText(sampleText);
  const world = hydrateWorld(
    buildPublishedWorld({
      title: `${viewerBook.title} · ${ch.title}`,
      author: localStorage.getItem('nanip_last_name') || '독자 난입',
      extractedPersona: persona,
      pov: persona.pov,
      theme: dna.genreTheme,
      genreLabel: dna.genreLabel,
      premise: dna.premise || `${viewerBook.title}의 ${ch.title} 장면에 직접 난입합니다.`,
      originalFate: dna.originalFate,
      prologue: spreadText.slice(0, 1200),
      regions: dna.regions,
      factions: dna.factions,
      npcs: dna.npcs,
      initialChoices: dna.initialChoices,
      cover: { paletteId: 'obsidian-gold', emblemId: 'd20', subtitle: ch.title.slice(0, 24) }
    })
  );
  world.privateOnly = true; // holds pages of the book being read
  savePublishedWorld(world);
  openEntryModal(world);
  showToast(`⚡ 현재 펼친 "${ch.title}" 장면이 TRPG 세계관으로 변환되었습니다!`);
}

function sendViewerBookToStudio() {
  if (!viewerBook || !viewerBook.chapters.length) return;
  const ch = viewerBook.chapters[viewerBook.currentIndex];
  openStudioModal();
  $('studioTitle').value = viewerBook.title;
  $('studioSourceNovel').value = ch.content.slice(0, 30000);
  $('extractPersonaBtn').click();
  showToast('📚 현재 소설을 서재로 보냈습니다! 표지를 꾸며 정식 출판해 보세요.');
}

function renderStoryStatus(status) {
  const gauge = (label, value) => `
    <div class="story-gauge"><span>${label}</span><b>${value}</b></div>
    <div class="bar-track" style="height:5px; margin:2px 0 8px;"><div class="bar-fill" style="width:${value}%;"></div></div>`;
  return `
    <div class="story-act">${escapeHtml(status.actLabel)}</div>
    ${gauge('세계 안정', status.stability)}
    ${gauge('딸과의 유대', status.bond)}
    <div class="story-paths">${status.paths.map(p => `<span class="${p.awakened ? 'awakened' : ''}">${escapeHtml(p.label)} ${p.points}</span>`).join('')}</div>
    ${status.marks.length ? `<div class="story-remembers">다음 대결에 남는 것: ${status.marks.map(m => `${escapeHtml(m.label)} ${m.by > 0 ? '+' : ''}${m.by}`).join(' / ')}</div>` : ''}
    ${status.remembers.length ? `<div class="story-remembers">앞날이 달라진 사람: ${status.remembers.map(escapeHtml).join(', ')}</div>` : ''}
  `;
}

/** What this ending is made of, and which choices made it so. */
function renderEndingRecord(epilogue) {
  const caused = epilogue.cast.filter(c => c.cause);
  return `
    <strong>${formatEndingNumber(epilogue.number)}</strong>
    ${caused.length ? `<p>이 결말을 만든 선택</p><ul>${caused.map(c =>
      `<li><b>${escapeHtml(c.name)}</b> ${isOpen(currentState) ? `${escapeHtml(c.cause.scene)}. ${escapeHtml(c.cause.choice)}` : `‘${escapeHtml(c.cause.scene)}’에서 고른 “${escapeHtml(c.cause.choice)}”`}</li>`).join('')}</ul>` : ''}
    ${epilogue.chronicle?.length ? `<details><summary>이 세계의 연대기</summary>${recordHtml(epilogue.chronicle.map(e => ({ ...e, mine: e.kind === 'mine' })), escapeHtml)}</details>` : ''}
    ${epilogue.cast.some(c => c.record?.length) ? `<details><summary>사람들이 살아온 기록</summary>${epilogue.cast.filter(c => c.record?.length).map(c => `<h5>${escapeHtml(c.name)}</h5>${recordHtml(c.record, escapeHtml)}<p>${escapeHtml(c.text)}</p>`).join('')}</details>` : ''}`;
}

function openStoryCollection(world) {
  $('storyCollectionBody').innerHTML = renderCollection(world, escapeHtml, liveScenario.scenario ? null : adventureBook());
  $('storyCollectionModal').classList.remove('hidden');
}

/** The admin sees every art, and which of them sound like something taken out of another novel. */
async function showHeartBook() {
  const seesAll = isAdminAuthenticated();
  const works = seesAll ? await listWorks().catch(() => []) : [];
  openHeartArts($('heartBookBody'), { seesAll, otherNames: works.flatMap(w => (w.skills || []).flatMap(s => [s.name, ...(s.aliases || [])])).filter(Boolean) });
  $('heartBookModal').classList.remove('hidden');
}

function openSoulBook() {
  $('soulBookBody').innerHTML = renderSoulBook(escapeHtml);
  $('soulBookModal').classList.remove('hidden');
  workSkillsHtml().then(html => $('soulBookBody').insertAdjacentHTML('beforeend', html));
}

function renderGame() {
  if (!currentWorld || !currentState) return;
  currentWorld = worldForState(currentWorld, currentState);
  const w = currentWorld;
  const s = currentState;

  $('gameWorldTitle').textContent = w.title;
  $('gamePlayerMeta').textContent = `${s.playerName} (${s.originName || '이방인'} · ${s.roleName}) · Turn ${s.turn}`;

  // Divergence
  $('divergencePercent').textContent = `${s.divergence}%`;
  $('divergenceBar').style.width = `${s.divergence}%`;
  $('divergenceStatus').textContent =
    s.divergence >= 75 ? '원작 붕괴 임박' : s.divergence >= 40 ? '세계선 변동 중' : '원작 유지 중';

  // World Time & 5-Region Travel
  const locations = getWorldLocations(w);
  const currentLoc = getLocationById(locations, s.locationId);
  $('worldTimeLabel').textContent = isOpen(s) && isReal(s.story.open) ? clockLabel(s) : s.worldTime ? formatWorldTime(s.worldTime) : '1일차 · 심야';
  $('currentLocationBox').innerHTML = `${escapeHtml(currentLoc.name)} <small>위험도 ★${currentLoc.danger} · ${currentLoc.safeRest ? '안전 휴식 가능' : '위험 구역'}</small>`;

  const roams = isOpen(s) && !s.story.open.finale;
  renderEarth(s, roams);

  const travelBox = $('travelButtons');
  travelBox.innerHTML = '';
  if (roams) renderSpots(travelBox, s);
  else for (const neighborId of currentLoc.neighbors || []) {
    const target = locations.find(l => l.id === neighborId);
    if (!target || target.from > s.story?.scene) continue; // Not known yet
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'travel-btn';
    btn.disabled = isBusy || s.isEnding || inEncounter(s);
    btn.textContent = `→ ${target.name}`;
    btn.addEventListener('click', () => {
      const res = travelToRegion(currentState, currentWorld, target.id);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      currentState = res.state;
      saveWorldState(currentState);
      renderGame();
    });
    travelBox.appendChild(btn);
  }

  const locActions = $('locActionRow');
  locActions.innerHTML = '';
  if (roams) renderShelter(locActions, s);
  else if (currentLoc.safeRest && !s.isEnding) {
    const restBtn = document.createElement('button');
    restBtn.type = 'button';
    restBtn.className = 'travel-btn';
    restBtn.disabled = isBusy || inEncounter(s);
    restBtn.textContent = '⛺ 휴식 (+체력/에너지)';
    restBtn.addEventListener('click', () => {
      const res = restAtLocation(currentState, currentWorld);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      currentState = res.state;
      saveWorldState(currentState);
      renderGame();
      showToast('안전 지역에서 휴식하여 체력과 에너지를 회복했습니다.');
    });
    locActions.appendChild(restBtn);
  }
  if (currentLoc.shop && !s.isEnding) {
    for (const item of SHOP_CATALOG) {
      const cost = Math.round(item.price * (currentLoc.priceMultiplier || 1));
      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'travel-btn';
      buyBtn.textContent = `🛒 ${item.name} (${cost}${isOpen(s) ? '만 원' : 'G'})`;
      buyBtn.addEventListener('click', () => {
        const res = buyShopItem(currentState, item.name, currentLoc.priceMultiplier || 1);
        if (!res.ok) {
          showToast(res.reason);
          return;
        }
        currentState = res.state;
        saveWorldState(currentState);
        renderGame();
        showToast(`${item.name} 구매 완료 (${res.cost}${isOpen(currentState) ? '만 원' : 'G'})`);
      });
      locActions.appendChild(buyBtn);
    }
  }

  // HP / MP / Level / XP / Gold
  const maxHp = s.maxHp || 100;
  const maxMp = s.maxMp || 100;
  const level = s.level || 1;
  const xp = s.xp || 0;
  const xpNeed = getXpToNextLevel(level);
  $('levelGoldLabel').textContent = `Lv.${level} · ${isOpen(s) ? moneyText(s.gold ?? 0) : `${s.gold ?? 120}G`}`;
  const pStage = Math.max(1, Math.min(100, Number(s.powerStage) || (10 + (level - 1) * 8)));
  const pRealm = resolvePowerStage(pStage, `${s.originName || ''} ${s.roleName || ''}`);
  if ($('playerRealmBadge')) {
    $('playerRealmBadge').textContent = `⚖️ ${pRealm.badge}${pRealm.awakening ? ` ${pRealm.awakening.label}` : ''}`;
  }
  const btInfo = getBreakthroughInfo(pStage, `${s.originName || ''} ${s.roleName || ''}`);
  if ($('playerBreakthroughBtn')) {
    $('playerBreakthroughBtn').textContent = btInfo.eventName;
    $('playerBreakthroughBtn').disabled = isBusy || pStage >= 100;
  }
  renderHero(s);
  $('hpVal').textContent = `${s.hp} / ${maxHp}`;
  $('hpBar').style.width = `${Math.round((s.hp / maxHp) * 100)}%`;
  const powers = powerRows(s);
  $('powerRows').classList.toggle('hidden', !powers);
  $('mpRow').classList.toggle('hidden', Boolean(powers));
  if (powers) $('powerRows').innerHTML = powers.map(p => `<div class="stat-row${p.note ? ' power-closed' : ''}" data-power="${p.id}">
      <div class="stat-head"><span>${p.name} <small>${p.use}</small></span><span>${p.note ? `0 · ${p.note}` : `${p.now} / ${p.max}`}</span></div>
      <div class="bar-track"><div class="bar-fill power-${p.id}" style="width: ${p.max ? Math.round((p.now / p.max) * 100) : 0}%"></div></div>
    </div>`).join('');
  renderLearned($('learnedPanel'), s);
  showSide(isOpen(s) ? sideTab : null);
  const hasScripture = isOpen(s) && Boolean(s.story.souls);
  $('scriptureBox').classList.toggle('hidden', !hasScripture);
  if (hasScripture) { showServants($('scripturePanel'), s); $('scriptureCount').textContent = `${s.story.souls.servants?.length || 0}종 / 7`; }
  $('mpName').textContent = w.mpLabel;
  $('mpVal').textContent = `${s.mp} / ${maxMp}`;
  $('mpBar').style.width = `${Math.round((s.mp / maxMp) * 100)}%`;
  $('xpName').textContent = isDrinking(s) ? '흡수한 혼' : '경험치 (XP)';
  $('statusOf').classList.toggle('hidden', !isDrinking(s));
  $('xpVal').textContent = `${xp} / ${xpNeed}`;
  $('xpBar').style.width = `${Math.min(100, Math.round((xp / xpNeed) * 100))}%`;

  // Omni 6 Stats
  $('originBadge').textContent = s.originName || '통합';
  const statGrid = $('omniStatGrid');
  const grown = growthRows(s);
  statGrid.innerHTML = STAT_DEFS.map(def => {
    const val = s.stats?.[def.key] ?? 10;
    const mod = formatMod(getStatMod(val));
    return `
      <div class="omni-stat-cell" title="${def.desc}">
        <span class="omni-stat-name">${def.name}</span>
        <span class="omni-stat-val">${val}</span><span class="omni-stat-mod">${mod}</span>${grown?.[def.key].words ? `<small class="omni-stat-from">${grown[def.key].words}</small>` : ''}${grown?.[def.key].part ? `<small class="omni-stat-from">다음까지 ${grown[def.key].part}/${grown[def.key].need}</small>` : ''}
      </div>
    `;
  }).join('');

  // NPCs (Location-aware)
  const localNpcs = getNpcsAtLocation(s.npcs || [], s.locationId);
  const aliveTotal = (s.npcs || []).filter(n => n.isAlive !== false).length;
  $('npcCountLabel').textContent = `현장 ${localNpcs.length}명 / 전체 ${aliveTotal}명`;
  const npcBox = $('npcList');
  npcBox.innerHTML = '';
  const displayNpcs = localNpcs.length > 0 || w.story ? localNpcs : (s.npcs || []).filter(n => n.isAlive !== false).slice(0, 2);
  for (const npc of displayNpcs) {
    const div = document.createElement('div');
    div.className = 'npc-item';
    div.innerHTML = `
      <div class="npc-head">
        <span class="npc-name">${escapeHtml(npc.name)}</span>
        <span class="npc-role">신뢰 ${npc.trust}%</span>
      </div>
      <div class="npc-role" style="margin-bottom:5px;">${escapeHtml(npc.faction || npc.role)}</div>
      <div class="bar-track"><div class="bar-fill npc" style="width:${npc.trust}%"></div></div>
    `;
    npcBox.appendChild(div);
  }

  // Quests & Factions
  const quests = s.quests || [];
  const doneCount = quests.filter(q => q.completed).length;
  $('questCountLabel').textContent = isOpen(s) ? '' : `${doneCount}/${quests.length}`;
  $('questList').innerHTML = quests.map(q => `
    <div class="quest-item ${q.completed ? 'done' : ''}">
      <div class="quest-head">
        <span>${q.completed ? '✅ ' : '◈ '}${escapeHtml(q.title)}</span>
        <span>${q.completed ? '완료' : `${q.progress}/${q.goal}`}</span>
      </div>
      <div class="quest-desc">${escapeHtml(q.desc)}</div>
    </div>
  `).join('');

  if (isOpen(s)) $('questList').innerHTML = openStatus(s).jobs.map(j => `<div class="quest-item"><div class="quest-head"><span>◈ ${escapeHtml(j.title)}</span><span>${j.done}/${j.of}</span></div><div class="quest-desc">${escapeHtml(j.step)} · ${escapeHtml(j.at)}</div></div>`).join('') || '<div class="quest-desc">맡은 부탁이 없습니다.</div>';
  $('factionList').innerHTML = (s.factions || []).map(f => `
    <span class="faction-chip">${escapeHtml(f.name)} ${f.rep >= 0 ? '+' : ''}${f.rep}</span>
  `).join('');

  // Inventory (Usable items are clickable)
  const inv = $('inventoryList');
  inv.innerHTML = '';
  if (!s.inventory || s.inventory.length === 0) {
    inv.innerHTML = '<span class="npc-role">소지품 없음</span>';
  } else {
    for (const item of s.inventory) {
      const effect = ITEM_EFFECTS[item];
      const chip = document.createElement(effect ? 'button' : 'span');
      chip.className = `item-chip ${effect ? 'usable' : ''}`;
      if (effect) {
        chip.type = 'button';
        chip.title = `클릭하여 사용 (${effect.desc})`;
        chip.textContent = `✨ ${item}`;
        chip.addEventListener('click', () => {
          if (currentState.isEnding) return;
          const res = useInventoryItem(currentState, item);
          if (!res.ok) {
            showToast(res.reason);
            return;
          }
          currentState = res.state;
          saveWorldState(currentState);
          renderGame();
          showToast(`${item} 사용 완료! (${effect.desc})`);
        });
      } else {
        chip.textContent = item;
      }
      inv.appendChild(chip);
    }
  }

  // Omen
  $('omenText').textContent = s.currentOmen;
  const hasStory = Boolean(w.story && s.story);
  $('omenLabel').textContent = hasStory ? '지금 할 일' : '원작 타임라인 경고';
  $('destinyPanelTitle').textContent = hasStory ? '아버지의 길' : '🌌 6축 운명 궤적 (28,800+ 결말)';
  // The generic epilogue invents its own ending, which would contradict the authored one
  $('previewGameEpilogueBtn').classList.toggle('hidden', hasStory);

  // 6-Axis Emergent Multi-Ending Destiny Box + Butterfly Chain + 10K Coupling (v3.6.0)
  const destBox = $('gameDestinyBox');
  if (destBox && hasStory) {
    destBox.innerHTML = renderStoryStatus(getStoryStatus(w, s));
  } else if (destBox) {
    const dest = evaluateGameDestiny(s, w, livingWorld10k);
    if (!s._lastDestiny) s._lastDestiny = dest;
    if (!Array.isArray(s._butterflyLog)) s._butterflyLog = [];
    const shift = diffButterflyShift(s._lastDestiny, dest, `${s.turn || 1}턴`);
    if (shift && s._butterflyLog[0] !== shift) {
      s._butterflyLog.unshift(shift);
      s._butterflyLog = s._butterflyLog.slice(0, 4);
    }
    s._lastDestiny = dest;
    const a = dest.axes;
    const bLogHtml = s._butterflyLog.length
      ? `<div style="margin-top:4px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.1); font-size:0.68rem; color:#c4b5fd;">${s._butterflyLog.map(x => `<div>${escapeHtml(x)}</div>`).join('')}</div>`
      : '';
    const pnrHtml = dest.pointOfNoReturn?.active
      ? `<div style="margin-top:4px; padding:3px 6px; border-radius:6px; background:rgba(244,63,94,0.16); color:#fda4af; font-size:0.69rem; font-weight:700;">${escapeHtml(dest.pointOfNoReturn.warning)}</div>`
      : '';
    const secretHtml = dest.secretEnding
      ? `<div style="margin-top:4px; padding:3px 6px; border-radius:6px; background:rgba(212,175,55,0.18); color:#fde68a; font-size:0.7rem; font-weight:700;">🔮 히든 결말 해금: ${escapeHtml(dest.secretEnding.code)} ${escapeHtml(dest.secretEnding.title)}</div>`
      : '';
    const topPct = dest.pointOfNoReturn?.pct || 30;
    const radarSvg = renderDestinyRadarSvg(dest.weights || {}, 166);
    const crucibleHtml = dest.pointOfNoReturn?.active
      ? `<div style="display:flex; gap:5px; margin-top:5px;">
          <button id="crucibleAcceptBtn" type="button" class="rewrite-btn active-ai" style="flex:1; padding:3px 6px; font-size:0.68rem;">🔥 운명 수용</button>
          <button id="crucibleDefyBtn" type="button" class="rewrite-btn" style="flex:1; padding:3px 6px; font-size:0.68rem; color:#fda4af; border-color:rgba(244,63,94,0.4);">⚡ 운명 역행(대가)</button>
        </div>`
      : '';
    destBox.innerHTML = `
      <div style="color:var(--gold-bright); font-weight:700;">${escapeHtml(dest.endingCode)} ${escapeHtml(dest.endingTitle)}</div>
      ${radarSvg}
      <div class="bar-track" style="height:5px; margin:2px 0 4px;"><div class="bar-fill" style="width:${topPct}%;"></div></div>
      <div>세계: <b>${escapeHtml(a.worldFate.label)}</b> (${topPct}%) · 업보: <b>${escapeHtml(a.karma.label)}</b></div>
      <div>주도: ${escapeHtml(a.dominantFaction)} · 비밀: ${escapeHtml(a.secretToll.label)}</div>
      <div style="opacity:0.85;">인물: ${escapeHtml(a.npcFateSummary)}${a.world10kPulse ? ` · ${escapeHtml(a.world10kPulse)}` : ''}</div>
      ${pnrHtml}${crucibleHtml}${secretHtml}${bLogHtml}
    `;
    if (dest.pointOfNoReturn?.active) {
      const choices = buildDestinyCrucibleChoices(dest);
      $('crucibleAcceptBtn')?.addEventListener('click', () => {
        if (isBusy) return;
        currentState.divergence = Math.min(100, (currentState.divergence || 0) + choices.accept.divergenceDelta);
        handleAction(choices.accept.actionPrompt, { stat: 'ARC', dc: 14, tag: 'destiny' });
      });
      $('crucibleDefyBtn')?.addEventListener('click', () => {
        if (isBusy) return;
        currentState.hp = Math.max(10, (currentState.hp || 100) + choices.defy.hpDelta);
        currentState.divergence = Math.max(0, (currentState.divergence || 0) + choices.defy.divergenceDelta);
        handleAction(choices.defy.actionPrompt, { stat: 'VIT', dc: 15, tag: 'destiny' });
      });
    }
  }

  // Story Feed
  const feed = $('storyFeed');
  const isSame = feed.dataset.at === `${s.turn}-${s.log.length}`;
  const wasAt = window.scrollY;
  const drawn = Number(feed.dataset.drawn) || 0;
  feed.dataset.at = `${s.turn}-${s.log.length}`;
  feed.dataset.drawn = s.log.length;
  // Only the last scenes stand on the page, so that the top of it is never far away
  const first = feed.dataset.all ? 0 : Math.max(0, s.log.findIndex(e => (e.turn || 0) > s.turn - SCENES_SHOWN));
  feed.innerHTML = first ? `<button type="button" class="pill-btn feed-earlier" data-earlier>앞 이야기 펼치기</button>` : '';
  for (const entry of s.log.slice(first)) {
    const wrap = document.createElement('div');
    wrap.className = 'entry';
    if (entry.type === 'narrator') {
      wrap.classList.add('entry-narrator');
      wrap.innerHTML = `<span class="entry-turn-tag">SCENE ${entry.turn || 1}</span><div>${withRooms(escapeHtml(entry.text))}</div>`;
    } else if (entry.type === 'picture') {
      wrap.classList.add('entry-picture');
      wrap.classList.toggle('is-wide', Boolean(entry.isWide));
      wrap.innerHTML = `<img src="${escapeHtml(entry.src)}" alt="" width="${entry.isWide ? 900 : 640}" height="${entry.isWide ? 675 : 640}"><span><b>${escapeHtml(entry.name)}</b><small>${escapeHtml(entry.words)}</small></span>`;
    } else if (entry.type === 'player') {
      wrap.classList.add('entry-player');
      wrap.textContent = entry.text;
    } else if (entry.type === 'dice') {
      const r = entry.roll;
      wrap.classList.add('entry-dice', r.outcome);
      wrap.innerHTML = `
        <div class="dice-left">
          <div class="dice-die">${r.d20}</div>
          <div class="dice-detail">
            <strong>🎲 ${r.contest ? `대결 판정 · ${escapeHtml(r.contest.name)}` : `${escapeHtml(r.statName)}(${r.statKey}) D20 판정`}</strong>
            <span>주사위 ${r.d20} ${formatMod(r.mod)} = <b>${r.total}</b> (${r.contest ? `${escapeHtml(r.contest.name)} ${r.dc}` : `목표 DC ${r.dc}`})</span>
            ${r.charge ? `<span class="dice-contest">${r.charge.sure ? `필살기 ‘${ULTIMATES[r.charge.path].name}’` : r.contest ? '' : `세 문양 +${r.charge.by}`}</span>` : ''}
            ${r.contest ? `<span class="dice-contest">${escapeHtml(contestSummary(r))}</span>` : ''}
            ${r.fortune ? `<span class="dice-contest">세 문양 · ${FORTUNE_TEXT[r.outcome.includes('success') ? 'win' : 'lose'][r.fortune.kind]}</span>` : ''}
            ${duelLines(r).map(line => `<span class="dice-contest">${escapeHtml(line)}</span>`).join('')}
          </div>
        </div>
        <span class="dice-outcome">${escapeHtml(r.outcomeLabel)}</span>
      `;
    } else if (entry.type === 'system') {
      wrap.classList.add('entry-system');
      wrap.innerHTML = entry.deltas
        .map(d => `<span class="delta-badge delta-${d.kind}">${escapeHtml(d.label)}</span>`)
        .join('');
    }
    feed.appendChild(wrap);
  }
  const told = lastTold?.ids.length && lastTold.turn === s.turn && !s.isEnding && [...feed.querySelectorAll('.entry-narrator')].find((_, i) => s.log.slice(first).filter(e => e.type === 'narrator')[i].turn === s.turn);
  if (told) told.insertAdjacentHTML('beforeend', `<div class="told-ask">${lastTold.said ? `<span role="status">${lastTold.said === 'up' ? '비슷한 짜임을 더 자주 쓰겠습니다.' : '이런 짜임은 덜 쓰겠습니다.'}</span>` : '<button type="button" class="pill-btn" data-told="up">재밌었다</button><button type="button" class="pill-btn" data-told="down">지루했다</button>'}</div>`);
  // What is new is read from its first line, and nothing moves while the same page is drawn again
  const newest = (drawn && drawn < s.log.length && feed.querySelectorAll('.entry')[drawn - first]) || [...feed.querySelectorAll('.entry-player')].at(-1) || feed;
  if (feed.offsetParent) { if (isSame) window.scrollTo({ top: wasAt, behavior: 'instant' }); else readFrom(newest); }

  // Action Deck vs Ending Card
  if (s.isEnding) {
    $('actionDeck').classList.add('hidden');
    $('endingCard').classList.remove('hidden');
    $('endingTitle').textContent = s.endingTitle;
    $('endingSummary').textContent = hasStory
      ? `세계 안정 ${s.story.stability} · 딸과의 유대 ${s.story.bond} · 총 ${s.turn - 1}턴 만에 아버지의 이야기를 마쳤습니다.`
      : `최종 원작 이탈률 ${s.divergence}% · 총 ${s.turn}턴 만에 당신만의 결말을 완성했습니다.`;
    const epilogue = hasStory ? getStoryEpilogue(w, s) : null;
    $('endingRecord').innerHTML = epilogue ? renderEndingRecord(epilogue) : '';
    const lived = isOpen(s) ? livedOf(s) : [];
    if (lived.length) $('endingRecord').insertAdjacentHTML('beforeend', `<div class="omen-box ending-keep"><p><b>이 일을 인물에게 남길까요?</b> ${escapeHtml(lived.map(l => l.name).join(', '))}</p><button type="button" class="btn btn-secondary" data-keep-lived>겪은 일 살펴보기</button></div>`);
    $('endingCollectionBtn').classList.toggle('hidden', !epilogue || w.isPreview);
    if (epilogue && !w.isPreview) collectEpilogue(w.id, epilogue);
  } else {
    $('endingCard').classList.add('hidden');
    $('actionDeck').classList.remove('hidden');

    renderFatePanel(w, s);

if (!isOpen(s)) showServants($('servantPanel'), s);
    else $('servantPanel').classList.add('hidden'); // There they stand in a box of their own
    collectArts(s);
    renderHeartPanel($('heartArtPanel'), s, { busy: isBusy || inEncounter(s), odds: train => oddsLabel(w, s, train.text, train), onTrain: train => handleAction(train.text, train), onChange: id => { keepState(changeArt(currentState, id)); renderGame(); }, onCarve: showCarving, onTurn: id => { keepState(turnPower(currentState, id)); renderGame(); }, onBeyond: isOn => { keepState(setBeyond(currentState, isOn)); renderGame(); } });
    renderMagicPanel($('magicPanel'), s, isOpen(s) ? getLocationById(getWorldLocations(w), s.locationId) : null, { busy: isBusy || inEncounter(s), odds: act => oddsLabel(w, s, act.text, act), onAct: act => handleAction(act.text, act) });
    const skillBar = $('skillBar');
    skillBar.innerHTML = '';
    const forms = formsOf(s);
    const inTomb = isInTomb(s); // What is not there yet is not shown yet
    if (isOpen(s) && s.skills?.length && !inTomb) skillBar.appendChild(loadPicker());
    else loadPick = 'once';
    const shape = foeShape(s);
    if (shape && !inTomb) {
      const line = document.createElement('p');
      line.className = 'skill-note foe-shape';
      line.innerHTML = `<b>${shape.name}</b> ${shape.sign}. ${[shape.good && `${shape.good.order} 잘 통함`, shape.bad && `${shape.bad.order} 안 통함`].filter(Boolean).join(' · ')}`;
      skillBar.appendChild(line);
    }
    // The ability from the bottle is used in one of its forms, every other one as it is
    for (const { sk, form } of (s.skills || []).flatMap(sk => (sk.gift && forms.open.length ? forms.open.map(form => ({ sk, form })) : [{ sk, form: null }]))) {
      const extra = form?.index ? form : null;
      const bonus = getSkillBonus(sk);
      const { cost, by: poured, isHollow, canUse } = payOf(s, sk, form, loadPick);
      const mastery = isOpen(s) ? masteryOf(sk, form?.index) : null;
      const fit = fitOf(s, sk, form?.index);
      const match = matchNow(s, form);
      const shown = bonus + (match?.by || 0) + (sk.soul ? strengthOf(s, sk, form?.index) : 0) + (form?.by || 0) - (form?.isShallow ? 2 : 0) + (isOpen(s) ? poured + mastery.by : 0);
      const strain = usesInner(sk) ? strainOf(s, cost) : null;
      const canAfford = canUse && (isOpen(s) || !isHollow); // A fixed story knows no hollow forms
      const payWith = s.powers ? `${powerName(sk)} ` : '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-btn';
      btn.disabled = isBusy || !canAfford;
      btn.title = `${extra ? `${form.order}: ${form.about}. ` : ''}${sk.desc} (${sk.stat} 보정 +${shown})${sk.soul ? ` 대가: ${sk.priceText}. ${sk.whenText} +${2 + (sk.momentMore || 0)}.` : ''}`;
      const action = `${extra ? `[${form.order} 발동: ${form.title}] ${form.text}` : `[스킬 발동: ${sk.name}] ${sk.desc}`}${{ twice: ' 힘을 두 배로 싣는다.', all: ' 남은 힘을 모두 싣는다.' }[loadPick] || ''}`;
      const meta = { stat: sk.stat, dc: sk.dc, tag: sk.tag || 'fight', skillId: sk.id, path: sk.path, skillBonus: bonus, mpCost: cost, ...(extra ? { form: form.index } : {}), ...(loadPick === 'once' ? {} : { load: loadPick }) };
      const creature = creatureStatus(s, sk);
      const odds = s.story ? ` · ${oddsLabel(w, s, action, meta).split(' · ').at(-1)}` : '';
      btn.innerHTML = `${extra ? `<small>${form.order}</small> ${escapeHtml(form.title)}` : `⚡ ${escapeHtml(sk.name)} Lv.${creature?.level || sk.level}`} <span class="skill-cost">${extra ? `${form.name}${form.isShallow ? ' · 심법이 얕음' : ''} · ` : ''}${isOpen(s) && isHollow && canAfford ? '빈 초식 · ' : ''}${mastery?.level ? `${mastery.name} · ` : ''}${fit && fit.id !== 'plain' ? `궁합 ${fit.name} · ` : ''}${match ? `${match.id === 'good' ? '잘 통함' : '안 통함'} · ` : ''}${sk.stat}${shown < 0 ? '' : '+'}${shown} · ${payWith}-${isHollow && canAfford && s.powers ? amountOf(s, powerOf(sk)).now : cost}${canAfford ? '' : creature?.wait ? ` · 쓰러짐, 게임 ${Math.ceil(creature.wait)}시간 뒤` : ' 모자람'}${odds}${strain ? ` · 무리 ${Math.round(strain.chance * 100)}%` : ''}${usesInner(sk) && vesselOf(s)?.risk ? ` · 역류 ${Math.round(vesselOf(s).risk * 100)}%` : ''}</span>`;
      if (fit) btn.title += ` ${fitLabel(fit)}. ${fit.why}.`;
      if (match) { btn.classList.add(`match-${match.id}`); btn.title += ` ${match.words}. 드는 힘 ${match.cost > 0 ? '+' : ''}${match.cost}%.`; }
      if (mastery) btn.title += ` 숙련: ${mastery.name}${mastery.next ? `, ${mastery.next.from - mastery.uses}번 더 쓰면 ${mastery.next.name}` : ''}.`;
      const eat = isOpen(s) && usesInner(sk) ? eatOf(sk.rank, mainArt(s)) : 0;
      if (eat) btn.title += ` 지금 심법으로는 담지 못하는 힘이라 귀력이 ${eat * EAT.ghost} 더 줄고, 귀력이 없으면 잠식이 ${eat} 쌓입니다.`;
      if (strain) btn.title += ` 공력을 바닥까지 써서 ${Math.round(strain.chance * 100)}% 확률로 몸이 상합니다.`;
      btn.addEventListener('click', () => handleAction(action, meta));
      skillBar.appendChild(btn);
    }
    if (forms.open.length && !inTomb) {
      const note = document.createElement('p');
      note.className = 'skill-note';
      note.textContent = formNote(s);
      skillBar.appendChild(note);
    }
    for (const id of ['heartArtPanel', 'magicPanel', 'learnedPanel']) if (inTomb) $(id).classList.add('hidden');
    if (s.story && !inTomb) {
      const book = document.createElement('button');
      book.type = 'button';
      book.className = 'pill-btn';
      book.dataset.soulBook = '';
      book.textContent = '이능력 도감';
      book.addEventListener('click', openSoulBook);
      skillBar.appendChild(book);
      const hearts = book.cloneNode();
      delete hearts.dataset.soulBook;
      hearts.dataset.heartBook = '';
      hearts.textContent = '심법 도감';
      hearts.addEventListener('click', showHeartBook);
      skillBar.appendChild(hearts);
    }

    const choicesBox = $('choicesList');
    choicesBox.innerHTML = '';
    const { pending } = s.story || {};
    const hinted = hintNow(s, Boolean(pending && openPrices(w, s, pending.meta, pending.roll).length));
    const tip = hinted ? Object.assign(document.createElement('p'), { className: 'skill-note first-hint', textContent: hinted }) : null;
    if (tip) choicesBox.appendChild(tip);
    const rival = ['rival', 'rivalEnd'].includes(s.story?.open?.event?.type) && s.story.open.event.id;
    if (rival) choicesBox.appendChild(Object.assign(new Image(640, 640), { className: 'beast-scene is-demon', src: demonArt(rival).now, alt: DEMONS[rival].name }));
    if (s.story?.open?.event?.type === 'argash') choicesBox.appendChild(Object.assign(new Image(960, 540), { className: 'beast-scene', src: pictureOf('argash'), alt: '여섯 눈의 사냥개 아르가쉬' }));
    const encounter = inEncounter(s);
    skillBar.classList.toggle('hidden', encounter);
    $('freeForm').classList.toggle('hidden', encounter);
    if (encounter) {
      renderEncounter(w, s, choicesBox);
      if (tip) choicesBox.prepend(tip);
      return;
    }
    s.choices.forEach((choice, idx) => {
      // Worked out now, because wounds and trust change the odds
      const hint = s.story && choice.stat ? [choiceOdds(w, s, choice), choice.note || choice.hint?.split(' · ').slice(1).join(' · ')].filter(Boolean).join(' · ') : choice.hint || choice.note;
      const btn = document.createElement('button');
      btn.className = `choice-btn${hint?.length > 42 ? ' has-long-hint' : ''}`; // A long price stands under the choice, not beside it
      btn.disabled = isBusy;
      btn.innerHTML = `
        <span>${idx + 1}. ${escapeHtml(choice.text)}</span>
        ${hint ? `<span class="choice-hint">${escapeHtml(hint)}</span>` : ''}
      `;
      btn.addEventListener('click', () => handleAction(choice.text, choice));
      choicesBox.appendChild(btn);
    });
    if (inTomb && knowsTomb()) {
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'pill-btn';
      skip.dataset.skipTomb = '';
      skip.disabled = isBusy;
      skip.textContent = '아는 길이다. 바로 땅 위로 나간다';
      skip.addEventListener('click', () => { keepState(skipTomb(currentState)); renderGame(); });
      choicesBox.appendChild(skip);
    }

    $('freeInput').disabled = isBusy;
    $('freeSubmitBtn').disabled = isBusy;
    $('freeSubmitBtn').textContent = isBusy ? '🎲 판정 중...' : '🎲 난입 실행';
  }
}

// ----- The open world: where one is, where one can go, and what is known -----

function renderEarth(s, roams) {
  document.querySelector('.divergence-box').classList.toggle('hidden', isOpen(s));
  $('earthNotesPanel').classList.toggle('hidden', !isOpen(s));
  $('earthBar').classList.add('hidden');
  $('newsTicker').classList.add('hidden');
  $('freeInput').placeholder = isOpen(s) ? '무엇이든 적어 보세요 (예: 역 앞 빵집으로 간다 / 비행기를 타고 카이로로 간다)' : '직접 대사나 행동을 입력해 원작에 난입하세요... (예: 손을 잡고 비밀 통로로 뛴다)';
  if (!isOpen(s)) return;
  if (!s.isEnding && !s.story.open.finale) showTicker();
  const hasVault = vaultFilled;
  showNotes($('earthNotes'), notesHtml(s, escapeHtml, hasVault));
  const { city, country, place, situation } = openStatus(s);
  $('currentLocationBox').innerHTML = `${escapeHtml(country)} ${escapeHtml(city.name)} · ${escapeHtml(place)} <small>${escapeHtml(situation.name)}</small>`;
  if (roams && !s.isEnding) renderEarthBar($('earthBar'), s, { escapeHtml, onMap: showEarthMap, onNews: () => newsWindow('tale'), onHouses: showHouses, onStall: !isBusy && !inEncounter(s) && stallHere(s) ? showStall : null, onNotes: () => showEarthModal('수첩', body => { showNotes(body, notesHtml(currentState, escapeHtml, hasVault)); }) });
  if (isInTomb(s)) $('earthBar').querySelectorAll('[data-earth]:not([data-earth="notes"])').forEach(b => b.classList.add('hidden')); // The world comes after the first daylight
}

/** The hero's picture on top of the status. It is only drawn anew when it changes, so that it does not flicker every turn. */
function renderHero(state) {
  const box = $('heroPortrait');
  const hero = portraitOf(state);
  box.classList.toggle('hidden', !hero);
  if (!hero) { box.dataset.id = ''; return; }
  if (box.dataset.id !== hero.id) {
    box.dataset.id = hero.id;
    box.innerHTML = `<img src="${hero.src}" alt="${escapeHtml(hero.alt)}" width="1000" height="750"><span><b>윤대성</b><small></small></span>`;
  }
  box.querySelector('small').textContent = [hero.called && `‘${hero.called}’`, hero.now].filter(Boolean).join(' · ');
}
const showHero = () => {
  const hero = portraitOf(currentState);
  if (hero) showEarthModal('윤대성', body => { body.innerHTML = `<img class="hero-large" src="${hero.src}" alt="${escapeHtml(hero.alt)}" width="1000" height="750">`; });
};
// ----- The clock of the world -----
// The world goes on whether anybody plays or not, a day of it in six hours. Nothing runs while the page is closed: what went by is made up for on coming back.
const AWAY_HOURS = 24; // Hours of the game, six of the real world. From here on the largest things are told first
const CATCH_UP = 24 * 40; // Hours made up for in one go, so that the page stays alive
const clockLabel = s => { const minute = worldMinute(s); return `${s.worldTime.day}일째 · ${String(hourOf(s.story.open.hours)).padStart(2, '0')}:${minute === null ? '··' : String(minute).padStart(2, '0')}`; };
const worldMinute = s => (serverNow() === null || !isTied(s.story.open) ? null : minuteAt(s.story.open, serverNow()));
/** The hour of the game with the minutes as a part. */
const worldNow = s => s.story.open.hours + (worldMinute(s) === null ? 0.99 : worldMinute(s) / 60);
/** A star on a name or a city, or off again. It belongs to the game and is saved with it. */
function starName(x) {
  if (isBusy) { showToast('이야기가 쓰이는 동안에는 잠시 기다려 주세요.'); return; }
  const next = structuredClone(currentState);
  const how = toggleFollow(next.story.open, x, next.worldTime.day);
  if (how === 'full') { showToast(`한 번에 ${FOLLOW.MOST}명까지 따라갈 수 있습니다. 먼저 하나를 빼 주세요.`); return; }
  currentState = next;
  saveWorldState(next);
  showToast(how === 'on' ? `★ ${x.name}의 이야기를 따라갑니다.` : `${x.name}의 이야기를 더 따라가지 않습니다.`);
}
const newsWindow = (tab, digest = null, city = null) => showEarthModal('속보', body => openNews(body, { stateOf: () => currentState, nowOf: () => worldNow(currentState), escapeHtml, tab, digest, city, onStar: starName,
  canGo: () => !isBusy && !inEncounter(currentState), onGo: choice => { $('earthModal').classList.add('hidden'); document.querySelector('[data-gtab="story"]')?.click(); handleAction(choice.text, choice); } }));
const showTicker = () => renderTicker($('newsTicker'), currentState, { nowOf: () => worldNow(currentState), escapeHtml, onOpen: () => newsWindow('tale') });

// Something large breaks in on whatever is on the screen, but never into a throw of the dice or a scene that is being written
let heardUntil = { game: '', at: 0 };
function breakIn() {
  const s = currentState;
  if (document.hidden || !s || s.isEnding || !isOpen(s) || !s.story.open.war || s.story.open.finale || s.story.open.piece !== null || $('gameView').classList.contains('hidden')) return;
  const now = worldNow(s);
  const game = `${s.worldId}|${s.story.open.seed}`;
  if (heardUntil.game !== game || now < heardUntil.at || now - heardUntil.at > 4) { heardUntil = { game, at: now }; return; }
  if (isBusy || inEncounter(s) || !canAlert()) return;
  const x = alertOf(s.story.open, heardUntil.at, now);
  heardUntil.at = now;
  if (x) showAlert(x, { escapeHtml, onOpen: line => newsWindow(line.star && !line.c ? 'star' : 'live', null, line.c || null) });
}
setInterval(breakIn, 4000);

let isPassing = false;
/** Brings the world up to the present hour. */
async function passWorldTime() {
  const canPass = () => currentState && !currentState.isEnding && isOpen(currentState) && !currentState.story.open.finale && !$('gameView').classList.contains('hidden');
  if (isPassing || isBusy || !canPass()) return;
  isPassing = true;
  let holds = false;
  try {
    if (clockAge() > 30 * 60000) await syncClock();
    const now = serverNow();
    if (now === null || isBusy || !canPass()) return;
    let state = currentState;
    if (!isTied(state.story.open)) { state = structuredClone(state); startReal(state.story.open, now); }
    const to = hoursAt(state.story.open, now);
    const from = state.story.open.hours;
    if (state === currentState && to <= from) { $('worldTimeLabel').textContent = clockLabel(state); return; }
    const since = lastActed(state.story.open);
    const texts = [];
    holds = isBusy = true;
    if (state === currentState) state = structuredClone(state);
    if (to - from > CATCH_UP) { showToast('그동안 흐른 시간을 따라잡는 중입니다.'); await new Promise(done => setTimeout(done, 60)); }
    while (state.story.open.hours < to) {
      const next = Math.min(to, state.story.open.hours + CATCH_UP);
      const { texts: heard } = passHours(state, hoursAt(state.story.open, now) === to ? next : hoursAt(state.story.open, now));
      texts.push(...heard);
      if (state.story.open.piece !== null) break;
      if (next < to) await new Promise(done => setTimeout(done, 0));
    }
    const digest = to - from >= AWAY_HOURS ? digestOf(state, Math.max(since, from), worldNow(state)) : null;
    const own = digest ? texts.filter(t => /^── .*(문자|전갈|함락|해방|공습경보|봉기) ──|^당신이/.test(t)).slice(-3) : texts.slice(-3);
    for (const text of [digest?.text, ...own].filter(Boolean)) state.log.push({ type: 'narrator', turn: state.turn, text });
    if (state.log.length > 160) state.log = state.log.slice(-160);
    currentState = state;
    saveWorldState(state); // The turn is the same one, so the cloud keeps what it has until the next
    holds = isBusy = false;
    const wasAt = window.scrollY;
    renderGame();
    if (!digest && !own.length) window.scrollTo({ top: wasAt, behavior: 'instant' }); // Nobody is torn from what they are reading
    if (digest) newsWindow('wire', digest);
  } catch (err) {
    console.error('world clock', err);
  } finally {
    isPassing = false;
    if (holds) isBusy = false;
  }
}
setInterval(() => { if (!document.hidden) passWorldTime(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncClock().then(passWorldTime); });

function showEarthModal(title, fill) {
  $('earthTitle').textContent = title;
  fill($('earthBody'));
  $('earthModal').classList.remove('hidden');
  for (let e = $('earthBody'); e && e !== document.body; e = e.parentElement) e.scrollTop = 0; // Not where the last window was left
}
const showHouses = () => showEarthModal('재벌 판도', body => openChaebol(body, currentState, { escapeHtml, day: openStatus(currentState).hour.day,
  here: housesHere(currentState), choice: (how, id) => houseChoice(currentState, how, id), canAct: !isBusy && !inEncounter(currentState) && openStatus(currentState).canLeave, odds: act => oddsLabel(currentWorld, currentState, act.text, act).split(' · ').at(-1),
  onAct: act => { $('earthModal').classList.add('hidden'); document.querySelector('[data-gtab="story"]')?.click(); handleAction(act.text, act); }
}));
const showEarthMap = view => showEarthModal('세계 지도', body => openEarthMap(body, currentState, { escapeHtml, view, stateOf: () => currentState, nowOf: () => worldNow(currentState), canGo: !isBusy && !inEncounter(currentState), onGo: choice => { $('earthModal').classList.add('hidden'); handleAction(choice.text, choice); } }));

const showCarving = () => showEarthModal('남에게 새겨 주기', body => openCarving(body, currentState, {
  odds: act => oddsLabel(currentWorld, currentState, act.text, act).split(' · ').at(-1),
  onCarve: act => { $('earthModal').classList.add('hidden'); document.querySelector('[data-gtab="story"]')?.click(); handleAction(act.text, act); }
}));
const showStall = () => showEarthModal('붉은 시장의 뒷방', body => openStall(body, stallHere(currentState), { fitWith: art => giftFit(currentState, art),
  gold: currentState.gold, choice: (how, id, give) => dealAt(currentState, how, id, give), odds: act => oddsLabel(currentWorld, currentState, act.text, act).split(' · ').at(-1),
  onDeal: act => { $('earthModal').classList.add('hidden'); handleAction(act.text, act); }
}));

function smallButton(box, label, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'travel-btn';
  btn.disabled = isBusy || inEncounter(currentState);
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  box.appendChild(btn);
}

function renderSpots(box, s) {
  const { spots, canLeave } = openStatus(s);
  if (!canLeave || s.isEnding) return;
  for (const spot of spots) smallButton(box, `→ ${spot.name}`, () => { const go = goChoice(currentState, spot.id); handleAction(go.text, go); });
  smallButton(box, '🌏 다른 도시로', () => showEarthMap('world'));
}

function renderShelter(box, s) {
  const { canRest, canBase } = openStatus(s);
  if (!canRest || s.isEnding) return;
  const act = (text, type) => () => handleAction(text, plainChoice(text, type));
  smallButton(box, '⛺ 눈을 붙인다 (8시간)', act('문을 잠그고 눈을 붙인다.', 'rest'));
  if (canBase) smallButton(box, '🏠 본거지로 삼기 (100만 원)', act('이곳을 본거지로 삼는다.', 'base'));
}

let reelsSpinning = false;

function renderFatePanel(w, s) {
  const panel = $('fatePanel');
  if (!panel) return; // An older page can meet newer code for a moment after a release
  const actIndex = s.story ? getScene(w, s.story).actIndex : 0;
  const status = reelStatus(s, actIndex);
  panel.classList.toggle('hidden', !status?.open || nearSoul(s));
  if (!status?.open || reelsSpinning) return;
  const odds = reelOdds(s.story.paths);
  const percent = value => `${(value * 100).toFixed(1)}%`;
  const { charge } = status;
  const shown = charge?.symbols || ['angel', 'human', 'demon'];
  const result = !charge ? '' : charge.sure
    ? `<strong>필살기 ‘${ULTIMATES[charge.path].name}’</strong> ${ULTIMATES[charge.path].desc} 다음 행동은 반드시 성공합니다.`
    : `<strong>다음 행동 +${charge.by}</strong> 어떤 선택에 쓸지 고르세요.`;
  panel.innerHTML = `
    <div class="fate-head"><strong>운명의 세 문양</strong><span>절박함 ${status.resolve} / ${RESOLVE_FULL}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${status.resolve}%"></div></div>
    <div class="fate-row">
      <div class="fate-reels ${charge ? 'landed' : ''} ${charge?.sure ? 'sure' : ''}">${shown.map(p => `<span class="fate-reel">${reelIcon(p)}</span>`).join('')}</div>
      <button id="fateLever" type="button" class="btn btn-primary" ${status.ready && !isBusy ? '' : 'disabled'}>레버 당기기</button>
    </div>
    <p class="fate-note" aria-live="polite">${result || status.reason || '막마다 한 번 당길 수 있습니다. 결과는 다음 행동에 쓰입니다.'}</p>
    <details class="fate-odds"><summary>확률과 효과</summary>
      <ul>
        <li>세 개 일치 ${percent(odds.triple)}: 그 길의 필살기. 반드시 성공하고 대가를 치릅니다.</li>
        <li>두 개 일치 ${percent(odds.pair)}: 다음 행동 +${PULL_BONUS.pair}</li>
        <li>모두 다름 ${percent(odds.mixed)}: 다음 행동 +${PULL_BONUS.mixed}</li>
      </ul>
      ${odds.favourite ? `<p>가장 많이 걸은 ${STORY_PATHS[odds.favourite].label}의 문양이 두 배로 잘 나옵니다.</p>` : '<p>지금은 네 문양이 똑같이 나옵니다. 한 길을 더 걸으면 그 문양이 두 배로 잘 나옵니다.</p>'}
    </details>`;
  $('fateLever').addEventListener('click', pullLever);
}

/** The result is decided and saved first; the turning symbols only show it. */
async function pullLever() {
  if (isBusy || reelsSpinning) return;
  const next = pullReels(currentState, getScene(currentWorld, currentState.story).actIndex);
  if (next === currentState) return;
  currentState = next;
  saveWorldState(currentState);
  cloudSync.request();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reelsSpinning = true;
    isBusy = true;
    renderGame();
    $('fateLever').disabled = true;
    await turnReels($('fatePanel'), next.story.charge.symbols);
    reelsSpinning = false;
    isBusy = false;
  }
  renderGame();
}

// ----- A duel in progress, or a price to decide on. Both are saved, so reloading the page cannot undo a roll -----
const nearSoul = state => Boolean(soulStatus(state) || bindingStatus(state));
const inEncounter = state => Boolean(state?.story?.duel || state?.story?.pending || (state && !state.isEnding && nearSoul(state)));

// The long column of the open world, one part at a time. Which one is remembered on this device
const SIDE_KEY = 'nanip_side_tab';
let sideTab = 'me';
try { sideTab = localStorage.getItem(SIDE_KEY) || 'me'; } catch {}
function showSide(tab) {
  $('sideTabs').classList.toggle('hidden', !tab);
  const sidebar = $('sideTabs').parentElement;
  if (tab) sidebar.dataset.tab = tab; else delete sidebar.dataset.tab;
  for (const btn of $('sideTabs').children) btn.setAttribute('aria-pressed', String(btn.dataset.sideTab === tab));
}
$('sideTabs').addEventListener('click', e => {
  const tab = e.target.dataset.sideTab;
  if (!tab) return;
  sideTab = tab;
  try { localStorage.setItem(SIDE_KEY, tab); } catch {}
  showSide(tab);
  $('sideTabs').parentElement.scrollTop = 0;
});

function showServants(panel, state) {
  const put = next => { if (next !== currentState) { keepState(next); renderGame(); } };
  renderServants(panel, state, {
    busy: isBusy || inEncounter(state), canPart: !isBusy && canLetGo(state), escapeHtml,
    onToggle: (id, awake) => put(setAwake(currentState, id, awake)),
    onRestAll: () => put(awakeServants(currentState).reduce((s, { id }) => setAwake(s, id, false), currentState)),
    onPart: id => {
      if (isBusy || !canLetGo(currentState)) return;
      const { name } = currentState.story.souls.servants.find(s => s.id === id);
      if (!window.confirm(`${name}. 묶은 것을 풀어 하늘로 돌려보냅니다.\n되돌릴 수 없고, 다시는 만날 수 없습니다.\n\n함께 사라지는 것\n${lossesOf(currentState, id).map(l => `· ${l}`).join('\n')}`)) return;
      put(letGo(currentState, id));
      showToast(`${name} · 하늘로 돌아갔습니다.`);
    }
  });
}

function keepState(state) {
  currentState = state;
  saveWorldState(state);
  cloudSync.request();
}

function choiceOdds(w, s, choice) {
  if (!duelHabit(w, s, choice)) return oddsLabel(w, s, choice.text, choice);
  return `${w.npcs.find(n => n.id === weighAction(w, s, choice.text, choice).contest.npcId).name} · 세 합 대결 · 성공 약 ${Math.round(duelChance(w, s, choice.text, choice) * 100)}%`;
}

/** How much power the next ability is used with. It goes back to the ordinary price after every turn. */
let loadPick = 'once';
let loadTurn = 0;
function loadPicker() {
  const box = document.createElement('div');
  box.className = 'load-picker';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '힘 싣기');
  if (loadTurn !== currentState.turn) { loadPick = 'once'; loadTurn = currentState.turn; }
  box.innerHTML = `<b>힘 싣기</b>${LOAD_IDS.map(id => `<button type="button" data-load="${id}" aria-pressed="${id === loadPick}" ${isBusy ? 'disabled' : ''}>${LOADS[id].name}</button>`).join('')}<small>${LOADS[loadPick].about}</small>`;
  box.addEventListener('click', event => {
    const id = event.target.closest('[data-load]')?.dataset.load;
    if (!id || isBusy) return;
    loadPick = id;
    renderGame();
    document.querySelector(`[data-load="${id}"]`)?.focus();
  });
  return box;
}

/** Which form is unfolded in the next exchange. Nothing is spent until a stance is taken, so all of them can be tried on. */
function holdPicker(s) {
  const box = document.createElement('div');
  box.className = 'load-picker hold-picker';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '초식 펼치기');
  const now = heldNow(s);
  const shape = foeShape(s);
  const all = formsOf(s).open.map(f => holdOf(s, f.index));
  const { power, skill } = all[0];
  const detail = now
    ? `<b>${escapeHtml(now.form.title)}</b> ${now.form.index ? `${now.form.about.replace('실패해도', '마지막 합에서 져도')}. ` : ''}보정 +${now.by} · 합마다 ${power} -${now.cost} · ${now.left}합 버틴다${now.match ? ` · ${now.match.id === 'good' ? '잘 통함' : '안 통함'}` : ''}`
    : all.some(h => h.canUse) ? `맨몸으로 싸운다. 초식을 고르면 합마다 ${power}을 쓰고 더 강해진다.` : `${power}이 모자라 초식을 펼칠 수 없다.`;
  box.innerHTML = `<b>초식 펼치기</b>${shape ? `<small class="hold-line"><b>${shape.name}</b> ${shape.sign}.</small>` : ''}
    <button type="button" data-hold="" aria-pressed="${!now}" ${isBusy ? 'disabled' : ''}>맨몸</button>${all.map(h => `<button type="button" data-hold="${h.form.index}" class="${h.match ? `match-${h.match.id}` : ''}" aria-pressed="${now?.form.index === h.form.index}" ${isBusy || !h.canUse ? 'disabled' : ''} title="${escapeHtml(h.form.title)}">${all.length > 1 ? h.form.order : escapeHtml(skill.name)}${h.match ? ` ${h.match.id === 'good' ? '잘 통함' : '안 통함'}` : ''}</button>`).join('')}
    <small class="hold-line">${detail}</small>`;
  box.addEventListener('click', event => {
    const btn = event.target.closest('[data-hold]');
    if (!btn || btn.disabled || isBusy) return;
    const { hold } = btn.dataset;
    keepState(setHold(currentState, hold === '' ? null : Number(hold)));
    renderGame();
    document.querySelector(`[data-hold="${hold}"]`)?.focus();
  });
  return box;
}

function renderEncounter(w, s, box) {
  const card = document.createElement('div');
  card.className = 'encounter';
  const button = (label, hint, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.disabled = isBusy;
    btn.innerHTML = `<span>${escapeHtml(label)}</span>${hint ? `<span class="choice-hint">${escapeHtml(hint)}</span>` : ''}`;
    btn.addEventListener('click', onClick);
    box.appendChild(btn);
  };
  const { duel, pending } = s.story;
  const now = bindingStatus(s);
  if (!duel && !pending && now) {
    if (now.bottle) renderGift(box, now, { busy: isBusy, escapeHtml, onDrink: how => { keepState(drink(currentState, how)); renderGame(); }, onTake: () => { acceptGift(); renderGame(); } });
    else renderBinding(box, s, { busy: isBusy, escapeHtml, onAct: dealWithSoul });
    return;
  }
  if (!duel && !pending) {
    renderSoulMeeting(box, soulStatus(s), { busy: isBusy, escapeHtml, onDraw: rollForSoul, onAnswer: settleSoul });
    return;
  }
  box.appendChild(card);
  if (pending) {
    const { actionText, meta, roll, isOffered = false } = pending;
    const finish = result => finishTurn(actionText, meta, result, { shown: true, isOffered });
    const prices = openPrices(w, s, meta, roll);
    if (!prices.length || isBusy) {
      card.innerHTML = `<strong>${escapeHtml(roll.outcomeLabel)}</strong><p>${isBusy ? '이야기를 쓰는 중입니다.' : '판정이 끝났습니다. 이야기를 이어 가세요.'}</p>`;
      if (!isBusy) button('이야기 이어 가기', '', () => finish(roll));
      return;
    }
    card.innerHTML = `<strong>아깝게 졌습니다</strong><p>${roll.duel ? '세 번째 합에서 밀렸습니다.' : `${roll.dc - roll.total}만 더 나왔으면 성공이었습니다.`} 무언가를 내주면 해낼 수 있습니다. 무엇까지 내줄 건가요?</p>`;
    for (const kind of prices) button(PRICES[kind].label, '대가를 치르고 성공', () => finish(payFor(roll, kind)));
    button('물러선다', '실패를 받아들인다', () => finish(roll));
    return;
  }
  const lean = foeLean(duel);
  const won = duel.rounds.filter(r => r.won).length;
  card.innerHTML = `
    <strong>${escapeHtml(duel.foe)} · ${duel.rounds.length + 1}합</strong>
    <p>두 번 먼저 이기면 승리합니다. 지금 ${won} 대 ${duel.rounds.length - won}</p>
    ${duelLines({ duel: duel.rounds }).map(line => `<p class="duel-line">${escapeHtml(line)}</p>`).join('')}
    <p>${duel.rounds.length ? '상대가 방금 쓴 방법을 경계합니다.' : `상대는 ${STANCES[duel.habit].label}를 좋아합니다.`} 다음 움직임: ${STANCE_IDS.map(id => `${STANCES[id].label} ${Math.round(lean[id] * 100)}%`).join(' · ')}</p>`;
  if (holdOf(s)) box.appendChild(holdPicker(s));
  for (const id of STANCE_IDS) button(STANCES[id].label, `${STANCES[id].desc} · ${STAT_DEFS.find(d => d.key === STANCES[id].stat).name} · 성공 ${Math.round(stanceChance(w, s, id) * 100)}%`, () => takeExchange(id));
}

/** The soul on offer is decided and saved first; the die and the turning words only show it. */
async function rollForSoul() {
  if (isBusy) return;
  const next = drawSoul(currentState);
  if (next === currentState) return;
  keepState(next);
  const { offer } = next.story.souls;
  isBusy = true;
  document.querySelectorAll('#actionDeck button').forEach(b => { b.disabled = true; });
  try {
    await playD20RollAnimation(soulRollShown(offer), { title: '영혼의 등급' });
    await spinSoulReels($('choicesList'), offer);
  } finally {
    isBusy = false;
  }
  renderGame();
}

function answerSoulMeeting(answer) {
  const offer = soulStatus(currentState)?.offer;
  const next = settleSoulAnswer(currentState, currentWorld, answer);
  if (next === currentState) return;
  if (answer === 'bind' && !currentWorld.isPreview) collectSoul(offer);
  keepState(next);
}

function settleSoul(answer) {
  if (isBusy) return;
  answerSoulMeeting(answer);
  renderGame();
}

function acceptGift() {
  const { offer } = bindingStatus(currentState);
  keepState(settleGift(currentState, currentWorld));
  collectSoul(offer);
}

/** One step with the soul that is near. It is saved first; the die and the symbols only show it. */
async function dealWithSoul(action) {
  if (isBusy) return;
  const { state, event } = actOnSoul(currentState, action);
  if (!event) return;
  const before = currentState.story.souls.servants.length;
  keepState(state);
  if (state.story.souls.servants.length > before) collectSoul(state.story.souls.servants.at(-1).skill || state.skills.at(-1));
  isBusy = true;
  document.querySelectorAll('#actionDeck button').forEach(b => { b.disabled = true; });
  try {
    if (event.roll) await playD20RollAnimation(event.roll, { title: event.title });
    if (event.spin) await showSpin(event.spin, { title: event.roll.won ? '얼마나 깊이 묶였는가' : '얼마나 잃는가', text: event.spinText });
  } finally {
    isBusy = false;
  }
  renderGame();
}

const showFortune = roll => (roll?.fortune
  ? showSpin(roll.fortune, { title: roll.outcome.includes('success') ? '얼마나 크게 이루었는가' : '얼마나 다쳤는가', text: FORTUNE_TEXT[roll.outcome.includes('success') ? 'win' : 'lose'][roll.fortune.kind] })
  : Promise.resolve());

async function takeExchange(stance) {
  if (isBusy || !currentState.story?.duel) return;
  const { actionText, meta } = currentState.story.duel;
  const { state, rolled, round, roll: decided } = playExchange(currentWorld, currentState, stance);
  const roll = decided && addFortune(currentWorld, currentState, meta, decided);
  if (roll) state.story.pending = { actionText, meta, roll };
  keepState(state);
  isBusy = true;
  document.querySelectorAll('#actionDeck button').forEach(b => { b.disabled = true; });
  try {
    await playD20RollAnimation({ ...rolled, outcomeLabel: roll ? roll.outcomeLabel : round.won ? '이번 합 승리' : '이번 합 패배' }, { title: `${STANCES[round.mine].label} 대 ${STANCES[round.theirs].label}` });
  } finally {
    isBusy = false;
  }
  if (roll && !openPrices(currentWorld, currentState, meta, roll).length) await finishTurn(actionText, meta, roll, { shown: true });
  else renderGame();
}

async function handleAction(actionText, choiceMeta = null) {
  const offered = Boolean(choiceMeta);
  if (isBusy || !actionText.trim()) return;
  if (inEncounter(currentState)) {
    showToast(nearSoul(currentState) ? '먼저 다가온 영혼을 맞이해 주세요.' : '먼저 지금의 대결을 마쳐 주세요.');
    return;
  }

  // In the open world the words themselves say what is being done, and everyday things need no die
  const roams = isOpen(currentState) && !currentState.story.open.finale;
  if (roams) {
    choiceMeta = readAct(currentState, actionText, choiceMeta);
    if (choiceMeta.act.type === 'refuse') {
      showToast('그 일은 이 이야기에서 할 수 없습니다.');
      return;
    }
  }

  // Constraint validation (e.g. dead NPC protection)
  const check = preValidateAction(currentState, actionText, offered);
  if (!check.ok) {
    showToast(check.reason);
    return;
  }

  if (roams && !choiceMeta.roll) {
    await finishTurn(actionText, choiceMeta, null, { shown: true, isOffered: offered });
    return;
  }
  if (duelHabit(currentWorld, currentState, choiceMeta)) {
    keepState(startDuel(currentWorld, currentState, actionText, choiceMeta));
    renderGame();
    return;
  }
  const roll = addFortune(currentWorld, currentState, choiceMeta, rollAction(currentWorld, currentState, actionText, choiceMeta));
  if (openPrices(currentWorld, currentState, choiceMeta, roll).length) {
    const next = structuredClone(currentState);
    next.story.pending = { actionText, meta: choiceMeta, roll, isOffered: offered };
    keepState(next);
    isBusy = true;
    document.querySelectorAll('#actionDeck button').forEach(b => { b.disabled = true; });
    await playD20RollAnimation(roll);
    isBusy = false;
    renderGame();
    return;
  }
  await finishTurn(actionText, choiceMeta, roll, { isOffered: offered });
}

const noteShelf = from => { try { localStorage.setItem('nanip_shelf_count', JSON.stringify(countShelf(readJson('nanip_shelf_count'), from))); } catch { /* only a count */ } };
/** Tells the story of a decided roll and records the turn. */
const TOMB_KEY = 'nanip_deep_done'; // Who has been through the first rooms may skip them
/** The picture of a room under the temple stands right below its title. */
const withRooms = html => html.replace(/── ([^─\n]+) ──\n+/g, (line, title) => {
  const art = Object.hasOwn(DEEP_ART, title) && DEEP_ART[title];
  return art ? `── ${title} ──\n<img class="room-art" src="${deepPicture(art.room)}" alt="${art.alt}" width="1200" height="800">` : line;
});
const SCENES_SHOWN = 3;
/** Brings the first line of something to the top of the screen, below the bars that stay there. */
function readFrom(el) {
  window.scrollBy({ top: el.getBoundingClientRect().top - 12, behavior: 'instant' });
  const covered = Math.max(0, ...['.topbar', '.mobile-game-tabs'].map(q => document.querySelector(q)?.getBoundingClientRect().bottom || 0));
  window.scrollBy({ top: -covered, behavior: 'instant' });
}
const knowsTomb = () => { try { return Boolean(localStorage.getItem(TOMB_KEY)); } catch { return false; } };
async function finishTurn(actionText, choiceMeta, roll, { shown = false, isOffered = false } = {}) {
  if (isBusy) return;
  isBusy = true;
  if (isReal(currentState.story?.open)) currentState.story.open.real.minute = worldMinute(currentState) ?? 0;
  if (currentState.story?.open) currentState.story.open.dark = playerDarkness(); // Only how the written scenes are told
  renderGame();

  const turnId = `t-${currentState.turn}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  trackToolActivity(choiceMeta?.skillId ? 'skill' : 'dice', roll ? `${currentWorld.title} (${roll.outcomeLabel})` : currentWorld.title, currentWorld.title);

  // Run animated 3D/SVG D20 throw in parallel with AI/Engine processing
  const animPromise = (shown ? Promise.resolve() : playD20RollAnimation(roll)).then(() => showFortune(roll));

  try {
    let result = null;
    // Under the temple every button has its own words, written beforehand. Only what the player writes is told by the AI
    const isWritten = isOpen(currentState) && (currentState.story.open.piece !== null || (['demon', 'rival', 'rivalEnd'].includes(currentState.story.open.event?.type) && !choiceMeta?.skillId)) && (choiceMeta?.way !== undefined || choiceMeta?.skillId); // Tales of the demons are told as they were written
    // A plain turn may be told by a scene from the shelf; it stands or falls with the writing engine, not with the AI
    const kept = isOffered && isOpen(currentState) ? takeFromShelf(currentWorld, currentState, actionText, choiceMeta, roll, { mix: currentWorld.isPreview ? trialMix : liveCast?.cast.mix }) : null;
    if (kept) {
      result = { ...runDemoTurn(currentWorld, currentState, actionText, choiceMeta, roll), narrative: kept.narrative };
      Object.assign(currentState.story.open, kept.keep);
      lastTold = { turn: currentState.turn + 1, ids: kept.ways.map(w => w.id), said: '' };
      noteShelf('shelf');
    } else if (!isWritten && (aiSettings.mode === 'byok' || aiSettings.mode === 'server')) {
      try {
        const trpgLen = $('trpgNarrativeLength')?.value || localStorage.getItem('nanip_trpg_len') || 'novel';
        const aiResult = await requestAITurn(currentWorld, currentState, actionText, aiSettings, roll, { narrativeLength: trpgLen, choiceMeta, style: currentWorld.isPreview ? trialStyle : liveCast?.cast.style, mix: currentWorld.isPreview ? trialMix : liveCast?.cast.mix, likes: readLikes(readJson(LIKES_KEY)), darkness: playerDarkness() });
        result = validateAIOutcome(currentWorld, currentState, actionText, choiceMeta, roll, aiResult);
        toldTrouble = '';
        if (result && aiResult?.writing && isOpen(currentState)) {
          noteShelf('ai');
          Object.assign(currentState.story.open, aiResult.writing.keep);
          lastTold = { turn: currentState.turn + 1, ids: aiResult.writing.ways.map(w => w.id), said: '' };
          try { localStorage.setItem('nanip_text_checks', JSON.stringify(countCheck(readJson('nanip_text_checks'), aiResult.writing.faults, aiResult.writing.isAgain))); } catch { /* only a count */ }
        }
      } catch (err) {
        // The same reason turn after turn is told once
        if (err.message !== toldTrouble) showToast(`${aiTrouble(err.message).text} 그동안은 게임이 써 둔 글로 이어집니다.`);
        toldTrouble = err.message;
      }
    }
    await animPromise;
    if (!result) {
      result = runDemoTurn(currentWorld, currentState, actionText, choiceMeta, roll);
    }
    currentState = applyTurnResult(currentState, currentWorld, actionText, result, roll, turnId, choiceMeta);
    if (currentState.story?.open?.tomb?.door && !currentWorld.isPreview) try { localStorage.setItem(TOMB_KEY, '1'); } catch {}
    if (livingWorld10k && currentWorld) {
      const locs = getWorldLocations(currentWorld);
      const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState.locationId));
      const locName = locs[curLocIdx]?.name || '현장';
      injectPlayerRumor(livingWorld10k, curLocIdx, `${currentState.playerName}이(가) ${locName}에서 "${actionText.slice(0, 26)}" 행동을 벌였다는 소문`);
    }
    cloudSync.request();
  } finally {
    isBusy = false;
    $('freeInput').value = '';
    renderGame();
  }
  followCast();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function initEvents() {
  $('brandBtn').addEventListener('click', () => { stopLivingWorld10kLoop(); renderLobby(); });
  $('storyFeed').addEventListener('click', event => {
    if (event.target.closest('[data-earlier]')) {
      const feed = $('storyFeed');
      const below = document.documentElement.scrollHeight - window.scrollY;
      feed.dataset.all = '1';
      renderGame();
      delete feed.dataset.all; // The next scene stands alone again
      window.scrollTo({ top: document.documentElement.scrollHeight - below, behavior: 'instant' });
      return;
    }
    const said = event.target.closest('[data-told]')?.dataset.told;
    if (!said || !lastTold || lastTold.said) return;
    lastTold.said = said;
    try { localStorage.setItem(LIKES_KEY, JSON.stringify(scoreLikes(readJson(LIKES_KEY), lastTold.ids, said === 'up' ? 1 : -1))); } catch { /* only a wish */ }
    renderGame();
  });
  $('backToLobbyBtn').addEventListener('click', () => {
    stopLivingWorld10kLoop();
    const inPreview = currentWorld?.isPreview && !$('gameView').classList.contains('hidden');
    if (inPreview) openScenarioEditor();
    else renderLobby();
  });

  $('toggleSim10kBtn')?.addEventListener('click', () => {
    sim10kRunning = !sim10kRunning;
    const btn = $('toggleSim10kBtn');
    if (btn) {
      btn.classList.toggle('active-ai', sim10kRunning);
      btn.textContent = sim10kRunning ? '▶ 실시간 ON' : '⏸ 일시정지';
    }
    if (sim10kRunning) startLivingWorld10kLoop();
    else stopLivingWorld10kLoop();
  });

  $('sim10kSearchInput')?.addEventListener('input', () => renderLivingWorld10kUI());

  // Custom & Random Character Creator Modal (v3.2.0)
  const initCharCreatorSelects = () => {
    const roleSel = $('ccRoleSelect');
    if (roleSel && !roleSel.options.length) {
      NPC_ROLES_10K.forEach(r => {
        const o = document.createElement('option');
        o.value = r;
        o.textContent = r;
        roleSel.appendChild(o);
      });
    }
    const persSel = $('ccPersonality');
    if (persSel && !persSel.options.length) {
      NPC_PERSONALITIES_10K.forEach(p => {
        const o = document.createElement('option');
        o.value = p;
        o.textContent = p;
        persSel.appendChild(o);
      });
    }
    const spSel = $('ccSpeech');
    if (spSel && !spSel.options.length) {
      NPC_SPEECH_STYLES_10K.forEach((s, idx) => {
        const o = document.createElement('option');
        o.value = String(idx);
        o.textContent = `${s.label} — ${s.rule.slice(0, 18)}`;
        spSel.appendChild(o);
      });
    }
    const valSel = $('ccValue');
    if (valSel && !valSel.options.length) {
      NPC_CORE_VALUES_10K.forEach(v => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        valSel.appendChild(o);
      });
    }
  };

  const readCharCreatorSpec = () => {
    const speechIdx = Number($('ccSpeech')?.value || 0);
    const speechObj = NPC_SPEECH_STYLES_10K[speechIdx] || NPC_SPEECH_STYLES_10K[0];
    const customRole = ($('ccCustomRole')?.value || '').trim();
    const role = customRole || $('ccRoleSelect')?.value || NPC_ROLES_10K[0];
    const personality = $('ccPersonality')?.value || NPC_PERSONALITIES_10K[0];
    const catchphrase = ($('ccCatchphrase')?.value || '').trim() || '흥,';
    const faction = ($('ccFaction')?.value || '').trim() || '무소속';
    const coreValue = $('ccValue')?.value || NPC_CORE_VALUES_10K[0];
    const secret = ($('ccSecret')?.value || '').trim();
    const name = ($('ccName')?.value || '').trim();
    return {
      name,
      role,
      faction,
      personality,
      speechIdx,
      speechStyle: speechObj.label,
      speechRule: speechObj.rule,
      catchphrase,
      coreValue,
      secret,
      region: '이곳',
      goal: '비밀 탐색',
      emotion: '평온',
      voiceGuide: `${personality} 성격 · ${speechObj.label} (${speechObj.rule}) · 말버릇 "${catchphrase}"`
    };
  };

  const updateCharCreatorPreview = () => {
    const spec = readCharCreatorSpec();
    const box = $('ccPreviewBark');
    if (box) box.textContent = `“${generateNpc10kInstantBark(spec)}”`;
  };

  const fillRandomCharCreator = (mode = 'all') => {
    initCharCreatorSelects();
    const factions = livingWorld10k?.factionNames || ['화산파', '암영 길드', '자유 상단', '무소속'];
    const regions = livingWorld10k?.regionNames || ['중앙 광장'];
    const rnd = generateRandomCharacterSpec({
      factions,
      regions,
      darkMode: mode === 'dark',
      cosmicMode: mode === 'cosmic'
    });
    if ($('ccName')) $('ccName').value = rnd.name;
    if ($('ccFaction')) $('ccFaction').value = rnd.faction;
    if ($('ccRoleSelect')) $('ccRoleSelect').value = rnd.role;
    if ($('ccCustomRole')) $('ccCustomRole').value = '';
    if ($('ccPersonality')) $('ccPersonality').value = rnd.personality;
    if ($('ccSpeech')) $('ccSpeech').value = String(rnd.speechIdx);
    if ($('ccCatchphrase')) $('ccCatchphrase').value = rnd.catchphrase;
    if ($('ccValue')) $('ccValue').value = rnd.coreValue;
    if ($('ccSecret')) $('ccSecret').value = rnd.secret;
    updateCharCreatorPreview();
  };

  const openCharCreatorModal = () => {
    fillRandomCharCreator('all');
    if ($('ccAddToGameBtn')) {
      $('ccAddToGameBtn').classList.toggle('hidden', !livingWorld10k);
    }
    $('charCreatorModal')?.classList.remove('hidden');
  };

  $('openCharCreatorFromGameBtn')?.addEventListener('click', openCharCreatorModal);
  $('openCharCreatorFromStudioBtn')?.addEventListener('click', openCharCreatorModal);
  $('closeCharCreatorModal')?.addEventListener('click', () => $('charCreatorModal')?.classList.add('hidden'));
  $('rollRandomCharBtn')?.addEventListener('click', () => fillRandomCharCreator('all'));
  $('rollDarkCharBtn')?.addEventListener('click', () => fillRandomCharCreator('dark'));
  $('rollCosmicCharBtn')?.addEventListener('click', () => fillRandomCharCreator('cosmic'));
  ['ccName', 'ccFaction', 'ccRoleSelect', 'ccCustomRole', 'ccPersonality', 'ccSpeech', 'ccCatchphrase', 'ccValue', 'ccSecret'].forEach(id => {
    $(id)?.addEventListener('input', updateCharCreatorPreview);
    $(id)?.addEventListener('change', updateCharCreatorPreview);
  });

  $('ccAddToCodexBtn')?.addEventListener('click', async () => {
    const spec = readCharCreatorSpec();
    const finalName = spec.name || generateRandomCharacterSpec().name;
    const cur = await loadCodex();
    const next = upsertCodexCharacter(cur, {
      name: finalName,
      role: spec.role,
      faction: spec.faction,
      personality: `${spec.personality} 성격 · 핵심 가치관: ${spec.coreValue}`,
      speechStyle: `${spec.speechStyle} (말버릇 "${spec.catchphrase}")`,
      sampleQuote: generateNpc10kInstantBark(spec),
      secret: spec.secret,
      sourceTitle: '커스텀 캐릭터 생성기'
    });
    await saveCodex(next);
    $('charCreatorModal')?.classList.add('hidden');
    showToast(`📇 '${finalName}' (${spec.role}) 캐릭터가 영구 도감에 저장되었습니다!`);
  });

  // ===== v4.2.0 ~ v4.3.0 Permanent NPC & Faction Codex Modal =====
  let codexTab = 'characters';
  let bestiaryCategory = 'all';
  let bestiaryPageLimit = 48;
  let codexCache = createEmptyCodex();
  const codexCastSelected = new Set();
  let codexEditingId = null;

  const updateMultiSummonBtn = () => {
    const btn = $('codexMultiSummonBtn');
    if (!btn) return;
    const cnt = codexCastSelected.size;
    btn.classList.toggle('hidden', cnt === 0 || codexTab === 'factions');
    btn.textContent = `🎬 선택한 ${cnt}명 일괄 소환`;
  };

  const renderNpcCodexUI = async () => {
    codexCache = await loadCodex();
    const badge = $('codexCountBadge');
    if (badge) badge.textContent = `인물 ${codexCache.characters.length} · 세력 ${codexCache.factions.length}`;
    document.querySelectorAll('.codex-tab-btn').forEach(b => {
      b.classList.toggle('active-ai', b.dataset.ctab === codexTab);
    });
    const wrap = $('codexListWrap');
    if (!wrap) return;
    const q = ($('codexSearchInput')?.value || '').trim().toLowerCase();

    if (codexTab === 'bestiary') {
      const items = filterBestiary(bestiaryCategory, q);
      const visibleItems = items.slice(0, bestiaryPageLimit);
      const remaining = Math.max(0, items.length - visibleItems.length);
      const ownedNames = new Set(codexCache.characters.map(c => c.name));
      const catBar = BESTIARY_CATEGORIES.map(cat =>
        `<button type="button" class="rewrite-btn ${bestiaryCategory === cat.id ? 'active-ai' : ''}" data-bcat="${escapeHtml(cat.id)}" style="padding:3px 9px; font-size:0.72rem;">${escapeHtml(cat.label)}</button>`
      ).join('');
      const cardsHtml = visibleItems.length
        ? visibleItems.map(m => {
            const pInfo = resolvePowerStage(m.powerStage, `${m.role} ${m.origin}`);
            const owned = ownedNames.has(m.name);
            return `
              <div class="omen-box" style="margin:0; padding:10px; font-size:0.75rem; display:flex; flex-direction:column; gap:5px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
                  <div>
                    <div style="font-weight:800; font-size:0.88rem; color:var(--gold-bright);">#${escapeHtml(m.code)} ${escapeHtml(m.name)} <span style="font-weight:400; font-size:0.72rem; color:var(--muted);">(${escapeHtml(m.enName)})</span></div>
                    <div style="font-size:0.69rem; color:var(--muted); margin-top:2px;">🌍 ${escapeHtml(m.origin)} · <span class="dna-tag" style="font-size:0.63rem;">${escapeHtml(m.role)}</span> · <b style="color:#fde68a;">${escapeHtml(pInfo.badge)}</b> · <b style="color:#6ee7b7;">⚡ ${escapeHtml(m.combatPowerLabel || formatCombatPower(computeCombatPower(m.powerStage)))}</b> <span style="color:#c4b5fd;">(${escapeHtml(m.masteryLabel || getGenreMasteryEquivalent(m.powerStage, m.role).primary)})</span></div>
                  </div>
                  ${owned ? '<span class="dna-tag" style="font-size:0.64rem; color:#6ee7b7; border-color:#6ee7b7;">✅ 영입됨</span>' : ''}
                </div>
                <div><b>👤 외형:</b> ${escapeHtml(m.appearance)}</div>
                <div><b>⚡ 고유 권능:</b> <span style="color:#fbbf24;">《${escapeHtml(m.signatureSkill)}》</span> · <b>🗣️ 말투:</b> ${escapeHtml(m.speechStyle)}</div>
                <div style="color:#fda4af; background:rgba(244,63,94,0.08); padding:5px 7px; border-radius:6px; font-size:0.71rem; line-height:1.45;">⚠️ ${escapeHtml(m.tabooRule)}</div>
                <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:auto; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.08);">
                  <button type="button" class="rewrite-btn ${owned ? '' : 'active-ai'}" data-brecruit="${escapeHtml(m.id)}" style="padding:3px 8px; font-size:0.7rem;">${owned ? '🔄 도감 갱신' : '➕ 내 도감 영입'}</button>
                  <button type="button" class="rewrite-btn" data-bstudio="${escapeHtml(m.id)}" style="padding:3px 8px; font-size:0.7rem;">✍️ 이번 화 투입</button>
                  ${livingWorld10k ? `<button type="button" class="rewrite-btn" data-bgame="${escapeHtml(m.id)}" style="padding:3px 8px; font-size:0.7rem;">🌐 TRPG 소환</button>` : ''}
                </div>
              </div>
            `;
          }).join('')
        : '<div class="omen-box" style="margin:0; grid-column:1/-1;">검색 조건에 맞는 괴물·악마가 없습니다.</div>';

      const loadMoreHtml = remaining > 0
        ? `<div style="grid-column:1/-1; display:flex; justify-content:center; margin-top:4px;">
            <button id="bestiaryLoadMoreBtn" type="button" class="btn btn-secondary" style="flex:0 0 auto; padding:7px 16px; font-size:0.78rem;">📜 더 보기 (+48종 · 남은 ${remaining.toLocaleString()}종 / 총 ${items.length.toLocaleString()}종)</button>
          </div>`
        : '';

      const bulkCount = Math.min(visibleItems.length, 30);
      wrap.innerHTML = `
        <div style="grid-column:1/-1; display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:2px;">
          <div style="display:flex; gap:5px; flex-wrap:wrap;">${catBar}</div>
          <button id="bestiaryRecruitAllBtn" type="button" class="rewrite-btn" style="padding:3px 9px; font-size:0.71rem;" title="현재 화면 상위 ${bulkCount}종을 내 인물 도감에 일괄 영입">📦 상위 ${bulkCount}종 일괄 영입 (검색 결과 ${items.length.toLocaleString()}종)</button>
        </div>
        ${cardsHtml}
        ${loadMoreHtml}
      `;
      wrap.querySelectorAll('[data-bcat]').forEach(btn => {
        btn.addEventListener('click', () => {
          bestiaryCategory = btn.dataset.bcat || 'all';
          bestiaryPageLimit = 48;
          renderNpcCodexUI();
        });
      });
      $('bestiaryLoadMoreBtn')?.addEventListener('click', () => {
        bestiaryPageLimit += 48;
        renderNpcCodexUI();
      });
      wrap.querySelectorAll('[data-brecruit]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const m = OMNIVERSE_BESTIARY.find(x => x.id === btn.dataset.brecruit);
          if (!m) return;
          codexCache = upsertCodexCharacter(codexCache, buildBestiaryCodexPayload(m));
          await saveCodex(codexCache);
          renderNpcCodexUI();
          showToast(`🐉 '${m.name}' (${m.origin}) 괴물이 내 영구 도감에 영입되었습니다! 이제 초상화 생성·1:1 대결·보스 레이드에 쓸 수 있습니다.`);
        });
      });
      $('bestiaryRecruitAllBtn')?.addEventListener('click', async () => {
        const batch = visibleItems.slice(0, 30);
        if (!batch.length) return;
        for (const m of batch) {
          codexCache = upsertCodexCharacter(codexCache, buildBestiaryCodexPayload(m));
        }
        await saveCodex(codexCache);
        renderNpcCodexUI();
        showToast(`📦 괴물·악마 ${batch.length}종이 내 영구 도감에 일괄 영입되었습니다!`);
      });
      wrap.querySelectorAll('[data-bstudio]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = OMNIVERSE_BESTIARY.find(x => x.id === btn.dataset.bstudio);
          if (!m) return;
          const noteEl = $('authorDirectionNote');
          const dir = buildBestiaryStudioDirective(m);
          if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${dir}` : dir;
          $('npcCodexModal')?.classList.add('hidden');
          showToast(`✍️ '${m.name}' 괴물과 민담 금기 규칙이 작가 지시 메모에 투입되었습니다!`);
        });
      });
      wrap.querySelectorAll('[data-bgame]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = OMNIVERSE_BESTIARY.find(x => x.id === btn.dataset.bgame);
          if (!m || !livingWorld10k || !currentState) return;
          const facLabel = m.region === 'yokai_lower' ? '🕯️ 일본 하급 요괴' : m.region === 'yokai' ? '👺 일본 백귀야행 요괴' : m.region === 'sea_myth' ? '🌺 동남아시아 신화 판테온' : m.region === 'chinese' ? '🐉 중국 신화 판테온' : m.region === 'korean' ? '🇰🇷 한국 신화 판테온' : m.region === 'shinto' ? '⛩️ 일본 신화 판테온' : m.region === 'norse' ? '❄️ 북유럽 신화 판테온' : m.region === 'olympus' ? '⚡ 그리스·로마 신화 판테온' : m.region === 'demon_legion' ? `🔥 ${m.masterName || '솔로몬'} 직속 군단` : m.region === 'demon' ? '😈 솔로몬 72악마' : m.region === 'east' ? '🏯 동양 신화·요괴' : m.region === 'world' ? '🌎 고대 신화·크립티드' : '🐉 유럽 민담·신화 괴물';
          const locs = currentWorld ? getWorldLocations(currentWorld) : [];
          const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState.locationId));
          const created = addCustomNpcTo10k(livingWorld10k, {
            name: m.name,
            role: m.role,
            faction: facLabel,
            personality: m.personality,
            speechStyle: m.speechStyle,
            secret: m.tabooRule
          }, curLocIdx);
          if (created && !currentState.npcs.some(n => n.name === m.name)) {
            currentState.npcs.push({
              id: `bestiary_${m.id}_${Date.now()}`,
              name: m.name,
              role: m.role,
              faction: facLabel,
              locationId: currentState.locationId,
              trust: 15,
              goal: `${m.origin} 전승의 금기를 어긴 자를 사냥`,
              voice: m.speechStyle,
              secret: m.tabooRule,
              powerStage: m.powerStage,
              isAlive: true,
              knownFacts: []
            });
            saveWorldState(currentState);
          }
          renderGame();
          $('npcCodexModal')?.classList.add('hidden');
          showToast(`🌐 '${m.name}' (${m.powerStage}단계) 괴물이 현재 TRPG 지역에 난입했습니다!`);
        });
      });
      updateMultiSummonBtn();
      return;
    }

    if (codexTab === 'chart') {
      const traitOpts = TRAIT_BLOODLINE_TIERS.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label)}</option>`).join('');
      const gearOpts = WEAPON_GEAR_TIERS.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.label)}</option>`).join('');
      const expOpts = COMBAT_EXP_TIERS.map(e => `<option value="${escapeHtml(e.id)}" ${e.id === 'seasoned' ? 'selected' : ''}>${escapeHtml(e.label)}</option>`).join('');
      const selStyle = 'padding:5px 7px; font-size:0.73rem; border-radius:8px; background:rgba(255,255,255,0.06); color:var(--text); border:1px solid rgba(255,255,255,0.16);';

      wrap.innerHTML = `
        <div style="grid-column:1/-1; display:flex; flex-direction:column; gap:10px;">
          <div class="omen-box" style="margin:0; padding:10px; border-color:rgba(110,231,183,0.35);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
              <div style="font-weight:800; font-size:0.84rem; color:#6ee7b7;">⚡ 5대 정밀 전투력(CP) 계산기 (양 × 질 × 체질 × 장비 × 실전)</div>
              <button id="cpCalcInjectBtn" type="button" class="rewrite-btn active-ai" style="padding:4px 10px; font-size:0.72rem;">✍️ 이 전투력 집필 메모 투입</button>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <select id="cpCalcSystem" style="${selStyle}">
                <option value="murim">⚔️ 무협 (내공 갑자)</option>
                <option value="magic">✨ 마법 (서클)</option>
                <option value="cosmic">👁️ 요괴·귀신 (수행 연수)</option>
                <option value="scifi">🤖 기계·외계 (출력 MW)</option>
              </select>
              <input id="cpCalcValue" type="number" step="0.5" min="0.1" value="3" style="width:92px; ${selStyle}" />
              <span id="cpCalcUnit" style="font-size:0.72rem; color:var(--gold-bright); font-weight:700;">갑자</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:6px; margin-top:6px;">
              <label style="font-size:0.69rem; color:var(--muted); display:flex; flex-direction:column; gap:2px;">
                <span>🔥 질적 경지 (초식·영창·원한)</span>
                <select id="cpCalcQuality" style="${selStyle}"></select>
              </label>
              <label style="font-size:0.69rem; color:var(--muted); display:flex; flex-direction:column; gap:2px;">
                <span>🧬 체질 · 혈통 · 기연</span>
                <select id="cpCalcTrait" style="${selStyle}">${traitOpts}</select>
              </label>
              <label style="font-size:0.69rem; color:var(--muted); display:flex; flex-direction:column; gap:2px;">
                <span>🗡️ 무기 · 보패 · 유물 등급</span>
                <select id="cpCalcGear" style="${selStyle}">${gearOpts}</select>
              </label>
              <label style="font-size:0.69rem; color:var(--muted); display:flex; flex-direction:column; gap:2px;">
                <span>⚔️ 실전 경험 · 컨디션</span>
                <select id="cpCalcExp" style="${selStyle}">${expOpts}</select>
              </label>
            </div>
            <div id="cpCalcResult" style="margin-top:8px; font-size:0.75rem; line-height:1.58; padding:9px; border-radius:8px; background:rgba(255,255,255,0.04);"></div>
          </div>
          <div style="font-size:0.76rem; color:var(--text-soft);">⚖️ 100단계 옴니버스 경지 공식 환산표 (전 도감 2,332종 최대 상한 94단계 · 🔒 95~100단계 미지의 절대 영역 0종 공석)</div>
          <div class="omen-box" style="margin:0; padding:8px;">${renderOmniverseRealmChartHtml()}</div>
        </div>
      `;
      const unitMap = {
        murim: '갑자 (1갑자 = 60년 내공)',
        magic: '서클 (1~10서클, 11=신위)',
        cosmic: '년 수련 (예: 50~10,000년)',
        scifi: 'MW 출력 (예: 1~50,000 MW)'
      };
      const defaultValMap = { murim: 3, magic: 7, cosmic: 500, scifi: 100 };
      const populateQualityOpts = (sys) => {
        const qSel = $('cpCalcQuality');
        if (!qSel) return;
        const list = MASTERY_QUALITY_TIERS[sys] || MASTERY_QUALITY_TIERS.murim;
        qSel.innerHTML = list.map((q, idx) => `<option value="${escapeHtml(q.id)}" ${idx === 2 ? 'selected' : ''}>${escapeHtml(q.label)}</option>`).join('');
      };
      let lastCalc = null;
      let lastRank = null;
      const updateCpCalc = () => {
        const sys = $('cpCalcSystem')?.value || 'murim';
        const val = Number($('cpCalcValue')?.value) || 1;
        const qualityId = $('cpCalcQuality')?.value || 'q1';
        const traitId = $('cpCalcTrait')?.value || 'normal';
        const gearId = $('cpCalcGear')?.value || 'common';
        const expId = $('cpCalcExp')?.value || 'seasoned';
        if ($('cpCalcUnit')) $('cpCalcUnit').textContent = unitMap[sys] || '';
        lastCalc = calculatePowerFromMastery({ system: sys, value: val, qualityId, traitId, gearId, expId });
        lastRank = evaluateBestiaryRankAndRivals(lastCalc.cp, OMNIVERSE_BESTIARY);
        const box = $('cpCalcResult');
        if (box) {
          const deltaStr = lastCalc.stageDelta !== 0
            ? ` <span style="color:${lastCalc.stageDelta > 0 ? '#6ee7b7' : '#fda4af'}; font-size:0.71rem;">(기초 ${lastCalc.baseStage}단계 → 실전 ${lastCalc.stage}단계, ${lastCalc.stageDelta > 0 ? '+' : ''}${lastCalc.stageDelta})</span>`
            : '';
          box.innerHTML = `
            <div><b style="color:var(--gold-bright); font-size:0.9rem;">⚡ ${escapeHtml(lastCalc.cpFormatted)}</b> <span style="color:var(--muted);">(${lastCalc.cp.toLocaleString()} CP · 총 배율 ×${lastCalc.totalMult})</span> · <b style="color:#fde68a;">${escapeHtml(lastCalc.powerInfo.badge)}</b>${deltaStr} ${lastCalc.isUncharted ? '<span class="dna-tag" style="color:#fda4af; border-color:#fda4af;">🔒 95+ 미지의 영역</span>' : ''}</div>
            <div style="margin-top:4px; color:#93c5fd; font-size:0.71rem;">📐 공식 분해: ${escapeHtml(lastCalc.breakdown)}</div>
            <div style="margin-top:3px; color:#fcd34d; font-size:0.72rem;">${escapeHtml(lastRank.summary)}</div>
            <div style="margin-top:3px; color:var(--text-soft);">📊 통합 6대 능력치: <b>${escapeHtml(formatUnifiedStatsCompact(lastCalc.stats6))}</b></div>
            <div style="margin-top:2px; color:#c4b5fd; font-size:0.7rem;">🔄 타 장르 동급 환산: ⚔️ 내공 ${lastCalc.mastery.gapja}갑자 · ✨ ${escapeHtml(lastCalc.mastery.circleLabel)} · 👁️ ${escapeHtml(lastCalc.mastery.yearsLabel)} · 🤖 ${escapeHtml(lastCalc.mastery.mw)}</div>
          `;
        }
      };
      populateQualityOpts('murim');
      $('cpCalcSystem')?.addEventListener('change', () => {
        const sys = $('cpCalcSystem').value;
        if ($('cpCalcValue')) $('cpCalcValue').value = defaultValMap[sys] || 1;
        populateQualityOpts(sys);
        updateCpCalc();
      });
      ['cpCalcValue', 'cpCalcQuality', 'cpCalcTrait', 'cpCalcGear', 'cpCalcExp'].forEach(id => {
        $(id)?.addEventListener(id === 'cpCalcValue' ? 'input' : 'change', updateCpCalc);
      });
      $('cpCalcInjectBtn')?.addEventListener('click', () => {
        if (!lastCalc) updateCpCalc();
        const noteEl = $('authorDirectionNote');
        if (noteEl && lastCalc) {
          const fullDir = `${lastCalc.studioDirective}\n- ${lastRank?.summary || ''}`;
          noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${fullDir}` : fullDir;
          $('npcCodexModal')?.classList.add('hidden');
          showToast(`⚡ ${lastCalc.inputLabel} (${lastCalc.cpFormatted} · 상위 ${lastRank?.topPct || '?'}%) 설정이 집필 메모에 투입되었습니다!`);
        }
      });
      updateCpCalc();
      updateMultiSummonBtn();
      return;
    }

    if (codexTab === 'duel') {
      const chars = codexCache.characters;
      const facs = codexCache.factions;
      const terrainOpts = Object.values(BATTLEFIELD_TERRAINS)
        .map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label)}</option>`)
        .join('');
      const charOpts = (selIdx) => chars.map((c, idx) => `<option value="${escapeHtml(c.id)}" ${idx === selIdx ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.role)})</option>`).join('');
      const facOpts = (selIdx) => facs.map((f, idx) => `<option value="${escapeHtml(f.id)}" ${idx === selIdx ? 'selected' : ''}>${escapeHtml(f.name)} (${escapeHtml(f.alignment || '중립')})</option>`).join('');
      wrap.innerHTML = `
        <div style="grid-column:1/-1; display:flex; flex-direction:column; gap:10px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <button id="duelMode1v1Btn" type="button" class="rewrite-btn active-ai" style="padding:4px 10px; font-size:0.74rem;">⚔️ 1:1 개인 대결</button>
            <button id="duelModeRaidBtn" type="button" class="rewrite-btn" style="padding:4px 10px; font-size:0.74rem;">🐉 보스 레이드 (3:1)</button>
            <button id="duelModeWarBtn" type="button" class="rewrite-btn" style="padding:4px 10px; font-size:0.74rem;">🏰 세력 대규모 전쟁</button>
            <select id="duelTerrainSelect" style="margin-left:auto; padding:4px 8px; font-size:0.74rem; border-radius:8px; background:rgba(255,255,255,0.06); color:var(--text); border:1px solid rgba(255,255,255,0.16);">${terrainOpts}</select>
          </div>
          <div id="duelPickerRow" style="display:grid; grid-template-columns:1fr auto 1fr; gap:8px; align-items:center;"></div>
          <div id="duelResultBox" class="omen-box" style="margin:0; font-size:0.78rem; line-height:1.6;"></div>
        </div>
      `;
      let simMode = '1v1';
      const renderSimView = () => {
        $('duelMode1v1Btn')?.classList.toggle('active-ai', simMode === '1v1');
        $('duelModeRaidBtn')?.classList.toggle('active-ai', simMode === 'raid');
        $('duelModeWarBtn')?.classList.toggle('active-ai', simMode === 'war');
        const picker = $('duelPickerRow');
        const box = $('duelResultBox');
        if (!picker || !box) return;
        const terrainId = $('duelTerrainSelect')?.value || 'neutral';

        if (simMode === 'raid') {
          if (chars.length < 2) {
            picker.innerHTML = '';
            box.innerHTML = '보스 레이드를 진행하려면 도감에 캐릭터가 최소 2명 이상 필요합니다.';
            return;
          }
          if (!$('raidBossSelect')) {
            const optNone = '<option value="">(미배치)</option>';
            picker.innerHTML = `
              <div style="display:flex; flex-direction:column; gap:4px;">
                <select id="raidAlly1Select" style="padding:5px 8px; font-size:0.76rem;">${charOpts(0)}</select>
                <select id="raidAlly2Select" style="padding:5px 8px; font-size:0.76rem;">${optNone}${charOpts(chars.length > 2 ? 1 : -1)}</select>
                <select id="raidAlly3Select" style="padding:5px 8px; font-size:0.76rem;">${optNone}${charOpts(chars.length > 3 ? 2 : -1)}</select>
              </div>
              <strong style="color:#fda4af;">VS 🐉</strong>
              <select id="raidBossSelect" style="padding:8px 10px; font-size:0.82rem;">${charOpts(chars.length - 1)}</select>`;
            ['raidAlly1Select', 'raidAlly2Select', 'raidAlly3Select', 'raidBossSelect'].forEach(id => {
              $(id)?.addEventListener('change', renderSimView);
            });
          }
          const boss = chars.find(x => x.id === $('raidBossSelect')?.value) || chars[chars.length - 1];
          const allyIds = [...new Set([$('raidAlly1Select')?.value, $('raidAlly2Select')?.value, $('raidAlly3Select')?.value].filter(v => v && v !== boss.id))];
          const party = allyIds.map(id => chars.find(x => x.id === id)).filter(Boolean);
          const raid = simulateBossRaid(party.length ? party : [chars[0]], boss, terrainId);
          if (!raid) {
            box.innerHTML = '파티원과 보스를 서로 다른 캐릭터로 선택해 주세요.';
            return;
          }
          box.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:4px;">
              <span style="color:#93c5fd;">🤝 레이드 파티 ${raid.evalAllies.length}인 (${raid.partyWinRate}%)</span>
              <span style="color:#fda4af;">🐉 ${escapeHtml(boss.name)} (${raid.bossWinRate}%)</span>
            </div>
            <div class="bar-track" style="height:10px; display:flex; overflow:hidden; margin-bottom:8px;">
              <div style="width:${raid.partyWinRate}%; background:linear-gradient(90deg,#3b82f6,#60a5fa);"></div>
              <div style="width:${raid.bossWinRate}%; background:linear-gradient(90deg,#f43f5e,#fb7185);"></div>
            </div>
            <div><b>⚡ 협공 시너지:</b> <span style="color:#6ee7b7;">${escapeHtml(raid.synergyLabel)}</span> · <b>🌍 전장:</b> ${escapeHtml(raid.terrain.label)}</div>
            <div><b>⚔️ 파티 필살기 연계:</b> ${raid.evalAllies.map(u => `${escapeHtml(u.char.name)} 《${escapeHtml(u.skills.primary)}》`).join(' + ')}</div>
            <div><b>🐉 보스 경지 & 권능:</b> ${escapeHtml(raid.evalBoss.info.badge)} · 《${escapeHtml(raid.evalBoss.skills.primary)}》</div>
            <div style="margin-top:4px; color:#fde68a;"><b>🎬 서사 연출 등급:</b> ${escapeHtml(raid.gapRule.tierLabel)}</div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">
              <button id="injectRaidToStudioBtn" type="button" class="rewrite-btn active-ai" style="padding:5px 11px; font-size:0.75rem;">✍️ 이 보스 레이드 구도로 이번 화 집필 투입</button>
            </div>
          `;
          $('injectRaidToStudioBtn')?.addEventListener('click', () => {
            const noteEl = $('authorDirectionNote');
            if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${raid.writeDirective}` : raid.writeDirective;
            $('npcCodexModal')?.classList.add('hidden');
            showToast(`🐉 ${boss.name} 보스 레이드 구도가 작가 지시 메모에 투입되었습니다!`);
          });
          return;
        }

        if (simMode === 'war') {
          if (facs.length < 2) {
            picker.innerHTML = '';
            box.innerHTML = '세력 대규모 전쟁을 시뮬레이션하려면 도감에 세력이 최소 2개 이상 필요합니다. 소설에서 페르소나를 추출하면 세력이 자동 등록됩니다!';
            return;
          }
          if (!$('warFacASelect')) {
            picker.innerHTML = `<select id="warFacASelect" style="padding:7px 10px; font-size:0.82rem;">${facOpts(0)}</select><strong style="color:var(--gold-bright);">VS</strong><select id="warFacBSelect" style="padding:7px 10px; font-size:0.82rem;">${facOpts(1)}</select>`;
            $('warFacASelect')?.addEventListener('change', renderSimView);
            $('warFacBSelect')?.addEventListener('change', renderSimView);
          }
          const fa = facs.find(x => x.id === $('warFacASelect')?.value) || facs[0];
          const fb = facs.find(x => x.id === $('warFacBSelect')?.value) || facs[1];
          const w = simulateFactionWar(fa, fb, chars, terrainId);
          box.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:4px;">
              <span style="color:#93c5fd;">🏛️ ${escapeHtml(w.nameA)} (${w.winRateA}%)</span>
              <span style="color:#fda4af;">🏛️ ${escapeHtml(w.nameB)} (${w.winRateB}%)</span>
            </div>
            <div class="bar-track" style="height:10px; display:flex; overflow:hidden; margin-bottom:8px;">
              <div style="width:${w.winRateA}%; background:linear-gradient(90deg,#3b82f6,#60a5fa);"></div>
              <div style="width:${w.winRateB}%; background:linear-gradient(90deg,#f43f5e,#fb7185);"></div>
            </div>
            <div><b>👑 에이스 격돌:</b> ${escapeHtml(w.aceALabel)} vs ${escapeHtml(w.aceBLabel)} (등록 병력 ${w.memberCountA}명 vs ${w.memberCountB}명)</div>
            <div><b>🌍 전장 환경:</b> ${escapeHtml(w.terrain.label)} · <b>🔄 상성:</b> <span style="color:var(--gold-bright);">${escapeHtml(w.counter.label)}</span></div>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">
              <button id="injectWarToStudioBtn" type="button" class="rewrite-btn active-ai" style="padding:5px 11px; font-size:0.75rem;">✍️ 이 대규모 전쟁 구도로 이번 화 집필 투입</button>
            </div>
          `;
          $('injectWarToStudioBtn')?.addEventListener('click', () => {
            const noteEl = $('authorDirectionNote');
            if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${w.writeDirective}` : w.writeDirective;
            $('npcCodexModal')?.classList.add('hidden');
            showToast(`🏰 ${w.nameA} vs ${w.nameB} 대규모 전쟁 구도가 작가 지시 메모에 투입되었습니다!`);
          });
          return;
        }

        if (chars.length < 2) {
          picker.innerHTML = '';
          box.innerHTML = '1:1 모의 대결을 진행하려면 도감에 캐릭터가 최소 2명 이상 필요합니다. [➕ 새 캐릭터 생성]으로 캐릭터를 추가해 보세요!';
          return;
        }
        if (!$('duelCharASelect')) {
          const condOpts = Object.values(COMBAT_CONDITIONS).map(co => `<option value="${escapeHtml(co.id)}">${escapeHtml(co.label)}</option>`).join('');
          picker.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:4px;">
              <select id="duelCharASelect" style="padding:7px 10px; font-size:0.82rem;">${charOpts(0)}</select>
              <select id="duelCondASelect" style="padding:4px 8px; font-size:0.72rem;">${condOpts}</select>
            </div>
            <strong style="color:var(--gold-bright);">VS</strong>
            <div style="display:flex; flex-direction:column; gap:4px;">
              <select id="duelCharBSelect" style="padding:7px 10px; font-size:0.82rem;">${charOpts(1)}</select>
              <select id="duelCondBSelect" style="padding:4px 8px; font-size:0.72rem;">${condOpts}</select>
            </div>`;
          $('duelCharASelect')?.addEventListener('change', renderSimView);
          $('duelCharBSelect')?.addEventListener('change', renderSimView);
          $('duelCondASelect')?.addEventListener('change', renderSimView);
          $('duelCondBSelect')?.addEventListener('change', renderSimView);
        }
        const a = chars.find(x => x.id === $('duelCharASelect')?.value) || chars[0];
        const b = chars.find(x => x.id === $('duelCharBSelect')?.value) || chars[1];
        const condA = $('duelCondASelect')?.value || 'normal';
        const condB = $('duelCondBSelect')?.value || 'normal';
        const sim = simulateDuel1v1(a, b, terrainId, condA, condB);
        box.innerHTML = `
          <div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:4px;">
            <span style="color:#93c5fd;">${escapeHtml(a.name)} (${sim.winRateA}%)</span>
            <span style="color:#fda4af;">${escapeHtml(b.name)} (${sim.winRateB}%)</span>
          </div>
          <div class="bar-track" style="height:10px; display:flex; overflow:hidden; margin-bottom:8px;">
            <div style="width:${sim.winRateA}%; background:linear-gradient(90deg,#3b82f6,#60a5fa);"></div>
            <div style="width:${sim.winRateB}%; background:linear-gradient(90deg,#f43f5e,#fb7185);"></div>
          </div>
          <div><b>⚖️ 경지:</b> ${escapeHtml(sim.infoA.badge)}${sim.infoA.awakening ? ` ${escapeHtml(sim.infoA.awakening.label)}` : ''}${sim.resA.label ? ` <span style="color:#6ee7b7;">${escapeHtml(sim.resA.label)}</span>` : ''} vs ${escapeHtml(sim.infoB.badge)}${sim.infoB.awakening ? ` ${escapeHtml(sim.infoB.awakening.label)}` : ''}${sim.resB.label ? ` <span style="color:#6ee7b7;">${escapeHtml(sim.resB.label)}</span>` : ''}</div>
          <div><b>⚡ 필살기 격돌:</b> ${escapeHtml(a.name)} 《${escapeHtml(sim.skillsA.primary)}》 vs ${escapeHtml(b.name)} 《${escapeHtml(sim.skillsB.primary)}》</div>
          <div><b>🌍 전장:</b> ${escapeHtml(sim.terrain.label)} · <b>🔄 상성:</b> <span style="color:var(--gold-bright);">${escapeHtml(sim.counter.label)}</span></div>
          <div><b>📊 강점/약점:</b> ${escapeHtml(a.name)} [강:${sim.diagA.strongest.name}(${sim.diagA.strongest.val}) / 약:${sim.diagA.weakest.name}(${sim.diagA.weakest.val})] · ${escapeHtml(b.name)} [강:${sim.diagB.strongest.name}(${sim.diagB.strongest.val}) / 약:${sim.diagB.weakest.name}(${sim.diagB.weakest.val})]</div>
          <div style="margin-top:5px; padding:6px 8px; border-radius:8px; background:rgba(255,255,255,0.03); font-size:0.72rem; color:var(--text-soft);">
            ${sim.battleLog.map(l => `<div>• ${escapeHtml(l)}</div>`).join('')}
          </div>
          <div style="margin-top:5px; color:#6ee7b7;">💡 ${escapeHtml(sim.summary)}</div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-top:8px;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.71rem; margin:0; cursor:pointer;">
                <input id="duelLootCheck" type="checkbox" style="width:auto;" /> 🗡️ 패자 유물 약탈
              </label>
              <button id="applyDuelAftermathBtn" type="button" class="rewrite-btn" style="padding:4px 9px; font-size:0.72rem;" title="승자 경지 +1~2성 성장 & 패자 중상 상태를 도감에 영구 반영">💥 결과 도감 반영</button>
            </div>
            <button id="injectDuelToStudioBtn" type="button" class="rewrite-btn active-ai" style="padding:5px 11px; font-size:0.75rem;">✍️ 이 1:1 대결 구도로 이번 화 집필 투입</button>
          </div>
        `;
        $('applyDuelAftermathBtn')?.addEventListener('click', async () => {
          const winner = sim.winRateA >= sim.winRateB ? a : b;
          const loser = sim.winRateA >= sim.winRateB ? b : a;
          const lootArtifact = Boolean($('duelLootCheck')?.checked);
          const aft = computeCombatAftermath(winner, loser, { lootArtifact });
          Object.assign(winner, aft.winnerPatch);
          winner.stats6 = inferRoleStats100(winner.role, winner.powerStage, winner.ability || '').stats6;
          Object.assign(loser, aft.loserPatch);
          await saveCodex(codexCache);
          renderSimView();
          showToast(aft.logText);
        });
        $('injectDuelToStudioBtn')?.addEventListener('click', () => {
          const noteEl = $('authorDirectionNote');
          if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${sim.writeDirective}` : sim.writeDirective;
          $('npcCodexModal')?.classList.add('hidden');
          showToast(`⚔️ ${a.name} vs ${b.name} 1:1 격전 구도가 작가 지시 메모에 투입되었습니다!`);
        });
      };
      $('duelMode1v1Btn')?.addEventListener('click', () => { simMode = '1v1'; if ($('duelPickerRow')) $('duelPickerRow').innerHTML = ''; renderSimView(); });
      $('duelModeRaidBtn')?.addEventListener('click', () => { simMode = 'raid'; if ($('duelPickerRow')) $('duelPickerRow').innerHTML = ''; renderSimView(); });
      $('duelModeWarBtn')?.addEventListener('click', () => { simMode = 'war'; if ($('duelPickerRow')) $('duelPickerRow').innerHTML = ''; renderSimView(); });
      $('duelTerrainSelect')?.addEventListener('change', renderSimView);
      renderSimView();
      updateMultiSummonBtn();
      return;
    }

    if (codexTab === 'graph') {
      const graphSvg = renderCodexRelationGraphSvg(codexCache.characters, 660, 380);
      wrap.innerHTML = `
        <div style="grid-column:1/-1; display:flex; flex-direction:column; gap:8px;">
          <div style="font-size:0.75rem; color:var(--text-soft);">🕸️ 인물 도감 관계도 (최대 12명 시각화 · 인물 카드의 [✏️]에서 관계를 연결하면 색상 선으로 실시간 반영됩니다)</div>
          ${graphSvg}
        </div>
      `;
      updateMultiSummonBtn();
      return;
    }

    if (codexTab === 'factions') {
      const list = codexCache.factions.filter(f =>
        !q || [f.name, f.alignment, f.territory, f.doctrine, f.summary, f.sourceTitle].join(' ').toLowerCase().includes(q)
      );
      if (!list.length) {
        wrap.innerHTML = '<div class="omen-box" style="margin:0; grid-column:1/-1;">보관된 세력이 없습니다.</div>';
        return;
      }
      wrap.innerHTML = list.map(f => {
        const avatar = f.portraitDataUrl
          ? `<img src="${escapeHtml(f.portraitDataUrl)}" alt="${escapeHtml(f.name)}" style="width:54px; height:54px; border-radius:10px; object-fit:cover; border:1px solid var(--border-gold); flex-shrink:0;" />`
          : `<div style="width:54px; height:54px; border-radius:10px; background:rgba(223,192,138,0.14); border:1px solid rgba(223,192,138,0.35); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:1.1rem; color:var(--gold-bright); flex-shrink:0;">🏛️</div>`;
        return `
          <div class="omen-box" style="margin:0; padding:10px; font-size:0.76rem; display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; gap:10px; align-items:center;">
              ${avatar}
              <div style="min-width:0; flex:1;">
                <div style="font-weight:700; font-size:0.88rem; color:var(--gold-bright);">${escapeHtml(f.name)} <span class="dna-tag" style="font-size:0.65rem;">${escapeHtml(f.alignment || '중립')}</span></div>
                <div style="font-size:0.7rem; color:var(--muted);">출처: ${escapeHtml(f.sourceTitle || '직접 등록')}${f.territory ? ` · 거점: ${escapeHtml(f.territory)}` : ''}</div>
              </div>
              <button type="button" class="rewrite-btn" data-cfac-del="${escapeHtml(f.id)}" style="padding:2px 6px; font-size:0.68rem;">🗑️</button>
            </div>
            ${f.doctrine ? `<div><b>교리/상징:</b> ${escapeHtml(f.doctrine)}</div>` : ''}
            ${f.summary ? `<div style="line-height:1.5; color:var(--text-soft);">${escapeHtml(f.summary)}</div>` : ''}
            <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:auto;">
              <button type="button" class="rewrite-btn active-ai" data-cfac-aiimg="${escapeHtml(f.id)}" style="padding:3px 7px; font-size:0.69rem;">🎨 AI 문장</button>
              <label class="rewrite-btn" style="padding:3px 7px; font-size:0.69rem; cursor:pointer; position:relative; margin:0;">
                🖼️ 이미지
                <input type="file" accept="image/*" class="sr-file-input" data-cfac-upimg="${escapeHtml(f.id)}" />
              </label>
              <button type="button" class="rewrite-btn" data-cfac-summon="${escapeHtml(f.id)}" style="padding:3px 7px; font-size:0.69rem;">✍️ 이번 화 투입</button>
            </div>
          </div>
        `;
      }).join('');

      wrap.querySelectorAll('[data-cfac-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          codexCache.factions = codexCache.factions.filter(x => x.id !== btn.dataset.cfacDel);
          await saveCodex(codexCache);
          renderNpcCodexUI();
        });
      });
      wrap.querySelectorAll('[data-cfac-aiimg]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const item = codexCache.factions.find(x => x.id === btn.dataset.cfacAiimg);
          if (!item || !wantsPicture()) return;
          const orig = btn.textContent;
          btn.disabled = true;
          btn.textContent = '🎨 생성중...';
          try {
            const artStyle = $('codexArtStyleSelect')?.value || 'webnovel';
            const res = await requestAICodexPortrait(item, 'faction', aiSettings, artStyle);
            item.portraitDataUrl = await compressImageToDataUrl(res.imageDataUrl, 256);
            await saveCodex(codexCache);
            renderNpcCodexUI();
            showToast(`🎨 '${item.name}' 세력 문장 일러스트가 생성·등록되었습니다!`);
          } catch (err) {
            showToast(`AI 이미지 생성 실패 (${err.message})`);
          } finally {
            btn.disabled = false;
            btn.textContent = orig;
          }
        });
      });
      wrap.querySelectorAll('[data-cfac-upimg]').forEach(inp => {
        inp.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          const item = codexCache.factions.find(x => x.id === inp.dataset.cfacUpimg);
          if (!file || !item) return;
          try {
            item.portraitDataUrl = await compressImageToDataUrl(file, 256);
            await saveCodex(codexCache);
            renderNpcCodexUI();
            showToast(`🖼️ '${item.name}' 세력 이미지가 등록되었습니다!`);
          } catch (err) {
            showToast(err.message || '이미지 등록 실패');
          }
        });
      });
      wrap.querySelectorAll('[data-cfac-summon]').forEach(btn => {
        btn.addEventListener('click', () => {
          const f = codexCache.factions.find(x => x.id === btn.dataset.cfacSummon);
          if (!f) return;
          const noteEl = $('authorDirectionNote');
          const line = `[도감 세력 투입: ${f.name}(${f.alignment})] ${f.summary || ''} ${f.doctrine ? `(특징: ${f.doctrine})` : ''}`.trim();
          if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n${line}` : line;
          $('npcCodexModal')?.classList.add('hidden');
          showToast(`✍️ '${f.name}' 세력 설정이 이번 화 집필 지시에 투입되었습니다!`);
        });
      });
      return;
    }

    const baseList = codexTab === 'favorites'
      ? codexCache.characters.filter(c => c.favorite)
      : codexCache.characters;
    const list = baseList.filter(c =>
      !q || [c.name, c.role, c.faction, c.appearance, c.personality, c.speechStyle, c.ability, c.secret, c.sourceTitle].join(' ').toLowerCase().includes(q)
    );
    if (!list.length) {
      wrap.innerHTML = '<div class="omen-box" style="margin:0; grid-column:1/-1;">보관된 캐릭터가 없습니다. 소설에서 페르소나를 추출하거나 [➕ 새 캐릭터 생성]으로 나만의 배우를 모아보세요!</div>';
      return;
    }

    wrap.innerHTML = list.map(c => {
      const isCast = codexCastSelected.has(c.id);
      const isEditing = codexEditingId === c.id;
      const avatar = c.portraitDataUrl
        ? `<img src="${escapeHtml(c.portraitDataUrl)}" alt="${escapeHtml(c.name)}" style="width:62px; height:62px; border-radius:12px; object-fit:cover; border:1px solid var(--border-gold); flex-shrink:0;" />`
        : `<div style="width:62px; height:62px; border-radius:12px; background:linear-gradient(135deg, rgba(157,107,255,0.22), rgba(223,192,138,0.18)); border:1px solid rgba(223,192,138,0.38); display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.3rem; color:var(--gold-bright); flex-shrink:0;">${escapeHtml(c.name.slice(0, 1))}</div>`;
      const relChips = Array.isArray(c.relations) && c.relations.length
        ? `<div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:2px;">${c.relations.map(r => `<button type="button" class="dna-tag" data-crel-del="${escapeHtml(c.id)}" data-crel-target="${escapeHtml(r.targetName)}" style="cursor:pointer; font-size:0.65rem;" title="클릭하여 관계 삭제">${escapeHtml(r.type)} ${escapeHtml(r.targetName)} ×</button>`).join('')}</div>`
        : '';
      const sc = inferRoleStats100(c.role, c.powerStage || 0, c.ability || '');
      const artApplied = applyArtifactToStats(c.powerStage || sc.powerStage, c.stats6 || sc.stats6, c.artifactId || 'none');
      const pInfo = resolvePowerStage(artApplied.effectiveStage, `${c.role} ${c.ability || ''}`);
      const pStats = artApplied.stats6;
      const charSys = detectPowerSystem(`${c.role} ${c.ability || ''} ${c.faction || ''}`);
      const artRes = evaluateArtifactResonance(c.artifactId || 'none', charSys);
      const sigSkill = generateSignatureTechniques(c, artApplied.effectiveStage, charSys);
      const condBadge = c.condition === 'injured' ? ' · <span style="color:#fda4af;">🩸 중상</span>' : '';
      const artBadge = artApplied.artifact.id !== 'none' ? ` · <span style="color:#6ee7b7;">${escapeHtml(artApplied.artifact.name)} (+${artApplied.artifact.stageBonus})${artRes.label ? ` ${escapeHtml(artRes.label)}` : ''}</span>` : '';
      const editFormHtml = isEditing
        ? `<div style="display:flex; flex-direction:column; gap:5px; padding:7px; border-radius:8px; background:rgba(255,255,255,0.04); border:1px solid rgba(223,192,138,0.3); margin:3px 0;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
              <input type="number" min="1" max="100" data-cedit-field="powerStage" value="${c.powerStage || sc.powerStage}" placeholder="⚖️ 기본 경지 (1~100)" style="font-size:0.74rem; padding:4px 6px;" />
              <select data-cedit-field="artifactId" style="font-size:0.72rem; padding:4px;">
                ${LEGENDARY_ARTIFACTS.map(a => `<option value="${escapeHtml(a.id)}" ${(c.artifactId || 'none') === a.id ? 'selected' : ''}>${escapeHtml(a.name)}${a.stageBonus ? ` (+${a.stageBonus})` : ''}</option>`).join('')}
              </select>
            </div>
            <input type="text" data-cedit-field="signatureSkill" value="${escapeHtml(c.signatureSkill || '')}" placeholder="⚡ 고유 필살기·절학·권능 (비워두면 자동 생성)" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="appearance" value="${escapeHtml(c.appearance || '')}" placeholder="👤 외형·인상 묘사" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="personality" value="${escapeHtml(c.personality || '')}" placeholder="🧠 입체 성격 묘사" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="speechStyle" value="${escapeHtml(c.speechStyle || '')}" placeholder="🗣️ 고유 말투·말버릇" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="sampleQuote" value="${escapeHtml(c.sampleQuote || '')}" placeholder="💬 대표 대사 1줄" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="ability" value="${escapeHtml(c.ability || '')}" placeholder="⚔️ 주력 능력·특기" style="font-size:0.74rem; padding:4px 6px;" />
            <input type="text" data-cedit-field="secret" value="${escapeHtml(c.secret || '')}" placeholder="🎭 숨긴 비밀·속내" style="font-size:0.74rem; padding:4px 6px;" />
            <div style="display:flex; gap:4px; align-items:center;">
              <input type="text" data-crel-input="${escapeHtml(c.id)}" placeholder="🕸️ 관계 대상 인물명" style="flex:1; font-size:0.72rem; padding:4px 6px;" />
              <select data-crel-type="${escapeHtml(c.id)}" style="font-size:0.7rem; padding:4px;">
                ${CODEX_RELATION_TYPES.map(rt => `<option value="${escapeHtml(rt)}">${escapeHtml(rt)}</option>`).join('')}
              </select>
              <button type="button" class="rewrite-btn" data-crel-add="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;">+ 관계</button>
            </div>
            <div style="display:flex; gap:5px; justify-content:flex-end;">
              <button type="button" class="rewrite-btn" data-cedit-cancel="${escapeHtml(c.id)}" style="padding:2px 8px; font-size:0.7rem;">취소</button>
              <button type="button" class="rewrite-btn active-ai" data-cedit-save="${escapeHtml(c.id)}" style="padding:2px 9px; font-size:0.7rem;">💾 저장</button>
            </div>
          </div>`
        : '';
      return `
        <div class="omen-box" data-codex-card="${escapeHtml(c.id)}" style="margin:0; padding:10px; font-size:0.75rem; display:flex; flex-direction:column; gap:5px; border-color:${isCast ? 'var(--gold-bright)' : 'rgba(255,255,255,0.12)'};">
          <div style="display:flex; gap:10px; align-items:center;">
            ${avatar}
            <div style="min-width:0; flex:1;">
              <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                <label style="display:inline-flex; align-items:center; gap:4px; margin:0; cursor:pointer;">
                  <input type="checkbox" data-cchar-cast="${escapeHtml(c.id)}" ${isCast ? 'checked' : ''} style="width:auto;" title="일괄 캐스팅 선택" />
                  <strong style="font-size:0.9rem; color:var(--gold-bright);">${escapeHtml(c.name)}</strong>
                </label>
                <span class="dna-tag" style="font-size:0.64rem;">${escapeHtml(c.role)}</span>
              </div>
              <div style="font-size:0.7rem; color:var(--muted); margin-top:2px;">🏛️ ${escapeHtml(c.faction)} · ⚖️ <b style="color:#fde68a;">${escapeHtml(pInfo.badge)}</b>${pInfo.awakening ? ` <span style="color:#c4b5fd;">${escapeHtml(pInfo.awakening.label)}</span>` : ''}${artBadge}${condBadge}</div>
              <div style="font-size:0.66rem; color:#93c5fd; margin-top:1px;">${escapeHtml(formatUnifiedStatsCompact(pStats))} · <span style="color:#fbbf24;">${escapeHtml(sigSkill.display)}</span></div>
            </div>
            <div style="display:flex; gap:3px;">
              <button type="button" class="rewrite-btn" data-cchar-edit="${escapeHtml(c.id)}" style="padding:2px 6px; font-size:0.69rem;" title="상세 묘사·관계 편집">✏️</button>
              <button type="button" class="rewrite-btn" data-cchar-fav="${escapeHtml(c.id)}" style="padding:2px 6px; font-size:0.7rem;">${c.favorite ? '⭐' : '☆'}</button>
              <button type="button" class="rewrite-btn" data-cchar-del="${escapeHtml(c.id)}" style="padding:2px 6px; font-size:0.68rem;">🗑️</button>
            </div>
          </div>
          ${editFormHtml}
          ${c.appearance ? `<div><b>👤 외형:</b> ${escapeHtml(c.appearance)}</div>` : ''}
          ${c.personality ? `<div><b>🧠 성격:</b> ${escapeHtml(c.personality)}</div>` : ''}
          ${c.speechStyle ? `<div><b>🗣️ 말투:</b> ${escapeHtml(c.speechStyle)}</div>` : ''}
          ${c.sampleQuote ? `<div style="color:var(--gold-bright); font-style:italic;">“${escapeHtml(c.sampleQuote)}”</div>` : ''}
          ${c.ability ? `<div><b>⚔️ 능력:</b> ${escapeHtml(c.ability)}</div>` : ''}
          ${c.secret ? `<div style="color:#c4b5fd;"><b>🎭 비밀:</b> ${escapeHtml(c.secret)}</div>` : ''}
          ${relChips}
          <div data-audition-box="${escapeHtml(c.id)}" class="hidden" style="margin-top:4px; padding:7px 9px; border-radius:8px; background:rgba(157,107,255,0.12); border:1px solid rgba(157,107,255,0.35); font-size:0.74rem; line-height:1.55; white-space:pre-wrap;"></div>
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:auto; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.08);">
            <button type="button" class="rewrite-btn active-ai" data-cchar-aiimg="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;">🎨 AI 초상화</button>
            <button type="button" class="rewrite-btn" data-cchar-expand="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;" title="AI가 외형·성격·말투·능력·비밀 7항목을 프로 설정집 수준으로 자동 보강">✨ 심화</button>
            <button type="button" class="rewrite-btn" data-cchar-audition="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;" title="이 캐릭터에게 한 줄 질문을 던져 실제 말투 오디션 테스트">🎤 오디션</button>
            <label class="rewrite-btn" style="padding:3px 7px; font-size:0.69rem; cursor:pointer; position:relative; margin:0;">
              🖼️ 이미지
              <input type="file" accept="image/*" class="sr-file-input" data-cchar-upimg="${escapeHtml(c.id)}" />
            </label>
            <button type="button" class="rewrite-btn" data-cchar-studio="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;">✍️ 소환</button>
            ${livingWorld10k ? `<button type="button" class="rewrite-btn" data-cchar-game="${escapeHtml(c.id)}" style="padding:3px 7px; font-size:0.69rem;">🌐 TRPG</button>` : ''}
            <button type="button" class="rewrite-btn" data-cchar-card="${escapeHtml(c.id)}" style="padding:3px 6px; font-size:0.68rem;" title="공식 캐릭터 프로필 카드(.svg) 다운로드">🪪</button>
            <button type="button" class="rewrite-btn" data-cchar-prompt="${escapeHtml(c.id)}" style="padding:3px 6px; font-size:0.68rem;" title="외형 기반 그림 생성 프롬프트 복사">📋</button>
          </div>
        </div>
      `;
    }).join('');
    updateMultiSummonBtn();

    wrap.querySelectorAll('[data-cchar-cast]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) codexCastSelected.add(cb.dataset.ccharCast);
        else codexCastSelected.delete(cb.dataset.ccharCast);
        updateMultiSummonBtn();
      });
    });
    wrap.querySelectorAll('[data-cchar-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.ccharEdit;
        codexEditingId = codexEditingId === id ? null : id;
        renderNpcCodexUI();
      });
    });
    wrap.querySelectorAll('[data-cedit-cancel]').forEach(btn => {
      btn.addEventListener('click', () => {
        codexEditingId = null;
        renderNpcCodexUI();
      });
    });
    wrap.querySelectorAll('[data-cedit-save]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.ceditSave;
        const card = wrap.querySelector(`[data-codex-card="${CSS.escape(id)}"]`);
        const item = codexCache.characters.find(x => x.id === id);
        if (!card || !item) return;
        card.querySelectorAll('[data-cedit-field]').forEach(inp => {
          if (inp.dataset.ceditField === 'powerStage') {
            const stg = Math.max(1, Math.min(100, Number(inp.value) || 15));
            item.powerStage = stg;
            item.stats6 = inferRoleStats100(item.role, stg, item.ability || '').stats6;
          } else {
            item[inp.dataset.ceditField] = inp.value.trim();
          }
        });
        item.updatedAt = new Date().toISOString();
        codexEditingId = null;
        await saveCodex(codexCache);
        renderNpcCodexUI();
        showToast(`💾 '${item.name}' 상세 설정이 저장되었습니다!`);
      });
    });
    wrap.querySelectorAll('[data-crel-add]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.crelAdd;
        const targetName = (wrap.querySelector(`[data-crel-input="${CSS.escape(id)}"]`)?.value || '').trim();
        const relType = wrap.querySelector(`[data-crel-type="${CSS.escape(id)}"]`)?.value || CODEX_RELATION_TYPES[0];
        if (!targetName) return;
        codexCache = linkCodexRelation(codexCache, id, targetName, relType);
        await saveCodex(codexCache);
        renderNpcCodexUI();
        showToast(`🕸️ '${targetName}'과(와) ${relType} 관계가 연결되었습니다!`);
      });
    });
    wrap.querySelectorAll('[data-crel-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        codexCache = removeCodexRelation(codexCache, btn.dataset.crelDel, btn.dataset.crelTarget);
        await saveCodex(codexCache);
        renderNpcCodexUI();
      });
    });

    wrap.querySelectorAll('[data-cchar-fav]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharFav);
        if (!item) return;
        item.favorite = !item.favorite;
        await saveCodex(codexCache);
        renderNpcCodexUI();
      });
    });
    wrap.querySelectorAll('[data-cchar-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        codexCache.characters = codexCache.characters.filter(x => x.id !== btn.dataset.ccharDel);
        await saveCodex(codexCache);
        renderNpcCodexUI();
      });
    });
    wrap.querySelectorAll('[data-cchar-aiimg]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharAiimg);
        if (!item || !wantsPicture()) return;
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = '🎨 그리는 중...';
        try {
          const artStyle = $('codexArtStyleSelect')?.value || 'webnovel';
          const res = await requestAICodexPortrait(item, 'character', aiSettings, artStyle);
          item.portraitDataUrl = await compressImageToDataUrl(res.imageDataUrl, 256);
          await saveCodex(codexCache);
          renderNpcCodexUI();
          showToast(`🎨 '${item.name}' AI 초상화 일러스트가 도감에 등록되었습니다!`);
        } catch (err) {
          showToast(`AI 초상화 생성 실패 (${err.message}) — 📋 프롬프트 복사나 🖼️ 직접 업로드를 이용해 보세요.`);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });
    wrap.querySelectorAll('[data-cchar-upimg]').forEach(inp => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        const item = codexCache.characters.find(x => x.id === inp.dataset.ccharUpimg);
        if (!file || !item) return;
        try {
          item.portraitDataUrl = await compressImageToDataUrl(file, 256);
          await saveCodex(codexCache);
          renderNpcCodexUI();
          showToast(`🖼️ '${item.name}' 초상화 이미지가 등록되었습니다!`);
        } catch (err) {
          showToast(err.message || '이미지 등록 실패');
        }
      });
    });
    wrap.querySelectorAll('[data-cchar-expand]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharExpand);
        if (!item) return;
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = '✨ 심화중...';
        try {
          const rich = await requestAICodexExpandLore(item, aiSettings);
          if (!rich) {
            showToast('실시간 AI 모드에서 설정 심화를 사용할 수 있습니다.');
            return;
          }
          ['appearance', 'personality', 'speechStyle', 'sampleQuote', 'ability', 'goal', 'secret'].forEach(k => {
            if (rich[k]) item[k] = String(rich[k]).trim();
          });
          item.updatedAt = new Date().toISOString();
          await saveCodex(codexCache);
          renderNpcCodexUI();
          showToast(`✨ '${item.name}' 7항목 상세 설정이 프로 설정집 수준으로 보강되었습니다!`);
        } catch (err) {
          showToast(`AI 설정 심화 실패 (${err.message})`);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    wrap.querySelectorAll('[data-cchar-audition]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharAudition);
        if (!item) return;
        const q = window.prompt(`🎤 '${item.name}'에게 던질 오디션 질문을 입력하세요:`, '당신은 누구이며, 지금 무엇을 원하시오?');
        if (q === null) return;
        const box = wrap.querySelector(`[data-audition-box="${CSS.escape(item.id)}"]`);
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = '🎤 연기중...';
        try {
          const reply = await requestAICodexAudition(item, q, aiSettings);
          if (box) {
            box.classList.remove('hidden');
            box.textContent = reply
              ? `🎤 [오디션 답변]\n${reply}`
              : `🎤 [오디션] “${item.sampleQuote || '흥, 지금은 말할 때가 아니야.'}”`;
          }
        } catch (err) {
          showToast(`오디션 실패 (${err.message})`);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    wrap.querySelectorAll('[data-cchar-card]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharCard);
        if (!item) return;
        const svg = renderCharacterProfileCardSvg(item);
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `NANIP_프로필카드_${item.name.replace(/[\\/:*?"<>|]/g, '_')}.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`🪪 '${item.name}' 공식 캐릭터 프로필 카드(.svg)가 저장되었습니다!`);
      });
    });

    wrap.querySelectorAll('[data-cchar-prompt]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = codexCache.characters.find(x => x.id === btn.dataset.ccharPrompt);
        if (!item) return;
        try {
          const artStyle = $('codexArtStyleSelect')?.value || 'webnovel';
          await navigator.clipboard.writeText(buildPortraitPrompt(item, 'character', artStyle));
          showToast(`📋 '${item.name}' 고퀄리티 초상화 프롬프트가 복사되었습니다!`);
        } catch {}
      });
    });
    wrap.querySelectorAll('[data-cchar-studio]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = codexCache.characters.find(x => x.id === btn.dataset.ccharStudio);
        if (!c) return;
        studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
          characterUpdates: [{
            name: c.name,
            status: '생존',
            note: [c.faction, c.role, c.appearance, c.ability].filter(Boolean).join(' · '),
            voice: [c.personality, c.speechStyle, c.sampleQuote ? `예:"${c.sampleQuote}"` : ''].filter(Boolean).join(' / '),
            subtext: c.secret || c.goal || ''
          }]
        });
        renderStoryBibleUI();
        saveSerialDraftToStorage();
        const noteEl = $('authorDirectionNote');
        const summonLine = `[도감 인물 소환: ${c.name} (${c.role}/${c.faction})] 외형:${c.appearance || '원작 기반'} / 성격:${c.personality || ''} / 말투:${c.speechStyle || ''} — 이번 장면에 자연스럽게 등장시키세요.`;
        if (noteEl) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n${summonLine}` : summonLine;
        $('npcCodexModal')?.classList.add('hidden');
        showToast(`✍️ '${c.name}'의 상세 묘사와 말투가 이번 화 집필실에 소환되었습니다!`);
      });
    });
    wrap.querySelectorAll('[data-cchar-game]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = codexCache.characters.find(x => x.id === btn.dataset.ccharGame);
        if (!c || !livingWorld10k || !currentState) return;
        const locs = currentWorld ? getWorldLocations(currentWorld) : [];
        const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState.locationId));
        const created = addCustomNpcTo10k(livingWorld10k, {
          name: c.name,
          role: c.role,
          faction: c.faction,
          personality: c.personality || '냉철한',
          speechStyle: c.speechStyle || '단호한 반말',
          secret: c.secret || ''
        }, curLocIdx);
        if (created && !currentState.npcs.some(n => n.name === c.name)) {
          currentState.npcs.push({
            id: `codex-npc-${c.id}`,
            name: c.name,
            role: c.role,
            faction: c.faction,
            locationId: currentState.locationId,
            trust: 50,
            isAlive: true,
            voice: `${c.personality || ''} / ${c.speechStyle || ''} ${c.sampleQuote ? `(예: "${c.sampleQuote}")` : ''}`,
            secret: c.secret || '',
            goal: c.goal || c.ability || '비밀 임무',
            knownFacts: [c.appearance, c.ability, c.secret].filter(Boolean)
          });
        }
        renderLivingWorld10kUI();
        $('npcCodexModal')?.classList.add('hidden');
        showToast(`🌐 '${c.name}' 캐릭터가 현재 TRPG 지역에 주연 NPC로 소환되었습니다!`);
      });
    });
  };

  $('codexMultiSummonBtn')?.addEventListener('click', () => {
    const selected = codexCache.characters.filter(c => codexCastSelected.has(c.id));
    if (!selected.length) return;
    studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
      characterUpdates: selected.map(c => ({
        name: c.name,
        status: '생존',
        note: [c.faction, c.role, c.appearance, c.ability].filter(Boolean).join(' · '),
        voice: [c.personality, c.speechStyle, c.sampleQuote ? `예:"${c.sampleQuote}"` : ''].filter(Boolean).join(' / '),
        subtext: c.secret || c.goal || ''
      }))
    });
    renderStoryBibleUI();
    saveSerialDraftToStorage();
    const block = buildMultiCastSummonDirective(selected);
    const noteEl = $('authorDirectionNote');
    if (noteEl && block) noteEl.value = noteEl.value.trim() ? `${noteEl.value.trim()}\n\n${block}` : block;
    codexCastSelected.clear();
    updateMultiSummonBtn();
    $('npcCodexModal')?.classList.add('hidden');
    showToast(`🎬 선택한 ${selected.length}명과 인물 관계망이 이번 화 집필실에 일괄 캐스팅되었습니다!`);
  });

  $('harvestChapterToCodexBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const text = ($('studioPrologue')?.value || '').trim();
    if (text.length < 60) {
      showToast('도감에 수집할 현재 화 본문을 60자 이상 먼저 작성해 주세요.');
      return;
    }
    const btn = $('harvestChapterToCodexBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🧲 인물 추출 중...';
    try {
      const title = $('studioTitle')?.value?.trim() || '내 연재 소설';
      let extracted = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          extracted = await requestAIStoryDnaExtraction(text, aiSettings);
        } catch {}
      }
      if (!extracted) {
        const local = analyzeNovelText(text);
        extracted = { npcs: local.npcs || [], factions: local.factions || [] };
      }
      const cur = await loadCodex();
      const merged = mergePersonaIntoCodex(cur, extracted, `${title} (제${studioCurrentChapterIdx + 1}화)`);
      await saveCodex(merged.codex);
      showToast(`🧲 이번 화에서 인물 ${merged.addedChars}명 · 세력 ${merged.addedFactions}개를 영구 도감에 수집했습니다!`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('playerBreakthroughBtn')?.addEventListener('click', async () => {
    if (!currentState || !currentWorld || isBusy) return;
    const curStage = Math.max(1, Math.min(100, Number(currentState.powerStage) || (10 + ((currentState.level || 1) - 1) * 8)));
    const bt = getBreakthroughInfo(curStage, `${currentState.originName || ''} ${currentState.roleName || ''}`);
    currentState.powerStage = bt.nextStage;
    if (livingWorld10k) {
      const locs = getWorldLocations(currentWorld);
      const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState.locationId));
      injectPlayerRumor(livingWorld10k, curLocIdx, `${currentState.playerName}이(가) ${bt.eventName}로 ${bt.nextBadge}에 도달했다는 소문`);
    }
    await handleAction(
      `[${bt.eventName} 도전] 현재 ${bt.currentBadge}의 한계를 깨부수고 ${bt.nextBadge}(으)로 대경지 돌파를 감행한다!`,
      { stat: 'ARC', dc: bt.dc, tag: 'breakthrough' }
    );
  });

  $('openCodexTopBtn')?.addEventListener('click', () => {
    renderNpcCodexUI();
    $('npcCodexModal')?.classList.remove('hidden');
  });
  $('closeNpcCodexModal')?.addEventListener('click', () => $('npcCodexModal')?.classList.add('hidden'));
  $('codexSearchInput')?.addEventListener('input', () => renderNpcCodexUI());
  document.querySelectorAll('.codex-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      codexTab = btn.dataset.ctab || 'characters';
      renderNpcCodexUI();
    });
  });
  $('codexNewCharBtn')?.addEventListener('click', () => {
    $('npcCodexModal')?.classList.add('hidden');
    openCharCreatorModal();
  });
  $('exportCodexBtn')?.addEventListener('click', async () => {
    const cur = await loadCodex();
    const json = exportCodexJson(cur);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NANIP_NPC도감_인물${cur.characters.length}_세력${cur.factions.length}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('💾 NPC·세력 도감(초상화 포함)이 백업 파일(.json)로 저장되었습니다!');
  });
  $('importCodexInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const cur = await loadCodex();
      const res = importCodexJson(text, cur);
      await saveCodex(res.codex);
      renderNpcCodexUI();
      showToast(`📂 도감 복원 완료! (인물 ${res.addedChars}명 · 세력 ${res.addedFactions}개 추가)`);
    } catch (err) {
      showToast(err.message || '도감 백업 복원에 실패했습니다.');
    }
    e.target.value = '';
  });

  $('ccAddToStudioBtn')?.addEventListener('click', () => {
    const spec = readCharCreatorSpec();
    const finalName = spec.name || generateRandomCharacterSpec().name;
    studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
      characterUpdates: [{
        name: finalName,
        status: '생존',
        note: `${spec.faction} ${spec.role} · 가치관:${spec.coreValue}`,
        voice: `${spec.personality} / ${spec.speechStyle} (말버릇 "${spec.catchphrase}")`,
        subtext: spec.secret
      }]
    });
    renderStoryBibleUI();
    saveSerialDraftToStorage();
    $('charCreatorModal')?.classList.add('hidden');
    showToast(`📚 '${finalName}' (${spec.role} · ${spec.speechStyle}) 캐릭터가 집필실 기억장부에 등록되었습니다!`);
  });

  $('ccAddToGameBtn')?.addEventListener('click', () => {
    if (!livingWorld10k) {
      showToast('게임 세계관에 입장한 상태에서 투입할 수 있습니다.');
      return;
    }
    const spec = readCharCreatorSpec();
    const locs = currentWorld ? getWorldLocations(currentWorld) : [];
    const curLocIdx = Math.max(0, locs.findIndex(l => l.id === currentState?.locationId));
    const created = addCustomNpcTo10k(livingWorld10k, spec, curLocIdx);
    if (created && currentState && !currentState.npcs.some(n => n.name === created.name)) {
      currentState.npcs.push({
        id: `npc10k-${created.id}`,
        name: created.name,
        role: created.role,
        faction: created.faction,
        locationId: currentState.locationId,
        trust: 50,
        isAlive: true,
        voice: created.voiceGuide,
        secret: created.secret,
        goal: `${created.goal} (${created.personality} · 가치관:${created.coreValue})`,
        knownFacts: [`성격·말투: ${created.voiceGuide}`, `직업: ${created.role}`, created.secret ? `비밀: ${created.secret}` : ''].filter(Boolean)
      });
    }
    renderLivingWorld10kUI();
    $('charCreatorModal')?.classList.add('hidden');
    showToast(`🌐 '${created?.name}' (${created?.role} · ${created?.speechStyle}) 캐릭터가 현재 지역에 투입되었습니다!`);
  });

  const heroAiBtn = $('heroAiBtn');
  if (heroAiBtn) {
    heroAiBtn.addEventListener('click', () => $('aiSettingsBtn').click());
  }

  const sfxBtn = $('sfxToggleBtn');
  const updateSfxUI = () => {
    const on = isSfxEnabled();
    if (sfxBtn) sfxBtn.textContent = on ? '🔊 효과음' : '🔇 음소거';
  };
  updateSfxUI();
  if (sfxBtn) {
    sfxBtn.addEventListener('click', () => {
      const next = !isSfxEnabled();
      setSfxEnabled(next);
      updateSfxUI();
      showToast(next ? '주사위 효과음이 켜졌습니다.' : '주사위 효과음이 음소거되었습니다.');
    });
  }

  const heroRollBtn = $('heroRollBtn');
  wakeEyes($('throneScene'), THRONE, [heroRollBtn]);
  if (heroRollBtn) {
    heroRollBtn.addEventListener('click', async () => {
      const n = Math.floor(Math.random() * 20) + 1;
      const fate = await playMephisto(n);
      $('heroDiceCaption').innerHTML = `<strong>D20 · ${n}</strong> “${fate.says}”`;
    });
  }

  $('closeEntryModal').addEventListener('click', closeEntryModal);
  $('entryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selectedEntryWorld) return;
    const name = $('playerNameInput').value.trim() || '이방인';
    localStorage.setItem('nanip_last_name', name);
    const state = createInitialState(selectedEntryWorld, name, selectedClass, allocatedStats);
    closeEntryModal();
    enterGame(selectedEntryWorld, state);
  });

  $('freeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('freeInput').value.trim();
    if (val) handleAction(val, null);
  });

  $('resetWorldBtn').addEventListener('click', () => {
    if (currentWorld) startAgain(currentWorld);
  });

  $('copyLogBtn').addEventListener('click', async () => {
    if (!currentWorld || !currentState) return;
    const text = exportNovelSummary(currentWorld, currentState);
    try {
      await navigator.clipboard.writeText(text);
      showToast('주사위 기록이 포함된 외전 소설 로그가 복사되었습니다!');
    } catch {
      showToast('복사에 실패했습니다. 브라우저 권한을 확인해 주세요.');
    }
  });

  $('endingCopyBtn').addEventListener('click', () => $('copyLogBtn').click());
  $('publishBookBtn').addEventListener('click', downloadPublishedNovelBook);
  $('endingPublishBookBtn').addEventListener('click', downloadPublishedNovelBook);

  // Viewer Events
  $('viewerBtn').addEventListener('click', openViewer);
  const heroViewerBtn = $('heroViewerBtn');
  if (heroViewerBtn) heroViewerBtn.addEventListener('click', openViewer);

  $('viewerFileInput').addEventListener('change', async (e) => {
    await handleViewerFileUpload(e.target.files?.[0]);
    e.target.value = '';
  });
  $('viewerEmptyFileInput').addEventListener('change', async (e) => {
    await handleViewerFileUpload(e.target.files?.[0]);
    e.target.value = '';
  });
  $('viewerChapterSelect').addEventListener('change', (e) => {
    if (!viewerBook) return;
    viewerBook.currentIndex = Number(e.target.value) || 0;
    viewerBook.pageIndex = 0;
    renderViewer();
  });
  document.querySelectorAll('.viewer-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      viewerMode = btn.dataset.vmode || 'double';
      localStorage.setItem('nanip_viewer_mode', viewerMode);
      renderViewer();
    });
  });
  $('readerCloseBookBtn')?.addEventListener('click', () => {
    stopViewerActiveTools();
    viewerBook = null;
    toggleReaderHud(false);
    renderViewer();
  });

  $('readerMiniStatus')?.addEventListener('click', () => toggleReaderHud());

  $('viewerPrevChapter').addEventListener('click', () => stepViewerPage(-1));
  $('viewerNextChapter').addEventListener('click', () => stepViewerPage(1));

  // Intuitive 3-zone tap/click on reading stage (Left 28% prev, Center 44% HUD toggle, Right 28% next)
  $('readerStage')?.addEventListener('click', (e) => {
    if (!viewerBook) return;
    if (window.getSelection()?.toString()) return;
    if (autoScrollRaf) stopViewerAutoScroll();
    if (viewerMode === 'scroll') {
      toggleReaderHud();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (ratio < 0.28) {
      toggleReaderHud(false);
      stepViewerPage(-1);
    } else if (ratio > 0.72) {
      toggleReaderHud(false);
      stepViewerPage(1);
    } else {
      toggleReaderHud();
    }
  });

  // PC Keyboard navigation (Arrows, Space, PageUp/Down, Esc)
  window.addEventListener('keydown', (e) => {
    if ($('viewerView').classList.contains('hidden') || !viewerBook) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      if (viewerMode !== 'scroll') { e.preventDefault(); toggleReaderHud(false); stepViewerPage(1); }
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      if (viewerMode !== 'scroll') { e.preventDefault(); toggleReaderHud(false); stepViewerPage(-1); }
    } else if (e.key === 'Escape') {
      toggleReaderHud();
    }
  });

  // PC Mouse Wheel page turning in 1-page / 2-page book mode
  let lastWheelTurn = 0;
  $('readerStage')?.addEventListener('wheel', (e) => {
    if (autoScrollRaf) stopViewerAutoScroll();
    if (!viewerBook || viewerMode === 'scroll') return;
    if ($('viewerArticle')?.classList.contains('hud-open')) return;
    const now = Date.now();
    if (now - lastWheelTurn < 220) return;
    if (Math.abs(e.deltaY) > 18) {
      e.preventDefault();
      lastWheelTurn = now;
      stepViewerPage(e.deltaY > 0 ? 1 : -1);
    }
  }, { passive: false });

  // Recalculate viewport-aware pagination smoothly on resize
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!viewerBook || $('viewerView').classList.contains('hidden')) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderViewer(), 180);
  });

  let touchStartX = 0;
  let touchStartY = 0;
  $('bookSpreadFrame').addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches?.[0]?.clientX || 0;
    touchStartY = e.changedTouches?.[0]?.clientY || 0;
  }, { passive: true });
  $('bookSpreadFrame').addEventListener('touchend', (e) => {
    const dx = (e.changedTouches?.[0]?.clientX || 0) - touchStartX;
    const dy = (e.changedTouches?.[0]?.clientY || 0) - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      toggleReaderHud(false);
      stepViewerPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  $('viewerSettingsToggle').addEventListener('click', () => {
    $('viewerSettingsPanel').classList.toggle('hidden');
  });
  $('viewerTtsBtn').addEventListener('click', toggleViewerTts);
  $('viewerAutoScrollBtn').addEventListener('click', toggleViewerAutoScroll);
  $('viewerZenBtn').addEventListener('click', () => {
    document.body.classList.add('viewer-zen');
    $('viewerExitZenBtn').classList.remove('hidden');
  });
  $('viewerExitZenBtn').addEventListener('click', () => {
    document.body.classList.remove('viewer-zen');
    $('viewerExitZenBtn').classList.add('hidden');
  });
  $('viewerPageSlider').addEventListener('input', (e) => {
    if (!viewerBook) return;
    stopViewerTts();
    const val = Number(e.target.value) || 0;
    if (viewerMode === 'scroll') {
      viewerBook.currentIndex = val;
      viewerBook.pageIndex = 0;
    } else {
      viewerBook.pageIndex = val;
    }
    renderViewer();
  });
  $('viewerFontSizeRange').addEventListener('input', (e) => {
    viewerFontSize = Number(e.target.value) || 17;
    localStorage.setItem('nanip_viewer_font', String(viewerFontSize));
    renderViewer();
  });
  $('viewerLineHeightRange').addEventListener('input', (e) => {
    viewerLineHeight = Number(e.target.value) || 2.0;
    localStorage.setItem('nanip_viewer_lh', String(viewerLineHeight));
    renderViewer();
  });
  $('viewerTtsRateRange').addEventListener('input', (e) => {
    viewerTtsRate = Number(e.target.value) || 1.1;
    localStorage.setItem('nanip_viewer_tts_rate', String(viewerTtsRate));
    $('vsetTtsRateVal').textContent = `${viewerTtsRate.toFixed(1)}x`;
  });
  document.querySelectorAll('.viewer-font-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      viewerFontFamily = btn.dataset.vfont || 'serif';
      localStorage.setItem('nanip_viewer_ff', viewerFontFamily);
      renderViewer();
    });
  });
  document.querySelectorAll('.viewer-margin-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      viewerMargin = btn.dataset.vmargin || 'normal';
      localStorage.setItem('nanip_viewer_margin', viewerMargin);
      renderViewer();
    });
  });
  document.querySelectorAll('.viewer-theme-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      viewerTheme = btn.dataset.vtheme || 'sepia';
      localStorage.setItem('nanip_viewer_theme', viewerTheme);
      renderViewer();
    });
  });
  window.addEventListener('wheel', () => { if (autoScrollRaf) stopViewerAutoScroll(); }, { passive: true });
  $('viewerContent').addEventListener('click', () => { if (autoScrollRaf) stopViewerAutoScroll(); });
  $('viewerNanipNowBtn').addEventListener('click', nanipFromCurrentViewerScene);
  $('viewerNanipBottomBtn').addEventListener('click', nanipFromCurrentViewerScene);
  $('viewerToStudioBtn').addEventListener('click', sendViewerBookToStudio);

  // 5-Step Library Studio Modal Events
  // Right after a deployment the previous HTML can still be served with this code, so new buttons may be missing
  for (const id of ['studioBtn', 'heroStudioBtn', 'openStudioBtn', 'adminStudioBtn']) {
    $(id)?.addEventListener('click', () => { trackToolActivity('studio', '서재 열기'); openStudioModal(); });
  }
  $('closeStudioModal').addEventListener('click', closeStudio);

  // Hidden Admin Trigger (5 clicks on footer NANIP.APP) + Admin Events
  $('adminKeyBtn')?.addEventListener('click', openAdminPage);
  let footerClicks = 0;
  let footerTimer = null;
  const footerTrigger = $('footerAdminTrigger');
  if (footerTrigger) {
    footerTrigger.addEventListener('click', () => {
      footerClicks += 1;
      clearTimeout(footerTimer);
      footerTimer = setTimeout(() => { footerClicks = 0; }, 1600);
      if (footerClicks >= 5) {
        footerClicks = 0;
        openAdminPage();
      }
    });
  }

  $('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('adminPasswordInput').value;
    const res = await verifyAdminPassword(pw.normalize('NFKC'));
    $('adminPasswordInput').value = '';
    if (!res.ok) {
      $('adminLoginError').textContent = res.error || '인증에 실패했습니다.';
      return;
    }
    $('adminLoginGate').classList.add('hidden');
    $('adminDashboard').classList.remove('hidden');
    renderAdminDashboard();
    showToast('👁️ 천리안 관리자 대시보드에 접속했습니다.');
  });

  document.querySelectorAll('.admin-range-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      adminRangeDays = Number(btn.dataset.days) || 7;
      adminSelectedDate = null;
      renderAdminDashboard();
    });
  });

  $('adminCsvBtn').addEventListener('click', () => {
    const days = getClairvoyanceRange(adminRangeDays);
    const csv = exportClairvoyanceCsv(days);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nanip-clairvoyance-${adminRangeDays}d.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('📥 천리안 통계 CSV 파일이 다운로드되었습니다.');
  });

  $('adminClearStatsBtn').addEventListener('click', () => {
    if (!window.confirm('로컬에 기록된 천리안 통계를 초기화할까요?')) return;
    clearClairvoyanceData();
    renderAdminDashboard();
    showToast('천리안 로컬 통계를 초기화했습니다.');
  });

  $('roadmapFull').addEventListener('click', () => {
    const frame = $('roadmapFrame');
    if (frame.requestFullscreen) frame.requestFullscreen().catch(() => showToast('전체 화면을 사용할 수 없습니다.'));
    else frame.style.height = frame.style.height === '95vh' ? '75vh' : '95vh';
  });

  $('adminLogoutBtn').addEventListener('click', () => {
    logoutAdminSession();
    leaveAdminScreens();
    showToast('관리자 로그아웃 완료');
  });

  $('adminCopyEnginesBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(formatEngineRegistryMarkdown());
      showToast('📋 NANIP 코어 엔진 15종 현황이 복사되었습니다!');
    } catch {
      showToast('클립보드 복사에 실패했습니다.');
    }
  });

  document.querySelectorAll('#studioStepper .step-tab').forEach(tab => {
    tab.addEventListener('click', () => updateStudioStepUI(Number(tab.dataset.step)));
  });
  $('studioPrevBtn').addEventListener('click', () => updateStudioStepUI(studioStep - 1));
  $('studioNextBtn').addEventListener('click', () => updateStudioStepUI(studioStep + 1));
  $('studioSubtitle').addEventListener('input', () => renderCoverControlsAndPreview());

  // External Novel File (.txt / .md / .zip / .rar / .epub) Upload & Full-Book Auto Persona Extraction
  $('studioNovelFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast(`📦 "${file.name}" 전권 압축 해제 및 분석 중...`);
      const imported = await importNovelFile(file);
      studioFullNovelText = imported.text;
      studioFullNovelMeta = `${imported.format} · 총 ${imported.fileCount}화 (${imported.text.length.toLocaleString()}자)`;
      studioLastSourceTitle = imported.titleSuggestion || file.name.replace(/\.[^.]+$/, '');
      $('studioSourceNovel').value = imported.text.slice(0, 25000);
      if (!$('studioTitle').value.trim()) {
        $('studioTitle').value = imported.titleSuggestion;
      }
      renderSourceHint();
      $('workProgress').textContent = `“${studioLastSourceTitle}” ${imported.text.length.toLocaleString()}자를 불러왔습니다. 누가 쓴 소설인지 고르고 추출 버튼을 눌러 주세요.`;
      showToast('소설을 불러왔습니다. 누가 쓴 소설인지 고르고 추출 버튼을 눌러 주세요.');
    } catch (err) {
      showToast(err.message || '소설 파일을 읽는 중 오류가 발생했습니다.');
    }
    e.target.value = '';
  });

  $('studioSourceNovel').addEventListener('input', () => {
    // If user manually edits/pastes into textarea, use textarea as full source
    studioFullNovelText = $('studioSourceNovel').value;
    studioFullNovelMeta = '';
    studioLastSourceTitle = '';
    renderSourceHint();
  });
  $('sourceOwner').addEventListener('change', renderSourceHint);
  $('sourceDepth').addEventListener('change', renderSourceHint);
  $('stopReadingBtn').addEventListener('click', () => workPanel.stop());
  $('personaCloudSignIn').addEventListener('click', () => $('cloudBtn').click());
  $('openWorkBookBtn').addEventListener('click', () => workPanel.open());
  $('openVaultBtn').addEventListener('click', () => vaultPanel.open('write'));
  $('scenarioVaultBtn').addEventListener('click', () => vaultPanel.open('new'));
  $('scenarioSoulBtn').addEventListener('click', openSoulBook);
  $('scenarioHeartBtn').addEventListener('click', showHeartBook);
  $('closeVault').addEventListener('click', () => vaultPanel.close());
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-keep-lived]') || !isOpen(currentState)) return;
    $('earthModal').classList.add('hidden');
    vaultPanel.askLived(livedOf(currentState));
  });
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-vault-game]') || !isOpen(currentState)) return;
    $('earthModal').classList.add('hidden');
    vaultPanel.open('game', guestRoom(currentState), guestKeys(currentState));
  });
  $('codexToWorkBook').addEventListener('click', () => { $('npcCodexModal').classList.add('hidden'); workPanel.open(); });
  $('closeWorkBook').addEventListener('click', () => $('workBookModal').classList.add('hidden'));

  $('extractPersonaBtn').addEventListener('click', async () => {
    const raw = cleanNovel(studioFullNovelText || $('studioSourceNovel').value).trim();
    if (!raw) {
      showToast('먼저 외부 소설 파일을 불러오거나 본문을 붙여넣어 주세요.');
      return;
    }
    if (workPanel.isBusy()) return showToast('다른 소설을 읽고 있습니다. 끝난 뒤에 눌러 주세요.');
    const own = $('sourceOwner').value === 'own';

    // What was read once is never paid for twice
    const known = await workPanel.find(raw).catch(() => null);
    const budget = chosenBudget();
    if (known && hasEntries(known) && (budget ? known.paidFor >= budget && hasCraft(known) : isRead(known) && $('sourceDepth').value === 'full') && !$('cumulativeLearnCheck')?.checked && loadSavedPersonas().some(p => p.sourceTitle === known.title)) {
      await workPanel.file({ title: known.title, text: raw, own });
      $('workProgress').textContent = '이미 끝까지 읽은 소설이라 저장된 것을 열었습니다. AI를 쓰지 않았습니다.';
      showToast('이미 읽은 소설입니다. 저장된 것을 열었습니다.');
      return workPanel.open({ show: { work: known.id, group: 'story' } });
    }

    const btn = $('extractPersonaBtn');
    const localPersona = extractPersonaFromNovel(raw);
    const localDna = analyzeNovelText(raw);
    let aiDna = null;
    let aiErrorReason = '';

    if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
      btn.disabled = true;
      btn.textContent = '✨ 전권 AI 정밀 추출 중...';
      const card = $('extractedPersonaCard');
      if (card) {
        card.innerHTML = `<strong>✨ AI 전권 Story DNA 정밀 분석 중...</strong><div style="margin-top:6px; color:var(--text-soft);">전권(${raw.length.toLocaleString()}자)에서 세계관 법칙 · 문체 DNA · 주요 세력(성향/설명) · 등장인물(성격/목표)을 추출하고 있습니다. (약 10~15초 소요)</div>`;
      }
      try {
        aiDna = await requestAIStoryDnaExtraction(raw, aiSettings);
      } catch (err) {
        aiErrorReason = err.message || '서버 연결 오류';
      } finally {
        btn.disabled = false;
        btn.textContent = '🔍 소설에서 페르소나 추출';
      }
    } else {
      aiErrorReason = 'AI 설정이 데모 모드로 되어 있습니다 (상단 AI 설정에서 실시간 AI 선택)';
    }

    if (aiErrorReason && aiSettings.mode !== 'demo' && (!budget || aiTrouble(aiErrorReason).stop)) {
      // Counting words finds no people and no story, so nothing is saved in place of what the AI would have read
      const { stop, text } = aiTrouble(aiErrorReason);
      const title = studioLastSourceTitle || $('studioTitle').value.trim() || newPersonaTitle();
      const kept = await workPanel.file({ title, text: raw, own }).catch(() => null);
      const next = kept ? ' 소설은 작품 도감에 넣어 두었습니다. AI가 다시 되면 추출 버튼을 한 번 더 눌러 주세요.' : '';
      $('extractedPersonaCard').innerHTML = `<strong>추출하지 못했습니다</strong><p>${escapeHtml(text)}${next}</p><p class="field-help">전에 뽑아 둔 페르소나는 그대로 있습니다.</p>`;
      $('workProgress').textContent = text;
      showToast(text);
      if (kept && !stop && $('sourceDepth').value === 'full') workPanel.read(kept);
      return;
    }

    const mergedFactions = Array.isArray(aiDna?.factions) && aiDna.factions.length ? aiDna.factions : budget ? [] : localPersona.factions;
    const mergedFactionNames = (mergedFactions || []).map(f => typeof f === 'string' ? f : f.name).filter(Boolean);
    const mergedNpcs = Array.isArray(aiDna?.npcs) && aiDna.npcs.length ? aiDna.npcs : budget ? [] : localPersona.npcs;
    const covLabel = aiDna?._coverageLabel
      ? `${studioFullNovelMeta ? studioFullNovelMeta + ' → ' : ''}${aiDna._coverageLabel}`
      : `로컬 전권 분석 (${raw.length.toLocaleString()}자)`;

    const prevPersona = studioExtractedPersona;
    const isCumulative =
      Boolean($('cumulativeLearnCheck')?.checked) &&
      prevPersona &&
      !prevPersona.label.startsWith('미추출');

    const everything = {
      ...localPersona,
      source: 'own',
      isAiExtracted: Boolean(aiDna),
      aiModelUsed: aiDna?._modelUsed || '',
      aiErrorReason,
      pov: aiDna?.pov || localPersona.pov,
      mood: aiDna?.mood || localPersona.mood,
      styleGuide: aiDna?.styleGuide || localPersona.styleGuide,
      worldRules: aiDna?.worldRules || '',
      glossary: Array.isArray(aiDna?.glossary) ? aiDna.glossary : [],
      protagonist: aiDna?.protagonist?.name ? aiDna.protagonist : null,
      writingTraits: Array.isArray(aiDna?.writingTraits) ? aiDna.writingTraits : [],
      styleRules: Array.isArray(aiDna?.styleRules) ? aiDna.styleRules : [],
      coverageLabel: covLabel,
      label: `${aiDna?.mood || localPersona.mood} · ${aiDna?.pov || localPersona.pov}${aiDna ? ' (AI 정밀)' : ''}`,
      factions: mergedFactions,
      npcs: mergedNpcs
    };

    // Of somebody else's novel only the style goes on; the rest stays in the work book
    const freshPersona = own ? everything : styleOnly(everything);

    const firstLineTitle = (raw.split(/\n/)[0] || '').replace(/^제?\s*\d+\s*[화장권편부]\s*/, '').trim();
    const inferredPasteTitle = firstLineTitle.length >= 2 && firstLineTitle.length <= 24 ? firstLineTitle : '';
    const titleHint =
      studioLastSourceTitle ||
      inferredPasteTitle ||
      everything.protagonist?.name ||
      $('studioTitle').value.trim() ||
      newPersonaTitle();
    freshPersona.sourceTitle = titleHint;

    const work = await workPanel.file({ title: titleHint, text: raw, own, quick: fromQuickLook({ ...everything, skills: aiDna?.skills }) })
      .catch(() => { showToast('이 브라우저에 작품 도감을 저장하지 못했습니다.'); return null; });
    if (work) {
      $('workProgress').textContent = !hasEntries(work) ? '훑어보기에서는 이름을 찾지 못했습니다. ‘끝까지 정밀하게’로 읽으면 더 찾습니다.' : `작품 도감에 인물 ${work.people.length} · 세력 ${work.factions.length} · 능력 ${work.skills.length}개를 담았습니다.`;
      freshPersona.workId = work.id;
      if ($('sourceDepth').value === 'full' && aiDna) workPanel.read(work);
    }

    if (isCumulative) {
      let fused = mergePersonasLocal([prevPersona, freshPersona]);
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          const aiFuse = await requestAIPersonaFusion([prevPersona, freshPersona], aiSettings);
          if (aiFuse) {
            fused = {
              ...fused,
              isAiExtracted: true,
              aiModelUsed: aiFuse._modelUsed || fused.aiModelUsed,
              pov: aiFuse.pov || fused.pov,
              mood: aiFuse.mood || fused.mood,
              styleGuide: aiFuse.styleGuide || fused.styleGuide,
              synergySummary: aiFuse.synergySummary || '',
              fusionRecipe: Array.isArray(aiFuse.fusionRecipe) ? aiFuse.fusionRecipe : [],
              writingTraits: aiFuse.writingTraits?.length ? aiFuse.writingTraits : fused.writingTraits,
              styleRules: aiFuse.styleRules?.length ? aiFuse.styleRules : fused.styleRules,
              worldRules: aiFuse.worldRules || fused.worldRules
            };
          }
        } catch {}
      }
      studioExtractedPersona = fused;
      const saved = savePersonaToMemory(studioExtractedPersona, fused.sourceTitle);
      if (saved) studioExtractedPersona = saved;
      if ($('cumulativeLearnCheck')) $('cumulativeLearnCheck').checked = false;
      showToast(`🧬 기존 페르소나에 새 소설이 누적 융합되었습니다! (${fused.sourceBooks.length}권 통합)`);
    } else {
      studioExtractedPersona = freshPersona;
      const saved = savePersonaToMemory(studioExtractedPersona, titleHint);
      if (saved) studioExtractedPersona = saved;
    }
    if (work && budget && aiSettings.mode !== 'demo') {
      if (isCumulative) learnFrom.set(work.id, { memoryId: studioExtractedPersona.memoryId, craft: prevPersona.craft }); else learnFrom.delete(work.id);
      workPanel.readWithin(work, budget, 20); // the look above took part of the money
    }
    refreshLibraryWorks();
    resetStudioInjectSelection();

    $('studioPov').value = studioExtractedPersona.pov;
    renderSavedPersonaVaultSelect();
    renderExtractedPersonaCard();
    renderMemoryInjectPicker();

    // Auto-register extracted protagonist, detailed NPCs & factions into Permanent Codex (v4.2.0)
    if (own) loadCodex().then(async (curCodex) => {
      const merged = mergePersonaIntoCodex(curCodex, studioExtractedPersona, titleHint);
      if (merged.addedChars > 0 || merged.addedFactions > 0) {
        await saveCodex(merged.codex);
        showToast(`📇 영구 도감에 상세 인물 ${merged.addedChars}명 · 세력 ${merged.addedFactions}개가 자동 등록되었습니다!`);
      }
    }).catch(() => {});

    if (own && $('autoFillFromNovel').checked) {
      const dna = aiDna ? { ...localDna, ...aiDna, factions: mergedFactionNames, npcs: mergedNpcs } : localDna;
      planNote.change(() => {
        if (!$('studioRules').value.trim()) $('studioRules').value = studioExtractedPersona.worldRules || '';
        if (!$('studioPremise').value.trim()) $('studioPremise').value = dna.premise || '';
        if (!$('studioFate').value.trim()) $('studioFate').value = dna.originalFate || '';
        $('studioRegions').value = (dna.regions || []).join(', ');
        $('studioFactions').value = mergedFactionNames.join(', ');
        $('studioNpcs').value = (mergedNpcs || []).map(n => `${n.name}:${n.role || '주요 인물'}:${n.faction || '무소속'}`).join(', ');
        if (!$('studioPrologue').value.trim()) $('studioPrologue').value = raw.slice(0, 1200);
        const genreOption = `${dna.genreTheme}|${dna.genreLabel}`;
        const selectEl = $('studioGenre');
        if ([...selectEl.options].some(o => o.value === genreOption)) {
          selectEl.value = genreOption;
        }
      });
      showToast(aiDna ? '✨ AI 정밀 Story DNA 추출 완료!' : '🧬 정밀 문체·인물·세력 추출 완료!');
    } else {
      showToast(budget && workPanel.isBusy() ? '문체와 인물을 자세히 뽑고 있습니다. 화면을 켜 두세요.' : aiDna ? '✨ AI 정밀 문체·인물·세력 추출 완료!' : '🧬 정밀 문체·인물·세력 추출 완료!');
    }
  });

  const STARTER_PLANS = [
    {
      title: '붉은 달의 마도 제국',
      genre: 'fantasy|FANTASY',
      premise: '멸망 예언이 떨어진 제국 황궁, 저주받은 황녀를 살리기 위해 이방인이 난입한다.',
      regions: '황궁 광장, 마탑 지하, 검은 숲, 성당 회랑',
      npcs: '아리아:저주받은 황녀, 레온:근위대장, 카시우스:마탑주',
      fate: '원작 타임라인: 자정이 되면 반란군이 황궁 성문을 돌파한다.'
    },
    {
      title: '천마객잔의 마지막 밤',
      genre: 'murim|MARTIAL ARTS',
      premise: '정파와 사파의 밀사가 한 객잔에 모인 밤, 천하를 뒤집을 비급이 모습을 드러낸다.',
      regions: '천마객잔, 대나무 숲, 암시장 골목, 화산 절벽',
      npcs: '연화:혈교 소교주, 청운:화산 장문인, 백면:정보상',
      fate: '원작 타임라인: 두 시진 뒤 객잔이 불길에 휩싸이며 정사대전이 터진다.'
    },
    {
      title: '네오-서울 2099 : 강철과 성좌',
      genre: 'fantasy|OMNIVERSE',
      premise: '외계 성좌의 축복을 받은 무림인과 폭주 AI가 공존하는 사이버 도시 생존기.',
      regions: '강남 공중 광장, 지하 코어 시장, 궤도 엘리베이터, 구 서울역',
      npcs: '제로:각성 안드로이드, 서진:차원 검객, 베가:외계 통신관',
      fate: '원작 타임라인: 30분 뒤 도시 방어막이 해제되며 궤도 폭격이 시작된다.'
    }
  ];
  let planIdx = 0;
  $('autoPlanBtn').addEventListener('click', () => {
    if (studioScenario && !window.confirm('시나리오의 제목과 소개가 다른 이야기의 예시로 바뀝니다. 계속할까요?')) return;
    const p = STARTER_PLANS[planIdx % STARTER_PLANS.length];
    planIdx += 1;
    planNote.change(() => {
      $('studioTitle').value = p.title;
      $('studioGenre').value = p.genre;
      $('studioPremise').value = p.premise;
      $('studioRegions').value = p.regions;
      $('studioNpcs').value = p.npcs;
      $('studioFate').value = p.fate;
    });
    showToast(`🎲 기획 초안 《${p.title}》이 채워졌습니다!`);
  });

  $('savedPersonaSelect').addEventListener('change', (e) => {
    const id = e.target.value;
    if (!id) return;
    const found = loadSavedPersonas().find(p => p.memoryId === id);
    if (!found) return;
    studioExtractedPersona = found;
    resetStudioInjectSelection();
    $('studioPov').value = found.pov || '3인칭';
    renderSavedPersonaVaultSelect();
    renderExtractedPersonaCard();
    renderMemoryInjectPicker();
    showToast(`🧠 기억된 페르소나 《${found.sourceTitle || found.label}》을 불러왔습니다!`);
  });

  $('deleteSavedPersonaBtn').addEventListener('click', () => {
    const id = $('savedPersonaSelect').value;
    if (!id || !confirm(DELETE_PERSONA)) return;
    deleteSavedPersona(id);
    const remain = loadSavedPersonas();
    studioExtractedPersona = remain[0] || extractPersonaFromNovel('');
    resetStudioInjectSelection();
    renderSavedPersonaVaultSelect();
    renderExtractedPersonaCard();
    renderMemoryInjectPicker();
    showToast('선택한 기억 페르소나를 삭제했습니다.');
  });

  $('toggleFusionPanelBtn')?.addEventListener('click', () => {
    $('personaFusionPanel')?.classList.toggle('hidden');
  });

  $('exportPersonaVaultBtn')?.addEventListener('click', () => {
    const list = loadSavedPersonas();
    if (!list.length) {
      showToast('백업할 저장된 페르소나가 아직 없습니다.');
      return;
    }
    const json = exportPersonaVaultJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NANIP_페르소나보관함_${list.length}권.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`💾 저장된 페르소나 ${list.length}권이 백업 파일(.json)로 저장되었습니다!`);
  });

  $('importPersonaVaultInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importPersonaVaultJson(text);
      if (res.personas[0]) {
        studioExtractedPersona = res.personas[0];
        resetStudioInjectSelection();
      }
      renderSavedPersonaVaultSelect();
      renderExtractedPersonaCard();
      renderMemoryInjectPicker();
      showToast(`📂 페르소나 ${res.added}권을 보관함으로 불러왔습니다! (총 ${res.total}권)`);
    } catch (err) {
      showToast(err.message || '페르소나 백업 파일 복원에 실패했습니다.');
    }
    e.target.value = '';
  });

  $('runPersonaFusionBtn')?.addEventListener('click', async () => {
    const checkedIds = [...document.querySelectorAll('#fusionCheckboxList input[type="checkbox"]:checked')].map(el => el.value);
    if (checkedIds.length < 2) {
      showToast('조합할 페르소나를 2개 이상 선택해 주세요.');
      return;
    }
    const all = loadSavedPersonas();
    const targets = checkedIds.map(id => all.find(p => p.memoryId === id)).filter(Boolean);
    if (targets.length < 2) return;
    const mixPlan = targets.map(p => {
      const m = studioFusionMixState.get(p.memoryId) || { role: 'auto', weight: 50 };
      return { memoryId: p.memoryId, role: m.role || 'auto', weight: Number(m.weight) || 50 };
    });

    const btn = $('runPersonaFusionBtn');
    const customName = ($('fusionMasterName')?.value || '').trim();
    btn.disabled = true;
    btn.textContent = '✨ 맞춤 조합 융합 중...';
    try {
      let fused = mergePersonasLocal(targets, customName);
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          const aiFuse = await requestAIPersonaFusion(targets, aiSettings, mixPlan);
          if (aiFuse) {
            fused = {
              ...fused,
              isAiExtracted: true,
              aiModelUsed: aiFuse._modelUsed || fused.aiModelUsed,
              pov: aiFuse.pov || fused.pov,
              mood: aiFuse.mood || fused.mood,
              styleGuide: aiFuse.styleGuide || fused.styleGuide,
              synergySummary: aiFuse.synergySummary || '',
              fusionRecipe: Array.isArray(aiFuse.fusionRecipe) ? aiFuse.fusionRecipe : [],
              writingTraits: aiFuse.writingTraits?.length ? aiFuse.writingTraits : fused.writingTraits,
              styleRules: aiFuse.styleRules?.length ? aiFuse.styleRules : fused.styleRules,
              worldRules: aiFuse.worldRules || fused.worldRules
            };
          }
        } catch (err) {
          showToast(`AI 융합 요약 실패 → 로컬 통합 융합 적용 (${err.message})`);
        }
      }
      const saved = savePersonaToMemory(fused, fused.sourceTitle);
      studioExtractedPersona = saved || fused;
      resetStudioInjectSelection();
      $('studioPov').value = studioExtractedPersona.pov;
      if ($('fusionMasterName')) $('fusionMasterName').value = '';
      $('personaFusionPanel')?.classList.add('hidden');
      renderSavedPersonaVaultSelect();
      renderExtractedPersonaCard();
      renderMemoryInjectPicker();
      showToast(`👑 ${targets.length}권의 맞춤 비율이 결합된 완전체 페르소나가 생성되었습니다!`);
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ 선택한 비율로 조합 생성';
    }
  });

  let studioWriteAbortFlag = false;
  let studioCustomActs = null;
  $('aiChainStopBtn')?.addEventListener('click', () => {
    studioWriteAbortFlag = true;
    showToast('⏹️ 현재 막이 끝나는 대로 연쇄 집필을 중지합니다.');
  });

  $('aiBeatSheetBtn')?.addEventListener('click', async () => {
    const d = getStudioDraftData();
    const btn = $('aiBeatSheetBtn');
    const box = $('beatSheetBox');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🗺️ 설계도 구상 중...';
    try {
      let sheet = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          sheet = await requestAIBeatSheetPlan(d, aiSettings, buildInjectOptions('draft'));
        } catch (err) {
          showToast(`설계도 생성 실패 (${err.message})`);
        }
      }
      if (!sheet?.acts?.length) {
        sheet = {
          episodeTitle: `제${studioCurrentChapterIdx + 1}화 새로운 국면`,
          foreshadowingToWeave: '숨겨진 배후의 단서 암시',
          acts: ACT_BLUEPRINTS_10K.slice(0, 4).map(a => ({ actNo: a.actNo, label: a.label, plan: a.instruction }))
        };
      }
      if (box) {
        box.classList.remove('hidden');
        box.innerHTML = `
          <div class="plot-cards-head">
            <span>🗺️ 4막 장면 설계도 (원하는 막을 직접 수정한 뒤 바로 집필하세요!)</span>
            <button id="closeBeatSheetBtn" type="button" class="rewrite-btn" style="padding:1px 7px; font-size:0.7rem;">닫기</button>
          </div>
          ${sheet.foreshadowingToWeave ? `<div style="font-size:0.74rem; color:var(--gold-bright); margin-bottom:6px;">🧩 반영 복선: ${escapeHtml(sheet.foreshadowingToWeave)}</div>` : ''}
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${sheet.acts.slice(0, 4).map((a, idx) => `
              <div>
                <div style="font-size:0.72rem; font-weight:700; color:#e9d5ff; margin-bottom:2px;">${escapeHtml(a.label || `${idx + 1}막`)}</div>
                <textarea id="beatActInput_${idx}" rows="2" class="free-input" style="width:100%; font-size:0.78rem; padding:6px 8px;">${escapeHtml(a.plan || '')}</textarea>
              </div>
            `).join('')}
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">
            <button id="runFromBeatSheetBtn" type="button" class="btn btn-primary" style="flex:0 0 auto; padding:7px 14px; font-size:0.8rem;">🚀 이 설계도대로 집필 시작</button>
          </div>
        `;
        $('closeBeatSheetBtn')?.addEventListener('click', () => { box.classList.add('hidden'); studioCustomActs = null; });
        $('runFromBeatSheetBtn')?.addEventListener('click', async () => {
          const editedActs = [0, 1, 2, 3].map(idx => ({
            ...ACT_BLUEPRINTS_10K[idx],
            instruction: ($('beatActInput_' + idx)?.value || ACT_BLUEPRINTS_10K[idx].instruction).trim()
          }));
          if (sheet.episodeTitle && $('studioChapterTitle') && /^제\d+화$/.test($('studioChapterTitle').value.trim())) {
            $('studioChapterTitle').value = `제${studioCurrentChapterIdx + 1}화 ${sheet.episodeTitle}`;
            syncCurrentChapterFromDom();
          }
          studioCustomActs = [...editedActs, ACT_BLUEPRINTS_10K[4]];
          box.classList.add('hidden');
          const summaryDirective = editedActs.map(a => `[${a.label}] ${a.instruction}`).join(' / ');
          await runStudioAiWrite('draft', summaryDirective);
          studioCustomActs = null;
        });
      }
      showToast('🗺️ 4막 설계도가 준비되었습니다! 수정 후 [🚀 이 설계도대로 집필 시작]을 눌러주세요.');
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  async function runStudioAiWrite(mode = 'draft', directiveOverride = '') {
    const d = getStudioDraftData();
    const curChapterText = $('studioPrologue').value.trim();
    const chapterDraft = { ...d, prologue: curChapterText };
    const isContinue = mode === 'continue';
    if (isContinue && !curChapterText) {
      showToast('먼저 앞부분 본문을 쓰거나 [✨ AI 집필]로 초안을 만들어 주세요.');
      return;
    }
    const opts = buildInjectOptions(mode, directiveOverride);
    const useLiveAi = aiSettings.mode === 'byok' || aiSettings.mode === 'server';
    const isEpic10k = !isContinue && opts.draftLength === 'epic10k' && useLiveAi;

    const btn = isContinue ? $('aiContinueSceneBtn') : $('aiDraftWriteBtn');
    const origLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = isEpic10k ? '🔥 1만 자 연쇄 집필 중...' : isContinue ? '➕ 이어쓰는 중...' : '✨ 집필 중...';
    studioWriteAbortFlag = false;

    try {
      pushStudioUndoSnapshot();
      if (isEpic10k) {
        const bar = $('aiChainStatusBar');
        const barText = $('aiChainStatusText');
        if (bar) bar.classList.remove('hidden');
        let accText = '';
        const chNo = studioCurrentChapterIdx + 1;

        const blueprints = studioCustomActs || ACT_BLUEPRINTS_10K;
        for (let i = 0; i < blueprints.length; i++) {
          if (studioWriteAbortFlag) break;
          // Act 5 is an automatic bonus act only if we haven't reached 10,000 chars yet
          if (i === 4 && accText.length >= 10000) break;

          const act = blueprints[i];
          if (barText) {
            barText.textContent = `🎬 제${chNo}화 [${act.label}] 집필 중... (현재 ${accText.length.toLocaleString()} / 10,000자)`;
          }
          const actOpts = {
            ...opts,
            mode: i === 0 ? 'draft' : 'continue',
            actPlan: act
          };
          const actDraft = { ...chapterDraft, prologue: accText.slice(-1800) };
          let chunk = null;
          try {
            chunk = await requestAIDraftPrologue(actDraft, aiSettings, actOpts);
          } catch (err) {
            showToast(`⚠️ ${act.label} 집필 중 오류 (${err.message}) — 지금까지 작성된 ${accText.length.toLocaleString()}자를 유지합니다.`);
            break;
          }
          if (!chunk) break;
          accText = accText ? `${accText}\n\n${chunk.trim()}` : chunk.trim();
          $('studioPrologue').value = accText;
          syncCurrentChapterFromDom();
          renderStudioChaptersUI();
          saveSerialDraftToStorage();
        }
        if (bar) bar.classList.add('hidden');
        if (accText) {
          showToast(`🔥 제${chNo}화 연쇄 집필 완료! (총 ${accText.length.toLocaleString()}자)`);
        }
        return;
      }

      let text = null;
      if (useLiveAi) {
        try {
          text = await requestAIDraftPrologue(chapterDraft, aiSettings, opts);
        } catch (err) {
          showToast(`⚠️ 실시간 AI 집필 실패 (${err.message}) — 다시 한 번 눌러주세요.`);
          return;
        }
        if (!text) {
          showToast('⚠️ AI 응답이 비어 있습니다. 다시 한 번 눌러주세요.');
          return;
        }
        if (opts.selfReflection) {
          btn.textContent = '🧠 자가 비평 2단 퇴고 중...';
          try {
            const polished = await requestAISelfReflectionPolish(text, chapterDraft, aiSettings);
            if (polished && polished.length >= text.length * 0.6) text = polished;
          } catch {}
        }
      } else {
        text = generateDraftPrologue(chapterDraft);
      }
      $('studioPrologue').value = isContinue
        ? `${curChapterText}\n\n${text.trim()}`
        : text;
      syncCurrentChapterFromDom();
      renderStudioChaptersUI();
      saveSerialDraftToStorage();
      const injectedCount =
        (opts.includeProtagonist ? 1 : 0) + opts.selectedFactions.length + opts.selectedNpcs.length;
      const extraMsg = injectedCount > 0 ? ` (선택한 설정 ${injectedCount}개 투입 반영!)` : '';
      const chNo = studioCurrentChapterIdx + 1;
      showToast(
        isContinue
          ? `➕ 제${chNo}화 다음 장면이 이어졌습니다!${extraMsg}`
          : `✨ 제${chNo}화 AI 집필이 완료되었습니다! (${text.length.toLocaleString()}자)${extraMsg}`
      );
    } finally {
      if ($('aiChainStatusBar')) $('aiChainStatusBar').classList.add('hidden');
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }

  $('aiDraftWriteBtn').addEventListener('click', () => runStudioAiWrite('draft'));
  $('aiContinueSceneBtn').addEventListener('click', () => runStudioAiWrite('continue'));

  document.querySelectorAll('.write-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      studioWriteMode = btn.dataset.wmode === 'direct' ? 'direct' : 'ai';
      updateWriteModeUI();
      if (studioWriteMode === 'direct') $('studioPrologue')?.focus();
    });
  });

  $('directContinueAiBtn')?.addEventListener('click', () => runStudioAiWrite('continue'));
  $('directPolishAiBtn')?.addEventListener('click', () => {
    document.querySelector('.rewrite-btn[data-rewrite="style"]')?.click();
  });

  $('authorGoalTarget')?.addEventListener('change', () => updateAuthorMetrics());

  // ===== v4.1.0 TRPG Narrative Length Preference =====
  const trpgLenSel = $('trpgNarrativeLength');
  if (trpgLenSel) {
    const savedLen = localStorage.getItem('nanip_trpg_len');
    if (savedLen && ['novel', 'epic', 'fast'].includes(savedLen)) trpgLenSel.value = savedLen;
    trpgLenSel.addEventListener('change', (e) => {
      localStorage.setItem('nanip_trpg_len', e.target.value);
      showToast(`📖 TRPG 턴 분량이 '${e.target.options[e.target.selectedIndex]?.text}'(으)로 설정되었습니다.`);
    });
  }

  const darkSel = $('trpgDarkness');
  if (darkSel) {
    const show = () => { darkSel.value = playerDarkness(); darkSel.title = DARKNESS[darkSel.value].about; };
    show();
    darkSel.addEventListener('change', () => {
      const level = darkSel.value;
      if (DARKNESS[level].adult && localStorage.getItem('nanip_adult') !== 'yes') {
        if (!window.confirm('‘처절함’은 잘려 나간 몸과 끔찍한 시신까지 그립니다.\n만 19세 이상이신가요? 성인만 고를 수 있습니다.')) { show(); return; }
        localStorage.setItem('nanip_adult', 'yes');
      }
      localStorage.setItem('nanip_dark', level);
      show();
      showToast(`어둠의 세기: ${DARKNESS[level].label}. ${DARKNESS[level].about} 다음 장면부터 바뀝니다.`);
    });
  }

  // ===== v4.0.0 Mobile TRPG 3-Tab Switcher =====
  document.querySelectorAll('#mobileGameTabs .mgtab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.gtab || 'story';
      const gv = $('gameView');
      if (gv) gv.dataset.mobileTab = target;
      document.querySelectorAll('#mobileGameTabs .mgtab').forEach(b => {
        b.classList.toggle('active', b.dataset.gtab === target);
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // ===== v4.0.0 Pro Writer Comfort Toolbar (Punctuation, Font/Theme, Auto-Format, Voice Dictation, Zen Mode) =====
  let editorFontPx = Number(localStorage.getItem('nanip_editor_font_px')) || 16;
  let editorSerif = localStorage.getItem('nanip_editor_serif') !== '0';
  let editorPaper = localStorage.getItem('nanip_editor_paper') === '1';

  const applyEditorComfortPrefs = () => {
    const ta = $('studioPrologue');
    if (!ta) return;
    ta.style.fontSize = `${editorFontPx}px`;
    ta.classList.toggle('serif-font', editorSerif);
    ta.classList.toggle('paper-theme', editorPaper);
    if ($('editorFontFamilyBtn')) $('editorFontFamilyBtn').textContent = editorSerif ? '명조' : '고딕';
    if ($('editorThemeBtn')) $('editorThemeBtn').textContent = editorPaper ? '🌙 다크' : '📜 종이';
  };
  applyEditorComfortPrefs();

  $('editorFontMinus')?.addEventListener('click', () => {
    editorFontPx = Math.max(13, editorFontPx - 1);
    localStorage.setItem('nanip_editor_font_px', String(editorFontPx));
    applyEditorComfortPrefs();
  });
  $('editorFontPlus')?.addEventListener('click', () => {
    editorFontPx = Math.min(24, editorFontPx + 1);
    localStorage.setItem('nanip_editor_font_px', String(editorFontPx));
    applyEditorComfortPrefs();
  });
  $('editorFontFamilyBtn')?.addEventListener('click', () => {
    editorSerif = !editorSerif;
    localStorage.setItem('nanip_editor_serif', editorSerif ? '1' : '0');
    applyEditorComfortPrefs();
  });
  $('editorThemeBtn')?.addEventListener('click', () => {
    editorPaper = !editorPaper;
    localStorage.setItem('nanip_editor_paper', editorPaper ? '1' : '0');
    applyEditorComfortPrefs();
  });

  const PUNCT_INSERTS = {
    quote: { open: '“', close: '”' },
    single: { open: '‘', close: '’' },
    ellipsis: { open: '……', close: '' },
    dash: { open: '—', close: '' },
    bracket: { open: '「', close: '」' },
    scene: { open: '\n\n* * *\n\n', close: '' }
  };
  document.querySelectorAll('#writerComfortBar [data-punct]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ta = $('studioPrologue');
      const spec = PUNCT_INSERTS[btn.dataset.punct];
      if (!ta || !spec) return;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      const selected = ta.value.slice(start, end);
      const inserted = `${spec.open}${selected}${spec.close}`;
      ta.value = ta.value.slice(0, start) + inserted + ta.value.slice(end);
      const nextCaret = selected ? start + inserted.length : start + spec.open.length;
      ta.focus();
      ta.setSelectionRange(nextCaret, nextCaret);
      syncCurrentChapterFromDom();
      updateAuthorMetrics();
    });
  });

  $('editorAutoFormatBtn')?.addEventListener('click', () => {
    const ta = $('studioPrologue');
    if (!ta || !ta.value.trim()) {
      showToast('정리할 본문이 없습니다.');
      return;
    }
    pushStudioUndoSnapshot();
    ta.value = formatWebNovelParagraphs(ta.value);
    syncCurrentChapterFromDom();
    renderStudioChaptersUI();
    saveSerialDraftToStorage();
    showToast('🧹 대사 앞뒤 줄바꿈과 웹소설 문단 간격을 깔끔하게 정리했습니다!');
  });

  let voiceRec = null;
  let isVoiceRecording = false;
  $('editorVoiceBtn')?.addEventListener('click', () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('이 브라우저에서는 음성 받아쓰기를 지원하지 않습니다. (Chrome 권장)');
      return;
    }
    const btn = $('editorVoiceBtn');
    if (isVoiceRecording && voiceRec) {
      voiceRec.stop();
      return;
    }
    voiceRec = new SpeechRec();
    voiceRec.lang = 'ko-KR';
    voiceRec.continuous = true;
    voiceRec.interimResults = false;
    voiceRec.onstart = () => {
      isVoiceRecording = true;
      btn.classList.add('voice-recording');
      btn.textContent = '⏹️ 녹음 중...';
      showToast('🎤 말씀하시면 커서 위치에 실시간으로 소설이 입력됩니다.');
    };
    voiceRec.onresult = (ev) => {
      const ta = $('studioPrologue');
      if (!ta) return;
      let spoken = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) spoken += ev.results[i][0].transcript;
      }
      if (!spoken.trim()) return;
      const pos = ta.selectionEnd ?? ta.value.length;
      const spacer = pos > 0 && !/\s$/.test(ta.value.slice(0, pos)) ? ' ' : '';
      ta.value = ta.value.slice(0, pos) + spacer + spoken.trim() + ta.value.slice(pos);
      const nextPos = pos + spacer.length + spoken.trim().length;
      ta.setSelectionRange(nextPos, nextPos);
      syncCurrentChapterFromDom();
      updateAuthorMetrics();
      saveSerialDraftToStorage();
    };
    voiceRec.onerror = () => {
      isVoiceRecording = false;
      btn.classList.remove('voice-recording');
      btn.textContent = '🎤 말로 쓰기';
    };
    voiceRec.onend = () => {
      isVoiceRecording = false;
      btn.classList.remove('voice-recording');
      btn.textContent = '🎤 말로 쓰기';
    };
    voiceRec.start();
  });

  const setEditorZen = (on) => {
    document.body.classList.toggle('editor-zen-active', Boolean(on));
    $('exitEditorZenBtn')?.classList.toggle('hidden', !on);
    if (on) $('studioPrologue')?.focus();
  };
  $('editorZenBtn')?.addEventListener('click', () => setEditorZen(!document.body.classList.contains('editor-zen-active')));
  $('exitEditorZenBtn')?.addEventListener('click', () => setEditorZen(false));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('editor-zen-active')) {
      setEditorZen(false);
    }
  });

  $('undoChapterBtn')?.addEventListener('click', () => {
    if (studioIsBusy()) return;
    const snap = studioUndoStack.pop();
    if (!snap) return;
    if (studioChapters[snap.chapterIdx]) {
      studioCurrentChapterIdx = snap.chapterIdx;
      studioChapters[snap.chapterIdx].content = snap.content;
      renderStudioChaptersUI();
      saveSerialDraftToStorage();
    }
    updateUndoBtnUI();
    showToast('↩️ 이전 원고 상태로 안전하게 되돌렸습니다.');
  });

  $('directHintSentencesBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const text = $('studioPrologue')?.value || '';
    const btn = $('directHintSentencesBtn');
    const box = $('sentenceHintsBox');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '💡 힌트 생성 중...';
    try {
      let res = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          res = await requestAINextSentenceHints(text, getStudioDraftData(), aiSettings);
        } catch {}
      }
      const hints = res?.hints?.length
        ? res.hints
        : [
            { kind: '행동·묘사', text: '차가운 공기가 폐부를 찔렀다. 손끝에 감기는 묵직한 감각이 묘한 긴장감을 불러일으켰다.' },
            { kind: '인물 대사', text: '"여기서 물러설 생각이었다면 애초에 발을 들이지도 않았어."' },
            { kind: '긴장·반전', text: '바로 그 순간, 어둠 너머에서 낯익은 발소리가 천천히 가까워지기 시작했다.' }
          ];
      if (box) {
        box.classList.remove('hidden');
        box.innerHTML = `
          <div class="plot-cards-head">
            <span>💡 클릭하면 현재 문장 바로 뒤에 쏙 들어갑니다</span>
            <button id="closeHintsBoxBtn" type="button" class="rewrite-btn" style="padding:1px 7px; font-size:0.7rem;">닫기</button>
          </div>
          <div class="plot-cards-grid">
            ${hints.slice(0, 3).map((h, i) => `
              <button type="button" class="plot-card" data-hint-idx="${i}">
                <span class="plot-card-type">${escapeHtml(h.kind || `힌트 ${i + 1}`)}</span>
                <span class="plot-card-pitch">${escapeHtml(h.text || '')}</span>
              </button>
            `).join('')}
          </div>
        `;
        $('closeHintsBoxBtn')?.addEventListener('click', () => box.classList.add('hidden'));
        box.querySelectorAll('.plot-card[data-hint-idx]').forEach(card => {
          card.addEventListener('click', () => {
            const h = hints[Number(card.dataset.hintIdx)];
            if (!h?.text) return;
            pushStudioUndoSnapshot();
            const ta = $('studioPrologue');
            const cur = ta.value.trimEnd();
            ta.value = cur ? `${cur}\n\n${h.text}` : h.text;
            syncCurrentChapterFromDom();
            renderStudioChaptersUI();
            saveSerialDraftToStorage();
            box.classList.add('hidden');
            ta.focus();
            showToast('💡 선택한 문장이 본문에 추가되었습니다!');
          });
        });
      }
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('auditConsistencyBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const ch = studioChapters[studioCurrentChapterIdx];
    const text = (ch?.content || '').trim();
    if (!text) {
      showToast('먼저 검수할 본문을 쓰거나 AI 집필을 실행해 주세요.');
      return;
    }
    const btn = $('auditConsistencyBtn');
    const box = $('consistencyAuditBox');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🔍 개연성·모순 분석 중...';
    try {
      const localAudit = runLocalConsistencyAudit(text, studioStoryBible);
      let aiAudit = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          aiAudit = await requestAIConsistencyAudit(text, studioStoryBible, getStudioDraftData(), aiSettings);
        } catch {}
      }
      const overall = aiAudit?.overallScore ?? localAudit.score;
      const mergedIssues = [...(localAudit.issues || []), ...(aiAudit?.issues || [])];
      const scoresRow = aiAudit?.scores
        ? `<div style="color:var(--gold-bright);">개연성 ${aiAudit.scores.causality} · 긴장감 ${aiAudit.scores.tension} · 문체 ${aiAudit.scores.style} · 설정 일관성 ${aiAudit.scores.consistency}</div>`
        : '';
      const issuesHtml = mergedIssues.length
        ? mergedIssues.map(it => `<div class="bible-row"><span>${it.severity === 'error' ? '🚨' : '⚠️'} <b>${escapeHtml(it.title)}</b> — ${escapeHtml(it.detail)}${it.fix ? ` <i>(해결: ${escapeHtml(it.fix)})</i>` : ''}</span></div>`).join('')
        : '<div class="bible-row"><span>✅ 설정 모순이나 치명적 개연성 오류가 발견되지 않았습니다!</span></div>';
      const strengthsHtml = aiAudit?.strengths?.length
        ? `<div style="margin-top:4px; color:#6ee7b7;">👍 강점: ${aiAudit.strengths.map(s => escapeHtml(s)).join(' / ')}</div>`
        : '';

      if (box) {
        box.classList.remove('hidden');
        const autoFixBtnHtml = mergedIssues.length
          ? `<button id="autoFixAuditBtn" type="button" class="rewrite-btn active-ai" style="padding:2px 9px; font-size:0.72rem;">✨ 지적된 문제 AI 원클릭 자동 수정</button>`
          : '';
        box.innerHTML = `
          <div class="story-memory-head">
            <span>🔍 Story Brain 검수 리포트 — 종합 ${overall}점 / 100점</span>
            <div style="display:flex; gap:6px; align-items:center;">
              ${autoFixBtnHtml}
              <button id="closeAuditBoxBtn" type="button" class="rewrite-btn" style="padding:1px 7px; font-size:0.7rem;">닫기</button>
            </div>
          </div>
          ${scoresRow}
          ${issuesHtml}
          ${strengthsHtml}
        `;
        $('closeAuditBoxBtn')?.addEventListener('click', () => box.classList.add('hidden'));
        $('autoFixAuditBtn')?.addEventListener('click', async () => {
          const fixBtn = $('autoFixAuditBtn');
          fixBtn.disabled = true;
          fixBtn.textContent = '✨ 모순·문체 자동 수정 중...';
          try {
            pushStudioUndoSnapshot();
            const fixed = await requestAIAutoFixFromAudit(text, mergedIssues, getStudioDraftData(), aiSettings);
            if (!fixed) {
              showToast('실시간 AI 모드에서 자동 수정을 사용할 수 있습니다.');
              return;
            }
            $('studioPrologue').value = fixed;
            syncCurrentChapterFromDom();
            renderStudioChaptersUI();
            saveSerialDraftToStorage();
            box.classList.add('hidden');
            showToast('✨ 검수 지적 사항이 모두 반영되어 자동 수정되었습니다! (마음에 안 들면 ↩️ 되돌리기 가능)');
          } catch (err) {
            showToast(`자동 수정 실패 (${err.message})`);
          } finally {
            fixBtn.disabled = false;
            fixBtn.textContent = '✨ 지적된 문제 AI 원클릭 자동 수정';
          }
        });
      }
      showToast(`🔍 설정 모순·개연성 검수 완료! (종합 ${overall}점)`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('studioPrologue').addEventListener('input', () => {
    syncCurrentChapterFromDom();
    renderChapterLength();
    updateAuthorMetrics();
    saveSerialDraftToStorage();
  });

  $('studioChapterTitle')?.addEventListener('input', () => {
    syncCurrentChapterFromDom();
    saveSerialDraftToStorage();
  });

  // In a scenario, the plan fields and the cover are saved as they change too
  $('studioForm').addEventListener('input', e => {
    if (studioScenario && !e.target.closest('[data-pane="3"]')) saveSerialDraftToStorage();
  });

  $('addChapterBtn')?.addEventListener('click', () => {
    if (studioIsBusy()) return;
    syncCurrentChapterFromDom();
    if (studioScenario) {
      saveSerialDraftToStorage();
      const group = studioChapters[studioCurrentChapterIdx].group.split(':');
      reloadScenarioChapters(studioScenario.addScene(group[0] === 'scene' ? Number(group[1]) : null));
      showToast('새 장면을 만들었습니다. 장소와 선택지는 시나리오 편집에서 정해 주세요.');
      return;
    }
    const nextNo = studioChapters.length + 1;
    studioChapters.push({ title: `제${nextNo}화`, content: '' });
    studioCurrentChapterIdx = nextNo - 1;
    renderStudioChaptersUI();
    saveSerialDraftToStorage();
    showToast(`📑 제${nextNo}화가 추가되었습니다! [✨ AI 집필]을 누르면 이전 화와 기억장부를 이어서 집필합니다.`);
  });

  $('deleteChapterBtn')?.addEventListener('click', () => {
    if (studioIsBusy()) return;
    syncCurrentChapterFromDom();
    if (studioScenario) {
      const { key, title } = studioChapters[studioCurrentChapterIdx];
      saveSerialDraftToStorage();
      if (key.startsWith('scene:')) {
        const [, a, s] = key.split(':').map(Number);
        if (studioScenario.removeScene(a, s)) reloadScenarioChapters(`scene:${a}:${Math.max(0, s - 1)}`);
      } else if (window.confirm(`‘${title}’ 글을 비울까요?`)) {
        pushStudioUndoSnapshot();
        studioChapters[studioCurrentChapterIdx].content = '';
        renderStudioChaptersUI();
        saveSerialDraftToStorage();
      }
      return;
    }
    const chNo = studioCurrentChapterIdx + 1;
    const ch = studioChapters[studioCurrentChapterIdx];
    if (studioChapters.length <= 1) {
      if (!window.confirm('1화만 남아 있습니다. 현재 제1화의 본문을 깨끗하게 비울까요?')) return;
      studioChapters[0].content = '';
      studioStoryBible.chapterSummaries = studioStoryBible.chapterSummaries.filter(s => s.chapterNo !== 1);
      renderStudioChaptersUI();
      renderStoryBibleUI();
      saveSerialDraftToStorage();
      showToast('🧹 제1화 본문을 비웠습니다.');
      return;
    }
    if (!window.confirm(`제${chNo}화 (${ch?.title || `제${chNo}화`})를 삭제할까요?`)) return;
    studioChapters.splice(studioCurrentChapterIdx, 1);
    studioStoryBible.chapterSummaries = studioStoryBible.chapterSummaries
      .filter(s => s.chapterNo !== chNo)
      .map(s => (s.chapterNo > chNo ? { ...s, chapterNo: s.chapterNo - 1 } : s));
    studioCurrentChapterIdx = Math.min(studioCurrentChapterIdx, studioChapters.length - 1);
    renderStudioChaptersUI();
    renderStoryBibleUI();
    saveSerialDraftToStorage();
    showToast(`🗑️ 제${chNo}화가 삭제되었습니다. (남은 회차: ${studioChapters.length}화)`);
  });

  document.querySelectorAll('.desk-switch button').forEach(b => b.addEventListener('click', () => showDesk(b.dataset.desk)));
  const foldTools = (folded) => {
    $('studioStep3Pane').classList.toggle('tools-folded', folded);
    $('toggleWideEditorBtn').textContent = folded ? '도구 펼치기' : '도구 접기';
  };
  foldTools(localStorage.getItem('nanip_desk_tools') === 'folded');
  $('toggleWideEditorBtn').addEventListener('click', () => {
    const folded = !$('studioStep3Pane').classList.contains('tools-folded');
    foldTools(folded);
    localStorage.setItem('nanip_desk_tools', folded ? 'folded' : 'open');
  });

  $('copyChapterBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const ch = studioChapters[studioCurrentChapterIdx];
    if (!ch?.content?.trim()) {
      showToast('복사할 본문이 없습니다.');
      return;
    }
    try {
      await navigator.clipboard.writeText(`${ch.title}\n\n${ch.content.trim()}`);
      showToast(`📋 ${ch.title} 본문(${ch.content.length.toLocaleString()}자)이 복사되었습니다!`);
    } catch {
      showToast('클립보드 복사에 실패했습니다.');
    }
  });

  $('syncChapterMemoryBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const ch = studioChapters[studioCurrentChapterIdx];
    if (!ch?.content?.trim()) {
      showToast('먼저 현재 회차 본문을 작성하거나 AI 집필을 실행해 주세요.');
      return;
    }
    const btn = $('syncChapterMemoryBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🧠 기억 정리 중...';
    try {
      let extracted = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          extracted = await requestAIChapterMemorySync(
            studioCurrentChapterIdx + 1,
            ch.title,
            ch.content,
            studioStoryBible,
            aiSettings
          );
        } catch (err) {
          showToast(`AI 기억 정리 실패 → 기본 요약으로 저장 (${err.message})`);
        }
      }
      if (!extracted) {
        extracted = {
          summary: ch.content.trim().slice(0, 90).replace(/\n+/g, ' ') + '...',
          characterUpdates: [],
          newForeshadowing: [],
          resolvedClues: []
        };
      }
      studioStoryBible = mergeChapterMemoryIntoBible(
        studioStoryBible,
        studioCurrentChapterIdx + 1,
        ch.title,
        extracted
      );
      renderStoryBibleUI();
      saveSerialDraftToStorage();
      if ($('storyBiblePanel')) $('storyBiblePanel').open = true;
      showToast(`✅ 제${studioCurrentChapterIdx + 1}화 핵심 사건·인물 상태·복선이 장편 기억장부에 저장되었습니다!`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('betaReaderBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const text = ($('studioPrologue')?.value || '').trim();
    if (!text) {
      showToast('먼저 베타 독자에게 보여줄 본문을 작성하거나 AI 집필을 실행해 주세요.');
      return;
    }
    const btn = $('betaReaderBtn');
    const box = $('betaReaderBox');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '👀 독자 반응 수집 중...';
    try {
      let data = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          data = await requestAIBetaReaders(text, getStudioDraftData(), aiSettings);
        } catch (err) {
          showToast(`베타 독자 시뮬레이션 실패 (${err.message})`);
        }
      }
      if (!data?.readers?.length) {
        showToast('실시간 AI 모드에서 베타 독자 반응을 확인할 수 있습니다.');
        return;
      }
      if (box) {
        box.classList.remove('hidden');
        const stars = (n) => '⭐'.repeat(Math.max(1, Math.min(5, Math.round(Number(n) || 4))));
        box.innerHTML = `
          <div class="plot-cards-head">
            <span>👀 가상 베타 독자 3인 반응 — 평균 ${Number(data.avgRating || 4.2).toFixed(1)}점 · 절단신공 ${data.cliffhangerScore || 80}점</span>
            <button id="closeBetaReaderBtn" type="button" class="rewrite-btn" style="padding:1px 7px; font-size:0.7rem;">닫기</button>
          </div>
          <div class="plot-cards-grid">
            ${data.readers.slice(0, 3).map(r => `
              <div class="plot-card" style="cursor:default;">
                <span class="plot-card-type">${escapeHtml(r.persona || '독자')} · ${stars(r.rating)}</span>
                <span class="plot-card-pitch">“${escapeHtml(r.comment || '')}”</span>
                ${r.dropoffRisk && r.dropoffRisk !== '없음' ? `<span class="plot-card-hook" style="color:#fca5a5;">⚠️ 아쉬운 점: ${escapeHtml(r.dropoffRisk)}</span>` : ''}
              </div>
            `).join('')}
          </div>
          ${data.nextEpisodeHookTip ? `<div style="margin-top:6px; font-size:0.74rem; color:#6ee7b7;">💡 다음 화 클릭률 팁: ${escapeHtml(data.nextEpisodeHookTip)}</div>` : ''}
        `;
        $('closeBetaReaderBtn')?.addEventListener('click', () => box.classList.add('hidden'));
      }
      showToast('👀 베타 독자 3인의 솔직한 반응이 도착했습니다!');
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('bibleAddCharBtn')?.addEventListener('click', () => {
    const name = ($('bibleAddCharName')?.value || '').trim();
    const status = $('bibleAddCharStatus')?.value || '생존';
    const note = ($('bibleAddCharNote')?.value || '').trim();
    const voice = ($('bibleAddCharVoice')?.value || '').trim();
    if (!name) return;
    studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
      characterUpdates: [{ name, status, note, voice }]
    });
    if ($('bibleAddCharName')) $('bibleAddCharName').value = '';
    if ($('bibleAddCharNote')) $('bibleAddCharNote').value = '';
    if ($('bibleAddCharVoice')) $('bibleAddCharVoice').value = '';
    renderStoryBibleUI();
    saveSerialDraftToStorage();
  });

  $('bibleAddPinBtn')?.addEventListener('click', () => {
    const text = ($('bibleAddPinInput')?.value || '').trim();
    if (!text) return;
    if (!studioStoryBible.canonPins.includes(text)) {
      studioStoryBible.canonPins.push(text);
    }
    if ($('bibleAddPinInput')) $('bibleAddPinInput').value = '';
    renderStoryBibleUI();
    saveSerialDraftToStorage();
    showToast('📌 영구 고정 설정(Canon Pin)이 등록되었습니다.');
  });

  $('exportSerialJsonBtn')?.addEventListener('click', () => {
    syncCurrentChapterFromDom();
    const title = $('studioTitle')?.value?.trim() || 'nanip-serial';
    const json = serializeProjectBackup({
      title,
      chapters: studioChapters,
      storyBible: studioStoryBible,
      persona: studioExtractedPersona,
      scenario: studioScenario?.current()
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[\\/:*?"<>|]/g, '_')}_${studioChapters.length}화_장편백업.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`💾 총 ${studioChapters.length}화 원고와 기억장부가 백업 파일(.json)로 저장되었습니다!`);
  });

  $('importSerialJsonInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseProjectBackup(text);
      if (studioIsBusy()) return;
      if (studioScenario) {
        saveSerialDraftToStorage();
        if (!restored.scenario && !window.confirm(`소설 백업입니다. ${restored.chapters.length}화를 장면 순서대로 넣을까요? 지금 장면 글은 바뀝니다.`)) return;
        if (restored.scenario && !window.confirm('지금 시나리오 전체를 백업으로 바꿀까요?')) return;
        const next = structuredClone(restored.scenario || studioScenario.current());
        const poured = restored.scenario ? 0 : pourNovel(next, restored.chapters);
        studioStoryBible = normalizeStoryBible(restored.storyBible);
        replaceStudioScenario(next, 'scene:0:0');
        showToast(restored.scenario ? '백업에서 시나리오를 되살렸습니다.' : `${restored.chapters.length}화 가운데 ${poured}화를 장면에 넣었습니다.`);
        return;
      }
      if (restored.title && $('studioTitle')) $('studioTitle').value = restored.title;
      studioChapters = restored.chapters;
      studioCurrentChapterIdx = studioChapters.length - 1;
      studioStoryBible = normalizeStoryBible(restored.storyBible);
      if (restored.persona && !restored.persona.label?.startsWith('미추출')) {
        const saved = savePersonaToMemory(restored.persona, restored.persona.sourceTitle || restored.title);
        studioExtractedPersona = saved || restored.persona;
        renderSavedPersonaVaultSelect();
        renderExtractedPersonaCard();
        renderMemoryInjectPicker();
      }
      renderStudioChaptersUI();
      renderStoryBibleUI();
      saveSerialDraftToStorage();
      showToast(`📂 백업 복원 완료! (총 ${studioChapters.length}화 · 기억장부 및 페르소나 복구)`);
    } catch (err) {
      showToast(err.message || '백업 파일 복원에 실패했습니다.');
    } finally {
      e.target.value = '';
    }
  });

  $('bibleAddClueBtn')?.addEventListener('click', () => {
    const text = ($('bibleAddClueInput')?.value || '').trim();
    if (!text) return;
    studioStoryBible = mergeChapterMemoryIntoBible(studioStoryBible, studioCurrentChapterIdx + 1, '', {
      newForeshadowing: [text]
    });
    if ($('bibleAddClueInput')) $('bibleAddClueInput').value = '';
    renderStoryBibleUI();
    saveSerialDraftToStorage();
  });

  $('aiSuggestPlotsBtn').addEventListener('click', async () => {
    const d = getStudioDraftData();
    const btn = $('aiSuggestPlotsBtn');
    const box = $('plotSuggestionsBox');
    btn.disabled = true;
    btn.textContent = '💡 전개 구상 중...';
    try {
      let plan = null;
      if (aiSettings.mode === 'byok' || aiSettings.mode === 'server') {
        try {
          plan = await requestAIPlotSuggestions(d, aiSettings, buildInjectOptions('continue'));
        } catch (err) {
          showToast(`AI 전개 추천 실패 (${err.message})`);
        }
      }
      if (!plan?.branches?.length) {
        plan = {
          summaryUpdate: d.prologue.trim() ? d.prologue.trim().slice(0, 60) + '...' : '새로운 사건의 막이 열렸다.',
          foreshadowing: ['숨겨진 배후의 존재'],
          branches: [
            { type: '액션·충돌', title: '예상치 못한 기습', pitch: '적대 세력의 선봉대가 갑자기 나타나 정면 충돌이 벌어진다.', hook: '압도적인 위기 속 반격의 실마리' },
            { type: '반전·음모', title: '숨겨진 배신자의 흔적', pitch: '현장에서 아군 내부의 배신을 암시하는 결정적 증거를 발견한다.', hook: '믿었던 인물이 적이 되는 순간' },
            { type: '인물·심리', title: '위험한 동맹 제안', pitch: '이해관계가 얽힌 핵심 인물이 비밀 거래를 제안하며 갈등이 깊어진다.', hook: '선택에 따라 운명이 갈리는 거래' }
          ]
        };
      }
      studioStoryMemory = mergeStoryMemory(studioStoryMemory, plan);
      renderStoryMemoryBar();

      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="plot-cards-head">
          <span>💡 AI 공동작가 추천 — 원하는 전개를 클릭하면 바로 집필합니다</span>
          <button id="closePlotBoxBtn" type="button" class="rewrite-btn" style="padding:2px 7px; font-size:0.7rem;">닫기</button>
        </div>
        <div class="plot-cards-grid">
          ${plan.branches.slice(0, 3).map((b, i) => `
            <button type="button" class="plot-card" data-plot-idx="${i}">
              <span class="plot-card-type">${escapeHtml(b.type || `방향 ${i + 1}`)}</span>
              <span class="plot-card-title">${escapeHtml(b.title || '')}</span>
              <span class="plot-card-pitch">${escapeHtml(b.pitch || '')}</span>
              ${b.hook ? `<span class="plot-card-hook">⚡ ${escapeHtml(b.hook)}</span>` : ''}
            </button>
          `).join('')}
        </div>
      `;
      $('closePlotBoxBtn')?.addEventListener('click', () => box.classList.add('hidden'));
      box.querySelectorAll('.plot-card').forEach(card => {
        card.addEventListener('click', async () => {
          const b = plan.branches[Number(card.dataset.plotIdx)];
          if (!b) return;
          const dir = `[${b.type}] ${b.title}: ${b.pitch} (긴장/반전 포인트: ${b.hook || ''})`;
          box.classList.add('hidden');
          const mode = $('studioPrologue').value.trim() ? 'continue' : 'draft';
          await runStudioAiWrite(mode, dir);
        });
      });
      showToast('💡 3가지 다음 전개와 복선 기억이 준비되었습니다!');
    } finally {
      btn.disabled = false;
      btn.textContent = '💡 다음 전개 3갈래';
    }
  });

  $('compareStyleBtn')?.addEventListener('click', () => {
    const box = $('compareStyleBox');
    const want = studioExtractedPersona?.craft?.numbers;
    const text = $('studioPrologue').value;
    box.classList.remove('hidden');
    if (!want) { box.textContent = '견줄 문체가 없습니다. 1. 페르소나에서 소설의 문체를 먼저 뽑아 주세요.'; return; }
    if (text.trim().length < 300) { box.textContent = '글이 300자보다 길어야 견줄 수 있습니다.'; return; }
    const notes = compareStyle(want, text);
    box.innerHTML = notes.length ? `<b>뽑은 문체와 다른 곳 ${notes.length}가지</b><ul>${notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}</ul><p class="field-help">‘🖋️ 원작 문체’를 누르면 이 점을 함께 고칩니다.</p>` : '문장 길이, 대사, 끝맺음이 뽑은 문체와 비슷합니다.';
  });

  document.querySelectorAll('.rewrite-btn[data-rewrite]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ta = $('studioPrologue');
      const full = ta.value;
      if (!full.trim()) {
        showToast('먼저 퇴고할 소설 본문을 쓰거나 [✨ AI 집필]을 눌러주세요.');
        return;
      }
      const mode = btn.dataset.rewrite;
      const start = ta.selectionStart ?? 0;
      const end = ta.selectionEnd ?? 0;
      const hasSelection = end > start && full.slice(start, end).trim().length >= 10;
      const targetStart = hasSelection ? start : Math.max(0, full.length - 1200);
      const targetEnd = hasSelection ? end : full.length;
      const targetText = full.slice(targetStart, targetEnd);

      const origLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = '✍️ 퇴고 중...';
      try {
        const d = getStudioDraftData();
        const extra = {
          contextBefore: full.slice(Math.max(0, targetStart - 300), targetStart),
          contextAfter: full.slice(targetEnd, Math.min(full.length, targetEnd + 300)),
          povCharacter: ($('studioPovLockInput')?.value || '').trim(),
          notes: mode === 'style' ? compareStyle(studioExtractedPersona?.craft?.numbers, targetText) : []
        };
        const rewritten = await requestAIRewriteText(targetText, mode, d, aiSettings, extra);
        if (!rewritten) {
          showToast('실시간 AI 모드에서만 편집자 퇴고를 사용할 수 있습니다.');
          return;
        }
        pushStudioUndoSnapshot();
        ta.value = full.slice(0, targetStart) + rewritten + full.slice(targetEnd);
        syncCurrentChapterFromDom();
        renderStudioChaptersUI();
        saveSerialDraftToStorage();
        ta.focus();
        ta.setSelectionRange(targetStart, targetStart + rewritten.length);
        showToast(hasSelection ? '🪄 선택한 구간이 정밀 수술되었습니다! (되돌리기 가능)' : '✍️ 최근 장면이 프로 편집자 스타일로 퇴고되었습니다!');
      } catch (err) {
        showToast(`AI 퇴고 실패 (${err.message})`);
      } finally {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    });
  });

  $('costStakesCheck')?.addEventListener('change', (e) => {
    studioAuthorImprint.costAndStakes = Boolean(e.target.checked);
    saveAuthorImprint(studioAuthorImprint);
  });
  $('subtextModeCheck')?.addEventListener('change', (e) => {
    studioAuthorImprint.subtextMode = Boolean(e.target.checked);
    saveAuthorImprint(studioAuthorImprint);
  });
  $('addBannedWordBtn')?.addEventListener('click', () => {
    const val = ($('bannedWordInput')?.value || '').trim();
    if (!val) return;
    if (!studioAuthorImprint.bannedWords.includes(val)) {
      studioAuthorImprint.bannedWords.push(val);
      saveAuthorImprint(studioAuthorImprint);
      renderAuthorImprintUI();
      updateAuthorMetrics();
      showToast(`🚫 "${val}" 표현을 내 금지어 사전에 등록했습니다.`);
    }
    if ($('bannedWordInput')) $('bannedWordInput').value = '';
  });
  $('imprintSelectionBtn')?.addEventListener('click', () => {
    const ta = $('studioPrologue');
    const full = ta?.value || '';
    const start = ta?.selectionStart ?? 0;
    const end = ta?.selectionEnd ?? 0;
    const picked = (end > start ? full.slice(start, end) : full.slice(-400)).trim();
    if (picked.length < 25) {
      showToast('내 필체로 각인할 문단을 25자 이상 작성하거나 드래그해 선택해 주세요.');
      return;
    }
    studioAuthorImprint.signatureSamples = [picked.slice(0, 420), ...studioAuthorImprint.signatureSamples].slice(0, 3);
    saveAuthorImprint(studioAuthorImprint);
    renderAuthorImprintUI();
    showToast('🧬 작가님 고유의 문체 샘플이 각인되었습니다! 다음 AI 집필부터 최우선 반영됩니다.');
  });

  $('deAiPolishBtn')?.addEventListener('click', async () => {
    const ta = $('studioPrologue');
    const full = ta?.value || '';
    if (!full.trim()) {
      showToast('먼저 교정할 소설 본문을 쓰거나 [✨ AI 집필]을 눌러주세요.');
      return;
    }
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const hasSelection = end > start && full.slice(start, end).trim().length >= 15;
    const targetStart = hasSelection ? start : Math.max(0, full.length - 3500);
    const targetEnd = hasSelection ? end : full.length;
    const targetText = full.slice(targetStart, targetEnd);
    const beforeReport = analyzeHumanScore(targetText, studioAuthorImprint.bannedWords);

    const btn = $('deAiPolishBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '🧬 AI 냄새 제거 중...';
    try {
      const polished = await requestAIDeAiPolish(targetText, beforeReport, getStudioDraftData(), aiSettings, studioAuthorImprint);
      if (!polished) {
        showToast('실시간 AI 모드에서만 De-AI 인간미 교정을 사용할 수 있습니다.');
        return;
      }
      pushStudioUndoSnapshot();
      ta.value = full.slice(0, targetStart) + polished + full.slice(targetEnd);
      syncCurrentChapterFromDom();
      renderStudioChaptersUI();
      saveSerialDraftToStorage();
      ta.focus();
      ta.setSelectionRange(targetStart, targetStart + polished.length);
      const afterReport = analyzeHumanScore(polished, studioAuthorImprint.bannedWords);
      showToast(`🧬 인간미 교정 완료! (${beforeReport.humanScore}점 → ${afterReport.humanScore}점)`);
    } catch (err) {
      showToast(`De-AI 교정 실패 (${err.message})`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  const renderEndingGalleryModal = () => {
    const items = loadEndingGallery();
    const badge = $('endingGalleryCountBadge');
    if (badge) badge.textContent = `${items.length} / ${TOTAL_ENDING_COMBINATIONS.toLocaleString()} 수집`;

    // Hidden Secret Endings Trophy Bar (v3.7.0)
    const secBar = $('endingSecretsBar');
    if (secBar) {
      const unlockedCodes = new Set(items.map(i => i.endingCode));
      if (currentState && currentWorld) {
        const curSec = evaluateGameDestiny(currentState, currentWorld, livingWorld10k).secretEnding;
        if (curSec) unlockedCodes.add(curSec.code);
      }
      const unlockedCount = HIDDEN_SECRET_ENDINGS.filter(s => unlockedCodes.has(s.code)).length;
      secBar.innerHTML = `
        <div style="font-weight:700; color:#fde68a; margin-bottom:4px;">🔮 히든 시크릿 결말 (${unlockedCount} / ${HIDDEN_SECRET_ENDINGS.length} 해금)</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">
          ${HIDDEN_SECRET_ENDINGS.map(s => {
            const ok = unlockedCodes.has(s.code);
            return `<span class="dna-tag" title="${escapeHtml(s.hint)}">${ok ? `✨ ${escapeHtml(s.title)}` : `🔒 ${escapeHtml(s.code)}`}</span>`;
          }).join('')}
        </div>
      `;
    }

    // Saved TRPG Timeline Forks (v3.7.0)
    const forksSec = $('endingForksSection');
    if (forksSec) {
      const gameForks = loadTimelineForks('game');
      if (gameForks.length && currentWorld) {
        forksSec.innerHTML = `
          <div class="omen-box" style="margin:0; font-size:0.75rem;">
            <div style="font-weight:700; color:#c4b5fd; margin-bottom:4px;">🌿 저장된 TRPG 타임라인 분기점 (클릭 시 타임리프 복원)</div>
            <div style="display:flex; flex-direction:column; gap:4px;">
              ${gameForks.map(f => `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <span>${escapeHtml(f.label)} · <b>${escapeHtml(f.endingCode)}</b></span>
                  <div style="display:flex; gap:4px;">
                    <button type="button" class="rewrite-btn active-ai" data-rewind-game="${escapeHtml(f.id)}" style="padding:1px 7px; font-size:0.68rem;">⏪ 타임리프</button>
                    <button type="button" class="rewrite-btn" data-del-fork="${escapeHtml(f.id)}" style="padding:1px 6px; font-size:0.68rem;">삭제</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
        forksSec.querySelectorAll('[data-rewind-game]').forEach(btn => {
          btn.addEventListener('click', () => {
            const found = gameForks.find(x => x.id === btn.dataset.rewindGame);
            if (!found?.payload) return;
            currentState = JSON.parse(JSON.stringify(found.payload));
            saveWorldState(currentState);
            renderGame();
            $('endingGalleryModal')?.classList.add('hidden');
            showToast(`⏪ '${found.label}' 시점으로 타임리프 복원되었습니다! 이제 다른 선택을 해보세요.`);
          });
        });
        forksSec.querySelectorAll('[data-del-fork]').forEach(btn => {
          btn.addEventListener('click', () => {
            deleteTimelineFork(btn.dataset.delFork);
            renderEndingGalleryModal();
          });
        });
      } else {
        forksSec.innerHTML = '';
      }
    }

    const listEl = $('endingGalleryList');
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = '<div class="omen-box" style="margin:0;">아직 수집된 고유 결말이 없습니다. 게임 사이드바에서 [📜 에필로그]를 생성하면 나만의 평행 우주 결말이 이곳에 영구 수집됩니다!</div>';
      return;
    }
    listEl.innerHTML = items.map(it => `
      <div class="omen-box" style="margin:0; font-size:0.8rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="color:var(--gold-bright);">${escapeHtml(it.endingCode)} ${escapeHtml(it.endingTitle)}</strong>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button type="button" class="rewrite-btn active-ai library-only" data-ngplus-ending="${it.endingNumber}" style="padding:1px 6px; font-size:0.68rem;" title="이 결말 100년 뒤의 세계에서 제2부 소설 집필 시작">🔁 2부(NG+) 시작</button>
            <button type="button" class="rewrite-btn" data-poster-ending="${it.endingNumber}" style="padding:1px 6px; font-size:0.68rem;">🖼️ 포스터</button>
            <button type="button" class="rewrite-btn" data-copy-ending="${it.endingNumber}" style="padding:1px 6px; font-size:0.68rem;">📋 복사</button>
            <button type="button" class="rewrite-btn" data-del-ending="${it.endingNumber}" style="padding:1px 6px; font-size:0.68rem;">삭제</button>
          </div>
        </div>
        <div style="font-size:0.72rem; color:var(--text-soft); margin:3px 0 6px;">${escapeHtml(it.sourceTitle)} · 세계: ${escapeHtml(it.worldFate)} · 업보: ${escapeHtml(it.karma)} · 주도: ${escapeHtml(it.dominantFaction)}</div>
        <div style="white-space:pre-wrap; line-height:1.6; max-height:160px; overflow-y:auto; font-size:0.78rem;">${escapeHtml(it.epilogue)}</div>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-ngplus-ending]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = items.find(x => x.endingNumber === Number(btn.dataset.ngplusEnding));
        if (!found) return;
        const seed = buildNewGamePlusSeed(found);
        $('endingGalleryModal')?.classList.add('hidden');
        openStudioModal(null);
        if ($('studioTitle')) $('studioTitle').value = seed.title;
        if ($('studioPremise')) $('studioPremise').value = seed.premise;
        studioChapters = [{ title: '제1화 100년 뒤의 균열', content: seed.openingPrologue }];
        studioCurrentChapterIdx = 0;
        studioStoryBible = createEmptyStoryBible();
        studioStoryBible.canonPins = [...seed.canonPins];
        updateStudioStepUI(3);
        saveSerialDraftToStorage();
        showToast(`🔁 ${found.endingCode} 결말을 100년 뒤 역사로 계승한 제2부(NG+) 집필실이 열렸습니다!`);
      });
    });
    listEl.querySelectorAll('[data-poster-ending]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = items.find(x => x.endingNumber === Number(btn.dataset.posterEnding));
        if (!found) return;
        const svg = renderEndingPosterSvg(found);
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `NANIP_${found.endingCode.replace(/[^A-Za-z0-9]/g, '_')}_포스터.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`🖼️ ${found.endingCode} 고유 결말 포스터 카드(.svg)가 저장되었습니다!`);
      });
    });
    listEl.querySelectorAll('[data-copy-ending]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const found = items.find(x => x.endingNumber === Number(btn.dataset.copyEnding));
        if (!found) return;
        try {
          await navigator.clipboard.writeText(`${found.endingCode} ${found.endingTitle}\n\n${found.epilogue}`);
          showToast('📋 고유 엔딩 에필로그가 복사되었습니다!');
        } catch {}
      });
    });
    listEl.querySelectorAll('[data-del-ending]').forEach(btn => {
      btn.addEventListener('click', () => {
        deleteEndingFromGallery(Number(btn.dataset.delEnding));
        renderEndingGalleryModal();
      });
    });
  };

  $('gameForkBtn')?.addEventListener('click', () => {
    if (!currentState || !currentWorld) return;
    const dest = evaluateGameDestiny(currentState, currentWorld, livingWorld10k);
    saveTimelineFork({
      mode: 'game',
      label: `${currentWorld.title.slice(0, 12)} · ${currentState.turn || 1}턴`,
      endingCode: dest.endingCode,
      endingTitle: dest.endingTitle,
      payload: JSON.parse(JSON.stringify(currentState))
    });
    showToast(`🌿 현재 ${currentState.turn || 1}턴 상태가 평행 우주 분기점으로 저장되었습니다! [🏆 도감]에서 언제든 타임리프할 수 있습니다.`);
  });

  const renderStudioForksBox = () => {
    const box = $('studioForksBox');
    if (!box) return;
    const forks = loadTimelineForks(studioScenario ? 'scenario' : 'studio');
    box.innerHTML = `
      <div class="plot-cards-head">
        <span>🌿 소설 타임라인 분기점 (현재 원고를 저장하거나 과거 분기로 타임리프)</span>
        <div style="display:flex; gap:5px;">
          <button id="saveStudioForkNowBtn" type="button" class="rewrite-btn active-ai" style="padding:1px 8px; font-size:0.68rem;">+ 현재 시점 분기 저장</button>
          <button id="closeStudioForksBtn" type="button" class="rewrite-btn" style="padding:1px 6px; font-size:0.68rem;">닫기</button>
        </div>
      </div>
      <div class="bible-list" style="margin-top:4px;">
        ${forks.length ? forks.map(f => `
          <div class="bible-row">
            <span>🌿 <b>${escapeHtml(f.label)}</b> · ${escapeHtml(f.endingCode)}</span>
            <div style="display:flex; gap:4px;">
              <button type="button" class="rewrite-btn active-ai" data-rewind-studio="${escapeHtml(f.id)}" style="padding:1px 7px; font-size:0.68rem;">⏪ 타임리프</button>
              <button type="button" class="rewrite-btn" data-del-sfork="${escapeHtml(f.id)}" style="padding:1px 6px; font-size:0.68rem;">삭제</button>
            </div>
          </div>
        `).join('') : '<span class="npc-role">저장된 분기점이 없습니다. [+ 현재 시점 분기 저장]으로 평행 우주 체크포인트를 남겨보세요!</span>'}
      </div>
    `;
    $('closeStudioForksBtn')?.addEventListener('click', () => box.classList.add('hidden'));
    $('saveStudioForkNowBtn')?.addEventListener('click', () => {
      syncCurrentChapterFromDom();
      const d = getStudioDraftData();
      const dest = evaluateStudioDestiny(studioChapters, studioStoryBible, d);
      if (studioScenario) saveSerialDraftToStorage();
      const before = loadTimelineForks()[0]?.id;
      saveTimelineFork({
        mode: studioScenario ? 'scenario' : 'studio',
        label: studioScenario ? `${d.title} · ${new Date().toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })}` : `${d.title || '연재 소설'} · ${studioChapters.length}화`,
        endingCode: dest.endingCode,
        endingTitle: dest.endingTitle,
        payload: studioScenario ? {
          scenario: studioScenario.current(),
          key: studioChapters[studioCurrentChapterIdx].key,
          storyBible: studioStoryBible
        } : {
          chapters: JSON.parse(JSON.stringify(studioChapters)),
          currentIdx: studioCurrentChapterIdx,
          storyBible: JSON.parse(JSON.stringify(studioStoryBible))
        }
      });
      renderStudioForksBox();
      if (loadTimelineForks()[0]?.id === before) return showToast('저장 공간이 부족해 분기점을 저장하지 못했습니다.');
      if (studioScenario) return showToast('🌿 지금 시나리오를 분기점으로 저장했습니다.');
      showToast(`🌿 제${studioChapters.length}화 시점이 평행 우주 분기점으로 저장되었습니다!`);
    });
    box.querySelectorAll('[data-rewind-studio]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = forks.find(x => x.id === btn.dataset.rewindStudio);
        if (studioIsBusy()) return;
        if (studioScenario && found?.payload?.scenario) {
          if (!window.confirm('지금 시나리오 전체를 이 분기점으로 바꿀까요?')) return;
          studioStoryBible = normalizeStoryBible(found.payload.storyBible);
          replaceStudioScenario(structuredClone(found.payload.scenario), found.payload.key);
          box.classList.add('hidden');
          showToast('⏪ 분기점의 시나리오로 돌아갔습니다.');
          return;
        }
        if (!found?.payload?.chapters) return;
        pushStudioUndoSnapshot();
        studioChapters = JSON.parse(JSON.stringify(found.payload.chapters));
        studioCurrentChapterIdx = Math.min(found.payload.currentIdx || 0, studioChapters.length - 1);
        studioStoryBible = normalizeStoryBible(found.payload.storyBible);
        renderStudioChaptersUI();
        renderStoryBibleUI();
        saveSerialDraftToStorage();
        box.classList.add('hidden');
        showToast(`⏪ '${found.label}' 분기점으로 타임리프 복원되었습니다!`);
      });
    });
    box.querySelectorAll('[data-del-sfork]').forEach(btn => {
      btn.addEventListener('click', () => {
        deleteTimelineFork(btn.dataset.delSfork);
        renderStudioForksBox();
      });
    });
  };

  $('studioForkBtn')?.addEventListener('click', () => {
    const box = $('studioForksBox');
    if (!box) return;
    if (!box.classList.contains('hidden')) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    renderStudioForksBox();
  });

  const openEndingGallery = () => {
    if (currentWorld?.story && !$('gameView').classList.contains('hidden')) return openStoryCollection(currentWorld);
    renderEndingGalleryModal();
    $('endingGalleryModal')?.classList.remove('hidden');
  };
  $('gameOpenGalleryBtn')?.addEventListener('click', openEndingGallery);
  $('studioOpenGalleryBtn')?.addEventListener('click', openEndingGallery);
  $('closeEndingGalleryModal')?.addEventListener('click', () => $('endingGalleryModal')?.classList.add('hidden'));

  $('studioWhatIfBtn')?.addEventListener('click', () => {
    const box = $('studioWhatIfBox');
    if (!box) return;
    if (!box.classList.contains('hidden')) {
      box.classList.add('hidden');
      return;
    }
    const d = getStudioDraftData();
    const curDest = evaluateStudioDestiny(studioChapters, studioStoryBible, d);
    const branches = computeWhatIfBranches(curDest);
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="plot-cards-head">
        <span>🔀 클릭하면 해당 IF 평행 우주 결말 방향이 작가 메모에 자동 세팅됩니다</span>
        <button id="closeWhatIfBtn" type="button" class="rewrite-btn" style="padding:1px 6px; font-size:0.68rem;">닫기</button>
      </div>
      <div class="plot-cards-grid">
        ${branches.map((b, i) => `
          <button type="button" class="plot-card" data-whatif-idx="${i}">
            <span class="plot-card-type">${escapeHtml(b.kind)} · ${escapeHtml(b.endingCode)}</span>
            <span class="plot-card-title">${escapeHtml(b.endingTitle)}</span>
            <span class="plot-card-pitch">${escapeHtml(b.summary)}</span>
          </button>
        `).join('')}
      </div>
    `;
    $('closeWhatIfBtn')?.addEventListener('click', () => box.classList.add('hidden'));
    box.querySelectorAll('[data-whatif-idx]').forEach(card => {
      card.addEventListener('click', () => {
        const b = branches[Number(card.dataset.whatifIdx)];
        if (!b) return;
        if ($('authorDirectionNote')) $('authorDirectionNote').value = b.steerDirective;
        box.classList.add('hidden');
        showToast(`🔀 ${b.endingCode} (${b.kind}) 방향이 작가 메모에 세팅되었습니다! 이제 AI 집필을 눌러보세요.`);
      });
    });
  });

  $('previewGameEpilogueBtn')?.addEventListener('click', async () => {
    if (!currentState || !currentWorld) return;
    const btn = $('previewGameEpilogueBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '📜 작성 중...';
    try {
      const dest = evaluateGameDestiny(currentState, currentWorld, livingWorld10k);
      const summary = (currentState.log || []).slice(-6).map(l => l.text).join('\n');
      const epilogue = await requestAIEmergentEpilogue(dest, summary, aiSettings);
      if (epilogue) {
        saveEndingToGallery(dest, epilogue, currentWorld.title);
        currentState.log.push({
          type: 'narrator',
          turn: currentState.turn,
          text: `[${dest.endingCode} · ${dest.endingTitle} — 고유 에필로그 연대기]\n\n${epilogue}`
        });
        saveWorldState(currentState);
        renderGame();
        showToast(`🌌 ${dest.endingCode} 고유 에필로그가 스토리와 엔딩 도감에 수집되었습니다!`);
      } else {
        showToast('실시간 AI 모드에서 고유 에필로그 연대기를 생성할 수 있습니다.');
      }
    } catch (err) {
      showToast(`에필로그 생성 실패 (${err.message})`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('studioGenEpilogueBtn')?.addEventListener('click', async () => {
    syncCurrentChapterFromDom();
    const btn = $('studioGenEpilogueBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '📜 에필로그 집필 중...';
    try {
      const d = getStudioDraftData();
      const dest = evaluateStudioDestiny(studioChapters, studioStoryBible, d);
      const ctx = studioChapters.slice(-3).map(c => `[${c.title}]\n${(c.content || '').slice(-900)}`).join('\n\n');
      const epilogue = await requestAIEmergentEpilogue(dest, ctx || d.premise, aiSettings);
      if (!epilogue) {
        showToast('실시간 AI 모드에서 고유 결말 에필로그를 생성할 수 있습니다.');
        return;
      }
      saveEndingToGallery(dest, epilogue, d.title || '내 연재 소설');
      pushStudioUndoSnapshot();
      const ta = $('studioPrologue');
      const cur = ta.value.trim();
      ta.value = cur
        ? `${cur}\n\n── [${dest.endingCode} · ${dest.endingTitle}] ──\n\n${epilogue}`
        : `[${dest.endingCode} · ${dest.endingTitle}]\n\n${epilogue}`;
      syncCurrentChapterFromDom();
      renderStudioChaptersUI();
      saveSerialDraftToStorage();
      showToast(`🌌 ${dest.endingCode} 고유 결말이 본문과 엔딩 도감에 수집되었습니다!`);
    } catch (err) {
      showToast(`에필로그 생성 실패 (${err.message})`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  });

  $('analyzeStoryDnaBtn').addEventListener('click', () => {
    const raw = $('studioPrologue').value.trim();
    if (!raw) {
      showToast('먼저 프롤로그 본문을 입력하거나 [✨ AI 집필]을 눌러주세요.');
      return;
    }
    const dna = analyzeNovelText(raw);
    if (!$('studioPremise').value.trim()) $('studioPremise').value = dna.premise;
    if (!$('studioFate').value.trim()) $('studioFate').value = dna.originalFate;
    if (!$('studioRegions').value.trim()) $('studioRegions').value = dna.regions.join(', ');
    if (!$('studioNpcs').value.trim()) $('studioNpcs').value = dna.npcs.map(n => `${n.name}:${n.role}`).join(', ');
    $('rpgPreviewBox').textContent = `🧬 RPG 변환 완료! 장르 ${dna.genreLabel} · 지역 ${dna.regions.join(', ')} · NPC ${dna.npcs.map(n => n.name).join(', ')}`;
    showToast('🧬 세계관 RPG 데이터 변환 완료! 다음 단계에서 표지를 디자인하세요.');
  });

  $('studioForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (studioScenario) return closeStudio();
    const d = getStudioDraftData();
    if (!d.title || !d.prologue) {
      showToast('제목과 프롤로그 본문을 입력해 주세요.');
      updateStudioStepUI(!d.title ? 2 : 3);
      return;
    }
    const shown = { ...d, chapters: null, storyBible: null, extractedPersona: publicPersona(d.extractedPersona) };
    if (!(await mayPublish(shown, loadPublishedWorlds().some(w => w.id === d.id && w.privateOnly)))) return;
    const dna = analyzeNovelText(d.prologue);
    const worldObj = hydrateWorld(
      buildPublishedWorld({
        id: d.id,
        title: d.title,
        author: d.author,
        extractedPersona: d.extractedPersona,
        pov: d.pov,
        cover: d.cover,
        theme: d.theme,
        genreLabel: d.genreLabel,
        premise: d.premise || dna.premise,
        originalFate: d.originalFate || dna.originalFate,
        prologue: d.prologue,
        regions: d.regions.length ? d.regions : dna.regions,
        factions: d.factions.length ? d.factions : dna.factions,
        npcs: d.npcs.length ? d.npcs : dna.npcs,
        initialChoices: dna.initialChoices
      })
    );

    savePublishedWorld(worldObj);
    if (!d.id) planNote.forget();
    trackToolActivity('publish', worldObj.title, worldObj.title);
    if (getCloudUser() && confirm('이 작품을 다른 사용자도 읽을 수 있도록 클라우드에 공개할까요?')) {
      publishWorldToCloud(worldObj).catch(() => showToast('공개 업로드 실패 · 이 기기에만 저장했습니다.'));
    }
    $('studioModal').classList.add('hidden');
    renderLobby();
    showToast(`🚀 《${worldObj.title}》 작품이 NANIP 서재에 출판되었습니다!`);
  });

  const importWorldCode = () => {
    const code = window.prompt('공유받은 NANIP 출판 코드(NANIP1:...)를 붙여넣으세요:');
    if (!code) return;
    try {
      const imported = decodeWorldShareCode(code);
      savePublishedWorld(imported);
      renderPublishedWorldsSection();
      showToast(`📥 《${imported.title}》 세계관을 가져왔습니다!`);
    } catch (err) {
      showToast(err.message);
    }
  };
  $('importCodeBtn').addEventListener('click', importWorldCode);
  $('adminImportCodeBtn')?.addEventListener('click', importWorldCode);
  $('endingRestartBtn').addEventListener('click', () => {
    startAgain(currentWorld);
  });
  $('endingLobbyBtn').addEventListener('click', renderLobby);
  $('endingCollectionBtn').addEventListener('click', () => openStoryCollection(currentWorld));
  $('soulBookBody').addEventListener('click', e => {
    const { workId, workSkill } = e.target.closest('[data-work-skill]')?.dataset || {};
    if (!workId) return;
    $('soulBookModal').classList.add('hidden');
    workPanel.open({ show: { work: workId, group: 'skills', id: workSkill } });
  });
  $('heroPortrait').addEventListener('click', showHero);
  $('closeEarth').addEventListener('click', () => $('earthModal').classList.add('hidden'));
  $('closeLiving').addEventListener('click', () => $('livingModal').classList.add('hidden'));
  $('closeHeartCalc').addEventListener('click', () => $('heartCalcModal').classList.add('hidden'));
  $('closeHeartBook').addEventListener('click', () => $('heartBookModal').classList.add('hidden'));
  $('closeSoulBook').addEventListener('click', () => $('soulBookModal').classList.add('hidden'));
  $('closeStoryCollection').addEventListener('click', () => $('storyCollectionModal').classList.add('hidden'));

  // AI Settings Modal
  $('aiSettingsBtn').addEventListener('click', () => {
    $('aiModeSelect').value = aiSettings.mode;
    $('aiTierSelect').value = aiSettings.tier || 'hybrid';
    $('aiProviderSelect').value = aiSettings.provider || 'gemini';
    populateAIModelOptions(aiSettings.provider || 'gemini', aiSettings.model);
    $('aiCustomModelInput').value = aiSettings.customModel || '';
    $('aiApiKeyInput').value = aiSettings.apiKey || '';
    toggleByokFields();
    $('aiModal').classList.remove('hidden');
  });

  $('closeAiModal').addEventListener('click', () => $('aiModal').classList.add('hidden'));
  $('aiModeSelect').addEventListener('change', toggleByokFields);
  $('aiProviderSelect').addEventListener('change', (e) => {
    populateAIModelOptions(e.target.value);
  });

  $('aiForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const provider = $('aiProviderSelect').value || 'gemini';
    const selectedModel = $('aiModelSelect').value || AI_MODEL_CATALOG[provider]?.[0]?.id || 'gemini-3.5-flash';
    aiSettings = {
      mode: $('aiModeSelect').value,
      tier: $('aiTierSelect').value || 'hybrid',
      provider,
      model: selectedModel,
      customModel: $('aiCustomModelInput').value.trim(),
      apiKey: $('aiApiKeyInput').value.trim()
    };
    saveAISettings(aiSettings);
    updateAIBadge();
    $('aiModal').classList.add('hidden');
    showToast('AI 게이트웨이 설정이 저장되었습니다.');
  });

  // Cloud Modal Events
  $('cloudBtn').addEventListener('click', () => {
    updateCloudUI();
    renderCloudSaves();
    $('cloudModal').classList.remove('hidden');
  });
  $('closeCloudModal').addEventListener('click', () => $('cloudModal').classList.add('hidden'));

  $('cloudSaveBtn').addEventListener('click', () => {
    if (!currentState || !currentWorld || isBusy) return showToast('세계관에 입장해 턴을 마친 뒤 저장해 주세요.');
    cloudSync.request({ manual: true });
  });

  $('googleSignInBtn').addEventListener('click', async () => {
    try {
      const user = await signInWithGoogleCloud();
      showToast(`${user.displayName || user.email} 계정으로 클라우드 연결 완료!`);
    } catch (err) {
      showToast(err.message);
    }
  });

  $('googleSignOutBtn').addEventListener('click', async () => {
    await signOutCloud();
    showToast('클라우드 로그아웃 완료');
  });

  $('cloudSaveList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cloud-action]');
    if (!btn) return;
    const row = cloudSaves[Number(btn.dataset.index)];
    if (!currentWorld || !currentState || isBusy) return showToast('턴이 끝난 뒤 다시 시도해 주세요.');
    if (btn.dataset.cloudAction === 'load') loadCloudSave(row.slot);
    if (btn.dataset.cloudAction === 'store') cloudSync.saveToSlot(row.slot);
    if (btn.dataset.cloudAction === 'delete') deleteCloudSave(row);
  });
}

async function loadCloudSave(slot) {
  try {
    await cloudSync.settled();
    const previous = currentState;
    const cloudState = await loadCampaignFromCloud(currentWorld.id, slot);
    if (previous !== currentState || isBusy) return showToast('턴이 끝난 뒤 다시 시도해 주세요.');
    if (!cloudState) {
      showToast('클라우드에 저장된 기록이 없습니다.');
      return renderCloudSaves();
    }
    if (!confirm(`이 기기의 ${previous.turn}턴 기록을 ${cloudSlotName(slot)}의 ${cloudState.turn}턴 기록으로 교체할까요? 기존 기록은 이 기기에 백업됩니다.`)) return;
    localStorage.setItem('nanip_pre_restore_' + previous.worldId, JSON.stringify(previous));
    currentState = withHouses(withPowers(cloudState));
    const stored = saveWorldState(currentState);
    $('cloudModal').classList.add('hidden');
    renderGame();
    setCloudStatus({ kind: 'saved' });
    passWorldTime();
    if (stored) showToast('클라우드에서 평행 세계 기록을 복원했습니다!');
  } catch (err) {
    showToast(`불러오기 실패: ${err.message}`);
  }
}

async function deleteCloudSave({ slot, save }) {
  if (!confirm(`${cloudSlotName(slot)}의 ${save.turn}턴 기록을 클라우드에서 삭제할까요? 되돌릴 수 없습니다.`)) return;
  try {
    await cloudSync.settled();
    await deleteCampaignSlot(currentWorld.id, slot, save);
    cloudSync.unlink(slot, save.key);
    showToast(`${cloudSlotName(slot)}을 비웠습니다.`);
  } catch (err) {
    showToast(err.kind ? err.message : '삭제하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.');
  }
  renderCloudSaves();
}

let cloudSaves = [];
let cloudSavesRequest = 0;

const cloudSlotName = (slot) => (slot ? `보관함 ${slot}` : '기본 저장');

async function renderCloudSaves() {
  const box = $('cloudSaveList');
  const requestId = ++cloudSavesRequest;
  const world = currentWorld;
  const visible = Boolean(getCloudUser() && world && currentState);
  box.classList.toggle('hidden', !visible);
  if (!visible) return;
  if (!box.childElementCount || box.dataset.world !== world.id) {
    box.innerHTML = '<p class="cloud-save-meta">저장 목록을 불러오는 중입니다.</p>';
  }
  box.dataset.world = world.id;
  try {
    const saves = await listCampaigns(world.id);
    if (requestId !== cloudSavesRequest) return;
    cloudSaves = saves;
    box.innerHTML = saves.map(renderCloudSaveRow).join('');
  } catch {
    if (requestId === cloudSavesRequest) {
      box.innerHTML = '<p class="cloud-save-meta">저장 목록을 불러오지 못했습니다. 연결을 확인한 뒤 이 창을 다시 열어 주세요.</p>';
    }
  }
}

function renderCloudSaveRow({ slot, save }, index) {
  const link = currentState?._cloud;
  const isCurrent = Boolean(save && cloudStatus.kind !== 'conflict' && link?.revision && link.uid === getCloudUser()?.uid && link.slot === slot && link.key === save.key);
  const button = (action, label) =>
    `<button class="btn btn-secondary" type="button" data-cloud-action="${action}" data-index="${index}" aria-label="${cloudSlotName(slot)} ${label}">${label}</button>`;

  let meta = '비어 있음';
  if (save) {
    const when = save.updatedAt?.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    meta = save.damaged ? '읽을 수 없는 기록' : [`${save.turn}턴`, save.playerName, when].filter(Boolean).join(' · ');
  }
  const actions = [
    save && !save.damaged && !(isCurrent && link.revision === save.revision) ? button('load', '불러오기') : '',
    !save && slot ? button('store', '여기에 보관') : '',
    save && slot ? button('delete', '삭제') : ''
  ].join('');
  return `<div class="cloud-save-row">
    <div>
      <strong>${cloudSlotName(slot)}</strong>${isCurrent ? ' <span class="cloud-save-current">지금 게임</span>' : ''}
      <div class="cloud-save-meta">${escapeHtml(meta)}</div>
    </div>
    <div class="cloud-save-actions">${actions}</div>
  </div>`;
}

let cloudStatus = { kind: 'idle', message: '' };
let storedOnDevice = true;

const cloudSync = createCloudSync({
  getUser: getCloudUser,
  getState: () => currentState,
  push: pushCampaign,
  peek: peekCampaign,
  persist: (state) => { storedOnDevice = saveCloudLink(state); },
  onStatus: setCloudStatus
});

const CLOUD_STATUS_TEXT = {
  saving: { label: '저장 중', detail: '클라우드에 저장하고 있습니다.' },
  saved: { label: '저장됨', detail: '클라우드에 저장되어 있습니다. 이후 턴은 같은 칸에 자동으로 저장됩니다.' },
  retry: { label: '저장 대기', detail: '클라우드에 저장하지 못했습니다. 연결되면 자동으로 다시 시도합니다.', warn: true },
  unknown: { label: '연결 안 됨', detail: '클라우드 기록을 확인하지 못했습니다. 연결되면 다시 확인합니다.', warn: true },
  conflict: { label: '저장 충돌', detail: '아래에서 클라우드 기록을 불러오거나, 이 게임을 빈 보관함에 따로 보관해 주세요.', warn: true },
  rejected: { label: '저장 실패', detail: '클라우드에 저장하지 못했습니다. 로그인 상태를 확인하고 다시 저장해 주세요.', warn: true }
};

function setCloudStatus({ kind, message = '', manual = false }) {
  const previous = cloudStatus.shown;
  // 'saving' is brief, so remember the last result to avoid repeating the same warning every turn
  cloudStatus = { kind, message, shown: kind === 'saving' ? previous : kind };
  updateCloudUI();
  if (kind !== 'saving' && !$('cloudModal').classList.contains('hidden')) renderCloudSaves();
  const text = CLOUD_STATUS_TEXT[kind];
  if (text?.warn && (manual || previous !== kind)) {
    showToast(`${message || text.detail}${storedOnDevice ? ' 이 기기에는 저장되어 있습니다.' : ''}`);
  } else if (kind === 'saved' && (manual || (previous && CLOUD_STATUS_TEXT[previous]?.warn))) {
    showToast(`클라우드 ${cloudSlotName(currentState?._cloud?.slot)}에 저장했습니다.`);
  }
}

function updateCloudUI() {
  const user = getCloudUser();
  const text = user ? CLOUD_STATUS_TEXT[cloudStatus.kind] : null;
  const btn = $('cloudBtn');
  btn.classList.toggle('active-ai', Boolean(user) && !text?.warn);
  btn.classList.toggle('cloud-warn', Boolean(text?.warn));
  $('cloudLabel').textContent = text?.label || (user ? (user.displayName || '연결됨').slice(0, 8) : '클라우드');
  $('cloudAuthStatus').textContent = user
    ? `연결됨: ${user.email || user.uid} — 세계관에 들어가 게임을 저장하거나 불러오세요. 저장한 게임은 턴마다 자동으로 저장됩니다.`
    : '이 기기에 자동 저장 중입니다. Google로 로그인하면 다른 기기에서 게임을 이어갈 수 있습니다.';

  const statusLine = $('cloudSyncStatus');
  statusLine.classList.toggle('hidden', !text);
  statusLine.classList.toggle('cloud-warn', Boolean(text?.warn));
  statusLine.textContent = text ? [cloudStatus.message, text.detail].filter(Boolean).join(' ') : '';
  $('cloudSaveBtn').textContent = text?.warn && cloudStatus.kind !== 'conflict' ? '다시 저장' : '현재 게임 저장';

  $('cloudSaveBtn').classList.toggle('hidden', !user);
  $('googleSignOutBtn').classList.toggle('hidden', !user);
  $('googleSignInBtn').classList.toggle('hidden', Boolean(user));
}

function toggleByokFields() {
  const mode = $('aiModeSelect').value;
  $('byokFields').classList.toggle('hidden', mode !== 'byok');
  const tierField = $('serverTierField');
  if (tierField) tierField.classList.toggle('hidden', mode !== 'server');
}

function initPWA() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then((reg) => reg.update()).catch(() => {});
    });
  }

  let deferredPrompt = null;
  const installBtn = $('installAppBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add('hidden');
    if (choice.outcome === 'accepted') {
      showToast('난입(NANIP) 앱이 설치되었습니다!');
    }
  });

  window.addEventListener('appinstalled', () => {
    installBtn.classList.add('hidden');
  });
}

initEvents();
initPWA();
initFirebaseCloud(() => { syncLibrarySoon(0); updateCloudUI(); cloudSync.resume(); scenarioEditor?.refreshAccount(); castEditor?.refreshAccount(); }).catch(() => {});
window.addEventListener('online', () => cloudSync.resume());
onLocalSaveError(() => showToast('이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.'));
updateAIBadge();

const params = new URLSearchParams(window.location.search);
if (params.get('admin') === '1' || window.location.hash === '#admin') {
  openAdminPage();
} else {
  trackPageView(window.location.pathname || '/', '난입 메인 로비');
  renderLobby();
}

recheckAdminSession().then(held => {
  if (held) return;
  const onAdminPage = !$('adminView').classList.contains('hidden');
  leaveAdminScreens();
  if (onAdminPage) openAdminPage();
  showToast('관리자 로그인이 풀렸습니다. 다시 로그인해 주세요.');
});
// Logging out in one tab logs out the others
window.addEventListener('storage', e => {
  if (e.key === ADMIN_SESSION_KEY && !e.newValue) leaveAdminScreens();
});
