// Heart Panel: the book of 심법 and what the player has learned in this game.
// The admin reads all of the book; a player reads what was ever learned on this device and sees how much is still hidden.
import { knownArts, mainArt, rulesOf } from './core/heartRules.js?v=1.0.0';
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS, findArts, soundsLike } from './core/heartArts.js?v=1.1.0';

const KEY = 'nanip_heart_book_v1';
const PAGE = 30;
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const options = (all, things) => `<option value="">${all}</option>${Object.entries(things).map(([id, { name }]) => `<option value="${id}">${name}</option>`).join('')}`;

/** The ids of every art ever learned in this browser. */
export function loadHeartBook() {
  try { const list = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(list) ? list : []; } catch { return []; }
}
/** Writes what this game has learned into the book. */
export function collectArts(state) {
  const book = loadHeartBook();
  const more = knownArts(state).filter(a => !book.includes(a.id));
  if (more.length) try { localStorage.setItem(KEY, JSON.stringify([...book, ...more.map(a => a.id)])); } catch {}
}

const rulesHtml = art => { const r = rulesOf(art); return `<dt>차는 때</dt><dd>${esc(art.fill)}.<br>게임에서는 ${r.fill} 공력 +${r.amount}</dd>
  <dt>효과</dt><dd>이능력을 쓸 때 공력 ${art.saving}% 아낌. 공력이 찰수록 최대 공력이 늘어남(최대 +${r.most}, 속도 +${art.growth}%)</dd>
  <dt>대가</dt><dd>${esc(art.cost)}.<br>게임에서는 이능력을 ${r.every}번 쓸 때마다 ${r.price}</dd>`; };
const facts = art => `<dl>
  <dt>뜻</dt><dd>${esc(art.mean)}${art.hanja ? ` (${art.hanja})` : ''}</dd>
  <dt>내력</dt><dd>${esc(art.text)}</dd>
  ${rulesHtml(art)}
  <dt>경지</dt><dd>${art.stages}성까지 (수련은 준비 중)</dd></dl>`;
const tags = art => `${ART_LINES[art.line].name} · ${ART_SOURCES[art.source].name} · ${ART_GRADES[art.grade].name}`;

