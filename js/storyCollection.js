// Story Collection: which endings, fates and city states this browser's player has seen.
import { CITY_STATES, ENDING_PATHS, FATES, STORY_PATHS, allEndings, supportingCast } from './core/storyArc.js?v=1.105.0';

const KEY = 'nanip_story_endings_v1';
const FATE_LABELS = { good: '밝은 앞날', middle: '그대로의 날들', bad: '어두운 앞날', bound: '당신의 종' };

export const formatEndingNumber = number => `결말 No. ${number.toLocaleString('ko-KR')}`;

const fateId = c => `${c.id}:${c.bound ? 'bound' : c.to}`;
const statesOf = npc => (npc.bound ? [...FATES, 'bound'] : FATES);

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

/** { endings: [key], fates: ['npcId:good'], cities: ['good' or 'cityId:good'], numbers: [n], texts: { item: how it read last time } } */
export function loadCollection(worldId) {
  return { endings: [], fates: [], cities: [], numbers: [], texts: {}, ...readAll()[worldId] };
}

/** Adds a finished story. Adding the same one again changes nothing. */
export function collectEpilogue(worldId, epilogue) {
  const seen = loadCollection(worldId);
  const cast = epilogue.cast.filter(c => !c.guest); // guests from the vault differ from game to game
  const add = (list, ...items) => [...new Set([...list, ...items])];
  const city = epilogue.city.id ? `${epilogue.city.id}:${epilogue.city.to}` : epilogue.city.to;
  const next = {
    endings: add(seen.endings, epilogue.key),
    fates: add(seen.fates, ...cast.map(fateId)),
    cities: add(seen.cities, city),
    numbers: add(seen.numbers, epilogue.number),
    texts: { ...seen.texts, [epilogue.key]: epilogue.text, ...Object.fromEntries(cast.map(c => [fateId(c), c.text])) }
  };
  try { localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [worldId]: next })); } catch {}
  return next;
}

/** `book` lists everybody and every world the adventures can bring; without it, the one fixed story of `world` is shown. */
export function renderCollection(world, escapeHtml, book = null) {
  const seen = loadCollection(world.id);
  const { fates, city } = world.story;
  const endings = book ? world.story.endings : allEndings(world);
  const seenEndings = Object.keys(endings).filter(key => seen.endings.includes(key)); // The writer may have removed some
  const hint = (key, e) => (e.when ? '아직 보지 못한 결말 · 숨은 조건' : `아직 보지 못한 결말 · ${STORY_PATHS[e.path || ENDING_PATHS[key]].label}의 길`);
  const cast = book ? book.cast : supportingCast(world).map(npc => ({ id: npc.id, name: npc.name, fates: fates[npc.id] }));
  const seenFates = cast.flatMap(npc => statesOf(npc).map(to => `${npc.id}:${to}`)).filter(id => seen.fates.includes(id));
  const places = book ? book.cities.map(c => ({ ...c, prefix: `${c.id}:` })) : [{ name: '', city, prefix: '' }];
  const seenCities = places.flatMap(p => CITY_STATES.map(to => p.prefix + to)).filter(id => seen.cities.includes(id));
  const entry = (found, title, text, hint) => (found
    ? `<details class="sb-entry"><summary>${escapeHtml(title)}</summary><p>${escapeHtml(text)}</p></details>`
    : `<div class="sb-entry sb-unseen">${escapeHtml(hint)}</div>`);
  const three = (states, texts, isSeen) => states.map(to => entry(isSeen(to), FATE_LABELS[to], texts[to], '？')).join('');
  // Names of those the player has not met would give adventures away
  const known = (list, isKnown) => (book ? list.filter(isKnown) : list);
  const unmet = (list, isKnown, label) => (book && known(list, isKnown).length < list.length ? `<div class="sb-entry sb-unseen">${label} ${list.length - known(list, isKnown).length}</div>` : '');
  return `
    <p class="field-help">끝까지 플레이할 때마다 채워집니다. 지금까지 서로 다른 결말 조합 ${seen.numbers.length}개를 보았습니다. 기록은 이 브라우저에 저장됩니다.</p>
    <h4>큰 결말 ${seenEndings.length} / ${Object.keys(endings).length}</h4>
    <div class="sb-grid">${Object.entries(endings).map(([key, e]) =>
      entry(seenEndings.includes(key), e.title, seen.texts[key] || e.text, hint(key, e))).join('')}</div>
    <h4>인물들의 뒷이야기 ${seenFates.length} / ${cast.reduce((sum, npc) => sum + statesOf(npc).length, 0)}</h4>
    ${known(cast, npc => seenFates.some(id => id.startsWith(`${npc.id}:`))).map(npc => `<div class="sb-person"><strong>${escapeHtml(npc.name)}</strong><div class="sb-grid">${three(statesOf(npc), Object.fromEntries(statesOf(npc).map(to => [to, seen.texts[`${npc.id}:${to}`] || npc.fates[to] || npc.bound])), to => seenFates.includes(`${npc.id}:${to}`))}</div></div>`).join('')}${unmet(cast, npc => seenFates.some(id => id.startsWith(`${npc.id}:`)), '아직 만나지 못한 인물')}
    <h4>세상의 모습 ${seenCities.length} / ${places.length * CITY_STATES.length}</h4>
    ${known(places, p => seenCities.some(id => id.startsWith(p.prefix))).map(p => `<div class="sb-person">${p.name ? `<strong>${escapeHtml(p.name)}</strong>` : ''}<div class="sb-grid">${three(CITY_STATES, p.city, to => seenCities.includes(p.prefix + to))}</div></div>`).join('')}${unmet(places, p => seenCities.some(id => id.startsWith(p.prefix)), '아직 보지 못한 세상')}`;
}
