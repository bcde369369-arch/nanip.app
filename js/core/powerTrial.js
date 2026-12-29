// Power Trial: what the three powers, the trade in books and magic bring to a player over some weeks, by the very rules of the game.
// No AI, and no game is touched.
import { bookName, errandChoices, errandNow, errandOffer, isHunted, judgeErrand, judgeHunter, settleHunt, takeErrand, wordOf } from './bookHunt.js?v=1.9.0';
import { rollAction } from './contest.js?v=1.132.0';
import { dealChoice, judgeDeal, stallOf } from './engraving.js?v=1.9.0';
import { settleHearts } from './heartRules.js?v=1.25.0';
import { newWorld } from './livingTrial.js?v=1.106.0';
import { SPELLS, SPELL_GRADES, booksOnSale, buyChoice, gatherChoice, judgeMagic, knownSpells, readChoice, settleMagic, spellById } from './magic.js?v=1.8.0';
import { formCost } from './forms.js?v=1.39.0';
import { callPrice, drainOf } from './ghostPower.js?v=1.0.0';
import { offersOf, settleTrade } from './bookTrade.js?v=1.7.0';
import { spotOf, spotsIn } from './openWorld.js?v=1.122.0';
import { amountOf, canPay, changePower, fillPowers, levelPowers, POWER_START } from './powers.js?v=1.3.0';
import { SOUL_SIZES, awakeServants, setAwake, settleCalling } from './soulBinding.js?v=1.49.0';

export const POWER_TRIAL = { number: 1, days: 60, worlds: 10, skill: 60, level: 1, count: 1, loyal: false, lv: 1, uses: 0, out: 8, rest: 'full', income: 300, arc: 12, casts: 4, checks: 3 };

// ----- 귀력: how long servants can stay -----

export const RESTS = { full: '안전한 곳에서 잔다 (모두 참)', half: '길에서 잔다 (60% 참)', none: '자지 못한다' };
const SLEEP = 8;
/**
 * One routine kept for a week, for each size of soul: [{ size, perHour, call, stays, perUse, days: [{ hours, used, left, fell }] }].
 * `lv`: the level of the servants. `uses`: how often a day each of them is told to use its power. `spent`: by calling, staying and using.
 */
export function callingTrial(options = {}) {
  const { level, count, loyal, out, rest, lv, uses } = { ...POWER_TRIAL, ...options };
  const { state: base } = newWorld({ number: 1 });
  for (let i = 1; i < level; i++) levelPowers(base);
  base.level = level;
  base.story.open.piece = null; // Above the ground, where the last one leaves too
  base.story.open.event = null;
  return Object.keys(SOUL_SIZES).map(size => {
    let state = structuredClone(base);
    const servants = Array.from({ length: count }, (_, i) => ({ id: `trial-${i}`, name: SOUL_SIZES[size].name, size, loyal, lv, story: '', awake: false, skill: { id: `trial-k${i}`, name: SOUL_SIZES[size].name, kind: 'summon', power: 'ghost', stat: 'PWR', bonus: 1, mpCost: USE_COST, level: 1 } }));
    state.story.souls.servants = servants;
    const callAll = awake => { for (const s of servants) state = setAwake(state, s.id, awake); };
    const spent = { call: 0, stay: 0, use: 0 };
    const ghost = () => amountOf(state, 'ghost').now;
    const taking = (kind, act) => { const was = ghost(); act(); spent[kind] += was - ghost(); };
    const days = [];
    let perUse = 0;
    for (let day = 1; day <= 7; day++) {
      taking('call', () => callAll(true));
      let hours = 0;
      let used = 0;
      let fell = false;
      for (let h = 0; h < out; h++) {
        const were = awakeServants(state).length;
        if (were) hours += 1;
        for (let n = Math.floor(h * uses / out); n < Math.floor((h + 1) * uses / out); n++) {
          for (const s of awakeServants(state)) {
            const skill = state.skills.find(k => k.servant === s.id);
            const cost = formCost(state, skill, null);
            perUse = perUse || cost;
            if (!canPay(state, skill, cost)) continue;
            taking('use', () => changePower(state, 'ghost', -cost));
            used += 1;
          }
        }
        taking('stay', () => settleCalling(state, { hours: 1 }));
        if (awakeServants(state).length < were) fell = true;
      }
      const left = ghost();
      callAll(false);
      settleCalling(state, { hours: 24 - SLEEP - out + (rest === 'none' ? SLEEP : 0) });
      if (rest !== 'none') fillPowers(state, rest === 'full' ? 1 : 0.6, { part: true });
      days.push({ day, hours, used, left, fell });
    }
    const one = { size, loyal, lv };
    const perHour = drainOf(one) * count;
    const { max } = amountOf(state, 'ghost');
    return { size, perHour, call: callPrice(one) * count, stays: Math.max(0, Math.floor((max - callPrice(one) * count) / perHour)), perUse, spent, days };
  });
}
const USE_COST = 10; // The plain price of a middling power

