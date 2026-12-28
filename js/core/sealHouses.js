// Two houses pull at the book of the seven souls: 봉마검류 binds it by contract, 해금가 opens its seven locks and is paid in memories.
// They also quarrel over what lies shut away in the towns, and over a door under the sea. Rules only, no AI; outside the war of the powers. `open.seals` =
// { since, next, n, met: {}, pact: null | { clause, day }, kept, broken: day, locks: [{ paid, who, stat, day }], opened: most locks ever, last: day of the last opening, hunt: day of the last visit, door, doors, case: null | { id, c, day }, past: [], rest, said: [] }.
import { CITIES, cityNamed, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { SPOTS } from './earthStory.js?v=1.6.0';
import { BOOK_LINES, CLAUSES, ENFORCE, PRICES, SEALED, SEAL_HOUSES, SEAL_IDS, SEAL_NEWS, SEAL_WAYS, SEAL_WORDS } from './sealStory.js?v=1.1.0';
import { SCHOOLS, schoolAfter } from './nineSchools.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export { SEAL_HOUSES, SEAL_IDS };
export const SEAL = {
  FROM: 3, FIRST: 2, GAP: [7, 11], DAYS: 5, REACH: 450, // The first day; days until the first quarrel, between two, how long one lasts, and how far from the player it is
  LOCKS: 7, WIDER: 10, REST: 3, CLOSE: 1000, FINE: 500, PAID: { day: 8, face: 25, body: 1 }, BACK: { day: 6, face: 20, body: 1 }, // What a lock gives, what it costs, and what comes back
  OPENED: -8, WORKED: 1000, KEY: 4000, BREAK: -25, RECOIL: 20, KEPT: 12, HELP: 10, AGAINST: -6, OWN: -12,
  DOOR: 30, DRIFT: [-2, 3.2], PUSH: 6, KEY_PUSH: 12, FULL: 100, LEFT: 50, STIRS: 10, VISIT: 0.2, HATE: -30, NEWS: 0.16, SAID: 5
};
const START_HOUR = 22;
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 53);
const chance = (open, name) => seeded(open.seed, codeOf(`seal-${name}`));
const pick = (list, number) => list[Math.floor(number * list.length)];
const cityNow = open => getCity(open.spot.split(':')[0]) || cityNamed(SPOTS.find(s => s.id === open.spot)?.city || '대구');
const clampDoor = n => Math.max(0, Math.min(SEAL.FULL, n));
const DAUGHTER = 'sujeong';
export const sealSeat = id => `${SEAL_HOUSES[id].city}:seal-${id}`;
const seatHere = spot => SEAL_IDS.find(id => sealSeat(id) === spot?.id) || null;
const thingOf = id => SEALED.find(x => x.id === id);
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;
function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${SEAL_HOUSES[id].name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}
/** Who would be missed most: the one the player trusts and is trusted by. */
const dearest = state => state.npcs.filter(n => n.isAlive && n.id !== DAUGHTER && n.trust >= 30 && state.story.open.met.includes(n.id)).sort((a, b) => b.trust - a.trust || (a.id < b.id ? -1 : 1))[0] || null;
const bestStat = state => Object.keys(state.stats).sort((a, b) => state.stats[b] - state.stats[a] || (a < b ? -1 : 1))[0];

/** Both begin to look for the player. Changes `state`; returns the line for the news. */
export function raiseSeals(state, day) {
  const { open } = state.story;
  open.seals = { since: day, next: day + SEAL.FIRST, n: 0, met: {}, pact: null, kept: 0, broken: 0, locks: [], opened: 0, last: 0, hunt: 0, door: SEAL.DOOR, doors: 0, case: null, past: [], rest: 0, said: [] };
  for (const id of SEAL_IDS) {
    if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: SEAL_HOUSES[id].name, rep: 0 });
    if (!open.made.some(m => m.id === sealSeat(id))) open.made.push({ id: sealSeat(id), city: SEAL_HOUSES[id].city, name: SEAL_HOUSES[id].place, faction: id, danger: 1, made: true, guest: true, desc: SEAL_HOUSES[id].desc });
  }
  return { c: null, t: fill(SEAL_WORDS.risen, { n: state.playerName }), b: true };
}

