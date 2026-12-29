// The engine pages of the maps: how a place gets onto the map and what a journey costs, and how a country gets its strongest power.
import { CITIES, COUNTRIES, TRAVEL, getCity, getCountry, journey, searchPlaces } from './core/earthAtlas.js?v=1.1.0';
import { CLOSEST, MAP, project } from './core/mapView.js?v=1.0.0';
import { runTrial } from './core/livingTrial.js?v=1.108.0';
import { POWER_RULES } from './core/livingFactions.js?v=1.14.0';
import { MAP_RULES, contestOf, powerCard, powerMap } from './core/powerMap.js?v=1.100.0';
import { RACES } from './core/earthWar.js?v=1.9.0';
import { emblemOf, frameHtml, powerColors, worldMap } from './worldMap.js?v=1.25.14';
import { esc, flowHtml, percent, tableHtml } from './heartCalcPanel.js?v=1.110.0';

const START = getCity('KR3'); // Where the game begins
const round = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export function openMapEngine(root, titleBox, kind) {
  titleBox.textContent = kind === 'world' ? '세계 지도 엔진' : '세력도 엔진';
  (kind === 'world' ? worldPage : powersPage)(root);
}

// ----- The earth -----

function worldPage(root) {
  root.innerHTML = `<p class="field-help">나라 ${COUNTRIES.length}곳, 도시 ${CITIES.length}곳이 실제 위치에 놓입니다. 바탕 그림은 한 번 그려 저장한 것이라 볼 때마다 비용이 들지 않습니다.</p>
    ${flowHtml(['도시가 지도에 놓이는 길', [['위도와 경도', '도시의 실제 위치'], ['지도 자리', '한국의 모양이 바르게 보이도록 맞춘다'], ['창', '확대한 만큼만 잘라 본다'], ['점', '가까이 갈수록 많이, 크게'], ['이름', '겹치면 중요한 것만 남긴다']]])}
    ${flowHtml(['길이 여행이 되는 길', [['두 도시', '지금 있는 곳과 갈 곳'], ['거리', '둥근 지구 위의 가장 짧은 길'], ['교통편', `같은 나라 ${TRAVEL.roadKm}km 안은 버스와 기차`], ['시간과 돈', '거리에 따라 늘어난다'], ['여행', '돈이 모자라면 몰래 탄다']]])}
    <h4>거리와 여행 계산기</h4><p class="field-help">두 도시를 적거나, 지도에서 갈 곳을 누르세요.</p>
    <form class="hc-form"><fieldset data-shared><legend>어디에서 어디로</legend>
      <label><span>떠나는 곳</span><input name="from" value="${START.name}" autocomplete="off"></label><label><span>가는 곳</span><input name="to" value="파리" autocomplete="off"></label></fieldset></form>
    ${frameHtml()}<div class="lv-result" aria-live="polite"></div>
    <h4>규칙의 숫자</h4>
    ${tableHtml('여행', ['교통편', '시간', '돈'], [
      [`버스와 기차 (같은 나라, ${TRAVEL.roadKm}km 안. ${TRAVEL.busKm}km 안은 버스)`, `${TRAVEL.roadKmPerHour}km마다 1시간`, `${TRAVEL.roadKmPerMoney}km마다 1만 원`],
      ['비행기', `${TRAVEL.airHours}시간 + ${TRAVEL.airKmPerHour}km마다 1시간`, `${TRAVEL.airMoney}만 원 + ${TRAVEL.airKmPerMoney}km마다 1만 원`]])}
    ${tableHtml('이름이 남는 순서', ['순서', '도시'], ['지금 있는 곳', '실마리가 있을 곳', '고른 도시', '공격받는 도시', '가 본 도시', '나라마다 첫 도시', '그 밖의 도시'].map((name, i) => [`${i + 1}`, name]))}
    ${tableHtml('지도', ['규칙', '값'], [['가장 가까이', `${round(MAP.w / CLOSEST)}배 확대`], ['바탕 그림', '세계 1장, 동아시아 1장'], ['대륙별 도시', [...new Set(COUNTRIES.map(c => c.part))].map(p => `${p} ${COUNTRIES.filter(c => c.part === p).flatMap(c => c.cities).length}`).join(', ')]])}`;
  const form = root.querySelector('form');
  const box = root.querySelector('.lv-result');
  const info = { here: START, goal: null, seen: new Set(), stateOf: () => undefined, powers: null };
  const map = worldMap(root.querySelector('canvas'), info, { onCity: city => { form.elements.to.value = city.name; show(leaving(), city); } });
  const find = name => searchPlaces(name, 1)[0] || null;
  const leaving = () => find(form.elements.from.value) || START;
  function show(from, to) {
    if (!from || !to || from.id === to.id) { box.innerHTML = '<p class="hc-note">서로 다른 두 도시의 이름을 적어 주세요.</p>'; return; }
    const trip = journey(from, to);
    const at = project(to);
    map.from(from);
    map.focus(from, 90);
    map.route(to);
    box.innerHTML = `<div class="hc-results"><section><h5>${esc(from.name)}에서 ${esc(to.name)}까지</h5><p class="hc-big">${trip.km.toLocaleString('ko-KR')}km</p><dl><dt>교통편</dt><dd>${trip.by}</dd><dt>시간</dt><dd>${trip.hours}시간</dd><dt>돈</dt><dd>${trip.cost}만 원</dd></dl></section>
      <section><h5>${esc(getCountry(to.country).name)} ${esc(to.name)}</h5><dl><dt>위도</dt><dd>${to.lat}</dd><dt>경도</dt><dd>${to.lon}</dd><dt>지도 자리</dt><dd>왼쪽에서 ${percent(at.x / MAP.w)}, 위에서 ${percent(at.y / MAP.h)}</dd></dl></section></div>`;
  }
  const read = () => show(find(form.elements.from.value), find(form.elements.to.value));
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', read);
  read();
  setTimeout(read, 80); // Again when the window is open: only then is it known how much of the way fits
}

