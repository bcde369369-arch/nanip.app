// Heart Panel: the book of 심법. The admin reads all of it; a player sees what has been learned and how much is still hidden.
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS, findArts, soundsLike } from './core/heartArts.js?v=1.0.0';

const PAGE = 30;
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const options = (all, things) => `<option value="">${all}</option>${Object.entries(things).map(([id, { name }]) => `<option value="${id}">${name}</option>`).join('')}`;

const facts = art => `<dl>
  <dt>뜻</dt><dd>${esc(art.mean)}${art.hanja ? ` (${art.hanja})` : ''}</dd>
  <dt>내력</dt><dd>${esc(art.text)}</dd>
  <dt>공력</dt><dd>${esc(art.fill)}.</dd>
  <dt>효과</dt><dd>이능력을 쓸 때 공력 ${art.saving}% 아낌, 공력이 ${art.growth}% 빨리 늘어남</dd>
  <dt>대가</dt><dd>${esc(art.cost)}.</dd>
  <dt>경지</dt><dd>${art.stages}성까지</dd></dl>`;
const tags = art => `${ART_LINES[art.line].name} · ${ART_SOURCES[art.source].name} · ${ART_GRADES[art.grade].name}`;

/** seesAll: names are not hidden. otherNames: arts taken out of other novels, to warn of names that sound alike. */
export function openHeartArts(root, { seesAll, otherNames = [] }) {
  const alike = soundsLike(otherNames);
  let shown = PAGE;
  root.innerHTML = `
    <p class="field-help">공력은 이능력을 쓰는 힘의 양이고, 심법은 그 힘을 모으고 쓰는 방법입니다. 좋은 심법일수록 공력이 빨리 늘고 덜 들지만 대가도 큽니다.</p>
    <p class="omen-box">아직 게임에서 심법을 얻을 수 없습니다. ${seesAll ? '지금은 관리자만 내용을 볼 수 있고, 게임하는 사람에게는 이름이 가려져 보입니다.' : '얻는 방법이 열리면 이곳이 채워집니다.'}</p>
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
    const found = findArts(wanted);
    const about = wanted.line ? `<p class="field-help">${ART_LINES[wanted.line].name}: ${ART_LINES[wanted.line].about}</p>` : '';
    place.innerHTML = `<h4>${found.length === HEART_ARTS.length ? '모두' : '찾은 심법'} ${found.length.toLocaleString('ko-KR')}개</h4>${about}
      <div class="ha-list">${found.slice(0, shown).map(art => (seesAll
        ? `<details class="sb-entry"><summary><strong>${esc(art.name)}</strong> <small>${tags(art)}${art.isSignature ? ' · 대표' : ''}</small></summary>${facts(art)}</details>`
        : `<div class="sb-entry sb-unseen">아직 모르는 심법 <small>${tags(art)}</small></div>`)).join('')}</div>
      ${found.length ? '' : '<p class="field-help">맞는 심법이 없습니다. 찾는 말이나 고른 것을 바꿔 보세요.</p>'}
      ${found.length > shown ? `<button type="button" class="btn btn-secondary" data-more>더 보기 (${(found.length - shown).toLocaleString('ko-KR')}개 남음)</button>` : ''}`;
  }

  find.addEventListener('input', () => { shown = PAGE; render(); });
  place.onclick = event => { if (event.target.closest('[data-more]')) { shown += PAGE; render(); } };
  render();
}
