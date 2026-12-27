// Story Arc: the engine side of an authored world. It decides which scene comes next, what each
// path costs, and which ending is reached. The AI only writes how the current scene plays out.
import { STAT_DEFS } from '../worlds.js';
import { clamp } from './gameBrain.js';
import { meetSoul, soulDirective, soulEnding } from './soulEngine.js?v=1.6.0';
import { isAtWall } from './heartRules.js?v=1.18.0';
import { bindingDirective, isBoundFoe, meetFoeSoul, meetInScene, meetStray } from './soulBinding.js?v=1.28.0';
import { applyOpen, judgeOpen, openEndingKey, openEpilogue, openScene, openStatus } from './openWorld.js?v=1.50.0';
import { openDirective } from './openDirective.js?v=1.50.0';
import { STORY_SKILLS, learnStorySkill } from './skillBrain.js?v=1.3.0';

export const STORY_PATHS = {
  angel: { label: '천사', stability: 6, bond: -3, stat: 'ARC', gift: '이능', cost: { bond: -8 }, costLabel: '딸에 대한 기억이 흐려진다' },
  demon: { label: '악마', stability: -4, bond: -2, stat: 'PWR', gift: '무력', cost: { stability: -8 }, costLabel: '세상이 그 값을 치른다' },
  human: { label: '인간', stability: 0, bond: 6, stat: 'INF', gift: '영향력', cost: {}, costLabel: '' },
  watcher: { label: '방관', stability: -5, bond: -5, stat: 'SNS', gift: '감각', cost: { bond: -4, stability: -4 }, costLabel: '아무도 당신을 부르지 않는다' }
};

const START = { stability: 70, bond: 40 };
const TURN_DECAY = 1; // The gates widen every turn
const AWAKEN_AT = 3;
const MAX_TRIES = 2; // A failed scene can be tried once more, then the story moves on
/** Which last choice leads to each built-in ending. */
export const ENDING_PATHS = {
  gatekeeper: 'angel', fallen: 'angel', abyssFather: 'demon', contract: 'demon',
  wayHome: 'human', twoOfUs: 'human', unfinished: 'human', window: 'watcher', darkRoom: 'watcher'
};

export const FATES = ['good', 'middle', 'bad'];
export const CITY_STATES = ['good', 'middle', 'bad'];
const CITY_FROM = { good: 50, middle: 25 }; // Lowest world stability for each state at the end

const FREE_ACTION_PATHS = [
  ['watcher', /지켜본|지켜보|기다린|외면|모른 척|숨는다|물러선|관망/],
  ['angel', /구한다|구해|지킨|지켜|보호|대피|치료|살린|막아선/],
  ['demon', /부순|부수|죽인|죽여|위협|협박|계약|빼앗|분노|힘으로/],
  ['human', /설득|대화|말한다|묻는|부탁|딸|서아|수정|사과|찾는/]
];

const allScenes = story => story.acts.flatMap((act, actIndex) => act.scenes.map(scene => ({ ...scene, act, actIndex })));

export function createStoryState() {
  return { scene: 0, tries: 0, ...START, paths: { angel: 0, demon: 0, human: 0, watcher: 0 }, awakened: [], fates: {} };
}

// Games begun before skills were part of the story keep the ones they started with
const learnsSkills = state => Boolean(state.story.learnsSkills && Array.isArray(state.skills));

/** The scene the player is in now. After the last act this is the finale. */
export function getScene(world, storyState) {
  if (storyState.open) return openScene(world, storyState);
  const scenes = allScenes(world.story);
  return scenes[storyState.scene]
    || { ...world.story.finale, act: world.story.finale, actIndex: world.story.acts.length, isFinale: true };
}

