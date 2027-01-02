// The player's own sect goes to a fight: between two hidden sects, or in a war of the powers.
// The player says where and for whom. The rules decide what their coming changes, and every chance is told beforehand.
// Pure rules. Those who are away have the order 'march' in `sects[id].rule.order`: { kind, day, fight, ref, a, b, how, side, foe, won, lost }.
import { SECTS, SECT_IDS, sectOf } from './hiddenSects.js?v=1.9.0';
import { battleOdds, isGone, makePeace, powersOf, sway, warm, warsOf } from './livingFactions.js?v=1.16.0';
import { LEAGUE_ENDS } from './leagueStory.js?v=1.0.0';
import { LEAGUE, boostOf, leagueBack, matesOf } from './sectLeague.js?v=1.13.0';
import { MUSTER_ENDS, MUSTER_WORDS } from './musterStory.js?v=1.1.0';
import { fill } from './particles.js?v=1.0.0';
import { RULERS } from './ruleStory.js?v=1.0.0';
import { ruleOf, ruledSects } from './sectRule.js?v=1.16.0';

/** `HELP`: the part of a sect's power that counts for the side it stands on. `EASIER`: how much lower the target is for a player who stands there too. */
export const MUSTER = {
  HELP: 0.5, EASIER: 3, GUARD_EASIER: 4, WAR_DAYS: 3, REST: 2, MUTE: 3, FIGHTS: 2,
  LOYAL: { likes: 6, plain: 2, hates: -12, lost: -6, truce: 3, back: -8, peace: 0 },
  POWER: { won: 4, lost: -6, guard: -2, back: -5, peace: -5 }, REP: { side: 12, foe: -15, guard: 6, back: 5 }, TIES: { side: 12, foe: -20 },
  STABILITY: { guard: 3, back: 1, peace: 2 }, ACCEPT: 1.4, BOND: -2
};
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const powerOf = (open, id) => open.powers?.f[id]?.power ?? 45;
/** A sect whose name the player has not learned stays without one. */
const nameOf = (state, id) => (SECTS[id] ? (sectOf(state.story.open, id).known ? SECTS[id].name : '이름 모를 무리') : null) || state.factions.find(f => f.id === id)?.name || '이름 모를 무리';
const keyOf = (a, b) => [a, b].sort().join('|');

/** Every sect of the player that is away at a fight: [{ id, order }]. */
export const marching = open => (open?.sects ? ruledSects(open) : []).map(id => ({ id, order: ruleOf(open, id).order })).filter(x => x.order?.kind === 'march');
const at = (open, fight, ref) => marching(open).filter(m => m.order.fight === fight && m.order.ref === ref);
/** The power they add to `side` there. */
export const helpFor = (open, fight, ref, side) => at(open, fight, ref).filter(m => m.order.how === 'side' && m.order.side === side).reduce((sum, m) => sum + powerOf(open, m.id) * MUSTER.HELP * (m.order.boost || 1), 0);
export const guardsAt = (open, fight, ref) => at(open, fight, ref).filter(m => m.order.how === 'guard').map(m => m.id);
export const warKey = war => keyOf(war.a, war.b);

/** How likely `side` is to win a clash that nobody else comes to. */
export function clashOdds(open, ref, side, more = 0) {
  const [a, b] = ref.split('|');
  const force = x => powerOf(open, x) + helpFor(open, 'clash', ref, x) + (x === side ? more : 0);
  return force(side) / (force(a) + force(b));
}

/** The fights there are now, those of the sect itself first: [{ fight, ref, a, b, isOwn }]. */
export function fightsFor(open, id) {
  const now = open.sects?.clash?.now;
  const own = x => x.a === id || x.b === id;
  const all = [
    ...(now ? [{ fight: 'clash', ref: now.id, a: now.id.split('|')[0], b: now.id.split('|')[1] }] : []),
    ...(open.powers?.wars || []).map(w => ({ fight: 'war', ref: warKey(w), a: w.a, b: w.b }))
  ].map(x => ({ ...x, isOwn: own(x) }));
  return all.sort((x, y) => Number(y.isOwn) - Number(x.isOwn)).slice(0, MUSTER.FIGHTS);
}
const isFree = (open, id) => { const r = ruleOf(open, id); return Boolean(r && !r.order); };
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
export const canMuster = (open, id) => isFree(open, id) && fightsFor(open, id).length > 0;

