// 용혈문: five cups of blood make the body stronger and less human, and the blood calls at night. 청한파: somebody has paid for the player; ask who, survive twice, buy it back, or turn it round.
// Only the cold of 청한곡 can take a cup away again. Rules only, no AI; outside the war of the powers.
// `open.blood` = { since, met, cups: [{ stat: by }], last, call: day of the next call, calm: day, well: null | { i, c, day }, next, n, said }. `open.cold` = { met, next, n, said, hit: null | { by, day, next, won, nights, known } }.
import { CITIES, getCity } from './earthAtlas.js?v=1.1.0';
import { CALL, COOL, CUPS, DARK_HOUSES, DARK_IDS, DARK_NEWS, DARK_WORDS, DRAGON, KILLERS, NIGHT_WAYS, WELLS, WELL_WAYS } from './bloodColdStory.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export { DARK_HOUSES, DARK_IDS };
export const DARK = {
  FROM: 5, WELL_FIRST: 3, WELL_GAP: [9, 14], WELL_DAYS: 5,
  CUPS: 5, CALL_AT: 2, CALL_GAP: 11, SOFTER: 0.1, HEAL: 6, COOL: 1000, COOL_BOND: -2, CALL_HP: 12, DRANK: 8, SHUT: -10,
  HIT_FIRST: 4, HIT_GAP: [14, 24], NIGHTS: [2, 3], NEED: 2, WOUND: 12, BUY: 2000, TURN: 3000, TURNED: -30, BROKEN: 15, NEWS: 0.12, SAID: 4
};
const START_HOUR = 22;
const DAUGHTER = 'sujeong';
const NAMES = { PWR: '무력', AGI: '기동', VIT: '내구', ARC: '이능', SNS: '감각', INF: '영향력' };
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 61);
const chance = (open, name) => seeded(open.seed, codeOf(`dark-${name}`));
const between = ([a, b], number) => a + Math.floor(number * (b - a + 1));
const pick = (list, number) => list[Math.floor(number * list.length)];
export const darkSeat = id => `${DARK_HOUSES[id].city}:dark-${id}`;
const seatHere = id => DARK_IDS.find(x => darkSeat(x) === id) || null;
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;
function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${f.name || DARK_HOUSES[id]?.name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}
export const cupsOf = state => state.story?.open?.blood?.cups.length || 0;

export function raiseDark(state, day) {
  const { open } = state.story;
  open.blood = { since: day, met: 0, cups: [], last: 0, call: 0, calm: 0, well: null, next: day + DARK.WELL_FIRST, n: 0, said: [] };
  open.cold = { met: 0, next: day + DARK.HIT_FIRST, n: 0, said: [], hit: null };
  for (const id of DARK_IDS) {
    if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: DARK_HOUSES[id].name, rep: 0 });
    if (!open.made.some(m => m.id === darkSeat(id))) open.made.push({ id: darkSeat(id), city: DARK_HOUSES[id].city, name: DARK_HOUSES[id].place, faction: id, danger: 2, made: true, guest: true, desc: DARK_HOUSES[id].desc });
  }
  return [{ c: DARK_HOUSES.yonghyeol.city, t: DARK_WORDS.risen, b: true }, { c: DARK_HOUSES.cheonghan.city, t: DARK_WORDS.cold }];
}

const SHADY = ['corp', 'market', 'demon', 'cult', 'haegeum', 'gold', 'keeper'];
/** Who would pay: the one who likes the player least, and of equals one who does such things. `foes` = [{ id, name }] that still stand. */
function payer(state, foes, number) {
  const open = [...foes].filter(f => !DARK_IDS.includes(f.id));
  if (!open.length) return null;
  const least = Math.min(...open.map(f => repOf(state, f.id)));
  const equal = open.filter(f => repOf(state, f.id) === least);
  const shady = equal.filter(f => SHADY.includes(f.id));
  return pick(shady.length ? shady : equal, number);
}

