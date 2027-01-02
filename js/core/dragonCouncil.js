// 오룡회: the five houses meet in secret and vote. Three votes for common matters, four for grave ones, all of them to expel a house or to take the player's book.
// It goes on whether the player knows of it or not; until then only its effects are seen. One who knows may turn each vote once a sitting.
// Rules only, no AI. `open.clans.council` = { n, last, known, sit: null | { a, by, t, o, w, b, c, day, votes: { id: { yes, firm } }, tried: { id: 1 }, for: { id: ±1 }, said }, past: [], used: {} };
// `open.clans.out` = { id: day } a house without a chair; `open.clans.due` = the house the next beast was promised to.
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { AGENDAS, COUNCIL_WORDS, FORCE, LEAVE_ONE, TURNS, VOICES } from './councilStory.js?v=1.0.1';
import { CLANS, CLAN_IDS } from './clanStory.js?v=1.0.1';
import { beastStatus, takeBeast } from './livingBeasts.js?v=1.3.0';
import { makePeace, sway, warm } from './livingFactions.js?v=1.16.0';
import { moneyText } from './money.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const COUNCIL = {
  FROM: 4, REST: 6, DAYS: 4, NEAR: 0.7, MOVES: 0.4, AGAIN: 3, // Days after the houses came out, between two sittings and of one; how often one is near the player; how often a vote moves by itself; sittings before a matter comes back
  LUCK: 34, FIRM: 45, FIRM_DC: 2, HEAR_DC: 13, FORCE_DC: 16, KNOWN: 2, OUT: 28, SEEN: 12
};
const REP = { talk: 6, buy: 2, know: -18, broken: -35, force: -14, fails: -3, won: 8, lost: -6, named: -10, spared: 10 };
/** What a house thinks of a matter before it asks whom it is about: they are who they are. */
export const BENT = {
  beast: { namgung: 0, tang: -5, zhuge: 10, hwangbo: -15, gold: 5, mo: -10 }, gate: { namgung: 0, tang: 10, zhuge: 5, hwangbo: -10, gold: 20, mo: 0 }, truce: { namgung: 25, tang: 0, zhuge: 20, hwangbo: -20, gold: 5, mo: 10 },
  art: { namgung: 35, tang: -30, zhuge: 5, hwangbo: 15, gold: -20, mo: -5 }, free: { namgung: 40, tang: -10, zhuge: 5, hwangbo: 30, gold: -10, mo: -15 }, shut: { namgung: -15, tang: 5, zhuge: 35, hwangbo: -30, gold: 15, mo: 25 },
  strike: { namgung: -25, tang: 25, zhuge: 5, hwangbo: -20, gold: 25, mo: -20 }, pact: { namgung: 20, tang: -15, zhuge: 25, hwangbo: -10, gold: 20, mo: 0 }, expel: { namgung: 0, tang: 5, zhuge: 0, hwangbo: -10, gold: 5, mo: 15 }, book: { namgung: 5, tang: 30, zhuge: 20, hwangbo: -15, gold: 30, mo: 20 }
};
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 37);
const chance = (open, name) => seeded(open.seed, codeOf(`council-${name}`));
const pick = (list, n) => list[Math.floor(n * list.length)];
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const tieOf = (open, a, b) => open.powers?.ties[[a, b].sort().join('|')] ?? 0;
const councilOf = open => (open.clans.council ||= { n: 0, last: open.clans.since, known: 0, sit: null, past: [], used: {} });
export const sitOf = open => open?.clans?.council?.sit || null;
export const knowsCouncil = open => Boolean(open?.clans?.council?.known);
const seated = open => CLAN_IDS.filter(id => !open.clans.out?.[id]);
const votersOf = (open, s) => seated(open).filter(id => !(s.a === 'expel' && id === s.t));
/** With an empty chair everybody means those who are left. */
export const needOf = (open, s) => Math.min(AGENDAS[s.a].need, votersOf(open, s).length);
export const yesOf = s => Object.values(s.votes).filter(v => v.yes).length;
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;
function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f || !by) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${CLANS[id].name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}
const wordsOf = (state, s, nameOf) => ({ t: s.t ? nameOf(s.t) : '', o: s.o ? nameOf(s.o) : '', b: s.b?.name || '', w: s.w ? getCity(s.w).name : '', c: getCity(s.c).name, p: CLANS[s.by].name, n: state.playerName });

