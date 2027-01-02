// The six great houses. They live among the powers of the world, and when a beast with a name settles somewhere each comes for it with another aim:
// 남궁 to kill it, 당가 to take it alive, 제갈 to seal it, 황보 to beat it with bare hands, 황금 to sign a contract with it, 모용 to erase its name from the record. Only one can have its way.
// Rules only, no AI. `open.clans` = { since, n, last, hunt: null | { b, name, c, day, last, in: { id: progress }, you: { id: 1 }, said }, kept: [{ by, c, day, beast }], past: [], met: {}, secret: {}, done: {}, gift: {}, rest: {} }.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { CLANS, CLAN_IDS, CLAN_WORDS } from './clanStory.js?v=1.0.1';
import { sway, warm } from './livingFactions.js?v=1.16.0';
import { beastBack, beastStatus, callOf, joined, takeBeast } from './livingBeasts.js?v=1.3.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export { CLANS, CLAN_IDS };
export const CLAN = {
  FROM: 6, REST: 6, DAYS: 9, // The first day, days between two hunts, and how long one may last
  COMES: 0.72, LEAST: 3, NEAR: 0.7, // How often a house comes, how many at least, and how often it is a beast near the player
  STEP: [9, 21], GOAL: 100, SPOIL: 0.55, SPOILS: 16, JOIN: 0.12, BITE: 0.35, BITES: 14, // What a day brings, and what they do to one another
  HELP: 38, SLIP: 10, BACK: { tang: 0.02, zhuge: 0.012, gold: 0.015, mo: 0.01 }, BACK_AFTER: 12, STRONGER: 14, KEPT: 12, DUE: 40, // What the player brings; how often what was kept gets loose again
  ASK: 15, GIFT: 45, TRICK_DC: 17, PAY: 3000
};
/** How a house looks at the player afterwards. */
export const REP = { helps: 12, two: -8, other: -3, trick: -10, keeps: 25, tells: -60, cheer: 6, yours: { namgung: 6, tang: -10, zhuge: -4, hwangbo: 10, gold: -12, mo: 4 } };
const START_HOUR = 22;
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 19);
const chance = (open, name) => seeded(open.seed, codeOf(`clan-${name}`));
const pick = (list, number) => list[Math.floor(number * list.length)];
export const seatId = id => `${CLANS[id].city}:clan-${id}`;
export const clanSeat = id => ({ id: seatId(id), city: CLANS[id].city, name: CLANS[id].place, faction: id, danger: 1, made: true, guest: true, desc: CLANS[id].desc });
const clanAt = spot => CLAN_IDS.find(id => seatId(id) === spot?.id) || null;
export const clansUp = open => (open?.clans ? CLAN_IDS : []);
export const huntOf = open => open?.clans?.hunt || null;
export const huntIn = (open, cityId) => (huntOf(open)?.c === cityId ? huntOf(open) : null);
const beastOf = (open, h) => open.wilds?.list.find(b => b.id === h.b) || null;
/** Names with a quotation mark at their end carry the particle by the word inside. */
const say = (text, w) => fill(text.replace(/\{b:([^}]+)\}/g, (_, p) => joined(w.b, p)).replace(/\{b\}/g, w.b), w);
const wordsOf = (h, more = {}) => ({ b: `‘${h.name}’`, c: getCity(h.c).name, ...more });

/** They step out into the open. Changes `state`; returns the line for the news. */
export function raiseClans(state, day) {
  const { open } = state.story;
  open.clans = { since: day, n: 0, last: day, hunt: null, kept: [], past: [], met: {}, secret: {}, done: {}, gift: {}, rest: {} };
  for (const id of CLAN_IDS) {
    if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: CLANS[id].name, rep: 0 });
    if (!open.made.some(m => m.id === seatId(id))) open.made.push(clanSeat(id));
  }
  return { c: null, t: CLAN_WORDS.risen, b: true, a: 'clans' };
}