/** One day. Changes `state`; returns { news: [{ c, t, b }], texts }. */
export function darkDay(state, day, { isFought = () => false, isBusy = false, foes = [] } = {}) {
  const { open } = state.story;
  const { blood, cold } = open;
  const luck = what => chance(open, `${what}-${day}`);
  const news = [], texts = [];
  const home = () => CITIES.filter(c => c.country === 'KR' && !isFought(c.id));
  if (blood.well) {
    if (!isBusy && day - blood.well.day >= DARK.WELL_DAYS) {
      const { i, c } = blood.well;
      const saved = luck('saved') < 0.35;
      news.push({ c, t: fill(WELLS[i][saved ? 'kept' : 'grew'], { c: getCity(c).name }), b: true });
      blood.well = null;
    }
  } else if (day >= blood.next) {
    const c = pick(home(), luck('where'));
    blood.next = day + between(DARK.WELL_GAP, luck('gap'));
    if (c) {
      blood.well = { i: blood.n % WELLS.length, c: c.id, day };
      blood.n += 1;
      news.push({ c: c.id, t: fill(WELLS[blood.well.i].come[Math.floor((blood.n - 1) / WELLS.length) % 2], { c: c.name }), b: true });
    }
  }
  if (!cold.hit && day >= cold.next) {
    const by = payer(state, foes, luck('payer'));
    if (by) { cold.hit = { by: by.id, name: by.name, day, next: day + 1, won: 0, nights: 0, known: false }; cold.n += 1; texts.push(DARK_WORDS.sign); }
  }
  if (!news.length && luck('news') < DARK.NEWS) {
    const id = pick(DARK_IDS, luck('house'));
    const { said } = id === 'yonghyeol' ? blood : cold;
    const i = Math.floor(luck('line') * DARK_NEWS[id].length);
    const c = pick(home(), luck('city'));
    if (!said.includes(i) && c) { said.push(i); if (said.length >= DARK_NEWS[id].length) said.shift(); news.push({ c: c.id, t: fill(DARK_NEWS[id][i], { c: c.name }) }); }
  }
  return { news, texts };
}

/** What comes at night by itself, or null. Never while the child is there. */
export function darkNight(state, withFoe) {
  const { open } = state.story;
  if (!open.blood || open.companions?.includes(DAUGHTER) || open.scene?.npcs.includes(DAUGHTER)) return null;
  const day = dayOf(open);
  const { hit } = open.cold;
  if (hit && day >= hit.next && seatHere(open.spot) !== 'cheonghan') { // A guest there is a guest
    const k = KILLERS[(open.cold.n + hit.nights) % KILLERS.length];
    return { type: 'darkBlade', title: k.name, text: k.text.replace('윤대성', state.playerName), habit: 'feint', foe: withFoe({ name: k.name, role: '청한파의 살수', voice: '작고 예의 바른 존댓말', goal: '맡은 일을 조용히 끝낸다', stats: { PWR: 12, AGI: 15, VIT: 10, ARC: 13, SNS: 14, INF: 11 } }, DARK_HOUSES.cheonghan.name), ways: NIGHT_WAYS.map(w => ({ ...w, win: fill(w.win, { x: hit.name }) })) };
  }
  if (cupsOf(state) >= DARK.CALL_AT && !open.blood.calm && day >= open.blood.call) return { type: 'darkCall', title: CALL.title, text: CALL.text, habit: 'press', foe: null, ways: CALL.ways.map(w => ({ ...w, win: w.win.replace('윤대성', state.playerName) })) };
  return null;
}

