// The dice on the main screen: Mephisto holds out his hands, and a die of bone rolls out of them.

import { CORNERS, SIDES, about, axesOf, restOf, times, turn } from './core/boneDie.js?v=1.0.0';
import { FIRST_WORDS, fateOf } from './core/mephisto.js?v=1.0.0';
import { playDiceClatter, playOutcomeChime } from './diceFx.js?v=1.4.0';

const art = face => `/assets/mephisto/${face}.webp?v=1`;
const RISE = 900, ROLL = 1900, STAY = 7000; // milliseconds: he comes, it rolls, the answer stays
const LIGHT = [-0.35, 0.72, 0.6];

const load = src => new Promise(done => {
  const img = new Image();
  img.onload = () => done(true);
  img.onerror = () => done(false);
  img.src = src;
});

/** Draw the die at x, y with this size; `burn` 0 to 1 lights the number that looks at the viewer. */
function drawDie(ctx, m, x, y, size, burn, hot) {
  const flat = v => { const p = 4.6 / (4.6 - v[2]); return [x + v[0] * size * p, y - v[1] * size * p]; };
  const sides = SIDES.map(side => ({ side, n: turn(m, side.normal) })).filter(s => s.n[2] > 0.16).sort((a, b) => a.n[2] - b.n[2]);
  ctx.lineJoin = 'round';
  for (const { side, n } of sides) {
    const points = side.corners.map(c => flat(turn(m, CORNERS[c])));
    const light = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const tone = 0.2 + light * 0.78, front = n[2] > 0.985 ? burn : 0;
    ctx.beginPath();
    points.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
    ctx.fillStyle = `rgb(${Math.round(222 * tone * (1 - front) + 26 * front)}, ${Math.round(209 * tone * (1 - front) + 10 * front)}, ${Math.round(182 * tone * (1 - front) + 12 * front)})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 20, 16, 0.9)';
    ctx.lineWidth = Math.max(1, size * 0.026);
    ctx.stroke();
    // a hairline crack in the bone, always at the same place on the same side
    const at = k => points[0].map((v, i) => v * k[0] + points[1][i] * k[1] + points[2][i] * k[2]);
    const k = (side.number * 37 % 40) / 100;
    ctx.beginPath();
    ctx.moveTo(...at([0.9 - k, 0.1 + k, 0])); ctx.lineTo(...at([0.72 - k * 0.8, 0.12 + k * 0.8, 0.16])); ctx.lineTo(...at([0.66 - k * 0.8, 0.04 + k * 0.8, 0.3]));
    ctx.strokeStyle = 'rgba(50, 34, 26, 0.5)';
    ctx.lineWidth = Math.max(0.6, size * 0.012);
    ctx.stroke();

    const { up, right, middle } = axesOf(side);
    const r = turn(m, right), u = turn(m, up), c = flat(turn(m, middle));
    ctx.save();
    ctx.transform(r[0], -r[1], -u[0], u[1], c[0], c[1]);
    ctx.font = `700 ${size * (side.number > 9 ? 0.46 : 0.52)}px "Space Grotesk", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (front) { ctx.shadowColor = hot; ctx.shadowBlur = size * 0.4 * front; }
    ctx.fillStyle = front ? hot : `rgba(46, 24, 18, ${0.35 + light * 0.6})`;
    const text = side.number === 6 || side.number === 9 ? `${side.number}.` : String(side.number);
    ctx.fillText(text, 0, size * 0.05);
    if (front) ctx.fillText(text, 0, size * 0.05);
    ctx.restore();
  }
}

let open = false;