/** A quarrel ends one way. Changes `open`; returns the line for the news. */
function settle(open, day, by) {
  const all = open.seals;
  const { id, c } = all.case;
  const x = thingOf(id);
  all.past = [{ d: day, c, id, by }, ...all.past].slice(0, 10);
  all.door = clampDoor(all.door + (by === 'haegeum' ? SEAL.PUSH : by === 'bongma' ? -SEAL.PUSH : 0));
  all.case = null;
  return by === 'you' ? null : { c, t: fill(by === 'bongma' ? x.kept : x.opened, { c: getCity(c).name }), b: true };
}

/** One day. Changes `state`; returns { news: [{ c, t, b }], deltas, texts }. */
export function sealDay(state, day, { isFought = () => false, isBusy = false } = {}) {
  const { open } = state.story;
  const all = open.seals;
  const luck = what => chance(open, `${what}-${day}`);
  const news = [], deltas = [], texts = [];
  const { pact } = all;
  if (pact && day - pact.day >= CLAUSES[pact.clause].days) {
    all.pact = null;
    all.kept += 1;
    const { pay } = CLAUSES[pact.clause];
    state.gold += pay;
    deltas.push({ label: `계약 이행 · 돈 +${pay.toLocaleString('ko-KR')}만 원`, kind: 'pos' }, ...rep(state, 'bongma', SEAL.KEPT));
    texts.push(SEAL_WORDS.done);
  }
  if (all.case) {
    if (!isBusy && (isFought(all.case.c) || day - all.case.day >= SEAL.DAYS)) news.push(settle(open, day, luck('who') < 0.5 ? 'bongma' : 'haegeum'));
  } else if (day >= all.next) {
    const here = cityNow(open);
    const near = CITIES.filter(c => !isFought(c.id) && distanceKm(here, c) < SEAL.REACH);
    const recent = all.past.slice(0, 4).map(p => p.id);
    const id = pick(SEALED.filter(x => !recent.includes(x.id)), luck('thing')).id;
    all.next = day + SEAL.GAP[0] + Math.floor(luck('gap') * (SEAL.GAP[1] - SEAL.GAP[0] + 1));
    if (near.length) {
      all.n += 1;
      all.case = { id, c: pick(near, luck('where')).id, day };
      news.push({ c: all.case.c, t: fill(SEAL_WORDS.case[(all.n - 1) % SEAL_WORDS.case.length], { c: getCity(all.case.c).name, x: thingOf(id).name }), b: true });
    }
  }
  all.door = clampDoor(Math.round((all.door + SEAL.DRIFT[0] + luck('drift') * (SEAL.DRIFT[1] - SEAL.DRIFT[0])) * 10) / 10);
  if (all.door >= SEAL.FULL) {
    all.door = SEAL.LEFT;
    all.doors += 1;
    for (const b of open.wilds?.list || []) if (b.name) b.p = Math.min(100, b.p + SEAL.STIRS);
    news.push({ c: SEAL_HOUSES.haegeum.city, t: SEAL_WORDS.door, b: true });
  }
  if (!news.length && luck('news') < SEAL.NEWS) {
    const id = pick(SEAL_IDS, luck('house'));
    const i = Math.floor(luck('line') * SEAL_NEWS[id].length);
    if (!all.said.includes(`${id}${i}`)) {
      all.said = [...all.said, `${id}${i}`].slice(-SEAL.SAID);
      const c = pick(CITIES.filter(x => x.country === 'KR' && !isFought(x.id)), luck('city'));
      if (c) news.push({ c: c.id, t: fill(SEAL_NEWS[id][i], { c: c.name }) });
    }
  }
  return { news: news.filter(Boolean), deltas, texts };
}

