// The stall of the red market in the game, the memories engraved in an art, and the page of this engine for the admin.
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS, findArts } from './core/heartArts.js?v=1.7.0';
import { COLOR, LEANS, LEVELS, PATH_NAMES, colorOf } from './core/coloring.js?v=1.11.0';
import { HEIR, heirTrial } from './core/heirs.js?v=1.9.0';
import { CARVE, CARVE_RULES, MEMORIES, carvable, carveChoice, carveCost, giftsNow, memoriesLeft, receivers } from './core/carving.js?v=1.19.0';
import { STAT_DEFS } from './worlds.js?v=5.19.0';
import { FEELINGS, MAKERS, MAKING } from './core/artMakers.js?v=1.1.0';
import { MARKET, goodsAt, isOnly, makerOf, memoryStages } from './core/engraving.js?v=1.9.0';
import { BOOK_BACK, BOOK_PRICES, LUMPS, RARE, SERVANT_WORTH, TRADE } from './core/bookTrade.js?v=1.7.0';
import { fitLabel } from './core/affinity.js?v=1.4.0';
import { ERRAND, HUNT, HUNTERS, bookName } from './core/bookHunt.js?v=1.9.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { SOUL_SIZES } from './core/soulBinding.js?v=1.49.0';
import { SPELL_GRADES } from './core/spells.js?v=1.1.0';
import { MAGIC_RULES } from './core/magic.js?v=1.8.0';
import { limitOf, rulesOf } from './core/heartRules.js?v=1.25.0';
import { esc, flowHtml, percent, tableHtml } from './heartCalcPanel.js?v=1.102.0';

const tags = art => `${ART_LINES[art.line].name} · ${ART_SOURCES[art.source].name} · ${ART_GRADES[art.grade].name}`;
const paragraphs = text => text.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('');

/** The memories seen so far of one art. */
export function memoriesHtml(art, seen = 0) {
  const maker = makerOf(art);
  const at = memoryStages(art);
  return `<details class="ha-memories"><summary>새겨진 기억 ${seen}/3 · ${FEELINGS[maker.feeling].name}</summary>
    ${maker.memories.slice(0, seen).map(m => `<blockquote>${paragraphs(m)}</blockquote>`).join('')}
    ${seen < 3 ? `<p>${at[seen]}성에 오르면 다음 기억이 떠오릅니다.</p>` : ''}</details>`;
}

// ----- The stall -----

