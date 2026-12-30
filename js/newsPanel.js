// The news window: a line that changes over the story, and behind it what came in, what is going on now, and who rises and falls.
// Only draws. What happens is decided in core/earthWar.js, core/livingFactions.js, core/chaebol.js and kept by core/newsWire.js.
import { openLive, starHtml } from './livePanel.js?v=1.69.0';
import { FOLLOW, followOf, followsOf, whereabouts } from './core/follow.js?v=1.5.0';
import { beastStatus } from './core/livingBeasts.js?v=1.3.0';
import { clanStatus } from './core/fiveClans.js?v=1.6.0';
import { councilStatus } from './core/dragonCouncil.js?v=1.5.0';
import { toldBy, isVisitable } from './core/tales.js?v=1.4.0';
import { TALE_KINDS, isNew, nextWords, openReading, readOf } from './readingRoom.js?v=1.47.0';
import { headStatus } from './core/powerHeads.js?v=1.1.0';
import { alertsOn, pictureOf, setAlerts } from './newsAlert.js?v=1.10.0';
import { figureStatus } from './core/warFigures.js?v=1.3.0';
import { cityOf, factionName, liveFeed, openStatus, tripChoice } from './core/openWorld.js?v=1.131.0';
import { RACES, RACE_IDS, endOf, warStatus } from './core/earthWar.js?v=1.9.0';
import { powerStatus } from './core/livingFactions.js?v=1.15.0';
import { FIRMS, chaebolStatus, houseOf } from './core/chaebol.js?v=1.9.0';
import { withParticle } from './core/particles.js?v=1.0.0';
import { powerColors } from './worldMap.js?v=1.26.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { RATE, dawnOf } from './core/realClock.js?v=1.1.0';
import { WIRE_KINDS, changeOf, heardBy, lineOf, missedSince, starredSince, timeOf } from './core/newsWire.js?v=1.13.0';

export const RISE_COLORS = { legion: '#e76624', horn: '#0aac23', winter: '#338ced', swarm: '#9887ef' }; // The hues of the map, stepped so that lines can be told apart
const TABS = [['tale', '이야기'], ['live', '관전'], ['star', '따라가기'], ['wire', '속보'], ['now', '지금'], ['tides', '흥망성쇠'], ['dead', '인물']];
const two = n => String(n).padStart(2, '0');
const clock = x => `${two(x.h ?? 0)}:${two(x.m ?? 0)}`;
/** In hours of the real world: that is what the player plans by. */
const leftWords = hours => (hours < 1 ? '곧 결판' : hours / RATE < 1 ? `현실로 약 ${Math.ceil(hours / RATE * 6) * 10}분 뒤 결판` : `현실로 약 ${Math.round(hours / RATE)}시간 뒤 결판`);
const realWords = hours => (hours / RATE < 24 ? `${Math.floor(hours / RATE)}시간` : `${Math.floor(hours / RATE / 24)}일`);

let turning = null;
/** The line over the story. `now`: hours of the game with the minutes as a part. */
export function renderTicker(box, state, { nowOf, escapeHtml, onOpen }) {
  clearInterval(turning);
  const open = state?.story?.open;
  box.classList.toggle('hidden', !open);
  if (!open) return;
  if (open.piece !== null) { // Under the ground nobody hears of the world, but the window is there and says so
    box.innerHTML = '<div class="news-ticker is-silent"><b>속보</b><span>신호가 없다. 땅 위로 나가면 세상의 소식이 들어온다.</span></div>';
    return;
  }
  box.innerHTML = '<button type="button" class="news-ticker"><b>속보</b><span></span><i aria-hidden="true">›</i></button>';
  const line = box.querySelector('span');
  let i = -1; // The story that goes on comes first
  let said = '';
  const show = () => {
    // The newest from the fronts, and every third time one of the last larger things
    const now = nowOf();
    const tale = i % 4 === -1 || i % 4 === 3 ? toldBy(open, now).find(t => isNew(open, t)) : null;
    if (tale) {
      line.innerHTML = `<em>${escapeHtml(tale.city)}, ${escapeHtml(tale.title)}</em> ${escapeHtml(tale.scenes[Math.min(readOf(open, tale), tale.scenes.length - 1)].lines[0])}`;
      line.classList.remove('is-new');
      void line.offsetWidth;
      line.classList.add('is-new');
      i += 1;
      return;
    }
    const live = liveFeed(state, now - 2, now).reverse();
    const starred = live.filter(x => followOf(open, x));
    const list = i % 3 === 1 && starred.length ? starred : i % 3 === 2 || !live.length ? heardBy(open, now).slice(0, 5) : live.slice(0, 3);
    const x = list.find(l => l.t !== said) || list[0];
    said = x?.t;
    line.innerHTML = x ? `<time>${clock(x)}</time> ${followOf(open, x) ? '<em>★</em> ' : ''}${x.city ? `<em>${escapeHtml(x.city)}</em> ` : ''}${escapeHtml(x.t)}` : '아직 들어온 소식이 없습니다.';
    line.classList.remove('is-new');
    void line.offsetWidth;
    line.classList.add('is-new');
    i += 1;
  };
  show();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) turning = setInterval(() => { if (!document.hidden) show(); }, 7000);
  box.querySelector('button').addEventListener('click', onOpen);
}

