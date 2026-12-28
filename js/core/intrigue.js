// Intrigue: the player steps into the quarrels of the great houses. Work for one house, what the bound souls know, and the grudge of the other.
// All pay is named before the work is taken and nothing is drawn. What a document does to a house is decided here, never by the AI.
import { FIRMS, HOUSES, countryOf, houseOf, nudge, regionOf } from './chaebol.js?v=1.9.0';
import { fill } from './particles.js?v=1.0.0';
import { SOUL_SIZES, awakeServants } from './soulBinding.js?v=1.49.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const WORK = { DAYS: 3, FAILS: 3, EVERY: 2, DC: [13, 14], PUSH: 0.3, HOME: 1.5, KNOWN: 1.2, SELL: 1.4, MOST: 2 };
export const GRUDGE = { DAY: 2, SIGN: 40, FREEZE: 70, FROZEN: 0.2, SIGN_HOURS: 6, CHANCE: 0.1, MORE: 0.002, GOLD: 0.3, HURT: 22, SOLD: 45, SECRET: 35, TOLD: 25, AFTER: { demon: -20, watcher: -15, human: -30, angel: -100, lost: -40 } };
/** How often a soul of each size knows something, and what it is worth in 만 원. */
export const SECRET = { KNOWS: { wisp: 0.35, grudge: 0.6, great: 0.85, king: 1, god: 1 }, WORTH: { wisp: 5000, grudge: 8000, great: 12000, king: 16000, god: 20000 }, DC: 14 };

const START_HOUR = 22; // as in openWorld.js
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const pick = (list, number) => list[Math.floor(number * list.length)];
const cut = n => Math.round(n / 100) * 100;
const nameOf = id => houseOf(id).name;
const isBusy = open => open.piece !== null || Boolean(open.event) || Boolean(open.finale);
const intrigueOf = open => open.intrigue || { job: null, asked: null, grudge: {}, favour: {}, heard: [], secrets: [], sign: null, log: [] };
export const grudgeOf = (open, id) => intrigueOf(open).grudge[id] || 0;
const standing = open => HOUSES.map(h => h.id).filter(id => !open.chaebol.f[id].gone);

// ----- Work -----

/** {a} asks, {b} is hurt, {f} the company, {w} the heir, {p} the place. */
export const WORKS = {
  guard: { name: '경호', pay: 5000, path: 'human', thing: '증인',
    ask: '곧 {f}의 주인을 정하는 표결이 있습니다. 표를 쥔 노인 한 분이 {p}에 숨어 계십니다. {b} 쪽에서도 찾고 있습니다. 먼저 찾아서, 표결까지 살아 계시게 해 주십시오.',
    steps: [{ stat: 'SNS', text: '{p}에서 표를 쥔 노인이 숨은 곳을 찾는다.', win: '커튼이 반 뼘 열려 있는 창이 하나 있다. 문을 세 번 두드리자 안에서 네 번 두드린다. 노인은 신발을 신은 채 앉아 있다.', lose: '문을 두드리자 발소리가 뒷문으로 멀어진다. 누구든 믿지 않기로 한 사람이다.' },
      { stat: 'VIT', text: '{p}에서 노인을 데려가려는 사람들을 막아선다.', win: '당신은 계단 한가운데에 선다. 세 사람이 올라오다 멈춘다. 한참 서로를 본다. 먼저 돌아선 것은 그쪽이다. 노인이 등 뒤에서 긴 숨을 쉰다.', lose: '어깨가 벽에 부딪힌다. 노인은 옥상으로 달아났다. 아직 잡히지는 않았다.' }] },
  steal: { name: '문서', pay: 7000, path: 'watcher', thing: '장부',
    ask: '{b:이} {f}의 진짜 장부를 숨겼습니다. {p} 어딘가에 지점 금고가 있습니다. 표결 전에 그 장부만 우리 손에 들어오면 됩니다. 다치는 사람은 없었으면 합니다.',
    steps: [{ stat: 'INF', text: '{p}에서 금고를 맡은 사람에게 말을 붙인다.', win: '“저는 열쇠만 갖고 있어요. 무슨 열쇠인지는 안 알려 주더라고요.” 그 사람은 월급이 석 달 밀렸다. 열쇠 모양을 손바닥에 그려 준다.', lose: '그 사람은 웃으며 대답한다. 웃는 동안 발로 비상벨을 찾고 있다.' },
      { stat: 'AGI', text: '{p}의 금고에서 장부를 꺼내 온다.', win: '금고 안에는 장부가 두 권 있다. 같은 날짜, 다른 숫자. 당신은 얇은 쪽을 품에 넣는다. 복도의 불이 하나씩 켜질 때 당신은 이미 길 건너에 있다.', lose: '손잡이를 돌리는 순간 어디선가 전화가 울린다. 아무도 받지 않는 전화가 계속 울린다.' }] },
  heir: { name: '증언', pay: 9000, path: 'human', thing: '유언장',
    ask: '회장님이 쓰러지기 전에 쓴 유언장이 있습니다. {w}의 이름이 적힌 진짜입니다. 받아 적은 간병인이 {p}으로 숨었습니다. 유언장을 찾아 {w:을} 도와주십시오.',
    steps: [{ stat: 'SNS', text: '{p}에서 유언장을 받아 적은 간병인을 찾는다.', win: '빨래 사이에 병원 이름이 찍힌 수건이 한 장 걸려 있다. 간병인은 당신을 보고 울기 시작한다. 겁이 나서가 아니라, 드디어 누가 왔다고 한다.', lose: '그런 사람은 어제 떠났다고 한다. 방에는 아직 따뜻한 찻잔이 있다.' },
      { stat: 'INF', text: '{p}에서 간병인을 설득해 유언장을 받는다.', win: '“돈 때문이 아니에요. 마지막에 손을 잡고 부탁하셨어요.” 봉투에는 떨리는 글씨가 두 줄 있다. 당신은 읽지 않고 품에 넣는다.', lose: '간병인이 고개를 젓는다. 그 집 사람들은 모두 처음에는 다정했다고 한다.' }] },
  debt: { name: '차용증', pay: 6000, path: 'watcher', thing: '차용증',
    ask: '{b}에 진 빚이 있습니다. 이자를 세 번 고쳐 쓴 계약입니다. 고치기 전의 차용증이 {p}의 공증 사무실에 남아 있습니다. 그것만 있으면 갚지 않아도 될 돈입니다.',
    steps: [{ stat: 'INF', text: '{p}에서 문을 닫은 공증 사무실의 주인을 만난다.', win: '주인은 의자를 거꾸로 놓고 앉아 있다. “세 번 고쳤지. 세 번 다 내 도장이었어.” 그는 서랍의 번호를 말해 주고 창밖을 본다.', lose: '주인은 귀가 먹은 척한다. 당신이 돌아서자 누군가에게 전화를 건다.' },
      { stat: 'AGI', text: '{p}의 사무실 서랍에서 차용증을 꺼낸다.', win: '서랍은 이중 바닥이다. 누렇게 뜬 종이에 처음 숫자가 적혀 있다. 지금 숫자의 삼분의 일이다.', lose: '서랍이 비어 있다. 먼지의 모양만 종이만 한 네모로 남아 있다. 다른 서랍으로 옮긴 것이다.' }] },
  smear: { name: '증거', pay: 3500, path: 'watcher', thing: '사진',
    ask: '{b:이} 난민촌에 보낸 상자를 보신 적 있습니까. 절반은 비어 있습니다. {p}에 그 상자를 나르던 사람이 있습니다. 사진 한 장이면 됩니다.',
    steps: [{ stat: 'SNS', text: '{p}에서 빈 상자가 쌓인 창고를 찾는다.', win: '바퀴 자국이 얕다. 무거운 것을 실은 차가 아니다. 자국을 따라가자 상자가 천장까지 쌓인 창고가 나온다.', lose: '창고마다 자물쇠가 같다. 하나를 여는 동안 다른 하나에서 불이 꺼진다.' },
      { stat: 'AGI', text: '{p}의 창고에 들어가 빈 상자를 찍는다.', win: '상자를 하나 연다. 비어 있다. 또 하나. 비어 있다. 셔터 소리가 창고 안에서 크게 울린다. 사진 속 상자에는 ‘희망’이라고 적혀 있다.', lose: '손전등 불빛이 당신을 지나갔다가 되돌아온다. 당신은 상자 뒤에서 숨을 참는다.' }] }
};
const wordsOf = job => ({ a: nameOf(job.client), b: nameOf(job.target), f: FIRMS[job.firm]?.name || '', w: job.who || '', p: job.place });
export const workText = (job, text) => fill(text, wordsOf(job));

