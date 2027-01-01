// The engine pages of the hidden sects: finding and ending them, and the days when two of them meet.
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { OFFER, SECT_IDS, SECT_RULES as R, SECTS } from './core/hiddenSects.js?v=1.9.0';
import { CLASH, CLASHES, OWN } from './core/sectClash.js?v=1.15.0';
import { KEEPER, leanOf, loyalOf } from './core/sectKeeper.js?v=1.7.0';
import { LEAGUE } from './core/sectLeague.js?v=1.11.0';
import { LEAGUE_TRIAL, TABLES, TRIOS, leagueTrial } from './core/leagueTrial.js?v=1.74.0';
import { MUSTER } from './core/sectMuster.js?v=1.12.0';
import { LEADERS, MUSTER_TRIAL, musterTrial } from './core/musterTrial.js?v=1.76.0';
import { BENTS } from './core/keeperStory.js?v=1.0.0';
import { CLASH_WAYS, KEEPERS, MASTERS, PLAYERS, SECT_TRIAL, chanceAt, clashTrial, coreTargets, keeperTrial, ruleTrial, sectTrial } from './core/sectTrial.js?v=1.80.0';
import { ORDERS, RULE, RULERS, orderChance } from './core/sectRule.js?v=1.14.0';
import { moneyText } from './core/money.js?v=1.0.0';
import { logHtml, openTrialPage, selectHtml } from './trialPage.js?v=1.109.0';
import { percent, signed, tableHtml } from './heartCalcPanel.js?v=1.122.0';

const once = n => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const whole = n => signed(Math.round(n));
const SKILL = selectHtml('skill', '목표값 14를 넘을 확률', [['40', '40% (서툰 때)'], ['60', '60% (보통)'], ['80', '80% (능숙한 때)']], SECT_TRIAL.skill);
const KINDS = Object.keys(PLAYERS);
const WAYS = Object.keys(CLASH_WAYS);
const meanOf = (all, i, of) => all.reduce((sum, w) => sum + of(w[i]), 0) / all.length;
const dayText = day => (Number.isFinite(day) ? `${day}일째` : '아직 모름');
const captionOf = opts => `다른 세계 ${SECT_TRIAL.worlds}개를 합쳐 (${opts.days}일)`;
/** The last room for three skills would be too wide for a phone: the target, and the chance of the ordinary one. */
const targetsHtml = () => tableHtml(`마지막 방의 목표값과 성공률 (목표값 14를 ${SECT_TRIAL.skill}%로 넘는 사람, 한 번 시도할 때)`, ['그전에 한 일', '끝낸다', '갖는다', '돌려놓는다'], coreTargets().map(t => [t.name, ...['broken', 'mine', 'turned'].map(end => `${t[end]} (${percent(chanceAt(SECT_TRIAL.skill, t[end]))})`)]))
  + `<p class="field-help">설월심에게 딸의 이야기를 할 때 유대가 ${R.WARM} 이상이면 ${R.HELP} 더 낮습니다. 원수 세력을 먼저 돌려놓았을 때도 ${R.HELP} 더 낮습니다. 손대지 않고 떠나는 것은 판정이 없습니다.</p>`;

