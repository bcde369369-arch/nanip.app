// The vault: every person, faction and power of every novel in the work book in one list, to look through, pick from and take along.
// Pure: no DOM, no network, no storage. Only what `usable` lets through can be taken into a story or a game.
import { GROUPS, GROUP_IDS, forWriting, said, usable } from './workBook.js?v=1.3.0';

/** How much one game can take along, so that its own story is still seen. */
export const PARTY_MOST = { people: 5, factions: 2, skills: 5 };

const WON_PER_LETTER = 0.0055; // measured with the free-tier-sized model on a novel of 11,000 letters
const WON_PER_REMAKE = 10; // one call, four entries

const round = won => (won < 100 ? Math.max(10, Math.round(won / 10) * 10) : won < 1000 ? Math.round(won / 50) * 50 : Math.round(won / 100) * 100);
/** About how much reading a whole novel costs, in won. */
export const readingCost = letters => round(letters * WON_PER_LETTER);
export const remakeCost = count => round(Math.ceil(count / 4) * WON_PER_REMAKE);
export const remakeCalls = count => Math.ceil(count / 4);

export const keyOf = (work, group, entry) => `${work.id}/${group}/${entry.id}`;

/**
 * Everything in the vault: { key, workId, group, id, title, own, kind, name, was, state, rows, count, text }.
 * state: 'ready' may be used, 'raw' is somebody else's and has to be made one's own first, 'fix' still shows the original.
 */
export function vaultItems(works) {
  return works.flatMap(work => GROUP_IDS.flatMap(group => {
    const ready = new Map(usable(work, group).map(e => [e.id, e]));
    return work[group].filter(e => e.kind !== '단역').map(entry => {
      const mine = ready.get(entry.id) || (entry.mine?.name ? { name: entry.mine.name, text: entry.mine.text } : null);
      const rows = GROUPS[group].fields.map(([key, label]) => [label, mine ? mine.text[key] || '' : said(entry, key)]).filter(([, value]) => value);
      const name = mine?.name || entry.name;
      return {
        key: keyOf(work, group, entry), workId: work.id, group, id: entry.id, title: work.title, own: Boolean(work.own), kind: entry.kind, name, was: name === entry.name ? '' : entry.name,
        state: ready.has(entry.id) ? 'ready' : entry.mine?.name ? 'fix' : 'raw', rows, count: entry.count || 0,
        text: [name, entry.name, ...(entry.aliases || []), entry.kind, work.title, ...rows.map(([, value]) => value), ...GROUPS[group].fields.map(([key]) => said(entry, key))].join(' ')
      };
    });
  }));
}

const ORDER = ['주연', '적', '조연'];
const rankOf = item => (ORDER.includes(item.kind) ? ORDER.indexOf(item.kind) : ORDER.length);

/** "냉정한" also finds "냉정하다", "검객을" also finds "검객". */
const finds = (text, word) => text.includes(word) || (word.length >= 3 && text.includes(word.slice(0, -1)));

/** The items that fit, best first. When no item has every word, those with some of them are shown. */
export function searchVault(items, { query = '', group = '', kind = '', state = '', workId = '' } = {}) {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const fit = items.filter(i => (!group || i.group === group) && (!kind || i.kind === kind) && (!state || i.state === state) && (!workId || i.workId === workId));
  const scored = fit.map(item => ({ item, hits: words.filter(w => finds(item.text, w)).length, named: words.some(w => item.name.includes(w) || item.was.includes(w)) }));
  const most = Math.max(0, ...scored.map(s => s.hits));
  return scored.filter(s => !words.length || (s.hits > 0 && s.hits === most))
    .sort((a, b) => b.named - a.named || GROUP_IDS.indexOf(a.item.group) - GROUP_IDS.indexOf(b.item.group) || rankOf(a.item) - rankOf(b.item) || b.item.count - a.item.count)
    .map(s => s.item);
}

/** The picked entries of all works in the shape the writing tools take. */
export function vaultForWriting(works, keys) {
  const wanted = new Set(keys);
  const parts = works.map(work => forWriting({ ...work, ...Object.fromEntries(GROUP_IDS.map(g => [g, work[g].filter(e => wanted.has(keyOf(work, g, e)))])) }));
  return { npcs: parts.flatMap(p => p.npcs), factions: parts.flatMap(p => p.factions), glossary: parts.flatMap(p => p.glossary) };
}

const short = (text, most) => {
  const line = String(text || '').replace(/\s+/g, ' ').trim();
  if (line.length <= most) return line;
  const cut = line.slice(0, most);
  const end = cut.lastIndexOf('다.');
  return end > most * 0.4 ? cut.slice(0, end + 2) : `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : most)}…`;
};

/** The picked entries as guests of a game: words only, never numbers. Entries that may not be used are left out. */
export function partyOf(works, keys) {
  const take = group => keys.flatMap(key => works.flatMap(work => usable(work, group).filter(e => keyOf(work, group, e) === key).map(e => ({ key, ...e })))).slice(0, PARTY_MOST[group]);
  return {
    people: take('people').map(({ key, kind, name, text: t }) => ({
      key, kind, name, role: short(t.title, 40).split(',')[0] || (kind === '적' ? '위험한 사람' : '낯선 사람'), faction: short(t.faction, 24), voice: short(t.speech, 90) || '말수가 적다',
      goal: short(t.goal, 90) || '자기 길을 간다', about: [short(t.personality, 110), t.look && `겉모습: ${short(t.look, 80)}`, short(t.past, 90)].filter(Boolean).join(' '), skill: short([t.ability, t.weapon].filter(Boolean).join(' '), 110)
    })),
    factions: take('factions').map(({ key, kind, name, text: t }) => ({ key, kind, name, about: short([t.creed, t.history, t.goal, t.power].filter(Boolean).join(' '), 200) || `${kind}이다.` })),
    skills: take('skills').map(({ key, kind, name, text: t }) => ({ key, kind, name, desc: short(t.effect || t.look, 120) || `${name}의 힘이다.`, owner: short(t.owner, 24) }))
  };
}
