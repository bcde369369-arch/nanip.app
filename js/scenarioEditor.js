// Scenario Editor: the admin page form for the official world's story.
// Edits stay in this browser as a draft until the writer publishes them.
import { SCENARIO_LIMITS, SCENARIO_STATS, addMissingFates, applyScenario, checkScenario, extractScenario } from './core/scenario.js?v=1.10.0';
import { STORY_PATHS, allEndings, canReachTrueEnding, createStoryState, supportingCast } from './core/storyArc.js?v=1.112.0';
import { adviseScenario, possibleCombinations, suggestFates } from './core/endingEngine.js?v=1.112.0';
import { STAT_DEFS } from './worlds.js?v=5.19.0';
import { ANSWERED_BY, EVEN, NORMAL_DC, successChance } from './core/contest.js?v=1.105.0';
import { getStatMod } from './core/gameBrain.js';
import { STORY_SKILLS } from './core/skillBrain.js?v=1.4.0';

const DRAFT_KEY = 'nanip_scenario_draft_v2'; // v1 held drafts of the former story
const PATH_OPTIONS = Object.entries(STORY_PATHS).map(([id, p]) => [id, p.label]);
const STAT_OPTIONS = SCENARIO_STATS.map(key => [key, STAT_DEFS.find(s => s.key === key).name]);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child !== null));
  return node;
}

const button = (label, onclick, className = 'pill-btn') => el('button', { type: 'button', className, onclick }, label);
const FATE_LABELS = { good: '좋은 쪽', middle: '바뀌지 않았을 때', bad: '나쁜 쪽' };
const CITY_WHEN = { good: '세계 안정 50 이상', middle: '세계 안정 25~49', bad: '세계 안정 25 미만' };
const formatDate = ms => new Date(ms).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * root: element to fill. world: the built-in world. live: result of loadLiveScenario.
 * cloud: { getUser, signIn, publish, listVersions }. onPreview(scenario, sceneIndex, setup) starts a trial game. onWrite(bridge, key) opens the studio's writing tools. onPublished(live) is called with what visitors now get.
 */
const TO_FIXED = '고정 시나리오로 바꿀까요?\n새로 시작하는 모든 사람이 자유 모험 대신 이 줄거리를 합니다. 자유 모험 편집에서 보낸 것은 나오지 않습니다.\n하던 사람은 그대로 이어지고, 언제든 자유 모험으로 돌아갈 수 있습니다.';