// ----- What the player can do -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
export function darkChoices(state, spot) {
  const { open } = state.story;
  const { blood, cold } = open;
  if (!blood || open.event || open.finale || open.piece !== null) return [];
  const day = dayOf(open);
  const list = [];
  const push = (how, text, note) => list.push({ ...plain, act: { type: 'dark', how }, text, note });
  if (blood.well?.c === spot.city) push('well', `‘${WELLS[blood.well.i].name}’에 가 본다.`, `용혈문이 피를 풀었다 · ${Math.max(0, DARK.WELL_DAYS - (day - blood.well.day))}일 남음`);
  const id = seatHere(spot.id);
  if (!id) return list;
  if (!(id === 'yonghyeol' ? blood : cold).met) { push(id === 'yonghyeol' ? 'meetBlood' : 'meetCold', fill('{h:을} 만난다.', { h: DARK_HOUSES[id].head }), DARK_HOUSES[id].name); return list; }
  if (id === 'yonghyeol') {
    const next = CUPS[blood.cups.length];
    if (blood.calm) return list;
    if (next && blood.last !== day && repOf(state, id) > -40) push('drink', '잔을 받아 마신다.', `용의 피 ${blood.cups.length + 1}/${DARK.CUPS} · ${signOf(next)}`);
    if (!next) push('dragon', '백룡현과 누가 용인지 가린다.', '용혈문 · 이기면 피가 더는 부르지 않는다');
    return list;
  }
  if (cold.hit) {
    if (state.gold >= DARK.BUY) push('buy', '내 이름이 적힌 종이를 되산다.', `${DARK.BUY / 1000}천만 원 · 의뢰가 사라진다`);
    if (cold.hit.known && state.gold >= DARK.TURN) push('turn', `의뢰를 ${cold.hit.name} 쪽으로 돌린다.`, `${DARK.TURN / 1000}천만 원 · 그쪽 사람이 죽는다 · 크게 원한을 산다`);
  }
  if (blood.cups.length && state.gold >= DARK.COOL) push('cool', '몸속의 뜨거운 피를 식혀 달라고 한다.', `${DARK.COOL / 1000}천만 원 · 용의 피가 한 단계 옅어진다`);
  return list;
}
const signOf = cup => [...Object.entries(cup.stats).map(([k, by]) => `${NAMES[k]} ${by > 0 ? '+' : ''}${by}`), cup.sign].join(', ');
export const wellAway = (open, cityId) => (open.blood?.well && open.blood.well.c !== cityId ? { c: open.blood.well.c, name: WELLS[open.blood.well.i].name } : null);

export function judgeDark(state, act, spot, withFoe) {
  if (act.how === 'drink' && state.story.open.blood?.last === dayOf(state.story.open)) return { tell: DARK_WORDS.drinkMore, fx: {} };
  if (!darkChoices(state, spot).some(c => c.act.how === act.how)) return { tell: DARK_WORDS.dull, fx: {} };
  const { blood, cold } = state.story.open;
  switch (act.how) {
    case 'meetBlood': return { tell: DARK_HOUSES.yonghyeol.meet, fx: { dark: { met: 'yonghyeol' } } };
    case 'meetCold': return { tell: DARK_HOUSES.cheonghan.meet, fx: { dark: { met: 'cheonghan' } } };
    case 'drink': return { tell: CUPS[blood.cups.length].text, fx: { dark: { cup: true } } };
    case 'cool': return { tell: COOL, fx: { gold: -DARK.COOL, dark: { cooled: true } } };
    case 'buy': return { tell: DARK_WORDS.buy, fx: { gold: -DARK.BUY, dark: { bought: true } } };
    case 'turn': return { tell: fill(DARK_WORDS.back, { x: cold.hit.name }), fx: { gold: -DARK.TURN, dark: { turned: true }, deed: { text: `${cold.hit.name} 쪽으로 죽음을 돌려보냈다`, good: -2 } } };
    case 'dragon': return { tell: '계곡물이 양쪽으로 갈라진다.', fx: { event: { type: 'darkDragon', title: DRAGON.title, text: DRAGON.text, habit: 'press', foe: withFoe(DRAGON.foe, '용혈문'), ways: DRAGON.ways } } };
    default: { const w = WELLS[blood.well.i]; return { tell: '물소리가 먼저 당신을 알아본다.', fx: { event: { type: 'darkWell', title: w.name, text: w.text, habit: 'guard', foe: null, ways: WELL_WAYS } } }; }
  }
}
export function judgeDarkEvent(event, { way, success }) {
  if (way?.leaves) return { dark: {} };
  if (event.type === 'darkCall') return { dark: { called: success ? 'held' : 'lost' }, ...(success ? {} : { hours: 1 }) };
  if (event.type === 'darkBlade') return { dark: success ? { night: 'won', known: way?.how === 'ask' } : { night: 'lost' } };
  if (event.type === 'darkDragon') return success ? { dark: { calm: true }, deed: { text: '백룡현을 사람으로 돌려놓고 계곡의 주인이 되었다', good: 0 } } : { dark: { wound: true }, thrown: true };
  return success ? { dark: way?.how === 'drink' ? { well: 'drunk', cup: true, free: true } : { well: 'shut' }, ...(way?.how === 'drink' ? {} : { stability: 2, deed: { text: `‘${event.title}’의 사람들을 집으로 돌려보냈다`, good: 2 } }) } : { dark: { well: 'lost', wound: true }, thrown: true };
}