/** How long servants of one size stay when all are called at full 귀력: [{ level, max, hours: [for 1, 3 and 7 of them] }]. Hero and servants are of one level. */
export const stayTable = (size, loyal = false, counts = [1, 3, 7]) => [1, 5, 10, 20, 30, 50].map(level => {
  const max = POWER_START.ghost + (level - 1) * POWER_START.level;
  const one = { size, loyal, lv: level };
  return { level, max, perHour: drainOf(one), hours: counts.map(n => Math.max(0, Math.floor((max - callPrice(one) * n) / (drainOf(one) * n)))) };
});

// ----- What the trials below share: one act of the rules done to a world -----

/** `before` is only read by the rules, so its outer layers are enough. */
const glance = state => ({ ...state, skills: [...state.skills], story: { ...state.story, open: { ...state.story.open } } });
function settle(state, before, verdict, { spot = null, skill = null } = {}) {
  const { fx } = verdict;
  state.gold = Math.max(0, state.gold + (fx.gold || 0));
  for (const [id, by] of Object.entries(fx.rep || {})) { const f = state.factions.find(x => x.id === id); f.rep = Math.max(-100, Math.min(100, f.rep + by)); }
  if (spot) settleHearts(before, state, { verdict, roll: null, text: '', spot }); // The books of 심법: bought, found or handed over
  settleMagic(before, state, { verdict, skill, spot });
  settleTrade(before, state, { verdict, spot });
  settleHunt(before, state, { verdict });
  state.turn += 1;
}
const verdictOf = (act, fx, success = true) => ({ kind: 'open', act, fx, success });

// ----- The trade: the way to the first book -----

export const BUYERS = { money: '돈만 모은다', scale: '괴수도 잡는다', errand: '부탁을 맡는다', keep: '상자를 가로챈다' };
const STALL = 'seomun';
export function tradeTrial(options = {}) {
  const { number, days, skill, income, way } = { ...POWER_TRIAL, way: 'money', ...options };
  const { state, dice } = newWorld({ number });
  const { open } = state.story;
  open.spot = STALL;
  const stall = spotOf(open, STALL);
  const spots = spotsIn(open, stall.city);
  state.gold = 0;
  state.story.trade = { ...state.story.trade, heard: 'dusik' };
  const wins = () => dice() * 100 < skill;
  const counts = { books: 0, learnt: 0, hunters: 0, lost: 0, spent: 0 };
  const log = [];
  let first = null;
  let most = 0;
  const seen = [];
  const had = new Set();
  for (let i = 1; i <= days; i++) {
    const before = glance(state);
    open.hours += 24;
    settle(state, before, verdictOf({ type: 'wait' }, {}));
    const day = i;
    const write = text => log.push({ day, text });
    const look = () => { // Whatever way a book came in
      for (const book of [...(state.story.hearts?.known || []).map(id => ({ kind: 'art', id })), ...(state.story.magic?.books || []).map(b => ({ kind: 'spell', id: b.id }))]) {
        if (had.has(book.id)) continue;
        had.add(book.id);
        counts.books += 1;
        first ??= day;
        write(`${book.kind === 'art' ? '심법서' : '마법서'}를 얻었다: ${bookName(book)}`);
      }
    };
    const does = (act, fx, success = true, spot = stall, was = glance(state)) => { settle(state, was, verdictOf(act, fx, success), { spot }); look(); };

    // The day's work
    const errand = (way === 'errand' || way === 'keep') && (errandNow(state) || errandOffer(state, stall, spots));
    if (errand && !errandNow(state)) { const { act } = takeErrand(errand); does(act, judgeErrand(state, act, true, stall, spots).fx); write('시장의 부탁을 맡았다'); }
    if (errandNow(state)) for (let step = 0; step < 2 && errandNow(state); step++) { // Two things of the errand fit into a day
      const mine = errandNow(state);
      const spot = mine.box ? stall : spotOf(open, mine.spot);
      const list = errandChoices(state, spot);
      const { act } = (mine.box && way === 'keep' && list.find(c => c.act.how === 'keep')) || list[0];
      const ok = act.how !== 'step' || wins();
      const { fx } = judgeErrand(state, act, ok, spot, spots);
      does(act, fx, ok, spot);
      if (act.how === 'keep') write('시장의 상자를 가로챘다');
      else if (act.how === 'step' && !errandNow(state)) write('부탁을 그르쳤다');
    } else if (way === 'scale' && i % 2 === 0) {
      open.event = { type: 'creature', level: stall.danger + 1 };
      const at = glance(state);
      open.event = null;
      const ok = wins();
      does({ type: 'event' }, ok ? { eventEnd: 'creature' } : {}, ok, stall, at);
    } else state.gold += income;

    // The market, the cheapest first
    const sale = [...(booksOnSale(state, stall) || []), ...(stallOf(state, stall)?.goods || [])].sort((a, b) => a.price - b.price)[0];
    if (sale) {
      const give = [];
      let worth = 0;
      for (const o of way === 'money' ? [] : offersOf(state).filter(x => x.kind === 'lump').sort((a, b) => b.worth - a.worth)) if (worth < sale.price) { give.push(o.key); worth += o.worth; }
      const choice = sale.art ? dealChoice(state, stall, 'buy', sale.art.id, give) : buyChoice(state, stall, sale.spell.id, give);
      if (choice && !choice.blocked) {
        does(choice.act, (sale.art ? judgeDeal(state, stall, choice.act, true) : judgeMagic(state, choice.act, null, stall)).fx);
        counts.spent += sale.price;
      }
    }
    const read = readChoice(state);
    if (!read.blocked) {
      const ok = wins();
      does(read.act, judgeMagic(state, read.act, { outcome: ok ? 'success' : 'fail' }, stall).fx, ok);
      if (ok) { counts.learnt += 1; write('책을 읽어 마법을 배웠다'); }
    }
    for (let check = 0; check < POWER_TRIAL.checks; check++) {
      if (!isHunted(state, dice())) continue;
      const ok = wins();
      const fx = { ...judgeHunter(state, { way: null, path: 'watcher', success: ok }), eventEnd: 'hunter' };
      counts.hunters += 1;
      if (!ok) { counts.lost += 1; write(`추격자에게 빼앗겼다: ${fx.lose.name}`); } else write('추격자를 따돌렸다');
      does({ type: 'event' }, fx, ok);
    }
    most = Math.max(most, wordOf(state));
    seen.push({ day, gold: state.gold, word: wordOf(state), books: counts.books });
  }
  return { way, first, most, counts, days: seen, log, gold: state.gold };
}

