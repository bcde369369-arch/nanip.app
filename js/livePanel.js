// The world watched as it goes: the map with the cities that are fought over, the fight for one of them, and what comes in, line by line.
// Only draws, and asks again every few seconds. What happens is decided in core/earthWar.js, core/warFigures.js and told by core/frontLine.js.
import { cityOf, frontNow, liveFeed, openStatus, tripChoice, tripTo } from './core/openWorld.js?v=1.122.1';
import { RACES } from './core/earthWar.js?v=1.9.0';
import { beastStatus, knownIn } from './core/livingBeasts.js?v=1.3.0';
import { rumorAt, rumorText, rumorsOf } from './core/sectRumors.js?v=1.2.0';
import { followOf, isFollowed } from './core/follow.js?v=1.5.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { RATE } from './core/realClock.js?v=1.1.0';
import { WIRE_KINDS } from './core/newsWire.js?v=1.12.0';
import { RACE_COLORS, frameHtml, worldMap } from './worldMap.js?v=1.25.14';

const EVERY = 3000; // Milliseconds between two looks
const BACK = 2; // Hours of the game that stand there when the window opens
const MOST = 60;
const two = n => String(n).padStart(2, '0');
const leftWords = hours => { const real = hours / RATE; return real < 0.1 ? '곧 결판' : real < 1 ? `현실로 약 ${Math.ceil(real * 6) * 10}분 뒤 결판` : `현실로 약 ${Math.round(real)}시간 뒤 결판`; };