/** `stall` is from stallHere. `choice(how, id, give)` gives the act or null, `odds` its chance in words. */
export function openStall(body, stall, { gold, choice, odds, onDeal, fitWith = () => null }) {
  const picked = new Set(); // What lies on the scale
  const worth = () => stall.offers.filter(o => picked.has(o.key)).reduce((sum, o) => sum + o.worth, 0);
  const button = (how, id, label, className = 'pill-btn') => {
    const act = choice(how, id, [...picked]);
    return `<button type="button" class="${className}" data-how="${how}" data-id="${esc(id)}" ${act ? '' : 'disabled'}>${label}${act?.roll ? ` <small>${esc(odds(act))}</small>` : ''}</button>`;
  };
  const why = { foe: '저울 보는 점원이 당신을 알아보고 문을 막습니다. 붉은 시장과 사이가 나빠 거래할 수 없습니다.', shut: '훔치려다 들켜 뒷방이 문을 닫았습니다. 물건이 바뀌는 날 다시 열립니다.' }[stall.closed];
  /** What it takes to get this one with what lies on the scale now. */
  const buy = (how, id, price, full = price) => {
    const rest = Math.max(0, price - worth());
    const short = rest - gold;
    const things = picked.size ? `올린 것${rest ? `과 ${moneyText(rest)}` : ''}으로 산다` : `${moneyText(price)}에 산다`;
    return { button: button(how, id, `${things}${price < full ? ` <s>${moneyText(full)}</s>` : ''}`, 'btn btn-primary'), note: `<p class="${short > 0 ? 'earth-short' : 'stall-cost'}">값 ${moneyText(price)}.${short > 0 ? ` ${moneyText(short)} 모자랍니다.` : picked.size && worth() > price ? ' 남는 만큼은 거슬러 주지 않습니다.' : ''}</p>` };
  };
  const artHtml = ({ art, price, full, heard, tried }) => {
    const r = rulesOf(art);
    const fit = fitWith(art);
    const deal = buy('buy', art.id, price, full);
    return `<article class="stall-item"><h4>${esc(art.name)} <small>${tags(art)}${isOnly(art) ? ' · 세상에 하나' : ''}</small></h4>
        <p>${esc(art.mean)}. ${esc(art.fill)}. 무공을 쓸 때 공력 ${r.saving}% 아낌. 한계 ${limitOf(art)?.toLocaleString('ko-KR') ?? '끝없음'}, 알맞은 내구 ${r.vit}.</p>
        ${fit ? `<p class="fit fit-${fit.id}">내 무공과 ${esc(fitLabel(fit))}</p>` : ''}
        <p class="stall-cost">대가: ${esc(art.cost)}.</p>
        ${heard ? `<p class="stall-heard">${esc(art.text.split('. ')[0].replace(/\.$/, ''))}. 새기고 나서 ${esc(makerOf(art).lost)}.</p>` : ''}
        ${deal.note}<div class="stall-buttons">${deal.button}${tried ? '' : `${button('ask', art.id, '사연을 묻는다')}${button('steal', art.id, '훔친다')}`}</div></article>`;
  };
  const bookHtml = ({ spell, price }) => {
    const deal = buy('spell', spell.id, price);
    const { name, need } = SPELL_GRADES[spell.grade];
    return `<article class="stall-item"><h4>${esc(spell.name)} <small>마법서 · ${esc(spell.element)} · ${name}</small></h4>
        <p>${esc(spell.does)}.${need ? ` 최대 마력이 ${need}은 되어야 읽힙니다.` : ''}</p>${deal.note}<div class="stall-buttons">${deal.button}</div></article>`;
  };
  const render = () => {
    body.innerHTML = `<p class="field-help">세상은 모르는 거래입니다. 가장 하찮은 책도 1억 원이 넘습니다. 심법서는 만든 사람이 자기 공력과 기억을 떼어 새긴 것이라, 한 사람에게 옮겨 가면 빈 종이가 됩니다. 가진 돈 <b>${moneyText(gold)}</b>. 물건은 ${stall.days}일 뒤에 바뀝니다.</p>
    ${why ? `<p class="earth-short">${why}</p>` : `<section class="stall-scale"><h4>돈 대신 저울에 올리기${picked.size ? ` <small>올린 값 ${moneyText(worth())}</small>` : ''}</h4>
      ${stall.offers.length ? `<ul>${stall.offers.map(o => `<li><label><input type="checkbox" value="${esc(o.key)}" ${picked.has(o.key) ? 'checked' : ''}> <span><b>${esc(o.name)}</b> <small>${moneyText(o.worth)}만큼</small><br><small>${esc(o.note)}</small></span></label></li>`).join('')}</ul>` : '<p class="field-help">올릴 것이 없습니다. 게이트에서 나온 괴수의 응어리, 묶은 종, 쓰지 않는 심법, 읽지 않은 마법서를 올릴 수 있습니다.</p>'}</section>
    ${stall.errand ? `<article class="stall-item"><h4>시장의 부탁 <small>${esc(stall.errand.title)}</small></h4><p>“${esc(stall.errand.ask)}”</p>
      <p class="stall-cost">보수: ${stall.errand.level ? '중급' : '하급'} ${stall.errand.pay.kind === 'spell' ? '마법서' : '심법서'} ‘${esc(bookName(stall.errand.pay))}’. ${ERRAND.DAYS}일 안에 가져와야 하고, ${ERRAND.FAILS}번 실패하면 끝납니다. 상자를 들고 있으면 노리는 자가 생깁니다.</p>
      <div class="stall-buttons">${button('errand', stall.errand.id, '부탁을 맡는다', 'btn btn-primary')}</div></article>` : stall.hunt.errand ? `<p class="field-help">맡은 부탁: ${esc(stall.hunt.errand.title)}. ${esc(stall.hunt.errand.step)} (${esc(stall.hunt.errand.at)})</p>` : ''}
    ${stall.hunt.word ? `<p class="field-help">비급을 가졌다는 소문 <b>${stall.hunt.word}/${HUNT.MOST}</b>. 사고팔거나 훔칠 때마다 퍼지고 하루에 ${HUNT.DAY}씩 잦아듭니다. ${HUNT.FROM}부터는 노리는 사람이 뒤를 밟습니다.</p>` : ''}
    <div class="stall-list">${[...stall.goods.map(artHtml), ...stall.books.map(bookHtml)].join('') || `<p>오늘은 책이 한 권도 없습니다. 점원이 빈 선반을 닦고 있습니다. “몇 주에 한 권 들어올까 말까 합니다. ${stall.days}일 뒤에 다시 보십시오.”</p>`}</div>
    <p class="field-help">심법서는 사연을 물어 들으면 값이 ${percent(1 - MARKET.HEARD)} 내립니다. 훔치면 크게 쫓기고 시장의 미움을 삽니다. 묻기와 훔치기는 물건마다 한 번입니다. 최상급부터는 돈으로 살 수 없습니다.</p>
    ${stall.sells.length ? `<h4>내 심법 팔기</h4><p class="field-help">쓰지 않는 심법만 팔 수 있습니다. 팔면 올린 성도 함께 사라지고, 큰돈이 생겼다는 소문에 쫓기는 정도가 ${MARKET.SOLD_HEAT} 오릅니다. 상급부터는 하나뿐이라 다시 얻을 수 없습니다.</p>
      <ul class="stall-sells">${stall.sells.map(({ art, price }) => `<li><span><b>${esc(art.name)}</b> <small>${tags(art)}</small></span>${button('sell', art.id, `${moneyText(price)}에 판다`)}</li>`).join('')}</ul>` : ''}`}`;
  };
  render();
  body.onchange = event => {
    if (!event.target.matches('.stall-scale input')) return;
    const { value, checked } = event.target;
    if (checked) picked.add(value); else picked.delete(value);
    render();
    [...body.querySelectorAll('.stall-scale input')].find(i => i.value === value)?.focus({ preventScroll: true });
  };
  body.onclick = event => {
    const btn = event.target.closest('[data-how]');
    if (!btn) return;
    const { how, id } = btn.dataset;
    // What cannot be taken back is asked twice
    if ((how === 'sell' || (picked.size && ['buy', 'spell'].includes(how))) && !btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = how === 'sell' ? '정말 판다 (한 번 더 누르기)' : '정말 넘기고 산다 (한 번 더 누르기)'; return; }
    const act = choice(how, id, [...picked]);
    if (act) onDeal(act);
  };
}

