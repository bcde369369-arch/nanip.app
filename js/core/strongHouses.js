// 패천문 and the seven streets of 대구: whoever wins sits in the chair, and has to keep it. 천산문 and its iron door: whoever goes in is hammered, and has to break out.
// Rules only, no AI; outside the war of the powers. `open.streets` = { since, next, met, held: { turf: 'them' | 'you' }, taken: { turf: day }, raid: null | { id, day }, nextRaid, mode: 'free' | 'tax', lord: day, bowed: day, due: day, rest: { turf: day }, said }
// `open.peak` = { since, met, inside: day | 0, layers, tries, left: 'open' | 'fled' | '', said }.
import { getCity } from './earthAtlas.js?v=1.1.0';
import { BOSS, FLEE, FORGES, FORGE_LEAVE, GATE, PEAK_NEWS, PEAK_WORDS, STRONG_HOUSES, STRONG_IDS, TURFS, TURF_LEAVE, TURF_NEWS, TURF_WORDS } from './strongStory.js?v=1.1.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export { STRONG_HOUSES, STRONG_IDS };
export const STRONG = {
  FROM: 4, FIRST: 2, SPREAD: [4, 7], RAID: [7, 12], WAIT: 3, BOSS_AT: 5, AGAIN: 30, // Days: the first two streets, the next one, somebody coming back, how long he waits; streets needed to face the head; days until he comes again
  TAX: 40, FEAR: -3, LOST: 3, TRIBUTE: 300, DUE: 7, BOW: 1, HOME: 1, WIN: 5, BRUTE: -2, HATE: -30, NEWS: 0.12, SAID: 4,
  LAYERS: 5, LIFE: 8, SOFTER: 0.05, HOURS: 8, BRUISE: 10, GATE_AT: 3, AWAY: -1, FLED: -25, GONE: -40
};
const START_HOUR = 22;
const HOME = STRONG_HOUSES.pacheon.city;
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 59);
const chance = (open, name) => seeded(open.seed, codeOf(`strong-${name}`));
const between = ([a, b], number) => a + Math.floor(number * (b - a + 1));
const pick = (list, number) => list[Math.floor(number * list.length)];
export const strongSeat = id => `${STRONG_HOUSES[id].city}:strong-${id}`;
const seatHere = spot => STRONG_IDS.find(id => strongSeat(id) === spot?.id) || null;
const turfOf = id => TURFS.find(t => t.id === id);
const mine = all => TURFS.filter(t => all.held[t.id] === 'you');
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;
function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${STRONG_HOUSES[id].name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}
/** The iron door is shut behind the player. */
export const isShutIn = open => Boolean(open?.peak?.inside);
/** What cannot be done from behind it. */
const OUTSIDE = new Set(['travel', 'go', 'front', 'scene', 'hunt', 'record', 'heir', 'gate', 'join', 'case', 'errand', 'house', 'venture', 'league', 'muster', 'base']);
export const isWalled = (open, act) => isShutIn(open) && OUTSIDE.has(act.type);
export const wallText = PEAK_WORDS.shut;

/** Both open their doors. Changes `state`; returns the lines for the news. */
export function raiseStrong(state, day) {
  const { open } = state.story;
  const first = [...TURFS].sort((a, b) => chance(open, a.id) - chance(open, b.id)).slice(0, 2);
  open.streets = { since: day, next: day + STRONG.SPREAD[0], met: 0, held: Object.fromEntries(first.map(t => [t.id, 'them'])), taken: {}, raid: null, nextRaid: 0, mode: 'free', lord: 0, bowed: 0, due: 0, rest: {}, said: [] };
  open.peak = { since: day, met: 0, inside: 0, layers: 0, tries: 0, left: '', said: [] };
  for (const id of STRONG_IDS) {
    if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: STRONG_HOUSES[id].name, rep: 0 });
    if (!open.made.some(m => m.id === strongSeat(id))) open.made.push({ id: strongSeat(id), city: STRONG_HOUSES[id].city, name: STRONG_HOUSES[id].place, faction: id, danger: 1, made: true, guest: true, ...(id === 'cheonsan' ? { safe: true } : {}), desc: STRONG_HOUSES[id].desc });
  }
  return [{ c: HOME, t: TURF_WORDS.risen, b: true }, { c: STRONG_HOUSES.cheonsan.city, t: PEAK_WORDS.risen }];
}