/** What somebody who was away should know, for the story and the window: { lines, text }, or null. */
export function digestOf(state, since, now) {
  const { open } = state.story;
  const lines = missedSince(open, since, now);
  const stars = starredSince(open, since);
  if (!lines.length && !stars.length) return null;
  const held = open.tides?.length ? open.tides.map(x => [x.d, Object.values(x.w).reduce((a, b) => a + b, 0)]) : [];
  const was = held.findLast(([d]) => dawnOf(d) <= since)?.[1];
  const is = open.war ? warStatus(open.war).held.length : 0;
  const war = was === undefined || was === is ? '' : `빼앗긴 도시는 ${was}곳에서 ${is}곳이 되었다.`;
  const hours = Math.floor(now - since);
  const long = hours < 24 ? `${hours}시간` : `${Math.floor(hours / 24)}일`;
  return { long, real: realWords(hours), lines, stars, war, text: `── 당신이 없던 ${long} ──\n\n${war ? `${war}\n\n` : ''}${stars.length ? `지켜보던 이름들의 소식이 먼저 와 있다.\n\n${stars.map(x => x.t).join('\n\n')}\n\n` : ''}${lines.filter(x => !stars.some(s => s.t === x.t)).map(x => x.t).join('\n\n')}` };
}

/** The small moves of the war and of money are put away, one line for a day, so that what people live through can be read. */
const isSmall = (open, x) => ['war', 'money'].includes(x.k) && !x.b && !followOf(open, x);
const wireHtml = (open, all, today, escapeHtml) => {
  let day = null;
  const small = d => ['war', 'money'].map(k => { const list = all.filter(x => x.d === d && x.k === k && isSmall(open, x)); return list.length ? `<details class="wire-small"><summary>${{ war: '전쟁', money: '재벌' }[k]}의 자잘한 소식 ${list.length}줄</summary>${list.map(x => `<p class="wire-line"><time>${clock(x)}</time><span>${escapeHtml(x.t)}</span></p>`).join('')}</details>` : ''; }).join('');
  const list = all.filter(x => !isSmall(open, x));
  const days = [...new Set(all.map(x => x.d))];
  return days.map(d => { const own = list.filter(x => x.d === d); return `${own.length ? '' : `<h4>${d === today ? '오늘' : d === today - 1 ? '어제' : `${d}일째`}</h4>`}${own.map(x => {
    const head = x.d !== day ? `<h4>${x.d === today ? '오늘' : x.d === today - 1 ? '어제' : `${x.d}일째`}</h4>` : '';
    day = x.d;
    return `${head}<p class="wire-line${x.b ? ' is-big' : ''}${followOf(open, x) ? ' is-star' : ''}"><time>${clock(x)}</time><span class="wire-kind">${WIRE_KINDS[x.k] || '세계'}</span><span>${escapeHtml(x.t)}</span></p>`;
  }).join('')}${small(d)}`; }).join('');
};

