// The persona engine: how complete an entry is, who is tied to whom, and what kind of person or power it is.
// Pure and without AI: everything here is counted, so it costs nothing however much the vault holds.

const line = value => String(value ?? '').replace(/\s+/g, ' ').trim();

// ----- how complete -----

/** What each field is worth for writing somebody well. */
const WORTH = {
  people: { title: 8, faction: 4, look: 12, personality: 18, speech: 14, ability: 10, weapon: 3, past: 9, goal: 12, weakness: 10 },
  factions: { side: 8, leader: 6, ranks: 8, base: 12, history: 14, arts: 12, creed: 14, power: 10, goal: 16 },
  skills: { effect: 30, look: 18, owner: 6, stage: 6, origin: 12, cost: 16, weakness: 12 }
};
/** These are names and short words by nature; the rest should say something. */
const BRIEF = new Set(['title', 'faction', 'side', 'leader', 'owner', 'stage', 'weapon']);
const FULL = 24; // letters that make a full answer

/** { score: 0-100, missing: [field], thin: [field] }, the most valuable gaps first. */
export function completeness(group, text) {
  let have = 0;
  let all = 0;
  const missing = [];
  const thin = [];
  for (const [key, worth] of Object.entries(WORTH[group]).sort((a, b) => b[1] - a[1])) {
    const { length } = line(text[key]);
    const part = !length ? 0 : BRIEF.has(key) || length >= FULL ? 1 : 0.4 + 0.6 * (length / FULL);
    all += worth;
    have += worth * part;
    if (!length) missing.push(key);
    else if (part < 0.75) thin.push(key);
  }
  return { score: Math.round((have / all) * 100), missing, thin };
}

/** What the AI may fill in: never names, which would tie the entry to somebody who is not there. */
const NO_GUESS = new Set(['faction', 'leader', 'owner']);
export const fillable = (group, text) => completeness(group, text).missing.filter(key => !NO_GUESS.has(key));

// ----- ties -----

const TIE_WORDS = [
  ['foe', /원수|숙적|적대|배신|증오|미워|라이벌|경쟁자|대립|맞수|노린다|쫓는|죽이려|복수|천적|위협|(^|[^가-힣])적($|[^가-힣])/],
  ['teacher', /스승|사부|제자|가르친|가르치|배운|문하/],
  ['love', /연인|사랑하|약혼|정혼|첫사랑|짝사랑|아내|남편|부인|배우자/],
  ['family', /아버지|어머니|아빠|엄마|부모|자식|자녀|아들|딸|형제|자매|남매|누나|언니|오빠|동생|조카|삼촌|이모|고모|할머니|할아버지|손자|손녀|가족|혈육|의형|[큰친]형|작은형|(^|[^가-힣])형($|님|[^가-힣])/],
  ['ally', /동료|친구|동맹|부하|수하|호위|주군|주인|상관|상사|의형제|충성|조력|협력|돕는|도와|소꿉|은인|믿는|따르|지키|지켜|함께|(^|[^가-힣])벗($|[^가-힣])/]
];
export const TIE_NAMES = { foe: '적대', teacher: '스승과 제자', love: '사랑', family: '가족', ally: '동료', member: '소속', other: '아는 사이' };
export const isFriendly = type => ['teacher', 'love', 'family', 'ally'].includes(type);
export const tieType = label => TIE_WORDS.find(([, words]) => words.test(label))?.[0] || 'other';

const BACK = { 스승: '제자', 사부: '제자', 제자: '스승', 부하: '상관', 수하: '상관', 상관: '부하', 주군: '부하', 아버지: '자식', 어머니: '자식', 부모: '자식', 딸: '부모', 아들: '부모', 자식: '부모', 은인: '도움을 준 사람', 우두머리: '이끄는 세력', 구성원: '소속 세력', '소속 세력': '구성원', 능력: '주인', 주인: '능력', '이어 온 능력': '이어 온 세력', '이어 온 세력': '이어 온 능력' };

