// The news read like a book: a dark page, one sentence after another, a low sound beneath. When a story has no more to tell yet, the next one begins,
// and after the last the fronts go on by themselves. Only draws; what is told comes from core/tales.js and core/frontLine.js.
import { liveFeed } from './core/openWorld.js?v=1.132.0';
import { RATE } from './core/realClock.js?v=1.1.0';
import { toldBy } from './core/tales.js?v=1.4.0';
import { playStatic, startAmbience, stopAmbience } from './diceFx.js?v=1.6.0';

export const TALE_KINDS = { siege: '무너지는 도시', beast: '괴수 곁에서', still: '이상한 일', record: '발견된 기록' };
const READ = 'nanip-tales-read';
const SOUND = 'nanip-tales-sound';
const get = (key, other) => { try { return localStorage.getItem(key) ?? other; } catch { return other; } };
const set = (key, value) => { try { localStorage.setItem(key, value); } catch { /* It holds for this visit only */ } };
const allRead = () => { try { return JSON.parse(get(READ, '{}')) || {}; } catch { return {}; } };
const keyOf = (open, t) => `${open.seed}:${t.tale.i}`;
/** How many scenes of a story were read on this device. */
export const readOf = (open, t) => allRead()[keyOf(open, t)] || 0;
export const isNew = (open, t) => readOf(open, t) < t.scenes.length;
function markRead(open, t, n) {
  const all = allRead();
  delete all[keyOf(open, t)];
  set(READ, JSON.stringify(Object.fromEntries([...Object.entries(all), [keyOf(open, t), n]].slice(-60))));
}
/** When the next scene comes, in the time of the real world. */
export function nextWords(t, now) {
  if (t.isOver) return t.kind === 'record' ? '기록은 여기까지입니다.' : '끝';
  if (t.next === null) return '다음 장면은 도시의 운명이 정해질 때 옵니다.';
  const minutes = Math.max(1, Math.round((t.next - now) / RATE * 60));
  return `다음 ${t.kind === 'record' ? '조각은' : '장면은'} 현실로 약 ${minutes < 60 ? `${Math.ceil(minutes / 5) * 5}분` : `${Math.round(minutes / 60)}시간`} 뒤`;
}