// ----- What the player can do -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
export const caseAway = (open, cityId) => { const x = open.seals?.case; return x && x.c !== cityId ? { c: x.c, name: thingOf(x.id).name } : null; };
/** While a contract stands, those behind it stand behind the player. */
export const pactHelp = state => (state.story?.open?.seals?.pact && state.story.open.event && state.story.open.event.type !== 'sealEnforce' ? { label: '계약의 사슬', by: 1 } : null);

export function sealChoices(state, spot) {
  const { open } = state.story;
  const all = open.seals;
  if (!all || open.event || open.finale || open.piece !== null) return [];
  const day = dayOf(open);
  const list = [];
  const push = (how, text, note, more = {}) => list.push({ ...plain, act: { type: 'seal', how, ...more }, text, note });
  if (all.case?.c === spot.city && all.rest !== day) push('case', `‘${thingOf(all.case.id).name}’의 봉인이 갈라진 곳으로 간다.`, `봉마검류와 해금가 · ${Math.max(0, SEAL.DAYS - (day - all.case.day))}일 남음`);
  const id = seatHere(spot);
  if (!id) return list;
  const { head, name } = SEAL_HOUSES[id];
  if (!all.met[id]) { push('meet', fill('{h:을} 만난다.', { h: head }), name, { id }); return list; }
  if (id === 'bongma') {
    if (!all.pact && repOf(state, id) > SEAL.HATE) {
      const keys = Object.keys(CLAUSES);
      for (const clause of [keys[day % 3], keys[(day + 1) % 3]]) push('sign', CLAUSES[clause].text, `${CLAUSES[clause].days}일 · 지키면 ${CLAUSES[clause].pay.toLocaleString('ko-KR')}만 원 · 그동안 싸움 판정 +1`, { clause });
    }
    if (all.locks.length && state.gold >= SEAL.CLOSE) push('close', '책의 자물쇠 하나를 다시 잠가 달라고 한다.', `${SEAL.CLOSE / 1000}천만 원 · 내놓았던 기억이 돌아온다`);
    return list;
  }
  if (all.locks.length < SEAL.LOCKS && (!all.last || day - all.last >= SEAL.REST) && repOf(state, id) > SEAL.HATE) {
    for (const [paid, p] of Object.entries(PRICES)) {
      if (paid === 'face' && !dearest(state)) continue;
      if (paid === 'day' && (state.story.bond || 0) < SEAL.PAID.day) continue;
      if (paid === 'body' && state.stats[bestStat(state)] <= 8) continue;
      push('open', p.text, `자물쇠 ${all.locks.length + 1}/${SEAL.LOCKS} · 귀력 최대 +${SEAL.WIDER} · ${p.note}`, { paid });
    }
  }
  const held = Object.entries(open.schools?.keys || {}).find(([, k]) => k.held && !k.sold);
  if (held) push('key', fill('해미월에게 {k:을} 내놓는다.', { k: SCHOOLS[held[0]].key.thing }), `${SEAL.KEY / 1000}천만 원 · ${SCHOOLS[held[0]].name}의 원한 · 바다 밑의 문이 흔들린다`, { id: held[0] });
  return list;
}

