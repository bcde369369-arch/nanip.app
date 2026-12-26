// One new style out of two or three novels. Not their average: every kind of scene takes the strongest ways of
// telling and keeps the rhythm of one of them. Pure: no DOM, no network, no storage.
import { SCENE_KINDS, checkStyle, kindLabel, measure, numbersInWords } from './styleEngine.js?v=1.1.0';

export const BLEND_MOST = 3;
const KINDS_A_CALL = 2;

/** The kinds of scenes the novels tell about, in the portions they are asked in. */
export function blendCalls(crafts) {
  const there = SCENE_KINDS.map(k => k.id).filter(id => crafts.some(c => c.scenes[id]));
  return Array.from({ length: Math.ceil(there.length / KINDS_A_CALL) }, (_, i) => there.slice(i * KINDS_A_CALL, (i + 1) * KINDS_A_CALL));
}

const sceneText = (s, numbers) => [...s.how.map(h => `- ${h}`), s.pace && `호흡: ${s.pace}`, s.senses && `감각: ${s.senses}`, s.avoid?.length && `하지 않는 것: ${s.avoid.join(' / ')}`, numbers && `세어 본 결과: ${numbersInWords(numbers).join('. ')}`, s.sample && `본보기: ${s.sample.slice(0, 700)}`].filter(Boolean).join('\n');
const SHAPE = '{"how": ["따라 할 수 있는 규칙 6~8개"], "pace": "문장 길이와 줄바꿈이 어떻게 변하는지 1~2문장", "senses": "앞세우는 감각과 쓰는 차례 1문장", "avoid": ["하지 않는 것 2~3개"], "sample": "본보기 글"}';
const sampleRule = kinds => `sample은 이 문체로 새로 쓴 본보기 글입니다. 500~800자. 문단은 \\n으로 나누세요. 주어진 본보기의 문장, 비유, 이름, 사건을 가져오지 마세요. 상황: ${kinds.map(k => `${kindLabel(k)} — "${SCENE_KINDS.find(x => x.id === k).trial}"`).join(' / ')}`;
const PLAIN = '"생생하다", "몰입감을 높인다"처럼 느낌만 말하지 마세요. 무엇을, 어떤 차례로, 몇 문장으로, 어떤 모양의 문장으로 쓰는지 적으세요. 작품이나 작가를 입에 올리지 마세요.';

