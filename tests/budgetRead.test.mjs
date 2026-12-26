import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDetail, budgetEstimate, chooseParts, createPurse, passagesOf, readFor, wonOf } from '../js/core/budgetRead.js';
import { createWork } from '../js/core/workBook.js';

const line = '강무진은 검을 들고 백운문의 문 앞에 섰다. 서린은 말없이 뒤를 지켰다. 바람이 차가웠다.\n';
const novel = letters => line.repeat(Math.ceil(letters / line.length));
const rules = ['짧은 문장으로 상대의 낌새를 먼저 적는다', '부딪히는 순간에는 소리를 한 단어로 끊어 적는다', '결과는 다친 자리의 무게로 보여 준다'];
const answers = prompts => {
  if (/문장과 연출/.test(prompts.systemPrompt)) return { how: rules, pace: '', senses: '', avoid: [], sample: '경비원은 숨을 골랐다. 바퀴 자국이 젖어 있었다. '.repeat(8) };
  if (/빠르게 읽고/.test(prompts.systemPrompt)) return { summary: '강무진이 문 앞에 섰다.', people: [{ name: '강무진', kind: '주연', title: '검객' }, { name: '서린', kind: '조연' }], factions: [{ name: '백운문', kind: '문파' }], skills: [] };
  if (/설정집/.test(prompts.systemPrompt)) return { items: [...prompts.userPrompt.matchAll(/^\[([^\]]+)\]/gm)].map(m => ({ id: m[1], personality: '말이 없고 먼저 움직인다', summary: '산속 문파' })) };
  return null;
};
const book = text => createWork({ title: '시험작', text, own: false });

test('the price follows the tokens and the model', () => {
  assert.equal(Math.round(wonOf({ usage: { in: 1e6, out: 0 }, modelUsed: 'gemini-3.1-flash-lite' })), 363);
  assert.equal(Math.round(wonOf({ usage: { in: 0, out: 1e6 }, modelUsed: 'gemini-2.5-flash' })), 3625);
  assert.ok(wonOf({ letters: [10000, 1000] }) > 0);
});

test('a purse never promises more than it holds', () => {
  const p = createPurse(100, 20);
  assert.ok(p.take(50)); assert.ok(!p.take(40)); p.pay(50, 10); assert.ok(p.take(40)); assert.equal(p.spent, 30);
});

test('parts are taken evenly and not twice', () => {
  assert.deepEqual(chooseParts(10, 4), [0, 3, 6, 9]);
  assert.deepEqual(chooseParts(3, 40, [1]), [0, 2]);
  assert.deepEqual(chooseParts(9, 1), [0]);
});

test('passages come from all over the novel', () => {
  const text = `${'가'.repeat(3000)}강무진 처음${'나'.repeat(30000)}강무진 가운데${'다'.repeat(30000)}강무진 끝`;
  const got = passagesOf(text, { name: '강무진', aliases: [] }, 3600);
  assert.equal(got.length, 3);
  assert.match(got[0], /처음/); assert.match(got[2], /끝/);
  assert.deepEqual(passagesOf(text, { name: '없는이', aliases: [] }, 3600), []);
});

test('a long novel is read within the amount, and nothing is paid for twice', async () => {
  const text = novel(1660000);
  for (const won of [100, 300, 500]) {
    const work = book(text);
    let paid = 0;
    const ask = async prompts => { const cost = /문장과 연출/.test(prompts.systemPrompt) ? 8 : /빠르게/.test(prompts.systemPrompt) ? 6.5 : 12; paid += cost; return { answer: answers(prompts), won: cost }; };
    const got = await readFor(work, text, won, { ask });
    assert.ok(paid <= won, `${paid} of ${won}`);
    assert.equal(got.styled, { 100: 2, 300: 5, 500: 6 }[won]);
    assert.equal(work.people[0].name, '강무진'); assert.ok(work.people[0].deep);
    assert.equal(work.factions[0].name, '백운문');
    assert.equal(work.paidFor, won);
    assert.equal(work.done.length, 0); // the careful reading is still to be done
    const before = paid;
    await readFor(work, text, won, { ask });
    assert.ok(paid - before <= 15, `again ${paid - before}`);
  }
});

test('it stops when told to, and when the AI refuses, and keeps what it has', async () => {
  const text = novel(200000);
  const work = book(text);
  let calls = 0;
  await readFor(work, text, 500, { ask: async p => { calls++; return { answer: answers(p), won: 5 }; }, stopped: () => calls >= 3 });
  assert.ok(calls < 9); assert.ok(Object.keys(work.craft.scenes).length > 0); assert.equal(work.paidFor, undefined);
  const refused = await readFor(book(text), text, 500, { ask: async () => { throw new Error('잔액 없음'); }, isFinal: r => /잔액/.test(r) });
  assert.equal(refused.reason, '잔액 없음'); assert.equal(refused.won, 0); assert.ok(refused.failed <= 6);
});

test('a detail never writes over what the writer changed', () => {
  const entry = { id: 'p1', facts: {}, text: { title: '내가 쓴 것' }, edited: ['title'] };
  applyDetail({ items: [{ id: '[p1]', title: 'AI', personality: '없음', goal: '돌아가기' }] }, 'people', [entry]);
  assert.equal(entry.text.title, '내가 쓴 것'); assert.equal(entry.text.personality, undefined); assert.equal(entry.text.goal, '돌아가기');
});

test('the estimate stays under the amount', () => {
  for (const won of [100, 300, 500]) assert.ok(budgetEstimate(1660000, won).won <= won);
  assert.equal(budgetEstimate(30000, 500).share, 100);
  assert.ok(budgetEstimate(10000, 500).won < 200);
});