/** seesAll: names are not hidden. otherNames: arts taken out of other novels, to warn of names that sound alike. */
export function openHeartArts(root, { seesAll, otherNames = [] }) {
  const alike = soundsLike(otherNames);
  const learned = new Set(loadHeartBook());
  let shown = PAGE;
  root.innerHTML = `
    <p class="field-help">공력은 이능력을 쓰는 힘의 양이고, 심법은 그 힘을 모으고 쓰는 방법입니다. 좋은 심법일수록 공력이 빨리 늘고 덜 들지만 대가도 큽니다.</p>
    <p class="field-help">부탁을 끝까지 들어주거나, 괴수를 물리치거나, 곳곳을 살펴보면 비급이 나옵니다. 나를 믿는 사람이 가르쳐 주기도 합니다. 돈으로는 살 수 없습니다.</p>
    <h4>지금까지 ${learned.size.toLocaleString('ko-KR')} / ${HEART_ARTS.length.toLocaleString('ko-KR')}</h4>
    ${seesAll ? '<p class="field-help">관리자라서 모든 심법이 보입니다. 게임하는 사람에게는 얻은 심법만 보이고 나머지는 이름이 가려집니다.</p>' : ''}
    ${alike.length ? `<details class="fate-odds" data-alike><summary>추출한 작품과 이름이 비슷한 심법 ${alike.length}개</summary><ul>${alike.map(({ art, name }) => `<li>${esc(art.name)} · 추출한 이름 ‘${esc(name)}’</li>`).join('')}</ul><p>알려 주시면 다른 이름으로 바꾸겠습니다.</p></details>` : ''}
    ${seesAll && otherNames.length && !alike.length ? `<p class="field-help" data-alike>추출한 무공 이름 ${otherNames.length}개와 견주어 비슷한 이름이 없습니다.</p>` : ''}
    <div class="ha-find">${seesAll ? '<input type="search" name="query" aria-label="심법 찾기" placeholder="이름이나 내용으로 찾기">' : ''}
      <select name="line" aria-label="계열">${options('모든 계열', ART_LINES)}</select>
      <select name="source" aria-label="공력의 원천">${options('모든 원천', ART_SOURCES)}</select>
      <select name="grade" aria-label="등급">${options('모든 등급', ART_GRADES)}</select></div>
    <div data-found></div>`;
  const find = root.querySelector('.ha-find');
  const place = root.querySelector('[data-found]');

  function render() {
    const wanted = Object.fromEntries([...find.querySelectorAll('input, select')].map(field => [field.name, field.value]));
    const all = findArts(wanted);
    const found = seesAll ? all : [...all.filter(a => learned.has(a.id)), ...all.filter(a => !learned.has(a.id))];
    const about = wanted.line ? `<p class="field-help">${ART_LINES[wanted.line].name}: ${ART_LINES[wanted.line].about}</p>` : '';
    place.innerHTML = `<h4>${found.length === HEART_ARTS.length ? '모두' : '찾은 심법'} ${found.length.toLocaleString('ko-KR')}개</h4>${about}
      <div class="ha-list">${found.slice(0, shown).map(art => (seesAll || learned.has(art.id)
        ? `<details class="sb-entry"><summary><strong>${esc(art.name)}</strong> <small>${tags(art)}${art.isSignature ? ' · 대표' : ''}</small></summary>${facts(art)}</details>`
        : `<div class="sb-entry sb-unseen">아직 모르는 심법 <small>${tags(art)}</small></div>`)).join('')}</div>
      ${found.length ? '' : '<p class="field-help">맞는 심법이 없습니다. 찾는 말이나 고른 것을 바꿔 보세요.</p>'}
      ${found.length > shown ? `<button type="button" class="btn btn-secondary" data-more>더 보기 (${(found.length - shown).toLocaleString('ko-KR')}개 남음)</button>` : ''}`;
  }

  find.addEventListener('input', () => { shown = PAGE; render(); });
  place.onclick = event => { if (event.target.closest('[data-more]')) { shown += PAGE; render(); } };
  render();
}

/** The art in use and the others that are known, under the servants. */
export function renderHeartPanel(panel, state, { busy, onChange }) {
  panel.classList.toggle('hidden', !state.story?.open);
  if (!state.story?.open) return;
  const art = mainArt(state);
  const others = knownArts(state).filter(a => a !== art);
  const stuck = busy || Boolean(state.story.open.event);
  panel.innerHTML = art
    ? `<summary><strong>심법</strong> ${esc(art.name)} · 공력 ${art.saving}% 아낌${others.length ? ` · 다른 심법 ${others.length}` : ''}</summary>
      <div class="ha-list"><small>${tags(art)}</small><dl>${rulesHtml(art)}</dl></div>
      ${others.length ? `<ul>${others.map(a => `<li><div><b>${esc(a.name)}</b> <small>${tags(a)}</small><br><span>${rulesOf(a).fill} 공력 +${rulesOf(a).amount} · ${a.saving}% 아낌</span></div>
        <button type="button" class="pill-btn" data-art="${a.id}" ${stuck ? 'disabled' : ''}>바꾸기</button></li>`).join('')}</ul><p>바꾸면 지금 공력의 절반이 흩어집니다.${state.story.open.event ? ' 눈앞의 일이 끝난 뒤에 바꿀 수 있습니다.' : ''}</p>` : ''}`
    : `<summary><strong>심법</strong> 아직 없음</summary>
      <p>심법은 공력을 모으고 쓰는 방법입니다. 부탁을 끝까지 들어주거나, 괴수를 물리치거나, 곳곳을 살펴보면 비급이 나옵니다. 믿어 주는 사람에게 배울 수도 있습니다.</p>
      <p>심법이 없으면 공력을 바닥까지 쓸 때 몸이 상할 수 있습니다.</p>`;
  for (const btn of panel.querySelectorAll('[data-art]')) btn.addEventListener('click', () => onChange(btn.dataset.art));
}