// ----- Being coloured by the one who made it -----

/** How far the player is coloured, for the panel of the arts. Empty for the lighter arts. */
export function colorHtml(state) {
  const color = colorOf(state);
  if (!color) return '';
  const rolls = color.level ? `${PATH_NAMES[color.lean]} 판정 +${color.bonus}${color.malus ? `, ${PATH_NAMES[color.against]} 판정 ${color.malus}` : ''}. ` : '';
  return `<div class="ha-train"><div>물듦 <b>${color.n}</b> / 100 <span>${color.name} · ${color.feelingName}</span></div>
    <div class="bar-track"><div class="bar-fill${color.level > 1 ? ' ha-over' : ''}" style="width:${color.n}%"></div></div>
    <p>${rolls}이 심법을 쓰고 수련할수록 만든 사람에게 물듭니다. ${color.level === 3 ? '100이 되면 하루의 일부를 잃습니다. ' : ''}믿는 사람과 이야기하거나, 딸과의 유대가 오르거나, 집에서 쉬면 옅어집니다.</p></div>`;
}

// ----- Engraving in others -----

const statName = key => STAT_DEFS.find(d => d.key === key).name;

/** What the player has engraved in others, for the panel of the arts. */
export function giftsHtml(state) {
  const gifts = giftsNow(state);
  return gifts.length ? `<ul class="carve-gifts">${gifts.map(g => `<li><b>${esc(g.who)}</b> ‘${esc(g.name)}’ · ${g.isLost ? '떠나고 없다' : g.kind === 'servant' ? `힘 보정 +${g.by}` : `${statName(g.stat)} 판정을 도울 때 +${g.by}`}${g.memory ? ` · 떼어 준 기억 ‘${esc(MEMORIES[g.memory].name)}’ ${g.isBack ? '돌아옴' : g.isLost ? '영영 잃음' : '아직 그에게 있음'}` : ''}</li>`).join('')}</ul>` : '';
}

