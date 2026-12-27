// The book of the great houses: who owns what, who is after whom, and what happened. It only reads the game.
import { CHAEBOL_RULES, FIRMS, chaebolOf, chaebolStatus, houseOf } from './core/chaebol.js?v=1.0.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { houseText } from './core/openWorld.js?v=1.49.0';
import { recordHtml } from './earthPanel.js?v=1.50.0';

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

function houseHtml(h, esc) {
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
      ${row('갚을 돈', debts(h.owes, 'from'))}${row('받을 돈', debts(h.lent, 'to'))}`}</dl></details>`;
}

/** Fills the window with the houses as they stand on this day. */
export function openChaebol(body, state, { escapeHtml, day }) {
  const { open } = state.story;
  const log = open.chaebol?.log || [];
  body.innerHTML = `<div class="house-book">
    <p class="earth-legend">세계의 돈을 쥔 여덟 집입니다. 스스로 회사를 뺏고, 빚을 지우고, 손을 잡고 배신합니다. 이름을 누르면 속사정이 보입니다.</p>
    <h4>지금 벌어지는 일</h4>${pendingHtml(open, day, escapeHtml)}
    <h4>여덟 집의 판도</h4><p class="earth-none">회사가 많은 순서입니다. 금색 회사는 남에게서 빼앗은 것입니다.</p>
    ${chaebolStatus(open).map(h => houseHtml(h, escapeHtml)).join('')}
    <h4>돈의 기록</h4>${log.length ? recordHtml(log.slice(-40).reverse().map(e => ({ day: e.day, mine: BIG.test(e.kind), text: houseText(open, e, e.day) })), escapeHtml) : `<p class="earth-none">아직 아무 일도 없습니다. ${CHAEBOL_RULES.START}일째부터 움직입니다.</p>`}</div>`;
}