/** Carries it out. Changes `state`; returns { deltas, news, texts, weakened: a faction or null }. */
export function darkAfter(state, did, day) {
  const { open } = state.story;
  const { blood, cold } = open;
  const deltas = [], news = [], texts = [];
  let weakened = null;
  if (!blood) return { deltas, news, texts, weakened };
  const badge = (label, kind = 'pos') => deltas.push({ label, kind });
  const wound = by => { const was = state.hp; state.hp = Math.max(1, was - by); if (state.hp < was) badge(`체력 -${was - state.hp}`, 'neg'); };
  if (did.met) { (did.met === 'yonghyeol' ? blood : cold).met = day; deltas.push(...rep(state, did.met, 3)); }
  if (did.cup && blood.cups.length < DARK.CUPS && !blood.calm) {
    const got = {};
    for (const [k, by] of Object.entries(CUPS[blood.cups.length].stats)) {
      const was = state.stats[k];
      state.stats[k] = Math.max(1, Math.min(20, was + by));
      if (state.stats[k] !== was) { got[k] = state.stats[k] - was; badge(`${NAMES[k]} ${got[k] > 0 ? '+' : ''}${got[k]}`, got[k] > 0 ? 'pos' : 'neg'); }
    }
    if (did.free) texts.push(`── ${CUPS[blood.cups.length].name} ──\n\n${CUPS[blood.cups.length].text}`);
    blood.cups.push(got);
    if (!did.free) blood.last = day;
    blood.call = day + Math.max(3, DARK.CALL_GAP - blood.cups.length);
    badge(`용의 피 ${blood.cups.length}/${DARK.CUPS}: ${CUPS[blood.cups.length - 1].name}`, 'div');
    deltas.push(...rep(state, 'yonghyeol', did.free ? 2 : DARK.DRANK));
  }
  if (did.cooled && blood.cups.length) {
    for (const [k, by] of Object.entries(blood.cups.pop())) { state.stats[k] = Math.max(1, Math.min(20, state.stats[k] - by)); badge(`${NAMES[k]} ${-by > 0 ? '+' : ''}${-by}`, -by > 0 ? 'pos' : 'neg'); }
    badge(`용의 피 ${blood.cups.length}/${DARK.CUPS}`, 'div');
  }
  if (did.called) { blood.call = day + Math.max(3, DARK.CALL_GAP - blood.cups.length); if (did.called === 'lost') { wound(DARK.CALL_HP); state.story.bond = Math.max(0, (state.story.bond || 0) - 2); badge('딸과의 유대 -2', 'neg'); } }
  if (did.calm) { blood.calm = day; badge('용의 피가 잠잠해졌다'); deltas.push(...rep(state, 'yonghyeol', 30)); }
  if (did.well && blood.well) {
    const { i, c } = blood.well;
    if (did.well === 'shut') { news.push({ c, t: fill(WELLS[i].kept, { c: getCity(c).name }), b: true }); deltas.push(...rep(state, 'yonghyeol', DARK.SHUT)); }
    if (did.well === 'lost') news.push({ c, t: fill(WELLS[i].grew, { c: getCity(c).name }), b: true });
    blood.well = null;
  }
  if (did.wound) wound(DARK.WOUND);
  const { hit } = cold;
  const over = () => { cold.hit = null; cold.next = day + between(DARK.HIT_GAP, chance(open, `hit-${day}`)); };
  if (did.night && hit) {
    hit.nights += 1;
    hit.next = day + between(DARK.NIGHTS, chance(open, `night-${day}`));
    if (did.known) { hit.known = true; badge(`의뢰인: ${hit.name}`, 'div'); }
    if (did.night === 'lost') wound(DARK.WOUND);
    else if (++hit.won >= DARK.NEED) { over(); texts.push(`── 청한곡의 편지 ──\n\n${DARK_WORDS.broken}`); deltas.push(...rep(state, 'cheonghan', DARK.BROKEN)); }
    else badge(`살아남은 밤 ${hit.won}/${DARK.NEED}`);
  }
  if (did.bought && hit) { over(); badge('이름이 적힌 종이가 녹았다'); }
  if (did.turned && hit) { weakened = hit.by; news.push({ c: null, t: fill(DARK_WORDS.struck, { x: hit.name }), b: true }); deltas.push(...rep(state, hit.by, DARK.TURNED), ...rep(state, 'cheonghan', 5)); over(); }
  return { deltas, news, texts, weakened };
}
/** Scales: { hp, label }. */
export function darkWound(state, hp) {
  const less = cupsOf(state) >= 2 ? Math.round(-hp * DARK.SOFTER) : 0;
  return less > 0 && hp + less < 0 ? { hp: hp + less, label: `등의 비늘: 상처가 ${less} 얕다` } : { hp, label: '' };
}
/** What boiling blood gives back after a fight that was won. */
export const darkHeal = state => (cupsOf(state) >= 4 ? DARK.HEAL : 0);