const plain = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** What a sentence says about a name: "이름(스승)", "이름: 어릴 때부터 믿는 친구", or the words around it. */
function labelOf(text, name) {
  const n = plain(name);
  const label = new RegExp(`${n}\\s*[(（]([^)）]{1,30})[)）]`).exec(text)?.[1] || new RegExp(`${n}\\s*[:：-]\\s*([^,.;/]{2,60})`).exec(text)?.[1]
    || text.split(/[,.;/]/).find(part => part.includes(name))?.replace(new RegExp(`${n}(에게|의|을|를|과|와|은|는|이|가)?`), ' ') || '';
  return line(label).slice(0, 34);
}

/**
 * The ties among the entries of one work. nodes: [{ key, group, names: [name], text }] with the text as it is shown.
 * Returns { key: [{ to, label, type }] }, both ways.
 */
export function tiesOf(nodes) {
  const ties = Object.fromEntries(nodes.map(n => [n.key, new Map()]));
  const put = (from, to, label, type) => { if (from !== to && !ties[from].has(to)) ties[from].set(to, { to, label, type }); };
  const back = [];
  const tie = (from, to, label, type) => { put(from.key, to.key, label, type); back.push([to.key, from.key, BACK[label] || label, type]); };
  const named = (text, group) => (text ? nodes.filter(n => n.group === group && n.names.some(name => name.length > 1 && text.includes(name))) : []);
  for (const node of nodes) {
    const t = node.text;
    if (node.group === 'people') {
      for (const other of named(t.relations, 'people')) {
        const label = labelOf(t.relations, other.names.filter(n => t.relations.includes(n)).sort((a, b) => b.length - a.length)[0]);
        tie(node, other, label || '아는 사이', tieType(label));
      }
      for (const other of named(t.faction, 'factions')) tie(node, other, '소속 세력', 'member');
    } else if (node.group === 'factions') {
      for (const other of named(t.leader, 'people')) tie(node, other, '우두머리', 'member');
      for (const other of named(t.members, 'people')) tie(node, other, '구성원', 'member');
      for (const other of named(t.allies, 'factions')) tie(node, other, '동맹', 'ally');
      for (const other of named(t.enemies, 'factions')) tie(node, other, '적대', 'foe');
    } else {
      for (const other of named(t.owner, 'people')) tie(node, other, '주인', 'member');
      for (const other of named(t.faction, 'factions')) tie(node, other, '이어 온 세력', 'member');
    }
  }
  for (const [from, to, label, type] of back) put(from, to, label, type);
  return Object.fromEntries(Object.entries(ties).map(([key, map]) => [key, [...map.values()]]));
}

/** Who belongs with what was picked already: [{ item, by, label }], those tied to most of it first. */
export function goodCompany(items, picked, most = 6) {
  const found = new Map();
  for (const key of picked) {
    const from = items.find(i => i.key === key);
    for (const tie of from?.ties || []) {
      if (picked.includes(tie.to)) continue;
      const item = items.find(i => i.key === tie.to);
      if (!item) continue;
      const one = found.get(tie.to) || { item, by: from.name, label: tie.label, type: tie.type, weight: 0 };
      one.weight += { foe: 3, family: 3, love: 3, teacher: 3, ally: 2, member: 2, other: 1 }[tie.type];
      found.set(tie.to, one);
    }
  }
  return [...found.values()].sort((a, b) => b.weight - a.weight || b.item.score - a.item.score).slice(0, most);
}

// ----- meaning -----

