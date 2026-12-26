// The work book: everything a novel says about its people, factions and powers, and the writer's own version of each.
// Pure: no DOM, no network, no storage.
//
// work: { id, title, own, size, mark, partSize, total, done: [part], story: [scene], outline, people, factions, skills }
// scene: { part, title, summary, events: [{ what, why, result }], places, talks, feelings, clues, rules }
// entry: { id, name, aliases, kind, votes, parts, facts: { field: [sentence] }, text: { field: sentence }, tidy, count, first, mine: { name, text } }

export const GROUPS = {
  people: {
    label: '인물', kinds: ['주연', '조연', '적', '단역'],
    fields: [
      ['title', '신분·별호', '신분, 별호, 직업'], ['faction', '소속', '소속 세력 이름'], ['look', '외모', '외모, 체격, 옷차림'],
      ['personality', '성격', '겉모습과 속마음, 버릇'], ['speech', '말투', '말투와 말버릇의 특징. 대사를 옮기지 말 것'],
      ['ability', '능력·무공', '쓰는 무공이나 능력과 그 수준'], ['weapon', '무기·도구', '쓰는 무기나 물건'], ['past', '사연', '과거와 상처'],
      ['goal', '목표', '바라는 것과 그 까닭'], ['weakness', '약점·비밀', '약점이나 숨긴 비밀'], ['relations', '관계', '상대 이름과 관계. 예: 이름(스승), 이름(원수)'],
      ['deeds', '한 일', '이야기 속에서 실제로 한 중요한 일'], ['change', '변화', '처음과 달라진 점']
    ]
  },
  factions: {
    label: '세력·문파', kinds: ['문파', '가문', '국가', '종교', '조직', '종족', '기타'],
    fields: [
      ['side', '성향', '정파, 사파, 중립, 악의 세력 등'], ['leader', '우두머리', '우두머리 이름'], ['members', '주요 인물', '속한 인물 이름'],
      ['ranks', '서열·구조', '직위와 조직 구조'], ['base', '거점', '근거지와 영역'], ['history', '역사', '생긴 까닭과 지나온 일'],
      ['arts', '대표 무공·힘', '대표 무공, 기술, 보물'], ['creed', '신조·규율', '믿음, 규율, 상징'], ['power', '세력의 크기', '규모와 전투력'],
      ['goal', '목표', '이루려는 것'], ['allies', '동맹', '동맹 세력'], ['enemies', '적', '적대 세력과 그 까닭']
    ]
  },
  skills: {
    label: '능력', kinds: ['무공', '무기', '마법', '이능력', '영물', '신조·교리', '도구'],
    fields: [
      ['effect', '효과', '무엇을 할 수 있는지'], ['look', '모습', '펼치거나 볼 때의 모습'], ['owner', '주인', '쓰는 인물 이름'],
      ['faction', '이어 온 세력', '전해 온 세력 이름'], ['stage', '단계', '경지나 단계'], ['origin', '유래', '생긴 까닭'],
      ['cost', '대가', '쓸 때 치르는 것'], ['weakness', '약점', '깨지는 조건']
    ]
  }
};
export const GROUP_IDS = Object.keys(GROUPS);

export const PART_SIZE = 6000;
const OLD_PART_SIZE = 9000; // of works filed before the size was written down
const FACT_MOST = 10;

/** What is written down about the events of one part. */
export const SCENE_FIELDS = [
  ['places', '장소와 때', '장면마다 어디에서 언제 벌어지는지, 그곳의 모습'], ['talks', '중요한 대화', '누가 누구에게 무엇을 밝히거나 약속하거나 숨겼는지. 대사를 옮기지 말 것'],
  ['feelings', '마음의 움직임', '인물의 감정과 관계가 어떻게 바뀌었는지와 그 까닭'], ['clues', '복선과 궁금증', '아직 풀리지 않은 일, 뒤를 암시하는 물건이나 말'], ['rules', '드러난 설정', '이 조각에서 밝혀진 세계의 법칙, 역사, 제도, 용어의 뜻']
];
/** The whole story, put together from its parts. */
export const OUTLINE_FIELDS = [
  ['premise', '한눈에 보기', '누가 무엇을 바라고 무엇이 막는 이야기인지 3~4문장'], ['opening', '시작', '이야기가 열리는 상황과 첫 사건 4~8문장'], ['middle', '전개', '사건이 이어지고 커지는 과정을 순서대로 8~15문장'],
  ['peak', '절정', '가장 큰 위기와 대결 4~8문장'], ['ending', '끝', '마지막에 읽은 곳까지의 결과와 남은 상황 3~6문장'], ['conflict', '중심 갈등', '맞서는 사람과 세력, 그 까닭'],
  ['world', '세계의 규칙', '능력 체계, 사회, 역사 가운데 이야기를 움직이는 것'], ['threads', '남은 떡밥', '아직 풀리지 않은 궁금증'], ['theme', '주제와 분위기', '되풀이되는 물음과 정서']
];

