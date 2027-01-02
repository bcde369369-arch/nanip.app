// Heart Panel: the book of 심법 and what the player has learned in this game.
// The admin reads all of the book; a player reads what was ever learned on this device and sees how much is still hidden.
import { changeChoice, hardenChoice, hardenedOf, knownArts, limitIn, limitOf, mainArt, memoriesOf, rulesOf, savingNow, severityOf, stageOf, trainChoice, turnInto, vesselOf } from './core/heartRules.js?v=1.25.0';
import { canChange, CHANGE, CHANGES, changesOf, EAT, eatenOf, eatOf, giftsOf, nextChange } from './core/heartDepths.js?v=1.2.0';
import { POWERS, usesInner } from './core/powers.js?v=1.3.0';
import { knowsTrade } from './core/bookTrade.js?v=1.7.0';
import { fitLabel } from './core/affinity.js?v=1.4.0';
import { giftFit } from './core/forms.js?v=1.39.0';
import { carveBlocked } from './core/carving.js?v=1.20.0';
import { colorHtml, giftsHtml, memoriesHtml } from './engravingPanel.js?v=1.114.0';
import { makerOf } from './core/engraving.js?v=1.9.0';
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS, findArts, soundsLike } from './core/heartArts.js?v=1.7.0';

const KEY = 'nanip_heart_book_v1';
const PAGE = 30;
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const options = (all, things) => `<option value="">${all}</option>${Object.entries(things).map(([id, { name, ranks }]) => `<option value="${id}">${name}${ranks ? ` (${ranks})` : ''}</option>`).join('')}`;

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

const rulesHtml = (art, n = art.stages) => { const r = rulesOf(art, n); return `<dt>차는 때</dt><dd>${esc(art.fill)}.<br>게임에서는 ${r.fill} 공력 +${r.amount}</dd>
  <dt>효과</dt><dd>무공과 신체 능력을 쓸 때 공력 ${r.saving}% 아낌. 공력을 쌓을수록 최대 공력이 늘어남(${r.most ? `한계까지 +${r.most}` : '한계 없음'}, 쌓는 속도 +${art.growth}%)</dd>
  <dt>대가</dt><dd>${esc(art.cost)}.<br>게임에서는 이능력을 ${r.every}번 쓸 때마다 ${r.price}</dd>`; };
const facts = art => `<dl>
  <dt>뜻</dt><dd>${esc(art.mean)}${art.hanja ? ` (${art.hanja})` : ''}</dd>
  <dt>내력</dt><dd>${esc(art.text)} 새기고 나서 ${esc(makerOf(art).lost)}.</dd>
  ${rulesHtml(art)}
  <dt>한계</dt><dd>쌓은 공력 ${limitOf(art)?.toLocaleString('ko-KR') ?? '끝없음'}까지. 알맞은 내구 ${rulesOf(art).vit} 이상${canChange(art) ? `. 끝까지 익히고 가득 채우면 변성으로 한계가 ${CHANGE.times}배씩 커짐` : ''}</dd>${giftsOf(art).length ? `
  <dt>등급의 힘</dt><dd>${giftsOf(art).map(g => `${g.name}: ${g.about}`).join('.<br>')}</dd>` : ''}
  <dt>경지</dt><dd>${art.stages}성까지. 위 숫자는 끝까지 익혔을 때이고, 1성에서는 그 절반에서 시작합니다</dd></dl>`;
const tags = art => `${ART_LINES[art.line].name} · ${ART_SOURCES[art.source].name} · ${ART_GRADES[art.grade].name} (${ART_GRADES[art.grade].ranks})`;