/** What is at stake among the houses today: [{ kind, client, target, … }]. */
function stakesOf(open) {
  const c = open.chaebol;
  const ids = standing(open);
  const tie = (a, b) => c.ties[[a, b].sort().join('|')];
  const low = {}; // The worst enemy of each house still standing
  for (const [key, n] of Object.entries(c.ties)) {
    const [a, b] = key.split('|');
    if (c.f[a].gone || c.f[b].gone) continue;
    for (const [x, y] of [[a, b], [b, a]]) if (!low[x] || n < low[x].n) low[x] = { id: y, n };
  }
  const worst = id => low[id]?.id;
  const list = c.bids.flatMap(b => [{ kind: 'guard', client: b.from, target: b.by, firm: b.firm }, { kind: 'steal', client: b.by, target: b.from, firm: b.firm }]);
  if (c.quarrel && worst(c.quarrel.house)) c.f[c.quarrel.house].heirs.forEach((who, heir) => list.push({ kind: 'heir', client: c.quarrel.house, target: worst(c.quarrel.house), who, heir }));
  for (const d of c.debts) list.push({ kind: 'debt', client: d.to, target: d.from });
  for (const id of ids) if (worst(id) && tie(id, worst(id)) < -20) list.push({ kind: 'smear', client: id, target: worst(id) });
  return list;
}
const RANK = { heir: 0, guard: 1, steal: 1, debt: 2, smear: 3 };
const isAlive = (open, job) => {
  const c = open.chaebol;
  if (c.f[job.client].gone || c.f[job.target].gone) return false;
  return job.kind === 'smear' || (job.kind === 'heir' ? c.quarrel?.house === job.client : job.kind === 'debt' ? c.debts.some(d => d.to === job.client && d.from === job.target)
    : c.bids.some(b => b.firm === job.firm && (job.kind === 'guard' ? b.from : b.by) === job.client));
};

/** What the houses ask of the player in these two days, in this city. `spots` are its places. */
export function offersFrom(state, city, spots) {
  const { open } = state.story;
  const it = intrigueOf(open);
  const period = Math.floor(dayOf(open) / WORK.EVERY);
  if (!open.chaebol || isBusy(open) || it.job || it.asked === period) return [];
  const number = name => seeded(open.seed, codeOf(`work-${period}-${city}-${name}`));
  const places = spots.filter(s => !s.safe && !s.isNest && !s.gate && s.faction !== 'market');
  if (!places.length) return [];
  const isFar = s => Number(countryOf(houseOf(s.client).city) !== countryOf(city)); // Those of this country call first
  const seen = new Set();
  // A small house of another part of the world does not know the player
  const isStrange = s => houseOf(s.client).small && regionOf(houseOf(s.client).city) !== regionOf(city);
  return stakesOf(open).filter(s => grudgeOf(open, s.client) < GRUDGE.SIGN && !isStrange(s))
    .map(s => ({ s, key: [s.kind, s.client, s.target, s.firm || s.heir || ''].join('/') }))
    .sort((x, y) => RANK[x.s.kind] - RANK[y.s.kind] || isFar(x.s) - isFar(y.s) || number(x.key) - number(y.key))
    .filter(({ s }) => { const stake = s.firm || s.kind + s.client; return !seen.has(stake) && seen.add(stake); }) // Not both sides of one quarrel at once
    .slice(0, WORK.MOST).map(({ s, key }) => {
      const place = pick(places, number(`place-${key}`));
      const pay = cut(WORKS[s.kind].pay * (0.8 + number(`pay-${key}`) * 0.5) * (houseOf(s.client).city === city ? WORK.HOME : 1) * ((it.favour[s.client] || 0) >= 2 ? WORK.KNOWN : 1));
      return { ...s, id: key, spot: place.id, place: place.name, pay };
    });
}

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const act = (how, more = {}) => ({ type: 'house', how, ...more });
export const takeWork = offer => ({ ...plain, act: act('take', { id: offer.id }), text: `${fill('{a}의 일을 맡는다.', wordsOf(offer))} (${WORKS[offer.kind].name})` });
export const jobNow = state => (state.story?.open ? intrigueOf(state.story.open).job : null);
export const sellPay = job => cut(job.pay * WORK.SELL);
const daysLeft = (open, job) => Math.max(0, job.until - dayOf(open));