/** The star beside a name. The window that holds it listens for the click. */
export const starHtml = (open, x, escapeHtml) => { const isOn = isFollowed(open, x); return `<button type="button" class="star${isOn ? ' is-on' : ''}" data-star="${escapeHtml(JSON.stringify(x))}" aria-pressed="${isOn}" aria-label="${escapeHtml(x.name)} 따라가기" title="따라가기">${isOn ? '★' : '☆'}</button>`; };
/** `stateOf()` and `nowOf()` give the game and its hour as they are at that moment. */
export function openLive(box, { stateOf, nowOf, escapeHtml, canGo, onGo, city = null }) {
  const open = () => stateOf().story.open;
  if (!open().war) { box.innerHTML = '<p class="earth-none">하늘의 금이 넓어지면 여기에서 세계를 지켜볼 수 있습니다. 게임 속 이틀째부터입니다.</p>'; return; }
  box.innerHTML = `<div class="live-grid"><div class="live-main">${frameHtml()}
    <p class="earth-legend">${Object.entries(RACES).map(([id, r]) => `<span><i class="war ${id}"></i>${escapeHtml(r.name)} <b data-race="${id}"></b></span>`).join('')}<span>퍼지는 고리는 싸우는 중, 흰 고리는 봉기, ?는 이상한 소문, 붉은 두 눈은 도시의 주인</span></p>
    <div class="live-rumors"></div>
    <div class="live-front" aria-live="off"></div></div>
    <div class="live-side"><h4 class="live-head"><span class="live-dot"></span>지금 들어오는 소식</h4><div class="live-feed" role="log" aria-live="off"></div></div></div>`;
  const feed = box.querySelector('.live-feed');
  const card = box.querySelector('.live-front');
  const map = worldMap(box.querySelector('.earth-map'), { live: true, here: getCity(cityOf(open()).id), goal: null, seen: new Set(), stateOf: id => open().war?.cities[id], powers: null, rumors: () => new Set(rumorsOf(open()).map(r => r.city)), lords: () => new Set(beastStatus(open()).lords.map(b => b.c)) }, { onCity: city => { chosen = city.id; isPicked = true; showCard(); } });
  let chosen = null;
  let isPicked = false;
  let last = nowOf() - BACK;
  let was = {};
  let talked = '';

  const fights = now => Object.keys(open().war.cities).map(id => ({ id, front: frontNow(stateOf(), id, now) })).filter(x => x.front);
  /** Unless somebody picked a city, the one whose fate is settled next. */
  function showCard() {
    const now = nowOf();
    const list = fights(now).sort((a, b) => a.front.left - b.front.left);
    if (!isPicked && !list.some(x => x.id === chosen)) chosen = list[0]?.id || null;
    if (!chosen) { card.innerHTML = '<p class="earth-none">지금은 싸우는 도시가 없습니다.</p>'; return; }
    const city = getCity(chosen);
    const front = list.find(x => x.id === chosen)?.front;
    const at = open().war.cities[chosen];
    const isHere = cityOf(open()).id === chosen;
    const goes = !isHere && canGo() && openStatus(stateOf()).canLeave;
    const rumor = rumorAt(open(), chosen);
    const beasts = knownIn(open(), chosen).slice(0, 2);
    const trip = goes && tripTo(stateOf(), chosen);
    const star = x => starHtml(open(), x, escapeHtml);
    const said = liveFeed(stateOf(), now - 6, now, chosen).slice(-3).reverse();
    const next = list[(list.findIndex(x => x.id === chosen) + 1) % list.length]?.id;
    card.style.setProperty('--race', RACE_COLORS[at?.by] || '#a9c4e8');
    card.innerHTML = `<header><b>${escapeHtml(city.name)}</b>${star({ kind: 'city', name: city.name, c: chosen, role: '도시' })}<span>${front ? `${front.isRising ? '봉기 · ' : ''}${leftWords(front.left)}` : at?.state === 'held' ? `${escapeHtml(RACES[at.by].name)}의 도시` : at ? '지켜 낸 도시' : (beasts[0]?.lord ? '괴수가 다스리는 도시' : '아직 조용한 도시')}</span></header>
      ${front ? `<div class="front-bar" role="img" aria-label="지키는 쪽 ${front.gauge}, 침략자 ${100 - front.gauge}"><i style="width:${front.gauge}%"></i></div>
      <div class="front-sides"><p><small>${escapeHtml(front.cap.role)}</small><b>${escapeHtml(front.cap.name)}${star({ kind: 'name', name: front.cap.name, role: `${city.name} ${front.cap.role}`, c: chosen })}</b>${front.cap.wins ? `<small>${front.cap.wins}번 지켜 냄</small>` : ''}</p><p><small>${escapeHtml(front.raceName)}</small><b>${star({ kind: 'name', name: front.champ.name, role: `${front.raceName}의 선봉장` })}${escapeHtml(front.champ.name)}</b>${front.champ.took ? `<small>무너뜨린 도시 ${front.champ.took}곳</small>` : ''}</p></div>
      ${front.avenger ? `<p class="front-avenger">${escapeHtml(front.avenger.name)}${star({ kind: 'name', name: front.avenger.name, role: front.avenger.tie, w: front.champ.name })} · ${escapeHtml(front.avenger.tie)}. 선봉장을 쫓아 이 도시에 와 있다.</p>` : ''}` : ''}
      ${rumor && !said.some(x => x.k === 'rumor') ? `<p class="front-rumor">${escapeHtml(rumorText(rumor))}</p>` : ''}
      ${beasts.map(b => `<p class="front-beast"><b>${escapeHtml(b.name)}</b>${b.isNamed ? star({ kind: 'name', name: b.name, role: '괴수' }) : ''} · ${b.lord ? '이 도시의 주인' : b.won ? '당신을 기억하는 놈' : '이 도시에 있다'} ${'★'.repeat(b.level)}</p>`).join('')}
      ${said.map(x => `<p class="front-said"><time>${two(x.h)}:${two(x.m)}</time> ${escapeHtml(x.t)}</p>`).join('')}
      <footer>${isHere ? '<span>당신이 있는 도시입니다.</span>' : goes ? `<button type="button" class="btn btn-primary" data-go>${trip.short ? '몰래 타고 그곳으로 간다' : '그곳으로 간다'}</button><span>${trip.km.toLocaleString('ko-KR')}km${trip.short ? ' · 돈이 모자랍니다' : ''}</span>` : '<span>지금은 떠날 수 없습니다. 눈앞의 일이 먼저입니다.</span>'}${next && next !== chosen ? '<button type="button" class="pill-btn" data-next>다음 싸움</button>' : ''}</footer>`;
    card.querySelector('[data-go]')?.addEventListener('click', () => onGo(tripChoice(stateOf(), chosen)));
    card.querySelector('[data-next]')?.addEventListener('click', () => { chosen = next; isPicked = true; showCard(); map.flare(chosen, '#dfc08a'); });
  }
  const lineHtml = x => `<p class="wire-line${x.b ? ' is-big' : ''} is-${x.k}${followOf(open(), x) ? ' is-star' : ''}"${x.c ? ` data-city="${x.c}"` : ''}><time>${two(x.h)}:${two(x.m)}</time><span>${x.city ? `<b>${escapeHtml(x.city)}</b> ` : `<b class="wire-kind">${WIRE_KINDS[x.k] || '세계'}</b> `}${escapeHtml(x.t)}</span></p>`;
  /** What has come in since the last look goes on top. */
  function look() {
    const now = nowOf();
    if (now < last - 1) last = now - BACK;
    const fresh = liveFeed(stateOf(), last, now);
    last = Math.max(last, now);
    for (const x of fresh) {
      feed.insertAdjacentHTML('afterbegin', lineHtml(x));
      if (feed.childElementCount > MOST) feed.lastElementChild.remove();
    }
    // What is large takes the map with it, unless somebody is looking at a city of their own choice
    const loud = fresh.findLast(x => x.a && x.c);
    if (loud && was.isOpen) { if (!isPicked) { chosen = loud.c; map.focus(getCity(loud.c), 150); showCard(); } map.flare(loud.c, '#f43f5e'); }
    was.isOpen = true;
    const { cities } = open().war;
    for (const [id, c] of Object.entries(cities)) {
      const key = `${c.state}-${c.by}-${c.rise ? 1 : 0}`;
      if (was[id] !== undefined && was[id] !== key) map.flare(id, c.state === 'saved' ? '#fff' : RACE_COLORS[c.by]);
      was[id] = key;
    }
    const talk = rumorsOf(open());
    const { lords } = beastStatus(open());
    const key = [...talk.map(r => r.city), ...lords.map(b => b.id)].join();
    if (key !== talked) {
      talked = key;
      box.querySelector('.live-rumors').innerHTML = talk.map(r => `<button type="button" data-rumor="${r.city}"><b>이상한 소문</b> ${escapeHtml(rumorText(r))}</button>`).join('')
        + lords.map(b => `<button type="button" class="is-lord" data-rumor="${b.c}"><b>${escapeHtml(b.city)}의 주인</b> ${escapeHtml(b.name)} · ${b.lord}일째부터</button>`).join('');
    }
    for (const b of box.querySelectorAll('[data-race]')) b.textContent = Object.values(cities).filter(c => c.state === 'held' && c.by === b.dataset.race).length;
    return fresh.length;
  }
  look();
  for (const p of [...feed.children]) p.classList.add('was-there');
  showCard();
  map.focus(getCity(cityOf(open()).id), 360);
  feed.addEventListener('click', event => { const id = event.target.closest('[data-city]')?.dataset.city; if (id) { chosen = id; isPicked = true; showCard(); map.flare(id, '#dfc08a'); card.scrollIntoView({ block: 'nearest' }); } });
  box.querySelector('.live-rumors').addEventListener('click', event => { const id = event.target.closest('[data-rumor]')?.dataset.rumor; if (id) { chosen = id; isPicked = true; showCard(); map.flare(id, '#d9e2a0'); card.scrollIntoView({ block: 'nearest' }); } });
  let turn = 0;
  if (city) { chosen = city; isPicked = true; showCard(); map.focus(getCity(city), 150); map.flare(city, '#f43f5e'); }
  const timer = setInterval(() => {
    if (!box.isConnected || box.closest('.hidden')) { clearInterval(timer); return; }
    if (document.hidden) return;
    turn += 1;
    if (look() || turn % 4 === 0) if (!card.contains(document.activeElement)) showCard();
  }, EVERY);
  return { redraw: showCard };
}
