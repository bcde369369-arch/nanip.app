// The engine pages of the player among the great houses: the work and the grudges, and the player's own money.
import { CHAEBOL_RULES, FIRMS } from './core/chaebol.js?v=1.2.0';
import { HOUSE_TRIAL, STYLES, WAYS_OUT, intrigueTrial, marketTrial, paybackOf, tradeSums } from './core/houseTrial.js?v=1.0.0';
import { GRUDGE, SECRET, WORK, WORKS } from './core/intrigue.js?v=1.1.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { SOUL_SIZES } from './core/soulBinding.js?v=1.28.0';
import { FUND, MARKET, MOVES, OWN, TRADES, shareText } from './core/venture.js?v=1.0.0';
import { recordHtml } from './earthPanel.js?v=1.52.0';
import { esc, flowHtml, options, percent, signed, tableHtml } from './heartCalcPanel.js?v=1.35.0';

/** How the three engines of the houses lead into one another. Stands on top of all three pages. */
export const CHAIN = ['세 알고리즘이 이어지는 순서', [['1단계 · 재벌이 싸운다', '인수전, 빚, 후계 다툼'], ['징조가 보인다', '큰일 며칠 전에 소식이 온다'], ['2단계 · 끼어든다', '일을 맡거나 비밀을 쓴다'], ['3단계 · 돈을 넣는다', '주식, 내 회사, 한쪽에 대는 돈'], ['판이 바뀐다', '회사와 후계자의 주인이 달라진다'], ['돌아온다', '원한이나 이익']]];
const C = CHAEBOL_RULES;
const once = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const rate = n => `${signed(Math.round(n * 100))}%`;
const MOVE_NAMES = { rumour: '인수 소문', won: '인수 성공', held: '인수 실패', seized: '빚에 뺏김', betrayed: '동맹의 배신', spite: '후계 뒤끝', due: '빚 갚을 날이 다가옴', paid: '빚을 갚음', loan: '돈을 빌림', ill: '총수가 쓰러짐', quarrel: '후계 다툼', crowned: '새 총수', pact: '동맹', broken: '동맹이 깨짐', cut: '본사 도시가 넘어감', smear: '나쁜 기사', probe: '장부 조사', deal: '거래', begged: '마지막 회사를 지킴', fall: '재벌의 몰락' };