/** What can be done about the work here: a step, or giving the thing to somebody. */
export function workChoices(state, spot) {
  const job = jobNow(state);
  const { open } = state.story;
  if (!job || isBusy(open)) return [];
  const thing = WORKS[job.kind].thing;
  if (job.has) return [
    { ...plain, act: act('bring'), text: workText(job, `${thing === '증인' ? '노인을' : fill('{t:을}', { t: thing })} {a}에 넘긴다.`), note: 'pay' },
    { ...plain, path: 'demon', act: act('sell'), text: workText(job, `등을 돌려, ${thing === '증인' ? '노인을' : fill('{t:을}', { t: thing })} {b}에 판다.`), note: 'sell' },
    { ...plain, path: 'angel', act: act('press'), text: `${thing === '증인' ? '노인을 기자 앞에 앉힌다.' : `${fill('{t:을}', { t: thing })} 신문사에 보낸다.`} 돈은 받지 않는다.`, note: 'press' }
  ];
  if (spot.id !== job.spot) return [];
  const step = WORKS[job.kind].steps[job.step];
  return [{ ...plain, roll: true, path: WORKS[job.kind].path, stat: step.stat, dc: WORK.DC[job.step], act: act('step'), text: workText(job, step.text), note: `${nameOf(job.client)}의 일 · ${daysLeft(open, job)}일 남음` }];
}

// ----- What the dead know -----

/** {b} is the house. Told by a soul, in its own way. */
export const SECRETS = [
  { name: '두 번째 장부', text: '“{b}의 금고에는 장부가 두 권 있어요. 한 권은 보여 주는 것, 한 권은 태우는 것. 태우는 일을 제가 했습니다. 한 장을 남겼고요.”' },
  { name: '무너진 공사장', text: '“{b}의 공사장이 무너진 날, 사람이 안에 있다고 세 번 말했어요. 전화를 받은 사람은 알았다고 했습니다. 그 전화의 녹음이 있어요.”' },
  { name: '바뀐 유언', text: '“{b}의 전 총수가 마지막으로 부른 이름은 지금 앉아 있는 사람이 아니었어요. 저는 그 방의 간호사였습니다.”' },
  { name: '가라앉힌 배', text: '“{b}의 배는 폭풍에 가라앉은 게 아닙니다. 보험을 든 다음 날, 바닥의 마개를 뽑으라고 했어요. 저는 그 배에 타고 있었습니다.”' },
  { name: '가짜 약', text: '“{b}에서 보낸 약은 설탕이었어요. 알고도 나누어 주었습니다. 상자에 찍힌 번호를 아직 외우고 있어요.”' },
  { name: '게이트의 계약', text: '“{b}의 지하에서 게이트 저쪽과 악수하는 걸 보았어요. 계약서에는 사람 수가 적혀 있었습니다. 저도 그 숫자 가운데 하나였어요.”' },
  { name: '사라진 기자', text: '“{b:을} 쓰던 기사가 있었어요. 다 썼는데 실리지 않았습니다. 원고는 제 책상 밑에 붙여 두었고요. 아무도 책상은 옮기지 않더군요.”' },
  { name: '산 증인', text: '“그 일의 증인은 저 하나가 아니에요. {b:은} 한 사람을 놓쳤습니다. 이름과 사는 곳을 알려 드릴게요. 그 사람은 아직 매일 밤 불을 켜 놓고 자요.”' }
];
const soulsHere = state => awakeServants(state).filter(s => !intrigueOf(state.story.open).heard.includes(s.id));
/** Whether this soul knows of a house, and what: always the same. */
export function secretOf(open, soul) {
  const number = name => seeded(open.seed, codeOf(`secret-${soul.id}-${name}`));
  if (!soul.foe && number('knows') >= SECRET.KNOWS[soul.size]) return null;
  const secret = Math.floor(number('what') * SECRETS.length);
  return { house: pick(standing(open).filter(id => !houseOf(id).small), number('house')), secret, soul: soul.name, pay: cut(SECRET.WORTH[soul.size] * (0.9 + number('worth') * 0.3)) };
}

const USES = {
  sell: { path: 'demon', roll: true, stat: 'INF', dc: SECRET.DC },
  tell: { path: 'angel', roll: false },
  hush: { path: 'watcher', roll: false }
};
/** The acts from the book of the houses, checked anew: 'take', 'ask', 'sell' | 'tell' | 'hush' with a secret. Null when it cannot be done. */
export function houseAct(state, how, id, spots, city) {
  const { open } = state.story;
  if (!open.chaebol || isBusy(open)) return null;
  if (how === 'take') { const offer = offersFrom(state, city, spots).find(o => o.id === id); return offer ? takeWork(offer) : null; }
  if (how === 'ask') { const soul = soulsHere(state).find(s => s.id === id); return soul ? { ...plain, act: act('ask', { id }), text: `${fill('{n}에게 재벌에 대해 아는 것을 묻는다.', { n: soul.name })}` } : null; }
  const known = intrigueOf(open).secrets.find(s => s.id === id);
  if (!USES[how] || !known || open.chaebol.f[known.house].gone) return null;
  const b = nameOf(known.house);
  const text = { sell: '{b}에 전화를 걸어, 입을 다무는 값을 부른다.', tell: '{b}의 비밀을 세상에 알린다. 돈은 받지 않는다.', hush: '{b}에 아는 것을 한 줄만 적어 보낸다. 나를 건드리지 말라고.' }[how];
  return { ...plain, ...USES[how], act: act(`secret-${how}`, { id }), text: fill(text, { b }) };
}