/** Words that mean nearly the same. The first is the name of the group; `of` limits it to one kind of entry. */
const MEANINGS = [
  ['냉정한', /냉정|냉철|냉혹|차가운|차갑|무심|싸늘|침착|이성적|감정을 드러내지|무표정/], ['다정한', /다정|상냥|따뜻|친절|자상|온화|부드럽|정이 많|정 많/], ['잔인한', /잔인|잔혹|무자비|흉포|가학|피에 굶/],
  ['용감한', /용감|용맹|대담|겁이 없|두려움이 없|물러서지|담대/], ['겁 많은', /겁이 많|겁 많|소심|두려워하|무서워하|움츠러/], ['영리한', /영리|똑똑|총명|명석|지략|꾀|머리가 좋|계산적|셈이 빠|치밀/],
  ['교활한', /교활|간교|음흉|약삭|속임수|능글|이중적|비열/], ['고집 센', /고집|완고|외골수|굽히지|타협하지/], ['유쾌한', /유쾌|쾌활|장난|농담|익살|밝고|명랑|넉살/], ['과묵한', /과묵|말수가 적|말이 없|말이 적|무뚝뚝|조용한/],
  ['오만한', /오만|거만|건방|콧대|자존심이 강|깔보|업신/], ['정의로운', /정의롭|정의감|올곧|강직|청렴|의협|의로운|바른 사람/], ['광기 어린', /광기|미치광이|미친|집착|광신|제정신/], ['책임감 있는', /책임감|맡은 일|약속은 지|약속을 지|의리/],
  ['외로운', /외로|고독|홀로|혼자 살|고아|떠돌/], ['야심가', /야심|야망|권력|패권|정점에|지배하/], ['신비로운', /신비|정체를 알 수|정체불명|비밀스러|베일/],
  ['검사', /검객|검사(?!관|를|하)|검수|무사|칼잡이|검술|검법|검을 |도객|장검|대검|쌍검|발도|칼을 /], ['무인', /무인|무림|무공|내공|권법|장법|고수|문파의|격투|맨손/], ['마법사', /마법|마도사|술사|주문을|마력|마탑|원소/], ['궁수', /궁수|활을|화살|저격|명사수/],
  ['암살자', /암살|자객|살수|그림자처럼|(^|[^고])독을 |은신/], ['의원·치유', /의원|의사|치료|치유|약초|간호|신관/], ['책사', /책사|참모|군사(?!력|적)|모사|전략가|지략가|계책/], ['왕족·귀족', /왕자|공주|황제|황자|황녀|국왕|여왕|귀족|공작|백작|왕족|황족/],
  ['우두머리', /우두머리|문주|교주|장문인|가주|방주|두목|대장|단장|수장|회장|총수|맹주/], ['스승', /스승|사부|가르치|장로|원로/], ['제자·학생', /제자|학생|수련생|견습|문하생|생도/], ['상인', /상인|장사|상단|가게|주인장|거래/], ['수사·조사', /형사|경찰|탐정|수사|조사관|검사관/],
  ['악당', /악당|흑막|원흉|악역|폭군|배후|악행/], ['배신자', /배신|첩자|이중 첩자|밀정|변절|내통/], ['보호자', /호위|지키는 사람|수호|보호자|파수|방패/], ['복수하는', /복수|원한|원수를|되갚/], ['누군가를 찾는', /찾는다|찾아 헤|찾으려|행방|실종/], ['딸·아들을 둔', /딸을|아들을|자식을|아버지|어머니|부성애|모성애/],
  ['정파', /정파|정도를 걷|명문 정/], ['사파', /사파|마교|마도|흑도|사도/], ['비밀 조직', /비밀|암약|지하 조직|결사|그림자 조직|첩보/], ['종교', /종교|교단|신앙|사찰|신전|신도|교리/],
  ['불', /불꽃|화염|불길|불의|화기|용암|태우/], ['얼음', /얼음|빙하|빙결|빙공|냉기|서리|눈꽃|한기/], ['번개', /번개|벼락|뇌전|뇌기|전격/], ['바람', /바람을|바람의|바람처럼|폭풍|질풍|풍신/], ['물', /물결|파도|수류|강물|물을 다|비를 부/], ['어둠', /어둠|그림자|암흑|밤의|흑암/], ['빛', /빛을|광휘|성광|신성/], ['독', /(^|[^고])독을|독기|맹독|독공|중독/],
  ['회복', /회복|치유|재생|되살/], ['소환', /소환|불러내|부린다|부리는|종으로|사역/], ['정신', /정신|환상|환각|최면|기억을|꿈속|마음을 읽|염력|예지/], ['방어', /방어|막아|방패|결계|보호막|단단/], ['속도', /빠른|속도|순식간|축지|경공|순간이동|재빠/]
];
const MEANING_NAMES = MEANINGS.map(([name]) => name);

