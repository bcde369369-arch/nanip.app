// Soul Panel: what the player sees when a soul comes near, and the ability book (이능력 도감).
import { STAT_DEFS } from './worlds.js?v=5.19.0';
import { powerName } from './core/powers.js?v=1.3.0';
import { SOUL_ABILITIES, SOUL_KINDS } from './core/soulBook.js?v=1.1.0';
import { MOMENT_BONUS, SOUL_RANKS, SOUL_SLOTS, countAbilities, rankChance, soulAnswers } from './core/soulEngine.js?v=1.9.0';

import { SECTS } from './core/hiddenSects.js?v=1.9.0';
import { callPrice, useRate } from './core/ghostPower.js?v=1.0.0';
import { AWAKE_MOST, DRINKS, WAKES, SOUL_SIZES, awakeServants, bindingActions, bindingStatus, callingOf, canCall, drainOf, rankOfServant, weighBinding } from './core/soulBinding.js?v=1.49.0';
import { payOf } from './core/forms.js?v=1.39.0';
import { bodyOf, creatureStatus, hasBody } from './core/servantBody.js?v=1.9.0';
import { demonStatus } from './core/demonGrowth.js?v=1.2.0';
import { DEMONS, DEMON_IDS, DEMON_RANKS, demonArt } from './core/demons.js?v=1.3.0';
import { creatureBars, creaturePicture, creatureWords } from './creatureCard.js?v=1.8.0';
import { reelIcon } from './reelFx.js?v=1.7.0';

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
/** The four bottles: only what they sound like and what they promise. One is looked at, then opened; nothing can be taken back. */
function renderBottles(card, box, { busy, escapeHtml, onOpen }) {
  const odds = DEMON_RANKS.map(r => `<li>주사위 ${r.from}~${r.to}: ${r.name} (${(r.to - r.from + 1) * 5}%)</li>`).join('');
  card.classList.add('bottle-card');
  card.innerHTML = `<strong>네 개의 봉인병</strong>
    <p>하나만 열 수 있습니다. 여는 순간 나머지 셋은 잠기고, 되돌릴 수 없습니다. 누구를 골라도 지하를 빠져나갈 수 있습니다.</p>
    <div class="bottles">${DEMON_IDS.map(id => `<button type="button" class="bottle" data-bottle="${id}" aria-pressed="false" style="--glass:${DEMONS[id].color}"><i aria-hidden="true"></i><b>${DEMONS[id].bottle}</b></button>`).join('')}</div>
    <div class="bottle-near" aria-live="polite"><p class="bottle-hint">병을 하나 들어 귀에 대 보세요.</p></div>
    <details class="fate-odds"><summary>확률</summary><p>누가 나올지는 당신이 고릅니다. 주사위는 깨어난 힘의 등급을, 세 문양은 덤으로 붙을 특징을 정합니다.</p><ul>${odds}<li>세 문양이 모두 같으면(6%) 특징이 두 배</li><li>두 개가 같으면(56%) 그 문양의 특징</li><li>모두 다르면(38%) 최대 귀력 +5</li></ul></details>`;
  const near = card.querySelector('.bottle-near');
  for (const btn of card.querySelectorAll('[data-bottle]')) {
    btn.disabled = busy;
    btn.addEventListener('click', () => {
      const id = btn.dataset.bottle;
      const d = DEMONS[id];
      card.querySelectorAll('[data-bottle]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      near.style.setProperty('--glass', d.color);
      near.innerHTML = `<div class="bottle-glass"><img src="${demonArt(id).whole}" alt="" width="900" height="900"></div><p>${escapeHtml(d.sound)}</p><p class="bottle-vow">“${escapeHtml(d.vow)}”</p>`;
      choiceButton(near, { label: `${d.bottle}의 마개를 뽑는다`, hint: '되돌릴 수 없습니다' }, busy, () => onOpen(id));
    });
  }
}

export function renderGift(box, { offer, first = false, late = false, soul = null }, { busy, escapeHtml, onDrink, onTake }) {
  const card = document.createElement('div');
  card.className = 'encounter soul-card';
  box.appendChild(card);
  if (first && !offer) {
    renderBottles(card, box, { busy, escapeHtml, onOpen: onDrink });
    return;
  }
  if (first && soul.demon) {
    const d = DEMONS[soul.demon];
    const pictures = demonArt(soul.demon);
    const { symbols, name, text } = offer.trait;
    card.classList.add('demon-card');
    card.innerHTML = `<strong>${escapeHtml(d.epithet)} · ${escapeHtml(soul.name)}</strong>
      <div class="demon-then"><figure><img src="${pictures.whole}" alt="${escapeHtml(d.looks.at(-1))}" width="900" height="900"><figcaption>병에 들어가기 전</figcaption></figure><figure><img src="${pictures.now}" alt="${escapeHtml(d.looks[0])}" width="640" height="640"><figcaption>지금 · Lv.1</figcaption></figure></div>
      <p>${escapeHtml(d.legend)}</p>
      <p>${escapeHtml(offer.rankName)} 권능 <b>${escapeHtml(offer.name)}</b>. ${escapeHtml(offer.desc)}<br>${escapeHtml(d.extra)}.</p>
      ${abilityFacts(offer, escapeHtml)}
      <div class="gift-trait"><div class="fate-reels landed">${symbols.map(p => `<span class="fate-reel">${reelIcon(p)}</span>`).join('')}</div><p><b>${name}</b><br>${escapeHtml(text)}</p></div>`;
    choiceButton(box, { label: '첫 하인으로 묶고 일어선다', hint: '영혼을 먹이면 자랍니다 · 여기서부터 당신의 이야기입니다' }, busy, onTake);
    return;
  }
  if (first) {
    const { symbols, name, text } = offer.trait;
    card.innerHTML = `<strong>${SOUL_SIZES[soul.size].name} · ${escapeHtml(soul.name)}</strong>
      <p>${escapeHtml(soul.look)}</p>
      <p>${escapeHtml(offer.rankName)} ${escapeHtml(offer.kindName)} <b>${escapeHtml(offer.name)}</b>. ${escapeHtml(offer.desc)}</p>
      ${abilityFacts(offer, escapeHtml)}
      <div class="gift-trait"><div class="fate-reels landed">${symbols.map(p => `<span class="fate-reel">${reelIcon(p)}</span>`).join('')}</div><p><b>${name}</b><br>${escapeHtml(text)}</p></div>`;
    choiceButton(box, { label: '첫 하인으로 삼고 일어선다', hint: '일곱 자리 가운데 첫째 · 여기서부터 당신의 이야기입니다' }, busy, onTake);
    return;
  }
  if (!offer) {
    card.innerHTML = `<strong>${late ? '안에서 두드리는 소리' : '물이 담긴 작은 병'}</strong>
      <p>주사위가 이능력의 등급을, 세 문양이 덤으로 붙을 특징을 정합니다. ${countAbilities().toLocaleString('ko-KR')}가지 가운데 하나가 깨어납니다.</p>
      <details class="fate-odds"><summary>확률</summary>${oddsList()}<ul><li>세 문양이 모두 같으면(6%) 특징이 두 배</li><li>두 개가 같으면(56%) 그 문양의 특징</li><li>모두 다르면(38%) 최대 공력 +5</li></ul></details>`;
    for (const [id, drink] of Object.entries(late ? WAKES : DRINKS)) choiceButton(box, drink, busy, () => onDrink(id));
    return;
  }
  const { symbols, name, text } = offer.trait;
  card.innerHTML = `<strong>${escapeHtml(offer.rankName)} ${escapeHtml(offer.kindName)} · ${escapeHtml(offer.name)}</strong>
    <p>당신 안에 잠들어 있던 힘이 깨어났다.</p>
    <p>${escapeHtml(offer.desc)}</p>
    ${abilityFacts(offer, escapeHtml)}
    <div class="gift-trait"><div class="fate-reels landed">${symbols.map(p => `<span class="fate-reel">${reelIcon(p)}</span>`).join('')}</div><p><b>${name}</b><br>${text}</p></div>`;
  choiceButton(box, { label: '이 힘으로 일어선다', hint: late ? '이제 이것도 당신의 것입니다' : '여기서부터 당신만의 모험이 시작됩니다' }, busy, onTake);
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
  for (const action of bindingActions(state)) choiceButton(box, action, busy || Boolean(action.blocked), () => onAct(action.id));
}

/**
 * The servants in the scripture: who walks along, who sleeps, how they are, and the two ways to part from one.
 * `canPart`: letting go is possible also while another soul waits. In the open world this stands in the status, elsewhere under the story.
 */
export function renderServants(panel, state, { busy, canPart, escapeHtml, onToggle, onRestAll, onPart }) {
  const servants = state.story?.souls?.servants || [];
  const isOpenWorld = hasBody(state);
  const awake = awakeServants(state).length;
  const calling = callingOf(state);
  const { now, max } = calling ? state.powers.ghost : {};
  const opened = new Set([...panel.querySelectorAll('details[open]')].map(d => d.dataset.key));
  const [call, rest] = ['부르기', '재우기'];
  const row = s => {
    const skill = s.skill && !s.awake ? s.skill : state.skills.find(k => k.servant === s.id);
    const body = isOpenWorld ? bodyOf(state, s) : null;
    const blocked = !s.awake && (awake >= AWAKE_MOST || !canCall(state, s));
    const cost = isOpenWorld ? payOf(state, skill, null, 'once').cost : skill.mpCost;
    const rate = isOpenWorld ? useRate(state, skill).parts : [];
    const demon = body && demonStatus(state, s);
    const at = s.post ? `${SECTS[s.post].name}의 자리를 지키는 중` : s.awake ? '깨어 있음' : body?.wait ? `쓰러짐 · 게임 ${Math.ceil(body.wait)}시간 뒤 부를 수 있음` : '잠듦';
    return `<li><details data-key="${escapeHtml(s.id)}"><summary>${body ? creaturePicture(state, skill, s) : ''}<b>${escapeHtml(s.name)}</b> ${body ? `<b class="creature-lv">Lv.${creatureStatus(state, skill, s).level}</b> ` : ''}<small>${rankOfServant(s)} · ${at}</small>
        ${body ? creatureBars(state, skill, s, s.awake && calling ? { now, max, words: `귀력 앞으로 ${calling.hours}시간 (시간당 ${drainOf(s)})` } : null) : ''}</summary>
        <p>${escapeHtml(skill.name)} · ${STAT_DEFS.find(d => d.key === skill.stat).name} +${skill.bonus}${s.loyal ? ' · 진심으로 따름' : ''}${s.foe ? ` · 마지막 선택 +${s.loyal ? 3 : 2}` : ''}<br>${escapeHtml(skill.desc)}
        ${calling ? `<br>한 번 쓸 때 귀력 ${cost} · 앞으로 ${Math.floor(now / cost)}번${rate.length ? ` (${rate.map(p => `${p.label} ×${Math.round(p.by * 100) / 100}`).join(', ')})` : ''}<br>부를 때 ${callPrice(s)} · 불러 두면 한 시간에 ${drainOf(s)}${s.awake ? '' : ` · 지금 부르면 ${Math.max(0, Math.floor((now - callPrice(s)) / (calling.perHour + drainOf(s))))}시간`}` : ''}${body ? `<br>${creatureWords(state, skill, s)}` : ''}</p>
        ${demon ? `<div class="demon-powers"><p><b>주인을 보는 눈</b> ${demon.heart}${demon.willful ? ' · 당신보다 강해져 명령을 제 식대로 풀이합니다' : ''}</p><ul>${demon.powers.map(p => `<li><b>${escapeHtml(p.name)}</b> ${escapeHtml(p.does)}</li>`).join('')}${demon.next ? `<li class="is-locked"><b>Lv.${demon.next.from} ${escapeHtml(demon.next.name)}</b> ${escapeHtml(demon.next.does)}</li>` : ''}</ul></div>` : ''}
        <button type="button" class="servant-part" data-part="${escapeHtml(s.id)}" ${canPart ? '' : 'disabled'}>해제 · 하늘로 돌려보내기</button></details>
      <button type="button" class="pill-btn" data-servant="${escapeHtml(s.id)}" ${busy || blocked ? 'disabled' : ''} aria-label="${escapeHtml(s.name)} ${s.awake ? rest : call}">${s.awake ? rest : call}</button></li>`;
  };
  panel.classList.toggle('hidden', !servants.length && !isOpenWorld);
  panel.classList.add('servant-list');
  const words = `<strong>칠혼기록경의 종</strong> ${servants.length} / ${AWAKE_MOST}${awake ? ` · 깨어 있는 종 ${awake}` : ''}`;
  const seats = Array.from({ length: Math.max(AWAKE_MOST, servants.length) }, (_, i) => servants[i]);
  panel.innerHTML = `${panel.tagName === 'DETAILS' ? `<summary>${words}</summary>` : `<div class="servant-seats" role="img" aria-label="일곱 자리 가운데 ${servants.length}자리가 찼고, ${awake}명이 깨어 있습니다">${seats.map(x => `<i class="${!x ? '' : x.awake ? 'is-awake' : isOpenWorld && bodyOf(state, x).wait ? 'is-fallen' : 'is-asleep'}"></i>`).join('')}</div>`}
    ${servants.length ? `<ul>${servants.map(row).join('')}</ul>` : `<p>묶어 둔 종이 없습니다.${isOpenWorld ? ' 영혼을 만나 혼박금제로 묶으면 이 자리가 찹니다.' : ''}</p>`}
    ${calling ? `<p>귀력 ${now} / ${max}. ${calling.perHour ? `불러 둔 종이 한 시간에 ${calling.perHour}씩 씁니다. 앞으로 ${calling.hours ? `${calling.hours}시간` : '한 시간도 안 남음'}.${calling.isLow ? ' <b>귀력이 얼마 남지 않았습니다. 다하면 억지로 묶인 종부터 경전으로 돌아갑니다.</b>' : ''}` : '종이 하는 모든 일에 당신의 귀력이 듭니다.'}</p>` : ''}
    ${awake > 1 ? `<button type="button" class="pill-btn" data-rest-all ${busy ? 'disabled' : ''}>모두 재우기</button>` : ''}`;
  for (const d of panel.querySelectorAll('details[data-key]')) d.open = opened.has(d.dataset.key);
  for (const btn of panel.querySelectorAll('[data-servant]')) btn.addEventListener('click', () => onToggle(btn.dataset.servant, btn.textContent === call));
  for (const btn of panel.querySelectorAll('[data-part]')) btn.addEventListener('click', () => onPart(btn.dataset.part));
  panel.querySelector('[data-rest-all]')?.addEventListener('click', onRestAll);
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