/** Choosing whom, what and which memory. `odds` tells the chance in words. */
export function openCarving(body, state, { odds, onCarve }) {
  const people = receivers(state);
  const arts = carvable(state);
  const pick = (name, items, checked) => items.map(i => `<label class="carve-pick${i.blocked ? ' is-off' : ''}"><input type="radio" name="${name}" value="${esc(i.id)}" ${i.blocked ? 'disabled' : ''} ${i.id === checked ? 'checked' : ''}><span><b>${esc(i.name)}</b> <small>${esc(i.blocked || i.note || '')}</small></span></label>`).join('');
  const free = list => list.find(i => !i.blocked)?.id;
  const who = people.map(p => ({ ...p, note: p.kind === 'servant' ? '종' : '동료' }));
  const what = arts.map(a => ({ id: a.art.id, name: a.art.name, blocked: a.blocked, note: `${ART_GRADES[a.art.grade].name} · ${a.n}성${a.whole ? ' · 통째로 넘어감' : ' · 내 것은 남음'}` }));
  const lost = [{ id: '', name: '기억은 떼지 않는다', note: '하급과 중급만' }, ...memoriesLeft(state).map(m => ({ id: m.id, name: m.name, note: `${m.about}. ${m.label} -${m.cost}${m.by ? `, 힘 +${m.by}` : ''}` }))];
  body.innerHTML = `<p class="field-help">내 공력과 기억을 떼어 남의 손등에 새깁니다. 잃은 공력은 돌아오지 않습니다. 기억은 ${CARVE_RULES.BACK_DAYS}일 뒤부터 그 사람과 이야기하거나 그 종을 부르면 돌려받을 수 있지만, 그가 죽으면 영영 잃습니다.</p>
    <form class="carve-form"><fieldset><legend>누구에게</legend>${pick('to', who, free(who)) || '<p>함께 다니는 동료나 종이 없습니다.</p>'}</fieldset>
      <fieldset><legend>무엇을</legend>${pick('art', what, free(what))}</fieldset>
      <fieldset><legend>함께 떼어 줄 기억</legend>${pick('memory', lost, '')}</fieldset></form>
    <div class="carve-sum" aria-live="polite"></div>`;
  const form = body.querySelector('form');
  const sum = body.querySelector('.carve-sum');
  const show = () => {
    const wish = { to: form.elements.to?.value || '', art: form.elements.art?.value || '', memory: form.elements.memory.value || null };
    const act = carveChoice(state, wish);
    const item = arts.find(a => a.art.id === wish.art);
    const person = people.find(p => p.id === wish.to);
    const cost = item && carveCost(state, item.art, wish.memory);
    sum.innerHTML = `${cost && person ? `<dl><dt>잃는 것</dt><dd>${[`체력 ${cost.hp}`, cost.maxMp && `최대 공력 ${cost.maxMp} (영구)`, cost.memory && `‘${cost.memory.name}’의 기억`, item.whole && `‘${item.art.name}’ 자체`, cost.stored && '쌓은 공력 전부', cost.last && '다시 새길 힘'].filter(Boolean).map(esc).join(', ')}</dd>
      <dt>얻는 것</dt><dd>${esc(person.name)}의 ${person.kind === 'servant' ? `힘 보정 +${cost.by}` : `도움 +${cost.by} (${statName(cost.stat)} 판정, 함께 있을 때), 신뢰 +${CARVE_RULES.WARMTH}`}</dd></dl>` : ''}
      ${act.blocked ? `<p class="earth-short">${esc(act.blocked)}</p>` : `<button type="button" class="btn btn-primary">새긴다 <small>${esc(odds(act))}</small></button><p class="field-help">실패하면 체력을 절반만 잃고 다른 것은 잃지 않습니다. 하루에 한 번이고 ${CARVE_RULES.HOURS}시간이 걸립니다.</p>`}`;
    sum.querySelector('button')?.addEventListener('click', () => onCarve(act));
  };
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', show);
  show();
}

