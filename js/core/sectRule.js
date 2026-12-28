// After a sect has become the player's: orders, what they bring, and the day its people have had enough.
// The rules decide what comes of an order. Loyalty is a number the player can see, and no revolt comes without a sign. The AI only tells it.
import { KEEPER, heard, install, keepDays, keeperLetter, keeperNow, keeperWay, release, takeOver, takenAfter } from './sectKeeper.js?v=1.5.0';
import { BY_KEEPER } from './keeperStory.js?v=1.0.0';
import { fill, withParticle } from './particles.js?v=1.0.0';
import { RIVALS, SECT_IDS, SECTS, sectOf } from './hiddenSects.js?v=1.8.0';
import { isGone, powersOf, sway } from './livingFactions.js?v=1.10.0';
import { moneyText } from './money.js?v=1.0.0';
import { CHILD_KNOWS, CROWNED, LEFT_QUIETLY, ORDER_FAILED, ORDER_WORDS, RISE_LOST, RISE_WORDS, RULERS } from './ruleStory.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

export { RULERS };
/** `DAYS`: until an order is done. `REST`: days until they ask again. `SIGN`: below this a revolt is in the air. `CALM`: from here on it is over. */
export const RULE = {
  START: 60, TOOK: 10, DAYS: 2, REST: 2, BASE: 0.35, PER: 200, LIKED: 0.1, HATED: 0.15,
  LOYAL: { likes: 8, plain: 0, hates: -18, failed: -6, share: 20 }, SHARE: 3000,
  PATIENCE: 6, IDLE: -3, ENEMIES: -3, FEAR: -1,
  SIGN: 30, CALM: 40, WAIT: 2, STAY: 7, MEET: 0.5, CRUSH_DC: 15, HEAR_DC: 15, AFTER: { crush: 50, hear: 65 }, LOST_REP: -120
};
/** What each order does to the world when it is carried out. */
export const ORDERS = {
  find: { name: '찾아라', stability: 0 },
  guard: { name: '지켜라', stability: 4, way: ['savior', 2] },
  gather: { name: '거둬라', gold: [2400, 40], stability: -3, way: ['conqueror', 2], bond: -3 }, // A sum, and more for each point of its power
  strike: { name: '쳐라', stability: -2, way: ['conqueror', 3], bond: -3, hit: -14, own: 5, rep: -12 }
};
const FOUND_NONE = 2; // Stability, when there is nothing of the child to be found and they look for others

const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const wordsOf = (id, more = {}) => ({ d: RULERS[id].deputy.name, n: SECTS[id].name, m: moneyText(RULE.SHARE), t: '', ...more });
export const ruleOf = (open, id) => { const s = sectOf(open, id); return s.end === 'mine' && s.rule && !s.rule.over && !isGone(open, id) ? s.rule : null; };
export const ruledSects = open => SECT_IDS.filter(id => ruleOf(open, id));
const BORNE = 40; // Harmony of the league from which sworn enemies bear each other, as LEAGUE.SMOOTH in sectLeague.js
const isEnemy = (open, id) => Boolean(RIVALS[id] && ruleOf(open, RIVALS[id])) && !((open.sects.league?.harmony ?? 0) >= BORNE && [id, RIVALS[id]].every(x => open.sects.league.ids.includes(x)));

/** How likely an order is to be carried out. */
export function orderChance(rule, id, kind) {
  const { likes, hates } = RULERS[id];
  return Math.round(clamp(RULE.BASE + rule.loyal / RULE.PER + (kind === likes ? RULE.LIKED : kind === hates ? -RULE.HATED : 0), 0.1, 0.95) * 100) / 100;
}
/** Whom a blow would fall on: a sworn enemy that still stands, else whoever thinks worst of the player. */
export function targetOf(state, id) {
  const { open } = state.story;
  const f = open.powers?.f || {};
  const list = state.factions.filter(x => f[x.id] && x.id !== id && x.id !== 'mine' && !isGone(open, x.id) && !ruleOf(open, x.id));
  return list.find(x => x.id === RIVALS[id]) || [...list].sort((a, b) => a.rep - b.rep || f[b.id].power - f[a.id].power)[0] || null;
}

// ----- Asking for orders -----

