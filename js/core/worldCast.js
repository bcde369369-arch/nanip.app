// What the author puts into everybody's game while it runs: people, beasts and factions, as words only.
// The same check stands at both ends: before it is sent, and again when a player's game reads it.
import { CITIES, getCity, getCountry } from './earthAtlas.js?v=1.0.0';
import { FACTIONS, PEOPLE } from './earthStory.js?v=1.0.0';
import { RACES } from './earthWar.js?v=1.0.0';

export const CAST_MOST = { people: 30, beasts: 20, factions: 10 };
export const CAST_GROUPS = Object.keys(CAST_MOST);
export const SIDES = { friend: '우리 편', neutral: '중립', foe: '적' };
export const HABITS = { press: '힘으로 몰아붙인다', feint: '빠르게 속이고 빠진다', hold: '버티다가 되받아친다' };
export const MAX_LEVEL = 5;

/** The words of each kind: [key, longest]. The first ones have to be written. */
const WORDS = {
  people: [['name', 20], ['role', 40], ['faction', 24], ['voice', 90], ['goal', 90], ['about', 300], ['skill', 110]],
  beasts: [['name', 20], ['look', 300]],
  factions: [['name', 20], ['kind', 12], ['about', 300]]
};
const NEEDED = { people: ['name', 'role'], beasts: ['name', 'look'], factions: ['name', 'about'] };
export const LABELS = { name: '이름', role: '하는 일', faction: '소속', voice: '말투', goal: '바라는 것', about: '설명', skill: '능력', look: '모습', kind: '종류' };

const TAKEN = new Set(['수정이', '윤수정', '윤대성', ...PEOPLE.map(p => p.name), ...Object.values(FACTIONS).map(f => f.name), ...Object.values(RACES).flatMap(r => [r.name, r.captain.name])]);
const clean = (value, most) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f{}<>]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, most) : '');
export const newCastId = (rng = Math.random) => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(rng() * 31)]).join('');
export const emptyCast = () => ({ v: 1, people: [], beasts: [], factions: [] });
export const castSize = cast => CAST_GROUPS.reduce((sum, group) => sum + cast[group].length, 0);

function readItem(group, raw) {
  const item = { id: typeof raw?.id === 'string' && /^[a-z0-9]{1,16}$/.test(raw.id) ? raw.id : '', city: CITIES.some(c => c.id === raw?.city) ? raw.city : '' };
  for (const [key, most] of WORDS[group]) item[key] = clean(raw?.[key], most);
  if (group === 'beasts') {
    item.level = Math.min(MAX_LEVEL, Math.max(1, Math.round(Number(raw?.level)) || 1));
    item.habit = Object.hasOwn(HABITS, raw?.habit) ? raw.habit : 'press';
  } else item.side = Object.hasOwn(SIDES, raw?.side) ? raw.side : 'neutral';
  return item;
}

/** { cast, problems }: only what is whole stays in `cast`. Each problem is { group, id, message }. */
export function checkCast(raw) {
  const cast = emptyCast();
  const problems = [];
  const names = new Set();
  const ids = new Set();
  for (const group of CAST_GROUPS) {
    for (const given of Array.isArray(raw?.[group]) ? raw[group] : []) {
      const item = readItem(group, given);
      const missing = NEEDED[group].filter(key => !item[key]);
      const wrong = !item.id || ids.has(item.id) ? '항목 번호가 겹칩니다. 지우고 다시 만들어 주세요.'
        : missing.length ? `${missing.map(key => LABELS[key]).join(', ')} 칸을 채워 주세요.`
          : item.name.length < 2 ? '이름을 두 글자 넘게 적어 주세요.'
            : TAKEN.has(item.name) ? '이미 이야기에 나오는 이름입니다. 다른 이름으로 바꿔 주세요.'
              : names.has(item.name) ? '같은 이름이 두 번 있습니다.'
                : cast[group].length >= CAST_MOST[group] ? `${CAST_MOST[group]}개까지 넣을 수 있습니다.` : '';
      if (wrong) { problems.push({ group, id: item.id, name: item.name, message: wrong }); continue; }
      ids.add(item.id);
      names.add(item.name);
      cast[group].push(item);
    }
  }
  return { cast, problems };
}

/** How an entry stands against what is out there: 'new', 'changed' or 'same'. */
export function standing(live, group, item) {
  const out = live[group].find(x => x.id === item.id);
  return !out ? 'new' : JSON.stringify(readItem(group, out)) === JSON.stringify(readItem(group, item)) ? 'same' : 'changed';
}
/** Whether two casts say the same. */
export const sameCast = (a, b) => CAST_GROUPS.every(group => JSON.stringify(a[group].map(i => readItem(group, i))) === JSON.stringify(b[group].map(i => readItem(group, i))));

/** The abilities of a beast. The author gives only a level and a habit. */
export function beastStats({ level, habit }) {
  const main = { press: 'PWR', feint: 'AGI', hold: 'VIT' }[habit];
  const base = 8 + level;
  return { PWR: base, AGI: base - 1, VIT: base, ARC: base - 1, SNS: base, INF: 6, [main]: Math.round(12 + level * 1.3) };
}
export const beastGold = level => 20 + 25 * level;

export const cityLabel = id => { const city = id && getCity(id); return city ? `${getCountry(city.country).name} ${city.name}` : ''; };
/** The city a label or a plain name means, or null. An empty text means anywhere. */
export function cityFrom(text) {
  const wanted = text.replace(/\s+/g, ' ').trim();
  const exact = CITIES.find(c => cityLabel(c.id) === wanted);
  const named = CITIES.filter(c => c.name === wanted);
  return exact || (named.length ? named.find(c => c.country === 'KR') || named[0] : null);
}

const line = (value, most) => clean(Array.isArray(value) ? value.join(' ') : value, most);
/** An entry of the vault as an entry of the cast. `guest` is what partyOf gives, `words` the fields of the vault entry. */
export function fromVault(group, guest, words = {}) {
  const id = newCastId();
  if (group === 'beasts') return readItem(group, { id, name: guest.name, look: line(words.look || guest.about || guest.desc, 300), level: 2, habit: 'press' });
  if (group === 'factions') return readItem(group, { id, name: guest.name, kind: guest.kind, about: guest.about, side: /(악|적|사파)/.test(words.side || '') ? 'foe' : 'neutral' });
  return readItem(group, { ...guest, id, side: guest.kind === '적' ? 'foe' : 'neutral' });
}
