import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK } from '../js/core/askBank.js';
import { BEATS, FIRST, SHAPES, TALE_ENDS, TALE_STEPS, beatOf, isAbout, isNameless, keepTale, pastInWords, pickOf, planTale, readName, readTale, taleIdeas, taleIdeasInWords, taleInWords, withName } from '../js/core/askTales.js';
import { PEOPLE } from '../js/core/earthStory.js';
import { WORLDS } from '../js/worlds.js';
import { newOpenGame } from '../js/core/adventure.js';
import { createCampaignState } from '../js/core/turnPipeline.js';
import { readAct, skipTomb } from '../js/core/openWorld.js';
import { dropEcho, planScene } from '../js/core/writingEngine.js';
import { planFlow } from '../js/core/sceneFlow.js';

const HAEWOL = { id: 'haewol', name: '해월' };
const at = (given = {}) => ({ seed: 4, spot: 'temple', piece: null, event: null, ...given });
/** One turn: what is planned, and what is remembered of it. */
function step(open, turn, given = {}, told = {}) {
  const plan = planTale({ open, turn, ...given });
  return { plan, open: { ...open, ...keepTale({ ...open, spot: given.spot || open.spot }, turn, plan, told) } };
}
const ALL = [...Object.values(FIRST), ...BANK];

test('a story goes from what is asked to what came of the choice, and returns later', () => {
  let open = at(); const beats = [];
  for (let turn = 0; turn < 4; turn += 1) {
    const s = step(open, turn, { people: [HAEWOL], text: turn === 3 ? FIRST.haewol.b : '해월에게 묻는다' });
    beats.push(beatOf(s.plan)); open = s.open;
  }
  assert.deepEqual(beats, BEATS); assert.equal(open.tale, null);
  assert.deepEqual([open.tales[0].pick, open.tales[0].who], ['b', '해월']); assert.ok(FIRST.haewol.rb.startsWith(open.tales[0].text));
  assert.equal(planTale({ open, turn: 4, people: [HAEWOL] }), null, 'a turn of ordinary life in between');
  assert.match(pastInWords(open, [HAEWOL]), /해월 — /); assert.equal(pastInWords(open, [{ id: 'x', name: '남' }]), '');
  const next = planTale({ open, turn: 6, people: [HAEWOL] });
  assert.ok(next.kind === 'start' && next.id === null && next.isNew, 'the same one does not ask again at once');
  const back = step(open, 12, { people: [HAEWOL] });
  assert.equal(beatOf(back.plan), 'back'); assert.match(taleInWords(back.plan), /뒤끝이 돌아온다/); assert.equal(back.open.tales[0].isBack, true);
  assert.notEqual(beatOf(planTale({ open: back.open, turn: 13, people: [] })), 'back');
});

test('the truth is told to the AI only when it is time for it', () => {
  const start = planTale({ open: at(), turn: 0, people: [HAEWOL] });
  assert.doesNotMatch(taleInWords(start), /잠이 들어/); assert.match(taleInWords(start), /망치로/);
  const tale = b => ({ ...FIRST.haewol, id: 'haewol', who: '해월', spot: 'temple', beat: b, last: 1 });
  const told = b => taleInWords(planTale({ open: at({ tale: tale(b) }), turn: 2, people: [HAEWOL], text: FIRST.haewol.a }));
  assert.doesNotMatch(told(1), /잠이 들어/); assert.match(told(1), /스스로 들킨다/); assert.match(told(2), /잠이 들어[\s\S]*①[\s\S]*②/);
  assert.match(told(3), /당신이 고른 일/); assert.ok(told(3).includes(FIRST.haewol.ra)); assert.ok(!told(3).includes(FIRST.haewol.rb));
  const own = taleInWords(planTale({ open: at({ tale: tale(3) }), turn: 2, people: [HAEWOL], text: '종에 올라탄다' }));
  assert.match(own, /제 길을 골랐다/);
});

test('both ways out are offered word for word, and known again when taken', () => {
  const tale = { ...BANK[0], id: null, who: '김 씨', spot: 'temple', beat: 2, last: 1 };
  const plan = planTale({ open: at({ tale }), turn: 2 });
  const ideas = taleIdeas(plan, [{ text: BANK[0].a, path: 'angel' }, { text: '둘' }, { text: '셋' }, { text: '넷' }]);
  assert.deepEqual(ideas.slice(0, 2).map(i => i.text), [BANK[0].a, BANK[0].b]); assert.equal(ideas.length, 3);
  assert.equal(pickOf(tale, `${BANK[0].b} `), 'b'); assert.equal(pickOf(tale, '달아난다'), 'own');
  assert.deepEqual(taleIdeas(null, ['x']), ['x']); assert.equal(taleIdeasInWords(plan), ''); assert.match(taleIdeasInWords(planTale({ open: at(), turn: 0 })), /이 자리에서/);
});

test('nothing greater is pushed aside, and whoever goes away leaves it to end alone', () => {
  assert.equal(planTale({ open: at(), turn: 0, isBusy: true }), null); assert.equal(planTale({ open: at({ piece: 2 }), turn: 0 }), null);
  let { open } = step(at(), 0, { people: [HAEWOL] });
  assert.equal(planTale({ open: { ...open, spot: 'soup' }, turn: 1, people: [], text: '국밥을 먹는다' }), null);
  open = { ...open, ...keepTale({ ...open, spot: 'soup' }, 20, null) };
  assert.equal(open.tale, null); assert.equal(open.tales[0].pick, 'left');
  assert.match(taleInWords(planTale({ open, turn: 40 })), /자리를 비운 동안/);
});

