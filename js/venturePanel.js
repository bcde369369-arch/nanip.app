// The page of the player's own money in the book of houses: shares, small companies, and money for rebuilding or ruin.
import { REGIONS } from './core/houseList.js?v=1.0.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { FUND, MARKET, OWN, shareText } from './core/venture.js?v=1.29.0';
import { recordHtml } from './earthPanel.js?v=1.119.0';

const signed = (n, tail = '') => `${n > 0 ? '+' : ''}${n}${tail}`;
const tone = n => (n > 0 ? 'is-up' : n < 0 ? 'is-down' : '');

const PARTS = { home: { name: '우리나라' }, ...REGIONS };
const buttonOf = ({ esc, choice, odds, canAct }) => (how, id, label, className = 'pill-btn') => {
  const act = canAct ? choice(`v-${how}`, id) : null;
  return `<button type="button" class="${className}" data-how="v-${how}" data-id="${esc(id)}" ${act ? '' : 'disabled'}>${label}${act?.roll ? ` <small>${esc(odds(act))}</small>` : ''}</button>`;
};
function firmHtml(f, tools) {
  const { esc } = tools;
  const button = buttonOf(tools);
  return `<article class="house-offer"><h5>${esc(f.name)} <small>${esc(f.owner)}</small></h5>
    <p class="share-price"><b>${shareText(f.price)}</b> <span class="${tone(f.change)}">어제보다 ${signed(f.change, '%')}</span></p>
    ${f.signs.map(s => `<p class="share-sign">${esc(s)}</p>`).join('')}
    ${f.stake ? `<p>가진 주식 ${f.stake.n.toLocaleString('ko-KR')}주 · 넣은 돈 ${moneyText(f.stake.paid)} · 지금 ${moneyText(f.stake.worth)} <b class="${tone(f.stake.worth - f.stake.paid)}">${signed(Math.round((f.stake.worth / f.stake.paid - 1) * 100), '%')}</b></p>` : ''}
    <div class="house-uses">${f.stake ? `${button('sell', f.id, '모두 판다')}${button('half', f.id, '절반 판다')}` : ''}${MARKET.SUMS.map(sum => button('buy', `${f.id}:${sum}`, `${moneyText(sum)}어치 산다`)).join('')}</div></article>`;
}
const isLoud = f => f.stake || f.signs.length;
/** The companies of one part of the world of which nothing is heard. */
export const firmsHtml = (m, part, tools) => m.firms.filter(f => !isLoud(f) && f.region === part).map(f => firmHtml(f, tools)).join('');

