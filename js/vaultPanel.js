// The vault on screen: looks through every novel's people, factions and powers at once, and takes the picked ones into a novel or a game.
import { GROUPS, GROUP_IDS } from './core/workBook.js?v=1.3.0';
import { PARTY_MOST, partyOf, remakeCalls, remakeCost, searchVault, vaultForWriting, vaultItems } from './core/personaVault.js?v=1.0.0';

const PICKED_KEY = 'nanip_vault_picked_v1';
const PARTY_KEY = 'nanip_vault_party_v1';
const PAGE = 40;
const STATES = { ready: '바로 쓸 수 있음', raw: '참고용', fix: '고칠 곳 있음' };

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = key => { try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list.filter(k => typeof k === 'string') : []; } catch { return []; } };
const save = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* the choice then lasts until the page is closed */ } };

/**
 * listWorks() gives the work book. remake(picks, say) makes entries one's own. onWrite(ready, works) puts them into the writing tools.
 * onGame(party) brings them into the running game and returns what came.
 */
export function createVaultPanel({ modal, body, toast, listWorks, remake, onWrite, onGame, onShow, onParty = () => {} }) {
  let works = [];
  let items = [];
  let picked = load(PICKED_KEY);
  let mode = 'write'; // 'write' from the library, 'new' before a new game, 'game' during one
  let room = PARTY_MOST;
  let filter = { query: '', group: '', state: '', workId: '' };
  let most = PAGE;
  let busy = false;
  let status = '';

  const refresh = async () => {
    works = await listWorks();
    items = vaultItems(works);
    picked = picked.filter(key => items.some(i => i.key === key));
  };
  const chosen = () => picked.map(key => items.find(i => i.key === key)).filter(Boolean);

  function card(item) {
    const on = picked.includes(item.key);
    const lead = item.rows.slice(0, 2).map(([, value]) => value).join(' · ');
    return `<li class="vault-card ${on ? 'on' : ''}">
      <label><input type="checkbox" data-pick="${item.key}" ${on ? 'checked' : ''} ${busy ? 'disabled' : ''}><b>${esc(item.name)}</b><span class="vault-kind">${esc(item.kind)}</span></label>
      <p>${esc(lead.slice(0, 90)) || '설명이 아직 없습니다.'}</p>
      <details><summary>자세히</summary>${item.rows.map(([label, value]) => `<p><b>${label}</b> ${esc(value)}</p>`).join('')}
        <button type="button" class="pill-btn" data-show="${item.key}">작품 도감에서 고치기</button></details>
      <small>${esc(item.title)}${item.was ? ` · 원래 ${esc(item.was)}` : ''} · <i class="vault-${item.state}">${STATES[item.state]}</i></small></li>`;
  }

  function tray() {
    const list = chosen();
    const raw = list.filter(i => i.state === 'raw');
    const fix = list.filter(i => i.state === 'fix');
    const ready = list.filter(i => i.state === 'ready');
    const counts = Object.fromEntries(GROUP_IDS.map(g => [g, ready.filter(i => i.group === g).length]));
    const over = GROUP_IDS.filter(g => counts[g] > room[g]);
    const isGame = mode !== 'write';
    const limits = `한 게임에 인물 ${PARTY_MOST.people}, 세력 ${PARTY_MOST.factions}, 능력 ${PARTY_MOST.skills}개까지 데려갈 수 있습니다.${mode === 'game' ? ` 지금은 인물 ${room.people}, 세력 ${room.factions}, 능력 ${room.skills}개 자리가 남았습니다.` : ''}`;
    return `<div class="vault-tray">
      <p><b>담은 것 ${list.length}개</b> ${GROUP_IDS.filter(g => list.some(i => i.group === g)).map(g => `${GROUPS[g].label} ${list.filter(i => i.group === g).length}`).join(' · ')}</p>
      ${list.length ? `<p class="vault-picked">${list.map(i => `<button type="button" class="pill-btn vault-${i.state}" data-drop="${i.key}" ${busy ? 'disabled' : ''} aria-label="${esc(i.name)} 빼기">${esc(i.name)} ×</button>`).join('')}</p>` : '<p class="field-help">목록에서 필요한 것을 골라 담으세요. 담은 것은 창을 닫아도 남아 있습니다.</p>'}
      ${raw.length ? `<p class="field-help">참고용 ${raw.length}개는 ‘내 것’으로 바꿔야 쓸 수 있습니다. 한 번 바꾸면 계속 쓸 수 있습니다.</p>` : ''}
      ${fix.length ? `<p class="field-help">${fix.map(i => esc(i.name)).join(', ')}: 아직 원작과 겹치는 곳이 있습니다. ‘작품 도감에서 고치기’로 고쳐 주세요.</p>` : ''}
      ${isGame ? `<p class="field-help">${limits}${over.length ? ` <b>${over.map(g => GROUPS[g].label).join(', ')}: 자리보다 많이 담았습니다. 앞에 담은 것부터 데려갑니다.</b>` : ''}</p>` : ''}
      <div class="wb-tools">
        ${raw.length ? `<button type="button" class="btn ${ready.length ? 'btn-secondary' : 'btn-primary'}" data-remake ${busy ? 'disabled' : ''}>${raw.length}개 내 것으로 바꾸기 (약 ${remakeCost(raw.length)}원)</button>` : ''}
        ${mode === 'game' ? `<button type="button" class="btn btn-primary" data-game ${ready.length && !busy ? '' : 'disabled'}>지금 게임에 데려오기 (${ready.length})</button>` : ''}
        ${mode === 'write' ? `<button type="button" class="btn btn-primary" data-write ${ready.length && !busy ? '' : 'disabled'}>소설 쓰기에 넣기 (${ready.length})</button>` : ''}
        ${mode !== 'game' ? `<button type="button" class="btn ${mode === 'new' ? 'btn-primary' : 'btn-secondary'}" data-party ${ready.length && !busy ? '' : 'disabled'}>새 게임에 데려가기 (${ready.length})</button>` : ''}
        ${mode !== 'game' && load(PARTY_KEY).length ? '<button type="button" class="btn btn-secondary" data-alone>새 게임에 아무도 안 데려가기</button>' : ''}
        ${list.length ? `<button type="button" class="pill-btn" data-empty ${busy ? 'disabled' : ''}>모두 빼기</button>` : ''}
      </div>
      <p class="field-help" data-status role="status">${esc(status)}</p></div>`;
  }

  function listHtml() {
    const found = searchVault(items, filter);
    if (!items.length) return '<p class="omen-box">창고가 비어 있습니다. 서재의 ‘1. 페르소나’에서 소설을 추출하면 인물, 세력, 능력이 여기에 쌓입니다. 다른 기기에서 뽑았다면 같은 Google 계정으로 로그인해 주세요.</p>';
    if (!found.length) return '<p class="omen-box">맞는 것이 없습니다. 다른 말로 찾아보세요.</p>';
    return `<p class="field-help">${found.length}개</p><ul class="vault-grid">${found.slice(0, most).map(card).join('')}</ul>${found.length > most ? `<button type="button" class="btn btn-secondary" data-more>더 보기 (${found.length - most})</button>` : ''}`;
  }

  const showList = () => { body.querySelector('.vault-list').innerHTML = listHtml(); };
  const showTray = () => { body.querySelector('.vault-side').innerHTML = tray(); };

  function render() {
    const chip = (key, value, label) => `<button type="button" class="pill-btn ${filter[key] === value ? 'active-ai' : ''}" data-filter="${key}" data-value="${value}" aria-pressed="${filter[key] === value}">${label}</button>`;
    body.innerHTML = `
      <div class="vault-find">
        <input type="search" data-query aria-label="창고에서 찾기" placeholder="이름, 성격, 능력으로 찾기 (예: 냉정한 검객)" value="${esc(filter.query)}" autocomplete="off">
        ${works.length > 1 ? `<select data-work aria-label="작품 고르기"><option value="">모든 작품</option>${works.map(w => `<option value="${w.id}" ${w.id === filter.workId ? 'selected' : ''}>${esc(w.title)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="wb-tabs" role="group" aria-label="종류">${chip('group', '', '모두')}${GROUP_IDS.map(g => chip('group', g, `${GROUPS[g].label} ${items.filter(i => i.group === g).length}`)).join('')}<span class="vault-gap"></span>${chip('state', 'ready', '바로 쓸 수 있는 것만')}</div>
      <div class="vault-desk"><div class="vault-list"></div><div class="vault-side"></div></div>`;
    showList();
    showTray();
  }

  const setPicked = list => { picked = [...new Set(list)]; save(PICKED_KEY, picked); };

  body.addEventListener('input', e => {
    if (e.target.matches('[data-query]')) { filter.query = e.target.value; most = PAGE; showList(); }
  });
  body.addEventListener('change', e => {
    if (e.target.matches('[data-work]')) { filter.workId = e.target.value; most = PAGE; showList(); }
    const { pick } = e.target.dataset;
    if (pick) {
      setPicked(e.target.checked ? [...picked, pick] : picked.filter(k => k !== pick));
      e.target.closest('.vault-card').classList.toggle('on', e.target.checked);
      status = '';
      showTray();
    }
  });
  body.addEventListener('click', async e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset;
    const ready = chosen().filter(i => i.state === 'ready').map(i => i.key);
    if (d.filter) { filter[d.filter] = filter[d.filter] === d.value && d.filter === 'state' ? '' : d.value; most = PAGE; render(); }
    else if (d.drop) { setPicked(picked.filter(k => k !== d.drop)); showList(); showTray(); }
    else if (d.show) { const item = items.find(i => i.key === d.show); close(); onShow({ work: item.workId, group: item.group, id: item.id }); }
    else if ('more' in d) { most += PAGE; showList(); }
    else if ('empty' in d) { setPicked([]); status = ''; showList(); showTray(); }
    else if ('write' in d) await onWrite(vaultForWriting(works, ready), works.filter(w => ready.some(k => k.startsWith(`${w.id}/`))));
    else if ('party' in d) { save(PARTY_KEY, ready); onParty(); toast('새로 난입하면 함께 갑니다.'); if (mode === 'new') close(); else { status = '새로 난입하면 함께 갑니다.'; showTray(); } }
    else if ('alone' in d) { save(PARTY_KEY, []); onParty(); status = '새 게임에는 아무도 데려가지 않습니다.'; showTray(); }
    else if ('game' in d) {
      const came = onGame(partyOf(works, ready));
      if (!came) return;
      const names = [...came.people, ...came.factions, ...came.skills];
      room = came.room;
      status = `${names.length ? `이 세계에 들어왔습니다: ${names.join(', ')}. 어디에 있는지는 수첩에 적혀 있습니다.` : '새로 들어온 것이 없습니다. 이미 와 있거나 자리가 없습니다.'}${came.left.length ? ` 못 데려온 것: ${came.left.join(', ')} (자리가 없거나 같은 이름이 있습니다)` : ''}`;
      showTray();
    } else if ('remake' in d) {
      const raw = chosen().filter(i => i.state === 'raw');
      if (!confirm(`${raw.length}개를 새 이름과 새 설정으로 바꿀까요? AI를 약 ${remakeCalls(raw.length)}번 씁니다(어림잡아 ${remakeCost(raw.length)}원). 바꾼 뒤에 고칠 수 있습니다.`)) return;
      busy = true;
      render();
      const say = done => { status = `새로 바꾸는 중 ${done} / ${raw.length}`; const line = body.querySelector('[data-status]'); if (line) line.textContent = status; };
      say(0);
      const { done, bad, reason } = await remake(raw.map(({ workId, group, id }) => ({ workId, group, id })), say).catch(err => ({ done: 0, bad: 0, reason: err.message }));
      busy = false;
      status = `${done ? `${done}개를 바꿨습니다.${bad ? ` ${bad}개는 원작과 겹치는 곳이 있어 직접 고쳐야 합니다.` : ''}` : '바꾸지 못했습니다.'}${done < raw.length && reason ? ` ${reason}` : ''}`;
      await refresh();
      render();
    }
  });

  function close() { modal.classList.add('hidden'); }

  async function open(how = 'write', left = PARTY_MOST) {
    try { await refresh(); } catch { return toast('이 브라우저에서는 창고를 열 수 없습니다.'); }
    mode = how;
    room = left;
    status = '';
    modal.classList.remove('hidden');
    render();
  }

  /** Those who go along into the next new game, as the engine takes them. */
  async function party() {
    const keys = load(PARTY_KEY);
    return keys.length ? partyOf(await listWorks(), keys) : null;
  }
  /** { all, party }: how much there is in the vault, and the names of who goes along. */
  async function summary() {
    const list = await listWorks();
    const along = partyOf(list, load(PARTY_KEY));
    return { all: vaultItems(list).length, party: [...along.people, ...along.factions, ...along.skills].map(x => x.name) };
  }
  async function reload() { if (busy || modal.classList.contains('hidden')) return; await refresh(); render(); }

  return { open, close, party, summary, reload };
}
