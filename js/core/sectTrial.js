// Sect Trial: four kinds of players among the hidden sects, and five ways to meet a clash, in worlds that run by the very rules of the game.
// Only the walking about is made simpler: so many steps a day, half of them where somebody can be met. No AI, and no game is touched.
import { KEEPER } from './sectKeeper.js?v=1.7.0';
import { successChance } from './contest.js?v=1.143.0';
import { SECTS, SECT_IDS, SECT_RULES, coreEvent, judgeCore, judgeSect, judgeStep, knownSects, sectChoices, sectEvent, sectNow, sectOf, seatOf, settleSects } from './hiddenSects.js?v=1.9.0';
import { newWorld } from './livingTrial.js?v=1.117.0';
import { isGone } from './livingFactions.js?v=1.15.0';
import { dayAlone, powerIds } from './openWorld.js?v=1.132.0';
import { ORDERS, RULERS, RULE, judgeOrder, judgeRise, orderEvent, riseEvent, risingNow, ruleOf, settleRule, waiting } from './sectRule.js?v=1.14.0';
import { CLASH, CLASHES, clashEvent, clashNow, isClashing, judgeClash, settleClash } from './sectClash.js?v=1.15.0';

export const SECT_TRIAL = { number: 1, days: 30, skill: 60, worlds: 10, steps: 8, outside: 0.5, quiet: 3, tries: 2, bond: 60, stability: 60 };
/** What each kind of player does when tempted, and at the end. */
export const PLAYERS = {
  mine: { name: '정복자', does: '유혹을 받고, 근거지를 갖는다', way: w => w.takes },
  broken: { name: '구원자', does: '사람들을 구하고, 세력을 끝낸다', way: w => w.path === 'angel' },
  turned: { name: '묻는 사람', does: '약점을 묻고, 마음을 돌려놓는다', way: w => w.learns },
  left: { name: '방관자', does: '지나가고, 손대지 않는다', way: w => w.leaves }
};
export const CLASH_WAYS = { side: '먼저 안 쪽 편', rescue: '사람을 구한다', truce: '싸움을 멈춘다', watch: '지켜본다', away: '만나지 않는다' };

const ACTS = ['talk', 'work', 'fight', 'rest', 'train', 'travel', 'go', 'search']; // The last two are no moment for a sign
/** `skill`: how many of 100 tries succeed at a target of 14. Every point more is 5 of 100 less, as on the dice. */
export const chanceAt = (skill, dc) => successChance(0, 21 - Math.round(skill / 5) + dc - SECT_RULES.WAY_DC);

function trialWorld(number) {
  const made = newWorld({ number });
  const { story } = made.state;
  Object.assign(story, { bond: SECT_TRIAL.bond, stability: SECT_TRIAL.stability });
  Object.assign(story.open, { met: made.state.npcs.filter(n => n.id !== 'sujeong').map(n => n.id), sects: {} });
  return made;
}
/** Lets the rules of the sects have one step. Only what they themselves change is counted. */
function step(world, fx, act, success = true) {
  const { state } = world;
  const { story } = state;
  const was = { bond: story.bond };
  for (const [id, by] of Object.entries(fx.rep || {})) { const f = state.factions.find(x => x.id === id); if (f) f.rep = Math.max(-100, Math.min(100, f.rep + by)); }
  const verdict = { kind: 'open', act: { type: act }, fx, success };
  const steady = story.stability;
  story.stability = Math.max(0, Math.min(100, story.stability + (fx.stability || 0)));
  const settled = [settleSects(state, state, { verdict })];
  if (world.clashes) settled.push(settleClash({ turn: state.turn }, state, { verdict, powerIds }));
  world.bond += story.bond - was.bond;
  world.stability += story.stability - steady;
  state.turn += 1;
  return settled.flatMap(s => s.deltas.map(d => d.label));
}
const isStanding = (open, id) => !sectOf(open, id).end && !isGone(open, id);