function close(open, day, how, by = null) {
  const h = open.clans.hunt;
  open.clans.past = [{ d: day, c: h.c, n: h.name, how, by, days: day - h.day }, ...open.clans.past].slice(0, CLAN.KEPT);
  Object.assign(open.clans, { hunt: null, last: day });
}
/** One of them has its way. Changes the beasts and the powers; returns the news. */
export function winHunt(open, day, id) {
  const h = open.clans.hunt;
  const beast = beastOf(open, h);
  const { name, ends } = CLANS[id];
  const isLord = Boolean(beast?.lord);
  if (beast) {
    const body = takeBeast(open, beast.id, day, { namgung: `${name}의 검에 쓰러짐`, hwangbo: `${name}의 주먹에 쓰러짐`, tang: `${name}에 산 채로 잡힘`, zhuge: `${name}의 진에 봉인됨`, gold: `${name}의 계약에 묶임`, mo: `${name}의 기록에서 지워짐` }[id]);
    if (CLAN.BACK[id]) open.clans.kept = [...open.clans.kept, { by: id, c: h.c, day, beast: body }].slice(-CLAN.KEPT);
  }
  sway(open, id, 8);
  for (const other of Object.keys(h.in)) if (other !== id) { sway(open, other, -2); warm(open, id, other, -8); }
  close(open, day, 'won', id);
  return { c: h.c, t: say(ends, wordsOf(h)), b: true, a: isLord ? 'slain' : null, won: id };
}

/** One day. `here`: the city of the player, `isFought(city)`: soldiers are there. Returns lines for the news: [{ c, t, b, a }]. */
export function clanDay(open, day, { here, isFought = () => false, isTold = () => false }) {
  const all = open.clans;
  const news = [];
  const luck = what => chance(open, `${what}-${day}`);
  /** What was said during this hunt is not said again while there is something else to say. */
  const tell = (list, w, more = {}) => {
    const said = all.hunt?.said || [];
    const fresh = list.filter(x => !said.includes(codeOf(x)));
    const text = pick(fresh.length ? fresh : list, luck(`say-${news.length}`));
    if (all.hunt) all.hunt.said = [...said, codeOf(text)].slice(-24);
    news.push({ c: all.hunt?.c || null, t: say(text, w), ...more });
  };

  for (const k of [...all.kept]) { // What was kept does not stay kept
    if (day - k.day < CLAN.BACK_AFTER || chance(open, `back-${k.beast.id}-${day}`) >= CLAN.BACK[k.by]) continue;
    all.kept = all.kept.filter(x => x !== k);
    const c = k.by === 'zhuge' ? k.c : pick(CITIES.filter(x => !isFought(x.id)), luck('where')).id;
    const b = beastBack(open, k.beast, c, CLAN.STRONGER);
    sway(open, k.by, -6);
    news.push({ c, t: say(pick(CLAN_WORDS.back[k.by], luck('back')), { b: callOf(b), c: getCity(c).name }), b: true, a: 'lord' });
  }

  const h = all.hunt;
  if (h) {
    const beast = beastOf(open, h);
    if (!beast || beast.c !== h.c || isFought(h.c)) { tell(CLAN_WORDS[beast ? 'war' : 'left'], wordsOf(h)); close(open, day, 'left'); return news; }
    const ids = Object.keys(h.in);
    for (const id of ids) {
      const [least, most] = CLAN.STEP;
      const force = 0.7 + (open.powers?.f[id]?.power ?? 50) / 170;
      h.in[id] = Math.min(CLAN.GOAL, h.in[id] + (least + luck(`step-${id}`) * (most - least)) * force * (1.25 - beast.p / 200));
    }
    const best = () => [...ids].sort((a, b) => h.in[b] - h.in[a]);
    const first = best()[0];
    if (luck('spoil') < CLAN.SPOIL) { // The one who falls behind stops the one in front
      const a = pick(best().slice(1), luck('spoiler'));
      h.in[first] = Math.max(0, h.in[first] - CLAN.SPOILS);
      warm(open, a, first, -6);
      tell(CLAN_WORDS.spoils, wordsOf(h, { a: CLANS[a].name, o: CLANS[first].name }));
    } else if (luck('join') < CLAN.JOIN) {
      const [a, b] = best();
      h.in[a] += 8; h.in[b] += 8;
      warm(open, a, b, 10);
      tell(CLAN_WORDS.joins, wordsOf(h, { a: CLANS[a].name, o: CLANS[b].name }));
    }
    if (luck('bite') < CLAN.BITE) {
      const a = pick(ids, luck('bitten'));
      h.in[a] = Math.max(0, h.in[a] - CLAN.BITES);
      sway(open, a, -2);
      beast.p = Math.min(100, beast.p + 1);
      tell(CLAN_WORDS.bites, wordsOf(h, { a: CLANS[a].name }));
    }
    const top = best()[0];
    if (h.in[top] >= CLAN.GOAL) news.push(winHunt(open, day, top));
    else if (day - h.day >= CLAN.DAYS) {
      beast.p = Math.min(100, beast.p + 10);
      for (const id of ids) sway(open, id, -3);
      tell(CLAN_WORDS.breaks, wordsOf(h), { b: true });
      close(open, day, 'broke');
    } else if (!news.length || luck('work') < 0.5) { const id = pick(best().slice(0, 2), luck('worker')); tell(CLANS[id].works, wordsOf(h)); }
    return news;
  }

  if (day - all.last < CLAN.REST) return news;
  const at = getCity(here);
  const wild = beastStatus(open).named.filter(b => !isFought(b.c) && !isTold(b.id)).sort((a, b) => distanceKm(at, getCity(a.c)) - distanceKm(at, getCity(b.c)));
  if (!wild.length) return news;
  const b = luck('near') < CLAN.NEAR ? wild[0] : pick(wild, luck('which'));
  const order = [...CLAN_IDS].sort((x, y) => luck(`come-${x}`) - luck(`come-${y}`));
  const { due = null } = all; // What the hidden table promised, see dragonCouncil.js
  const comers = order.filter(id => !all.out?.[id]).filter((id, i) => i < CLAN.LEAST || id === due || luck(`come-${id}`) < CLAN.COMES);
  all.n += 1;
  all.hunt = { b: b.id, name: b.name, c: b.c, day, last: 0, in: Object.fromEntries(CLAN_IDS.filter(id => comers.includes(id)).map(id => [id, id === due ? CLAN.DUE : 0])), you: {} };
  if (due) all.due = null;
  tell(CLAN_WORDS.comes, wordsOf(all.hunt), { b: true, a: 'clans' });
  tell([CLANS[comers[0]].joins], wordsOf(all.hunt));
  return news;
}

