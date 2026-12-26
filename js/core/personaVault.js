// The vault: every person, faction and power of every novel in the work book in one list, to look through, pick from and take along.
// Pure: no DOM, no network, no storage. Only what `usable` lets through can be taken into a story or a game.
import { completeness, fillable, fitOf, isFriendly, livedShort, meaningsOf, readQuery, tiesOf } from './personaEngine.js?v=1.1.0';
import { likenessOf } from './likeness.js?v=1.4.0';
import { GROUPS, GROUP_IDS, forWriting, said, usable } from './workBook.js?v=1.8.0';

/** How much one game can take along, so that its own story is still seen. */
export const PARTY_MOST = { people: 5, factions: 2, skills: 5 };

const WON_PER_LETTER = 0.0022; // from the tokens a real part took: 11 won for 6,000 letters, and the tidying after
const WON_PER_REMAKE = 10; // one call, four entries

const round = won => (won < 100 ? Math.max(10, Math.round(won / 10) * 10) : won < 1000 ? Math.round(won / 50) * 50 : Math.round(won / 100) * 100);
/** About how much reading a whole novel costs, in won. */
export const readingCost = letters => round(letters * WON_PER_LETTER);
export const remakeCost = count => round(Math.ceil(count / 4) * WON_PER_REMAKE);
export const fillCost = remakeCost;
export const remakeCalls = count => Math.ceil(count / 4);

export const keyOf = (work, group, entry) => `${work.id}/${group}/${entry.id}`;

/**
 * Everything in the vault: { key, workId, group, id, title, own, kind, name, was, state, rows, count, text, strong, meanings, score, missing, canFill, ties }.
 * Every value is taken from the version that is shown: one's own where there is one, else the original.
 * state: 'ready' may be used, 'raw' is somebody else's and has to be made one's own first, 'fix' still shows the original.
 */
export function vaultItems(works) {
  return works.flatMap(work => withTies(GROUP_IDS.flatMap(group => {
    const ready = new Map(usable(work, group).map(e => [e.id, e]));
    return work[group].filter(e => e.kind !== '단역').map(entry => {
      const mine = ready.get(entry.id) || (entry.mine?.name ? { name: entry.mine.name, text: entry.mine.text } : null);
      const rows = GROUPS[group].fields.map(([key, label]) => [label, mine ? mine.text[key] || '' : said(entry, key)]).filter(([, value]) => value);
      const name = mine?.name || entry.name;
      const shown = mine ? mine.text : Object.fromEntries(GROUPS[group].fields.map(([key]) => [key, said(entry, key)]));
      const { score, missing } = completeness(group, shown);
      const gaps = fillable(group, shown);
      return {
        like: likenessOf(work, group, entry), goal: shown.goal || '', lived: entry.lived || [],
        shown, names: mine && !work.own ? [mine.name] : [entry.name, ...(entry.aliases || [])], score, missing: missing.map(key => GROUPS[group].fields.find(([k]) => k === key)[1]), canFill: ready.has(entry.id) && gaps.length > 0,
        strong: [shown.title, shown.personality, shown.ability, shown.side, shown.effect, shown.creed].filter(Boolean).join(' '), meanings: meaningsOf(shown),
        key: keyOf(work, group, entry), workId: work.id, group, id: entry.id, title: work.title, own: Boolean(work.own), kind: entry.kind, name, was: name === entry.name ? '' : entry.name,
        state: ready.has(entry.id) ? 'ready' : entry.mine?.name ? 'fix' : 'raw', rows, count: entry.count || 0,
        text: [name, entry.name, ...(entry.aliases || []), entry.kind, work.title, ...rows.map(([, value]) => value), ...GROUPS[group].fields.map(([key]) => said(entry, key))].join(' ')
      };
    });
  })));
}

/** Ties the entries of one work to each other. */
function withTies(items) {
  const ties = tiesOf(items.map(({ key, group, names, shown }) => ({ key, group, names, text: shown })));
  return items.map(({ shown, names, ...item }) => ({ ...item, ties: ties[item.key] }));
}

const ORDER = ['주연', '적', '조연'];
const rankOf = item => (ORDER.includes(item.kind) ? ORDER.indexOf(item.kind) : ORDER.length);

/** The items that fit, best first. When no item answers every word, those that answer most are shown. */
export function searchVault(items, { query = '', group = '', state = '', workId = '', meaning = '', sort = '' } = {}) {
  const words = readQuery(query);
  const fit = items.filter(i => (!group || i.group === group) && (!state || i.state === state) && (!workId || i.workId === workId) && (!meaning || i.meanings.includes(meaning)));
  const scored = fit.map(item => { const fits = words.map(w => fitOf(item, w)); return { item, hits: fits.filter(Boolean).length, sum: fits.reduce((a, b) => a + b, 0) }; });
  const most = Math.max(0, ...scored.map(s => s.hits));
  const by = { score: (a, b) => b.item.score - a.item.score, gaps: (a, b) => a.item.score - b.item.score, count: (a, b) => b.item.count - a.item.count }[sort];
  return scored.filter(s => !query.trim() || (s.hits > 0 && s.hits === most))
    .sort((a, b) => by?.(a, b) || b.sum - a.sum || GROUP_IDS.indexOf(a.item.group) - GROUP_IDS.indexOf(b.item.group) || rankOf(a.item) - rankOf(b.item) || b.item.count - a.item.count)
    .map(s => s.item);
}

/**
 * The vault as a shelf of novels, the latest first, and after them the styles that belong to no novel here.
 * styles: [{ id, workId, title, kinds, about, active }]
 */
