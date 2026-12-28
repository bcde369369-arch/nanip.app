// Interactive D20 Throw Animation Overlay + Web Audio API Dice Sound Synthesizer

const SFX_STORAGE_KEY = 'nanip_sfx_enabled_v1';
let audioCtx = null;

export function isSfxEnabled() {
  try {
    const raw = localStorage.getItem(SFX_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setSfxEnabled(enabled) {
  try {
    localStorage.setItem(SFX_STORAGE_KEY, String(Boolean(enabled)));
  } catch {}
}

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playClickSound(ctx, timeOffset, freq = 520, gainPeak = 0.14) {
  const now = ctx.currentTime + timeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.055);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

export function playDiceClatter() {
  if (!isSfxEnabled()) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  // Synced clatter hits mimicking a heavy polyhedral die tumbling on a tabletop
  const hits = [
    [0.04, 640, 0.14],
    [0.14, 480, 0.12],
    [0.25, 590, 0.11],
    [0.37, 430, 0.10],
    [0.49, 520, 0.08],
    [0.61, 390, 0.07]
  ];
  for (const [t, f, g] of hits) {
    playClickSound(ctx, t, f, g);
  }
}

/** Two low strokes, for the news that breaks in. */
export function playAlarm() {
  if (!isSfxEnabled() || !navigator.userActivation?.hasBeenActive) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  for (const [delay, freq] of [[0, 196], [0.32, 147]]) {
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(0.09, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.62);
  }
}

let ambience = null;
/** A low room under the reading: wind, a far hum, now and then a siren a long way off. Stops with stopAmbience(). */
export function startAmbience() {
  if (ambience) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
  out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.2 * Math.min(1, i / 9000, (data.length - i) / 9000); }
  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 260;
  const breath = ctx.createGain();
  breath.gain.value = 0.16;
  const slow = ctx.createOscillator();
  slow.frequency.value = 0.07;
  const depth = ctx.createGain();
  depth.gain.value = 0.07;
  slow.connect(depth).connect(breath.gain);
  wind.connect(low).connect(breath).connect(out);
  const hum = [41, 43.4].map(freq => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = freq; g.gain.value = 0.05; o.connect(g).connect(out); o.start(); return o; });
  wind.start();
  slow.start();
  const siren = () => {
    const at = ctx.currentTime + 0.1;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(250, at);
    for (let i = 0; i < 3; i++) { o.frequency.linearRampToValueAtTime(370, at + 2 + i * 4); o.frequency.linearRampToValueAtTime(250, at + 4 + i * 4); }
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.008, at + 4);
    g.gain.linearRampToValueAtTime(0.0001, at + 12);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 12.2);
  };
  ambience = { ctx, out, stop: [wind, slow, ...hum], timer: setInterval(siren, 48000) };
}
export function stopAmbience() {
  if (!ambience) return;
  const { ctx, out, stop, timer } = ambience;
  ambience = null;
  clearInterval(timer);
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setValueAtTime(out.gain.value, ctx.currentTime);
  out.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
  setTimeout(() => { for (const x of stop) x.stop(); out.disconnect(); }, 900);
}
/** A breath of static before somebody speaks on the radio. */
export function playStatic() {
  if (!ambience) return;
  const { ctx, out } = ambience;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.35, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buffer;
  band.type = 'bandpass';
  band.frequency.value = 1700;
  g.gain.value = 0.035;
  src.connect(band).connect(g).connect(out);
  src.start();
}