/** What can be put to the vote today: { id: { t, o, w, b } }. */
function mattersNow(open, day, { lost = [], powers = [], here }) {
  const sits = seated(open);
  const by = (list, f) => [...list].sort((a, b) => f(a) - f(b))[0];
  const luck = what => chance(open, `${what}-${day}`);
  const power = id => open.powers?.f[id]?.power ?? 50;
  const pairs = sits.flatMap((a, i) => sits.slice(i + 1).map(b => [a, b]));
  const [t, o] = by(pairs, ([a, b]) => tieOf(open, a, b));
  const hated = by(powers, id => sits.reduce((sum, c) => sum + tieOf(open, id, c), 0));
  const lord = beastStatus(open).lords[0];
  const shamed = sits.find(id => open.clans.done[id] === 'tells') || (luck('weak') < 0.25 ? by(sits, power) : null);
  return {
    beast: open.clans.due ? null : { t: pick(sits, luck('beast')) }, gate: { t: pick(sits, luck('gate')) }, art: { t: pick(sits, luck('art')) }, pact: {},
    truce: tieOf(open, t, o) <= -30 ? { t, o } : null,
    free: lost.length ? { w: [...lost].sort((a, b) => distanceKm(getCity(here), getCity(a)) - distanceKm(getCity(here), getCity(b)))[Math.floor(luck('free') * Math.min(6, lost.length))] } : null,
    shut: lord ? { b: { id: lord.id, name: lord.name }, w: lord.c } : null,
    strike: hated ? { t: hated } : null,
    expel: shamed && sits.length === 5 ? { t: shamed } : null,
    book: open.clans.council.known && Object.keys(open.clans.met).length ? {} : null
  };
}
function leanOf(state, s, id, day) {
  const { open } = state.story;
  let n = BENT[s.a][id] + (chance(open, `lean-${id}-${day}`) * 2 - 1) * COUNCIL.LUCK;
  if (id === s.by) n = 60 + n / 4;
  else {
    if (id !== s.t) n += tieOf(open, id, s.by) * 0.25;
    if (s.a === 'art') n -= id === s.t ? 60 : 0;
    else if (s.a === 'truce') n += [s.t, s.o].includes(id) ? -25 : 0;
    else if (s.t === id) n += 60;
    else if (s.t) n += tieOf(open, id, s.t) * (['strike', 'expel'].includes(s.a) ? -0.5 : 0.4);
    if (s.a === 'expel') n += open.clans.done[s.t] === 'tells' ? 25 : -20;
  }
  if (s.a === 'book') n -= repOf(state, id) * 0.8;
  return { yes: n > 0, firm: Math.min(99, Math.round(Math.abs(n))) };
}

/** One day of it. `tools`: { here, nameOf(id), lost: [cities that may be taken back], powers: [ids that may be struck], busy(city), free(city) }. Changes `state`; returns { news, texts }: `news` as in fiveClans.js, `texts` for somebody who is there. */
export function councilDay(state, day, tools) {
  const { open } = state.story;
  const all = councilOf(open);
  const news = [];
  const luck = what => chance(open, `${what}-${day}`);
  for (const [id, d] of Object.entries(open.clans.out || {})) if (day - d >= COUNCIL.OUT) { delete open.clans.out[id]; if (all.known) news.push({ c: null, t: fill('나머지 가문이 {t}의 자리에 새 의자를 놓았다. 아무도 환영한다고 말하지 않았다. 차는 따라 주었다.', { t: CLANS[id].name }) }); }
  const s = all.sit;
  if (s) {
    if (day - s.day >= COUNCIL.DAYS) return { news: [...news, ...endSitting(state, day, tools)] };
    const free = Object.keys(s.votes).filter(id => id !== s.by && !s.tried[id]);
    if (free.length && luck('moves') < COUNCIL.MOVES) {
      const id = pick(free, luck('mover'));
      s.votes[id] = { yes: !s.votes[id].yes, firm: 20 };
      if (all.known) news.push({ c: s.c, t: fill(pick(COUNCIL_WORDS.moves, luck('say')), { t: CLANS[id].name }) });
    } else if (all.known && luck('still') < 0.4) news.push({ c: s.c, t: pick(COUNCIL_WORDS.still, luck('say')) });
    return { news };
  }
  if (day - all.last < (all.n ? COUNCIL.REST : COUNCIL.FROM)) return { news };
  const matters = Object.entries(mattersNow(open, day, tools)).filter(([id, m]) => m && !(all.n - (all.used[id] ?? -9) < COUNCIL.AGAIN));
  if (!matters.length) return { news };
  const [a, about] = pick(matters, luck('matter'));
  const cities = CITIES.filter(c => !tools.busy(c.id));
  const near = [...cities].sort((x, y) => distanceKm(getCity(tools.here), x) - distanceKm(getCity(tools.here), y)).slice(0, 4);
  const c = (luck('near') < COUNCIL.NEAR ? pick(near, luck('city')) : pick(cities, luck('city'))).id;
  const s2 = { a, ...about, c, day, votes: {}, tried: {}, for: {} };
  const voters = votersOf(open, s2);
  const first = a === 'art' || a === 'truce' || a === 'strike' || a === 'expel' ? voters.filter(id => id !== s2.t && id !== s2.o) : s2.t ? [s2.t] : voters;
  s2.by = [...first].sort((x, y) => (BENT[a][y] + chance(open, `by-${y}-${day}`) * 30) - (BENT[a][x] + chance(open, `by-${x}-${day}`) * 30))[0];
  for (const id of voters) s2.votes[id] = leanOf(state, s2, id, day);
  all.n += 1;
  all.used[a] = all.n;
  all.sit = s2;
  const w = wordsOf(state, s2, tools.nameOf);
  news.push(all.known ? { c, t: fill(COUNCIL_WORDS.opens[0], { ...w, a: `‘${fill(AGENDAS[a].ask, w)}’` }), b: a === 'book' } : { c, t: fill(pick(COUNCIL_WORDS.hint, luck('say')), w) });
  return { news };
}

