// Scenario Chapters: shows every piece of writing in a scenario as a chapter of the studio (서재),
// so all of its writing tools work on scenarios. Only words pass through here, never difficulties or conditions.
import { SCENARIO_LIMITS } from './scenario.js?v=1.10.0';
import { STORY_PATHS, supportingCast } from './storyArc.js?v=1.141.0';

const { text: LONG, fate: SHORT } = SCENARIO_LIMITS;
const FATE_LABELS = { good: '좋은 쪽', middle: '바뀌지 않았을 때', bad: '나쁜 쪽' };
const CITY_LABELS = { good: '세계가 안정됐을 때', middle: '불안한 채일 때', bad: '무너졌을 때' };
const LENGTHS = { opening: '500~1,000', scene: '400~900', result: '150~400', ending: '500~1,000', epilogue: '80~250' };

/**
 * Chapters in the order the studio counts them: first what every player reads, then the rest.
 * key: a stable place name. tab: short label. group: chapters shown together. before: key of the text it follows.
 * hasTitle: whether the chapter title is the scenario's own. main: always has a tab.
 */
export function scenarioChapters(scenario, world) {
  const main = [];
  const rest = [];
  const add = (list, chapter) => list.push({ max: LONG, group: chapter.key, before: null, hasTitle: false, main: list === main, ...chapter });

  add(main, { key: 'opening', tab: '첫 장면', title: '첫 장면', content: scenario.opening, kind: 'opening' });
  let last = 'opening';
  scenario.acts.forEach((act, a) => act.scenes.forEach((scene, s) => {
    const key = `scene:${a}:${s}`;
    add(main, { key, tab: `${a + 1}막 ${s + 1}`, title: scene.title, content: scene.text, kind: 'scene', hasTitle: true, before: last });
    last = key;
    scene.choices.forEach((choice, c) => {
      const path = STORY_PATHS[choice.path]?.label || `${c + 1}번`;
      for (const [part, label] of [['win', '성공'], ['lose', '실패']]) {
        add(rest, { key: `${part}:${a}:${s}:${c}`, tab: `${path} ${label}`, title: `${a + 1}막 ${s + 1}장면 · ${path} 선택 ${label}`, content: choice[part], kind: 'result', group: key, before: key });
      }
    });
  }));
  add(main, { key: 'finale', tab: '마지막 막', title: scenario.finale.title, content: scenario.finale.text, kind: 'scene', hasTitle: true, before: last });
  for (const [id, ending] of Object.entries(scenario.endings)) {
    add(main, { key: `ending:${id}`, tab: `결말 ${ending.title}`, title: ending.title, content: ending.text, kind: 'ending', hasTitle: true, before: 'finale' });
  }
  for (const extra of scenario.extraEndings) {
    add(main, { key: `extra:${extra.no}`, tab: `추가 결말 ${extra.title}`, title: extra.title, content: extra.text, kind: 'ending', hasTitle: true, before: 'finale' });
  }

  const epilogue = (key, group, tab, title, content) => add(rest, { key, tab, title, content, kind: 'epilogue', group, max: SHORT });
  const nameOf = id => world.npcs.find(n => n.id === id)?.name || '';
  for (const npc of supportingCast(world)) for (const [to, label] of Object.entries(FATE_LABELS)) {
    epilogue(`fate:${npc.id}:${to}`, 'fates', `${npc.name} ${label}`, `${npc.name}의 뒷이야기 · ${label}`, scenario.fates[npc.id]?.[to]);
  }
  for (const [to, label] of Object.entries(CITY_LABELS)) {
    epilogue(`city:${to}`, 'fates', `세상 ${label}`, `세상의 뒷이야기 · ${label}`, scenario.city[to]);
  }
  scenario.links.forEach((link, i) => {
    const who = link.who.map(w => `${nameOf(w.npc)} ${FATE_LABELS[w.to]}`).join(', ');
    epilogue(`link:${i}`, 'links', `이어지는 글 ${i + 1}`, `이어지는 뒷이야기 ${i + 1} · ${who}`, link.text);
  });
  // The first of these always has a tab, so the group can be found
  for (const group of ['fates', 'links']) {
    const first = rest.find(ch => ch.group === group);
    if (first) first.main = true;
  }
  return [...main, ...rest].map(ch => ({ ...ch, title: ch.title || '', content: ch.content || '' }));
}

function place(scenario, key) {
  const [kind, x, y, z] = key.split(':');
  const scene = scenario.acts[x]?.scenes[y];
  return {
    opening: () => [scenario, 'opening'],
    scene: () => [scene, 'text'],
    win: () => [scene?.choices[z], 'win'],
    lose: () => [scene?.choices[z], 'lose'],
    finale: () => [scenario.finale, 'text'],
    ending: () => [scenario.endings[x], 'text'],
    extra: () => [scenario.extraEndings.find(e => String(e.no) === x), 'text'],
    fate: () => [scenario.fates[x], y],
    city: () => [scenario.city, x],
    link: () => [scenario.links[x], 'text']
  }[kind]();
}