/** Where each group is read: somebody who looks for a teacher is no teacher, and a cruel past makes nobody cruel. */
const TEMPER = new Set(MEANING_NAMES.slice(0, MEANING_NAMES.indexOf('외로운')));
const AIMS = new Set(['외로운', '야심가', '신비로운', '복수하는', '누군가를 찾는', '딸·아들을 둔']);
const fieldsOf = (text, keys) => keys.map(key => text[key]).filter(Boolean).join('\n');

/** The groups of meaning an entry belongs to. text: its fields as they are shown. */
export function meaningsOf(text) {
  const temper = fieldsOf(text, ['personality', 'speech', 'title', 'creed']);
  const aims = fieldsOf(text, ['title', 'personality', 'goal', 'past', 'creed']);
  const role = fieldsOf(text, ['title', 'side', 'ability', 'weapon', 'arts', 'effect', 'look', 'power']);
  return MEANINGS.filter(([name, words]) => words.test(TEMPER.has(name) ? temper : AIMS.has(name) ? aims : role)).map(([name]) => name);
}

const ENDINGS = /(스러운|스럽게|스럽다|로운|롭다|하다|한다|하는|하고|했던|한|된|되는|인|적인|이고|이며|에게|에서|으로|처럼|같은|있는|없는|은|는|이|가|을|를|의|과|와|도|로|인데|사람|인물|캐릭터)$/;
/** A word of a question without its ending, as long as two letters stay. */
export function stem(word) {
  let out = word;
  for (let i = 0; i < 2; i++) { const cut = out.replace(ENDINGS, ''); if (cut.length < 2) break; out = cut; }
  return out;
}
const IDLE = new Set(['사람', '인물', '캐릭터', '같은', '있는', '하는', '그리고', '성격', '성격이', '능력', '능력을', '가진', '쓰는']);

/** A question taken apart: [{ word, stem, meanings }]. */
export const readQuery = query => line(query).split(' ').filter(w => w && !IDLE.has(w)).map(word => ({
  word, stem: stem(word), meanings: MEANINGS.filter(([name, words]) => words.test(`${word} `) || (word.length > 1 && (name === word || (stem(word).length > 1 && name.startsWith(stem(word)))))).map(([name]) => name)
}));

/** How well an entry answers one word: 0 when not at all. item: { name, was, strong, text, meanings }. */
export function fitOf(item, { word, stem: root, meanings }) {
  if (item.name === word || item.was === word) return 12;
  if (word.length > 1 && (item.name.includes(word) || item.was?.includes(word) || item.name.includes(root))) return 9;
  if (item.strong.includes(word) || (root.length > 1 && item.strong.includes(root))) return 6;
  if (meanings.some(m => item.meanings.includes(m))) return 5;
  if (item.text.includes(word) || (root.length > 1 && item.text.includes(root))) return 3;
  return 0;
}

/** The meanings most entries share, for buttons to press instead of typing. */
export function commonMeanings(items, most = 12) {
  const count = new Map();
  for (const item of items) for (const m of item.meanings) count.set(m, (count.get(m) || 0) + 1);
  return [...count].filter(([, n]) => n < items.length || items.length < 3).sort((a, b) => b[1] - a[1] || MEANING_NAMES.indexOf(a[0]) - MEANING_NAMES.indexOf(b[0])).slice(0, most).map(([name, n]) => ({ name, count: n }));
}

// ----- filling the gaps -----