export function getStoryStatus(world, state) {
  const scene = getScene(world, state.story);
  const { open } = state.story;
  return {
    actLabel: open ? `${scene.act.title}${scene.isFinale ? '' : ` · ${openStatus(state).place}`}` : `${scene.actIndex + 1}막 · ${scene.act.title}`,
    sceneTitle: scene.title,
    goal: scene.act.goal,
    stability: state.story.stability,
    bond: state.story.bond,
    paths: Object.entries(STORY_PATHS).map(([id, p]) => ({ id, label: p.label, points: state.story.paths[id], awakened: state.story.awakened.includes(id) })),
    marks: state.story.marks || [],
    remembers: open ? [] : supportingCast(world).filter(npc => state.story.fates?.[npc.id]).map(npc => npc.name)
  };
}

/** People whose first scene is still ahead. They are nowhere to be seen until then. */
export function notYetMet(world, storyState) {
  const scenes = [...allScenes(world.story), world.story.finale];
  return world.npcs.filter(npc => {
    const first = scenes.findIndex(s => s.npcs.includes(npc.id));
    return first > storyState.scene;
  });
}

/** True from the first scene that has the daughter in it. */
function hasMetBond(world, storyState) {
  const first = allScenes(world.story).findIndex(s => s.npcs.includes(world.story.bondNpcId));
  return storyState.scene >= (first < 0 ? allScenes(world.story).length : first);
}

function finaleChoices(world, storyState) {
  if (storyState.open) return world.story.finale.choices; // Whoever walked freely may end freely
  return world.story.finale.choices.filter(c => !['angel', 'demon'].includes(c.path) || storyState.awakened.includes(c.path));
}

export function buildStoryChoices(world, state) {
  const scene = getScene(world, state.story);
  if (state.story.open && !scene.isFinale) return scene.choices;
  const statName = key => STAT_DEFS.find(s => s.key === key).name;
  const list = scene.isFinale ? finaleChoices(world, state.story) : scene.choices;
  const wordsOf = c => state.story.told?.choices?.[c.path] || c.text; // The AI's wording for this game, when there is one
  const teaches = c => c.skill && learnsSkills(state) && !state.skills.some(s => s.id === c.skill);
  const choices = list.map(c => ({
    text: wordsOf(c),
    hint: `${statName(c.stat)}(${c.stat}) DC ${c.dc} · ${STORY_PATHS[c.path].label}${teaches(c) ? ' · 새 기술' : ''}`,
    tag: scene.isFinale ? 'story_final' : c.isFight ? 'fight' : 'story',
    stat: c.stat,
    dc: c.dc,
    path: c.path,
    note: [STORY_PATHS[c.path].label, teaches(c) ? '새 기술' : ''].filter(Boolean).join(' · ')
  }));
  if (!scene.isFinale) {
    choices.push({ text: '주변을 살펴 쓸 만한 물건과 단서를 찾는다.', hint: '감각(SNS) DC 12 · 탐색', note: '탐색', tag: 'explore', stat: 'SNS', dc: 12 });
  }
  return choices;
}

export const extraEndingKey = extra => `extra-${extra.no}`;

/** Every main ending by key: the nine that always exist, then the ones the writer added. */
export function allEndings(world) {
  return { ...world.story.endings, ...Object.fromEntries((world.story.extraEndings || []).map(extra => [extraEndingKey(extra), extra])) };
}

/** Whether an added ending fits the last choice and the gauges, leaving fates aside. */
export function fitsLastMoment({ when }, { bond, stability }, path, success) {
  return (!when.path || when.path === path)
    && (when.success === null || when.success === success)
    && bond >= (when.minBond ?? 0) && bond <= (when.maxBond ?? 100)
    && stability >= (when.minStability ?? 0) && stability <= (when.maxStability ?? 100);
}

/** Added endings are tried from the top; the first that fits is used. */
function pickEndingKey(world, storyState, path, success) {
  const extra = (world.story.extraEndings || []).find(e => fitsLastMoment(e, storyState, path, success)
    && Object.entries(e.when.fates).every(([npc, to]) => (storyState.fates?.[npc]?.to || 'middle') === to));
  return extra ? extraEndingKey(extra) : defaultEndingKey(world, storyState, path, success);
}