/** One day. Changes `state`; returns { news: [{ c, t, b }], deltas, texts }. */
export function strongDay(state, day, { isFought = () => false, isBusy = false } = {}) {
  const { open } = state.story;
  const { streets: all, peak } = open;
  const luck = what => chance(open, `${what}-${day}`);
  const news = [], deltas = [], texts = [];
  const tell = (t, b = true, c = HOME) => news.push({ c, t, ...(b ? { b } : {}) });
  const held = mine(all);

  if (held.length && all.mode === 'tax') { const got = held.length * STRONG.TAX; state.gold += got; deltas.push({ label: `거리의 상자 +${got}만 원`, kind: 'pos' }); }
  if (all.bowed && day >= all.due) {
    all.due = day + STRONG.DUE;
    const paid = state.gold >= STRONG.TRIBUTE;
    if (paid) state.gold -= STRONG.TRIBUTE;
    deltas.push(...(paid ? [{ label: `상납 -${STRONG.TRIBUTE}만 원`, kind: 'neg' }] : rep(state, 'pacheon', -10)));
    texts.push(paid ? TURF_WORDS.due : TURF_WORDS.poor);
    if (repOf(state, 'pacheon') <= STRONG.HATE) all.bowed = 0;
  }
  if (all.raid) {
    if (!isBusy && day - all.raid.day >= STRONG.WAIT) {
      const t = turfOf(all.raid.id);
      if (t) { all.held[t.id] = 'them'; tell(fill(TURF_WORDS.fell, { n: state.playerName, h: t.hand, t: t.name })); } else tell(fallen(state));
      all.raid = null;
      all.nextRaid = day + between(STRONG.RAID, luck('later'));
    }
  } else if (all.lord ? day - all.lord >= STRONG.AGAIN : held.length && day >= all.nextRaid) {
    const t = all.lord ? null : pick(held, luck('whom'));
    all.raid = { id: t ? t.id : 'boss', day };
    tell(t ? fill(TURF_WORDS.raid, { h: t.hand, t: t.name }) : TURF_WORDS.bossRaid);
  } else if (!all.lord && day >= all.next && !isFought(HOME)) {
    all.next = day + between(STRONG.SPREAD, luck('next'));
    const free = TURFS.filter(t => !all.held[t.id]);
    if (free.length) {
      const t = pick(free, luck('which'));
      all.held[t.id] = 'them';
      tell(fill(TURF_WORDS.took[Object.keys(all.held).length % TURF_WORDS.took.length], { t: t.name, h: t.hand }));
    }
  }
  if (peak.inside) { const was = state.story.bond || 0; state.story.bond = Math.max(0, was + STRONG.AWAY); if (state.story.bond < was) deltas.push({ label: '딸과의 유대 -1 · 산 안에는 신호가 없다', kind: 'neg' }); }
  if (!news.length && luck('news') < STRONG.NEWS) {
    const isPeak = luck('house') < 0.5;
    const [list, said] = isPeak ? [PEAK_NEWS, peak.said] : [TURF_NEWS, all.said];
    const i = Math.floor(luck('line') * list.length);
    const theirs = TURFS.filter(t => all.held[t.id] === 'them');
    if (!said.includes(i) && !(isPeak ? false : all.lord || !theirs.length)) {
      said.push(i);
      if (said.length >= list.length) said.shift();
      tell(isPeak ? list[i] : fill(list[i], { t: pick(theirs, luck('street')).name }), false, isPeak ? STRONG_HOUSES.cheonsan.city : HOME);
    }
  }
  return { news, deltas, texts };
}
/** The head sits down again, and some of the streets go with him. Returns the line. */
function fallen(state) {
  const { streets: all } = state.story.open;
  all.lord = 0;
  for (const t of mine(all).slice(0, STRONG.LOST)) all.held[t.id] = 'them';
  return fill(TURF_WORDS.bossFell, { n: state.playerName });
}