/** One player of a kind in one world. The clashes are left out, so that only the player's own ways are seen. */
export function sectTrial(options = {}) {
  const { number, days, skill, kind } = { ...SECT_TRIAL, kind: 'mine', ...options };
  const world = { ...trialWorld(number), bond: 0, stability: 0 };
  const { state, dice } = world;
  const { open } = state.story;
  const log = [];
  const first = {};
  const dcs = [];
  const counts = { offers: 0, took: 0, back: 0, ended: 0 };
  let quiet = 0;
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    const say = text => log.push({ day, kind: 'mine', text });
    for (let n = 0; n < SECT_TRIAL.steps; n++) {
      quiet -= 1;
      const id = quiet < 0 && dice() < SECT_TRIAL.outside ? sectNow(state, dice()) : null;
      if (id) {
        const event = sectEvent(state, id);
        const way = event.ways.find(PLAYERS[kind].way) || event.ways.find(PLAYERS.turned.way); // Where nobody can simply pass by, one asks
        let success = Boolean(way.easy);
        for (let t = 0; t < SECT_TRIAL.tries && !success; t++) success = dice() < chanceAt(skill, way.dc);
        step(world, judgeSect(state, { event, way, path: way.path, success }), 'event', success);
        counts.offers += 1;
        if (way.takes) counts.took += 1;
        say(`${SECTS[id].name}의 ${event.foe.name}: ${way.takes ? '유혹을 받았다' : way.path === 'angel' ? (success ? '막아 냈다' : '막지 못했다') : way.learns ? (success ? '약점을 들었다' : '듣지 못했다') : '지나갔다'}`);
        quiet = SECT_TRIAL.quiet;
        continue;
      }
      const seat = SECT_IDS.find(x => { const s = sectOf(open, x); return s.known && isStanding(open, x) && s.rest !== day && (s.met || day - s.known >= SECT_RULES.SEEK); });
      const act = ACTS[Math.floor(dice() * ACTS.length)];
      if (seat && act === 'go') {
        const choice = sectChoices(state, seatOf(seat))[0];
        if (!choice) continue;
        if (choice.act.how === 'step') {
          const success = dice() < chanceAt(skill, choice.dc);
          step(world, judgeStep(state, choice.act, success, seatOf(seat)).fx, 'sect', success);
          continue;
        }
        const event = coreEvent(state, seat);
        const way = event.ways.find(w => w.end === kind);
        let success = Boolean(way.easy);
        if (way.dc) dcs.push(way.dc);
        for (let t = 0; t < SECT_TRIAL.tries && !success; t++) success = dice() < chanceAt(skill, way.dc);
        step(world, judgeCore(event, { way, path: way.path, success }), 'event', success);
        if (success) counts.ended += 1; else counts.back += 1;
        say(`${SECTS[seat].name}의 마지막 방: ${success ? { mine: '주인이 되었다', broken: '세력을 끝냈다', turned: '마음을 돌려놓았다', left: '손대지 않고 떠났다' }[kind] : '물러났다'}`);
        quiet = SECT_TRIAL.quiet;
        continue;
      }
      step(world, {}, act);
      for (const x of knownSects(open)) if (!first[x]) { first[x] = day; log.push({ day, kind: 'sighted', text: `${SECTS[x].name}의 이름을 알게 되었다` }); }
    }
  }
  return { kind, counts, first, known: Object.keys(first).length, firstDay: Math.min(...Object.values(first), Infinity), dc: dcs.length ? dcs.reduce((a, b) => a + b, 0) / dcs.length : null, bond: world.bond, stability: world.stability, log };
}