// ----- Magic: how fast it grows -----

export const MAGES = { read: '책만 읽는다', gather: '마력을 모은다', cast: '마법을 쓴다', both: '모으고 쓴다' };
export function magicTrial(options = {}) {
  const { number, days, skill, arc, casts, way, book: starts } = { ...POWER_TRIAL, way: 'both', book: false, ...options };
  const { state, world, dice } = newWorld({ number });
  const { open } = state.story;
  const gate = { id: 'trial-gate', gate: true, danger: 1 };
  state.stats.ARC = arc;
  if (starts) state.story.magic = { books: [{ id: SPELLS[0].id }], taught: [], casts: 0, looks: 0 };
  const log = [];
  const seen = [];
  let first = null;
  for (let day = 1; day <= days; day++) {
    const morning = glance(state);
    open.hours += 24;
    fillPowers(state, 1, { part: true });
    settle(state, morning, verdictOf({ type: 'wait' }, {}));
    const books = () => state.story.magic?.books.length || 0;
    const had = books();
    const ok = dice() * 100 < skill;
    settle(state, glance(state), verdictOf({ type: 'search' }, {}, ok), { spot: gate });
    if (books() > had) log.push({ day, text: `마법서 ‘${spellById(state.story.magic.books.at(-1).id).name}’ 발견` });
    const tries = choice => {
      if (choice.blocked) return null;
      const roll = rollAction(world, state, choice.text, choice, dice);
      const success = roll.outcome.includes('success');
      settle(state, glance(state), verdictOf(choice.act, judgeMagic(state, choice.act, roll, gate).fx, success), { spot: gate });
      return success;
    };
    const book = readChoice(state);
    if (tries(book)) { first ??= day; log.push({ day, text: `‘${spellById(book.act.id).name}’ 배움`, mine: true }); }
    if (way === 'gather' || way === 'both') tries(gatherChoice(state, gate));
    if (way === 'cast' || way === 'both') for (let i = 0; i < casts; i++) {
      const spell = [...knownSpells(state)].sort((a, b) => a.mpCost - b.mpCost)[0];
      if (!spell || !canPay(state, spell, spell.mpCost)) break;
      changePower(state, 'mana', -spell.mpCost);
      settle(state, glance(state), verdictOf({ type: 'free' }, {}), { spot: null, skill: spell });
    }
    seen.push({ day, max: amountOf(state, 'mana').max, spells: knownSpells(state).length });
  }
  const { max } = amountOf(state, 'mana');
  return { way, first, max, spells: knownSpells(state).length, unread: state.story.magic?.books.length || 0, grade: max ? SPELL_GRADES.filter(g => g.need <= max).at(-1).name : null, days: seen, log };
}