/** Puts the chapters' words back into the scenario. Everything else in it stays as it is. */
export function writeChapters(scenario, chapters) {
  for (const { key, title, content, hasTitle } of chapters) {
    const [target, field] = place(scenario, key);
    if (!target) continue;
    target[field] = content;
    if (hasTitle && title) target.title = title;
  }
}

/** A novel's chapters go into the scenes in order. Returns how many found a place. */
export function pourNovel(scenario, novel) {
  const scenes = scenario.acts.flatMap(act => act.scenes);
  const used = novel.slice(0, scenes.length);
  used.forEach(({ title, content }, i) => {
    scenes[i].text = content;
    if (title) scenes[i].title = title.slice(0, SCENARIO_LIMITS.title);
  });
  return used.length;
}

/** After scenes were added, moved or deleted, a remembered summary follows its chapter's title. */
export function realignSummaries(summaries, chapters) {
  const seen = new Set();
  return summaries.flatMap(summary => {
    const at = chapters.findIndex(ch => ch.title && ch.title === summary.title);
    if (at < 0 || seen.has(at)) return [];
    seen.add(at);
    return [{ ...summary, chapterNo: at + 1 }];
  }).sort((x, y) => x.chapterNo - y.chapterNo);
}

/** What the studio knows about the story before the writer adds anything. */
export function scenarioBible(world) {
  return {
    canonPins: [
      '주인공은 독자 자신이다. 언제나 ‘당신’이라고 부른다.',
      `${world.npcs.find(n => n.id === world.story.bondNpcId).name}과(와) 주인공은 가족이다. 가족애만 그린다.`
    ],
    characterStates: world.npcs.map(npc => ({ name: npc.name, status: '생존', note: `${npc.role}. 바라는 것: ${npc.goal}`, voice: npc.voice }))
  };
}

/** The persona a scenario starts with: its own characters instead of those of another novel. */
export function scenarioCast(world) {
  return {
    npcs: world.npcs.map(n => ({ name: n.name, role: n.role, faction: n.faction, personality: n.voice, goal: n.goal })),
    factions: world.factions.map(f => (typeof f === 'string' ? { name: f, alignment: '', summary: '' } : f))
  };
}

/** Tells the AI which piece it is writing and how that piece is used in the game. */
export function chapterBrief(scenario, world, chapter) {
  const [kind, x, y, z] = chapter.key.split(':');
  const lines = [`[지금 쓰는 글] ${chapter.title || '제목 없는 장면'}`];
  const about = scene => {
    const loc = world.locations.find(l => l.id === scene.loc);
    if (loc) lines.push(`장소: ${loc.name}. ${loc.desc}`);
    const cast = world.npcs.filter(n => scene.npcs.includes(n.id));
    if (cast.length) lines.push(`등장인물: ${cast.map(n => `${n.name}(${n.role}, 말투: ${n.voice})`).join(' / ')}`);
  };
  const offered = choices => choices.map(c => c.text).filter(Boolean).join(' / ');

  if (kind === 'opening') {
    lines.push('게임이 시작될 때 처음 읽는 글이다. {이름}과 {과거}는 독자의 이름과 직업으로 바뀌니 그대로 남겨 둔다.');
  } else if (kind === 'scene' || kind === 'finale') {
    const act = kind === 'scene' ? scenario.acts[x] : scenario.finale;
    const scene = kind === 'scene' ? act.scenes[y] : act;
    lines.push(`막의 목표: ${act.goal}`);
    about(scene);
    lines.push(`글이 끝나면 독자가 고를 선택지: ${offered(scene.choices)}`, '선택 직전에서 멈춘다. 주인공이 무엇을 고르는지 대신 정하지 않는다.');
  } else if (kind === 'win' || kind === 'lose') {
    const scene = scenario.acts[x].scenes[y];
    const choice = scene.choices[z];
    about(scene);
    lines.push(`앞 장면: ${scene.text.slice(-700)}`, `독자의 선택: ${choice.text}`,
      `이 선택이 ${kind === 'win' ? '성공했을' : '실패했을'} 때의 결과를 쓴다. 이 장면을 마무리하고 다음 장면으로 넘어갈 수 있게 끝낸다.`);
  } else if (kind === 'ending' || kind === 'extra') {
    lines.push('이야기 전체의 마지막 글이다. 여운을 남기고 끝낸다. 다음 편을 예고하지 않는다.');
  } else {
    lines.push('결말 뒤에 붙는 짧은 뒷이야기다. 한 문단으로 쓴다. 다른 인물의 앞날은 정하지 않는다.');
  }
  lines.push(`길이: ${LENGTHS[chapter.kind]}자가 알맞고 ${chapter.max.toLocaleString('ko-KR')}자를 넘을 수 없다. 능력치, 점수, 주사위 이야기는 쓰지 않는다.`);
  return lines.join('\n');
}

export const chapterLength = chapter => LENGTHS[chapter.kind];