const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
/** The sect that waits for a word, or null. Those about to leave come first. */
export function waiting(open) {
  const day = dayOf(open);
  return ruledSects(open).filter(id => { const r = ruleOf(open, id); return !r.order && day >= r.next; }).sort((a, b) => Number(Boolean(ruleOf(open, a).keeper)) - Number(Boolean(ruleOf(open, b).keeper)) || ruleOf(open, a).loyal - ruleOf(open, b).loyal)[0] || null;
}
export function ruleChoices(state, spot) {
  const { open } = state.story;
  if (isBusy(open) || !(spot.safe || SECT_IDS.includes(spot.faction))) return [];
  const id = waiting(open);
  if (!id) return [];
  const { deputy } = RULERS[id];
  return [{ tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'rule', id }, text: `${SECTS[id].name}의 ${withParticle(deputy.name, '을')} 불러들인다.`, note: `명령을 내린다 · 충성 ${ruleOf(open, id).loyal}${ruleOf(open, id).keeper ? ` · ${ruleOf(open, id).keeper.name}에게 맡겨 둠` : ''}` }];
}
/** `hasClue`: whether anything of the child can be found by them now. */
export function orderEvent(state, id, hasClue, hasFight = false) {
  const { open } = state.story;
  const rule = ruleOf(open, id);
  const { deputy, call, likes, hates } = RULERS[id];
  const target = targetOf(state, id);
  const taste = kind => (rule.tried?.includes(kind) ? (kind === likes ? ' · 반긴다' : kind === hates ? ' · 싫어한다' : '') : '');
  const way = (key, how, path, note) => ({ text: fill(ORDER_WORDS[key][0], wordsOf(id, { t: target?.name })), win: fill(ORDER_WORDS[key][1], wordsOf(id)), how, path, easy: true, note });
  const order = (key, how, path, note) => way(key, how, path, `${note} · 이루어질 확률 ${Math.round(orderChance(rule, id, how) * 100)}%${taste(how)}`);
  const canFind = hasClue && !rule.clue;
  const { guard, gather, strike } = ORDERS;
  return {
    type: 'sectOrder', sect: id, title: deputy.name, text: `── ${SECTS[id].name} ──\n\n${call}${keeperLetter(rule, id)}`, habit: 'hold', foe: null, ...(target ? { target: target.id } : {}),
    ways: [
      canFind ? order('find', 'find', 'human', '딸의 실마리') : order('search', 'find', 'human', `세계 안정 +${FOUND_NONE}`),
      order('guard', 'guard', 'angel', `세계 안정 +${guard.stability}`),
      order('gather', 'gather', 'demon', `${moneyText(incomeOf(open, id))}, 세계 안정 ${gather.stability}`),
      ...(target ? [order('strike', 'strike', 'demon', `${target.name}의 힘 ${strike.hit}, 세계 안정 ${strike.stability}`)] : []),
      ...(rule.loyal < 90 && state.gold >= RULE.SHARE ? [way('share', 'share', 'angel', `충성 +${RULE.LOYAL.share}`)] : []),
      ...(hasFight ? [{ text: '싸움이 난 곳에 보내겠다고 한다.', win: '지도를 가져오라고 한다. 오래 걸리지 않는다. 이미 문 앞에 들고 서 있었다.', how: 'muster', path: 'demon', easy: true, note: '어느 싸움에, 누구 편으로 보낼지 고른다' }] : []),
      keeperWay(rule, id),
      way('free', 'free', 'angel', '세력을 놓아준다. 되돌릴 수 없다'),
      way('wait', 'wait', 'watcher', '내일 다시 묻는다')
    ]
  };
}
const incomeOf = (open, id) => { const [base, per] = ORDERS.gather.gold; return Math.round((base + per * (open.powers?.f[id]?.power ?? 50)) / 100) * 100; };
const freedom = id => ({ rule: { id, how: 'free' }, stability: 3, way: ['savior', 4], deed: { text: `${withParticle(SECTS[id].name, '을')} 놓아주었다`, good: 2 } });
export function judgeOrder(event, { way, path, success }) {
  const id = event.sect;
  if (!success) return { rule: { id, how: 'wait' } };
  const how = way?.how || { human: 'find', angel: 'guard', demon: event.target ? 'strike' : 'gather', watcher: 'wait' }[path] || 'wait';
  if (how === 'free') return freedom(id);
  if (how === 'share') return { rule: { id, how }, gold: -RULE.SHARE };
  return { rule: { id, how, ...(how === 'strike' ? { target: event.target } : {}) } };
}

// ----- The revolt -----