// ----- The powers -----

function powersPage(root) {
  root.innerHTML = `<p class="field-help">나라마다 가장 센 세력을 날마다 새로 정합니다. 게임의 숫자를 바꾸지 않고 읽기만 합니다. 수정이를 데려간 세력도 똑같이 다루어, 지도를 보고 알아챌 수 없습니다.</p>
    ${flowHtml(['세력의 힘이 땅이 되는 길', [['본거지', `세력마다 ${MAP_RULES.SEATS}곳. 서로 멀리 떨어진다`], ['힘', '세력 전쟁 엔진에서 날마다 바뀐다'], ['거리', '멀수록 힘이 덜 미친다'], ['견주기', '힘 ÷ (거리 + 여유)가 가장 큰 세력'], ['주인', '나라의 색이 바뀐다']]])}
    ${flowHtml(['전쟁이 경계를 옮기는 길', [['승패', '이기면 힘이 늘고 지면 준다'], ['빼앗은 도시', '깃발이 서고 그 나라에서 유리해진다'], ['멸망', `힘 ${POWER_RULES.WEAK} 이하면 무너진다`], ['상속', '본거지를 이긴 쪽이 차지한다'], ['침략군', '도시의 절반 넘게 뺏기면 점령된 나라']]])}
    <h4>날짜를 밀어 보기</h4><p class="field-help">플레이어 없는 세계를 게임과 똑같은 규칙으로 돌립니다. 나라를 누르면 왜 그 세력이 주인인지 보여 줍니다.</p>
    <form class="hc-form"><fieldset data-shared><legend>조건</legend>
      <label><span>세계 번호</span><input type="number" name="number" value="1" min="1" max="9999" inputmode="numeric"></label>
      <label class="map-day"><span>지난 날 <b data-day></b></span><input type="range" name="days" value="10" min="1" max="60"></label>
      <button type="button" class="btn btn-secondary" data-another>다른 세계 보기</button></fieldset></form>
    ${frameHtml()}<div class="lv-result" aria-live="polite"></div>
    <h4>규칙의 숫자</h4>
    ${tableHtml('세력도', ['규칙', '값'], [['본거지', `세력마다 ${MAP_RULES.SEATS}곳`], ['거리의 여유', `${MAP_RULES.REACH}km. 이웃 나라는 제집처럼 가깝게 친다`], ['도시를 모두 빼앗았을 때', `가장 센 세력이 가진 값의 ${percent(MAP_RULES.TAKEN)}를 더한다. 일부만 뺏으면 그만큼만`], ['점령된 나라', '침략군이 도시의 절반 넘게 차지한 나라'], ['무너진 세력', '땅이 없다. 본거지는 이긴 쪽으로 넘어간다']])}`;
  const form = root.querySelector('form');
  const box = root.querySelector('.lv-result');
  let [trial, land, code] = [null, null, 'KR'];
  const info = { here: START, goal: null, seen: new Set(), stateOf: id => trial.state.story.open.war?.cities[id], powers: null };
  let map = null;

  function run() {
    const number = Math.min(9999, Math.max(1, Math.round(Number(form.elements.number.value) || 1)));
    const days = Number(form.elements.days.value);
    form.querySelector('[data-day]').textContent = `${days}일`;
    trial = runTrial({ number, days });
    land = powerMap(trial.state);
    const { powers } = trial.state.story.open;
    const ids = Object.keys(powers.f);
    info.powers = { map: land, colors: powerColors(ids), wars: powers.wars, allies: powers.pacts.map(x => x.split('|')) };
    if (!map) { map = worldMap(root.querySelector('canvas'), info, { onPower: (id, at) => { code = at; show(); } }); map.show('powers'); }
    map.select('');
    show();
  }
  function show() {
    const cards = Object.keys(info.powers.colors).map(id => powerCard(trial.state, land, id)).sort((a, b) => b.countries - a.countries);
    const nameOf = id => cards.find(c => c.id === id).name;
    const rows = contestOf(trial.state, land, code).slice(0, 4);
    const top = rows[0].score;
    const race = land.held[code] && RACES[land.held[code]].name;
    const mark = id => (emblemOf(id) ? `<img class="map-mark" src="${emblemOf(id)}" alt="" width="24" height="24"> ` : '');
    const held = Object.keys(land.held).length;
    box.innerHTML = `${tableHtml(`${esc(getCountry(code).name)}의 주인은 왜 ${race ? `${esc(race)}일까? (침략군이 점령했다. 아래는 물러난 뒤의 주인)` : `${esc(nameOf(rows[0].id))}일까?`}`, ['세력', '견준 값', '힘', '가장 가까운 본거지', '빼앗은 도시'], rows.map(r => [`${mark(r.id)}${esc(nameOf(r.id))}`, `<meter min="0" max="100" value="${r.score / top * 100}"></meter> ${Math.round(r.score / top * 100)}`, cards.find(c => c.id === r.id).power, `${esc(r.from.name)} ${r.km.toLocaleString('ko-KR')}km`, r.taken || '-']))}
      ${tableHtml(`${trial.days.at(-1).day}일째의 땅${held ? ` (침략군이 점령한 나라 ${held}곳)` : ''}`, ['세력', '나라', '힘', '전쟁', '동맹'], cards.map(c => [`${mark(c.id)}${esc(c.name)}`, c.gone ? '무너졌다' : c.countries, c.power, c.wars.map(w => `${esc(w.foe)} (${esc(w.city)})`).join(', ') || '-', c.allies.map(esc).join(', ') || '-']))}`;
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', run);
  form.elements.number.addEventListener('change', event => { event.target.value = Math.min(9999, Math.max(1, Math.round(Number(event.target.value) || 1))); });
  form.querySelector('[data-another]').addEventListener('click', () => { form.elements.number.value = 1 + Number(form.elements.number.value) % 9999; run(); });
  run();
}
