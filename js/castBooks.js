// The extracted novels inside the author's room: a shelf, then everything one novel holds, and what is put from it into the game.
import { SCENE_KINDS, hasCraft, kindLabel } from './core/styleEngine.js?v=1.1.0';
import { bySection, partyOf, remakeCalls, remakeCost, searchVault, vaultItems, vaultShelf } from './core/personaVault.js?v=1.9.0';
import { CAST_GROUPS, fromVault } from './core/worldCast.js?v=1.11.0';

const FROM_KEY = 'nanip_cast_from_v1'; // which entry of the vault became which entry of the game; it stays on this device
const A_PAGE = 60;
const CREATURE = '영물';
const PLACES = { people: '인물', factions: '세력', beasts: '괴수' };
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const label = kinds => kinds.map(k => k.label).join(', ');

/** Every kind of scene of a style, folded. why: what to say instead of the first rule. */
export function styleDetails(craft, why = {}) {
  return SCENE_KINDS.filter(k => craft.scenes[k.id]).map(({ id }) => {
    const s = craft.scenes[id];
    return `<details class="craft-kind"><summary><b>${kindLabel(id)}</b> <span>${esc(why[id] || s.how[0])}</span></summary><ul>${s.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul>${s.sample ? `<blockquote>${esc(s.sample)}</blockquote>` : ''}</details>`;
  }).join('');
}

/** Where an entry goes: a creature among the beasts, other powers nowhere, because they belong to somebody. */
const placeOf = item => (item.group === 'skills' ? (item.kind === CREATURE ? 'beasts' : '') : item.group);

/** One entry of the vault made into an entry of the game, or null when it may not be used. */
export function entryFor(works, item, place) {
  const [guest] = partyOf(works, [item.key])[item.group];
  if (!guest) return null;
  const words = Object.fromEntries(Object.entries({ look: ['외모', '모습'], side: ['성향'] }).map(([key, names]) => [key, item.rows.find(([l]) => names.includes(l))?.[1] || '']));
  return fromVault(place, guest, words);
}

/**
 * listWorks(): the work books. getStyles(): styles that can be used, with workId. getLoose(): personas without a work book.
 * getCast(): the draft. put([{ place, item }]) adds to it and tells how many had room. useStyle(id), isUsed(id).
 * remake(picks, say): makes entries one's own, { done, bad, reason }. openWork(show) opens the work book. redraw() draws the room again.
 */
