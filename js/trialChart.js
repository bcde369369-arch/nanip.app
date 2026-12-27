// A small line chart for the engine pages: some lines over the days, each named at its end, with the numbers under the finger.
const W = 640, H = 240, LEFT = 42, RIGHT = 104, TOP = 16, LOW = 24;

/** days: [{ day, … }], series: [{ id, label, color, of(day) }]. The numbers also stand in a table below, where the page puts it. */
export function lineChart(days, series, label) {
  const most = Math.max(5, ...days.flatMap(d => series.map(s => s.of(d))));
  const top = Math.ceil(most / 5) * 5;
  const x = i => LEFT + (days.length > 1 ? i / (days.length - 1) : 0) * (W - LEFT - RIGHT);
  const y = n => TOP + (1 - n / top) * (H - TOP - LOW);
  const ends = series.map(s => ({ s, at: y(s.of(days.at(-1))) })).sort((a, b) => a.at - b.at);
  ends.forEach((e, i) => { if (i) e.at = Math.max(e.at, ends[i - 1].at + 22); });
  const push = Math.max(0, ends.at(-1).at - (H - LOW));
  return `<figure class="lv-chart" data-line-chart><figcaption>${series.map(s => `<span class="tc-key" style="--c:${s.color}">${s.label}</span>`).join('')}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}. 숫자는 아래 표에 있습니다.">
    ${[0, top / 2, top].map(n => `<line class="lv-grid" x1="${LEFT}" x2="${W - RIGHT}" y1="${y(n)}" y2="${y(n)}"/><text x="${LEFT - 6}" y="${y(n) + 4}" text-anchor="end">${Math.round(n)}</text>`).join('')}
    ${[...new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])].map(i => `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${days[i].day}일</text>`).join('')}
    ${series.map(s => `<path class="lv-line" style="stroke:${s.color}" d="${days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(s.of(d)).toFixed(1)}`).join('')}"/>`).join('')}
    ${ends.map(e => `<text x="${W - RIGHT + 8}" y="${e.at - push + 4}">${e.s.label}</text>`).join('')}
    <line class="lv-hair" y1="${TOP}" y2="${H - LOW}" hidden/></svg><div class="lv-tip" hidden></div></figure>`;
}
/** Makes the chart inside `root` answer to the pointer. */
export function wakeChart(root, days, series) {
  const figure = root.querySelector('[data-line-chart]');
  if (!figure) return;
  const [svg, hair, tip] = ['svg', '.lv-hair', '.lv-tip'].map(q => figure.querySelector(q));
  const show = event => {
    const box = svg.getBoundingClientRect();
    const part = ((event.clientX - box.left) / box.width * W - LEFT) / (W - LEFT - RIGHT);
    const i = Math.min(days.length - 1, Math.max(0, Math.round(part * (days.length - 1))));
    const at = LEFT + (days.length > 1 ? i / (days.length - 1) : 0) * (W - LEFT - RIGHT);
    hair.setAttribute('x1', at); hair.setAttribute('x2', at); hair.removeAttribute('hidden');
    tip.innerHTML = `${days[i].day}일째<br>${series.map(s => `<span class="tc-key" style="--c:${s.color}"><b>${s.of(days[i])}</b> ${s.label}</span>`).join('<br>')}`;
    tip.hidden = false;
    tip.style.left = `${Math.min(box.width - tip.offsetWidth, Math.max(0, at / W * box.width + 10))}px`;
  };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', () => { hair.setAttribute('hidden', ''); tip.hidden = true; });
}