let close = null;
/** Opens the page. `first`: the number of the story to begin with, or null for what is new. */
export function openReading({ stateOf, nowOf, escapeHtml, first = null, onClose = () => {} }) {
  close?.();
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before = document.activeElement;
  const room = document.createElement('div');
  room.className = 'reading';
  room.setAttribute('role', 'dialog');
  room.setAttribute('aria-modal', 'true');
  room.setAttribute('aria-label', '읽는 화면');
  room.innerHTML = `<div class="reading-back" aria-hidden="true"></div>
    <header><span class="reading-kind"></span><div><button type="button" data-sound></button><button type="button" data-pause>멈춤</button><button type="button" data-skip>다음 이야기</button><button type="button" data-close aria-label="닫기">×</button></div></header>
    <main tabindex="0"><div class="reading-page"></div></main>
    <p class="reading-foot">화면을 누르면 다음 문장으로 넘어갑니다.</p>`;
  document.body.append(room);
  document.body.classList.add('is-reading');
  const page = room.querySelector('.reading-page');
  const main = room.querySelector('main');
  const back = room.querySelector('.reading-back');
  const kind = room.querySelector('.reading-kind');
  const open = () => stateOf().story.open;
  let timer = null;
  let isPaused = false;
  let queue = []; // [{ html, wait, run }]
  let since = nowOf() - 1.5;
  let isFront = false;
  const done = new Set();

  const picture = name => { back.style.backgroundImage = `url("/assets/tale/${name}.webp?v=1")`; back.classList.remove('is-in'); void back.offsetWidth; back.classList.add('is-in'); };
  const waitFor = text => 1500 + text.length * 75;
  const line = (text, name = '') => ({ html: `<p class="reading-line ${name}">${escapeHtml(text)}</p>`, wait: waitFor(text) });
  /** All of one story that is told: from where the reader stopped, or from the start. */
  function tell(t) {
    done.add(t.tale.i);
    isFront = false;
    const read = readOf(open(), t);
    const from = read < t.scenes.length ? read : 0;
    const scenes = t.scenes.slice(from);
    queue = [{ run: () => { page.innerHTML = ''; picture(t.kind); kind.textContent = `${t.form || TALE_KINDS[t.kind]} · ${t.city}`; }, html: `<h2>${escapeHtml(t.title)}</h2>${from ? `<p class="reading-note">${from}번째 ${t.kind === 'record' ? '조각' : '장면'}까지 읽었습니다. 이어집니다.</p>` : ''}`, wait: 2200 }];
    for (const s of scenes) {
      queue.push({ html: `<p class="reading-mark${s.isEnd ? ' is-end' : ''}">${s.isEnd ? '마지막' : s.n}</p>`, wait: 900, run: () => { if (t.kind !== 'still') playStatic(); } });
      s.lines.forEach((text, i) => queue.push({ ...line(text), after: i === s.lines.length - 1 ? () => markRead(open(), t, s.n) : null, more: i === s.lines.length - 1 ? 1200 : 0 }));
    }
    queue.push({ html: `<p class="reading-note">${escapeHtml(nextWords(t, nowOf()))}</p>`, wait: 4500 });
  }
  /** What to read when nothing is left: another story with something new, one not opened yet in this sitting, or the fronts. */
  function onwards() {
    const list = toldBy(open(), nowOf());
    const t = list.find(x => isNew(open(), x) && (!done.has(x.tale.i) || isFront));
    if (t) { tell(t); return; }
    if (!isFront) {
      isFront = true;
      queue = [{ run: () => { page.innerHTML = ''; picture('siege'); kind.textContent = '전선에서'; }, html: '<h2>지금, 전선에서</h2><p class="reading-note">새 장면이 오면 이야기로 돌아갑니다.</p>', wait: 2600 }];
    }
    const news = liveFeed(stateOf(), since, nowOf());
    since = Math.max(since, ...news.map(x => x.at));
    for (const x of news.slice(-8)) queue.push({ html: `<p class="reading-line is-front">${x.city ? `<b>${escapeHtml(x.city)}</b> ` : ''}${escapeHtml(x.t)}</p>`, wait: waitFor(x.t) + 1200 });
    if (!queue.length) queue.push({ html: '', wait: 4000 });
  }
  function step() {
    clearTimeout(timer);
    if (!room.isConnected) return;
    if (!queue.length) onwards();
    const x = queue.shift();
    x.run?.();
    if (x.html) {
      for (const old of page.children) old.classList.add('is-past');
      page.insertAdjacentHTML('beforeend', x.html);
      while (page.children.length > 80) page.firstChild.remove();
      page.lastElementChild.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
    }
    x.after?.();
    if (!isPaused) timer = setTimeout(step, x.wait + (x.more || 0));
  }
  const sound = room.querySelector('[data-sound]');
  const hear = isOn => { set(SOUND, isOn ? 'on' : 'off'); sound.textContent = isOn ? '소리 끄기' : '소리 켜기'; sound.setAttribute('aria-pressed', String(isOn)); if (isOn) startAmbience(); else stopAmbience(); };
  const pause = room.querySelector('[data-pause]');
  const hold = isOn => { isPaused = isOn; pause.textContent = isOn ? '계속' : '멈춤'; clearTimeout(timer); if (!isOn) step(); };
  const onKey = event => {
    if (event.key === 'Escape') { event.stopPropagation(); close(); }
    else if (['ArrowRight', 'ArrowDown', ' '].includes(event.key) && event.target.tagName !== 'BUTTON') { event.preventDefault(); step(); }
    else if (event.key === 'Tab') { const all = [...room.querySelectorAll('button, main')]; const i = all.indexOf(document.activeElement); event.preventDefault(); all[(i + (event.shiftKey ? -1 : 1) + all.length) % all.length].focus(); }
  };
  const onHide = () => { if (document.hidden) { clearTimeout(timer); stopAmbience(); } else { if (get(SOUND, 'on') === 'on') startAmbience(); if (!isPaused) step(); } };
  close = () => { close = null; clearTimeout(timer); stopAmbience(); room.remove(); document.body.classList.remove('is-reading'); document.removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onHide); before?.focus?.(); onClose(); };
  sound.addEventListener('click', () => hear(get(SOUND, 'on') !== 'on'));
  pause.addEventListener('click', () => hold(!isPaused));
  room.querySelector('[data-skip]').addEventListener('click', () => {
    const list = toldBy(open(), nowOf());
    const t = list.find(x => !done.has(x.tale.i));
    if (t) tell(t); else { queue = []; isFront = false; done.clear(); onwards(); }
    step();
  });
  room.querySelector('[data-close]').addEventListener('click', () => close());
  main.addEventListener('click', step);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onHide);
  hear(get(SOUND, 'on') === 'on');
  const list = toldBy(open(), nowOf());
  const t = list.find(x => x.tale.i === first) || list.find(x => isNew(open(), x)) || null;
  if (t) tell(t);
  main.focus({ preventScroll: true });
  step();
}