/** The stones are counted, and what they say is done. */
export function endSitting(state, day, tools) {
  const { open } = state.story;
  const all = open.clans.council;
  const s = all.sit;
  const { a, t, o, by } = s;
  const passed = yesOf(s) >= needOf(open, s);
  const w = wordsOf(state, s, tools.nameOf);
  const voters = Object.keys(s.votes);
  let isDone = true;
  if (passed) {
    if (a === 'beast') { open.clans.due = t; const h = open.clans.hunt; if (h && h.in[t] !== undefined) { h.in[t] = Math.min(95, h.in[t] + 40); open.clans.due = null; } }
    if (a === 'gate') sway(open, t, 12);
    if (a === 'truce') { const war = open.powers.wars.find(x => [x.a, x.b].includes(t) && [x.a, x.b].includes(o)); if (war) makePeace(open, war, day); warm(open, t, o, 45); }
    if (a === 'art') state.story.stability = Math.min(100, state.story.stability + 2);
    if (a === 'free') { isDone = tools.lost.includes(s.w); if (isDone) { tools.free(s.w); state.story.stability = Math.min(100, state.story.stability + 2); for (const id of voters) sway(open, id, -3); } }
    if (a === 'shut') { isDone = Boolean(open.wilds?.list.some(b => b.id === s.b.id && b.c === s.w)); if (isDone) { takeBeast(open, s.b.id, day, '도시와 함께 닫힘'); state.story.stability = Math.max(0, state.story.stability - 4); } }
    if (a === 'strike') { sway(open, t, -18); for (const id of voters) warm(open, id, t, -15); }
    if (a === 'pact') { sway(open, 'agency', 8); for (const id of voters) { sway(open, id, 2); warm(open, id, 'agency', 12); } }
    if (a === 'expel') { open.clans.out = { ...open.clans.out, [t]: day }; sway(open, t, -18); for (const id of voters) warm(open, id, t, -30); }
    if (a === 'book') for (const id of voters) { const f = state.factions.find(x => x.id === id); if (f) f.rep = Math.min(f.rep, -35); }
  } else {
    if (a === 'art') { sway(open, t, 8); state.story.stability = Math.max(0, state.story.stability - 2); }
    if (a === 'truce') warm(open, t, o, -10);
    if (a === 'expel') for (const id of voters) if (s.votes[id].yes) warm(open, id, t, -20);
  }
  // Who spoke for whom is not forgotten
  const worked = Object.values(s.for).reduce((x, y) => x + y, 0);
  if (worked && a !== 'book') {
    rep(state, by, (worked > 0) === passed ? (worked > 0 ? REP.won : REP.lost) : 0);
    if (['strike', 'expel'].includes(a)) rep(state, t, worked > 0 && passed ? REP.named : worked < 0 && !passed ? REP.spared : 0);
  }
  all.past = [{ d: day, a, c: s.c, by, t: w.t, w: w.w, yes: yesOf(s), of: voters.length, passed, mine: worked !== 0 }, ...all.past].slice(0, COUNCIL.SEEN);
  Object.assign(all, { sit: null, last: day });
  if (!isDone) return [];
  if (all.known) return [{ c: s.c, t: fill(AGENDAS[a][passed ? 'pass' : 'fail'], w), b: passed, a: passed ? 'council' : null }];
  return passed && AGENDAS[a].hush ? [{ c: s.w || null, t: fill(AGENDAS[a].hush, w), b: ['free', 'shut', 'expel'].includes(a) }] : [];
}