export function moneyHtml(m, tools) {
  const { esc, canAct } = tools;
  if (!m) return '<p class="earth-none">아직 시장이 열리지 않았습니다. 3일째부터 재벌과 함께 움직입니다.</p>';
  const button = buttonOf(tools);
  const firm = f => firmHtml(f, tools);
  // What is owned comes first, then the companies of Korea and of the large houses
  const weight = f => (f.stake ? 0 : f.region === 'home' ? 1 : f.isSmall ? 3 : 2);
  const loud = m.firms.filter(isLoud).sort((a, b) => weight(a) - weight(b));
  const near = loud.slice(0, 10);
  const later = loud.slice(10);
  const all = m.firms.reduce((sum, f) => sum + (f.stake?.worth || 0), 0);
  return `<p class="earth-legend">가진 돈 ${moneyText(m.gold)}${all ? ` · 주식 ${moneyText(all)}` : ''}${m.made ? ` · 지금까지 ${m.made > 0 ? '번' : '잃은'} 돈 ${moneyText(Math.abs(m.made))}` : ''}</p>
    ${canAct ? '' : '<p class="earth-short">지금은 눈앞의 일이 먼저입니다. 끝난 뒤에 고를 수 있습니다.</p>'}
    ${m.squeeze ? `<h4>매각 요구서</h4><article class="house-offer"><p>${esc(m.squeeze.house)}에서 내 ${esc(m.squeeze.name)}를 사겠다고 합니다. ${m.squeeze.left}일 안에 답하지 않으면 며칠 문을 닫게 됩니다.</p>
      <div class="house-uses">${button('squeeze', 'fight', '찾아가 따진다')}${button('squeeze', 'pay', `${moneyText(m.squeeze.pay)} 주고 지킨다`)}${button('squeeze', 'sell', `${moneyText(m.squeeze.price)}에 넘긴다`)}</div></article>` : ''}
    <h4>주식</h4><p class="earth-none">뽑기가 아닙니다. 값은 재벌의 자금과 평판, 벌어진 일로만 바뀝니다. 인수에 성공하거나 빚을 갚거나 새 총수가 정해지면 오릅니다. 인수가 실패하거나 빚에 뺏기면 내립니다. 한 번 뛴 값은 날마다 조금씩 제자리로 돌아옵니다. 팔 때 ${Math.round(MARKET.FEE * 100)}%를 냅니다.</p>
    ${near.length ? near.map(firm).join('') : '<p class="earth-none">지금은 뚜렷한 징조가 없습니다.</p>'}
    ${later.length ? `<details class="house-past"><summary>징조가 있는 다른 회사 ${later.length}</summary>${later.map(firm).join('')}</details>` : ''}
    <h5 class="firm-parts">징조가 없는 회사</h5>
    ${Object.entries(PARTS).map(([id, p]) => `<details class="house-past" data-firms="${id}"><summary>${esc(p.name)} ${m.firms.filter(f => !isLoud(f) && f.region === id).length}</summary></details>`).join('')}
    <h4>내 회사 ${m.own.length}/${m.room}</h4>
    ${m.own.map(o => `<article class="house-offer"><h5>${esc(o.name)} <small>${esc(o.cityName)}${o.level > 1 ? ` · ${o.level}단계` : ''}</small></h5><p>${o.isShut ? `<span class="earth-short">문을 닫았습니다.${o.until ? ` ${o.until}일째에 다시 엽니다.` : ' 도시를 되찾아야 합니다.'}</span>` : `하루 ${o.day ? moneyText(o.day) : '벌이 없음'}`} · ${esc(o.gift)}</p>
      ${o.id === 'press' ? `<p>${m.printIn ? `다음 기사는 ${m.printIn}일 뒤에 낼 수 있습니다.` : `기사를 낼 집을 고릅니다. 평판 -${OWN.PRINT_FAME}, 나에 대한 원한 +${OWN.PRINT_GRUDGE}.`}</p>${m.printIn ? '' : `<div class="house-uses">${m.targets.map(t => button('print', t.id, esc(t.name))).join('')}</div>`}` : ''}
      <div class="house-uses">${o.grow ? button('grow', o.id, `${moneyText(o.grow)} 들여 키운다`) : ''}${button('drop', o.id, `${moneyText(o.price * OWN.RESALE)}에 정리한다`)}</div></article>`).join('')}
    ${m.hasRoom ? `<details class="house-past"${m.own.length ? '' : ' open'}><summary>${esc(m.cityName)}에서 살 수 있는 회사 ${m.shops.length}</summary>${m.shops.map(t => `<article class="house-offer"><h5>${esc(t.name)} <small>${moneyText(t.price)}</small></h5><p>하루 ${t.day ? moneyText(t.day) : '벌이 없음'} · ${esc(t.gift)}</p>${button('own', t.id, '산다', 'btn btn-primary')}</article>`).join('')}</details>` : ''}
    <h4>세상에 대는 돈</h4>
    <article class="house-offer"><h5>재건 <small>${moneyText(FUND.HOME)}</small></h5><p>무너진 동네를 다시 짓습니다. 세계 안정이 오릅니다.${m.buildIn ? ` ${m.buildIn}일 뒤에 다시 낼 수 있습니다.` : ''}</p><div class="house-uses">${button('build', 'home', '다시 짓는다')}</div></article>
    ${m.lines.map(l => `<article class="house-offer"><h5>${esc(l.name)} <small>침략받는 중</small></h5><p>${l.help ? `돈이 이미 움직였습니다. 버틸 확률 ${signed(Math.round(l.help * 100), '%')}` : `${moneyText(FUND.LINE)}으로 버틸 확률을 ${Math.round(FUND.HOLD * 100)}% 올리거나 내립니다.${l.isSafe ? ' 이 도시는 쉽게 무너지지 않습니다.' : ''}`}</p>
      ${l.help ? '' : `<div class="house-uses">${button('hold', l.id, '지킨다')}${l.isSafe ? '' : button('break', l.id, '무너뜨린다')}</div>`}</article>`).join('')}
    ${m.bids.map(b => `<article class="house-offer"><h5>${esc(b.name)} 인수전 <small>${moneyText(FUND.BACK)}</small></h5><p>${b.isBacked ? '이미 한쪽에 돈을 댔습니다.' : `돈을 댄 쪽이 이길 확률이 ${Math.round(FUND.PUSH * 100)}% 오르고, 다른 쪽은 원한을 품습니다.`}</p>
      ${b.isBacked ? '' : `<div class="house-uses">${button('back', `${b.firm}:by`, `노리는 ${esc(b.by)}`)}${button('back', `${b.firm}:from`, `지키는 ${esc(b.from)}`)}</div>`}</article>`).join('')}
    ${m.log.length ? `<details class="house-past"><summary>내 돈의 기록 ${m.log.length}</summary>${recordHtml([...m.log].reverse(), esc)}</details>` : ''}`;
}