/** The stories: what goes on, what somebody left behind, and what is over. */
function talesHtml(open, now, escapeHtml, canVisit) {
  const list = toldBy(open, now);
  if (!list.length) return '<p class="earth-none">아직 들려줄 이야기가 없습니다. 하늘의 금이 넓어지면 시작됩니다.</p>';
  const fresh = list.filter(t => isNew(open, t)).reduce((n, t) => n + t.scenes.length - readOf(open, t), 0);
  const card = t => {
    const last = t.scenes.at(-1);
    const left = t.scenes.length - readOf(open, t);
    const goes = t.kind === 'record' && isVisitable(open, t.tale);
    return `<article class="tale-card is-${t.kind}${t.isOver ? ' is-over' : ''}"><button type="button" data-tale="${t.tale.i}"><img src="/assets/tale/${t.kind}.webp?v=1" alt="" width="1280" height="720" loading="lazy">
      <span class="tale-text"><small>${escapeHtml(t.form || TALE_KINDS[t.kind])} · ${escapeHtml(t.city)}</small><b>${escapeHtml(t.title)}</b><span>${escapeHtml(last.lines[0])}</span>
      <em>${left > 0 ? `<i>새 ${t.kind === 'record' ? '조각' : '장면'} ${left}</i> ` : ''}${t.tale.seen ? '다녀온 곳' : goes ? '기록이 가리키는 곳이 열렸습니다' : escapeHtml(nextWords(t, now))}</em></span></button>
      ${goes && canVisit(t.c) ? `<button type="button" class="btn btn-primary tale-go" data-tale-go="${t.c}">그곳으로 간다</button>` : ''}</article>`;
  };
  const going = list.filter(t => !t.isOver || isVisitable(open, t.tale));
  const over = list.filter(t => !going.includes(t));
  return `<div class="tale-top"><p>${fresh ? `읽지 않은 장면이 ${fresh}개 있습니다.` : '모두 읽었습니다. 켜 두면 전선의 소식이 흐릅니다.'}</p><button type="button" class="btn btn-primary" data-tale="">이어서 읽기</button></div>
    ${going.length ? `<h4>지금 이어지는 이야기</h4><div class="tale-list">${going.map(card).join('')}</div>` : ''}
    ${over.length ? `<h4>끝난 이야기</h4><div class="tale-list">${over.map(card).join('')}</div>` : ''}`;
}

function nowHtml(state, now, escapeHtml) {
  const { open } = state.story;
  const { war } = open;
  if (!war) return '<p class="earth-none">아직 큰일은 없습니다. 하늘의 금이 조금씩 넓어지고 있습니다.</p>';
  const s = warStatus(war);
  const left = id => { const end = endOf(war.cities[id]); return dawnOf(end.day) + end.hour - now; };
  const cities = (ids, word) => [...ids].sort((a, b) => left(a) - left(b)).map(id => `<li><b>${escapeHtml(getCity(id).name)}</b> ${escapeHtml(RACES[war.cities[id].by].name)}${word} <small>${leftWords(left(id))}</small></li>`).join('');
  const tile = (label, value) => `<div class="news-tile"><span>${label}</span><b>${value}</b></div>`;
  const wars = open.powers?.wars || [];
  const bids = (open.chaebol?.bids || []).slice(0, 6);
  const name = id => escapeHtml(factionName(open, id));
  return `
    <p class="earth-none">세계는 현실 6시간에 하루가 갑니다. 이동, 잠, 품팔이는 걸린 만큼 시계를 넘깁니다.</p>
    <div class="news-tiles">${tile('사람의 도시', s.total - s.held.length)}${tile('빼앗긴 도시', s.held.length)}${tile('싸우는 도시', s.besieged.length)}${tile('봉기한 도시', s.rising.length)}${tile('되찾은 횟수', s.freed)}${tile('세계 안정', state.story.stability)}</div>
    <h4>공격받는 도시</h4>${s.besieged.length ? `<ul>${cities(s.besieged, '의 공격')}</ul>` : '<p class="earth-none">지금은 없습니다.</p>'}
    <h4>봉기한 도시</h4>${s.rising.length ? `<ul>${cities(s.rising, '에 맞서는 중')}</ul>` : '<p class="earth-none">지금은 없습니다.</p>'}
    <h4>세력의 전쟁</h4>${wars.length ? `<ul>${wars.map(w => `<li><b>${name(w.a)}</b> 대 <b>${name(w.b)}</b>${w.city ? ` <small>${escapeHtml(getCity(w.city).name)}</small>` : ''}</li>`).join('')}</ul>` : '<p class="earth-none">지금은 조용합니다.</p>'}
    <h4>재벌의 다툼</h4>${bids.length ? `<ul>${bids.map(b => `<li><b>${escapeHtml(houseOf(b.by)?.name || '')}</b> · ${escapeHtml(FIRMS[b.firm]?.name || '')} 주식을 사 모으는 중</li>`).join('')}</ul>` : '<p class="earth-none">지금은 조용합니다.</p>'}`;
}