/** The last room by what was done before: [{ name, broken, mine, turned }] as target numbers. */
export function coreTargets(id = 'magyo') {
  const { state } = trialWorld(1);
  const other = Object.keys(CLASHES).find(pair => pair.split('|').includes(id));
  const at = (more, done) => {
    state.story.open.sects = { [id]: { signs: 3, known: 1, met: 1, ...more }, clash: { now: null, last: 0, done: done ? { [other]: done } : {} } };
    return Object.fromEntries(coreEvent(state, id).ways.filter(w => w.dc).map(w => [w.end, w.dc]));
  };
  return [
    { name: '아무것도 하지 않았다', ...at({}) }, { name: '약점을 들었다', ...at({ learnt: true }) }, { name: '유혹을 받았다', ...at({ took: true }) },
    { name: '다른 세력에게 져서 약해졌다', ...at({}, { how: 'a', lost: id }) }, { name: '싸움을 멈추게 한 적이 있다', ...at({}, { how: 'truce' }) },
    { name: '약점을 들었고, 싸움도 멈추게 했다', ...at({ learnt: true }, { how: 'truce' }) }, { name: '약점을 들었고, 약해졌다', ...at({ learnt: true }, { how: 'a', lost: id }) }
  ];
}

/** One player who meets every clash the same way. Offers and seats are left alone. */
export function clashTrial(options = {}) {
  const { number, days, skill, way: chosen } = { ...SECT_TRIAL, way: 'side', ...options };
  const world = { ...trialWorld(number), bond: 0, stability: 0, clashes: true };
  const { state, dice } = world;
  const { open } = state.story;
  const log = [];
  const counts = { signs: 0, met: 0, won: 0, missed: 0, shown: 0 };
  const gaps = [];
  let quiet = 0;
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    for (let n = 0; n < SECT_TRIAL.steps; n++) {
      quiet -= 1;
      const was = clashNow(open);
      const names = was && was.id.split('|').map(x => SECTS[x].name).join(', ');
      if (was && chosen !== 'away' && quiet < 0 && dice() < SECT_TRIAL.outside && isClashing(open, dice())) {
        const event = clashEvent(open);
        const [a, b] = was.id.split('|');
        const how = chosen !== 'side' ? chosen : (sectOf(open, a).known || Infinity) <= (sectOf(open, b).known || Infinity) ? 'a' : 'b';
        const way = event.ways.find(w => w.how === how);
        let success = Boolean(way.easy);
        for (let t = 0; t < SECT_TRIAL.tries && !success; t++) success = dice() < chanceAt(skill, way.dc);
        const before = knownSects(open).length;
        step(world, judgeClash(event, { way, path: way.path, success }), 'event', success);
        counts.shown += knownSects(open).length - before;
        counts.met += 1;
        if (success) counts.won += 1;
        const { won } = open.sects.clash.done[was.id];
        log.push({ day, kind: 'mine', text: `${CLASHES[was.id].title} (${names}): ${success ? { side: `${SECTS[won]?.name} 편에서 이겼다`, rescue: '사람들을 구했다', truce: '싸움을 멈췄다', watch: '지켜보았다' }[chosen] : `뜻대로 되지 않았다. ${SECTS[won].name} 쪽이 이겼다`}` });
        gaps.push(Math.abs((open.powers.f[a]?.power || 0) - (open.powers.f[b]?.power || 0)));
        quiet = SECT_TRIAL.quiet;
        continue;
      }
      step(world, {}, ACTS[Math.floor(dice() * ACTS.length)]);
      const now = clashNow(open);
      if (!was && now) { counts.signs += 1; log.push({ day, kind: 'sighted', text: `조짐: ${now.id.split('|').map(x => SECTS[x].name).join(', ')}` }); }
      if (was && !now) {
        const done = open.sects.clash.done[was.id];
        if (done) { counts.missed += 1; log.push({ day, kind: 'missing', text: `${CLASHES[was.id].title} (${names}): 만나지 못했다. ${SECTS[done.won].name} 쪽이 이겼다` }); }
      }
    }
  }
  const reps = state.factions.filter(f => SECT_IDS.includes(f.id) && f.rep).map(f => f.rep);
  return { way: chosen, counts, up: reps.filter(r => r > 0).reduce((a, b) => a + b, 0), down: reps.filter(r => r < 0).reduce((a, b) => a + b, 0), gap: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null, stability: world.stability, log };
}
export const CLASH_RULES = CLASH;