// ----- What the player can do -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
export function strongChoices(state, spot) {
  const { open } = state.story;
  const { streets: all, peak } = open;
  if (!all || open.event || open.finale || open.piece !== null) return [];
  const day = dayOf(open);
  const list = [];
  const push = (how, text, note, more = {}) => list.push({ ...plain, act: { type: how === 'forge' ? 'forge' : 'strong', how, ...more }, text, note });
  const id = seatHere(spot);
  if (id === 'cheonsan') {
    const { head, name } = STRONG_HOUSES.cheonsan;
    if (!peak.met) { push('meetPeak', fill('{h:을} 만난다.', { h: head }), name); return list; }
    if (!peak.inside) {
      if (repOf(state, 'cheonsan') > STRONG.GONE && peak.layers < STRONG.LAYERS) push('enter', '쇠문 안으로 들어간다.', '천산문 · 문이 닫힌다. 스스로 열고 나와야 한다 · 산에 있는 동안 딸과의 유대가 날마다 줄어든다');
      return list;
    }
    if (peak.layers < STRONG.LAYERS) push('forge', `${FORGES[peak.layers].title}. 오늘의 단련을 받는다.`, `${STRONG.HOURS}시간 · 단련 ${peak.layers}/${STRONG.LAYERS} · 견디면 최대 체력 +${STRONG.LIFE}, 상처가 얕아진다`);
    if (peak.layers >= STRONG.LAYERS) push('leave', '열린 문으로 걸어 나간다.', '천산문');
    else {
      push('gate', '강산철을 밀고 산문에 부딪친다.', peak.layers >= STRONG.GATE_AT ? '천산문의 시련 · 이기면 나간다' : `천산문의 시련 · 이기면 나간다 · 단련이 ${STRONG.GATE_AT}겹은 되어야 쉽다`);
      push('flee', '밤에 환기구로 빠져나간다.', '천산문의 원한을 산다');
    }
    return list;
  }
  if (spot.city !== HOME) return list;
  if (id === 'pacheon') {
    if (!all.met) { push('meetStreet', fill('{h:을} 만난다.', { h: STRONG_HOUSES.pacheon.head }), '패천문'); return list; }
    if (all.raid?.id === 'boss' || (!all.lord && mine(all).length >= STRONG.BOSS_AT)) push('boss', '황패천과 돌의자를 두고 겨룬다.', all.lord ? `패천문 · 지키지 못하면 거리 ${STRONG.LOST}곳을 잃는다` : '패천문 · 이기면 대구의 돌의자가 당신의 것이 된다');
    if (!all.lord) all.bowed ? push('stand', '검은 끈을 풀어 돌려준다.', '패천문을 떠난다') : push('bow', '무릎을 꿇고 패천문에 든다.', `무력 판정 +${STRONG.BOW} · ${STRONG.DUE}일마다 상납 ${STRONG.TRIBUTE}만 원 · 가진 거리를 모두 내준다`);
  }
  if (all.raid && all.raid.id !== 'boss') { const t = turfOf(all.raid.id); push('turf', fill('{t}로 가서 {h:을} 다시 상대한다.', { t: t.name, h: t.hand }), `패천문 · 내 거리를 지킨다 · ${Math.max(0, STRONG.WAIT - (day - all.raid.day))}일 남음`, { id: t.id }); }
  else if (!all.bowed && !all.raid && (id === 'pacheon' || state.turn % (all.met ? 2 : 4) === 0)) {
    const open_ = TURFS.filter(t => all.held[t.id] === 'them' && all.rest[t.id] !== day);
    const t = open_[(day + state.turn) % (open_.length || 1)];
    if (t) push('turf', fill('{t}의 의자를 가지러 간다.', { t: t.name }), `패천문 · ${t.hand} · 가진 거리 ${mine(all).length}/${TURFS.length}`, { id: t.id });
  }
  if (mine(all).length && (id === 'pacheon' || state.turn % 5 === 0)) push(all.mode === 'tax' ? 'free' : 'tax', all.mode === 'tax' ? '거리의 상자를 걷어 낸다.' : '거리마다 상자를 놓고 자릿세를 걷는다.', all.mode === 'tax' ? `자릿세를 그만둔다 · 대구에서 사람을 대하는 판정 +${STRONG.HOME}` : `하루에 한 곳당 ${STRONG.TAX}만 원 · 거리 사람들의 마음을 잃는다`);
  return list;
}
/** The two gates are shown on the way there. */
export const strongDoor = (open, spot) => (!open.streets ? null : spot.city === HOME && !open.streets.met ? 'pacheon' : spot.city === STRONG_HOUSES.cheonsan.city && open.peak.layers < STRONG.LAYERS && open.peak.left !== 'fled' ? 'cheonsan' : null);

