// The engine pages of the hidden sects: finding and ending them, and the days when two of them meet.
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { OFFER, SECT_IDS, SECT_RULES as R, SECTS } from './core/hiddenSects.js?v=1.5.0';
import { CLASH, CLASHES } from './core/sectClash.js?v=1.1.0';
import { CLASH_WAYS, PLAYERS, SECT_TRIAL, chanceAt, clashTrial, coreTargets, sectTrial } from './core/sectTrial.js?v=1.0.0';
import { logHtml, openTrialPage, selectHtml } from './trialPage.js?v=1.11.0';
import { percent, signed, tableHtml } from './heartCalcPanel.js?v=1.46.0';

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

export const SECT_KINDS = Object.keys(PAGES);
/** Opens the page of 'sects' or 'clash'. */
export const openSectTrial = (root, titleBox, kind) => openTrialPage(root, titleBox, { ...PAGES[kind], trial: SECT_TRIAL });
