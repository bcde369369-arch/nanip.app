// How much a new version still resembles the original it was made from. Pure and without AI.
// It weighs words and motifs, field by field. It is a help for the writer, not a legal opinion.
import { stem } from './personaEngine.js?v=1.1.0';
import { GROUPS, said } from './workBook.js?v=1.4.0';

export const ALIKE = 55; // from here on it should be changed again
export const SOMEWHAT = 25;
export const LEVELS = { high: '많이 닮음', some: '조금 닮음', low: '거의 안 닮음' };
/** A field that carries more than this is named as alike. */
export const FIELD_ALIKE = 0.4;

/** Roles and houses may be the same in any novel, so they weigh little. What makes somebody themselves weighs most. */
const WEIGHT = {
  people: { title: 2, look: 10, personality: 9, speech: 5, ability: 11, weapon: 7, past: 14, goal: 12, weakness: 11, relations: 7, deeds: 9, change: 7 },
  factions: { side: 2, leader: 2, ranks: 6, base: 9, history: 14, arts: 11, creed: 12, power: 8, goal: 13, allies: 3, enemies: 3, members: 3 },
  skills: { effect: 14, look: 11, stage: 4, origin: 11, cost: 13, weakness: 11 }
};

/** Things a reader remembers, in whatever words they are told. The number is how much sharing one says. */
const MOTIFS = [
  ['가까운 이의 죽음', 1, /잃었|잃은|잃고|여의|사별|(죽은|죽자|죽고|죽었|숨진|숨을 거|살해|목숨을 잃|암살당)/], ['스승의 일', 0.8, /스승|사부/], ['부모의 일', 0.8, /부모|아버지|어머니|아비|어미/], ['형제의 일', 1, /형제|자매|남매|누이|동생|오빠|언니/], ['자식의 일', 1, /(^|[^가-힣])(딸|아들)|자식/],
  ['배신', 0.9, /배신|배반|등을 돌|팔아넘/], ['복수', 0.8, /복수|원한|원수|되갚|응징/], ['버려짐', 0.9, /버려|버림받|고아|내쳐|쫓겨|추방|파문/], ['몰락·멸망', 0.8, /몰락|멸문|멸망|무너진|망한|폐허/], ['되살리기', 0.7, /재건|되살|부흥|다시 일으|명예를 되찾|명예를 회복/],
  ['전쟁', 0.7, /전쟁|전장|전란|전투에서/], ['불탄 자리', 1, /불타|불탄|화재|불길에|방화/], ['홍수·바다', 1, /홍수|난파|바다에|익사|물에 빠/], ['빚', 1, /(^|[^가-힣])빚|채무|부채를 갚/], ['병', 0.9, /불치|역병|괴질|병을 앓|병약|시한부/], ['저주', 1, /저주/], ['기억을 잃음', 1.2, /기억을 잃|기억 상실|기억상실|기억이 (?:없|사라)/], ['다시 태어남', 1.2, /환생|회귀|빙의|전생/],
  ['손', 0.6, /(^|[^가-힣])손(?!님|해|자|녀)|손끝|손가락/], ['떨림', 1.2, /떨리|떨림|떨려|떤다|떨며/], ['눈의 상처', 1.3, /(눈|안대).{0,8}(흉터|상처|멀|잃|가린)|외눈|애꾸|안대/], ['흉터', 0.9, /흉터|상흔|칼자국/], ['흰 머리', 1, /은발|백발|흰머리|하얀 머리|은빛 머리/], ['붉은 머리', 1.1, /적발|붉은 머리/], ['붉은 눈', 1.1, /붉은 (?:눈|안광)|적안/], ['가면', 1.2, /가면|복면/], ['한쪽 팔·다리', 1.3, /외팔|의수|의족|절름|한쪽 (?:팔|다리)/], ['문신·문양', 1, /문신|문양|낙인/],
  ['부채', 1.2, /부채(?!를 갚|의 원리)|철선|섭선/], ['검', 0.4, /(^|[^가-힣])검(?:$|[을이의으과 ,.])|장검|철검|대검|검술|검법/], ['도', 0.6, /대도|도법|칼을/], ['단검', 0.8, /단검|비수|암기/], ['창', 0.9, /장창|창술|창을/], ['활', 0.9, /활을|궁술|화살/], ['철퇴·망치', 1.2, /철퇴|(^|[^도])망치|도끼/], ['채찍·사슬', 1.2, /채찍|쇠사슬|사슬/], ['악기', 1.2, /피리|거문고|비파|악기|종소리|방울/], ['실·바늘', 1.2, /바늘|(^|[^가-힣])실(?:을|로|이) |거미줄/], ['책·부적', 1, /부적|경전|비급|서책/], ['꽃', 1, /꽃잎|매화|연꽃|꽃을/],
  ['불의 힘', 0.8, /불꽃|화염|불을 (?:다|뿜|부)|열기/], ['얼음의 힘', 0.8, /얼음|빙결|냉기|한기|서리/], ['번개의 힘', 0.8, /번개|벼락|뇌전/], ['바람의 힘', 0.8, /바람을|바람으로|폭풍|질풍/], ['물의 힘', 0.8, /물을 (?:다|부|움)|물결|파도/], ['땅의 힘', 0.8, /바위|지맥|대지|흙을/], ['그림자의 힘', 0.8, /그림자|어둠을/], ['독', 0.9, /독기|맹독|독을 (?:쓰|뿜|다|풀)|독공/], ['피의 힘', 1, /피를 (?:대가|바쳐|마셔|흘려)|혈공/], ['영혼을 다룸', 1, /영혼|혼백|원혼|망령/], ['수명이 대가', 1.2, /수명|생명력|목숨을 깎|늙는/],
  ['듣지 못함', 1.2, /귀가 (?:들리지|먹)|청력|귀머거리|난청/], ['장갑', 1.1, /장갑/], ['시계', 1.1, /시계/], ['안경', 1, /안경/], ['투구·갑옷', 0.8, /투구|갑옷|철갑/], ['털가죽', 1, /가죽을|털옷|모피/], ['유산·유언', 1.1, /유언|유산|상속/], ['갇혀 지냄', 1, /갇혀|갇힌|유폐|감금|감옥/], ['좁은 곳', 1.1, /좁은|협소|폐쇄된|밀실/], ['협박', 0.9, /협박|약점을 (?:잡|기억|쥐)|치부/],
  ['미제 사건', 1.1, /미제|진범|범인을/], ['되풀이된 범죄', 1, /용의자|피의자|재범/], ['잠을 쫓는 것', 1.1, /커피|카페인|각성제/], ['끼니를 거름', 1, /끼니|식사를|굶/], ['의심', 0.7, /의심|불신|아무도 믿지|누구도 (?:믿지|신뢰)|회의적/], ['뛰어난 기억', 1, /그대로 (?:기억|다시 그|떠올)|사진처럼|복원/], ['호기심', 0.8, /호기심/], ['금지된 책', 1, /금서|위험한 책|주문서/], ['글자를 다룸', 1.1, /글자|문자|문장을/], ['거짓말', 1.1, /거짓말|거짓을/], ['책이 있는 곳', 1, /도서관|서가|서고|사서/], ['무너진 산과 눈', 1.1, /눈사태|설사태|산사태/], ['고향', 0.7, /고향/], ['묘비·무덤', 1, /묘비|무덤|비석/], ['땅을 가름', 1, /땅을 .{0,10}(?:가르|갈라|쪼개|쪼갠)|지면을/], ['방패', 0.9, /방패/], ['넋을 놓음', 0.9, /멍하니|넋을/], ['칼 같은 셈', 0.9, /계산은|셈법|셈이|돈 계산/],
  ['큰 소리', 1, /(큰|커다란|날카로운) 소리|굉음/], ['몸이 굳음', 0.8, /몸이 굳|굳는다|굳어/], ['낮과 해', 0.9, /한낮|정오|햇빛|햇볕|대낮/], ['밤과 달', 0.8, /보름|달빛|달이 |자정|한밤/], ['잠과 꿈', 0.9, /악몽|잠들|잠을|불면/], ['비 오는 날의 아픔', 1.4, /비[가 ]*오는 날|비만 오면|궂은 날/], ['몸의 아픔', 0.6, /통증|내상|고통에/], ['겁', 0.7, /겁이|겁을|공포|두려움|두려워|불안/], ['더듬는 말', 1.2, /더듬/], ['웃는 얼굴', 0.8, /웃으며|미소|웃음을|웃는/], ['사람을 시험함', 1.1, /시험한|시험하|떠본/], ['말이 없음', 0.6, /과묵|말수가|말이 없|말이 적/], ['술', 0.9, /술을|술꾼|주정|취해/], ['돈', 0.8, /돈을|재물|금화/],
  ['사람을 찾음', 0.8, /행방|찾아 헤|찾아다|사라진 .{0,10}찾|잃어버린 .{0,10}찾/], ['지키려 함', 0.5, /지킨다|지키려|수호|지켜 내/], ['으뜸이 되려 함', 0.7, /천하제일|최강|정점|패권|제패/], ['정체를 숨김', 1, /정체를 숨|신분을 숨|숨긴 신분|위장/], ['봉인', 1.1, /봉인|봉해/], ['예언·운명', 1, /예언|운명|천명/], ['눈 덮인 곳', 0.9, /설산|눈 덮|눈 속|만년설|눈 골/], ['절벽·골짜기', 0.7, /절벽|벼랑|골짜기|협곡|계곡/], ['섬·바닷가', 0.9, /섬에|외딴섬|항구|해안|등대/], ['땅속', 0.9, /지하|땅속|동굴/], ['사막', 1, /사막|모래/], ['세금·장부', 1, /장부|세금/]
];