const PAGES = {
  sects: {
    title: '숨은 세력 엔진',
    about: '보통 사람은 모르는 일곱 세력(마교, 혈교, 북해빙궁, 성전의 빛, 역성단, 오독교, 남만야수궁)입니다. 흔적을 세 번 보아야 이름을 알게 되고, 그 뒤에 유혹하는 사람이 찾아오고, 땅끝의 근거지에서 결판이 납니다. 얻는 것과 잃는 것은 고르기 전에 단추에 모두 적혀 있습니다.',
    flows: [
      ['이름을 알기까지', [['평범한 하루', `${R.FROM}일째부터`], ['이상한 것', `어울리는 일을 한 뒤 ${percent(R.CHANCE)}. 흔적 사이는 ${R.GAP}일. 한 번에 ${R.TRAILS}갈래까지, 이미 본 세력이 먼저 이어진다`], [`흔적 ${R.SIGNS}번`, '이름은 아직 모른다'], ['이름', '세력도와 세력 전쟁에 들어온다']]],
      ['유혹과 대가', [['찾아온 사람', `안전하지 않은 곳에서 ${percent(R.MEET)}`], ['받는다', '힘을 얻고 무언가를 잃는다'], ['막거나 묻는다', '사람을 구하거나 약점을 듣는다'], ['거절하면', `${R.AGAIN}일 뒤 다른 사람이 한 번 더 온다`]]],
      ['땅끝의 근거지', [['들어가는 길', `목표값 ${R.STEP_DC[0]}`], ['깊은 곳', `목표값 ${R.STEP_DC[1]}`], ['마지막 방', `목표값 ${R.CORE_DC}. 실패하면 내일 다시`], ['네 갈래', '끝낸다, 갖는다, 돌려놓는다, 떠난다'], ['남는 것', '떠나지 않았다면 그 세력의 무공 하나']]]
    ],
    note: `게임과 똑같은 규칙으로 네 종류의 사람을 돌립니다. 하루에 ${SECT_TRIAL.steps}번 움직이고, 근거지에는 이름을 안 뒤 틈나는 대로 갑니다. 세력 충돌은 빼고 봅니다. 지나갈 길이 없는 만남에서는 방관자도 묻습니다.`,
    field: SKILL,
    tables: () => targetsHtml() + tableHtml('일곱 세력', ['이름', '근거지', '첫 흔적이 보이는 때', '가르치는 것', '남는 무공'], SECT_IDS.map(id => { const s = SECTS[id]; return [s.name, `${getCity(s.city).name} ${s.place}`, { people: '사람과 이야기하거나 일할 때', fight: '싸움에서 이긴 뒤', still: '수련하거나 쉬거나 먼 길을 갈 때' }[s.signs[0].when], s.creed, s.art.name]; }))
      + tableHtml('유혹의 값', ['세력', '얻는 것', '잃는 것', '되찾는 길'], [
        ['마교', `무력 +${OFFER.magyo.stat[1]}, 공력(없으면 귀력) 그릇 +${OFFER.magyo.room}`, `가장 가까운 사람의 신뢰 -${OFFER.magyo.trust}, 딸과의 유대 -${OFFER.magyo.bond}`, '사원을 끝내거나 돌려놓으면 돌아온다'],
        ['혈교', `죽을 상처에서 한 번 살아난다(체력 ${percent(OFFER.hyeolgyo.hp)}), 마지막 상대의 약점 하나`, `딸과의 유대 -${OFFER.hyeolgyo.bond}, 살아날 때 다시 -${OFFER.hyeolgyo.back}`, `혈거지를 끝내거나 돌려놓으면 처음 ${OFFER.hyeolgyo.bond}이 돌아온다`],
        ['북해빙궁', `잠식 0, 역류 경고 사라짐, ${OFFER.bingung.days}일 동안 잠식 없음`, '그동안 딸과의 유대가 오르지 않는다', '날이 지나거나, 수정이를 만나면 녹는다'],
        ['성전의 빛', `판정에 실패해 다칠 때 ${OFFER.light.times}번, 잃은 체력의 ${percent(OFFER.light.part)}를 되찾는다`, `딸과의 유대 -${OFFER.light.bond}, 영향력 -${OFFER.light.stat[1]}`, '성소를 끝내거나 돌려놓으면 돌아온다'],
        ['역성단', `이능 +${OFFER.yeok.stat[1]}, 체력이 ${percent(OFFER.yeok.low)} 아래면 ${OFFER.yeok.times}번 ${percent(OFFER.yeok.hp)}까지 회복`, `세계 안정 -${OFFER.yeok.stability}, 회복할 때마다 다시 -${OFFER.yeok.more}`, `예배당을 끝내거나 돌려놓으면 처음 ${OFFER.yeok.stability}이 돌아온다`],
        ['오독교', `영향력 +${OFFER.odok.stat[1]}, 신뢰를 얻을 때 ${OFFER.odok.times}번 +${OFFER.odok.gain} 더`, `그때마다 가장 믿어 주던 다른 사람의 신뢰 -${OFFER.odok.loss}, 딸과의 유대 -${OFFER.odok.bond}`, '섬을 끝내거나 돌려놓으면 줄어든 신뢰와 유대가 돌아온다'],
        ['남만야수궁', `기동 +${OFFER.yasu.stats[0][1]}, 내구 +${OFFER.yasu.stats[1][1]}, 싸움에서 이기면 ${OFFER.yasu.times}번 체력 ${percent(OFFER.yasu.heal)} 회복`, `영향력 -${OFFER.yasu.speech[1]}, 딸과의 유대 -${OFFER.yasu.bond}`, '골짜기를 끝내거나 돌려놓으면 영향력과 유대가 돌아온다']])
      + tableHtml('성전의 빛과 역성단은 원수', ['무엇을 했나', '생기는 일'], [['한쪽의 약속을 받았다', `다른 쪽의 평판 ${R.RIVAL_REP}, 다른 쪽과 한 약속은 깨진다`], ['한쪽의 마음을 돌려놓았다', `다른 쪽을 돌려놓는 목표값 -${R.HELP}`]])
  },
  clash: {
    title: '세력 충돌 엔진',
    about: '숨은 세력 둘이 맞붙습니다. 조짐이 먼저 보이고, 다음 날부터 거리에서 마주칩니다. 플레이어가 없어도 끝이 납니다.',
    flows: [
      ['조짐에서 끝까지', [['두 세력', `한쪽 이름을 안 지 ${CLASH.KNOWN}일이 지났을 때. 다른 쪽은 싸움터에서 이름이 드러난다`], ['조짐', `${percent(CLASH.CHANCE)}. 싸움과 싸움 사이는 ${CLASH.GAP}일`], ['마주침', `다음 날부터 안전하지 않은 곳에서 ${percent(CLASH.MEET)}`], ['다섯 갈래', '이쪽 편, 저쪽 편, 구한다, 멈춘다, 지켜본다'], [`${CLASH.STAY}일이 지나면`, '힘이 센 쪽이 이길 확률이 높게, 저희끼리 끝난다']]],
      ['결과가 이어지는 곳', [['싸움이 끝난다', '평판과 힘이 바뀐다'], ['진 세력', `마지막 방 목표값 -${R.HELP}`], ['말을 들은 세력', `돌려놓는 목표값 -${R.HELP}`], ['세력 전쟁', '바뀐 힘 그대로 다음 싸움을 한다']]]
    ],
    note: `모든 충돌을 늘 같은 방식으로 맞는 사람을 게임과 똑같은 규칙으로 돌립니다. 하루에 ${SECT_TRIAL.steps}번 움직이고, 어느 세력도 끝내지 않습니다. 그래서 실제 게임보다 충돌이 잦습니다. 실제로는 끝난 세력이 더는 싸우지 않습니다.`,
    field: SKILL,
    tables: () => tableHtml('세력 충돌의 결과', ['무엇을 했나', '두 세력에 생기는 일', '그 밖에'], [
        ['한쪽 편을 들어 이겼다', `이긴 쪽 평판 +${CLASH.REP.won}, 힘 +${CLASH.WON}. 진 쪽 평판 ${CLASH.REP.lost}, 힘 ${CLASH.LOST}`, `진 쪽의 마지막 방 목표값 -${R.HELP}`],
        ['사람들을 구했다', `둘 다 평판 +${CLASH.REP.rescue}, 힘 ${CLASH.BOTH}`, '세계 안정 +3'],
        ['싸움을 멈췄다', `둘 다 평판 +${CLASH.REP.truce}`, `세계 안정 +4, 두 세력을 돌려놓는 목표값 -${R.HELP}`],
        ['지켜보았다', `둘 다 힘 ${CLASH.BOTH}`, '세계 안정 -2'],
        ['만나지 못했거나 졌다', '한쪽이 이기고 한쪽이 약해진다', '소식으로 듣는다']])
      + tableHtml('부딪치는 여덟 짝', ['두 세력', '사건'], Object.entries(CLASHES).map(([id, c]) => [id.split('|').map(x => SECTS[x].name).join(', '), c.title]))
      + tableHtml('성공률의 바탕', ['선택', '목표값', '한 번에 성공할 확률'], [['편을 든다', CLASH.SIDE_DC], ['사람을 구한다', CLASH.RESCUE_DC], ['싸움을 멈춘다', CLASH.TRUCE_DC]].map(([name, dc]) => [name, dc, percent(chanceAt(SECT_TRIAL.skill, dc))]))
  }
};