function defaultEndingKey(world, storyState, path, success) {
  if (storyState.open) return openEndingKey(path, success);
  if (path === 'angel') return success ? 'gatekeeper' : 'fallen';
  if (path === 'demon') return success ? 'abyssFather' : 'contract';
  if (path === 'watcher') return success ? 'window' : 'darkRoom';
  if (!success) return 'unfinished';
  const needed = world.story.trueEnding;
  return storyState.bond >= needed.bond && storyState.stability >= needed.stability ? 'wayHome' : 'twoOfUs';
}

/** Everyone whose life after the story depends on the player's choices. */
export function supportingCast(world) {
  return world.npcs.filter(npc => npc.id !== world.story.bondNpcId);
}

export function cityState(stability) {
  return stability >= CITY_FROM.good ? 'good' : stability >= CITY_FROM.middle ? 'middle' : 'bad';
}

/**
 * The finished story as one combination: main ending, each supporting character's fate, and the city.
 * Null while the game runs, after a death, and for games that ended before fates existed.
 */
export function getStoryEpilogue(world, state) {
  const { ending: key, fates, stability } = state.story || {};
  const ending = world.story && key ? allEndings(world)[key] : null;
  if (!ending) return null;
  if (state.story.open) return openEpilogue(state, cityState, world.story.soulEndings?.[soulEnding(state)] || '');
  const cast = supportingCast(world).map(npc => {
    const { to, scene, choice } = fates[npc.id] || { to: 'middle' };
    // A servant's life goes on in the book, whatever was decided before
    const bound = isBoundFoe(state, npc.id) && world.story.boundFates?.[npc.id];
    if (bound) return { id: npc.id, name: npc.name, to, bound: true, text: bound, cause: { scene: '칠혼기록경', choice: '혼박금제로 묶는다' } };
    return { id: npc.id, name: npc.name, to, text: world.story.fates[npc.id][to], cause: choice ? { scene, choice } : null };
  });
  const city = cityState(stability);
  // Added endings count on from the built-in ones by their own number, so known numbers never change
  let index = ending.no ? Object.keys(world.story.endings).length + ending.no - 1 : Object.keys(world.story.endings).indexOf(key);
  for (const { to } of cast) index = index * FATES.length + FATES.indexOf(to);
  index = index * CITY_STATES.length + CITY_STATES.indexOf(city);
  // Adventures number their endings one storyline after the other
  if (world.story.plan) index += world.story.number * Object.keys(world.story.endings).length * FATES.length ** cast.length * CITY_STATES.length;
  const links = (world.story.links || []).flatMap(({ who, text }, i) =>
    (who.every(({ npc, to }) => cast.find(c => c.id === npc).to === to) ? [{ index: i, who: who.map(w => w.npc), text }] : []));
  return { key, title: ending.title, text: ending.text, number: index + 1, cast, links, city: { id: world.story.cityId || '', to: city, text: world.story.city[city] }, souls: world.story.soulEndings?.[soulEnding(state)] || '' };
}

/** A text about two characters follows the later of their own texts. */
function formatEpilogue({ cast, city, links, souls }) {
  const told = cast.flatMap((c, i) => {
    const known = cast.slice(0, i + 1).map(x => x.id);
    return [c.text, ...links.filter(link => link.who.includes(c.id) && link.who.every(id => known.includes(id))).map(link => link.text)];
  });
  return `── 그 뒤의 이야기 ──\n\n${[city.text, ...told, ...(souls ? [souls] : [])].join('\n\n')}`;
}