/** The sect that turns on the player here and now, or null. `number` is from 0 to 1. */
export function risingNow(open, number) {
  if (number >= RULE.MEET) return null;
  const day = dayOf(open);
  return ruledSects(open).find(id => { const { sign } = ruleOf(open, id); return sign && day - sign >= RULE.WAIT; }) || null;
}
export function riseEvent(open, id) {
  const { deputy, rise } = RULERS[id];
  const way = (how, more) => { const [text, win, lose] = RISE_WORDS[how].map(t => fill(t, wordsOf(id))); return { text, win, lose, how, ...more }; };
  return {
    type: 'sectRise', sect: id, title: `${SECTS[id].name}의 반란`, text: `── ${SECTS[id].name} ──\n\n${rise}`, habit: 'press',
    foe: { ...deputy, goal: '당신에게서 벗어난다', stats: { PWR: 15, AGI: 14, VIT: 14, ARC: 14, SNS: 14, INF: 13 } },
    ways: [
      way('crush', { path: 'demon', stat: 'PWR', duel: true, dc: RULE.CRUSH_DC, note: `충성 ${RULE.AFTER.crush}으로. 그 뒤로 날마다 ${RULE.FEAR}` }),
      way('hear', { path: 'human', stat: 'INF', dc: RULE.HEAR_DC, note: `충성 ${RULE.AFTER.hear}로` }),
      way('free', { path: 'angel', easy: true, note: '세력을 놓아준다. 되돌릴 수 없다' })
    ]
  };
}
export function judgeRise(event, { way, path, success }) {
  const id = event.sect;
  if (!success) return { rule: { id, how: 'lost' } };
  const how = way?.how || { demon: 'crush', human: 'hear', angel: 'free', watcher: 'hear' }[path] || 'hear';
  if (how === 'free') return freedom(id);
  return how === 'crush' ? { rule: { id, how }, stability: -2, way: ['conqueror', 3] } : { rule: { id, how }, stability: 1 };
}
export const riseLost = words => `${words}\n\n${RISE_LOST}`;

// ----- After the turn -----

