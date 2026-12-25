// Scenario: the part of an authored world that its writer may change from the admin page.
// The same checks run before publishing and again before a visitor plays a published scenario.
import { STORY_SKILLS } from './skillBrain.js?v=1.3.0';

export const SCENARIO_PATHS = ['angel', 'demon', 'human', 'watcher'];
export const SCENARIO_STATS = ['PWR', 'AGI', 'VIT', 'ARC', 'SNS', 'INF'];
export const SCENARIO_LIMITS = {
  acts: 12, scenes: 60, choices: [2, 4], dc: [8, 20],
  title: 60, choiceText: 120, premise: 400, text: 12000, fate: 600, extraEndings: 12, links: 40, npcStat: [1, 30], mark: 40
};
const FATE_NAMES = { good: '좋은 쪽', middle: '그대로', bad: '나쁜 쪽' };
const AWAKEN_SCENES = 3; // Angel and demon endings open after three choices on that path
const PATH_NAMES = { angel: '천사', demon: '악마', human: '인간', watcher: '방관' };

/** {이름} and {과거} stand for the player's name and chosen past. */
export function fillOpening(text, playerName, cls) {
  return text.replaceAll('{이름}', () => playerName).replaceAll('{과거}', () => cls.name);
}

export function extractScenario(world) {
  const { acts, finale, endings, deathTitle, fates, city, trueEnding, links = [], extraEndings = [], endingSerial = 0 } = world.story;
  return structuredClone({ title: world.title, premise: world.premise, opening: world.openingText, cover: world.cover || null, acts, finale, endings, deathTitle, fates, city, trueEnding, links, extraEndings, endingSerial, npcStats: Object.fromEntries(world.npcs.filter(n => n.stats).map(n => [n.id, n.stats])) });
}

const isObject = value => Boolean(value) && typeof value === 'object';
const choicesOf = acts => acts.flatMap(act => (Array.isArray(act?.scenes) ? act.scenes : []).flatMap(scene =>
  (Array.isArray(scene?.choices) ? scene.choices : []).filter(isObject).map(choice => ({ scene, choice }))));

/** Scenarios written before a choice could teach a skill, or be against somebody, get the world's own, matched by scene or by text. */
function addMissing(field, scenario, world) {
  if (!Array.isArray(scenario?.acts) || choicesOf(scenario.acts).some(({ choice }) => choice[field] !== undefined)) return scenario;
  const known = choicesOf(world.story.acts).filter(({ choice }) => choice[field]);
  const filled = structuredClone(scenario);
  for (const { scene, choice } of choicesOf(filled.acts)) {
    const match = known.find(k => k.choice.path === choice.path
      && (k.scene.title === scene.title || k.choice.text === choice.text || k.choice.win === choice.win))?.choice;
    const fits = match && (field !== 'foe' || (Array.isArray(scene.npcs) && scene.npcs.includes(match.foe))) && (field !== 'duel' || choice.foe);
    choice[field] = fits ? match[field] : null;
    // A difficulty against somebody only describes the situation, so the old number no longer says the same
    if (fits && field === 'foe') choice.dc = match.dc;
  }
  return filled;
}

/** Scenarios written before characters had fates get the world's own, matched by choice so edited scenes keep theirs. */
export function addMissingFates(original, world) {
  const given = ['skill', 'foe', 'mark', 'duel'].reduce((given, field) => addMissing(field, given, world), original);
  // Written before texts about two characters existed
  const scenario = given && !given.links ? { ...given, links: structuredClone(world.story.links || []) } : given;
  if (!scenario || scenario.fates || !Array.isArray(scenario.acts)) return scenario;
  const known = world.story.acts.flatMap(act => act.scenes.flatMap(scene => scene.choices)).filter(c => c.fate);
  const filled = structuredClone(scenario);
  for (const act of filled.acts) for (const scene of act?.scenes || []) for (const choice of scene?.choices || []) {
    if (choice) choice.fate = known.find(k => k.path === choice.path && (k.text === choice.text || k.win === choice.win))?.fate || null;
  }
  return { ...filled, fates: structuredClone(world.story.fates), city: { ...world.story.city } };
}

