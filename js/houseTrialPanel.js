// The engine pages of the player among the great houses: the work and the grudges, and the player's own money.
import { CHAEBOL_RULES, FIRMS } from './core/chaebol.js?v=1.9.0';
import { HOUSE_TRIAL, STYLES, WAYS_OUT, intrigueTrial, marketTrial, paybackOf, tradeSums } from './core/houseTrial.js?v=1.96.0';
import { ALLY } from './core/houseAlly.js?v=1.21.0';
import { ALLY_TRIAL, FRIENDS, GROUP_TRIAL, HEADS, groupTrial } from './core/groupTrial.js?v=1.83.0';
import { GROUP, POLICIES, RISES } from './core/ownHouse.js?v=1.23.0';
import { chanceAt } from './core/sectTrial.js?v=1.85.0';
import { GRUDGE, SECRET, WORK, WORKS } from './core/intrigue.js?v=1.26.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { SOUL_SIZES } from './core/soulBinding.js?v=1.49.0';
import { FUND, MARKET, MOVES, OWN, TRADES, shareText } from './core/venture.js?v=1.29.0';
import { logHtml, openTrialPage } from './trialPage.js?v=1.114.0';
import { options, percent, signed, tableHtml } from './heartCalcPanel.js?v=1.127.0';

/** How the three engines of the houses lead into one another. Stands on top of all three pages. */
export const CHAIN = ['네 알고리즘이 이어지는 순서', [['1단계 · 재벌이 싸운다', '인수전, 빚, 후계 다툼'], ['징조가 보인다', '큰일 며칠 전에 소식이 온다'], ['2단계 · 끼어든다', '일을 맡거나 비밀을 쓴다'], ['3단계 · 돈을 넣는다', '주식, 내 회사, 한쪽에 대는 돈'], ['4단계 · 재벌이 된다', '그룹을 세우고 회사를 가져온다'], ['판이 바뀐다', '회사와 후계자의 주인이 달라진다'], ['돌아온다', '원한이나 이익']]];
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
    note: `재벌의 일을 모두 맡아 늘 같은 방식으로 끝내는 사람을 게임과 똑같은 규칙으로 돌립니다. ${moneyText(HOUSE_TRIAL.gold)}으로 시작하고, 하루에 두 번까지 시도하고, 해결사는 하루에 ${HOUSE_TRIAL.checks}번까지 마주칠 수 있습니다. 비밀은 쓰지 않습니다.`,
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
    note: '같은 세계에서 주식을 사는 방법만 바꾸어 견줍니다. 누가 주식을 샀는지는 값에 영향을 주지 않습니다.',
    field: `<label><span>한 번에 넣는 돈</span><select name="sum">${options(MARKET.SUMS.map(n => [String(n), moneyText(n)]), String(HOUSE_TRIAL.sum))}</select></label>`,
    tables: () => tableHtml('작은 회사가 본전을 찾는 날', ['회사', '값', '하루 벌이', '되팔 때 본전', '안 팔고 본전', '좋은 점'], Object.entries(TRADES).map(([id, t]) => { const p = paybackOf(id); return [t.name, moneyText(t.price), t.day ? moneyText(t.day) : '-', p ? `${p.resale}일` : '-', p ? `${p.whole}일` : '-', t.gift]; }))
      + tableHtml('일이 생기면 주식 값이 바뀌는 폭', ['일', '바뀌는 폭'], Object.entries(MOVES).map(([kind, m]) => [MOVE_NAMES[kind], [['firm', '그 회사'], ['a', '움직인 집'], ['b', '당한 집']].filter(([k]) => m[k]).map(([k, name]) => `${name} ${signed(Math.round((m[k] - 1) * 100))}%`).join(', ')]))
      + tableHtml('내 돈의 규칙', ['규칙', '값'], [['주식을 팔 때 내는 돈', percent(MARKET.FEE)], ['한 회사에 넣을 수 있는 돈', moneyText(MARKET.MOST)], ['뛴 값이 가라앉는 빠르기', `하루 ${percent(MARKET.CALM)}`], ['내 회사 되팔기', `산 값의 ${percent(OWN.RESALE)}`], ['매각 요구서에 답할 날', `${OWN.SQUEEZE_DAYS}일. 넘기면 ${OWN.SHUT_DAYS}일 휴업`], ['방어선에 대는 돈', `${moneyText(FUND.LINE)}에 버틸 확률 ±${percent(FUND.HOLD)}`], ['인수전에 대는 돈', `${moneyText(FUND.BACK)}에 이길 확률 +${percent(FUND.PUSH)}`], ['재건에 대는 돈', `${moneyText(FUND.HOME)}에 세계 안정 ${signed(FUND.STABLE)}`]])
  }
};