export function createCastBooks({ root, listWorks, getStyles, getLoose, getCast, put, useStyle, isUsed, remake, openWork, toast, redraw }) {
  let works = [];
  let items = [];
  let at = ''; // the novel that is open: a work id or 'loose:' and the id of a persona
  let query = '';
  let most = A_PAGE;
  let chosen = new Set();
  let opened = new Set();
  let status = '';
  let busy = false;
  let from = {};
  try { from = JSON.parse(localStorage.getItem(FROM_KEY)) || {}; } catch { /* nothing was put in */ }

  async function load() {
    works = await listWorks();
    items = vaultItems(works);
    if (at && !at.startsWith('loose:') && !works.some(w => w.id === at)) at = '';
  }
  const byKey = key => items.find(i => i.key === key);
  const isIn = (item, place) => getCast()[place].some(x => x.id === from[`${item.key}:${place}`] || (item.state === 'ready' && x.name === item.name));
  const placesIn = item => (item.group === 'factions' ? ['factions'] : ['people', 'beasts']).filter(p => isIn(item, p));

  function shelfHtml() {
    const { books } = vaultShelf(works, items);
    const loose = getLoose();
    if (!books.length && !loose.length) return '<p class="omen-box">아직 추출한 작품이 없습니다. 서재의 ‘1. 페르소나’에서 소설을 읽혀 주세요. 다른 기기에서 추출했다면 같은 Google 계정으로 로그인해 주세요.</p>';
    const card = (id, title, tag, holds, who) => `<article class="cast-card"><div><strong>${esc(title)}</strong> <small>${esc(tag)}</small><p>${esc(holds)}</p>${who ? `<p>${esc(who)}</p>` : ''}</div>
      <div class="cast-buttons"><button type="button" class="pill-btn" data-book="${esc(id)}" aria-label="${esc(title)} 열기">열어 보기</button></div></article>`;
    return `<p class="field-help">추출한 작품을 열어 무엇이 뽑혔는지 보고, 골라서 게임에 넣습니다.</p><div class="cast-list">${books.map(b => {
      const work = works.find(w => w.id === b.workId);
      return card(b.workId, b.title, b.own ? '내가 쓴 소설' : '참고용 소설', `문체 ${hasCraft(work) ? Object.keys(work.craft.scenes).length : 0} · 인물 ${b.counts.people} · 세력 ${b.counts.factions} · 능력 ${b.counts.skills}`, b.leads.join(', '));
    }).join('')}${loose.map(p => card(`loose:${p.id}`, p.title, p.isMade ? '내가 만든 문체' : '문체만 있음', p.craft ? `문체 ${Object.keys(p.craft.scenes).length}` : '예전에 뽑은 문체', '')).join('')}</div>`;
  }

  function itemHtml(item) {
    const place = placeOf(item);
    const inside = placesIn(item);
    const ties = (item.ties || []).map(t => [byKey(t.to)?.name, t.label]).filter(([name]) => name).slice(0, 12);
    const about = item.rows[0]?.[1] || '';
    const button = (to, text) => (inside.includes(to) ? '' : `<button type="button" class="pill-btn" data-put="${to}" data-key="${esc(item.key)}" ${busy ? 'disabled' : ''}>${item.state === 'raw' ? '내 것으로 바꾸고 ' : ''}${text}</button>`);
    return `<div class="cast-card book-item ${inside.length ? 'is-on' : ''}">${place && !inside.includes(place) && item.state !== 'fix' ? `<input type="checkbox" data-choose="${esc(item.key)}" aria-label="${esc(item.name)} 고르기" ${chosen.has(item.key) ? 'checked' : ''} ${busy ? 'disabled' : ''}>` : '<span class="book-gap"></span>'}
      <details data-item="${esc(item.key)}" ${opened.has(item.key) ? 'open' : ''}><summary><strong>${esc(item.name)}</strong> <small>${esc(item.kind)}${inside.length ? ` · <b class="cast-state same">${inside.map(p => PLACES[p]).join(', ')} 칸에 넣음</b>` : item.state === 'fix' ? ' · <b class="cast-state changed">고칠 곳 있음</b>' : item.was ? ' · 내 것으로 바꿈' : ''}</small><span>${esc(about.slice(0, 90))}</span></summary>
        <dl>${item.was ? `<div><dt>원래 이름</dt><dd>${esc(item.was)}</dd></div>` : ''}${item.rows.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}${ties.length ? `<div><dt>이어진 사이</dt><dd>${ties.map(([name, how]) => `${esc(name)}(${esc(how)})`).join(', ')}</dd></div>` : ''}</dl>
        ${item.rows.length ? '' : '<p class="field-help">이름만 뽑혔고 설명은 아직 없습니다.</p>'}
        <div class="cast-buttons">${item.state === 'fix' ? '' : item.group === 'people' ? button('people', '인물로 넣기') + button('beasts', '괴수로 넣기') : item.group === 'factions' ? button('factions', '세력으로 넣기') : place ? button('beasts', '괴수로 넣기') : ''}
          <button type="button" class="pill-btn" data-in-work="${esc(item.key)}">작품 도감에서 고치기</button></div>
        ${item.state === 'fix' ? '<p class="field-help">원작과 겹치는 곳이 남아 있어 아직 넣을 수 없습니다. 작품 도감에서 고쳐 주세요.</p>' : place ? '' : '<p class="field-help">능력은 확인만 합니다. 인물을 넣으면 그 사람의 능력이 함께 들어갑니다.</p>'}</details></div>`;
  }

  const found = () => searchVault(items.filter(i => i.workId === at), { query, sort: '' });
  function listHtml() {
    const all = found();
    if (!all.length) return `<p class="field-help">${query ? '찾는 것이 없습니다.' : '아직 뽑힌 인물, 세력, 능력이 없습니다. 작품 도감에서 이어서 읽을 수 있습니다.'}</p>`;
    let room = most;
    return `${bySection(all).map(({ title, list }) => { const shown = list.slice(0, Math.max(0, room)); room -= shown.length; return shown.length ? `<h5>${esc(title)} <small>${list.length}</small></h5>${shown.map(itemHtml).join('')}` : ''; }).join('')}${all.length > most ? `<div class="cast-buttons"><button type="button" class="btn btn-secondary" data-book-more>${all.length - most}개 더 보기</button></div>` : ''}`;
  }
  const picked = () => [...chosen].map(byKey).filter(i => i && !isIn(i, placeOf(i)));
  function barHtml() {
    const list = picked();
    const raw = list.filter(i => i.state === 'raw').length;
    if (!list.length) return `<p class="field-help" role="status">${esc(status || '넣을 것을 체크하세요. 이름을 누르면 자세한 내용이 나옵니다.')}</p>`;
    return `<p role="status">${esc(status || `${list.length}개를 골랐습니다.${raw ? ` 이 가운데 ${raw}개는 참고용 소설의 것이라 새 이름과 새 설정으로 바꾼 뒤에 넣습니다(약 ${remakeCost(raw)}원).` : ''}`)}</p>
      <div class="cast-buttons"><button type="button" class="btn btn-primary" data-put-all ${busy ? 'disabled' : ''}>${raw ? '내 것으로 바꾸고 넣기' : '게임에 넣기'}</button><button type="button" class="btn btn-secondary" data-choose-none ${busy ? 'disabled' : ''}>고르기 취소</button></div>`;
  }

  function styleHtml(craft, id) {
    return craft ? `<h5>문체 <small>${label(SCENE_KINDS.filter(k => craft.scenes[k.id]))}</small></h5>${styleDetails(craft)}
      <div class="cast-buttons">${id ? `<button type="button" class="btn btn-secondary" data-book-style="${esc(id)}" ${isUsed(id) ? 'disabled' : ''}>${isUsed(id) ? '이 문체를 골랐습니다' : '이 문체 쓰기'}</button>` : ''}</div>` : '';
  }
  function bookHtml() {
    const back = '<div class="cast-buttons"><button type="button" class="pill-btn" data-book="">← 작품 목록</button></div>';
    if (at.startsWith('loose:')) {
      const p = getLoose().find(x => `loose:${x.id}` === at);
      if (!p) { at = ''; return shelfHtml(); }
      return `${back}<h4>${esc(p.title)}</h4>${p.craft ? styleHtml(p.craft, p.id) : `<p>${esc(p.about || '설명이 없습니다.')}</p><p class="field-help">예전 방식으로 뽑아 장면별 쓰는 법이 없습니다. 소설을 다시 읽히면 생깁니다.</p>`}`;
    }
    const work = works.find(w => w.id === at);
    const style = getStyles().find(s => s.workId === work.id);
    return `${back}<h4>${esc(work.title)}</h4>
      <p class="field-help">${work.own ? '내가 쓴 소설이라 그대로 넣을 수 있습니다.' : '참고용 소설입니다. 여기서 보는 것은 나만 보입니다. 게임에 넣을 때는 AI가 새 이름과 새 설정으로 바꾼 것만 들어갑니다.'}</p>
      ${hasCraft(work) ? styleHtml(work.craft, style?.id) : '<p class="field-help">이 작품은 아직 문체를 뽑지 않았습니다.</p>'}
      <input class="free-input" type="search" data-book-find placeholder="이 작품에서 이름이나 특징으로 찾기" value="${esc(query)}">
      <div class="book-list">${listHtml()}</div><div class="book-bar">${barHtml()}</div>`;
  }
  const html = () => `<div class="cast-form cast-books">${at ? bookHtml() : shelfHtml()}</div>`;

  /** Only the part that changed, so that a search or a tick does not close what is being read. */
  function part(name) {
    const box = root.querySelector(`.book-${name}`);
    if (box) box.innerHTML = { list: listHtml, bar: barHtml }[name]();
  }

  /** wanted: [{ key, place }]. What still is the original is made one's own first, once the price was accepted. */
  async function bring(wanted) {
    const raw = wanted.map(w => byKey(w.key)).filter(i => i.state === 'raw');
    let note = '';
    if (raw.length) {
      if (!confirm(`${raw.length}개를 새 이름과 새 설정으로 바꾼 뒤에 넣을까요?\nAI를 약 ${remakeCalls(raw.length)}번 씁니다(어림잡아 ${remakeCost(raw.length)}원).`)) return;
      busy = true;
      const say = done => { status = `새로 바꾸는 중 ${done} / ${raw.length}`; part('bar'); };
      say(0);
      part('list');
      const { reason } = await remake(raw.map(({ workId, group, id }) => ({ workId, group, id })), say).catch(err => ({ reason: err.message }));
      await load();
      busy = false;
      const left = raw.map(i => byKey(i.key)).filter(i => i?.state !== 'ready');
      if (left.length) note = ` ${left.length}개는 ${left.some(i => i?.state === 'fix') ? '원작과 겹치는 곳이 남아 작품 도감에서 고쳐야 합니다.' : `바꾸지 못했습니다. ${reason || ''}`}`;
    }
    const ready = wanted.map(w => ({ ...w, item: byKey(w.key) })).filter(w => w.item?.state === 'ready' && !isIn(w.item, w.place))
      .map(w => ({ ...w, entry: entryFor(works, w.item, w.place) })).filter(w => w.entry);
    const went = put(ready.map(({ place, entry }) => ({ place, item: entry })));
    const ids = new Set(CAST_GROUPS.flatMap(g => getCast()[g].map(x => x.id)));
    from = { ...Object.fromEntries(Object.entries(from).filter(([, id]) => ids.has(id))), ...Object.fromEntries(ready.filter(w => ids.has(w.entry.id)).map(w => [`${w.key}:${w.place}`, w.entry.id])) };
    try { localStorage.setItem(FROM_KEY, JSON.stringify(from)); } catch { /* found by name then */ }
    chosen = new Set([...chosen].filter(key => !wanted.some(w => w.key === key)));
    status = `${went ? `${went}개를 넣었습니다. 각 칸의 ‘고치기’에서 도시와 태도를 정할 수 있습니다.` : '넣은 것이 없습니다.'}${ready.length > went ? ` ${ready.length - went}개는 칸이 가득 차서 넣지 못했습니다.` : ''}${note}`;
    toast(status);
    redraw();
  }

  function onInput(target) {
    if (!('bookFind' in target.dataset)) return;
    query = target.value;
    most = A_PAGE;
    part('list');
  }
  function onChange(target) {
    if (!target.dataset.choose) return;
    if (target.checked) chosen.add(target.dataset.choose); else chosen.delete(target.dataset.choose);
    status = '';
    part('bar');
  }
  /** A press inside the shelf; false when the button is not one of these. */
  async function onClick(d) {
    if (busy) return true;
    if ('book' in d) { at = d.book; query = ''; most = A_PAGE; status = ''; chosen = new Set(); opened = new Set(); redraw(); }
    else if ('bookMore' in d) { most += A_PAGE; part('list'); }
    else if (d.bookStyle) useStyle(d.bookStyle);
    else if (d.put) await bring([{ key: d.key, place: d.put }]);
    else if ('putAll' in d) await bring(picked().map(i => ({ key: i.key, place: placeOf(i) })));
    else if ('chooseNone' in d) { chosen = new Set(); status = ''; part('list'); part('bar'); }
    else if (d.inWork) { const i = byKey(d.inWork); openWork({ work: i.workId, group: i.group, id: i.id }); }
    else return false;
    return true;
  }
  root.addEventListener('toggle', event => {
    const key = event.target.dataset?.item;
    if (key) opened[event.target.open ? 'add' : 'delete'](key);
  }, true);

  return { load, html, onInput, onChange, onClick, count: () => works.length + getLoose().length, isBusy: () => busy };
}