// ----- What it brings -----

/** The author's version of an act and what it does. Everything is checked again here. */
export function judgeHouse(state, wanted, success, spot, spots) {
  const { open } = state.story;
  const no = { tell: '지금은 할 수 없는 일이다. 전화는 신호만 간다.', fx: { hours: 0 } };
  if (!open.chaebol) return no;
  const repOf = (id, by) => (houseOf(id).faction ? { [houseOf(id).faction]: by } : {});
  if (wanted.how === 'take') {
    const offer = offersFrom(state, spot.city, spots).find(o => o.id === wanted.id);
    if (!offer) return { ...no, tell: '전화를 받은 사람이 말한다. “그 일은 이미 다른 분이 맡으셨습니다.”' };
    return { tell: `모르는 번호에서 전화가 온다. “${workText(offer, WORKS[offer.kind].ask)}” 금액을 말하는 목소리에 망설임이 없다. “${WORK.DAYS}일 안에요. 우리는 만난 적 없는 겁니다.”`, fx: { hours: 1, house: { take: offer } } };
  }
  if (wanted.how === 'ask') {
    const soul = soulsHere(state).find(s => s.id === wanted.id);
    if (!soul) return no;
    const known = secretOf(open, soul);
    return known ? { tell: `경전의 글자가 천천히 떠오른다. ${soul.name}의 목소리다. ${fill(SECRETS[known.secret].text, { b: nameOf(known.house) })}`, fx: { hours: 1, house: { heard: soul.id, secret: known } } }
      : { tell: `${fill('{n:은}', { n: soul.name })} 오래 생각한다. “저는 그런 집 문 앞에도 가 본 적이 없어요.” 그 말이 조금 부러워하는 것처럼 들린다.`, fx: { hours: 1, house: { heard: soul.id } } };
  }
  if (wanted.how.startsWith('secret-')) {
    const how = wanted.how.slice(7);
    if (!houseAct(state, how, wanted.id, spots, spot.city)) return no;
    const known = intrigueOf(open).secrets.find(s => s.id === wanted.id);
    const id = known.house;
    const words = { b: nameOf(id) };
    const used = { used: known.id };
    if (how === 'hush') return { tell: fill('봉투에는 종이 한 장, 종이에는 한 줄. 다음 날 아침, 길 건너에 서 있던 차가 보이지 않는다. {b:은} 당신을 잊기로 했다. 잊는 데에는 이유가 필요했을 것이다.', words), fx: { hours: 1, house: { ...used, grudge: { [id]: -100 }, note: fill('{b}의 비밀로 원한을 덮었다', words) } } };
    if (how === 'tell') return { tell: fill('신문은 하루 늦게 나온다. 면을 바꾸느라 그랬다고 한다. {b} 본사 앞에 꽃이 놓인다. 꽃에는 이름들이 적혀 있다. 이름을 불러 줄 사람이 이제야 생긴 것이다.', words), fx: { hours: 2, rep: repOf(id, -8), deed: { text: fill('{b:이} 묻어 둔 일을 세상에 알렸다', words), good: 2 }, house: { ...used, nudge: [{ kind: 'blow', house: id, fame: -18, cash: -6 }], grudge: { [id]: GRUDGE.TOLD }, note: fill('{b}의 비밀을 세상에 알렸다', words) } } };
    return success ? { tell: fill('전화기 너머가 조용해진다. 한참 뒤, 다른 목소리가 받는다. “계좌 번호를 불러 주십시오.” 돈은 한 시간 만에 들어온다. {b:은} 돈을 보낼 때도, 사람을 보낼 때도 빠르다.', words), fx: { hours: 2, gold: known.pay, rep: repOf(id, -8), house: { ...used, nudge: [{ kind: 'blow', house: id, fame: 0, cash: -1 }], grudge: { [id]: GRUDGE.SECRET }, note: fill('{b}에게서 입을 다무는 값을 받았다', words) } } }
      : { tell: fill('“아, 그 일이요.” 웃는 소리가 난다. “증거는 어젯밤에 태웠습니다. 알려 주셔서 감사합니다.” 전화가 끊긴다. {b:은} 이제 당신의 이름을 안다.', words), fx: { hours: 2, rep: repOf(id, -8), house: { ...used, grudge: { [id]: GRUDGE.SECRET }, note: fill('{b:을} 협박하다 실패했다', words) } } };
  }
  const choice = workChoices(state, spot).find(c => c.act.how === wanted.how);
  const job = jobNow(state);
  if (!choice) return no;
  const say = text => workText(job, text);
  if (wanted.how === 'step') {
    const step = WORKS[job.kind].steps[job.step];
    if (success) return { tell: say(step.win), fx: { hours: 2, house: job.step ? { has: true } : { step: true } } };
    const isOver = job.fails + 1 >= WORK.FAILS;
    return { tell: `${step.lose}${isOver ? '\n\n전화가 온다. “다른 분께 맡기겠습니다.” 그것으로 끝이다.' : ''}`, fx: { hours: 2, heat: job.step, house: isOver ? { over: true } : { failed: true } } };
  }
  /** What the thing does in the hands of the one who gets it. */
  const effect = isSold => ({
    guard: [{ kind: 'bid', firm: job.firm, push: isSold ? WORK.PUSH : -WORK.PUSH }], steal: [{ kind: 'bid', firm: job.firm, push: isSold ? -WORK.PUSH : WORK.PUSH }],
    heir: [{ kind: 'heir', house: job.client, index: isSold ? 1 - job.heir : job.heir }],
    debt: isSold ? [{ kind: 'blow', house: job.client, fame: -6, cash: -5 }] : [{ kind: 'debt', to: job.client, from: job.target }],
    smear: [{ kind: 'blow', house: isSold ? job.client : job.target, fame: -14, cash: -3 }]
  })[job.kind];
  if (wanted.how === 'bring') return { tell: say('검은 차가 한 대 서고, 창문이 손 하나만큼 열린다. {a}의 사람은 고맙다는 말 대신 금액을 다시 말한다. 약속한 그대로다. 멀어지는 차의 번호판은 비어 있다.'),
    fx: { hours: 1, gold: job.pay, rep: repOf(job.client, 6), house: { done: true, nudge: effect(false), grudge: { [job.target]: GRUDGE.HURT, [job.client]: -15 }, favour: job.client, note: say(`{a}의 일을 해냈다 (${WORKS[job.kind].name})`) } } };
  if (wanted.how === 'sell') return { tell: say('{b}의 사람은 놀라지 않는다. “기다리고 있었습니다.” 약속보다 많은 돈이 들어온다. 그날 밤 {a}의 번호로 전화가 온다. 받지 않아도 누구인지 안다.'),
    fx: { hours: 1, gold: sellPay(job), rep: repOf(job.client, -10), house: { done: true, nudge: effect(true), grudge: { [job.client]: GRUDGE.SOLD }, note: say('{a:을} 배신하고 {b}에 팔았다') } } };
  return { tell: say('다음 날 신문 첫 면에 두 이름이 나란히 실린다. {a:과} {b}. 가판대의 신문이 아침에 다 팔린다. 당신의 통장에는 아무것도 들어오지 않는다. 가판대 주인이 말한다. “누군지 몰라도, 속이 다 시원하네.”'),
    fx: { hours: 1, deed: { text: say('{a:과} {b}의 더러운 싸움을 세상에 알렸다'), good: 2 }, house: { done: true, nudge: [{ kind: 'blow', house: job.client, fame: -8, cash: 0 }, { kind: 'blow', house: job.target, fame: -8, cash: 0 }], grudge: { [job.client]: GRUDGE.TOLD, [job.target]: GRUDGE.HURT }, note: say('{a:과} {b}의 싸움을 신문에 보냈다') } } };
}