function eventFor(state, act, withFoe) {
  const { streets: all, peak } = state.story.open;
  const base = { habit: 'press' };
  if (act.how === 'turf') {
    const t = turfOf(act.id);
    const again = all.held[t.id] === 'you';
    return { ...base, type: 'strongTurf', turf: t.id, title: `${t.name}의 의자`, text: again ? `${fill(TURF_WORDS.again, { h: t.hand })}\n\n${t.text.split('\n\n')[0]}` : t.text,
      foe: withFoe({ name: t.hand, role: '패천문의 패장', voice: '으스대지만 솔직한 반말', goal: '제 거리를 지킨다', stats: t.stats }, '패천문'), ways: [...t.ways.map(w => ({ ...w, note: w.path === 'demon' ? '놀이를 깬다' : '그의 놀이로 겨룬다' })), ...(again ? [] : [TURF_LEAVE])] };
  }
  if (act.how === 'boss') return { ...base, type: 'strongBoss', title: BOSS.title, text: BOSS.text, foe: withFoe(BOSS.foe, '패천문'), ways: BOSS.ways };
  if (act.how === 'forge') { const f = FORGES[peak.layers]; return { type: 'strongForge', title: f.title, text: f.text, habit: 'guard', foe: null, ways: [...f.ways, FORGE_LEAVE] }; }
  if (act.how === 'gate') { const more = Math.max(0, STRONG.GATE_AT - peak.layers) * 2; return { ...base, type: 'strongGate', title: GATE.title, text: GATE.text, foe: withFoe(GATE.foe, '천산문'), ways: GATE.ways.map(w => (w.dc ? { ...w, dc: w.dc + more } : w)) }; }
  return { type: 'strongFlee', title: FLEE.title, text: FLEE.text, habit: 'guard', foe: null, ways: FLEE.ways };
}
/** Whether it can still be done. Which street is offered goes round with the turns, so that one is asked about by itself. */
function isAllowed(state, act, spot) {
  const { streets: all } = state.story.open;
  if (act.how === 'turf') return Boolean(all) && spot.city === HOME && Boolean(turfOf(act.id)) && (all.raid ? all.raid.id === act.id : !all.bowed && all.held[act.id] === 'them' && all.rest[act.id] !== dayOf(state.story.open));
  if (act.how === 'tax' || act.how === 'free') return Boolean(all) && spot.city === HOME && mine(all).length > 0;
  return strongChoices(state, spot).some(c => c.act.how === act.how);
}
/** What is done: { tell, fx }. Changes nothing. */
export function judgeStrong(state, act, spot, withFoe) {
  if (!isAllowed(state, act, spot)) return { tell: PEAK_WORDS.dull, fx: {} };
  switch (act.how) {
    case 'meetStreet': return { tell: STRONG_HOUSES.pacheon.meet, fx: { strong: { met: 'pacheon' } } };
    case 'meetPeak': return { tell: STRONG_HOUSES.cheonsan.meet, fx: { strong: { met: 'cheonsan' } } };
    case 'enter': return { tell: state.story.open.peak.layers ? `${PEAK_WORDS.enter.split('\n\n')[0]}\n\n${PEAK_WORDS.back}` : PEAK_WORDS.enter, fx: { strong: { enter: true } } };
    case 'leave': return { tell: PEAK_WORDS.open, fx: { strong: { out: 'open' } } };
    case 'bow': case 'stand': case 'tax': case 'free': return { tell: TURF_WORDS[act.how], fx: { strong: { [act.how]: true } } };
    default: return { tell: { turf: '사람들이 길을 비켜 준다. 의자까지 곧게 비켜 준다.', boss: '갱도로 내려갈수록 더워진다.', forge: '아침 종이 울린다. 종이 아니라 누군가의 머리로 쇠판을 받는 소리다.', gate: '밥 먹던 사람들이 숟가락을 놓고 일어선다.', flee: '모두 자는 척을 하는 시각이다.' }[act.how], fx: { ...(act.how === 'forge' ? { hours: STRONG.HOURS } : {}), event: eventFor(state, act, withFoe) } };
  }
}
/** How such an event ends. */
export function judgeStrongEvent(event, { way, path, success }) {
  if (way?.leaves) return { strong: event.type === 'strongTurf' ? { rest: event.turf } : {} };
  const lost = success ? {} : { thrown: event.type === 'strongTurf' || event.type === 'strongBoss' };
  const brute = path === 'demon';
  return { ...lost, strong: { strongTurf: { [success ? 'won' : 'lost']: event.turf, brute }, strongBoss: success ? { crown: true } : { kicked: true }, strongForge: success ? { layer: true, named: event.title.startsWith('넷째') && brute } : { bruise: true }, strongGate: success ? { out: 'gate' } : { bruise: true }, strongFlee: success ? { out: 'fled' } : { bruise: true } }[event.type] };
}