const PAGES = {
  intrigue: {
    title: '재벌 2단계 · 암투와 원한 엔진',
    about: '플레이어가 재벌의 일을 맡거나 묶은 영혼의 비밀을 써서 판을 바꿉니다. 손해를 본 집은 원한을 품고, 원한은 징조가 먼저 나온 뒤에 돌아옵니다.',
    flows: [
      ['일을 맡는 길', [['제안', `다툼이 있으면 ${WORK.EVERY}일에 한 번 일이 온다`], ['두 걸음', `찾고, 손에 넣는다. ${WORK.DAYS}일 안에`], ['누구에게', '맡긴 집, 상대 집, 신문사'], ['판이 바뀐다', `인수 확률 ${percent(WORK.PUSH)}, 도운 후계자가 이길 확률 ${percent(C.BACKED)}`]]],
      ['원한이 돌아오는 길', [['원한', '손해를 본 집에 쌓인다'], ['징조', `${GRUDGE.SIGN}이 넘으면 길 건너에 차가 선다`], [`${GRUDGE.SIGN_HOURS}시간 뒤부터`, '해결사가 올 수 있다'], ['끝', '물리치거나, 돈을 내거나, 잃는다'], ['식는다', `날마다 ${GRUDGE.DAY}씩`]]]
    ],
    note: `재벌의 일을 모두 맡아 늘 같은 방식으로 끝내는 사람을 게임과 똑같은 규칙으로 돌립니다. ${moneyText(HOUSE_TRIAL.gold)}으로 시작하고, 하루에 두 번까지 시도하고, 해결사는 하루에 ${HOUSE_TRIAL.checks}번까지 마주칠 수 있습니다. 비밀은 쓰지 않습니다. 실제 게임에는 아무 영향이 없고 AI 비용도 들지 않습니다.`,
    field: `<label><span>일이 성공할 확률</span><select name="skill">${options([['40', '40% (서툰 때)'], ['60', '60% (보통)'], ['80', '80% (능숙한 때)']], String(HOUSE_TRIAL.skill))}</select></label>`,
    tables: () => tableHtml('플레이어의 일', ['일', '보수', '하는 일'], Object.values(WORKS).map(w => [w.name, `${moneyText(w.pay * 0.8)} ~ ${moneyText(w.pay * 1.3)}`, w.steps.map(s => `${s.stat}`).join(' → ')]))
      + tableHtml('보수와 원한의 규칙', ['규칙', '값'], [['본사 도시에서 맡으면', `보수 ${WORK.HOME}배`], ['두 번 넘게 도운 집', `보수 ${WORK.KNOWN}배`], ['상대에게 팔면', `보수 ${WORK.SELL}배, 맡긴 집의 원한 ${signed(GRUDGE.SOLD)}`], ['끝내면', `상대 집의 원한 ${signed(GRUDGE.HURT)}`], ['원한이 식는 빠르기', `하루 -${GRUDGE.DAY}`], ['계좌가 묶이는 선', `원한 ${GRUDGE.FREEZE}, 가진 돈의 ${percent(GRUDGE.FROZEN)}`], ['해결사에게 지면', `가진 돈의 ${percent(GRUDGE.GOLD)}`]])
      + tableHtml('영혼이 비밀을 알 확률', ['영혼', '확률', '입을 다무는 값'], Object.entries(SECRET.KNOWS).map(([id, p]) => [SOUL_SIZES[id].name, percent(p), `${moneyText(SECRET.WORTH[id] * 0.9)} ~ ${moneyText(SECRET.WORTH[id] * 1.2)}`]))
  },
  market: {
    title: '재벌 3단계 · 내 돈의 시장 엔진',
    about: '플레이어의 돈으로 주식과 작은 회사를 사고, 세상에 돈을 댑니다. 값은 뽑기가 아니라 재벌의 자금과 평판, 벌어진 일로만 바뀝니다.',
    flows: [
      ['주식 값이 정해지는 길', [['회사의 바탕값', `한 주에 ${shareText(MARKET.BASE[0])}~${shareText(MARKET.BASE[1])}`], ['주인의 형편', '자금과 평판이 좋으면 비싸다'], ['벌어진 일', '그날 크게 오르내린다'], ['가라앉음', `날마다 ${percent(MARKET.CALM)}씩 제자리로`]]],
      ['내 회사를 노리는 길', [['벌이', '날마다 돈이 들어온다'], ['매각 요구서', '원한이 가장 큰 집에서 온다'], [`${OWN.SQUEEZE_DAYS}일 안`, '따지거나, 돈을 주거나, 판다'], ['답이 없으면', `${OWN.SHUT_DAYS}일 동안 문을 닫는다`]]]
    ],
    note: '같은 세계에서 주식을 사는 방법만 바꾸어 견줍니다. 누가 주식을 샀는지는 값에 영향을 주지 않습니다. 실제 게임에는 아무 영향이 없고 AI 비용도 들지 않습니다.',
    field: `<label><span>한 번에 넣는 돈</span><select name="sum">${options(MARKET.SUMS.map(n => [String(n), moneyText(n)]), String(HOUSE_TRIAL.sum))}</select></label>`,
    tables: () => tableHtml('작은 회사가 본전을 찾는 날', ['회사', '값', '하루 벌이', '되팔 때 본전', '안 팔고 본전', '좋은 점'], Object.entries(TRADES).map(([id, t]) => { const p = paybackOf(id); return [t.name, moneyText(t.price), t.day ? moneyText(t.day) : '-', p ? `${p.resale}일` : '-', p ? `${p.whole}일` : '-', t.gift]; }))
      + tableHtml('일이 생기면 주식 값이 바뀌는 폭', ['일', '바뀌는 폭'], Object.entries(MOVES).map(([kind, m]) => [MOVE_NAMES[kind], [['firm', '그 회사'], ['a', '움직인 집'], ['b', '당한 집']].filter(([k]) => m[k]).map(([k, name]) => `${name} ${signed(Math.round((m[k] - 1) * 100))}%`).join(', ')]))
      + tableHtml('내 돈의 규칙', ['규칙', '값'], [['주식을 팔 때 내는 돈', percent(MARKET.FEE)], ['한 회사에 넣을 수 있는 돈', moneyText(MARKET.MOST)], ['뛴 값이 가라앉는 빠르기', `하루 ${percent(MARKET.CALM)}`], ['내 회사 되팔기', `산 값의 ${percent(OWN.RESALE)}`], ['매각 요구서에 답할 날', `${OWN.SQUEEZE_DAYS}일. 넘기면 ${OWN.SHUT_DAYS}일 휴업`], ['방어선에 대는 돈', `${moneyText(FUND.LINE)}에 버틸 확률 ±${percent(FUND.HOLD)}`], ['인수전에 대는 돈', `${moneyText(FUND.BACK)}에 이길 확률 +${percent(FUND.PUSH)}`], ['재건에 대는 돈', `${moneyText(FUND.HOME)}에 세계 안정 ${signed(FUND.STABLE)}`]])
  }
};