/** Asks for the empty fields only. entries: [{ id, name, kind, text }]; fields: GROUPS[group].fields. */
export function buildFillPrompt(group, entries, fields, { around = [] } = {}) {
  const label = key => fields.find(([k]) => k === key)?.[1] || key;
  return {
    systemPrompt: `당신은 소설 설정을 다듬는 작가입니다. 아래 항목마다 비어 있는 칸만 채우세요.
규칙:
1. 이미 적힌 내용과 어긋나지 않고, 거기서 자연스럽게 이어지는 내용을 쓰세요. 적힌 말을 되풀이하지 마세요.
2. 칸마다 구체적인 1~2문장으로 쓰세요. 말투 칸에는 존댓말인지 반말인지와 말버릇을 쓰세요. 사투리는 적힌 내용에 있을 때만 쓰세요.
3. 새 사람이나 세력의 이름을 짓지 마세요. 필요하면 "옛 동료", "북쪽 문파"처럼 쓰세요.
4. 이미 알려진 다른 작품의 이름과 설정을 쓰지 마세요.
반드시 아래 JSON 형식으로만 응답하세요. fill에는 각 항목의 [채울 칸]에 적힌 영어 이름만 쓰세요:
{"items": [{"id": "항목 번호", "fill": {"칸 이름": "내용"}}]}`,
    userPrompt: `${around.length ? `[같은 이야기의 다른 설정]\n${around.slice(0, 14).join('\n')}\n\n` : ''}${entries.map(e => `[${e.id}] ${e.name} (${e.kind})\n${fields.filter(([key]) => line(e.text[key])).map(([key, name]) => `- ${name}: ${line(e.text[key]).slice(0, 200)}`).join('\n') || '- 적힌 것이 없음'}\n[채울 칸] ${fillable(group, e.text).map(key => `${key}(${label(key)})`).join(', ')}`).join('\n\n')}`
  };
}

/** [{ id, text }] with nothing but fields that were empty. */
export function readFill(answer, group, entries) {
  return entries.flatMap(entry => {
    const item = (Array.isArray(answer?.items) ? answer.items : []).find(i => line(i?.id).replace(/[[\]]/g, '') === entry.id);
    const text = Object.fromEntries(fillable(group, entry.text).map(key => [key, typeof item?.fill?.[key] === 'string' ? line(item.fill[key]).slice(0, 400) : '']).filter(([, v]) => v.length > 3 && !/^(없음|불명|미상|알 수 없음)/.test(v)));
    return Object.keys(text).length ? [{ id: entry.id, text }] : [];
  });
}

// ----- who makes a story together -----

const CLASH = [['냉정한', '다정한'], ['정의로운', '교활한'], ['정의로운', '잔인한'], ['다정한', '잔인한'], ['용감한', '겁 많은'], ['과묵한', '유쾌한'], ['책임감 있는', '배신자'], ['책임감 있는', '교활한'], ['냉정한', '광기 어린'], ['정파', '사파'], ['정의로운', '악당'], ['보호자', '암살자'], ['외로운', '야심가'], ['영리한', '고집 센'], ['불', '얼음'], ['불', '물'], ['빛', '어둠'], ['독', '회복']];
/** Contrasts that make good company instead of a fight. */
const SPARK = [['냉정한', '다정한'], ['과묵한', '유쾌한'], ['용감한', '겁 많은'], ['영리한', '고집 센'], ['외로운', '다정한'], ['광기 어린', '냉정한']];
const CALLINGS = ['검사', '무인', '마법사', '궁수', '암살자', '의원·치유', '책사', '상인', '수사·조사'];
const ELEMENTS = ['불', '얼음', '번개', '바람', '물', '어둠', '빛', '독', '회복', '소환', '정신', '방어', '속도'];

const between = (pairs, a, b) => pairs.map(([x, y]) => (a.meanings.includes(x) && b.meanings.includes(y) ? [x, y] : a.meanings.includes(y) && b.meanings.includes(x) ? [y, x] : null)).filter(Boolean);
const shared = (list, a, b) => list.filter(m => a.meanings.includes(m) && b.meanings.includes(m));
const has = (item, ...names) => names.filter(n => item.meanings.includes(n));
const nameOf = m => m.split('·')[0];

