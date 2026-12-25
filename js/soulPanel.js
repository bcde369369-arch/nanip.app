// Soul Panel: what the player sees when a soul comes near, and the ability book (이능력 도감).
import { STAT_DEFS } from './worlds.js?v=5.13.0';
import { SOUL_ABILITIES, SOUL_KINDS } from './core/soulBook.js?v=1.0.0';
import { MOMENT_BONUS, SOUL_RANKS, SOUL_SLOTS, countAbilities, rankChance, soulAnswers } from './core/soulEngine.js?v=1.0.0';

const KEY = 'nanip_ability_book_v1';

/** { baseId: { name, rank, times } } of every ability this browser's player has bound. */
export function loadSoulBook() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

/** Adds a bound ability. The best rank and its name are kept. */
export function collectSoul(offer) {
  const book = loadSoulBook();
  const known = book[offer.baseId];
  const order = SOUL_RANKS.map(r => r.id);
  const better = !known || order.indexOf(offer.rank) > order.indexOf(known.rank);
  book[offer.baseId] = { ...(better ? { name: offer.name, rank: offer.rank } : known), times: (known?.times || 0) + 1 };
  try { localStorage.setItem(KEY, JSON.stringify(book)); } catch {}
  return book;
}

const oddsList = () => `<ul>${SOUL_RANKS.map(r =>
  `<li>주사위 ${r.from === r.to ? r.from : `${r.from}~${r.to}`} · <b>${r.name}</b> ${Math.round(rankChance(r) * 100)}%${r.id === 'wild' ? ' · 힘은 세지만 대가가 두 배' : ''}</li>`).join('')}</ul>`;

const reel = (text, label) => `<div class="soul-reel"><small>${label}</small><b>${text}</b></div>`;

/** Draws the meeting into `box`: first the die, then the ability and what to do with the soul. */
export function renderSoulMeeting(box, { offer, number, mayRefuse }, { busy, escapeHtml, onDraw, onAnswer }) {
  const card = document.createElement('div');
  card.className = 'encounter soul-card';
  box.appendChild(card);
  const button = (label, hint, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.disabled = busy;
    btn.innerHTML = `<span>${escapeHtml(label)}</span><span class="choice-hint">${escapeHtml(hint)}</span>`;
    btn.addEventListener('click', onClick);
    box.appendChild(btn);
  };
  if (!offer) {
    card.innerHTML = `<strong>영혼이 다가온다 · ${number} / ${SOUL_SLOTS}</strong>
      <p>주사위가 등급을 정하고, 경전이 ${countAbilities().toLocaleString('ko-KR')}가지 능력 가운데 하나를 고릅니다.</p>
      <details class="fate-odds"><summary>등급별 확률</summary>${oddsList()}</details>`;
    button('주사위를 굴려 영혼을 부른다', '결과는 바로 저장되고 다시 굴릴 수 없습니다', onDraw);
    return;
  }
  card.innerHTML = `<strong>${escapeHtml(offer.rankName)} ${escapeHtml(offer.kindName)} · ${escapeHtml(offer.name)}</strong>
    <p>${escapeHtml(offer.owner)}, 그 혼이 당신을 본다.</p>
    <p>${escapeHtml(offer.desc)}</p>
    <dl class="soul-facts">
      <div><dt>보정</dt><dd>${STAT_DEFS.find(d => d.key === offer.stat).name} +${offer.bonus}</dd></div>
      <div><dt>귀력</dt><dd>-${offer.mpCost}</dd></div>
      <div><dt>대가</dt><dd>${escapeHtml(offer.priceText)}</dd></div>
      <div><dt>더 강할 때</dt><dd>${escapeHtml(offer.whenText)} +${MOMENT_BONUS}</dd></div>
    </dl>
    ${mayRefuse ? '' : '<p class="duel-line">첫 번째 영혼은 반드시 묶어야 합니다. 묶지 못하면 영혼이 당신을 집어삼킵니다.</p>'}`;
  for (const [id, { label, gain }] of Object.entries(soulAnswers(offer))) if (id === 'bind' || mayRefuse) button(label, gain, () => onAnswer(id));
}

/** Three turning words that stop one after another on the ability already decided. */
export async function spinSoulReels(box, offer) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [element, ...rest] = offer.name.split(' ');
  const goal = [offer.kindName, element, rest.join(' ')];
  const labels = ['분류', '기운', '능력'];
  const kinds = Object.values(SOUL_KINDS).map(k => k.name);
  const any = list => list[Math.floor(Math.random() * list.length)];
  const some = [() => any(kinds), () => any(['불꽃', '서리', '그림자', '달빛', '바람', '메아리', '돌', '별']), () => any(SOUL_ABILITIES).name];
  const row = document.createElement('div');
  row.className = 'soul-reels';
  row.setAttribute('aria-hidden', 'true');
  row.innerHTML = goal.map((_, i) => reel('…', labels[i])).join('');
  box.prepend(row);
  row.scrollIntoView({ block: 'nearest' });
  const cells = [...row.querySelectorAll('.soul-reel')];
  for (const [i, cell] of cells.entries()) {
    const end = Date.now() + 500;
    while (Date.now() < end) {
      cells.slice(i).forEach((c, j) => { c.querySelector('b').textContent = some[i + j](); });
      await new Promise(done => setTimeout(done, 70));
    }
    cell.querySelector('b').textContent = goal[i];
    cell.classList.add('landed');
  }
  await new Promise(done => setTimeout(done, 350));
}

export function renderSoulBook(escapeHtml) {
  const book = loadSoulBook();
  const found = SOUL_ABILITIES.filter(a => book[a.id]);
  const rankName = id => SOUL_RANKS.find(r => r.id === id)?.name || '';
  return `
    <p class="field-help">기본 능력 ${SOUL_ABILITIES.length}가지에 기운, 쓰는 방식, 대가, 강해지는 때가 더해져 모두 ${countAbilities().toLocaleString('ko-KR')}가지가 됩니다. 이야기에서 영혼을 묶을 때마다 채워집니다. 기록은 이 브라우저에 저장됩니다.</p>
    <details class="fate-odds"><summary>등급별 확률</summary>${oddsList()}<p>먼저 분류 여섯 가지 중 하나가 같은 확률로 정해지고, 그 안에서 등급에 맞는 능력이 고르게 나옵니다. 상급부터는 어려운 능력만 나옵니다. 돈이나 골드로 다시 뽑을 수 없습니다.</p></details>
    <h4>지금까지 ${found.length} / ${SOUL_ABILITIES.length}</h4>
    ${Object.entries(SOUL_KINDS).map(([kind, { name }]) => {
      const all = SOUL_ABILITIES.filter(a => a.kind === kind);
      const mine = all.filter(a => book[a.id]);
      return `<details class="sb-kind" ${mine.length ? 'open' : ''}><summary><strong>${name}</strong> ${mine.length} / ${all.length}</summary>
        <div class="sb-grid">${[...mine.map(a => `<details class="sb-entry"><summary>${escapeHtml(a.name)} <small>${rankName(book[a.id].rank)}</small></summary><p>${escapeHtml(a.effect)}.<br>가장 높은 등급으로 얻은 이름: ${escapeHtml(book[a.id].name)}<br>묶은 횟수: ${book[a.id].times}</p></details>`),
          ...all.filter(a => !book[a.id]).map(a => `<div class="sb-entry sb-unseen">${escapeHtml(a.name)}</div>`)].join('')}</div></details>`;
    }).join('')}`;
}