export function createScenarioEditor({ root, world, live, cloud, onPreview, onPublished, onWrite, toast }) {
  const liveScenario = () => live.scenario || extractScenario(world);
  const load = scenario => structuredClone({ extraEndings: [], endingSerial: 0, npcStats: Object.fromEntries(world.npcs.filter(n => n.stats).map(n => [n.id, n.stats])), ...addMissingFates(scenario, world) });
  const cast = supportingCast(world);
  const readDraft = () => {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { return null; }
  };
  const draft = readDraft();
  let doc = load(draft?.scenario || liveScenario());
  let baseVersion = draft?.baseVersion ?? live.version;
  let dirty = Boolean(draft);
  let selected = 'intro';

  const outline = el('nav', { className: 'sc-outline', 'aria-label': '시나리오 목차' });
  const form = el('div', { className: 'sc-form' });
  const status = el('p', { className: 'field-help' });
  const problems = el('div', { className: 'sc-problems' });
  const history = el('div', { className: 'sc-history' });
  const account = el('div', { className: 'sc-account' });
  const note = el('input', { type: 'text', maxLength: 60, id: 'scenarioNote', placeholder: '예: 2막 대사 수정' });
  const publishBtn = button('올리기', publish, 'btn btn-primary');
  const takeDownBtn = button('사이트에서 내리기', takeDown, 'pill-btn sc-danger');

  root.replaceChildren(
    el('p', { className: 'field-help' }, '여기서 쓴 시나리오를 올리면 자유 모험 대신 모두가 이 줄거리를 합니다. ‘사이트에서 내리기’를 누르면 자유 모험으로 돌아갑니다.'),
    status,
    el('div', { className: 'sc-tools' },
      button('✍️ 집필 도구 열기', () => write(chapterFor(selected)), 'pill-btn active-ai'),
      button('처음부터 미리 플레이', () => preview(0)),
      button('수정 취소', discard),
      button('기본 이야기 불러오기', () => replaceDoc(extractScenario(world), '기본 이야기를 편집기에 불러왔습니다. 올리기 전까지는 반영되지 않습니다.'))),
    problems,
    el('div', { className: 'sc-body' }, outline, form),
    el('div', { className: 'sc-publish' },
      el('div', { className: 'field' }, el('label', { htmlFor: 'scenarioNote' }, '이번 수정 메모 (선택)'), note),
      publishBtn,
      button('이전 버전 보기', showHistory),
      takeDownBtn),
    account,
    history
  );

  function touch() {
    dirty = true;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ baseVersion, scenario: doc }));
    } catch {
      toast('이 브라우저에 수정본을 저장하지 못했습니다. 저장 공간을 확인해 주세요.');
    }
    renderStatus();
  }

  function render() {
    renderOutline();
    renderForm();
    renderStatus();
  }

  function check() {
    const result = checkScenario(doc, world);
    if (!result.errors.length && !canReachTrueEnding(applyScenario(world, result.scenario))) {
      result.errors.push({ at: 'intro', message: `‘${result.scenario.endings.wayHome.title}’ 결말에 갈 수 있는 길이 없습니다. 인간 선택지를 늘리거나 장면 수를 줄여 주세요.` });
    }
    return result;
  }

  function renderStatus() {
    const published = live.scenario ? `사이트에는 버전 ${live.version} 시나리오가 올라가 있습니다. (${formatDate(live.publishedAt)})` : '지금은 자유 모험입니다. 올린 시나리오가 없습니다.';
    status.textContent = `${published} ${dirty ? '올리지 않은 수정본이 이 브라우저에 있습니다.' : ''}`;
    takeDownBtn.classList.toggle('hidden', !live.scenario);
    const { errors } = check();
    problems.replaceChildren(...(errors.length
      ? [el('strong', {}, `올리기 전에 고칠 곳 ${errors.length}개`), ...errors.slice(0, 8).map(e => button(`${describe(e.at)}: ${e.message}`, () => select(e.at), 'sc-problem'))]
      : []));
    return errors;
  }

  function describe(at) {
    const [kind, a, s] = at.split(':');
    if (kind === 'scene') return `${Number(a) + 1}막 ${Number(s) + 1}장면`;
    if (kind === 'act') return `${Number(a) + 1}막`;
    return { intro: '작품 소개', finale: '마지막 막', endings: '결말', extras: '추가 결말', links: '이어지는 뒷이야기', fates: '뒷이야기', cast: '등장인물 능력치', engine: '결말 엔진' }[kind];
  }

  function select(at) {
    selected = at;
    renderOutline();
    renderForm();
    form.scrollIntoView({ block: 'nearest' });
  }

  function renderOutline() {
    const item = (at, label, extra = '') => el('button', {
      type: 'button', className: `sc-item ${extra}`, 'aria-current': String(at === selected), onclick: () => select(at)
    }, label);
    outline.replaceChildren(
      item('intro', '작품 소개와 첫 장면'),
      ...doc.acts.flatMap((act, a) => [
        item(`act:${a}`, `${a + 1}막 · ${act.title || '제목 없음'}`, 'sc-act'),
        ...act.scenes.map((scene, s) => item(`scene:${a}:${s}`, `${s + 1}. ${scene.title || '제목 없음'}`, 'sc-scene'))
      ]),
      item('finale', `${doc.acts.length + 1}막 · ${doc.finale.title || '제목 없음'} (마지막)`, 'sc-act'),
      item('endings', '결말', 'sc-act'),
      item('extras', `추가 결말 ${doc.extraEndings.length}개`, 'sc-act'),
      item('cast', '등장인물 능력치', 'sc-act'),
      item('fates', '인물과 세상의 뒷이야기', 'sc-act'),
      item('links', `이어지는 뒷이야기 ${doc.links.length}개`, 'sc-act'),
      item('engine', '결말 엔진', 'sc-act'),
      button('+ 새 막', addAct)
    );
  }

  // ----- form fields -----
  function field(label, input, className = '') {
    input.id ||= `sc-${Math.random().toString(36).slice(2, 9)}`;
    return el('div', { className: `field ${className}` }, el('label', { htmlFor: input.id }, label), input);
  }
  const bind = (target, key, { rows = 0, renames = false } = {}) => el(rows ? 'textarea' : 'input', {
    value: target[key] || '', ...(rows ? { rows } : { type: 'text' }),
    oninput: e => { target[key] = e.target.value; touch(); if (renames) renderOutline(); }
  });
  const choose = (target, key, options) => el('select', { onchange: e => { target[key] = e.target.value; touch(); } },
    ...options.map(([value, label]) => el('option', { value, selected: target[key] === value }, label)));

  /** A long text, with a button that opens it in the studio. key is its chapter there. */
  const prose = (label, target, key, rows, chapter) => {
    const wrap = field(label, bind(target, key, { rows }), 'sc-prose');
    wrap.prepend(button('✍️ 집필 도구', () => write(chapter), 'rewrite-btn'));
    return wrap;
  };

  // The studio works on this same scenario and saves through touch()
  function write(key) {
    onWrite({
      world,
      current: () => doc,
      save: touch,
      replace: scenario => { doc = load(scenario); touch(); },
      addScene: a => {
        const act = a ?? doc.acts.length - 1;
        addScene(act);
        return `scene:${act}:${doc.acts[act].scenes.length - 1}`;
      },
      removeScene: (a, s) => {
        const before = doc.acts[a].scenes.length;
        removeScene(a, s);
        return doc.acts[a].scenes.length < before;
      },
      closed: chapter => {
        const [kind, a, s] = chapter.split(':');
        selected = {
          opening: 'intro', scene: `scene:${a}:${s}`, win: `scene:${a}:${s}`, lose: `scene:${a}:${s}`,
          ending: 'endings', extra: 'extras', fate: 'fates', city: 'fates', link: 'links'
        }[kind] || kind;
        render();
      }
    }, key);
  }

  /** The chapter that fits the panel that is open. */
  function chapterFor(at) {
    const [kind, a] = at.split(':');
    return {
      intro: 'opening', act: `scene:${a}:0`, endings: 'ending:gatekeeper', links: 'link:0',
      extras: `extra:${doc.extraEndings[0]?.no}`, fates: `fate:${cast[0].id}:good`, cast: 'opening'
    }[kind] || at;
  }

  function placeFields(scene) {
    return [
      field('장소', choose(scene, 'loc', world.locations.map(l => [l.id, l.name]))),
      el('fieldset', { className: 'sc-npcs' }, el('legend', {}, '등장인물'),
        ...world.npcs.map(npc => el('label', {}, el('input', {
          type: 'checkbox', checked: scene.npcs.includes(npc.id),
          onchange: e => { scene.npcs = e.target.checked ? [...scene.npcs, npc.id] : scene.npcs.filter(id => id !== npc.id); touch(); renderForm(); }
        }), npc.name))),
      ...(world.story.hasSouls && scene !== doc.finale ? [el('label', { className: 'sc-soul' }, el('input', {
        type: 'checkbox', checked: scene.soul === true,
        onchange: e => { if (e.target.checked) scene.soul = true; else delete scene.soul; touch(); renderForm(); }
      }), '이 장면에서 영혼을 만난다 (한 이야기에 일곱 번까지)')] : [])
    ];
  }

  /** How likely the choice is for the five fathers as they begin. */
  function oddsText(choice) {
    if (!SCENARIO_STATS.includes(choice.stat) || !Number.isInteger(choice.dc)) return '';
    const answer = ANSWERED_BY[choice.stat];
    const theirs = choice.foe ? doc.npcStats[choice.foe]?.[answer] : null;
    if (choice.foe && !Number.isInteger(theirs)) return '';
    const chances = world.origins.flatMap(o => o.classes).map(cls => {
      const mine = getStatMod(cls.stats[choice.stat]);
      return Math.round(100 * (choice.foe ? successChance(mine + NORMAL_DC - choice.dc, EVEN + getStatMod(theirs)) : successChance(mine, choice.dc)));
    });
    const range = `처음 능력치라면 성공 ${Math.min(...chances)}~${Math.max(...chances)}%`;
    return choice.foe
      ? `상대의 ${STAT_OPTIONS.find(([key]) => key === answer)[1]} 능력치는 ${theirs}입니다. 난이도 ${NORMAL_DC}이 보통이고, 낮추면 주인공에게 유리합니다. ${range}`
      : range;
  }

  function choiceFields(choice, { fixedPath = false, onRemove = null, at = '', scene = null } = {}) {
    const refresh = e => { const odds = e.currentTarget.querySelector('.sc-odds'); if (odds) odds.textContent = oddsText(choice); };
    return el('fieldset', { className: 'sc-choice', oninput: refresh, onchange: refresh },
      el('legend', {}, fixedPath ? STORY_PATHS[choice.path].label : '선택지'),
      field('선택지 문장', bind(choice, 'text')),
      el('div', { className: 'sc-row' },
        fixedPath ? null : field('길', choose(choice, 'path', PATH_OPTIONS)),
        field('능력치', choose(choice, 'stat', STAT_OPTIONS)),
        field('난이도', el('input', { type: 'number', min: 8, max: 20, value: choice.dc, oninput: e => { choice.dc = e.target.valueAsNumber; touch(); } }))),
      ...(fixedPath ? [] : [
        field('겨루는 상대', el('select', { onchange: e => { choice.foe = e.target.value || null; touch(); } },
          ...[['', '없음 (난이도로 판정)'], ...world.npcs.filter(n => scene.npcs.includes(n.id) || n.id === choice.foe).map(n => [n.id, n.name])]
            .map(([value, label]) => el('option', { value, selected: value === (choice.foe || '') }, label)))),
        el('p', { className: 'field-help sc-odds' }, oddsText(choice)),
        prose('성공했을 때', choice, 'win', 4, `win:${at}`),
        prose('실패했을 때', choice, 'lose', 4, `lose:${at}`),
        el('label', { className: 'sc-check' }, el('input', { type: 'checkbox', checked: choice.isFight, onchange: e => { choice.isFight = e.target.checked; touch(); } }), '전투 (체력을 잃을 수 있음)'),
        field('세 합 대결 (두 번 먼저 이기면 성공)', el('select', { onchange: e => { choice.duel = e.target.value || null; touch(); } },
          ...[['', '아니요, 한 번에 판정'], ['press', '예, 상대는 밀어붙이기를 좋아함'], ['hold', '예, 상대는 버티기를 좋아함'], ['feint', '예, 상대는 빈틈 노리기를 좋아함']]
            .map(([value, label]) => el('option', { value, selected: value === (choice.duel || '') }, label)))),
        markField(choice),
        fateField(choice),
        field('이 선택으로 장면을 지나면 얻는 기술', el('select', { onchange: e => { choice.skill = e.target.value || null; touch(); } },
          ...[{ id: '', name: '없음' }, ...STORY_SKILLS].map(({ id, name, path }) => el('option', { value: id, selected: id === (choice.skill || '') }, path ? `${name} · ${STORY_PATHS[path].label}` : name))))
      ]),
      onRemove ? button('이 선택지 삭제', onRemove) : null);
  }

  function markField(choice) {
    const label = el('input', {
      type: 'text', maxLength: SCENARIO_LIMITS.mark, value: choice.mark?.label || '', disabled: !choice.mark, placeholder: '예: 석상의 손이 부서졌다',
      oninput: e => { choice.mark.label = e.target.value; touch(); }
    });
    const options = [['', '없음'], ...world.npcs.filter(n => n.stats).flatMap(n => [[`${n.id}:2`, `${n.name} · 다음에 유리 +2`], [`${n.id}:-2`, `${n.name} · 다음에 불리 -2`]])];
    const current = choice.mark ? `${choice.mark.npc}:${choice.mark.by}` : '';
    return el('div', { className: 'sc-row' },
      field('성공하면 다음 대결에 남는 것', el('select', {
        onchange: e => {
          const [npc, by] = e.target.value.split(':');
          choice.mark = npc ? { npc, by: Number(by), label: label.value } : null;
          label.disabled = !npc;
          touch();
        }
      }, ...options.map(([value, text]) => el('option', { value, selected: value === current }, text)))),
      field('무엇을 알거나 겪었나요?', label));
  }

  // One list holds both who is affected and how, so the two can never disagree
  function fateField(choice) {
    const options = [['', '아무도 바뀌지 않음'], ...cast.flatMap(npc => ['good', 'bad'].map(to => [`${npc.id}:${to}`, `${npc.name} · ${FATE_LABELS[to]}`]))];
    const current = choice.fate ? `${choice.fate.npc}:${choice.fate.to}` : '';
    return field('성공하면 앞날이 바뀌는 인물', el('select', {
      onchange: e => {
        const [npc, to] = e.target.value.split(':');
        choice.fate = npc ? { npc, to } : null;
        touch();
      }
    }, ...options.map(([value, label]) => el('option', { value, selected: value === current }, label))));
  }

  // ----- added endings -----
  function extraFields(extra, i) {
    const { when } = extra;
    const pickOne = (value, options, set) => el('select', { onchange: e => { set(e.target.value); touch(); } },
      ...options.map(([v, label]) => el('option', { value: v, selected: v === value }, label)));
    const gauge = key => el('input', {
      type: 'number', min: 0, max: 100, placeholder: '상관없음', value: when[key] ?? '',
      oninput: e => { when[key] = e.target.value === '' ? null : e.target.valueAsNumber; touch(); }
    });
    const move = step => {
      const [item] = doc.extraEndings.splice(i, 1);
      doc.extraEndings.splice(i + step, 0, item);
      touch();
      renderForm();
    };
    return el('fieldset', { className: 'sc-choice' },
      el('legend', {}, `추가 결말 ${i + 1}`),
      field('결말 제목', bind(extra, 'title')),
      prose('결말 글', extra, 'text', 7, `extra:${extra.no}`),
      el('div', { className: 'sc-row' },
        field('마지막에 고른 길', pickOne(when.path || '', [['', '상관없음'], ...PATH_OPTIONS], v => { when.path = v || null; })),
        field('마지막 판정', pickOne(String(when.success), [['null', '상관없음'], ['true', '성공'], ['false', '실패']], v => { when.success = JSON.parse(v); }))),
      el('div', { className: 'sc-row' },
        field('세계 안정 최소', gauge('minStability')), field('세계 안정 최대', gauge('maxStability')),
        field('딸과의 유대 최소', gauge('minBond')), field('딸과의 유대 최대', gauge('maxBond'))),
      el('p', { className: 'field-help' }, '이 인물들의 앞날이 다음과 같을 때'),
      el('div', { className: 'sc-row' }, ...cast.map(npc => field(npc.name,
        pickOne(when.fates[npc.id] || '', [['', '상관없음'], ...Object.entries(FATE_LABELS)], v => {
          if (v) when.fates[npc.id] = v;
          else delete when.fates[npc.id];
        })))),
      el('div', { className: 'sc-tools' },
        button('이 결말 미리 플레이', () => previewExtra(extra)),
        i > 0 ? button('위로', () => move(-1)) : null,
        i < doc.extraEndings.length - 1 ? button('아래로', () => move(1)) : null,
        button('이 결말 삭제', () => {
          if (!confirm(`‘${extra.title || '제목 없음'}’ 결말을 삭제할까요?`)) return;
          doc.extraEndings.splice(i, 1);
          touch();
          render();
        })));
  }

  function addExtraEnding() {
    doc.endingSerial = Math.max(doc.endingSerial, ...doc.extraEndings.map(e => e.no)) + 1;
    doc.extraEndings.push({ no: doc.endingSerial, title: '', text: '', when: { path: null, success: null, minStability: null, maxStability: null, minBond: null, maxBond: null, fates: {} } });
    touch();
    render();
  }

  /** Opens the last act with this ending's conditions already met, so only the last choice remains. */
  function previewExtra({ when }) {
    const usual = createStoryState();
    const within = (value, min, max) => Math.min(max ?? 100, Math.max(min ?? 0, value));
    preview(doc.acts.reduce((sum, act) => sum + act.scenes.length, 0), {
      stability: within(usual.stability, when.minStability, when.maxStability),
      bond: within(usual.bond, when.minBond, when.maxBond),
      fates: Object.fromEntries(Object.entries(when.fates).filter(([, to]) => to !== 'middle').map(([npc, to]) => [npc, { to }]))
    });
  }

  function whoSelect(who) {
    const options = cast.flatMap(npc => Object.entries(FATE_LABELS).map(([to, label]) => [`${npc.id}:${to}`, `${npc.name} · ${label}`]));
    return el('select', {
      onchange: e => { [who.npc, who.to] = e.target.value.split(':'); touch(); }
    }, ...options.map(([value, label]) => el('option', { value, selected: value === `${who.npc}:${who.to}` }, label)));
  }

  function countFateChoices(npc, to) {
    return doc.acts.flatMap(act => act.scenes.flatMap(scene => scene.choices)).filter(c => c.fate?.npc === npc && c.fate.to === to).length;
  }

  function renderForm() {
    const [kind, a, s] = selected.split(':');
    const act = doc.acts[a];
    if ((kind === 'act' && !act) || (kind === 'scene' && !act?.scenes[s])) return select('intro');
    form.replaceChildren(...{
      intro: () => [
        el('h3', {}, '작품 소개와 첫 장면'),
        field('작품 제목', bind(doc, 'title')),
        prose('작품 소개 (메인 화면 카드)', doc, 'premise', 4, 'plan'),
        prose('첫 장면 글', doc, 'opening', 10, 'opening'),
        el('p', { className: 'field-help' }, '{이름}은 아버지의 이름, {과거}는 고른 직업으로 바뀝니다.')
      ],
      act: () => [
        el('h3', {}, `${Number(a) + 1}막`),
        field('막 제목', bind(act, 'title', { renames: true })),
        field('막의 목표 (‘지금 할 일’에 표시)', bind(act, 'goal')),
        el('div', { className: 'sc-tools' }, button('+ 이 막에 새 장면', () => addScene(Number(a))), button('이 막 삭제', () => removeAct(Number(a))))
      ],
      scene: () => {
        const scene = act.scenes[s];
        const index = doc.acts.slice(0, a).reduce((sum, x) => sum + x.scenes.length, 0) + Number(s);
        return [
          el('h3', {}, `${Number(a) + 1}막 ${Number(s) + 1}장면`),
          el('div', { className: 'sc-tools' },
            button('이 장면부터 미리 플레이', () => preview(index)),
            button('위로', () => moveScene(Number(a), Number(s), -1)),
            button('아래로', () => moveScene(Number(a), Number(s), 1)),
            button('장면 삭제', () => removeScene(Number(a), Number(s)))),
          field('장면 제목', bind(scene, 'title', { renames: true })),
          prose('장면 글', scene, 'text', 7, `scene:${a}:${s}`),
          ...placeFields(scene),
          ...scene.choices.map((c, i) => choiceFields(c, { scene, at: `${a}:${s}:${i}`, onRemove: () => { scene.choices.splice(i, 1); touch(); renderForm(); } })),
          scene.choices.length < PATH_OPTIONS.length ? button('+ 선택지 추가', () => { scene.choices.push(newChoice(scene)); touch(); renderForm(); }) : ''
        ];
      },
      finale: () => [
        el('h3', {}, '마지막 막'),
        el('div', { className: 'sc-tools' }, button('마지막 막 미리 플레이', () => preview(doc.acts.reduce((sum, x) => sum + x.scenes.length, 0)))),
        field('막 제목', bind(doc.finale, 'title', { renames: true })),
        field('막의 목표', bind(doc.finale, 'goal')),
        prose('장면 글', doc.finale, 'text', 7, 'finale'),
        ...placeFields(doc.finale),
        ...doc.finale.choices.map(c => choiceFields(c, { fixedPath: true }))
      ],
      endings: () => [
        el('h3', {}, '결말'),
        ...Object.entries(doc.endings).map(([key, ending]) => el('fieldset', { className: 'sc-choice' },
          el('legend', {}, ENDING_WHEN[key]),
          field('결말 제목', bind(ending, 'title')),
          prose('결말 글', ending, 'text', 7, `ending:${key}`),
          key !== 'wayHome' ? null : el('div', { className: 'sc-row' },
            ...[['bond', '필요한 딸과의 유대'], ['stability', '필요한 세계 안정']].map(([name, label]) => field(label, el('input', {
              type: 'number', min: 0, max: 100, value: doc.trueEnding[name],
              oninput: e => { doc.trueEnding[name] = e.target.valueAsNumber; touch(); }
            })))))),
        field('체력이 다해 쓰러졌을 때의 결말 제목', bind(doc, 'deathTitle'))
      ],
      extras: () => [
        el('h3', {}, '추가 결말'),
        el('p', { className: 'field-help' }, '조건을 정해 큰 결말을 더 만듭니다. 마지막 선택 뒤에 위에서부터 조건을 확인해 처음 맞는 결말이 나옵니다. 맞는 것이 없으면 기본 결말이 나옵니다. 비워 둔 조건은 따지지 않습니다.'),
        ...doc.extraEndings.map(extraFields),
        doc.extraEndings.length < SCENARIO_LIMITS.extraEndings ? button('+ 새 결말', addExtraEnding) : ''
      ],
      cast: () => [
        el('h3', {}, '등장인물 능력치'),
        el('p', { className: 'field-help' }, '선택지에 ‘겨루는 상대’가 있으면 주인공과 상대의 능력치 차이로 성공 확률이 정해집니다. 서로 같으면 50%이고, 2 차이마다 5%씩 달라집니다. 주인공은 9~17로 시작합니다.'),
        ...world.npcs.filter(n => doc.npcStats[n.id]).map(npc => el('fieldset', { className: 'sc-choice sc-stats' },
          el('legend', {}, npc.name),
          el('div', { className: 'sc-row' }, ...STAT_OPTIONS.map(([key, label]) => field(label, el('input', {
            type: 'number', min: 1, max: 30, value: doc.npcStats[npc.id][key],
            oninput: e => { doc.npcStats[npc.id][key] = e.target.valueAsNumber; touch(); }
          })))))),
        el('p', { className: 'field-help' }, '싸움(무력, 내구)은 상대의 무력과, 이능은 이능과 겨룹니다. 몰래 움직이거나 설득하면 상대의 감각과, 속마음을 살피면 상대의 영향력과 겨룹니다.')
      ],
      fates: () => [
        el('h3', {}, '인물과 세상의 뒷이야기'),
        el('p', { className: 'field-help' }, '어느 결말 뒤에나 이어지는 글입니다. 아버지와 딸이 어떻게 되었는지는 쓰지 않아야 앞의 결말과 어긋나지 않습니다. 어떤 선택이 누구의 앞날을 바꾸는지는 각 장면의 선택지에서 정합니다. 같은 인물을 여러 번 바꾸면 마지막 선택이 남습니다.'),
        ...cast.map(npc => el('fieldset', { className: 'sc-choice' },
          el('legend', {}, npc.name),
          ...Object.entries(FATE_LABELS).map(([to, label]) => prose(
            to === 'middle' ? label : `${label} · 이 앞날로 가는 선택지 ${countFateChoices(npc.id, to)}개`,
            doc.fates[npc.id], to, 3, `fate:${npc.id}:${to}`)))),
        el('fieldset', { className: 'sc-choice' },
          el('legend', {}, '세상'),
          ...Object.entries(CITY_WHEN).map(([to, when]) => prose(when, doc.city, to, 3, `city:${to}`)))
      ],
      links: () => [
        el('h3', {}, '이어지는 뒷이야기'),
        el('p', { className: 'field-help' }, '두 인물의 앞날이 모두 고른 대로 되었을 때만 두 사람의 글 뒤에 이어서 나옵니다. 결말 번호는 바뀌지 않습니다.'),
        ...doc.links.map((link, i) => el('fieldset', { className: 'sc-choice' },
          el('legend', {}, `이어지는 뒷이야기 ${i + 1}`),
          el('div', { className: 'sc-row' }, ...link.who.map((who, n) => field(n ? '그리고' : '앞날', whoSelect(who)))),
          prose('글', link, 'text', 3, `link:${i}`),
          button('이 글 삭제', () => { doc.links.splice(i, 1); touch(); render(); }))),
        doc.links.length < SCENARIO_LIMITS.links ? button('+ 새 글', () => {
          doc.links.push({ who: cast.slice(0, 2).map(npc => ({ npc: npc.id, to: 'good' })), text: '' });
          touch();
          render();
        }) : ''
      ],
      engine: () => {
        const { scenario, errors } = check();
        return [
          el('h3', {}, '결말 엔진'),
          el('p', { className: 'field-help' }, '지금 편집 중인 시나리오로 어떤 결말이 나오는지 계산합니다. AI를 쓰지 않아 비용이 들지 않습니다.'),
          ...(errors.length
            ? [el('p', {}, '위에 있는 ‘올리기 전에 고칠 곳’을 먼저 고치면 계산할 수 있습니다.')]
            : [...linkFields(scenario), ...reportFields(scenario)])
        ];
      }
    }[kind]());
  }

  // ----- ending engine -----
  function linkFields(scenario) {
    const suggestions = suggestFates(scenario, world);
    if (!suggestions.length) return [el('h4', {}, '자동 연결'), el('p', { className: 'field-help' }, '새로 연결할 선택지가 없습니다.')];
    const chosen = new Set(suggestions);
    return [
      el('h4', {}, `자동 연결 제안 ${suggestions.length}개`),
      el('p', { className: 'field-help' }, '등장인물과 고른 길을 보고 제안합니다. 글의 뜻까지 읽지는 못하니 맞는 것만 남겨 주세요. 이미 정한 연결은 바꾸지 않습니다.'),
      ...suggestions.map(x => el('label', { className: 'sc-check' },
        el('input', { type: 'checkbox', checked: true, onchange: e => (e.target.checked ? chosen.add(x) : chosen.delete(x)) }),
        `${describe(`scene:${x.a}:${x.s}`)} “${doc.acts[x.a].scenes[x.s].choices[x.c].text}” → ${cast.find(n => n.id === x.npc).name} · ${FATE_LABELS[x.to]} (${x.reason})`)),
      button('선택한 연결 적용', () => {
        for (const x of chosen) doc.acts[x.a].scenes[x.s].choices[x.c].fate = { npc: x.npc, to: x.to };
        if (!chosen.size) return toast('적용할 제안을 골라 주세요.');
        touch();
        toast(`${chosen.size}개를 연결했습니다. 결말을 다시 계산합니다.`);
        renderForm();
      })
    ];
  }

  /** Runs a task beside the page. Calls onDone(result), or onDone(null) when it failed. Returns a stop function. */
  function runTask(data, onDone, onProgress = () => {}) {
    const worker = new Worker(new URL('./endingWorker.js?v=1.116.0', import.meta.url), { type: 'module' });
    const finish = result => { worker.terminate(); onDone(result); };
    worker.onmessage = ({ data: message }) => ('result' in message ? finish({ value: message.result }) : onProgress(message));
    worker.onerror = () => finish(null);
    worker.postMessage(data);
    return () => worker.terminate();
  }

  let report = { of: '', scenario: null, stops: [], reach: null, plays: null, note: '' };

  /** Two tasks run side by side. A newer scenario stops the older run. */
  function startReport(scenario, of) {
    report.stops.forEach(stop => stop());
    const run = { of, scenario, stops: [], reach: null, plays: null, note: '결말을 계산하고 있습니다…' };
    report = run;
    const update = () => { if (report === run && selected === 'engine') renderReport(); };
    for (const task of ['reach', 'plays']) {
      run.stops.push(runTask({ task, scenario }, result => {
        if (result) run[task] = result.value;
        else {
          run.stops.forEach(stop => stop());
          run.of = ''; // Opening the panel again retries
          run.note = '계산하지 못했습니다. 새로고침한 뒤 다시 열어 주세요.';
        }
        update();
      }, ({ done, total }) => { run.note = `가상 플레이 ${done} / ${total}판`; update(); }));
    }
  }

  /** Shows under an ending how to get there. */
  function showRoute(key, box) {
    if (box.childNodes.length) return box.replaceChildren();
    const { scenario } = report;
    box.replaceChildren(el('p', {}, '가는 길을 찾고 있습니다…'));
    runTask({ task: 'route', scenario, key }, result => {
      if (!result) return box.replaceChildren(el('p', {}, '찾지 못했습니다. 다시 눌러 주세요.'));
      const route = result.value;
      if (!route) return box.replaceChildren(el('p', {}, '모든 장면에서 성공하는 길로는 갈 수 없습니다. 몇몇 장면에서 실패해야 나오거나, 볼 수 없는 결말입니다.'));
      const { last } = route;
      box.replaceChildren(
        el('ol', {}, ...route.steps.map(({ a, s: n, c }) => {
          const scene = scenario.acts[a].scenes[n];
          const choice = scene.choices[c];
          return el('li', {}, `${scene.title} · ${STORY_PATHS[choice.path].label} (난이도 ${choice.dc}): ${choice.text}`);
        }),
        route.looks ? el('li', {}, `‘주변을 살펴’를 ${route.looks}번 골라 세계 안정을 낮춘다.`) : null,
        el('li', {}, `마지막 막 · ${STORY_PATHS[last.path].label}: ${scenario.finale.choices.find(c => c.path === last.path).text} → 판정 ${last.success ? '성공' : '실패'}`)),
        el('p', { className: 'field-help' }, '여러 길 가운데 하나입니다. 장면의 선택은 모두 성공해야 합니다.'));
    });
  }

  let stopTuning = () => {};

  /** Lets the writer ask for a share and shows what to change for it. */
  function tuneFields(tested, plays) {
    stopTuning();
    const { scenario } = report;
    const endings = allEndings(tested);
    const rarest = Object.keys(endings).sort((x, y) => plays.endings[x] - plays.endings[y])[0];
    const pick = el('select', {}, ...Object.entries(endings).map(([key, e]) => el('option', { value: key, selected: key === rarest }, e.title)));
    const goal = el('input', { type: 'number', min: 1, max: 60, value: 4 });
    const box = el('div', { className: 'sc-tune', 'aria-live': 'polite' });
    const asPercent = share => (share < 0.01 ? '1% 미만' : `약 ${Math.round(share * 100)}%`);
    const where = change => {
      if (change.gauge) {
        const label = /bond/i.test(change.gauge) ? '딸과의 유대' : '세계 안정';
        const limit = change.gauge.startsWith('max') ? '최대' : '최소';
        return `${'e' in change ? `추가 결말 ${change.e + 1}` : `‘${scenario.endings.wayHome.title}’`}의 ${label} ${limit}`;
      }
      return 'a' in change
        ? `${describe(`scene:${change.a}:${change.s}`)} ${STORY_PATHS[scenario.acts[change.a].scenes[change.s].choices[change.c].path].label} 난이도`
        : `마지막 막 ${STORY_PATHS[scenario.finale.choices[change.c].path].label} 난이도`;
    };
    const start = button('방법 찾기', () => {
      const target = goal.valueAsNumber;
      if (!(target >= 1 && target <= 60)) return toast('확률은 1~60 사이 숫자로 적어 주세요.');
      stopTuning();
      start.disabled = true;
      const note = el('p', {}, '방법을 찾고 있습니다…');
      box.replaceChildren(note);
      const stop = runTask({ task: 'tune', scenario, key: pick.value, target: target / 100 }, result => {
        start.disabled = false;
        if (!result) return box.replaceChildren(el('p', {}, '찾지 못했습니다. 다시 눌러 주세요.'));
        const { before, after, reached, changes, scenario: tuned } = result.value;
        if (!changes.length) {
          return box.replaceChildren(el('p', {}, reached
            ? `이미 목표에 가깝습니다. (${asPercent(before)})`
            : `지금은 ${asPercent(before)}이고, 난이도로는 더 가까워지지 않습니다. 장면이나 결말의 조건을 바꿔 보세요.`));
        }
        box.replaceChildren(
          el('p', {}, el('b', {}, `${asPercent(before)} → ${asPercent(after)}`),
            reached ? ` 다음 ${changes.length}곳을 바꾸면 됩니다.` : ' 난이도로는 여기까지가 가장 가깝습니다. 더 바꾸려면 장면을 고쳐야 합니다.'),
          el('ul', {}, ...changes.map(change => el('li', {}, `${where(change)} ${change.from} → ${change.to}`))),
          el('p', { className: 'field-help' }, '다른 결말의 확률도 함께 달라집니다. 적용하면 전체를 다시 계산합니다.'),
          button('이대로 적용', () => {
            doc = load(tuned);
            touch();
            toast('바꾼 값을 적용했습니다. 올리기 전까지는 사이트에 반영되지 않습니다.');
            render();
          }));
      }, ({ done, total }) => { note.textContent = `방법을 찾고 있습니다… ${Math.round((done / total) * 100)}%`; });
      stopTuning = () => { stop(); start.disabled = false; };
    });
    return [
      el('strong', {}, '확률 맞춤'),
      el('div', { className: 'sc-row' }, field('결말', pick), field('원하는 확률 (%)', goal)),
      start,
      box
    ];
  }

  const reportBox = el('div', { className: 'sc-report', 'aria-live': 'polite' });

  function reportFields(scenario) {
    const of = JSON.stringify(scenario);
    if (report.of !== of) startReport(scenario, of);
    renderReport();
    return [el('h4', {}, '결말 점검'), reportBox];
  }

  function renderReport() {
    const { reach, plays, scenario, note } = report;
    if (!reach || !plays) return reportBox.replaceChildren(el('p', {}, note));
    const tested = applyScenario(world, scenario);
    const advice = adviseScenario(tested, reach, plays);
    const percent = n => (!n ? '거의 없음' : n < plays.runs * 0.01 ? '1% 미만' : `${Math.round((n / plays.runs) * 100)}%`);
    const bar = (label, n, head = el('span', {}, label)) => el('div', { className: 'sc-bar' },
      head, el('meter', { min: 0, max: plays.runs, value: n, 'aria-label': label }), el('b', {}, percent(n)));
    reportBox.replaceChildren(
      el('p', {}, el('b', {}, `가능한 결말 조합 ${reach.exact ? '' : '최소 '}${reach.combinations.toLocaleString('ko-KR')}가지`),
        ` (가장 많을 때 ${possibleCombinations(tested).toLocaleString('ko-KR')}가지)`),
      el('strong', {}, advice.length ? `살펴볼 곳 ${advice.length}개` : '모든 결말과 뒷이야기를 볼 수 있습니다.'),
      ...advice.map(x => button(`${describe(x.at)}: ${x.message}`, () => select(x.at), 'sc-problem')),
      el('strong', {}, '큰 결말이 나올 확률'),
      el('p', { className: 'field-help' }, '결말 이름을 누르면 그 결말까지 가는 길이 나옵니다.'),
      ...Object.entries(allEndings(tested)).sort(([x], [y]) => plays.endings[y] - plays.endings[x]).flatMap(([key, e]) => {
        const box = el('div', { className: 'sc-route', 'aria-live': 'polite' });
        return [bar(e.title, plays.endings[key], button(e.title, () => showRoute(key, box), 'sc-problem')), box];
      }),
      bar(scenario.deathTitle, plays.died),
      ...tuneFields(tested, plays),
      el('strong', {}, '인물과 세상의 앞날'),
      el('table', {},
        el('tr', {}, el('th', {}, ''), ...Object.values(FATE_LABELS).map(label => el('th', {}, label))),
        ...cast.map(npc => el('tr', {}, el('th', {}, npc.name), ...Object.keys(FATE_LABELS).map(to => el('td', {}, percent(plays.fates[`${npc.id}:${to}`]))))),
        el('tr', {}, el('th', {}, '세상 (안정 50 이상 / 25~49 / 25 미만)'), ...Object.keys(CITY_WHEN).map(to => el('td', {}, percent(plays.cities[to]))))),
      el('p', {}, `이어지는 뒷이야기가 하나라도 나올 확률 ${percent(plays.linked)}`),
      el('p', { className: 'field-help' }, `가상 플레이 ${plays.runs}판의 결과이고, 한 판은 평균 ${Math.round(plays.averageTurns)}턴입니다. 한 가지 길을 좋아하는 사람과 아무렇게나 고르는 사람을 섞었습니다. 쉬거나 물건을 쓰지 않는다고 보아 실제 플레이와는 조금 다를 수 있습니다.`)
    );
  }

  // ----- structure -----
  function newChoice(scene) {
    const used = scene.choices.map(c => c.path);
    const path = PATH_OPTIONS.map(([id]) => id).find(id => !used.includes(id));
    return { path, stat: STORY_PATHS[path].stat, dc: 13, text: '', win: '', lose: '', isFight: false, fate: null, skill: null, foe: null, mark: null, duel: null };
  }
  function newScene(like) {
    const scene = { loc: like?.loc || world.locations[0].id, npcs: [], title: '', text: '', choices: [] };
    for (let i = 0; i < 3; i++) scene.choices.push(newChoice(scene));
    return scene;
  }
  function addAct() {
    doc.acts.push({ title: '', goal: '', scenes: [newScene()] });
    touch();
    select(`act:${doc.acts.length - 1}`);
  }
  function removeAct(a) {
    if (!confirm(`${a + 1}막과 그 안의 장면 ${doc.acts[a].scenes.length}개를 삭제할까요?`)) return;
    doc.acts.splice(a, 1);
    touch();
    select('intro');
  }
  function addScene(a) {
    const { scenes } = doc.acts[a];
    scenes.push(newScene(scenes.at(-1)));
    touch();
    select(`scene:${a}:${scenes.length - 1}`);
  }
  function removeScene(a, s) {
    if (!confirm(`‘${doc.acts[a].scenes[s].title || '제목 없음'}’ 장면을 삭제할까요?`)) return;
    doc.acts[a].scenes.splice(s, 1);
    touch();
    select(`act:${a}`);
  }
  function moveScene(a, s, step) {
    const from = doc.acts[a].scenes;
    let [toAct, toIndex] = [a, s + step];
    if (toIndex < 0) { toAct -= 1; toIndex = doc.acts[toAct]?.scenes.length; }
    else if (toIndex >= from.length) { toAct += 1; toIndex = 0; }
    if (!doc.acts[toAct]) return;
    const [scene] = from.splice(s, 1);
    doc.acts[toAct].scenes.splice(toIndex, 0, scene);
    touch();
    select(`scene:${toAct}:${toIndex}`);
  }

  function replaceDoc(scenario, message) {
    if (dirty && !confirm('지금 수정 중인 내용이 사라집니다. 계속할까요?')) return;
    doc = load(scenario);
    selected = 'intro';
    touch();
    render();
    toast(message);
  }

  function discard() {
    if (!dirty || !confirm('올리지 않은 수정 내용을 모두 버릴까요?')) return;
    localStorage.removeItem(DRAFT_KEY);
    doc = load(liveScenario());
    baseVersion = live.version;
    dirty = false;
    selected = 'intro';
    render();
  }

  // ----- preview, publish, history -----
  function preview(sceneIndex, setup) {
    const { scenario, errors } = check();
    if (errors.length) return stopForErrors(errors);
    onPreview(scenario, sceneIndex, setup);
  }

  function stopForErrors(errors) {
    toast(`${describe(errors[0].at)}: ${errors[0].message}`);
    select(errors[0].at);
  }

  // The Firestore rules decide who may publish. Listing versions is allowed to the same accounts, so it doubles as the check.
  async function readVersions() {
    const versions = await cloud.listVersions();
    showAccount(true);
    return versions;
  }

  function showAccount(allowed) {
    const user = cloud.getUser();
    if (!user) {
      account.replaceChildren(el('p', { className: 'field-help' }, '올리려면 관리자로 등록한 Google 계정으로 로그인하세요.'), button('Google 로그인', signIn));
      return;
    }
    const lines = [el('p', { className: 'field-help' }, `Google 계정: ${user.email}`)];
    if (allowed === false) {
      lines.push(
        el('p', { className: 'field-help' }, '이 계정은 아직 관리자로 등록되지 않았습니다. 아래 ID를 Firebase 콘솔의 admins 컬렉션에 문서 ID로 추가하세요.'),
        el('code', { className: 'sc-uid' }, user.uid),
        button('ID 복사', () => navigator.clipboard.writeText(user.uid).then(() => toast('ID를 복사했습니다.'), () => toast('복사하지 못했습니다. ID를 직접 선택해 주세요.'))),
        button('다시 확인', refreshAccount));
    }
    account.replaceChildren(...lines);
  }

  async function refreshAccount() {
    showAccount();
    if (!cloud.getUser()) return;
    await readVersions().catch(explain);
  }

  function explain(err) {
    if (err.code === 'permission-denied') {
      showAccount(false);
      toast('이 Google 계정에는 시나리오를 올릴 권한이 없습니다.');
    } else toast(err.message);
  }

  async function signIn() {
    await cloud.signIn().then(refreshAccount, err => toast(err.message));
  }

  async function publish() {
    const { scenario, errors } = check();
    if (errors.length) return stopForErrors(errors);
    if (!cloud.getUser()) return toast('먼저 Google 계정으로 로그인해 주세요.');
    if (!confirm(live.scenario ? '이 시나리오를 모든 방문자에게 올릴까요?' : TO_FIXED)) return;
    publishBtn.disabled = true;
    try {
      const info = await cloud.publish({ baseVersion, note: note.value.trim(), scenario });
      live = { ...info, scenario };
      baseVersion = live.version;
      // Keep anything typed while the upload was running
      if (JSON.stringify(checkScenario(doc, world).scenario) === JSON.stringify(scenario)) {
        localStorage.removeItem(DRAFT_KEY);
        dirty = false;
      } else touch();
      note.value = '';
      history.replaceChildren();
      renderStatus();
      onPublished(live);
      toast(`버전 ${live.version} 시나리오를 올렸습니다. 지금부터 새로 난입하는 사람에게 보입니다.`);
    } catch (err) {
      if (err.kind === 'conflict') {
        if (confirm(`다른 곳에서 먼저 버전 ${err.version} 시나리오를 올렸습니다. 그 버전은 이전 버전에 남아 있습니다. 지금 수정본으로 바꿔 올릴 준비를 할까요? 다시 ‘올리기’를 누르면 올라갑니다.`)) {
          baseVersion = err.version;
          touch();
        }
      } else explain(err);
    } finally {
      publishBtn.disabled = false;
    }
  }

  /** Puts an earlier version up as it was. What is being written in the editor stays. */
  async function publishVersion(v) {
    const { scenario, errors } = checkScenario(v.scenario, world);
    if (errors.length) return toast(`버전 ${v.version}은 지금 게임과 맞지 않는 곳이 ${errors.length}개 있습니다. 편집기로 불러와 고친 뒤 올려 주세요.`);
    if (!confirm(`버전 ${v.version}${v.note ? ` (${v.note})` : ''}\n${TO_FIXED}`)) return;
    try {
      const info = await cloud.publish({ baseVersion: live.version, note: v.note || '', scenario });
      follow({ ...info, scenario });
      history.replaceChildren();
      onPublished(live);
      toast(`버전 ${live.version} 시나리오를 올렸습니다. 새로 시작하는 사람부터 적용됩니다.`);
    } catch (err) {
      if (err.kind === 'conflict') toast('다른 기기에서 먼저 바꿨습니다. 맨 위의 ‘지금 게임 방식’을 다시 확인해 주세요.');
      else explain(err);
    }
  }

  /** The site has another version now, sent from here or from another device. A draft keeps what it was made from. */
  function follow(next) {
    if (next.version === live.version) return;
    live = next;
    if (!dirty) {
      doc = load(liveScenario());
      baseVersion = live.version;
      selected = 'intro';
    }
    render();
  }

  function current() {
    const { scenario, errors } = check();
    return { scenario, errors: errors.length, isBuiltIn: !dirty && !live.scenario };
  }

  async function takeDown() {
    if (!cloud.getUser()) return toast('먼저 Google 계정으로 로그인해 주세요.');
    if (!confirm(`버전 ${live.version} 시나리오를 내리고 자유 모험으로 돌아갈까요?\n새로 시작하는 모든 사람의 게임이 바뀝니다. 하던 사람은 그대로 이어집니다.\n내린 시나리오는 ‘이전 버전’에 남아 다시 올릴 수 있습니다.`)) return;
    takeDownBtn.disabled = true;
    try {
      const info = await cloud.publish({ baseVersion: live.version, note: '', scenario: null });
      const upToDate = baseVersion === live.version;
      live = { ...info, scenario: null };
      if (upToDate) baseVersion = live.version;
      if (dirty) touch();
      else {
        doc = load(liveScenario());
        selected = 'intro';
      }
      history.replaceChildren();
      render();
      onPublished(live);
      toast('자유 모험으로 돌아갔습니다. 새로 시작하는 사람부터 적용됩니다.');
    } catch (err) {
      if (err.kind === 'conflict') toast('다른 기기에서 먼저 바꿨습니다. 맨 위의 ‘지금 게임 방식’을 다시 확인해 주세요.');
      else explain(err);
    } finally {
      takeDownBtn.disabled = false;
    }
  }

  async function removeVersion(v, row) {
    if (!confirm(`버전 ${v.version}${v.note ? ` (${v.note})` : ''} 시나리오를 완전히 지울까요? 지우면 되돌릴 수 없습니다.`)) return;
    try {
      await cloud.deleteVersion(v.version);
      row.remove();
      toast(`버전 ${v.version} 시나리오를 지웠습니다.`);
    } catch (err) {
      if (err.code !== 'permission-denied') return toast(err.message);
      history.querySelector('.sc-check')?.remove();
      // This account can list versions, so what is missing is the delete rule
      row.after(el('div', { className: 'sc-check' },
        el('p', {}, '아직 지울 수 없습니다. Firebase 콘솔의 Firestore Database → 규칙에서 match /versions/{number} 안의 allow create 줄 바로 아래에 다음 줄을 넣고 ‘게시’를 눌러 주세요. 이미 넣었다면 이 버전이 지금 사이트에 나오고 있는 것입니다.'),
        el('code', { className: 'sc-uid' }, DELETE_RULE),
        button('규칙 복사', () => navigator.clipboard.writeText(DELETE_RULE).then(() => toast('규칙을 복사했습니다.'), () => toast('복사하지 못했습니다. 글을 직접 선택해 주세요.')))));
    }
  }

  function versionRow(v) {
    const row = el('div', { className: 'sc-version' },
      el('span', {}, `버전 ${v.version} · ${formatDate(v.publishedAt)}${v.note ? ` · ${v.note}` : ''}${v.version === live.version ? ' · 지금 사이트에 나오는 버전' : ''}`),
      el('div', { className: 'sc-tools' },
        button('편집기로 불러오기', () => replaceDoc(v.scenario, `버전 ${v.version} 시나리오를 불러왔습니다. ‘올리기’를 누르면 이 버전으로 돌아갑니다.`)),
        v.version === live.version ? null : button('삭제', () => removeVersion(v, row), 'pill-btn sc-danger')));
    return row;
  }

  async function showHistory() {
    try {
      const versions = await readVersions();
      history.replaceChildren(el('strong', {}, '이전 버전'), ...(versions.length
        ? versions.map(versionRow)
        : [el('p', { className: 'field-help' }, '아직 올린 버전이 없습니다.')]));
    } catch (err) {
      explain(err);
    }
  }

  render();
  refreshAccount();
  return { refreshAccount, current, follow, publish, publishVersion, takeDown, versions: () => readVersions().catch(explain) };
}

// The same line stands in firestore.rules. The version visitors are getting cannot be deleted.
export const DELETE_RULE = 'allow delete: if scenarioAdmin() && number != string(get(/databases/$(database)/documents/worlds/$(id)).data.version);';

const ENDING_WHEN = {
  gatekeeper: '천사 선택 · 성공', fallen: '천사 선택 · 실패',
  abyssFather: '악마 선택 · 성공', contract: '악마 선택 · 실패',
  wayHome: '인간 선택 · 성공 (유대와 안정이 충분할 때)', twoOfUs: '인간 선택 · 성공 (유대나 안정이 부족할 때)',
  unfinished: '인간 선택 · 실패', window: '방관 선택 · 성공', darkRoom: '방관 선택 · 실패'
};
