// The engine pages of the living world: how people, powers and records hang together, a world to let run, and the numbers.
import { FACTIONS } from './core/earthStory.js?v=1.3.0';
import { fill, houseText } from './core/openWorld.js?v=1.51.0';
import { LIFE_RULES } from './core/livingPeople.js?v=1.6.0';
import { POWER_RULES, powerStatus } from './core/livingFactions.js?v=1.3.0';
import { CHAEBOL_RULES, HOUSES, WEAK, chaebolStatus, houseOf } from './core/chaebol.js?v=1.2.0';
import { GRUDGE, SECRET, WORK, WORKS } from './core/intrigue.js?v=1.1.0';
import { FUND, MARKET, MOVES, OWN, TRADES } from './core/venture.js?v=1.0.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { SOUL_SIZES } from './core/soulBinding.js?v=1.28.0';
import { LIFE_ENDINGS, RECORD_WORDS, recordOf } from './core/livingRecords.js?v=1.3.0';
import { TRIAL, averageOf, countsOf, endingOf, runTrial } from './core/livingTrial.js?v=1.28.0';
import { recordHtml } from './earthPanel.js?v=1.52.0';
import { esc, flowHtml, options, percent, signed, tableHtml } from './heartCalcPanel.js?v=1.35.0';

const L = LIFE_RULES;
const P = POWER_RULES;
const C = CHAEBOL_RULES;
const MOODS = { fear: '두려움', hope: '희망', grudge: '원한' };
const moodCells = shift => Object.keys(MOODS).map(m => (shift[m] ? signed(shift[m]) : '-'));
const once = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

const COUNTS = {
  people: ['lives', [['조짐', ['sign-fear', 'sign-despair', 'sign-grudge', 'sign-hope']], ['성장·각성', ['grown', 'awakened']], ['피난', ['fled']], ['실종', ['missing']], ['편을 바꿈', ['turned']], ['세상을 떠남', ['dead', 'lost', 'wraith']], ['마음을 붙잡음', ['saved']]]],
  factions: ['powers', [['암투', ['plot']], ['호의', ['favour']], ['위협', ['tense']], ['전쟁', ['war']], ['휴전', ['peace']], ['동맹', ['pact']], ['동맹이 깨짐', ['broken']], ['멸망', ['fall']]]],
  houses: ['houses', [['인수전', ['rumour']], ['뺏음', ['won']], ['지킴', ['held']], ['빚을 갚음', ['paid']], ['빚에 뺏김', ['seized']], ['후계 다툼', ['quarrel']], ['동맹', ['pact']], ['배신', ['betrayed', 'broken', 'spite']], ['몰락', ['fall']]]]
};
const POWER_WORDS = { plot: '{a:이} {b:을} 몰래 쳤다', favour: '{a:이} {b:을} 도왔다', tense: '{a:이} {b:을} 위협했다', eased: '{a:과} {b:이} 물러섰다', war: '{a:과} {b}의 전쟁이 시작되었다', battle: '{a:이} {b:을} 이겼다', peace: '{a:과} {b:이} 싸움을 멈추었다', fall: '{b:이} {a}에게 무너졌다', pact: '{a:과} {b:이} 동맹을 맺었다', broken: '{a:이} {b:과}의 동맹을 깼다' };

