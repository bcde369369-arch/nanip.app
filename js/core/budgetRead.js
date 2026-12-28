// Reads a novel for a set amount of money: a cheap model runs through it, a better one describes only those who matter.
// No DOM, storage or network here: the caller hands over `ask`.
import { GROUPS, GROUP_IDS, addRead, buildOutlinePrompt, checkOutline, checkRead, cleanNovel, ownNames, rankWork, said, splitNovel } from './workBook.js?v=1.8.0';
import { SCENE_KINDS, buildStylePrompt, checkStyle, cleanCraft, findScenes, measure } from './styleEngine.js?v=1.2.0';

const SKIM_SIZE = 20000;
const AT_ONCE = 5;
const DOLLAR = 1450;
// Dollars for a million tokens, in and out
const PRICES = [[/3\.1-flash-lite/, 0.25, 1.5], [/2\.5-flash/, 0.3, 2.5], [/3\.5-flash/, 1.5, 9], [/flash/, 0.5, 3], [/./, 2, 12]];
const TOKENS_PER_LETTER = 0.61; // Korean, measured; used when the server does not say

/** What one answer cost, in won. */
export function wonOf({ usage, modelUsed = '', letters = [0, 0] }) {
  const [, into, out] = PRICES.find(([name]) => name.test(modelUsed || 'gemini-2.5-flash'));
  const count = usage?.in || usage?.out ? [usage.in || 0, usage.out || 0] : letters.map(n => n * TOKENS_PER_LETTER);
  return ((count[0] * into + count[1] * out) / 1e6) * DOLLAR;
}

/** What each amount buys. skim: how much of it may go into running through the novel. */
export const BUDGETS = {
  100: { scenes: ['battle', 'mood'], skim: 30, people: 5, factions: 3, skills: 0, outline: false },
  300: { scenes: ['battle', 'mood', 'talk', 'feeling', 'hook'], skim: 150, people: 12, factions: 6, skills: 6, outline: true },
  500: { scenes: SCENE_KINDS.map(k => k.id), skim: 300, people: 20, factions: 10, skills: 15, outline: true }
};
const GUESS = { style: 9, skim: 7, detail: 13, outline: 18 }; // won, before the answer is there

/** About what an amount really costs for a novel of this length, and how much of it is run through (in percent). */
export function budgetEstimate(letters, won) {
  const plan = BUDGETS[won];
  const parts = Math.max(1, Math.ceil(letters / SKIM_SIZE));
  const read = Math.min(parts, Math.floor(plan.skim / GUESS.skim));
  const entries = Math.min((plan.people + plan.factions + plan.skills) / 4, letters / 15000 + 1);
  const all = 15 + plan.scenes.length * 7 + read * 6 + entries * 11 + (plan.outline ? 10 : 0);
  return { won: Math.min(won, Math.max(10, Math.round(all / 10) * 10)), share: Math.round((read / parts) * 100) };
}

/** Counts the money. A call may start only while the amount would still hold. */
export function createPurse(most, spent = 0) {
  let held = 0;
  return {
    take(guess, limit = most) { if (spent + held + guess > limit) return false; held += guess; return true; },
    pay(guess, won) { held -= guess; spent += won; },
    get spent() { return spent; }
  };
}

// ----- running through -----

const SKIM_FIELDS = { people: ['title', 'faction', 'relations', 'deeds'], factions: ['side', 'leader', 'power'], skills: ['effect', 'owner'] };
const skimShape = group => `{"name": "이름", ${group === 'people' ? '"aliases": ["다른 이름"], ' : ''}"kind": "${GROUPS[group].kinds.join(' / ')} 중 하나", ${GROUPS[group].fields.filter(([key]) => SKIM_FIELDS[group].includes(key)).map(([key, , guide]) => `"${key}": "${guide}. 짧게"`).join(', ')}}`;

export function buildSkimPrompt(part, { index, total, known = [] }) {
  return {
    systemPrompt: `당신은 소설을 빠르게 읽고 메모하는 편집자입니다. 소설의 한 부분을 읽고 누가 나오고 무슨 일이 있었는지만 짧게 적으세요.
규칙:
1. 적힌 것만 쓰세요. 지어내지 마세요. 모르는 칸은 빼세요. 칸마다 한 문장을 넘기지 마세요.
2. 이름은 본문에 적힌 그대로 쓰세요. 이름이 있는 것만 넣고, "병사들" 같은 무리와 스쳐 가는 사람은 빼세요.
3. people은 8명, factions는 4개, skills는 5개까지. skills에는 이름이 있는 무공, 무기, 마법, 이능력, 영물, 도구만 넣으세요.
4. summary에는 이 부분에서 실제로 일어난 일을 이름을 넣어 3~4문장으로 쓰세요. 본문 문장을 옮기지 마세요.
반드시 아래 JSON 형식으로만 응답하세요:
{"summary": "일어난 일", "people": [${skimShape('people')}], "factions": [${skimShape('factions')}], "skills": [${skimShape('skills')}]}`,
    userPrompt: `[전체 ${total}부분 중 ${index + 1}번째]${known.length ? `\n[이미 나온 이름. 같은 대상이면 이 표기를 쓰세요] ${known.join(', ')}` : ''}\n\n[본문]\n${part}`
  };
}