/** What the pair is to each other from then on, when they are picked as such. The traitor's tie stays unspoken until it breaks. */
const CAST = [
  {
    role: '맞수', group: 'people', type: 'foe', label: '맞수', back: '맞수',
    fit: (a, b, tie) => {
      const clash = between(CLASH, a, b);
      const same = shared(CALLINGS, a, b);
      return { points: (tie === 'foe' ? 7 : isFriendly(tie) ? -4 : 0) + clash.length * 3 + same.length * 2 + (b.kind === '적' ? 3 : 0) + has(b, '악당', '잔인한', '오만한').length, why: tie === 'foe' ? '이미 원수 사이입니다.' : clash.length ? `성향이 반대라 부딪칩니다(${nameOf(clash[0][0])} ↔ ${nameOf(clash[0][1])}).` : same.length ? `같은 길을 걷습니다(${nameOf(same[0])}). 누가 위인지 가려야 합니다.` : '주인공의 앞을 막아설 만한 적입니다.' };
    }
  },
  {
    role: '길동무', group: 'people', type: 'ally', label: '동료', back: '동료',
    fit: (a, b, tie) => {
      const spark = between(SPARK, a, b);
      const other = has(b, ...CALLINGS).filter(c => !a.meanings.includes(c));
      return { points: (['ally', 'family', 'love'].includes(tie) ? 7 : tie === 'foe' ? -9 : 0) + (b.kind === '적' ? -6 : 0) - has(b, '악당', '잔인한', '배신자').length * 3 + spark.length * 3 + other.length * 2 + has(b, '다정한', '유쾌한', '책임감 있는', '보호자').length, why: isFriendly(tie) ? '이미 가까운 사이입니다.' : spark.length ? `서로 달라서 대화가 살아납니다(${nameOf(spark[0][0])} ↔ ${nameOf(spark[0][1])}).` : other.length ? `주인공에게 없는 재주가 있습니다(${nameOf(other[0])}).` : '곁에서 힘이 되어 줄 성격입니다.' };
    }
  },
  {
    role: '스승', group: 'people', type: 'teacher', label: '스승', back: '제자',
    fit: (a, b, tie) => {
      const same = shared(CALLINGS, a, b);
      const master = has(b, '스승', '우두머리');
      return { points: (tie === 'teacher' ? 7 : tie === 'foe' ? -6 : 0) + (master.includes('스승') ? 4 : master.length) + same.length * 2 + (b.kind === '적' ? -5 : 0) - has(b, '제자·학생').length * 6, why: tie === 'teacher' ? '이미 가르치고 배우는 사이입니다.' : same.length ? `같은 길을 걸어(${nameOf(same[0])}) 가르칠 것이 있습니다.` : '길을 가르쳐 줄 만한 사람입니다.' };
    }
  },
  {
    role: '배신자', group: 'people', type: 'other', label: '언젠가 배신할 사람', back: '속이고 있는 상대',
    fit: (a, b, tie) => {
      const dark = has(b, '배신자', '교활한', '야심가', '신비로운', '복수하는');
      return { points: (dark.includes('배신자') ? 4 : 0) + dark.length * 3 + (dark.length && isFriendly(tie) ? 2 : 0) + (tie === 'foe' ? -5 : 0) + (dark.length ? 0 : -9), why: `믿게 한 뒤에 돌아설 수 있습니다(${nameOf(dark[0] || '')}).` };
    }
  },
  {
    role: '뒤에 있는 세력', group: 'factions', type: 'foe',
    fit: (a, b, tie) => {
      const dark = has(b, '비밀 조직', '사파', '종교', '야심가', '악당', '잔인한');
      return { points: (tie === 'foe' ? 7 : tie ? -4 : 0) + dark.length * 3 + between(CLASH, a, b).length * 2, why: tie === 'foe' ? '주인공 쪽과 이미 적대하는 세력입니다.' : dark.length ? `사건의 뒤에 두기 좋습니다(${nameOf(dark[0])}).` : '주인공과 뜻이 어긋나는 세력입니다.' };
    }
  },
  {
    role: '어울리는 힘', group: 'skills', type: 'member',
    fit: (a, b, tie) => {
      const same = shared([...CALLINGS, ...ELEMENTS], a, b);
      return { points: (tie ? 7 : 0) + same.length * 3, why: tie ? '원래 이 사람의 힘입니다.' : `잘 어울립니다(${nameOf(same[0] || '')}).` };
    }
  }
];