const PAGES = {
  people: {
    title: '1단계 · 살아 있는 인물 엔진',
    about: '모든 인물은 하루에 한 번 마음이 바뀝니다. 큰일이 나기 전에는 반드시 조짐이 있고, 그때 찾아가면 막을 수 있습니다.',
    flows: [
      ['마음이 운명이 되는 길', [['하루', '타고난 성향, 전쟁, 그날의 운'], ['마음', '두려움, 희망, 원한 (0~100)'], ['조짐', `선을 넘으면 문자가 온다. 하루에 한 사람까지`], [`${L.SIGN_DAYS}일 뒤`, '아직 선 가까이 있으면 일어난다'], ['운명', '성장, 피난, 배신, 실종']]],
      ['사라진 사람의 길', [['실종', `한 번에 ${L.MOST_MISSING}명까지`], ['목격', '다음 날 어디서 보았다는 소문'], [`${L.SEARCH_DAYS}일`, '찾아가면 데려올 수 있다'], ['못 찾으면', `그림자 ${percent(L.FATE.wraith)}, 죽음 ${percent(L.FATE.dead)}`], ['돌아오면', `${L.CALM_DAYS}일 동안 쉰다`]]]
    ],
    tables: () => tableHtml('조짐이 나타나는 선', ['마음', '선', '그다음'], [
      ['두려움', `${L.EDGE.fear} 이상`, '처음에는 피난, 두 번째부터 실종'], ['희망이 없음', `${L.EDGE.despair} 이하`, '실종'], ['원한', `${L.EDGE.grudge} 이상, 신뢰 ${L.DISTRUST} 아래`, '편을 바꿈'], ['희망이 넘침', `${L.EDGE.hope} 이상`, '처음에는 성장, 두 번째는 각성']])
      + tableHtml('하루마다 마음에 일어나는 일', ['그날의 일', ...Object.values(MOODS)], [
        ['저절로 평소로', `${L.DRIFT.fear.over} 넘으면 ${L.DRIFT.fear.down}, 아니면 ${signed(L.DRIFT.fear.up)}`, `${L.DRIFT.hope.under} 아래면 ${signed(L.DRIFT.hope.up)}, ${L.DRIFT.hope.over} 넘으면 ${L.DRIFT.hope.down}`, L.DRIFT.grudge.down],
        ...[['bentFear', '겁이 많은 성향'], ['bentDespair', '쉽게 지치는 성향'], ['bentGrudge', '원한을 품는 성향'], ['bentHope', '희망을 품는 성향'], ['siege', '사는 도시가 포위됨'], ['held', '도시가 넘어감'], ['feud', '몸담은 세력이 전쟁 중'], ['dark', `세계 안정 ${L.DARK} 아래`], ['bright', `세계 안정 ${L.BRIGHT} 위`], ['badDay', `운이 나쁜 날 (${percent(L.LUCK)})`], ['goodDay', `운이 좋은 날 (${percent(L.LUCK)})`], ['isWith', '당신과 함께 다님']].map(([key, words]) => [words, ...moodCells(L.DAILY[key])]),
        ['같은 편이 세상을 떠남', ...moodCells(L.MOURNING)], ['당신이 끝까지 들어 줌', ...moodCells(L.COMFORT)]])
      + tableHtml('지키는 선', ['규칙', '값'], [['한 게임에서 이렇게 죽는 사람', `${L.MOST_DEAD}명까지`], ['도시가 넘어갈 때 죽을 확률', percent(L.LOST_IN_FALL)], ['피난 기간', `${L.AWAY_DAYS}일`], ['한지수', '죽지도 배신하지도 않는다'], ['수정이와 아이들', '이 규칙에서 빠진다']])
  },
  factions: {
    title: '2단계 · 세력 전쟁 엔진',
    about: '세력마다 힘이 있고, 둘씩 서로의 감정이 있습니다. 하루에 한 가지씩 일이 일어나고, 쌓이면 전쟁이나 동맹이 됩니다.',
    flows: [
      ['암투가 전쟁이 되는 길', [['암투', '감정이 나빠지고 당한 쪽이 약해진다'], ['위협', `감정 ${P.HATE} 이하. 세력 소식이 온다`], [`${P.TENSE_DAYS}일`, '감정이 풀리면 물러선다'], ['전쟁', `날마다 한 번 싸운다. 길어야 ${P.WAR_DAYS}일`], ['끝', `힘 ${P.WEAK} 이하면 멸망, 아니면 휴전`]]],
      ['호의가 동맹이 되는 길', [['호의', '감정이 좋아진다'], ['동맹', `감정 ${P.FRIEND} 이상`], ['함께 싸움', `동맹의 힘 ${percent(P.ALLY_HELP)}를 더한다`], ['암투', `감정이 ${P.COOLED} 아래로 내려가면`], ['파기', '등 뒤가 가장 가깝다']]]
    ],
    tables: () => tableHtml('처음 감정 (여기에 세계마다 -15~+15가 더해진다)', ['사이', '감정'], Object.entries(P.NATURE).filter(([pair]) => pair === pair.split('|').sort().join('|')).sort((a, b) => a[1] - b[1]).map(([pair, by]) => [pair.split('|').map(id => FACTIONS[id].name).join(' · '), signed(by)]))
      + tableHtml('싸움의 규칙', ['규칙', '값'], [['이길 확률', `두 쪽의 힘을 견주어 ${percent(P.ODDS[0])}~${percent(P.ODDS[1])}`], ['이기면', `힘 ${signed(P.BATTLE.won)}`], ['지면', `힘 -${P.BATTLE.lost[0]}~-${P.BATTLE.lost[1]}, 도시를 잃기도 한다`], ['상대를 무너뜨리면', `힘 ${signed(P.BATTLE.heir)}, 그 자리를 차지한다`], ['한 번에 벌어지는 전쟁', `${P.MOST_WARS}개까지`], ['한 게임에서 무너지는 세력', `${P.MOST_FALLEN}개까지`], ['수정이의 비밀을 쥔 세력', '이야기가 풀릴 때까지 무너지지 않는다']])
  },
  houses: {
    title: '재벌 엔진 · 돈의 전쟁',
    about: '여덟 재벌이 회사 스물네 곳을 두고 스스로 싸웁니다. 큰일 전에는 반드시 징조가 있습니다. 플레이어는 일을 맡거나 비밀을 써서 판을 바꿀 수 있습니다.',
    flows: [
      ['회사를 뺏는 길', [['암투', '폭로는 평판을, 조사는 자금을 깎는다'], ['소문', `감정 ${C.HATE} 이하면 주식을 사들인다`], [`${C.BID_DAYS}일 뒤`, '자금, 평판, 동맹의 돈을 견준다'], ['결판', '이기면 회사가 넘어온다'], ['몰락', `회사가 하나도 없으면. 한 게임에 ${C.MOST_FALLEN}곳까지`]]],
      ['빚이 목줄이 되는 길', [['돈이 마름', `자금 ${C.POOR}조 아래`], ['빌림', `자금 ${C.RICH}조 넘는 가장 큰 집에서`], ['징조', `갚는 날 ${C.WARN_DAYS}일 전`], [`${C.DUE_DAYS}일째`, '갚거나, 회사를 내놓는다']]],
      ['후계 다툼', [['징조', '총수가 쓰러졌다'], [`${C.ILL_DAYS}일 뒤`, '자식들이 갈라선다. 그동안 힘이 약하다'], [`${C.QUARREL_DAYS}일 뒤`, '새 총수'], ['뒤끝', '밀려난 쪽이 회사를 앙숙에게 넘기기도 한다']]],
      ['플레이어가 끼어드는 길', [['제안', `다툼이 있으면 ${WORK.EVERY}일에 한 번 일이 온다`], ['두 걸음', '찾고, 손에 넣는다'], ['누구에게', '맡긴 집, 상대 집, 신문사'], ['판이 바뀐다', `인수 확률 ${percent(WORK.PUSH)}, 후계는 ${percent(C.BACKED)}`], ['원한', `${GRUDGE.SIGN}이 넘으면 사람을 보낸다`]]]
    ],
    tables: () => tableHtml('여덟 집', ['이름', '하는 일', '첫 자금', '평판', '약점', '도시가 넘어가면'], HOUSES.map(h => [h.name, h.trade, `${h.cash}조`, h.fame, WEAK[h.weak].name, h.ruin > 0 ? '번다' : '잃는다']))
      + tableHtml('약점이 하는 일', ['약점', '두 배로 아픈 일'], [['소문', '신문 폭로'], ['장부', '세무와 검찰 조사'], ['후계', '총수가 쓰러질 확률, 다툼의 상처'], ['빚', '갚을 돈이 더 크다. 처음부터 빚이 있다'], ['돈길', '본사 도시가 넘어갔을 때의 손해']])
      + tableHtml('돈의 규칙', ['규칙', '값'], [['회사 하나가 하루에 버는 돈', `${C.INCOME}조 (${C.LARGE}곳까지)`], ['집을 꾸리는 돈', `하루 ${C.LIVING}조`], ['본사 도시가 넘어가면', `하루 -${C.LOST_HOME}조`], ['인수에 드는 돈', `성공 ${C.PRICE.won}조, 실패 ${C.PRICE.lost}조, 막는 쪽 ${C.PRICE.held}조`], ['인수가 될 확률', `${percent(C.ODDS[0])}~${percent(C.ODDS[1])}`], ['동맹이 보태는 돈', percent(C.ALLY)], ['빌린 돈의 이자', percent(C.FEE - 1)], ['전쟁 덕과 손해', `세계마다 ${C.LUCK[0]}~${C.LUCK[1]}배로 다르다`], ['움직이기 시작하는 날', `${C.START}일째`]])
      + tableHtml('플레이어의 일', ['일', '보수', '하는 일'], Object.values(WORKS).map(w => [w.name, `${moneyText(w.pay * 0.8)} ~ ${moneyText(w.pay * 1.3)}`, w.steps.map(s => `${s.stat}`).join(' → ')]))
      + tableHtml('보수와 원한의 규칙', ['규칙', '값'], [['본사 도시에서 맡으면', `보수 ${WORK.HOME}배`], ['두 번 넘게 도운 집', `보수 ${WORK.KNOWN}배`], ['상대에게 팔면', `보수 ${WORK.SELL}배, 맡긴 집의 원한 ${signed(GRUDGE.SOLD)}`], ['끝내면', `상대 집의 원한 ${signed(GRUDGE.HURT)}`], ['원한이 식는 빠르기', `하루 -${GRUDGE.DAY}`], ['계좌가 묶이는 선', `원한 ${GRUDGE.FREEZE}, 가진 돈의 ${percent(GRUDGE.FROZEN)}`], ['해결사에게 지면', `가진 돈의 ${percent(GRUDGE.GOLD)}`]])
      + tableHtml('일이 생기면 주식 값이 바뀌는 폭', ['일', '바뀌는 폭'], Object.entries(MOVES).map(([kind, m]) => [MOVE_NAMES[kind], [['firm', '그 회사'], ['a', '움직인 집'], ['b', '당한 집']].filter(([k]) => m[k]).map(([k, name]) => `${name} ${signed(Math.round((m[k] - 1) * 100))}%`).join(', ')]))
      + tableHtml('내 회사', ['회사', '값', '하루 벌이', '좋은 점'], Object.values(TRADES).map(t => [t.name, moneyText(t.price), moneyText(t.day), t.gift]))
      + tableHtml('내 돈의 규칙', ['규칙', '값'], [['주식을 팔 때 내는 돈', percent(MARKET.FEE)], ['한 회사에 넣을 수 있는 돈', moneyText(MARKET.MOST)], ['뛴 값이 가라앉는 빠르기', `하루 ${percent(MARKET.CALM)}`], ['내 회사 되팔기', `산 값의 ${percent(OWN.RESALE)}`], ['매각 요구서에 답할 날', `${OWN.SQUEEZE_DAYS}일. 넘기면 ${OWN.SHUT_DAYS}일 휴업`], ['방어선에 대는 돈', `${moneyText(FUND.LINE)}에 버틸 확률 ±${percent(FUND.HOLD)}`], ['인수전에 대는 돈', `${moneyText(FUND.BACK)}에 이길 확률 +${percent(FUND.PUSH)}`], ['재건에 대는 돈', `${moneyText(FUND.HOME)}에 세계 안정 ${signed(FUND.STABLE)}`]])
      + tableHtml('영혼이 비밀을 알 확률', ['영혼', '확률', '입을 다무는 값'], Object.entries(SECRET.KNOWS).map(([id, p]) => [SOUL_SIZES[id].name, percent(p), `${moneyText(SECRET.WORTH[id] * 0.9)} ~ ${moneyText(SECRET.WORTH[id] * 1.2)}`]))
  },
  records: {
    title: '3단계 · 살아온 기록 엔진',
    about: '1단계와 2단계에서 일어난 일을 날짜별로 모아, 결말의 뒷이야기를 바꿉니다. 게임의 숫자는 건드리지 않고 읽기만 합니다.',
    flows: [['하루가 결말이 되는 길', [['인물과 세력', '1단계와 2단계에서 일이 일어난다'], ['기록', '날짜, 사람, 일, 장소를 적는다'], ['당신이 한 일', '들어 줌, 동행, 싸움도 함께'], ['수첩', '이름을 누르면 펼쳐진다'], ['결말', '뒷이야기와 세계의 연대기']]]],
    tables: () => tableHtml('결말의 뒷이야기가 바뀌는 경우 (정하윤을 예로)', ['겪은 일', '바뀌는 방법', '글'], [
      ...Object.entries(LIFE_ENDINGS.LAST).flatMap(([key, texts]) => texts.map(text => [LAST_WORDS[key], '새로 쓴다', fill(text.replaceAll('{s}', FACTIONS.corp.name), { n: '정하윤' })])),
      ...Object.entries(LIFE_ENDINGS.MORE).map(([key, text]) => [LAST_WORDS[key], '뒤에 붙인다', text])])
      + tableHtml('기록에 적히는 말', ['무슨 일', '적히는 말'], Object.entries(RECORD_WORDS).map(([kind, text]) => [KIND_WORDS[kind], text.replace('{w}', '…')]))
  }
};
const LAST_WORDS = { dead: '세상을 떠남', lost: '도시와 함께 떠남', wraith: '그림자가 됨', released: '그림자를 떠나보냄', missing: '실종된 채 끝남', turned: '편을 바꿈', turnedFriend: '편을 바꿨지만 당신을 믿음', saved: '당신이 붙잡아 줌', awakened: '각성', grown: '성장', fled: '피난' };
const KIND_WORDS = { ...LAST_WORDS, 'sign-fear': '조짐 (두려움)', 'sign-despair': '조짐 (희망 없음)', 'sign-grudge': '조짐 (원한)', 'sign-hope': '조짐 (희망)', calmed: '가라앉음', returned: '피난에서 돌아옴', missing: '실종', sighted: '목격', changed: '스스로 돌아옴', killed: '당신과의 싸움', joined: '동행', parted: '헤어짐', orphaned: '세력이 무너짐' };

