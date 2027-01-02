// The 108 mysteries (신비): powers scattered over the world. A mystery can be a 심법 (an art), a weapon, or a power (초능력).
// Each has one form. Where it lies in a world is seeded: the same world seed always puts it in the same place.
// Only the first mystery (천원귀결) and 칠혼기록경 are written; the other slots are empty until the author sends them.

import { seeded } from './soulEngine.js';
import { CITIES } from './earthAtlas.js';

export const MYSTERY_COUNT = 108;
export const FORMS = { art: '심법', weapon: '무기', power: '초능력', undecided: '미정' };

// 칠혼기록경 is one of the 108, but its number is not set yet, so it is kept apart from the numbered slots.
export const RECORD = { id: 'chilhon', name: '칠혼기록경', form: 'undecided', written: true, note: '108신비 중 하나. 번호와 형태는 아직 정하지 않았다.' };

const WRITTEN = {
  1: { id: 'cheonwon', name: '천원귀결', form: 'power', title: '근원 계열 · 존재 이전으로 돌아가는 힘' }
};

/** The 108 numbered slots. Unwritten ones are empty placeholders. */
export const MYSTERIES = Array.from({ length: MYSTERY_COUNT }, (_, i) => {
  const no = i + 1;
  const w = WRITTEN[no];
  return w ? { no, ...w, written: true } : { no, id: `slot${no}`, name: `빈 자리 ${no}`, form: 'undecided', written: false };
});

export const isForm = form => Object.prototype.hasOwnProperty.call(FORMS, form);

/** Where one mystery lies in a world: in a treasure place, or with someone who has learned it. */
export function placeMystery(seed, mystery) {
  const roll = seeded(seed, mystery.no * 131 + 7);
  const city = CITIES[Math.floor(seeded(seed, mystery.no * 17 + 3) * CITIES.length) % CITIES.length];
  return roll < 0.5
    ? { id: mystery.id, where: 'treasure', city: city.id }
    : { id: mystery.id, where: 'held', city: city.id };
}

/** The whole scatter for one world. */
export const scatter = seed => MYSTERIES.filter(m => m.written).map(m => placeMystery(seed, m));

/** Short lines for the admin list. No placement: the admin sees the catalog, not the world. */
export const catalogLines = () => [
  ...MYSTERIES.map(m => `${m.no}. ${m.name} · ${FORMS[m.form]}${m.written ? '' : ' (빈 자리)'}`),
  `번호 없음. ${RECORD.name} · ${FORMS[RECORD.form]} · ${RECORD.note}`
];

