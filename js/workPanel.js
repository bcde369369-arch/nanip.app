// The work book on screen: reads novels, shows their people, factions and powers, and helps make them one's own.
import { GROUPS, GROUP_IDS, OUTLINE_FIELDS, SCENE_FIELDS, addRead, addStory, applyTidy, buildOutlinePrompt, buildReadPrompt, buildRemakePrompt, buildStoryPrompt, buildTidyPrompt, checkOutline, checkRead, checkStory, cleanNovel, createWork, dropGuesses, findBorrowed, findName, forWriting, hasEntries, isRead, joinStories, ownNames, partsOf, publicText, rankWork, readRemake, related, remakeProblems, said, splitNovel, startOver, textMark, unread, untidy, usable } from './core/workBook.js?v=1.8.0';
import { BUDGETS, applyDetail, buildDetailPrompt, budgetEstimate, readFor } from './core/budgetRead.js?v=1.1.0';
import { aiTrouble } from './core/aiTrouble.js?v=1.0.0';
import { readingCost } from './core/personaVault.js?v=1.9.0';
import { buildFillPrompt, keepLived, readFill } from './core/personaEngine.js?v=1.1.0';
import { isFromFile, readWorkFile } from './core/workFile.js?v=1.0.0';
import { LEVELS, applyFresh, buildFreshPrompt, canFreshen, likenessOf } from './core/likeness.js?v=1.4.0';
import { listTexts, listWorks, loadText, removeWork, saveText, saveWork } from './workStore.js?v=1.1.0';

const PASSED_KEY = 'nanip_common_words_v1';
const AT_ONCE = 3;
const isRefused = reason => aiTrouble(reason).stop || /꺼져/.test(reason); // asking again cannot help

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const loadPassed = () => { try { return JSON.parse(localStorage.getItem(PASSED_KEY)) || []; } catch { return []; } };

/**
 * ask(prompts, task) returns the AI's JSON, or null when AI is off. onUse(ready, work) puts entries into the writing tools.
 * moreSources() gives other material that is not the writer's own: [{ title, names, text }].
 */
