// The engine page for arts, forms and abilities: how they hang together, the numbers, and a calculator for two cases side by side.
import { FORMS } from './core/forms.js?v=1.39.0';
import { ART_GRADES, ART_LINES, ART_SOURCES, HEART_ARTS } from './core/heartArts.js?v=1.7.0';
import { limitOf } from './core/heartRules.js?v=1.25.0';
import { canChange, CHANGE, CHANGES, CUTS_FROM, EAT, eatOf, GRADE_FLOW, GRADE_TURN, THIN, TURN_COST } from './core/heartDepths.js?v=1.2.0';
import { STAT_DEFS } from './worlds.js';
import { FORM_MATCHES, MATCH, SHAPES } from './core/matchup.js?v=1.2.0';
import { ENERGIES, FITS, LINE_FITS, SOURCE_FITS, TAMED, fitLabel } from './core/affinity.js?v=1.4.0';
import { ALL_STEPS, HOLD, HOLLOW, LOADS, MASTERY } from './core/pour.js?v=1.1.0';
import { DEFAULTS, gradeTable, overTable, reckon, typicalArt } from './core/heartCalc.js?v=1.105.0';
import { SOUL_RANKS } from './core/soulEngine.js?v=1.9.0';

export const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const number = n => n.toLocaleString('ko-KR');
export const percent = part => `${Math.round(part * 100)}%`;
export const signed = n => `${n > 0 ? '+' : ''}${n}`;
const range = ([low, high], show = String) => (low === high ? show(low) : `${show(low)}~${show(high)}`);
export const SEVERITY = { hurt: '내상', burst: '폭주', fall: '경지 하락' };