/** Which parts to run through when the money does not reach for all: evenly from the first to the last. */
export function chooseParts(total, most, done = []) {
  const count = Math.min(total, most);
  const want = count < 2 ? [0] : Array.from({ length: count }, (_, i) => Math.round((i * (total - 1)) / (count - 1)));
  return [...new Set(want)].filter(i => !done.includes(i));
}

// ----- describing those who matter -----

/** Places where an entry is told of, from all over the novel; the richest place of each stretch. */
export function passagesOf(text, entry, room) {
  const size = 650;
  const names = [entry.name, ...entry.aliases].filter(n => n.length > 1);
  const at = [];
  for (const n of names) for (let i = text.indexOf(n); i >= 0 && at.length < 6000; i = text.indexOf(n, i + n.length)) at.push(i);
  at.sort((a, b) => a - b);
  if (!at.length) return [];
  const most = Math.max(1, Math.floor(room / size));
  const told = [];
  for (let k = 0; k < most; k++) {
    const some = at.slice(Math.floor((k * at.length) / most), Math.floor(((k + 1) * at.length) / most));
    let best = null;
    for (const i of some) {
      const from = Math.max(0, i - 200);
      if (told.some(t => Math.abs(t.from - from) < size)) continue;
      const score = some.filter(j => j >= from && j < from + size).length + (from < at[0] ? 3 : 0);
      if (!best || score > best.score) best = { from, score };
    }
    if (best) told.push(best);
  }
  return told.sort((a, b) => a.from - b.from).map(t => text.slice(t.from, t.from + size).replace(/\s+/g, ' ').trim());
}

export function buildDetailPrompt(group, entries, text, room = 3600) {
  const { label, fields } = GROUPS[group];
  return {
    systemPrompt: `당신은 소설 설정집을 만드는 편집자입니다. 메모와 본문 대목을 읽고 ${label} 항목마다 자세한 설명을 쓰세요.
규칙:
1. 적힌 사실만 쓰세요. 지어내지 마세요. 알 수 없는 칸은 빼세요.
2. "강하다", "차갑다"로 끝내지 말고 어떤 장면에서 어떻게 드러났는지까지 쓰세요. 본문 문장을 옮기지 말고 자기 말로 쓰세요.
3. 칸마다 1~4문장. 중요한 항목일수록 자세히. 이야기가 흐르며 바뀐 것은 순서가 보이게 쓰세요. 대목은 이야기 순서입니다.
반드시 아래 JSON 형식으로만 응답하세요:
{"items": [{"id": "항목 번호", ${fields.map(([key, , guide]) => `"${key}": "${guide}"`).join(', ')}}]}`,
    userPrompt: entries.map(e => `[${e.id}] ${e.name}${e.aliases.length ? ` (다른 이름: ${e.aliases.join(', ')})` : ''}
메모: ${fields.map(([key, name]) => [name, said(e, key)]).filter(([, v]) => v).map(([name, v]) => `${name} ${v.slice(0, 260)}`).join(' / ') || '없음'}
본문 대목:
${passagesOf(text, e, room).map(p => `- ${p}`).join('\n')}`).join('\n\n')
  };
}

const NOTHING = /^(?:없음|불명|미상|알 수 없음|정보 없음|언급 없음|-|\?)\.?$/;
export function applyDetail(answer, group, entries) {
  let done = 0;
  for (const item of Array.isArray(answer?.items) ? answer.items : []) {
    const entry = entries.find(e => e.id === String(item?.id ?? '').replace(/[[\]\s]/g, ''));
    if (!entry) continue;
    for (const [key] of GROUPS[group].fields) {
      const given = Array.isArray(item[key]) ? item[key].join(', ') : item[key];
      const value = typeof given === 'string' ? given.replace(/\s+/g, ' ').trim().slice(0, 1800) : '';
      if (value && !NOTHING.test(value) && !entry.edited?.includes(key)) { entry.facts[key] = [value]; entry.text[key] = value; }
    }
    entry.tidy = entry.deep = true;
    done++;
  }
  return done;
}

const PER_CALL = { people: 4, factions: 4, skills: 6 };
/** Calls for the entries that matter most and are not described yet. */
export function detailCalls(work, plan) {
  const calls = GROUP_IDS.flatMap(group => {
    const list = work[group].filter(e => e.kind !== '단역').slice(0, plan[group]).filter(e => !e.deep);
    return Array.from({ length: Math.ceil(list.length / PER_CALL[group]) }, (_, i) => ({ group, entries: list.slice(i * PER_CALL[group], (i + 1) * PER_CALL[group]), turn: i }));
  });
  return calls.sort((a, b) => a.turn - b.turn); // the first of every kind before the second of any
}
export const DETAIL_ROOM = { people: 3600, factions: 2600, skills: 1400 };