/** What each kind of master tells them to do. `likes` stands for whatever the sect likes, `hates` for what it hates. */
export const MASTERS = { likes: '반기는 일만 시킨다', guard: '늘 지키라고 한다', gather: '늘 거두라고 한다', strike: '늘 치라고 한다', kind: '거두게 하고, 흔들리면 나눈다', idle: '아무 말도 하지 않는다' };
/** Whom a master who is away leaves behind. */
export const KEEPERS = {
  none: { name: '아무도 남기지 않는다' }, close: { name: '깊이 믿는 사람', kind: 'friend', trust: 75 }, far: { name: '덜 친한 사람', kind: 'friend', trust: 42 },
  own: { name: '본래 맡던 사람', kind: 'own' }, soul: { name: '묶은 영혼', kind: 'soul' }
};
/** One master who leaves somebody behind and comes by every `visit` days to give the order the sect likes, or never (0). */
export function keeperTrial(options = {}) {
  const { number, days, sect: id, keeper, bent, visit } = { ...SECT_TRIAL, sect: 'magyo', keeper: 'none', bent: 'guard', visit: 0, ...options };
  const { state } = trialWorld(number);
  const { open } = state.story;
  Object.assign(open.sects, { [id]: { signs: 3, known: 1, met: 1, last: 1, step: 3, rest: 0, took: false, learnt: false, end: 'mine' } });
  state.factions.push({ id, name: SECTS[id].name, rep: 80 });
  open.found = true;
  const { kind, trust } = KEEPERS[keeper];
  const friend = state.npcs.find(n => n.id === 'hayun');
  if (kind === 'friend') friend.trust = trust - KEEPER.THANKS;
  if (kind === 'soul') state.story.souls = { ...state.story.souls, servants: [{ id: 'trial', name: '묶은 영혼', size: 'grudge', awake: false }] };
  const who = { kind, id: { friend: 'hayun', soul: 'trial' }[kind] || 'own', name: KEEPERS[keeper].name, bent: kind === 'own' ? RULERS[id].likes : bent };
  const log = [];
  const seen = [];
  const counts = { done: 0, failed: 0 };
  const start = state.gold;
  let added = 0;
  const run = (fx, day) => {
    const { deltas } = settleRule(state, state, { verdict: { kind: 'open', act: { type: 'wait' }, fx }, powerIds });
    for (const { label } of deltas) {
      if (/^명령 .*완수$/.test(label)) counts.done += 1;
      if (/^명령 .*실패$/.test(label)) counts.failed += 1;
      if (/주인|명령|흔들린다|기운다|잃었|남겼|비었|무너/.test(label)) log.push({ day, kind: /실패|잃었|무너|흔들|기운다|비었|주인이 되었다/.test(label) ? 'missing' : 'mine', text: label });
    }
    state.turn += 1;
  };
  run({}, 1);
  if (kind) run({ rule: { id, how: 'keep', keeper: who } }, 1);
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    Object.assign(open, { event: null });
    if (kind === 'friend') { friend.isAlive = true; delete friend.away; } // Only the keeping is looked at, not the dangers of the road
    const was = state.story.stability;
    const isVisit = visit && i % visit === visit - 1 && ruleOf(open, id) && !ruleOf(open, id).order;
    run(isVisit ? { rule: { id, how: RULERS[id].likes, ...(RULERS[id].likes === 'strike' ? { target: orderEvent(state, id, false).target } : {}) } } : {}, day);
    added += state.story.stability - was;
    seen.push({ day, loyal: ruleOf(open, id)?.loyal ?? null, hold: ruleOf(open, id)?.keeper?.hold ?? null });
  }
  const { rule } = open.sects[id];
  return { keeper, counts, days: seen, over: rule.over || null, lastDay: rule.over ? rule.ended : null, loyal: ruleOf(open, id)?.loyal ?? null, hold: rule.keeper?.hold ?? null, gold: state.gold - start, stability: added, log };
}
/** One master of one sect in one world, from the day after the last room. Whoever revolts is put down or heard as the master is. */
export function ruleTrial(options = {}) {
  const { number, days, skill, master, sect: id } = { ...SECT_TRIAL, master: 'likes', sect: 'magyo', ...options };
  const { state, dice } = trialWorld(number);
  const { open } = state.story;
  Object.assign(open.sects, { [id]: { signs: 3, known: 1, met: 1, last: 1, step: 3, rest: 0, took: false, learnt: false, end: 'mine' } });
  state.factions.push({ id, name: SECTS[id].name, rep: 80 });
  open.found = true; // The clues are left out: only the world and the money are looked at
  const log = [];
  const seen = [];
  const counts = { orders: 0, done: 0, rose: 0, kept: 0 };
  const start = state.gold;
  const steady = state.story.stability;
  let added = 0;
  const run = (fx, day) => {
    if (fx.gold) state.gold = Math.max(0, state.gold + fx.gold);
    for (const [key, by] of [['stability', fx.stability || 0]]) state.story[key] = Math.max(0, Math.min(100, state.story[key] + by));
    const { deltas } = settleRule(state, state, { verdict: { kind: 'open', act: { type: 'wait' }, fx }, powerIds });
    for (const { label } of deltas) {
      if (label.endsWith('완수')) counts.done += 1;
      if (/주인|명령|흔들린다|가라앉|잃었|놓아|무너/.test(label)) log.push({ day, kind: /실패|잃었|무너|흔들/.test(label) ? 'missing' : 'mine', text: label });
    }
    state.turn += 1;
  };
  for (let i = 0; i < days; i++) {
    const day = dayAlone(state);
    const was = state.story.stability;
    for (let n = 0; n < SECT_TRIAL.steps; n++) {
      const rising = dice() < SECT_TRIAL.outside ? risingNow(open, dice()) : null;
      if (rising) {
        const event = riseEvent(open, id);
        const way = event.ways.find(w => w.how === (master === 'gather' || master === 'strike' ? 'crush' : 'hear'));
        let success = false;
        for (let t = 0; t < SECT_TRIAL.tries && !success; t++) success = dice() < chanceAt(skill, way.dc);
        counts.rose += 1;
        if (success) counts.kept += 1;
        log.push({ day, kind: success ? 'mine' : 'missing', text: `반란: ${success ? { crush: '힘으로 눌렀다', hear: '말을 들어 주었다' }[way.how] : '막지 못했다'}` });
        run(judgeRise(event, { way, path: way.path, success }), day);
      } else if (master !== 'idle' && waiting(open) === id) {
        const event = orderEvent(state, id, false);
        const { loyal } = ruleOf(open, id);
        const share = master === 'kind' && loyal < RULE.START && event.ways.find(w => w.how === 'share');
        const kind = master === 'likes' ? RULERS[id].likes : master === 'kind' ? 'gather' : master;
        const way = share || event.ways.find(w => w.how === kind) || event.ways.at(-1);
        if (ORDERS[way.how]) counts.orders += 1;
        run(judgeOrder(event, { way, path: way.path, success: true }), day);
      } else run({}, day);
    }
    added += state.story.stability - was;
    seen.push({ day, loyal: ruleOf(open, id)?.loyal ?? null });
  }
  const { over = null } = open.sects[id].rule;
  const lastDay = over ? open.sects[id].rule.ended : null;
  return { master, sect: id, counts, days: seen, over, lastDay, loyal: ruleOf(open, id)?.loyal ?? null, gold: state.gold - start, stability: added, steady, log };
}