const line = value => (typeof value === 'string' || typeof value === 'number' ? String(value) : Array.isArray(value) ? value.filter(v => typeof v === 'string').join(', ') : '').replace(/\s+/g, ' ').trim();
/**
 * A novel with its letters in the usual form. Files saved on Apple devices hold ‘윤’ as ㅇ+ㅠ+ㄴ, and some e-books hide
 * marks between letters. They look the same, but no name is found in them.
 */
export const cleanNovel = text => String(text || '').normalize('NFC').replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '');
const compact = text => cleanNovel(text).replace(/\s+/g, '');
const EMPTY = /^(?:(?:본문|원고|원작|이 조각)에 ?)?(?:없음|불명|미상|불분명|알 수 없음|정보 없음|언급 없음|나오지 않음|해당 없음|무소속|무|-|\?)\.?$/;

export const partsOf = (work, text) => splitNovel(text, work.partSize || OLD_PART_SIZE);

/** Cuts a novel at line ends, so that no sentence is lost between two parts. */
export function splitNovel(text, size = PART_SIZE) {
  const parts = [];
  let rest = String(text || '').trim();
  while (rest.length > size * 1.25) {
    let cut = rest.lastIndexOf('\n', size);
    if (cut < size * 0.6) cut = rest.lastIndexOf(' ', size);
    if (cut < size * 0.6) cut = size;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export function textMark(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}-${h.toString(36)}`;
}

export function createWork({ title, text, own = false }) {
  return {
    id: `work-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: line(title).slice(0, 80) || '이름 없는 소설', own, size: text.length, mark: textMark(text),
    partSize: PART_SIZE, total: splitNovel(text).length, done: [], story: [], outline: null, people: [], factions: [], skills: [], updatedAt: Date.now()
  };
}

// ----- reading -----

const shape = (group, extra) => `{"name": "이름", ${extra}"kind": "${GROUPS[group].kinds.join(' / ')} 중 하나", ${GROUPS[group].fields.map(([key, , guide]) => `"${key}": "${guide}"`).join(', ')}}`;

const STORY_SHAPE = `"story": {"title": "이 조각에 붙일 제목", "summary": "처음부터 끝까지 일어난 일을 순서대로 6~10문장", "events": [{"what": "누가 어디서 무엇을 했는지", "why": "그렇게 한 까닭이나 원인", "result": "그래서 어떻게 되었는지"}], ${SCENE_FIELDS.map(([key, , guide]) => `"${key}": "${guide}"`).join(', ')}}`;
const STORY_RULES = '줄거리는 "위기를 겪는다", "갈등이 깊어진다"처럼 뭉뚱그리지 말고, 이름과 장소와 물건과 숫자를 넣어 실제로 무슨 일이 있었는지 쓰세요. events는 일어난 순서대로 3~8개.';

/** For a part whose people were read before the story was asked for. */
export function buildStoryPrompt(part, { index, total }) {
  return {
    systemPrompt: `당신은 소설을 꼼꼼히 읽고 내용을 정리하는 편집자입니다. 소설의 한 조각을 읽고 무슨 일이 일어났는지 정리하세요.
규칙:
1. 이 조각에 실제로 적힌 것만 쓰세요. 짐작하거나 지어내지 마세요. 적을 것이 없는 칸은 빼세요.
2. 본문 문장을 그대로 옮기지 말고 자기 말로 쓰세요.
3. ${STORY_RULES}
반드시 아래 JSON 형식으로만 응답하세요:
{${STORY_SHAPE}}`,
    userPrompt: `[전체 ${total}조각 중 ${index + 1}번째]\n\n[본문]\n${part}`
  };
}

export function buildReadPrompt(part, { index, total, known = [] }) {
  return {
    systemPrompt: `당신은 소설 설정집을 만드는 편집자입니다. 소설의 한 조각을 읽고 줄거리, 인물, 세력, 능력을 빠짐없이 정리하세요.
규칙:
1. 이 조각에 실제로 적힌 것만 쓰세요. 적혀 있지 않은 칸은 아예 빼세요. 짐작하거나 지어내지 마세요.
2. 본문 문장을 그대로 옮기지 말고, 칸마다 자기 말로 구체적인 2~4문장으로 정리하세요. "강하다", "차갑다"로 끝내지 말고 어떤 장면에서 어떻게 드러났는지까지 쓰세요.
3. 이름은 본문에 적힌 그대로 쓰세요. 이름이 없어도 사건을 움직이거나 중요한 말을 하는 사람은 본문에서 부르는 말("노인", "노승")을 이름으로 넣고, title에 어떤 사람인지 쓰세요. 스쳐 가는 사람과 "병사들" 같은 무리는 넣지 마세요.
4. 같은 사람을 다르게 부르면 하나로 묶고 다른 이름은 aliases에 넣으세요. "소교주", "사형" 같은 직함은 aliases에 넣지 마세요.
5. 세력과 능력도 이름만 적지 말고, 무엇을 할 수 있는지, 누가 어떤 장면에서 썼는지, 무엇을 치렀는지까지 쓰세요. people은 12명, factions는 8개, skills는 12개까지. skills에는 이름이 있는 무공, 무기, 마법, 이능력, 영물, 신조나 교리, 특별한 도구를 넣으세요.
6. ${STORY_RULES}
반드시 아래 JSON 형식으로만 응답하세요:
{
  ${STORY_SHAPE},
  "people": [${shape('people', '"aliases": ["다른 이름"], ')}],
  "factions": [${shape('factions', '')}],
  "skills": [${shape('skills', '')}]
}`,
    userPrompt: `[전체 ${total}조각 중 ${index + 1}번째]${known.length ? `\n[이미 나온 이름. 같은 대상이면 이 표기를 쓰세요] ${known.join(', ')}` : ''}\n\n[본문]\n${part}`
  };
}

