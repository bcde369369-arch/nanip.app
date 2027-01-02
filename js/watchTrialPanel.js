// The engine pages of the world that goes on by itself and of the souls: the tide of war, the clock and the news, the named, the heads of powers,
// what breaks in, the rumours, and how souls are drunk, bound and grown.
import { CLAN, CLANS, CLAN_IDS, clanStatus } from './core/fiveClans.js?v=1.6.0';
import { GIVES, SCHOOL, SCHOOLS, SCHOOL_IDS, schoolStatus } from './core/nineSchools.js?v=1.15.0';
import { SEAL, sealStatus } from './core/sealHouses.js?v=1.17.0';
import { BOOK_LINES, CLAUSES, PRICES, SEALED } from './core/sealStory.js?v=1.1.0';
import { STRONG, strongStatus } from './core/strongHouses.js?v=1.3.0';
import { FORGES, TURFS } from './core/strongStory.js?v=1.1.0';
import { DARK, darkStatus } from './core/bloodCold.js?v=1.2.0';
import { CARDS, TEMPERS, TRAITS } from './core/factionCards.js?v=1.2.0';
import { MIND, previewOf } from './core/factionMind.js?v=1.3.0';
import { powerStatus } from './core/livingFactions.js?v=1.15.0';
import { factionName } from './core/openWorld.js?v=1.137.0';
import { CUPS, KILLERS } from './core/bloodColdStory.js?v=1.0.0';
import { RANKS } from './core/schoolStory.js?v=1.1.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { BENT, COUNCIL, councilStatus } from './core/dragonCouncil.js?v=1.5.0';
import { AGENDAS, TURNS } from './core/councilStory.js?v=1.0.1';
import { moneyText } from './core/money.js?v=1.0.0';
import { TALE, taleCounts, toldBy } from './core/tales.js?v=1.4.0';
import { RACES, RACE_IDS, RISE_DAYS, SIEGE_DAYS, TIDE } from './core/earthWar.js?v=1.9.0';
import { FRONT, LINES } from './core/frontLine.js?v=1.2.0';
import { FOLLOW } from './core/follow.js?v=1.5.0';
import { ALERTS, ALERT_NAMES, WIRE, WIRE_KINDS } from './core/newsWire.js?v=1.13.0';
import { HEADS } from './core/powerHeads.js?v=1.1.0';
import { BEASTS, beastStatus, beastWords } from './core/livingBeasts.js?v=1.3.0';
import { RATE } from './core/realClock.js?v=1.1.0';
import { RUMOR, RUMORS } from './core/sectRumors.js?v=1.2.0';
import { SECTS } from './core/hiddenSects.js?v=1.9.0';
import { BODY, GROWTH, LOW, MEND_HOURS } from './core/servantBody.js?v=1.9.0';
import { AWAKE_MOST, SOUL_SIZES } from './core/soulBinding.js?v=1.49.0';
import { HUMAN, SHARE, TIRES, WORTH, beastWorth } from './core/soulDrink.js?v=1.1.0';
import { FIGURES, figureStatus } from './core/warFigures.js?v=1.3.0';
import { FOLLOWING, PATHS, REAL_DAY, SOUL_TRIAL, WATCH, awayTrial, bindTrial, drinkTrial, headsAfter, levelsOf, watchCounts, watchTrial } from './core/watchTrial.js?v=1.58.0';
import { esc, percent, tableHtml } from './heartCalcPanel.js?v=1.124.0';
import { lineChart, wakeChart } from './trialChart.js?v=1.0.0';
import { logHtml, openTrialPage, selectHtml } from './trialPage.js?v=1.111.0';

// Lines need more room between their colours than the lands of the map do, for those who see few of them
const COLORS = { legion: '#d95926', horn: '#199e70', winter: '#3987e5', swarm: '#c98500' };
const once = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const S = SOUL_TRIAL;
const meanOf = (all, of) => all.reduce((sum, x) => sum + of(x), 0) / all.length;
const perReal = (n, days) => once(n / days * REAL_DAY);
const TALE_NAMES = { siege: '무너지는 도시', beast: '괴수 곁에서', still: '이상한 일', record: '발견된 기록' };
const TALE_ENDS = { held: '지켜 냄', died: '쓰러짐', fled: '숨음', lost: '소식 끊김', stays: '남음', gone: '떠남', fell: '쓰러짐', a: '첫째 결말', b: '둘째 결말', open: '모두 발견됨' };
const REAL = `현실 하루는 게임 ${REAL_DAY}일입니다.`;
const tiles = list => `<ul class="lv-tiles">${list.map(([label, n]) => `<li><b>${n}</b>${label}</li>`).join('')}</ul>`;
const lineLog = (list, mine = x => x.b) => list.map(x => ({ day: x.d, mine: Boolean(mine(x)), text: x.t }));
const caption = opts => `다른 세계 ${WATCH.worlds}개의 평균 (게임 ${opts.days}일)`;
const isRaise = x => ['head', 'crown', 'split'].includes(x.a);
const race = RACE_IDS.map(id => ({ id, label: RACES[id].name, color: COLORS[id], of: d => d.held[id] }));