/** Works out what this turn means for the story without changing anything. */
export function judgeStoryTurn(world, state, actionText, choiceMeta, roll) {
  const scene = getScene(world, state.story);
  if (state.story.open && !scene.isFinale) return judgeOpen(world, state, actionText, choiceMeta, roll);
  const success = !roll || roll.outcome === 'success' || roll.outcome === 'crit_success';
  if (choiceMeta?.tag === 'explore') return { kind: 'explore', scene, success };

  // A skill is an act of its own: it counts for its path, but never stands in for one of the scene's choices
  const skill = choiceMeta?.skillId ? STORY_SKILLS.find(s => s.id === choiceMeta.skillId) || (state.skills || []).find(s => s.soul && s.id === choiceMeta.skillId) || null : null;
  const offered = scene.isFinale ? finaleChoices(world, state.story) : scene.choices;
  const choice = choiceMeta?.skillId ? null : offered.find(c => c.path === choiceMeta?.path) || null;
  if (scene.isFinale) {
    // Words alone do not end the story: the last step has to be one of the final choices
    if (!choice) return { kind: 'talk', scene, success, skill };
    const endingKey = pickEndingKey(world, state.story, choice.path, success);
    return { kind: 'final', scene, success, path: choice.path, ending: allEndings(world)[endingKey], endingKey };
  }
  const path = choice?.path || skill?.path || FREE_ACTION_PATHS.find(([, words]) => words.test(actionText || ''))?.[0] || null;
  const advances = success || state.story.tries + 1 >= MAX_TRIES;
  return { kind: 'scene', scene, success, path, choice, skill, advances };
}

/** What happened, in the author's words. Used when no AI narrative is available. */
export function describeStoryTurn(verdict, actionText) {
  if (verdict.kind === 'final') return verdict.ending.text;
  if (verdict.kind === 'open') return verdict.tell;
  if (verdict.kind === 'explore') {
    return verdict.success
      ? '어둠 속을 더듬어 아직 쓸 만한 것을 찾아냈다. 누군가 급히 떠나며 남긴 온기가 남아 있다.'
      : '아무것도 찾지 못했다. 먼지 속에서 낯선 울음소리가 가까워져 서둘러 자리를 뜬다.';
  }
  if (verdict.choice) return verdict.success ? verdict.choice.win : verdict.choice.lose;
  if (verdict.skill) return verdict.success ? verdict.skill.win : verdict.skill.lose;
  return verdict.success
    ? `“${actionText}”\n\n생각한 대로 몸이 움직였다. 딸에게 한 걸음 가까워졌다는 느낌이 든다.`
    : `“${actionText}”\n\n뜻대로 되지 않았다. 등 뒤의 어둠이 조금 더 가까워진다.`;
}

export function formatScene(scene) {
  if (scene.city || scene.act === scene) return `── ${scene.title} ──\n\n${scene.text}`; // In the open world a scene is a place or an event
  return `── ${scene.actIndex + 1}막 · ${scene.act.title}${scene.isFinale ? '' : ` : ${scene.title}`} ──\n\n${scene.text}`;
}

/** The last scene of every act is a great moment: there the symbols turn after the die. Only in adventures with the bottle. */
export function isTurningPoint(world, state, choiceMeta) {
  if (state.story?.souls?.v !== 2 || choiceMeta?.tag === 'explore') return false;
  if (state.story.open) return (['piece', 'guard', 'boss'].includes(state.story.open.event?.type) || (choiceMeta?.act?.type === 'train' && !choiceMeta.act.body && isAtWall(state))) && !getScene(world, state.story).isFinale;
  const scene = getScene(world, state.story);
  return !scene.isFinale && getScene(world, { ...state.story, scene: state.story.scene + 1 }).actIndex !== scene.actIndex;
}

const OFFSTAGE = 'offstage'; // Not a place anyone can go

function enterScene(state, scene, world) {
  state.locationId = scene.loc;
  const waiting = new Set(notYetMet(world, state.story).map(npc => npc.id));
  for (const npc of state.npcs) if (waiting.has(npc.id)) npc.locationId = OFFSTAGE;
  for (const npc of state.npcs) {
    if (npc.isAlive && scene.npcs.includes(npc.id)) npc.locationId = scene.loc;
    // Whoever was here for an earlier scene has gone on
    else if (npc.locationId === scene.loc) npc.locationId = OFFSTAGE;
  }
}

/** Puts a new campaign, or a turn taken while elsewhere, into the current scene's place. */
export function placeInScene(state, world) {
  if (state.story.open) return; // There people go where they like
  enterScene(state, getScene(world, state.story), world);
}

