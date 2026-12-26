// The author's room for the running world: people, beasts and factions are chosen, tried out and sent into every game.
import { CITIES } from './core/earthAtlas.js?v=1.0.0';
import { CAST_GROUPS, CAST_MOST, HABITS, LABELS, MAX_LEVEL, SIDES, beastGold, castSize, checkCast, cityFrom, cityLabel, emptyCast, fromVault, newCastId, sameCast, standing } from './core/worldCast.js?v=1.0.0';
import { partyOf, searchVault, vaultItems } from './core/personaVault.js?v=1.4.0';

const DRAFT_KEY = 'nanip_cast_draft_v1';
const NAMES = { people: '인물', beasts: '괴수', factions: '세력' };
const STANDING = { new: '아직 안 보냄', changed: '고침, 아직 안 보냄', same: '게임에 나가 있음' };
const FORMS = {
  people: [['name'], ['role', '예: 떠돌이 검객'], ['faction', '세력 칸에 있는 이름을 적으면 그 본거지에 삽니다'], ['voice', '예: 짧은 반말. 질문에 질문으로 답한다'], ['goal', '예: 사라진 스승을 찾는다'], ['about', '성격, 겉모습, 사연', true], ['skill', '예: 바람을 베는 검술']],
  beasts: [['name'], ['look', '처음 마주쳤을 때 보이는 모습을 두세 문장으로', true]],
  factions: [['name'], ['kind', '예: 문파, 조직, 종족'], ['about', '무엇을 믿고 무엇을 바라는 곳인지', true]]
};
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = time => new Date(time).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * root: element to fill. getLive(): { version, publishedAt, cast }. listWorks(): the work book, for the vault.
 * guard(cast): whether nothing of other people's novels is in it. publish({ baseVersion, note, scenario }) sends it.
 * onSent(live) after sending. onTry(cast, cityId) starts a trial game. isOff(): the open world is replaced by a fixed scenario.
 */