/** What lies shut, with a hand of each house on it. */
export function caseEvent(open, withFoe) {
  const x = thingOf(open.seals.case.id);
  const way = (how, stat, dc) => ({ ...SEAL_WAYS[how], how, stat, dc, ...(x[how] || {}) });
  return {
    type: 'sealCase', title: x.name, text: x.text, habit: 'guard',
    foe: withFoe({ name: x.name, role: '봉인된 것', voice: '갇혀 있던 만큼 천천히 말한다', goal: '밖으로 나온다', stats: { PWR: 13, AGI: 11, VIT: 13, ARC: 13, SNS: 12, INF: 13 } }, '봉인된 것'),
    ways: [way('keep', 'VIT', 13), way('open', 'ARC', 13), way('own', 'PWR', 13), SEAL_WAYS.leave]
  };
}
export const enforceEvent = (state, withFoe) => ({
  type: 'sealEnforce', title: ENFORCE.title, text: ENFORCE.text.replace('윤대성', state.playerName), habit: 'press',
  foe: withFoe({ name: ENFORCE.foe, role: '봉마검류의 집행검사', voice: '예의 바른 존댓말. 조항을 읽듯 말한다', goal: '책을 봉인한다', stats: { PWR: 13, AGI: 14, VIT: 12, ARC: 14, SNS: 14, INF: 13 } }, SEAL_HOUSES.bongma.name),
  ways: ENFORCE.ways
});
/** Whether one of them stands in the way tonight: after a broken contract, or when too much was opened. */
export function isEnforced(state, number) {
  const { open } = state.story;
  const all = open.seals;
  return Boolean(all) && dayOf(open) - all.hunt >= 2 && (all.broken > 0 || (all.locks.length >= 2 && repOf(state, 'bongma') <= SEAL.HATE)) && number < SEAL.VISIT;
}
/** `isOut`: every try is used up. */
export const judgeCase = (event, { way, success }) => (way?.leaves ? { seal: { rested: true } }
  : success ? { seal: { settled: { keep: 'bongma', open: 'haegeum' }[way?.how] || (way ? 'you' : 'bongma') }, ...(way?.how === 'open' ? { gold: SEAL.WORKED } : {}), ...(way?.how === 'own' ? { loose: true } : { stability: way?.how === 'open' ? -1 : 2 }) }
    : { seal: { settled: way?.how === 'keep' ? 'haegeum' : 'bongma', lost: true }, thrown: true });
export const judgeEnforce = (event, { way, success }) => (way?.yields ? { seal: { yielded: true } } : success ? { seal: { escaped: true } } : { seal: { yielded: true, forced: true }, thrown: true });

/** What is done at a door: { tell, fx }. Changes nothing. */
export function judgeSeal(state, act, spot) {
  const { open } = state.story;
  const same = c => ['how', 'id', ...(act.how === 'sign' ? [] : ['paid'])].every(k => c.act[k] === act[k]);
  if (!sealChoices(state, spot).some(same)) return { tell: SEAL_WORDS.dull, fx: {} };
  const all = open.seals;
  switch (act.how) {
    case 'case': return { tell: '경찰의 노란 줄 안쪽에 경찰은 없다. 정장과 젖은 외투가 마주 서 있다.', fx: { sealed: true } };
    case 'meet': return { tell: SEAL_HOUSES[act.id].meet, fx: { seal: { meet: act.id } } };
    case 'sign': return { tell: SEAL_WORDS.signed, fx: { seal: { sign: act.clause } } };
    case 'close': { const last = all.locks.at(-1); return { tell: `${SEAL_WORDS.sealed}\n\n${fill(PRICES[last.paid].back, { p: state.npcs.find(n => n.id === last.who)?.name || '그 사람' })}`, fx: { seal: { close: true }, gold: -SEAL.CLOSE } }; }
    case 'open': return { tell: `${fill(PRICES[act.paid].takes, { p: dearest(state)?.name || '' })}\n\n${fill(SEAL_WORDS.opened, { i: String(all.locks.length + 1), l: BOOK_LINES[all.locks.length] })}`, fx: { seal: { open: act.paid } } };
    default: return { tell: fill(SEAL_WORDS.key, { k: SCHOOLS[act.id].key.thing }), fx: { seal: { key: act.id }, gold: SEAL.KEY, deed: { text: `${SCHOOLS[act.id].name}의 열쇠를 해금가에 넘겼다`, good: -2 } } };
  }
}