/** The player ended the beast, or drove it away. Changes `state`; returns badges and a line for the news. */
export function huntTaken(state, beastId, day, how) {
  const { open } = state.story;
  const h = huntOf(open);
  if (!h || h.b !== beastId) return null;
  const deltas = [];
  for (const id of Object.keys(h.in)) deltas.push(...rep(state, id, how === 'slain' ? REP.yours[id] : -2));
  close(open, day, how === 'slain' ? 'yours' : 'left');
  return { deltas, news: { c: h.c, t: say(CLAN_WORDS[how === 'slain' ? 'yours' : 'left'][0], wordsOf(h, { n: state.playerName })), b: how === 'slain' } };
}
function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f || !by) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${CLANS[id].name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}

// ----- The tents -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;
export function clanChoices(state, spot) {
  const { open } = state.story;
  if (!open.clans || open.event || open.finale || open.piece !== null) return [];
  const day = dayOf(open);
  const list = [];
  const h = huntIn(open, spot.city);
  if (h && h.last !== day) list.push({ ...plain, act: { type: 'five', how: 'camp' }, text: `‘${h.name}’ 둘레에 선 천막들로 간다.`, note: `오대세가 · ${Object.keys(h.in).length}곳이 와 있다` });
  const id = clanAt(spot);
  if (!id) return list;
  const { met, secret, done, gift, rest } = open.clans;
  const c = CLANS[id];
  const seat = (how, text, note, more = {}) => list.push({ ...plain, act: { type: 'five', how, id }, text, note, ...more });
  if (!met[id]) seat('meet', fill('가주 {n:을} 만난다.', { n: c.head }), `${c.name} · 가주`);
  else if (!secret[id] && repOf(state, id) >= CLAN.ASK && rest[id] !== day) seat('peek', c.peek.text, `${c.name} · 숨기는 것`, { roll: true, path: 'watcher', stat: c.peek.stat, dc: c.peek.dc });
  else if (secret[id] && !done[id]) { seat('keeps', '본 것을 말하고, 묻어 두겠다고 한다.', `${c.name} · 믿음을 얻는다`); seat('tells', '본 것을 온 세상에 알린다.', `${c.name}의 힘이 꺾이고 원한을 산다`); }
  if (!gift[id] && repOf(state, id) >= CLAN.GIFT && met[id]) seat('gift', `${fill('{n:이}', { n: c.head })} 내미는 것을 받는다.`, `${c.name}의 선물`);
  return list;
}
/** The tents round the beast: each house asks for something else, or the player plays them all. */
export function campEvent(state) {
  const { open } = state.story;
  const h = huntOf(open);
  const w = wordsOf(h, { n: state.playerName });
  const order = Object.keys(h.in).sort((a, b) => h.in[b] - h.in[a]);
  const ask = order.filter(id => !h.you[id]).map(id => {
    const { name, aim, offer } = CLANS[id];
    const two = Object.keys(h.you).length > 0;
    return { path: { namgung: 'demon', tang: 'watcher', zhuge: 'angel', hwangbo: 'human', gold: 'human', mo: 'watcher' }[id], stat: offer.stat, dc: offer.dc, clan: id, text: say(offer.text, w), win: say(offer.win, w), lose: say(offer.lose, w),
      note: `${name} · ${aim} · 지금 ${Math.round(h.in[id])}%${id === 'gold' ? ` · 보수 ${CLAN.PAY / 1000}천만 원` : ''}${two ? ' · 먼저 도운 가문이 싫어한다' : ''}` };
  });
  return {
    type: 'clans', title: `‘${h.name}’ 둘레의 천막`, foe: null,
    text: `${say('{b:이} 웅크린 자리를 천막들이 둘러싸고 있다. 빛깔이 저마다 다르다. 천막 사이에는 아무도 밟지 않은 땅이 있다.', w)}\n\n${order.map(id => `${CLANS[id].name}. ${CLANS[id].offer.ask}`).join('\n\n')}\n\n${w.b.slice(1, -1)}의 숨소리가 천막을 부풀렸다 놓는다. 그것도 듣고 있다.`,
    ways: [...ask,
      { path: 'watcher', stat: 'INF', dc: CLAN.TRICK_DC, trick: true, text: '천막마다 다른 말을 전하고, 짐승과 단둘이 남는다.', note: '모두 속인다 · 짐승과 혼자 맞선다', win: '남궁에게는 당가가 독을 풀었다고 한다. 당가에게는 제갈이 진을 닫는다고 한다. 말은 하나만 참말이면 된다. 천막들이 서로를 향해 돌아앉는다.\n\n가운데가 비었다. 짐승이 고개를 든다. 처음부터 당신을 보고 있었다.', lose: '두 번째 천막에서 말이 막힌다. 그들이 서로 눈을 맞춘다. 여섯 가문이 오랜만에 같은 생각을 한다. 당신을 내보내자는 생각이다.' },
      { path: 'human', easy: true, leaves: true, text: '차만 한 잔 얻어 마시고 물러난다.', note: '아무 편도 들지 않는다', win: '차는 여섯 천막에서 모두 권한다. 한 잔만 고른다. 어느 것을 골랐는지 여섯 곳이 지켜본다. 당신은 잔을 비우고 돌아선다.' }]
  };
}
/** What a step in the tents does. */
export function judgeCamp(event, { way, success }) {
  if (!way) return { five: { sat: true } };
  if (way.leaves) return { five: { sat: true } };
  if (way.trick) return success ? { five: { trick: true } } : { five: { sat: true, caught: true } };
  return { five: { helped: way.clan, ok: success }, ...(success && way.clan === 'gold' ? { gold: CLAN.PAY } : {}) };
}
/** What is done in the seat of a house. */
export function judgeClan(state, act, success, spot) {
  const isFree = clanChoices(state, spot).some(c => c.act.how === act.how && c.act.id === act.id);
  if (!isFree) return { tell: '지금 여기서 할 수 있는 일이 아니다. 문 앞의 사람이 공손하게 고개를 젓는다.', fx: {} };
  if (act.how === 'camp') return { tell: '천막 사이로 걸어 들어간다. 여섯 가지 냄새가 난다. 쇠, 단것, 먹, 흙, 새 돈.', fx: { camp: true } };
  const c = CLANS[act.id];
  if (act.how === 'peek') return success ? { tell: c.peek.win, fx: { five: { secret: act.id } } } : { tell: c.peek.lose, fx: { five: { rest: act.id } } };
  if (act.how === 'tells') return { tell: c.tells, fx: { five: { tells: act.id }, stability: 2, deed: { text: `${c.name}의 비밀을 세상에 알렸다`, good: 2 } } };
  if (act.how === 'gift') return { tell: c.gift.text, fx: { five: { gift: act.id }, ...(c.gift.gold ? { gold: c.gift.gold } : {}) } };
  return { tell: act.how === 'meet' ? c.meet : c.keeps, fx: { five: { [act.how]: act.id } } };
}
/** Carries it out. Changes `state`; returns { deltas, news: [lines] }. */
export function clanAfter(state, five, day) {
  const { open } = state.story;
  const all = open.clans;
  const deltas = [];
  const news = [];
  const h = all?.hunt;
  if (!all) return { deltas, news };
  if (h && (five.helped || five.trick || five.caught || five.sat)) h.last = day;
  if (five.helped && h) {
    const id = five.helped;
    if (five.ok) {
      const before = Object.keys(h.you);
      h.in[id] = Math.min(CLAN.GOAL, h.in[id] + CLAN.HELP);
      h.you[id] = day;
      deltas.push(...rep(state, id, REP.helps), { label: `${CLANS[id].name}의 뜻 ${Math.round(h.in[id])}%`, kind: 'div' });
      for (const other of Object.keys(h.in)) if (other !== id) deltas.push(...rep(state, other, before.includes(other) ? REP.two : REP.other));
      if (h.in[id] >= CLAN.GOAL) news.push(winHunt(open, day, id));
    } else h.in[id] = Math.max(0, h.in[id] - CLAN.SLIP);
  }
  if ((five.trick || five.caught) && h) for (const id of Object.keys(h.in)) { if (five.trick) h.in[id] = Math.round(h.in[id] / 2); deltas.push(...rep(state, id, five.trick ? REP.trick : -4)); }
  if (five.meet) { all.met[five.meet] = day; deltas.push(...rep(state, five.meet, 5)); }
  if (five.rest) { all.rest[five.rest] = day; deltas.push(...rep(state, five.rest, -2)); }
  if (five.secret) { all.secret[five.secret] = day; deltas.push({ label: `${CLANS[five.secret].name}의 비밀을 알았다`, kind: 'pos' }); }
  if (five.keeps) { all.done[five.keeps] = 'keeps'; deltas.push(...rep(state, five.keeps, REP.keeps)); }
  if (five.tells) {
    all.done[five.tells] = 'tells';
    all.gift[five.tells] = -1; // No gift from those who were laid bare
    sway(open, five.tells, -25);
    deltas.push(...rep(state, five.tells, REP.tells));
    for (const id of CLAN_IDS) if (id !== five.tells) deltas.push(...rep(state, id, REP.cheer));
    news.push({ c: CLANS[five.tells].city, t: CLANS[five.tells].news, b: true, a: 'clans' });
  }
  if (five.gift) {
    all.gift[five.gift] = day;
    const { stat } = CLANS[five.gift].gift;
    if (stat) { state.stats[stat[0]] = Math.min(20, state.stats[stat[0]] + stat[1]); deltas.push({ label: `${{ INF: '영향력', AGI: '기동', ARC: '이능', VIT: '내구' }[stat[0]]} +${stat[1]}`, kind: 'pos' }); }
  }
  return { deltas, news };
}