/** On the buttons of a scene: only for a clash, or a war of one's own. Others are reached through the messenger. */
export function musterChoices(state, spot) {
  const { open } = state.story;
  if (isBusy(open) || !(spot.safe || SECT_IDS.includes(spot.faction))) return [];
  const day = dayOf(open);
  const urgent = id => fightsFor(open, id).find(f => f.isOwn || f.fight === 'clash');
  const id = ruledSects(open).filter(x => isFree(open, x) && urgent(x) && day >= (ruleOf(open, x).mute || 0)).sort((x, y) => Number(urgent(y).isOwn) - Number(urgent(x).isOwn) || powerOf(open, y) - powerOf(open, x))[0];
  if (!id) return [];
  return [{ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'muster', id }, text: `${SECTS[id].name}의 사람들을 모아 싸움 이야기를 한다.`, note: urgent(id).isOwn ? '내 세력이 싸움에 휘말렸다' : '두 무리가 곧 부딪친다' }];
}

const percent = n => `${Math.round(n * 100)}%`;
/** Everything the sect could be told about the fights there are. */
export function musterEvent(state, id) {
  const { open } = state.story;
  const { deputy, likes, hates } = RULERS[id];
  const n = SECTS[id].name;
  const mine = powerOf(open, id) * MUSTER.HELP;
  const mates = matesOf(open, id);
  const together = [id, ...mates].reduce((sum, x) => sum + powerOf(open, x), 0) * MUSTER.HELP * boostOf(open);
  const ways = [];
  const tried = ruleOf(open, id).tried || [];
  const taste = kind => (!tried.includes(kind) ? '' : likes === kind ? ' · 반긴다' : hates === kind ? ' · 싫어한다' : '');
  const add = (key, path, note, march, words = {}) => {
    const w = { n, d: deputy.name, s: '', f: '', ...words };
    ways.push({ text: fill(MUSTER_WORDS[key][0], w), win: fill(MUSTER_WORDS[key][1], w), how: key, path, easy: true, note, march });
  };
  fightsFor(open, id).forEach((x, i) => {
    const base = { fight: x.fight, ref: x.ref, a: x.a, b: x.b };
    const label = x.fight === 'war' ? '전쟁' : '충돌';
    const odds = (side, more) => (x.fight === 'clash' ? clashOdds(open, x.ref, side, more) : battleOdds(open, { a: x.a, b: x.b }, side, helpFor(open, 'war', x.ref, side) + more, helpFor(open, 'war', x.ref, side === x.a ? x.b : x.a)));
    const sides = x.isOwn ? [id] : [x.a, x.b].filter(s => !ruleOf(open, s) || !ruleOf(open, s === x.a ? x.b : x.a));
    for (const side of sides) {
      const foe = side === x.a ? x.b : x.a;
      const words = { s: nameOf(state, side), f: nameOf(state, foe) };
      const chance = more => `${label} · ${nameOf(state, side)} 쪽이 이길 힘 ${percent(odds(side, 0))} → ${percent(odds(side, more))}`;
      if (mates.length) add('all', 'demon', `${chance(together)} · ${[id, ...mates].map(m => SECTS[m].name).join(', ')}`, { ...base, how: 'side', side, foe, ids: [id, ...mates], boost: boostOf(open) }, words);
      if (mates.length && i) continue; // The second fight only by all of them, or the list grows too long
      add(x.isOwn ? 'own' : 'side', 'demon', `${chance(mine)}${taste('strike')}`, { ...base, how: 'side', side, foe }, words);
    }
    if (x.isOwn && x.fight === 'clash') add('back', 'watcher', `충돌이 없던 일이 된다. 우리 힘 ${MUSTER.POWER.back}, 충성 ${MUSTER.LOYAL.back}`, { ...base, how: 'back', foe: x.a === id ? x.b : x.a }, { f: nameOf(state, x.a === id ? x.b : x.a) });
    if (x.isOwn && x.fight === 'war') {
      const foe = x.a === id ? x.b : x.a;
      if (powerOf(open, foe) <= powerOf(open, id) * MUSTER.ACCEPT) add('peace', 'human', `전쟁이 끝난다. 우리 힘 ${MUSTER.POWER.peace}, 세계 안정 +${MUSTER.STABILITY.peace}`, { ...base, how: 'peace', foe }, { f: nameOf(state, foe) });
    }
    if (!x.isOwn) add('guard', 'angel', `${label} · ${withoutSides(state, x)} · 세계 안정 +${MUSTER.STABILITY.guard}${taste('guard')}`, { ...base, how: 'guard' });
  });
  add('stay', 'watcher', `${MUSTER.MUTE}일 동안 다시 묻지 않는다`, null);
  return { type: 'sectMuster', sect: id, title: '싸움터로 가는 돌', text: fill(MUSTER_WORDS.ask, { n, d: deputy.name }), habit: 'hold', foe: null, ways };
}
const withoutSides = (state, { a, b }) => [a, b].map(x => nameOf(state, x)).join(', ');