const T = 12, B = 24, L = 34;
const sizeNow = () => (matchMedia('(max-width: 560px)').matches ? { W: 360, H: 200, R: 12 } : { W: 640, H: 220, R: 96 }); // On a phone the names stand below only
/** Lines on one axis: `lines` = [{ id, name, color, points: [[day, number], …] }]. */
function lineChart(lines, { W, H, R }, escapeHtml) {
  const days = lines[0].points.map(p => p[0]);
  const from = days[0], to = days.at(-1);
  const top = Math.max(10, Math.ceil(Math.max(...lines.flatMap(l => l.points.map(p => p[1]))) / 10) * 10);
  const x = d => L + (d - from) / Math.max(1, to - from) * (W - L - R);
  const y = n => H - B - n / top * (H - T - B);
  const ends = lines.map(l => ({ l, at: y(l.points.at(-1)[1]) })).sort((a, b) => a.at - b.at);
  ends.forEach((e, i) => { if (i) e.at = Math.max(e.at, ends[i - 1].at + 15); });
  const over = Math.max(0, ends.at(-1).at - (H - B));
  if (over) ends.reverse().forEach((e, i, all) => { e.at = i ? Math.min(e.at, all[i - 1].at - 15) : H - B; });
  const ticks = [0, top / 2, top];
  return `<div class="rise-chart" tabindex="0" role="img" aria-label="종족마다 차지한 도시의 수, ${from}일째부터 ${to}일째까지">
    <svg viewBox="0 0 ${W} ${H}">
      ${ticks.map(n => `<line class="rise-grid" x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}"/><text class="rise-axis" x="${L - 6}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join('')}
      <text class="rise-axis" x="${L}" y="${H - 6}">${from}일째</text><text class="rise-axis" x="${W - R}" y="${H - 6}" text-anchor="end">${to}일째</text>
      <line class="rise-cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
      ${lines.map(l => `<path d="${l.points.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('')}" stroke="${l.color}"/><circle cx="${x(to)}" cy="${y(l.points.at(-1)[1])}" r="4" fill="${l.color}"/>`).join('')}
      ${R < 40 ? '' : ends.map(e => `<text class="rise-name" x="${W - R + 10}" y="${e.at + 4}">${escapeHtml(e.l.name)} ${e.l.points.at(-1)[1]}</text>`).join('')}
    </svg><div class="rise-tip hidden"></div></div>
    <p class="rise-legend">${lines.map(l => `<span><i style="background:${l.color}"></i>${escapeHtml(l.name)} ${l.points.at(-1)[1]}</span>`).join('')}</p>
    <details class="rise-table"><summary>숫자로 보기</summary><table><tr><th>날</th>${lines.map(l => `<th>${escapeHtml(l.name)}</th>`).join('')}</tr>${days.map((d, i) => [d, i]).reverse().slice(0, 30).map(([d, i]) => `<tr><td>${d}일째</td>${lines.map(l => `<td>${l.points[i][1]}</td>`).join('')}</tr>`).join('')}</table></details>`;
}
/** The number under the finger, all lines at once. */
function hover(box, lines, { W, R }, escapeHtml) {
  const days = lines[0].points.map(p => p[0]);
  const cross = box.querySelector('.rise-cross'), tip = box.querySelector('.rise-tip');
  let at = days.length - 1;
  const show = i => {
    at = Math.max(0, Math.min(days.length - 1, i));
    const px = L + (days[at] - days[0]) / Math.max(1, days.at(-1) - days[0]) * (W - L - R);
    cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${days[at]}일째</b>${lines.map(l => `<span><i style="background:${l.color}"></i>${escapeHtml(l.name)} <b>${l.points[at][1]}</b></span>`).join('')}`;
    tip.classList.remove('hidden');
    tip.style.left = `${px / W * 100}%`;
    tip.classList.toggle('is-left', px > W / 2);
  };
  const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.classList.add('hidden'); };
  box.addEventListener('pointermove', e => {
    const rect = box.querySelector('svg').getBoundingClientRect();
    const day = days[0] + ((e.clientX - rect.left) / rect.width * W - L) / (W - L - R) * (days.at(-1) - days[0]);
    show(days.reduce((best, d, i) => (Math.abs(d - day) < Math.abs(days[best] - day) ? i : best), 0));
  });
  box.addEventListener('pointerleave', hide);
  box.addEventListener('blur', hide);
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
}
/** A small line of one, on its own scale from nought. */
function spark(line, top) {
  if (line.length < 2) return '<svg class="rise-spark" viewBox="0 0 90 24" aria-hidden="true"></svg>';
  const from = line[0][0], span = Math.max(1, line.at(-1)[0] - from);
  return `<svg class="rise-spark" viewBox="0 0 90 24" aria-hidden="true"><path d="${line.map(([d, n], i) => `${i ? 'L' : 'M'}${(2 + (d - from) / span * 84).toFixed(1)} ${(22 - Math.max(0, n) / top * 20).toFixed(1)}`).join('')}"/></svg>`;
}
function ranksHtml(rows, escapeHtml) {
  const top = Math.max(1, ...rows.flatMap(r => r.line.map(p => p[1])));
  return `<ol class="rise-ranks">${rows.map((r, i) => {
    const by = Math.round(changeOf(r.line));
    return `<li${r.gone ? ' class="is-gone"' : ''}><span class="rise-place">${r.gone ? '·' : i + 1}</span><b>${escapeHtml(r.name)}</b>${r.gone ? `<small>${r.gone}</small>` : `${spark(r.line, top)}<span class="rise-now">${Math.round(r.now)}</span><small>${by > 0 ? `▲ ${by}` : by < 0 ? `▼ ${-by}` : '그대로'}</small>`}</li>`;
  }).join('')}</ol>`;
}