/** seesAll: names are not hidden. otherNames: arts taken out of other novels, to warn of names that sound alike. */
export function openHeartArts(root, { seesAll, otherNames = [] }) {
  const alike = soundsLike(otherNames);
  const learned = new Set(loadHeartBook());
  let shown = PAGE;
  root.innerHTML = `
    <p class="field-help">공력은 무공과 신체 능력을 쓰는 힘의 양이고, 심법은 그 힘을 모으고 쓰는 방법입니다. 좋은 심법일수록 공력이 빨리 늘고 덜 들지만 대가도 큽니다.</p>
    <p class="field-help">비급은 아주 구하기 힘듭니다. 괴수를 물리치거나 위험한 곳을 수십 번 살펴야 한 권 나올까 말까 하고, 목숨처럼 믿어 주는 사람만 가르쳐 줍니다. 가장 하찮은 것도 1억 원이 넘어 아는 사람끼리만 몰래 거래합니다. 얻은 심법은 수련해서 성을 올립니다.</p>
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

/** What is stored, the limit and the body. */
function vesselHtml(state, stuck, busy, odds) {
  const v = vesselOf(state);
  const number = n => n.toLocaleString('ko-KR');
  const harden = hardenChoice(state);
  const { done, need } = hardenedOf(state);
  const words = v.over ? `한계를 ${Math.round(v.over * 100)}% 넘었습니다. 이능력 보정 +${v.by}. 힘을 쓰거나 수련할 때마다 ${Math.round(v.risk * 100)}% 확률로 역류합니다. ${{ hurt: '역류하면 몸이 상합니다.', burst: '역류하면 공력이 모두 흩어집니다.', fall: v.isDeadly ? '이미 두 번 경고를 받았습니다. 이번에 역류하면 죽습니다.' : `역류하면 경지가 한 성 떨어집니다. 여기까지 와서 두 번 역류하면 그다음은 죽습니다(${v.warned}/2).` }[severityOf(v.over)]}`
    : v.isBeyond ? '한계를 넘기로 했습니다. 공력을 더 쌓으면 강해지지만 역류할 수 있습니다.'
      : v.isFull ? '이 심법이 담을 수 있는 만큼 다 찼습니다. 여기서 멈추거나, 더 깊은 심법으로 바꾸거나, 위험을 안고 한계를 넘을 수 있습니다.'
        : '공력이 차거나 수련할 때 쌓입니다. 많이 쌓을수록 최대 공력이 늘어납니다.';
  return `<div class="ha-train"><div>쌓은 공력 <b>${number(v.stored)}</b> / ${v.limit === null ? '끝없음' : number(v.limit)}</div>
      ${v.limit === null ? '' : `<div class="bar-track"><div class="bar-fill${v.over ? ' ha-over' : ''}" style="width:${Math.min(100, Math.round(v.stored / v.limit * 100))}%"></div></div>`}
      <p>${words}</p>
      ${v.isBeyond || v.isFull ? `<button type="button" class="pill-btn" data-beyond="${v.isBeyond ? 'off' : 'on'}" ${stuck ? 'disabled' : ''}>${v.isBeyond ? (v.over ? '넘친 힘 흩기' : '한계 안에 머물기') : '한계 넘기'}</button>` : ''}
      ${v.short ? `<p>몸이 이 심법을 따라가지 못합니다(내구 ${state.stats.VIT} / ${v.need}). 무리할 때 더 쉽게 다칩니다.</p>
      <button type="button" class="pill-btn" data-harden ${busy || harden.blocked ? 'disabled' : ''}>몸 단련하기</button><p>${harden.blocked ? esc(harden.blocked) : `${esc(odds(harden))} · 단련 ${done}/${need}, 다 차면 내구 +1. 수련과 합쳐 하루에 한 번입니다.`}</p>` : ''}</div>`;
}

/** 변성: how far the art has changed, and the trial when it is ready. */
function changeHtml(state, art, busy, odds) {
  if (!canChange(art)) return '';
  const list = changesOf(state, art);
  const choice = changeChoice(state);
  const next = CHANGES[nextChange(state)];
  return `<div class="ha-train"><div><b>변성</b> ${list.length ? `${list.length}번 · ${list.map(id => CHANGES[id].name).join(', ')}` : '아직 없음'}</div>
    ${choice.blocked ? `<p>${esc(choice.blocked)}</p>` : `<button type="button" class="pill-btn" data-change ${busy ? 'disabled' : ''}>변성 받아들이기</button>
    <p>${esc(odds(choice))} · 주사위와 세 문양으로 정해집니다. 이기면 한계가 ${CHANGE.times}배가 되고, 지금까지 걸어온 길에 따라 ‘${next.name}’이 됩니다(${next.about}). 실패하면 다치고 쌓은 공력의 ${CHANGE.lost * 100}%를 잃습니다.</p>`}</div>`;
}

/** 공력 into another power, from the upper grades on. */
function turnHtml(state, busy) {
  const ways = ['ghost', 'mana'].map(id => ({ id, ...turnInto(state, id) })).filter(w => state.powers?.[w.id]?.max > 0);
  if (!giftsOf(mainArt(state)).some(g => g.name === '바꾸는 공력') || !ways.length) return '';
  return `<div class="ha-train"><div><b>공력 바꾸기</b></div><div class="ha-turn">${ways.map(w => `<button type="button" class="pill-btn" data-turn="${w.id}" ${busy || w.blocked ? 'disabled' : ''}>${POWERS[w.id].name}으로${w.blocked ? '' : ` (공력 -${w.cost}, ${POWERS[w.id].name} +${w.gain})`}</button>`).join('')}</div>${ways.filter(w => w.blocked).map(w => `<p>${esc(w.blocked)}</p>`).join('')}</div>`;
}

/** 잠식: what the ability from the bottle does to somebody whose art cannot hold it. */
function eatHtml(state, art) {
  const gift = (state.skills || []).find(s => s.gift && usesInner(s));
  const by = gift ? eatOf(gift.rank, art) : 0;
  const eaten = eatenOf(state);
  if (!by && !eaten) return '';
  return `<div class="ha-train"><div><b>잠식</b> ${eaten} / ${EAT.most}</div>
    ${eaten ? `<div class="bar-track"><div class="bar-fill ha-over" style="width:${eaten}%"></div></div>` : ''}
    <p>${by ? `${art ? '지금 심법' : '심법 없는 몸'}으로는 ‘${esc(gift.name)}’의 힘을 담지 못합니다. 쓸 때마다 칠혼기록경이 귀력을 ${by * EAT.ghost}씩 태워 대신 받습니다. 귀력이 바닥나면 몸에 쌓입니다. ` : ''}${eaten ? '50부터 무공이 약해지고, 100이 되면 몸을 빼앗겼다가 겨우 돌아옵니다. 푹 자거나 수련에 성공하면 줄어듭니다.' : ''}</p></div>`;
}

/** How the ability from the bottle goes with this art; nothing when it uses another power. */
function fitHtml(state, art, isShort = false) {
  const fit = giftFit(state, art);
  if (!fit) return '';
  const how = isShort ? '' : `. ${fit.why}.${fit.id === 'clash' && !fit.isTamed ? ' 초식을 8번 써서 능숙해지면 부딪침이 사라지고, 18번 써서 통달하면 오히려 힘이 됩니다.' : ''}`;
  return `<p class="fit fit-${fit.id}">${esc(fitLabel(fit))}${esc(how)}</p>`;
}

/** The art in use and the others that are known, under the servants. */
export function renderHeartPanel(panel, state, { busy, odds, onChange, onTrain, onBeyond, onCarve, onTurn }) {
  panel.classList.toggle('hidden', !state.story?.open);
  if (!state.story?.open) return;
  const art = mainArt(state);
  const others = knownArts(state).filter(a => a !== art);
  const at = art && stageOf(state, art);
  const train = art && trainChoice(state);
  const stuck = busy || Boolean(state.story.open.event);
  panel.innerHTML = art
    ? `<summary><strong>심법</strong> ${esc(art.name)} ${at.n}성 · 공력 ${savingNow(state, art)}% 아낌${others.length ? ` · 다른 심법 ${others.length}` : ''}</summary>
      ${fitHtml(state, art)}
      <div class="ha-train"><div><b>${at.n}성</b> / ${at.most}성 <span>${at.isDone ? '끝까지 익혔습니다' : at.atWall ? '벽에 닿았습니다. 넘으면 다음 성으로 오릅니다' : `다음 성까지 ${at.points} / ${at.need}`}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${at.isDone ? 100 : Math.round(at.points / at.need * 100)}%"></div></div>
        <button type="button" class="pill-btn" data-train ${busy || train.blocked ? 'disabled' : ''}>${at.atWall ? `${at.n}성 벽 넘기` : at.isDone ? '공력 쌓기' : '수련하기'}</button>
        <p>${train.blocked ? esc(train.blocked) : `${esc(odds(train))} · ${train.note.replace(/^[^·]+· /, '')}. ${at.atWall ? '주사위와 세 문양으로 정해집니다. 실패하면 다치고 쌓은 수련이 줄어듭니다.' : '하루에 한 번이 알맞습니다. 이능력을 쓰거나 공력이 찰 때도 조금씩 쌓입니다.'}`}</p></div>
      ${vesselHtml(state, stuck, busy, odds)}
      ${changeHtml(state, art, busy, odds)}
      ${turnHtml(state, busy)}
      ${eatHtml(state, art)}
      ${colorHtml(state)}
      <div class="ha-train"><button type="button" class="pill-btn" data-carve ${busy || carveBlocked(state) ? 'disabled' : ''}>남에게 새겨 주기</button><p>${esc(carveBlocked(state) || '내 공력과 기억을 떼어 동료나 종에게 무공을 새깁니다.')}</p>${giftsHtml(state)}</div>
      <div class="ha-list"><small>${tags(art)}</small><dl>${rulesHtml(art, at.n)}</dl>${memoriesHtml(art, memoriesOf(state, art))}</div>
      ${others.length ? `<ul>${others.map(a => `<li><div><b>${esc(a.name)}</b> <small>${stageOf(state, a).n}성 · ${tags(a)}</small><br><span>${rulesOf(a, stageOf(state, a).n).fill} 공력 +${rulesOf(a, stageOf(state, a).n).amount} · ${rulesOf(a, stageOf(state, a).n).saving}% 아낌 · 한계 ${limitIn(state, a)?.toLocaleString('ko-KR') ?? '끝없음'}</span>${memoriesHtml(a, memoriesOf(state, a))}${fitHtml(state, a, true)}</div>
        <button type="button" class="pill-btn" data-art="${a.id}" ${stuck ? 'disabled' : ''}>바꾸기</button></li>`).join('')}</ul><p>바꾸면 지금 공력의 절반과 쌓은 공력의 20%가 흩어지고, 새 심법의 한계를 넘는 만큼도 사라집니다. 올린 성은 그대로 남습니다.${state.story.open.event ? ' 눈앞의 일이 끝난 뒤에 바꿀 수 있습니다.' : ''}</p>` : ''}`
    : `<summary><strong>심법</strong> 아직 없음</summary>
      <p>심법은 공력을 모으고 쓰는 방법입니다. ${knowsTrade(state) ? '가장 하찮은 비급도 1억 원이 넘고, 붉은 시장(대구 서문시장, 도시마다 있는 붉은 시장의 뒷가게)의 뒷방에서만 몰래 거래됩니다. 그 방도 비어 있는 날이 더 많습니다. 괴수를 물리치거나 위험한 곳을 살피다 아주 드물게 만나고, 목숨처럼 믿어 주는 사람에게 배울 수도 있습니다.' : '세상에는 알려지지 않았습니다. 당신도 아직 그런 것이 전해진다는 말을 듣지 못했습니다. 괴수가 나오는 위험한 곳에 가거나, 당신을 믿는 사람의 이야기를 들어 보세요.'}</p>
      <p>${state.powers && !state.maxMp ? '첫 심법을 익히면 공력이 열립니다.' : '심법이 없으면 공력을 바닥까지 쓸 때 몸이 상할 수 있습니다.'}</p>
      ${eatHtml(state, null)}`;
  panel.querySelector('[data-carve]')?.addEventListener('click', onCarve);
  panel.querySelector('[data-change]')?.addEventListener('click', () => onTrain(changeChoice(state)));
  for (const btn of panel.querySelectorAll('[data-turn]')) btn.addEventListener('click', () => onTurn(btn.dataset.turn));
  panel.querySelector('[data-harden]')?.addEventListener('click', () => onTrain(hardenChoice(state)));
  panel.querySelector('[data-beyond]')?.addEventListener('click', event => onBeyond(event.currentTarget.dataset.beyond === 'on'));
  panel.querySelector('[data-train]')?.addEventListener('click', () => onTrain(train));
  for (const btn of panel.querySelectorAll('[data-art]')) btn.addEventListener('click', () => onChange(btn.dataset.art));
}