const PAGES = {
  war: {
    title: '침략 전쟁 엔진 · 밀물과 썰물',
    about: '네 종족이 밀물처럼 도시를 빼앗고 썰물처럼 잃습니다. 종족마다 때가 달라서 전쟁은 끝나지도, 굳지도 않습니다.',
    flows: [
      ['도시가 넘어가는 길', [['밀물', '종족마다 노리는 도시의 수가 천천히 오르내린다'], ['공격', '가진 땅에서 가까운 도시부터'], [`${SIEGE_DAYS}일`, '버티거나 넘어간다. 당신이 가면 바꿀 수 있다'], ['점령', `${TIDE.HELD_DAYS}일 뒤부터 사람들이 일어설 수 있다`]]],
      ['도시가 돌아오는 길', [['썰물', '가진 도시가 노리는 수보다 많아지면'], ['봉기', `${RISE_DAYS}일 동안 싸운다`], [percent(TIDE.FREES), '해방된다'], ['아니면', '눌리고, 다시 일어설 날을 기다린다']]]
    ],
    note: `아무도 게임을 하지 않는 세계를 그대로 흘려보냅니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const last = t.days.at(-1);
      this.days = t.days;
      return tiles([['빼앗긴 도시', last.all], ['함락', last.lost], ['해방', last.freed], ['지금 봉기', last.rising]])
        + `<h5>종족마다 가진 도시</h5>${lineChart(t.days, race, '날마다 종족이 가진 도시의 수')}`
        + `<details><summary>날마다의 숫자</summary>${tableHtml('종족이 가진 도시', ['날', ...race.map(r => r.label), '모두'], t.days.map(d => [`${d.day}일째`, ...race.map(r => r.of(d)), d.all]))}</details>`
        + logHtml('전쟁 소식', lineLog(t.wire.filter(x => x.k === 'war').slice(-80)));
    },
    after(box) { wakeChart(box, this.days, race); },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '가장 적은 세계', '가장 많은 세계'], [['마지막 날 빼앗긴 도시', w => w.days.at(-1).all], ['함락', w => w.days.at(-1).lost], ['해방', w => w.days.at(-1).freed]].map(([name, of]) => [name, once(meanOf(all, of)), Math.min(...all.map(of)), Math.max(...all.map(of))])),
    tables: () => tableHtml('밀물의 규칙', ['규칙', '값'], [['한 종족이 노리는 도시', `세계 도시의 ${once(TIDE.MID * 100)}%쯤. 때에 따라 ±${once((TIDE.SWING + TIDE.YEARS) * 100)}%`], ['밀물에서 다음 밀물까지', `${TIDE.LONG.join('~')}일, 종족마다 다르다`], ['다 자라는 데', `${TIDE.GROWS}일`], ['당신이 있는 도시', `${TIDE.NEAR_SLOW}일에 한 번 넘보기도 한다`], ['종족끼리 도시를 빼앗을 확률', `하루 ${percent(TIDE.QUARREL)}`], ['지구가 다 넘어가는 일', '없다. 도시의 40%에서 멈춘다']])
  },
  time: {
    title: '현실 시간 · 속보 엔진',
    about: `현실 1시간에 게임 ${RATE}시간이 흐릅니다. 게임을 꺼도 멈추지 않고, 돌아오면 그동안의 일을 한꺼번에 계산해 가장 큰일부터 알려 줍니다.`,
    flows: [
      ['자리를 비운 동안', [['끈다', '마지막으로 움직인 때를 적어 둔다'], ['흐른다', `현실 ${24 / RATE}시간이 게임 하루`], ['돌아온다', '빈 시간을 하루씩 계산한다'], ['알림', `가장 큰일 ${WIRE.MISSED}가지. 따라가는 이름이 먼저다`]]],
      ['속보가 만들어지는 길', [['규칙', '전쟁, 세력, 재벌, 사람, 전사, 소문'], ['시각', '일어난 분까지 적는다'], ['속보창', '새 소식부터'], ['정리', `큰일을 먼저 남기고 ${WIRE.KEEP}줄까지`]]]
    ],
    note: `게임을 시작하고 며칠 뒤에 껐다가 돌아온 사람이 보게 될 것을 계산합니다. ${REAL}`,
    field: `<label><span>세계 번호</span><input type="number" name="number" value="1" min="1" max="9999" inputmode="numeric"></label>${selectHtml('begin', '끈 날', [[5, '게임 5일째'], [20, '게임 20일째'], [40, '게임 40일째']].map(([n, l]) => [String(n), l]), 20)}${selectHtml('away', '비운 시간 (현실)', [['1', '1시간'], ['6', '6시간'], ['12', '12시간'], ['24', '하루'], ['72', '사흘'], ['168', '일주일'], ['720', '한 달']], 24)}`,
    read: e => ({ number: Math.min(9999, Math.max(1, Math.round(Number(e.number.value) || 1))), begin: Number(e.begin.value), away: Number(e.away.value) }),
    result(opts) {
      const t = awayTrial(opts);
      const at = c => `${c.day}일째 ${c.hour}시`;
      return tiles([['게임에서 흐른 시간', t.hours >= 24 ? `${once(t.hours / 24)}일` : `${t.hours}시간`], ['그동안의 소식', `${t.count}줄`], ['빼앗긴 도시', `${t.held[0]} → ${t.held[1]}`]])
        + `<p>${at(t.clock[0])}에 끄고 ${at(t.clock[1])}에 돌아온다.</p><h5>돌아오면 먼저 보이는 소식</h5>${t.told.length ? tableHtml('가장 큰일', ['때', '소식'], t.told.map(x => [`${x.d}일째`, esc(x.t)])) : '<p class="field-help">큰일이 없었습니다.</p>'}`;
    },
    tables: () => tableHtml('시간의 규칙', ['현실', '게임'], [['15분', `${RATE / 4}시간`], ['1시간', `${RATE}시간`], [`${24 / RATE}시간`, '하루'], ['하루', `${REAL_DAY}일`], ['일주일', `${REAL_DAY * 7}일`], ['한 달(30일)', `${REAL_DAY * 30}일`]])
      + tableHtml('비운 동안 지켜 주는 것', ['것', '어떻게'], [['돈과 책', '비운 동안 줄거나 빼앗기지 않는다'], ['맡은 부탁, 빚, 인수 제안의 기한', '비운 날만큼 뒤로 미룬다'], ['내가 다스리는 세력과 회사', '당신이 정해야 할 일은 돌아올 때까지 기다린다']])
  },
  names: {
    title: '전장 중계 · 이름 있는 죽음 엔진',
    about: '싸우는 도시마다 지키는 대장과 종족의 선봉장이 이름을 갖습니다. 싸움의 끝은 침략 전쟁 엔진이 정하고, 이 엔진은 누가 살고 죽는지와 중계를 맡습니다.',
    flows: [
      ['한 이름의 길', [['대장', '도시가 공격받으면 나타난다'], ['버틴다', '이긴 수가 쌓이고 이름이 알려진다'], ['넘어가면', `${percent(FIGURES.DIES)} 죽음, ${percent(FIGURES.FLEES)} 숨어서 봉기를 기다림`], ['복수', '남은 사람이 선봉장을 찾아 나선다']]],
      ['중계가 이어지는 길', [['형세', `${FRONT.LOW}~${FRONT.HIGH} 사이를 오르내린다`], [`${once(FRONT.STEP * 60 / RATE)}분마다`, '한 도시에서 새 문장 하나 (현실 시간)'], ['결판', '전쟁 엔진이 정한 시각에'], ['저장', '하지 않는다. 언제 봐도 같은 중계다']]]
    ],
    note: `아무도 게임을 하지 않는 세계에서 누가 쓰러지는지 봅니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const s = figureStatus(t.open);
      return tiles([['쓰러진 이름', t.dead.length], ['현실 하루에', perReal(t.dead.length, opts.days)], ['쓰러진 선봉장', t.dead.filter(x => x.s === 'foe').length], ['복수하려는 사람', s.avengers.length]])
        + tableHtml('지금 가장 두려운 이름', ['이름', '종족', '무너뜨린 도시', '뒤쫓는 사람'], s.champs.slice(0, 5).map(c => [esc(c.name), c.raceName, c.took, c.hunters.map(h => esc(h.name)).join(', ') || '-']))
        + (s.caps.length ? tableHtml('가장 오래 버틴 대장', ['이름', '도시', '지켜 낸 횟수'], s.caps.slice(0, 5).map(c => [esc(c.name), c.city, c.wins])) : '')
        + logHtml('쓰러진 사람들', t.dead.map(x => ({ day: x.d, mine: x.s === 'foe', text: `${x.city} · ${x.r} ${x.n}${x.w ? `, ${x.w}` : ''}` })));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 하루에'], [['쓰러진 이름', w => w.dead.length], ['그중 선봉장', w => w.dead.filter(x => x.s === 'foe').length], ['이름난 자의 죽음', w => w.wire.filter(x => ['champ', 'cap'].includes(x.a)).length]].map(([n, of]) => [n, once(meanOf(all, of)), perReal(meanOf(all, of), opts.days)])),
    tables: () => tableHtml('죽음의 규칙', ['규칙', '값'], [['선봉장', `종족마다 ${FIGURES.CHAMPIONS}명. 쓰러지면 후임이 온다`], ['도시가 버텼을 때 선봉장이 쓰러질 확률', percent(FIGURES.FALLS)], ['복수하려는 사람이 앞에 있으면', `+${percent(FIGURES.REVENGE)}`], [`도시 ${FIGURES.GREAT}곳을 무너뜨렸으면`, `+${percent(FIGURES.FEARED)}`], ['쓰러진 이름을 기억하는 수', `${FIGURES.DEAD}명`], ['죽지 않는 사람', '아이, 당신의 사람']])
      + tableHtml('중계 문장', ['때', '가짓수'], Object.entries({ opening: '싸움의 첫머리', grind: '밀고 당김', losing: '밀릴 때', winning: '되밀 때', breaks: '무너질 때', rallies: '다시 설 때', last: '마지막 순간', night: '밤', revenge: '복수', ...Object.fromEntries(RACE_IDS.map(id => [id, RACES[id].name])) }).filter(([k]) => LINES[k]).map(([k, name]) => [name, LINES[k].length]).concat([['모두', Object.values(LINES).flat().length]]))
  },
  heads: {
    title: '우두머리의 죽음과 후계 엔진',
    about: '세력의 우두머리와 재벌 총수도 죽습니다. 반드시 전조가 먼저 오고, 빈 의자를 두고 두 사람이 다툰 뒤에 새 주인이 앉거나 세력이 갈라집니다.',
    flows: [
      ['세력의 의자가 비는 길', [['전조', '사흘째 보이지 않는다는 소문'], [`${HEADS.DEATH}일 뒤`, '암살, 배신, 또는 늙음'], [`${HEADS.CLAIM}일 뒤`, '두 사람이 유언장을 꺼낸다'], [`${HEADS.UNREST + HEADS.END}일 동안`, '사람과 금고가 움직인다'], ['결판', '새 주인, 숙청, 또는 갈라짐']]],
      ['재벌의 의자가 비는 길', [['앙숙', '사이가 가장 나쁜 집이 사람을 산다'], ['죽음', '총수가 돌아오지 못한다'], ['다툼', '재벌 전쟁 엔진의 후계 다툼으로 이어진다'], [`${HEADS.HEIRS_AFTER}일 뒤`, '다음 후계자 둘이 자라난다']]]
    ],
    note: `죽음은 드문 일이라 120일로 돌리면 잘 보입니다. ${REAL}`,
    trial: { ...WATCH, days: 60 }, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const n = a => t.wire.filter(x => x.a === a).length;
      return tiles([['우두머리와 총수의 죽음', n('head')], ['새 주인', n('crown')], ['갈라진 세력', n('split')], ['현실 한 주에', once(n('head') / opts.days * REAL_DAY * 7)]])
        + tableHtml('마지막 날의 우두머리', ['세력', '우두머리', '앉은 날'], headsAfter(t).map(h => [`${esc(h.power)}${h.isBorn ? ' (갈라져 나옴)' : ''}`, h.isEmpty ? `빈자리${h.two ? ` (${h.two.map(x => esc(x.name)).join(', ')})` : ''}` : esc(h.name), h.since > 1 ? `${h.since}일째` : '처음부터']))
        + logHtml('의자를 둘러싼 일', lineLog(t.wire.filter(x => isRaise(x) || (x.k === 'power' && x.b && x.a !== 'war') || /사흘째|빈 의자|밤새 불|먼저 먹어/.test(x.t)), isRaise));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 한 주에'], [['죽음', 'head'], ['새 주인', 'crown'], ['갈라짐', 'split']].map(([name, a]) => { const m = meanOf(all, w => w.wire.filter(x => x.a === a).length); return [name, once(m), once(m / opts.days * REAL_DAY * 7)]; })),
    tables: () => tableHtml('후계의 규칙', ['규칙', '값'], [['시작하는 날', `게임 ${HEADS.FROM}일째부터`], ['세력의 다음 일까지', `적어도 ${HEADS.GAP}일. 그 뒤로 하루 ${percent(HEADS.CHANCE)}`], ['재벌의 다음 일까지', `적어도 ${HEADS.HOUSE_GAP}일. 그 뒤로 하루 ${percent(HEADS.HOUSE_CHANCE)}`], ['갈라져 나오는 세력', `한 세계에 ${HEADS.SPLITS}까지`], ['죽지 않는 우두머리', '딸을 데려간 세력의 주인은 그 이야기가 끝날 때까지']])
  },
  beasts: {
    title: '이름 있는 괴물 엔진',
    about: '게이트에서 나온 괴물이 아무도 보지 않아도 삽니다. 떠돌고, 먹고, 저희끼리 잡아먹습니다. 오래 버틴 것은 이름을 얻고, 가장 큰 것은 도시의 주인이 됩니다.',
    flows: [
      ['한 괴물의 일생', [['태어남', `하루 ${percent(BEASTS.BORN)}. 세계에 ${BEASTS.MOST}마리까지`], ['떠돎', '가까운 도시로. 피 냄새가 나는 전쟁터를 좋아한다'], ['이름', `힘 ${BEASTS.NAME}, ${BEASTS.NAME_DAYS}일을 넘기면`], ['조짐', '쥐가 사라지고, 도시를 한 바퀴 돈다'], ['도시의 주인', `힘 ${BEASTS.LORD}, ${BEASTS.LORD_DAYS}일. 세계에 ${BEASTS.LORDS}마리까지`]]],
      ['당신과의 인연', [['당신이 진다', '그 괴물은 세상에 남는다'], ['자란다', `이길 때마다 힘 +${BEASTS.GROWS}`], ['기억한다', '다시 만나면 당신을 알아본다'], ['끝낸다', '이름 있는 것은 돈 2배, 도시의 주인은 4배'], ['몰아낸다', '주인은 힘으로만 끝난다. 다른 길로는 옆 도시로 떠난다']]]
    ],
    note: `주인이 나오려면 오래 걸려 120일로 돌리면 잘 보입니다. ${REAL}`,
    trial: { ...WATCH, days: 60 }, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const s = beastStatus(t.open);
      return tiles([['살아 있는 괴물', s.count], ['이름을 얻은 것', s.named.length], ['도시의 주인', s.lords.length], ['끝난 이름', s.fallen.length]])
        + (s.named.length ? tableHtml('지금 이름 있는 괴물', ['이름', '있는 곳', '크기', '산 날', '잡아먹은 수'], s.named.map(b => [esc(b.name), `${esc(b.city)}${b.lord ? ' (주인)' : ''}`, '★'.repeat(b.size), t.days.at(-1).day - b.born, b.ate])) : '')
        + logHtml('괴물의 소식', lineLog(t.wire.filter(x => x.k === 'beast'), x => x.a));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 한 주에'], [['괴물의 소식', x => x.k === 'beast'], ['새 주인', x => x.a === 'lord'], ['주인의 죽음', x => x.a === 'slain']].map(([name, is]) => { const m = meanOf(all, w => w.wire.filter(is).length); return [name, once(m), once(m / opts.days * REAL_DAY * 7)]; })),
    tables: () => tableHtml('삶의 규칙', ['규칙', '값'], [['하루에 자라는 힘', `${BEASTS.FEED.join('~')}. 전쟁터에서는 ${1 + BEASTS.WAR_FEED}배`], ['하루에 도시를 옮길 확률', percent(BEASTS.MOVE)], ['한 도시에서 만난 둘이 싸울 확률', `하루 ${percent(BEASTS.EATS)}. 큰 쪽이 이기기 쉽다`], ['잡아먹으면', `상대 힘의 ${percent(BEASTS.SHARE)}와 몸의 특징 하나를 얻는다`], ['사냥꾼에게 쓰러질 확률', `하루 ${percent(BEASTS.HUNTED)}, 도시의 주인은 ${percent(BEASTS.LORD_HUNTED)}`], ['주인이 있는 도시의 방어', `-${percent(BEASTS.DRAG)}`], ['주인이 못 되는 곳', '전쟁 중인 도시와 이야기의 중심 도시']])
      + tableHtml('이름과 글', ['무엇', '가짓수'], [['이름', '여덟 종류에 다섯씩, 이름 붙인 도시까지 더해 갈린다'], ['소식 문장', beastWords()]])
  },
  clans: {
    title: '육대세가 엔진',
    about: '이름 있는 괴수가 나타나면 여섯 가문이 저마다 다른 뜻을 품고 모여듭니다. 한 가문의 뜻만 이루어집니다. 당신이 없어도 다투고 끝을 냅니다.',
    flows: [
      ['괴수를 둘러싸다', [['부름', `지난 사냥이 끝나고 ${CLAN.REST}일 뒤, 이름 있는 괴수에게`], ['모임', `적어도 ${CLAN.LEAST}가문`], ['하루하루', `저마다 ${CLAN.STEP[0]}~${CLAN.STEP[1]}씩 다가간다. 세력이 클수록 빠르고, 괴수가 클수록 느리다`], ['끝', `먼저 ${CLAN.GOAL}에 닿은 가문의 뜻대로. ${CLAN.DAYS}일이 지나면 괴수가 모두 떨쳐 낸다`]]],
      ['서로 막는다', [['훼방', `하루 ${percent(CLAN.SPOIL)}. 뒤처진 가문이 앞선 가문을 ${CLAN.SPOILS} 끌어내린다`], ['괴수의 습격', `하루 ${percent(CLAN.BITE)}. 한 가문이 ${CLAN.BITES} 물러난다`], ['원한', '막을 때마다 두 가문의 사이가 나빠져 세력 전쟁으로 번진다']]],
      ['당신이 끼어들면', [['한쪽을 돕는다', `그 가문이 ${CLAN.HELP} 나아간다. 나머지는 당신을 기억한다`], ['둘을 돕는다', '먼저 도운 가문이 싫어한다'], ['모두 속인다', '여섯 가문의 일이 반으로 줄고, 괴수와 단둘이 남는다']]],
      ['가문의 비밀', [['가주를 만난다', '본거지에 찾아가서'], ['비밀을 본다', `사이가 ${CLAN.ASK} 이상이면`], ['묻어 두거나 알린다', '묻으면 깊은 믿음을, 알리면 원한을 산다'], ['선물', `사이가 ${CLAN.GIFT} 이상이면 한 번`]]]
    ],
    note: `가둔 괴수는 언젠가 풀려날 수 있습니다. 당가, 제갈, 황금이 가둔 것은 ${CLAN.BACK_AFTER}일 뒤부터 더 커져서 돌아오기도 합니다. AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const { list, hunt, past, kept } = clanStatus(watchTrial(opts).state);
      return tiles([['끝난 사냥', past.length], ['지금', hunt ? `${esc(hunt.city)}의 ${esc(hunt.name)}` : '없음'], ['갇혀 있는 괴수', kept.length]])
        + tableHtml('여섯 가문', ['가문', '뜻', '힘', '이룬 일'], list.map(c => [esc(c.name), esc(c.aim), c.power, c.wins]))
        + tableHtml('사냥의 끝', ['날', '괴수', '도시', '끝'], past.map(p => [`${p.d}일째`, esc(p.n), esc(p.city), p.by ? `${esc(p.by)}의 뜻` : { broke: '괴수가 떨쳐 냄', left: '흩어짐', yours: '당신' }[p.how]]));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 하루에'], [['시작한 사냥', w => w.open.clans?.n || 0], ...CLAN_IDS.map(id => [`${CLANS[id].name}의 뜻대로`, w => (w.open.clans?.past || []).filter(p => p.by === id).length]), ['괴수가 떨쳐 냄', w => (w.open.clans?.past || []).filter(p => p.how === 'broke').length]].map(([name, count]) => { const m = meanOf(all, count); return [name, once(m), once(m / opts.days * REAL_DAY)]; })),
    tables: () => tableHtml('여섯 가문의 뜻', ['가문', '본거지', '가주', '괴수를'], CLAN_IDS.map(id => [CLANS[id].name, getCity(CLANS[id].city).name, CLANS[id].head, CLANS[id].aim]))
  },
  seals: {
    title: '봉인과 해제 엔진',
    about: '봉마검류는 닫고 해금가는 엽니다. 두 집안이 칠혼기록경을 사이에 두고 당깁니다.',
    flows: [
      ['책의 자물쇠', [['연다', `해금가에서 ${SEAL.REST}일에 하나. 귀력 최대 +${SEAL.WIDER}`], ['값', Object.values(PRICES).map(p => p.note).join(', ')], ['다시 잠근다', `봉마검류에서 ${SEAL.CLOSE}만 원. 기억이 돌아온다`]]],
      ['계약', [['맺는다', Object.values(CLAUSES).map(c => `${c.name} ${c.days}일 ${c.pay}만 원`).join(', ')], ['지키는 동안', '싸움 판정 +1'], ['어기면', `귀력 -${SEAL.RECOIL}, 봉마검류 ${SEAL.BREAK}, 집행검사가 온다`]]],
      ['갈라진 봉인', [['생긴다', `${SEAL.GAP[0]}~${SEAL.GAP[1]}일마다 가까운 도시에. ${SEAL.DAYS}일 안에 끝난다`], ['편을 든다', '닫거나, 열거나, 둘 다 밀치고 직접 상대한다'], ['바다 밑의 문', `열릴 때마다 +${SEAL.PUSH}, 닫힐 때마다 -${SEAL.PUSH}. 봉인 열쇠를 넘기면 +${SEAL.KEY_PUSH}. 다 차면 이름 있는 괴수가 모두 커진다`]]]
    ],
    note: `AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const s = sealStatus(watchTrial(opts).state);
      return s ? tiles([['바다 밑의 문', `${s.door}%`], ['문이 열린 횟수', s.doors], ['갈라진 봉인', s.n]]) + tableHtml('최근에 끝난 봉인', ['날', '도시', '무엇', '어떻게'], s.past.map(p => [p.d, esc(p.city), esc(p.name), esc(p.how)])) : tiles([['두 집안', '아직 움직이지 않음']]);
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['바다 밑의 문', once(meanOf(all, w => w.open.seals?.door || 0))], ['문이 열린 횟수', once(meanOf(all, w => w.open.seals?.doors || 0))], ['갈라진 봉인', once(meanOf(all, w => w.open.seals?.n || 0))]]),
    tables: () => tableHtml('봉인된 것', ['이름', '장면'], SEALED.map(x => [x.name, x.text.split('\n')[0]])) + tableHtml('책에서 읽히는 글', ['자물쇠', '글'], BOOK_LINES.map((l, i) => [i + 1, l]))
  },
  strong: {
    title: '힘의 문파 엔진',
    about: '패천문은 대구의 거리를 힘으로 정하고, 천산문은 들어온 사람을 쇠처럼 두드립니다.',
    flows: [
      ['대구의 거리', [['퍼진다', `처음 두 곳, 그 뒤 ${STRONG.SPREAD.join('~')}일마다 한 곳`], ['뺏는다', '거리마다 다른 놀이로 겨루거나 놀이를 깬다'], ['지킨다', `${STRONG.RAID.join('~')}일마다 다시 온다. ${STRONG.WAIT}일 안에 가지 않으면 잃는다`], ['다스린다', `자릿세 한 곳당 하루 ${STRONG.TAX}만 원, 걷지 않으면 대구에서 영향력 판정 +${STRONG.HOME}`]]],
      ['돌의자', [['겨룬다', `거리 ${STRONG.BOSS_AT}곳을 가지면 문주 황패천과`], ['이기면', `모든 거리와 무력 판정 +${STRONG.BOW}. ${STRONG.AGAIN}일 뒤 다시 온다`], ['무릎 꿇기', `무력 판정 +${STRONG.BOW}, ${STRONG.DUE}일마다 상납 ${STRONG.TRIBUTE}만 원`]]],
      ['쇠문', [['들어간다', '다른 곳으로 갈 수 없다. 딸과의 유대가 날마다 1 줄어든다'], ['단련', `${STRONG.HOURS}시간에 한 번, 다섯 겹. 최대 체력 +${STRONG.LIFE}, 다칠 때 ${Math.round(STRONG.SOFTER * 100)}%씩 덜 다친다`], ['나온다', '다섯 겹을 채우거나, 산문에 부딪치거나, 환기구로 달아난다']]]
    ],
    note: `AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const s = strongStatus(watchTrial(opts).state);
      return s ? tiles([['패천문의 거리', `${s.theirs} / ${s.of}`]]) + tableHtml('대구의 거리', ['거리', '패장', '주인'], s.turfs.map(t => [esc(t.name), esc(t.hand), esc(t.who)])) : tiles([['힘의 문파', '아직 나타나지 않음']]);
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['패천문의 거리', once(meanOf(all, w => Object.keys(w.open.streets?.held || {}).length))]]),
    tables: () => tableHtml('거리의 놀이', ['거리', '패장', '그의 놀이', '놀이를 깨는 법'], TURFS.map(t => [t.name, t.hand, t.ways[0].text, t.ways[1].text])) + tableHtml('다섯 번의 단련', ['날', '장면'], FORGES.map(f => [f.title, f.text.split('\n')[0]]))
  },
  mind: {
    title: '세력 통합 엔진',
    about: '세력마다 카드 한 장이 있고, 관계와 싸움과 동맹은 카드에서 나옵니다. 새 세력은 카드만 있으면 함께 움직입니다.',
    flows: [
      ['관계', [['카드 두 장', '바라는 것과 못 견디는 것을 견준다'], ['다툰다', `같은 땅, 돈, 유물을 바라거나 한쪽이 바라는 것을 다른 쪽이 못 견딘다 (-${MIND.CLASH})`], ['가깝다', `같은 뜻을 가졌거나 같은 것을 못 견딘다 (+${MIND.SAME_FOE})`]]],
      ['기억', [['남는다', `전쟁 ${MIND.KEEPS.war}, 깨진 동맹 ${MIND.KEEPS.broken}, 동맹 +${MIND.KEEPS.pact}. 모두 ±${MIND.MEMORY}까지`], ['돌아온다', `감정은 ${MIND.DRIFT}일마다 1씩, 카드와 기억이 정한 자리로 돌아간다`]]],
      ['편', [['배신하면', `배신을 못 견디는 모든 곳이 멀어진다 (-${MIND.SPREAD})`], ['전쟁이 나면', `맞은 쪽의 동맹이 친 쪽을 미워한다 (-${MIND.SIDES})`]]],
      ['플레이어', [['돕거나 해치면', `사이가 ${MIND.RIPPLE} 이상 바뀔 때, 그 친구 ${MIND.HEARD}곳과 적 ${MIND.HEARD}곳도 ${MIND.PART * 100}%만큼 반응한다`], ['큰일은', `${MIND.DEED} 이상 바뀐 일은 세력마다 ${MIND.DEEDS}개까지 기억한다`]]]
    ],
    note: `새 세력은 도시괴전기 편집의 ‘세력’ 칸에서 넣습니다. 바라는 것을 비워 두면 설명에서 읽습니다. AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const { open } = watchTrial(opts).state.story;
      const nameOf = id => factionName(open, id);
      return tableHtml(caption(opts), ['세력', '힘', '전쟁', '동맹'], powerStatus(open).map(f => [nameOf(f.id), f.gone ? '무너짐' : f.power, f.wars.map(w => nameOf(w.foe)).join(', ') || '-', f.allies.map(nameOf).join(', ') || '-']));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['전쟁', 'war'], ['동맹', 'pact'], ['깨진 동맹', 'broken'], ['무너진 세력', 'fall']].map(([label, kind]) => [label, once(meanOf(all, w => w.open.powers.log.filter(e => e.kind === kind).length))])),
    tables: () => tableHtml('세력 카드', ['세력', '바라는 것', '못 견디는 것', '성격', '가까운 곳', '부딪치는 곳'], Object.values(CARDS).map(c => { const m = previewOf({ want: c.wants.map(t => TRAITS[t].name).join(' '), hate: c.hates.map(t => TRAITS[t].name).join(' ') }); const list = xs => xs.map(x => x.name).filter(n => n !== c.name).slice(0, 3).join(', ') || '-'; return [c.name, m.wants, m.hates || '-', TEMPERS[c.temper].name, list(m.friends), list(m.foes)]; }))
  },
  dark: {
    title: '용혈과 청한 엔진',
    about: '용혈문은 피를 나누어 주고, 청한파는 돈을 받고 밤에 찾아옵니다.',
    flows: [
      ['용의 피', [['마신다', `하루 한 잔, 모두 ${DARK.CUPS}잔`], ['부르는 밤', `둘째 잔부터 ${DARK.CALL_GAP - DARK.CUPS}~${DARK.CALL_GAP - DARK.CALL_AT}일마다. 지면 체력 -${DARK.CALL_HP}, 딸과의 유대 -2`], ['식힌다', `청한곡에서 ${DARK.COOL}만 원에 한 잔씩`], ['끝', '다섯 잔을 마시고 백룡현을 이기면 피가 더는 부르지 않는다']]],
      ['피가 풀린 물', [['생긴다', `${DARK.WELL_GAP.join('~')}일마다 한국의 한 도시에`], ['고른다', '막거나, 사람들을 달래거나, 피를 들이켠다']]],
      ['밤에 오는 사람', [['의뢰', `${DARK.HIT_GAP.join('~')}일마다. 플레이어를 가장 미워하는 세력이 돈을 낸다`], ['찾아온다', `${DARK.NIGHTS.join('~')}일마다. 집에도 온다. 딸이 곁에 있으면 오지 않는다`], ['끝낸다', `${DARK.NEED}번 살아남기, ${DARK.BUY}만 원에 되사기, 의뢰인을 알아내 ${DARK.TURN}만 원에 돌려보내기`]]]
    ],
    note: `AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const s = darkStatus(watchTrial(opts).state);
      return s ? tiles([['피가 풀린 물', s.wells], ['의뢰', s.hits]]) : tiles([['두 문파', '아직 나타나지 않음']]);
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['피가 풀린 물', once(meanOf(all, w => w.open.blood?.n || 0))], ['의뢰', once(meanOf(all, w => w.open.cold?.n || 0))]]),
    tables: () => tableHtml('다섯 잔', ['이름', '달라지는 것'], CUPS.map(c => [c.name, c.sign])) + tableHtml('밤에 오는 사람', ['이름', '장면'], KILLERS.map(k => [k.name, k.text.split('\n')[0]]))
  },
  schools: {
    title: '구파일방 엔진',
    about: '아홉 문파와 개방은 핏줄이 아니라 가르침으로 이어집니다. 들어가면 싸우는 방식이 달라지고, 공을 쌓으면 계급이 오릅니다.',
    flows: [
      ['들어가고 오른다', [['우두머리를 만난다', '본거지에 찾아가서'], ['시험', '문파마다 다르다. 떨어지면 다음 날 다시'], ['공', `문파의 일 ${SCHOOL.WORK}, 문파의 뜻대로 끝낸 이름 있는 괴수 ${SCHOOL.BEAST}, 돌려준 열쇠 ${SCHOOL.HOME}`], ['계급', RANKS.map((r, i) => `${r} ${SCHOOL.STEPS[i]}`).join(', ')]]],
      ['다른 길', [['떠난다', '배운 것을 모두 잃는다'], ['훔친다', `제자가 되지 않고 비전만 훔친다(목표 ${SCHOOL.STEAL_DC}). 얕게 배우고 쫓긴다`]]],
      ['사라지는 열쇠', [['사라짐', `${SCHOOL.FIRST}일 뒤 처음, 그 뒤로 ${SCHOOL.GAP[0]}~${SCHOOL.GAP[1]}일마다`], ['소문', '그 문파나 개방에서 도시를 듣는다'], ['되찾음', '열쇠를 쥔 것과 마주한다. 지면 다른 도시로 옮겨 간다'], ['고른다', '돌려주면 숨긴 기록 한 줄, 황금세가에 팔면 5천만 원과 원한']]]
    ],
    note: `열쇠가 많이 사라질수록 이름 있는 괴수가 자주 커집니다. 문파들은 세력 전쟁에는 끼지 않습니다. AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const s = schoolStatus(watchTrial(opts).state);
      return s ? tiles([['사라진 열쇠', `${s.lost} / ${s.of}`]]) + tableHtml('열 문파', ['문파', '본거지', '싸우는 방식', '열쇠'], s.list.map(c => [esc(c.name), esc(c.city), esc(c.style), esc(c.key || '제자리')])) : tiles([['문파', '아직 문을 열지 않음']]);
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['사라진 열쇠', once(meanOf(all, w => Object.keys(w.open.schools?.keys || {}).length))]]),
    tables: () => tableHtml('싸우는 방식', ['문파', '무엇이 달라지나', '1·2·3단계 값', '짐승을'], SCHOOL_IDS.map(id => [SCHOOLS[id].name, SCHOOLS[id].how, GIVES[id].join(' · '), SCHOOLS[id].stance]))
  },
  council: {
    title: '오룡회 엔진',
    about: '여섯 가문의 가주들이 몰래 모여 세상의 일을 돌로 정합니다. 당신이 모르는 동안에는 이유 없는 사건으로만 보입니다. 알게 되면 표를 하나씩 바꿀 수 있습니다.',
    flows: [
      ['열리고 정해진다', [['열림', `지난 회의가 끝나고 ${COUNCIL.REST}일 뒤. 열에 일곱은 당신 가까이`], ['안건', '한 가문이 꺼낸다. 같은 안건은 세 번 쉬고 돌아온다'], ['마음', '가문의 성격 + 서로의 사이 + 그날의 운'], ['흔들림', `하루 ${percent(COUNCIL.MOVES)}. 저희끼리 표 하나가 뒤집힌다`], ['결정', `${COUNCIL.DAYS}일 뒤 돌을 센다`]]],
      ['세 가지 문턱', [['보통 안건', '여섯 중 셋: 짐승의 몫, 균열의 자리, 화해, 금지된 책'], ['무거운 안건', '여섯 중 넷: 빼앗긴 도시, 도시 봉쇄, 숨은 칼, 비밀 협정'], ['특별 안건', '모두: 가문의 제명, 칠혼기록경']]],
      ['알게 되는 길', [['엿듣는다', `창문을 가린 찻집에 숨어든다(목표 ${COUNCIL.HEAR_DC})`], ['듣는다', `가주를 ${COUNCIL.KNOWN}명 만나거나, 한 가문의 비밀을 지켜 주면`]]],
      ['표를 바꾼다', [['한 번씩', '회의마다 한 사람에게 한 번'], ['설득', '가주마다 통하는 말이 다르다'], ['돈', '당가와 황금만 받는다'], ['비밀', '반드시 통한다. 대신 미움을 산다. 지켜 준다던 비밀이면 더'], ['위협', `목표 ${COUNCIL.FORCE_DC}. 이겨도 미움을 산다`]]]
    ],
    note: `굳은 표와 안건을 꺼낸 집의 표는 목표가 ${COUNCIL.FIRM_DC} 높고 값이 반 더 비쌉니다. 제명된 가문은 ${COUNCIL.OUT}일 뒤에 돌아옵니다. AI 비용이 들지 않습니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const { state, open } = watchTrial(opts);
      const c = councilStatus(state, id => factionName(open, id)) || { n: 0, past: [], sit: null };
      return tiles([['열린 회의', c.n], ['통과', c.past.filter(p => p.passed).length], ['지금', c.sit ? `${esc(c.sit.city)} · ${esc(c.sit.name)}` : '비어 있음']])
        + (c.sit ? tableHtml(esc(c.sit.ask), ['가문', '돌'], c.sit.votes.map(v => [esc(v.name), `${v.yes ? '찬성' : '반대'}${v.isFirm ? ' (굳음)' : ''}`])) : '')
        + tableHtml('지난 결정', ['날', '안건', '누구를', '찬성', '끝'], c.past.map(p => [`${p.d}일째`, esc(p.name), esc(p.t || p.w), `${p.yes} / ${p.of}`, p.passed ? '통과' : '부결']));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 하루에'], [['열린 회의', w => w.open.clans?.council?.n || 0], ['통과', w => (w.open.clans?.council?.past || []).filter(p => p.passed).length]].map(([name, count]) => { const m = meanOf(all, count); return [name, once(m), once(m / opts.days * REAL_DAY)]; })),
    tables: () => tableHtml('가문의 성격이 표에 주는 힘 (+는 찬성, -는 반대)', ['안건', '필요', ...CLAN_IDS.map(id => CLANS[id].name)], Object.entries(BENT).map(([a, by]) => [AGENDAS[a].name, AGENDAS[a].need, ...CLAN_IDS.map(id => (by[id] > 0 ? `+${by[id]}` : by[id]))]))
      + tableHtml('표를 바꾸는 값', ['가주', '설득', '돈'], CLAN_IDS.map(id => [CLANS[id].head, `${TURNS[id].talk.stat} ${TURNS[id].talk.dc}`, TURNS[id].buy ? moneyText(TURNS[id].buy.cost) : '받지 않는다']))
  },
  tales: {
    title: '연재 속보 · 발견된 기록 엔진',
    about: '속보를 소설처럼 읽게 합니다. 규칙은 누구의, 어느 도시의, 언제의 이야기인지만 고릅니다. 누가 살고 죽는지는 이야기가 아니라 전쟁이 정합니다.',
    flows: [
      ['무너지는 도시', [['고름', `${TALE.SIEGE[0]}~${TALE.SIEGE[1]}시간 안에 결판날 도시 하나`], ['주인공', '그 도시를 지키는 대장'], ['일곱 장면', '결판이 나기 전까지 나누어 온다'], ['결말', '지켜 냄, 쓰러짐, 숨음, 소식 끊김. 전쟁의 결과를 따른다']]],
      ['발견된 기록', [['조각 넷', `게임 ${TALE.PIECE}시간쯤에 하나씩`], ['열림', `마지막 조각이 나오면 ${TALE.OPEN_DAYS}일 동안`], ['찾아감', '그 도시에 가면 행동에 나온다'], ['만남', '숨은 세력의 흔적, 괴수, 또는 작은 사례금']]],
      ['이상한 일과 괴수 곁에서', [['이틀에 하나', '전쟁이 없는 도시에서'], ['괴수가 있으면', '이름 있는 괴수의 이야기가 섞인다'], ['결말', '괴수의 이야기는 그 괴수가 어떻게 되었는지를 따른다']]]
    ],
    note: `이야기는 미리 써 둔 글이라 AI 비용이 들지 않습니다. 오래 들려주지 않은 것부터 나옵니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const all = toldBy(t.open, Infinity);
      const { n } = t.open.tales || { n: 0 };
      return tiles([['들려준 이야기', n], ['현실 하루에', perReal(n, opts.days)], ['서로 다른 이야기', Object.keys(t.open.tales?.seen || {}).length]])
        + tableHtml('마지막 이야기들', ['이야기', '도시', '장면', '끝'], all.map(x => [`${esc(x.title)} <small>${TALE_NAMES[x.kind]}</small>`, esc(x.city), x.scenes.length, x.tale.end ? TALE_ENDS[x.tale.end.how] : '이어지는 중']))
        + all.slice(0, 3).map(x => `<details><summary>${esc(x.title)} · ${esc(x.city)} 읽기</summary>${x.scenes.map(s => `<p><b>${s.isEnd ? '마지막' : s.n}</b> ${s.lines.map(esc).join('<br>')}</p>`).join('')}</details>`).join('');
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 하루에'], [['들려준 이야기', w => w.open.tales?.n || 0], ['서로 다른 이야기', w => Object.keys(w.open.tales?.seen || {}).length]].map(([name, count]) => { const m = meanOf(all, count); return [name, once(m), once(m / opts.days * REAL_DAY)]; })),
    tables: () => { const c = taleCounts(); return tableHtml('써 둔 글', ['종류', '이야기'], [['무너지는 도시', `${c.siege} (결말 넷씩)`], ['괴수 곁에서', `${c.beast} (결말 셋씩)`], ['이상한 일', `${c.still} (결말 둘씩)`], ['발견된 기록', c.record], ['장면과 조각을 모두 더하면', c.scenes]]); }
  },
  alerts: {
    title: '긴급 속보 · 따라가기 엔진',
    about: '세계에서 일어난 일 가운데 화면을 멈춰 세울 만한 것만 골라 그림과 함께 띄웁니다. 별표한 이름과 도시의 일은 작아도 먼저 옵니다.',
    flows: [
      ['속보가 뜨는 길', [['표시', '큰일에만 붙는다'], ['무게', '함께 온 것 가운데 가장 큰 하나'], ['쉼', '적어도 75초에 하나'], ['화면', '주사위와 싸움 중에는 뜨지 않는다']]],
      ['이름을 따라가는 길', [['☆', `한 번에 ${FOLLOW.MOST}명까지`], ['연대기', `${FOLLOW.LOG}줄까지 쌓인다`], ['지금', '어디서 무엇을 하는지'], ['끝', '쓰러지면 복수하려는 사람을 이어서 따라갈 수 있다']]]
    ],
    note: `화면을 줄곧 켜 둔 사람에게 뜰 속보를 셉니다. ${REAL}`,
    trial: WATCH, field: selectHtml('follow', '따라가는 이름', Object.entries(FOLLOWING), ''), read: e => ({ follow: e.follow.value }), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      const { alerts } = watchCounts(t);
      return tiles([['긴급 속보', t.alerts.length], ['현실 하루에', perReal(t.alerts.length, opts.days)], ['별표한 이름', t.alerts.filter(x => x.star).length], ['모든 소식', t.wire.length]])
        + tableHtml('무엇이 떴나', ['종류', '횟수'], Object.keys(ALERTS).filter(k => alerts[k]).map(k => [ALERT_NAMES[k], alerts[k]]))
        + logHtml('떴을 속보', lineLog(t.alerts, x => x.star));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균', '현실 하루에'], [['긴급 속보', w => w.alerts.length], ['모든 소식', w => w.wire.length]].map(([n, of]) => [n, once(meanOf(all, of)), perReal(meanOf(all, of), opts.days)])),
    tables: () => tableHtml('속보의 무게', ['종류', '무게'], [...Object.entries(ALERTS).map(([k, n]) => [ALERT_NAMES[k], n]), ['별표한 이름과 도시', '+10']])
      + tableHtml('소식의 종류', ['표시', '무엇'], Object.entries(WIRE_KINDS).map(([k, name]) => [name, { war: '도시의 공격, 함락, 해방, 봉기', power: '세력의 전쟁과 후계', money: '재벌의 일', people: '이름난 사람의 일', dead: '이름 있는 죽음', front: '전장 중계', rumor: '숨은 세력의 소문', world: '그 밖의 일' }[k]]))
  },
  rumors: {
    title: '숨은 세력 소문 엔진',
    about: '이름을 모르는 숨은 세력의 흔적이 이상한 소문으로 먼저 옵니다. 그 도시에 가면 정체의 한 조각을 보고, 조각이 모이면 이름이 드러납니다.',
    flows: [['소문이 이름이 되는 길', [['소문', `게임 ${RUMOR.FROM}일째부터. 이름은 말하지 않는다`], ['물음표', '세계 지도에 표시된다'], [`${RUMOR.STAY}일`, '그 안에 가면 장면을 본다'], ['흔적', '하나가 쌓인다'], ['이름', '흔적이 모이면 정체가 드러난다']]]],
    note: `아무도 찾아가지 않는 세계에서 어떤 소문이 도는지 봅니다. ${REAL}`,
    trial: WATCH, field: '', read: () => ({}), one: watchTrial,
    result(opts) {
      const t = watchTrial(opts);
      return tiles([['돌았던 소문', t.rumors.length], ['현실 하루에', perReal(t.rumors.length, opts.days)], ['소문난 세력', new Set(t.rumors.map(r => r.sect)).size]])
        + tableHtml('돌았던 소문 (관리자에게만 이름이 보입니다)', ['날', '도시', '세력', '소문'], t.rumors.map(r => [`${r.day}일째`, r.where, r.name, RUMORS[r.sect][r.n][0].replace('{c}', r.where)]));
    },
    average: (all, opts) => tableHtml(caption(opts), ['무엇', '평균'], [['소문', once(meanOf(all, w => w.rumors.length))], ['소문난 세력', once(meanOf(all, w => new Set(w.rumors.map(r => r.sect)).size))]]),
    tables: () => tableHtml('소문의 규칙', ['규칙', '값'], [['한꺼번에 도는 소문', `${RUMOR.MOST}개까지`], ['다음 소문까지', `적어도 ${RUMOR.GAP}일`], ['가까운 도시에서 날 확률', `${percent(RUMOR.NEAR)} (가까운 ${RUMOR.AROUND}곳)`], ['한꺼번에 쫓는 세력', `흔적을 찾은 세력이 ${RUMOR.TRAILS}이면 새 세력보다 먼저`]])
      + tableHtml('소문의 가짓수', ['세력', '소문'], Object.entries(RUMORS).map(([id, list]) => [SECTS[id].name, list.length]))
  },
  souls: {
    title: '영혼 흡수 엔진',
    about: '주인공은 영혼을 흡수할 때만 자랍니다. 같은 것만 잡으면 배가 차지 않고, 보내 주면 언제나 그 절반만 남습니다.',
    flows: [
      ['혼이 힘이 되는 길', [['쓰러뜨린다', '괴수, 침략자, 추격자'], ['괴수의 혼', '저절로 들이켠다'], ['큰 혼과 사람의 혼', '들이켤지, 묶을지, 보낼지 꼭 묻는다'], ['레벨', '체력과 귀력이 10씩 커진다']]],
      ['사람의 혼을 들이켜는 길', [['더 진하다', `${once(HUMAN.more)}배`], ['최대 귀력', `+${HUMAN.room}`], ['잠식', `+${HUMAN.eaten}`], ['딸과의 유대', `-${HUMAN.bond}`]]]
    ],
    note: '날마다 같은 수의 괴수를 쓰러뜨리는 사람을 돌립니다. 괴수의 가짓수에 따라 얼마나 빨리 자라는지 봅니다.',
    field: selectHtml('perDay', '하루에 쓰러뜨리는 괴수', [1, 3, 5, 10].map(n => [String(n), `${n}마리`]), S.perDay) + selectHtml('strength', '괴수의 힘 (능력치의 합)', [60, 72, 84, 95].map(n => [String(n), `${n} (혼의 값 ${beastWorth({ stats: { PWR: n } })})`]), S.strength) + selectHtml('days', '지날 날', [10, 30, 60, 120].map(n => [String(n), `게임 ${n}일 (현실 ${once(n / REAL_DAY)}일)`]), S.days),
    read: e => ({ perDay: Number(e.perDay.value), strength: Number(e.strength.value), days: Number(e.days.value) }),
    result(opts) {
      const rows = [[1, 'demon'], [5, 'demon'], [20, 'demon'], [5, 'angel']].map(([kinds, path]) => ({ name: path === 'angel' ? PATHS.angel : `괴수 ${kinds}가지를 들이켠다`, days: drinkTrial({ ...opts, kinds, path }) }));
      this.days = rows[0].days.map((d, i) => ({ day: d.day, of: rows.map(r => r.days[i].level) }));
      this.series = rows.map((r, i) => ({ id: i, label: ['1가지', '5가지', '20가지', '보내 줌'][i], color: ['#d95926', '#3987e5', '#199e70', '#c98500'][i], of: d => d.of[i] }));
      const reach = (days, lv) => { const d = days.find(x => x.level >= lv); return d ? `${d.day}일째` : '-'; };
      return tableHtml(`${opts.days}일 뒤의 주인공`, ['방법', '레벨', '최대 귀력', 'Lv.5', 'Lv.10', 'Lv.20'], rows.map(r => [r.name, r.days.at(-1).level, r.days.at(-1).ghost, reach(r.days, 5), reach(r.days, 10), reach(r.days, 20)]))
        + `<h5>날마다의 레벨</h5>${lineChart(this.days, this.series, '날마다의 레벨')}<details><summary>날마다의 숫자</summary>${tableHtml('레벨', ['날', ...this.series.map(s => s.label)], this.days.map(d => [`${d.day}일째`, ...d.of]))}</details>`;
    },
    after(box) { wakeChart(box, this.days, this.series); },
    tables: () => tableHtml('혼의 값', ['혼', '들이켰을 때'], Object.entries(WORTH).map(([id, n]) => [SOUL_SIZES[id].name, n]))
      + tableHtml('흡수의 규칙', ['규칙', '값'], [['같은 괴수를 또 들이켜면', `한 번마다 ${percent(TIRES.step)}씩 줄어 ${percent(TIRES.least)}까지`], ['보내 주면', '언제나 들이켤 때의 절반. 같은 괴수면 똑같이 줄어든다'], ['평범한 행동', '경험이 오르지 않는다']])
  },
  binding: {
    title: '칠혼기록경 · 영혼 구속 엔진',
    about: `경전에는 자리가 일곱뿐입니다. 큰 혼일수록 묶기 어렵고, 한 번 놓아주면 하늘로 떠나 돌아오지 않습니다.`,
    flows: [
      ['혼이 종이 되는 길', [['만난다', '떠도는 혼, 쓰러뜨린 혼'], ['힘을 뺀다', '성공이 쉬워진다'], ['사연을 듣는다', '더 쉬워진다'], ['묶는다', '귀력을 쓴다'], ['종', `모두 ${AWAKE_MOST}명까지`]]],
      ['종을 부리는 길', [['부른다', '한 시간마다 내 귀력이 든다'], ['함께 싸운다', '상처를 나누어 받는다'], ['재운다', '경전에서 낫는다'], ['놓아준다', '영영 하늘로 돌아간다']]]
    ],
    note: '조건을 바꾸면 크기마다 묶일 확률이 어떻게 달라지는지 봅니다. 귀력은 가득 찬 것으로 봅니다.',
    field: selectHtml('level', '레벨', [1, 5, 10, 15, 20].map(n => [String(n), `Lv.${n}`]), 1) + selectHtml('weak', '혼의 힘', [['', '그대로'], ['1', '힘을 뺐다']], '') + selectHtml('heard', '혼의 사연', [['', '듣지 않았다'], ['1', '들어 주었다']], '') + selectHtml('known', '정체', [['', '모른다'], ['1', '알아냈다']], ''),
    read: e => ({ level: Number(e.level.value), weak: Boolean(e.weak.value), heard: Boolean(e.heard.value), known: Boolean(e.known.value) }),
    result: opts => tableHtml('묶일 확률', ['혼', '확률', '난도', '내가 더하는 값', '한 번에 드는 귀력', '실패하면'], bindTrial(opts).map(r => [SOUL_SIZES[r.size].name, `<meter min="0" max="1" value="${r.chance}"></meter> ${percent(r.chance)}`, r.dc, `+${r.bonus}`, r.cost, `체력 -${r.loss}`])),
    tables: () => tableHtml('혼의 크기', ['혼', '난도', '묶는 귀력', '들이켠 값', '보내 줄 때 세계 안정', '첫 체력'], Object.entries(SOUL_SIZES).map(([id, s]) => [s.name, s.dc, s.mp, WORTH[id], `+${s.release}`, BODY[id]]))
      + tableHtml('확률에 더해지는 것', ['무엇', '값'], [['최대 귀력', '클수록 0~8'], ['힘을 뺐을 때', '+3'], ['사연을 들었을 때', '+3'], ['정체를 알아냈을 때', '+2'], ['다시 만났을 때', '+1'], ['귀력이 모자랄 때', '-4'], ['어떤 경우에도', '5%보다 낮거나 95%보다 높지 않다']])
  },
  creatures: {
    title: '소환종 레벨 엔진',
    about: '종과 소환수도 영혼으로만 자랍니다. 체력이 다하면 쓰러져 Lv.1로 돌아갑니다. 이름과 능력, 따르는 마음은 남습니다.',
    flows: [
      ['자라는 길', [['주인공이 들이켠다', `곁에 있던 종은 ${percent(SHARE.called)}`], ['직접 쓰러뜨린다', `${percent(SHARE.used)}`], ['통째로 먹인다', `${percent(SHARE.fed)}. 주인공에게는 남지 않는다`], ['모습', 'Lv.5, 10, 20에서 바뀐다']]],
      ['잃는 길', [['상처', '나누어 받는다'], [`체력 ${percent(LOW)} 아래`, '위태롭다고 알린다'], ['재우면', '레벨을 지킨다'], ['쓰러지면', `Lv.1. ${MEND_HOURS}시간 동안 부를 수 없다`]]]
    ],
    note: '날마다 괴수를 쓰러뜨리는 주인공 곁에 종 하나를 세워 둡니다. 괴수는 20가지가 번갈아 나옵니다.',
    field: selectHtml('perDay', '하루에 쓰러뜨리는 괴수', [1, 3, 5, 10].map(n => [String(n), `${n}마리`]), S.perDay) + selectHtml('feed', '그중 종에게 먹이는 혼', [0, 1, 2, 3].map(n => [String(n), n ? `${n}개` : '먹이지 않는다']), 0) + selectHtml('days', '지날 날', [10, 30, 60, 120].map(n => [String(n), `게임 ${n}일 (현실 ${once(n / REAL_DAY)}일)`]), S.days),
    read: e => ({ perDay: Number(e.perDay.value), feed: Number(e.feed.value), days: Number(e.days.value) }),
    result(opts) {
      const rows = Object.keys(SOUL_SIZES).map(size => ({ size, days: drinkTrial({ ...opts, kinds: 20, size }) }));
      const reach = (days, lv) => { const d = days.find(x => x.servant >= lv); return d ? `${d.day}일째` : '-'; };
      const end = rows[0].days.at(-1);
      return tiles([['주인공의 레벨', end.level], ['싸움을 이긴 소환수', `Lv.${end.beast}`]])
        + tableHtml(`${opts.days}일 뒤의 종`, ['혼', '레벨', '최대 체력', '판정', 'Lv.5', 'Lv.10', 'Lv.20'], rows.map(r => { const [now] = levelsOf(r.size, [r.days.at(-1).servant]); return [SOUL_SIZES[r.size].name, now.level, now.hp, `+${now.judge}`, reach(r.days, 5), reach(r.days, 10), reach(r.days, 20)]; }));
    },
    tables: () => tableHtml('다음 레벨까지 필요한 혼', ['혼', 'Lv.1', 'Lv.5', 'Lv.10', 'Lv.20'], Object.keys(SOUL_SIZES).map(size => [SOUL_SIZES[size].name, ...levelsOf(size, [1, 5, 10, 20]).map(l => l.need)]))
      + tableHtml('레벨이 주는 것', ['규칙', '값'], [['레벨마다', `최대 체력 +${GROWTH.hp}`], [`${GROWTH.step} 레벨마다`, `판정 +1, 모두 +${GROWTH.most}까지`], ['쓰러졌다가 다 낫기까지', `게임 ${MEND_HOURS}시간 (현실 ${MEND_HOURS / RATE}시간)`]])
  }
};
export const WATCH_KINDS = Object.keys(PAGES);

/** Opens one of the pages above. */
export const openWatchTrial = (root, titleBox, kind) => openTrialPage(root, titleBox, PAGES[kind]);