/** A scene that teaches something teaches it on the way out, whichever way the player got through. */
function learnFromScene(state, { scene, path, choice, success }) {
  if (!learnsSkills(state)) return null;
  // Someone who found an own way through took no one's hand, which is the human path
  const taught = choice || scene.choices.find(c => c.path === path) || scene.choices.find(c => c.path === 'human');
  return taught?.skill ? learnStorySkill(state.skills, taught.skill, success) : null;
}

/** For trying out a later scene: what someone who stayed human would have learned by then. */
export function learnSkillsBefore(state, world, sceneIndex) {
  for (const scene of allScenes(world.story).slice(0, sceneIndex)) learnFromScene(state, { scene, path: 'human', choice: null, success: true });
}

/**
 * In an adventure the AI words the coming scene and its choices. This says which: the next scene when the story moves on,
 * only the choices when the player stays. Null in other stories, at the end, and after looking around or talking.
 */
export function sceneToWrite(world, state, verdict) {
  if (!world.story.plan || verdict.kind !== 'scene') return null;
  const story = { ...state.story, scene: state.story.scene + (verdict.advances ? 1 : 0) };
  const scene = getScene(world, story);
  return { scene, isNew: verdict.advances, choices: scene.choices };
}

/** Applies a verdict to the (already cloned) state. Returns badges, the next scene's text and any ending. `told` is the AI's wording from sceneToWrite. */
export function applyStoryTurn(state, world, verdict, told = null) {
  if (verdict.kind === 'open') return applyOpen(state, world, verdict, told, STORY_PATHS);
  const story = state.story;
  const deltas = [];
  const change = (key, label, amount) => {
    const before = story[key];
    story[key] = clamp(before + amount, 0, 100);
    const diff = story[key] - before;
    if (diff) deltas.push({ label: `${label} ${diff > 0 ? '+' : ''}${diff}`, kind: diff > 0 ? 'pos' : 'neg' });
  };

  if (verdict.kind === 'final') {
    story.fates ||= {};
    story.ending = verdict.endingKey;
    return { deltas, ending: verdict.ending, sceneText: formatEpilogue(getStoryEpilogue(world, state)) };
  }

  const path = verdict.kind === 'scene' ? STORY_PATHS[verdict.path] : null;
  // A failed attempt still costs, but brings nothing back
  const effect = value => (verdict.success ? value : Math.min(0, value));
  change('stability', '세계 안정', (path ? effect(path.stability) : 0) - TURN_DECAY);
  if (path) {
    change('bond', '딸과의 유대', effect(path.bond));
    story.paths[verdict.path] += 1;
    if (story.paths[verdict.path] >= AWAKEN_AT && !story.awakened.includes(verdict.path)) {
      story.awakened.push(verdict.path);
      state.stats[path.stat] = Math.min(20, state.stats[path.stat] + 2);
      deltas.push({ label: `${path.label}의 길에 들어섰다 · ${path.gift} +2`, kind: 'div' });
      if (path.costLabel) deltas.push({ label: path.costLabel, kind: 'neg' });
      if (path.cost.bond) change('bond', '딸과의 유대', path.cost.bond);
      if (path.cost.stability) change('stability', '세계 안정', path.cost.stability);
    }
  }

  // Only a choice that worked decides someone's fate, and a later one replaces an earlier one
  const fate = verdict.success ? verdict.choice?.fate : null;
  if (fate) {
    story.fates = { ...story.fates, [fate.npc]: { to: fate.to, scene: verdict.scene.title, choice: story.told?.choices?.[verdict.path] || verdict.choice.text } };
    deltas.push({ label: `${world.npcs.find(n => n.id === fate.npc).name}의 앞날이 달라졌다`, kind: 'div' });
  }

  // What the player found out, or whom the player put on guard, counts when they meet again
  const mark = verdict.success && story.contests ? verdict.choice?.mark : null;
  if (mark) {
    story.marks = [...(story.marks || []).filter(m => m.label !== mark.label), { ...mark }];
    deltas.push({ label: `${mark.by > 0 ? '알아낸 것' : '경계를 샀다'}: ${mark.label}`, kind: mark.by > 0 ? 'pos' : 'neg' });
  }

  let sceneText = '';
  if (verdict.kind === 'scene') {
    if (verdict.advances) {
      const learned = learnFromScene(state, verdict);
      if (learned) deltas.push({ label: `${learned.isNew ? '새 기술' : '기술 성장'}: ${learned.skill.name} Lv.${learned.skill.level}`, kind: 'div' });
      story.scene += 1;
      story.tries = 0;
      const scene = getScene(world, story);
      story.told = told;
      enterScene(state, scene, world);
      const met = meetSoul(state, scene) || meetInScene(state, scene) || (verdict.success && meetFoeSoul(state, verdict.scene, verdict.path));
      if (met) deltas.push(met);
      sceneText = (learned?.isNew ? `✦ 새 기술 ‘${learned.skill.name}’\n${learned.skill.desc}\n\n` : '') + formatScene(told?.scene ? { ...scene, text: told.scene } : scene);
    } else {
      story.tries += 1;
      if (told) story.told = { ...story.told, choices: { ...story.told?.choices, ...told.choices } };
    }
  }
  if (verdict.kind === 'explore' && verdict.success) {
    const stray = meetStray(state);
    if (stray) deltas.push(stray);
  }
  const daughter = state.npcs.find(n => n.id === world.story.bondNpcId);
  if (daughter) daughter.trust = story.bond;
  return { deltas, ending: null, sceneText };
}

