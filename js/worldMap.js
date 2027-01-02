// The world map on a canvas: the painted earth, the lands of the powers, cities, names. Moves with finger, mouse and buttons.
import { MAP, fitView, nearestTo, placeLabels, project, toMap, toScreen, zoomAt } from './core/mapView.js?v=1.0.0';
import { CITIES, COUNTRIES, getCity } from './core/earthAtlas.js?v=1.1.0';

export const POWER_COLORS = { cult: '#e9d8a6', agency: '#4f8fe8', clan: '#3fae6b', corp: '#35c4cf', market: '#e0525c', demon: '#a06be8', keeper: '#e8923a', meca: '#6f8fb0', yamikage: '#7a2238' };
/** The hidden sects, once they are known, and the five great houses. */
/** The five great houses whose emblem is a painted crest. */
const CLAN_CRESTS = new Set(['namgung', 'tang', 'hwangbo', 'zhuge', 'gold', 'mo', 'bongma', 'yonghyeol', 'pacheon', 'haegeum', 'cheonsan', 'cheonghan', 'magyo', 'hyeolgyo', 'odok', 'bingung', 'yasu', 'yeok', 'light']);
const SECT_COLORS = { light: '#e8c85a', yeok: '#8a3fc0', cheonghan: '#3d6fd1', cheonsan: '#9aa3ad', haegeum: '#2fa3a8', pacheon: '#d42a2a', yonghyeol: '#5e1a2e', bongma: '#d8c48a', mo: '#7d93b8', magyo: '#d64f9a', hyeolgyo: '#a3262f', bingung: '#a9e3f5', light: '#f7ee6b', yeok: '#8a5a34', odok: '#d9f24a', yasu: '#1f6b57', namgung: '#3f5bd9', tang: '#8fbf2f', zhuge: '#eef0fa', hwangbo: '#ff5a36', gold: '#f2c230' };
/** Of the nine schools, those whose crest is painted. */
const SCHOOL_COLORS = { sorim: '#e0a63a', mudang: '#8ea6c4', hwasan: '#e8748a', ami: '#b06aa6', gonryun: '#7fb8e6', haenam: '#2fb8b0', gaebang: '#b8a070', gongdong: '#d98a6b', cheongseong: '#58c46e', jeomchang: '#5a6fd8' };
const GUEST_COLORS = ['#c9698f', '#9aa83a', '#8c8f99']; // The first of those from the vault or sent by the author
const otherColor = i => GUEST_COLORS[i] || wheel(i);
export const RACE_COLORS = { legion: '#ff8a3d', horn: '#4ade80', winter: '#4f8dff', swarm: '#b98aff' };
/** A color of its own for every other power, however many come. */
const wheel = i => { const h = (i * 137.5 + 20) % 360, l = [0.58, 0.44, 0.72][i % 3]; return `#${[0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - 0.5 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('')}`; };
export const powerColors = ids => Object.fromEntries(ids.map(id => [id, POWER_COLORS[id] || SECT_COLORS[id] || SCHOOL_COLORS[id] || otherColor(ids.filter(x => !POWER_COLORS[x] && !SECT_COLORS[x]).indexOf(id))]));
export const emblemOf = id => (CLAN_CRESTS.has(id) ? `/assets/map/${id}.webp?v=2` : POWER_COLORS[id] ? `/assets/map/${id}.webp?v=1` : SECT_COLORS[id] ? `/assets/map/${id}.svg?v=1` : SCHOOL_COLORS[id] ? `/assets/map/${id}.webp?v=2` : '');

const ASIA = { x: 270, y: 38.4, w: 60, h: 33.75 };
const PLACES = [['아시아', 95, 48], ['유럽', 20, 52], ['아프리카', 20, 8], ['북아메리카', -100, 48], ['남아메리카', -60, -12], ['오세아니아', 134, -25], ['태평양', -150, 5], ['대서양', -38, 28], ['인도양', 78, -22]];
const TAP = 24; // How far from a city a finger may land

/** The canvas with its buttons. worldMap makes them work. */
export const frameHtml = () => `<div class="map-frame"><canvas class="earth-map" role="img" aria-label="세계 지도. 도시와 세력은 아래 목록에서도 고를 수 있습니다."></canvas>
      <div class="map-tools"><button type="button" data-zoom="1.7" aria-label="확대">+</button><button type="button" data-zoom="0.59" aria-label="축소">−</button><button type="button" data-home aria-label="지금 있는 곳 보기">나</button></div></div>`;