export function darkStatus(state) {
  const { open } = state.story;
  if (!open?.blood) return null;
  const { blood, cold } = open;
  const day = dayOf(open);
  return {
    list: DARK_IDS.map(id => ({ id, name: DARK_HOUSES[id].name, city: getCity(DARK_HOUSES[id].city).name, about: DARK_HOUSES[id].about, rep: repOf(state, id) })),
    cups: blood.cups.length, of: DARK.CUPS, signs: CUPS.slice(0, blood.cups.length).map(c => ({ name: c.name, sign: c.sign })), isCalm: Boolean(blood.calm),
    well: blood.well ? { name: WELLS[blood.well.i].name, city: getCity(blood.well.c).name, left: Math.max(0, DARK.WELL_DAYS - (day - blood.well.day)) } : null, wells: blood.n,
    hit: cold.hit ? { by: cold.hit.known ? cold.hit.name : null, won: cold.hit.won, need: DARK.NEED } : null, hits: cold.n
  };
}
/** What the AI has to know. */
export function darkLine(state) {
  const { open } = state.story;
  const s = darkStatus(state);
  if (!s) return '';
  const id = seatHere(open.spot);
  return [
    id ? `지금 있는 곳은 ${DARK_HOUSES[id].inside}. 이 장소의 물건과 말투로만 쓴다.` : '',
    s.cups ? `주인공은 용의 피를 마셨다. 몸의 변화: ${s.signs.map(x => `${x.name}(${x.sign})`).join(', ')}. 낯선 사람은 까닭 없이 거리를 둔다. 수정이는 무서워하지 않는다. 이어질 때만 한 줄로 비친다.` : '',
    s.hit ? `누군가 청한파에 돈을 내고 주인공을 죽여 달라고 했다.${s.hit.by ? ` 의뢰인은 ${s.hit.by} 쪽이다.` : ' 주인공은 의뢰인을 모른다. 누구인지 쓰지 마라.'} 살수가 오는 일은 시스템이 정한다.` : ''
  ].filter(Boolean).join('\n');
}
