// The engine pages of what the player uses and learns: the three powers, the hidden trade in books, and magic.
import { ERRAND, HUNT } from './core/bookHunt.js?v=1.9.0';
import { BOOK_BACK, BOOK_PRICES, BOOK_SPREAD, LUMPS, RARE, SERVANT_WORTH, TRADE } from './core/bookTrade.js?v=1.7.0';
import { GHOST, drainOf } from './core/ghostPower.js?v=1.0.0';
import { MARKET } from './core/engraving.js?v=1.9.0';
import { MAGIC_RULES as M, SPELLS, SPELL_GRADES } from './core/magic.js?v=1.8.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { BUYERS, MAGES, POWER_TRIAL, RESTS, callingTrial, magicTrial, stayTable, tradeTrial } from './core/powerTrial.js?v=1.88.0';
import { POWERS, POWER_START } from './core/powers.js?v=1.3.0';
import { AWAKE_MOST, SOUL_SIZES } from './core/soulBinding.js?v=1.49.0';
import { percent, signed, tableHtml } from './heartCalcPanel.js?v=1.119.0';
import { logHtml, openTrialPage, selectHtml } from './trialPage.js?v=1.106.0';

const once = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const T = POWER_TRIAL;
const SKILLS = [['40', '40% (서툰 때)'], ['60', '60% (보통)'], ['80', '80% (능숙한 때)']];
const GRADE_NAMES = { low: '하급', mid: '중급', high: '상급' };
const range = grade => `${moneyText(BOOK_PRICES[grade] * (1 - BOOK_SPREAD[grade]))} ~ ${moneyText(BOOK_PRICES[grade] * (1 + BOOK_SPREAD[grade]))}`;
const each = (ways, trial) => opts => Object.keys(ways).map(way => trial({ ...opts, way }));
const meanOf = (all, i) => of => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
/** 'in how many worlds, and on which day by average' */
const firstOf = (all, i) => { const days = all.map(w => w[i].first).filter(Boolean); return days.length ? `${once(days.reduce((a, b) => a + b, 0) / days.length)}일째 (${days.length}/${all.length})` : '없음'; };
const dayText = day => (day ? `${day}일째` : '없음');
const captionOf = opts => `다른 세계 ${T.worlds}개의 평균 (${opts.days}일)`;
const buyers = each(BUYERS, tradeTrial);
const mages = each(MAGES, magicTrial);