/**
 * People, a faction and a power that make a story with the lead: [{ role, item, why, points, tie }], one for each role that somebody fits.
 * `turn` shows the next best ones. Nothing is random, so the same vault gives the same answer.
 */
export function castFor(items, leadKey, { taken = [], turn = 0 } = {}) {
  const lead = items.find(i => i.key === leadKey);
  if (!lead || lead.group !== 'people') return [];
  // The enemy of one's own house, or the house of one's own enemy, is an enemy too
  const near = new Set(lead.ties.filter(t => t.type === 'foe' || t.type === 'member').flatMap(t => (items.find(i => i.key === t.to)?.ties || []).filter(x => (t.type === 'foe' ? x.type === 'member' : x.type === 'foe')).map(x => x.to)));
  const tieTo = item => { const direct = lead.ties.find(t => t.to === item.key)?.type; return direct || (item.group === 'factions' && near.has(item.key) ? 'foe' : undefined); };
  const used = new Set([leadKey, ...taken]);
  const cast = [];
  for (const part of CAST) {
    const list = items.filter(i => i.group === part.group && i.kind !== '단역' && !used.has(i.key)).map(item => {
      const { points, why } = part.fit(lead, item, tieTo(item));
      return { role: part.role, item, why, points, tie: part.label ? { from: leadKey, to: item.key, label: part.label, back: part.back, type: part.type } : null };
    }).filter(c => c.points >= 3).sort((a, b) => b.points - a.points || (b.item.state === 'ready') - (a.item.state === 'ready') || b.item.score - a.item.score || (a.item.key < b.item.key ? -1 : 1));
    if (!list.length) continue;
    const one = list[turn % Math.min(list.length, 5)];
    used.add(one.item.key);
    cast.push(one);
  }
  return cast;
}

/** One line to begin a story from. */
export function seedOf(lead, cast) {
  const who = role => cast.find(c => c.role === role)?.item;
  const lines = [];
  const goal = lead.goal?.replace(/[.\s]+$/, '');
  if (goal) lines.push(`${lead.name}의 바람: ${goal}.`);
  const foe = who('맞수');
  if (foe) lines.push(`그 길을 ‘${foe.name}’ 쪽에서 막는다.${foe.goal ? ` 그쪽의 바람: ${foe.goal.replace(/[.\s]+$/, '')}.` : ''}`);
  if (who('길동무')) lines.push(`곁에는 ‘${who('길동무').name}’.`);
  if (who('배신자')) lines.push(`가장 믿은 순간에 ‘${who('배신자').name}’의 속내가 드러난다.`);
  if (who('뒤에 있는 세력')) lines.push(`모든 일의 뒤에 ‘${who('뒤에 있는 세력').name}’의 이름이 있다.`);
  return lines.length > 1 ? lines.join(' ') : '';
}

// ----- what was lived through -----

export const LIVED_MOST = 8; // games one person remembers

/** Puts what happened in one game on the entry. The same game told again takes the place of what was there. */
export function keepLived(entry, record) {
  const lines = (record.lines || []).map(l => line(l).slice(0, 160)).filter(Boolean).slice(0, 8);
  const rest = (entry.lived || []).filter(l => l.run !== record.run);
  if (!lines.length) return false;
  entry.lived = [...rest, { run: record.run, at: record.at, bond: ['friend', 'foe'].includes(record.bond) ? record.bond : '', dead: Boolean(record.dead), end: line(record.end).slice(0, 40), lines }].slice(-LIVED_MOST);
  return true;
}

/** The newest of it in a few lines, and what it left behind between the two: friend, foe or nothing. */
export function livedShort(lived = [], most = 4) {
  if (!lived.length) return null;
  const last = lived.at(-1);
  const earlier = lived.slice(0, -1).reverse().map(l => l.lines.at(-1));
  return { times: lived.length, bond: last.bond, dead: last.dead, lines: [...last.lines.slice(-Math.max(1, most - earlier.length)), ...earlier].slice(0, most) };
}