export function vaultShelf(works, items, styles = []) {
  const books = works.map(work => {
    const inside = items.filter(i => i.workId === work.id);
    return {
      workId: work.id, title: work.title, own: Boolean(work.own), at: work.updatedAt || 0,
      counts: Object.fromEntries(GROUP_IDS.map(g => [g, inside.filter(i => i.group === g).length])),
      ready: inside.filter(i => i.state === 'ready').length,
      leads: inside.filter(i => i.group === 'people').sort((a, b) => rankOf(a) - rankOf(b) || b.count - a.count).slice(0, 3).map(i => i.name),
      style: styles.find(s => s.workId === work.id) || null
    };
  }).sort((a, b) => b.at - a.at);
  return { books, loose: styles.filter(s => !works.some(w => w.id === s.workId)) };
}

/** Found items put together by novel; the novel with the best hit comes first. */
export function byWork(found) {
  const novels = new Map();
  for (const item of found) novels.set(item.workId, [...(novels.get(item.workId) || []), item]);
  return [...novels.values()].map(list => ({ workId: list[0].workId, title: list[0].title, list }));
}

/** One novel in chapters: leading roles, enemies, the others, then factions and powers. */
export function bySection(found) {
  const sections = GROUP_IDS.flatMap(group => {
    const inside = found.filter(i => i.group === group);
    if (group !== 'people') return [{ title: GROUPS[group].label, list: inside }];
    return [...ORDER, ''].map(kind => ({ title: kind || '그 밖의 인물', list: inside.filter(i => (kind ? i.kind === kind : !ORDER.includes(i.kind))) }));
  });
  return sections.filter(s => s.list.length);
}

/** The ties made by picking somebody for a part, seen from one of the two. cast: [{ from, to, label, back, type }] */
const castTies = (cast, key) => cast.flatMap(t => (t.from === key ? [{ key: t.to, label: t.label, type: t.type }] : t.to === key ? [{ key: t.from, label: t.back, type: t.type }] : []));

/** The picked entries of all works in the shape the writing tools take. */
export function vaultForWriting(works, keys, cast = []) {
  const wanted = new Set(keys);
  const parts = works.map(work => forWriting({ ...work, ...Object.fromEntries(GROUP_IDS.map(g => [g, work[g].filter(e => wanted.has(keyOf(work, g, e)))])) }));
  const names = new Map(works.flatMap(w => usable(w, 'people').map(e => [keyOf(w, 'people', e), e.name])));
  const npcs = works.flatMap((work, i) => parts[i].npcs.map(npc => {
    const entry = work.people.find(e => npc.id === `${work.id}-${e.id}`);
    const key = keyOf(work, 'people', entry);
    const bonds = castTies(cast, key).filter(t => wanted.has(t.key) && names.has(t.key)).map(t => `${names.get(t.key)}(${t.label})`);
    const lived = livedShort(entry.lived, 5)?.lines.map(l => l.replaceAll('당신', '주인공')) || [];
    return { ...npc, personality: [npc.personality, bonds.length && `관계: ${bonds.join(', ')}.`, lived.length && `겪은 일: ${lived.join(' / ')}`].filter(Boolean).join(' ') };
  }));
  return { npcs, factions: parts.flatMap(p => p.factions), glossary: parts.flatMap(p => p.glossary) };
}

const short = (text, most) => {
  const line = String(text || '').replace(/\s+/g, ' ').trim();
  if (line.length <= most) return line;
  const cut = line.slice(0, most);
  const end = cut.lastIndexOf('다.');
  return end > most * 0.4 ? cut.slice(0, end + 2) : `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : most)}…`;
};

/** The picked entries as guests of a game: words only, never numbers. Entries that may not be used are left out. */
export function partyOf(works, keys, cast = []) {
  const items = new Map(vaultItems(works.filter(w => keys.some(k => k.startsWith(`${w.id}/`)))).map(i => [i.key, i]));
  // Only ties to what may be used itself, so that no original name slips through
  const tiesFor = (key, group) => [...castTies(cast, key).filter(t => items.get(t.key)?.group === group).map(({ key: to, ...t }) => ({ to, ...t })), ...(items.get(key)?.ties || []).filter(t => !castTies(cast, key).some(c => c.key === t.to))].filter(t => t.to.includes(`/${group}/`) && items.get(t.to)?.state === 'ready' && (t.type === 'foe' || isFriendly(t.type) || t.type === 'other')).slice(0, 12).map(({ to, label, type }) => ({ key: to, label, type }));
  const take = group => keys.flatMap(key => works.flatMap(work => usable(work, group).filter(e => keyOf(work, group, e) === key).map(e => ({ key, ...e })))).slice(0, PARTY_MOST[group]);
  return {
    people: take('people').map(({ key, kind, name, text: t }) => ({
      key, kind, name, role: short(t.title, 40).split(',')[0] || (kind === '적' ? '위험한 사람' : '낯선 사람'), faction: short(t.faction, 24), voice: short(t.speech, 90) || '말수가 적다',
      goal: short(t.goal, 90) || '자기 길을 간다', about: [short(t.personality, 110), t.look && `겉모습: ${short(t.look, 80)}`, short(t.past, 90)].filter(Boolean).join(' '), skill: short([t.ability, t.weapon].filter(Boolean).join(' '), 110), ties: tiesFor(key, 'people'), lived: livedShort(items.get(key)?.lived)
    })),
    factions: take('factions').map(({ key, kind, name, text: t }) => ({ key, kind, name, about: short([t.creed, t.history, t.goal, t.power].filter(Boolean).join(' '), 200) || `${kind}이다.`, ties: tiesFor(key, 'factions') })),
    skills: take('skills').map(({ key, kind, name, text: t }) => ({ key, kind, name, desc: short(t.effect || t.look, 120) || `${name}의 힘이다.`, owner: short(t.owner, 24) }))
  };
}