// ----- At the table -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
/** The way in, for whoever is in that city. */
export function councilChoices(state, spot) {
  const { open } = state.story;
  const s = sitOf(open);
  if (!s || s.c !== spot.city || open.event || open.finale || open.piece !== null) return [];
  if (!knowsCouncil(open)) return s.heard === dayOf(open) ? [] : [{ ...plain, act: { type: 'five', how: 'hear' }, roll: true, path: 'watcher', stat: 'SNS', dc: COUNCIL.HEAR_DC, text: '‘쉽니다’라고 적힌 찻집의 뒷마당으로 숨어든다.', note: '창문을 모두 종이로 가렸다' }];
  if (Object.keys(s.votes).every(id => s.tried[id])) return [];
  return [{ ...plain, act: { type: 'five', how: 'table' }, text: '‘쉽니다’라고 적힌 찻집의 뒷문을 두드린다.', note: `오룡회 · ${AGENDAS[s.a].name} · 찬성 ${yesOf(s)} / 필요 ${needOf(open, s)}` }];
}
export function tableEvent(state, nameOf) {
  const { open } = state.story;
  const s = sitOf(open);
  const w = wordsOf(state, s, nameOf);
  const ids = Object.keys(s.votes);
  const n = needOf(open, s);
  return {
    type: 'council', title: `오룡회 · ${AGENDAS[s.a].name}`, foe: null,
    text: `${fill(COUNCIL_WORDS.table, { k: seated(open).length === 6 ? '여섯' : seated(open).length === 5 ? '다섯' : '네' })}\n\n${w.p}가 꺼낸 말이다. ‘${fill(AGENDAS[s.a].ask, w)}’\n\n${ids.map(id => `${CLANS[id].head}. ${pick(VOICES[id][s.votes[id].yes ? 'yes' : 'no'], chance(open, `voice-${id}-${s.day}-${s.votes[id].yes}`))}`).join('\n\n')}\n\n지금 흰 돌 ${yesOf(s)}, 검은 돌 ${ids.length - yesOf(s)}. ${n === ids.length ? '모두가 흰 돌을 놓아야 정해진다.' : `흰 돌이 ${n}개면 정해진다.`}`,
    ways: [...ids.filter(id => !s.tried[id]).map(id => ({ path: null, easy: true, whom: id, text: `${fill('{h}에게 다가간다.', { h: CLANS[id].head })}`, note: `${CLANS[id].name} · 지금 ${s.votes[id].yes ? '찬성' : '반대'}${s.votes[id].firm >= COUNCIL.FIRM ? ' · 굳었다' : ''}${id === s.by ? ' · 안건을 꺼낸 집' : ''}`, win: `당신이 다가가자 ${fill('{h:이}', { h: CLANS[id].head })} 돌에서 눈을 뗀다. 나머지 네 사람의 말소리가 멀어진다.` })),
      { path: null, easy: true, leaves: true, text: '차를 마저 마시고 일어난다.', note: '돌은 그대로 둔다', win: '여섯째 잔은 끝까지 식지 않았다. 문을 나서며 돌아보니 찻집에는 간판이 없다.' }]
  };
}
/** One head and one stone. */
export function turnEvent(state, id) {
  const { open } = state.story;
  const s = sitOf(open);
  const c = CLANS[id];
  const v = s.votes[id];
  const to = v.yes ? '반대로' : '찬성으로';
  const hard = v.firm >= COUNCIL.FIRM || id === s.by ? COUNCIL.FIRM_DC : 0;
  const { talk, buy, know } = TURNS[id];
  const kept = open.clans.done[id] === 'keeps';
  const way = (how, x, note, more = {}) => ({ whom: id, how, path: x.path || 'human', text: x.text, win: x.win, lose: x.lose || '', note, ...more });
  return {
    type: 'councilTurn', whom: id, title: `${c.head}의 돌`, foe: null, text: `${c.name}의 돌은 지금 ${v.yes ? '희다' : '검다'}.${hard ? ' 손가락이 돌을 누르고 있다.' : ' 손가락이 돌 위에서 떠 있다.'}\n\n한 사람에게 말을 걸 수 있는 것은 한 번뿐이다.`,
    ways: [
      way('talk', talk, `설득 · ${to}`, { stat: talk.stat, dc: talk.dc + hard }),
      ...(buy && state.gold >= buy.cost * (hard ? 1.5 : 1) ? [way('buy', buy, `${moneyText(buy.cost * (hard ? 1.5 : 1))} · ${to}`, { easy: true, cost: buy.cost * (hard ? 1.5 : 1) })] : []),
      ...(open.clans.secret[id] && open.clans.done[id] !== 'tells' ? [way('know', know, `비밀로 누른다 · ${to}${kept ? ' · 지켜 준다던 약속이 깨진다' : ' · 미움을 산다'}`, { easy: true, path: 'demon' })] : []),
      way('force', { ...FORCE, win: fill(FORCE.win, { h: c.head }), lose: fill(FORCE.lose, { h: c.head }), path: 'demon' }, `위협 · ${to} · 미움을 산다`, { stat: 'PWR', dc: COUNCIL.FORCE_DC + hard }),
      { path: null, easy: true, back: true, text: fill(LEAVE_ONE, { h: c.head }), note: '식탁으로 돌아간다', win: '당신은 고개만 숙이고 물러난다. 다섯 찻잔에서 김이 똑바로 오른다.' }
    ]
  };
}
/** Carries out what was said at the table. Changes `state`; returns { deltas, tell }. */
export function councilAfter(state, act, day) {
  const { open } = state.story;
  const all = councilOf(open);
  const s = all.sit;
  const deltas = [];
  if (act.known) { all.known ||= day; deltas.push({ label: '오룡회를 알았다', kind: 'pos' }); }
  if (act.heard && s) s.heard = day;
  if (act.whom && s && s.votes[act.whom]) {
    const { whom, how, ok } = act;
    s.tried[whom] = 1;
    if (ok) {
      const yes = !s.votes[whom].yes;
      s.votes[whom] = { yes, firm: 60 };
      s.for[whom] = yes ? 1 : -1;
      deltas.push({ label: `${CLANS[whom].name}, ${yes ? '찬성으로' : '반대로'}`, kind: 'div' }, { label: `찬성 ${yesOf(s)} / 필요 ${needOf(open, s)}`, kind: 'div' });
      deltas.push(...rep(state, whom, how === 'know' && open.clans.done[whom] === 'keeps' ? REP.broken : REP[how]));
      if (how === 'know' && open.clans.done[whom] === 'keeps') open.clans.gift[whom] ||= -1; // Trust that was sold brings no gift
    } else deltas.push(...rep(state, whom, how === 'force' ? REP.force : REP.fails));
  }
  return { deltas };
}
/** Whether a head has just come to trust the player with it: after the second one met, or the first secret kept. */
export const isTold = open => Boolean(open.clans) && !knowsCouncil(open) && (Object.keys(open.clans.met).length >= COUNCIL.KNOWN || Object.values(open.clans.done).includes('keeps'));

/** For the news, the notebook and the engine page, or null. */
export function councilStatus(state, nameOf) {
  const { open } = state.story;
  const all = open?.clans?.council;
  if (!all) return null;
  const s = all.sit;
  const w = s && wordsOf(state, s, nameOf);
  return {
    n: all.n, known: Boolean(all.known), out: Object.keys(open.clans.out || {}).map(id => CLANS[id].name),
    sit: s ? { name: AGENDAS[s.a].name, ask: fill(AGENDAS[s.a].ask, w), by: w.p, city: w.c, c: s.c, need: needOf(open, s), yes: yesOf(s), left: Math.max(0, COUNCIL.DAYS - (dayOf(open) - s.day)), votes: Object.entries(s.votes).map(([id, v]) => ({ id, name: CLANS[id].name, yes: v.yes, isFirm: v.firm >= COUNCIL.FIRM, turned: Boolean(s.for[id]) })) } : null,
    past: all.past.map(p => ({ ...p, name: AGENDAS[p.a].name, by: CLANS[p.by].name, city: getCity(p.c).name }))
  };
}
