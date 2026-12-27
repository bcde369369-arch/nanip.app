// The page of the player's own group in the book of houses: how it stands, how it is run, and which company comes next.
import { moneyText } from './core/money.js?v=1.0.0';
import { GROUP, POLICIES } from './core/ownHouse.js?v=1.1.0';

const signed = n => `${n > 0 ? '+' : ''}${n}`;
export function groupHtml(g, { esc, choice, odds, canAct }) {
  if (!g) return '<p class="earth-none">아직 시장이 열리지 않았습니다. 3일째부터 재벌과 함께 움직입니다.</p>';
  const button = (how, id, label, className = 'pill-btn') => {
    const act = canAct ? choice(`g-${how}`, id) : null;
    return `<button type="button" class="${className}" data-how="g-${how}" data-id="${esc(id)}" ${act ? '' : 'disabled'}>${label}${act?.roll ? ` <small>${esc(odds(act))}</small>` : ''}</button>`;
  };
  const busy = canAct ? '' : '<p class="earth-short">지금은 눈앞의 일이 먼저입니다. 끝난 뒤에 고를 수 있습니다.</p>';
  if (g.isNew) {
    const isReady = canAct && g.shops >= g.need;
    return `${busy}<h4>그룹 세우기</h4><article class="house-offer"><p>내 회사 ${g.need}곳을 묶어 그룹을 세웁니다. ${moneyText(g.fee)}이 듭니다. 지금 ${g.shops}곳을 가졌습니다.${g.shops < g.need ? ' ‘내 돈’에서 작은 회사를 먼저 사야 합니다.' : ''}</p>
      <p>그룹을 세우면 작은 회사를 다섯 곳까지 갖고 키울 수 있고, 재벌의 회사를 사들일 수 있습니다.</p>
      <label class="house-part">그룹 이름 <input type="text" data-group-name maxlength="12" placeholder="두 글자에서 열두 글자" autocomplete="off" ${isReady ? '' : 'disabled'}></label>
      <p class="earth-short" data-group-no hidden></p>
      <button type="button" class="btn btn-primary" data-found ${isReady ? '' : 'disabled'}>간판을 단다</button></article>`;
  }
  const { bid, raid } = g;
  const target = t => `<article class="house-offer"><h5>${esc(t.name)} <small>${esc(t.house)}</small></h5><p>${moneyText(t.cost)} · 하루 ${moneyText(t.day)} · 표를 얻는 목표값 ${t.dc}${t.why.length ? `<br><small>${esc(t.why.join(', '))}</small>` : ''}</p><div class="house-uses">${button('take', t.id, '사들인다')}</div></article>`;
  return `<h4>${esc(g.name)}</h4><p class="earth-none">${esc(g.title)}${g.rank ? ` · 세계 ${g.rank}위` : ''} · 평판 ${g.fame}${g.next ? `<br>다음 자리는 ${esc(g.next)}입니다. ${g.rank ? '회사를 늘리고 평판을 쌓으면 오릅니다.' : '재벌의 회사를 하나 가져오면 순위에 듭니다.'}` : ''}</p>${busy}
    ${raid ? `<h4>인수 공격</h4><article class="house-offer"><p>${esc(raid.house)} 쪽에서 내 ${esc(raid.firm)}의 주식을 모으고 있습니다. ${raid.left}일 안에 답하지 않으면 넘어갑니다.</p>
      <div class="house-uses">${button('raid', 'fight', '사람들을 모아 지킨다')}${button('raid', 'friend', '도와준 집을 부른다')}${button('raid', 'pay', `${moneyText(raid.pay)} 들여 지킨다`)}${button('raid', 'sell', `${moneyText(raid.price)}에 넘긴다`)}</div></article>` : ''}
    ${bid ? `<h4>인수</h4><article class="house-offer"><h5>${esc(bid.firm)} <small>${esc(bid.house)}</small></h5><p>묶어 둔 돈 ${moneyText(bid.paid)}. ${bid.readyIn ? `${bid.readyIn}일 뒤에 주주들이 모입니다.` : `주주들이 모였습니다. ${bid.left}일 안에 표를 얻어야 합니다.`} 실패하면 ${GROUP.BACK * 100}%를 돌려받습니다. 목표값 ${bid.dc}${bid.why.length ? `<br><small>${esc(bid.why.join(', '))}</small>` : ''}</p>
      ${bid.readyIn ? '' : `<div class="house-uses">${button('vote', 'fair', '앞에 서서 말한다')}${button('vote', 'dirty', '약점을 찾아 만난다')}</div><p><small>약점을 쓰면 목표값이 ${GROUP.DIRTY} 낮습니다. 대신 평판 ${GROUP.WON.dirty}, 원한 ${signed(GROUP.GRUDGE.dirty)}, 세계 안정 -1입니다.</small></p>`}</article>` : ''}
    <h4>방침</h4><article class="house-offer">${Object.entries(POLICIES).map(([id, p]) => `<p><b>${p.name}</b>${id === g.policy ? ' · 지금' : ''}<br><small>벌이 ${Math.round(p.rate * 100)}%${p.stability ? `, ${GROUP.EVERY}일마다 세계 안정 ${signed(p.stability)}과 평판 ${signed(p.fame)}` : ''}</small></p>`).join('')}
      ${g.policyIn ? `<p>${g.policyIn}일 뒤에 바꿀 수 있습니다.</p>` : `<div class="house-uses">${Object.entries(POLICIES).filter(([id]) => id !== g.policy).map(([id, p]) => button('policy', id, p.name)).join('')}</div>`}</article>
    <h4>계열사 ${g.firms.length}</h4>${g.firms.length ? g.firms.map(f => `<article class="house-offer"><h5>${esc(f.name)} <small>${esc(f.from)}에서 옴</small></h5><p>${f.isShut ? '<span class="earth-short">도시가 넘어가 문을 닫았습니다.</span>' : `하루 ${moneyText(f.day)}`}</p><div class="house-uses">${button('part', f.id, `${moneyText(f.price)}에 판다`)}</div></article>`).join('') : '<p class="earth-none">아직 재벌에게서 가져온 회사가 없습니다.</p>'}
    ${bid ? '' : `<h4>사들일 회사</h4><p class="earth-none">얻기 쉬운 순서로 여섯 곳씩 보입니다. 총수 자리가 흔들리거나 돈이 마른 집의 회사가 쉽습니다. 가진 주식만큼 값이 줄어듭니다.</p>
    ${Object.entries(GROUP.KINDS).map(([kind, k]) => `<details class="house-past"><summary>${k.name}</summary>${g.targets[kind].map(target).join('') || '<p class="earth-none">지금은 살 수 있는 회사가 없습니다.</p>'}</details>`).join('')}`}`;
}
/** Lets the name be typed. `found(act)` gets the choice; a name that cannot be used is told in words. */
export function wireFounding(box, choice, found) {
  box.querySelector('[data-found]')?.addEventListener('click', () => {
    const act = choice('g-found', box.querySelector('[data-group-name]').value);
    const no = box.querySelector('[data-group-no]');
    no.hidden = Boolean(act);
    if (act) found(act); else no.textContent = '이 이름은 쓸 수 없습니다. 한글, 영문, 숫자로 두 글자에서 열두 글자까지, 실제 기업이나 다른 재벌과 겹치지 않게 지어 주세요. 돈이 모자라도 세울 수 없습니다.';
  });
}
