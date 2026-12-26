// The open world on the screen: the line above the choices, the notebook in the sidebar, and the map of the earth.
import { CITIES, PARTS, COUNTRIES, getCity, getCountry, searchPlaces, distanceKm } from './core/earthAtlas.js?v=1.0.0';
import { MAX_HEAT, guestList, livedOf, openStatus, situationOf, spotOf, tripChoice, tripNote, tripTo } from './core/openWorld.js?v=1.7.0';

const $ = id => document.getElementById(id);
const HOURS = ['새벽', '낮', '저녁', '밤'];
const stars = heat => `${'★'.repeat(heat)}${'☆'.repeat(MAX_HEAT - heat)}`;

/** Where, when, how much money, who is after the player. */
export function renderEarthBar(box, state, { busy, escapeHtml, onMap, onNotes }) {
  const s = openStatus(state);
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="earth-where"><strong>${escapeHtml(s.city.name)} · ${escapeHtml(s.place)}</strong><span>${s.hour.day}일째 ${HOURS[s.hour.phaseIndex]} ${s.hour.hour}시 · ${s.gold}만 원${s.heat ? ` · <b class="earth-heat" title="쫓기는 정도">${stars(s.heat)}</b>` : ''}</span></div>
    <p class="earth-lead"><b>지금 좇는 것</b> ${escapeHtml(s.lead.text)}</p>
    <div class="earth-buttons">
      <button type="button" class="pill-btn" data-earth="map" ${s.canLeave && !busy ? '' : 'disabled'}>세계 지도</button>
      <button type="button" class="pill-btn" data-earth="notes">수첩${s.clues.length ? ` ${s.clues.length}/5` : ''}</button>
    </div>`;
  box.querySelector('[data-earth="map"]').addEventListener('click', onMap);
  box.querySelector('[data-earth="notes"]').addEventListener('click', onNotes);
}

/** Everything the player has found out, done and heard. */
export function notesHtml(state, escapeHtml, hasVault = false) {
  const guests = guestList(state);
  const s = openStatus(state);
  const list = (items, empty) => (items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : `<p class="earth-none">${empty}</p>`);
  const met = state.npcs.filter(n => s.mem[n.id]);
  return `
    <h4>수정이에 대해 알아낸 것 ${s.clues.length} / 5</h4>
    ${list(s.clues.map(c => `${escapeHtml(c.text)} <small>${c.day}일째 · ${escapeHtml(c.by)}</small>`), '아직 아무것도 모릅니다.')}
    <p class="earth-next"><b>다음</b> ${escapeHtml(s.lead.text)}</p>
    <h4>맡은 부탁</h4>
    ${list(s.jobs.map(j => `<b>${escapeHtml(j.title)}</b> ${escapeHtml(j.step)} <small>${escapeHtml(j.at)} · ${j.done}/${j.of}</small>`), '맡은 부탁이 없습니다.')}
    <h4>함께 가는 사람</h4>
    ${list(s.companions.map(c => `<b>${escapeHtml(c.name)}</b> ${escapeHtml(c.role)} <small>신뢰 ${c.trust}</small>`), '지금은 혼자입니다. 믿음이 쌓인 사람에게 함께 가자고 해 보세요.')}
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
    ${list(s.deeds.map(d => `${escapeHtml(d.text)} <small>${d.day}일째</small>`), '아직 아무도 당신을 모릅니다.')}
    <p class="earth-none">${s.base ? `돌아올 곳: ${escapeHtml(getCity(s.base.city).name)} ${escapeHtml(s.base.name)}. ` : '안전한 곳을 100만 원에 본거지로 삼을 수 있습니다. '}${s.band ? `세운 모임: ‘${escapeHtml(s.band.name)}’ (따르는 사람 ${s.allies}명)` : `당신을 깊이 믿는 사람이 셋이면 “모임을 만든다”고 적어 세력을 세울 수 있습니다. 지금 ${s.allies}명.`}</p>`;
}

const X = lon => lon + 180;
const Y = lat => 90 - lat;

const LABELS = [['아시아', 88, 55], ['유럽', 14, 66], ['중동', 47, 21], ['아프리카', 21, 9], ['북아메리카', -108, 56], ['남아메리카', -57, -13], ['오세아니아', 134, -23]];

/** The map: a dot for every city, a search box, and what the trip to the chosen one costs. */
export function openEarthMap(body, state, { escapeHtml, onGo }) {
  const { open } = state.story;
  const here = getCity(spotOf(open, open.spot).city);
  const { lead } = openStatus(state);
  const goal = lead.spot ? getCity(spotOf(open, lead.spot).city) : null;
  const near = () => [...(goal && goal.id !== here.id ? [goal] : []), ...CITIES.filter(c => c.id !== here.id && c.id !== goal?.id).sort((a, b) => distanceKm(here, a) - distanceKm(here, b)).slice(0, 9)];
  const seen = new Set(open.seen.map(id => spotOf(open, id).city));
  let part = '';
  let chosen = null;

  body.innerHTML = `
    <svg class="earth-map" viewBox="0 14 360 146" role="img" aria-label="세계 지도. 점을 누르면 그 도시를 고릅니다.">
      ${CITIES.map(c => `<circle cx="${X(c.lon)}" cy="${Y(c.lat)}" r="${seen.has(c.id) ? 1.5 : 1}" class="${seen.has(c.id) ? 'seen' : ''}"/>`).join('')}
      ${LABELS.map(([name, lon, lat]) => `<text x="${X(lon)}" y="${Y(lat)}">${name}</text>`).join('')}
      <path id="earthRoute" class="route" d=""/>
      ${goal && goal.id !== here.id ? `<circle cx="${X(goal.lon)}" cy="${Y(goal.lat)}" r="2.6" class="goal"/>` : ''}
      <circle cx="${X(here.lon)}" cy="${Y(here.lat)}" r="2.6" class="here"/>
    </svg>
    <p class="earth-legend"><i class="here"></i>지금 있는 곳 <i class="goal"></i>실마리가 있을 곳 <i class="seen"></i>가 본 곳</p>
    <input id="earthSearch" class="free-input" type="search" placeholder="나라나 도시 이름 (예: 이집트, 파리, 부산)" aria-label="나라나 도시 찾기" autocomplete="off" />
    <div class="earth-parts">${PARTS.map(p => `<button type="button" class="pill-btn" data-part="${p}">${p}</button>`).join('')}</div>
    <div id="earthTrip" aria-live="polite"></div>
    <div id="earthCities" class="earth-cities"></div>`;
  const listBox = body.querySelector('#earthCities');
  const tripBox = body.querySelector('#earthTrip');
  const search = body.querySelector('#earthSearch');

  const choose = city => {
    chosen = city;
    const trip = tripTo(state, city.id);
    const spotId = lead.spot && spotOf(open, lead.spot).city === city.id && lead.spot !== 'nest' ? lead.spot : null;
    const go = tripChoice(state, city.id, spotId);
    const situation = situationOf(open, city.country);
    body.querySelector('#earthRoute').setAttribute('d', `M${X(here.lon)} ${Y(here.lat)}L${X(city.lon)} ${Y(city.lat)}`);
    tripBox.innerHTML = `
      <div class="earth-trip"><div><strong>${escapeHtml(getCountry(city.country).name)} ${escapeHtml(city.name)}</strong>
        <span>${tripNote(trip)} · ${trip.km.toLocaleString('ko-KR')}km</span>
        <p>${escapeHtml(situation.name)}. ${escapeHtml(situation.text)}</p>
        ${trip.short ? '<p class="earth-short">돈이 모자랍니다. 몰래 타고 갈 수 있지만 들키면 쫓기게 됩니다.</p>' : ''}</div>
        <button type="button" class="btn btn-primary">${trip.short ? '몰래 타고 간다' : '떠난다'}</button></div>`;
    tripBox.querySelector('button').addEventListener('click', () => onGo(go));
    listBox.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.city === city.id));
  };
  const showList = () => {
    const query = search.value.trim();
    const cities = (query ? searchPlaces(query, 24) : part ? COUNTRIES.filter(c => c.part === part).flatMap(c => c.cities) : near()).filter(c => c.id !== here.id);
    listBox.innerHTML = cities.length ? cities.map(c => `<button type="button" data-city="${c.id}"><b>${escapeHtml(c.name)}</b><span>${escapeHtml(getCountry(c.country).name)} · ${tripNote(tripTo(state, c.id))}${c.id === goal?.id ? ' · 실마리' : ''}</span></button>`).join('')
      : '<p class="earth-none">그런 곳을 찾지 못했습니다. 다른 이름으로 찾아보세요.</p>';
    listBox.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { choose(getCity(b.dataset.city)); tripBox.scrollIntoView({ block: 'nearest' }); }));
    body.querySelectorAll('[data-part]').forEach(b => b.classList.toggle('active', !query && b.dataset.part === part));
    if (chosen) listBox.querySelector(`[data-city="${chosen.id}"]`)?.classList.add('active');
  };
  search.addEventListener('input', showList);
  body.querySelectorAll('[data-part]').forEach(b => b.addEventListener('click', () => { part = part === b.dataset.part ? '' : b.dataset.part; search.value = ''; showList(); }));
  const map = body.querySelector('.earth-map');
  map.addEventListener('click', event => {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
    const far = c => (X(c.lon) - at.x) ** 2 + (Y(c.lat) - at.y) ** 2;
    choose(CITIES.filter(c => c.id !== here.id).reduce((a, b) => (far(b) < far(a) ? b : a)));
  });
  showList();
  if (goal && goal.id !== here.id) choose(goal);
}
