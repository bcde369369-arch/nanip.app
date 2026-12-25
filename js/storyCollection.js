// Story Collection: which endings, fates and city states this browser's player has seen.
import { CITY_STATES, FATES, STORY_PATHS, allEndings, supportingCast } from './core/storyArc.js?v=1.3.0';

const KEY = 'nanip_story_endings_v1';
const ENDING_PATHS = {
  gatekeeper: 'angel', fallen: 'angel', abyssFather: 'demon', contract: 'demon',
  wayHome: 'human', twoOfUs: 'human', unfinished: 'human', window: 'watcher', darkRoom: 'watcher'
};
const FATE_LABELS = { good: '밝은 앞날', middle: '그대로의 날들', bad: '어두운 앞날' };

export const formatEndingNumber = number => `결말 No. ${number.toLocaleString('ko-KR')}`;

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

/** { endings: [key], fates: ['npcId:good'], cities: ['good'], numbers: [n] } */
export function loadCollection(worldId) {
  return { endings: [], fates: [], cities: [], numbers: [], ...readAll()[worldId] };
}

/** Adds a finished story. Adding the same one again changes nothing. */
export function collectEpilogue(worldId, epilogue) {
  const seen = loadCollection(worldId);
  const add = (list, ...items) => [...new Set([...list, ...items])];
  const next = {
    endings: add(seen.endings, epilogue.key),
    fates: add(seen.fates, ...epilogue.cast.map(c => `${c.id}:${c.to}`)),
    cities: add(seen.cities, epilogue.city.to),
    numbers: add(seen.numbers, epilogue.number)
  };
  try { localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [worldId]: next })); } catch {}
  return next;
}

export function renderCollection(world, escapeHtml) {
  const seen = loadCollection(world.id);
  const { fates, city } = world.story;
  const endings = allEndings(world);
  const seenEndings = Object.keys(endings).filter(key => seen.endings.includes(key)); // The writer may have removed some
  const hint = (key, e) => (e.when ? '아직 보지 못한 결말 · 숨은 조건' : `아직 보지 못한 결말 · ${STORY_PATHS[ENDING_PATHS[key]].label}의 길`);
  const cast = supportingCast(world);
  const entry = (found, title, text, hint) => (found
    ? `<details class="sb-entry"><summary>${escapeHtml(title)}</summary><p>${escapeHtml(text)}</p></details>`
    : `<div class="sb-entry sb-unseen">${escapeHtml(hint)}</div>`);
  const three = (states, texts, isSeen) => states.map(to => entry(isSeen(to), FATE_LABELS[to], texts[to], '？')).join('');
  return `
    <p class="field-help">끝까지 플레이할 때마다 채워집니다. 지금까지 서로 다른 결말 조합 ${seen.numbers.length}개를 보았습니다. 기록은 이 브라우저에 저장됩니다.</p>
    <h4>큰 결말 ${seenEndings.length} / ${Object.keys(endings).length}</h4>
    <div class="sb-grid">${Object.entries(endings).map(([key, e]) =>
      entry(seenEndings.includes(key), e.title, e.text, hint(key, e))).join('')}</div>
    <h4>인물들의 뒷이야기 ${seen.fates.length} / ${cast.length * FATES.length}</h4>
    ${cast.map(npc => `<div class="sb-person"><strong>${escapeHtml(npc.name)}</strong><div class="sb-grid">${three(FATES, fates[npc.id], to => seen.fates.includes(`${npc.id}:${to}`))}</div></div>`).join('')}
    <h4>서울의 모습 ${seen.cities.length} / ${CITY_STATES.length}</h4>
    <div class="sb-grid">${three(CITY_STATES, city, to => seen.cities.includes(to))}</div>`;
}