/** Plays every mix of successful human and angel choices, the only ones that raise the gauges the best ending needs. */
export function canReachTrueEnding(world) {
  const total = allScenes(world.story).length;
  let reached = new Map([['start', { story: createStoryState(), stats: { ARC: 10, INF: 10 }, npcs: [] }]]);
  for (let i = 0; i < total; i++) {
    const next = new Map();
    for (const state of reached.values()) {
      for (const choice of getScene(world, state.story).choices) {
        if (choice.path !== 'human' && choice.path !== 'angel') continue;
        const after = structuredClone(state);
        applyStoryTurn(after, world, judgeStoryTurn(world, state, choice.text, choice, null));
        const { bond, stability, paths } = after.story;
        next.set(`${bond}|${stability}|${Math.min(AWAKEN_AT, paths.angel)}`, after);
      }
    }
    // A scene without either choice still has to be passed somehow; assume it at the cost of time
    if (!next.size) {
      for (const [key, state] of reached) {
        const after = structuredClone(state);
        after.story.scene += 1;
        after.story.stability = clamp(after.story.stability - TURN_DECAY, 0, 100);
        next.set(key, after);
      }
    }
    reached = next;
  }
  return [...reached.values()].some(({ story }) => defaultEndingKey(world, story, 'human', true) === 'wayHome');
}

// The AI gets the start and the end of a very long scene
const shorten = text => (text.length > 3000 ? `${text.slice(0, 1200)}\n(…)\n${text.slice(-1700)}` : text);

const STYLE_SAMPLE = '상자를 묶었던 끈이 주머니에서 나온다. 매듭이 눈에 익다. 두 번 돌리고 끝을 안으로 넣은 매듭. 당신의 신발 끈이 지금도 그렇게 묶여 있다. 할머니에게 배운 것이다.';