function intrigueHtml(opts) {
  const trials = intrigueOf(opts);
  return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['손에 넣은 것을', '번 돈', '끝낸 일', '그르친 일', '해결사', '빼앗긴 돈', '가장 큰 원한'], trials.map(t => [WAYS_OUT[t.way], moneyText(t.earned), `${t.counts.done}번`, `${t.counts.failed}번`, `${t.counts.men}번`, moneyText(t.counts.taken), Math.max(...t.days.map(d => d.grudge))]))
    + trials.map(t => logHtml(`${WAYS_OUT[t.way]}: 날마다의 기록`, t.log, tableHtml('돈과 원한', ['날', '가진 돈', '가장 큰 원한'], t.days.map(d => [`${d.day}일째`, moneyText(d.gold), d.grudge])), '아무 일도 맡지 못했습니다.')).join('');
}
const styleTable = (caption, trades, sum) => { const sums = tradeSums(trades); return tableHtml(caption, ['사는 방법', '산 횟수', '평균', '손해 볼 확률', '가장 좋을 때', '가장 나쁠 때'], Object.entries(STYLES).map(([id, name]) => { const s = sums[id]; return s.count ? [name, `${s.count}번`, `${rate(s.mean)} (${moneyText(s.mean * sum)})`, percent(s.lost), rate(s.best), rate(s.worst)] : [name, '0번', '-', '-', '-', '-']; })); };
function marketHtml(opts) {
  const { trades } = marketTrial(opts);
  return styleTable(`이 세계에서 ${opts.days}일 동안`, trades, opts.sum)
    + `<details><summary>사고판 기록 ${trades.length}</summary>${trades.length ? tableHtml('사고판 기록', ['산 날', '회사', '방법', '산 값', '판 값', '남은 돈'], trades.map(t => [`${t.day}일째`, FIRMS[t.firm].name, STYLES[t.style], shareText(t.price), `${shareText(t.sell)} (${t.end}일째)`, moneyText(t.gain)])) : ''}</details>`;
}

const intrigueOf = opts => Object.keys(WAYS_OUT).map(way => intrigueTrial({ ...opts, way }));
const captionOf = opts => `다른 세계 ${HOUSE_TRIAL.worlds}개를 합쳐 (${opts.days}일)`;
Object.assign(PAGES.intrigue, {
  read: e => ({ skill: Number(e.skill.value) }), result: intrigueHtml, one: intrigueOf,
  average: (all, opts) => tableHtml(`${captionOf(opts)} 평균`, ['손에 넣은 것을', '번 돈', '끝낸 일', '해결사', '빼앗긴 돈'], Object.keys(WAYS_OUT).map((way, i) => {
    const mean = of => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
    return [WAYS_OUT[way], moneyText(mean(t => t.earned)), `${once(mean(t => t.counts.done))}번`, `${once(mean(t => t.counts.men))}번`, moneyText(mean(t => t.counts.taken))];
  })) + '<p class="field-help">신문사에 보내면 돈은 벌지 못하지만, 세상이 나를 좋게 기억합니다.</p>'
});
Object.assign(PAGES.market, {
  read: e => ({ sum: Number(e.sum.value) }), result: marketHtml, one: opts => marketTrial(opts).trades,
  average: (all, opts) => styleTable(captionOf(opts), all.flat(), opts.sum)
});