// ----- Those who are sent -----

/** The people of each house. */
export const MEN = {
  novaren: '하얀 우산을 든 사람들이 비도 오지 않는데 길을 막는다. 우산마다 연구소의 이름이 작게 적혀 있다. “검사만 받으시면 됩니다.”',
  shirohane: '골목 양 끝에 하얀 벽이 소리 없이 올라온다. 벽 앞에 선 사람이 두 손을 모은다. “실례합니다. 여기서 나가시는 길은 하나입니다.”',
  morwick: '회색 양복이 서류 가방을 연다. 안에는 당신의 이름이 적힌 계약서가 있다. 서명은 이미 되어 있다. 당신의 글씨로. “갚으실 날이 오늘입니다.”',
  greyhorn: '지붕 위에서 붉은 점 하나가 내려와 당신의 가슴에 멈춘다. 앞에 선 용병이 껌을 씹는다. “움직이면 비싸집니다. 서로.”',
  manjo: '젖은 밧줄 냄새가 난다. 어깨에 닻을 새긴 사람들이 말없이 원을 좁힌다. 바다는 여기서 먼데, 그들의 신발은 모두 젖어 있다.',
  nujair: '거리의 불이 한꺼번에 꺼진다. 한 사람의 손바닥에서 푸른 돌이 켜진다. “가문에서 인사를 전하랍니다. 밝은 곳에서는 못 할 인사라서요.”',
  rantapur: '구급차가 사이렌 없이 선다. 하얀 옷 두 사람이 들것을 내린다. 들것은 비어 있다. “환자분 성함이 맞으시죠?” 그들은 당신의 이름을 안다.',
  montecerro: '트럭이 길을 가로로 막는다. 챙 넓은 모자를 쓴 사람이 천천히 내린다. 낫은 오래 갈아서 얇다. “수확철이라 바쁩니다. 빨리 끝내지요.”',
  seokryeong: '골목 앞뒤로 공사 중 표지판이 놓인다. 안전모를 쓴 사람들이 삽을 들고 천천히 걸어온다. 바닥에는 이미 분필로 사람 하나 크기의 네모가 그려져 있다. “여기 곧 메울 겁니다.”',
  heukmoru: '휴대전화의 신호가 사라진다. 가로등도, 신호등도, 멀리 있는 간판도 하나씩 꺼진다. 검은 장갑을 낀 사람이 작은 기계를 주머니에 넣는다. “십 분이면 됩니다. 십 분 동안은 아무도 모릅니다.”',
  neoul: '쇠사슬 끄는 소리가 먼저 온다. 용접 자국이 팔에 가득한 사람들이 길을 막는다. 가운데 선 사람이 모자를 벗어 인사한다. “배 한 척 값을 물게 하셨더군요. 저희 식구가 삼백 명입니다.”',
  datsaejang: '배송 트럭 세 대가 나란히 선다. 상자가 하나 내려진다. 받는 사람 칸에 당신의 이름이 있다. 상자는 비어 있고, 사람이 들어갈 만큼 크다. “서명해 주시겠어요?”',
  bongsudae: '카메라의 붉은 불이 하나 켜진다. 또 하나. 골목 양쪽에서 렌즈가 당신을 본다. 마이크를 든 사람이 웃는다. “내일 첫 기사 제목은 정해졌습니다. 내용만 만들면 됩니다.”',
  eunchimdang: '소독약 냄새가 난다. 하얀 장갑을 낀 사람들이 소리 없이 다가선다. 손가락 사이에서 긴 은침이 빛난다. “움직이지 않으시면 아프지 않습니다. 저희는 그 점을 자랑으로 여깁니다.”',
  ssaldok: '됫박을 든 노인이 길 한가운데 앉아 있다. 뒤에 선 사람들이 자루를 편다. 노인이 됫박을 뒤집어 바닥을 두드린다. “꾸어 간 것은 한 되인데, 갚을 것은 한 말이올시다.”',
  nurukjae: '길에 장독이 줄지어 놓여 있다. 앞치마를 두른 사람들이 뚜껑을 하나씩 연다. 독 하나는 비어 있다. “밥값을 못 하게 하셨으니, 품으로 갚으셔야지요.” 말투는 끝까지 다정하다.',
  horanggasi: '등에 가시 무늬를 새긴 각성자 넷이 네 방향에서 걸어온다. 걸음이 똑같다. 맨 앞사람이 시계를 본다. “계약 시간은 오 분입니다. 저희는 늦은 적이 없습니다.”',
  waldenhor: '쇠를 두드리는 소리가 일정하게 다가온다. 어깨가 문보다 넓은 사람들이 망치를 들고 줄을 맞춰 선다. 망치마다 날짜가 찍혀 있다. 오늘 날짜다. “새 물건을 처음 쓰는 날입니다.”',
  orbeline: '향수 냄새가 먼저 온다. 흰 장갑을 낀 사람이 당신의 어깨너비를 눈으로 잰다. 뒤에 선 사람이 검은 옷 한 벌을 펼친다. 상복이다. “치수는 맞을 겁니다. 저희는 틀리지 않으니까요.”',
  montalbeni: '골목의 석상이 어제는 셋이었다. 오늘은 다섯이다. 두 개가 고개를 든다. 돌가루를 뒤집어쓴 사람들이 끌을 꺼낸다. “가만히 계시면 오래 남게 해 드리겠습니다.”',
  lunzel: '회색 외투를 입은 사람이 작은 열쇠를 내민다. 번호가 적혀 있다. 당신의 생일이다. “선생님 이름으로 금고를 하나 비워 두었습니다. 크기는 넉넉합니다. 들어가 보시겠습니까.”',
  volkovar: '입김이 하얗게 언다. 이 도시는 그렇게 춥지 않은데도. 털모자를 쓴 사람들이 말없이 원을 좁힌다. 한 사람이 가스 밸브를 돌리는 손짓을 한다. “집에 난방은 잘됩니까?”',
  sarven: '찻잔이 하나 앞에 놓인다. 언제 놓였는지 모른다. 맞은편에 앉은 사람이 저울을 꺼내 한쪽에 동전을 올린다. 다른 쪽은 비어 있다. “값을 정하러 왔습니다. 흥정은 한 번만 합니다.”',
  merhari: '당신의 이름이 적힌 탑승권을 든 사람들이 길을 막는다. 돌아오는 편은 적혀 있지 않다. “탑승 시간이 지났습니다.” 뒤에 선 두 사람이 큰 여행 가방의 지퍼를 연다. 가방은 비어 있다.',
  lanshou: '무언가 아주 작은 것이 귓가를 지나간다. 벌레가 아니다. 흰 옷을 입은 사람이 손바닥만 한 화면을 본다. 화면 속에는 당신의 뒷모습이 있다. “열두 대가 떠 있습니다. 지금 숨을 참으셨군요.”',
  stellowin: '조명이 켜진다. 한밤의 골목이 대낮처럼 밝다. 의자에 앉은 사람이 확성기를 든다. “이 장면은 한 번에 갑니다.” 칼을 든 배우들이 걸어 나온다. 칼은 소품이 아니다.',
  quintlo: '모퉁이를 돌자 사람들이 이미 서 있다. 되돌아가자 거기에도 서 있다. 안경을 쓴 사람이 시계를 보고 고개를 끄덕인다. “구십사 퍼센트로 이 길이었습니다. 다음에 무엇을 하실지도 적혀 있고요.”',
  obsir: '휴대전화가 울린다. 받자 앞에 선 사람의 입 모양과 목소리가 겹친다. “끊지 마십시오. 이 동네에서 되는 전화는 지금 그것 하나입니다.” 뒤에서 시멘트 차가 천천히 돌아간다.',
  nkosar: '전화기에 돈이 들어왔다는 알림이 뜬다. 곧 빠져나갔다는 알림이 뜬다. 다시 들어오고, 다시 빠져나간다. 밝은 색 옷을 입은 사람들이 웃으며 다가온다. “잔액이 모자라십니다. 그래서 저희가 왔지요.”',
  karrustone: '땅이 짧게 울린다. 머리에 등을 단 사람들이 맨홀에서 하나씩 올라온다. 얼굴이 검고 눈만 희다. 맨 앞사람이 곡괭이로 바닥을 두 번 두드린다. 밑에서 두 번 대답한다. “같이 내려가시죠.”'
};
const SIGNS = '길 건너에 같은 차가 사흘째 서 있다. 창문은 검고, 시동은 꺼진 적이 없다. 번호판 밑에 {b}의 작은 표식이 있다.';
const FROZEN = '현금 인출기가 카드를 삼키고 돌려주지 않는다. 은행 직원이 화면을 보다가 고개를 든다. “{b}에서 요청이… 아닙니다. 확인 중이라고만 말씀드릴게요.”';
const MEN_WAYS = [
  { path: 'demon', stat: 'PWR', duel: true, text: '맨 앞에 선 사람부터 쓰러뜨린다.', win: '맨 앞사람이 무릎을 꿇는다. 뒤에 선 사람들이 서로를 본다. 보수를 다시 계산하는 얼굴이다. 하나씩 물러난다.', lose: '맨 앞사람은 쓰러지지 않는다. 옆에서 온 것이 당신의 갈비뼈를 때린다.' },
  { path: 'watcher', stat: 'AGI', text: '사람 많은 쪽으로 뛰어들어 사라진다.', win: '시장, 지하도, 다시 시장. 모자를 하나 사서 쓴다. 그들이 당신의 옆을 지나간다. 한 사람이 “죄송합니다” 하고 어깨를 비킨다.', lose: '막다른 길이다. 이 동네 지도를 그들이 더 오래 보았다.' },
  { path: 'human', stat: 'INF', text: '{b:이} 당신들도 언제 버릴지 묻는다.', win: '아무도 대답하지 않는다. 한 사람이 헛기침을 한다. “…못 찾은 걸로 하죠.” 그들은 왔던 길로 돌아간다. 빈손으로 돌아가는 값은 그들이 치를 것이다.', lose: '“그런 말 많이 들었습니다.” 그들은 웃지도 않는다. 원이 한 걸음 좁아진다.' }
];
/** Whom a small house sends: it has no people of its own for this. {b} is the house. */
const HIRED = [
  '모르는 번호로 문자가 온다. ‘뒤를 보세요.’ 뒤에는 서로 처음 보는 듯한 사람 넷이 서 있다. 한 사람이 종이를 꺼내 이름을 읽는다. 틀리게 읽는다. “{b}에서 부탁받았습니다. 저희도 오늘 처음 만났고요.”',
  '식당의 옆자리 사람들이 한꺼번에 일어난다. 음식은 손도 대지 않았다. 한 사람이 당신의 계산서까지 집어 든다. “{b}에서 냈습니다. 그러니 이제 나가시지요.”',
  '길 건너에서 노인이 손을 흔든다. 반가운 얼굴이다. 가까이 갈수록 노인의 뒤에 사람이 늘어난다. “{b}의 회장입니다. 작은 집이라 직접 왔습니다.”',
  '트럭의 짐칸에서 사람들이 내린다. 작업복에 {b}의 이름이 수놓여 있다. 어제까지 물건을 나르던 손이다. 맨 앞사람이 미안한 얼굴로 쇠파이프를 고쳐 쥔다. “월급이 걸려 있어서요.”'
];
export const menText = house => MEN[house] || fill(pick(HIRED, seeded(1, codeOf(house))), { b: nameOf(house) });
/** Whether they step out in this turn. Never before the player could see them waiting. */
export function areMenSent(state, number) {
  const { open } = state.story;
  const { sign } = intrigueOf(open);
  return Boolean(sign) && open.hours - sign.hours >= GRUDGE.SIGN_HOURS && number < GRUDGE.CHANCE + GRUDGE.MORE * grudgeOf(open, sign.house);
}
export function menEvent(state) {
  const { house } = intrigueOf(state.story.open).sign;
  const more = Math.floor((grudgeOf(state.story.open, house) - GRUDGE.SIGN) / 20);
  const b = nameOf(house);
  return {
    type: 'houseMen', house, title: `${b}의 사람들`, text: menText(house), habit: 'hold',
    men: { name: `${b}의 해결사`, role: '재벌이 보낸 사람', voice: '예의 바르고 서두르지 않는다', goal: `${b}의 손해를 돌려받는다`, stats: { PWR: 13 + more, AGI: 12 + more, VIT: 13 + more, ARC: 11, SNS: 13, INF: 11 } },
    ways: [...MEN_WAYS.map(w => ({ ...w, text: fill(w.text, { b }), dc: 13 + more })),
      { path: 'angel', easy: true, settle: true, text: `가진 돈의 ${Math.round(GRUDGE.GOLD * 100)}%를 내고 끝내자고 한다.`, win: '맨 앞사람이 전화를 한 통 건다. 오래 걸리지 않는다. “회장님께서 받으셨답니다.” 그들은 돈을 세지 않는다. 고개를 숙이고 길을 연다.', lose: '' }]
  };
}
export function judgeMen(state, { way, path, success }) {
  const { house } = state.story.open.event;
  const loses = { gold: -Math.ceil(state.gold * GRUDGE.GOLD) };
  if (way?.settle) return { ...loses, house: { grudge: { [house]: GRUDGE.AFTER.angel }, men: true } };
  if (!success) return { ...loses, house: { grudge: { [house]: GRUDGE.AFTER.lost }, men: true } };
  return { house: { grudge: { [house]: GRUDGE.AFTER[path] ?? GRUDGE.AFTER.watcher }, men: true }, ...(path === 'demon' ? { heat: 1 } : {}) };
}

