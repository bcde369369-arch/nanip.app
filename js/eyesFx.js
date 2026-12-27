// The two pictures on the main screen: the eyes in the sky blink one by one, and now and then all of them look at you.
// Of each picture there are three that lie exactly over each other: the one in the page, only the closed eyelids, and all eyes red.

/**
 * Where each eye is: left, top, width, height, in percent of the picture.
 * The first eye is special (the man on the throne, the colossal eye): it shuts for `first.shut` ms, every `first.every` ms or a little more.
 */
export const THRONE = {
  lids: '/assets/throne/lids.webp?v=1',
  stare: '/assets/throne/stare.webp?v=1',
  first: { shut: 170, every: 3800 },
  eyes: [
    [45.14, 22.69, 5.56, 7.41],
    [29.17, 3.7, 7.29, 8.8], [63.19, 3.7, 7.64, 8.33], [70.83, 5.56, 10.76, 9.72], [18.06, 6.94, 10.42, 10.19], [64.93, 11.57, 5.56, 6.02], [29.51, 12.04, 5.56, 6.02],
    [77.43, 13.43, 10.76, 10.65], [67.36, 16.2, 9.38, 8.8], [17.01, 17.13, 5.9, 6.02], [23.61, 17.13, 9.38, 8.8], [12.5, 20.83, 7.64, 7.87], [72.22, 24.54, 9.38, 8.8],
    [30.21, 26.39, 5.9, 6.48], [64.58, 26.39, 5.9, 6.48], [20.83, 27.31, 8.68, 8.8], [29.86, 31.94, 6.6, 7.87], [66.32, 31.94, 7.29, 7.87]
  ]
};

export const SKY = {
  lids: '/assets/lobby/sky-lids.webp?v=1',
  stare: '/assets/lobby/sky-stare.webp?v=1',
  first: { shut: 520, every: 8000 },
  eyes: [
    [56.92, 11.51, 21.21, 33.73], [53.12, 3.57, 6.7, 11.11], [39.73, 17.06, 6.03, 8.33], [83.26, 3.97, 5.58, 8.33], [39.51, 27.38, 6.03, 7.14], [48.66, 17.86, 5.13, 7.14],
    [45.31, 9.13, 4.69, 7.54], [84.6, 21.03, 5.13, 6.75], [89.73, 29.76, 4.91, 6.35], [49.55, 26.19, 4.46, 6.75], [87.72, 12.3, 4.69, 6.35], [43.97, 37.7, 4.46, 6.35],
    [77.9, 33.33, 3.57, 7.14], [67.41, 1.59, 4.02, 5.95], [72.54, 1.98, 4.02, 5.56], [60.94, 5.16, 3.57, 5.16], [92.86, 19.05, 3.79, 4.76], [66.07, 47.22, 3.57, 4.76],
    [82.59, 15.87, 3.12, 5.16], [79.46, 16.27, 2.9, 5.56], [54.24, 20.63, 2.68, 5.95], [91.74, 5.56, 3.12, 4.76], [83.26, 28.17, 3.12, 4.76], [45.76, 32.14, 3.12, 4.76],
    [50.89, 35.32, 2.9, 4.76], [40.4, 8.33, 2.46, 5.56], [80.8, 21.83, 2.9, 4.37], [50.22, 1.98, 2.68, 4.37], [77.23, 2.38, 2.68, 3.97], [46.65, 25.0, 2.68, 3.97],
    [64.96, 7.14, 2.68, 3.57], [95.09, 26.98, 2.68, 3.57], [54.91, 16.27, 2.23, 3.97], [38.62, 9.92, 2.46, 3.57], [85.71, 32.14, 2.01, 3.57], [38.84, 36.51, 2.01, 3.57]
  ]
};

/** The part of the eyelid picture that belongs to one eye, as a style. */
export const lidStyle = ([x, y, w, h]) =>
  `left:${x}%;top:${y}%;width:${w}%;height:${h}%;background-size:${(1e4 / w).toFixed(2)}% ${(1e4 / h).toFixed(2)}%;background-position:${(x / (100 - w) * 100).toFixed(3)}% ${(y / (100 - h) * 100).toFixed(3)}%`;

/** Bring the picture in `scene` to life; `buttons` are what makes all the eyes look. */
export function wakeEyes(scene, { lids: lidPicture, stare: starePicture, first, eyes }, buttons = []) {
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
  Promise.all([picture(lidPicture), picture(starePicture)]).then(([, stare]) => {
    stare.className = 'eyes-stare';
    stare.alt = '';
    const lids = eyes.map(eye => Object.assign(document.createElement('i'), { className: 'eyes-lid', style: `background-image:url(${lidPicture});${lidStyle(eye)}` }));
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
    const hero = () => { if (!staring) shut(lids[0], first.shut); wait(hero, first.every * (1 + Math.random())); };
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
    document.addEventListener('visibilitychange', function hidden() {
      if (scene.isConnected) change(); else document.removeEventListener('visibilitychange', hidden); // the main screen was drawn anew
    });
    const call = on => { called = on; if (awake()) look(on); };
    for (const button of buttons) {
      button?.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') call(true); });
      button?.addEventListener('pointerleave', () => { if (called) call(false); });
    }
    scene.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const r = scene.getBoundingClientRect();
      scene.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
      scene.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    scene.addEventListener('pointerleave', () => { scene.style.setProperty('--px', 0); scene.style.setProperty('--py', 0); });
  }).catch(() => {}); // without the other pictures the first one simply stays still
}