/** Play the whole scene. Resolves with what he said, once the visitor has gone on. */
export function playMephisto(number) {
  const fate = fateOf(number, Math.random());
  if (open) return Promise.resolve(fate);
  open = true;
  const back = document.activeElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = `mephisto fate-${fate.key}`;
  box.tabIndex = -1;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '메피스토의 주사위');
  box.innerHTML = `
    <div class="mephisto-stage">
      <div class="mephisto-man"><img class="is-first" src="${art('offer')}" alt=""><img class="is-last" src="${art(fate.face)}" alt=""><i class="mephisto-eye"></i><i class="mephisto-eye is-right"></i></div>
      <i class="mephisto-smoke"></i><i class="mephisto-smoke is-second"></i>
      <canvas></canvas>
    </div>
    <div class="mephisto-words"><p aria-live="polite"></p><small></small></div>`;
  document.body.append(box);
  const words = box.querySelector('p'), small = box.querySelector('small');
  words.textContent = FIRST_WORDS[Math.floor(Math.random() * FIRST_WORDS.length)];
  small.textContent = '누르면 바로 멎습니다';
  box.focus();

  return new Promise(done => {
    const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
    const hot = fate.key === 'top' ? '#ffd987' : '#ff5a3c';
    const rest = restOf(fate.number);
    const spin = [0.5 + Math.random() * 0.5, Math.random() - 0.5, 0.25 - Math.random() * 0.5];
    const turns = Math.PI * (5 + Math.random() * 2) * (Math.random() < 0.5 ? -1 : 1);
    const side = Math.random() < 0.5 ? -1 : 1;
    const timers = [];
    let start = 0, landed = 0, frame = 0, wide = 0;

    const size = () => {
      const w = box.querySelector('.mephisto-stage').clientWidth, d = Math.min(2, devicePixelRatio || 1);
      if (w === wide) return;
      wide = w;
      canvas.width = canvas.height = Math.round(w * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const close = () => {
      if (!open) return;
      open = false;
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', key, true);
      box.classList.add('is-gone');
      setTimeout(() => box.remove(), still ? 0 : 260);
      back?.focus?.();
      done(fate);
    };
    const land = now => {
      if (landed) return;
      landed = now;
      timers.forEach(clearTimeout);
      box.classList.add('has-landed');
      words.textContent = `“${fate.says}”`;
      small.textContent = `${fate.number} · ${fate.name}`;
      playOutcomeChime(fate.outcome);
      timers.push(setTimeout(close, STAY));
    };
    const next = () => (landed ? (performance.now() - landed > 350 && close()) : land(performance.now()));
    const key = event => {
      if (event.key === 'Tab') return event.preventDefault();
      if (!['Escape', 'Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') close(); else next();
    };
    const draw = now => {
      size();
      ctx.clearRect(0, 0, wide, wide);
      const t = landed ? 1 : Math.min(1, Math.max(0, (now - start - RISE) / ROLL));
      const lift = landed ? 1 : Math.min(1, Math.max(0, (now - start - RISE * 0.35) / (RISE * 0.65)));
      const slow = 1 - (1 - t) ** 3;
      const drift = Math.sin((now - start) / 420) * 0.004 * wide;
      const hop = Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * 0.16;
      const x = wide * (0.5 + side * Math.sin(t * Math.PI) * 0.11);
      const y = wide * (0.75 - 0.05 * lift + 0.05 * slow - hop) + (t ? 0 : drift);
      const big = wide * (0.055 + 0.03 * lift + 0.075 * slow);
      const burn = landed ? Math.min(1, (now - landed) / 350 + (still ? 1 : 0)) : 0;
      const idle = landed ? 0 : (1 - t) * (now - start) / 900;
      const m = times(about(spin, turns * (1 - slow) + idle), rest);
      ctx.globalAlpha = lift;
      const glow = ctx.createRadialGradient(x, y + big * 0.5, 0, x, y + big * 0.5, big * 2.1);
      glow.addColorStop(0, burn ? `rgba(${fate.key === 'top' ? '255, 205, 110' : '200, 30, 20'}, ${0.42 * burn})` : 'rgba(0, 0, 0, 0.75)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, wide, wide);
      drawDie(ctx, m, x, y, big, burn, hot);
      ctx.globalAlpha = 1;
      if (t >= 1 && !landed) land(now);
      if (!landed || now - landed < 600) frame = requestAnimationFrame(draw);
    };

    box.addEventListener('click', next);
    document.addEventListener('keydown', key, true);
    addEventListener('resize', () => { if (open && landed) { frame = requestAnimationFrame(draw); } }, { once: true });
    // Wait for his picture, but never long: the die rolls in the dark if it does not come
    Promise.race([load(art('offer')), new Promise(r => setTimeout(r, 1500))]).then(() => {
      if (!open) return;
      box.classList.add('is-here');
      start = performance.now();
      if (still) land(start);
      else for (const wait of [RISE, RISE + 650]) timers.push(setTimeout(playDiceClatter, wait));
      frame = requestAnimationFrame(draw);
    });
  });
}