test('a story goes along with the player who takes it elsewhere', () => {
  const tale = { ...BANK.find(b => b.id === 'dowry'), id: null, who: '소담', spot: 'inn', beat: 1, last: 1 };
  assert.ok(isAbout(tale, '발전기를 들고 여관 쪽으로 간다.')); assert.ok(!isAbout(tale, '국밥을 먹으러 간다.'));
  const s = step(at({ tale, spot: 'port' }), 2, { text: '발전기를 들고 여관 쪽으로 간다.' });
  assert.equal(beatOf(s.plan), 'crack'); assert.match(taleInWords(s.plan), /소담도 함께 따라왔다/); assert.equal(s.open.tale.spot, 'port');
});

test('every written story is met once before the AI has to settle one', () => {
  let open = at(); const met = new Set();
  for (let i = 0; i < BANK.length; i += 1) {
    const s = step({ ...open, tale: null, tales: [] }, i, {}, { asker: '마을 주민 박상구' });
    assert.ok(isNameless(s.plan)); assert.equal(s.open.tale.who, '박상구'); met.add(s.plan.plan.id); open = s.open;
  }
  assert.equal(met.size, BANK.length);
  const s = step({ ...open, tale: null, tales: [] }, 99);
  assert.ok(SHAPES.includes(s.plan.shape)); assert.match(taleInWords(s.plan), /"tale"에 이 이야기를 먼저/); assert.equal(s.open.tale, null, 'nothing usable came back');
});

test('whoever asks is called by name on the buttons', () => {
  const t = BANK.find(b => b.id === 'dowry');
  assert.equal(withName(t, '병호').a, '병호에게 돈을 돌려주고 사실을 밝히라고 한다.');
  assert.match(withName(t, '병호').truth, /병호는 그 주인의/); assert.match(withName(t, '정하윤').truth, /정하윤은 그 주인의/);
  for (const b of BANK) assert.doesNotMatch(Object.values(withName(b, '김병호')).join(' '), /이 사람/);
});

test('what the AI settles is used only when it is whole and fit', () => {
  const good = { who: '이장 박상구', ...BANK[3] };
  assert.equal(readTale(good).who, '박상구');
  for (const bad of [null, {}, { ...good, truth: '' }, { ...good, truth: '수정이를 이 사람이 데려갔다' }, { ...good, a: '자루의 구멍을 가만히 가리킨다.' }, { ...good, b: good.a }, { ...good, who: '' }]) assert.equal(readTale(bad), null);
  assert.equal(readName('마리아 로페즈'), '마리아 로페즈'); assert.equal(readName(''), null);
});

test('every written story is whole, and a way out never turns into a journey or a fight', () => {
  const world = newOpenGame(WORLDS[0], () => 0.4);
  const cls = world.origins[0].classes[0];
  const state = skipTomb(createCampaignState(world, '', cls, { ...cls.stats }));
  assert.ok(BANK.length >= 22); assert.equal(new Set(BANK.map(b => b.id)).size, BANK.length);
  for (const id of Object.keys(FIRST)) assert.ok(PEOPLE.some(p => p.id === id), id);
  for (const t of ALL) {
    for (const f of ['want', 'hurry', 'lie', 'sign', 'slip', 'truth', 'a', 'ra', 'b', 'rb']) assert.ok(t[f]?.length >= 6, `${t.want} ${f}`);
    assert.doesNotMatch(Object.values(t).join(' '), /수정이|크레파스|자살|유치원|초등/);
    for (const text of [t.a, t.b]) {
      assert.match(text, /한다\.$|다\.$/); assert.ok(text.length >= 15 && text.length <= 60, text);
      assert.ok(!['fight', 'travel', 'gate', 'rob'].includes(readAct(state, text, null).act.type), `${text} → ${readAct(state, text, null).act.type}`);
    }
  }
  for (const b of [...BEATS, 'back']) assert.ok(TALE_STEPS[b] && TALE_ENDS[b]);
});

test('while a story runs, the other wheels stand still', () => {
  const plan = planScene({ open: at({ threads: [{ id: '1', text: '문 앞의 젖은 우산', spot: 'temple', below: false, born: 0, last: 0, step: 0 }] }), turn: 9, kinds: ['talk'], where: 'person', hasTale: true });
  assert.equal(plan.due, null); assert.equal(plan.canLeave, false); assert.ok(!plan.ways.some(w => w.part === 'turn'));
  const flow = planFlow({ open: at({ flow: { spot: 'temple', below: false, stay: 3, gain: 'want' } }), turn: 9, where: 'person', hasTale: true });
  assert.deepEqual([flow.gain, flow.stay], [null, 0]);
});

test('a last line that was used before is taken off', () => {
  const scene = end => `종이 깨진다.\n\n“그만하십시오.”\n\n해월이 돌아선다.\n\n${end}`;
  const before = '마당이 조용하다. 종에 박힌 망치가 차갑게 식어간다.\n\n\n마당에 놓인 망치가 차갑게 식어간다.';
  assert.equal(dropEcho(scene('마당에 놓인 망치가 차갑게 식어간다.'), before), scene('').trimEnd());
  for (const end of ['해월의 신발 한 짝이 종 밑에 남아 있다.', '“마당에 놓인 망치가 차갑게 식어간다.”']) assert.equal(dropEcho(scene(end), before), scene(end));
  assert.equal(dropEcho('마당에 놓인 망치가 차갑게 식어간다.', before), '마당에 놓인 망치가 차갑게 식어간다.');
});