function widen(state, by) {
  const { ghost } = state.powers || {};
  if (!ghost) return [];
  ghost.max = Math.max(10, ghost.max + by);
  ghost.now = Math.max(0, Math.min(ghost.max, ghost.now + Math.max(0, by)));
  return [{ label: `귀력 최대 ${by > 0 ? '+' : ''}${by}`, kind: by > 0 ? 'pos' : 'neg' }];
}
/** Takes one memory (`sign` -1) or gives it back (1). */
function remember(state, lock, sign) {
  const by = sign * (sign < 0 ? SEAL.PAID : SEAL.BACK)[lock.paid];
  const kind = sign < 0 ? 'neg' : 'pos';
  const signed = `${by > 0 ? '+' : ''}${by}`;
  if (lock.paid === 'day') { state.story.bond = Math.max(0, Math.min(100, (state.story.bond || 0) + by)); return [{ label: `딸과의 유대 ${signed}`, kind }]; }
  if (lock.paid === 'face') { const n = state.npcs.find(x => x.id === lock.who); if (!n) return []; n.trust = Math.max(0, Math.min(100, n.trust + by)); return [{ label: `${n.name} 신뢰 ${signed}`, kind }]; }
  state.stats[lock.stat] = Math.max(1, Math.min(20, state.stats[lock.stat] + by));
  return [{ label: `${{ PWR: '무력', AGI: '기동', VIT: '내구', ARC: '이능', SNS: '감각', INF: '영향력' }[lock.stat]} ${signed}`, kind }];
}
/** Which clause this turn broke, or null. */
export function brokenBy(state, { path, act, seal }) {
  const clause = state.story?.open?.seals?.pact?.clause;
  if (clause === 'blood') return path === 'demon' ? clause : null;
  if (clause === 'theft') return act?.type === 'steal' || act?.how === 'steal' ? clause : null;
  return clause === 'lock' && (seal?.open || seal?.key || seal?.settled === 'haegeum' && !seal.lost) ? clause : null;
}

/** Carries it out. Changes `state`; returns { deltas, texts, news }. */
export function sealAfter(state, did, day) {
  const { open } = state.story;
  const all = open.seals;
  const deltas = [], texts = [], news = [];
  if (!all) return { deltas, texts, news };
  const badge = (label, kind = 'pos') => deltas.push({ label, kind });
  if (did.meet) { all.met[did.meet] = day; deltas.push(...rep(state, did.meet, 5)); }
  if (did.rested) all.rest = day;
  if (did.sign) { all.pact = { clause: did.sign, day }; badge(`계약: ${CLAUSES[did.sign].name} (${CLAUSES[did.sign].days}일)`, 'div'); }
  if (did.open && all.locks.length < SEAL.LOCKS) {
    const lock = { paid: did.open, day, ...(did.open === 'face' ? { who: dearest(state)?.id } : did.open === 'body' ? { stat: bestStat(state) } : {}) };
    deltas.push(...remember(state, lock, -1));
    all.locks.push(lock);
    all.opened = Math.max(all.opened, all.locks.length);
    all.last = day;
    badge(`칠혼기록경의 자물쇠 ${all.locks.length}/${SEAL.LOCKS}`, 'div');
    deltas.push(...widen(state, SEAL.WIDER), ...rep(state, 'haegeum', 6), ...rep(state, 'bongma', SEAL.OPENED));
  }
  const shut = isGiven => {
    const lock = all.locks.pop();
    if (!lock) return false;
    badge(`칠혼기록경의 자물쇠 ${all.locks.length}/${SEAL.LOCKS}`, 'div');
    deltas.push(...widen(state, -SEAL.WIDER), ...(isGiven ? remember(state, lock, 1) : []));
    return true;
  };
  if (did.close && shut(true)) deltas.push(...rep(state, 'bongma', 10));
  if (did.key) { all.door = clampDoor(all.door + SEAL.KEY_PUSH); deltas.push(...schoolAfter(state, { sell: did.key }, day).deltas, ...rep(state, 'haegeum', 15), ...rep(state, 'bongma', -15)); }
  if (did.settled && all.case) {
    const line = settle(open, day, did.settled);
    if (line) news.push(line);
    if (did.settled === 'you') deltas.push(...rep(state, 'bongma', SEAL.OWN), ...rep(state, 'haegeum', SEAL.OWN));
    else if (!did.lost) deltas.push(...rep(state, did.settled, SEAL.HELP), ...rep(state, SEAL_HOUSES[did.settled].rival, SEAL.AGAINST));
  }
  if (did.escaped || did.yielded) { all.hunt = day; if (did.yielded) all.broken = 0; }
  if (did.escaped) deltas.push(...rep(state, 'bongma', 4));
  if (did.yielded && !shut(!did.forced)) { const fine = Math.min(SEAL.FINE, state.gold); state.gold -= fine; badge(`벌금 -${fine}만 원`, 'neg'); }
  if (did.broke && all.pact) {
    all.pact = null;
    all.broken = day;
    const { ghost } = state.powers || {};
    if (ghost) { const lost = Math.min(ghost.now, SEAL.RECOIL); ghost.now -= lost; if (lost) badge(`계약의 반작용: 귀력 -${lost}`, 'neg'); }
    deltas.push(...rep(state, 'bongma', SEAL.BREAK));
    texts.push(`── 계약 위반 ──\n\n${CLAUSES[did.broke].broke}`);
  }
  return { deltas, texts, news };
}

