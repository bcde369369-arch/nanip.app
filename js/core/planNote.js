// Turns the writer's short note into the plan of a new world. Pure: no DOM, no network.
export const NOTE_LIMIT = 100000;
export const PLAN_KEYS = ['title', 'genre', 'premise', 'regions', 'factions', 'npcs', 'fate', 'rules'];

const GUIDE = {
  title: ['제목', '"작품 제목 (20자 이내)"'],
  genre: ['장르', '"아래 장르 목록에서 고른 값 하나. 예: fantasy|FANTASY"'],
  premise: ['한 줄 소개', '"독자를 끌어당길 소개 1~2문장"'],
  regions: ['탐험 지역', '["지역 이름 3~5개"]'],
  factions: ['주요 세력', '["세력 이름 2~6개"]'],
  npcs: ['주요 등장인물', '[{"name": "이름", "role": "역할 10자 이내", "faction": "소속 세력"}] (3~6명)'],
  fate: ['난입 전 비극', '"이대로 두면 벌어질 비극 1문장. 비극만 바로 쓰기"'],
  rules: ['세계관 규칙', '"능력이나 세계가 움직이는 법칙과 그 대가 1~3문장"']
};
const LISTS = { regions: 5, factions: 6, npcs: 6 };
const TEXT_LIMIT = { title: 40, premise: 300, fate: 300, rules: 600 };

/** wanted: the fields to fill. kept: what the writer already decided. previous: the value being replaced, for a second try. */
export function buildPlanPrompt(note, { wanted, kept = {}, previous = '', genres = [] }) {
  const shape = wanted.map(key => `  "${key}": ${GUIDE[key][1]}`);
  const decided = PLAN_KEYS.filter(key => kept[key] && !wanted.includes(key)).map(key => `- ${GUIDE[key][0]}: ${kept[key]}`);
  return {
    systemPrompt: `당신은 웹소설 작가의 기획을 돕는 편집자입니다. 작가가 쓴 짧은 글을 읽고 요청한 칸만 채우세요.
규칙:
1. 글에 나온 이름, 장소, 사건, 설정은 작가가 쓴 그대로 먼저 넣으세요. 바꾸거나 빼지 마세요.
2. 글에 없는 것만 글의 분위기에 맞게 새로 제안하세요. 글과 어긋나는 내용은 쓰지 마세요.
3. 이미 있는 다른 작품의 고유한 이름이나 설정을 가져오지 마세요.
4. 쉽고 자연스러운 한국어로 쓰세요. 이름에는 쉼표와 쌍점을 넣지 마세요.
반드시 아래 JSON 형식으로만 응답하세요:
{
${shape.join(',\n')}
}${wanted.includes('genre') ? `\n장르 목록:\n${genres.map(g => `- ${g.value} (${g.label})`).join('\n')}` : ''}`,
    userPrompt: `[작가의 글]\n${note.trim().slice(0, NOTE_LIMIT)}${decided.length ? `\n\n[작가가 이미 정한 칸. 여기에 맞추세요]\n${decided.join('\n')}` : ''}${previous ? `\n\n[지금 값. 작가가 마음에 들지 않아 합니다. 똑같이 답하지 말고 반드시 다르게 쓰세요. 글에 나온 이름만 그대로 두세요]\n${previous}` : ''}`
  };
}

const compact = text => String(text).replace(/\s+/g, '');
const oneLine = value => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const nameOf = value => oneLine(typeof value === 'object' ? value?.name : value).replace(/[,:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);

/** Whether the writer wrote this name. A full name also counts when the note only has the given name. */
export function isInNote(name, note) {
  const text = compact(note);
  return text.includes(compact(name))
    || name.split(' ').every(word => text.includes(word))
    || (/^[가-힣]{3}$/.test(name) && text.includes(name.slice(1)));
}

/** Whether at least half of the words of a sentence come from the note. Endings are ignored, so only word beginnings count.
 * A long text holds nearly every pair of letters by chance, so it is compared three letters at a time. */
export function isFromNote(sentence, note) {
  const text = compact(note);
  const size = text.length > 5000 ? 3 : 2;
  const words = sentence.split(/[^가-힣A-Za-z0-9]+/).filter(word => word.length > 1);
  return words.filter(word => text.includes(word.slice(0, size))).length * 2 >= words.length;
}

/**
 * Checks the AI's answer. Unusable fields are left out.
 * invented[key] is true for a text the AI made up, or the list of names that are not in the note.
 */
export function readPlanAnswer(answer, note, { wanted, genres = [] }) {
  const values = {};
  const invented = {};
  for (const key of wanted) {
    const raw = answer?.[key];
    if (LISTS[key]) {
      const seen = new Set();
      const items = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [])
        .map(item => ({ name: nameOf(item), role: nameOf(item?.role), faction: nameOf(item?.faction) }))
        .filter(({ name }) => name && !seen.has(name) && seen.add(name))
        .slice(0, LISTS[key]);
      if (!items.length) continue;
      values[key] = items.map(i => (key === 'npcs' ? [i.name, i.role || '주요 인물', i.faction].filter(Boolean).join(':') : i.name)).join(', ');
      invented[key] = items.map(i => i.name).filter(name => !isInNote(name, note));
    } else if (key === 'genre') {
      const found = genres.find(g => oneLine(raw).includes(g.value) || oneLine(raw) === g.label);
      if (!found) continue;
      values.genre = found.value;
      invented.genre = false;
    } else {
      const text = oneLine(raw).slice(0, TEXT_LIMIT[key]);
      if (!text) continue;
      values[key] = text;
      invented[key] = key === 'title' ? !isInNote(text, note) : !isFromNote(text, note);
    }
  }
  return { values, invented };
}