// ----- all of it -----

async function inTurns(jobs, run) {
  const left = [...jobs];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (left.length) await run(left.shift()); }));
}

/**
 * Reads `work` for about `won`. ask(prompts, task) -> { answer, won }; it throws when the AI refuses.
 * What was done before is not paid for again. save() keeps the work; say(text) tells how far it is; stopped() ends it early.
 * Returns { won, failed, reason, styled }.
 */
export async function readFor(work, raw, won, { ask, save = async () => {}, say = () => {}, stopped = () => false, isFinal = () => false, spent = 0 }) {
  const text = cleanNovel(raw);
  const plan = BUDGETS[won];
  const purse = createPurse(won, spent);
  let failed = 0;
  let reason = '';
  let refused = 0;
  let over = false;
  const halt = () => over || stopped();
  const call = async (prompts, kind, task, limit) => {
    if (halt() || !purse.take(GUESS[kind], limit)) return null;
    let paid = GUESS[kind];
    try {
      const got = await ask(prompts, task);
      paid = got.won;
      if (!got.answer) failed++;
      return got.answer;
    } catch (err) {
      failed++;
      refused++;
      paid = 0;
      reason = err.message;
      if (isFinal(reason) || refused >= 6) over = true;
      return null;
    } finally { purse.pay(GUESS[kind], paid); }
  };

  // 1. The style comes first: it matters most
  const craft = work.craft?.scenes ? work.craft : { numbers: measure(text), scenes: {} };
  work.craft = craft;
  const kinds = plan.scenes.filter(id => !craft.scenes[id]);
  let styles = 0;
  if (kinds.length) say(`문체를 읽는 중 0 / ${kinds.length}`);
  await inTurns(kinds, async id => {
    const scenes = findScenes(text, id);
    const numbers = measure(scenes.join('\n').replaceAll('[다음 화]', ''));
    const prompts = buildStylePrompt(id, scenes, numbers);
    for (let round = 0; round < 2; round++) {
      const found = checkStyle(await call(prompts, 'style', 'book'), text);
      if (found) found.numbers = numbers;
      if (found && (found.sample || round)) { craft.scenes[id] = found; break; }
      if (found) craft.scenes[id] = found; // good rules, but the sample leaned on the original: one more try
    }
    say(`문체를 읽는 중 ${++styles} / ${kinds.length}`);
    await save();
  });

  // 2. Who is there and what happens
  const parts = splitNovel(text, SKIM_SIZE);
  const skim = work.skim ||= { size: SKIM_SIZE, total: parts.length, done: [], notes: [] };
  const before = purse.spent;
  const wanted = chooseParts(parts.length, Math.max(1, Math.floor(plan.skim / GUESS.skim)), skim.done);
  let read = 0;
  await inTurns(skim.done.length >= Math.floor(plan.skim / GUESS.skim) ? [] : wanted, async index => {
    const known = GROUP_IDS.flatMap(g => work[g].slice(0, 20).map(e => e.name));
    const answer = await call(buildSkimPrompt(parts[index], { index, total: parts.length, known }), 'skim', 'skim', Math.min(won, before + plan.skim * 1.1));
    if (answer) {
      addRead(work, checkRead(answer, parts[index], known), -1);
      if (typeof answer.summary === 'string') skim.notes = [...skim.notes, { part: index, title: `${parts.length}부분 중 ${index + 1}`, summary: answer.summary.replace(/\s+/g, ' ').trim().slice(0, 900) }].sort((a, b) => a.part - b.part);
      skim.done.push(index);
    }
    say(`소설을 훑는 중 ${++read} / ${wanted.length} · 인물 ${work.people.length} · 세력 ${work.factions.length} · 능력 ${work.skills.length}`);
    if (read % 5 === 0) await save();
  });
  rankWork(work, text);
  await save();

  // 3. Those who matter, in detail
  const calls = detailCalls(work, plan);
  let told = 0;
  await inTurns(calls, async ({ group, entries }) => {
    applyDetail(await call(buildDetailPrompt(group, entries, text, DETAIL_ROOM[group]), 'detail', 'book'), group, entries);
    say(`주요 인물과 세력을 정리하는 중 ${++told} / ${calls.length}`);
    await save();
  });

  // 4. The story as a whole
  if (plan.outline && !work.outline && skim.notes.length > 1) {
    say('줄거리를 정리하는 중');
    work.outline = checkOutline(await call(buildOutlinePrompt({ story: skim.notes }), 'outline', 'book'));
  }
  work.craft = cleanCraft(craft, text, ownNames(work));
  if (!halt()) work.paidFor = Math.max(work.paidFor || 0, won);
  await save();
  return { won: Math.round(purse.spent), failed, reason, styled: Object.keys(work.craft.scenes).length };
}