function tidesHtml(state, size, escapeHtml) {
  const { open } = state.story;
  if ((open.tides || []).length < 2) return { html: '<p class="earth-none">흥망성쇠는 날마다 한 번씩 적힙니다. 이틀이 지나면 그래프가 그려집니다.</p>', lines: null };
  const lines = RACE_IDS.map(id => ({ id, name: RACES[id].name, color: RISE_COLORS[id], points: lineOf(open, 'w', id) }));
  const powers = powerStatus(open).map(f => ({ name: factionName(open, f.id), now: f.power, line: lineOf(open, 'f', f.id), gone: f.gone ? `${f.gone.day}일째 무너짐 · ${factionName(open, f.gone.by)}의 손에` : '' }));
  const houses = open.chaebol ? chaebolStatus(open).filter(h => !h.small) : [];
  const standing = houses.filter(h => !h.gone).slice(0, 12).map(h => ({ name: h.name, now: h.worth, line: lineOf(open, 'm', h.id) }));
  const fallen = houses.filter(h => h.gone).map(h => ({ name: h.name, line: [], gone: `${h.gone.day ? `${h.gone.day}일째 ` : ''}무너짐` }));
  const past = (open.wire || []).filter(x => x.b && x.k !== 'people').sort((a, b) => timeOf(b) - timeOf(a)).slice(0, 40);
  return {
    lines, html: `
    <h4>네 종족이 차지한 도시</h4>${lineChart(lines, size, escapeHtml)}
    <h4>세력의 힘 <small>오른쪽은 지난 30일의 변화</small></h4>${ranksHtml(powers, escapeHtml)}
    ${houses.length ? `<h4>재벌의 규모 <small>큰 집 열둘 · 지난 30일의 변화</small></h4>${ranksHtml([...standing, ...fallen], escapeHtml)}` : ''}
    <h4>이 세계의 연대기</h4>${past.length ? past.map(x => `<p class="wire-line"><time>${x.d}일째</time><span>${escapeHtml(x.t)}</span></p>`).join('') : '<p class="earth-none">아직 적힌 큰일이 없습니다.</p>'}`
  };
}

