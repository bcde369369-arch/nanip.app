// The vault on screen: looks through every novel's people, factions and powers at once, and takes the picked ones into a novel or a game.
import { GROUPS, GROUP_IDS } from './core/workBook.js?v=1.8.0';
import { LEVELS, canFreshen } from './core/likeness.js?v=1.4.0';
import { TIE_NAMES, castFor, commonMeanings, goodCompany, seedOf } from './core/personaEngine.js?v=1.1.0';
import { PARTY_MOST, bySection, byWork, fillCost, partyOf, remakeCalls, remakeCost, searchVault, vaultForWriting, vaultItems, vaultShelf } from './core/personaVault.js?v=1.9.0';

const PICKED_KEY = 'nanip_vault_picked_v1';
const PARTY_KEY = 'nanip_vault_party_v1';
const CAST_KEY = 'nanip_vault_cast_v1'; // ties made by picking somebody for a part
const PARTY_CAST_KEY = 'nanip_vault_party_cast_v1';
const PAGE = 40;
const STATES = { ready: '바로 쓸 수 있음', raw: '참고용', fix: '고칠 곳 있음' };

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = key => { try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list.filter(k => typeof k === 'string') : []; } catch { return []; } };
const loadCast = key => { try { const list = JSON.parse(localStorage.getItem(key)); return Array.isArray(list) ? list.filter(t => t && [t.from, t.to, t.label, t.back, t.type].every(v => typeof v === 'string')) : []; } catch { return []; } };
const save = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* the choice then lasts until the page is closed */ } };

/**
 * listWorks() gives the work book. remake(picks, say) makes entries one's own, fill(picks, say) writes their empty fields. onWrite(ready, works) puts them into the writing tools.
 * freshen(picks, say) writes the fields anew that still resemble the original.
 * keep(records) writes what was lived through onto the entries, forget(pick, run) takes one game of it away.
 * styles() lists the styles read so far as vaultShelf takes them, onStyle(id) makes one the style to write in.
 * onGame(party) brings them into the running game and returns what came.
 */