const PAGES = {
  powers: {
    title: '세 가지 힘 엔진 · 귀력, 공력, 마력',
    about: '귀력은 종을 불러 두는 시간, 공력은 무공, 마력은 마법에 씁니다. 서로 바꿔 쓰지 못합니다.',
    flows: [
      ['힘이 열리는 길', [['시작', `귀력 ${POWER_START.ghost}, 공력 0, 마력 0`], ['무공이나 심법을 얻는다', `공력이 ${POWER_START.opened}으로 열린다`], ['마법이나 초능력을 얻는다', `마력이 ${POWER_START.opened}으로 열린다`], ['레벨이 오른다', `귀력만 ${signed(POWER_START.level)}, 열린 힘은 가득 찬다`]]],
      ['종이 머무는 시간', [['부른다', `한꺼번에 ${AWAKE_MOST}명까지`], ['부를 때', '한 시간치를 먼저 낸다'], ['한 시간마다', '혼이 크고 레벨이 높을수록 많이 쓴다'], ['모자라면', '억지로 묶인 종부터 돌아간다'], ['쉬게 하면', '귀력이 조금씩 돌아온다']]]
    ],
    note: 'Lv.1의 종을 날마다 같은 시간만큼 불러 두는 7일을 영혼의 크기별로 돌립니다. 자는 동안에는 귀력을 쓰지 않습니다. 종의 레벨과 힘 쓰기까지 보려면 ‘귀력과 소환 유지 엔진’을 여세요.',
    field: selectHtml('level', '레벨', [1, 5, 10, 15, 20].map(n => [String(n), `${n} (귀력 ${POWER_START.ghost + (n - 1) * POWER_START.level})`]), T.level)
      + selectHtml('count', '부른 종', Array.from({ length: AWAKE_MOST }, (_, i) => [String(i + 1), `${i + 1}명`]), T.count)
      + selectHtml('loyal', '종의 마음', [['', '묶여서 따른다'], ['1', '스스로 따른다 (절반만 쓴다)']], '')
      + selectHtml('out', '하루에 불러 두는 시간', [2, 4, 8, 12, 16].map(n => [String(n), `${n}시간`]), T.out)
      + selectHtml('rest', '밤에는', Object.entries(RESTS), T.rest),
    read: e => ({ level: Number(e.level.value), count: Number(e.count.value), loyal: Boolean(e.loyal.value), out: Number(e.out.value), rest: e.rest.value }),
    result: opts => {
      const rows = callingTrial(opts);
      return tableHtml('영혼의 크기별 결과', ['영혼', '한 시간에', '가득 찼을 때', '첫날 머문 시간', '7일째 머문 시간', '귀력이 다한 날'], rows.map(r => [SOUL_SIZES[r.size].name, `귀력 ${r.perHour}`, `${r.stays}시간`, `${r.days[0].hours}시간`, `${r.days[6].hours}시간`, `7일 중 ${r.days.filter(d => d.fell).length}일`]))
        + `<details><summary>날마다 자기 전에 남은 귀력</summary>${tableHtml('자기 전에 남은 귀력', ['영혼', ...rows[0].days.map(d => `${d.day}일`)], rows.map(r => [SOUL_SIZES[r.size].name, ...r.days.map(d => d.left)]))}</details>`;
    },
    tables: () => tableHtml('세 가지 힘', ['힘', '쓰는 곳', '처음'], Object.entries(POWERS).map(([id, p]) => [p.name, p.use, id === 'ghost' ? POWER_START.ghost : `0 (${p.closed})`]))
      + tableHtml('종 한 명이 한 시간에 쓰는 귀력 (Lv.1)', ['영혼', '묶여서 따를 때', '스스로 따를 때'], Object.entries(SOUL_SIZES).map(([size, s]) => [s.name, drainOf({ size }), drainOf({ size, loyal: true })]))
  },
  calling: {
    title: '귀력과 소환 유지 엔진',
    about: '종을 부르는 값, 곁에 두는 값, 힘을 시키는 값을 한곳에서 셈합니다. 셋 모두 주인공의 귀력으로 냅니다.',
    flows: [
      ['종이 머무는 길', [['부른다', `${GHOST.call}시간치를 먼저 낸다`], ['한 시간마다', '크기 × 레벨 × 마음'], [`${GHOST.low}시간치가 남으면`, '알려 준다'], ['모자라면', '억지로 묶인 종부터 하나씩 돌아간다'], ['모두 쉬면', `한 시간에 최대 귀력의 ${percent(GHOST.quiet)}가 돌아온다`]]],
      ['힘을 시키는 길', [['힘의 값', '초식과 솜씨로 정해진다'], ['레벨', `하나 오를 때마다 ${percent(GHOST.use.each)} 더, ${percent(GHOST.use.most)}까지`], ['진심으로 따르면', `× ${GHOST.use.loyal}`], ['제 뜻대로 굴면', `× ${GHOST.use.willful}`]]],
      ['소환수를 부르는 길', [['부른다', '힘의 값을 낸다'], ['곁에 남는다', `게임 ${GHOST.stay}시간`], ['그동안 또 시키면', `× ${GHOST.again}`]]]
    ],
    note: '종을 날마다 부르고, 정한 시간만큼 데리고 다니며 힘을 시키는 7일을 돌립니다. 힘 하나의 본래 값은 10으로 봅니다.',
    field: selectHtml('level', '주인공 레벨', [1, 5, 10, 20, 30, 50].map(n => [String(n), `Lv.${n} (귀력 ${POWER_START.ghost + (n - 1) * POWER_START.level})`]), 1)
      + selectHtml('lv', '종의 레벨', [1, 5, 10, 20, 35, 60].map(n => [String(n), `Lv.${n}`]), 1)
      + selectHtml('count', '부른 종', Array.from({ length: AWAKE_MOST }, (_, i) => [String(i + 1), `${i + 1}명`]), T.count)
      + selectHtml('loyal', '종의 마음', [['', '묶여서 따른다'], ['1', '진심으로 따른다']], '')
      + selectHtml('out', '하루에 불러 두는 시간', [2, 4, 8, 12, 16].map(n => [String(n), `${n}시간`]), T.out)
      + selectHtml('uses', '하루에 힘을 시키는 횟수 (한 명에게)', [0, 2, 4, 8].map(n => [String(n), `${n}번`]), 2)
      + selectHtml('rest', '밤에는', Object.entries(RESTS), T.rest),
    read: e => ({ level: Number(e.level.value), lv: Number(e.lv.value), count: Number(e.count.value), loyal: Boolean(e.loyal.value), out: Number(e.out.value), uses: Number(e.uses.value), rest: e.rest.value }),
    result: opts => {
      const rows = callingTrial(opts);
      return tableHtml('영혼의 크기별 결과', ['영혼', '부를 때', '한 시간에', '힘 한 번에', '모두 함께 있을 시간', '첫날 마지막 종이 떠날 때까지', '첫날 쓴 힘', '모자란 날'], rows.map(r => [SOUL_SIZES[r.size].name, r.call, r.perHour, r.perUse || '-', `${r.stays}시간`, `${r.days[0].hours}시간`, `${r.days[0].used}번`, `7일 중 ${r.days.filter(d => d.fell).length}일`]))
        + tableHtml('7일 동안 귀력을 쓴 곳', ['영혼', '부르기', '머물기', '힘 쓰기'], rows.map(r => [SOUL_SIZES[r.size].name, r.spent.call, r.spent.stay, r.spent.use]))
        + `<details><summary>날마다 재우기 전에 남은 귀력</summary>${tableHtml('재우기 전에 남은 귀력', ['영혼', ...rows[0].days.map(d => `${d.day}일`)], rows.map(r => [SOUL_SIZES[r.size].name, ...r.days.map(d => d.left)]))}</details>`;
    },
    tables: () => ['grudge', 'great'].map(size => tableHtml(`${SOUL_SIZES[size].name}을 곁에 둘 수 있는 시간 (주인공과 종의 레벨이 같을 때)`, ['레벨', '최대 귀력', '한 명이 한 시간에', '1명', '3명', '7명'], stayTable(size).map(r => [`Lv.${r.level}`, r.max, r.perHour, ...r.hours.map(h => `${h}시간`)]))).join('')
      + tableHtml('종 한 명이 한 시간에 쓰는 귀력', ['영혼', 'Lv.1', 'Lv.11', 'Lv.36부터', '진심으로 따르면'], Object.entries(SOUL_SIZES).map(([size, s]) => [s.name, ...[1, 11, 36].map(lv => drainOf({ size, lv })), '절반']))
  },
  trade: {
    title: '비급 거래 엔진',
    about: '무공서와 마법서는 가장 하찮은 것도 1억 원이 넘고, 보통 사람은 있는 줄도 모릅니다. 책을 사거나 부탁을 맡으면 소문이 나고, 소문은 추격자를 부릅니다.',
    flows: [
      ['책을 얻는 길', [['뒷방을 안다', '믿는 사람의 말, 손에 넣은 책, 시장의 믿음'], ['값을 모은다', '돈, 괴수의 응어리, 묶은 종, 쓰지 않는 책'], ['저울에 올린다', '모자란 만큼만 돈으로 낸다'], ['또는 부탁을 맡는다', `${ERRAND.DAYS}일 안에 끝내면 책이 보수다`]]],
      ['소문이 추격자를 부르는 길', [['소문', `사면 ${signed(HUNT.WORD.buy)}, 상자를 찾으면 ${signed(HUNT.WORD.box)}, 가로채면 ${signed(HUNT.WORD.keep)}`], [`${HUNT.FROM}이 넘으면`, '뒤를 밟는 사람이 보인다'], [`${HUNT.SIGN_HOURS}시간 뒤부터`, '앞을 막아설 수 있다'], ['진다', '가장 비싼 것을 빼앗긴다'], ['식는다', `날마다 ${HUNT.DAY}씩`]]]
    ],
    note: '뒷방을 막 알게 된 사람이 빈손으로 첫 책을 얻기까지를 돌립니다. 괴수는 하루걸러 잡아 응어리를 저울에 올립니다. 서문시장 한 곳만 날마다 들러 가장 싼 책부터 사고, 얻은 마법서는 읽습니다. 쫓기는 동안에는 하루에 세 번까지 마주칠 수 있습니다.',
    field: selectHtml('skill', '일이 성공할 확률', SKILLS, T.skill) + selectHtml('income', '일하는 날 버는 돈', [300, 1000, 3000].map(n => [String(n), moneyText(n)]), T.income),
    read: e => ({ skill: Number(e.skill.value), income: Number(e.income.value) }),
    trial: T, one: buyers,
    result: opts => {
      const trials = buyers(opts);
      return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['방법', '첫 책', '얻은 책', '배운 마법', '추격자', '빼앗김', '가장 큰 소문', '남은 돈'], trials.map(t => [BUYERS[t.way], dayText(t.first), `${t.counts.books}권`, `${t.counts.learnt}개`, `${t.counts.hunters}번`, `${t.counts.lost}번`, `${t.most}/${HUNT.MOST}`, moneyText(t.gold)]))
        + trials.map(t => logHtml(`${BUYERS[t.way]}: 날마다의 기록`, t.log)).join('');
    },
    average: (all, opts) => tableHtml(captionOf(opts), ['방법', '첫 책 (얻은 세계)', '얻은 책', '배운 마법', '추격자', '빼앗김', '가장 큰 소문'], Object.entries(BUYERS).map(([, name], i) => { const mean = meanOf(all, i); return [name, firstOf(all, i), `${once(mean(t => t.counts.books))}권`, `${once(mean(t => t.counts.learnt))}개`, `${once(mean(t => t.counts.hunters))}번`, `${once(mean(t => t.counts.lost))}번`, once(mean(t => t.most))]; })),
    tables: () => tableHtml('책을 만날 확률', ['길', '확률'], [['괴수를 이기거나 위험한 곳을 뒤질 때, 첫 책', `${percent(RARE.FIRST)}에서 허탕마다 ${once(RARE.STEP * 100)}%씩 올라 ${percent(RARE.MOST)}까지`], ['책을 가진 뒤', percent(RARE.LATER)], ['뒷방의 심법서', `${MARKET.DAYS}일마다 자리 넷에 ${MARKET.SHOWN.map(percent).join(', ')}`], ['뒷방의 마법서', `${MARKET.DAYS}일마다 자리 둘에 ${M.ON_SALE.map(percent).join(', ')}`], ['시장의 부탁', `${ERRAND.EVERY}일에 한 번까지, 그때마다 ${percent(ERRAND.CHANCE)}`], ['가르쳐 주는 사람', `신뢰 ${RARE.TRUST}부터, 한 사람에 한 번`]])
      + tableHtml('책값', ['등급', '값', '시장에 되팔 때'], [...Object.entries(GRADE_NAMES).map(([id, name]) => [name, range(id), moneyText(BOOK_PRICES[id] * BOOK_BACK)]), ['최상급부터', '돈으로 살 수 없다', '-']])
      + tableHtml('저울에 올릴 수 있는 것', ['것', '값'], [...LUMPS.map(l => [l.name, moneyText(l.worth)]), ...Object.entries(SERVANT_WORTH).map(([id, worth]) => [`묶은 종 · ${SOUL_SIZES[id].name}`, moneyText(worth)])])
      + tableHtml('시장의 부탁과 추격자', ['규칙', '값'], [['뒷방이 보이는 시장의 평판', TRADE.REP], ['부탁의 날짜', `${ERRAND.DAYS}일, ${ERRAND.FAILS}번 그르치면 끝`], ['끝내면', `평판 ${signed(ERRAND.REP)}`], ['상자를 가로채면', `평판 ${signed(ERRAND.KEPT)}, 소문 ${signed(HUNT.WORD.keep)}`], ['추격자가 막아설 확률', `${percent(HUNT.CHANCE)}에 소문 1마다 ${percent(HUNT.MORE)}`], ['책이 없을 때 지면', `가진 돈의 ${percent(HUNT.GOLD)}`]])
  },
  magic: {
    title: '마법 엔진',
    about: `마법서 ${SPELLS.length}권을 읽어 마법을 배웁니다. 첫 마법이 마력을 열고, 마력이 커져야 높은 등급의 책이 읽힙니다.`,
    flows: [
      ['마법을 배우는 길', [['책을 얻는다', '게이트 수색, 괴수, 뒷방, 믿는 사람'], ['소리 내어 읽는다', `하루에 한 번, ${M.HOURS}시간`], ['실패하면', `체력 -${M.HURT}, 다음에는 ${M.TRIED}만큼 쉽다`], ['배운다', '첫 마법이 마력을 연다']]],
      ['마력이 커지는 길', [['게이트 앞에서 모은다', `하루에 한 번, 최대 마력 ${signed(M.GATHER)}`], ['마법을 쓴다', `${M.EVERY}번마다 최대 마력 ${signed(M.CAST)}`], ['높은 책이 읽힌다', SPELL_GRADES.slice(1).map(g => `${g.name} ${g.need}`).join(', ')], ['끝', `최대 ${M.MOST}`]]]
    ],
    note: `날마다 게이트를 한 번 뒤져 책을 찾고, 찾은 책을 읽는 사람을 돌립니다. 마법은 하루에 ${T.casts}번까지 쓰고, 밤마다 마력이 가득 찹니다. 책은 사지 않습니다. 책이 아주 드물어서, 마력이 커지는 모습만 보려면 처음부터 한 권을 가진 것으로 고르세요.`,
    field: selectHtml('arc', '이능 능력치', [8, 10, 12, 14, 16].map(n => [String(n), String(n)]), T.arc) + selectHtml('skill', '게이트 수색이 성공할 확률', SKILLS, T.skill) + selectHtml('book', '처음에', [['', '빈손으로 시작'], ['1', '하급 마법서 한 권을 가짐']], ''),
    read: e => ({ arc: Number(e.arc.value), skill: Number(e.skill.value), book: Boolean(e.book.value) }),
    trial: T, one: mages,
    result: opts => {
      const trials = mages(opts);
      return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['방법', '첫 마법', '배운 마법', '최대 마력', '읽을 수 있는 책', '못 읽은 책'], trials.map(t => [MAGES[t.way], dayText(t.first), `${t.spells}개`, t.max, t.grade ? `${t.grade}까지` : '하급', `${t.unread}권`]))
        + trials.map(t => logHtml(`${MAGES[t.way]}: 날마다의 기록`, t.log, tableHtml('마력이 커지는 모습', ['날', '최대 마력', '배운 마법'], t.days.filter(d => d.day % 5 === 0).map(d => [`${d.day}일째`, d.max, `${d.spells}개`])))).join('');
    },
    average: (all, opts) => tableHtml(captionOf(opts), ['방법', '첫 마법 (배운 세계)', '배운 마법', '최대 마력'], Object.values(MAGES).map((name, i) => { const mean = meanOf(all, i); return [name, firstOf(all, i), `${once(mean(t => t.spells))}개`, Math.round(mean(t => t.max))]; })),
    tables: () => tableHtml('마법서의 등급', ['등급', '권 수', '필요한 최대 마력', '읽기 난도', '한 번 쓸 때 마력', '판정에 더하는 값'], SPELL_GRADES.map((g, i) => [g.name, `${SPELLS.filter(s => s.grade === i).length}권`, g.need || '없어도 된다', g.dc, g.mp, signed(g.bonus)]))
      + tableHtml('마법의 규칙', ['규칙', '값'], [['잘 모았을 때', `최대 마력 ${signed(M.GREAT)}`], ['못 모았을 때', `최대 마력 ${signed(M.POOR)}`], ['모으면 차는 마력', M.FILL], ['책을 주는 사람', `신뢰 ${M.TRUST}, 이능 ${M.WISE} 이상. 읽기 난도 ${signed(-M.NOTED)}`]])
  }
};
export const POWER_KINDS = Object.keys(PAGES);

/** Opens the page of 'powers', 'trade' or 'magic'. */
export const openPowerTrial = (root, titleBox, kind) => openTrialPage(root, titleBox, PAGES[kind]);