// ----- After the turn -----

/** The work, the secrets and the grudges after a turn. Changes `after`; returns { deltas, text }. */
export function settleIntrigue(before, after, { verdict }) {
  const deltas = [];
  const texts = [];
  const { open } = after.story;
  if (verdict?.kind !== 'open' || !open?.chaebol) return { deltas, text: '' };
  const did = verdict.fx.house || {};
  const badge = (label, kind) => deltas.push({ label, kind });
  const it = open.intrigue = structuredClone(intrigueOf(open));
  const day = dayOf(open);
  const wasDay = dayOf(before.story.open);

  if (did.take) {
    const { pay, ...offer } = did.take;
    it.job = { ...offer, pay, step: 0, fails: 0, has: false, until: day + WORK.DAYS };
    it.asked = Math.floor(wasDay / WORK.EVERY);
    nudge(open, { kind: 'hold', job: it.job, until: it.job.until });
    badge(`${nameOf(offer.client)}의 일을 맡음 · ${WORK.DAYS}일 안에`, 'div');
  } else if (it.job) {
    if (did.step) { it.job.step = 1; badge('재벌의 일 1/3', 'pos'); }
    if (did.failed) it.job.fails += 1;
    if (did.has) { it.job.has = true; badge(`${fill('{t:을}', { t: WORKS[it.job.kind].thing })} 손에 넣음 · 누구에게 줄지 정하기`, 'pos'); }
    if (did.over) badge(`${nameOf(it.job.client)}의 일을 그르침`, 'neg');
    if (did.done) badge('재벌의 일을 끝냄', 'div');
    if (did.done || did.over) it.job = null;
    else if (day > it.job.until || !isAlive(open, it.job)) { badge(`${nameOf(it.job.client)}의 일, ${day > it.job.until ? '날짜를 넘김' : '이미 끝난 싸움이 됨'}`, 'neg'); it.job = null; }
  }
  for (const change of did.nudge || []) nudge(open, change);
  if (did.favour) it.favour[did.favour] = (it.favour[did.favour] || 0) + 1;
  if (did.heard) it.heard = [...it.heard, did.heard].slice(-60);
  if (did.secret) { it.secrets = [...it.secrets, { ...did.secret, id: `s${it.heard.length}-${day}` }]; badge(`알아낸 비밀: ${nameOf(did.secret.house)}, ${SECRETS[did.secret.secret].name}`, 'pos'); }
  if (did.used) it.secrets = it.secrets.filter(s => s.id !== did.used);
  if (did.note) it.log = [...it.log, { day: wasDay, text: did.note }].slice(-30);

  // Grudges: they fade a little every day, and what was done adds to them
  for (const id of Object.keys(it.grudge)) it.grudge[id] = Math.max(0, it.grudge[id] - Math.max(0, day - wasDay) * GRUDGE.DAY);
  for (const [id, by] of Object.entries(did.grudge || {})) {
    const was = it.grudge[id] || 0;
    it.grudge[id] = Math.max(0, Math.min(100, was + by));
    if (it.grudge[id] !== was) badge(`${nameOf(id)}의 원한 ${it.grudge[id]}`, by > 0 ? 'neg' : 'pos');
  }
  for (const id of Object.keys(it.grudge)) if (!it.grudge[id] || open.chaebol.f[id].gone) delete it.grudge[id];
  it.secrets = it.secrets.filter(s => !open.chaebol.f[s.house].gone);
  if (did.men) it.sign = null; // The next ones have to be seen first, too
  if (it.sign && (it.grudge[it.sign.house] || 0) < GRUDGE.SIGN) { it.sign = null; badge('길 건너의 차가 떠났다', 'pos'); }
  const angry = Object.keys(it.grudge).sort((a, b) => it.grudge[b] - it.grudge[a])[0];
  if (!it.sign && !did.men && !open.event && angry && it.grudge[angry] >= GRUDGE.SIGN) {
    it.sign = { house: angry, hours: open.hours };
    texts.push(`── 길 건너의 차 ──\n\n${fill(SIGNS, { b: nameOf(angry) })}`);
    badge(`${nameOf(angry)}에서 사람을 보냈다`, 'neg');
  }
  if (angry && it.grudge[angry] >= GRUDGE.FREEZE && it.frozen !== angry) {
    it.frozen = angry;
    const lost = Math.ceil(after.gold * GRUDGE.FROZEN);
    after.gold -= lost;
    texts.push(`── 묶인 계좌 ──\n\n${fill(FROZEN, { b: nameOf(angry) })}`);
    if (lost) badge('계좌 일부가 묶였다', 'neg');
  } else if (it.frozen && (it.grudge[it.frozen] || 0) < GRUDGE.SIGN) it.frozen = null;
  return { deltas, text: texts.join('\n\n') };
}