/** Words any novel uses. Sharing them says nothing. */
const COMMON = new Set('사람 자신 자기 항상 모든 위해 위한 때문 인해 과거 매우 아주 가장 다른 어떤 상대 상대방 주변 사용 능력 기술 무공 문파 세력 조직 가문 제자 스승 동료 목표 성격 말투 평소 이용 강력 강한 힘을 통해 지닌 가진 가지 있다 없다 한다 된다 않는 않는다 하나 이름 존재 순간 상황 모습 느낌 정도 마음 세상 자리 시절 어린 어릴 이후 다시 결코 스스로 끝내 반드시 매사 늘상 존댓말 반말 짧은 짧게 낮은 낮게 목소리 어조 말한다 내공 무림 주인공 크게 높은 깊은 오래 오랜 못한다 하지만 그러나 그리고 자주 함께 모두 사이 이상 동안 속에 앞에 뒤에 채로 듯한 같은 것을 것이 수가 수를 적의 적을 공격 단단 빠르 움직 만들 사용한다 때마다 따르 믿는'.split(' ').flatMap(w => [w, stem(w)]));

const cache = new Map();
function read(text) {
  if (cache.has(text)) return cache.get(text);
  const words = new Set((text.match(/[가-힣A-Za-z]{2,}/g) || []).map(stem).filter(w => w.length > 1 && !COMMON.has(w)));
  const out = { words, motifs: MOTIFS.filter(([, , at]) => at.test(text)) };
  if (cache.size > 6000) cache.clear();
  cache.set(text, out);
  return out;
}
const near = (a, b) => a === b || (Math.min(a.length, b.length) >= 2 && (a.startsWith(b) || b.startsWith(a))) || (a.length > 2 && b.length > 2 && a.slice(0, 3) === b.slice(0, 3));