const KINDS = Object.values(GROUP.KINDS);
const headsOf = opts => Object.keys(HEADS).map(head => groupTrial({ ...opts, head }));
const rankText = n => (n ? `${n}위` : '순위 밖');
PAGES.group = {
  title: '재벌 4단계 · 재벌이 되는 길 엔진',
  about: '플레이어가 작은 회사를 묶어 그룹을 세우고, 재벌의 회사를 가져오고, 되찾으러 온 집을 막습니다. 인수의 마지막은 뽑기가 아니라 주사위 판정이고, 실패해도 돈의 대부분이 돌아옵니다.',
  flows: [
    ['회사를 가져오는 길', [['그룹', `작은 회사 ${GROUP.SHOPS}곳과 ${moneyText(GROUP.FEE)}`], ['알린다', '돈을 묶어 둔다. 가진 주식만큼 싸다'], [`${GROUP.READY}일 뒤`, '주주들이 모인다'], ['표를 얻는다', '앞에 서서 말하거나 약점을 쓴다'], ['내 회사', `실패하면 ${percent(GROUP.BACK)}가 돌아온다`]]],
    ['되찾으러 오는 길', [['원한', '가장 큰 원한을 품은 집'], ['징조', '누군가 주식을 모은다'], [`${GROUP.RAID_DAYS}일 안`, '모으거나, 부르거나, 돈을 쓰거나, 넘긴다'], ['답이 없으면', `넘어가고 값의 ${percent(GROUP.LEFT)}만 받는다`]]]
  ],
  note: `정한 돈을 들고 시작해, 다른 돈벌이 없이 회사만 늘리는 다섯 종류의 사람을 게임과 똑같은 규칙으로 돌립니다. 가진 돈으로 살 수 있는 회사 가운데 가장 얻기 쉬운 것부터 노립니다.`,
  field: `<label><span>목표값 14를 넘을 확률</span><select name="skill">${options([['40', '40% (서툰 때)'], ['60', '60% (보통)'], ['80', '80% (능숙한 때)']], String(GROUP_TRIAL.skill))}</select></label><label><span>처음 가진 돈</span><select name="gold">${options([['50000', '5억 원'], ['100000', '10억 원'], ['200000', '20억 원'], ['500000', '50억 원']], String(GROUP_TRIAL.gold))}</select></label>`,
  tables: () => tableHtml('회사의 값과 벌이', ['회사', '값', '하루 벌이', '본전을 찾는 날', '목표값', '한 번에 성공할 확률'], KINDS.map(k => [k.name, moneyText(k.cost), moneyText(k.day), `${Math.ceil(k.cost / k.day)}일`, GROUP.DC + k.dc, percent(chanceAt(GROUP_TRIAL.skill, GROUP.DC + k.dc))]))
    + tableHtml('목표값이 낮아지는 때', ['그 집의 형편', '낮아지는 값'], [['총수가 쓰러졌거나 후계 다툼 중', `-${GROUP.ILL}`], ['돈이 말랐다', `-${GROUP.POOR}`], ['본사 도시를 잃었다', `-${GROUP.CUT}`], ['다른 집도 그 회사를 노린다', `-${GROUP.SOUGHT}`], ['내 그룹의 평판', `${GROUP.FAMED}마다 -1, 많아야 -${GROUP.FAMED_MOST}`], ['약점을 쓴다', `-${GROUP.DIRTY}. 평판 ${GROUP.WON.dirty}, 원한 +${GROUP.GRUDGE.dirty}`]])
    + tableHtml('세 가지 방침', ['방침', '벌이', `${GROUP.EVERY}일마다`, '세상이 보는 눈'], Object.values(POLICIES).map(p => [p.name, percent(p.rate), p.stability ? `세계 안정 ${signed(p.stability)}, 평판 ${signed(p.fame)}` : '-', { savior: '구원자', conqueror: '정복자', watcher: '방관자' }[p.way]]))
    + tableHtml('순위의 자리', ['자리', '평판'], RISES.map(r => [r.name, signed(r.fame)])),
  read: e => ({ skill: Number(e.skill.value), gold: Number(e.gold.value) }), one: headsOf,
  result: opts => {
    const trials = headsOf(opts);
    return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['어떤 사람', '세계 순위', '계열사', '가진 돈', '인수 성공', '인수 실패', '공격을 막음', '평판', '세계 안정'], trials.map(t => [HEADS[t.head].name, rankText(t.rank), `${t.firms.length}곳`, moneyText(t.gold), `${t.counts.won}번`, `${t.counts.lost}번`, `${t.counts.held}/${t.counts.raids}`, t.fame, signed(Math.round(t.stability))]))
      + trials.map(t => logHtml(`${HEADS[t.head].name}: 날마다의 기록`, t.log, '', '아무 회사도 사지 못했습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`다른 세계 ${GROUP_TRIAL.worlds}개를 합쳐 (${opts.days}일) 평균`, ['어떤 사람', '계열사', '가진 돈', '100위 안에 든 세계', '10위 안에 든 세계', '세계 안정'], Object.keys(HEADS).map((head, i) => {
    const mean = of => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
    const within = n => `${all.filter(w => w[i].days.some(d => d.rank && d.rank <= n)).length}/${all.length}`;
    return [HEADS[head].name, `${once(mean(t => t.firms.length))}곳`, moneyText(Math.round(mean(t => t.gold))), within(100), within(10), signed(Math.round(mean(t => t.stability)))];
  }))
};