/** For the notebook, the engine page, or null. */
export function sealStatus(state) {
  const { open } = state.story;
  const all = open?.seals;
  if (!all) return null;
  const day = dayOf(open);
  const { pact } = all;
  return {
    list: SEAL_IDS.map(id => ({ id, name: SEAL_HOUSES[id].name, city: getCity(SEAL_HOUSES[id].city).name, about: SEAL_HOUSES[id].about, rep: repOf(state, id), met: Boolean(all.met[id]) })),
    pact: pact ? { name: CLAUSES[pact.clause].name, left: Math.max(0, CLAUSES[pact.clause].days - (day - pact.day)) } : null, isHunted: all.broken > 0,
    locks: all.locks.length, of: SEAL.LOCKS, lines: BOOK_LINES.slice(0, all.opened), door: Math.round(all.door), doors: all.doors,
    now: all.case ? { name: thingOf(all.case.id).name, city: getCity(all.case.c).name, left: Math.max(0, SEAL.DAYS - (day - all.case.day)) } : null, n: all.n,
    past: all.past.map(p => ({ d: p.d, name: thingOf(p.id).name, city: getCity(p.c).name, by: p.by === 'you' ? '당신' : SEAL_HOUSES[p.by].name, how: p.by === 'you' ? '당신이 꺼냈다' : p.by === 'bongma' ? '다시 닫혔다' : '열렸다' }))
  };
}
/** What the AI has to know. */
export function sealLine(state, cityId) {
  const all = state.story.open.seals;
  if (!all) return '';
  const near = SEAL_IDS.filter(id => SEAL_HOUSES[id].city === cityId);
  const lost = all.locks.map(l => (l.paid === 'day' ? '딸과 보낸 어느 여름 하루(아이가 무언가를 내밀며 웃은 놀이터)' : l.paid === 'face' ? `${state.npcs.find(n => n.id === l.who)?.name || '아는 사람'}의 얼굴(만나도 알아보지 못하고, 이름은 안다)` : '')).filter(Boolean);
  return [
    seatHere({ id: state.story.open.spot }) ? `지금 있는 곳은 ${SEAL_HOUSES[seatHere({ id: state.story.open.spot })].inside}. 이 장소의 물건과 말투로만 쓴다.` : '',
    lost.length ? `주인공이 잃은 기억: ${lost.join(', ')}. 떠올리게 하지 마라. 이어질 때만 빈자리로 짧게 비친다.` : '',
    all.pact ? `주인공은 봉마검류와 계약했다: ${CLAUSES[all.pact.clause].name}. 지켰는지 어겼는지는 시스템이 정한다.` : '',
    near.length ? `이 도시에 있는 집단: ${near.map(id => `${SEAL_HOUSES[id].place}(${SEAL_HOUSES[id].name}. ${SEAL_HOUSES[id].about})`).join(' / ')}. 이 장면과 이어질 때만 비친다.` : '',
    all.case?.c === cityId ? `이 도시에서 ‘${thingOf(all.case.id).name}’의 봉인이 갈라졌다는 소문이 돈다. 닫히거나 열리는 일은 시스템이 정한다. 소문으로만 비친다.` : ''
  ].filter(Boolean).join('\n');
}