/** For the notebook, the news and the engine page: { list, hunt, kept, past } or null. */
export function clanStatus(state) {
  const { open } = state.story;
  const all = open?.clans;
  if (!all) return null;
  const h = all.hunt;
  const beast = h && beastOf(open, h);
  return {
    list: CLAN_IDS.map(id => ({ id, name: CLANS[id].name, head: CLANS[id].head, aim: CLANS[id].aim, city: getCity(CLANS[id].city).name, c: CLANS[id].city, seat: seatId(id), rep: repOf(state, id), power: open.powers?.f[id]?.power ?? 50, met: Boolean(all.met[id]), secret: Boolean(all.secret[id]), done: all.done[id] || null, gift: all.gift[id] > 0, wins: all.past.filter(p => p.by === id).length })),
    hunt: h ? { ...h, city: getCity(h.c).name, lord: Boolean(beast?.lord), size: beast ? beastStatus(open).named.find(b => b.id === h.b)?.size || 1 : 1, left: Math.max(0, CLAN.DAYS - (dayOf(open) - h.day)), sides: Object.entries(h.in).map(([id, n]) => ({ id, name: CLANS[id].name, aim: CLANS[id].aim, part: Math.round(n), helped: Boolean(h.you[id]) })).sort((a, b) => b.part - a.part) } : null,
    kept: all.kept.map(k => ({ by: CLANS[k.by].name, name: k.beast.name, day: k.day })), past: all.past.map(p => ({ ...p, city: getCity(p.c).name, by: p.by ? CLANS[p.by].name : '' }))
  };
}
export const clanWords = () => Object.values(CLAN_WORDS).flatMap(x => (typeof x === 'string' ? x : Array.isArray(x) ? x : Object.values(x).flat())).length + CLAN_IDS.length * 15;