/** `findClue(state, name)` gives the text of something new about the child, or null. Changes `after`; returns { deltas, text }. */
export function settleRule(before, after, { verdict, powerIds, findClue = () => null, callWay = () => {} }) {
  const deltas = [];
  const texts = [];
  const open = after.story?.open;
  if (verdict?.kind !== 'open' || !open?.sects) return { deltas, text: '' };
  const mine = SECT_IDS.filter(id => sectOf(open, id).end === 'mine' && !sectOf(open, id).rule?.over);
  if (!mine.length) return { deltas, text: '' };
  const { story } = after;
  const day = dayOf(open);
  const badge = (label, kind) => deltas.push({ label, kind });
  const gauge = (key, label, by) => { const was = story[key]; story[key] = clamp(was + by); if (story[key] !== was) badge(`${label} ${story[key] > was ? '+' : ''}${story[key] - was}`, by > 0 ? 'pos' : 'neg'); };
  open.sects = structuredClone(open.sects);
  powersOf(open, powerIds(open));
  const did = verdict.fx.rule;
  const isQuiet = !open.event && !open.finale && open.piece === null;

  for (const id of mine) {
    const s = open.sects[id];
    const { name } = SECTS[id];
    const nameOf = x => after.factions.find(f => f.id === x)?.name || SECTS[x]?.name || '';
    if (!s.rule) {
      s.rule = { loyal: RULE.START + (s.took ? RULE.TOOK : 0), day, next: day + 1, idle: day, order: null, sign: 0, fear: 0, tried: [] };
      texts.push(CROWNED);
      badge(`${name}의 주인 · 충성 ${s.rule.loyal}`, 'pos');
      continue;
    }
    const r = s.rule;
    const loyal = by => { const was = r.loyal; r.loyal = clamp(was + by); if (r.loyal !== was) badge(`${name} 충성 ${r.loyal > was ? '+' : ''}${r.loyal - was} (${r.loyal})`, by > 0 ? 'pos' : 'neg'); };
    const over = how => { release(after, r); r.over = how; r.order = null; r.ended = day; };
    if (isGone(open, id)) { over('gone'); badge(`${withParticle(name, '이')} 전쟁에서 무너졌다`, 'neg'); continue; }
    const leave = () => {
      over('lost');
      const f = after.factions.find(x => x.id === id);
      if (f) f.rep = clamp(f.rep + RULE.LOST_REP, -100, 100);
      badge(`${withParticle(name, '을')} 잃었다`, 'neg');
    };

    // The days that went by
    const days = Math.max(0, day - r.day);
    r.day = day;
    if (days) {
      const idle = r.order ? 0 : Math.max(0, Math.min(days, day - r.idle - RULE.PATIENCE)) * (r.keeper ? 0 : 1);
      const by = idle * RULE.IDLE + days * (r.fear * RULE.FEAR + (isEnemy(open, id) ? RULE.ENEMIES : 0));
      if (by) loyal(by);
    }
    const kept = keepDays(after, r, id, { day, days, isQuiet: isQuiet && !did });
    if (kept.loyal) loyal(kept.loyal);
    texts.push(...kept.texts);
    for (const [label, kind] of kept.badges) badge(label, kind);
    if (kept.taken) {
      texts.push(takeOver(after, r, id));
      over('taken');
      const f = after.factions.find(x => x.id === id);
      if (f) f.rep = clamp(f.rep + KEEPER.TAKEN_REP, -100, 100);
      badge(`${withParticle(r.taker, '이')} ${name}의 주인이 되었다`, 'neg');
      continue;
    }
    if (kept.order) { const target = kept.order === 'strike' ? targetOf(after, id)?.id : null; if (kept.order !== 'strike' || target) { r.order = { kind: kept.order, day, by: r.keeper.name, ...(target ? { target } : {}) }; r.idle = day; } }

    if (did?.id === id) {
      const { how } = did;
      const thought = how === 'share' || ORDERS[how] ? heard(after, r, how) : null;
      if (thought) badge(thought, 'neg');
      if (how === 'wait' || how === 'keeper') r.next = day + 1;
      else if (how === 'keep') { install(after, r, id, did.keeper, day); r.next = day + 1; r.idle = day; badge(`${name}에 ${withParticle(did.keeper.name, '을')} 남겼다`, 'pos'); }
      else if (how === 'recall') { const who = r.keeper?.name; release(after, r); r.next = day + 1; r.idle = day; if (who) badge(`${withParticle(who, '이')} 자리에서 물러났다`, 'div'); }
      else if (how === 'free') { over('freed'); badge(`${withParticle(name, '을')} 놓아주었다`, 'pos'); continue; }
      else if (how === 'lost') { leave(); continue; }
      else if (how === 'share') { loyal(RULE.LOYAL.share); r.next = day + 1; r.idle = day; }
      else if (how === 'crush' || how === 'hear') {
        r.loyal = RULE.AFTER[how];
        r.sign = 0;
        r.idle = day;
        r.next = day + 1;
        if (how === 'crush') r.fear += 1;
        badge(`${name} 충성 ${r.loyal}`, how === 'crush' ? 'div' : 'pos');
      } else {
        r.order = { kind: how, day, ...(did.target ? { target: did.target } : {}) };
        r.idle = day;
        badge(`${withParticle(name, '이')} 명령을 받았다 · ${RULE.DAYS}일 뒤`, 'div');
      }
    } else if (r.order && r.order.kind !== 'march' && isQuiet && day - r.order.day >= RULE.DAYS) carryOut(id, r, loyal, nameOf);

    // A sign before anything breaks, and a way back from it
    if (r.sign && r.loyal >= RULE.CALM) { r.sign = 0; badge(`${name} 사람들이 가라앉았다`, 'pos'); }
    else if (!r.sign && r.loyal < RULE.SIGN) {
      r.sign = day;
      texts.push(`── 돌아서는 발소리 ──\n\n${RULERS[id].omen}`);
      badge(`${withParticle(name, '이')} 흔들린다 · 충성 ${r.loyal}`, 'neg');
    } else if (r.sign && isQuiet && day - r.sign >= RULE.STAY) { texts.push(fill(LEFT_QUIETLY, wordsOf(id))); leave(); }
  }
  return { deltas, text: texts.join('\n\n') };

  function carryOut(id, r, loyal, nameOf) {
    const { kind, target, by: mind } = r.order;
    const said = mind ? `\n\n${fill(BY_KEEPER, { k: mind })}` : '';
    const { likes, hates } = RULERS[id];
    const order = ORDERS[kind];
    const isDone = seeded(open.seed, 795000 + r.order.day * 10 + SECT_IDS.indexOf(id)) < orderChance(r, id, kind);
    r.order = null;
    r.next = day + RULE.REST;
    r.idle = day;
    r.tried = [...new Set([...r.tried, kind])];
    const head = `── ${withParticle(SECTS[id].name, '이')} 돌아왔다 ──\n\n`;
    if (!isDone) { texts.push(head + fill(ORDER_FAILED, wordsOf(id)) + said); badge(`명령 ‘${order.name}’ 실패`, 'neg'); loyal(RULE.LOYAL.failed + (kind === hates ? RULE.LOYAL.hates : 0)); return; }
    let more = '';
    badge(`명령 ‘${order.name}’ 완수`, 'pos');
    if (kind === 'find') {
      const clue = r.clue ? null : findClue(after, SECTS[id].name);
      if (clue) { r.clue = true; more = `\n\n${clue}`; badge(`알아낸 것 ${open.clues.length}/5`, 'pos'); } else gauge('stability', '세계 안정', FOUND_NONE);
    }
    if (kind === 'gather') { const sum = Math.round(incomeOf(open, id) * (mind ? KEEPER.GOLD : 1)); after.gold += sum; badge(`${moneyText(sum)}`, 'pos'); }
    if (kind === 'strike' && target && !isGone(open, target)) {
      sway(open, target, order.hit);
      sway(open, id, order.own);
      const f = after.factions.find(x => x.id === target);
      if (f) f.rep = clamp(f.rep + order.rep, -100, 100);
      badge(`${nameOf(target)}의 힘 ${order.hit}, 평판 ${order.rep}`, 'div');
    }
    if (order.stability) gauge('stability', '세계 안정', order.stability);
    if (order.way) callWay(after, order.way[0], mind ? KEEPER.WAY : order.way[1]);
    if (order.bond && open.found) { gauge('bond', '딸과의 유대', mind ? KEEPER.BOND : order.bond); more += `\n\n${CHILD_KNOWS}`; }
    texts.push(head + RULERS[id][kind] + more + said);
    const by = RULE.LOYAL[kind === likes ? 'likes' : kind === hates ? 'hates' : 'plain'];
    const felt = mind ? Math.min(by * KEEPER.ORDER, Math.max(0, KEEPER.CAP - r.loyal)) : by;
    if (felt) loyal(felt);
  }
}