/** Those who are followed, each with their own story. */
function starsHtml(open, escapeHtml) {
  const list = [...followsOf(open)].sort((a, b) => Number(Boolean(a.end)) - Number(Boolean(b.end)));
  if (!list.length) return '<p class="earth-none">이름이나 도시 옆의 ☆를 누르면 여기에서 그 이야기를 따라갈 수 있습니다. ‘관전’의 싸움이나 ‘인물’의 명단에서 고르세요.</p>';
  const line = x => `<p class="wire-line"><time>${x.d}일째 ${clock(x)}</time><span>${escapeHtml(x.t)}</span></p>`;
  return `<p class="earth-none">한 번에 ${FOLLOW.MOST}명까지 따라갈 수 있습니다. 이들의 소식은 속보에서 ★로 먼저 보입니다.</p>${list.map(f => {
    const { now, next } = whereabouts(open, f);
    const log = [...f.log].reverse();
    return `<section class="follow${f.end ? ' is-over' : ''}"><header><b>${escapeHtml(f.name)}</b>${starHtml(open, f, escapeHtml)}<small>${escapeHtml(f.role)}</small></header><p class="follow-now">${escapeHtml(now)}</p>
      ${next ? `<p class="follow-next">${escapeHtml(next.role)} ${escapeHtml(next.name)}, 복수하러 나섰다. ${starHtml(open, next, escapeHtml)}</p>` : ''}
      ${log.length ? log.slice(0, 4).map(line).join('') : '<p class="earth-none">아직 새 소식이 없습니다. 일이 생기면 여기에 적힙니다.</p>'}
      ${log.length > 4 ? `<details><summary>지난 이야기 ${log.length - 4}줄</summary>${log.slice(4).map(line).join('')}</details>` : ''}</section>`;
  }).join('')}`;
}
/** The five houses round a beast: how near each is to its will. */
function huntHtml(state, escapeHtml) {
  const c = clanStatus(state);
  if (!c) return '';
  const { hunt, past, kept } = c;
  const HOW = { broke: '짐승이 여섯 가문을 모두 떨쳐 냈다', left: '흩어졌다', yours: '당신이 먼저 끝냈다' };
  return `<h4>육대세가</h4>${hunt ? `<div class="clan-hunt"><b>‘${escapeHtml(hunt.name)}’</b> <small>${escapeHtml(hunt.city)}${hunt.lord ? '의 주인' : ''} · ${'★'.repeat(hunt.size)}</small>
      ${hunt.sides.map(s => `<p><span><i style="background:${powerColors([s.id])[s.id]}"></i>${escapeHtml(s.name)}</span><span class="clan-bar"><i style="width:${s.part}%;background:${powerColors([s.id])[s.id]}"></i></span><b>${s.part}%</b><small>${escapeHtml(s.aim)}${s.helped ? ' · 당신이 도왔다' : ''}</small></p>`).join('')}
      <small>먼저 100%에 닿은 가문의 뜻대로 됩니다.</small></div>` : '<p class="earth-none">지금은 여섯 가문이 모두 제집에 있습니다. 이름 있는 괴수가 나타나면 움직입니다.</p>'}
    ${past.length || kept.length ? `<details class="fallen-beasts"><summary>지난 사냥 ${past.length}</summary>${past.map(p => `<p class="wire-line dead-line"><time>${p.d}일째</time><span><b>${escapeHtml(p.n)}</b><br>${escapeHtml(p.city)} · ${p.by ? `${escapeHtml(p.by)}의 뜻대로` : HOW[p.how]}</span></p>`).join('')}${kept.length ? `<p class="earth-none">갇혀 있는 괴수: ${escapeHtml(kept.map(k => `${k.name} (${k.by})`).join(', '))}</p>` : ''}</details>` : ''}`;
}
/** The hidden table, for those who know of it: five stones, white and black. */
function tableHtml(state, escapeHtml) {
  const c = councilStatus(state, id => factionName(state.story.open, id));
  if (!c?.known) return '';
  const { sit, past, out } = c;
  return `<h4>오룡회</h4>${sit ? `<div class="clan-hunt dragon-table"><b>${escapeHtml(sit.name)}</b> <small>${escapeHtml(sit.city)}의 닫힌 찻집 · ${escapeHtml(sit.by)}의 안건 · ${sit.left ? `게임 ${sit.left}일 뒤 결정` : '오늘 결정'}</small>
      <p>${escapeHtml(sit.ask)}</p>
      <ul>${sit.votes.map(v => `<li><i class="${v.yes ? 'is-yes' : 'is-no'}"></i><span style="--clan:${powerColors([v.id])[v.id]}">${escapeHtml(v.name)}</span><small>${v.yes ? '찬성' : '반대'}${v.turned ? ' · 당신이 바꿨다' : v.isFirm ? ' · 굳었다' : ''}</small></li>`).join('')}</ul>
      <small>찬성 ${sit.yes} / 필요 ${sit.need}. 그 도시에 가면 표마다 한 번씩 말을 걸 수 있습니다.</small></div>` : '<p class="earth-none">지금은 찻집이 비어 있습니다. 다음 안건이 나오면 속보에 뜹니다.</p>'}
    ${out.length ? `<p class="earth-none">의자가 없는 가문: ${escapeHtml(out.join(', '))}</p>` : ''}
    ${past.length ? `<details class="fallen-beasts"><summary>지난 결정 ${past.length}</summary>${past.map(p => `<p class="wire-line dead-line"><time>${p.d}일째</time><span><b>${escapeHtml(p.name)}</b> ${escapeHtml(p.t || p.w)}<br>${p.passed ? '통과' : '부결'} · 찬성 ${p.yes} / ${p.of}${p.mine ? ' · 당신이 움직인 표가 있다' : ''}</span></p>`).join('')}</details>` : ''}`;
}
/** Who fell, who is feared, and who still stands. */
function deadHtml(state, today, escapeHtml) {
  const { open } = state.story;
  const s = figureStatus(open);
  if (!s) return '<p class="earth-none">아직 전쟁이 시작되지 않았습니다.</p>';
  const feared = s.champs.filter(c => c.took).slice(0, 6);
  const star = x => starHtml(open, { kind: 'name', ...x }, escapeHtml);
  const wild = beastStatus(open);
  const heads = headStatus(open, id => open.powers?.f[id] && !open.powers.f[id].gone);
  const houses = open.chaebol ? chaebolStatus(open).filter(h => !h.small && !h.gone).slice(0, 10).map(h => ({ house: h.name, name: open.chaebol.f[h.id].head })) : [];
  return `
    <h4>가장 두려운 이름</h4>${feared.length ? `<ol class="name-list">${feared.map(c => `<li><i style="background:${RISE_COLORS[c.race]}"></i><b>${escapeHtml(c.name)}</b>${star({ name: c.name, role: `${c.raceName}의 선봉장` })}<span>${escapeHtml(c.raceName)}의 선봉장 · 무너뜨린 도시 ${c.took}곳</span>${c.hunters.length ? `<small>쫓는 사람: ${c.hunters.map(h => escapeHtml(`${h.name}(${h.tie})`)).join(', ')}</small>` : ''}</li>`).join('')}</ol>` : '<p class="earth-none">아직 이름난 자가 없습니다.</p>'}
    ${huntHtml(state, escapeHtml)}
    ${tableHtml(state, escapeHtml)}
    ${wild.named.length ? `<h4>이름을 얻은 괴수 <small>${wild.named.length}</small></h4><ol class="name-list">${wild.named.slice(0, 12).map(b => `<li><i style="background:#ff7a5c"></i><b>${escapeHtml(b.name)}</b>${star({ name: b.name, role: '괴수' })}<span>${b.lord ? `<strong>${escapeHtml(b.city)}의 주인</strong>` : `지금 ${escapeHtml(b.city)}`} · ${'★'.repeat(b.size)} · ${today - b.born}일을 살았다${b.ate ? ` · 잡아먹은 괴수 ${b.ate}` : ''}${b.won ? ' · 당신을 기억한다' : ''}</span></li>`).join('')}</ol>` : ''}
    ${wild.fallen.length ? `<details class="fallen-beasts"><summary>끝난 괴수 ${wild.fallen.length}</summary>${wild.fallen.slice(0, 40).map(b => `<p class="wire-line dead-line"><time>${b.d}일째</time><span><b>${escapeHtml(b.n)}</b><br>${escapeHtml(getCity(b.c).name)}에서 ${escapeHtml(b.by)} · ${b.days}일을 살았다</span></p>`).join('')}</details>` : ''}
    <h4>도시를 지키는 이름</h4>${s.caps.length ? `<ol class="name-list">${s.caps.slice(0, 6).map(c => `<li><i></i><b>${escapeHtml(c.name)}</b>${star({ name: c.name, role: `${c.city} ${c.role}`, c: c.id })}<span>${escapeHtml(c.city)}의 ${escapeHtml(c.role)} · ${c.wins}번 지켜 냄</span></li>`).join('')}</ol>` : '<p class="earth-none">아직 도시를 지켜 낸 사람이 없습니다.</p>'}
    ${s.avengers.length ? `<h4>복수하려는 이름</h4><ol class="name-list">${s.avengers.slice(0, 6).map(o => `<li><i style="background:#ff9b5e"></i><b>${escapeHtml(o.name)}</b>${star({ name: o.name, role: o.tie, w: o.prey })}<span>${escapeHtml(o.tie)} · ${escapeHtml(o.prey)}의 뒤를 쫓는다</span></li>`).join('')}</ol>` : ''}
    ${heads.length ? `<h4>세력의 우두머리</h4><ol class="name-list">${heads.map(h => `<li><i style="background:#c9a35f"></i>${h.isEmpty ? `<b>빈자리</b><span>${escapeHtml(h.role)}${h.two ? ` · ${escapeHtml(`${withParticle(h.two[0].name, '과')} ${h.two[1].name}`)}의 다툼` : ''}</span>` : `<b>${escapeHtml(h.name)}</b>${star({ name: h.name, role: h.role })}<span>${escapeHtml(h.role)}</span>`}</li>`).join('')}</ol>` : ''}
    ${houses.length ? `<h4>재벌의 총수 <small>큰 집 열</small></h4><ol class="name-list">${houses.map(h => `<li><i style="background:#7fd6a4"></i><b>${escapeHtml(h.name)}</b>${star({ name: h.name, role: `${h.house}의 총수` })}<span>${escapeHtml(h.house)}</span></li>`).join('')}</ol>` : ''}
    <h4>쓰러진 이름 <small>${s.dead.length}</small></h4>${s.dead.length ? s.dead.slice(0, 80).map(x => `<p class="wire-line dead-line${x.s === 'foe' ? ' is-foe' : ''}"><time>${x.d === today ? '오늘' : `${x.d}일째`}</time><span><b>${escapeHtml(x.n)}</b> <small>${escapeHtml(x.r)}</small><br>${escapeHtml(x.city)}에서 ${escapeHtml(x.w)}</span></p>`).join('') : '<p class="earth-none">아직 아무도 적히지 않았습니다.</p>'}`;
}