export function playOutcomeChime(outcome) {
  if (!isSfxEnabled()) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const playNote = (freq, delay, dur, type = 'sine', peak = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    gain.gain.setValueAtTime(0.001, now + delay);
    gain.gain.linearRampToValueAtTime(peak, now + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  if (outcome === 'crit_success') {
    // Shimmering golden arpeggio
    playNote(523.25, 0.0, 0.35, 'triangle', 0.14);
    playNote(659.25, 0.07, 0.35, 'triangle', 0.14);
    playNote(783.99, 0.14, 0.42, 'sine', 0.15);
    playNote(1046.5, 0.22, 0.55, 'sine', 0.16);
  } else if (outcome === 'success') {
    playNote(523.25, 0.0, 0.22, 'sine', 0.11);
    playNote(659.25, 0.08, 0.32, 'sine', 0.12);
  } else if (outcome === 'crit_fail') {
    playNote(220, 0.0, 0.25, 'sawtooth', 0.08);
    playNote(164.81, 0.1, 0.42, 'sawtooth', 0.09);
  } else {
    playNote(293.66, 0.0, 0.2, 'triangle', 0.09);
    playNote(246.94, 0.09, 0.28, 'triangle', 0.08);
  }
}

function spawnParticles(container, outcome) {
  const count = outcome === 'crit_success' ? 24 : outcome === 'success' ? 12 : outcome === 'crit_fail' ? 14 : 6;
  const colors =
    outcome === 'crit_success'
      ? ['#f3dfb6', '#dfc08a', '#c4a0ff', '#ffffff']
      : outcome === 'success'
      ? ['#6ee7b7', '#dfc08a', '#ffffff']
      : outcome === 'crit_fail'
      ? ['#f43f5e', '#fb7185', '#fb923c']
      : ['#fcd34d', '#9d6bff'];

  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'dice-spark';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 62 + Math.random() * 72;
    p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
    p.style.background = colors[i % colors.length];
    container.appendChild(p);
  }
}

export function playD20RollAnimation(roll, { title = '' } = {}) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('diceOverlay');
    const stage = document.getElementById('diceStage');
    const numberEl = document.getElementById('diceNumber');
    const labelEl = document.getElementById('diceRollTitle');
    const formulaEl = document.getElementById('diceRollFormula');
    const badgeEl = document.getElementById('diceRollOutcome');
    const sparksEl = document.getElementById('diceSparks');

    if (!overlay || !stage || !numberEl) {
      resolve();
      return;
    }

    let finished = false;
    let shuffleTimer = null;
    let settleTimer = null;
    let closeTimer = null;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      clearInterval(shuffleTimer);
      clearTimeout(settleTimer);
      clearTimeout(closeTimer);
      overlay.removeEventListener('click', cleanup);
      overlay.classList.add('hidden');
      overlay.classList.remove('outcome-crit_success', 'outcome-success', 'outcome-fail', 'outcome-crit_fail');
      stage.classList.remove('rolling', 'landed');
      sparksEl.innerHTML = '';
      resolve();
    };

    // Reset state
    sparksEl.innerHTML = '';
    overlay.classList.remove('hidden', 'outcome-crit_success', 'outcome-success', 'outcome-fail', 'outcome-crit_fail');
    stage.classList.remove('landed');
    void stage.offsetWidth; // trigger reflow for fresh animation
    stage.classList.add('rolling');

    labelEl.textContent = title || `${roll.statName}(${roll.statKey}) D20 판정`;
    formulaEl.textContent = '주사위를 굴리는 중... (클릭 시 즉시 확인)';
    badgeEl.textContent = 'ROLLING';
    badgeEl.className = 'dice-overlay-badge';

    overlay.addEventListener('click', cleanup);
    playDiceClatter();

    // Rapid number shuffle while tumbling
    shuffleTimer = setInterval(() => {
      numberEl.textContent = String(Math.floor(Math.random() * 20) + 1);
    }, 55);

    // Land on exact authoritative engine roll
    settleTimer = setTimeout(() => {
      clearInterval(shuffleTimer);
      stage.classList.remove('rolling');
      stage.classList.add('landed');
      numberEl.textContent = String(roll.d20);

      const outcome = roll.outcome || 'success';
      overlay.classList.add(`outcome-${outcome}`);
      const modStr = roll.mod >= 0 ? `+${roll.mod}` : `${roll.mod}`;
      formulaEl.textContent =
        roll.dc !== undefined
          ? `D20(${roll.d20}) ${modStr} = ${roll.total} · ${roll.contest ? `${roll.contest.name} ${roll.dc}` : `목표 DC ${roll.dc}`}`
          : `오늘의 운명 주사위: ${roll.d20}`;
      badgeEl.textContent = roll.outcomeLabel || `D20 · ${roll.d20}`;

      spawnParticles(sparksEl, outcome);
      playOutcomeChime(outcome);

      closeTimer = setTimeout(cleanup, 820);
    }, 680);
  });
}