// ----- For the screen and the writer -----

const OVER = { freed: '당신이 놓아주었다', lost: '당신을 떠났다', gone: '전쟁에서 무너졌다' };
/** What stands beside the name of a sect that is or was the player's, or null. */
export function ruleWords(open, id) {
  const s = sectOf(open, id);
  if (s.end !== 'mine' || !s.rule) return null;
  const r = s.rule;
  if (r.over) return { now: r.over === 'taken' ? `${withParticle(r.taker, '이')} 주인이 되었다` : OVER[r.over], next: '' };
  const { likes, hates } = RULERS[id];
  const tastes = [r.tried.includes(likes) ? `‘${ORDERS[likes].name}’를 반긴다` : '', r.tried.includes(hates) ? `‘${ORDERS[hates].name}’를 싫어한다` : ''].filter(Boolean).join(', ');
  const day = dayOf(open);
  return {
    now: `당신이 주인이다 · 충성 ${r.loyal}${r.sign ? ' · 흔들린다' : ''}`,
    next: [
      r.order?.kind === 'march' ? '' : r.order ? `‘${ORDERS[r.order.kind].name}’ 명령을 따르는 중. ${Math.max(0, RULE.DAYS - (day - r.order.day))}일 뒤에 돌아온다.` : r.sign ? '곧 돌아설 것 같다. 돈을 나누거나 반기는 일을 맡기면 붙잡을 수 있다.' : '안전한 곳에서 불러들여 명령할 수 있다.',
      keeperNow(r), tastes ? `${tastes}.` : '', isEnemy(open, id) ? `원수인 ${withParticle(SECTS[RIVALS[id]].name, '과')} 한 주인을 섬겨 날마다 불만이 쌓인다.` : ''
    ].filter(Boolean).join(' ')
  };
}
export function ruleDirective(state) {
  const open = state.story?.open;
  const list = open?.sects ? ruledSects(open) : [];
  if (!list.length) return '';
  return `주인공이 주인인 세력: ${list.map(id => { const r = ruleOf(open, id); return `${SECTS[id].name}(${r.sign ? '돌아서려 한다' : r.loyal >= 60 ? '잘 따른다' : '불만이 있다'}${r.order ? ', 명령을 받고 나가 있다' : ''}${r.keeper ? `, ${withParticle(r.keeper.name, '이')} 대신 맡아 다스린다` : ''})`; }).join(', ')}. 명령의 결과와 배신은 시스템이 정하니 지어내지 마라.`;
}
/** The last page: what became of a sect that was let go or lost, or null for all others. */
export const ruleAfter = (open, id) => (sectOf(open, id).rule?.over === 'taken' ? takenAfter(sectOf(open, id).rule, id) : RULERS[id][sectOf(open, id).rule?.over] || null);
