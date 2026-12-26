// The vault on screen: looks through every novel's people, factions and powers at once, and takes the picked ones into a novel or a game.
import { GROUPS, GROUP_IDS } from './core/workBook.js?v=1.3.0';
import { TIE_NAMES, commonMeanings, goodCompany } from './core/personaEngine.js?v=1.0.0';
import { PARTY_MOST, fillCost, partyOf, remakeCalls, remakeCost, searchVault, vaultForWriting, vaultItems } from './core/personaVault.js?v=1.2.0';

const PICKED_KEY = 'nanip_vault_picked_v1';
const PARTY_KEY = 'nanip_vault_party_v1';
const PAGE = 40;
const STATES = { ready: '바로 쓸 수 있음', raw: '참고용', fix: '고칠 곳 있음' };

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = key => { try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list.filter(k => typeof k === 'string') : []; } catch { return []; } };
const save = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* the choice then lasts until the page is closed */ } };

/**
 * listWorks() gives the work book. remake(picks, say) makes entries one's own, fill(picks, say) writes their empty fields. onWrite(ready, works) puts them into the writing tools.
 * onGame(party) brings them into the running game and returns what came.
 */
export function createVaultPanel({ modal, body, toast, listWorks, remake, fill, onWrite, onGame, onShow, onParty = () => {} }) {
  let works = [];
  let items = [];
  let picked = load(PICKED_KEY);
  let mode = 'write'; // 'write' from the library, 'new' before a new game, 'game' during one
  let room = PARTY_MOST;
  let here = []; // keys of those who are in the running game already
  let filter = { query: '', group: '', state: '', workId: '', meaning: '', sort: '' };
  let centre = ''; // whose ties are drawn in place of the list
  let most = PAGE;
  let busy = false;
  let status = '';

  const refresh = async () => {
    works = await listWorks();
    items = vaultItems(works);
    picked = picked.filter(key => items.some(i => i.key === key));
  };
  const byKey = key => items.find(i => i.key === key);
  const meter = item => `<span class="vault-meter" title="완성도 ${item.score}%"><i style="width:${item.score}%"></i></span><span class="vault-score">완성도 ${item.score}%</span>`;
  const chosen = () => picked.map(key => items.find(i => i.key === key)).filter(Boolean);

  function card(item) {
    const on = picked.includes(item.key);
    const lead = item.rows.slice(0, 2).map(([, value]) => value).join(' · ');
    return `<li class="vault-card ${on ? 'on' : ''}">
      <label><input type="checkbox" data-pick="${item.key}" ${on ? 'checked' : ''} ${busy ? 'disabled' : ''}><b>${esc(item.name)}</b><span class="vault-kind">${esc(item.kind)}</span></label>
      <p>${esc(lead.slice(0, 90)) || '설명이 아직 없습니다.'}</p>
      <p class="vault-measure">${meter(item)}${item.ties.length ? `<button type="button" class="pill-btn" data-map="${item.key}" aria-label="${esc(item.name)} 관계망 보기">관계 ${item.ties.length}</button>` : ''}</p>
      <details><summary>자세히</summary>${item.meanings.length ? `<p><b>성향</b> ${item.meanings.slice(0, 8).map(esc).join(', ')}</p>` : ''}${item.missing.length ? `<p><b>빈칸</b> ${item.missing.map(esc).join(', ')}</p>` : ''}${item.rows.map(([label, value]) => `<p><b>${label}</b> ${esc(value)}</p>`).join('')}
        <button type="button" class="pill-btn" data-show="${item.key}">작품 도감에서 고치기</button></details>
      <small>${esc(item.title)}${item.was ? ` · 원래 ${esc(item.was)}` : ''} · <i class="vault-${item.state}">${STATES[item.state]}</i></small></li>`;
  }

  /** One in the middle, those tied to it around. The same is told in words below. */
  function mapHtml(item) {
    const around = item.ties.map(t => ({ ...t, item: byKey(t.to) })).filter(t => t.item).slice(0, body.clientWidth > 560 ? 10 : 8);
    const wide = body.clientWidth > 560;
    const width = wide ? 640 : 370; // on a phone the letters stay readable
    const [reach, rise] = wide ? [235, 145] : [130, 190];
    const height = wide ? 400 : 470;
    const spot = i => { const a = -Math.PI / 2 + (2 * Math.PI * i) / around.length + (around.length === 2 ? Math.PI / 2 : 0); return [width / 2 + reach * Math.cos(a), height / 2 + rise * Math.sin(a)]; };
    const node = (one, x, y, main) => {
      const name = one.name.length > 8 ? `${one.name.slice(0, 7)}…` : one.name;
      const w = Math.max(76, name.length * 17 + 26);
      return `<g class="map-node ${main ? 'main' : ''} ${picked.includes(one.key) ? 'on' : ''}" ${main ? '' : `data-map="${one.key}"`}><rect x="${x - w / 2}" y="${y - 25}" width="${w}" height="50" rx="12"/><text x="${x}" y="${y - 2}">${esc(name)}</text><text class="map-kind" x="${x}" y="${y + 16}">${esc(one.kind)}</text></g>`;
    };
    return `<button type="button" class="pill-btn" data-list>← 목록으로</button>
      <h4>${esc(item.name)}의 관계망</h4>
      ${around.length ? `<svg class="vault-map" viewBox="0 0 ${width} ${height}" aria-hidden="true">
        ${around.map((t, i) => { const [x, y] = spot(i); return `<line class="tie-${t.type}" x1="${width / 2}" y1="${height / 2}" x2="${x}" y2="${y}"/>`; }).join('')}
        ${around.map((t, i) => { const [x, y] = spot(i); return node(t.item, x, y); }).join('')}${node(item, width / 2, height / 2, true)}</svg>
      <ul class="vault-ties">${around.map(t => `<li><span class="tie-mark tie-${t.type}">${TIE_NAMES[t.type]}</span><button type="button" class="vault-name" data-map="${t.to}">${esc(t.item.name)}</button><span>${esc(t.label)}</span><button type="button" class="pill-btn" data-toggle="${t.to}" aria-label="${esc(t.item.name)} ${picked.includes(t.to) ? '빼기' : '담기'}">${picked.includes(t.to) ? '빼기' : '담기'}</button></li>`).join('')}</ul>${item.ties.length > around.length ? `<p class="field-help">이 밖에 ${item.ties.length - around.length}개의 관계가 더 있습니다.</p>` : ''}` : '<p class="omen-box">이어진 사람이나 세력이 없습니다. ‘작품 도감에서 고치기’에서 ‘관계’ 칸에 “이름(스승)”처럼 적으면 이어집니다.</p>'}
      <div class="wb-tools"><button type="button" class="btn btn-secondary" data-toggle="${item.key}">${esc(item.name)} ${picked.includes(item.key) ? '빼기' : '담기'}</button></div>`;
  }

  /** The ties among those picked, and who else belongs with them. */
  function company(list) {
    const seen = new Set();
    const inside = list.flatMap(i => i.ties.filter(t => t.type !== 'member' && picked.includes(t.to) && !seen.has([i.key, t.to].sort().join())).map(t => { seen.add([i.key, t.to].sort().join()); return `<li><span class="tie-mark tie-${t.type}">${TIE_NAMES[t.type]}</span>${esc(i.name)} · ${esc(byKey(t.to).name)}</li>`; }));
    const more = goodCompany(items, picked, 5);
    return `${inside.length ? `<ul class="vault-inside">${inside.slice(0, 5).join('')}</ul>${mode === 'write' ? '' : '<p class="field-help">이 관계는 게임에서도 이어집니다. 원수끼리는 함께 다니지 않습니다.</p>'}` : ''}
      ${more.length ? `<p class="field-help">함께 담으면 좋은 것</p><p class="vault-picked">${more.map(m => `<button type="button" class="pill-btn" data-toggle="${m.item.key}" ${busy ? 'disabled' : ''} title="${esc(m.by)}: ${esc(m.label)}">+ ${esc(m.item.name)} <small>${m.type === 'other' ? '아는 사이' : TIE_NAMES[m.type]}</small></button>`).join('')}</p>` : ''}`;
  }

  function tray() {
    const list = chosen();
    const gaps = list.filter(i => i.canFill && i.score < 85);
    const raw = list.filter(i => i.state === 'raw');
    const fix = list.filter(i => i.state === 'fix');
    const ready = list.filter(i => i.state === 'ready' && !(mode === 'game' && here.includes(i.key)));
    const came = mode === 'game' ? list.filter(i => here.includes(i.key)) : [];
    const counts = Object.fromEntries(GROUP_IDS.map(g => [g, ready.filter(i => i.group === g).length]));
    const over = GROUP_IDS.filter(g => counts[g] > room[g]);
    const isGame = mode !== 'write';
    const limits = `한 게임에 인물 ${PARTY_MOST.people}, 세력 ${PARTY_MOST.factions}, 능력 ${PARTY_MOST.skills}개까지 데려갈 수 있습니다.${mode === 'game' ? ` 지금은 인물 ${room.people}, 세력 ${room.factions}, 능력 ${room.skills}개 자리가 남았습니다.` : ''}`;
    return `<div class="vault-tray">
      <p><b>담은 것 ${list.length}개</b> ${GROUP_IDS.filter(g => list.some(i => i.group === g)).map(g => `${GROUPS[g].label} ${list.filter(i => i.group === g).length}`).join(' · ')}</p>
      ${list.length ? `<p class="vault-picked">${list.map(i => `<button type="button" class="pill-btn vault-${i.state}" data-drop="${i.key}" ${busy ? 'disabled' : ''} aria-label="${esc(i.name)} 빼기">${esc(i.name)} ×</button>`).join('')}</p>` : '<p class="field-help">목록에서 필요한 것을 골라 담으세요. 담은 것은 창을 닫아도 남아 있습니다.</p>'}
      ${company(list)}
      ${raw.length ? `<p class="field-help">참고용 ${raw.length}개는 ‘내 것’으로 바꿔야 쓸 수 있습니다. 한 번 바꾸면 계속 쓸 수 있습니다.</p>` : ''}
      ${fix.length ? `<p class="field-help">${fix.map(i => esc(i.name)).join(', ')}: 아직 원작과 겹치는 곳이 있습니다. ‘작품 도감에서 고치기’로 고쳐 주세요.</p>` : ''}
      ${came.length ? `<p class="field-help">이미 와 있음: ${came.map(i => esc(i.name)).join(', ')}</p>` : ''}
      ${isGame ? `<p class="field-help">${limits}${over.length ? ` <b>${over.map(g => GROUPS[g].label).join(', ')}: 자리보다 많이 담았습니다. 앞에 담은 것부터 데려갑니다.</b>` : ''}</p>` : ''}
      <div class="wb-tools">
        ${raw.length ? `<button type="button" class="btn ${ready.length ? 'btn-secondary' : 'btn-primary'}" data-remake ${busy ? 'disabled' : ''}>${raw.length}개 내 것으로 바꾸기 (약 ${remakeCost(raw.length)}원)</button>` : ''}
        ${mode === 'game' ? `<button type="button" class="btn btn-primary" data-game ${ready.length && !busy ? '' : 'disabled'}>지금 게임에 데려오기 (${ready.length})</button>` : ''}
        ${mode === 'write' ? `<button type="button" class="btn btn-primary" data-write ${ready.length && !busy ? '' : 'disabled'}>소설 쓰기에 넣기 (${ready.length})</button>` : ''}
        ${mode !== 'game' ? `<button type="button" class="btn ${mode === 'new' ? 'btn-primary' : 'btn-secondary'}" data-party ${ready.length && !busy ? '' : 'disabled'}>새 게임에 데려가기 (${ready.length})</button>` : ''}
        ${mode !== 'game' && load(PARTY_KEY).length ? '<button type="button" class="btn btn-secondary" data-alone>새 게임에 아무도 안 데려가기</button>' : ''}
        ${gaps.length ? `<button type="button" class="btn btn-secondary" data-fill ${busy ? 'disabled' : ''}>${gaps.length}개 빈칸 채우기 (약 ${fillCost(gaps.length)}원)</button>` : ''}
        ${list.length ? `<button type="button" class="pill-btn" data-empty ${busy ? 'disabled' : ''}>모두 빼기</button>` : ''}
      </div>
      <p class="field-help" data-status role="status">${esc(status)}</p></div>`;
  }

  function listHtml() {
    if (centre && byKey(centre)) return mapHtml(byKey(centre));
    const found = searchVault(items, filter);
    if (!items.length) return '<p class="omen-box">창고가 비어 있습니다. 서재의 ‘1. 페르소나’에서 소설을 추출하면 인물, 세력, 능력이 여기에 쌓입니다. 다른 기기에서 뽑았다면 같은 Google 계정으로 로그인해 주세요.</p>';
    if (!found.length) return '<p class="omen-box">맞는 것이 없습니다. 다른 말로 찾아보세요.</p>';
    return `<p class="field-help">${found.length}개</p><ul class="vault-grid">${found.slice(0, most).map(card).join('')}</ul>${found.length > most ? `<button type="button" class="btn btn-secondary" data-more>더 보기 (${found.length - most})</button>` : ''}`;
  }

  const showList = () => { const box = body.querySelector('.vault-list'); box.classList.toggle('mapped', Boolean(centre && byKey(centre))); box.innerHTML = listHtml(); };
  const showTray = () => { body.querySelector('.vault-side').innerHTML = tray(); };

  function render() {
    const chip = (key, value, label) => `<button type="button" class="pill-btn ${filter[key] === value ? 'active-ai' : ''}" data-filter="${key}" data-value="${value}" aria-pressed="${filter[key] === value}">${label}</button>`;
    const meanings = commonMeanings(items.filter(i => (!filter.group || i.group === filter.group) && (!filter.workId || i.workId === filter.workId)));
    if (filter.meaning && !meanings.some(m => m.name === filter.meaning)) filter.meaning = '';
    body.innerHTML = `
      <div class="vault-find">
        <input type="search" data-query aria-label="창고에서 찾기" placeholder="이름, 성격, 능력으로 찾기 (예: 차가운 검객)" value="${esc(filter.query)}" autocomplete="off">
        ${works.length > 1 ? `<select data-work aria-label="작품 고르기"><option value="">모든 작품</option>${works.map(w => `<option value="${w.id}" ${w.id === filter.workId ? 'selected' : ''}>${esc(w.title)}</option>`).join('')}</select>` : ''}
        <select data-sort aria-label="정렬">${[['', '잘 맞는 순서'], ['score', '완성도 높은 순서'], ['gaps', '완성도 낮은 순서'], ['count', '많이 나온 순서']].map(([v, l]) => `<option value="${v}" ${v === filter.sort ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div>
      <div class="wb-tabs" role="group" aria-label="종류">${chip('group', '', '모두')}${GROUP_IDS.map(g => chip('group', g, `${GROUPS[g].label} ${items.filter(i => i.group === g).length}`)).join('')}<span class="vault-gap"></span>${chip('state', 'ready', '바로 쓸 수 있는 것만')}</div>
      ${meanings.length ? `<div class="wb-tabs vault-meanings" role="group" aria-label="성향">${meanings.map(m => chip('meaning', m.name, `${m.name} ${m.count}`)).join('')}</div>` : ''}
      <div class="vault-desk"><div class="vault-list"></div><div class="vault-side"></div></div>`;
    showList();
    showTray();
  }

  const setPicked = list => { picked = [...new Set(list)]; save(PICKED_KEY, picked); };

  body.addEventListener('input', e => {
    if (e.target.matches('[data-query]')) { filter.query = e.target.value; centre = ''; most = PAGE; showList(); }
  });
  body.addEventListener('change', e => {
    if (e.target.matches('[data-work]')) { filter.workId = e.target.value; centre = ''; most = PAGE; render(); }
    if (e.target.matches('[data-sort]')) { filter.sort = e.target.value; centre = ''; showList(); }
    const { pick } = e.target.dataset;
    if (pick) {
      setPicked(e.target.checked ? [...picked, pick] : picked.filter(k => k !== pick));
      e.target.closest('.vault-card').classList.toggle('on', e.target.checked);
      status = '';
      showTray();
    }
  });
  body.addEventListener('click', async e => {
    const btn = e.target.closest('button, g[data-map]');
    if (!btn) return;
    const d = btn.dataset;
    const ready = chosen().filter(i => i.state === 'ready').map(i => i.key);
    if (d.map) { centre = d.map; showList(); body.querySelector('.vault-list').scrollTop = 0; }
    else if ('list' in d) { centre = ''; showList(); }
    else if (d.toggle) { setPicked(picked.includes(d.toggle) ? picked.filter(k => k !== d.toggle) : [...picked, d.toggle]); status = ''; showList(); showTray(); }
    else if (d.filter) { centre = ''; filter[d.filter] = filter[d.filter] === d.value && d.filter !== 'group' ? '' : d.value; most = PAGE; render(); }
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
      here = came.here;
      status = `${names.length ? `이 세계에 들어왔습니다: ${names.join(', ')}. 어디에 있는지는 수첩에 적혀 있습니다.` : '새로 들어온 것이 없습니다. 이미 와 있거나 자리가 없습니다.'}${came.left.length ? ` 못 데려온 것: ${came.left.join(', ')} (자리가 없거나 같은 이름이 있습니다)` : ''}`;
      showTray();
    } else if ('fill' in d) {
      const gaps = chosen().filter(i => i.canFill && i.score < 85);
      if (!confirm(`${gaps.length}개의 빈칸을 AI가 채울까요? 이미 적힌 내용은 바꾸지 않습니다. AI를 약 ${remakeCalls(gaps.length)}번 씁니다(어림잡아 ${fillCost(gaps.length)}원). 채운 내용은 고칠 수 있습니다.`)) return;
      busy = true;
      render();
      const say = done => { status = `빈칸을 채우는 중 ${done} / ${gaps.length}`; const line = body.querySelector('[data-status]'); if (line) line.textContent = status; };
      say(0);
      const { done, bad, reason } = await fill(gaps.map(({ workId, group, id }) => ({ workId, group, id })), say).catch(err => ({ done: 0, bad: 0, reason: err.message }));
      busy = false;
      status = `${done ? `${done}개의 빈칸을 채웠습니다. ‘자세히’에서 확인해 주세요.${bad ? ` ${bad}개는 원작과 겹치는 곳이 있어 직접 고쳐야 합니다.` : ''}` : '채우지 못했습니다.'}${done < gaps.length && reason ? ` ${reason}` : ''}`;
      await refresh();
      render();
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

  async function open(how = 'write', left = PARTY_MOST, present = []) {
    try { await refresh(); } catch { return toast('이 브라우저에서는 창고를 열 수 없습니다.'); }
    mode = how;
    room = left;
    here = present;
    status = '';
    centre = '';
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