/** Asks for the new style of a few kinds of scenes. crafts[0] is the backbone. */
export function buildBlendPrompt(crafts, kinds) {
  return {
    systemPrompt: `당신은 웹소설 문체를 설계하는 편집장입니다. 여러 작품의 쓰는 법을 읽고, 독자가 게임 속 장면에 가장 깊이 빠져드는 새 문체 하나를 만드세요.
규칙:
1. 평균을 내지 마세요. 장면마다 가장 효과가 큰 방법을 고르고, 서로 힘을 더하는 것만 합치세요. 부딪치는 규칙은 하나만 남기세요.
2. 작품 1이 뼈대입니다. 목소리와 태도는 작품 1을 따르고, 다른 작품에서는 작품 1에 없는 장점을 가져오세요.
3. 문장의 길이와 줄바꿈은 한 작품의 것을 그대로 따릅니다. 장면에 가장 맞는 작품의 번호를 rhythm에 적으세요. how, pace, sample이 모두 그 호흡과 맞아야 합니다.
4. 어느 작품에도 그대로 있지 않은, 둘을 엮어야 나오는 방법을 장면마다 하나 이상 넣으세요.
5. ${PLAIN}
6. ${sampleRule(kinds)}
반드시 아래 JSON 형식으로만 응답하세요:
{"scenes": {${kinds.map(k => `"${k}": {"rhythm": 1, "why": "무엇을 가져와 어떻게 엮었는지 1문장", ${SHAPE.slice(1)}`).join(', ')}}}`,
    userPrompt: kinds.map(k => `[${kindLabel(k)} 장면 = "${k}"]\n${crafts.map((c, i) => (c.scenes[k] ? `<작품 ${i + 1}${i ? '' : ', 뼈대'}>\n${sceneText(c.scenes[k], c.scenes[k].numbers || c.numbers)}` : '')).filter(Boolean).join('\n\n')}`).join('\n\n')
  };
}

/** Asks to change a style the way the author says. Scenes that need no change are left out of the answer. */
export function buildAdjustPrompt(craft, kinds, wish) {
  return {
    systemPrompt: `당신은 웹소설 문체를 다듬는 편집장입니다. 지금 문체를 작가의 말대로 고치세요.
규칙:
1. 작가의 말과 상관있는 장면만 고쳐서 답하세요. 고칠 것이 없는 장면은 답에서 빼세요. 모두 상관없으면 {"scenes": {}}로 답하세요.
2. 말한 것만 바꾸고 나머지 규칙은 그대로 두세요. 바꾼 방식이 how와 pace와 sample에 모두 뚜렷하게 드러나야 합니다.
3. ${PLAIN}
4. ${sampleRule(kinds)}
반드시 아래 JSON 형식으로만 응답하세요:
{"scenes": {${kinds.map(k => `"${k}": {"why": "무엇을 바꾸었는지 1문장", ${SHAPE.slice(1)}`).join(', ')}}}`,
    userPrompt: `[작가의 말]\n${String(wish).slice(0, 300)}\n\n${kinds.map(k => `[${kindLabel(k)} 장면 = "${k}"]\n${sceneText(craft.scenes[k])}`).join('\n\n')}`
  };
}

const answered = answers => Object.assign({}, ...answers.map(a => (a?.scenes && typeof a.scenes === 'object' ? a.scenes : {})));
const whyOf = raw => (typeof raw?.why === 'string' ? raw.why.replace(/\s+/g, ' ').trim().slice(0, 200) : '');

/**
 * The answers made into a style: { craft, why, missing }. A kind that came back unusable keeps the way of the
 * backbone, or of whoever has it, and is named in `missing`. craft is null when nothing new came.
 */
export function readBlend(answers, crafts) {
  const all = answered(answers);
  const old = crafts.flatMap(c => Object.values(c.scenes).map(s => s.sample || '')).join('\n');
  const scenes = {};
  const why = {};
  const missing = [];
  for (const id of blendCalls(crafts).flat()) {
    const owners = crafts.filter(c => c.scenes[id]);
    // The rules are meant to be alike, only the sample has to be new
    const made = checkStyle(all[id], '');
    if (!made) { scenes[id] = owners[0].scenes[id]; missing.push(id); continue; }
    const from = [crafts[Number(all[id].rhythm) - 1], ...owners].find(c => c?.scenes[id]);
    scenes[id] = { ...made, sample: checkStyle(made, old)?.sample || '', numbers: from.scenes[id].numbers || from.numbers || null };
    if (whyOf(all[id])) why[id] = whyOf(all[id]);
  }
  return { craft: missing.length < Object.keys(scenes).length ? { numbers: crafts[0].numbers || null, scenes } : null, why, missing };
}

/** The answers to a wish laid over the style: { craft, why, changed }. */
export function readAdjusted(answers, craft) {
  const all = answered(answers);
  const scenes = { ...craft.scenes };
  const why = {};
  const changed = [];
  for (const id of Object.keys(scenes)) {
    const made = all[id] && checkStyle(all[id], '');
    if (!made) continue;
    // A wish such as "shorter" changes the rhythm too, and the new sample shows how
    scenes[id] = { ...made, sample: made.sample || scenes[id].sample, numbers: made.sample.length >= 300 ? measure(made.sample) : scenes[id].numbers };
    changed.push(id);
    if (whyOf(all[id])) why[id] = whyOf(all[id]);
  }
  return { craft: { ...craft, scenes }, why, changed };
}

/** Asks which of several tellings of one scene draws the reader in most. They come without names. */
export function buildJudgePrompt(texts) {
  return {
    systemPrompt: `당신은 웹소설을 많이 읽은 독자입니다. 같은 장면을 다르게 쓴 글 ${texts.length}개를 읽고, 다음 장면이 가장 궁금해지는 글을 하나 고르세요. 길이가 아니라 긴장, 또렷한 장면, 자연스러운 한국어, 뻔하지 않은 표현을 보세요. 글이 놓인 차례에 끌리지 마세요.
반드시 아래 JSON 형식으로만 응답하세요: {"best": 1, "why": "왜 좋은지 1문장. 글의 번호는 적지 마세요", "weak": "고른 글에서 아쉬운 점 1문장"}`,
    userPrompt: texts.map((t, i) => `[글 ${i + 1}]\n${t}`).join('\n\n')
  };
}

/** An order in which every place is as likely, so that the judge cannot favour one. */
export function shuffled(length, rng = Math.random) {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

/** What the judge said, put back into the order the texts were given in: { best, why, weak } or null. */
export function readJudge(answer, order) {
  const best = order[Number(answer?.best) - 1];
  const say = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 200) : '');
  return best === undefined ? null : { best, why: say(answer.why), weak: say(answer.weak) };
}