export function createCastEditor({ root, getLive, reload, listWorks, getUser, signIn, guard, publish, toast, onSent, onTry, isOff }) {
  let live = { version: 0, publishedAt: 0, cast: emptyCast() };
  let cast = emptyCast();
  let base = 0; // the version the draft was made from
  let group = 'people';
  let editing = null; // a copy of the entry that is being written
  let picking = null; // { items, works, query } while choosing from the vault
  let sending = false;

  const same = () => sameCast(cast, live.cast);
  function keep() {
    try { if (same()) localStorage.removeItem(DRAFT_KEY); else localStorage.setItem(DRAFT_KEY, JSON.stringify({ base, cast })); } catch { toast('이 브라우저에 임시 저장하지 못했습니다. 창을 닫기 전에 보내 주세요.'); }
  }
  function readDraft() {
    try { const draft = JSON.parse(localStorage.getItem(DRAFT_KEY)); return draft?.cast && CAST_GROUPS.every(g => Array.isArray(draft.cast[g])) ? draft : null; } catch { return null; }
  }

  const count = c => CAST_GROUPS.map(g => `${NAMES[g]} ${c[g].length}`).join(' · ');
  const meta = item => [group === 'beasts' ? `위험 ${'★'.repeat(item.level)}` : SIDES[item.side], item.role || item.kind, item.city ? cityLabel(item.city) : group === 'beasts' ? '여러 나라의 게이트' : '사는 곳은 게임마다 다름'].filter(Boolean).join(' · ');

  function cardHtml(item) {
    const state = standing(live.cast, group, item);
    return `<article class="cast-card"><div><strong>${esc(item.name || '이름 없음')}</strong> <span class="cast-state ${state}">${STANDING[state]}</span>
      <small>${esc(meta(item))}</small><p>${esc(item.about || item.look)}</p></div>
      <div class="cast-buttons"><button type="button" class="pill-btn" data-edit="${esc(item.id)}">고치기</button><button type="button" class="pill-btn" data-drop="${esc(item.id)}">빼기</button></div></article>`;
  }

  function formHtml() {
    const field = ([key, hint = '', long]) => `<label>${LABELS[key]}${long ? `<textarea data-field="${key}" rows="4" placeholder="${esc(hint)}">${esc(editing[key])}</textarea>` : `<input data-field="${key}" class="free-input" value="${esc(editing[key])}" placeholder="${esc(hint)}">`}</label>`;
    const select = (key, options, label) => `<label>${label}<select data-field="${key}">${options.map(([value, text]) => `<option value="${value}" ${String(editing[key]) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
    return `<form class="cast-form"><h4>${NAMES[group]} ${cast[group].some(x => x.id === editing.id) ? '고치기' : '새로 만들기'}</h4>
      ${FORMS[group].map(field).join('')}
      <label>나올 도시<input data-city class="free-input" list="castCities" value="${esc(cityLabel(editing.city))}" placeholder="${group === 'beasts' ? '비워 두면 여러 나라의 게이트에서 나옵니다' : '비워 두면 게임마다 다른 곳에 삽니다'}"></label>
      ${group === 'beasts' ? select('level', Array.from({ length: MAX_LEVEL }, (_, i) => [i + 1, `${'★'.repeat(i + 1)} 물리치면 ${beastGold(i + 1)}만 원`]), '세기') + select('habit', Object.entries(HABITS), '싸우는 버릇')
        : select('side', Object.entries(SIDES), group === 'people' ? '주인공을 대하는 마음' : '주인공과의 사이')}
      <p class="field-help">능력치와 보상은 게임이 정합니다. 실제로 있는 사람, 회사, 단체의 이름은 쓰지 마세요.</p>
      <div class="cast-buttons"><button type="submit" class="btn btn-primary">목록에 넣기</button><button type="button" class="btn btn-secondary" data-cancel>그만두기</button></div></form>`;
  }

  function pickHtml() {
    // A beast may come from the people as well as from the powers of a book
    const groups = { people: ['people'], factions: ['factions'], beasts: ['people', 'skills'] }[group];
    const all = picking.items.filter(i => groups.includes(i.group));
    const ready = searchVault(all.filter(i => i.state === 'ready'), { query: picking.query });
    const others = all.length - all.filter(i => i.state === 'ready').length;
    return `<div class="cast-form"><h4>창고에서 ${NAMES[group]} 고르기</h4>
      <input class="free-input" type="search" data-find placeholder="이름이나 특징으로 찾기" value="${esc(picking.query)}">
      ${ready.slice(0, 40).map(i => `<article class="cast-card"><div><strong>${esc(i.name)}</strong> <small>${esc(`${i.kind} · ${i.title}`)}</small><p>${esc(i.rows.slice(0, 3).map(([, value]) => value).join(' '))}</p></div>
        <div class="cast-buttons"><button type="button" class="pill-btn" data-take="${esc(i.key)}">넣기</button></div></article>`).join('') || '<p class="field-help">보낼 수 있는 항목이 없습니다.</p>'}
      ${others ? `<p class="field-help">다른 소설에서 뽑은 ${others}개는 모두에게 보낼 수 없어 나오지 않습니다. 창고에서 ‘내 것으로 바꾸기’를 하면 나옵니다.</p>` : ''}
      <div class="cast-buttons"><button type="button" class="btn btn-secondary" data-cancel>닫기</button></div></div>`;
  }

  function render() {
    const { problems } = checkCast(cast);
    const changed = !same();
    const user = getUser();
    root.innerHTML = `
      <p class="field-help">${live.version && castSize(live.cast) ? `지금 모두의 게임에 나가 있는 것: ${count(live.cast)} (${when(live.publishedAt)})` : '아직 게임에 보낸 것이 없습니다.'}${changed ? ' <b class="cast-state changed">보내지 않은 변경이 있습니다.</b>' : ''}</p>
      ${isOff() ? '<p class="field-help">지금은 고정된 시나리오가 올라가 있어 게임에 나오지 않습니다. 아래 ‘고정 시나리오’에서 내리면 나옵니다.</p>' : ''}
      <div class="cast-buttons" role="tablist">${CAST_GROUPS.map(g => `<button type="button" role="tab" class="pill-btn ${g === group ? 'active' : ''}" aria-selected="${g === group}" data-group="${g}">${NAMES[g]} ${cast[g].length}</button>`).join('')}</div>
      <datalist id="castCities">${editing ? CITIES.map(c => `<option value="${esc(cityLabel(c.id))}">`).join('') : ''}</datalist>
      ${editing ? formHtml() : picking ? pickHtml() : `
        <div class="cast-buttons"><button type="button" class="btn btn-secondary" data-pick>창고에서 고르기</button><button type="button" class="btn btn-secondary" data-make>새로 만들기</button></div>
        <div class="cast-list">${cast[group].map(cardHtml).join('') || `<p class="field-help">${NAMES[group]}${group === 'beasts' ? '가' : group === 'people' ? '이' : '이'} 아직 없습니다. ${CAST_MOST[group]}개까지 넣을 수 있습니다.</p>`}</div>
        ${problems.length ? `<div class="sc-problems"><strong>보내기 전에 고칠 곳 ${problems.length}개</strong>${problems.map(p => `<p>${NAMES[p.group]} ‘${esc(p.name || '이름 없음')}’: ${esc(p.message)}</p>`).join('')}</div>` : ''}
        <div class="cast-buttons cast-send"><button type="button" class="btn btn-secondary" data-try ${castSize(cast) && !problems.length ? '' : 'disabled'}>내 게임에서 시험</button>
          ${user ? `<button type="button" class="btn btn-primary" data-send ${changed && !problems.length && !sending ? '' : 'disabled'}>${sending ? '보내는 중' : '모두의 게임에 보내기'}</button>` : '<button type="button" class="btn btn-primary" data-login>Google 로그인하고 보내기</button>'}
          ${changed ? '<button type="button" class="pill-btn" data-undo>보낸 상태로 되돌리기</button>' : ''}</div>`}`;
  }

  async function pick() {
    try {
      const works = await listWorks();
      picking = { works, items: vaultItems(works), query: '' };
      render();
    } catch { toast('이 브라우저에서는 창고를 열 수 없습니다.'); }
  }

  function take(key) {
    const item = picking.items.find(i => i.key === key);
    const [guest] = partyOf(picking.works, [key])[item.group];
    const words = Object.fromEntries(Object.entries({ look: '외모', side: '성향' }).map(([k, label]) => [k, item.rows.find(([l]) => l === label || (k === 'look' && l === '모습'))?.[1] || '']));
    editing = { ...fromVault(group, guest, words) };
    picking = null;
    render();
  }

  function store() {
    const city = root.querySelector('[data-city]').value.trim();
    const found = city ? cityFrom(city) : null;
    if (city && !found) return toast('그런 도시를 찾지 못했습니다. 목록에서 골라 주세요.');
    const next = { ...editing, city: found?.id || '' };
    root.querySelectorAll('[data-field]').forEach(f => { next[f.dataset.field] = f.dataset.field === 'level' ? Number(f.value) : f.value.trim(); });
    const at = cast[group].findIndex(x => x.id === next.id);
    const list = at < 0 ? [...cast[group], next] : cast[group].map((x, i) => (i === at ? next : x));
    const problem = checkCast({ ...cast, [group]: list }).problems.find(p => p.group === group && (p.id === next.id || !p.id));
    editing = next;
    if (problem) return toast(problem.message);
    cast = { ...cast, [group]: list };
    editing = null;
    keep();
    render();
  }

  async function send() {
    const { cast: whole, problems } = checkCast(cast);
    if (problems.length || sending) return;
    if (!(await guard(whole))) return;
    if (!confirm(`모든 사람의 게임에 보낼까요?\n${count(whole)}\n게임 중인 사람도 몇 턴 안에 소식을 듣습니다.`)) return;
    sending = true;
    render();
    try {
      const info = await publish({ baseVersion: base, note: '', scenario: whole });
      live = { version: info.version, publishedAt: info.publishedAt, cast: whole };
      cast = structuredClone(whole);
      base = live.version;
      keep();
      onSent(live);
      toast('모두의 게임에 보냈습니다.');
    } catch (err) {
      if (err.kind === 'conflict') {
        toast('다른 기기에서 먼저 보낸 것이 있어 목록에 함께 넣었습니다. 확인한 뒤 다시 보내 주세요.');
        const before = live.cast;
        live = (await reload()) || live;
        const added = g => live.cast[g].filter(x => !before[g].some(b => b.id === x.id) && !cast[g].some(c => c.id === x.id));
        cast = { v: 1, ...Object.fromEntries(CAST_GROUPS.map(g => [g, [...cast[g], ...added(g)]])) };
        base = live.version;
        keep();
      } else toast(err.code === 'permission-denied' ? '이 Google 계정에는 보낼 권한이 없습니다. 관리자로 등록한 계정으로 로그인해 주세요.' : err.message);
    } finally {
      sending = false;
      render();
    }
  }

  root.addEventListener('submit', event => { event.preventDefault(); if (editing) store(); });
  root.addEventListener('input', event => {
    if (!event.target.matches('[data-find]')) return;
    picking.query = event.target.value;
    const at = event.target.selectionStart;
    render();
    const box = root.querySelector('[data-find]');
    box.focus();
    box.setSelectionRange(at, at);
  });
  root.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { dataset: d } = button;
    if (d.group) { group = d.group; editing = null; picking = null; render(); }
    else if ('cancel' in d) { editing = null; picking = null; render(); }
    else if ('pick' in d) await pick();
    else if (d.take) take(d.take);
    else if ('make' in d) { editing = { id: newCastId(), city: '', level: 2, habit: 'press', side: 'neutral' }; render(); }
    else if (d.edit) { editing = { ...cast[group].find(x => x.id === d.edit) }; render(); }
    else if (d.drop) {
      const item = cast[group].find(x => x.id === d.drop);
      if (!confirm(`‘${item.name}’을(를) 목록에서 뺄까요?`)) return;
      cast = { ...cast, [group]: cast[group].filter(x => x.id !== d.drop) };
      keep();
      render();
    } else if ('try' in d) onTry(checkCast(cast).cast, cast[group].find(x => x.city)?.city || CAST_GROUPS.flatMap(g => cast[g]).find(x => x.city)?.city || '');
    else if ('send' in d) await send();
    else if ('login' in d) await signIn().then(render, err => toast(err.message));
    else if ('undo' in d) {
      if (!confirm('보내지 않은 변경을 모두 지우고 지금 나가 있는 상태로 되돌릴까요?')) return;
      cast = structuredClone(live.cast);
      base = live.version;
      keep();
      render();
    }
  });

  /** Shows what is out there now, with the draft of this browser on top. */
  function show() {
    live = getLive() || live;
    const draft = readDraft();
    if (!editing && !picking && !sending) {
      cast = structuredClone(draft ? draft.cast : live.cast);
      base = draft ? draft.base : live.version;
    }
    render();
  }
  return { show, refreshAccount: () => { if (!editing && !picking) render(); } };
}
