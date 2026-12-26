// The three turning symbols, drawn. What they stop on is decided and saved before anything turns.
import { REEL_PATHS, ULTIMATES } from './core/fateReels.js?v=1.3.0';
import { playOutcomeChime } from './diceFx.js?v=1.4.0';

const REEL_ICONS = {
  angel: '<path d="M12 19V9"/><path d="M12 10C10 5 6 3 2 3c0 3 1 5 3 6-1 0-1 0-2 0 1 3 3 4 5 4-1 1-1 1-2 1 1 2 4 3 6 2"/><path d="M12 10c2-5 6-7 10-7 0 3-1 5-3 6 1 0 1 0 2 0-1 3-3 4-5 4 1 1 1 1 2 1-1 2-4 3-6 2"/>',
  demon: '<path d="M8 11C4 10 3 7 4 3c1 3 3 4 6 5M16 11c4-1 5-4 4-8-1 3-3 4-6 5"/><path d="M7 13a5 5 0 0 0 10 0c0-3-2-5-5-5s-5 2-5 5z"/>',
  human: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7s-5-2-7-6l-1-3c1-1 2-1 3 0z"/>',
  watcher: '<path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>'
};
export const reelIcon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${ULTIMATES[path].symbol}">${REEL_ICONS[path]}</svg>`;
export const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(done => setTimeout(done, ms));

/** Turns the reels in `row` and stops them one after another. `skipped()` ends it at once. */
export async function turnReels(row, symbols, skipped = () => false) {
  const reels = [...row.querySelectorAll('.fate-reel')];
  if (!isStill()) {
    reels.forEach(r => r.classList.add('turning'));
    for (const [i, reel] of reels.entries()) {
      const end = Date.now() + (i ? 450 : 750);
      while (Date.now() < end && !skipped()) {
        for (const r of reels.slice(i)) r.innerHTML = reelIcon(REEL_PATHS[Math.floor(Math.random() * REEL_PATHS.length)]);
        await wait(80);
      }
      reel.classList.remove('turning');
      reel.innerHTML = reelIcon(symbols[i]);
    }
  }
  reels.forEach((r, i) => { r.classList.remove('turning'); r.innerHTML = reelIcon(symbols[i]); });
}

const KIND = { triple: '세 개 일치', pair: '두 개 일치', mixed: '모두 다름' };

/** Shows the symbols over the whole screen, after the die. A tap ends it. */
export async function showSpin({ symbols, kind }, { title, text }) {
  const view = document.createElement('div');
  view.className = 'spin-overlay';
  view.setAttribute('role', 'status');
  view.innerHTML = `<div class="spin-card"><strong></strong><div class="fate-reels">${symbols.map(() => `<span class="fate-reel">${reelIcon('human')}</span>`).join('')}</div><p>&nbsp;</p></div>`;
  view.querySelector('strong').textContent = title;
  document.body.appendChild(view);
  let tapped = false;
  view.addEventListener('click', () => { tapped = true; });
  const row = view.querySelector('.fate-reels');
  await turnReels(row, symbols, () => tapped);
  row.classList.add('landed');
  row.classList.toggle('sure', kind === 'triple');
  view.querySelector('p').textContent = `${KIND[kind]} · ${text}`;
  playOutcomeChime(kind === 'triple' ? 'crit_success' : 'success');
  tapped = false;
  for (let i = 0; i < 16 && !tapped; i++) await wait(100);
  view.remove();
}