/** { value: 0-1, words, motifs }: what two descriptions share. */
export function compareText(mine, original) {
  if (!mine || !original) return { value: 0, words: [], motifs: [] };
  const a = read(mine);
  const b = read(original);
  const words = [...a.words].filter(w => [...b.words].some(o => near(w, o)));
  const motifs = a.motifs.filter(m => b.motifs.includes(m));
  // Lifted a little: two texts on different things share almost no words, so even a few in common say much
  const byWords = (words.length / Math.max(3, Math.min(a.words.size, b.words.size))) ** 0.7;
  const weight = list => list.reduce((sum, [, w]) => sum + w, 0);
  const byMotifs = weight(motifs) / Math.max(1.4, Math.min(weight(a.motifs), weight(b.motifs)));
  // Two signs together say more than either alone
  return { value: Math.min(1, 1 - (1 - Math.min(1, byWords)) * (1 - 0.8 * Math.min(1, byMotifs))), words, motifs: motifs.map(([name]) => name) };
}

/** Whether two names sound alike: two of the same letters in the same place, or one inside the other. */
export function nameAlike(a, b) {
  const x = a.replace(/\s/g, '');
  const y = b.replace(/\s/g, '');
  if (x.length < 2 || y.length < 2) return false;
  if (x.includes(y) || y.includes(x)) return true;
  return [...x].filter((c, i) => y[i] === c).length >= 2;
}

