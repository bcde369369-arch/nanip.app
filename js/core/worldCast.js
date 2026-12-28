// What the author puts into everybody's game while it runs: people, beasts and factions, as words only.
// The same check stands at both ends: before it is sent, and again when a player's game reads it.
import { CARD_NAMES } from './factionCards.js?v=1.0.0';
import { CITIES, getCity, getCountry } from './earthAtlas.js?v=1.1.0';
import { SECTS } from './sectStory.js?v=1.3.0';
import { FACTIONS, PEOPLE } from './earthStory.js?v=1.6.0';
import { RACES } from './earthWar.js?v=1.8.0';
import { SCENE_KINDS } from './styleEngine.js?v=1.4.0';
import { readMix } from './tellingWays.js?v=1.1.0';

export const CAST_MOST = { people: 30, beasts: 20, factions: 30, events: 20 }; // events last: they name the others
export const CAST_GROUPS = Object.keys(CAST_MOST);
export const SIDES = { friend: '우리 편', neutral: '중립', foe: '적' };
export const HABITS = { press: '힘으로 몰아붙인다', feint: '빠르게 속이고 빠진다', hold: '버티다가 되받아친다' };
export const MAX_LEVEL = 5;
/** The four ways to act. `stat` is what the die is thrown with. */
export const EVENT_WAYS = { angel: { label: '지키고 돕는다', stat: 'VIT' }, demon: { label: '힘으로 누른다', stat: 'PWR' }, human: { label: '말로 푼다', stat: 'INF' }, watcher: { label: '숨어서 살핀다', stat: 'SNS' } };
export const REWARDS = { gold: '돈', calm: '세계 안정', fame: '좋은 소문' };
export const EVENT_DAYS = [3, 5, 7, 14, 0]; // game days; 0: until it is done
const WAYS_MOST = 4;

/** The words of each kind: [key, longest]. The first ones have to be written. */
const WORDS = {
  people: [['name', 20], ['role', 40], ['faction', 24], ['voice', 90], ['goal', 90], ['about', 300], ['skill', 110]],
  beasts: [['name', 20], ['look', 300]],
  factions: [['name', 20], ['kind', 12], ['about', 300], ['want', 80], ['hate', 80], ['temper', 40]],
  events: [['name', 24], ['news', 120], ['text', 500]]
};
const NEEDED = { people: ['name', 'role'], beasts: ['name', 'look'], factions: ['name', 'about'], events: ['name', 'text'] };
export const LABELS = { name: '이름', role: '하는 일', faction: '소속', voice: '말투', goal: '바라는 것', want: '바라는 것', hate: '못 견디는 것', temper: '성격', about: '설명', skill: '능력', look: '모습', kind: '종류', news: '뉴스 속보', text: '현장의 모습' };

const TAKEN = new Set([...CARD_NAMES, '수정이', '윤수정', '윤대성', ...PEOPLE.map(p => p.name), ...Object.values(FACTIONS).map(f => f.name), ...Object.values(SECTS).flatMap(s => [s.name, s.core.foe.name, ...s.foes.map(f => f.name)]), ...Object.values(RACES).flatMap(r => [r.name, r.captain.name])]);
const clean = (value, most) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f{}<>]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, most) : '');
export const newCastId = (rng = Math.random) => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(rng() * 31)]).join('');
export const emptyCast = () => ({ v: 1, people: [], beasts: [], factions: [], events: [], style: null, mix: null });
export const castSize = cast => CAST_GROUPS.reduce((sum, group) => sum + cast[group].length, 0);

const NUMBERS = ['sentence', 'short', 'long', 'paragraph', 'talk', 'past', 'now', 'cut', 'likeness', 'sounds'];
const readNumbers = raw => (raw && NUMBERS.every(k => Number.isFinite(raw[k]) && raw[k] >= 0 && raw[k] < 1000) ? Object.fromEntries(NUMBERS.map(k => [k, raw[k]])) : null);
/** The style of the narration: rules and newly written samples for each kind of scene. Nothing in it tells which novel it was learned from. */
export function readStyle(raw) {
  const scenes = {};
  for (const { id } of SCENE_KINDS) {
    const given = raw?.scenes?.[id];
    const how = (Array.isArray(given?.how) ? given.how : []).slice(0, 9).map(h => clean(h, 260)).filter(Boolean);
    if (how.length < 3) continue;
    const sample = typeof given.sample === 'string' ? given.sample.split('\n').map(l => clean(l, 600)).filter(Boolean).join('\n').slice(0, 1500) : '';
    scenes[id] = { how, pace: clean(given.pace, 300), senses: clean(given.senses, 300), avoid: (Array.isArray(given.avoid) ? given.avoid : []).slice(0, 3).map(a => clean(a, 200)).filter(Boolean), sample, numbers: readNumbers(given.numbers) };
  }
  return Object.keys(scenes).length ? { numbers: readNumbers(raw.numbers), scenes } : null;
}

