// The book of the great houses: who owns what, who is after whom, and what happened. It only reads the game.
import { CHAEBOL_RULES, FIRMS, chaebolOf, chaebolStatus, houseOf } from './core/chaebol.js?v=1.3.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { WORKS, WORK, houseWorkOf, workText } from './core/intrigue.js?v=1.3.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { houseText } from './core/openWorld.js?v=1.53.0';
import { moneyHtml } from './venturePanel.js?v=1.2.0';
import { recordHtml } from './earthPanel.js?v=1.54.0';

const nameOf = id => houseOf(id).name;
const BIG = /^(won|held|seized|betrayed|fall|quarrel|crowned|spite|pact|broken)$/;
const row = (label, text) => (text ? `<dt>${label}</dt><dd>${text}</dd>` : '');

/** What everybody is waiting for: takeovers, loans about to fall due, quarrels. */
function pendingHtml(open, day, esc) {
  const c = chaebolOf(open);
  const left = n => (n <= 0 ? '오늘' : `${n}일 뒤`);
  const items = [
    ...c.bids.map(b => `<b>인수전</b> ${esc(nameOf(b.by))} → ${esc(nameOf(b.from))}의 ${esc(FIRMS[b.firm].name)} <small>${left(b.day + CHAEBOL_RULES.BID_DAYS - day)} 결판</small>`),
    ...(c.quarrel ? [`<b>후계 다툼</b> ${esc(nameOf(c.quarrel.house))}: ${esc(c.f[c.quarrel.house].heirs.join(' 대 '))} <small>${left(c.quarrel.day + CHAEBOL_RULES.QUARREL_DAYS - day)} 결정</small>`] : []),
    ...(c.ill ? [`<b>징조</b> ${esc(nameOf(c.ill.house))}의 총수가 쓰러졌다`] : []),
    ...(open.chaebol ? c.debts.filter(d => d.due - day <= CHAEBOL_RULES.WARN_DAYS).map(d => `<b>빚</b> ${esc(nameOf(d.to))} → ${esc(nameOf(d.from))} ${d.sum}조 원 <small>${left(d.due - day)} 갚는 날</small>`) : [])
  ];
  return items.length ? `<ul class="house-now">${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '<p class="earth-none">지금은 조용합니다. 조용할 때 돈이 움직입니다.</p>';
}

/** What the player can do about it: the work on offer, the work in hand, the secrets and the grudges. */
function mineHtml(here, { esc, choice, odds, canAct }) {
  const button = (how, id, label, className = 'pill-btn') => {
    const act = canAct ? choice(how, id) : null;
    return `<button type="button" class="${className}" data-how="${how}" data-id="${esc(id)}" ${act ? '' : 'disabled'}>${label}${act?.roll ? ` <small>${esc(odds(act))}</small>` : ''}</button>`;
  };
  const work = here.job ? `<article class="house-offer"><h5>맡은 일 <small>${esc(here.job.title)}</small></h5><p>${esc(here.job.step)}</p><p class="earth-none">${esc(here.job.at)} · 받을 돈 ${moneyText(here.job.pay)}</p></article>`
    : here.offers.length ? here.offers.map(o => `<article class="house-offer"><h5>${esc(nameOf(o.client))} <small>${WORKS[o.kind].name}</small></h5><p>“${esc(workText(o, WORKS[o.kind].ask))}”</p>
      <p class="earth-none">보수 <b class="house-taken">${moneyText(o.pay)}</b> · ${WORK.DAYS}일 안에 · 상대는 ${esc(nameOf(o.target))}</p>${button('take', o.id, '일을 맡는다', 'btn btn-primary')}</article>`).join('')
      : '<p class="earth-none">지금은 전화가 오지 않습니다. 재벌들이 다투면 일이 생깁니다. 이틀에 한 번 새로 들어옵니다.</p>';
  const secrets = here.secrets.map(s => `<article class="house-offer"><h5>${esc(s.house)} <small>${esc(s.name)}</small></h5><p>${esc(s.text)}</p><p class="earth-none">${esc(s.soul)}에게 들었습니다. 한 번만 쓸 수 있습니다.</p>
      <div class="house-uses">${button('sell', s.id, `입을 다무는 값 ${moneyText(s.pay)}`)}${button('tell', s.id, '세상에 알린다')}${button('hush', s.id, '원한을 덮는다')}</div></article>`).join('');
  return `<h4>나에게 온 일</h4>${canAct ? '' : '<p class="earth-short">지금은 눈앞의 일이 먼저입니다. 끝난 뒤에 고를 수 있습니다.</p>'}${work}
    ${here.souls.length || secrets ? `<h4>죽은 자가 아는 것</h4>${secrets}${here.souls.length ? `<div class="house-uses">${here.souls.map(s => button('ask', s.id, `${esc(s.name)}에게 묻는다 <small>${esc(s.size)}</small>`)).join('')}</div>` : ''}` : '<p class="earth-none">종으로 묶어 불러 둔 영혼에게 재벌의 비밀을 물을 수 있습니다.</p>'}
    ${here.grudge.length ? `<h4>나를 벼르는 집</h4><ul class="house-now">${here.grudge.map(g => `<li><b>${esc(g.name)}</b> 원한 ${g.grudge}${here.sign === g.name ? ' <span class="earth-short">사람을 보냈다</span>' : ''}</li>`).join('')}</ul>` : ''}
    ${here.log.length ? `<details class="house-past"><summary>내가 한 일 ${here.log.length}</summary>${recordHtml([...here.log].reverse(), esc)}</details>` : ''}`;
}

function houseHtml(h, esc, mine) {
  const list = ids => ids.map(id => esc(nameOf(id))).join(', ');
  const debts = (all, who) => all.map(d => `${esc(nameOf(d[who]))} ${d.sum}조 원 (${d.due}일째)`).join(', ');
  return `<details class="house-card${h.gone ? ' is-gone' : ''}">
    <summary><span><b>${esc(h.name)}</b><small>${esc(getCity(h.city).name)} · ${esc(h.trade)}</small></span><span class="house-state">${h.gone ? '' : `<b>${h.cash}조</b>`}<small>${esc(h.now)}</small></span></summary>
    <p>${esc(h.about)}</p>
    <dl>${h.gone ? row('무너진 날', `${h.gone.day}일째, ${esc(nameOf(h.gone.by))}에게`) : `
      ${row('자금', `<meter min="0" max="100" value="${h.cash}"></meter> ${h.cash}조 원`)}
      ${row('평판', `<meter min="0" max="100" value="${h.fame}"></meter> ${h.fame}`)}
      ${row('약점', `${esc(h.weak.name)} <small>${esc(h.weak.text)}</small>`)}
      ${row('총수', esc(h.head))}${row('후계', esc(h.heirs.join(', ')))}
      ${row('회사', h.firms.map(f => (f.taken ? `<b class="house-taken">${esc(f.name)}</b>` : esc(f.name))).join(', '))}
      ${row('동맹', list(h.allies))}${row('앙숙', list(h.foes))}
      ${row('나와의 사이', [mine.favour ? `일을 ${mine.favour}번 해 주었다` : '', mine.grudge ? `원한 ${mine.grudge}` : ''].filter(Boolean).join(', '))}
      ${row('갚을 돈', debts(h.owes, 'from'))}${row('받을 돈', debts(h.lent, 'to'))}`}</dl></details>`;
}

/** Fills the window with the houses as they stand on this day. */
export function openChaebol(body, state, { escapeHtml, day, here, choice, odds, canAct, onAct }, tab = 'houses') {
  const { open } = state.story;
  const log = open.chaebol?.log || [];
  const all = chaebolStatus(open);
  const tabs = `<div class="house-tabs" role="tablist">${[['houses', '판도와 일'], ['money', '내 돈']].map(([id, name]) => `<button type="button" role="tab" class="pill-btn" data-tab="${id}" aria-selected="${id === tab}">${name}</button>`).join('')}</div>`;
  body.innerHTML = tab === 'money' ? `<div class="house-book">${tabs}${moneyHtml(here.money, { esc: escapeHtml, choice, odds, canAct })}</div>` : `<div class="house-book">${tabs}
    <p class="earth-legend">우리나라의 열 집과 세계의 큰 집들입니다. 같은 나라의 집끼리, 세계의 큰 집끼리 다툽니다. 스스로 회사를 뺏고, 빚을 지우고, 손을 잡고 배신합니다. 이름을 누르면 속사정이 보입니다.</p>
    ${mineHtml(here, { esc: escapeHtml, choice, odds, canAct })}
    <h4>지금 벌어지는 일</h4>${pendingHtml(open, day, escapeHtml)}
    ${[['우리나라의 재벌', all.filter(h => h.country === 'KR')], ['세계의 재벌', all.filter(h => h.country !== 'KR')]].map(([title, list]) => `<h4>${title} ${list.length}</h4><p class="earth-none">회사가 많은 순서입니다. 금색 회사는 남에게서 빼앗은 것입니다.</p>${list.map(h => houseHtml(h, escapeHtml, houseWorkOf(state, h.id))).join('')}`).join('')}
    <h4>돈의 기록</h4>${log.length ? recordHtml(log.slice(-40).reverse().map(e => ({ day: e.day, mine: BIG.test(e.kind), text: houseText(open, e, e.day) })), escapeHtml) : `<p class="earth-none">아직 아무 일도 없습니다. ${CHAEBOL_RULES.START}일째부터 움직입니다.</p>`}</div>`;
  body.querySelector('.house-book').addEventListener('click', event => {
    const to = event.target.closest('[data-tab]');
    if (to) { openChaebol(body, state, { escapeHtml, day, here, choice, odds, canAct, onAct }, to.dataset.tab); body.querySelector(`[data-tab=${to.dataset.tab}]`).focus(); return; }
    const btn = event.target.closest('[data-how]');
    const act = btn && !btn.disabled && choice(btn.dataset.how, btn.dataset.id);
    if (act) onAct(act);
  });
}