Object.assign(PAGES, {
  rule: {
    title: '세력의 주인 엔진',
    about: '근거지를 가진 뒤의 일입니다. 명령을 내리면 이틀 뒤에 결과가 오고, 충성이 떨어지면 조짐이 먼저 보인 뒤에 돌아섭니다.',
    flows: [
      ['명령이 이루어지는 길', [['부른다', '안전한 곳에서 불러들인다'], ['명령', '찾아라, 지켜라, 거둬라, 쳐라'], [`${RULE.DAYS}일 뒤`, `충성이 높을수록 잘 이루어진다`], ['충성이 바뀐다', '세력마다 반기는 일과 싫어하는 일이 하나씩 있다'], [`${RULE.REST}일 쉰다`, `${RULE.PATIENCE}일 넘게 내버려 두면 날마다 ${RULE.IDLE}`]]],
      ['배신으로 가는 길', [['충성이 떨어진다', `${RULE.SIGN} 아래`], ['조짐', '돌아서는 발소리'], [`${RULE.WAIT}일 뒤부터`, '안전하지 않은 곳에서 막아선다'], ['세 갈래', '누른다, 들어 준다, 놓아준다'], ['만나지 못하면', `${RULE.STAY}일째에 조용히 떠난다`]]]
    ],
    note: '한 세력을 가진 여섯 종류의 주인을 게임과 똑같은 규칙으로 돌립니다. 딸을 찾은 뒤로 치고, 실마리는 빼고 봅니다. 반란이 나면 거두거나 치는 주인은 힘으로 누르고, 나머지는 말을 들어 줍니다.',
    field: SKILL + selectHtml('sect', '어느 세력', SECT_IDS.map(id => [id, SECTS[id].name]), 'magyo'),
    tables: () => tableHtml('네 가지 명령', ['명령', '이루어지면', '세상이 보는 눈'], [
        ['찾아라', '딸의 실마리 하나(세력마다 한 번), 없으면 세계 안정 +2', '-'],
        ['지켜라', `세계 안정 ${signed(ORDERS.guard.stability)}`, '구원자'],
        ['거둬라', `${moneyText(ORDERS.gather.gold[0] + ORDERS.gather.gold[1] * 40)} ~ ${moneyText(ORDERS.gather.gold[0] + ORDERS.gather.gold[1] * 80)}, 세계 안정 ${ORDERS.gather.stability}`, '정복자. 딸을 찾은 뒤에는 유대 -3'],
        ['쳐라', `상대의 힘 ${ORDERS.strike.hit}, 평판 ${ORDERS.strike.rep}, 세계 안정 ${ORDERS.strike.stability}`, '정복자. 딸을 찾은 뒤에는 유대 -3']])
      + tableHtml('일곱 세력이 반기는 일과 싫어하는 일', ['세력', '반긴다', '싫어한다', '첫날 이루어질 확률'], SECT_IDS.map(id => { const { likes, hates } = RULERS[id]; const at = kind => percent(orderChance({ loyal: RULE.START }, id, kind)); return [SECTS[id].name, ORDERS[likes].name, ORDERS[hates].name, `반기는 일 ${at(likes)}, 싫어하는 일 ${at(hates)}`]; }))
      + tableHtml('충성이 바뀌는 폭', ['무슨 일', '충성'], [['처음', `${RULE.START} (유혹을 받았으면 ${RULE.START + RULE.TOOK})`], ['반기는 일을 마쳤다', signed(RULE.LOYAL.likes)], ['싫어하는 일을 마쳤다', RULE.LOYAL.hates], ['명령에 실패했다', RULE.LOYAL.failed], [`${moneyText(RULE.SHARE)}을 나누었다`, signed(RULE.LOYAL.share)], ['내버려 두었다', `${RULE.PATIENCE}일 뒤부터 하루 ${RULE.IDLE}`], ['원수 세력도 함께 가졌다', `하루 ${RULE.ENEMIES}`], ['힘으로 눌렀다', `${RULE.AFTER.crush}으로, 그 뒤로 누른 횟수마다 하루 ${RULE.FEAR}`], ['말을 들어 주었다', `${RULE.AFTER.hear}로`]])
  }
});

