// 108 전설무기 (legendary weapons): sleep in a place of the world until someone sincere wakes them.
// Separate from the 108 신비 and the 108 일인전승. Only 1. 단심천혼 is written; the other 107 slots are empty until the author sends them.
// The blade shows only for a sincere heart: a false anger or a copied feeling is cut by nothing (rule in `isSincere`).

import { seeded } from './soulEngine.js';
import { CITIES } from './earthAtlas.js';

export const WEAPON_COUNT = 108;

const WRITTEN = {
  1: {
    id: 'danshim', name: '단심천혼', form: 'weapon', image: '/assets/relic/danshim.webp',
    note: '평소에는 심장 모양 장신구. 진심이 불타면 붉은 칼날이 솟는다. 단심폭쇄는 도시 단위의 극단적 기술이며 사용자도 죽는다.'
  }
};

/** The 108 slots. Unwritten ones are empty placeholders. */
export const WEAPONS = Array.from({ length: WEAPON_COUNT }, (_, i) => {
  const no = i + 1;
  const w = WRITTEN[no];
  return w ? { no, ...w, written: true } : { no, id: `weapon${no}`, name: `빈 자리 ${no}`, form: 'undecided', written: false };
});

const cityAt = (seed, no) => CITIES[Math.floor(seeded(seed, 5000 + no * 13) * CITIES.length) % CITIES.length].id;

/** A weapon sleeping in a seeded city. Nobody wields it yet. */
export const sleepWeapon = (seed, no) => ({ no, city: cityAt(seed, no), wielder: null, awake: false });

/** The rule of the blade: only a heart that is sincere can wake it. `who.sincere` comes from the story, not from here. */
export const isSincere = who => Boolean(who?.sincere) && !who?.copied;

/** Someone sincere wakes the weapon. Unchanged otherwise. */
export function awakenWeapon(state, who) {
  if (state.awake || !isSincere(who)) return state;
  return { ...state, awake: true, wielder: who.id, city: null };
}

/** Lines for the admin list. */
export const weaponCatalogLines = () => WEAPONS.map(w => ({ text: `전설무기 ${w.no}. ${w.name} · ${w.written ? '기록됨' : '빈 자리'}`, image: w.image || null }));
