// The common frame of the engine pages that run a trial: the rules, a form, what one world gives, and the average of ten others.
import { esc, flowHtml, options } from './heartCalcPanel.js?v=1.108.0';
import { recordHtml } from './earthPanel.js?v=1.127.0';

const DAYS = [['10', '10일'], ['20', '20일'], ['30', '30일'], ['60', '60일'], ['120', '120일']];
export const NO_COST = '실제 게임에는 아무 영향이 없고 AI 비용도 들지 않습니다.';
export const selectHtml = (name, label, list, chosen) => `<label><span>${label}</span><select name="${name}">${options(list, String(chosen))}</select></label>`;
export const logHtml = (title, log, more = '', none = '적을 만한 일이 없었습니다.') => `<details><summary>${title}</summary>${log.length ? recordHtml(log, esc) : `<p class="field-help">${none}</p>`}${more}</details>`;

/**
 * page: { title, about, flows, note, field, read(elements), result(options), tables() }, and for one that differs from world to world
 * `trial` { number, days, worlds }, one(options) and average(all, options).
 * `after(box)`: what wakes up in the result once it stands.
 */
export function openTrialPage(root, titleBox, page) {
  const { trial } = page;
  titleBox.textContent = page.title;
  root.innerHTML = `<p class="field-help">${page.about} 모든 숫자는 게임의 규칙에서 바로 읽어 옵니다.</p>
    ${page.flows.map(flowHtml).join('')}
    <h4>${trial ? '세계 돌려 보기' : '돌려 보기'}</h4><p class="field-help">${page.note} ${NO_COST}</p>
    <form class="hc-form"><fieldset data-shared><legend>조건</legend>
      ${trial ? `<label><span>세계 번호</span><input type="number" name="number" value="${trial.number}" min="1" max="9999" inputmode="numeric"></label>${selectHtml('days', '지날 날', DAYS, trial.days)}` : ''}
      ${page.field}${trial ? '<button type="button" class="btn btn-secondary" data-another>다른 세계 보기</button>' : ''}</fieldset></form>
    <div class="lv-result" aria-live="polite"></div><div class="lv-average"></div>
    <h4>규칙의 숫자</h4>${page.tables()}`;
  const form = root.querySelector('form');
  const result = root.querySelector('.lv-result');
  const average = root.querySelector('.lv-average');
  let turn = 0;

  /** The other worlds one at a time, so that the page never stands still. */
  function others(opts, mine, number = 1, all = []) {
    if (mine !== turn || !average.isConnected) return;
    if (number > trial.worlds) { average.innerHTML = page.average(all, opts); return; }
    average.innerHTML = `<p class="field-help">다른 세계를 돌려 보는 중입니다. ${number}/${trial.worlds}</p>`;
    setTimeout(() => { if (mine === turn) others(opts, mine, number + 1, [...all, page.one({ ...opts, number })]); }, 20);
  }
  function run() {
    const { elements } = form;
    let opts = page.read(elements);
    if (trial) {
      const number = elements.number.value = Math.min(9999, Math.max(1, Math.round(Number(elements.number.value) || 1)));
      opts = { ...opts, number, days: Number(elements.days.value) };
    }
    result.innerHTML = page.result(opts);
    page.after?.(result);
    turn += 1;
    if (trial) others(opts, turn);
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', run);
  form.querySelector('[data-another]')?.addEventListener('click', () => { form.elements.number.value = 1 + Number(form.elements.number.value) % 9999; run(); });
  run();
}