/** mine: { name, text } against one original entry: { score: 0-100, fields: [{ key, label, value, words, motifs }] }, the most alike first. */
function against(mine, entry, group) {
  const fields = [];
  let sum = 0;
  let all = 0;
  for (const [key, label] of GROUPS[group].fields) {
    const weight = WEIGHT[group][key];
    const original = said(entry, key);
    if (!weight || !original || !mine.text[key]) continue;
    const found = compareText(mine.text[key], original);
    sum += found.value * weight;
    all += weight;
    fields.push({ key, label, weight, ...found });
  }
  // A few striking likenesses are what a reader notices, even where the rest is new
  const top = fields.filter(f => f.weight > 4).map(f => f.value).sort((x, y) => y - x).slice(0, 3);
  const mean = all ? sum / all : 0;
  const peak = top.length ? top.reduce((x, y) => x + y, 0) / 3 : 0;
  const name = [entry.name, ...(entry.aliases || [])].some(n => nameAlike(mine.name, n));
  return { score: Math.min(100, Math.round(115 * (0.45 * mean + 0.55 * peak) + (name ? 15 : 0))), name, fields: fields.filter(f => f.value >= FIELD_ALIKE && f.weight > 2).sort((x, y) => y.value * y.weight - x.value * x.weight) };
}

/**
 * The likeness of a remade entry to the novel it came from, or null when there is nothing to compare.
 * `other` names another entry of that novel when the new version resembles that one more.
 */
export function likenessOf(work, group, entry) {
  if (work.own || !entry.mine?.name) return null;
  const own = against(entry.mine, entry, group);
  let best = { ...own, other: '', from: entry };
  for (const e of work[group]) {
    if (e === entry || e.kind === '단역') continue;
    const found = against(entry.mine, e, group);
    if (found.score >= ALIKE && found.score > best.score + 10) best = { ...found, other: e.name, from: e };
  }
  return { ...best, level: best.score >= ALIKE ? 'high' : best.score >= SOMEWHAT ? 'some' : 'low' };
}

/** Whether there is a field to write anew. */
export const canFreshen = like => Boolean(like && like.score >= SOMEWHAT && like.fields.length);

// ----- writing the alike fields anew -----

/** items: [{ entry, like }]. The original's sentences are not shown to the AI, only what has to be avoided. */
export function buildFreshPrompt(group, items) {
  const { fields } = GROUPS[group];
  return {
    systemPrompt: `당신은 소설 설정을 다듬는 작가입니다. 아래 항목마다 [다시 쓸 칸]만 완전히 새로 쓰세요. 다른 작품과 닮아서 고치는 것입니다.
규칙:
1. [피할 소재]는 그 칸에 어떤 말로도 다시 쓰지 마세요. 비슷한 소재(예: 떨리는 손 대신 굳는 손가락)로 바꾸는 것도 안 됩니다. 사건과 까닭 자체를 다른 것으로 만드세요.
2. [그대로 둘 설정]과 어긋나지 않게 쓰세요.
3. 칸마다 구체적인 1~2문장으로 쓰세요. 새 사람이나 세력의 이름을 짓지 말고 "옛 동료", "북쪽 문파"처럼 쓰세요.
4. 이미 알려진 다른 작품의 이름과 설정을 쓰지 마세요.
반드시 아래 JSON 형식으로만 응답하세요. fresh에는 [다시 쓸 칸]에 적힌 영어 이름만 쓰세요:
{"items": [{"id": "항목 번호", "fresh": {"칸 이름": "새 내용"}}]}`,
    userPrompt: items.map(({ entry, like }) => {
      const redo = new Set(like.fields.map(f => f.key));
      return `[${entry.id}] ${entry.mine.name} (${entry.kind})
[그대로 둘 설정]
${fields.filter(([key]) => entry.mine.text[key] && !redo.has(key)).map(([key, label]) => `- ${label}: ${entry.mine.text[key].slice(0, 160)}`).join('\n') || '- 없음'}
[다시 쓸 칸]
${like.fields.map(f => `- ${f.key}(${f.label}). [피할 소재] ${[...f.motifs, ...f.words].slice(0, 12).join(', ')}`).join('\n')}`;
    }).join('\n\n')
  };
}

/** Puts the new fields in, each only when it resembles the original less than before. Returns how many entries changed. */
export function applyFresh(answer, group, items) {
  let changed = 0;
  for (const { entry, like } of items) {
    const item = (Array.isArray(answer?.items) ? answer.items : []).find(i => String(i?.id ?? '').replace(/[[\]\s]/g, '') === entry.id);
    let any = false;
    for (const { key, value } of like.fields) {
      const text = typeof item?.fresh?.[key] === 'string' ? item.fresh[key].replace(/\s+/g, ' ').trim().slice(0, 500) : '';
      if (text.length < 5 || compareText(text, said(like.from, key)).value >= value) continue;
      entry.mine.text[key] = text;
      any = true;
    }
    if (any) changed++;
  }
  return changed;
}