const FLOWS = [
  ['심법이 위력이 되는 길', [['수련', '하루 한 번, 벽은 주사위와 세 문양'], ['심법의 성', '아낌과 위력이 커진다'], ['초식', `${FORMS.slice(1).map(f => `${f.from}성`).join(', ')}에서 하나씩 열린다`], ['이능력(무공)', '심법의 깊이 + 초식의 보정'], ['주사위', '성공 확률']]],
  ['공력이 한계에 이르는 길', [['차는 때', '심법마다 다르다'], ['쌓은 공력', '수련할 때도 쌓인다'], ['최대 공력', '쌓을수록 천천히 늘어난다'], ['한계', '멈추기, 갈아타기, 넘기'], ['역류', '내상, 폭주, 경지 하락']]],
  ['심법이 변하는 길', [['상급과 절세', '그 아래는 변하지 못한다'], ['마지막 성', '끝까지 익힌다'], ['한계', '가득 채운다'], ['변성', '주사위와 세 문양'], ['두 배의 그릇', '살아온 길에 따라 성질이 정해진다']]],
  ['잠식에 이르는 길', [['큰 무공', '심법보다 두 등급 넘게 높다'], ['칠혼기록경', '귀력으로 대신 받는다'], ['귀력이 바닥남', '몸에 쌓인다'], ['100', '몸을 빼앗긴다. 죽지는 않는다']]]
];
export const flowHtml = ([title, steps]) => `<h5>${title}</h5><ol class="hc-flow">${steps.map(([name, about]) => `<li><b>${name}</b><span>${about}</span></li>`).join('')}</ol>`;
export const tableHtml = (caption, heads, rows) => `<div class="hc-table"><table><caption>${caption}</caption><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/** 변성, what each grade can do and 잠식. */
const depthTables = () => {
  const grades = Object.keys(ART_GRADES).map(grade => ({ grade }));
  const name = g => `${ART_GRADES[g.grade].name} (${ART_GRADES[g.grade].ranks})`;
  return tableHtml('등급마다 다른 힘', ['등급', '싸우는 동안 한 번에 도는 공력', `공력 ${TURN_COST}을 바꾸면 (귀력, 마력)`, '형체 없는 상대', '변성'], grades.map((g, i) => [name(g), GRADE_FLOW[i] ? `+${GRADE_FLOW[i]}` : '-', GRADE_TURN[i] || '-', signed(i >= CUTS_FROM ? THIN.cut : THIN.by), canChange(g) ? `된다. 한계가 ${CHANGE.times}배씩` : i > 3 ? '끝이 없어 필요 없음' : '안 됨']))
    + tableHtml(`변성 (난이도 ${CHANGE.first}, 한 번 할 때마다 +${CHANGE.more}, 최대 ${CHANGE.hardest})`, ['성질', '가장 많이 걸은 길', '얻는 것'], Object.entries(CHANGES).map(([id, c]) => [c.name, { angel: '구원자', demon: '정복자', watcher: '방관자' }[id], `${c.about} (${CHANGE.counts}번까지 겹침)`]))
    + tableHtml(`잠식 (한 번 쓸 때. 귀력이 있으면 ${EAT.ghost}배의 귀력이 대신 줄어듦)`, ['무공 등급', '심법 없음', ...grades.map(g => ART_GRADES[g.grade].name)], SOUL_RANKS.map(r => [r.name, ...[null, ...grades].map(g => eatOf(r.id, g) || '-')]));
};

const tablesHtml = () => tableHtml('심법 등급', ['등급', '끝 성', '한계', '공력 아낌', '위력 보정', '알맞은 내구', '무리할 때 다칠 확률', '여는 초식'], gradeTable().map(g => [
  g.name, g.stages ? `${g.stages}성` : '-', g.limit === null ? '끝없음' : g.limit ? range(g.limit, number) : '-', g.grade ? range(g.saving, n => `${n}%`) : '-', range(g.strength, signed), g.vit || '-', percent(g.strain), `${g.forms}개`]))
  + depthTables()
  + tableHtml('초식', ['초식', '열리는 성', '보정', '드는 공력', '쓰임'], FORMS.map((f, i) => [`${i + 1}초식 ${f.name}`, `${f.from}성`, signed(f.by), `${f.cost}배`, f.about]))
  + tableHtml('공력 싣기 (두 배나 전부는 실패해도 상처가 절반)', ['싣는 만큼', '드는 공력', '보정'], [[LOADS.once.name, '1배', '0'], [LOADS.twice.name, `${LOADS.twice.times}배`, signed(LOADS.twice.by)], [LOADS.all.name, '남은 공력 모두', ALL_STEPS.map(([times, by]) => `${times}배부터 ${signed(by)}`).join(', ')], ['빈 초식 (절반 이상 남음)', '남은 공력 모두', signed(HOLLOW.half)], ['빈 초식 (절반도 없음)', '남은 공력 모두', signed(HOLLOW.less)]])
  + tableHtml('초식 숙련', ['숙련', '쓴 횟수', '드는 공력', '보정'], MASTERY.map(m => [m.name, `${m.from}번부터`, m.saving ? `-${m.saving}%` : '-', signed(m.by)]))
  + tableHtml('초식 상성', ['초식', `잘 통함 (보정 ${signed(MATCH.good.by)}, 드는 힘 ${MATCH.good.cost}%)`, `안 통함 (보정 ${signed(MATCH.bad.by)}, 드는 힘 +${MATCH.bad.cost}%)`], FORMS.map((f, i) => [`${i + 1}초식 ${f.name}`, SHAPES[FORM_MATCHES[f.id].good].name, SHAPES[FORM_MATCHES[f.id].bad].name]))
  + tableHtml('궁합 (심법과 무공)', ['궁합', '되는 때', '보정', '드는 공력'], [[FITS.born.name, '기운도 맞고 능력치도 맞음', signed(FITS.born.by), `${FITS.born.cost}%`], [FITS.good.name, '둘 가운데 하나가 맞음', signed(FITS.good.by), `${FITS.good.cost}%`], [FITS.plain.name, '맞지도 부딪치지도 않음', '0', '-'], [FITS.clash.name, '기운이 부딪침', `${signed(TAMED[0])}, 능숙하면 ${TAMED[2]}, 통달하면 ${signed(TAMED[3])}`, `+${FITS.clash.cost}%`]])
  + tableHtml('심법의 계열과 무공의 기운', ['계열', '반기는 기운', '부딪치는 기운'], Object.entries(LINE_FITS).map(([id, f]) => [ART_LINES[id].name, f.good.map(e => ENERGIES[e]).join(', '), f.bad.map(e => ENERGIES[e]).join(', ') || '-']))
  + tableHtml('심법의 원천과 능력치', ['원천', '살리는 능력치'], Object.entries(SOURCE_FITS).map(([id, keys]) => [ART_SOURCES[id].name, keys.map(k => STAT_DEFS.find(d => d.key === k).name).join(', ')]))
  + tableHtml('대결에서 초식 펼치기', ['규칙', '값'], [['고르기', '합마다 다른 초식으로 바꿀 수 있음'], ['드는 공력', '합마다 그 초식 한 번만큼'], ['보정', `${signed(HOLD.by)}에 초식, 심법의 깊이, 궁합, 숙련을 더함 (최대 ${FORMS.map((f, i) => `${i + 1}초식 ${signed(HOLD.most + f.by / 2)}`).join(', ')})`], ['상성', `그 위에 잘 통하면 ${signed(MATCH.good.by)}, 안 통하면 ${signed(MATCH.bad.by)} (최소 +1)`], ['막기', '마지막 합에서 져도 상처가 절반'], ['공력이 모자라면', '초식이 꺼지고 맨몸으로 싸움']])
  + tableHtml('한계를 넘었을 때 (내구가 넉넉한 몸)', ['넘은 정도', '위력 보정', '역류 확률', '역류하면'], overTable().map(o => [`${o.percent}%`, signed(o.by), percent(o.risk), SEVERITY[o.severity]]));

const START = [{ grade: 'low', n: 5, stored: 2000, form: 0 }, { grade: 'sole', n: 12, stored: 60000, form: 0, vit: 16 }];
export const options = (list, now) => list.map(([value, label]) => `<option value="${value}" ${value === now ? 'selected' : ''}>${label}</option>`).join('');
const field = (label, inner) => `<label><span>${label}</span>${inner}</label>`;
const numberField = (label, name, value, min, max, step = 1) => field(label, `<input type="number" name="${name}" value="${value}" min="${min}" max="${max}" step="${step}" inputmode="numeric">`);

const caseHtml = (start, i) => `<fieldset data-case="${i}"><legend>${'가나'[i]}</legend>
  ${field('심법 등급', `<select name="grade">${options([['', '심법 없음'], ...Object.entries(ART_GRADES).map(([id, g]) => [id, `${g.name} (${g.ranks})`])], start.grade)}</select>`)}
  ${field('심법', '<select name="art"></select>')}
  ${numberField('성', 'n', start.n, 1, 12)}
  ${field('변성', `<select name="change">${options([['', '하지 않음'], ...Object.entries(CHANGES).map(([id, c]) => [id, c.name])], '')}</select>`)}
  ${numberField('쌓은 공력', 'stored', start.stored, 0, 1000000, 100)}
  ${numberField('내구', 'vit', start.vit || DEFAULTS.vit, 1, 20)}
  ${field('초식', `<select name="form">${options(FORMS.map((f, k) => [k, `${k + 1}초식 ${f.name}`]), start.form)}</select>`)}
  ${field('공력 싣기', `<select name="load">${options(Object.entries(LOADS).map(([id, l]) => [id, l.name]), 'once')}</select>`)}
  ${field('초식 숙련', `<select name="uses">${options(MASTERY.map(m => [m.from, `${m.name} (${m.from}번)`]), 0)}</select>`)}
  </fieldset>`;

function resultHtml(r, i) {
  const { vessel: v } = r;
  const notes = [
    !r.canPay && '공력이 모자라 쓸 수 없습니다.',
    r.isHollow && '공력이 모자라 빈 초식이 됩니다. 남은 공력이 모두 사라지고 몸이 상하기 쉽습니다.',
    !r.isOpen && (r.art ? `${r.given.n}성에서는 아직 열리지 않는 초식입니다. 더 깊은 심법으로 열어 두고 갈아탄 경우의 값입니다.` : '심법 없이는 열 수 없는 초식입니다. 심법으로 열어 둔 뒤의 값으로 보여 드립니다.'),
    r.eat && `이 심법으로는 담지 못하는 무공입니다. 쓸 때마다 귀력이 ${r.eat * EAT.ghost} 줄고, 귀력이 없으면 잠식이 ${r.eat} 쌓입니다.`,
    v?.short && `내구가 ${v.short} 모자라 더 쉽게 다칩니다.`,
    v?.over && `한계를 ${percent(v.over)} 넘었습니다.`
  ].filter(Boolean);
  return `<section><h5>${'가나'[i]} · ${r.art ? `${esc(r.art.name)} ${r.given.n}성` : '심법 없음'}</h5><p class="hc-big">성공 ${percent(r.chance)}</p>
    <dl><dt>보정</dt><dd>${r.parts.map(p => `${p.label} ${signed(p.by)}`).join(', ')} = ${signed(r.bonus)}</dd>
    ${r.fit && r.given.energy ? `<dt>궁합</dt><dd>${fitLabel(r.fit).replace('궁합 ', '')}. ${r.fit.why}</dd>` : ''}
    <dt>드는 공력</dt><dd>${r.cost} (지금 공력으로 ${r.uses}번)</dd>
    <dt>몸이 상할 확률</dt><dd>${percent(r.strain)}</dd>
    <dt>역류 확률</dt><dd>${percent(r.backlash)}${r.severity ? ` · ${SEVERITY[r.severity]}` : ''}</dd>
    ${r.art ? `<dt>쌓은 공력</dt><dd>${number(v.stored)} / ${v.limit === null ? '끝없음' : number(v.limit)}</dd><dt>차는 때</dt><dd>${esc(r.fill.when)} +${r.fill.amount}</dd><dt>대가</dt><dd>${r.price.every}번마다 ${esc(r.price.words)}</dd>` : ''}</dl>
    ${notes.map(n => `<p class="hc-note">${n}</p>`).join('')}</section>`;
}

function verdict([a, b]) {
  const gap = Math.round((b.chance - a.chance) * 100);
  const cost = b.cost - a.cost;
  return `나는 가보다 성공 확률이 ${gap ? `${Math.abs(gap)}%포인트 ${gap > 0 ? '높고' : '낮고'}` : '같고'}, 공력이 ${cost ? `${Math.abs(cost)} ${cost > 0 ? '더' : '덜'} 듭니다` : '똑같이 듭니다'}.`;
}

export function openHeartCalc(root) {
  root.innerHTML = `<p class="field-help">수련, 심법, 초식, 무공이 어떻게 이어지는지 보여 줍니다. 모든 숫자는 게임의 규칙에서 바로 읽어 옵니다.</p>
    ${FLOWS.map(flowHtml).join('')}
    <h4>계산기</h4><p class="field-help">두 경우를 나란히 견줍니다. 게임에는 아무 영향이 없습니다.</p>
    <form class="hc-form"><fieldset data-shared><legend>같은 조건</legend>
      ${field('무공 등급', `<select name="rank">${options(SOUL_RANKS.map(r => [r.id, r.name]), DEFAULTS.rank)}</select>`)}
      ${field('무공의 기운', `<select name="energy">${options([['', '따지지 않음'], ...Object.entries(ENERGIES)], '')}</select>`)}${field('무공이 쓰는 능력', `<select name="key">${options([['', '따지지 않음'], ...STAT_DEFS.map(d => [d.key, d.name])], '')}</select>`)}
      ${field('상대', `<select name="foe">${options([['', '따지지 않음'], ...Object.entries(SHAPES).map(([id, s]) => [id, s.name]), ['thin', '형체 없는 맞수']], '')}</select>`)}
      ${numberField('무공 숙련', 'level', DEFAULTS.level, 1, 5)}${numberField('쓰는 능력치', 'stat', DEFAULTS.stat, 1, 20)}${numberField('난이도', 'dc', DEFAULTS.dc, 5, 25)}
      ${numberField('지금 공력', 'mp', DEFAULTS.mp, 0, 500)}${numberField('최대 공력', 'maxMp', DEFAULTS.maxMp, 20, 500)}</fieldset>
      ${START.map(caseHtml).join('')}</form>
    <div class="hc-results" aria-live="polite"></div>
    <h4>규칙의 숫자</h4>${tablesHtml()}`;
  const form = root.querySelector('form');
  const cases = [...form.querySelectorAll('[data-case]')];
  const read = box => Object.fromEntries([...box.querySelectorAll('input, select')].map(f => [f.name, f.value]));

  /** The arts of the chosen grade, the typical one first chosen. */
  function listArts(box) {
    const { grade } = read(box);
    const typical = typicalArt(grade);
    const arts = HEART_ARTS.filter(a => a.grade === grade).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    box.querySelector('[name=art]').innerHTML = grade ? options(arts.map(a => [a.id, esc(a.name)]), typical.id) : '<option value="">없음</option>';
    for (const name of ['art', 'n', 'stored']) box.querySelector(`[name=${name}]`).disabled = !grade;
    box.querySelector('[name=change]').disabled = !canChange({ grade });
    if (!canChange({ grade })) box.querySelector('[name=change]').value = '';
  }
  function fit(box) {
    const art = HEART_ARTS.find(a => a.id === read(box).art);
    if (!art) return;
    box.querySelector('[name=n]').max = art.stages;
    const limit = limitOf(art) && limitOf(art) * (read(box).change ? 2 : 1);
    box.querySelector('[name=stored]').max = limit ? limit * 1.5 : 1000000;
  }
  function render() {
    const shared = read(form.querySelector('[data-shared]'));
    const results = cases.map(box => { const { art, ...rest } = read(box); return reckon({ ...shared, ...rest, artId: art }); });
    root.querySelector('.hc-results').innerHTML = results.map(resultHtml).join('') + `<p class="hc-verdict">${verdict(results)}</p>`;
  }
  cases.forEach(box => { listArts(box); fit(box); });
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const box = event.target.closest('[data-case]');
    if (event.target.name === 'grade') listArts(box);
    if (box) fit(box);
    render();
  });
  // What was typed too high or too low is shown as what was reckoned with
  form.addEventListener('change', event => {
    const { target } = event;
    if (target.type === 'number') target.value = Math.min(Number(target.max), Math.max(Number(target.min), Math.round(Number(target.value) || 0)));
    const box = target.closest('[data-case]');
    if (['grade', 'art'].includes(target.name)) for (const f of box.querySelectorAll('[name=n], [name=stored]')) f.value = Math.min(Number(f.max), Number(f.value));
    render();
  });
  render();
}
