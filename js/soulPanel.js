// Soul Panel: what the player sees when a soul comes near, and the ability book (이능력 도감).
import { STAT_DEFS } from './worlds.js?v=5.16.0';
import { powerName } from './core/powers.js?v=1.2.0';
import { SOUL_ABILITIES, SOUL_KINDS } from './core/soulBook.js?v=1.1.0';
import { MOMENT_BONUS, SOUL_RANKS, SOUL_SLOTS, countAbilities, rankChance, soulAnswers } from './core/soulEngine.js?v=1.8.0';

import { SECTS } from './core/hiddenSects.js?v=1.6.0';
import { AWAKE_MOST, DRINKS, SOUL_SIZES, awakeServants, bindingActions, bindingStatus, callingOf, canCall, drainOf, weighBinding } from './core/soulBinding.js?v=1.32.0';
import { reelIcon } from './reelFx.js?v=1.4.0';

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
      <div><dt>${powerName(offer)}</dt><dd>-${offer.mpCost}</dd></div>
      <div><dt>대가</dt><dd>${escapeHtml(offer.priceText)}</dd></div>
      <div><dt>더 강할 때</dt><dd>${escapeHtml(offer.whenText)} +${MOMENT_BONUS}</dd></div>
    </dl>
    ${mayRefuse ? '' : '<p class="duel-line">첫 번째 영혼은 반드시 묶어야 합니다. 묶지 못하면 영혼이 당신을 집어삼킵니다.</p>'}`;
  for (const [id, { label, gain }] of Object.entries(soulAnswers(offer))) if (id === 'bind' || mayRefuse) button(label, gain, () => onAnswer(id));
}

const abilityFacts = (offer, escapeHtml) => `<dl class="soul-facts">
      <div><dt>보정</dt><dd>${STAT_DEFS.find(d => d.key === offer.stat).name} +${offer.bonus}</dd></div>
      <div><dt>${powerName(offer)}</dt><dd>-${offer.mpCost}</dd></div>
      <div><dt>대가</dt><dd>${escapeHtml(offer.priceText)}</dd></div>
      <div><dt>더 강할 때</dt><dd>${escapeHtml(offer.whenText)} +${MOMENT_BONUS + (offer.momentMore || 0)}</dd></div>
    </dl>`;

function choiceButton(box, { label, hint }, busy, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'choice-btn';
  btn.disabled = busy;
  btn.append(Object.assign(document.createElement('span'), { textContent: label }), Object.assign(document.createElement('span'), { className: 'choice-hint', textContent: hint }));
  btn.addEventListener('click', onClick);
  box.appendChild(btn);
  return btn;
}

/** The bottle: how to drink, and after that the ability it woke. */
export function renderGift(box, { offer }, { busy, escapeHtml, onDrink, onTake }) {
  const card = document.createElement('div');
  card.className = 'encounter soul-card';
  box.appendChild(card);
  if (!offer) {
    card.innerHTML = `<strong>물이 담긴 작은 병</strong>
      <p>주사위가 이능력의 등급을, 세 문양이 덤으로 붙을 특징을 정합니다. ${countAbilities().toLocaleString('ko-KR')}가지 가운데 하나가 깨어납니다.</p>
      <details class="fate-odds"><summary>확률</summary>${oddsList()}<ul><li>세 문양이 모두 같으면(6%) 특징이 두 배</li><li>두 개가 같으면(56%) 그 문양의 특징</li><li>모두 다르면(38%) 최대 공력 +5</li></ul></details>`;
    for (const [id, drink] of Object.entries(DRINKS)) choiceButton(box, drink, busy, () => onDrink(id));
    return;
  }
  const { symbols, name, text } = offer.trait;
  card.innerHTML = `<strong>${escapeHtml(offer.rankName)} ${escapeHtml(offer.kindName)} · ${escapeHtml(offer.name)}</strong>
    <p>당신 안에 잠들어 있던 힘이 깨어났다.</p>
    <p>${escapeHtml(offer.desc)}</p>
    ${abilityFacts(offer, escapeHtml)}
    <div class="gift-trait"><div class="fate-reels landed">${symbols.map(p => `<span class="fate-reel">${reelIcon(p)}</span>`).join('')}</div><p><b>${name}</b><br>${text}</p></div>`;
  choiceButton(box, { label: '이 힘으로 일어선다', hint: '여기서부터 당신만의 모험이 시작됩니다' }, busy, onTake);
}

/** A soul that is near: how big it is, what holds it, and what can be done. */
export function renderBinding(box, state, { busy, escapeHtml, onAct }) {
  const { soul, heard, weak, seized } = bindingStatus(state);
  const size = SOUL_SIZES[soul.size];
  const sizes = Object.keys(SOUL_SIZES);
  const card = document.createElement('div');
  card.className = 'encounter soul-card';
  const { reasons } = weighBinding(state);
  card.innerHTML = `<strong>${size.name} · ${escapeHtml(soul.name)}</strong>
    <span class="soul-size" role="img" aria-label="영혼의 크기 ${sizes.length}단계 중 ${sizes.indexOf(soul.size) + 1}단계">${sizes.map((_, i) => `<i class="${i <= sizes.indexOf(soul.size) ? 'on' : ''}"></i>`).join('')}</span>
    ${seized ? '<p>혼이 당신의 몸을 차지하려 한다. 지금 떨쳐 내야 한다.</p>' : `
    <p>${escapeHtml(soul.look)}</p>
    ${heard ? `<p class="duel-line">${escapeHtml(soul.story)}</p>` : ''}
    <p>종이 되면: <b>${escapeHtml(soul.skill.name)}</b> (${escapeHtml(soul.skill.kindName)}) ${escapeHtml(soul.skill.desc)}</p>
    <p class="duel-line">${reasons.length ? `구속에 더해지는 것: ${reasons.map(r => `${r.label} ${r.by > 0 ? '+' : ''}${r.by}`).join(', ')}` : '아직 당신에게 유리한 것이 없습니다. 공력을 키우거나, 기세를 꺾거나, 사연을 들어 보세요.'}</p>
    ${soul.foe ? `<p class="duel-line">당신이 넘어선 큰 적입니다. ${heard ? '이미 마음이 열렸습니다. ' : weak ? '이미 힘이 빠졌습니다. ' : ''}종이 되어 곁에 서면 마지막 선택의 성공 확률이 10% 오르고, 그의 뒷이야기가 달라집니다.</p>` : ''}
    ${size.big ? '<p class="duel-line">큰 영혼입니다. 주사위 뒤에 세 문양이 돌아 결과를 더 좋게 만들 수 있습니다. 나빠지지는 않습니다.</p>' : ''}`}`;
  box.appendChild(card);
  for (const action of bindingActions(state)) choiceButton(box, action, busy, () => onAct(action.id));
}

/** The servants in the book: who walks along and who sleeps. */
export function renderServants(panel, state, { busy, escapeHtml, onToggle }) {
  const servants = state.story?.souls?.servants || [];
  panel.classList.toggle('hidden', !servants.length);
  if (!servants.length) return;
  const awake = awakeServants(state).length;
  const calling = callingOf(state);
  const { now, max } = calling ? state.powers.ghost : {};
  const [call, rest] = calling ? ['부르기', '돌려보내기'] : ['깨우기', '재우기'];
  panel.innerHTML = `<summary><strong>칠혼기록경</strong> 데리고 다니는 종 ${awake} / ${AWAKE_MOST}${servants.length > awake ? ` · 잠든 종 ${servants.length - awake}` : ''}${calling?.perHour ? ` · 앞으로 ${calling.hours ? `${calling.hours}시간` : '한 시간도 안 남음'}` : ''}</summary>
    ${calling ? `<p class="calling">귀력 ${now} / ${max}. ${calling.perHour ? `불러 둔 종이 한 시간에 ${calling.perHour}씩 씁니다.` : '아무도 부르지 않아 조금씩 찹니다.'}</p>` : ''}
    <ul>${servants.map(s => {
      const skill = s.skill && !s.awake ? s.skill : state.skills.find(k => k.servant === s.id);
      const full = !s.awake && (awake >= AWAKE_MOST || !canCall(state, s));
      return `<li><div><b>${escapeHtml(s.name)}</b> <small>${SOUL_SIZES[s.size].name}${s.loyal ? ' · 진심으로 따름' : ''}${s.post ? ` · ${SECTS[s.post].name}의 자리를 지키는 중` : ''}${calling ? ` · 한 시간에 귀력 ${drainOf(s)}` : ''}</small><br><span>${escapeHtml(skill.name)} · ${STAT_DEFS.find(d => d.key === skill.stat).name} +${skill.bonus}${s.foe ? ` · 마지막 선택 +${s.loyal ? 3 : 2}${s.awake ? '' : ' (깨웠을 때)'}` : ''}</span></div>
        <button type="button" class="pill-btn" data-servant="${s.id}" ${busy || full ? 'disabled' : ''} aria-label="${escapeHtml(s.name)} ${s.awake ? rest : call}">${s.awake ? rest : call}</button></li>`;
    }).join('')}</ul>
    <p>종은 얼마든지 모을 수 있고, 한 번에 일곱까지 데리고 다닙니다.${calling ? ' 힘이 센 종일수록 귀력을 빨리 씁니다. 귀력이 다하면 모두 경전으로 돌아가 잠들고, 다시 부를 수 있습니다. 쉬거나 다른 도시로 가는 동안에는 줄지 않습니다.' : ''}</p>`;
  for (const btn of panel.querySelectorAll('[data-servant]')) btn.addEventListener('click', () => onToggle(btn.dataset.servant, btn.textContent === call));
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
    <p class="field-help">기본 능력 ${SOUL_ABILITIES.length}가지에 기운, 쓰는 방식, 대가, 강해지는 때가 더해져 모두 ${countAbilities().toLocaleString('ko-KR')}가지가 됩니다. 이능력을 깨우거나 영혼을 종으로 삼을 때마다 채워집니다. 기록은 이 브라우저에 저장됩니다.</p>
    <details class="fate-odds"><summary>등급별 확률</summary>${oddsList()}<p>먼저 분류 여섯 가지 중 하나가 같은 확률로 정해지고, 그 안에서 등급에 맞는 능력이 고르게 나옵니다. 상급부터는 어려운 능력만 나옵니다. 돈이나 골드로 다시 뽑을 수 없습니다.</p></details>
    <h4>지금까지 ${found.length} / ${SOUL_ABILITIES.length}</h4>
    ${Object.entries(SOUL_KINDS).map(([kind, { name }]) => {
      const all = SOUL_ABILITIES.filter(a => a.kind === kind);
      const mine = all.filter(a => book[a.id]);
      return `<details class="sb-kind" ${mine.length ? 'open' : ''}><summary><strong>${name}</strong> ${mine.length} / ${all.length}</summary>
        <div class="sb-grid">${[...mine.map(a => `<details class="sb-entry"><summary>${escapeHtml(a.name)} <small>${rankName(book[a.id].rank)}</small></summary><p>${escapeHtml(a.effect)}.<br>가장 높은 등급으로 얻은 이름: ${escapeHtml(book[a.id].name)}<br>얻은 횟수: ${book[a.id].times}</p></details>`),
          ...all.filter(a => !book[a.id]).map(a => `<div class="sb-entry sb-unseen">${escapeHtml(a.name)}</div>`)].join('')}</div></details>`;
    }).join('')}`;
}