function intrigueHtml(opts) {
  const trials = Object.keys(WAYS_OUT).map(way => intrigueTrial({ ...opts, way }));
  return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['손에 넣은 것을', '번 돈', '끝낸 일', '그르친 일', '해결사', '빼앗긴 돈', '가장 큰 원한'], trials.map(t => [WAYS_OUT[t.way], moneyText(t.earned), `${t.counts.done}번`, `${t.counts.failed}번`, `${t.counts.men}번`, moneyText(t.counts.taken), Math.max(...t.days.map(d => d.grudge))]))
    + trials.map(t => `<details><summary>${WAYS_OUT[t.way]}: 날마다의 기록</summary>${t.log.length ? recordHtml(t.log, esc) : '<p class="field-help">아무 일도 맡지 못했습니다.</p>'}${tableHtml('돈과 원한', ['날', '가진 돈', '가장 큰 원한'], t.days.map(d => [`${d.day}일째`, moneyText(d.gold), d.grudge]))}</details>`).join('');
}
const styleTable = (caption, trades, sum) => { const sums = tradeSums(trades); return tableHtml(caption, ['사는 방법', '산 횟수', '평균', '손해 볼 확률', '가장 좋을 때', '가장 나쁠 때'], Object.entries(STYLES).map(([id, name]) => { const s = sums[id]; return s.count ? [name, `${s.count}번`, `${rate(s.mean)} (${moneyText(s.mean * sum)})`, percent(s.lost), rate(s.best), rate(s.worst)] : [name, '0번', '-', '-', '-', '-']; })); };
function marketHtml(opts) {
  const { trades } = marketTrial(opts);
  return styleTable(`이 세계에서 ${opts.days}일 동안`, trades, opts.sum)
    + `<details><summary>사고판 기록 ${trades.length}</summary>${trades.length ? tableHtml('사고판 기록', ['산 날', '회사', '방법', '산 값', '판 값', '남은 돈'], trades.map(t => [`${t.day}일째`, FIRMS[t.firm].name, STYLES[t.style], shareText(t.price), `${shareText(t.sell)} (${t.end}일째)`, moneyText(t.gain)])) : ''}</details>`;
}

/** Opens the page of 'intrigue' or 'market'. */
export function openMoneyTrial(root, titleBox, kind) {
  const page = PAGES[kind];
  titleBox.textContent = page.title;
  root.innerHTML = `<p class="field-help">${page.about} 모든 숫자는 게임의 규칙에서 바로 읽어 옵니다.</p>
    ${[CHAIN, ...page.flows].map(flowHtml).join('')}
    <h4>세계 돌려 보기</h4><p class="field-help">${page.note}</p>
    <form class="hc-form"><fieldset data-shared><legend>조건</legend>
      <label><span>세계 번호</span><input type="number" name="number" value="${HOUSE_TRIAL.number}" min="1" max="9999" inputmode="numeric"></label>
      <label><span>지날 날</span><select name="days">${options([['10', '10일'], ['20', '20일'], ['30', '30일'], ['60', '60일']], String(HOUSE_TRIAL.days))}</select></label>
      ${page.field}<button type="button" class="btn btn-secondary" data-another>다른 세계 보기</button></fieldset></form>
    <div class="lv-result" aria-live="polite"></div><div class="lv-average"></div>
    <h4>규칙의 숫자</h4>${page.tables()}`;
  const form = root.querySelector('form');
  const result = root.querySelector('.lv-result');
  const average = root.querySelector('.lv-average');
  let turn = 0;

  /** The other worlds one at a time, so that the page never stands still. */
  function others(opts, mine, number = 1, all = []) {
    if (mine !== turn || !average.isConnected) return;
    if (number <= HOUSE_TRIAL.worlds) {
      average.innerHTML = `<p class="field-help">다른 세계를 돌려 보는 중입니다. ${number}/${HOUSE_TRIAL.worlds}</p>`;
      setTimeout(() => {
        if (mine !== turn) return;
        const one = kind === 'market' ? marketTrial({ ...opts, number }).trades : Object.keys(WAYS_OUT).map(way => intrigueTrial({ ...opts, number, way }));
        others(opts, mine, number + 1, [...all, one]);
      }, 20);
      return;
    }
    const caption = `다른 세계 ${HOUSE_TRIAL.worlds}개를 합쳐 (${opts.days}일)`;
    if (kind === 'market') { average.innerHTML = styleTable(caption, all.flat(), opts.sum); return; }
    average.innerHTML = tableHtml(`${caption} 평균`, ['손에 넣은 것을', '번 돈', '끝낸 일', '해결사', '빼앗긴 돈'], Object.keys(WAYS_OUT).map((way, i) => {
      const mean = of => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
      return [WAYS_OUT[way], moneyText(mean(t => t.earned)), `${once(mean(t => t.counts.done))}번`, `${once(mean(t => t.counts.men))}번`, moneyText(mean(t => t.counts.taken))];
    })) + '<p class="field-help">신문사에 보내면 돈은 벌지 못하지만, 세상이 나를 좋게 기억합니다.</p>';
  }
  function run() {
    const number = form.elements.number.value = Math.min(9999, Math.max(1, Math.round(Number(form.elements.number.value) || 1)));
    const opts = { number, days: Number(form.elements.days.value), ...(kind === 'market' ? { sum: Number(form.elements.sum.value) } : { skill: Number(form.elements.skill.value) }) };
    result.innerHTML = kind === 'market' ? marketHtml(opts) : intrigueHtml(opts);
    turn += 1;
    others(opts, turn);
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', run);
  form.querySelector('[data-another]').addEventListener('click', () => { form.elements.number.value = 1 + Number(form.elements.number.value) % 9999; run(); });
  run();
}
