// How a writer writes, kind of scene by kind of scene: measured by counting, understood by an AI, and handed to the writing AI
// without a single sentence of the original. No DOM, storage or network here.
//
// craft: { numbers, scenes: { battle: { how: [rule], senses, pace, avoid: [rule], sample } } }
import { cleanNovel, copiedRuns, findName } from './workBook.js?v=1.8.0';

export const SCENE_KINDS = [
  { id: 'battle', label: '전투', ask: '한 합을 얼마나 잘게 나누는지(낌새, 움직임, 부딪힘, 결과), 문장이 언제 짧아지고 언제 길어지는지, 소리·통증·무게 가운데 무엇을 앞세우는지, 생각과 대사를 얼마나 끼우는지, 기술의 위력을 무엇으로 보여 주는지, 밀리다가 뒤집는 순간을 어떻게 만드는지',
    trial: '비 오는 지하 주차장. 맨손의 경비원이 문을 뜯고 들어온 짐승과 싸운다.',
    words: /검을|칼을|칼날|주먹|찌르|찔렀|베었|휘둘|막아|막았|피했|튕겨|폭발|화살|방패|돌진|달려들|쓰러|비명|핏|피가|마력|마법|주문|일격|공격|쾅|콰|퍽|챙|부딪|꿰뚫|겨눴/g },
  { id: 'mood', label: '분위기', ask: '빛·날씨·소리·냄새·온도 가운데 무엇부터 쓰는지, 풍경에 인물의 마음을 어떻게 싣는지, 긴장되기 전에 얼마나 조용하게 깔아 두는지, 비유를 얼마나 자주 어떤 것에 빗대는지, 묘사와 행동을 어떻게 섞는지',
    trial: '문 닫은 바닷가 놀이공원. 새벽에 누군가 회전목마의 불을 켠다.',
    words: /빛|어둠|어두운|안개|바람|하늘|달빛|별|그림자|냄새|고요|적막|정적|빗|눈이 내|서늘|차가운|창밖|노을|새벽|먼지|침묵|스산|희미/g },
  { id: 'talk', label: '대화', ask: '대사 한 줄의 길이, 지문을 붙이는 방식과 빈도, 누가 말하는지 알리는 법, 속뜻을 숨기고 떠보는 법, 정보를 대화로 푸는 법, 말이 끊기거나 엇갈리는 방식',
    trial: '심야 약국. 약사와 손님이 서로 숨기는 것이 있는 채로 이야기한다.',
    words: /["“”「」『』]/g },
  { id: 'feeling', label: '감정', ask: '감정을 직접 말하는지 몸짓과 물건으로 돌려 말하는지, 속마음을 어떤 문장으로 적는지, 슬픔·분노·망설임을 드러내는 순서, 감정이 가장 높을 때 문장이 어떻게 바뀌는지',
    trial: '이사하는 날. 빈방에서 오래된 도시락 통 하나를 찾는다.',
    words: /눈물|가슴|미소|그리웠|그리움|슬픔|슬픈|외로|두려|떨리|떨렸|한숨|마음|울음|울었|후회|미안|분노|망설|입술을/g },
  { id: 'hook', label: '화의 끝', ask: '한 화를 어디에서 끊는지, 마지막 두세 문장의 길이와 모양, 무엇을 숨긴 채 끝내는지, 다음 화의 첫머리를 어떻게 잇는지',
    trial: '경매장. 아무도 사지 않던 상자의 값이 갑자기 오르기 시작한다. 이 장면의 끝부분.',
    words: /순간|그때|갑자기|누군가|정체|목소리|문이|멈췄|뒤를 돌아/g },
  { id: 'method', label: '이야기를 푸는 법', ask: '궁금증을 만들고 푸는 차례, 새 정보를 한 번에 얼마나 주는지, 설명을 장면 속에 섞는 법, 긴장을 올리고 푸는 간격, 주인공의 생각을 따라가게 하는 법, 장면을 바꾸는 법',
    trial: '새로 온 우편배달부가 지도에 없는 집을 찾아간다. 이야기의 첫머리.',
    words: /하지만|그러나|이유|방법|계획|생각|때문|결국|그런데|만약|사실/g }
];
const KIND = Object.fromEntries(SCENE_KINDS.map(k => [k.id, k]));
export const kindLabel = id => KIND[id]?.label || (id === 'horror' ? '공포' : id); // horror is the game's own, it is not looked for in novels

// ----- counting -----

const lines = text => text.split(/\n+/).map(l => l.trim()).filter(Boolean);
const isSaid = l => /^["“”「『‘']/.test(l);
const sentencesOf = text => text.split(/(?<=[.!?…]["”’」』]?)\s+|\n+/).map(s => s.trim()).filter(s => /[가-힣A-Za-z0-9]/.test(s));
const share = (n, all) => Math.round((n / Math.max(1, all)) * 100);

/** The last sound of a syllable: 'ㅆ' of 했 tells the past, 'ㄴ' of 간 the present. */
const lastSound = c => ((c?.charCodeAt(0) ?? 0) - 0xac00) % 28;
function endingOf(sentence) {
  const s = sentence.replace(/[^가-힣]+$/g, '');
  if (!s.endsWith('다')) return 'cut';
  const sound = lastSound(s.at(-2));
  return sound === 20 ? 'past' : sound === 4 ? 'now' : 'plain';
}

/** The writer's habits in numbers. */
export function measure(raw) {
  const text = cleanNovel(raw).slice(0, 3000000);
  const all = lines(text);
  const told = all.filter(l => !isSaid(l));
  const sentences = sentencesOf(told.join('\n'));
  const lengths = sentences.map(s => s.length);
  const ends = { past: 0, now: 0, plain: 0, cut: 0 };
  for (const s of sentences) ends[endingOf(s)]++;
  const letters = Math.max(1, text.length);
  const per = pattern => Math.round(((text.match(pattern) || []).length / letters) * 100000) / 100; // for a thousand letters
  return {
    sentence: Math.round(lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length)),
    short: share(lengths.filter(n => n <= 15).length, lengths.length),
    long: share(lengths.filter(n => n >= 50).length, lengths.length),
    paragraph: Math.round((sentences.length / Math.max(1, told.length)) * 10) / 10,
    talk: share(all.filter(isSaid).reduce((n, l) => n + l.length, 0), all.reduce((n, l) => n + l.length, 0)),
    past: share(ends.past, sentences.length), now: share(ends.now, sentences.length), cut: share(ends.cut, sentences.length),
    likeness: per(/처럼|마치|같은 |듯/g), sounds: per(/([가-힣]{1,2})\1/g)
  };
}

export function numbersInWords(n) {
  if (!n) return [];
  return [
    `문장은 평균 ${n.sentence}자. 15자 아래의 짧은 문장이 ${n.short}%, 50자가 넘는 긴 문장이 ${n.long}%`,
    `한 문단에 문장 ${n.paragraph}개`,
    `대사가 글의 ${n.talk}%`,
    `문장 끝은 과거형(했다) ${n.past}%, 현재형(한다) ${n.now}%, 명사나 조각으로 끊는 문장 ${n.cut}%`,
    `비유는 1,000자에 ${n.likeness}번, 소리·모양을 흉내 낸 말은 ${n.sounds}번`
  ];
}

/** The same as a measure to keep while writing. AI writers overdo a style, so the shares are said as so many out of ten. */
function measureToKeep(n, isGame = false) {
  const tenth = v => Math.round(v / 10);
  const cut = tenth(n.cut);
  return [
    `문장 길이를 섞으세요. 문장 10개 가운데 ${tenth(n.short)}개쯤만 15자보다 짧고, 나머지는 더 깁니다. 평균은 ${n.sentence}자입니다`,
    n.paragraph >= 1.4 ? `문장마다 줄을 바꾸지 마세요. 한 문단에 문장 ${Math.max(1, Math.round(n.paragraph - 0.4))}~${Math.round(n.paragraph + 1)}개를 붙여 쓰세요` : '문장마다 줄을 바꾸는 편입니다',
    `명사나 조각으로 끝나는 문장은 10개 가운데 ${cut || '1개보다 적게'}${cut ? '개쯤' : ''}`,
    ...(isGame ? [] : numbersInWords(n).slice(2, 3)), `비유는 1,000자에 ${Math.round(n.likeness)}번쯤`
  ];
}

/** Said last of all: writing AIs like to put every sentence on its own line. */
export function lineBreakRule(persona) {
  const n = persona?.craft?.numbers;
  if (!hasCraft(persona) || !(n?.paragraph >= 1.4)) return '';
  const many = Math.max(2, Math.round(n.paragraph));
  return `\n[줄바꿈] 문장이 끝날 때마다 줄을 바꾸지 마세요. 서술은 문장 ${many}개 안팎을 한 문단에 이어 쓰고 줄을 바꾸세요. 한 문장짜리 문단은 힘을 줄 때만 가끔 쓰세요.`;
}

/**
 * Joins sentences that stand alone on their lines until a paragraph is as long as the writer's. Only line breaks change.
 * Speech and single sounds keep their own line.
 */
export function settleBreaks(draft, n) {
  if (!(n?.paragraph >= 1.4)) return draft;
  const all = lines(String(draft || ''));
  const count = l => sentencesOf(l).length || 1;
  const free = l => !isSaid(l) && l.length > 6 && !/^[*#\-—=]/.test(l);
  const told = all.filter(l => !isSaid(l));
  const now = told.reduce((sum, l) => sum + count(l), 0) / Math.max(1, told.length);
  if (now >= n.paragraph * 0.75) return draft;
  const out = [];
  let turn = 0;
  for (let i = 0; i < all.length; i++) {
    let para = all[i];
    if (free(para)) {
      // One less, one more, as many: paragraphs of one length read like a machine
      const want = Math.max(1, Math.round(n.paragraph * 1.15 + [0, -1, 1][turn++ % 3]));
      while (count(para) < want && i + 1 < all.length && free(all[i + 1])) para += ` ${all[++i]}`;
    }
    out.push(para);
  }
  return out.join('\n\n');
}

const countOf = (text, sign) => text.split(sign).length - 1;
/** Whether somebody is still speaking at the end of a text. */
const isOpenSpeech = text => countOf(text, '“') > countOf(text, '”') || countOf(text, '『') > countOf(text, '』') || countOf(text, '"') % 2 === 1;

/** Cuts paragraphs that run on into ones of the writer's length. Speech gets its own line. Only line breaks change. */
export function splitLong(draft, n) {
  const want = Math.max(1.5, n?.paragraph || 3);
  const most = Math.max(4, Math.ceil(want * 1.6));
  let turn = 0;
  return lines(String(draft || '')).flatMap(para => {
    const parts = para.split(/(?<=[.!?…]["”’」』]?)\s+/);
    if (parts.length <= most) return [para];
    const out = [];
    let now = [];
    let room = 0;
    const close = () => { if (now.length) out.push(now.join(' ')); now = []; };
    for (const part of parts) {
      // A speech that goes on over several sentences stays whole
      const open = isOpenSpeech(now.join(' '));
      if (!open && (now.length >= room || /^[“"『「]/.test(part))) { close(); room = Math.max(1, Math.round(want + [0, 1, -1][turn++ % 3])); }
      now.push(part);
    }
    close();
    return out;
  }).join('\n\n');
}

/** What to change so that a draft reads like the style. Empty when it fits already. */
export function compareStyle(want, draft) {
  if (!want || String(draft || '').trim().length < 300) return [];
  const have = measure(draft);
  const told = [];
  const say = (is, less, more, room) => { if (Math.abs(is[0] - is[1]) > room) told.push(is[0] > is[1] ? more : less); };
  say([have.sentence, want.sentence], `문장이 짧습니다. 평균 ${have.sentence}자인데, 원하는 문체는 ${want.sentence}자입니다.`, `문장이 깁니다. 평균 ${have.sentence}자인데, 원하는 문체는 ${want.sentence}자입니다.`, Math.max(5, want.sentence * 0.2));
  say([have.short, want.short], `짧게 끊는 문장이 적습니다. ${have.short}%인데 ${want.short}%쯤이 어울립니다.`, `짧게 끊는 문장이 많습니다. ${have.short}%인데 ${want.short}%쯤이 어울립니다.`, 14);
  say([have.paragraph, want.paragraph], `줄을 너무 자주 바꿉니다. 한 문단에 문장 ${want.paragraph}개쯤이 어울립니다.`, `문단이 깁니다. 한 문단에 문장 ${want.paragraph}개쯤이 어울립니다.`, Math.max(0.8, want.paragraph * 0.4));
  say([have.talk, want.talk], `대사가 적습니다. ${have.talk}%인데 원하는 문체는 ${want.talk}%입니다.`, `대사가 많습니다. ${have.talk}%인데 원하는 문체는 ${want.talk}%입니다.`, 15);
  say([have.now, want.now], `현재형(한다) 문장이 적습니다. ${want.now}%쯤이 어울립니다.`, `현재형(한다) 문장이 많습니다. ${want.now}%쯤이 어울립니다.`, 25);
  say([have.likeness, want.likeness], '비유가 적은 편입니다.', '비유가 많습니다. 몇 개를 덜어 내 보세요.', Math.max(2.5, want.likeness * 0.7));
  return told;
}

// ----- choosing scenes -----

const HEADING = /^[ \t]*(?:[#<\[(【]{0,2}[ \t]*(?:제[ \t]*)?\d{1,4}[ \t]*(?:화|장|회|편)[^\n]{0,40}|(?:chapter|episode|ep)\.?[ \t]*\d+[^\n]{0,40}|[#<\[(【]?[ \t]*\d{1,4}[ \t]*[\])>】.]?)[ \t]*$/gim;

/** Pieces of about `size` letters, cut at line ends. */
function pieces(text, size) {
  const out = [];
  let from = 0;
  while (from < text.length) {
    let to = Math.min(text.length, from + size);
    if (to < text.length) { const cut = text.lastIndexOf('\n', to); if (cut > from + size * 0.5) to = cut; }
    out.push({ at: from, text: text.slice(from, to).trim() });
    from = to;
  }
  return out.filter(p => p.text.length > Math.min(300, size * 0.3));
}

/** The best scenes of one kind, taken from all over the book. */
export function findScenes(raw, kind, { most = 7, size = 1700 } = {}) {
  const text = cleanNovel(raw);
  if (text.length <= most * size) return text.trim() ? [text.trim()] : [];
  if (kind === 'hook') {
    const heads = [...text.matchAll(HEADING)].map(m => ({ from: m.index, to: m.index + m[0].length })).filter((h, i, all) => i && h.from - all[i - 1].to > 1500);
    if (heads.length >= 3) {
      return Array.from({ length: Math.min(most, heads.length) }, (_, i) => heads[Math.floor(((i + 0.5) * heads.length) / Math.min(most, heads.length))])
        .map(h => `${text.slice(Math.max(0, h.from - 900), h.from).trim()}\n\n[다음 화]\n${text.slice(h.to, h.to + 500).trim()}`);
    }
  }
  const all = pieces(text, size).map(p => {
    const hits = p.text.match(KIND[kind].words) || [];
    const said = share(lines(p.text).filter(isSaid).length, lines(p.text).length);
    // Many different words count for more than one word said often
    const score = (hits.length + new Set(hits).size * 2) / p.text.length * (kind === 'mood' || kind === 'battle' ? 1 - said / 150 : 1);
    return { ...p, score };
  });
  const span = text.length / most;
  return Array.from({ length: most }, (_, i) => all.filter(p => p.at >= i * span && p.at < (i + 1) * span).sort((a, b) => b.score - a.score)[0])
    .filter(Boolean).map(p => p.text);
}

// ----- understanding -----

export function buildStylePrompt(kind, scenes, numbers) {
  const { label, ask, trial } = KIND[kind];
  return {
    systemPrompt: `당신은 소설의 문장과 연출을 가르치는 선생입니다. 한 소설에서 고른 ‘${label}’ 부분들을 읽고, 이 작가가 어떻게 쓰는지 다른 사람이 따라 쓸 수 있게 정리하세요.
살펴볼 것: ${ask}.
규칙:
1. "박진감 있다", "생생하다", "몰입감을 높인다"처럼 느낌만 말하지 마세요. 무엇을, 어떤 차례로, 몇 문장으로, 어떤 모양의 문장으로 쓰는지 적으세요. 읽고 바로 따라 할 수 있어야 합니다.
2. 여러 부분에서 되풀이되는 버릇만 적으세요. 한 번 나온 것은 빼세요.
3. how와 avoid에 원문의 이름, 사건, 물건, 고유한 설정, 문장을 옮기지 마세요. 예시를 붙이지 말고 규칙만 적으세요.
4. sample은 이 작가의 방식을 모두 써서 새로 쓴 본보기 글입니다. 상황: "${trial}" 원문의 이름, 사건, 물건, 문장, 비유를 하나도 쓰지 마세요. 500~800자. 문단은 \\n으로 나누세요. 원문의 문장 길이와 줄바꿈을 지키고, 문장 끝도 원문과 같게 쓰세요(원문이 "했다"로 끝나면 "했습니다"를 쓰지 마세요).
반드시 아래 JSON 형식으로만 응답하세요:
{"how": ["따라 할 수 있는 규칙 6~9개"], "pace": "문장 길이와 줄바꿈이 어떻게 변하는지 1~2문장", "senses": "앞세우는 감각과 쓰는 차례 1문장", "avoid": ["이 작가가 하지 않는 것 2~3개"], "sample": "본보기 글"}`,
    userPrompt: `${numbers ? `[이 작가의 글을 세어 본 결과]\n${numbersInWords(numbers).join('\n')}\n\n` : ''}${scenes.map((s, i) => `[${label} ${i + 1}]\n${s}`).join('\n\n')}`
  };
}

const say = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
// An example in brackets is mostly an event of the novel: only the rule stays
const bare = s => s.replace(/\s*[(（]\s*(?:예\s*[:)：]|예를 들|가령)[^()（）]*[)）]/g, '').replace(/\s+([,.])/g, '$1');
const list = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : []).map(say).map(bare).filter(s => s.length > 7);

/** The answer as far as it can be used. What repeats the original is left out. */
export function checkStyle(answer, text, names = []) {
  // The novel is long, so all that was said is laid beside it once
  const all = [answer?.how, answer?.avoid, answer?.pace, answer?.senses, answer?.sample].flat().filter(v => typeof v === 'string').join('\n');
  const runs = copiedRuns(all, text).flatMap(r => r.split('\n')).map(r => r.replace(/\s+/g, ' ').trim()).filter(r => r.length > 9);
  const clean = value => { const flat = value.replace(/\s+/g, ' '); return !runs.some(r => flat.includes(r)) && !names.some(n => findName(value, n) >= 0); };
  const how = list(answer?.how).map(s => s.slice(0, 260)).filter(clean).slice(0, 9);
  if (how.length < 3) return null;
  const sample = (typeof answer.sample === 'string' ? answer.sample : '').trim().slice(0, 1500);
  return {
    how, avoid: list(answer.avoid).map(s => s.slice(0, 200)).filter(clean).slice(0, 3),
    ...Object.fromEntries(['pace', 'senses'].map(key => [key, clean(say(answer[key])) ? bare(say(answer[key])).slice(0, 300) : ''])),
    sample: sample.length > 150 && clean(sample) ? sample : '',
    ...(answer.numbers ? { numbers: answer.numbers } : {})
  };
}

/** Goes over a craft again once the names of the novel are known. */
export function cleanCraft(craft, text, names) {
  const scenes = Object.fromEntries(Object.entries(craft?.scenes || {}).map(([kind, s]) => [kind, checkStyle(s, text, names)]).filter(([, s]) => s));
  return { ...craft, scenes };
}

// ----- writing -----

export const hasCraft = persona => Object.keys(persona?.craft?.scenes || {}).length > 0;

/** Which kinds of scene a plan or a piece of text is about, strongest first. */
export function kindsIn(text) {
  const t = String(text || '');
  const plain = [['battle', /전투|싸움|싸운|격전|대결|액션|결투|습격|추격|공방/], ['mood', /분위기|풍경|묘사|배경|정적|탐색/], ['talk', /대화|대사|협상|설득|말다툼/], ['feeling', /감정|심리|이별|재회|슬픔|눈물|고백/], ['hook', /절단|클리프|엔딩|마지막|끝/], ['method', /도입|발단|첫머리|시작/]];
  const score = Object.fromEntries(SCENE_KINDS.map(k => [k.id, ((t.match(k.words) || []).length / Math.max(300, t.length)) * 100]));
  for (const [kind, words] of plain) if (words.test(t)) score[kind] += 3;
  score.talk /= 3; // quotation marks are everywhere
  return Object.entries(score).filter(([, n]) => n > 0.6).sort((a, b) => b[1] - a[1]).map(([kind]) => kind);
}

/**
 * What the writing AI is told about the style. about: the plan or the text at hand, from which the fitting scenes are chosen.
 * whole: a whole chapter is written, so every kind gets a word.
 * kinds: a game knows what its scene is, the main kind first. Its own rules decide what happens and in which tense.
 */
export function craftPrompt(persona, about = '', { whole = false, samples = 2, kinds = null } = {}) {
  if (!hasCraft(persona)) return '';
  const { numbers, scenes } = persona.craft;
  const given = kinds?.filter(id => scenes[id]);
  if (given && !given.length) return '';
  const there = SCENE_KINDS.map(k => k.id).filter(id => scenes[id]);
  const fits = kindsIn(about).filter(id => scenes[id]);
  const main = given || [...new Set([...fits, ...(whole ? there : [])])].slice(0, whole ? 6 : 2);
  if (!main.length) main.push(...there.slice(0, 2));
  const full = main.slice(0, given ? 1 : whole ? 3 : 2);
  const kept = whole ? numbers : scenes[main[0]].numbers || numbers;
  const models = [...full, ...main].filter((id, i, all) => scenes[id].sample && all.indexOf(id) === i).slice(0, samples);
  return `\n\n[문체. 이 방식대로 쓰세요. ${given ? '[재미] 지침과 어긋나면 [재미]가 먼저입니다' : '다른 연출 지침과 어긋나면 이것을 따르세요'}${given ? '. 단, 일어난 일과 결과, 금지된 것, 현재형으로 쓰는 것, 주인공을 ‘당신’이라고 부르는 것은 그대로 지키세요' : ''}]${kept ? `\n<지킬 비율. 문체를 과장하지 마세요>\n${measureToKeep(kept, Boolean(given)).map(l => `- ${l}`).join('\n')}` : ''}
${main.map(id => { const s = scenes[id]; return `<${kindLabel(id)} 장면>\n${s.how.slice(0, full.includes(id) ? 9 : 3).map(h => `- ${h}`).join('\n')}${full.includes(id) ? `${s.pace ? `\n- 호흡: ${s.pace}` : ''}${s.senses ? `\n- 감각: ${s.senses}` : ''}${s.avoid.length ? `\n- 하지 않는 것: ${s.avoid.join(' / ')}` : ''}` : ''}`; }).join('\n')}${models.length ? `\n[본보기 글. 문장의 길이와 호흡, 연출만 따르고 내용과 문장은 가져오지 마세요]\n${models.map(id => `<${kindLabel(id)}>\n${given ? withoutLikeness(scenes[id].sample) : scenes[id].sample}`).join('\n')}` : ''}`;
}

/** The numbers a text has to keep: those of its own kind of scene, or of the whole novel for a whole chapter. */
export function numbersFor(persona, about = '', whole = false) {
  const { numbers, scenes } = persona?.craft || {};
  const main = !whole && kindsIn(about).find(id => scenes?.[id]);
  return (main && scenes[main].numbers) || numbers || null;
}

/**
 * One style out of several, each novel for its own kind of scene. picks: { main, battle, mood, ... } of ids, crafts: id -> craft.
 * What a novel does not have, or nobody was picked for, comes from the main one. Null when nothing is picked.
 */
export function composeCraft(picks, crafts) {
  const main = crafts.get(picks.main);
  const scenes = {};
  for (const { id } of SCENE_KINDS) {
    const from = crafts.get(picks[id])?.scenes[id] || main?.scenes[id];
    if (from) scenes[id] = from;
  }
  return Object.keys(scenes).length ? { numbers: main?.numbers || null, scenes } : null;
}

/** A sample read before every turn of a game would hand on the same comparison again and again, so those sentences go. */
export function withoutLikeness(sample) {
  const rest = lines(sample).map(l => l.split(/(?<=[.!?…]["”’」』]?)\s+/).filter(s => !/(마치|처럼|같이 |같은 |듯이|듯한)/.test(s)).join(' ')).filter(Boolean).join('\n');
  return rest.length >= 150 ? rest : sample;
}

/** Several styles made into one: the numbers meet in the middle, and every kind of scene takes turns. */
export function mergeCraft(personas) {
  const all = personas.map(p => p?.craft).filter(c => c?.scenes && Object.keys(c.scenes).length);
  if (!all.length) return undefined;
  const counted = all.map(c => c.numbers).filter(Boolean);
  const numbers = counted.length ? Object.fromEntries(Object.keys(counted[0]).map(k => [k, Math.round((counted.reduce((n, c) => n + (c[k] || 0), 0) / counted.length) * 10) / 10])) : null;
  const scenes = {};
  SCENE_KINDS.forEach(({ id }, turn) => {
    const from = all.map(c => c.scenes[id]).filter(Boolean);
    if (!from.length) return;
    const order = from.map((_, i) => from[(i + turn) % from.length]);
    const how = [];
    for (let i = 0; how.length < 9 && i < 9; i++) for (const s of order) if (s.how[i] && how.length < 9) how.push(s.how[i]);
    scenes[id] = { ...order[0], how };
  });
  return { numbers, scenes };
}