export function judgeMuster(event, { way, success }) {
  const id = event.sect;
  if (!success || !way?.march) return { rule: { id, how: 'wait' }, muster: { id, how: 'stay' } };
  const { march } = way;
  return { muster: { id, ...march }, ...(march.how === 'side' ? { way: ['conqueror', 2] } : { way: ['savior', 2] }), ...(march.how === 'side' || march.how === 'guard' ? {} : { stability: MUSTER.STABILITY[march.how] }) };
}

/** What a day of the powers did to those who went to a war. `events` are those of powersDay. Changes `open`. */
export function musterDay(open, events) {
  if (!marching(open).some(m => m.order.fight === 'war')) return;
  open.sects = structuredClone(open.sects);
  for (const { id, order } of marching(open)) for (const e of events) {
    if (order.fight !== 'war' || !e.a || !e.b || keyOf(e.a, e.b) !== order.ref || !['battle', 'fall', 'peace'].includes(e.kind)) continue;
    if (e.kind === 'fall') { order.end = e.a; continue; }
    if (order.how !== 'side') continue;
    order[e.a === order.side ? 'won' : 'lost'] += 1;
    if (order.side !== id) sway(open, id, order.all ? (e.a === order.side ? 0 : -1) : e.a === order.side ? -1 : -3); // Many carry it lighter
  }
}