export function createVaultPanel({ modal, body, toast, listWorks, remake, fill, freshen, keep, forget, onWrite, onGame, onShow, styles = () => [], onStyle = () => {}, onParty = () => {} }) {
  let works = [];
  let items = [];
  let picked = load(PICKED_KEY);
  let mode = 'write'; // 'write' from the library, 'new' before a new game, 'game' during one
  let room = PARTY_MOST;
  let here = []; // keys of those who are in the running game already
  let filter = { query: '', group: '', state: '', workId: '', meaning: '', sort: '' };
  let cast = loadCast(CAST_KEY);
  let castLead = ''; // for whom a cast is suggested in place of the list
  let castTurn = 0;
  let records = []; // what a game left behind, while it is asked whether to keep it
  let centre = ''; // whose ties are drawn in place of the list
  let view = 'books'; // 'books' shows the shelf first, 'all' everything at once
  let most = PAGE;
  let busy = false;
  let status = '';

  const refresh = async () => {
    works = await listWorks();
    items = vaultItems(works);
    if (!works.some(w => w.id === filter.workId)) filter.workId = '';
    picked = picked.filter(key => items.some(i => i.key === key));
    cast = cast.filter(t => picked.includes(t.from) && picked.includes(t.to));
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
      <p class="vault-measure">${meter(item)}${item.ties.length ? `<button type="button" class="pill-btn" data-map="${item.key}" aria-label="${esc(item.name)} 관계망 보기">관계 ${item.ties.length}</button>` : ''}${item.group === 'people' ? `<button type="button" class="pill-btn" data-cast="${item.key}" aria-label="${esc(item.name)}에게 어울리는 조합 보기">조합</button>` : ''}</p>
      ${likeHtml(item)}
      ${item.lived.length ? `<details class="vault-lived"><summary>겪은 일 ${item.lived.length}번</summary>${item.lived.map(l => `<div><b>${esc(l.end || '끝나지 않은 이야기')}</b>${l.dead ? ' · 목숨을 잃음' : ''}<ul>${l.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button type="button" class="pill-btn" data-forget="${item.key}" data-run="${esc(l.run)}">이 기억 지우기</button></div>`).join('')}</details>` : ''}
      <details><summary>자세히</summary>${item.meanings.length ? `<p><b>성향</b> ${item.meanings.slice(0, 8).map(esc).join(', ')}</p>` : ''}${item.missing.length ? `<p><b>빈칸</b> ${item.missing.map(esc).join(', ')}</p>` : ''}${item.rows.map(([label, value]) => `<p><b>${label}</b> ${esc(value)}</p>`).join('')}
        <button type="button" class="pill-btn" data-show="${item.key}">작품 도감에서 고치기</button></details>
      <small>${esc(item.title)}${item.was ? ` · 원래 ${esc(item.was)}` : ''} · <i class="vault-${item.state}">${STATES[item.state]}</i></small></li>`;
  }

  /** How much a remade entry still resembles the original, for the card. */
  const likeHtml = ({ like }) => (like ? `<p class="vault-like like-${like.level}"><b>원작과 닮음 ${like.score}%</b> ${LEVELS[like.level]}${like.other ? ` · 원작의 다른 인물 ‘${esc(like.other)}’와 닮음` : ''}${like.level !== 'low' && like.fields.length ? `<br><small>닮은 칸: ${like.fields.map(f => `${esc(f.label)}${f.motifs.length ? `(${esc(f.motifs.slice(0, 2).join(', '))})` : ''}`).join(', ')}</small>` : ''}${like.level !== 'low' && like.name ? '<br><small>이름이 원작과 비슷합니다.</small>' : ''}</p>` : '');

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

  /** Who makes a story with one person, part by part. */
  const castOf = () => castFor(items, castLead, { turn: castTurn });
  function castHtml(lead) {
    const list = castOf();
    const seed = seedOf(lead, list);
    return `<button type="button" class="pill-btn" data-list>← 목록으로</button>
      <h4>${esc(lead.name)}에게 어울리는 조합</h4>
      ${list.length ? `${seed ? `<p class="omen-box">${esc(seed)}</p>` : ''}
      <ul class="vault-cast">${list.map(c => `<li><span class="vault-role">${c.role}</span><div><b>${esc(c.item.name)}</b> <small>${esc(c.item.kind)} · ${esc(c.item.title)} · <i class="vault-${c.item.state}">${STATES[c.item.state]}</i></small><p>${esc(c.why)}</p></div><button type="button" class="pill-btn" data-part="${c.item.key}" aria-label="${esc(c.item.name)} ${picked.includes(c.item.key) ? '빼기' : '담기'}">${picked.includes(c.item.key) ? '빼기' : '담기'}</button></li>`).join('')}</ul>
      <div class="wb-tools"><button type="button" class="btn btn-primary" data-all-parts>모두 담기</button><button type="button" class="btn btn-secondary" data-turn>다른 조합 보기</button></div>
      <p class="field-help">여기서 담으면 맞수, 동료, 스승, 배신자 관계가 소설과 게임에도 이어집니다. 원래 설정은 바뀌지 않습니다.</p>` : '<p class="omen-box">아직 어울리는 사람을 찾지 못했습니다. 인물이 더 쌓이거나 성격과 목표 칸이 채워지면 추천할 수 있습니다.</p>'}`;
  }

  /** What a game left behind: asked before anything is written. */
  function keepHtml() {
    return `<h4>이 일을 인물에게 남길까요?</h4>
      <p class="field-help">남기면 다음 게임에서 그 사람이 당신을 어렴풋이 알아보고, 소설에 넣을 때도 겪은 일이 따라갑니다. 원래 설정은 바뀌지 않고, 창고에서 언제든 지울 수 있습니다.</p>
      <ul class="vault-keep">${records.map((r, i) => `<li><label><input type="checkbox" data-record="${i}" checked><b>${esc(r.name)}</b><span class="vault-kind">${r.dead ? '목숨을 잃음' : r.bond === 'friend' ? '당신을 믿음' : r.bond === 'foe' ? '당신을 원망함' : '아는 사이'}</span></label>
        ${r.lines.map((l, j) => `<label class="vault-line"><input type="checkbox" data-line="${i}:${j}" checked><span>${esc(l)}</span></label>`).join('')}</li>`).join('')}</ul>
      <div class="wb-tools"><button type="button" class="btn btn-primary" data-keep>인물에게 남기기</button><button type="button" class="btn btn-secondary" data-leave>남기지 않기</button></div>`;
  }

  /** The ties among those picked, and who else belongs with them. */
  function company(list) {
    const seen = new Set();
    const inside = list.flatMap(i => i.ties.filter(t => t.type !== 'member' && picked.includes(t.to) && !seen.has([i.key, t.to].sort().join())).map(t => { seen.add([i.key, t.to].sort().join()); return `<li><span class="tie-mark tie-${t.type}">${TIE_NAMES[t.type]}</span>${esc(i.name)} · ${esc(byKey(t.to).name)}</li>`; }));
    for (const t of cast) {
      const pair = [t.from, t.to].sort().join();
      if (!seen.has(pair)) inside.unshift(`<li><span class="tie-mark tie-${t.type}">${esc(t.label === '언젠가 배신할 사람' ? '배신' : t.label)}</span>${esc(byKey(t.from).name)} · ${esc(byKey(t.to).name)}</li>`);
    }
    const more = goodCompany(items, picked, 5);
    return `${inside.length ? `<ul class="vault-inside">${inside.slice(0, 6).join('')}</ul>${mode === 'write' ? '' : '<p class="field-help">이 관계는 게임에서도 이어집니다. 원수끼리는 함께 다니지 않습니다.</p>'}` : ''}
      ${more.length ? `<p class="field-help">함께 담으면 좋은 것</p><p class="vault-picked">${more.map(m => `<button type="button" class="pill-btn" data-toggle="${m.item.key}" ${busy ? 'disabled' : ''} title="${esc(m.by)}: ${esc(m.label)}">+ ${esc(m.item.name)} <small>${m.type === 'other' ? '아는 사이' : TIE_NAMES[m.type]}</small></button>`).join('')}</p>` : ''}`;
  }

  function tray() {
    const list = chosen();
    const gaps = list.filter(i => i.canFill && i.score < 85);
    const alike = list.filter(i => canFreshen(i.like));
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
        ${alike.length ? `<button type="button" class="btn btn-secondary" data-fresh ${busy ? 'disabled' : ''}>${alike.length}개 닮은 칸만 다시 바꾸기 (약 ${fillCost(alike.length)}원)</button>` : ''}
        ${gaps.length ? `<button type="button" class="btn btn-secondary" data-fill ${busy ? 'disabled' : ''}>${gaps.length}개 빈칸 채우기 (약 ${fillCost(gaps.length)}원)</button>` : ''}
        ${list.length ? `<button type="button" class="pill-btn" data-empty ${busy ? 'disabled' : ''}>모두 빼기</button>` : ''}
      </div>
      <p class="field-help" data-status role="status">${esc(status)}</p></div>`;
  }

  const shelf = () => vaultShelf(works, items, styles());
  const styleLine = style => (style.kinds.length ? `장면마다 쓰는 법 ${style.kinds.length}가지: ${style.kinds.join(', ')}` : '문체의 큰 특징만 있음');
  const styleButton = style => (mode !== 'write' ? '' : style.active ? '<span class="vault-ready">지금 이 문체로 씁니다</span>' : `<button type="button" class="pill-btn" data-style="${esc(style.id)}">이 문체로 쓰기</button>`);
  const countLine = counts => GROUP_IDS.map(g => `${GROUPS[g].label} ${counts[g]}`).join(' · ');

  function shelfHtml() {
    const { books, loose } = shelf();
    return `${books.length ? `<ul class="vault-grid vault-shelf">${books.map(b => `<li class="vault-book">
        <button type="button" class="vault-open" data-book="${b.workId}"><b>${esc(b.title)}</b><small>${b.own ? '내 소설' : '참고용'}</small>
          <span>${countLine(b.counts)}</span>${b.leads.length ? `<span>${b.leads.map(esc).join(', ')}</span>` : ''}
          <span class="${b.ready ? 'vault-ready' : ''}">바로 쓸 수 있는 것 ${b.ready}개</span></button>
        <p>${b.style ? `${esc(styleLine(b.style))}` : '문체를 아직 뽑지 않았습니다.'}</p>${b.style ? styleButton(b.style) : ''}</li>`).join('')}</ul>` : ''}
      ${loose.length ? `<h4>문체만 있는 것</h4><ul class="vault-grid vault-shelf">${loose.map(s => `<li class="vault-book"><b>${esc(s.title)}</b><p>${esc(styleLine(s))}</p>${styleButton(s)}</li>`).join('')}</ul>` : ''}`;
  }

  /** What stands above the entries of one novel. */
  function bookHead() {
    const book = shelf().books.find(b => b.workId === filter.workId);
    return `<div class="vault-head"><button type="button" class="pill-btn" data-shelf>← 책장으로</button>
      <h4>${esc(book.title)} <small>${book.own ? '내 소설' : '참고용'}</small></h4>
      <p>${countLine(book.counts)} · 바로 쓸 수 있는 것 ${book.ready}개</p>
      <p>${book.style ? `${esc(styleLine(book.style))}${book.style.about ? `<br>${esc(book.style.about)}` : ''}` : '문체를 아직 뽑지 않았습니다. 작품 도감에서 뽑을 수 있습니다.'}</p>
      <div class="wb-tools">${book.style ? styleButton(book.style) : ''}<button type="button" class="pill-btn" data-work-book="${book.workId}">작품 도감 열기</button></div></div>`;
  }

  const onShelf = () => view === 'books' && !filter.workId && !filter.query.trim() && !filter.meaning && !filter.group && !filter.state;

  function listHtml() {
    if (castLead && byKey(castLead)) return castHtml(byKey(castLead));
    if (centre && byKey(centre)) return mapHtml(byKey(centre));
    if (onShelf() && (works.length || styles().length)) return shelfHtml();
    const found = searchVault(items, filter);
    if (!items.length) return '<p class="omen-box">창고가 비어 있습니다. 서재의 ‘1. 페르소나’에서 소설을 추출하면 인물, 세력, 능력이 여기에 쌓입니다. 다른 기기에서 뽑았다면 같은 Google 계정으로 로그인해 주세요.</p>';
    if (!found.length) return '<p class="omen-box">맞는 것이 없습니다. 다른 말로 찾아보세요.</p>';
    return `<p class="field-help">${found.length}개</p>${groupsHtml(found)}${found.length > most ? `<button type="button" class="btn btn-secondary" data-more>더 보기 (${found.length - most})</button>` : ''}`;
  }

  /** The found entries under headings: by novel where there are several, by part in one novel. */
  function groupsHtml(found) {
    const shown = new Set(found.slice(0, most));
    const parts = filter.workId ? (filter.query.trim() || filter.sort ? [{ list: found }] : bySection(found)) : view === 'books' ? byWork(found) : [{ list: found }];
    // In headings the first ones on the page are those of the first heading
    if (parts.length > 1) { shown.clear(); parts.flatMap(p => p.list).slice(0, most).forEach(i => shown.add(i)); }
    return parts.map(p => ({ ...p, now: p.list.filter(i => shown.has(i)) })).filter(p => p.now.length)
      .map(p => `${p.title ? `<h4>${esc(p.title)} <small>${p.list.length}</small></h4>` : ''}<ul class="vault-grid">${p.now.map(card).join('')}</ul>`).join('');
  }

  const showList = () => { const box = body.querySelector('.vault-list'); box.classList.toggle('mapped', Boolean(onShelf() || (centre && byKey(centre)) || (castLead && byKey(castLead)))); box.innerHTML = listHtml(); };
  const showTray = () => { body.querySelector('.vault-side').innerHTML = tray(); };

  function render() {
    if (mode === 'keep') { body.innerHTML = keepHtml(); return; }
    const chip = (key, value, label) => `<button type="button" class="pill-btn ${filter[key] === value ? 'active-ai' : ''}" data-filter="${key}" data-value="${value}" aria-pressed="${filter[key] === value}">${label}</button>`;
    const scope = items.filter(i => !filter.workId || i.workId === filter.workId);
    const meanings = onShelf() ? [] : commonMeanings(items.filter(i => (!filter.group || i.group === filter.group) && (!filter.workId || i.workId === filter.workId)));
    if (filter.meaning && !meanings.some(m => m.name === filter.meaning)) filter.meaning = '';
    body.innerHTML = `
      <div class="wb-tabs" role="group" aria-label="보는 방식">${[['books', '작품별'], ['all', '전체']].map(([v, l]) => `<button type="button" class="pill-btn ${view === v ? 'active-ai' : ''}" data-view="${v}" aria-pressed="${view === v}">${l}</button>`).join('')}</div>
      ${filter.workId ? bookHead() : ''}
      <div class="vault-find">
        <input type="search" data-query aria-label="창고에서 찾기" placeholder="${filter.workId ? '이 작품에서 찾기' : '모든 작품에서 찾기 (예: 차가운 검객)'}" value="${esc(filter.query)}" autocomplete="off">
        <select data-sort aria-label="정렬">${[['', '잘 맞는 순서'], ['score', '완성도 높은 순서'], ['gaps', '완성도 낮은 순서'], ['count', '많이 나온 순서']].map(([v, l]) => `<option value="${v}" ${v === filter.sort ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div>
      <div class="wb-tabs" role="group" aria-label="종류">${chip('group', '', '모두')}${GROUP_IDS.map(g => chip('group', g, `${GROUPS[g].label} ${scope.filter(i => i.group === g).length}`)).join('')}<span class="vault-gap"></span>${chip('state', 'ready', '바로 쓸 수 있는 것만')}</div>
      ${meanings.length ? `<div class="wb-tabs vault-meanings" role="group" aria-label="성향">${meanings.map(m => chip('meaning', m.name, `${m.name} ${m.count}`)).join('')}</div>` : ''}
      <div class="vault-desk"><div class="vault-list"></div><div class="vault-side"></div></div>`;
    showList();
    showTray();
  }

  const setPicked = list => {
    picked = [...new Set(list)];
    save(PICKED_KEY, picked);
    setCast(cast);
  };
  /** A made tie holds only while both are picked. */
  const setCast = list => { cast = list.filter(t => picked.includes(t.from) && picked.includes(t.to)); save(CAST_KEY, cast); };
  function takeParts(parts) {
    const made = parts.map(c => c.tie).filter(Boolean);
    setPicked([castLead, ...picked, ...parts.map(c => c.item.key)]);
    setCast([...cast.filter(t => !made.some(m => [m.from, m.to].sort().join() === [t.from, t.to].sort().join())), ...made]);
  }

  body.addEventListener('input', e => {
    if (e.target.matches('[data-query]')) { filter.query = e.target.value; centre = ''; castLead = ''; most = PAGE; showList(); }
  });
  body.addEventListener('change', e => {
    if (e.target.matches('[data-sort]')) { filter.sort = e.target.value; centre = ''; castLead = ''; showList(); }
    if (e.target.dataset.record) for (const box of body.querySelectorAll(`[data-line^="${e.target.dataset.record}:"]`)) { box.checked = e.target.checked; box.disabled = !e.target.checked; }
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
    if ('leave' in d) close();
    else if ('keep' in d) {
      const kept = records.map((r, i) => ({ ...r, lines: r.lines.filter((_, j) => body.querySelector(`[data-line="${i}:${j}"]`).checked) })).filter((r, i) => r.lines.length && body.querySelector(`[data-record="${i}"]`).checked);
      if (!kept.length) return toast('남길 일을 하나 이상 골라 주세요.');
      btn.disabled = true;
      const names = await keep(kept).catch(() => null);
      if (names === null) { btn.disabled = false; return toast('남기지 못했습니다. 잠시 뒤에 다시 눌러 주세요.'); }
      toast(names.length ? `${names.join(', ')}에게 남겼습니다.` : '창고에 그 인물이 없어 남기지 못했습니다.');
      close();
    } else if (d.forget) {
      if (!confirm('이 기억을 지울까요? 지우면 되돌릴 수 없습니다.')) return;
      const item = byKey(d.forget);
      await forget({ workId: item.workId, group: item.group, id: item.id }, d.run);
      await refresh();
      render();
    } else if (d.cast) { castLead = d.cast; castTurn = 0; centre = ''; showList(); body.querySelector('.vault-list').scrollTop = 0; }
    else if ('turn' in d) { castTurn += 1; showList(); }
    else if (d.part) { if (picked.includes(d.part)) setPicked(picked.filter(k => k !== d.part)); else takeParts(castOf().filter(c => c.item.key === d.part)); status = ''; showList(); showTray(); }
    else if ('allParts' in d) { takeParts(castOf()); status = ''; showList(); showTray(); }
    else if (d.map) { castLead = ''; centre = d.map; showList(); body.querySelector('.vault-list').scrollTop = 0; }
    else if ('list' in d) { centre = ''; castLead = ''; showList(); }
    else if (d.toggle) { setPicked(picked.includes(d.toggle) ? picked.filter(k => k !== d.toggle) : [...picked, d.toggle]); status = ''; showList(); showTray(); }
    else if (d.filter) { centre = ''; castLead = ''; filter[d.filter] = filter[d.filter] === d.value && d.filter !== 'group' ? '' : d.value; most = PAGE; render(); }
    else if (d.view || d.book || 'shelf' in d) {
      if (d.view) view = d.view;
      filter = { ...filter, query: '', group: '', state: '', meaning: '', workId: d.book || '' };
      centre = ''; castLead = ''; most = PAGE;
      render();
      modal.firstElementChild.scrollTop = 0;
    } else if (d.style) { await onStyle(d.style); await refresh(); render(); }
    else if (d.workBook) { close(); onShow({ work: d.workBook, group: 'people' }); }
    else if (d.drop) { setPicked(picked.filter(k => k !== d.drop)); showList(); showTray(); }
    else if (d.show) { const item = items.find(i => i.key === d.show); close(); onShow({ work: item.workId, group: item.group, id: item.id }); }
    else if ('more' in d) { most += PAGE; showList(); }
    else if ('empty' in d) { setPicked([]); status = ''; showList(); showTray(); }
    else if ('write' in d) await onWrite(vaultForWriting(works, ready, cast), works.filter(w => ready.some(k => k.startsWith(`${w.id}/`))));
    else if ('party' in d) { save(PARTY_KEY, ready); save(PARTY_CAST_KEY, cast); onParty(); toast('새로 난입하면 함께 갑니다.'); if (mode === 'new') close(); else { status = '새로 난입하면 함께 갑니다.'; showTray(); } }
    else if ('alone' in d) { save(PARTY_KEY, []); onParty(); status = '새 게임에는 아무도 데려가지 않습니다.'; showTray(); }
    else if ('game' in d) {
      const came = onGame(partyOf(works, ready, cast));
      if (!came) return;
      const names = [...came.people, ...came.factions, ...came.skills];
      room = came.room;
      here = came.here;
      status = `${names.length ? `이 세계에 들어왔습니다: ${names.join(', ')}. 어디에 있는지는 수첩에 적혀 있습니다.` : '새로 들어온 것이 없습니다. 이미 와 있거나 자리가 없습니다.'}${came.left.length ? ` 못 데려온 것: ${came.left.join(', ')} (자리가 없거나 같은 이름이 있습니다)` : ''}`;
      showTray();
    } else if ('fresh' in d) {
      const alike = chosen().filter(i => canFreshen(i.like));
      if (!confirm(`${alike.map(i => i.name).slice(0, 5).join(', ')}${alike.length > 5 ? ` 외 ${alike.length - 5}개` : ''}에서 원작과 닮은 칸만 AI가 새로 쓸까요? 나머지 칸은 그대로 둡니다. AI를 약 ${remakeCalls(alike.length)}번 씁니다(어림잡아 ${fillCost(alike.length)}원).`)) return;
      busy = true;
      render();
      const say = done => { status = `닮은 칸을 다시 바꾸는 중 ${done} / ${alike.length}`; const line = body.querySelector('[data-status]'); if (line) line.textContent = status; };
      say(0);
      const { done, reason } = await freshen(alike.map(({ workId, group, id }) => ({ workId, group, id })), say).catch(err => ({ done: 0, reason: err.message }));
      busy = false;
      await refresh();
      const still = alike.filter(i => canFreshen(byKey(i.key)?.like)).length;
      status = done ? `${done}개를 다시 바꿨습니다.${still ? ` ${still}개는 아직 닮은 곳이 있습니다.` : ' 이제 거의 닮지 않았습니다.'}` : `바꾸지 못했습니다. ${reason || '더 다른 내용이 나오지 않았습니다. 다시 누르거나 직접 고쳐 주세요.'}`;
      render();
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
      const still = raw.map(i => byKey(i.key)).filter(i => canFreshen(i?.like));
      if (still.length) status += ` 원작과 닮은 곳이 남은 것: ${still.map(i => `${i.name} ${i.like.score}%`).join(', ')}.`;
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
    castLead = '';
    view = 'books';
    most = PAGE;
    filter = { query: '', group: '', state: '', workId: '', meaning: '', sort: '' };
    modal.classList.remove('hidden');
    render();
  }

  /** Asks whether what the guests lived through in a game shall stay with them. */
  function askLived(list) {
    records = list;
    mode = 'keep';
    modal.classList.remove('hidden');
    render();
  }

  /** Those who go along into the next new game, as the engine takes them. */
  async function party() {
    const keys = load(PARTY_KEY);
    return keys.length ? partyOf(await listWorks(), keys, loadCast(PARTY_CAST_KEY)) : null;
  }
  /** { all, party }: how much there is in the vault, and the names of who goes along. */
  async function summary() {
    const list = await listWorks();
    const along = partyOf(list, load(PARTY_KEY));
    return { all: vaultItems(list).length, party: [...along.people, ...along.factions, ...along.skills].map(x => x.name) };
  }
  async function reload() { if (busy || mode === 'keep' || modal.classList.contains('hidden')) return; await refresh(); render(); }

  return { open, askLived, close, party, summary, reload };
}
