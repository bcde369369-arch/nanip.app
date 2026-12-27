// The picture at the top of the main screen: the eyes in the sky blink one by one, and now and then all of them look at you.
// Three pictures lie exactly over each other: open.webp (in the page), lids.webp (only the closed eyelids), stare.webp (all eyes red).

const LIDS = '/assets/throne/lids.webp?v=1', STARE = '/assets/throne/stare.webp?v=1';

/** Where each eye is: left, top, width, height, in percent of the picture. The first is the man on the throne. */
export const EYES = [
  [45.14, 22.69, 5.56, 7.41],
  [29.17, 3.7, 7.29, 8.8], [63.19, 3.7, 7.64, 8.33], [70.83, 5.56, 10.76, 9.72], [18.06, 6.94, 10.42, 10.19], [64.93, 11.57, 5.56, 6.02], [29.51, 12.04, 5.56, 6.02],
  [77.43, 13.43, 10.76, 10.65], [67.36, 16.2, 9.38, 8.8], [17.01, 17.13, 5.9, 6.02], [23.61, 17.13, 9.38, 8.8], [12.5, 20.83, 7.64, 7.87], [72.22, 24.54, 9.38, 8.8],
  [30.21, 26.39, 5.9, 6.48], [64.58, 26.39, 5.9, 6.48], [20.83, 27.31, 8.68, 8.8], [29.86, 31.94, 6.6, 7.87], [66.32, 31.94, 7.29, 7.87]
];

/** The part of the eyelid picture that belongs to one eye, as a style. */
export const lidStyle = ([x, y, w, h]) =>
  `left:${x}%;top:${y}%;width:${w}%;height:${h}%;background-size:${(1e4 / w).toFixed(2)}% ${(1e4 / h).toFixed(2)}%;background-position:${(x / (100 - w) * 100).toFixed(3)}% ${(y / (100 - h) * 100).toFixed(3)}%`;

/** Bring the picture in `scene` to life; `button` is what makes all the eyes look. */
export function wakeThrone(scene, button) {
  if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // A picture that breaks off on the way, or never comes, is asked for again
  const picture = (src, tries = 4) => new Promise((done, fail) => {
    const i = new Image();
    const late = setTimeout(() => i.onerror(), 9000);
    i.onload = () => { clearTimeout(late); done(i); };
    i.onerror = () => {
      clearTimeout(late);
      i.onload = i.onerror = null;
      if (tries > 1) setTimeout(() => picture(src, tries - 1).then(done, fail), 1200); else fail(new Error('no picture'));
    };
    i.src = src;
  });
  Promise.all([picture(LIDS), picture(STARE)]).then(([, stare]) => {
    stare.className = 'throne-stare';
    stare.alt = '';
    const lids = EYES.map(eye => Object.assign(document.createElement('i'), { className: 'throne-lid', style: `background-image:url(${LIDS});${lidStyle(eye)}` }));
    scene.querySelector('img').after(stare, ...lids);

    let seen = false, called = false, staring = false, turn = 0;
    const timers = new Set();
    const wait = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
    const awake = () => seen && !document.hidden;
    const shut = (lid, ms) => { lid.classList.add('is-shut'); wait(() => lid.classList.remove('is-shut'), ms); };
    const blink = () => {
      if (!staring) shut(lids[1 + Math.floor(Math.random() * (lids.length - 1))], 130 + Math.random() * 190);
      wait(blink, 160 + Math.random() * 620);
    };
    const hero = () => { if (!staring) shut(lids[0], 170); wait(hero, 3800 + Math.random() * 4200); };
    // Every eye closes at once. When they open again, they are looking at you
    const look = on => {
      if (on === staring) return;
      staring = on;
      const mine = ++turn;
      scene.classList.add('is-shut');
      wait(() => {
        if (mine !== turn) return;
        scene.classList.toggle('is-staring', on);
        scene.classList.remove('is-shut');
      }, on ? 420 : 200);
    };
    const gaze = () => {
      wait(() => { look(true); wait(() => { if (!called) look(false); }, 2600); gaze(); }, 17000 + Math.random() * 9000);
    };
    const rest = () => { // nobody is looking, so nothing moves
      timers.forEach(clearTimeout);
      timers.clear();
      turn += 1;
      staring = false;
      scene.classList.remove('is-shut', 'is-staring', 'is-awake');
      lids.forEach(lid => lid.classList.remove('is-shut'));
    };
    const change = () => {
      rest();
      if (!awake()) return;
      scene.classList.add('is-awake');
      blink(); hero(); gaze();
    };
    new IntersectionObserver(([entry]) => { if (entry.isIntersecting !== seen) { seen = entry.isIntersecting; change(); } }, { threshold: 0.15 }).observe(scene);
    document.addEventListener('visibilitychange', change);
    const call = on => { called = on; if (awake()) look(on); };
    button?.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') call(true); });
    button?.addEventListener('pointerleave', () => { if (called) call(false); });
    scene.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const r = scene.getBoundingClientRect();
      scene.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
      scene.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    scene.addEventListener('pointerleave', () => { scene.style.setProperty('--px', 0); scene.style.setProperty('--py', 0); });
  }).catch(() => {}); // without the other pictures the first one simply stays still
}
