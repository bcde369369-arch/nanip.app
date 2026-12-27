// The engine pages of the living world: how people, powers and records hang together, a world to let run, and the numbers.
import { CLASH, CLASHES } from './core/sectClash.js?v=1.0.0';
import { OFFER, SECT_IDS, SECT_RULES as R, SECTS } from './core/hiddenSects.js?v=1.4.0';
import { FACTIONS } from './core/earthStory.js?v=1.3.0';
import { fill, houseText } from './core/openWorld.js?v=1.61.0';
import { LIFE_RULES } from './core/livingPeople.js?v=1.8.0';
import { POWER_RULES, powerStatus } from './core/livingFactions.js?v=1.8.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { CHAEBOL_RULES, HOUSES, WEAK, chaebolStatus, houseOf } from './core/chaebol.js?v=1.6.0';
import { LIFE_ENDINGS, RECORD_WORDS, recordOf } from './core/livingRecords.js?v=1.5.0';
import { TRIAL, averageOf, countsOf, endingOf, runTrial } from './core/livingTrial.js?v=1.39.0';
import { CHAIN, openMoneyTrial } from './houseTrialPanel.js?v=1.11.0';
import { POWER_KINDS, openPowerTrial } from './powerTrialPanel.js?v=1.10.0';
import { recordHtml } from './earthPanel.js?v=1.62.0';
import { esc, flowHtml, options, percent, signed, tableHtml } from './heartCalcPanel.js?v=1.45.0';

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
    tables: () => tableHtml('처음 감정 (여기에 세계마다 -15~+15가 더해진다)', ['사이', '감정'], Object.entries(P.NATURE).filter(([pair]) => pair === pair.split('|').sort().join('|')).sort((a, b) => a[1] - b[1]).map(([pair, by]) => [pair.split('|').map(id => (FACTIONS[id] || SECTS[id]).name).join(' · '), signed(by)]))
      + tableHtml('싸움의 규칙', ['규칙', '값'], [['이길 확률', `두 쪽의 힘을 견주어 ${percent(P.ODDS[0])}~${percent(P.ODDS[1])}`], ['이기면', `힘 ${signed(P.BATTLE.won)}`], ['지면', `힘 -${P.BATTLE.lost[0]}~-${P.BATTLE.lost[1]}, 도시를 잃기도 한다`], ['상대를 무너뜨리면', `힘 ${signed(P.BATTLE.heir)}, 그 자리를 차지한다`], ['한 번에 벌어지는 전쟁', `${P.MOST_WARS}개까지`], ['한 게임에서 무너지는 세력', `${P.MOST_FALLEN}개까지`], ['수정이의 비밀을 쥔 세력', '이야기가 풀릴 때까지 무너지지 않는다']])
  },
  houses: {
    title: '재벌 1단계 · 재벌 전쟁 엔진',
    about: '세계의 재벌 100집이 회사 230곳을 두고 스스로 싸웁니다. 세계의 큰 집 스물하나는 저희끼리, 우리나라의 열 집은 우리나라 안에서, 작은 일흔 집은 같은 지역의 집과 다툽니다. 노바렌은 두 싸움에 모두 낍니다. 작은 집이 큰 집의 회사를 빼앗기도 합니다. 큰일 전에는 반드시 징조가 있습니다. 플레이어가 끼어드는 규칙은 2단계와 3단계에 있습니다.',
    flows: [
      CHAIN,
      ['회사를 뺏는 길', [['암투', '폭로는 평판을, 조사는 자금을 깎는다'], ['소문', `감정 ${C.HATE} 이하면 주식을 사들인다`], [`${C.BID_DAYS}일 뒤`, '자금, 평판, 동맹의 돈을 견준다'], ['결판', '이기면 회사가 넘어온다'], ['몰락', `회사가 하나도 없으면. 한 게임에 세계의 큰 집 ${C.MOST_FALLEN}곳, 우리나라 ${C.HOME_FALLEN}곳, 작은 집 ${C.SMALL_FALLEN}곳까지`]]],
      ['빚이 목줄이 되는 길', [['돈이 마름', `자금 ${C.POOR}조 아래, 작은 집은 ${C.SMALL_POOR}조 아래`], ['빌림', `자금 ${C.RICH}조 넘는 가까운 집에서`], ['징조', `갚는 날 ${C.WARN_DAYS}일 전`], [`${C.DUE_DAYS}일째`, '갚거나, 회사를 내놓는다']]],
      ['후계 다툼', [['징조', '총수가 쓰러졌다'], [`${C.ILL_DAYS}일 뒤`, '자식들이 갈라선다. 그동안 힘이 약하다'], [`${C.QUARREL_DAYS}일 뒤`, '새 총수'], ['뒤끝', '밀려난 쪽이 회사를 앙숙에게 넘기기도 한다']]]
    ],
    tables: () => tableHtml(`재벌 ${HOUSES.length}집`, ['이름', '크기', '본사', '하는 일', '첫 자금', '평판', '약점', '도시가 넘어가면'], HOUSES.map(h => [h.name, h.wide ? '세계' : h.small ? '작은 집' : '우리나라', getCity(h.city).name, h.trade, `${h.cash}조`, h.fame, WEAK[h.weak].name, h.ruin > 0 ? '번다' : '잃는다']))
      + tableHtml('약점이 하는 일', ['약점', '두 배로 아픈 일'], [['소문', '신문 폭로'], ['장부', '세무와 검찰 조사'], ['후계', '총수가 쓰러질 확률, 다툼의 상처'], ['빚', '갚을 돈이 더 크다. 처음부터 빚이 있다'], ['돈길', '본사 도시가 넘어갔을 때의 손해']])
      + tableHtml('돈의 규칙', ['규칙', '값'], [['회사 하나가 하루에 버는 돈', `${C.INCOME}조 (${C.LARGE}곳까지)`], ['집을 꾸리는 돈', `하루 ${C.LIVING}조`], ['본사 도시가 넘어가면', `하루 -${C.LOST_HOME}조`], ['인수에 드는 돈', `성공 ${C.PRICE.won}조, 실패 ${C.PRICE.lost}조, 막는 쪽 ${C.PRICE.held}조`], ['인수가 될 확률', `${percent(C.ODDS[0])}~${percent(C.ODDS[1])}`], ['동맹이 보태는 돈', percent(C.ALLY)], ['빌린 돈의 이자', percent(C.FEE - 1)], ['전쟁 덕과 손해', `세계마다 ${C.LUCK[0]}~${C.LUCK[1]}배로 다르다`], ['순위를 매기는 법', `회사마다 ${C.WORTH.FIRM}, 자금 1조마다 1, 평판 1마다 ${C.WORTH.FAME}. ${C.WEEK}일마다 견준다`], ['소식이 들리는 집', '지금 있는 나라, 세계 10위 안, 플레이어와 얽힌 집'], ['움직이기 시작하는 날', `${C.START}일째`]])
  },
  sects: {
    title: '숨은 세력 엔진',
    isRules: true,
    about: '보통 사람은 모르는 일곱 세력(마교, 혈교, 북해빙궁, 성전의 빛, 역성단, 오독교, 남만야수궁)입니다. 흔적을 세 번 보아야 이름을 알게 되고, 그 뒤에 유혹하는 사람이 찾아오고, 땅끝의 근거지에서 결판이 납니다. 얻는 것과 잃는 것은 고르기 전에 단추에 모두 적혀 있습니다.',
    flows: [
      ['이름을 알기까지', [['평범한 하루', `${R.FROM}일째부터`], ['이상한 것', `어울리는 일을 한 뒤 ${percent(R.CHANCE)}. 흔적 사이는 ${R.GAP}일. 한 번에 ${R.TRAILS}갈래까지, 이미 본 세력이 먼저 이어진다`], [`흔적 ${R.SIGNS}번`, '이름은 아직 모른다'], ['이름', '세력도와 세력 전쟁에 들어온다']]],
      ['유혹과 대가', [['찾아온 사람', `안전하지 않은 곳에서 ${percent(R.MEET)}`], ['받는다', '힘을 얻고 무언가를 잃는다'], ['막거나 묻는다', '사람을 구하거나 약점을 듣는다'], ['거절하면', `${R.AGAIN}일 뒤 다른 사람이 한 번 더 온다`]]],
      ['땅끝의 근거지', [['들어가는 길', `목표값 ${R.STEP_DC[0]}`], ['깊은 곳', `목표값 ${R.STEP_DC[1]}`], ['마지막 방', `목표값 ${R.CORE_DC}. 실패하면 내일 다시`], ['네 갈래', '끝낸다, 갖는다, 돌려놓는다, 떠난다'], ['남는 것', '떠나지 않았다면 그 세력의 무공 하나']]],
      ['세력끼리 부딪칠 때', [['두 세력', `한쪽 이름을 안 지 ${CLASH.KNOWN}일이 지났을 때. 다른 쪽은 싸움터에서 이름이 드러난다`], ['조짐', `${percent(CLASH.CHANCE)}. 싸움과 싸움 사이는 ${CLASH.GAP}일`], ['마주침', `다음 날부터 안전하지 않은 곳에서 ${percent(CLASH.MEET)}`], ['다섯 갈래', '이쪽 편, 저쪽 편, 구한다, 멈춘다, 지켜본다'], [`${CLASH.STAY}일이 지나면`, '힘이 센 쪽이 이길 확률이 높게, 저희끼리 끝난다']]]
    ],
    tables: () => tableHtml('일곱 세력', ['이름', '근거지', '첫 흔적이 보이는 때', '가르치는 것', '남는 무공'], SECT_IDS.map(id => { const s = SECTS[id]; return [s.name, `${getCity(s.city).name} ${s.place}`, { people: '사람과 이야기하거나 일할 때', fight: '싸움에서 이긴 뒤', still: '수련하거나 쉬거나 먼 길을 갈 때' }[s.signs[0].when], s.creed, s.art.name]; }))
      + tableHtml('유혹의 값', ['세력', '얻는 것', '잃는 것', '되찾는 길'], [
        ['마교', `무력 +${OFFER.magyo.stat[1]}, 공력(없으면 귀력) 그릇 +${OFFER.magyo.room}`, `가장 가까운 사람의 신뢰 -${OFFER.magyo.trust}, 딸과의 유대 -${OFFER.magyo.bond}`, '사원을 끝내거나 돌려놓으면 돌아온다'],
        ['혈교', `죽을 상처에서 한 번 살아난다(체력 ${percent(OFFER.hyeolgyo.hp)}), 마지막 상대의 약점 하나`, `딸과의 유대 -${OFFER.hyeolgyo.bond}, 살아날 때 다시 -${OFFER.hyeolgyo.back}`, `혈거지를 끝내거나 돌려놓으면 처음 ${OFFER.hyeolgyo.bond}이 돌아온다`],
        ['북해빙궁', `잠식 0, 역류 경고 사라짐, ${OFFER.bingung.days}일 동안 잠식 없음`, '그동안 딸과의 유대가 오르지 않는다', '날이 지나거나, 수정이를 만나면 녹는다'],
        ['성전의 빛', `판정에 실패해 다칠 때 ${OFFER.light.times}번, 잃은 체력의 ${percent(OFFER.light.part)}를 되찾는다`, `딸과의 유대 -${OFFER.light.bond}, 영향력 -${OFFER.light.stat[1]}`, '성소를 끝내거나 돌려놓으면 돌아온다'],
        ['역성단', `이능 +${OFFER.yeok.stat[1]}, 체력이 ${percent(OFFER.yeok.low)} 아래면 ${OFFER.yeok.times}번 ${percent(OFFER.yeok.hp)}까지 회복`, `세계 안정 -${OFFER.yeok.stability}, 회복할 때마다 다시 -${OFFER.yeok.more}`, `예배당을 끝내거나 돌려놓으면 처음 ${OFFER.yeok.stability}이 돌아온다`],
        ['오독교', `영향력 +${OFFER.odok.stat[1]}, 신뢰를 얻을 때 ${OFFER.odok.times}번 +${OFFER.odok.gain} 더`, `그때마다 가장 믿어 주던 다른 사람의 신뢰 -${OFFER.odok.loss}, 딸과의 유대 -${OFFER.odok.bond}`, '섬을 끝내거나 돌려놓으면 줄어든 신뢰와 유대가 돌아온다'],
        ['남만야수궁', `기동 +${OFFER.yasu.stats[0][1]}, 내구 +${OFFER.yasu.stats[1][1]}, 싸움에서 이기면 ${OFFER.yasu.times}번 체력 ${percent(OFFER.yasu.heal)} 회복`, `영향력 -${OFFER.yasu.speech[1]}, 딸과의 유대 -${OFFER.yasu.bond}`, '골짜기를 끝내거나 돌려놓으면 영향력과 유대가 돌아온다']])
      + tableHtml('성전의 빛과 역성단은 원수', ['무엇을 했나', '생기는 일'], [['한쪽의 약속을 받았다', `다른 쪽의 평판 ${R.RIVAL_REP}, 다른 쪽과 한 약속은 깨진다`], ['한쪽의 마음을 돌려놓았다', `다른 쪽을 돌려놓는 목표값 -${R.HELP}`]])
      + tableHtml('세력 충돌의 결과', ['무엇을 했나', '두 세력에 생기는 일', '그 밖에'], [
        ['한쪽 편을 들어 이겼다', `이긴 쪽 평판 +${CLASH.REP.won}, 힘 +${CLASH.WON}. 진 쪽 평판 ${CLASH.REP.lost}, 힘 ${CLASH.LOST}`, `진 쪽의 마지막 방 목표값 -${R.HELP}`],
        ['사람들을 구했다', `둘 다 평판 +${CLASH.REP.rescue}, 힘 ${CLASH.BOTH}`, '세계 안정 +3'],
        ['싸움을 멈췄다', `둘 다 평판 +${CLASH.REP.truce}`, `세계 안정 +4, 두 세력을 돌려놓는 목표값 -${R.HELP}`],
        ['지켜보았다', `둘 다 힘 ${CLASH.BOTH}`, '세계 안정 -2'],
        ['만나지 못했거나 졌다', '한쪽이 이기고 한쪽이 약해진다', '소식으로 듣는다']])
      + tableHtml('부딪치는 여덟 짝', ['두 세력', '사건'], Object.entries(CLASHES).map(([id, c]) => [id.split('|').map(x => SECTS[x].name).join(', '), c.title]))
      + tableHtml('마지막 방의 목표값', ['무엇을 했나', '바뀌는 값'], [['세력 충돌에서 졌다', `-${R.HELP}`], ['세력 충돌을 멈추게 했고, 돌려놓는다', `-${R.HELP}`], ['약점을 들었다', `-${R.HELP}`], ['유혹을 받았고, 갖는다', `-${R.HELP}`], ['유혹을 받았고, 사람들을 구한다', `+${R.HELP}`], [`설월심에게 딸의 이야기를 할 때 유대 ${R.WARM} 이상`, `-${R.HELP}`]])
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
function housesHtml(trial) {
  const { open } = trial.state.story;
  const first = trial.days.find(d => Object.keys(d.houses).length)?.houses || {};
  return tableHtml('재벌 판도', ['순위', '집', '첫 자금', '지금 자금', '회사', '지금'], chaebolStatus(open).map(h => [h.gone ? '-' : h.rank, h.name, `${first[h.id] ?? '-'}조`, h.gone ? '-' : `<meter min="0" max="100" value="${h.cash}"></meter> ${h.cash}조`, h.firms.length, h.gone ? `${h.gone.day}일째 ${houseOf(h.gone.by).name}에게 무너졌다` : h.now]))
    + `<h5>일어난 일</h5>${recordHtml((open.chaebol?.log || []).map(e => ({ day: e.day, mine: ['won', 'seized', 'betrayed', 'fall', 'crowned'].includes(e.kind), text: houseText(open, e, e.day) })), esc)}`;
}
function lastHtml(ending, id) {
  const c = ending.cast.find(x => x.id === id);
  const isSame = c.text === c.written;
  return `<h5>살아온 기록</h5>${c.record.length ? recordHtml(c.record, esc) : '<p class="field-help">조용히 지냈습니다.</p>'}
    <div class="lv-pair"><section><h5>원래 뒷이야기</h5><p>${esc(c.written)}</p></section><section><h5>살아온 일이 바꾼 뒷이야기</h5><p>${isSame ? '바뀌지 않았습니다.' : esc(c.text)}</p></section></div>`;
}

/** Opens the page of one engine: 'people', 'factions', 'records', 'houses', 'intrigue' and 'market' of the player's part among the houses, or 'powers', 'trade' and 'magic'. */
export function openLiving(root, titleBox, kind) {
  if (!PAGES[kind]) { (POWER_KINDS.includes(kind) ? openPowerTrial : openMoneyTrial)(root, titleBox, kind); return; }
  const page = PAGES[kind];
  titleBox.textContent = page.title;
  if (page.isRules) {
    root.innerHTML = `<p class="field-help">${page.about} 모든 숫자는 게임의 규칙에서 바로 읽어 옵니다.</p>${page.flows.map(flowHtml).join('')}<h4>규칙의 숫자</h4>${page.tables()}`;
    return;
  }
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
    const box = root.querySelector('.lv-average'); // Another page may have taken its place by then
    timer = setTimeout(() => { if (box.isConnected) box.innerHTML = averageHtml(kind, opts); }, 250);
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', event => { if (event.target.name === 'number') event.target.value = Math.min(9999, Math.max(1, Math.round(Number(event.target.value) || 1))); run(); });
  form.querySelector('[data-another]').addEventListener('click', () => { form.elements.number.value = 1 + Number(form.elements.number.value) % 9999; run(); });
  result.addEventListener('change', event => { if (event.target.matches('[data-who]')) { chosen = event.target.value; showPerson(); } });
  run();
}