export function createWorkPanel({ modal, body, ask, askMetered, onStyle = () => {}, toast, onUse, onProgress = () => {}, moreSources = () => [] }) {
  let works = [];
  let texts = []; // ids of the works whose novel is in this browser
  let work = null;
  let group = 'story';
  let openId = null;
  let stopping = false;
  let busy = ''; // what is running: '', 'read' or 'remake'
  let status = '';
  const drafts = {}; // typed but not saved yet

  const tell = text => {
    status = text;
    onProgress(text, busy === 'read' || busy === 'within');
    const line = body.querySelector('[data-status]');
    if (line) line.textContent = text;
  };

  const refresh = async () => { [works, texts] = await Promise.all([listWorks(), listTexts()]); };
  const isOpen = () => !modal.classList.contains('hidden');
  const visible = () => { if (isOpen()) render(); };

  // ----- reading a novel -----

  /** Files a novel in the work book. The same text again opens the same book. quick: the quick look's answer. */
  async function file({ title, text, own, quick }) {
    await refresh();
    text = cleanNovel(text);
    let found = works.find(w => w.mark === textMark(text));
    // A book filed before its letters were put in order holds nothing. It is filled now instead of getting a twin
    for (const w of found ? [] : works.filter(x => !hasEntries(x) && texts.includes(x.id))) {
      if (textMark(cleanNovel(await loadText(w.id))) === textMark(text)) { found = w; await saveText(w.id, text); break; }
    }
    if (!found) {
      found = createWork({ title, text, own });
    }
    if (!texts.includes(found.id)) await saveText(found.id, text); // the book may have come from another device
    Object.assign(found, { mark: textMark(text), size: text.length });
    if ((!found.done.length && !found.partSize) || (found.done.length && !hasEntries(found))) startOver(found, text); // was never read: begin in the finer way
    found.own = own;
    if (quick) addRead(found, checkRead(quick, text), -1);
    rankWork(found, text);
    await saveWork(found);
    work = found;
    openId = null;
    await refresh();
    return found;
  }

  /** Files a novel that was read outside the site. */
  async function bringIn(chosen) {
    if (busy) return toast('읽기가 끝난 뒤에 불러와 주세요.');
    let read;
    try {
      read = readWorkFile(await chosen.text(), works);
      await saveWork(read.work);
    } catch (e) { return toast(e.message || '파일을 불러오지 못했습니다.'); }
    await onStyle(read.work);
    await refresh();
    work = works.find(w => w.id === read.work.id);
    group = work.people.length ? 'people' : 'story';
    openId = null;
    clearDrafts();
    status = `《${work.title}》 ${read.isNew ? '저장했습니다' : '내용을 새 파일로 바꿨습니다'}. 인물 ${work.people.length}, 세력 ${work.factions.length}, 능력 ${work.skills.length}${work.craft ? `, 장면별 문체 ${Object.keys(work.craft.scenes).length}가지` : ''}.`;
    render();
    toast(`작품 도감에 저장했습니다: 《${work.title}》`);
  }
  const fileButton = () => `<label class="btn btn-secondary wb-file">정리한 파일 불러오기<input type="file" accept=".json,application/json" class="sr-file-input" data-file ${busy ? 'disabled' : ''}></label>`;

  /** One part as the AI understood it. A part whose answer broke off is asked for again in two halves. */
  async function ask1(target, part, { index, storyOnly }) {
    const get = async text => {
      const where = { index, total: target.total, known: GROUP_IDS.flatMap(g => target[g].slice(0, 25).map(e => e.name)) };
      const answer = await ask(storyOnly ? buildStoryPrompt(text, where) : buildReadPrompt(text, where), 'book');
      if (!answer) throw new Error('AI 설정이 꺼져 있습니다.');
      const story = checkStory(answer, index);
      if (!story) throw new Error('AI의 답이 비어 있습니다.');
      return { story, reads: storyOnly ? [] : [checkRead(answer, text, where.known)] };
    };
    try {
      return await get(part);
    } catch (err) {
      if (isRefused(err.message)) throw err;
      const halves = [];
      for (const half of splitNovel(part, Math.ceil(part.length / 2))) halves.push(await get(half));
      return { story: joinStories(halves.map(h => h.story), index), reads: halves.flatMap(h => h.reads) };
    }
  }

  /** Keeps the screen on while something long is read: a phone that sleeps stops it. */
  async function awake(run) {
    let lock = null;
    const hold = async () => { if (!document.hidden) lock = await navigator.wakeLock?.request('screen').catch(() => null); };
    await hold();
    document.addEventListener('visibilitychange', hold);
    try { return await run(); } finally {
      document.removeEventListener('visibilitychange', hold);
      lock?.release().catch(() => {});
    }
  }

  /** Reads a novel for about so much money: the style first, then who matters and what happens. */
  async function readWithin(target, won, spent = 0) {
    if (busy) return toast('다른 작업이 끝난 뒤에 눌러 주세요.');
    busy = 'within';
    stopping = false;
    work = target;
    visible();
    try {
      const text = cleanNovel(await loadText(target.id));
      if (!text) throw new Error('원고가 이 기기에 없습니다. 같은 소설을 다시 넣고 추출해 주세요.');
      const done = await awake(() => readFor(target, text, won, { ask: askMetered, save: () => saveWork(target), say: tell, stopped: () => stopping, isFinal: isRefused, spent }));
      busy = '';
      await onStyle(target);
      const got = `문체 ${done.styled}가지 · 인물 ${target.people.length} · 세력 ${target.factions.length} · 능력 ${target.skills.length}. AI 사용료 약 ${done.won.toLocaleString('ko-KR')}원`;
      tell(stopping ? `멈췄습니다. 여기까지 저장했습니다. ${got}` : target.paidFor >= won ? `다 뽑았습니다. ${got}` : `중간에 멈췄습니다. ${done.reason ? aiTrouble(done.reason).text : ''} 여기까지 저장했습니다. ${got}`);
    } catch (err) {
      busy = '';
      tell(`읽지 못했습니다. ${err.message}`);
    }
    await refresh();
    visible();
  }

  /** One entry in detail, from the places where it is told of. */
  async function detail(entry, where = group) {
    if (busy) return toast('다른 작업이 끝난 뒤에 눌러 주세요.');
    busy = 'detail';
    const target = work;
    visible();
    let failure = 'AI의 답을 읽지 못했습니다. 한 번 더 눌러 주세요.';
    let done = 0;
    try {
      const { answer } = await askMetered(buildDetailPrompt(where, [entry], cleanNovel(await loadText(target.id)), 9000), 'book');
      done = applyDetail(answer, where, [entry]);
      if (done) await saveWork(target);
    } catch (err) { failure = err.message; }
    busy = '';
    tell(done ? `${entry.name}의 설명을 자세히 채웠습니다.` : failure);
    await refresh();
    visible();
  }

  /** Reads every part that is not read yet, then makes one description out of what was gathered. Can be stopped and goes on later. */
  async function read(target) {
    if (busy) return toast('다른 작업이 끝난 뒤에 눌러 주세요.');
    busy = 'read';
    stopping = false;
    work = target;
    visible();
    try {
      const kept = await loadText(target.id);
      const text = cleanNovel(kept);
      if (text !== kept) {
        await saveText(target.id, text);
        Object.assign(target, { mark: textMark(text), size: text.length });
        startOver(target, text);
      }
      if (!text) throw new Error('원고가 이 기기에 없습니다. 같은 소설을 다시 넣고 추출하면 이어서 읽습니다.');
      const parts = partsOf(target, text);
      const left = unread(target);
      let failed = 0;
      let reason = '';
      const say = () => tell(`소설을 읽는 중 ${target.total - unread(target).length} / ${parts.length}조각 · 줄거리 ${target.story?.length || 0} · 인물 ${target.people.length} · 세력 ${target.factions.length} · 능력 ${target.skills.length}`);
      say();
      const reader = async () => {
        while (left.length && !stopping) {
          const next = left.shift();
          try {
            const { story, reads } = await ask1(target, parts[next.index], next);
            for (const found of reads) addRead(target, found, next.index);
            addStory(target, story);
            await saveWork(target);
            say();
          } catch (err) {
            failed++;
            reason = aiTrouble(err.message).text;
            if (failed >= 3 || isRefused(reason)) stopping = true; // the server is refusing, so asking on only costs time
          }
        }
      };
      await awake(() => Promise.all(Array.from({ length: AT_ONCE }, reader)));
      rankWork(target, text);
      await saveWork(target);
      if (isRead(target)) {
        dropGuesses(target);
        if (!target.outline && !stopping) {
          tell('전체 줄거리를 정리하는 중');
          target.outline = await ask(buildOutlinePrompt(target), 'book').then(checkOutline).catch(() => null);
          await saveWork(target);
        }
        const batches = untidy(target);
        for (const [i, batch] of batches.entries()) {
          if (stopping) break;
          tell(`설명을 정리하는 중 ${i + 1} / ${batches.length}`);
          await ask(buildTidyPrompt(batch), 'book').then(answer => applyTidy(answer, batch), () => {});
          await saveWork(target);
        }
      }
      const missing = unread(target).length;
      busy = '';
      tell(missing
        ? `${target.total}조각 가운데 ${target.total - missing}조각을 읽고 멈췄습니다.${reason ? ` ${reason}` : ''} ‘이어서 읽기’를 누르면 나머지를 읽습니다.`
        : !hasEntries(target) ? '끝까지 읽었지만 인물과 세력의 이름을 찾지 못했습니다. 원고의 글자가 깨져 보이지 않는지 확인하고 ‘처음부터 다시 읽기’를 눌러 주세요.'
        : `끝까지 읽었습니다. 인물 ${target.people.length} · 세력 ${target.factions.length} · 능력 ${target.skills.length}`);
    } catch (err) {
      busy = '';
      tell(`읽지 못했습니다. ${err.message}`);
    }
    await refresh();
    visible();
  }

  // ----- making entries one's own -----

  const canRemake = entry => entry.kind !== '단역' && !entry.mine;

  async function remake(entries, idea = '', { target = work, where = group, say = () => {} } = {}) {
    if (busy) return toast('다른 작업이 끝난 뒤에 눌러 주세요.');
    work = target;
    busy = 'remake';
    stopping = false;
    let done = 0;
    let bad = 0;
    let reason = '';
    const finished = new Set();
    visible();
    try {
      const text = await loadText(target.id);
      for (let i = 0; i < entries.length && !stopping; i += 4) {
        let batch = entries.slice(i, i + 4);
        tell(`새로 바꾸는 중 ${done} / ${entries.length}`);
        say(done);
        // A version that still shows the original gets one more try
        for (let round = 0; round < 2 && batch.length; round++) {
          const answer = await ask(buildRemakePrompt(target, where, batch, { idea }), 'plan').catch(err => { reason = err.message; return null; });
          for (const { entry, mine } of readRemake(answer, where, batch)) {
            const problems = remakeProblems(mine, entry, target, text);
            if (problems.length && !round) continue;
            entry.mine = { ...mine, problems };
            delete drafts[entry.id];
            finished.add(entry);
            done++;
            if (problems.length) bad++;
          }
          batch = round ? [] : batch.filter(e => !finished.has(e));
        }
        target.updatedAt = Date.now();
        await saveWork(target);
      }
    } catch (err) { reason = err.message; }
    busy = '';
    status = done ? `${done}개를 새로 바꿨습니다.${bad ? ` ${bad}개는 원작과 겹치는 곳이 있어 직접 고쳐야 합니다.` : ''}` : `바꾸지 못했습니다. ${reason || 'AI 설정을 확인해 주세요.'}`;
    await refresh();
    visible();
    return { done, bad, reason };
  }

  async function saveTyped(entry) {
    const draft = drafts[entry.id];
    if (!draft) return toast('바뀐 내용이 없습니다.');
    if (work.own) {
      for (const [key, value] of Object.entries(draft)) if (key !== 'name') { entry.text[key] = value.trim(); entry.edited = [...new Set([...(entry.edited || []), key])]; }
      entry.edited ||= [];
      if (draft.name?.trim() && draft.name.trim() !== entry.name) {
        entry.aliases = [...new Set([...entry.aliases, entry.name])];
        entry.name = draft.name.trim();
      }
    } else {
      const { name, ...text } = draft;
      const mine = { name: (name ?? entry.mine?.name ?? '').replace(/[,:]/g, ' ').trim(), text: { ...entry.mine?.text, ...Object.fromEntries(Object.entries(text).map(([k, v]) => [k, v.trim()])) } };
      if (!mine.name) return toast('새 이름을 먼저 적어 주세요.');
      entry.mine = { ...mine, problems: remakeProblems(mine, entry, work, await loadText(work.id)) };
    }
    delete drafts[entry.id];
    work.updatedAt = Date.now();
    await saveWork(work);
    render();
    toast(!work.own && entry.mine.problems.length ? '저장했습니다. 아직 원작과 겹치는 곳이 있습니다.' : '저장했습니다.');
  }

  /** Makes entries of several works one's own. picks: [{ workId, group, id }]. */
  async function remakePicks(picks, say) {
    const total = { done: 0, bad: 0, reason: '' };
    if (busy) return { ...total, reason: '다른 작업이 끝난 뒤에 눌러 주세요.' };
    await refresh();
    for (const id of works.map(w => w.id)) for (const where of GROUP_IDS) {
      const target = works.find(w => w.id === id); // every round reads the works anew
      const entries = target ? target[where].filter(e => picks.some(p => p.workId === id && p.group === where && p.id === e.id)) : [];
      if (!entries.length || total.stopped) continue;
      const { done, bad, reason } = await remake(entries, '', { target, where, say: n => say(total.done + n) });
      total.done += done; total.bad += bad; total.reason = reason || total.reason;
      total.stopped = stopping || isRefused(reason || '');
    }
    return total;
  }

  /** Writes anew only the fields of remade entries that still resemble the original. */
  async function freshPicks(picks, say = () => {}) {
    const total = { done: 0, reason: '' };
    if (busy) return { ...total, reason: '다른 작업이 끝난 뒤에 눌러 주세요.' };
    await refresh();
    busy = 'fresh';
    stopping = false;
    try {
      for (const target of works.filter(w => !w.own)) for (const where of GROUP_IDS) {
        const items = target[where].filter(e => picks.some(p => p.workId === target.id && p.group === where && p.id === e.id)).map(entry => ({ entry, like: likenessOf(target, where, entry) })).filter(i => canFreshen(i.like));
        const original = items.length ? await loadText(target.id) : '';
        for (let i = 0; i < items.length && !stopping; i += 4) {
          const batch = items.slice(i, i + 4);
          say(total.done);
          const answer = await ask(buildFreshPrompt(where, batch), 'plan').catch(err => { total.reason = err.message; return null; });
          if (!answer && isRefused(total.reason)) stopping = true;
          total.done += applyFresh(answer, where, batch);
          for (const { entry } of batch) { entry.mine.problems = remakeProblems(entry.mine, entry, target, original); delete drafts[entry.id]; }
          target.updatedAt = Date.now();
          await saveWork(target);
        }
      }
    } catch (err) { total.reason = err.message; }
    busy = '';
    await refresh();
    visible();
    return total;
  }

  /** Writes what a game left behind onto the people it belongs to. records: see livedOf. Returns their names. */
  async function keepRecords(records) {
    if (busy) throw new Error('busy');
    await refresh();
    const names = [];
    for (const target of works) {
      const before = names.length;
      for (const r of records) {
        const entry = target.people.find(e => r.key === `${target.id}/people/${e.id}`);
        if (entry && keepLived(entry, { ...r, at: Date.now() })) names.push(r.name);
      }
      if (names.length > before) await saveWork(target);
    }
    return names;
  }
  async function forgetRecord({ workId, group: where, id }, run) {
    if (busy) return toast('다른 작업이 끝난 뒤에 눌러 주세요.');
    await refresh();
    const target = works.find(w => w.id === workId);
    const entry = target?.[where].find(e => e.id === id);
    if (!entry?.lived) return;
    entry.lived = entry.lived.filter(l => l.run !== run);
    await saveWork(target);
  }

  /** Writes only the empty fields of the picked entries, in one's own novel or in one's own version. */
  async function fillPicks(picks, say = () => {}) {
    const total = { done: 0, bad: 0, reason: '' };
    if (busy) return { ...total, reason: '다른 작업이 끝난 뒤에 눌러 주세요.' };
    await refresh();
    busy = 'fill';
    stopping = false;
    try {
      for (const target of works) for (const where of GROUP_IDS) {
        const list = target[where].filter(e => (target.own || e.mine) && picks.some(p => p.workId === target.id && p.group === where && p.id === e.id));
        const shown = e => (e.mine ? { id: e.id, name: e.mine.name, kind: e.kind, text: e.mine.text } : { id: e.id, name: e.name, kind: e.kind, text: Object.fromEntries(GROUPS[where].fields.map(([key]) => [key, said(e, key)])) });
        const original = target.own || !list.length ? '' : await loadText(target.id);
        // What else belongs to the story, never with an original name of somebody else's novel
        const around = target.people.filter(e => target.own || e.mine).slice(0, 14).map(e => `- ${e.mine?.name || e.name}: ${(e.mine ? e.mine.text.title : said(e, 'title')) || e.kind}`);
        for (let i = 0; i < list.length && !stopping; i += 4) {
          const batch = list.slice(i, i + 4);
          say(total.done);
          const answer = await ask(buildFillPrompt(where, batch.map(shown), GROUPS[where].fields, { around }), 'plan').catch(err => { total.reason = err.message; return null; });
          if (!answer && isRefused(total.reason)) stopping = true;
          for (const { id, text } of readFill(answer, where, batch.map(shown))) {
            const entry = batch.find(e => e.id === id);
            if (entry.mine) {
              Object.assign(entry.mine.text, text);
              entry.mine.problems = target.own ? [] : remakeProblems(entry.mine, entry, target, original);
              if (entry.mine.problems.length) total.bad++;
            } else { Object.assign(entry.text, text); entry.edited = [...new Set([...(entry.edited || []), ...Object.keys(text)])]; }
            delete drafts[id];
            total.done++;
          }
          target.updatedAt = Date.now();
          await saveWork(target);
        }
      }
    } catch (err) { total.reason = err.message; }
    busy = '';
    await refresh();
    visible();
    return total;
  }

  /** The book of a novel that was filed before, or null. */
  async function find(text) {
    await refresh();
    return works.find(w => w.mark === textMark(cleanNovel(text))) || null;
  }

  // ----- the check before publishing -----

  /** True when nothing of somebody else's novel is in it. Otherwise shows what was found. */
  async function guard(value) {
    await refresh();
    const sources = [...moreSources()];
    for (const w of works.filter(w => !w.own)) sources.push({ title: w.title, names: ownNames(w), text: await loadText(w.id) });
    const found = findBorrowed(publicText(value), sources, loadPassed());
    if (!found.names.length && !found.runs.length) {
      // Names and sentences are clean, but somebody in it may still be the original in other words
      const all = publicText(value);
      const alike = works.filter(w => !w.own).flatMap(w => GROUP_IDS.flatMap(g => w[g].filter(e => e.mine?.name && findName(all, e.mine.name) >= 0).map(e => ({ name: e.mine.name, like: likenessOf(w, g, e) })))).filter(x => x.like?.level === 'high');
      if (alike.length && !confirm(`원작과 많이 닮은 설정이 들어 있습니다: ${alike.slice(0, 6).map(x => `${x.name} ${x.like.score}%`).join(', ')}. 창고에서 ‘닮은 칸만 다시 바꾸기’를 하고, 이미 쓴 글도 고친 뒤에 올리는 것이 좋습니다. 그래도 올릴까요?`)) return false;
      const missing = works.filter(w => !w.own && !texts.includes(w.id)).map(w => `《${w.title}》`);
      return !missing.length || confirm(`${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` 외 ${missing.length - 5}편` : ''}은 원고가 이 기기에 없어 이름만 비교했고, 똑같은 문장이 있는지는 보지 못했습니다. 그래도 올릴까요?`);
    }
    return new Promise(resolve => {
      const box = document.createElement('div');
      box.className = 'modal-backdrop wb-guard';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', '올리기 전에 고칠 곳');
      box.innerHTML = `<div class="modal"><h3>올리기 전에 고칠 곳이 있습니다</h3>
        <p class="field-help">참고용으로 읽은 소설과 겹치는 곳입니다. 아직 올리지 않았습니다.</p>
        ${found.runs.length ? `<h4>똑같은 문장 ${found.runs.length}곳</h4><p class="field-help">글에서 이 부분을 새로 써 주세요.</p><ul>${found.runs.slice(0, 12).map(r => `<li>“${esc(r.text.slice(0, 120))}”<small>${esc(r.title)}</small></li>`).join('')}</ul>` : ''}
        ${found.names.length ? `<h4>원작에 나온 이름 ${found.names.length}개</h4><p class="field-help">다른 이름으로 바꿔 주세요. 우연히 같은 흔한 말이면 표시해 주세요.</p><ul>${found.names.slice(0, 40).map(n => `<li><label><input type="checkbox" value="${esc(n.name)}"> 흔한 말</label> <b>${esc(n.name)}</b> <span>…${esc(n.sample)}…</span><small>${esc(n.title)}</small></li>`).join('')}</ul>` : ''}
        <p class="field-help">이 검사는 같은 이름과 같은 문장만 찾습니다. 줄거리나 인물이 원작과 비슷한지는 직접 살펴봐 주세요.</p>
        <div class="wb-tools"><button type="button" class="btn btn-primary" data-back>돌아가서 고치기</button>${found.runs.length || found.names.length > 40 ? '' : '<button type="button" class="btn btn-secondary" data-go disabled>표시했으니 올리기</button>'}</div></div>`;
      const boxes = [...box.querySelectorAll('input')];
      const go = box.querySelector('[data-go]');
      const close = answer => {
        const words = boxes.filter(b => b.checked).map(b => b.value);
        if (words.length) localStorage.setItem(PASSED_KEY, JSON.stringify([...new Set([...loadPassed(), ...words])].slice(-300)));
        box.remove();
        resolve(answer);
      };
      box.addEventListener('change', () => { if (go) go.disabled = !boxes.every(b => b.checked); });
      box.querySelector('[data-back]').addEventListener('click', () => close(false));
      go?.addEventListener('click', () => close(true));
      box.addEventListener('keydown', e => { if (e.key === 'Escape') close(false); });
      document.body.append(box);
      box.querySelector('[data-back]').focus();
    });
  }

  // ----- screen -----

  /** The story: the whole of it, then what happens in each part. */
  function storyHtml() {
    const { outline, story = [] } = work;
    if (!story.length && !outline && !work.skim?.notes.length) return `<p class="omen-box">줄거리가 아직 없습니다. ${busy ? '읽는 중입니다.' : '위의 읽기 버튼을 누르면 부분마다 무슨 일이 일어났는지 정리합니다.'}</p>`;
    const row = (label, text) => `<div class="wb-row"><b>${label}</b><p>${esc(text)}</p></div>`;
    return `<div class="wb-story">
      ${outline ? `<h4>전체 줄거리</h4>${OUTLINE_FIELDS.filter(([key]) => outline[key]).map(([key, label]) => row(label, outline[key])).join('')}`
    : isRead(work) && !busy && texts.includes(work.id) ? '<p><button type="button" class="btn btn-secondary" data-read>전체 줄거리 정리하기 (AI 1번)</button></p>' : ''}
      ${!story.length && work.skim?.notes.length ? `<h4>훑어 읽은 줄거리 ${work.skim.notes.length}부분</h4>${work.skim.notes.map(n => `<details><summary><b>${esc(n.title)}</b><span>${esc(n.summary.slice(0, 90))}…</span></summary>${row('줄거리', n.summary)}</details>`).join('')}` : `<h4>부분별 줄거리 ${story.length} / ${work.total}</h4>`}
      ${story.map(s => `<details ${story.length === 1 ? 'open' : ''}><summary><b>${s.part + 1}. ${esc(s.title)}</b><span>${esc(s.summary.slice(0, 90))}…</span></summary>
        ${row('줄거리', s.summary)}
        ${s.events.length ? `<div class="wb-row"><b>사건</b><ol>${s.events.map(e => `<li>${esc(e.what)}${e.why ? `<small>까닭: ${esc(e.why)}</small>` : ''}${e.result ? `<small>결과: ${esc(e.result)}</small>` : ''}</li>`).join('')}</ol></div>` : ''}
        ${SCENE_FIELDS.filter(([key]) => s[key]).map(([key, label]) => row(label, s[key])).join('')}</details>`).join('')}</div>`;
  }

  const byKind = list => GROUPS[group].kinds.map(kind => [kind, list.filter(e => e.kind === kind)]).filter(([, l]) => l.length);

  function entryHtml(entry) {
    const { fields } = GROUPS[group];
    const draft = drafts[entry.id] || {};
    const links = related(work, entry);
    const like = likenessOf(work, group, entry);
    const area = (key, label, value) => `<textarea data-field="${key}" rows="3" aria-label="${esc(label)}">${esc(draft[key] ?? value)}</textarea>`;
    const nameBox = value => `<input type="text" data-field="name" aria-label="이름" value="${esc(draft.name ?? value)}">`;
    const rows = work.own
      ? fields.map(([key, label]) => `<div class="wb-row"><b>${label}</b>${area(key, label, said(entry, key))}</div>`)
      : fields.filter(([key]) => said(entry, key) || entry.mine || drafts[entry.id]).map(([key, label]) => `<div class="wb-row ${entry.mine || drafts[entry.id] ? 'wb-two' : ''}"><b>${label}</b><p>${esc(said(entry, key)) || '<i>원고에 없음</i>'}</p>${entry.mine || drafts[entry.id] ? area(key, `새 ${label}`, entry.mine?.text[key] || '') : ''}</div>`);
    const both = !work.own && (entry.mine || drafts[entry.id]);
    return `<button type="button" class="pill-btn wb-back" data-list>목록으로</button>
      <h4>${esc(entry.name)} <small>${entry.kind}</small></h4>
      <p class="field-help">${entry.aliases.length ? `다른 이름: ${esc(entry.aliases.join(', '))} · ` : ''}${entry.count.toLocaleString('ko-KR')}번 나옴 · 처음 나온 곳: 앞에서 ${entry.first}%</p>
      ${links.length ? `<p class="wb-links">이어진 항목 ${links.slice(0, 14).map(l => `<button type="button" class="pill-btn" data-go-group="${l.group}" data-go-entry="${l.entry.id}">${esc(l.entry.name)}</button>`).join('')}</p>` : ''}
      ${entry.mine?.problems?.length ? `<p class="omen-box wb-warn">${entry.mine.problems.map(esc).join('<br>')}<br>고치기 전에는 글쓰기에 넣지 않습니다.</p>` : ''}
      ${like ? `<p class="vault-like like-${like.level}"><b>원작과 닮음 ${like.score}%</b> ${LEVELS[like.level]}${like.other ? ` · 원작의 다른 인물 ‘${esc(like.other)}’와 닮음` : ''}${like.level !== 'low' && like.name ? ' · 이름이 원작과 비슷합니다' : ''}<br><small>참고용 점수입니다. 줄거리까지 견주지는 않습니다.</small>${canFreshen(like) ? `<br><button type="button" class="pill-btn" data-fresh ${busy ? 'disabled' : ''}>닮은 칸만 다시 바꾸기: ${like.fields.map(f => esc(f.label)).join(', ')}</button>` : ''}</p>` : ''}
      ${both ? '<div class="wb-row wb-two wb-heads"><span></span><strong>원래 (나만 봄)</strong><strong>내 것</strong></div>' : ''}
      ${both ? `<div class="wb-row wb-two"><b>이름</b><p>${esc(entry.name)}</p>${nameBox(entry.mine?.name || '')}</div>` : work.own ? `<div class="wb-row"><b>이름</b>${nameBox(entry.name)}</div>` : ''}
      ${rows.join('') || '<p class="field-help">설명이 아직 없습니다. 끝까지 읽으면 채워집니다.</p>'}
      ${!entry.deep && texts.includes(work.id) ? `<button type="button" class="pill-btn" data-detail ${busy ? 'disabled' : ''}>원고에서 자세히 뽑기 (약 10원)</button>` : ''}
      <div class="wb-tools">
        ${work.own ? '' : `<input type="text" class="free-input" data-idea aria-label="바꿀 때 넣을 내 생각" placeholder="바꿀 때 넣을 내 생각 (안 써도 됩니다)"><button type="button" class="btn ${entry.mine ? 'btn-secondary' : 'btn-primary'}" data-remake ${busy ? 'disabled' : ''}>${entry.mine ? '다시 바꾸기' : '내 것으로 바꾸기'}</button>`}
        ${work.own || both ? `<button type="button" class="btn btn-primary" data-save>저장</button>` : '<button type="button" class="btn btn-secondary" data-write>직접 쓰기</button>'}
      </div>`;
  }

  function render() {
    if (!work || !works.some(w => w.id === work.id)) work = works[0] || null;
    else work = busy ? work : works.find(w => w.id === work.id);
    if (!work) {
      body.innerHTML = '<p class="omen-box">아직 읽은 소설이 없습니다. 서재의 ‘1. 페르소나’에서 소설을 넣고 추출하면 여기에 인물, 세력, 능력이 정리됩니다.</p>' + `<div class="wb-tools">${fileButton()}</div>`;
      return;
    }
    const tells = group === 'story';
    const entry = tells ? null : work[group].find(e => e.id === openId);
    const left = unread(work).length;
    const ready = GROUP_IDS.reduce((sum, g) => sum + usable(work, g).length, 0);
    const toRemake = work.own || tells ? [] : work[group].filter(canRemake);
    const scroll = body.querySelector('.wb-list')?.scrollTop || 0;
    body.innerHTML = `
      <div class="wb-top">
        <select data-work aria-label="작품 고르기" ${busy ? 'disabled' : ''}>${works.map(w => `<option value="${w.id}" ${w.id === work.id ? 'selected' : ''}>${esc(w.title)}${w.own ? '' : ' (참고용)'}</option>`).join('')}</select>
        <label><input type="checkbox" data-own ${work.own ? 'checked' : ''} ${busy ? 'disabled' : ''}> 내가 쓴 소설입니다</label>
        <button type="button" class="pill-btn" data-remove ${busy ? 'disabled' : ''}>작품 지우기</button>
      </div>
      <p class="field-help">${work.own ? '본인이 쓴 소설이라 그대로 글쓰기에 쓸 수 있습니다.' : '참고용입니다. 원래 내용은 나만 보고, 글쓰기에는 ‘내 것’으로 바꾼 것만 들어갑니다.'} ${left && left === work.total && work.skim?.done.length ? `전체 ${work.size.toLocaleString('ko-KR')}자 가운데 약 ${Math.round((work.skim.done.length / work.skim.total) * 100)}%를 고르게 훑고, 주요 항목은 자세히 정리했습니다.` : left ? `전체 ${work.size.toLocaleString('ko-KR')}자를 ${work.total}조각으로 나눠 ${work.total - left}조각까지 정밀하게 읽었습니다.` : `전체 ${work.size.toLocaleString('ko-KR')}자를 모두 읽었습니다.`}</p>
      <div class="wb-tools">
        ${busy ? '<button type="button" class="btn btn-secondary" data-stop>멈추기</button>' : isFromFile(work) ? '<span class="field-help">정리한 파일에서 불러온 작품입니다.</span>' : left && !texts.includes(work.id) ? '<span class="field-help">원고는 넣은 기기에만 있습니다. 여기서 이어 읽으려면 같은 소설을 다시 넣고 추출하세요.</span>' : left ? `<button type="button" class="btn btn-secondary" data-read>${left < work.total ? '이어서 읽기' : work.done.length ? '줄거리 읽기' : '끝까지 읽기'} (약 ${readingCost((work.size * left) / work.total).toLocaleString('ko-KR')}원)</button>` : ''}
        ${!busy && texts.includes(work.id) ? Object.keys(BUDGETS).map(Number).filter(won => won > (work.paidFor || 0) && (won === 500 || !work.paidFor)).map(won => `<button type="button" class="btn ${won === 500 ? 'btn-primary' : 'btn-secondary'}" data-within="${won}">${won}원 안에서 뽑기</button>`).join('') : ''}
        ${!busy && work.done.length && texts.includes(work.id) && !left ? '<button type="button" class="btn btn-secondary" data-again>처음부터 다시 읽기</button>' : ''}
        ${!busy && toRemake.length ? `<button type="button" class="btn btn-secondary" data-remake-all>${GROUPS[group].label} ${Math.min(20, toRemake.length)}개 내 것으로 바꾸기</button>` : ''}
        ${ready ? `<button type="button" class="btn btn-primary" data-use>글쓰기에 넣기 (${ready}개)</button>` : ''}
        ${busy ? '' : fileButton()}
      </div>
      <p class="field-help" data-status role="status">${esc(status)}</p>
      <div class="wb-tabs" role="group" aria-label="볼 것"><button type="button" class="pill-btn ${tells ? 'active-ai' : ''}" data-group="story" aria-pressed="${tells}">줄거리 ${work.story?.length || work.skim?.notes.length || 0}</button>${GROUP_IDS.map(g => `<button type="button" class="pill-btn ${g === group ? 'active-ai' : ''}" data-group="${g}" aria-pressed="${g === group}">${GROUPS[g].label} ${work[g].length}</button>`).join('')}</div>
      ${tells ? storyHtml() : `<div class="wb-desk ${entry ? 'wb-has-entry' : ''}">
        <div class="wb-list">${byKind(work[group]).map(([kind, list]) => `<h4>${kind} ${list.length}</h4>${list.map(e => `<button type="button" data-entry="${e.id}" class="${e === entry ? 'on' : ''}"><b>${esc(e.name)}</b>${e.mine ? `<span class="wb-mine">${e.mine.problems?.length ? '고칠 곳 있음' : `내 것: ${esc(e.mine.name)}`}</span>` : ''}<span>${esc((said(e, GROUPS[group].fields[0][0]) || said(e, GROUPS[group].fields[1][0])).slice(0, 48))}</span></button>`).join('')}`).join('') || '<p class="field-help">아직 찾은 것이 없습니다.</p>'}</div>
        <div class="wb-entry">${entry ? entryHtml(entry) : '<p class="field-help">왼쪽에서 하나를 고르면 자세한 설명이 나옵니다.</p>'}</div>
      </div>`}`;
    if (!tells) body.querySelector('.wb-list').scrollTop = scroll;
  }

  body.addEventListener('input', e => {
    const key = e.target.dataset.field;
    if (key) (drafts[openId] ||= {})[key] = e.target.value;
  });
  body.addEventListener('change', async e => {
    if (e.target.matches('[data-file]')) { const [chosen] = e.target.files; e.target.value = ''; if (chosen) await bringIn(chosen); return; }
    if (e.target.matches('[data-work]')) { work = works.find(w => w.id === e.target.value); openId = null; status = ''; clearDrafts(); render(); }
    if (e.target.matches('[data-own]')) {
      if (e.target.checked && !confirm('본인이 직접 쓴 소설이 맞습니까? 맞으면 원래 내용이 글쓰기에 그대로 들어가고, 올리기 전 검사에서도 빠집니다.')) { e.target.checked = false; return; }
      work.own = e.target.checked;
      clearDrafts();
      await saveWork(work);
      render();
    }
  });
  const clearDrafts = () => { for (const key of Object.keys(drafts)) delete drafts[key]; };

  body.addEventListener('click', async e => {
    const btn = e.target.closest('button');
    if (!btn || !work) return;
    const d = btn.dataset;
    const entry = work[group]?.find(x => x.id === openId);
    if (d.group) { group = d.group; openId = null; render(); }
    else if (d.entry || d.goEntry) {
      group = d.goGroup || group;
      openId = d.entry || d.goEntry;
      render();
      body.querySelector('.wb-entry').scrollTop = 0;
      if (matchMedia('(max-width: 760px)').matches) body.querySelector('.wb-entry').scrollIntoView({ block: 'start' });
    } else if ('list' in d) { openId = null; render(); }
    else if ('stop' in d) { stopping = true; btn.disabled = true; tell('지금 하던 것까지만 하고 멈춥니다.'); }
    else if ('read' in d) read(work);
    else if ('again' in d) {
      const text = await loadText(work.id);
      if (!confirm(`처음부터 더 자세히 다시 읽을까요? AI를 약 ${splitNovel(text).length}번 씁니다(어림잡아 ${readingCost(text.length)}원). 전에 뽑은 설명은 지우고 새로 씁니다. ‘내 것’으로 바꾼 것은 남습니다. 전에 원래 설명을 직접 고쳤다면 그 글은 사라집니다.`)) return;
      startOver(work, text);
      await saveWork(work);
      read(work);
    }
    else if (d.within) {
      const cost = budgetEstimate(work.size, Number(d.within));
      if (confirm(`문체를 먼저 뽑고, 소설의 약 ${cost.share}%를 훑은 뒤 주요 인물과 세력을 자세히 정리합니다. AI 사용료는 약 ${cost.won}원입니다. 시작할까요?`)) readWithin(work, Number(d.within));
    }
    else if ('detail' in d) detail(entry);
    else if ('write' in d) { drafts[entry.id] = {}; render(); }
    else if ('save' in d) saveTyped(entry);
    else if ('fresh' in d) {
      if (!confirm('원작과 닮은 칸만 AI가 새로 쓸까요? 나머지 칸은 그대로 둡니다. 저장하지 않은 고침은 사라집니다.')) return;
      const doing = freshPicks([{ workId: work.id, group, id: openId }]);
      render();
      const { done, reason } = await doing;
      toast(done ? '닮은 칸을 다시 바꿨습니다.' : reason || '더 다른 내용이 나오지 않았습니다. 다시 누르거나 직접 고쳐 주세요.');
    }
    else if ('remake' in d) {
      if (drafts[entry.id] && Object.keys(drafts[entry.id]).length && !confirm('저장하지 않은 글이 있습니다. 새로 바꿀까요?')) return;
      const idea = body.querySelector('[data-idea]').value.trim();
      remake([entry], idea);
    } else if ('remakeAll' in d) {
      const list = work[group].filter(canRemake).slice(0, 20);
      if (confirm(`${list.length}개를 새로 바꿀까요? AI를 약 ${Math.ceil(list.length / 4)}번 씁니다. 바꾼 뒤에 하나씩 고칠 수 있습니다.`)) remake(list);
    } else if ('use' in d) {
      const ready = forWriting(work);
      await onUse(ready, work);
    } else if ('remove' in d) {
      if (!confirm(`《${work.title}》의 도감과 저장된 원고를 지울까요? 같은 Google 계정을 쓰는 다른 기기에서도 사라지며, 되돌릴 수 없습니다. 지우면 올리기 전 검사에서도 이 소설과 비교할 수 없습니다.`)) return;
      await removeWork(work.id);
      work = null; openId = null; status = '';
      await refresh();
      render();
    }
  });

  async function open({ show } = {}) {
    try { await refresh(); } catch { return toast('이 브라우저에서는 작품 도감을 저장할 수 없습니다.'); }
    if (show) { group = show.group; openId = show.id || null; work = works.find(w => w.id === show.work) || work; }
    modal.classList.remove('hidden');
    render();
  }

  /** Shows what came from another device, unless something is being typed. */
  async function reload() {
    if (busy) return;
    await refresh();
    if (work) work = works.find(w => w.id === work.id) || null;
    if (!Object.keys(drafts).length) visible();
  }

  return { file, find, readWithin, remakePicks, fillPicks, freshPicks, keepRecords, forgetRecord, read, open, guard, reload, stop: () => { stopping = true; }, isBusy: () => Boolean(busy), list: async () => { await refresh(); return works; } };
}