function readItem(group, raw) {
  const item = { id: typeof raw?.id === 'string' && /^[a-z0-9]{1,16}$/.test(raw.id) ? raw.id : '', city: CITIES.some(c => c.id === raw?.city) ? raw.city : '' };
  for (const [key, most] of WORDS[group]) item[key] = clean(raw?.[key], most);
  if (group === 'beasts' || group === 'events') item.level = Math.min(MAX_LEVEL, Math.max(1, Math.round(Number(raw?.level)) || 1));
  if (group === 'beasts') item.habit = Object.hasOwn(HABITS, raw?.habit) ? raw.habit : 'press';
  else if (group === 'events') {
    item.days = EVENT_DAYS.includes(Number(raw?.days)) ? Number(raw.days) : 7;
    item.reward = Object.hasOwn(REWARDS, raw?.reward) ? raw.reward : 'gold';
    item.foe = typeof raw?.foe === 'string' && /^[a-z0-9]{1,16}$/.test(raw.foe) ? raw.foe : '';
    item.ways = (Array.isArray(raw?.ways) ? raw.ways : []).slice(0, WAYS_MOST).map(w => ({ path: Object.hasOwn(EVENT_WAYS, w?.path) ? w.path : 'human', text: clean(w?.text, 80), win: clean(w?.win, 260), lose: clean(w?.lose, 260) }));
  } else item.side = Object.hasOwn(SIDES, raw?.side) ? raw.side : 'neutral';
  return item;
}

const DAUGHTER_NAME = /윤수정|수정이/;
const wordsOf = item => [item.name, item.news, item.text, ...item.ways.flatMap(w => [w.text, w.win, w.lose])].join('\n');

/** { cast, problems }: only what is whole stays in `cast`. Each problem is { group, id, message }. */
export function checkCast(raw) {
  const cast = { ...emptyCast(), style: readStyle(raw?.style), mix: readMix(raw?.mix) };
  const problems = [];
  const names = new Set();
  const ids = new Set();
  for (const group of CAST_GROUPS) {
    for (const given of Array.isArray(raw?.[group]) ? raw[group] : []) {
      const item = readItem(group, given);
      const missing = NEEDED[group].filter(key => !item[key]);
      const wrong = !item.id || ids.has(item.id) ? '항목 번호가 겹칩니다. 지우고 다시 만들어 주세요.'
        : missing.length ? `${missing.map(key => LABELS[key]).join(', ')} 칸을 채워 주세요.`
          : item.name.length < 2 ? '이름을 두 글자 넘게 적어 주세요.'
            : TAKEN.has(item.name) ? '이미 이야기에 나오는 이름입니다. 다른 이름으로 바꿔 주세요.'
              : names.has(item.name) ? '같은 이름이 두 번 있습니다.'
                : group === 'events' && item.ways.length < 2 ? '선택지를 둘 넘게 만들어 주세요.'
                : group === 'events' && item.ways.some(w => !w.text || !w.win || !w.lose) ? '선택지마다 할 일, 해냈을 때, 실패했을 때를 모두 적어 주세요.'
                : group === 'events' && DAUGHTER_NAME.test(wordsOf(item)) ? '수정이는 넣을 수 없습니다. 아직 딸을 찾지 못한 사람의 게임에도 나오기 때문입니다.'
                : cast[group].length >= CAST_MOST[group] ? `${CAST_MOST[group]}개까지 넣을 수 있습니다.` : '';
      if (wrong) { problems.push({ group, id: item.id, name: item.name, message: wrong }); continue; }
      if (item.foe && !ids.has(item.foe)) item.foe = ''; // taken off the list
      ids.add(item.id);
      names.add(item.name);
      cast[group].push(item);
    }
  }
  return { cast, problems };
}

/** How an entry stands against what is out there: 'new', 'changed' or 'same'. */
export function standing(live, group, item) {
  const out = live[group].find(x => x.id === item.id);
  return !out ? 'new' : JSON.stringify(readItem(group, out)) === JSON.stringify(readItem(group, item)) ? 'same' : 'changed';
}
export const sameStyle = (a, b) => JSON.stringify(readStyle(a)) === JSON.stringify(readStyle(b));
export const sameMix = (a, b) => JSON.stringify(readMix(a)) === JSON.stringify(readMix(b));
/** Whether two casts say the same. */
export const sameCast = (a, b) => CAST_GROUPS.every(group => JSON.stringify(a[group].map(i => readItem(group, i))) === JSON.stringify(b[group].map(i => readItem(group, i)))) && sameStyle(a.style, b.style) && sameMix(a.mix, b.mix);

/** The abilities of a beast. The author gives only a level and a habit. */
export function beastStats({ level, habit }) {
  const main = { press: 'PWR', feint: 'AGI', hold: 'VIT' }[habit];
  const base = 8 + level;
  return { PWR: base, AGI: base - 1, VIT: base, ARC: base - 1, SNS: base, INF: 6, [main]: Math.round(12 + level * 1.3) };
}
export const beastGold = level => 20 + 25 * level;

