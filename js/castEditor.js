// The author's room for the running world: people, beasts and factions are chosen, tried out and sent into every game.
import { CITIES } from './core/earthAtlas.js?v=1.1.0';
import { TEMPERS, TRAITS } from './core/factionCards.js?v=1.1.0';
import { previewOf } from './core/factionMind.js?v=1.1.0';
import { CAST_GROUPS, CAST_MOST, EVENT_DAYS, EVENT_WAYS, HABITS, LABELS, MAX_LEVEL, REWARDS, SIDES, beastGold, buildEventPrompt, castSize, checkCast, cityFrom, cityLabel, emptyCast, newCastId, readEventDraft, readStyle, sameCast, sameMix, sameStyle, standing } from './core/worldCast.js?v=1.27.0';
import { SCENE_KINDS, composeCraft, kindLabel } from './core/styleEngine.js?v=1.4.0';
import { BLEND_MOST } from './core/styleBlend.js?v=1.3.0';
import { AMOUNTS, FLAVOURS, WAYS, amountOf, readMix } from './core/tellingWays.js?v=1.2.0';
import { SHELF_AMOUNTS } from './core/sceneShelf.js?v=1.21.0';
import { SHELF } from './core/shelfScenes.js?v=1.1.0';
import { FAULTS } from './core/writingEngine.js?v=1.7.0';
import { TRIALS } from './core/styleTrial.js?v=1.115.0';
import { createCastBooks, entryFor, styleDetails } from './castBooks.js?v=1.25.0';
import { searchVault, vaultItems } from './core/personaVault.js?v=1.9.0';

const DRAFT_KEY = 'nanip_cast_draft_v1';
const PICKS_KEY = 'nanip_cast_style_picks_v1'; // which novel was picked for which scene; it stays on this device
const STYLE_WAYS = [['one', '하나만 쓰기'], ['mix', '섞어서 새로 만들기'], ['parts', '직접 고르기']];
const STYLE_PICKS = [['main', '기본 문체'], ['battle', '전투'], ['mood', '분위기'], ['talk', '대화'], ['feeling', '감정'], ['hook', '장면의 끝']];
const BLEND_WON = 20;
const ADJUST_WON = 17;
const NAMES = { people: '인물', beasts: '괴수', factions: '세력', events: '사건' };
const STANDING = { new: '아직 안 보냄', changed: '고침, 아직 안 보냄', same: '게임에 나가 있음' };
const wordsFor = test => Object.values(TRAITS).filter(test).map(t => t.name).join(', ');
const FORMS = {
  people: [['name'], ['role', '예: 떠돌이 검객'], ['faction', '세력 칸에 있는 이름을 적으면 그 본거지에 삽니다'], ['voice', '예: 짧은 반말. 질문에 질문으로 답한다'], ['goal', '예: 사라진 스승을 찾는다'], ['about', '성격, 겉모습, 사연', true], ['skill', '예: 바람을 베는 검술']],
  beasts: [['name'], ['look', '처음 마주쳤을 때 보이는 모습을 두세 문장으로', true]],
  factions: [['name'], ['kind', '예: 문파, 조직, 종족'], ['about', '무엇을 믿고 무엇을 바라는 곳인지', true], ['want', `비워 두면 설명에서 읽습니다. 예: ${wordsFor(t => t.join || t.rival)}`], ['hate', `예: ${wordsFor(() => true)}`], ['temper', `하나만: ${Object.values(TEMPERS).map(t => t.name).join(', ')}`]],
  events: [['name'], ['news', '게임 속 뉴스에 나올 한 문장'], ['text', '현장에 닿은 순간 보이는 모습. 어떻게 끝나는지는 적지 않습니다', true]]
};
const daysText = days => (days ? `${days}일 동안` : '끝낼 때까지');
const newWay = path => ({ path, text: '', win: '', lose: '' });
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = time => new Date(time).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * root: element to fill. getLive(): { version, publishedAt, cast }. listWorks(): the work book, for the vault.
 * ask(prompts): the AI's answer as JSON, for the draft of an event.
 * getStyles(): [{ id, title, craft, isMade }] read out of novels or made here.
 * getLoose(): personas without a work book. remake(picks, say) and openWork(show) belong to the work book.
 * tryStyles([style or null], kind): the same scene in each of them, { texts, best, why, weak }.
 * blendStyles([craft], the backbone first): { craft, why, missing }. adjustStyle(craft, wish): { craft, why, changed }.
 * tryWriting({ style, mix, kind }): one scene, { text, ways, faults }. getChecks(): what the check of the game's scenes has counted here.
 * saveStyle(name, craft): keeps a style that was made; resolves to false when the name is taken.
 * guard(cast): whether nothing of other people's novels is in it. publish({ baseVersion, note, scenario }) sends it.
 * onSent(live) after sending. onTry(cast, cityId) starts a trial game. isOff(): the open world is replaced by a fixed scenario.
 */