/** Carries it out. Changes `state`; returns { deltas, news }. */
export function strongAfter(state, did, day) {
  const { open } = state.story;
  const { streets: all, peak } = open;
  const deltas = [], news = [];
  if (!all) return { deltas, news };
  const badge = (label, kind = 'pos') => deltas.push({ label, kind });
  if (did.met === 'pacheon') { all.met = day; deltas.push(...rep(state, 'pacheon', 3)); }
  if (did.met === 'cheonsan') { peak.met = day; deltas.push(...rep(state, 'cheonsan', 3)); }
  if (did.rest) all.rest[did.rest] = day;
  if (did.won) {
    const t = turfOf(did.won);
    const kept = all.held[t.id] === 'you';
    all.held[t.id] = 'you';
    all.taken[t.id] ||= day;
    if (all.raid?.id === t.id) all.raid = null;
    all.nextRaid = day + between(STRONG.RAID, chance(open, `raid-${day}-${t.id}`));
    badge(kept ? `${t.name}, 지켜 냈다` : `${t.name}의 의자 · ${mine(all).length}/${TURFS.length}`);
    deltas.push(...rep(state, 'pacheon', did.brute ? STRONG.BRUTE : STRONG.WIN)); // They like whoever beats them at their own game
  }
  if (did.lost) {
    const t = turfOf(did.lost);
    all.rest[t.id] = day;
    if (all.held[t.id] === 'you') { all.held[t.id] = 'them'; badge(`${t.name}, 잃었다`, 'neg'); }
    if (all.raid?.id === t.id) { all.raid = null; all.nextRaid = day + STRONG.RAID[0]; }
  }
  if (did.crown) {
    const again = Boolean(all.lord);
    all.lord = day;
    all.raid = null;
    all.bowed = 0;
    for (const t of TURFS) all.held[t.id] = 'you';
    badge('대구의 돌의자');
    deltas.push(...rep(state, 'pacheon', 25));
    if (!again) news.push({ c: HOME, t: fill(TURF_WORDS.lord, { n: state.playerName }), b: true });
  }
  if (did.kicked && all.raid?.id === 'boss') { news.push({ c: HOME, t: fallen(state), b: true }); all.raid = null; all.nextRaid = day + STRONG.RAID[1]; badge(`돌의자와 거리 ${STRONG.LOST}곳을 잃었다`, 'neg'); }
  if (did.bow) { for (const t of mine(all)) all.held[t.id] = 'them'; Object.assign(all, { bowed: day, due: day + STRONG.DUE, raid: null }); badge('패천문의 검은 끈', 'div'); deltas.push(...rep(state, 'pacheon', 15)); }
  if (did.stand) { all.bowed = 0; deltas.push(...rep(state, 'pacheon', -10)); }
  if (did.tax || did.free) { all.mode = did.tax ? 'tax' : 'free'; badge(did.tax ? '거리마다 상자를 놓았다' : '상자를 걷어 냈다', 'div'); }
  if (did.enter) { peak.inside = day; peak.left = ''; badge('쇠문이 닫혔다', 'div'); }
  if (did.layer && peak.layers < STRONG.LAYERS) {
    peak.layers += 1;
    state.maxHp = (state.maxHp || 100) + STRONG.LIFE;
    state.hp = Math.min(state.maxHp, state.hp + STRONG.LIFE);
    badge(`단련 ${peak.layers}/${STRONG.LAYERS} · 최대 체력 +${STRONG.LIFE}`);
    deltas.push(...rep(state, 'cheonsan', 5));
    if (did.named) { state.story.bond = Math.max(0, (state.story.bond || 0) - 5); badge('딸과의 유대 -5', 'neg'); }
  }
  if (did.bruise) { const was = state.hp; state.hp = Math.max(1, state.hp - STRONG.BRUISE); if (state.hp < was) badge(`체력 -${was - state.hp}`, 'neg'); }
  if (did.out) {
    peak.inside = 0;
    peak.left = did.out;
    badge('산에서 나왔다');
    deltas.push(...rep(state, 'cheonsan', did.out === 'fled' ? STRONG.FLED : 10));
  }
  return { deltas, news };
}
/** A hammered body is wounded less: { hp, label }. */
export function strongWound(state, hp) {
  const layers = state.story?.open?.peak?.layers || 0;
  const less = Math.round(-hp * layers * STRONG.SOFTER);
  return hp < 0 && less > 0 && hp + less < 0 ? { hp: hp + less, label: `단련 ${layers}겹: 상처가 ${less} 얕다` } : { hp, label: '' };
}
/** What the black cord, or a quarter that likes the player, adds to a roll. */
export function strongHelp(state, { stat }) {
  const open = state.story?.open;
  const all = open?.streets;
  if (!all) return null;
  if (stat === 'PWR' && all.bowed) return { label: '패천문의 검은 끈', by: STRONG.BOW };
  if (stat === 'PWR' && all.lord) return { label: '대구의 돌의자', by: STRONG.BOW };
  return stat === 'INF' && all.mode === 'free' && mine(all).length && open.spot && (open.spot.startsWith(`${HOME}:`) || ['home', 'exwife', 'seomun', 'dojo', 'dongseong'].includes(open.spot)) ? { label: '거리 사람들이 당신 편이다', by: STRONG.HOME } : null;
}

