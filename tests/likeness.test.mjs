import test from 'node:test';
import assert from 'node:assert/strict';
import { addRead, checkRead, createWork, rankWork, readRemake } from '../js/core/workBook.js';
import { ALIKE, SOMEWHAT, applyFresh, buildFreshPrompt, canFreshen, compareText, likenessOf, nameAlike } from '../js/core/likeness.js';
import { vaultItems } from '../js/core/personaVault.js';

const PEOPLE = [
  { name: '백리향', kind: '주연', title: '설운곡 문주', look: '은발에 낡은 부채를 든다.', personality: '웃으며 사람을 시험한다.', past: '묵영회에 스승을 잃고 눈 속을 사흘 걸어 돌아왔다.', goal: '스승의 유품을 되찾는다.', ability: '부채로 바람을 불러 화살을 돌려보낸다.', weakness: '비 오는 날이면 왼쪽 어깨의 내상이 도진다.' },
  { name: '한도겸', kind: '조연', title: '백리향의 제자', look: '헌 도포를 입은 마른 청년이다.', personality: '겁이 많지만 도망치지 않는다.', past: '불탄 마을에서 혼자 살아남았다.', goal: '검을 쥘 때마다 떨리는 손을 이긴다.', ability: '발소리만 듣고 무기를 알아맞힌다.', weakness: '큰 소리가 나면 몸이 굳는다.' }
];
const make = () => {
  const text = '백리향은 웃었다. 한도겸은 백리향의 제자다. 설운곡 묵영회.';
  return rankWork(addRead(createWork({ title: '남의 소설', text }), checkRead({ people: PEOPLE, factions: [], skills: [] }, text), 0), text);
};
const COPY = { name: '윤채', text: { personality: '두려움이 많지만 달아나지는 않는다.', past: '화재로 마을을 잃고 홀로 살아남았다.', goal: '검을 잡으면 손이 떨리는 버릇을 고치려 한다.', ability: '발소리를 듣고 상대의 무기를 알아낸다.', weakness: '커다란 소리에 온몸이 굳어 버린다.' } };
const NEW = { name: '윤채', text: { personality: '호기심이 많고 무엇이든 손수 고쳐 본다.', past: '깊은 산속 암자에서 약초를 말리며 자랐다.', goal: '남쪽 바닷가에 찻집을 연다.', ability: '젖은 흙에 남은 자국을 읽는다.', weakness: '단것을 보면 셈을 잊는다.' } };
const pupil = work => work.people.find(e => e.name === '한도겸');

test('the same thing in other words is found, something new is not', () => {
  const work = make();
  assert.equal(likenessOf(work, 'people', pupil(work)), null);
  pupil(work).mine = structuredClone(COPY);
  const like = likenessOf(work, 'people', pupil(work));
  assert.ok(like.score >= ALIKE && like.level === 'high' && canFreshen(like));
  assert.ok(like.fields.find(f => f.key === 'goal').motifs.includes('떨림'));
  pupil(work).mine = structuredClone(NEW);
  const fresh = likenessOf(work, 'people', pupil(work));
  assert.ok(fresh.score < SOMEWHAT && fresh.level === 'low' && !canFreshen(fresh));
  assert.equal(likenessOf({ ...work, own: true }, 'people', pupil(work)), null);
  // Everybody may be a pupil
  assert.ok(compareText('검술을 배우는 제자다.', '한 문파의 제자이다.').value < 0.2);
});

test('a version that took after somebody else of the novel is found too', () => {
  const work = make();
  work.people.find(e => e.name === '백리향').mine = structuredClone(COPY);
  const like = likenessOf(work, 'people', work.people.find(e => e.name === '백리향'));
  assert.equal(like.other, '한도겸');
  assert.equal(like.from.name, '한도겸');
});

test('names that sound alike count', () => {
  assert.ok(nameAlike('백리현', '백리향') && nameAlike('한도겸', '도겸'));
  assert.ok(!nameAlike('윤채', '한도겸') && !nameAlike('한서율', '한도겸'));
});

test('only alike fields are written anew, and only when they come out more different', () => {
  const work = make();
  const entry = pupil(work);
  entry.mine = structuredClone(COPY);
  entry.mine.text.look = '소매에 방울을 달았다.';
  const items = [{ entry, like: likenessOf(work, 'people', entry) }];
  const { userPrompt } = buildFreshPrompt('people', items);
  assert.ok(!userPrompt.includes(PEOPLE[1].past) && !/한도겸|백리향/.test(userPrompt)); // the original itself is not sent
  assert.match(userPrompt, /goal\(.*피할 소재.*떨림/);
  const changed = applyFresh({ items: [{ id: `[${entry.id}]`, fresh: { goal: NEW.text.goal, past: '불탄 마을에서 혼자 살아남았다.', look: '바꾸면 안 된다.', name: '새 이름' } }] }, 'people', items);
  assert.equal(changed, 1);
  assert.equal(entry.mine.text.goal, NEW.text.goal);
  assert.equal(entry.mine.text.past, COPY.text.past);
  assert.equal(entry.mine.text.look, '소매에 방울을 달았다.');
  assert.equal(entry.mine.name, '윤채');
  assert.equal(applyFresh(null, 'people', items), 0);
});

test('the vault shows the likeness, and brackets of the prompt stay out of a new version', () => {
  const work = make();
  pupil(work).mine = structuredClone(COPY);
  const items = vaultItems([work]);
  assert.ok(items.find(i => i.name === '윤채').like.score >= ALIKE);
  assert.equal(items.find(i => i.name === '백리향').like, null);
  const [made] = readRemake({ items: [{ id: pupil(work).id, name: '윤채', relations: '[사공진]의 제자이다.' }] }, 'people', [pupil(work)]);
  assert.equal(made.mine.text.relations, '사공진의 제자이다.');
});