/** The whole window. `digest`: what was missed, shown first. */
export function openNews(body, { stateOf, nowOf, escapeHtml, tab = 'tale', digest = null, city = null, canGo = () => false, onGo = () => {}, onStar = () => {} }) {
  let which = tab === 'tale' && !toldBy(stateOf().story.open, nowOf()).length ? 'live' : tab;
  let live = null;
  body.onclick = event => {
    const btn = event.target.closest('[data-star]');
    if (!btn) return;
    event.stopPropagation();
    onStar(JSON.parse(btn.dataset.star));
    if (which === 'live') live?.redraw(); else draw(which);
  };
  const draw = next => {
    which = next;
    const state = stateOf();
    const { open } = state.story;
    const now = nowOf();
    const today = Math.floor((22 + now) / 24) + 1;
    const list = heardBy(open, now);
    const size = sizeNow();
    const tides = which === 'tides' ? tidesHtml(state, size, escapeHtml) : null;
    body.innerHTML = `
      <div class="map-tabs news-tabs" role="tablist">${TABS.map(([id, name]) => `<button type="button" class="pill-btn${id === which ? ' active' : ''}" role="tab" aria-selected="${id === which}" data-news="${id}">${name}</button>`).join('')}</div>
      ${digest && which === 'wire' ? `<div class="news-digest">${(kind => (kind ? `<img src="${pictureOf(kind)}" alt="" width="960" height="540">` : ''))([...digest.lines].sort((a, b) => Number(Boolean(b.b)) - Number(Boolean(a.b))).find(x => x.a)?.a)}${digest.stars.length ? `<h4>★ 따라가는 이름</h4>${digest.stars.map(x => `<p class="wire-line is-star"><time>${x.d}일째</time><span>${escapeHtml(x.t)}</span></p>`).join('')}` : ''}<h4>당신이 없던 현실 ${digest.real}(게임 ${digest.long}), 가장 큰일</h4>${digest.war ? `<p class="earth-next">${digest.war}</p>` : ''}${digest.lines.map(x => `<p class="wire-line"><time>${x.d === today ? '오늘' : `${x.d}일째`} ${clock(x)}</time><span>${escapeHtml(x.t)}</span></p>`).join('')}</div>` : ''}
      ${which === 'tale' ? talesHtml(open, now, escapeHtml, c => canGo() && cityOf(open).id !== c && openStatus(state).canLeave) : which === 'live' ? '<div class="live-box"></div>' : which === 'star' ? starsHtml(open, escapeHtml) : which === 'dead' ? deadHtml(state, today, escapeHtml) : which === 'wire' ? (list.length ? wireHtml(open, list.slice(0, 90), today, escapeHtml) : '<p class="earth-none">아직 들어온 소식이 없습니다. 세상은 지금도 움직이고 있습니다.</p>') : which === 'now' ? nowHtml(state, now, escapeHtml) : tides.html}
      <label class="alert-switch"><input type="checkbox" data-alerts${alertsOn() ? ' checked' : ''}> 큰일이 나면 화면 위에 긴급 속보 띄우기</label>`;
    for (const btn of body.querySelectorAll('[data-news]')) btn.addEventListener('click', () => draw(btn.dataset.news));
    for (const btn of body.querySelectorAll('[data-tale]')) btn.addEventListener('click', () => openReading({ stateOf, nowOf, escapeHtml, first: Number(btn.dataset.tale) || null, onClose: () => { if (body.isConnected && which === 'tale') draw('tale'); } }));
    for (const btn of body.querySelectorAll('[data-tale-go]')) btn.addEventListener('click', () => onGo(tripChoice(stateOf(), btn.dataset.taleGo)));
    if (which === 'live') { live = openLive(body.querySelector('.live-box'), { stateOf, nowOf, escapeHtml, canGo, onGo, city }); city = null; }
    const sw = body.querySelector('[data-alerts]');
    sw.addEventListener('change', () => setAlerts(sw.checked));
    if (tides?.lines) hover(body.querySelector('.rise-chart'), tides.lines, size, escapeHtml);
  };
  draw(tab);
}