const pictures = new Map();
/** A picture, drawn once it has come. */
function picture(src, onReady) {
  if (!pictures.has(src)) { const img = new Image(); img.src = src; pictures.set(src, img); }
  const img = pictures.get(src);
  if (!img.complete) img.addEventListener('load', onReady, { once: true });
  return img.complete && img.naturalWidth ? img : null;
}
let shapes = null;
/** The outlines are large and only needed here. */
const loadShapes = async () => (shapes ||= import('./core/earthShapes.js?v=1.0.0').then(({ SHAPES }) => Object.fromEntries(Object.entries(SHAPES).map(([code, d]) => [code, new Path2D(d)]))));

const spots = CITIES.map(city => ({ city, ...project(city) }));
const firsts = new Set(COUNTRIES.map(c => c.cities[0].id));

/**
 * `info` tells what is so today: { live: whether it is watched as it goes, here, goal, seen: Set, stateOf(cityId) → { state, by } | undefined, powers: null | { map, colors, wars, allies } }.
 * Returns { focus(city, w), draw(), flare(cityId, color), from(city), route(city), show('world' | 'powers'), select(powerId), zoom(by) }.
 */
export function worldMap(canvas, info, { onCity = () => {}, onPower = () => {} }) {
  const ctx = canvas.getContext('2d');
  let here = project(info.here);
  let view = { ...here, w: 90 };
  let [mode, chosen, target, paths, queued] = ['world', '', null, null, false];
  let [width, tall] = [0, 0.6];

  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (width && canvas.isConnected) paint(); }); } };
  new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    width = box.width;
    tall = box.height / box.width;
    const sharp = Math.min(3, devicePixelRatio || 1);
    canvas.width = Math.round(box.width * sharp);
    canvas.height = Math.round(box.height * sharp);
    view = fitView(view, tall);
    draw();
  }).observe(canvas);
  loadShapes().then(p => { paths = p; draw(); }).catch(() => {});

  // Watched live, the cities that are fought over breathe, and one that has just changed hands flares up
  const flares = new Map();
  if (info.live && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const beat = setInterval(() => { if (!canvas.isConnected) clearInterval(beat); else if (!document.hidden) draw(); }, 80);
  }
  const at = p => toScreen(view, tall, width, p);
  const disc = (p, r, fill, line = '', thick = 1.5) => { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = thick; ctx.stroke(); } };
  const isIn = p => p.x > -40 && p.y > -40 && p.x < width + 40 && p.y < width * tall + 40;

  function paint() {
    const unit = canvas.width / view.w; // Pixels of the canvas for one unit of the map
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a1a2a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(unit, 0, 0, unit, canvas.width / 2 - view.x * unit, canvas.height / 2 - view.y * unit);
    const world = picture('/assets/map/world.webp?v=1', draw);
    if (world) ctx.drawImage(world, 0, 0, MAP.w, MAP.h);
    const asia = view.w < 130 && picture('/assets/map/asia.webp?v=1', draw);
    if (asia) ctx.drawImage(asia, ASIA.x, ASIA.y, ASIA.w, ASIA.h);
    if (paths) paintLands(unit);
    const sharp = canvas.width / width;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    if (mode === 'powers') paintPowers();
    paintCities();
    if (mode === 'powers') paintWars();
    canvas.dataset.view = `${view.x.toFixed(1)},${view.y.toFixed(1)},${view.w.toFixed(1)}`;
  }

  function paintLands(unit) {
    const line = width => width * (canvas.width / (canvas.clientWidth || width)) / unit;
    ctx.lineJoin = 'round';
    if (mode === 'powers') {
      const { map, colors } = info.powers;
      ctx.fillStyle = 'rgba(8, 12, 20, 0.35)';
      ctx.fillRect(0, 0, MAP.w, MAP.h);
      for (const [code, id] of Object.entries(map.owner)) {
        if (!paths[code]) continue;
        const race = map.held[code];
        ctx.globalAlpha = race ? 0.8 : chosen && chosen !== id ? 0.14 : 0.62;
        ctx.fillStyle = race ? '#1a0f14' : colors[id];
        ctx.fill(paths[code], 'evenodd');
        if (race) { ctx.globalAlpha = 1; ctx.strokeStyle = RACE_COLORS[race]; ctx.lineWidth = line(2); ctx.stroke(paths[code]); }
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = mode === 'powers' ? 'rgba(6, 8, 14, 0.75)' : 'rgba(255, 250, 235, 0.34)';
    ctx.lineWidth = line(view.w < 120 ? 1 : 0.5);
    for (const path of Object.values(paths)) ctx.stroke(path);
  }

  function paintPowers() {
    const { map, colors, allies } = info.powers;
    const size = Math.min(44, Math.max(24, width / 15));
    const mine = map.seats.filter(s => map.owner[s.city.country] === s.id && !map.held[s.city.country]);
    // Allies are joined between their two closest seats
    ctx.setLineDash([6, 5]);
    for (const [a, b] of allies) {
      const pairs = mine.filter(s => s.id === a).flatMap(x => mine.filter(s => s.id === b).map(y => [at(project(x.city)), at(project(y.city))]));
      const near = pairs.sort((p, q) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) - Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y))[0];
      if (!near) continue;
      ctx.beginPath(); ctx.moveTo(near[0].x, near[0].y); ctx.quadraticCurveTo((near[0].x + near[1].x) / 2, Math.min(near[0].y, near[1].y) - 30, near[1].x, near[1].y);
      ctx.strokeStyle = '#f3dfb6'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const t of map.taken) { const p = at(project(t.city)); if (!isIn(p)) continue; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 15); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = colors[t.by]; ctx.fillRect(p.x, p.y - 15, 11, 8); ctx.strokeRect(p.x, p.y - 15, 11, 8); }
    for (const s of mine) {
      const p = at(project(s.city));
      if (!isIn(p)) continue;
      ctx.globalAlpha = chosen && chosen !== s.id ? 0.35 : 1;
      const img = emblemOf(s.id) && picture(emblemOf(s.id), draw);
      disc(p, size / 2 + 2, '#0c0b10', colors[s.id], 2);
      if (img) ctx.drawImage(img, p.x - size / 2, p.y - size / 2, size, size);
      ctx.globalAlpha = 1;
    }
  }

  function paintWars() {
    for (const w of info.powers.wars) {
      const p = at(project(getCity(w.city)));
      if (w.city === info.here.id) { p.x += 20; p.y += 12; } // Beside the player, not on top
      disc(p, 13, '#7f1420', '#ffd6d6', 2);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (const turn of [1, -1]) { ctx.beginPath(); ctx.moveTo(p.x - 6 * turn, p.y - 6); ctx.lineTo(p.x + 6 * turn, p.y + 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.x + 6 * turn, p.y + 1.5); ctx.lineTo(p.x + 1.5 * turn, p.y + 6); ctx.stroke(); }
    }
  }

  /** What is drawn later lies on top: where the player is, last of all. */
  const weight = c => (c.id === info.here.id ? 2 : c.id === info.goal?.id ? 1 : 0);
  function paintCities() {
    const isNear = view.w < 130;
    const shown = [];
    if (target && mode === 'world') {
      const [a, b] = [at(here), at(project(target))];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - Math.hypot(a.x - b.x, a.y - b.y) * 0.18, b.x, b.y);
      ctx.strokeStyle = '#dfc08a'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
    }
    const drawn = [...spots].sort((a, b) => weight(a.city) - weight(b.city));
    for (const s of drawn) {
      const p = at(s);
      if (!isIn(p)) continue;
      const { id } = s.city;
      const small = view.w < 60 || (isNear && firsts.has(id)) ? 3.4 : 2;
      const war = info.stateOf(id);
      const isHere = id === info.here.id;
      const isGoal = id === info.goal?.id && !isHere;
      const isSeen = info.seen.has(id);
      if (war?.state === 'held') disc(p, small + 1.6, RACE_COLORS[war.by], '#0a0d14', 1);
      else if (war?.state === 'siege') disc(p, small + 2.4, 'rgba(10, 13, 20, 0.6)', RACE_COLORS[war.by], 2);
      else if (!isHere && !isGoal && (mode === 'world' || isNear)) disc(p, isSeen ? small + 0.8 : small, isSeen ? '#a9c4e8' : '#f5f2eb', '#0a0d14', 1);
      if (info.live && war && (war.state === 'siege' || war.rise)) {
        const wave = (performance.now() / 1600 + (p.x % 7) / 7) % 1;
        ctx.globalAlpha = 1 - wave;
        disc(p, small + 3 + wave * 15, '', war.rise ? '#fff' : RACE_COLORS[war.by], 2);
        ctx.globalAlpha = 1;
      }
      if (info.rumors?.().has(id)) {
        disc(p, 9, 'rgba(16, 18, 22, 0.85)', '#d9e2a0', 1.5);
        ctx.fillStyle = '#d9e2a0'; ctx.font = '700 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', p.x, p.y + 4.5);
      }
      if (info.lords?.().has(id)) { // Two eyes in the dark
        disc(p, 9, 'rgba(12, 8, 8, 0.92)', '#ff7a5c', 1.5);
        for (const by of [-3, 3]) disc({ x: p.x + by, y: p.y }, 1.7, '#ff7a5c');
      }
      const flare = flares.get(id);
      if (flare) {
        const gone = (performance.now() - flare.at) / 2600;
        if (gone >= 1) flares.delete(id);
        else { ctx.globalAlpha = 1 - gone; disc(p, 6 + gone * 46, `${flare.color}55`, flare.color, 3); ctx.globalAlpha = 1; }
      }
      if (isHere || isGoal) { disc(p, 13, isHere ? 'rgba(244, 63, 94, 0.3)' : 'rgba(223, 192, 138, 0.3)'); disc(p, 6, isHere ? '#f43f5e' : '#dfc08a', '#fff', 2); }
      const rank = isHere ? 0 : isGoal ? 1 : mode === 'world' && id === target?.id ? 2 : war?.state === 'siege' ? 3 : isSeen ? 4 : firsts.has(id) ? 5 : 6;
      const isNamed = rank <= 2 || (rank <= 4 && view.w < 200) || (rank === 3 && info.live) || (rank === 5 && view.w < 95) || view.w < 45;
      const half = s.city.name.length * 6.5;
      if (isNamed && p.x > half && p.x < width - half && p.y > 24) shown.push({ ...p, text: s.city.name, rank });
    }
    ctx.textAlign = 'center';
    const write = (p, size, color) => { ctx.font = `600 ${size}px Inter, "Noto Sans KR", sans-serif`; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8, 10, 16, 0.85)'; ctx.strokeText(p.text, p.x, p.y - 9); ctx.fillStyle = color; ctx.fillText(p.text, p.x, p.y - 9); };
    if (view.w > 130 && mode === 'world') for (const [text, lon, lat] of PLACES) write({ text, ...at(project({ lon, lat })) }, 13, 'rgba(245, 242, 235, 0.72)');
    for (const label of placeLabels(shown, 13)) write(label, 13, label.rank === 0 ? '#ff9db0' : label.rank === 1 ? '#f3dfb6' : '#fff');
  }

  // ----- Fingers and mouse -----
  const fingers = new Map();
  let moved = 0;
  const pointOf = event => { const box = canvas.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  const zoom = (by, p = { x: width / 2, y: width * tall / 2 }) => { view = zoomAt(view, toMap(view, tall, width, p), by, tall); draw(); };
  canvas.addEventListener('pointerdown', event => { canvas.setPointerCapture(event.pointerId); fingers.set(event.pointerId, pointOf(event)); if (fingers.size === 1) moved = 0; });
  canvas.addEventListener('pointermove', event => {
    const was = fingers.get(event.pointerId);
    if (!was) return;
    const now = pointOf(event);
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    moved += Math.hypot(now.x - was.x, now.y - was.y) + (other ? 99 : 0);
    if (other) zoom(Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y)), other);
    else { view = fitView({ ...view, x: view.x - (now.x - was.x) / width * view.w, y: view.y - (now.y - was.y) / width * view.w }, tall); draw(); }
  });
  canvas.addEventListener('pointerup', event => { if (fingers.delete(event.pointerId) && !fingers.size && moved < 8) tap(pointOf(event)); });
  canvas.addEventListener('pointercancel', event => fingers.delete(event.pointerId));
  canvas.addEventListener('wheel', event => { event.preventDefault(); zoom(Math.exp(-event.deltaY * 0.0016), pointOf(event)); }, { passive: false });

  function tap(p) {
    const near = spots.map(s => ({ city: s.city, ...at(s) })).filter(s => s.city.id !== info.here.id);
    const on = toMap(view, tall, width, p);
    if (mode === 'powers' && paths) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const code = Object.keys(info.powers.map.owner).find(c => paths[c] && ctx.isPointInPath(paths[c], on.x, on.y, 'evenodd'));
      if (code) onPower(info.powers.map.owner[code], code);
      return;
    }
    const hit = nearestTo(near, p, TAP) || nearestTo(near, p);
    if (hit) onCity(hit.city);
  }

  const focus = (city, w = view.w) => { view = fitView({ ...project(city), w }, tall); draw(); };
  for (const b of canvas.parentElement.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => zoom(Number(b.dataset.zoom)));
  canvas.parentElement.querySelector('[data-home]')?.addEventListener('click', () => focus(info.here, 40));

  return {
    zoom, focus, draw,
    flare(id, color = '#fff') { flares.set(id, { at: performance.now(), color }); draw(); },
    from(city) { info.here = city; here = project(city); draw(); },
    route(city) { target = city; if (city && !isIn(at(project(city)))) { const p = project(city); view = fitView({ x: (p.x + here.x) / 2, y: (p.y + here.y) / 2, w: Math.max(view.w, Math.abs(p.x - here.x) * 1.35, Math.abs(p.y - here.y) * 1.35 / tall) }, tall); } draw(); },
    show(next) { mode = next; if (next === 'powers') view = fitView({ ...view, w: MAP.w }, tall); draw(); },
    select(id) { chosen = id; draw(); }
  };
}
