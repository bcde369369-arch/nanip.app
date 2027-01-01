// The open world on the screen: the line above the choices, the notebook in the sidebar, and the map of the earth.
import { CITIES, PARTS, COUNTRIES, getCity, getCountry, searchPlaces, distanceKm } from './core/earthAtlas.js?v=1.1.0';
import { powerCard, powerMap } from './core/powerMap.js?v=1.109.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { emblemOf, frameHtml, powerColors, worldMap } from './worldMap.js?v=1.26.0';
import { MAX_HEAT, factionName, guestList, livedOf, openStatus, situationOf, spotOf, tripChoice, tripNote, tripTo } from './core/openWorld.js?v=1.132.0';
import { countsOf, hegemony, plotsOf } from './core/factionPlots.js?v=1.2.0';
import { heardBy } from './core/newsWire.js?v=1.13.0';
import { followOf } from './core/follow.js?v=1.5.0';

const $ = id => document.getElementById(id);
const HOURS = ['새벽', '낮', '저녁', '밤'];
const stars = heat => `${'★'.repeat(heat)}${'☆'.repeat(MAX_HEAT - heat)}`;

/** Where, when, how much money, who is after the player. */
export function renderEarthBar(box, state, { escapeHtml, onMap, onNews, onNotes, onHouses, onStall = null }) {
  const s = openStatus(state);
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="earth-where"><strong>${escapeHtml(s.city.name)} · ${escapeHtml(s.place)}</strong><span>${s.hour.day}일째 ${HOURS[s.hour.phaseIndex]} ${s.hour.hour}시 · ${moneyText(s.gold)}${s.heat ? ` · <b class="earth-heat" title="쫓기는 정도">${stars(s.heat)}</b>` : ''}</span></div>
    ${warLine(s, escapeHtml)}
    ${s.hunt.follows ? `<p class="earth-lead"><b class="earth-alarm">뒤를 밟는 사람</b> 비급을 가졌다는 소문 ${s.hunt.word}/${s.hunt.most}</p>` : ''}
    <p class="earth-lead"><b>지금 좇는 것</b> ${escapeHtml(s.lead.text)}</p>
    <div class="earth-buttons">
      <button type="button" class="pill-btn earth-news" data-earth="news">속보</button>
      <button type="button" class="pill-btn" data-earth="map">세계 지도</button>
      <button type="button" class="pill-btn" data-earth="powers">세력도</button>
      <button type="button" class="pill-btn" data-earth="houses">재벌</button>
      ${onStall ? '<button type="button" class="pill-btn stall-open" data-earth="stall">뒷방</button>' : ''}
      <button type="button" class="pill-btn" data-earth="notes">수첩${s.clues.length ? ` ${s.clues.length}/5` : ''}</button>
    </div>`;
  box.querySelector('[data-earth="news"]').addEventListener('click', onNews);
  box.querySelector('[data-earth="map"]').addEventListener('click', () => onMap('world'));
  box.querySelector('[data-earth="powers"]').addEventListener('click', () => onMap('powers'));
  box.querySelector('[data-earth="houses"]').addEventListener('click', onHouses);
  box.querySelector('[data-earth="stall"]')?.addEventListener('click', onStall);
  box.querySelector('[data-earth="notes"]').addEventListener('click', onNotes);
}

function warLine(s, escapeHtml) {
  const here = s.warHere?.state === 'siege' ? `<b class="earth-alarm">공격받는 중</b> ${escapeHtml(s.warHere.race)}` : s.warHere?.state === 'held' ? `<b class="earth-alarm">점령당한 도시</b> ${escapeHtml(s.warHere.race)}` : '';
  const called = s.war?.called ? `<b>세상이 부르는 이름</b> ${escapeHtml(s.war.called.name)}` : '';
  return here || called ? `<p class="earth-lead">${[here, called].filter(Boolean).join('<br>')}</p>` : '';
}

/** The invasion in the notebook. */
function warHtml({ war }, escapeHtml) {
  if (!war) return '';
  const names = ids => ids.map(id => escapeHtml(getCity(id).name)).join(', ');
  const { called } = war;
  return `
    <h4>침략 전쟁</h4>
    <p class="earth-next">도시 ${war.total}곳 가운데 <b>${war.held.length}곳</b>이 넘어갔고, <b>${war.besieged.length}곳</b>이 공격받고 있습니다.</p>
    <ul>${war.races.map(r => `<li><i class="war-dot ${r.id}"></i>${escapeHtml(r.name)} ${r.held}곳 <small>${escapeHtml(r.about)}${r.talks ? ' 말이 통합니다.' : ''}</small></li>`).join('')}</ul>
    ${war.saved.length ? `<p class="earth-next"><b>내가 지킨 도시</b> ${names(war.saved)}</p>` : ''}
    <p class="earth-next"><b>세상이 부르는 이름</b> ${called ? `${escapeHtml(called.name)} · ${called.label} <small>${escapeHtml(called.gift)}</small>` : '아직 없습니다. 지킬지, 가질지, 지켜볼지는 행동으로 정해집니다.'}</p>`;
}

/** A life day by day. What has to do with the player is marked. */
export const recordHtml = (record, escapeHtml) => `<ol class="life-record">${record.map(e => `<li${e.mine ? ' class="mine"' : ''}><small>${e.day}일째</small> ${escapeHtml(e.text)}</li>`).join('')}</ol>`;

/** Everything the player has found out, done and heard. */
/** Writes the notes into `box`, one folding part for each heading. What was opened stays open; at first only the first part is. */
export function showNotes(box, html) {
  const was = new Map([...box.querySelectorAll('details[data-fold]')].map(d => [d.dataset.fold, d.open]));
  box.innerHTML = html;
  let part = null;
  for (const node of [...box.children]) {
    if (node.tagName !== 'H4') { part?.append(node); continue; }
    const isFirst = !part;
    part = document.createElement('details');
    part.dataset.fold = node.textContent.replace(/[\d/ ]+$/, '');
    part.open = was.get(part.dataset.fold) ?? isFirst;
    node.before(part);
    const summary = document.createElement('summary');
    summary.append(node);
    part.append(summary);
  }
  for (const fold of box.querySelectorAll('details[data-fold]')) {
    const n = fold.querySelectorAll(':scope > ul > li').length;
    if (n && !/\d$/.test(fold.querySelector('h4').textContent)) fold.querySelector('summary').insertAdjacentHTML('beforeend', `<span>${n}</span>`);
  }
}

export function notesHtml(state, escapeHtml, hasVault = false) {
  const guests = guestList(state);
  const s = openStatus(state);
  const list = (items, empty) => (items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : `<p class="earth-none">${empty}</p>`);
  const met = state.npcs.filter(n => s.mem[n.id]);
  return `
    <h4>수정이에 대해 알아낸 것 ${s.clues.length} / 5</h4>
    ${list(s.clues.map(c => `${escapeHtml(c.text)} <small>${c.day}일째 · ${escapeHtml(c.by)}</small>`), '아직 아무것도 모릅니다.')}
    <p class="earth-next"><b>다음</b> ${escapeHtml(s.lead.text)}</p>
    ${warHtml(s, escapeHtml)}
    ${s.rumours.length ? `<h4>떠도는 소문</h4>${list(s.rumours.slice(0, 12).map(r => `<b>${escapeHtml(r.name)}</b> ${escapeHtml(r.what)} <small>${escapeHtml(r.at)}</small>`), '')}` : ''}
    <h4>맡은 부탁</h4>
    ${list(s.jobs.map(j => `<b>${escapeHtml(j.title)}</b> ${escapeHtml(j.step)} <small>${escapeHtml(j.at)} · ${j.done}/${j.of}</small>`), '맡은 부탁이 없습니다.')}
    <h4>함께 가는 사람</h4>
    ${list(s.companions.map(c => `<b>${escapeHtml(c.name)}</b> ${escapeHtml(c.role)} <small>신뢰 ${c.trust}</small>`), '지금은 혼자입니다. 믿음이 쌓인 사람에게 함께 가자고 해 보세요.')}
    ${s.powers.length ? `<h4>세력의 판세</h4>${list(s.powers.map(f => `<b>${escapeHtml(f.name)}</b> ${f.isGone ? '' : `<meter min="0" max="100" value="${f.power}" aria-label="세력의 힘"></meter> `}${f.strength} <small>${escapeHtml([f.now, f.rep ? `나와의 사이 ${f.rep > 0 ? '+' : ''}${f.rep}` : '', f.mind ? `바라는 것 ${f.mind.wants}` : ''].filter(Boolean).join(' · '))}</small>${f.mind?.mine.length ? `<br><small>기억하는 일: ${escapeHtml(f.mind.mine[0])}</small>` : ''}`), '')}` : ''}
    ${s.sects.list.length ? `<h4>숨은 세력</h4>${s.sects.frozen ? `<p class="earth-next"><b>가슴의 얼음</b> ${s.sects.frozen}일 남음. 잠식이 멎고, 딸과의 유대도 오르지 않습니다.</p>` : ''}${s.sects.league ? `<p class="earth-next"><b>세력 연합</b> ${escapeHtml(s.sects.league)}</p>` : ''}${s.sects.clash.now ? `<p class="earth-next"><b>곧 부딪칠 두 무리</b> ${escapeHtml(s.sects.clash.now)}</p>` : ''}${list(s.sects.list.map(x => `<b>${escapeHtml(x.name)}</b> <small>${escapeHtml(x.now)}</small><br>${escapeHtml(x.about)}${x.next ? `<br><small>${escapeHtml(x.next)}</small>` : ''}`), '')}${s.sects.clash.past.length ? `<h4>세력끼리의 싸움</h4>${list(s.sects.clash.past.map(x => escapeHtml(x)), '')}` : ''}` : ''}
    ${s.clans ? `<h4>육대세가</h4>${s.clans.hunt ? `<p class="earth-next"><b>‘${escapeHtml(s.clans.hunt.name)}’</b> ${escapeHtml(s.clans.hunt.city)}에 여섯 가문의 천막이 서 있다. ${escapeHtml(s.clans.hunt.sides.map(x => `${x.name} ${x.part}%`).join(', '))}</p>` : ''}${list(s.clans.list.map(c => `<b>${escapeHtml(c.name)}</b> <small>${escapeHtml(`${c.city} · 괴수를 ${c.aim} · 나와의 사이 ${c.rep > 0 ? '+' : ''}${c.rep}`)}</small>${c.met ? `<br><small>가주 ${escapeHtml(c.head)}${c.done === 'keeps' ? '. 비밀을 함께 지키고 있다' : c.done === 'tells' ? '. 당신이 비밀을 세상에 알렸다' : c.secret ? '. 비밀을 알고 있다' : c.rep >= 15 ? '. 숨기는 것이 있다. 본거지에서 살펴볼 수 있다' : ''}</small>` : ''}`), '')}` : ''}
    ${s.seals ? `<h4>봉인과 해제</h4><p class="earth-next">칠혼기록경의 자물쇠 ${s.seals.locks} / ${s.seals.of} · 바다 밑의 문 ${s.seals.door}%</p>${s.seals.pact ? `<p class="earth-next"><b>계약: ${escapeHtml(s.seals.pact.name)}</b> ${s.seals.pact.left}일 남음</p>` : ''}${s.seals.isHunted ? '<p class="earth-next"><b>봉마검류의 집행검사가 찾고 있다</b></p>' : ''}${s.seals.now ? `<p class="earth-next"><b>${escapeHtml(s.seals.now.city)}, ${escapeHtml(s.seals.now.name)}</b> 봉인이 갈라졌다. ${s.seals.now.left}일 남음</p>` : ''}${list(s.seals.list.map(c => `<b>${escapeHtml(c.name)}</b> <small>${escapeHtml(`${c.city}${c.rep ? ` · 나와의 사이 ${c.rep > 0 ? '+' : ''}${c.rep}` : ''}`)}</small><br><small>${escapeHtml(c.about)}</small>`), '')}${s.seals.lines.length ? `<h4>칠혼기록경에서 읽은 글</h4>${list(s.seals.lines.map(escapeHtml), '')}` : ''}` : ''}
    ${s.strong ? `<h4>대구의 거리</h4><p class="earth-next">${s.strong.isLord ? '<b>대구의 돌의자는 당신의 것이다</b> · ' : s.strong.isBowed ? '<b>패천문의 검은 끈을 맸다</b> · ' : ''}당신 ${s.strong.mine}곳, 패천문 ${s.strong.theirs}곳${s.strong.tax ? ' · 자릿세를 걷는다' : ''}</p>${s.strong.raid ? `<p class="earth-next"><b>${escapeHtml(s.strong.raid.name)}에서 당신을 기다린다</b> ${s.strong.raid.left}일 남음</p>` : ''}${list(s.strong.turfs.map(t => `<b>${escapeHtml(t.name)}</b> <small>${escapeHtml(`${t.who} · ${t.hand}`)}</small>`), '')}<h4>힘의 문파</h4><p class="earth-next">천산문의 단련 ${s.strong.layers} / ${s.strong.most}${s.strong.isInside ? ' · <b>쇠문 안에 있다</b>' : ''}</p>${list(s.strong.list.map(c => `<b>${escapeHtml(c.name)}</b> <small>${escapeHtml(`${c.city}${c.rep ? ` · 나와의 사이 ${c.rep > 0 ? '+' : ''}${c.rep}` : ''}`)}</small><br><small>${escapeHtml(c.about)}</small>`), '')}` : ''}
    ${s.dark ? `<h4>피와 추위</h4>${s.dark.hit ? `<p class="earth-next"><b>청한파가 당신을 찾는다</b> 의뢰인: ${escapeHtml(s.dark.hit.by || '모른다')} · 살아남은 밤 ${s.dark.hit.won} / ${s.dark.hit.need}</p>` : ''}${s.dark.well ? `<p class="earth-next"><b>${escapeHtml(s.dark.well.city)}, ${escapeHtml(s.dark.well.name)}</b> 용의 피가 풀렸다. ${s.dark.well.left}일 남음</p>` : ''}<p class="earth-next">용의 피 ${s.dark.cups} / ${s.dark.of}${s.dark.isCalm ? ' · 잠잠하다' : ''}</p>${s.dark.signs.length ? list(s.dark.signs.map(x => `<b>${escapeHtml(x.name)}</b> <small>${escapeHtml(x.sign)}</small>`), '') : ''}${list(s.dark.list.map(c => `<b>${escapeHtml(c.name)}</b> <small>${escapeHtml(`${c.city}${c.rep ? ` · 나와의 사이 ${c.rep > 0 ? '+' : ''}${c.rep}` : ''}`)}</small><br><small>${escapeHtml(c.about)}</small>`), '')}` : ''}
    ${s.schools ? `<h4>구파일방</h4>${s.schools.mine ? `<p class="earth-next"><b>${escapeHtml(s.schools.mine.name)} ${escapeHtml(s.schools.mine.rank)}</b> ${escapeHtml(s.schools.mine.art)}: ${escapeHtml(s.schools.mine.how)}. 공 ${s.schools.mine.merit}${s.schools.mine.next ? ` / ${s.schools.mine.next}` : ''}</p>` : s.schools.stolen ? `<p class="earth-next"><b>훔쳐 배운 ‘${escapeHtml(s.schools.stolen.art)}’</b> ${escapeHtml(s.schools.stolen.how)}</p>` : ''}<p class="earth-next">사라진 봉인 열쇠 ${s.schools.lost} / ${s.schools.of}</p>${list(s.schools.list.map(c => `<b>${escapeHtml(c.name)}</b> <small>${escapeHtml(`${c.city} · ${c.style}${c.rep ? ` · 나와의 사이 ${c.rep > 0 ? '+' : ''}${c.rep}` : ''}`)}</small><br><small>${escapeHtml(`${c.how}. 짐승을 ${c.stance}`)}${c.key ? `<br><b>${escapeHtml(c.key)}</b>` : ''}</small>`), '')}${s.schools.lines.length ? `<h4>최초의 봉인 기록 ${s.schools.lines.length}/${s.schools.of}</h4>${list(s.schools.lines.map(l => `${escapeHtml(l.text)} <small>${escapeHtml(l.name)}</small>`), '')}` : ''}` : ''}
    ${s.council?.known ? `<h4>오룡회</h4>${s.council.sit ? `<p class="earth-next"><b>${escapeHtml(s.council.sit.city)}의 닫힌 찻집</b> ${escapeHtml(s.council.sit.ask)} 찬성 ${s.council.sit.yes} / 필요 ${s.council.sit.need}. ${s.council.sit.left ? `${s.council.sit.left}일 뒤에 정해진다` : '오늘 정해진다'}</p>` : ''}${list(s.council.past.slice(0, 5).map(p => `<b>${escapeHtml(p.name)}</b> ${p.passed ? '통과' : '부결'} <small>${p.d}일째 · 찬성 ${p.yes} / ${p.of}</small>`), '아직 정해진 것이 없습니다.')}` : ''}
    ${s.lives.length ? `<h4>사람들의 지금</h4>${list(s.lives.map(l => `${l.record.length ? '<details class="life"><summary>' : ''}<b>${escapeHtml(l.name)}</b>${l.isWorry ? ' <b class="earth-big">위태로움</b>' : ''} <small>${escapeHtml([l.now, l.sign || l.mood].filter(Boolean).join('. '))}</small>${l.record.length ? `</summary>${recordHtml(l.record, escapeHtml)}</details>` : ''}`), '')}` : ''}
    <h4>당신을 기억하는 사람</h4>
    ${list(met.map(n => `<b>${escapeHtml(n.name)}</b>${n.isAlive ? '' : ' (사망)'} <small>신뢰 ${n.trust}</small><br>${escapeHtml(s.mem[n.id].at(-1))}`), '아직 없습니다.')}
    ${guests || (hasVault && !state.isEnding) ? `<h4>창고에서 데려온 것</h4>
    ${guests ? list([
    ...guests.people.map(p => `<b>${escapeHtml(p.name)}</b>${p.isAlive ? '' : ' (사망)'} ${escapeHtml(p.role)} <small>${escapeHtml(p.at)} · 신뢰 ${p.trust}${p.ties?.length ? ` · ${escapeHtml(p.ties.join(', '))}` : ''}</small>`),
    ...guests.factions.map(f => `<b>${escapeHtml(f.name)}</b> 세력 <small>${escapeHtml(f.at)} · 평판 ${f.rep}</small>`),
    ...guests.skills.map(k => `<b>${escapeHtml(k.name)}</b> ${escapeHtml(k.kind)} <small>${k.got ? '내 힘이 되었습니다' : k.owner ? `${escapeHtml(k.owner)}의 신뢰가 60이 되면 배웁니다` : '부탁을 끝내거나 괴물을 막아 내면 얻습니다'}</small>`)
  ], '아직 없습니다.') : '<p class="earth-none">내가 만든 인물과 세력, 능력을 이 게임에 데려올 수 있습니다.</p>'}
    ${hasVault && !state.isEnding ? '<p><button type="button" class="pill-btn" data-vault-game>창고에서 데려오기</button>' : ''}${hasVault && livedOf(state).length ? ' <button type="button" class="pill-btn" data-keep-lived>겪은 일을 인물에게 남기기</button>' : ''}` : ''}
    <h4>세상 소식</h4>
    ${list(s.news.map(n => `${n.big ? '<b class="earth-big">속보</b> ' : ''}${escapeHtml(n.text)} <small>${n.day}일째</small>`), '아직 새 소식이 없습니다.')}
    <h4>세상에 알려진 당신의 일</h4>
    ${list(s.deeds.slice(-8).map(d => `${escapeHtml(d.text)} <small>${d.day}일째</small>`), '아직 아무도 당신을 모릅니다.')}
    <p class="earth-none">${s.base ? `돌아올 곳: ${escapeHtml(getCity(s.base.city).name)} ${escapeHtml(s.base.name)}. ` : '안전한 곳을 100만 원에 본거지로 삼을 수 있습니다. '}${s.band ? `세운 모임: ‘${escapeHtml(s.band.name)}’ (따르는 사람 ${s.allies}명)` : `당신을 깊이 믿는 사람이 셋이면 “모임을 만든다”고 적어 세력을 세울 수 있습니다. 지금 ${s.allies}명.`}</p>`;
}

/** The powers under the map: one button each, and the card of the chosen one. */
const powerButtons = (powers, colors, escapeHtml) => powers.map(f => `<button type="button" class="map-power" data-power="${f.id}" style="--power:${colors[f.id]}">${emblemOf(f.id) ? `<img src="${emblemOf(f.id)}" alt="" width="34" height="34">` : '<i></i>'}<span><b>${escapeHtml(f.name)}</b><small>${f.isGone ? '무너졌다' : `힘 ${f.power}`}</small></span></button>`).join('');
function powerCardHtml(c, escapeHtml) {
  const row = (label, text) => (text ? `<dt>${label}</dt><dd>${escapeHtml(text)}</dd>` : '');
  return `<div class="map-card">${emblemOf(c.id) ? `<img src="${emblemOf(c.id)}" alt="" width="76" height="76">` : ''}<div><strong>${escapeHtml(c.name)}</strong><p>${escapeHtml(c.about)}</p>
    <dl>${c.gone ? row('지금', `${c.gone.day}일째 ${c.gone.by}에게 무너졌다`) : `<dt>힘</dt><dd><meter min="0" max="100" value="${c.power}"></meter> ${c.power}</dd>`}
    ${c.gone ? '' : row('세력권', c.countries ? `${c.places.join(', ')}${c.countries > c.places.length ? ` 등 ${c.countries}개 나라` : ''}` : '앞서는 나라가 없다')}
    ${c.mind ? row('바라는 것', c.mind.wants) + row('못 견디는 것', c.mind.hates) + row('나에 대한 기억', c.mind.mine.join(' · ')) : ''}${row('빼앗은 도시', c.taken.join(', '))}${row('전쟁', c.wars.map(w => `${w.foe} (${w.city})`).join(', '))}${row('동맹', c.allies.join(', '))}${row('사이가 나쁜 곳', c.foes.join(', '))}
    ${c.rep ? row('나를 보는 눈', `${c.rep > 0 ? '좋다' : '나쁘다'} (${c.rep > 0 ? '+' : ''}${c.rep})`) : ''}</dl></div></div>`;
}

/** The map: the earth or the lands of the powers, a search box, and what the trip to the chosen city costs. `view` is 'world' or 'powers'. It can always be looked at; `canGo` tells whether one may set out now. */
/** The people in the news, live: the newest first, every few seconds while the map is open. Stops when the map is closed. */
function startWire(list, { stateOf, nowOf, escapeHtml }) {
  let last = '';
  let timer = null;
  const draw = () => {
    if (!list.isConnected) { clearInterval(timer); return; }
    const open = stateOf()?.story?.open;
    if (!open) return;
    const heard = heardBy(open, nowOf());
    const lines = heard.filter(x => x.k === 'people' || x.k === 'beast').slice(0, 12); // People and beasts, newest first
    const shown = lines.length ? lines : heard.slice(0, 8);
    const html = shown.length
      ? shown.map(x => `<li><time>${x.d}일 ${String(x.h ?? 0).padStart(2, '0')}:${String(x.m ?? 0).padStart(2, '0')}</time>${x.img ? `<img class="wire-img" src="${escapeHtml(x.img)}" alt="">` : ''}${followOf(open, x) ? '<em>★</em> ' : ''}${escapeHtml(x.t)}</li>`).join('')
      : '<li class="wire-empty">아직 들어온 소식이 없습니다.</li>';
    if (html !== last) { list.innerHTML = html; last = html; }
  };
  draw();
  timer = setInterval(draw, 3000);
}

export function openEarthMap(body, state, { escapeHtml, onGo, view = 'world', canGo = true, stateOf = null, nowOf = null }) {
  const { open } = state.story;
  const here = getCity(spotOf(open, open.spot).city);
  const { lead, war, powers, canLeave: isFree } = openStatus(state);
  const canLeave = isFree && canGo;
  const warOf = id => open.war?.cities[id];
  const goal = lead.spot ? getCity(spotOf(open, lead.spot).city) : null;
  const near = () => [...(goal && goal.id !== here.id ? [goal] : []), ...CITIES.filter(c => c.id !== here.id && c.id !== goal?.id).sort((a, b) => distanceKm(here, a) - distanceKm(here, b)).slice(0, 9)];
  const seen = new Set(open.seen.map(id => spotOf(open, id).city));
  const land = powerMap(state);
  const ids = [...new Set([...powers.map(f => f.id), ...land.seats.map(s => s.id)])];
  const colors = powerColors(ids);
  // The hegemony and the rumours of plots that the player has heard of. A plot not yet heard of is not shown
  const rank = hegemony(open, countsOf(land)).slice(0, 5);
  const rumors = plotsOf(open).filter(pl => pl.heard);
  const rankHtml = `<div class="map-rank"><h5>패권 순위</h5><ol>${rank.map(r => `<li>${escapeHtml(factionName(open, r.id))} <small>점수 ${r.score} · 나라 ${r.countries}곳 · 빼앗은 곳 ${r.taken}곳</small></li>`).join('') || '<li>아직 없다</li>'}</ol>${rumors.length ? `<h5>소문</h5><ul>${rumors.map(pl => `<li>${escapeHtml(factionName(open, pl.a))}이(가) ${escapeHtml(factionName(open, pl.b))}을(를) 몰래 노린다는 말이 돈다.</li>`).join('')}</ul>` : ''}</div>`;
  const list = ids.map(id => powers.find(f => f.id === id) || { id, name: powerCard(state, land, id).name, power: 50, isGone: false });
  let part = '';
  let chosen = null;

  body.innerHTML = `
    <div class="map-tabs" role="group" aria-label="지도 종류"><button type="button" class="pill-btn" data-view="world">세계 지도</button><button type="button" class="pill-btn" data-view="powers">세력도</button><button type="button" class="pill-btn" data-wire-jump>실시간 속보</button></div>
    <div class="map-with-wire">${frameHtml()}<aside class="map-wire" aria-label="실시간 속보, 주요 인물"><h4>실시간 속보 · 주요 인물</h4><ol id="mapWire"></ol></aside></div>
    <div data-only="powers">
      <p class="earth-legend">나라마다 가장 센 세력의 색입니다. 가위표는 전쟁터, 점선은 동맹, 깃발은 빼앗은 도시입니다.</p>
      <div id="earthPower" aria-live="polite"></div>
      <div class="map-powers">${powerButtons(list, colors, escapeHtml)}</div>
      ${rankHtml}
    </div>
    <p class="earth-legend"><i class="here"></i>지금 있는 곳 <i class="goal"></i>실마리가 있을 곳 <i class="seen"></i>가 본 곳</p>
    ${war ? `<p class="earth-legend">${war.races.map(r => `<span><i class="war ${r.id}"></i>${escapeHtml(r.name)} ${r.held}곳</span>`).join('')}<span><i class="siege"></i>빈 고리는 공격받는 중</span></p>` : ''}
    <div data-only="world">
    <input id="earthSearch" class="free-input" type="search" placeholder="나라나 도시 이름 (예: 이집트, 파리, 부산)" aria-label="나라나 도시 찾기" autocomplete="off" />
    <div class="earth-parts">${PARTS.map(p => `<button type="button" class="pill-btn" data-part="${p}">${p}</button>`).join('')}${war?.besieged.length ? `<button type="button" class="pill-btn" data-part="war">공격받는 도시 ${war.besieged.length}</button>` : ''}</div>
    <div id="earthTrip" aria-live="polite"></div>
    <div id="earthCities" class="earth-cities"></div></div>`;
  if (stateOf && nowOf) startWire(body.querySelector('#mapWire'), { stateOf, nowOf, escapeHtml });
  const map = worldMap(body.querySelector('.earth-map'), {
    here, goal, seen, stateOf: warOf,
    powers: { map: land, colors, wars: open.powers?.wars || [], allies: (open.powers?.pacts || []).map(x => x.split('|')) }
  }, { onCity: city => choose(city), onPower: (id, code) => showPower(id, code) });
  const listBox = body.querySelector('#earthCities');
  const tripBox = body.querySelector('#earthTrip');
  const search = body.querySelector('#earthSearch');

  const choose = city => {
    chosen = city;
    const trip = tripTo(state, city.id);
    const spotId = lead.spot && spotOf(open, lead.spot).city === city.id && lead.spot !== 'nest' ? lead.spot : null;
    const go = tripChoice(state, city.id, spotId);
    const situation = situationOf(open, city.country);
    map.route(city);
    tripBox.innerHTML = `
      <div class="earth-trip"><div><strong>${escapeHtml(getCountry(city.country).name)} ${escapeHtml(city.name)}</strong>
        <span>${tripNote(trip)} · ${trip.km.toLocaleString('ko-KR')}km</span>
        ${war && ['held', 'siege'].includes(warOf(city.id)?.state) ? `<p class="earth-alarm">${escapeHtml(war.races.find(r => r.id === warOf(city.id).by).name)} · ${warOf(city.id).state === 'held' ? '점령당한 도시입니다.' : '공격받고 있습니다. 가서 방어선에 설 수 있습니다.'}</p>` : ''}
        <p>${escapeHtml(situation.name)}. ${escapeHtml(situation.text)}</p>
        ${trip.short ? '<p class="earth-short">돈이 모자랍니다. 몰래 타고 갈 수 있지만 들키면 쫓기게 됩니다.</p>' : ''}</div>
        ${canLeave ? `<button type="button" class="btn btn-primary">${trip.short ? '몰래 타고 간다' : '떠난다'}</button>` : '<p class="earth-short">지금은 떠날 수 없습니다. 눈앞의 일이 먼저입니다.</p>'}</div>`;
    tripBox.querySelector('button')?.addEventListener('click', () => onGo(go));
    listBox.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.city === city.id));
  };
  const showList = () => {
    const query = search.value.trim();
    const cities = (query ? searchPlaces(query, 24) : part === 'war' ? war.besieged.map(getCity).sort((a, b) => distanceKm(here, a) - distanceKm(here, b)) : part ? COUNTRIES.filter(c => c.part === part).flatMap(c => c.cities) : near()).filter(c => c.id !== here.id);
    listBox.innerHTML = cities.length ? cities.map(c => `<button type="button" data-city="${c.id}"><b>${escapeHtml(c.name)}</b><span>${escapeHtml(getCountry(c.country).name)} · ${tripNote(tripTo(state, c.id))}${c.id === goal?.id ? ' · 실마리' : ''}</span></button>`).join('')
      : '<p class="earth-none">그런 곳을 찾지 못했습니다. 다른 이름으로 찾아보세요.</p>';
    listBox.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { choose(getCity(b.dataset.city)); tripBox.scrollIntoView({ block: 'nearest' }); }));
    body.querySelectorAll('[data-part]').forEach(b => b.classList.toggle('active', !query && b.dataset.part === part));
    if (chosen) listBox.querySelector(`[data-city="${chosen.id}"]`)?.classList.add('active');
  };
  search.addEventListener('input', showList);
  body.querySelectorAll('[data-part]').forEach(b => b.addEventListener('click', () => { part = part === b.dataset.part ? '' : b.dataset.part; search.value = ''; showList(); }));
  const showPower = (id, code = '') => {
    map.select(id);
    const race = code && land.held[code] && war?.races.find(r => r.id === land.held[code]);
    body.querySelector('#earthPower').innerHTML = `${code ? `<p class="map-country"><b>${escapeHtml(getCountry(code).name)}</b> ${race ? `${escapeHtml(race.name)}에게 점령당했다` : `가장 센 세력은 ${escapeHtml(list.find(f => f.id === id).name)}`}</p>` : ''}${powerCardHtml(powerCard(state, land, id), escapeHtml)}`;
    body.querySelectorAll('[data-power]').forEach(b => b.classList.toggle('active', b.dataset.power === id));
    body.querySelector('#earthPower').scrollIntoView({ block: 'nearest' });
  };
  const showView = next => {
    body.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== next; });
    body.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === next));
    map.show(next);
  };
  body.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { showView(b.dataset.view); if (b.dataset.view === 'world') map.focus(here, 90); }));
  body.querySelector('[data-wire-jump]')?.addEventListener('click', () => body.querySelector('.map-wire')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  body.querySelectorAll('[data-power]').forEach(b => b.addEventListener('click', () => showPower(b.dataset.power)));
  showList();
  if (goal && goal.id !== here.id) choose(goal);
  showView(view);
}
