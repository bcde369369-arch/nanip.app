import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAIJson } from '../js/ai.js';

test('dialogue whose quotation marks were not escaped is still read', () => {
  const answer = parseAIJson('```json\n{\n  "narrative": "문이 열린다.\\n\\n"거기 아저씨, 조심하시죠."\\n\\n기철이 "가자", 하고 말한다.\n끝.",\n  "ideas": ["하나", "둘 "셋" 넷"], "ok": true, "n": -1\n}\n```');
  assert.equal(answer.narrative, '문이 열린다.\n\n"거기 아저씨, 조심하시죠."\n\n기철이 "가자", 하고 말한다.\n끝.');
  assert.deepEqual([answer.ideas, answer.ok, answer.n], [['하나', '둘 "셋" 넷'], true, -1]);
});

test('sound JSON is read as it is, and what is cut off is still an error', () => {
  assert.deepEqual(parseAIJson('{"a": "그는 \\"가자\\"라고 했다: 끝", "b": {}}'), { a: '그는 "가자"라고 했다: 끝', b: {} });
  assert.throws(() => parseAIJson('{"a": "그는'));
  assert.throws(() => parseAIJson('없음'));
});

test('two quoted sayings after one another and a comma after the last item are read', () => {
  const answer = parseAIJson('{"sampleQuote": ""가자", "빨리 와"", "goal": "딸", "list": ["a", "b",],}');
  assert.deepEqual(answer, { sampleQuote: '"가자", "빨리 와"', goal: '딸', list: ['a', 'b'] });
});

test('fields whose names lost a quotation mark or got a dash are read', () => {
  assert.deepEqual(parseAIJson('{"list": [{\n "base": "의성",\n history": "오래된 절",\n - "power": "불탔다",\n goal: "지킨다"}], "n": 1}'), { list: [{ base: '의성', history: '오래된 절', power: '불탔다', goal: '지킨다' }], n: 1 });
});