const sectsOf = opts => KINDS.map(kind => sectTrial({ ...opts, kind }));
const clashesOf = opts => WAYS.map(way => clashTrial({ ...opts, way }));
const read = e => ({ skill: Number(e.skill.value) });
Object.assign(PAGES.sects, {
  read, one: sectsOf,
  result: opts => {
    const trials = sectsOf(opts);
    return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['어떤 사람', '처음 이름을 안 날', '이름을 안 세력', '찾아온 사람', '끝을 본 세력', '마지막 방에서 물러남', '딸과의 유대', '세계 안정'], trials.map(t => [PLAYERS[t.kind].name, dayText(t.firstDay), `${t.known}곳`, `${t.counts.offers}번`, `${t.counts.ended}곳`, `${t.counts.back}번`, whole(t.bond), whole(t.stability)]))
      + tableHtml('네 사람이 하는 일', ['어떤 사람', '하는 일'], KINDS.map(k => [PLAYERS[k].name, PLAYERS[k].does]))
      + trials.map(t => logHtml(`${PLAYERS[t.kind].name}: 날마다의 기록`, t.log, '', '아직 아무 세력도 만나지 못했습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`${captionOf(opts)} 평균`, ['어떤 사람', '이름을 안 세력', '끝을 본 세력', '마지막 방에서 물러남', '딸과의 유대', '세계 안정'], KINDS.map((k, i) => [PLAYERS[k].name, `${once(meanOf(all, i, t => t.known))}곳`, `${once(meanOf(all, i, t => t.counts.ended))}곳`, `${once(meanOf(all, i, t => t.counts.back))}번`, whole(meanOf(all, i, t => t.bond)), whole(meanOf(all, i, t => t.stability))]))
    + firstHtml(all.map(w => w[0]))
});
/** When the first name was learned in each world, and which sects were met. */
function firstHtml(trials) {
  const days = trials.map(t => t.firstDay).filter(Number.isFinite).sort((a, b) => a - b);
  return `<p class="field-help">${days.length ? `처음 이름을 안 날은 빠르면 ${days[0]}일째, 늦으면 ${days.at(-1)}일째입니다.` : ''}${days.length < trials.length ? ` ${trials.length - days.length}개 세계에서는 아무 이름도 알지 못했습니다.` : ''}</p>`
    + tableHtml('세력마다 이름을 알게 된 세계 (정복자)', ['세력', '세계의 수', '평균 며칠째'], SECT_IDS.map(id => { const d = trials.map(t => t.first[id]).filter(Boolean); return [SECTS[id].name, `${d.length}/${trials.length}`, d.length ? `${once(d.reduce((a, b) => a + b, 0) / d.length)}일째` : '-']; }));
}
Object.assign(PAGES.clash, {
  read, one: clashesOf,
  result: opts => {
    const trials = clashesOf(opts);
    return tableHtml(`이 세계에서 ${opts.days}일 뒤`, ['어떻게 맞았나', '조짐', '마주침', '뜻대로 됨', '놓침', '얻은 평판', '잃은 평판', '세계 안정'], trials.map(t => [CLASH_WAYS[t.way], `${t.counts.signs}번`, `${t.counts.met}번`, `${t.counts.won}번`, `${t.counts.missed}번`, whole(t.up), whole(t.down), whole(t.stability)]))
      + trials.map(t => logHtml(`${CLASH_WAYS[t.way]}: 날마다의 기록`, t.log, '', '충돌이 한 번도 없었습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`${captionOf(opts)} 평균`, ['어떻게 맞았나', '마주침', '뜻대로 됨', '얻은 평판', '잃은 평판', '두 세력의 힘 차이', '세계 안정'], WAYS.map((way, i) => { const met = all.map(w => w[i]).filter(t => t.gap !== null); return [CLASH_WAYS[way], `${once(meanOf(all, i, t => t.counts.met))}번`, `${once(meanOf(all, i, t => t.counts.won))}번`, whole(meanOf(all, i, t => t.up)), whole(meanOf(all, i, t => t.down)), met.length ? once(met.reduce((a, t) => a + t.gap, 0) / met.length) : '-', whole(meanOf(all, i, t => t.stability))]; }))
    + tableHtml('조짐이 나온 횟수마다 세계의 수', ['조짐', '세계의 수'], [...new Set(all.map(w => w[0].counts.signs))].sort((a, b) => a - b).map(n => [`${n}번`, `${all.filter(w => w[0].counts.signs === n).length}개`]))
});

const RULE_WAYS = Object.keys(MASTERS);
const mastersOf = opts => RULE_WAYS.map(master => ruleTrial({ ...opts, master }));
const endText = t => (t.over ? `${t.lastDay}일째에 ${{ lost: '떠났다', gone: '전쟁에서 무너졌다', freed: '놓아주었다' }[t.over]}` : `따른다 (충성 ${t.loyal})`);
Object.assign(PAGES.rule, {
  read: e => ({ skill: Number(e.skill.value), sect: e.sect.value }), one: mastersOf,
  result: opts => {
    const trials = mastersOf(opts);
    return tableHtml(`${SECTS[opts.sect].name}의 주인이 된 지 ${opts.days}일 뒤`, ['어떤 주인', '마지막', '명령', '이루어짐', '반란', '번 돈', '세계 안정'], trials.map(t => [MASTERS[t.master], endText(t), `${t.counts.orders}번`, `${t.counts.done}번`, `${t.counts.rose}번`, moneyText(t.gold), whole(t.stability)]))
      + trials.map(t => logHtml(`${MASTERS[t.master]}: 날마다의 기록`, t.log, '', '아무 일도 없었습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`${captionOf(opts)} 평균`, ['어떤 주인', '아직 따르는 세계', '반란', '번 돈', '세계 안정'], RULE_WAYS.map((master, i) => [MASTERS[master], `${all.filter(w => !w[i].over).length}/${all.length}`, `${once(meanOf(all, i, t => t.counts.rose))}번`, moneyText(Math.round(meanOf(all, i, t => t.gold))), whole(meanOf(all, i, t => t.stability))]))
});

const KEEPER_WAYS = Object.keys(KEEPERS);
const keepersOf = opts => KEEPER_WAYS.map(keeper => keeperTrial({ ...opts, keeper }));
const keptText = t => (t.over ? `${t.lastDay}일째에 ${{ lost: '떠났다', gone: '전쟁에서 무너졌다', taken: '빼앗겼다' }[t.over]}` : `남아 있다 (충성 ${t.loyal})`);
PAGES.keeper = {
  title: '남겨 둘 사람 엔진',
  about: '주인이 자리를 비운 사이 세력을 맡은 사람이 무엇을 하는지 정합니다. 맡은 사람은 제 성격대로 명령하고, 세력 사람들은 날마다 조금씩 그쪽으로 기웁니다. 기운 정도는 늘 숫자로 보입니다.',
  flows: [
    ['자리를 맡기는 길', [['부른다', '안전한 곳에서 세력 사람을 불러들인다'], ['고른다', `믿음 ${KEEPER.TRUST} 이상인 사람, 묶은 영혼, 본래 맡던 사람`], ['떠난다', '동료였다면 근거지로 간다'], [`${KEEPER.EVERY}일 말이 없으면`, '제 성격대로 명령한다']]],
    ['빼앗기는 길', [['날마다', '사람들이 맡은 사람 쪽으로 기운다'], [`${KEEPER.SIGN}이 되면`, '이상한 편지가 온다'], ['붙잡는 법', `직접 명령하면 ${KEEPER.CALL}, 돈을 나누면 ${KEEPER.SHARE}`], [`${KEEPER.TAKES}이 되면`, '맡은 사람이 새 주인이 된다']]]
  ],
  note: '한 세력에 서로 다른 다섯 가지로 사람을 남기고 게임과 똑같은 규칙으로 돌립니다. 딸을 찾은 뒤로 치고, 맡은 사람이 죽거나 실종되는 일은 빼고 봅니다. 들를 때는 그 세력이 반기는 명령을 내립니다.',
  field: selectHtml('sect', '어느 세력', SECT_IDS.map(id => [id, SECTS[id].name]), 'magyo') + selectHtml('bent', '남긴 사람의 성격', Object.entries(BENTS).map(([id, b]) => [id, b.name]), 'guard')
    + selectHtml('visit', '얼마나 자주 들르나', [['0', '들르지 않는다'], ['5', '5일마다'], ['10', '10일마다']], '0'),
  tables: () => tableHtml('사람들이 기우는 정도', ['누구', '날마다', '아무것도 안 하면 빼앗기는 날'], [['믿음 60 이상', { kind: 'friend', bent: 'guard' }, 60], ['믿음 50에서 59', { kind: 'friend', bent: 'guard' }, 50], ['믿음 40에서 49', { kind: 'friend', bent: 'guard' }, 40], ['본래 맡던 사람', { kind: 'own' }, 0], ['묶은 영혼', { kind: 'soul' }, 0]].map(([name, who, trust]) => { const by = leanOf(who, trust); return [name, signed(by), by ? `${Math.ceil(KEEPER.TAKES / by)}일` : '빼앗지 않는다']; }))
    + `<p class="field-help">셈하는 사람과 싸우는 사람은 날마다 ${signed(KEEPER.GREED)}이 더 붙습니다.</p>`
    + tableHtml('충성이 날마다 바뀌는 폭', ['세력', ...Object.values(BENTS).map(b => b.name)], SECT_IDS.map(id => [SECTS[id].name, ...Object.keys(BENTS).map(bent => signed(loyalOf({ kind: 'friend', bent }, id, 50)))]))
    + `<p class="field-help">믿음 ${KEEPER.CLOSE} 이상이면 날마다 ${signed(KEEPER.KIND)}이고, 그 세력이 싫어하는 일은 스스로 시키지 않습니다. 묶은 영혼이면 ${KEEPER.SOUL_EVERY}일마다 ${KEEPER.SOUL}입니다. 맡은 사람이 올릴 수 있는 충성은 ${KEEPER.CAP}까지입니다.</p>`
    + tableHtml('맡은 사람이 스스로 내린 명령', ['무엇', '값'], [['거둬라로 버는 돈', percent(KEEPER.GOLD)], ['딸과의 유대', `${KEEPER.BOND} (직접 시키면 -3)`], ['반기거나 싫어하는 일의 충성', `직접 시켰을 때의 ${percent(KEEPER.ORDER)}`], ['성격과 반대되는 명령을 직접 내리면', `맡은 사람의 믿음 ${KEEPER.AGAINST}`]]),
  read: e => ({ sect: e.sect.value, bent: e.bent.value, visit: Number(e.visit.value) }), one: keepersOf,
  result: opts => {
    const trials = keepersOf(opts);
    return tableHtml(`${SECTS[opts.sect].name}에 사람을 남긴 지 ${opts.days}일 뒤`, ['누구를 남겼나', '마지막', '기운 정도', '이룬 명령', '실패', '번 돈', '세계 안정'], trials.map(t => [KEEPERS[t.keeper].name, keptText(t), t.hold ?? '-', `${t.counts.done}번`, `${t.counts.failed}번`, moneyText(t.gold), whole(t.stability)]))
      + trials.map(t => logHtml(`${KEEPERS[t.keeper].name}: 날마다의 기록`, t.log, '', '아무 일도 없었습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`${captionOf(opts)} 평균`, ['누구를 남겼나', '아직 내 것인 세계', '이룬 명령', '번 돈', '세계 안정'], KEEPER_WAYS.map((k, i) => [KEEPERS[k].name, `${all.filter(w => !w[i].over).length}/${all.length}`, `${once(meanOf(all, i, t => t.counts.done))}번`, moneyText(Math.round(meanOf(all, i, t => t.gold))), whole(meanOf(all, i, t => t.stability))]))
};

const LEADER_WAYS = Object.keys(LEADERS);
const leadersOf = opts => LEADER_WAYS.map(leader => musterTrial({ ...opts, leader }));
const plus = n => (n ? signed(n) : '0');
PAGES.muster = {
  trial: MUSTER_TRIAL,
  title: '내 세력 참전 엔진',
  about: '주인공이 가진 세력을 싸움터에 보내면 무엇이 달라지는지 정합니다. 숨은 세력끼리의 충돌과 세력 전쟁에 함께 씁니다.',
  flows: [
    ['싸움터로 가는 길', [['싸움이 난다', '충돌의 조짐이나 세력 전쟁'], ['모은다', '안전한 곳에서 이야기한다'], ['정한다', '편을 든다, 지킨다, 물러선다, 화해한다'], ['힘이 보태진다', `내 세력의 힘 ${percent(MUSTER.HELP)}`], ['돌아온다', `충돌이 끝나면, 전쟁이면 ${MUSTER.WAR_DAYS}일 뒤`]]],
    ['내 세력이 휘말리는 길', [['원수가 있다', '근거지를 가져도 원한은 남는다'], ['조짐', '두 무리가 곧 부딪친다'], ['주인이 고른다', '함께 막거나, 맞은편을 돕거나, 말린다'], ['충성이 바뀐다', `맞은편을 도우면 ${OWN.against}`]]]
  ],
  note: '일곱 세력의 이름을 모두 아는 세계에서, 한 세력의 주인 다섯 종류를 게임과 똑같은 규칙으로 돌립니다. 주인공은 싸움터에 직접 가지 않고 사람만 보냅니다.',
  field: selectHtml('sect', '어느 세력', SECT_IDS.map(id => [id, SECTS[id].name]), MUSTER_TRIAL.sect),
  tables: () => tableHtml('돌아온 뒤에 바뀌는 것', ['무엇을 했나', '내 세력의 힘', '평판', '세계 안정'], [
      ['편을 들어 이겼다', plus(MUSTER.POWER.won), `도운 쪽 ${signed(MUSTER.REP.side)}, 맞은편 ${MUSTER.REP.foe}`, '0'], ['편을 들어 졌다', MUSTER.POWER.lost, `도운 쪽 ${signed(MUSTER.REP.side / 2)}, 맞은편 ${MUSTER.REP.foe}`, '0'],
      ['사람들을 지켰다', MUSTER.POWER.guard, `양쪽 ${signed(MUSTER.REP.guard)}`, signed(MUSTER.STABILITY.guard)], ['물러섰다', MUSTER.POWER.back, `맞은편 ${signed(MUSTER.REP.back)}`, signed(MUSTER.STABILITY.back)], ['화해했다', MUSTER.POWER.peace, '0', signed(MUSTER.STABILITY.peace)]])
    + tableHtml('내 세력의 충성', ['무슨 일', '충성'], [['반기는 일이었다', signed(MUSTER.LOYAL.likes)], ['보통이었다', signed(MUSTER.LOYAL.plain)], ['싫어하는 일이었다', MUSTER.LOYAL.hates], ['졌다', `${MUSTER.LOYAL.lost}이 더해진다`], ['싸움이 멈췄다', signed(MUSTER.LOYAL.truce)], ['물러서게 했다', MUSTER.LOYAL.back], ['제 충돌에 주인이 함께 섰다', signed(OWN.side)], ['제 충돌에서 주인이 맞은편을 도왔다', OWN.against], ['제 충돌을 주인이 지켜보기만 했다', OWN.watch], ['제 충돌에 아무 말도 없었다', OWN.missed]])
    + tableHtml('주인공이 직접 갔을 때 낮아지는 목표값', ['무엇', '값'], [['보낸 편에 함께 선다', `-${MUSTER.EASIER}`], ['지키러 보낸 곳에서 사람을 구한다', `-${MUSTER.GUARD_EASIER}`], ['제 충돌에서 제 편에 선다', `-${OWN.EASIER}`]])
    + `<p class="field-help">전쟁에서 화해하려면 맞은편의 힘이 내 세력의 ${percent(MUSTER.ACCEPT)}를 넘지 않아야 합니다. 딸을 찾은 뒤에 편을 들어 싸우면 유대가 ${MUSTER.BOND}입니다.</p>`,
  read: e => ({ sect: e.sect.value }), one: leadersOf,
  result: opts => {
    const trials = leadersOf(opts);
    return tableHtml(`${SECTS[opts.sect].name}의 주인으로 ${opts.days}일 뒤`, ['어떤 주인', '마지막', '세력의 힘', '보낸 횟수', '승리', '패배', '세계 안정'], trials.map(t => [LEADERS[t.leader].name, endText(t), t.power, `${t.counts.sent}번`, `${t.counts.won}번`, `${t.counts.lost}번`, whole(t.stability)]))
      + trials.map(t => logHtml(`${LEADERS[t.leader].name}: 날마다의 기록`, t.log, '', '아무 데도 나가지 않았습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`다른 세계 ${MUSTER_TRIAL.worlds}개를 합쳐 (${opts.days}일) 평균`, ['어떤 주인', '아직 따르는 세계', '세력의 힘', '승리', '패배', '세계 안정'], LEADER_WAYS.map((k, i) => [LEADERS[k].name, `${all.filter(w => !w[i].over).length}/${all.length}`, once(meanOf(all, i, t => t.power)), `${once(meanOf(all, i, t => t.counts.won))}번`, `${once(meanOf(all, i, t => t.counts.lost))}번`, whole(meanOf(all, i, t => t.stability))]))
};

const TABLE_WAYS = Object.keys(TABLES);
const tablesOf = opts => TABLE_WAYS.map(table => leagueTrial({ ...opts, table }));
PAGES.league = {
  trial: LEAGUE_TRIAL,
  title: '세력 연합 엔진',
  about: '주인공이 가진 세력 둘 이상을 하나로 묶어 함께 싸우게 합니다. 화합은 늘 숫자로 보이고, 깨지기 전에 다툼이 먼저 나옵니다.',
  flows: [
    ['하나로 묶는 길', [['세력이 둘 이상', `충성 ${LEAGUE.LOYAL} 이상`], ['한 탁자', '안전한 곳에서 부른다'], ['말한다', `목표값 ${LEAGUE.DC}. 사이 나쁜 짝마다 +${LEAGUE.BAD_DC}`], ['연합', `화합 ${LEAGUE.START}에서 시작`], ['함께 나간다', `힘이 많게는 ${percent(LEAGUE.BOOST)} 더해진다`]]],
    ['깨지는 길', [['화합이 준다', `${LEAGUE.EVERY}일마다 ${LEAGUE.DRIFT}. 사이 나쁜 짝이 있으면 ${LEAGUE.DRIFT + LEAGUE.BAD}`], [`${LEAGUE.COLD} 이하`, '둘이 다툰다'], [`${LEAGUE.STAY}일 안`, '듣거나, 한쪽을 편들거나, 끝낸다'], ['그냥 두면', `연합이 깨지고 모두 충성 ${LEAGUE.LOYALTY.broken}`]]]
  ],
  note: '세 세력의 주인 네 종류를 게임과 똑같은 규칙으로 돌립니다. 일곱 세력의 이름을 모두 아는 세계이고, 이길 만한 싸움에 늘 보냅니다. 여기서는 판정을 두 번까지 해 봅니다.',
  field: selectHtml('trio', '어느 셋', Object.entries(TRIOS).map(([id, t]) => [id, t.name]), LEAGUE_TRIAL.trio),
  tables: () => tableHtml('화합이 바뀌는 때', ['무슨 일', '화합', '충성'], [['함께 이겼다', signed(LEAGUE.HARMONY.won), '저마다의 규칙'], ['함께 졌다', LEAGUE.HARMONY.lost, '저마다의 규칙'], ['상을 차렸다', signed(LEAGUE.HARMONY.feast), `모두 ${signed(LEAGUE.LOYALTY.feast)}`], ['이야기를 들었다', signed(LEAGUE.HARMONY.talk), '0'], ['다툼을 끝까지 들었다', signed(LEAGUE.HARMONY.peace), '0'], ['다툼에서 한쪽을 편들었다', signed(LEAGUE.HARMONY.side), `편든 쪽 ${signed(LEAGUE.LOYALTY.chosen)}, 다른 쪽 ${LEAGUE.LOYALTY.passed}`], ['한 세력이 떠났다', LEAGUE.HARMONY.gone, '0'], ['주인이 연합을 끝냈다', '-', `모두 ${LEAGUE.LOYALTY.end}`]])
    + `<p class="field-help">싸움을 싫어하는 세력도 함께 나가면 잃는 충성이 ${percent(LEAGUE.HATES)}로 줄어듭니다. 전쟁에서 닳는 힘도 여럿이 나누어 듭니다. 원수끼리는 화합이 ${LEAGUE.SMOOTH} 이상이면 날마다 쌓이던 불만이 멎습니다.</p>`,
  read: e => ({ trio: e.trio.value }), one: tablesOf,
  result: opts => {
    const trials = tablesOf(opts);
    return tableHtml(`${trials[0].names.join(', ')}의 주인으로 ${opts.days}일 뒤`, ['어떤 주인', '남은 세력', '평균 충성', '함께 보냄', '따로 보냄', '승리', '패배', '평균 화합', '다툼'], trials.map(t => [TABLES[t.table].name, `${t.still}/3`, t.loyal ?? '-', `${t.counts.together}번`, `${t.counts.sent}번`, `${t.counts.won}번`, `${t.counts.lost}번`, t.harmony ?? '-', `${t.counts.quarrels}번`]))
      + trials.map(t => logHtml(`${TABLES[t.table].name}: 날마다의 기록`, t.log, '', '아무 일도 없었습니다.')).join('');
  },
  average: (all, opts) => tableHtml(`다른 세계 ${LEAGUE_TRIAL.worlds}개를 합쳐 (${opts.days}일) 평균`, ['어떤 주인', '남은 세력', '세 세력의 힘', '승리', '패배', '연합으로 지낸 날', '다툼'], TABLE_WAYS.map((k, i) => [TABLES[k].name, `${once(meanOf(all, i, t => t.still))}/3`, whole(meanOf(all, i, t => t.power)).replace('+', ''), `${once(meanOf(all, i, t => t.counts.won))}번`, `${once(meanOf(all, i, t => t.counts.lost))}번`, `${once(meanOf(all, i, t => t.bound))}일`, `${once(meanOf(all, i, t => t.counts.quarrels))}번`]))
};

export const SECT_KINDS = Object.keys(PAGES);
/** Opens the page of 'sects', 'clash', 'rule', 'keeper', 'muster' or 'league'. */
export const openSectTrial = (root, titleBox, kind) => openTrialPage(root, titleBox, { trial: SECT_TRIAL, ...PAGES[kind] });
