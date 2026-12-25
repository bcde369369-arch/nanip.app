// The planning step's "fill from my note" box: reads the note, fills blank fields, and can undo.
import { NOTE_LIMIT, PLAN_KEYS, buildPlanPrompt, readPlanAnswer } from './core/planNote.js?v=1.1.0';
import { importNovelFile } from './core/novelImporter.js?v=1.3.3';

const FIELD_IDS = {
  title: 'studioTitle', genre: 'studioGenre', premise: 'studioPremise', regions: 'studioRegions',
  factions: 'studioFactions', npcs: 'studioNpcs', fate: 'studioFate', rules: 'studioRules'
};
const DEFAULT_GENRE = 'fantasy|OMNIVERSE';
const KEY = 'nanip_plan_note_v1';
const WAIT_MS = 60000;

/**
 * ask(prompts) returns the AI's answer as an object, or null when no AI is set up.
 * scope() is 'new' for an unpublished work, 'scenario', or a published world's id. Only 'new' keeps its fields here.
 */
export function createPlanNote({ ask, scope, toast, onFilled }) {
  const $ = id => document.getElementById(id);
  const field = key => $(FIELD_IDS[key]);
  const pane = $('planPane');
  const note = $('planNote');
  const fillBtn = $('planFillBtn');
  const undoBtn = $('planUndoBtn');
  const genres = [...field('genre').options].map(o => ({ value: o.value, label: o.textContent }));
  let marks = {};
  let undo = [];
  let genreChosen = false;
  note.maxLength = NOTE_LIMIT;

  const usedKeys = () => (scope() === 'scenario' ? ['title', 'premise'] : PLAN_KEYS);
  const isBlank = key => (key === 'genre' ? !genreChosen && field(key).value === DEFAULT_GENRE : !field(key).value.trim());
  const values = () => Object.fromEntries(PLAN_KEYS.map(key => [key, field(key).value]));
  const readAll = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  };

  function save() {
    const all = readAll();
    const kept = { note: note.value, marks, genreChosen, ...(scope() === 'new' ? { fields: values() } : {}) };
    if (note.value.trim() || scope() === 'new') all[scope()] = kept;
    else delete all[scope()];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { toast('이 브라우저에 기획을 저장하지 못했습니다. 저장 공간을 확인해 주세요.'); }
  }

  function render() {
    pane.classList.toggle('has-note', Boolean(note.value.trim()));
    pane.classList.toggle('for-scenario', scope() === 'scenario');
    undoBtn.classList.toggle('hidden', !undo.length);
    $('planNoteCount').textContent = `${note.value.length.toLocaleString()} / ${NOTE_LIMIT.toLocaleString()}자`;
    for (const el of pane.querySelectorAll('[data-plan-mark]')) {
      const key = el.dataset.planMark;
      const mark = marks[key];
      const names = Array.isArray(mark) ? mark.filter(name => field(key).value.includes(name)) : [];
      const suggested = mark === true || names.length > 0;
      el.classList.toggle('suggested', suggested);
      el.textContent = mark === undefined ? '' : names.length ? `AI 제안: ${names.join(', ')}` : mark === true ? 'AI 제안: 글에 없는 내용이 들어 있습니다.' : '내 글에서 정리했습니다.';
    }
  }

  function snapshot() {
    undo.push({ fields: values(), marks, genreChosen });
    if (undo.length > 10) undo.shift();
  }

  function restore(state) {
    for (const key of PLAN_KEYS) if (state.fields?.[key] !== undefined) field(key).value = state.fields[key];
    marks = state.marks || {};
    genreChosen = Boolean(state.genreChosen);
  }

  /** Call after the fields were loaded. */
  function open() {
    const kept = readAll()[scope()];
    undo = [];
    marks = {};
    genreChosen = scope() !== 'new';
    note.value = kept?.note || '';
    if (kept) restore(kept);
    $('planNoteBox').open = !field('title').value.trim();
    render();
  }

  /** Runs a change made by another tool so that it can be undone here too. */
  function change(apply) {
    snapshot();
    apply();
    marks = {};
    genreChosen = true;
    save();
    render();
  }

  async function fill(wanted, btn, previous = '') {
    const text = note.value.trim();
    if (text.length < 10) return toast('먼저 이야기를 한 줄 이상 써 주세요.');
    if (!wanted.length) return toast('비어 있는 칸이 없습니다. 바꾸고 싶은 칸의 ‘다시 채우기’를 눌러 주세요.');
    const before = values();
    const label = btn.textContent;
    const buttons = [fillBtn, ...pane.querySelectorAll('[data-refill]')];
    buttons.forEach(b => { b.disabled = true; });
    btn.textContent = '채우는 중…';
    let timer;
    try {
      const kept = Object.fromEntries(usedKeys().filter(key => !isBlank(key)).map(key => [key, field(key).value.trim()]));
      const answer = await Promise.race([
        ask(buildPlanPrompt(text, { wanted, kept, previous, genres })),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('AI가 1분 넘게 답하지 않았습니다')), WAIT_MS); })
      ]);
      if (!answer) return toast('AI가 꺼져 있습니다. 위쪽 AI 설정에서 ‘실시간 AI’를 켜 주세요.');
      const plan = readPlanAnswer(answer, text, { wanted, genres });
      // Anything typed while waiting is the writer's and stays
      const keys = Object.keys(plan.values).filter(key => field(key).value === before[key] && plan.values[key] !== previous);
      if (!keys.length) return toast('AI가 새로운 답을 주지 않았습니다. 한 번 더 눌러 주세요.');
      snapshot();
      marks = { ...marks };
      for (const key of keys) {
        field(key).value = plan.values[key];
        marks[key] = plan.invented[key];
        if (key === 'genre') genreChosen = true;
      }
      save();
      onFilled();
      toast(`${keys.length}개 칸을 채웠습니다. 마음에 들지 않는 곳은 바로 고치세요.`);
    } catch (err) {
      toast(`채우지 못했습니다. 적어 둔 내용은 그대로입니다. (${err.message})`);
    } finally {
      clearTimeout(timer);
      buttons.forEach(b => { b.disabled = false; });
      btn.textContent = label;
      render();
    }
  }

  async function readFile(file) {
    if (!file) return;
    if (!/\.(txt|md|html?|zip|epub|rar)$/i.test(file.name)) return toast('글 파일(.txt, .md)만 넣을 수 있습니다. 한글이나 워드 글은 복사해서 붙여 넣어 주세요.');
    try {
      const { text } = await importNovelFile(file);
      if (note.value.trim() && !confirm('지금 적어 둔 글을 이 파일의 글로 바꿀까요?')) return;
      note.value = text.slice(0, NOTE_LIMIT);
      $('planNoteBox').open = true;
      save();
      render();
      toast(text.length > NOTE_LIMIT ? `글이 길어 앞 ${NOTE_LIMIT.toLocaleString()}자만 넣었습니다. 소설 전체는 ‘1. 페르소나’에 넣어 주세요.` : '글을 넣었습니다. ‘AI로 채우기’를 눌러 주세요.');
    } catch (err) {
      toast(err.message);
    }
  }

  fillBtn.addEventListener('click', () => fill(usedKeys().filter(isBlank), fillBtn));
  pane.addEventListener('click', e => {
    const btn = e.target.closest('[data-refill]');
    if (btn) fill([btn.dataset.refill], btn, isBlank(btn.dataset.refill) ? '' : field(btn.dataset.refill).value);
  });
  undoBtn.addEventListener('click', () => {
    if (fillBtn.disabled) return;
    restore(undo.pop());
    save();
    render();
    onFilled();
    toast('채우기 전으로 되돌렸습니다.');
  });
  pane.addEventListener('input', e => {
    const key = PLAN_KEYS.find(k => field(k) === e.target);
    if (key === 'genre') genreChosen = true;
    // A text the writer changed is the writer's; in a list, each name keeps its own mark
    if (key && !Array.isArray(marks[key])) delete marks[key];
    save();
    render();
    if (e.target === note && note.value.length >= NOTE_LIMIT) toast(`${NOTE_LIMIT.toLocaleString()}자까지만 넣을 수 있습니다. 넘친 뒷부분은 들어가지 않았습니다.`);
  });
  $('planNoteFile').addEventListener('change', async e => {
    await readFile(e.target.files[0]);
    e.target.value = '';
  });
  const box = $('planNoteBox');
  const hasFile = e => e.dataTransfer?.types.includes('Files');
  for (const type of ['dragenter', 'dragover']) box.addEventListener(type, e => {
    if (!hasFile(e)) return;
    e.preventDefault();
    box.classList.add('dropping');
  });
  box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('dropping'); });
  box.addEventListener('drop', e => {
    box.classList.remove('dropping');
    if (!hasFile(e)) return;
    e.preventDefault();
    readFile(e.dataTransfer.files[0]);
  });

  /** Forgets the unpublished plan, once it has become a published work. */
  const forget = () => {
    const all = readAll();
    delete all.new;
    localStorage.setItem(KEY, JSON.stringify(all));
  };

  return { open, change, forget };
}