/** What is true in this game so far, and what the player has done. */
function adventureLines(world, state) {
  const known = world.story.facts.filter(f => f.from <= state.story.scene).map(f => f.text);
  const past = (state.story.history || []).map((h, i) => `${i + 1}. ${h.scene}: ${h.did} → ${h.ok ? '해냈다' : '실패했다'}. ${h.result}`);
  return [
    `이번 모험의 설정(어기지 마라):\n${known.map(text => `- ${text}`).join('\n')}`,
    past.length ? `지금까지 겪은 일(이어서 써라. 여기에 어긋나는 말을 쓰지 마라):\n${past.join('\n')}` : '',
    '주인공이 아직 모르는 비밀이 더 있다. 짐작해서 쓰거나 암시하지 마라.',
    `머릿속 음성(${world.story.voiceName})은 몸이 없다. 주인공에게만 들리고, 그 말은 『 』 안에 쓴다. 말투: ${world.npcs[1].voice}. 실제로 눈앞에 있는 이의 말은 “ ” 안에 쓰고, 누가 한 말인지 바꾸지 마라.`,
    `문체: 짧고 담백한 문장으로 쓴다. 모든 문장은 ‘~다’로 끝낸다(대사 제외). 꾸미는 말과 비유를 아끼고, 눈에 보이는 물건과 몸짓으로 보여 준다. ‘~하는 듯했다’, ‘아스라이’, ‘일념 하나로’ 같은 익숙한 표현과 필요 없는 영어 낱말을 쓰지 마라. 할 일이나 목표를 정리하는 문장으로 끝내지 말고, 보이는 장면에서 끝낸다. 본보기:\n${STYLE_SAMPLE}`
  ].filter(Boolean);
}

/** The skeleton of what comes next, for the AI to tell in its own words. */
function comingSceneLines(world, { scene, isNew, choices }) {
  const people = world.npcs.filter(npc => scene.npcs.includes(npc.id) || scene.text.includes(npc.name));
  const place = world.locations.find(l => l.id === scene.loc);
  return [
    isNew
      ? `\n[다음 장면 — "nextScene"에 쓸 것]\n장소: ${place.name}. 나오는 인물: ${people.map(p => `${p.name}(${p.role}, 말투: ${p.voice})`).join(' / ') || '주인공 혼자'}\n뼈대:\n${scene.text}\n뼈대의 장소, 인물, 사건, 대사를 하는 사람, 드러나는 사실은 모두 지키고 다른 사실을 보태지 않는다. 문장은 베끼지 말고, 지금까지 겪은 일과 주인공의 능력이 묻어나게 새로 쓴다. 앞 장면에서 이곳까지 어떻게 왔는지 한두 문장으로 잇고, 선택하기 직전에 멈춘다. 공백 포함 500~900자, 문단 사이 줄바꿈. 선택지를 본문에 늘어놓지 마라.`
      : '\n[다음 선택지] 장면은 그대로다. 방금 실패한 뒤에 다시 해 볼 만한 말로 선택지를 고쳐 쓴다.',
    `"nextChoices"에는 아래 길마다 선택지 한 문장을 쓴다. 하려는 일은 그대로 두되 아래 문장을 그대로 베끼면 안 된다. 당신이 쓴 장면의 물건, 손짓, 상대의 말을 넣어 이 판에만 있는 문장으로 바꾼다. (예: ‘석상에게 고개를 숙인다.’ → ‘떨어진 돌가루를 손으로 쓸어 치우고, 여덟 손 앞에 고개를 숙인다.’) 한 문장 20~60자, ‘~한다.’로 끝낸다. 결과를 미리 말하지 마라.\n${choices.map(c => `- ${c.path}: ${c.text}`).join('\n')}`
  ];
}