const friendsOf = opts => Object.keys(FRIENDS).map(friends => groupTrial({ ...opts, friends }));
PAGES.ally = {
  title: '재벌 동맹 엔진',
  about: '플레이어의 그룹이 재벌과 손을 잡고, 부탁을 주고받고, 함께 막고, 헤어집니다. 신뢰는 늘 숫자로 보이고, 배신은 며칠 전에 징조가 먼저 나옵니다.',
  flows: [
    ['손을 잡는 길', [['회사 하나', '재벌에게서 가져온 회사가 있어야 한다'], ['만난다', '형편에 따라 목표값이 다르다'], ['맺는다', `신뢰 ${ALLY.START}. 그 집의 원수가 나를 미워한다`], ['부탁', '함께 막기, 돈 빌려주기, 원수 흔들기'], ['함께 막는다', `신뢰 ${ALLY.CALL} 이상이면 한 번에 막는다`]]],
    ['멀어지는 길', [['신뢰가 준다', '거절, 침묵, 돈만 보는 방침'], [`${ALLY.COLD} 이하`, '식은 찻잔'], [`${ALLY.TURN}일 안`, '찾아가 돌리거나 먼저 끝낸다'], ['등을 돌린다', `내 회사를 노린다. 지키는 목표값 +${ALLY.INSIDE}`]]]
  ],
  note: '사람에게 쓰는 방침의 그룹 하나를 네 가지 방법으로 돌립니다. 손잡을 집은 늘 가장 쉬운 곳부터 찾아갑니다. ‘가진 돈’에는 회사와 빌려준 돈이 들어 있지 않습니다.',
  field: PAGES.group.field,
  tables: () => tableHtml('집의 크기에 따라', ['집', '약속할 때', '거래로 하루', '부탁 한 번', '목표값'], Object.values(ALLY.KINDS).map(k => [k.name, moneyText(k.gift), moneyText(k.trade), moneyText(k.help), ALLY.DC + k.dc]))
    + tableHtml('목표값이 바뀌는 때', ['형편', '값'], [['일을 도와준 적이 있다', `한 번에 -${ALLY.FAVOUR}, 많아야 -${ALLY.FAVOUR_MOST}`], ['내 그룹의 평판', `${ALLY.FAMED}마다 -1, 많아야 -${ALLY.FAMED_MOST}`], ['맞서는 집이 같다', `-${ALLY.FOE}`], ['돈이 급하다', `-${ALLY.POOR}`], ['내 동맹과 사이가 나쁘다', `+${ALLY.RIVAL}`], ['깨진 약속', `한 번에 +${ALLY.BROKEN}, 많아야 +${ALLY.BROKEN_MOST}`]])
    + tableHtml('신뢰', ['무슨 일', '신뢰'], [['함께 막았다', signed(ALLY.TRUST.guard)], ['돈을 빌려주었다', signed(ALLY.TRUST.loan)], ['원수를 흔들었다', signed(ALLY.TRUST.strike)], ['선물', signed(ALLY.TRUST.gift)], ['찾아가 마음을 돌렸다', signed(ALLY.TRUST.mend)], ['부탁을 거절했다', ALLY.TRUST.no], ['답하지 않았다', ALLY.TRUST.silent], ['총수가 바뀌었다', ALLY.TRUST.heir], ['공격을 막아 달라고 불렀다', ALLY.CALLED], ...Object.entries(ALLY.DRIFT).map(([id, by]) => [`${ALLY.EVERY}일마다 · ${POLICIES[id].name}`, signed(by)])])
    + tableHtml(`동맹이 돕는 만큼 (신뢰 ${ALLY.FIRM} 이상일 때만, 거래도 같다)`, ['믿을 수 있는 동맹', '인수의 목표값', '방어의 목표값'], [1, 2].map(n => [`${n}곳`, `-${ALLY.VOTE[n]}`, `-${ALLY.GUARD[n]}`])),
  read: PAGES.group.read, one: friendsOf,
  result: opts => {
    const trials = friendsOf(opts);
    return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['어떤 사람', '남은 동맹', '계열사', '가진 돈', '들어준 부탁', '불러서 막음', '공격을 막음', '식은 찻잔'], trials.map(t => [FRIENDS[t.friends].name, `${t.allies}곳`, `${t.firms.length}곳`, moneyText(t.gold), `${t.counts.pleas}번`, `${t.counts.called}번`, `${t.counts.held}/${t.counts.raids}`, `${t.counts.turned}번`]))
      + trials.map(t => logHtml(`${FRIENDS[t.friends].name}: 날마다의 기록`, t.log, '', '아무 일도 없었습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`다른 세계 ${ALLY_TRIAL.worlds}개를 합쳐 (${opts.days}일) 평균`, ['어떤 사람', '남은 동맹', '계열사', '가진 돈', '막은 공격', '식은 찻잔'], Object.keys(FRIENDS).map((key, i) => {
    const mean = of => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
    return [FRIENDS[key].name, `${once(mean(t => t.allies))}곳`, `${once(mean(t => t.firms.length))}곳`, moneyText(Math.round(mean(t => t.gold))), `${once(mean(t => t.counts.held))}/${once(mean(t => t.counts.raids))}`, `${once(mean(t => t.counts.turned))}번`];
  }))
};

/** Opens the page of 'intrigue', 'market', 'group' or 'ally'. */
export const openMoneyTrial = (root, titleBox, kind) => openTrialPage(root, titleBox, { ...PAGES[kind], flows: [CHAIN, ...PAGES[kind].flows], trial: { group: GROUP_TRIAL, ally: ALLY_TRIAL }[kind] || HOUSE_TRIAL });
