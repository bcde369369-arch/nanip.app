// 108 일인전승 (one-person inheritance): arts that only one person can hold at a time.
// When the holder dies, the art becomes a 비급 and falls to a seeded city. Whoever meets the terms can take it from the scroll.
// Only 제1 강신무권 is written; the other 107 slots are empty until the author sends them.
// Separate from the 108 신비: a 신비 is scattered and may be held by many; a 일인전승 is held by one.

import { seeded } from './soulEngine.js';
import { CITIES } from './earthAtlas.js';

export const ILIN_COUNT = 108;

const WRITTEN = {
  1: {
    id: 'gangshin', name: '강신무권', form: 'art', image: '/assets/beast/gangshin.webp',
    terms: 'punched', // who may take it: someone who has broken a thing without feeling
    note: '무형의 전승. 한 사람만 받는다. 전승자가 죽으면 비급이 되어 세계의 한 도시에 떨어진다.'
  }
};

/** The 108 slots. Unwritten ones are empty placeholders. */
export const ILIN = Array.from({ length: ILIN_COUNT }, (_, i) => {
  const no = i + 1;
  const w = WRITTEN[no];
  return w ? { no, ...w, written: true } : { no, id: `ilin${no}`, name: `빈 자리 ${no}`, form: 'undecided', written: false };
});

/** A fresh state: nobody holds the art; it lies as a 비급 in a seeded city. */
export const startIlin = (seed, no) => ({ no, holder: null, scroll: true, city: cityAt(seed, no, 0), gen: 1 });

const cityAt = (seed, no, gen) => CITIES[Math.floor(seeded(seed, no * 1000 + gen) * CITIES.length) % CITIES.length].id;

/** Someone meets the terms and takes the scroll. Unchanged if they cannot. */
export function claimIlin(state, who) {
  const art = ILIN[state.no - 1];
  if (state.holder || !state.scroll || !who?.[art.terms]) return state;
  return { ...state, holder: who.id, scroll: false, city: null };
}

/** The holder dies: the art becomes a 비급 again and falls one generation on. */
export function holderDiesIlin(seed, state) {
  if (!state.holder) return state;
  const gen = state.gen + 1;
  return { ...state, holder: null, scroll: true, city: cityAt(seed, state.no, gen), gen };
}

/** Lines for the admin list, each with its picture when it has one. */
export const ilinCatalogLines = () => ILIN.map(a => ({ text: `일인전승 ${a.no}. ${a.name} · ${a.written ? '기록됨' : '빈 자리'}`, image: a.image || null }));