/** The powers found in novels, for the ability book. They are never drawn in the game. */
export async function workSkillsHtml() {
  const works = (await listWorks().catch(() => [])).filter(w => w.skills.length);
  if (!works.length) return '';
  return `<h4>작품 속 능력</h4><p class="field-help">내가 읽힌 소설에서 찾은 무공, 무기, 신조입니다. 나만 보며, 게임에서 뽑히지 않습니다.</p>
    ${works.map(w => `<details class="sb-kind"><summary><strong>${esc(w.title)}</strong> ${w.skills.length}가지${w.own ? '' : ' · 참고용'}</summary>
      ${GROUPS.skills.kinds.map(kind => [kind, w.skills.filter(s => s.kind === kind)]).filter(([, l]) => l.length).map(([kind, list]) => `<p class="field-help">${kind} ${list.length}</p><div class="sb-grid">${list.map(s => `<details class="sb-entry"><summary>${esc(s.name)}</summary><p>${GROUPS.skills.fields.map(([key, label]) => [label, said(s, key)]).filter(([, v]) => v).map(([label, v]) => `<b>${label}</b> ${esc(v)}`).join('<br>') || '설명 없음'}${s.mine ? `<br><b>내 것</b> ${esc(s.mine.name)}` : ''}</p><button type="button" class="pill-btn" data-work-skill="${s.id}" data-work-id="${w.id}">작품 도감에서 보기</button></details>`).join('')}</div>`).join('')}</details>`).join('')}`;
}