export const cityLabel = id => { const city = id && getCity(id); return city ? `${getCountry(city.country).name} ${city.name}` : ''; };
/** The city a label or a plain name means, or null. An empty text means anywhere. */
export function cityFrom(text) {
  const wanted = text.replace(/\s+/g, ' ').trim();
  const exact = CITIES.find(c => cityLabel(c.id) === wanted);
  const named = CITIES.filter(c => c.name === wanted);
  return exact || (named.length ? named.find(c => c.country === 'KR') || named[0] : null);
}

const line = (value, most) => clean(Array.isArray(value) ? value.join(' ') : value, most);
/** An entry of the vault as an entry of the cast. `guest` is what partyOf gives, `words` the fields of the vault entry. */
export function fromVault(group, guest, words = {}) {
  const id = newCastId();
  if (group === 'beasts') return readItem(group, { id, name: guest.name, look: line(words.look || guest.about || guest.desc, 300), level: 2, habit: 'press' });
  if (group === 'factions') return readItem(group, { id, name: guest.name, kind: guest.kind, about: guest.about, side: /(악|적|사파)/.test(words.side || '') ? 'foe' : 'neutral' });
  return readItem(group, { ...guest, id, side: guest.kind === '적' ? 'foe' : 'neutral' });
}

// ----- An event from one line -----

/** The prompt for a draft. `idea` is the author's line, `foe` the entry that stands in the way. */
export function buildEventPrompt(idea, { city = '', foe = null, factions = [] } = {}) {
  return {
    systemPrompt: `당신은 현대 판타지 게임의 사건을 쓰는 작가입니다. 무대는 하룻밤 사이 하늘이 갈라지고 게이트가 열린 지금의 지구입니다. 주인공은 이능력을 얻은 평범한 아버지이고, 글에서는 ‘당신’이라고만 부릅니다.
작가가 적은 한 줄로 사건 하나의 초안을 쓰세요.
규칙:
1. 적힌 내용을 바꾸거나 빼지 마세요. 비어 있는 곳만 채우세요.
2. 짧고 담백한 문장으로 쓰고, 현재형 ‘~다’로 끝내세요. 눈에 보이는 물건과 몸짓으로 보여 주세요.
3. text는 현장에 닿은 순간의 모습입니다. 세 문장에서 다섯 문장. 어떻게 해결되는지는 쓰지 마세요.
4. ways는 서로 다른 행동 셋입니다. path는 angel(지키고 돕는다), demon(힘으로 누른다), human(말로 푼다), watcher(숨어서 살핀다) 가운데 서로 다른 셋을 고르세요. 상대가 말을 못 하면 human 대신 watcher를 쓰세요.
5. text는 ‘~한다.’로 끝나는 한 문장, win과 lose는 각각 두 문장이나 세 문장입니다. lose에서 주인공이 죽거나 사건이 끝나면 안 됩니다.
6. 주인공의 이능력은 사람마다 다릅니다. 결계, 불, 치유 같은 능력을 쓰게 하지 말고, 맨몸과 그 자리에 있는 물건으로 할 수 있는 일을 쓰세요.
7. 주인공의 딸 이야기, 돈이나 능력치 숫자, 실제로 있는 사람·회사·단체의 이름, 다른 작품의 이름과 설정을 쓰지 마세요. 아이를 다치게 하거나 성적인 내용을 쓰지 마세요.
반드시 아래 JSON 형식으로만 응답하세요:
{"name": "사건 이름(4~14자)", "news": "뉴스에 나올 한 문장", "text": "현장의 모습", "ways": [{"path": "angel", "text": "행동", "win": "해냈을 때", "lose": "실패했을 때"}]}`,
    userPrompt: [`[작가가 적은 한 줄]\n${clean(idea, 300)}`, city ? `[장소]\n${city}` : '[장소]\n어느 도시에서나 일어날 수 있다. 도시 이름을 쓰지 마세요.', foe ? `[상대]\n${foe.name}: ${foe.look || foe.about || foe.role}` : '', factions.length ? `[이 세계의 세력. 어울릴 때만 쓰세요]\n${factions.map(f => `${f.name}: ${f.about.slice(0, 100)}`).join('\n')}` : ''].filter(Boolean).join('\n\n')
  };
}

/** The AI's draft laid over the entry: only words, and only where something came back. Null when there is nothing to use. */
export function readEventDraft(answer, item) {
  const read = readItem('events', { ...item, ...(answer && typeof answer === 'object' ? { name: answer.name, news: answer.news, text: answer.text, ways: answer.ways } : {}) });
  const ways = read.ways.filter((w, i, all) => w.text && w.win && w.lose && all.findIndex(x => x.path === w.path) === i);
  return read.text && ways.length >= 2 ? { ...item, name: item.name || read.name, news: read.news, text: read.text, ways } : null;
}