/** A day has gone by on the clock of the real world: anger cools a little. */
export function fadeGrudge(open) {
  if (open.intrigue?.grudge) open.intrigue = { ...open.intrigue, grudge: Object.fromEntries(Object.entries(open.intrigue.grudge).map(([id, n]) => [id, Math.max(0, n - GRUDGE.DAY)])) };
}

// ----- For the screen, the notebook and the AI -----

export function intrigueStatus(state) {
  const { open } = state.story;
  const it = intrigueOf(open);
  const { job } = it;
  return {
    job: job && { id: `house-${job.id}`, title: `${nameOf(job.client)}의 일 · ${WORKS[job.kind].name}`, step: job.has ? '손에 넣은 것을 누구에게 줄지 정한다' : workText(job, WORKS[job.kind].steps[job.step].text), at: `${job.has ? '어디서나' : job.place} · ${daysLeft(open, job)}일 남음`, done: job.has ? 2 : job.step, of: 3, pay: job.pay },
    grudge: Object.entries(it.grudge).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, name: nameOf(id), grudge: Math.round(n) })), sign: it.sign && nameOf(it.sign.house),
    secrets: it.secrets.map(s => ({ ...s, name: SECRETS[s.secret].name, text: fill(SECRETS[s.secret].text, { b: nameOf(s.house) }), house: nameOf(s.house) })),
    souls: open.chaebol && !isBusy(open) ? soulsHere(state).map(s => ({ id: s.id, name: s.name, size: SOUL_SIZES[s.size].name })) : [], log: it.log
  };
}

/** Tells the AI of the work and of those who wait, so that neither is settled by it. */
export function intrigueDirective(state) {
  if (!state.story?.open?.chaebol) return '';
  const { sign } = intrigueOf(state.story.open);
  const job = jobNow(state);
  return [
    job ? `주인공은 ${nameOf(job.client)}의 은밀한 일(${WORKS[job.kind].name})을 맡았다. 상대는 ${nameOf(job.target)}이다. ${job.has ? `${WORKS[job.kind].thing}은(는) 주인공의 손에 있다. 누구에게 넘기는 장면은 쓰지 마라.` : `${WORKS[job.kind].thing}은(는) 아직 찾지 못했다.`}` : '',
    sign ? `${nameOf(sign.house)}에서 보낸 차가 멀리서 주인공을 지켜본다. 스치는 정도로만 비치고 덤비거나 붙잡히는 장면은 쓰지 마라. 시스템이 따로 보여 준다.` : ''
  ].filter(Boolean).join(' ');
}
export const houseWorkOf = (state, houseId) => ({ grudge: Math.round(grudgeOf(state.story.open, houseId)), favour: intrigueOf(state.story.open).favour[houseId] || 0 });