// ----- The mood of one person, day by day -----

const W = 640, H = 220, LEFT = 42, RIGHT = 72, TOP = 16, LOW = 24;
function moodChart(days, id) {
  const list = days.filter(d => d.moods[id]);
  const x = i => LEFT + (list.length > 1 ? i / (list.length - 1) : 0) * (W - LEFT - RIGHT);
  const y = n => TOP + (1 - n / 100) * (H - TOP - LOW);
  // Nobody is heard of while missing or after death, so the line stops there
  const path = mood => list.map((d, i) => (d.moods[id].isHere ? `${i && list[i - 1].moods[id].isHere ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.moods[id][mood]).toFixed(1)}` : '')).join('');
  const last = list.findLastIndex(d => d.moods[id].isHere);
  const ends = last < 0 ? [] : Object.keys(MOODS).map(mood => ({ mood, at: y(list[last].moods[id][mood]) })).sort((a, b) => a.at - b.at);
  ends.forEach((e, i) => { if (i) e.at = Math.max(e.at, ends[i - 1].at + 15); });
  const push = Math.max(0, (ends.at(-1)?.at || 0) - y(0));
  const marks = [...new Set([0, Math.floor((list.length - 1) / 2), list.length - 1])];
  return `<figure class="lv-chart"><figcaption>${Object.entries(MOODS).map(([m, label]) => `<span class="lv-key lv-${m}">${label}</span>`).join('')}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="날마다 바뀐 마음. 숫자는 아래 표에 있습니다.">
    ${[0, 50, 100].map(n => `<line class="lv-grid" x1="${LEFT}" x2="${W - RIGHT}" y1="${y(n)}" y2="${y(n)}"/><text x="${LEFT - 6}" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join('')}
    ${marks.map(i => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${list[i].day}일</text>`).join('')}
    ${Object.keys(MOODS).map(m => `<path class="lv-line lv-${m}" d="${path(m)}"/>`).join('')}
    ${ends.map(e => `<text x="${x(last) + 8}" y="${e.at - push + 4}">${MOODS[e.mood]}</text>`).join('')}
    <line class="lv-hair" y1="${TOP}" y2="${H - LOW}" hidden/></svg><div class="lv-tip" hidden></div></figure>`;
}
function hover(figure, days, id) {
  const list = days.filter(d => d.moods[id]);
  const [svg, hair, tip] = ['svg', '.lv-hair', '.lv-tip'].map(q => figure.querySelector(q));
  const hide = () => { hair.setAttribute('hidden', ''); tip.hidden = true; };
  svg.addEventListener('pointermove', event => {
    const box = svg.getBoundingClientRect();
    const part = ((event.clientX - box.left) / box.width * W - LEFT) / (W - LEFT - RIGHT);
    const i = Math.min(list.length - 1, Math.max(0, Math.round(part * (list.length - 1))));
    const at = LEFT + (list.length > 1 ? i / (list.length - 1) : 0) * (W - LEFT - RIGHT);
    const mood = list[i].moods[id];
    hair.setAttribute('x1', at); hair.setAttribute('x2', at); hair.removeAttribute('hidden');
    tip.innerHTML = `${list[i].day}일째<br>${mood.isHere ? Object.entries(MOODS).map(([m, label]) => `<span class="lv-key lv-${m}"><b>${mood[m]}</b> ${label}</span>`).join('<br>') : '소식이 없다'}`;
    tip.hidden = false;
    tip.style.left = `${Math.min(box.width - tip.offsetWidth, Math.max(0, at / W * box.width + 10))}px`;
  });
  svg.addEventListener('pointerleave', hide);
}

// ----- What the world that ran came to -----

const averageHtml = (kind, opts) => {
  const [part, rows] = COUNTS[kind];
  const sums = result => rows.map(([, kinds]) => kinds.reduce((sum, k) => sum + (result[part][k] || 0), 0));
  const [alone, helped] = [averageOf({ ...opts, help: false }), averageOf({ ...opts, help: true })].map(sums);
  return kind === 'people'
    ? tableHtml(`다른 세계 10개의 평균 (${opts.days}일)`, ['일어난 횟수', '아무것도 안 할 때', '하루에 한 사람씩 찾아갈 때'], rows.map(([label], i) => [label, once(alone[i]), once(helped[i])]))
    : tableHtml(`다른 세계 10개의 평균 (${opts.days}일)`, ['일어난 횟수', '평균'], rows.map(([label], i) => [label, once(alone[i])]));
};
const tilesHtml = (kind, trial) => { const [part, rows] = COUNTS[kind]; const counts = countsOf(trial)[part]; return `<ul class="lv-tiles">${rows.map(([label, kinds]) => `<li><b>${kinds.reduce((sum, k) => sum + (counts[k] || 0), 0)}</b>${label}</li>`).join('')}</ul>`; };

const personHtml = (trial, id) => {
  const npc = trial.state.npcs.find(n => n.id === id);
  const record = recordOf(trial.state.story.open, npc);
  return `${moodChart(trial.days, id)}
    <h5>${esc(npc.name)}에게 일어난 일</h5>${record.length ? recordHtml(record, esc) : '<p class="field-help">조용히 지냈습니다.</p>'}
    <details><summary>날마다의 숫자</summary>${tableHtml('마음', ['날', ...Object.values(MOODS)], trial.days.filter(d => d.moods[id]).map(d => [`${d.day}일째`, ...Object.keys(MOODS).map(m => (d.moods[id].isHere ? d.moods[id][m] : '-'))]))}</details>`;
};
function powersHtml(trial) {
  const { open } = trial.state.story;
  const nameOf = id => FACTIONS[id]?.name || trial.state.factions.find(f => f.id === id)?.name || id;
  const status = powerStatus(open);
  return tableHtml('세력의 판세', ['세력', '첫날 힘', '마지막 날 힘', '지금', '동맹'], status.map(s => [esc(nameOf(s.id)), Object.values(trial.days).find(d => d.powers[s.id])?.powers[s.id] ?? '-',
    `<meter min="0" max="100" value="${s.gone ? 0 : s.power}"></meter> ${s.gone ? 0 : s.power}`, `${s.strength}${s.wars.length ? '. 전쟁 중' : ''}`, s.allies.map(id => esc(nameOf(id))).join(', ') || '-']))
    + `<h5>일어난 일</h5>${recordHtml(open.powers.log.map(e => ({ day: e.day, mine: ['war', 'fall', 'pact'].includes(e.kind), text: fill(POWER_WORDS[e.kind], { a: nameOf(e.a), b: nameOf(e.b) }) })), esc)}`;
}
const MOVE_NAMES = { rumour: '인수 소문', won: '인수 성공', held: '인수 실패', seized: '빚에 뺏김', betrayed: '동맹의 배신', spite: '후계 뒤끝', due: '빚 갚을 날이 다가옴', paid: '빚을 갚음', loan: '돈을 빌림', ill: '총수가 쓰러짐', quarrel: '후계 다툼', crowned: '새 총수', pact: '동맹', broken: '동맹이 깨짐', cut: '본사 도시가 넘어감', smear: '나쁜 기사', probe: '장부 조사', deal: '거래', begged: '마지막 회사를 지킴', fall: '재벌의 몰락' };
function housesHtml(trial) {
  const { open } = trial.state.story;
  const first = trial.days.find(d => Object.keys(d.houses).length)?.houses || {};
  return tableHtml('재벌 판도', ['집', '첫 자금', '지금 자금', '회사', '지금'], chaebolStatus(open).map(h => [h.name, `${first[h.id] ?? '-'}조`, h.gone ? '-' : `<meter min="0" max="100" value="${h.cash}"></meter> ${h.cash}조`, h.firms.length, h.gone ? `${h.gone.day}일째 ${houseOf(h.gone.by).name}에게 무너졌다` : h.now]))
    + `<h5>일어난 일</h5>${recordHtml((open.chaebol?.log || []).map(e => ({ day: e.day, mine: ['won', 'seized', 'betrayed', 'fall', 'crowned'].includes(e.kind), text: houseText(open, e, e.day) })), esc)}`;
}
function lastHtml(ending, id) {
  const c = ending.cast.find(x => x.id === id);
  const isSame = c.text === c.written;
  return `<h5>살아온 기록</h5>${c.record.length ? recordHtml(c.record, esc) : '<p class="field-help">조용히 지냈습니다.</p>'}
    <div class="lv-pair"><section><h5>원래 뒷이야기</h5><p>${esc(c.written)}</p></section><section><h5>살아온 일이 바꾼 뒷이야기</h5><p>${isSame ? '바뀌지 않았습니다.' : esc(c.text)}</p></section></div>`;
}

/** Opens the page of one engine: 'people', 'factions', 'houses' or 'records'. */
export function openLiving(root, titleBox, kind) {
  const page = PAGES[kind];
  titleBox.textContent = page.title;
  let trial = null;
  let ending = null;
  let chosen = '';
  let timer = 0;
  root.innerHTML = `<p class="field-help">${page.about} 모든 숫자는 게임의 규칙에서 바로 읽어 옵니다.</p>
    ${page.flows.map(flowHtml).join('')}
    <h4>세계 돌려 보기</h4><p class="field-help">플레이어가 없는 세계를 게임과 똑같은 규칙으로 돌립니다. 실제 게임에는 아무 영향이 없고 AI 비용도 들지 않습니다.</p>
    <form class="hc-form"><fieldset data-shared><legend>조건</legend>
      <label><span>세계 번호</span><input type="number" name="number" value="${TRIAL.number}" min="1" max="9999" inputmode="numeric"></label>
      <label><span>지날 날</span><select name="days">${options([['10', '10일'], ['20', '20일'], ['30', '30일'], ['60', '60일']], String(TRIAL.days))}</select></label>
      <label><span>처음 세계 안정</span><select name="stability">${options([['20', '20 (어두움)'], ['50', '50 (보통)'], ['80', '80 (밝음)']], String(TRIAL.stability))}</select></label>
      ${kind === 'factions' || kind === 'houses' ? '' : `<label><span>플레이어</span><select name="help">${options([['', '아무것도 안 함'], ['1', '하루에 한 사람씩 찾아감']], '')}</select></label>`}
      <button type="button" class="btn btn-secondary" data-another>다른 세계 보기</button></fieldset></form>
    <div class="lv-result" aria-live="polite"></div><div class="lv-average"></div>
    <h4>규칙의 숫자</h4>${page.tables()}`;
  const form = root.querySelector('form');
  const result = root.querySelector('.lv-result');

  function showPerson() {
    const box = result.querySelector('[data-one]');
    box.innerHTML = kind === 'people' ? personHtml(trial, chosen) : lastHtml(ending, chosen);
    if (kind === 'people') hover(box.querySelector('figure'), trial.days, chosen);
  }
  function run() {
    const f = Object.fromEntries([...form.querySelectorAll('input, select')].map(e => [e.name, e.value]));
    const opts = { number: Math.min(9999, Math.max(1, Math.round(Number(f.number) || 1))), days: Number(f.days), stability: Number(f.stability), help: Boolean(f.help) };
    trial = runTrial(opts);
    if (kind === 'houses') result.innerHTML = tilesHtml(kind, trial) + housesHtml(trial);
    else if (kind === 'factions') result.innerHTML = tilesHtml(kind, trial) + powersHtml(trial);
    else {
      const { log } = trial.state.story.open.lives;
      ending = kind === 'records' ? endingOf(trial) : null;
      const people = trial.people.filter(p => (ending ? ending.cast.some(c => c.id === p.id) : trial.days.at(-1).moods[p.id]));
      const busy = p => log.filter(e => e.id === p.id).length;
      if (!people.some(p => p.id === chosen)) chosen = [...people].sort((a, b) => busy(b) - busy(a))[0].id;
      result.innerHTML = `${kind === 'people' ? tilesHtml(kind, trial) : ''}<label class="lv-who"><span>누구의 삶을 볼까요?</span><select data-who>${options(people.map(p => [p.id, `${esc(p.name)} (${busy(p)}가지 일)`]), chosen)}</select></label><div data-one></div>
        ${ending ? `<details><summary>이 세계의 연대기 (${ending.chronicle.length})</summary>${recordHtml(ending.chronicle.map(e => ({ ...e, mine: e.kind === 'mine' })), esc)}</details><details><summary>세상과 세력의 마지막</summary><p>${esc(ending.city.text).replaceAll('\n\n', '</p><p>')}</p></details>` : ''}`;
      showPerson();
    }
    if (kind === 'records') return;
    // Twenty more worlds take a moment: the one asked for is shown first
    clearTimeout(timer);
    timer = setTimeout(() => { root.querySelector('.lv-average').innerHTML = averageHtml(kind, opts); }, 250);
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', event => { if (event.target.name === 'number') event.target.value = Math.min(9999, Math.max(1, Math.round(Number(event.target.value) || 1))); run(); });
  form.querySelector('[data-another]').addEventListener('click', () => { form.elements.number.value = 1 + Number(form.elements.number.value) % 9999; run(); });
  result.addEventListener('change', event => { if (event.target.matches('[data-who]')) { chosen = event.target.value; showPerson(); } });
  run();
}