/** Tells the AI which scene to write and where to stop. */
export function buildStoryDirective(world, state, actionText, choiceMeta, roll) {
  const verdict = judgeStoryTurn(world, state, actionText, choiceMeta, roll);
  if (state.story.open) return openDirective(world, state, verdict, choiceMeta);
  const status = getStoryStatus(world, state);
  const lines = [
    '\n[📖 이야기 진행 규칙 — 반드시 지킬 것]',
    `플레이어의 이름은 ${state.playerName}이다. ${world.story.about || '딸을 찾는 아버지다.'} 서술에서는 이름 대신 '당신'이라고 부른다. 이름은 다른 인물의 대사에서만 쓴다.`,
    `주인공이 지금 바라는 것: ${status.goal}`,
    `장면 상황: ${shorten(state.story.told?.scene || verdict.scene.text)}`,
    `세상: ${status.stability >= 50 ? '흔들리지만 버티고 있다' : status.stability >= 25 ? '곳곳이 무너지고 있다' : '거의 무너졌다'}. 딸을 향한 마음과 기억: ${status.bond >= 60 ? '또렷하고 단단하다' : status.bond >= 30 ? '흔들리고 있다' : '많이 흐려졌다'}.`
  ];
  if (learnsSkills(state)) {
    lines.push(state.skills.length
      ? `주인공이 익힌 기술: ${state.skills.map(s => `${s.name}(${s.desc})`).join(' / ')}. 여기에 없는 기술은 쓰지 못한다.`
      : '주인공은 아직 아무 기술도 모르는 평범한 아버지다. 무공, 마법, 특수 능력을 쓰게 하지 마라.');
  }
  if (world.story.plan) lines.push(...adventureLines(world, state));
  const souls = soulDirective(state, choiceMeta?.skillId) || bindingDirective(state, choiceMeta?.skillId);
  if (souls) lines.push(souls);
  if (verdict.kind === 'final') {
    lines.push(`이번 턴에 이야기가 끝난다. 결말은 '${verdict.ending.title}'로 확정됐다. 다음 내용을 뼈대로 여운 있게 쓰고 다른 결말로 바꾸지 마라:\n${verdict.ending.text}`);
    lines.push('조연들과 세상의 뒷이야기는 시스템이 이어서 보여 준다. 미리 쓰지 마라.');
  } else {
    lines.push(`이번 턴의 결과(뼈대, 뜻을 바꾸지 말고 풍부하게 펼칠 것): ${describeStoryTurn(verdict, actionText)}`);
    lines.push(verdict.kind === 'scene' && verdict.advances
      ? world.story.plan ? '"narrative"는 이 장면을 마무리하는 데서 멈춰라. 다음 장면은 "nextScene"에만 쓴다. 다음 장면의 장소, 인물, 사건을 "narrative"에 미리 쓰면 같은 일이 두 번 일어난다.'
        : '이 장면을 마무리하는 데서 멈춰라. 다음 장면은 시스템이 이어서 보여 주므로 미리 쓰지 마라.'
      : '장면은 아직 끝나지 않았다. 새로운 장소로 옮기거나 사건을 해결하지 마라.');
    // People also come up in the authored text of a scene, not only in its cast
    const told = [verdict.scene.text, describeStoryTurn(verdict, actionText)].join(' ');
    const here = world.npcs.filter(npc => verdict.scene.npcs.includes(npc.id) || told.includes(npc.name));
    lines.push(`이 자리에 있는 인물: ${['주인공', ...here.map(npc => npc.name)].join(', ')}. 앞에서 함께 있던 다른 인물은 이 자리에 없다. 등장시키지 말고 말도 시키지 마라.`);
    const waiting = notYetMet(world, state.story).filter(npc => npc.id !== world.story.bondNpcId);
    if (world.story.plan) lines.push('위에 적히지 않은 새 인물에게 이름을 붙이지 마라.'); // Naming the others would give the story away
    else if (waiting.length) lines.push(`아직 등장하지 않은 인물: ${waiting.map(npc => npc.name).join(', ')}. 이름도, 모습도, 목소리도 쓰지 마라.`);
    lines.push('인물의 숨은 사연이나 비밀을 새로 밝히지 마라. 위에 적힌 장면과 결과에 나온 것만 쓴다.');
    if (state.story.marks?.length) lines.push(`주인공이 이미 겪거나 알아낸 것: ${state.story.marks.map(m => m.label).join(' / ')}`);
    if (!hasMetBond(world, state.story)) lines.push(world.story.plan
      ? '수정이는 아직 어디에도 나오지 않는다. 멀리서 보이거나, 눈이 마주치거나, 목소리가 들리게 하지 마라. 뼈대에 적힌 흔적만 쓴다.'
      : '딸을 아직 만나게 하지 마라. 목소리와 흔적만 허용한다.');
    const coming = sceneToWrite(world, state, verdict);
    if (coming) lines.push(...comingSceneLines(world, coming));
    lines.push('"isEnding"은 false로 둔다. "choices"는 시스템이 정하므로 빈 배열로 둔다.');
  }
  return lines.join('\n');
}