// ----- The page of the engine -----

const PLACE = 'seomun';
export function openEngraving(root, titleBox) {
  titleBox.textContent = '각인무공 엔진';
  const grades = Object.keys(ART_GRADES);
  root.innerHTML = `<p class="field-help">무공은 외우는 것이 아니라 새기는 것입니다. 심법 ${HEART_ARTS.length.toLocaleString('ko-KR')}개마다 만든 사람과 기억 세 장면이 있습니다. 사연이 자세한 사람은 ${MAKERS.length}명입니다.</p>
    ${flowHtml(['각인이 사람을 옮겨 다니는 길', [['새김', '만든 사람이 공력과 기억을 떼어 새긴다'], ['책', '각인이 머무는 곳'], ['익힘', '각인이 옮겨 오고 책은 비워진다'], ['넘김', '손등에서 새 책으로 빠져나간다'], ['사라짐', '상급부터는 남의 것이 되면 다시 얻을 수 없다']]])}
    ${flowHtml(['기억이 떠오르는 길', [['2성', '만든 사람의 하루'], ['열에 여섯', '그 사람의 아픈 일'], ['마음', '원한, 그리움, 후회, 평온이 나에게 옮는다'], ['마지막 성', '새기던 순간'], ['풀림', '마음이 풀리고 얻는 것이 있다']]])}
    ${flowHtml(['내가 남에게 새기는 길', [['고르기', `신뢰 ${CARVE_RULES.TRUST} 이상인 동료나 종, 열에 여섯까지 익힌 심법`], ['판정', '심법에 맞는 능력으로 주사위'], ['새김', '체력, 공력, 기억이 떨어져 나간다'], ['도움', '동료의 도움과 종의 힘이 세진다'], ['돌아옴', '그 사람이 내가 잊은 날을 들려준다']]])}
    ${flowHtml(['일인전승을 이어받는 길', [['부름', `${HEIR.FROM_DAY}일째부터, 두 번째 기억까지 본 사람에게 소문이 온다`], ['찾아감', `${HEIR.STAYS}일 안에 그 도시로 간다`], ['몸', '첫 시험. 문을 넘는다'], ['마음', '만든 사람의 하루를 산다'], ['물음', '남은 숨이 묻는다'], ['이어받음', '한 삶에 한 맥뿐이다']]])}
    ${flowHtml(['만든 사람에게 물드는 길', [['쓰기와 수련', '상급부터 물든다'], [`${COLOR.HABIT}`, '모르는 버릇이 섞인다'], [`${COLOR.HEART}`, '선택이 한쪽으로 기운다'], [`${COLOR.SIGN}`, '경고가 온다'], [`${COLOR.FULL}`, `${COLOR.HOURS}시간을 잃는다`], ['돌아오기', '가까운 사람, 딸, 집']]])}
    <h4>심법 하나 들여다보기</h4>
    <form class="hc-form"><fieldset data-shared><legend>심법</legend><label><span>이름으로 찾기</span><input name="query" type="search" placeholder="예: 묘지기, 청산, 마공" autocomplete="off"></label>
      <label><span>등급</span><select name="grade"><option value="">모든 등급</option>${grades.map(g => `<option value="${g}">${ART_GRADES[g].name}</option>`).join('')}</select></label>
      <label><span>고르기</span><select name="art"></select></label></fieldset></form>
    <div class="lv-result" data-art aria-live="polite"></div>
    <h4>붉은 시장의 뒷방</h4><p class="field-help">대구 서문시장의 뒷방입니다. 세계 번호와 날짜가 같으면 물건도 같습니다. 무엇인지 보고 사며, 돈을 내고 무작위로 뽑는 일은 없습니다.</p>
    <form class="hc-form"><fieldset data-shared><legend>조건</legend><label><span>세계 번호</span><input type="number" name="seed" value="1" min="1" max="99999" inputmode="numeric"></label><label class="map-day"><span>날 <b data-day></b></span><input type="range" name="day" min="1" max="60" value="1"></label></fieldset></form>
    <div class="lv-result" data-stall aria-live="polite"></div>
    <h4>규칙의 숫자</h4>
    ${tableHtml('만드는 값', ['등급', '만든 사람이 잃은 것', '세상에 있는 수', '시장 값', '심법 수'], grades.map(g => [ART_GRADES[g].name, MAKING[g].lost, MAKING[g].copies, BOOK_PRICES[g] ? `${moneyText(BOOK_PRICES[g])} 안팎` : '돈으로 살 수 없다', HEART_ARTS.filter(a => a.grade === g).length]))}
    ${tableHtml('내가 새길 때', ['등급', '체력', '최대 공력 (영구)', '기억', '내 심법', '받는 이의 힘'], grades.map(g => [ART_GRADES[g].name, `-${CARVE[g].hp}`, CARVE[g].maxMp ? `-${CARVE[g].maxMp}` : '그대로', CARVE[g].memory ? '꼭 하나' : '골라서', CARVE[g].whole ? `통째로 넘어간다${CARVE[g].last ? '. 다시는 못 새긴다' : ''}` : '남는다', `+${CARVE[g].by}`]))}
    ${tableHtml('떼어 줄 수 있는 기억', ['기억', '내용', '잃는 것', '더해지는 힘'], Object.values(MEMORIES).map(m => [m.name, m.about, `${m.label} -${m.cost}`, m.by ? `+${m.by}` : '없음']))}
    ${tableHtml('일인전승의 시험', ['시험', '난이도', '실패하면'], ['몸', '마음', '물음'].map((name, i) => [name, i === 2 ? `${HEIR.DC[i]}. 만든 사람의 마음에 맞는 답은 ${HEIR.DC[i] - HEIR.EASIER}` : HEIR.DC[i], '두 번 실패하면 내일 다시. 넘은 시험은 남는다']))}
    ${tableHtml('물듦', ['등급', '이능력을 쓸 때', '수련에 성공할 때', '마지막 기억을 본 뒤'], Object.entries(COLOR.GRADES).map(([g, w]) => [ART_GRADES[g].name, `+${COLOR.USE * w}`, `+${COLOR.TRAIN * w}`, '절반']))}
    ${tableHtml('옅어지는 길', ['하는 일', '물듦'], [[`신뢰 ${COLOR.TRUST} 이상인 사람과 이야기하기 (하루 한 번)`, COLOR.TALK], ['딸과의 유대가 오름', COLOR.BOND], ['집이나 본거지에서 쉬기', COLOR.HOME], ['떼어 준 기억이 돌아옴', COLOR.BACK], ['하급이나 중급으로 바꿈', `절반으로, 그 뒤 한 턴에 ${COLOR.LIGHT}`]])}
    ${tableHtml('마음마다 기우는 쪽', ['마음', '기우는 길', `${LEVELS[1]} (${COLOR.HABIT}부터)`, `${LEVELS[2]} (${COLOR.HEART}부터)`], Object.entries(LEANS).map(([f, path]) => [FEELINGS[f].name, PATH_NAMES[path], '판정 +1', '판정 +2, 반대쪽 -2']))}
    ${tableHtml('남은 마음', ['마음', '뜻', '두 번째 기억', '마지막 기억', '심법 수'], Object.entries(FEELINGS).map(([id, f]) => [f.name, f.about, `${f.label} ${f.second > 0 ? '+' : ''}${f.second}`, `${f.label} +${f.last}`, HEART_ARTS.filter(a => makerOf(a).feeling === id).length]))}
    ${tableHtml('돈 대신 올리는 것', ['무엇', '값으로 치는 만큼'], [...LUMPS.map(l => [l.name, moneyText(l.worth)]), ...Object.entries(SERVANT_WORTH).map(([size, w]) => [`종 (${SOUL_SIZES[size].name})`, moneyText(w)]), ['심법, 마법서', `시장 값의 ${percent(BOOK_BACK)}`]])}
    ${tableHtml('소문', ['하는 일', '소문'], [['뒷방에서 삼', `+${HUNT.WORD.buy}`], ['심법을 팖', `+${HUNT.WORD.sell}`], ['훔침', `+${HUNT.WORD.steal}`], ['괴수에게서 책을 얻음', `+${HUNT.WORD.found}`], ['시장의 상자를 손에 넣음', `+${HUNT.WORD.box}`], ['상자를 가로챔', `+${HUNT.WORD.keep}`], ['하루가 지남', -HUNT.DAY], ['추격자를 속여 보냄', HUNT.AFTER.human], ['쓰러뜨림', HUNT.AFTER.demon], ['달아남', HUNT.AFTER.watcher], ['달라는 것을 내줌', '모두 사라짐']])}
    ${tableHtml('추격자', ['이름', '누구', '언제'], HUNTERS.map(h => [h.name, h.role, h.wants === 'art' ? '심법을 지녔을 때' : h.wants === 'spell' ? '마법이나 마법서를 지녔을 때' : '언제나']))}
    ${tableHtml('시장의 부탁', ['규칙', '값'], [['나오는 때', `${ERRAND.EVERY}일에 한 번까지, 물건이 바뀔 때마다 ${percent(ERRAND.CHANCE)}`], ['기한', `${ERRAND.DAYS}일, ${ERRAND.FAILS}번 실패하면 끝`], ['보수', `하급 책 한 권. ${ERRAND.DEEPER_FROM}번 끝낸 뒤에는 중급`], ['끝내면', `시장의 평판 +${ERRAND.REP}`], ['그르치거나 늦으면', `평판 ${ERRAND.LATE}`], ['상자를 가로채면', `보수보다 한 등급 깊은 책, 평판 ${ERRAND.KEPT}`], ['추격자가 나오는 때', `소문 ${HUNT.FROM}부터, 조짐이 보이고 ${HUNT.SIGN_HOURS}시간 뒤. 한 턴에 ${percent(HUNT.CHANCE + HUNT.MORE * HUNT.FROM)}부터 ${percent(HUNT.CHANCE + HUNT.MORE * HUNT.MOST)}`]])}
    ${tableHtml('뒷방을 아는 길', ['길', '조건'], [['비급을 손에 넣음', '심법, 마법서 어느 것이든'], ['아는 사람에게 들음', `신뢰 ${TRADE.TRUST}부터. 곽두식은 언제든`], ['시장이 믿음', `평판 ${TRADE.REP}부터`], ['엿들음', `${TRADE.LONG_WITHOUT}턴이 지나도록 모르면`]])}
    ${tableHtml('시장', ['규칙', '값'], [['물건이 바뀌는 날', `${MARKET.DAYS}일마다. 심법서는 자리마다 ${MARKET.SHOWN.map(percent).join(', ')}, 마법서는 ${MAGIC_RULES.ON_SALE.map(percent).join(', ')} 확률로만 놓인다`], ['괴수나 위험한 곳에서 찾을 확률', `첫 책은 ${percent(RARE.FIRST)}에서 허탕마다 ${(RARE.STEP * 100).toFixed(1)}%씩 올라 ${percent(RARE.MOST)}까지. 그 뒤로는 ${percent(RARE.LATER)}`], ['가르쳐 주는 사람', `신뢰 ${RARE.TRUST}부터, 한 사람에 한 번`], ['사연을 들으면', `값 ${percent(1 - MARKET.HEARD)} 내림 (매력, 난이도 ${MARKET.ASK_DC}부터)`], ['훔치기', `민첩, 난이도 ${MARKET.STEAL_DC}부터. 성공해도 쫓기고 미움을 산다`], ['시장이 나를 좋아하면', `평판 ${MARKET.FRIEND_FROM}부터 ${percent(1 - MARKET.FRIEND)} 내림`], ['시장이 나를 미워하면', `평판 ${MARKET.FOE_FROM}부터 거래 거절`], ['내 각인을 넘길 때', `기준 값의 ${percent(MARKET.SELL)}`], ['상급 이상이 팔리지 않고 날이 바뀌면', '다른 사람에게 새겨져 사라진다']])}`;
  const [artForm, stallForm] = root.querySelectorAll('form');
  const field = artForm.elements;
  const list = () => { const found = findArts({ query: field.query.value, grade: field.grade.value }).slice(0, 200); field.art.innerHTML = found.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('') || '<option value="">맞는 심법이 없습니다</option>'; };
  const showArt = () => {
    const art = HEART_ARTS.find(a => a.id === field.art.value);
    const box = root.querySelector('[data-art]');
    if (!art) { box.innerHTML = '<p class="hc-note">맞는 심법이 없습니다.</p>'; return; }
    const maker = makerOf(art);
    box.innerHTML = `<div class="hc-results"><section><h5>${esc(art.name)}</h5><dl><dt>종류</dt><dd>${tags(art)}</dd><dt>내력</dt><dd>${esc(art.text)}</dd><dt>잃은 것</dt><dd>${maker.lost}</dd><dt>남은 마음</dt><dd>${FEELINGS[maker.feeling].name}. ${FEELINGS[maker.feeling].about}</dd></dl></section></div>
      ${maker.memories.map((m, i) => `<blockquote class="ha-memory"><b>${memoryStages(art)[i]}성</b>${paragraphs(m)}</blockquote>`).join('')}${art.grade === 'sole' ? `<h5>이어받는 시험</h5>${[0, 1, 2].map(i => heirTrial(art, i)).map(t => `<details class="sb-entry"><summary><strong>${esc(t.title)}</strong></summary>${paragraphs(t.text)}<ul>${t.ways.map(w => `<li>${esc(w.text)} <small>${PATH_NAMES[w.path]} · ${statName(w.stat)} · 난이도 ${w.dc}</small></li>`).join('')}</ul></details>`).join('')}` : ''}`;
  };
  const showStall = () => {
    const seed = Math.min(99999, Math.max(1, Math.round(Number(stallForm.elements.seed.value) || 1)));
    const day = Number(stallForm.elements.day.value);
    stallForm.querySelector('[data-day]').textContent = `${day}일째`;
    root.querySelector('[data-stall]').innerHTML = tableHtml(`${day}일째의 뒷방`, ['심법', '등급', '값', '사연을 들은 값'], goodsAt(seed, PLACE, Math.floor(day / MARKET.DAYS)).map(({ id, price }) => { const art = HEART_ARTS.find(a => a.id === id); return [esc(art.name), ART_GRADES[art.grade].name, moneyText(price), moneyText(price * MARKET.HEARD)]; }));
  };
  for (const form of [artForm, stallForm]) form.addEventListener('submit', event => event.preventDefault());
  artForm.addEventListener('input', event => { if (event.target.name !== 'art') list(); showArt(); });
  stallForm.addEventListener('input', showStall);
  list(); showArt(); showStall();
}