/** Sends them, and brings them home. Runs after the clashes. Changes `after`; returns { deltas, text }. */
export function settleMuster(after, { verdict, powerIds }) {
  const deltas = [];
  const texts = [];
  const open = after.story?.open;
  if (verdict?.kind !== 'open' || !open?.sects) return { deltas, text: '' };
  const did = verdict.fx.muster;
  if (!did && !marching(open).length) return { deltas, text: '' };
  open.sects = structuredClone(open.sects);
  powersOf(open, powerIds(open));
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  const loyalty = (id, by) => { const r = ruleOf(open, id); const was = r.loyal; r.loyal = clamp(was + by); if (r.loyal !== was) badge(`${SECTS[id].name} 충성 ${r.loyal > was ? '+' : ''}${r.loyal - was} (${r.loyal})`, by > 0 ? 'pos' : 'neg'); };
  const fame = (x, by) => { const f = after.factions.find(y => y.id === x); if (f && !ruleOf(open, x)) { f.rep = clamp(f.rep + by, -100, 100); badge(`${f.name} ${by > 0 ? '+' : ''}${by}`, by > 0 ? 'pos' : 'neg'); } };
  const steady = by => { const was = after.story.stability; after.story.stability = clamp(was + by); if (after.story.stability !== was) badge(`세계 안정 +${after.story.stability - was}`, 'pos'); };
  const taste = (id, kind) => { const { likes, hates } = RULERS[id]; return MUSTER.LOYAL[kind === likes ? 'likes' : kind === hates ? 'hates' : 'plain']; };
  const troop = did?.ids?.filter(x => isFree(open, x)) || [];

  if (did && isFree(open, did.id)) {
    const { id, how } = did;
    const r = ruleOf(open, id);
    r.idle = day;
    if (how === 'stay') r.mute = day + MUSTER.MUTE;
    else if (how === 'side' || how === 'guard') {
      const goers = troop.length > 1 ? troop : [id];
      for (const x of goers) {
        Object.assign(ruleOf(open, x), { idle: day, order: { kind: 'march', day, fight: did.fight, ref: did.ref, a: did.a, b: did.b, how, ...(how === 'side' ? { side: did.side, foe: did.foe } : {}), ...(goers.length > 1 ? { boost: did.boost, all: goers } : {}), won: 0, lost: 0 } });
        if (how === 'side') { warm(open, x, did.foe, MUSTER.TIES.foe); if (did.side !== x) warm(open, x, did.side, MUSTER.TIES.side); }
      }
      badge(goers.length > 1 ? `연합이 싸움에 나섬 · ${goers.map(x => SECTS[x].name).join(', ')}` : how === 'side' ? `${SECTS[id].name}, ${did.side === id ? '싸움에 나섬' : `${nameOf(after, did.side)}의 편에 섬`}` : `${SECTS[id].name}, 사람들을 지키러 감`, 'div');
      return { deltas, text: '' };
    } else {
      r.next = day + MUSTER.REST;
      sway(open, id, MUSTER.POWER[how]);
      if (how === 'back') {
        const { clash } = open.sects;
        if (clash?.now?.id === did.ref) Object.assign(clash, { now: null, last: day, done: { ...clash.done, [did.ref]: { how: 'back', day } } });
        fame(did.foe, MUSTER.REP.back);
        loyalty(id, MUSTER.LOYAL.back);
      }
      if (how === 'peace') { const war = warsOf(open, id).find(w => warKey(w) === did.ref); if (war) makePeace(open, war, day); badge('전쟁이 끝났다', 'pos'); if (RULERS[id].likes === 'strike') loyalty(id, MUSTER.LOYAL.back); }
    }
  }

  const told = new Set();
  for (const { id, order } of marching(open)) {
    const end = endOf(open, order, day);
    if (!end) continue;
    const isFirst = !order.all || !told.has(order.ref);
    told.add(order.ref);
    const r = ruleOf(open, id);
    const names = { n: SECTS[id].name, d: RULERS[id].deputy.name, s: order.side ? nameOf(after, order.side) : '', f: order.foe ? nameOf(after, order.foe) : '' };
    r.order = null;
    r.idle = day;
    r.next = day + MUSTER.REST;
    r.tried = [...new Set([...(r.tried || []), order.how === 'guard' ? 'guard' : 'strike'])];
    if (order.all && end !== 'truce') { if (isFirst) { texts.push(fill(LEAGUE_ENDS[end], { n: order.all.map(x => SECTS[x].name).join(', '), f: names.f })); leagueBack(open, end, badge); } }
    else if (isFirst) texts.push(`── ${names.n}의 귀환 ──\n\n${fill(MUSTER_ENDS[end === 'won' && order.side === id ? 'ownWon' : end], names)}`);
    if (end === 'guard') { sway(open, id, MUSTER.POWER.guard); steady(MUSTER.STABILITY.guard); fame(order.a, MUSTER.REP.guard); fame(order.b, MUSTER.REP.guard); loyalty(id, taste(id, 'guard')); continue; }
    if (end === 'truce' || end === 'even') { loyalty(id, MUSTER.LOYAL.truce); continue; }
    badge(end === 'won' ? `${names.n}의 참전 · 승리` : `${names.n}의 참전 · 패배`, end === 'won' ? 'pos' : 'neg');
    sway(open, id, MUSTER.POWER[end]);
    if (isFirst && order.side !== id) fame(order.side, end === 'won' ? MUSTER.REP.side : Math.round(MUSTER.REP.side / 2));
    if (isFirst) fame(order.foe, MUSTER.REP.foe);
    const felt = taste(id, 'strike');
    loyalty(id, (order.all && felt < 0 ? Math.round(felt * LEAGUE.HATES) : felt) + (end === 'lost' ? MUSTER.LOYAL.lost : 0));
    if (isFirst && open.found) { const was = after.story.bond; after.story.bond = clamp(was + MUSTER.BOND); if (after.story.bond !== was) badge(`딸과의 유대 ${after.story.bond - was}`, 'neg'); }
  }
  return { deltas, text: texts.join('\n\n') };
}
/** How it ended for those who went, or null while it goes on. */
function endOf(open, order, day) {
  if (order.fight === 'clash') {
    if (open.sects.clash?.now?.id === order.ref) return null;
    const done = open.sects.clash?.done?.[order.ref];
    if (!done) return order.how === 'guard' ? 'guard' : 'truce'; // One of the two is no more
    if (order.how === 'guard') return 'guard';
    return done.won ? (done.won === order.side ? 'won' : 'lost') : 'truce';
  }
  const war = (open.powers?.wars || []).some(w => warKey(w) === order.ref);
  if (war && day - order.day < MUSTER.WAR_DAYS) return null;
  if (order.how === 'guard') return 'guard';
  if (order.end) return order.end === order.side ? 'won' : 'lost';
  if (isGone(open, order.foe)) return 'won';
  return order.won === order.lost ? 'even' : order.won > order.lost ? 'won' : 'lost';
}

/** For the notebook and the writer. */
export function marchWords(state, id) {
  const { open } = state.story;
  const order = ruleOf(open, id)?.order;
  if (order?.kind !== 'march') return '';
  const place = `${[order.a, order.b].map(x => nameOf(state, x)).join(' 대 ')} ${order.fight === 'war' ? '전쟁' : '충돌'}`;
  return `${place}에 나가 있다. ${order.how === 'guard' ? '사이에 낀 사람들을 지킨다.' : order.side === id ? '제 싸움을 한다.' : `${nameOf(state, order.side)}의 편에 섰다.`}${order.fight === 'war' ? ` 이긴 싸움 ${order.won}, 진 싸움 ${order.lost}.` : ''}`;
}
export function musterDirective(state) {
  const list = marching(state.story?.open);
  return list.length ? `주인공의 세력이 싸움터에 나가 있다: ${list.map(m => `${SECTS[m.id].name}(${marchWords(state, m.id)})`).join(' ')} 이기고 지는 것과 돌아오는 날은 시스템이 정하니 지어내지 마라.` : '';
}