// People without a name who may still carry a story
const CALLED = new Set(['노인', '노승', '노파', '소년', '소녀', '스승', '사부', '교주', '문주', '장문인', '황제', '왕', '여왕', '의원', '아버지', '어머니']);
const CALLED_FACTS = 4; // how much has to be told of them

const NOT_NAMES = new Set(['주인공', '화자', '나', '노인', '소년', '소녀', '남자', '여자', '사내', '병사', '병사들', '아버지', '어머니', '스승', '제자', '사부', '사형', '사제', '장로', '교주', '소교주', '문주', '장문인', '황제', '황자', '황녀', '공작', '기사단장', '단장', '대장', '왕', '여왕', '왕자', '공주', '의원', '점소이', '무사', '괴물', '검', '칼', '도', '창', '활', '내공', '무공', '마법', '이름', '없음']);

/** Whether a novel is written in Korean. In any other, the AI's Korean spelling of a name cannot be looked up. */
function isKorean(text) {
  const letters = text.match(/\p{L}/gu) || [];
  return !letters.length || letters.filter(c => /[가-힣]/.test(c)).length / letters.length > 0.2;
}

/** The name as it can be kept, or '' when the text knows nothing like it. */
function nameIn(source, group, item, known) {
  const full = cleanNovel(line(item?.name));
  const bare = full.replace(/\s*[(（[［].*$/, '').replace(/^["'“‘<《「『]+|["'”’>》」』]+$/g, '').trim();
  const has = value => value.length > 1 && source.includes(compact(value));
  if (has(full)) return full;
  if (bare.length < 2) return '';
  const words = bare.split(' ');
  const isGivenThere = group === 'people' && /^[가-힣]{3}$/.test(bare) && has(bare.slice(1)); // "윤대성" where the text says only "대성"
  const isTold = has(bare) || known.has(compact(bare)) || isGivenThere || (words.length > 1 && words.every(has))
    || (Array.isArray(item.aliases) ? item.aliases : []).map(line).some(a => !NOT_NAMES.has(a) && has(a));
  return isTold ? bare : '';
}

export const hasEntries = work => GROUP_IDS.some(g => work[g].length > 0);

/** Keeps what can be used from an answer. A name that is not in the text was made up and is dropped. known: names met before. */
export function checkRead(answer, text, known = []) {
  const source = compact(text);
  const sure = isKorean(source);
  const before = new Set(known.map(compact));
  const result = {};
  for (const group of GROUP_IDS) {
    result[group] = (Array.isArray(answer?.[group]) ? answer[group] : []).flatMap(item => {
      const name = (sure ? nameIn(source, group, item, before) : cleanNovel(line(item?.name))).slice(0, 40);
      const isCalled = group === 'people' && CALLED.has(name) && GROUPS.people.fields.filter(([key]) => { const v = line(item[key]); return v && !EMPTY.test(v); }).length >= CALLED_FACTS;
      if (name.length < 2 || (NOT_NAMES.has(name) && !isCalled)) return [];
      const facts = {};
      for (const [key] of GROUPS[group].fields) {
        const value = line(item[key]).slice(0, 700);
        if (value && !EMPTY.test(value)) facts[key] = value;
      }
      const aliases = (Array.isArray(item.aliases) ? item.aliases : []).map(line)
        .filter(a => a.length > 1 && a.length < 20 && a !== name && !NOT_NAMES.has(a) && (!sure || source.includes(compact(a))));
      const kind = GROUPS[group].kinds.find(k => line(item.kind).includes(k)) || '';
      return [{ name, aliases, kind, facts }];
    });
  }
  return result;
}

/** The events of one part as far as they can be used, or null. */
export function checkStory(answer, part) {
  const story = answer?.story;
  const summary = line(story?.summary).slice(0, 2500);
  if (summary.length < 20) return null;
  const events = (Array.isArray(story.events) ? story.events : []).slice(0, 10)
    .map(e => ({ what: line(typeof e === 'string' ? e : e?.what).slice(0, 400), why: line(e?.why).slice(0, 300), result: line(e?.result).slice(0, 300) }))
    .filter(e => e.what && !EMPTY.test(e.what)).map(e => Object.fromEntries(Object.entries(e).filter(([, v]) => v && !EMPTY.test(v))));
  return { part, title: line(story.title).slice(0, 60) || `${part + 1}번째 부분`, summary, events, ...Object.fromEntries(SCENE_FIELDS.map(([key]) => [key, line(story[key]).slice(0, 900)]).filter(([, v]) => v && !EMPTY.test(v))) };
}

/** Joins what the two halves of a part said. */
export function joinStories(halves, part) {
  const [a, b] = halves.filter(Boolean);
  if (!b) return a || null;
  const both = { part, title: a.title, summary: `${a.summary} ${b.summary}`, events: [...a.events, ...b.events] };
  for (const [key] of SCENE_FIELDS) if (a[key] || b[key]) both[key] = [a[key], b[key]].filter(Boolean).join(' ');
  return both;
}

export function addStory(work, scene) {
  if (!scene) return;
  work.story = [...(work.story || []).filter(s => s.part !== scene.part), scene].sort((a, b) => a.part - b.part);
  work.outline = null; // tells less than what is known now
}

/** Parts to read: [{ index, storyOnly }]. storyOnly: its people are known already. */
export const unread = work => Array.from({ length: work.total }, (_, index) => ({ index, storyOnly: work.done.includes(index) }))
  .filter(({ index, storyOnly }) => !storyOnly || !(work.story || []).some(s => s.part === index));

/** Long novels are first told part by part in fewer words. */
const OUTLINE_ROOM = 60000;
export function buildOutlinePrompt(work) {
  const each = Math.max(160, Math.floor(OUTLINE_ROOM / Math.max(1, work.story.length)));
  return {
    systemPrompt: `당신은 소설 전체를 한 편의 줄거리로 정리하는 편집자입니다. 아래는 소설을 순서대로 나눠 읽고 적은 메모입니다.
규칙:
1. 메모에 있는 사실만 쓰세요. 지어내지 마세요. 메모가 없는 칸은 빼세요.
2. "여러 위기를 겪는다"처럼 뭉뚱그리지 말고 누가, 어디서, 왜, 무엇을 해서 어떻게 되었는지 이름을 넣어 쓰세요.
3. 원인과 결과가 이어지게 쓰세요. 이야기가 아직 끝나지 않았으면 절정이나 끝을 지어내지 마세요.
반드시 아래 JSON 형식으로만 응답하세요:
{${OUTLINE_FIELDS.map(([key, , guide]) => `"${key}": "${guide}"`).join(', ')}}`,
    userPrompt: work.story.map(s => `[${s.part + 1}] ${s.title}\n${`${s.summary}${s.clues ? ` 복선: ${s.clues}` : ''}${s.rules ? ` 설정: ${s.rules}` : ''}`.slice(0, each)}`).join('\n\n')
  };
}
export function checkOutline(answer) {
  const outline = Object.fromEntries(OUTLINE_FIELDS.map(([key]) => [key, line(answer?.[key]).slice(0, 4000)]).filter(([, v]) => v && !EMPTY.test(v)));
  return Object.keys(outline).length >= 2 ? outline : null;
}

/** Drops guesses of the quick look that the reading never met. What the writer worked on stays. */
export function dropGuesses(work) {
  for (const group of GROUP_IDS) work[group] = work[group].filter(e => e.mine || e.edited || e.deep || e.parts.some(p => p >= 0));
}

/** Makes a book that was read before ready to be read again in smaller parts. The writer's own words stay. */
export function startOver(work, text) {
  work.partSize = PART_SIZE;
  work.total = partsOf(work, text).length;
  Object.assign(work, { done: [], story: [], outline: null });
  for (const group of GROUP_IDS) {
    work[group] = work[group].filter(e => e.mine || e.edited);
    for (const e of work[group]) Object.assign(e, { facts: {}, parts: [], votes: {}, tidy: false, text: Object.fromEntries(Object.entries(e.text).filter(([key]) => e.edited?.includes(key))) });
  }
  return work;
}

const isGiven = (a, b) => /^[가-힣]{3}$/.test(a) && b.length === 2 && a.endsWith(b);

function findEntry(list, group, { name, aliases = [] }) {
  const key = compact(name);
  const exact = list.find(e => compact(e.name) === key || e.aliases.some(a => compact(a) === key));
  if (exact) return exact;
  // "명검 한로" is "한로"
  if (group !== 'people') return list.find(e => name.endsWith(` ${e.name}`) || e.name.endsWith(` ${name}`));
  const byAlias = list.filter(e => aliases.includes(e.name));
  if (byAlias.length === 1) return byAlias[0];
  // "대성" is "윤대성" only while nobody else has that given name
  const given = list.filter(e => isGiven(e.name, name) || isGiven(name, e.name));
  return given.length === 1 ? given[0] : undefined;
}

/** Adds what one part said. part is its index, or -1 for the quick look over the whole book. */
export function addRead(work, read, part) {
  for (const group of GROUP_IDS) {
    for (const item of read[group]) {
      let entry = findEntry(work[group], group, item);
      if (!entry) {
        entry = { id: `${group[0]}${work[group].reduce((most, e) => Math.max(most, +e.id.slice(1)), 0) + 1}`, name: item.name, aliases: [], kind: '', votes: {}, parts: [], facts: {}, text: {}, tidy: false };
        work[group].push(entry);
      }
      const names = [entry.name, item.name];
      if (group === 'people' ? isGiven(item.name, entry.name) : entry.name.endsWith(` ${item.name}`)) entry.name = item.name;
      entry.aliases = [...new Set([...entry.aliases, ...item.aliases, ...names])].filter(a => a !== entry.name).slice(0, 8);
      if (item.kind) entry.votes[item.kind] = (entry.votes[item.kind] || 0) + 1;
      if (!entry.parts.includes(part)) entry.parts.push(part);
      for (const [key, value] of Object.entries(item.facts)) {
        const said = entry.facts[key] ||= [];
        if (said.some(s => compact(s).includes(compact(value)))) continue;
        entry.facts[key] = [...said.filter(s => !compact(value).includes(compact(s))), value].slice(-FACT_MOST);
        entry.tidy = false;
      }
    }
  }
  if (part >= 0 && !work.done.includes(part)) work.done.push(part);
  work.updatedAt = Date.now();
  return work;
}

export const isRead = work => !unread(work).length;

function countNames(text, names) {
  const short = names.filter(n => !names.some(m => m !== n && n.includes(m)));
  return short.reduce((sum, n) => sum + text.split(n).length - 1, 0);
}

const topVote = votes => Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || '';

/** How often and from where each entry appears, and from that who leads and who only passes by. */
export function rankWork(work, text) {
  for (const group of GROUP_IDS) {
    for (const entry of work[group]) {
      entry.count = countNames(text, [entry.name, ...entry.aliases]);
      const at = [entry.name, ...entry.aliases].map(n => text.indexOf(n)).filter(i => i >= 0);
      entry.first = at.length ? Math.round((Math.min(...at) / text.length) * 100) : 0;
      if (group !== 'people' && !entry.fixed) entry.kind = topVote(entry.votes) || GROUPS[group].kinds.at(-1);
    }
    work[group].sort((a, b) => b.count - a.count);
  }
  const top = work.people[0]?.count || 0;
  for (const p of work.people) {
    if (p.fixed) continue;
    const vote = topVote(p.votes);
    if (vote === '적') p.kind = '적';
    else if (p === work.people[0] || (vote === '주연' && p.count >= top * 0.25)) p.kind = '주연';
    else p.kind = (vote === '단역' || !vote) && p.parts.length < 2 && p.count < top * 0.05 ? '단역' : '조연';
  }
  return work;
}

export const said = (entry, key) => entry.text[key] ?? (entry.facts[key] || []).join(' ');

/** Entries told in several parts, whose facts still have to become one description. */
export function untidy(work) {
  const most = { people: 30, factions: 20, skills: 20 };
  return GROUP_IDS.flatMap(group => {
    const list = work[group].slice(0, most[group]).filter(e => !e.tidy && Object.values(e.facts).some(f => f.length > 1));
    const batches = [];
    for (let i = 0; i < list.length; i += 3) batches.push({ group, entries: list.slice(i, i + 3) });
    return batches;
  });
}

export function buildTidyPrompt({ group, entries }) {
  return {
    systemPrompt: `당신은 소설 설정집 편집자입니다. 소설 여러 부분에서 모은 메모를 ${GROUPS[group].label} 항목마다 하나의 설명으로 정리하세요.
규칙:
1. 메모에 있는 사실만 쓰세요. 새로 지어내지 마세요. 메모가 없는 칸은 빼세요.
2. 메모를 이어 붙이지 말고, 같은 뜻은 한 번만 남겨 처음부터 새로 쓰세요. 구체적인 사실은 빠뜨리지 마세요. 칸마다 메모의 양에 맞춰 2~8문장.
3. 이야기가 흐르며 바뀐 것은 앞뒤 순서가 보이게 쓰세요. 메모는 이야기 순서입니다.
반드시 아래 JSON 형식으로만 응답하세요:
{"items": [{"id": "항목 번호", ${GROUPS[group].fields.map(([key, label]) => `"${key}": "${label}"`).join(', ')}}]}`,
    userPrompt: entries.map(e => `[${e.id}] ${e.name}\n${GROUPS[group].fields.filter(([key]) => e.facts[key]).map(([key, label]) => `- ${key}(${label}): ${e.facts[key].join(' / ')}`).join('\n')}`).join('\n\n')
  };
}

export function applyTidy(answer, { group, entries }) {
  for (const item of Array.isArray(answer?.items) ? answer.items : []) {
    const entry = entries.find(e => e.id === line(item?.id).replace(/[[\]]/g, ''));
    if (!entry) continue;
    for (const [key] of GROUPS[group].fields) {
      const value = line(item[key]).slice(0, 1800);
      if (value && entry.facts[key] && !EMPTY.test(value) && !entry.edited?.includes(key)) entry.text[key] = value;
    }
    entry.tidy = true;
  }
}

/** The quick look's answer in the shape of one part. */
export function fromQuickLook(dna) {
  const list = value => (Array.isArray(value) ? value : []);
  return {
    people: [
      ...(dna?.protagonist?.name ? [{ ...dna.protagonist, kind: '주연', look: dna.protagonist.appearance, speech: dna.protagonist.speechStyle, goal: dna.protagonist.motivation, weakness: dna.protagonist.secret }] : []),
      ...list(dna?.npcs).map(n => ({ ...n, kind: n.rank || '', title: n.role, look: n.appearance, speech: n.speechStyle, weakness: n.secret, faction: n.faction === '무소속' ? '' : n.faction }))
    ],
    factions: list(dna?.factions).map(f => (typeof f === 'string' ? { name: f } : { ...f, side: f.alignment, base: f.territory, creed: f.doctrine, power: f.summary })),
    skills: list(dna?.skills)
  };
}

/** Other entries that this one names, or that name it. */
export function related(work, entry) {
  const all = GROUP_IDS.flatMap(group => work[group].map(e => ({ group, entry: e })));
  const words = e => GROUP_IDS.some(g => work[g].includes(e)) ? Object.keys({ ...e.facts, ...e.text }).map(key => said(e, key)).join('\n') : '';
  const mine = words(entry);
  return all.filter(({ entry: other }) => other !== entry
    && ([other.name, ...other.aliases].some(n => mine.includes(n)) || words(other).includes(entry.name)));
}

// ----- names and sentences of someone else -----

// Words any story of the genre may use, and places and schools that belong to nobody
const COMMON = new Set('제국 왕국 황실 황궁 정파 사파 마도 마교 혈교 천마신교 명교 개방 무림 무림맹 사도련 마탑 협회 길드 상단 용병단 기사단 교단 신전 성소 군단 가문 세가 문파 화산파 무당파 소림사 소림 아미파 곤륜파 종남파 청성파 점창파 공동파 해남파 모용세가 남궁세가 제갈세가 사천당가 당가 팽가 하북팽가 황보세가 천마 검성 검신 검제 검황 마왕 마신 용사 성녀 성자 현자 대마법사 드래곤 엘프 드워프 오크 고블린 트롤 슬라임 언데드 뱀파이어 악마 천사 정령 마물 마수 요괴 도깨비 구미호 이무기 봉황 주작 청룡 백호 현무 기린 해태 신조 내공 외공 경공 심법 검법 도법 권법 장법 창법 보법 신법 검기 검강 검환 이기어검 호신강기 어검술 태극권 태극검 칠성권 나한권 육합권 매화검법 이십사수매화검법 태극혜검 백보신권 금강불괴 만독불침 환골탈태 축지법 경신술 독공 음공 마공 흡성대법 파이어볼 텔레포트 염력 순간이동 투시 예지 시스템 각성자 헌터 게이트 던전 상태창 마나 오러 아티팩트 엑스칼리버 청룡언월도 여의봉 서울 부산 대구 인천 광주 대전 울산 한국 중국 일본 강남 강북 중원 장안 낙양 북경 남경 사천 하북 하남'.split(' '));

/** Names that point to this one work. Two-letter names only count for people. */
export function ownNames(work) {
  const names = new Map();
  for (const group of GROUP_IDS) {
    for (const entry of work[group]) {
      for (const name of [entry.name, ...entry.aliases]) {
        if (COMMON.has(compact(name)) || NOT_NAMES.has(name) || CALLED.has(name) || (compact(name).length < 3 && (group !== 'people' || name !== entry.name))) continue;
        names.set(name, entry.id);
      }
    }
  }
  return [...names.keys()];
}

const escapeRe = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Where a name stands as a name of its own, or -1. A short one also needs a particle or a gap after it. */
export function findName(text, name) {
  const spaced = [...compact(name)].map(escapeRe).join('\\s?');
  const after = compact(name).length < 3 ? '(?=$|[^가-힣]|(?:은|는|이|가|을|를|의|에게|와|과|도|아|야|씨|님|한테|이가|이는|이의)(?:[^가-힣]|$))' : '';
  const hit = new RegExp(`(^|[^가-힣A-Za-z0-9])${spaced}${after}`).exec(text);
  return hit ? hit.index + hit[1].length : -1;
}

function squeeze(text) {
  let letters = '';
  const at = [];
  for (let i = 0; i < text.length; i++) if (/[가-힣A-Za-z0-9]/.test(text[i])) { letters += text[i]; at.push(i); }
  return { letters, at };
}

const GRAM = 10;
export const RUN = 20;

/** Pieces of draft that stand in source with the same letters, however they are spaced. */
export function copiedRuns(draft, source, least = RUN) {
  const d = squeeze(draft);
  const s = squeeze(source).letters;
  const index = new Map();
  for (let i = 0; i + GRAM <= d.letters.length; i += Math.max(1, least - GRAM)) {
    const gram = d.letters.slice(i, i + GRAM);
    if (!index.has(gram)) index.set(gram, []);
    if (index.get(gram).length < 5) index.get(gram).push(i);
  }
  const runs = [];
  for (let j = 0; index.size && j + GRAM <= s.length; j++) {
    for (const i of index.get(s.slice(j, j + GRAM)) || []) {
      if (runs.some(r => i >= r[0] && i + GRAM <= r[1])) continue;
      let a = 0; let b = GRAM;
      while (i - a > 0 && j - a > 0 && d.letters[i - a - 1] === s[j - a - 1]) a++;
      while (i + b < d.letters.length && j + b < s.length && d.letters[i + b] === s[j + b]) b++;
      if (a + b >= least) runs.push([i - a, i + b]);
    }
  }
  return runs.sort((x, y) => x[0] - y[0]).filter((r, i, all) => !i || r[0] >= all[i - 1][1])
    .map(([from, to]) => draft.slice(d.at[from], d.at[to - 1] + 1));
}

/** Every text a reader would see, as one string. */
export function publicText(value) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  return Object.entries(value).filter(([key]) => !/^(?:id|.*Id|cover|theme|publishedAt|tag|stat|author)$/.test(key)).map(([, v]) => publicText(v)).filter(Boolean).join('\n');
}

/**
 * What a text took from other people's works.
 * sources: [{ title, names, text }]. passed: names the writer called ordinary words.
 */
export function findBorrowed(draft, sources, passed = []) {
  const names = [];
  const runs = [];
  for (const { title, names: all, text } of sources) {
    for (const name of all) {
      if (passed.includes(name) || names.some(n => n.name === name)) continue;
      const at = findName(draft, name);
      if (at >= 0) names.push({ name, title, sample: draft.slice(Math.max(0, at - 14), at + name.length + 14).replace(/\s+/g, ' ').trim() });
    }
    for (const run of text ? copiedRuns(draft, text) : []) runs.push({ text: run, title });
  }
  return { names, runs };
}

// ----- making it one's own -----

export function buildRemakePrompt(work, group, entries, { idea = '' } = {}) {
  const renamed = GROUP_IDS.flatMap(g => work[g].filter(e => e.mine?.name && !entries.includes(e)).map(e => `${GROUPS[g].label} ${e.mine.name}: ${Object.values(e.mine.text).join(' ').slice(0, 90)}`)).slice(0, 25);
  // A name that was already remade is shown as the new one, so the new entries stay tied to each other
  const known = GROUP_IDS.flatMap(g => work[g].filter(e => e.mine?.name).flatMap(e => [e.name, ...e.aliases].map(n => [n, e.mine.name]))).sort((a, b) => b[0].length - a[0].length);
  const renew = text => known.reduce((out, [from, to]) => out.split(from).join(to), text);
  return {
    systemPrompt: `당신은 새 소설의 설정을 만드는 작가입니다. 아래는 다른 작가의 소설에서 읽은 참고 메모입니다. 그대로 쓰면 저작권 문제가 생기므로, 항목마다 전혀 다른 새 설정을 만드세요.
규칙:
1. 가져와도 되는 것은 "엄한 스승", "몰락한 문파"처럼 어느 소설에나 있는 흔한 역할 하나뿐입니다.
2. 이름, 외모, 성격, 말투, 사연, 목표, 관계, 능력의 원리와 대가를 모두 새로 만드세요. 말만 바꾸지 말고 내용이 달라야 합니다. 원작을 읽은 사람이 봐도 떠오르지 않아야 합니다. 메모의 사연, 목표, 약점에 나온 소재(예: 떨리는 손, 불탄 마을)도 다시 쓰지 말고 다른 것으로 바꾸세요.
3. 메모에 나온 이름은 하나도 쓰지 마세요. 이미 알려진 다른 작품의 이름과 설정도 쓰지 마세요.
4. [내가 만든 설정]에 있는 이름이 메모에 나오면 그 이름과 관계를 그대로 이어 쓰세요. 그 밖의 인물이나 세력은 이름을 짓지 말고 "옛 동료", "북쪽 문파"처럼 쓰세요.
5. 장르와 시대는 지키세요. 무협의 문파는 다른 무협 문파로, 무공은 다른 무공으로 만드세요. 작가의 생각에 다른 배경이 있으면 그것을 따르세요.
6. 모든 칸을 구체적인 1~2문장으로 채우세요. 이름은 부르기 쉬운 자연스러운 이름으로 지으세요.
반드시 아래 JSON 형식으로만 응답하세요:
{"items": [{"id": "항목 번호", "name": "새 이름", ${GROUPS[group].fields.map(([key, label]) => `"${key}": "${label}"`).join(', ')}}]}`,
    userPrompt: `${idea ? `[작가의 생각. 가장 먼저 따르세요]\n${idea}\n\n` : ''}${renamed.length ? `[내가 만든 설정]\n${renamed.join('\n')}\n\n` : ''}[참고 메모. ${GROUPS[group].label}]\n${entries.map(e => `[${e.id}] ${e.name} (${e.kind})\n${GROUPS[group].fields.map(([key, label]) => [label, said(e, key).slice(0, 220)]).filter(([, v]) => v).map(([label, v]) => `- ${label}: ${renew(v)}`).join('\n')}`).join('\n\n')}`
  };
}

export function readRemake(answer, group, entries) {
  return entries.flatMap(entry => {
    const item = (Array.isArray(answer?.items) ? answer.items : []).find(i => line(i?.id).replace(/[[\]]/g, '') === entry.id);
    const name = line(line(item?.name).replace(/[,:]/g, ' ')).slice(0, 30);
    if (!name) return [];
    const text = Object.fromEntries(GROUPS[group].fields.map(([key]) => [key, line(item[key]).replace(/\[([^\]\d]{2,20})\]/g, '$1').slice(0, 500)]).filter(([, v]) => v && !EMPTY.test(v)));
    return [{ entry, mine: { name, text } }];
  });
}

/** What still ties a new version to the original. Empty when nothing was found. */
export function remakeProblems(mine, entry, work, text = '') {
  const all = `${mine.name}\n${Object.values(mine.text).join('\n')}`;
  const problems = [];
  if (compact(mine.name) === compact(entry.name)) problems.push('이름이 원작과 같습니다.');
  const left = ownNames(work).filter(name => findName(all, name) >= 0);
  if (left.length) problems.push(`원작 이름이 남아 있습니다: ${left.join(', ')}`);
  const same = GROUP_IDS.flatMap(g => work[g]).length && Object.entries(mine.text).filter(([key, value]) => value.length > 12 && copiedRuns(value, said(entry, key), 14).length);
  if (same?.length) problems.push('원작 설명을 그대로 쓴 곳이 있습니다.');
  if (text && copiedRuns(all, text).length) problems.push('원작 문장과 똑같은 곳이 있습니다.');
  return problems;
}

/** What may be used for writing: the entries of one's own novel, or only the remade ones of somebody else's. */
export function usable(work, group) {
  return work[group].flatMap(e => {
    if (work.own) return [{ id: e.id, kind: e.kind, name: e.name, text: Object.fromEntries(GROUPS[group].fields.map(([key]) => [key, said(e, key)]).filter(([, v]) => v)) }];
    return e.mine?.name && !e.mine.problems?.length ? [{ id: e.id, kind: e.kind, name: e.mine.name, text: e.mine.text }] : [];
  });
}

/** The usable entries in the shape the writing tools and the character book take. */
export function forWriting(work) {
  const join = (...parts) => parts.filter(Boolean).join(' ');
  const people = usable(work, 'people').filter(p => p.kind !== '단역').map(({ id, kind, name, text: t }) => ({
    id: `${work.id}-${id}`, kind, name, role: line(t.title || kind).split(/[,:]/)[0].trim().slice(0, 40), faction: t.faction || '무소속', appearance: t.look || '', personality: join(t.personality, t.past),
    speechStyle: t.speech || '', ability: join(t.ability, t.weapon), goal: t.goal || '', secret: t.weakness || ''
  }));
  return {
    npcs: people.slice(0, 20),
    factions: usable(work, 'factions').slice(0, 12).map(({ id, name, text: t }) => ({
      id: `${work.id}-${id}`, name, alignment: line(t.side).slice(0, 24) || '중립', territory: t.base || '', doctrine: t.creed || '', summary: join(t.power, t.goal, t.history, t.arts)
    })),
    glossary: usable(work, 'skills').slice(0, 14).map(({ name, text: t }) => `${name}: ${join(t.effect, t.cost && `대가는 ${t.cost}`).slice(0, 140)}`)
  };
}

// ----- personas -----

/** The writing style of somebody else's novel without anything of its story: no sentences, names or settings. */
export function styleOnly(persona) {
  const { sampleLines, samplePassages, factions, npcs, protagonist, glossary, worldRules, premise, sourceBooks, fusionRecipe, synergySummary, ...style } = persona;
  return { ...style, source: 'safe', sampleLines: [], samplePassages: [], factions: [], npcs: [], protagonist: null, glossary: [], worldRules: '' };
}

/** What may be sent to the AI or leave this device. A persona from before this rule does not say whose text it holds, so its sentences stay behind. */
export function withoutSource(persona) {
  if (!persona || persona.source) return persona;
  return { ...persona, sampleLines: [], samplePassages: [], glossary: [] };
}

/** The same for other people's eyes: without the titles of the books it came from. */
export function publicPersona(persona) {
  if (!persona) return persona;
  const { sourceTitle, sourceBooks, fusionRecipe, synergySummary, coverageLabel, workId, book, memoryId, isFused, ...rest } = withoutSource(persona);
  return rest;
}