/** The same world, telling the given scenario. */
export function applyScenario(world, given) {
  const scenario = addMissingFates(given, world);
  const { title, premise, opening, cover = null, acts, finale, endings, deathTitle, fates, city, links, trueEnding = world.story.trueEnding, extraEndings = [], endingSerial = 0, npcStats = {} } = scenario;
  return {
    ...world,
    npcs: world.npcs.map(npc => (npcStats[npc.id] ? { ...npc, stats: npcStats[npc.id] } : npc)),
    title,
    premise,
    cover,
    openingText: opening,
    opening: (playerName, cls) => fillOpening(opening, playerName, cls),
    story: { ...world.story, acts, finale, endings, deathTitle, fates, city, trueEnding, links, extraEndings, endingSerial },
    scenario
  };
}

/**
 * Keeps only known fields and lists what must be fixed before publishing.
 * `at` names the place to fix: 'intro', 'act:0', 'scene:0:1', 'finale', 'endings', 'extras', 'fates', 'cast' or 'links'.
 */
export function checkScenario(given, world) {
  const input = addMissingFates(given, world);
  const errors = [];
  const fail = (at, message) => errors.push({ at, message });
  const text = (value, max, at, name) => {
    const clean = typeof value === 'string' ? value.trim() : '';
    if (!clean) fail(at, `비어 있는 칸: ${name}`);
    else if (clean.length > max) fail(at, `${name}: ${max}자까지 쓸 수 있습니다. 지금 ${clean.length}자입니다.`);
    return clean;
  };
  const list = value => (Array.isArray(value) ? value : []);
  const locations = new Set(world.locations.map(l => l.id));
  const npcs = new Set(world.npcs.map(n => n.id));
  const { title: T, text: LONG, choiceText: SHORT, dc: [minDc, maxDc] } = SCENARIO_LIMITS;

  const place = (raw, at) => {
    if (!locations.has(raw?.loc)) fail(at, '장소를 골라 주세요.');
    return { loc: raw?.loc, npcs: [...new Set(list(raw?.npcs))].filter(id => npcs.has(id)) };
  };
  const choice = (raw, at, label) => {
    const name = PATH_NAMES[raw?.path] || label;
    if (!SCENARIO_PATHS.includes(raw?.path)) fail(at, `${label}의 길을 골라 주세요.`);
    if (!SCENARIO_STATS.includes(raw?.stat)) fail(at, `${name} 선택지의 능력치를 골라 주세요.`);
    if (!Number.isInteger(raw?.dc) || raw.dc < minDc || raw.dc > maxDc) fail(at, `${name} 선택지의 난이도는 ${minDc}~${maxDc} 사이 숫자여야 합니다.`);
    return { path: raw?.path, stat: raw?.stat, dc: raw?.dc, text: text(raw?.text, SHORT, at, `${name} 선택지 문장`) };
  };

  const cast = world.npcs.filter(n => n.id !== world.story.bondNpcId);
  const fateOf = (raw, at, label) => {
    if (!raw) return null;
    if (!cast.some(n => n.id === raw.npc) || !['good', 'bad'].includes(raw.to)) {
      fail(at, `${label} 선택지에서 앞날이 바뀌는 인물을 다시 골라 주세요.`);
      return null;
    }
    return { npc: raw.npc, to: raw.to };
  };

  const foeOf = (id, scene, at, label) => {
    if (!id) return null;
    if (npcs.has(id) && list(scene?.npcs).includes(id)) return id;
    fail(at, `${label} 선택지에서 겨루는 상대가 이 장면에 나오지 않습니다. 상대를 다시 고르거나 등장인물에 넣어 주세요.`);
    return null;
  };

  const duelOf = (raw, at, label) => {
    if (!raw?.duel) return null;
    if (!['press', 'hold', 'feint'].includes(raw.duel)) fail(at, `${label} 선택지에서 상대가 싸우는 방식을 다시 골라 주세요.`);
    else if (!raw.foe) fail(at, `${label} 선택지를 세 합 대결로 하려면 겨루는 상대를 골라 주세요.`);
    return raw.duel;
  };

  const markOf = (raw, at, label) => {
    if (!raw) return null;
    if (!npcs.has(raw.npc) || ![2, -2].includes(raw.by)) {
      fail(at, `${label} 선택지에서 ‘다음 대결에 남는 것’의 인물과 효과를 다시 골라 주세요.`);
      return null;
    }
    return { npc: raw.npc, by: raw.by, label: text(raw.label, SCENARIO_LIMITS.mark, at, `${label} 선택지에서 다음 대결에 남는 것`) };
  };

  const scenario = {
    title: text(input?.title, T, 'intro', '작품 제목'),
    premise: text(input?.premise, SCENARIO_LIMITS.premise, 'intro', '작품 소개'),
    opening: text(input?.opening, LONG, 'intro', '첫 장면 글')
  };

  // A cover is only a look, so a broken one is dropped instead of stopping the writer
  const { paletteId, emblemId, subtitle } = input?.cover || {};
  const isId = value => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value);
  scenario.cover = isId(paletteId) && isId(emblemId) ? { paletteId, emblemId, subtitle: String(subtitle || '').trim().slice(0, 32) } : null;

  const acts = list(input?.acts);
  if (!acts.length) fail('intro', '막이 하나 이상 필요합니다.');
  if (acts.length > SCENARIO_LIMITS.acts) fail('intro', `막은 ${SCENARIO_LIMITS.acts}개까지 만들 수 있습니다.`);
  scenario.acts = acts.map((act, a) => {
    const at = `act:${a}`;
    if (!list(act?.scenes).length) fail(at, '이 막에 장면이 없습니다.');
    return {
      title: text(act?.title, T, at, '막 제목'),
      goal: text(act?.goal, SHORT, at, '막의 목표'),
      scenes: list(act?.scenes).map((scene, s) => {
        const here = `scene:${a}:${s}`;
        const choices = list(scene?.choices);
        const [min, max] = SCENARIO_LIMITS.choices;
        if (choices.length < min || choices.length > max) fail(here, `선택지는 ${min}~${max}개여야 합니다.`);
        if (new Set(choices.map(c => c?.path)).size !== choices.length) fail(here, '한 장면에 같은 길의 선택지가 두 개 있습니다.');
        return {
          ...place(scene, here),
          ...(scene?.soul === true ? { soul: true } : {}),
          title: text(scene?.title, T, here, '장면 제목'),
          text: text(scene?.text, LONG, here, '장면 글'),
          choices: choices.map((raw, i) => {
            const c = choice(raw, here, `${i + 1}번 선택지`);
            const name = PATH_NAMES[c.path] || `${i + 1}번 선택지`;
            return { ...c, win: text(raw?.win, LONG, here, `${name} 성공 글`), lose: text(raw?.lose, LONG, here, `${name} 실패 글`), isFight: raw?.isFight === true, fate: fateOf(raw?.fate, here, name), skill: STORY_SKILLS.some(k => k.id === raw?.skill) ? raw.skill : null, foe: foeOf(raw?.foe, scene, here, name), mark: markOf(raw?.mark, here, name), duel: duelOf(raw, here, name) };
          })
        };
      })
    };
  });
  const scenes = scenario.acts.flatMap(act => act.scenes);
  if (scenes.length > SCENARIO_LIMITS.scenes) fail('intro', `장면은 모두 ${SCENARIO_LIMITS.scenes}개까지 만들 수 있습니다.`);
  for (const path of ['angel', 'demon']) {
    const count = scenes.filter(s => s.choices.some(c => c.path === path)).length;
    if (count < AWAKEN_SCENES) fail('intro', `${PATH_NAMES[path]} 선택지가 있는 장면이 ${count}개입니다. ${AWAKEN_SCENES}개 이상이어야 ${PATH_NAMES[path]} 결말에 갈 수 있습니다.`);
  }

  const finale = input?.finale;
  const finalChoices = SCENARIO_PATHS.map(path => choice({ ...list(finale?.choices).find(c => c?.path === path), path }, 'finale', PATH_NAMES[path]));
  scenario.finale = {
    ...place(finale, 'finale'),
    title: text(finale?.title, T, 'finale', '막 제목'),
    goal: text(finale?.goal, SHORT, 'finale', '막의 목표'),
    text: text(finale?.text, LONG, 'finale', '장면 글'),
    choices: finalChoices
  };

  scenario.endings = Object.fromEntries(Object.entries(world.story.endings).map(([key, original]) => {
    const raw = input?.endings?.[key];
    return [key, {
      title: text(raw?.title, T, 'endings', `결말 제목(${original.title})`),
      text: text(raw?.text, LONG, 'endings', `결말 글(${original.title})`)
    }];
  }));
  scenario.deathTitle = text(input?.deathTitle, T, 'endings', '쓰러졌을 때의 결말 제목');
  const three = (raw, name) => Object.fromEntries(Object.entries(FATE_NAMES).map(([to, label]) =>
    [to, text(raw?.[to], SCENARIO_LIMITS.fate, 'fates', `${name} 뒷이야기(${label})`)]));
  scenario.fates = Object.fromEntries(cast.map(npc => [npc.id, three(input?.fates?.[npc.id], npc.name)]));
  scenario.city = three(input?.city, '세상');

  const links = list(input?.links);
  if (links.length > SCENARIO_LIMITS.links) fail('links', `이어지는 뒷이야기는 ${SCENARIO_LIMITS.links}개까지 만들 수 있습니다.`);
  scenario.links = links.map((raw, i) => {
    const name = `이어지는 뒷이야기 ${i + 1}`;
    const who = list(raw?.who).map(w => ({ npc: w?.npc, to: w?.to }))
      .filter(w => cast.some(n => n.id === w.npc) && Object.hasOwn(FATE_NAMES, w.to ?? ''));
    if (who.length !== 2 || who[0].npc === who[1].npc) fail('links', `${name}: 서로 다른 두 인물을 골라 주세요.`);
    return { who, text: text(raw?.text, SCENARIO_LIMITS.fate, 'links', name) };
  });

  const [minStat, maxStat] = SCENARIO_LIMITS.npcStat;
  scenario.npcStats = Object.fromEntries(world.npcs.filter(n => n.stats).map(npc => [npc.id, Object.fromEntries(SCENARIO_STATS.map(key => {
    const value = input?.npcStats ? input.npcStats[npc.id]?.[key] : npc.stats[key];
    if (!Number.isInteger(value) || value < minStat || value > maxStat) fail('cast', `${npc.name}의 능력치는 ${minStat}~${maxStat} 사이 숫자여야 합니다.`);
    return [key, value];
  }))]));

  const gauge = (value, name) => {
    if (value === null || value === undefined) return null;
    if (Number.isInteger(value) && value >= 0 && value <= 100) return value;
    fail('extras', `${name}: 0~100 사이 숫자를 적거나 비워 두세요.`);
    return null;
  };
  scenario.trueEnding = Object.fromEntries([['bond', '딸과의 유대'], ['stability', '세계 안정']].map(([key, label]) => {
    const value = input?.trueEnding ? input.trueEnding[key] : world.story.trueEnding[key];
    if (!Number.isInteger(value) || value < 0 || value > 100) fail('endings', `‘${scenario.endings.wayHome.title}’에 필요한 ${label}: 0~100 사이 숫자를 적어 주세요.`);
    return [key, value];
  }));
  const extras = list(input?.extraEndings);
  if (extras.length > SCENARIO_LIMITS.extraEndings) fail('extras', `추가 결말은 ${SCENARIO_LIMITS.extraEndings}개까지 만들 수 있습니다.`);
  scenario.extraEndings = extras.map((raw, i) => {
    const name = `추가 결말 ${i + 1}`;
    const given = raw?.when || {};
    const when = {
      path: SCENARIO_PATHS.includes(given.path) ? given.path : null,
      success: typeof given.success === 'boolean' ? given.success : null,
      fates: Object.fromEntries(cast.map(npc => [npc.id, given.fates?.[npc.id]]).filter(([, to]) => Object.hasOwn(FATE_NAMES, to ?? '')))
    };
    for (const [key, label] of [['Stability', '세계 안정'], ['Bond', '딸과의 유대']]) {
      const min = when[`min${key}`] = gauge(given[`min${key}`], `${name} ${label}`);
      const max = when[`max${key}`] = gauge(given[`max${key}`], `${name} ${label}`);
      if (min !== null && max !== null && min > max) fail('extras', `${name} ${label}: 최소가 최대보다 큽니다.`);
    }
    const { fates, ...single } = when;
    if (!Object.keys(fates).length && Object.values(single).every(v => v === null)) fail('extras', `${name}: 조건을 하나 이상 정해 주세요. 조건이 없으면 다른 결말이 모두 가려집니다.`);
    if (!Number.isInteger(raw?.no) || raw.no < 1 || extras.findIndex(x => x?.no === raw.no) !== i) fail('extras', `${name}: 결말 번호가 잘못되었습니다. 지우고 다시 만들어 주세요.`);
    return { no: raw?.no, title: text(raw?.title, T, 'extras', `${name} 제목`), text: text(raw?.text, LONG, 'extras', `${name} 글`), when };
  });
  // Numbers of deleted endings are never given out again
  scenario.endingSerial = Math.max(0, Number.isInteger(input?.endingSerial) ? input.endingSerial : 0, ...scenario.extraEndings.map(e => e.no || 0));
  return { scenario, errors };
}