/** For the notebook, the engine page, or null. */
export function strongStatus(state) {
  const { open } = state.story;
  if (!open?.streets) return null;
  const { streets: all, peak } = open;
  const day = dayOf(open);
  return {
    list: STRONG_IDS.map(id => ({ id, name: STRONG_HOUSES[id].name, city: getCity(STRONG_HOUSES[id].city).name, about: STRONG_HOUSES[id].about, rep: repOf(state, id) })),
    turfs: TURFS.map(t => ({ name: t.name, hand: t.hand, who: { them: '패천문', you: '당신' }[all.held[t.id]] || '주인 없음' })), mine: mine(all).length, of: TURFS.length, theirs: TURFS.filter(t => all.held[t.id] === 'them').length,
    tax: all.mode === 'tax', isLord: Boolean(all.lord), isBowed: Boolean(all.bowed), raid: all.raid ? { name: all.raid.id === 'boss' ? '돌의자' : turfOf(all.raid.id).name, left: Math.max(0, STRONG.WAIT - (day - all.raid.day)) } : null,
    layers: peak.layers, most: STRONG.LAYERS, isInside: Boolean(peak.inside)
  };
}
/** What the AI has to know. */
export function strongLine(state, cityId) {
  const { open } = state.story;
  if (!open.streets) return '';
  const s = strongStatus(state);
  return [
    seatHere({ id: open.spot }) ? `지금 있는 곳은 ${STRONG_HOUSES[seatHere({ id: open.spot })].inside}. 이 장소의 물건과 말투로만 쓴다.` : '',
    s.isInside ? '주인공은 태백산 천산문의 쇠문 안에 있다. 바깥으로 나갈 수 없고 전화도 되지 않는다. 땅 밑에서 셋 치고 쉬는 망치 소리가 난다. 그것이 무엇인지 밝히지 마라. 문이 열리는 일은 시스템이 정한다.' : '',
    cityId === HOME && (s.theirs || s.mine) ? `대구의 거리: 패천문이 ${s.theirs}곳, 주인공이 ${s.mine}곳을 가졌다.${s.isLord ? ' 주인공은 대구의 돌의자에 앉은 사람이다. 거리 사람들이 알아본다.' : s.isBowed ? ' 주인공은 패천문에 무릎을 꿇었다.' : ''}${s.mine && s.tax ? ' 상인들은 자릿세 때문에 주인공을 두려워한다.' : s.mine ? ' 상인들은 주인공을 고맙게 여긴다.' : ''} 이어질 때만 비친다.` : '',
    s.layers >= STRONG.GATE_AT ? '주인공의 몸은 천산문에서 두드려져 단단하다.' : ''
  ].filter(Boolean).join('\n');
}
