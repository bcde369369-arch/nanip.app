// A novel that was read and written down outside the site, as a file for the work book. Pure: no DOM, no storage.
// file: { format, title, size, share, outline, notes: [{ title, summary }], craft, people: [{ name, aliases, kind, count, first, <field>: text }], factions, skills }
import { GROUPS, GROUP_IDS, checkOutline } from './workBook.js?v=1.8.0';
import { SCENE_KINDS, checkStyle } from './styleEngine.js?v=1.1.0';

export const WORK_FORMAT = 'NANIP_WORK_V1';
export const FILE_MOST = 3_000_000; // letters
const MOST = { people: 80, factions: 40, skills: 60 };
const FIELD_MOST = 1800;
const PARTS = 100;

export const isFromFile = work => Boolean(work?.id.startsWith('work-file-'));

const line = value => (typeof value === 'string' || typeof value === 'number' ? String(value) : '').normalize('NFC').replace(/\s+/g, ' ').trim();
const count = (value, most) => Math.min(most, Math.max(0, Math.round(Number(value) || 0)));
const list = value => (Array.isArray(value) ? value : []).filter(v => v && typeof v === 'object');

/** The same title gives the same book on every device, so that a file opened twice makes no twin. */
export function idOf(title) {
  let h = 5381;
  for (const c of title.replace(/\s+/g, '')) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return `work-file-${h.toString(36)}`;
}

function entriesOf(file, group, before) {
  const seen = new Set();
  return list(file[group]).flatMap(item => {
    const name = line(item.name).slice(0, 40);
    if (name.length < 2 || seen.has(name)) return [];
    seen.add(name);
    const text = {};
    for (const [key] of GROUPS[group].fields) {
      const value = line(item[key]).slice(0, FIELD_MOST);
      if (value) text[key] = value;
    }
    if (!Object.keys(text).length) return [];
    const { kinds } = GROUPS[group];
    const kind = kinds.includes(item.kind) ? item.kind : kinds.at(-1);
    const aliases = [...new Set((Array.isArray(item.aliases) ? item.aliases : []).map(line))].filter(a => a.length > 1 && a.length < 20 && a !== name).slice(0, 8);
    const old = before?.[group].find(e => e.name === name);
    // What the reader wrote stays; the rest comes from the file
    for (const key of old?.edited || []) if (old.text[key]) text[key] = old.text[key];
    return [{
      name, aliases, kind, fixed: true, votes: { [kind]: 1 }, parts: [-1], facts: Object.fromEntries(Object.entries(text).map(([key, value]) => [key, [value]])), text,
      tidy: true, deep: true, count: count(item.count, 1e6), first: count(item.first, 100), ...(old?.mine ? { mine: old.mine } : {}), ...(old?.edited ? { edited: old.edited } : {})
    }];
  }).slice(0, MOST[group]).sort((a, b) => b.count - a.count).map((entry, i) => ({ id: `${group[0]}${i + 1}`, ...entry }));
}

const numbersOf = value => (value && typeof value === 'object' && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).filter(([key, n]) => /^[a-z]{2,12}$/.test(key) && Number.isFinite(n))) : null);

function craftOf(craft) {
  const scenes = {};
  for (const { id } of SCENE_KINDS) {
    const numbers = numbersOf(craft?.scenes?.[id]?.numbers);
    const style = checkStyle(craft?.scenes?.[id], '', []);
    if (style) { delete style.numbers; scenes[id] = { ...style, ...(numbers ? { numbers } : {}) }; }
  }
  return Object.keys(scenes).length ? { numbers: numbersOf(craft.numbers), scenes } : null;
}

/** Makes a work out of a file, or throws what is wrong with it. works: those that are filed already. */
export function readWorkFile(json, works = []) {
  if (json.length > FILE_MOST) throw new Error('파일이 너무 큽니다.');
  let file;
  try { file = JSON.parse(json.replace(/^\uFEFF/, '')); } catch { throw new Error('읽을 수 없는 파일입니다. 받은 파일을 그대로 골라 주세요.'); }
  if (file?.format !== WORK_FORMAT) throw new Error('작품 도감 파일이 아닙니다.');
  const title = line(file.title).slice(0, 80);
  if (!title) throw new Error('작품 이름이 없는 파일입니다.');
  const id = idOf(title);
  const before = works.find(w => w.id === id);
  const work = { id, title, own: false, size: count(file.size, 1e9), mark: `file-${id}`, partSize: 6000, total: PARTS, done: [], story: [], outline: checkOutline(file.outline) };
  for (const group of GROUP_IDS) work[group] = entriesOf(file, group, before);
  const craft = craftOf(file.craft);
  if (craft) work.craft = craft;
  if (!craft && GROUP_IDS.every(group => !work[group].length)) throw new Error('파일에 담긴 내용이 없습니다.');
  const read = count(file.share, 100);
  const notes = list(file.notes).slice(0, 60).map((n, part) => ({ part, title: line(n.title).slice(0, 60) || `${part + 1}번째 부분`, summary: line(n.summary).slice(0, 2500) })).filter(n => n.summary);
  work.skim = { size: 20000, total: PARTS, done: Array.from({ length: read }, (_, i) => i), notes };
  work.updatedAt = Date.now();
  return { work, isNew: !before };
}