export function createCastEditor({ root, getLive, reload, listWorks, getUser, signIn, ask, getStyles = () => [], getLoose = () => [], remake, openWork, tryStyles, tryWriting, getChecks = () => null, getShelf = () => null, blendStyles, adjustStyle, saveStyle, guard, publish, toast, onSent, onTry, isOff }) {
  let live = { version: 0, publishedAt: 0, cast: emptyCast() };
  let cast = emptyCast();
  let base = 0; // the version the draft was made from
  let group = 'books';
  let editing = null; // a copy of the entry that is being written
  let picking = null; // { items, works, query } while choosing from the vault
  let sending = false;
  let idea = ''; // the line an event is drafted from
  let drafting = false;
  let picks = {};
  let sample = null; // one scene written with the style and the ways: { kind, busy, text, ways, faults, failure }
  let trial = null; // { kind, busy, told: [{ title, text }], best, why, weak, failure }
  let way = '';
  let making = ''; // 'mix' or 'adjust' while the AI works on a style
  let made = null; // { why, note } of the last one
  let wish = '';
  let styleName = '';

  try { picks = JSON.parse(localStorage.getItem(PICKS_KEY)) || {}; } catch { /* nothing picked */ }

  const books = createCastBooks({
    root, listWorks, getStyles, getLoose, remake, openWork, toast,
    redraw: () => render(),
    getCast: () => cast,
    put: list => {
      let went = 0;
      for (const { place, item } of list) {
        if (cast[place].length >= CAST_MOST[place]) continue;
        cast = { ...cast, [place]: [...cast[place], item] };
        went++;
      }
      if (went) keep();
      return went;
    },
    isUsed: id => { const s = getStyles().find(x => x.id === id); return Boolean(s && cast.style && sameStyle(s.craft, cast.style)); },
    useStyle: id => { way = 'one'; pickOne(id); toast('이 문체를 골랐습니다. ‘문체’ 칸에서 견주어 볼 수 있습니다.'); }
  });
  /** What the vault holds may have changed in another window or on another device. */
  async function loadBooks() {
    try { await books.load(); } catch { toast('이 브라우저에서는 창고를 열 수 없습니다.'); return; }
    if (group === 'books' && !editing && !picking) render();
  }

  const same = () => sameCast(cast, live.cast);
  function keep() {
    try { if (same()) localStorage.removeItem(DRAFT_KEY); else localStorage.setItem(DRAFT_KEY, JSON.stringify({ base, cast })); } catch { toast('이 브라우저에 임시 저장하지 못했습니다. 창을 닫기 전에 보내 주세요.'); }
  }
  function readDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
      return draft?.cast ? { ...draft, cast: { v: 1, ...Object.fromEntries(CAST_GROUPS.map(g => [g, Array.isArray(draft.cast[g]) ? draft.cast[g] : []])), style: readStyle(draft.cast.style), mix: readMix(draft.cast.mix) } } : null;
    } catch { return null; }
  }

  const kindsOf = style => SCENE_KINDS.filter(k => style?.scenes[k.id]).map(k => k.label);
  const hasAny = c => castSize(c) > 0 || Boolean(c.style || c.mix);
  const count = c => `${CAST_GROUPS.map(g => `${NAMES[g]} ${c[g].length}`).join(' · ')}${c.style ? ` · 문체 ${kindsOf(c.style).length}가지` : ''}${c.mix ? ' · 작법 묶음' : ''}`;
  const hasLevel = () => ['beasts', 'events'].includes(group);
  const anywhere = () => ({ beasts: '여러 나라의 게이트', events: '어느 도시에서나' }[group] || '사는 곳은 게임마다 다름');
  const meta = item => [hasLevel() ? `위험 ${'★'.repeat(item.level)}` : SIDES[item.side], item.role || item.kind, item.city ? cityLabel(item.city) : anywhere(), group === 'events' ? `${daysText(item.days)} · 보상 ${REWARDS[item.reward]} · 선택지 ${item.ways.length}개` : ''].filter(Boolean).join(' · ');

  function cardHtml(item) {
    const state = standing(live.cast, group, item);
    return `<article class="cast-card"><div><strong>${esc(item.name || '이름 없음')}</strong> <span class="cast-state ${state}">${STANDING[state]}</span>
      <small>${esc(meta(item))}</small><p>${esc(item.about || item.look || item.text)}</p>${group === 'factions' ? mindHtml(item) : ''}</div>
      <div class="cast-buttons"><button type="button" class="pill-btn" data-edit="${esc(item.id)}">고치기</button><button type="button" class="pill-btn" data-drop="${esc(item.id)}">빼기</button></div></article>`;
  }

  /** How the engine of the powers reads this one. */
  function mindHtml(item) {
    const m = previewOf(item);
    const side = list => list.map(x => `${esc(x.name)}${x.why ? ` (${esc(x.why)})` : ''}`).join(', ') || '없음';
    return `<details open><summary>세력 엔진이 읽은 것</summary><p class="field-help"><b>바라는 것</b> ${esc(m.wants)}${m.isGuess ? ' (설명에서 읽음)' : ''}<br><b>못 견디는 것</b> ${esc(m.hates || '없음')}<br><b>성격</b> ${esc(m.temper)}<br><b>가까울 곳</b> ${side(m.friends)}<br><b>부딪칠 곳</b> ${side(m.foes)}</p></details>`;
  }

  /** Who may stand in the way of an event: anybody of the list. */
  const foes = () => ['beasts', 'people', 'factions'].flatMap(g => cast[g].map(x => [x.id, `${NAMES[g]} · ${x.name}`]));

  function waysHtml() {
    return `<fieldset class="cast-ways"><legend>선택지 (둘에서 넷)</legend>${editing.ways.map((w, i) => `<div class="cast-way" data-way="${i}">
        <select data-way-field="path" aria-label="방법">${Object.entries(EVENT_WAYS).map(([id, { label }]) => `<option value="${id}" ${w.path === id ? 'selected' : ''}>${label}</option>`).join('')}</select>
        <input class="free-input" data-way-field="text" value="${esc(w.text)}" placeholder="할 일. 예: 밧줄을 던져 배를 끌어당긴다.">
        <label>해냈을 때<textarea rows="2" data-way-field="win" placeholder="눈에 보이는 장면">${esc(w.win)}</textarea></label>
        <label>실패했을 때<textarea rows="2" data-way-field="lose" placeholder="눈에 보이는 장면">${esc(w.lose)}</textarea></label>
        ${editing.ways.length > 2 ? `<button type="button" class="pill-btn" data-way-drop="${i}">이 선택지 빼기</button>` : ''}</div>`).join('')}
      ${editing.ways.length < 4 ? '<button type="button" class="pill-btn" data-way-add>선택지 더하기</button>' : ''}</fieldset>`;
  }

  function formHtml() {
    const field = ([key, hint = '', long]) => `<label>${LABELS[key]}${long ? `<textarea data-field="${key}" rows="4" placeholder="${esc(hint)}">${esc(editing[key])}</textarea>` : `<input data-field="${key}" class="free-input" value="${esc(editing[key])}" placeholder="${esc(hint)}">`}</label>`;
    const select = (key, options, label) => `<label>${label}<select data-field="${key}">${options.map(([value, text]) => `<option value="${value}" ${String(editing[key]) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
    return `<form class="cast-form"><h4>${NAMES[group]} ${cast[group].some(x => x.id === editing.id) ? '고치기' : '새로 만들기'}</h4>
      ${group === 'events' ? `<div class="cast-idea"><label>한 줄로 적으면 AI가 초안을 씁니다<textarea rows="2" data-idea placeholder="예: 부산항의 배가 모두 멈추고, 물 밑에서 노랫소리가 난다">${esc(idea)}</textarea></label>
        <button type="button" class="btn btn-secondary" data-draft ${drafting ? 'disabled' : ''}>${drafting ? 'AI가 쓰는 중' : 'AI로 초안 쓰기'}</button><p class="field-help">AI를 한 번 씁니다. 도시와 상대를 먼저 고르면 거기에 맞춰 씁니다. 나온 글은 마음대로 고칠 수 있습니다.</p></div>` : ''}
      ${FORMS[group].map(field).join('')}
      <label>나올 도시<input data-city class="free-input" list="castCities" value="${esc(cityLabel(editing.city))}" placeholder="${{ beasts: '비워 두면 여러 나라의 게이트에서 나옵니다', events: '비워 두면 어느 도시에서나 마주칠 수 있습니다' }[group] || '비워 두면 게임마다 다른 곳에 삽니다'}"></label>
      ${hasLevel() ? select('level', Array.from({ length: MAX_LEVEL }, (_, i) => [i + 1, `${'★'.repeat(i + 1)}${group === 'beasts' ? ` 물리치면 ${beastGold(i + 1)}만 원` : ''}`]), group === 'beasts' ? '세기' : '어려움') : ''}
      ${group === 'beasts' ? select('habit', Object.entries(HABITS), '싸우는 버릇')
        : group === 'events' ? select('foe', [['', '없음'], ...foes()], '앞을 막는 상대') + select('days', EVENT_DAYS.map(d => [d, d ? `게임 속 ${d}일 동안` : '누군가 끝낼 때까지']), '기간') + select('reward', Object.entries(REWARDS), '보상') + waysHtml()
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

  /** The novels chosen for a mix that are still there, the backbone first. */
  const mixOf = styles => (picks.mix || []).map(id => styles.find(s => s.id === id)).filter(Boolean);

  function wayHtml(styles, exact) {
    const kinds = s => kindsOf(s.craft).join(', ');
    if (way === 'one') {
      return `<div class="cast-list">${styles.map(s => `<article class="cast-card ${s === exact ? 'is-on' : ''}"><div><b>${s.isMade ? '★ ' : ''}${esc(s.title)}</b><p>${esc(kinds(s))}</p></div><div class="cast-buttons"><button type="button" class="pill-btn ${s === exact ? 'active' : ''}" data-style-one="${esc(s.id)}" aria-pressed="${s === exact}">${s === exact ? '고름' : '이 문체 쓰기'}</button></div></article>`).join('')}</div>`;
    }
    if (way === 'mix') {
      const mix = mixOf(styles);
      return `<p class="field-help">소설을 2~3개 고르세요. 평균을 내지 않고, 장면마다 가장 좋은 쓰는 법을 엮어 새 문체 하나를 만듭니다. 목소리는 뼈대로 고른 소설을 따릅니다.</p>
        ${styles.length < 2 ? '<p class="omen-box">섞으려면 문체를 뽑은 소설이 2개 있어야 합니다. 서재에서 소설을 하나 더 읽혀 주세요.</p>' : `<div class="cast-list">${styles.map(s => { const at = mix.indexOf(s); return `<div class="cast-card ${at >= 0 ? 'is-on' : ''}"><label class="cast-check"><input type="checkbox" data-style-mix="${esc(s.id)}" ${at >= 0 ? 'checked' : ''} ${making ? 'disabled' : ''}><span><b>${s.isMade ? '★ ' : ''}${esc(s.title)}</b><small>${esc(kinds(s))}</small></span></label>${at < 0 ? '' : `<div class="cast-buttons"><button type="button" class="pill-btn ${at ? '' : 'active'}" data-style-spine="${esc(s.id)}" aria-pressed="${!at}" ${making ? 'disabled' : ''}>${at ? '뼈대로' : '뼈대'}</button></div>`}</div>`; }).join('')}</div>
        <div class="cast-buttons"><button type="button" class="btn btn-primary" data-style-blend ${mix.length > 1 && !making ? '' : 'disabled'}>${making === 'mix' ? '새 문체를 만드는 중' : '새 문체 만들기'}</button></div>
        <p class="field-help" role="status">${making === 'mix' ? '쓰는 법을 고르고 본보기 글을 새로 쓰고 있습니다. 30초쯤 걸립니다.' : `만드는 데 약 ${BLEND_WON}원입니다. 만든 뒤에도 말로 고칠 수 있습니다.`}</p>`}`;
    }
    const option = (value, text, now) => `<option value="${esc(value)}" ${value === now ? 'selected' : ''}>${esc(text)}</option>`;
    // Picks made here explain the draft only while both say the same
    const known = !cast.style || sameStyle(cast.style, composeCraft(picks, new Map(styles.map(s => [s.id, s.craft]))));
    return `<p class="field-help">장면마다 어느 작품의 문체를 쓸지 고릅니다. 섞지 않고 그대로 씁니다.${known ? '' : ' 여기서 고르면 지금 문체를 바꿉니다.'}</p>
      <div class="cast-styles">${STYLE_PICKS.map(([key, label]) => { const now = known ? picks[key] || '' : ''; return `<label>${label}<select data-style-pick="${key}">${option('', key === 'main' ? '다크호러 문체 (게임 기본)' : '기본과 같게', now)}${styles.filter(s => key === 'main' || s.craft.scenes[key]).map(s => option(s.id, s.title, now)).join('')}</select></label>`; }).join('')}</div>`;
  }

  /** What the style is laid beside: the novels it was mixed from, or what the games have now. */
  function rivals() {
    const mix = way === 'mix' ? mixOf(getStyles()) : [];
    return mix.length > 1 ? mix.map(s => ({ title: s.title, style: readStyle(s.craft) })) : [{ title: live.cast.style ? '지금 나가 있는 문체' : '다크호러 문체 (게임 기본)', style: live.cast.style }];
  }

  /** The ways of telling: how much of each, one scene to try them on, and how the game's own scenes have come out. */
  function waysHtml() {
    const off = making || trial?.busy || sample?.busy ? 'disabled' : '';
    const log = getChecks();
    const shelf = getShelf();
    const used = (shelf?.shelf || 0) + (shelf?.ai || 0);
    const isSent = sameMix(cast.mix, live.cast.mix);
    return `<div class="cast-form"><h4>작법 묶음</h4>
      <p class="field-help">문체는 문장의 소리이고, 작법은 재미의 짜임입니다. 장면마다 작법 ${WAYS.length}가지 가운데 한두 가지를 골라 위 문체와 합칩니다. 무엇을 자주 고를지 정해 주세요.${isSent ? '' : ' <b class="cast-state changed">아직 보내지 않았습니다.</b>'}</p>
      <div class="cast-styles">${Object.entries(FLAVOURS).map(([id, label]) => `<label>${label}<select data-mix="${id}" ${off}>${AMOUNTS.map((a, i) => `<option value="${i}" ${amountOf(cast.mix, id) === i ? 'selected' : ''}>${a}</option>`).join('')}</select></label>`).join('')}</div>
      <details><summary>작법 ${WAYS.length}가지 보기</summary>${Object.entries(FLAVOURS).map(([id, label]) => `<p><b>${label}</b></p><ul>${WAYS.filter(w => w.flavour === id).map(w => `<li><b>${esc(w.name)}</b>${w.part === 'fight' ? ' (싸움)' : ''} ${esc(w.say)}</li>`).join('')}</ul>`).join('')}</details>
      <p><b>창고 글</b></p><p class="field-help">이동, 휴식, 일, 살펴보기, 의뢰처럼 평범한 턴은 미리 써 둔 글 ${SHELF.length}편에서 맞는 것을 꺼냅니다. 싸움과 사건은 게임이 이미 가진 글을 처음 한 번 그대로 씁니다. AI 비용이 없고 기다리지 않습니다. 한 게임에서 같은 글은 다시 나오지 않습니다. 직접 적은 행동, 대화, 딸의 단서, 대성공과 대실패, 우두머리 싸움, 처음 가는 세력의 집은 늘 AI가 씁니다. 문체를 바꾸어도 창고 글은 바뀌지 않으니, 새 문체로만 쓰고 싶으면 ‘안 씀’을 고르세요.</p>
      <div class="cast-styles"><label>창고 글<select data-mix="shelf" ${off}>${SHELF_AMOUNTS.map((a, i) => `<option value="${i}" ${amountOf(cast.mix, 'shelf') === i ? 'selected' : ''}>${a}${['', ' (이어서 2번까지)', ' (이어서 4번까지)'][i]}</option>`).join('')}</select></label></div>
      <p class="field-help">${used ? `이 기기에서 한 게임의 글 ${used}개 가운데 ${shelf.shelf}개(${Math.round(shelf.shelf / used * 100)}%)가 창고에서 나왔습니다.` : '아직 기록이 없습니다. 게임을 하면 이 기기에 쌓입니다.'}</p>
      <details><summary>창고 글 ${SHELF.length}편 읽기</summary>${Object.entries({ travel: '다른 도시로 가기', go: '도시 안에서 가기', rest: '쉬기', work: '일하기', wait: '기다리기', search: '살펴보기', case: '의뢰', take: '부탁 들어주기' }).map(([id, label]) => `<p><b>${label}</b></p>${SHELF.filter(x => x.act === id).map(x => `<details><summary>${esc(x.name)}${x.when.won === undefined ? '' : x.when.won ? ' (성공)' : ' (실패)'}</summary><p style="white-space:pre-line">${esc(x.text.replace(/\{c(:[^}]*)?\}/g, '○○').replace(/\{s(:[^}]*)?\}/g, '□□').replace(/\{n(:[^}]*)?\}/g, '△△'))}</p></details>`).join('')}`).join('')}</details>
      <p><b>시험 쓰기</b></p><p class="field-help">지금 고른 문체와 작법으로 장면 하나를 씁니다. 한 번에 약 5원입니다. 누를 때마다 다른 작법이 나옵니다.</p>
      <div class="cast-buttons">${Object.entries(TRIALS).map(([k, label]) => `<button type="button" class="btn btn-secondary" data-sample="${k}" ${off}>${label} 장면 쓰기</button>`).join('')}</div>
      ${sample?.busy ? '<p role="status">쓰는 중입니다. 20초쯤 걸립니다.</p>' : sample?.failure ? `<p role="status">${esc(sample.failure)}</p>` : sample ? `<div class="omen-box" role="status"><b>쓴 작법:</b> ${sample.ways.map(w => `${esc(w.name)} (${FLAVOURS[w.flavour]})`).join(' + ') || '없음'}<br><b>글 검사:</b> ${sample.faults.map(f => FAULTS[f]).join(', ') || '걸린 것 없음'}</div><div class="cast-compare"><section><p>${esc(sample.text)}</p></section></div>` : ''}
      <p><b>글 검사 기록</b></p><p class="field-help">${log?.n ? `이 기기에서 한 게임의 AI 글 ${log.n}개 가운데 ${log.clean}개가 걸린 것 없이 나왔습니다.${Object.entries(log.by).filter(([f]) => FAULTS[f]).sort((a, b) => b[1] - a[1]).map(([f, n]) => ` ${FAULTS[f]} ${n}번.`).join('')}` : '아직 기록이 없습니다. 게임을 하면 이 기기에 쌓입니다.'} ${log?.again ? `${log.again}번은 크게 걸려 다시 썼습니다. ` : ''}검사는 비용이 없습니다. 말이 없거나 되풀이한 글처럼 크게 걸린 것만 한 번 다시 쓰고, 그때만 약 5원이 더 듭니다.</p></div>`;
  }

  async function writeSample(kind) {
    const { style, mix } = cast;
    sample = { kind, busy: true };
    render();
    let next;
    try { next = { kind, ...(await tryWriting({ style, mix, kind })) }; } catch (err) { next = { failure: `써 보지 못했습니다. ${err.message}` }; }
    if (!sample?.busy) return;
    sample = next;
    render();
  }

  function styleHtml() {
    const styles = getStyles();
    const exact = cast.style && styles.find(s => sameStyle(s.craft, cast.style));
    way ||= (picks.mix?.length && !exact) ? 'mix' : cast.style && !exact ? 'parts' : 'one';
    const isSent = sameStyle(cast.style, live.cast.style);
    const title = exact ? `《${esc(exact.title)}》` : cast.style ? '새로 만든 문체 (아직 이름 없음)' : '다크호러 문체 (게임 기본)';
    const others = rivals();
    const off = making || trial?.busy ? 'disabled' : '';
    return `<div class="cast-form"><h4>게임에 쓸 문체</h4>
      <p><b>${isSent ? '지금 게임에 나가 있는 문체' : '보낼 문체'}</b> ${title}${cast.style ? '' : isSent ? '' : ' (보내면 모두의 게임이 기본 문체로 돌아갑니다)'}</p>
      ${styles.length ? `<div class="cast-buttons" role="group" aria-label="문체를 정하는 방법">${STYLE_WAYS.map(([id, label]) => `<button type="button" class="pill-btn ${way === id ? 'active' : ''}" aria-pressed="${way === id}" data-style-way="${id}">${label}</button>`).join('')}</div>${wayHtml(styles, exact)}` : '<p class="omen-box">아직 뽑은 문체가 없습니다. 서재의 ‘1. 페르소나’나 작품 도감에서 소설의 문체를 먼저 뽑아 주세요. 다른 기기에서 뽑았다면 같은 Google 계정으로 로그인해 주세요.</p>'}
      ${cast.style ? `<div class="cast-made"><p><b>이 문체의 쓰는 법</b></p>${made?.note ? `<p class="field-help" role="status">${esc(made.note)}</p>` : ''}
        ${styleDetails(cast.style, made?.why)}</div>
        <div><p><b>같은 장면으로 견주기</b></p><p class="field-help">견줄 글: ${others.map(o => esc(o.title)).join(', ')}, 새 문체. 약 ${Math.round((others.length + 1) * 4 + 1)}원입니다.</p>
        <div class="cast-buttons">${Object.entries(TRIALS).filter(([k]) => cast.style.scenes[k]).map(([k, label]) => `<button type="button" class="btn btn-secondary" data-style-try="${k}" ${off}>${label} 장면</button>`).join('')}</div>
        ${trial?.busy ? '<p role="status">나란히 쓰는 중입니다. 30초쯤 걸립니다.</p>' : trial?.failure ? `<p role="status">${esc(trial.failure)}</p>` : trial ? `${trial.why ? `<p class="omen-box" role="status"><b>AI의 추천: ${esc(trial.told[trial.best].title)}</b><br>${esc(trial.why)}${trial.weak ? `<br>아쉬운 점: ${esc(trial.weak)}` : ''}<br><small>이름을 가리고 고르게 했습니다. 참고만 하고 직접 읽고 정해 주세요.</small></p>` : ''}<div class="cast-compare">${trial.told.map(t => `<section><h4>${esc(t.title)}</h4><p>${esc(t.text)}</p></section>`).join('')}</div>` : ''}</div>
        <label>말로 고치기<input type="text" class="free-input" maxlength="200" data-style-wish value="${esc(wish)}" placeholder="예: 전투를 더 거칠고 빠르게" ${off}></label>
        <div class="cast-buttons"><button type="button" class="btn btn-secondary" data-style-adjust ${off}>${making === 'adjust' ? '고치는 중' : `이대로 고치기 (약 ${ADJUST_WON}원)`}</button></div>
        ${exact ? '' : `<label>이름 붙여 저장<input type="text" class="free-input" maxlength="30" data-style-name value="${esc(styleName)}" placeholder="예: 도시괴전기 문체" ${off}></label>
        <div class="cast-buttons"><button type="button" class="btn btn-secondary" data-style-save ${off}>내 문체로 저장</button></div>
        <p class="field-help">저장하면 ‘하나만 쓰기’에 ★로 나오고, 서재에서 소설을 쓸 때도 고를 수 있습니다.</p>`}
        <div class="cast-buttons"><button type="button" class="pill-btn" data-style-off ${off}>게임 기본 문체로 되돌리기</button></div>` : ''}
      <p class="field-help">쓰는 법과 새로 쓴 본보기 글만 보냅니다. 작품 제목과 원작의 글은 보내지 않습니다.</p></div>${waysHtml()}`;
  }

  /** Runs work on a style; the screen shows it, and nothing else can be pressed meanwhile. */
  async function work(name, job) {
    making = name;
    trial = null;
    render();
    let next = null;
    let note = '';
    try { next = await job(); } catch (err) { note = `문체를 만들지 못했습니다. ${err.message}`; }
    making = '';
    if (next?.craft) { setStyle(next.craft); made = { why: next.why, note: next.note }; render(); } else { render(); toast(note || '문체를 만들지 못했습니다. 한 번 더 눌러 주세요.'); }
  }
  const labels = kinds => kinds.map(kindLabel).join(', ');
  const blend = () => work('mix', async () => {
    styleName = '';
    const next = await blendStyles(mixOf(getStyles()).map(s => s.craft));
    return { ...next, note: next.missing.length ? `새로 만들지 못한 장면: ${labels(next.missing)}. 원래 소설의 것을 그대로 두었습니다. 다시 만들면 바뀔 수 있습니다.` : '새 문체를 만들었습니다. 아래에서 같은 장면으로 견주어 보세요.' };
  });
  async function adjust() {
    if (wish.trim().length < 2) { toast('어떻게 고칠지 적어 주세요.'); return; }
    const asked = wish.trim();
    await work('adjust', async () => {
      const next = await adjustStyle(cast.style, asked);
      if (!next.changed.length) throw new Error('그 말로는 바꿀 곳을 찾지 못했습니다. 조금 더 자세히 적어 주세요.');
      wish = '';
      return { ...next, note: `“${asked}” — 고친 장면: ${labels(next.changed)}` };
    });
  }
  async function saveMade() {
    const name = styleName.trim();
    if (!name) { toast('문체의 이름을 적어 주세요.'); return; }
    if (!(await saveStyle(name, cast.style))) { toast('같은 이름의 작품이 있습니다. 다른 이름을 적어 주세요.'); return; }
    styleName = '';
    toast(`‘${name}’ 문체를 저장했습니다.`);
    render();
  }

  function setStyle(style) { cast = { ...cast, style: readStyle(style) }; trial = null; sample = null; made = null; keep(); render(); }

  const keepPicks = next => { picks = next; try { localStorage.setItem(PICKS_KEY, JSON.stringify(picks)); } catch { /* the choice then has to be made again */ } };

  const pickOne = id => { keepPicks({ main: id }); setStyle(getStyles().find(s => s.id === id)?.craft); };

  async function compare(kind) {
    const style = cast.style;
    const list = [...rivals(), { title: '새 문체', style }];
    trial = { kind, busy: true };
    render();
    let next;
    try {
      const { texts, ...judged } = await tryStyles(list.map(l => l.style), kind);
      next = { kind, told: list.map((l, i) => ({ title: l.title, text: texts[i] || '이 글은 AI가 다 쓰지 못했습니다.' })), ...judged };
    } catch (err) { next = { failure: `써 보지 못했습니다. ${err.message}` }; }
    if (!trial?.busy || !sameStyle(style, cast.style)) return; // another style was picked in the meantime
    trial = next;
    render();
  }

  function render() {
    const { problems } = checkCast(cast);
    const changed = !same();
    const user = getUser();
    root.innerHTML = `
      <p class="field-help">${live.version && hasAny(live.cast) ? `지금 모두의 게임에 나가 있는 것: ${count(live.cast)} (${when(live.publishedAt)})` : '아직 게임에 보낸 것이 없습니다.'}${changed ? ' <b class="cast-state changed">보내지 않은 변경이 있습니다.</b>' : ''}</p>
      ${isOff() ? '<p class="field-help">지금은 고정 시나리오를 쓰고 있어 여기서 보낸 것이 게임에 나오지 않습니다. 맨 위에서 자유 모험으로 돌아가면 나옵니다.</p>' : ''}
      <div class="cast-buttons" role="tablist"><button type="button" role="tab" class="pill-btn ${group === 'books' ? 'active' : ''}" aria-selected="${group === 'books'}" data-group="books">추출한 작품 ${books.count()}</button>${CAST_GROUPS.map(g => `<button type="button" role="tab" class="pill-btn ${g === group ? 'active' : ''}" aria-selected="${g === group}" data-group="${g}">${NAMES[g]} ${cast[g].length}</button>`).join('')}<button type="button" role="tab" class="pill-btn ${group === 'style' ? 'active' : ''}" aria-selected="${group === 'style'}" data-group="style">문체와 작법</button></div>
      <datalist id="castCities">${editing ? CITIES.map(c => `<option value="${esc(cityLabel(c.id))}">`).join('') : ''}</datalist>
      ${editing ? formHtml() : picking ? pickHtml() : `${group === 'books' ? books.html() : group === 'style' ? styleHtml() : `
        <div class="cast-buttons">${group === 'events' ? '' : '<button type="button" class="btn btn-secondary" data-pick>창고에서 고르기</button>'}<button type="button" class="btn btn-secondary" data-make>새로 만들기</button></div>
        <div class="cast-list">${cast[group].map(cardHtml).join('') || `<p class="field-help">${NAMES[group]}${group === 'beasts' ? '가' : '이'} 아직 없습니다. ${CAST_MOST[group]}개까지 넣을 수 있습니다.</p>`}</div>`}
        ${problems.length ? `<div class="sc-problems"><strong>보내기 전에 고칠 곳 ${problems.length}개</strong>${problems.map(p => `<p>${NAMES[p.group]} ‘${esc(p.name || '이름 없음')}’: ${esc(p.message)}</p>`).join('')}</div>` : ''}
        <div class="cast-buttons cast-send"><button type="button" class="btn btn-secondary" data-try ${hasAny(cast) && !problems.length ? '' : 'disabled'}>내 게임에서 시험</button>
          ${user ? `<button type="button" class="btn btn-primary" data-send ${changed && !problems.length && !sending ? '' : 'disabled'}>${sending ? '보내는 중' : '모두의 게임에 보내기'}</button>` : '<button type="button" class="btn btn-primary" data-login>Google 로그인하고 보내기</button>'}
          ${changed ? '<button type="button" class="pill-btn" data-undo>보낸 상태로 되돌리기</button>' : ''}</div>`}`;
  }

  /** What stands in the form now, laid over the entry. */
  function collect() {
    root.querySelectorAll('[data-field]').forEach(f => { editing[f.dataset.field] = ['level', 'days'].includes(f.dataset.field) ? Number(f.value) : f.value.trim(); });
    root.querySelectorAll('[data-way]').forEach(box => box.querySelectorAll('[data-way-field]').forEach(f => { editing.ways[box.dataset.way][f.dataset.wayField] = f.value.trim(); }));
    const city = root.querySelector('[data-city]').value.trim();
    const found = city ? cityFrom(city) : null;
    editing.city = found?.id || '';
    idea = root.querySelector('[data-idea]')?.value || '';
    return !city || Boolean(found);
  }

  async function draft() {
    const known = collect();
    if (!known) return toast('그런 도시를 찾지 못했습니다. 목록에서 골라 주세요.');
    if (idea.trim().length < 5) return toast('무슨 일이 벌어지는지 한 줄로 적어 주세요.');
    if ((editing.text || editing.ways.some(w => w.win)) && !confirm('지금 적힌 사건 내용을 AI가 쓴 초안으로 바꿀까요?')) return;
    const { id } = editing;
    drafting = true;
    render();
    let next = null;
    let failure = 'AI가 쓸 수 있는 초안을 주지 않았습니다. 한 번 더 눌러 주세요.';
    try {
      const foe = ['beasts', 'people', 'factions'].flatMap(g => cast[g]).find(x => x.id === editing.foe) || null;
      next = readEventDraft(await ask(buildEventPrompt(idea, { city: cityLabel(editing.city), foe, factions: cast.factions })), editing);
    } catch (err) { failure = `초안을 받지 못했습니다. (${err.message})`; }
    drafting = false;
    if (editing?.id !== id) return; // closed in the meantime
    if (next) editing = next; else toast(failure);
    render();
  }

  async function pick() {
    try {
      const works = await listWorks();
      picking = { works, items: vaultItems(works), query: '' };
      render();
    } catch { toast('이 브라우저에서는 창고를 열 수 없습니다.'); }
  }

  function take(key) {
    editing = entryFor(picking.works, picking.items.find(i => i.key === key), group);
    picking = null;
    render();
  }

  function store() {
    if (!collect()) return toast('그런 도시를 찾지 못했습니다. 목록에서 골라 주세요.');
    const next = structuredClone(editing);
    const at = cast[group].findIndex(x => x.id === next.id);
    const list = at < 0 ? [...cast[group], next] : cast[group].map((x, i) => (i === at ? next : x));
    const problem = checkCast({ ...cast, [group]: list }).problems.find(p => p.group === group && (p.id === next.id || !p.id));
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
        cast = { v: 1, ...Object.fromEntries(CAST_GROUPS.map(g => [g, [...cast[g], ...added(g)]])), style: sameStyle(cast.style, before.style) ? live.cast.style : cast.style, mix: sameMix(cast.mix, before.mix) ? live.cast.mix : cast.mix };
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
  root.addEventListener('change', event => {
    const { stylePick, styleMix, mix: flavour } = event.target.dataset;
    if (flavour) {
      cast = { ...cast, mix: readMix({ ...Object.fromEntries([...Object.keys(FLAVOURS), 'shelf'].map(id => [id, amountOf(cast.mix, id)])), [flavour]: Number(event.target.value) }) };
      sample = null;
      keep(); render();
      root.querySelector(`[data-mix="${flavour}"]`)?.focus();
      return;
    }
    books.onChange(event.target);
    if (styleMix) {
      const mix = (picks.mix || []).filter(id => id !== styleMix && getStyles().some(s => s.id === id));
      if (event.target.checked && mix.length >= BLEND_MOST) toast(`${BLEND_MOST}개까지 섞을 수 있습니다.`);
      else keepPicks({ ...picks, mix: event.target.checked ? [...mix, styleMix] : mix });
      render();
      root.querySelector(`[data-style-mix="${CSS.escape(styleMix)}"]`)?.focus();
      return;
    }
    if (!stylePick) return;
    // Selects show what they stand for, so all of them are read
    keepPicks(Object.fromEntries([...root.querySelectorAll('[data-style-pick]')].map(s => [s.dataset.stylePick, s.value]).filter(([, value]) => value)));
    setStyle(composeCraft(picks, new Map(getStyles().map(s => [s.id, s.craft]))));
    root.querySelector(`[data-style-pick="${stylePick}"]`)?.focus();
  });
  root.addEventListener('input', event => {
    books.onInput(event.target);
    if ('styleWish' in event.target.dataset) wish = event.target.value;
    if ('styleName' in event.target.dataset) styleName = event.target.value;
  });
  root.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { dataset: d } = button;
    if (drafting || making || books.isBusy()) return;
    if (d.group) { group = d.group; editing = null; picking = null; render(); if (group === 'books') await loadBooks(); }
    else if (await books.onClick(d)) return;
    else if (d.styleTry) await compare(d.styleTry);
    else if (d.sample) await writeSample(d.sample);
    else if (d.styleWay) { way = d.styleWay; render(); }
    else if (d.styleOne) pickOne(d.styleOne);
    else if (d.styleSpine) { keepPicks({ ...picks, mix: [d.styleSpine, ...picks.mix.filter(id => id !== d.styleSpine)] }); render(); }
    else if ('styleBlend' in d) await blend();
    else if ('styleAdjust' in d) await adjust();
    else if ('styleSave' in d) await saveMade();
    else if ('styleOff' in d) { picks = {}; localStorage.removeItem(PICKS_KEY); setStyle(null); }
    else if ('cancel' in d) { editing = null; picking = null; render(); }
    else if ('pick' in d) await pick();
    else if (d.take) take(d.take);
    else if ('make' in d) { idea = ''; editing = { id: newCastId(), city: '', level: 2, ...({ beasts: { habit: 'press' }, events: { days: 7, reward: 'gold', foe: '', ways: ['angel', 'demon', 'human'].map(newWay) } }[group] || { side: 'neutral' }) }; render(); }
    else if (d.edit) { idea = ''; editing = structuredClone(cast[group].find(x => x.id === d.edit)); render(); }
    else if ('draft' in d) await draft();
    else if ('wayAdd' in d) { collect(); editing.ways.push(newWay(Object.keys(EVENT_WAYS).find(path => !editing.ways.some(w => w.path === path)) || 'human')); render(); }
    else if (d.wayDrop) { collect(); editing.ways.splice(Number(d.wayDrop), 1); render(); }
    else if (d.drop) {
      const item = cast[group].find(x => x.id === d.drop);
      if (!confirm(`‘${item.name}’을(를) 목록에서 뺄까요?`)) return;
      cast = { ...cast, [group]: cast[group].filter(x => x.id !== d.drop) };
      keep();
      render();
    } else if ('try' in d) onTry(checkCast(cast).cast, (CAST_GROUPS.includes(group) && cast[group].find(x => x.city)?.city) || CAST_GROUPS.flatMap(g => cast[g]).find(x => x.city)?.city || '');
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
    if (books.isBusy()) return;
    if (!editing && !picking && !sending) {
      cast = structuredClone(draft ? draft.cast : live.cast);
      base = draft ? draft.base : live.version;
    }
    render();
    loadBooks();
  }
  return { show, refreshAccount: () => { if (!editing && !picking && !making && !books.isBusy()) loadBooks().then(render); } };
}
