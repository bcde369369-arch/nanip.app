// The nine schools and the beggars (구파일방). Unlike the five houses they take people in: the player passes a trial, learns one way to fight and rises by what is done.
// Each keeps one key of the oldest seal. The keys walk off one after another; whoever brings one home reads one line of what was really sealed.
// Rules only, no AI. Among the powers they are like all others (factionMind.js). `open.schools` =
// { since, next, mine: null | { id, day, merit, worked, read }, stolen: null | id, met: { id: day }, rest: { id: day }, keys: { id: { gone, c, who, known, held, sold, told } }, safe: { id: day }, lines: [ids], all }.
import { CITIES, cityNamed, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { SPOTS } from './earthStory.js?v=1.8.0';
import { KEEPERS, KEEPER_LEAVE, RANKS, RANKS_OF, SCHOOLS, SCHOOL_IDS, SCHOOL_WORDS } from './schoolStory.js?v=1.1.0';
import { sway } from './livingFactions.js?v=1.16.0';
import { fill, withParticle } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export { SCHOOLS, SCHOOL_IDS };
/** The schools whose crest is painted: how it is called and what it shows. assets/crest/<id>.webp for the story, assets/map/<id>.webp for the map. */
export const CRESTS = {
  sorim: { name: '소림', words: '금강저 뒤로 해가 뜬다' },
  mudang: { name: '무당파', words: '검은 쪽에도 흰 점이 하나 있다' },
  hwasan: { name: '화산파', words: '꽃이 지기 전에 칼이 먼저 닿는다' },
  ami: { name: '아미파', words: '한 방울이면 살린다. 값은 나중에 묻는다' },
  gonryun: { name: '곤륜파', words: '문은 어느 쪽으로 열리는지 말하지 않는다' },
  haenam: { name: '해남파', words: '물 높이를 적은 금이 천장보다 높다' },
  gaebang: { name: '개방', words: '방주가 앉는 자리가 곧 본거지다' },
  gongdong: { name: '공동파', words: '겉은 멀쩡한데 뒤의 바위가 모래다' },
  cheongseong: { name: '청성파', words: '바람이 없는데 부적 한 장이 흔들린다' },
  jeomchang: { name: '점창파', words: '보이지 않는 곳에서 칼이 온다' }
};
export const SCHOOL = {
  FROM: 4, FIRST: 7, GAP: [9, 16], SAFE: 60, KNOWN: 10, // The first day; days until the first key, between two, how long one that came home stays, and until they learn who holds it
  STEPS: [0, 30, 80, 160, 280], WORK: 12, TRIED: 3, BEAST: 20, SMALL: 6, OTHER_WAY: -8, HOME: 60, AWAY_KEY: 25, RIVAL: -5, // What a step needs, and what brings it
  STEAL_DC: 16, PRICE: 50, SOLD: 5000, NEWS: 0.24, CLASH: 0.09, REACH: 1200, NEAR: 0.5, SAID: 14, STIR: 0.05, STIRS: 2, ALL: 15
};
/** What each way to fight gives on the first, second and third level. */
export const GIVES = {
  sorim: [0.7, 0.6, 0.5], mudang: [2, 3, 4], hwasan: [1, 2, 3], ami: [8, 14, 20], gonryun: [0.7, 0.5, 0.3],
  gongdong: [2, 3, 4], cheongseong: [2, 3, 4], jeomchang: [1, 1, 2], haenam: [1, 2, 3], gaebang: [1, 2, 3]
};
export const PORTS = new Set(['부산', '인천', '울산', '제주', '강릉', '속초', '군산', '목포', '여수', '포항', '창원', '통영', '울릉도', '도쿄', '오사카', '후쿠오카', '오키나와', '상하이', '광저우', '홍콩', '타이베이', '가오슝', '호찌민', '다낭', '푸껫', '싱가포르', '뭄바이', '시드니', '뉴욕', '로스앤젤레스', '샌프란시스코', '리스본', '바르셀로나', '나폴리', '이스탄불', '베네치아', '아테네', '리우데자네이루', '케이프타운', '아바나', '마이애미', '시애틀', '밴쿠버', '호놀룰루', '두바이', '알렉산드리아', '마르세유', '암스테르담', '함부르크', '코펜하겐', '헬싱키', '스톡홀름', '오슬로', '더블린', '리버풀', '블라디보스토크', '마닐라', '자카르타', '발리', '오클랜드', '멜버른', '부에노스아이레스', '리마', '마카오', '니스', '두브로브니크', '산토리니', '발레타', '베르겐', '트롬쇠', '레이캬비크', '보스턴', '칸쿤', '나소', '몬테카를로', '세부', '코타키나발루', '말레', '콜롬보', '베이루트', '텔아비브', '제다', '도하', '카라치', '오데사', '예테보리', '산토도밍고', '킹스턴', '몬테비데오', '카사블랑카', '다카르', '아크라', '라고스', '아비장', '몸바사', '잔지바르', '퍼스', '웰링턴', '수바', '원산', '포르투', '탈린', '리가']);

const START_HOUR = 22;
const dayOf = open => Math.floor((START_HOUR + open.hours) / 24) + 1;
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 41);
const chance = (open, name) => seeded(open.seed, codeOf(`school-${name}`));
const cityNow = open => getCity(open.spot.split(':')[0]) || cityNamed(SPOTS.find(s => s.id === open.spot)?.city || '대구');
const pick = (list, number) => list[Math.floor(number * list.length)];
export const schoolSeat = id => `${SCHOOLS[id].city}:school-${id}`;
export const seatHere = spot => SCHOOL_IDS.find(id => schoolSeat(id) === spot?.id) || null;
const nameOfRank = (id, n) => (RANKS_OF[id] || RANKS)[n];
const rankOf = merit => SCHOOL.STEPS.filter(s => merit >= s).length - 1;
const wordsOf = (id, more = {}) => ({ s: SCHOOLS[id].name, h: SCHOOLS[id].head, k: SCHOOLS[id].key.thing, l: SCHOOLS[id].key.line, t: SCHOOLS[id].stance, ...more });

/** The way to fight the player carries: { id, level (0 to 2), stolen } or null. */
export function wayOf(state) {
  const all = state.story?.open?.schools;
  if (all?.mine) return { id: all.mine.id, level: [0, 0, 1, 1, 2][rankOf(all.mine.merit)], stolen: false };
  return all?.stolen ? { id: all.stolen, level: 0, stolen: true } : null;
}
/** What it adds to a roll, with the reason: { label, by } or null. `theirs` and `mine` are the abilities that meet. */
export function schoolHelp(state, { stat, act = null, theirs = null, mine = null }) {
  const way = wayOf(state);
  if (!way) return null;
  const { open } = state.story;
  const { id, level } = way;
  const { event } = open;
  const by = GIVES[id][level];
  const isHurt = state.hp < (state.maxHp || 100) / 2;
  const works = {
    mudang: event && (event.tries > 0 || isHurt), hwasan: event && !event.tries && ['PWR', 'AGI'].includes(stat), gongdong: theirs !== null && theirs > mine,
    cheongseong: act?.type === 'search' || Boolean(event?.wraith), jeomchang: stat === 'SNS', haenam: event && PORTS.has(cityNow(open).name),
    gaebang: stat === 'INF' && ['talk', 'join', 'event'].includes(act?.type)
  };
  if (id === 'gonryun') return stat === 'ARC' ? { label: '접힌 걸음', by: 1 + Number(level === 2) } : null;
  return works[id] ? { label: SCHOOLS[id].art, by } : null;
}
/** A wound as this way to fight takes it: { hp, label }. */
export function schoolWound(state, hp) {
  const way = wayOf(state);
  if (!way || hp >= 0) return { hp, label: '' };
  const { event } = state.story.open;
  if (way.id === 'sorim') return { hp: Math.min(-1, Math.round(hp * GIVES.sorim[way.level])), label: '쇠북 몸: 상처가 얕다' };
  if (way.id === 'jeomchang' && event && !event.tries) return { hp: 0, label: '먼 칼: 닿기 전에 물러났다' };
  return { hp, label: '' };
}
/** How much of the hours and the fare of a journey is left. */
export function schoolTrip(state) {
  const way = wayOf(state);
  return way?.id === 'gonryun' ? { hours: 0.5, cost: GIVES.gonryun[way.level] } : null;
}
/** Health that comes back after a fight won. */
export const schoolHeal = state => { const way = wayOf(state); return way?.id === 'ami' ? GIVES.ami[way.level] : 0; };

/** They open their gates. Changes `state`; returns the line for the news. */
export function raiseSchools(state, day) {
  const { open } = state.story;
  open.schools = { since: day, next: day + SCHOOL.FIRST, mine: null, stolen: null, met: {}, rest: {}, keys: {}, safe: {}, lines: [], all: 0 };
  for (const id of SCHOOL_IDS) {
    if (!state.factions.some(f => f.id === id)) state.factions.push({ id, name: SCHOOLS[id].name, rep: 0 });
    if (!open.made.some(m => m.id === schoolSeat(id))) open.made.push({ id: schoolSeat(id), city: SCHOOLS[id].city, name: SCHOOLS[id].place, faction: id, danger: 1, made: true, guest: true, desc: SCHOOLS[id].desc });
  }
  return { c: null, t: SCHOOL_WORDS.risen, b: true };
}

/** One day. Returns lines for the news: [{ c, t, b }]. */
export function schoolDay(state, day, { isFought = () => false } = {}) {
  const { open } = state.story;
  const all = open.schools;
  const luck = what => chance(open, `${what}-${day}`);
  const news = [];
  const free = CITIES.filter(c => !isFought(c.id));
  if (day >= all.next) {
    const left = SCHOOL_IDS.filter(id => !all.keys[id] && day >= (all.safe[id] || 0));
    all.next = day + SCHOOL.GAP[0] + Math.floor(luck('gap') * (SCHOOL.GAP[1] - SCHOOL.GAP[0] + 1));
    if (left.length) {
      const id = pick(left, luck('key'));
      const from = cityNow(open); // The first one, and many after it, within reach of the player
      const near = free.filter(c => distanceKm(from, c) < SCHOOL.REACH);
      const round = near.length > 3 && (all.first === undefined || luck('far') < SCHOOL.NEAR) ? near : free;
      all.first ??= id;
      all.keys[id] = { gone: day, c: pick(round.filter(c => c.id !== SCHOOLS[id].city), luck('where')).id, who: pick(KEEPERS, luck('who')).id };
      news.push({ c: SCHOOLS[id].city, t: SCHOOLS[id].key.gone, b: true });
      if (Object.keys(all.keys).length === SCHOOL_IDS.length && !all.all) {
        all.all = day;
        for (const b of open.wilds?.list || []) if (b.name) b.p = Math.min(100, b.p + SCHOOL.ALL);
        news.push({ c: null, t: SCHOOL_WORDS.allGone, b: true });
      }
    }
  }
  for (const [id, k] of Object.entries(all.keys)) {
    if (k.held && !k.told && day - k.held >= SCHOOL.KNOWN) { k.told = day; rep(state, id, -20); news.push({ c: SCHOOLS[id].city, t: fill(SCHOOL_WORDS.known, wordsOf(id)), b: true, near: true }); }
  }
  const stirred = (open.wilds?.list || []).filter(b => b.name); // What lies below stirs them, more with every key that is gone
  if (stirred.length && luck('stir') < Object.keys(all.keys).length * SCHOOL.STIR) { const b = pick(stirred, luck('stirred')); b.p = Math.min(100, b.p + SCHOOL.STIRS); }
  const id = pick(SCHOOL_IDS, luck('news'));
  const c = pick(free, luck('city'));
  /** Nothing is told twice within a few weeks. */
  const tell = (key, line) => { if ((all.said ||= []).includes(key)) return; all.said = [...all.said, key].slice(-SCHOOL.SAID); news.push(line); };
  if (luck('clash') < SCHOOL.CLASH) {
    const won = luck('won') < 0.5;
    sway(open, SCHOOLS[id].rival, won ? -2 : 1);
    tell(`${id}-c${Number(won)}`, { c: SCHOOLS[id].city, t: fill(SCHOOLS[id].clash[won ? 0 : 1], { c: c.name }) });
  } else if (luck('work') < SCHOOL.NEWS) {
    const which = Number(luck('which') >= 0.5);
    const at = id === 'haenam' ? pick(free.filter(x => PORTS.has(x.name)), luck('city')) : c;
    tell(`${id}-${which}`, { c: at.id, t: fill(SCHOOLS[id].news[which], { c: at.name }) });
  }
  return news;
}

function rep(state, id, by) {
  const f = state.factions.find(x => x.id === id);
  if (!f) return [];
  const was = f.rep;
  f.rep = Math.max(-100, Math.min(100, was + by));
  return f.rep === was ? [] : [{ label: `${SCHOOLS[id].name} ${f.rep > was ? '+' : ''}${f.rep - was}`, kind: f.rep > was ? 'pos' : 'neg' }];
}
const repOf = (state, id) => state.factions.find(f => f.id === id)?.rep || 0;

// ----- At the gate -----

const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };
const HAND = { sorim: 'angel', mudang: 'watcher', hwasan: 'demon', ami: 'angel', gonryun: 'watcher', gongdong: 'demon', cheongseong: 'watcher', jeomchang: 'watcher', haenam: 'human', gaebang: 'human' };
const held = all => Object.keys(all.keys).filter(id => all.keys[id].held && !all.keys[id].sold);
/** The key that lies in this city and that the player has heard of. */
export const keyHere = (open, cityId) => (open.schools ? SCHOOL_IDS.find(id => { const k = open.schools.keys[id]; return k?.known && !k.held && k.c === cityId; }) || null : null);
/** One the player could look for elsewhere: { id, c } or null. */
export const keyAway = (open, cityId) => { const id = open.schools && SCHOOL_IDS.find(x => { const k = open.schools.keys[x]; return k?.known && !k.held && k.c !== cityId; }); return id ? { id, c: open.schools.keys[id].c, thing: SCHOOLS[id].key.thing } : null; };

export function schoolChoices(state, spot) {
  const { open } = state.story;
  const all = open.schools;
  if (!all || open.event || open.finale || open.piece !== null) return [];
  const day = dayOf(open);
  const list = [];
  const push = (id, how, text, note, more = {}) => list.push({ ...plain, act: { type: 'school', how, id }, text, note, ...more });
  const near = keyHere(open, spot.city);
  if (near && all.rest.key !== day) push(near, 'trace', `같은 꿈을 꾸는 사람들을 따라 ‘${SCHOOLS[near].key.thing}’의 자취를 쫓는다.`, `${SCHOOLS[near].name}의 열쇠`);
  if (spot.id === 'HK0:clan-gold') for (const id of held(all).slice(0, 1)) push(id, 'sell', fill('금서린에게 {k:을} 판다.', { k: SCHOOLS[id].key.thing }), `5천만 원 · ${SCHOOLS[id].name}의 원한을 산다`);
  const id = seatHere(spot);
  if (!id) return list;
  const s = SCHOOLS[id];
  const { mine } = all;
  const isMine = mine?.id === id;
  const key = all.keys[id];
  if (!all.met[id]) { push(id, 'meet', fill('{h:을} 만난다.', { h: s.head }), `${s.name} · 우두머리`); return list; }
  if (key?.held && !key.sold) push(id, 'back', fill('{k:을} 돌려준다.', { k: s.key.thing }), `${s.name} · 숨긴 기록 한 줄`);
  else if (key && !key.known && !key.sold) push(id, 'ask', fill('{k:이} 어디로 갔는지 묻는다.', { k: s.key.thing }), `${s.name} · 사라진 열쇠`);
  if (id === 'gaebang') { // They hear of everybody's
    const other = SCHOOL_IDS.find(x => x !== id && all.keys[x] && !all.keys[x].known && !all.keys[x].held);
    if (other && (isMine || state.gold >= SCHOOL.PRICE)) push(other, 'told', `‘${SCHOOLS[other].key.thing}’ 이야기를 들은 사람이 있는지 묻는다.`, isMine ? `${SCHOOLS[other].name}의 열쇠 · 한솥밥` : `${SCHOOLS[other].name}의 열쇠 · 술값 ${SCHOOL.PRICE}만 원`);
  }
  if (isMine) {
    const rank = rankOf(mine.merit);
    if (rank === 4 && !all.lines.includes(id) && !key) push(id, 'read', '우두머리만 읽는 글을 읽게 해 달라고 한다.', `${s.name} · 숨긴 기록 한 줄`);
    if (mine.worked !== day) { const w = s.works[day % 2]; push(id, 'work', w.text, `${s.name}의 일 · 공 ${mine.merit}${rank < 4 ? `/${SCHOOL.STEPS[rank + 1]}` : ''}`, { roll: true, path: HAND[id], stat: w.stat, dc: w.dc }); }
    push(id, 'leave', `${withParticle(s.name, '을')} 떠난다고 말한다.`, '배운 것을 모두 내려놓는다');
  } else if (repOf(state, id) > -30) {
    if (mine) push(id, 'other', '제자로 받아 달라고 한다.', `${SCHOOLS[mine.id].name}의 제자는 받지 않는다`);
    else if (all.rest[id] !== day) push(id, 'trial', s.trial.text, `${s.name} 입문 · ${s.how}`, { roll: true, path: HAND[id], stat: s.trial.stat, dc: s.trial.dc });
    if (!mine && all.stolen !== id && all.rest[id] !== day) push(id, 'steal', '제자가 되지 않고 비전을 훔쳐본다.', `훔치면 얕게 배운다 · ${s.name}의 원한을 산다`, { roll: true, path: 'demon', stat: 'AGI', dc: SCHOOL.STEAL_DC });
  }
  return list;
}

/** Where a lost key is: something holds it. `withFoe` makes the one who does. */
export function keyEvent(open, id, withFoe) {
  const keeper = KEEPERS.find(k => k.id === open.schools.keys[id].who);
  const w = wordsOf(id);
  const { k, h, ...words } = w;
  const say = text => fill(text, { ...words, k, h });
  return {
    type: 'schoolKey', school: id, title: keeper.title, text: say(keeper.text), habit: 'guard',
    foe: withFoe({ name: keeper.foe, role: '열쇠를 쥔 자', voice: '남의 말을 옮기듯 말한다', goal: '열쇠를 부른 이에게 가져간다', stats: { PWR: 14, AGI: 12, VIT: 13, ARC: 13, SNS: 13, INF: 12 } }, SCHOOLS[id].name),
    ways: [...keeper.ways.map(way => ({ ...way, text: say(way.text), win: say(way.win), lose: say(way.lose), note: `${SCHOOLS[id].name}의 열쇠 · ${k}` })), KEEPER_LEAVE]
  };
}
export const judgeKey = (event, { way, success }) => (way?.leaves ? { school: { rested: 'key' } } : success ? { school: { got: event.school } } : { school: { slipped: event.school }, thrown: true });

/** What is done at the gate: { tell, fx }. Changes nothing. */
export function judgeSchool(state, act, success, spot) {
  const { open } = state.story;
  if (!schoolChoices(state, spot).some(c => c.act.how === act.how && c.act.id === act.id)) return { tell: '지금 여기서 할 수 있는 일이 아니다. 문지기가 말없이 빗자루질을 한다.', fx: {} };
  const s = SCHOOLS[act.id];
  const w = wordsOf(act.id, { c: open.schools.keys[act.id] ? getCity(open.schools.keys[act.id].c).name : '' });
  const say = text => fill(text, w);
  const does = (tell, school, more = {}) => ({ tell, fx: { school, ...more } });
  switch (act.how) {
    case 'trace': return { tell: SCHOOL_WORDS.trace, fx: { keyOf: act.id } };
    case 'meet': return does(s.meet, { meet: act.id });
    case 'other': return { tell: SCHOOL_WORDS.other, fx: {} };
    case 'trial': return success ? does(`${s.trial.win}\n\n${fill(SCHOOL_WORDS.joined, { s: s.name, r: nameOfRank(act.id, 0), a: s.art, w: s.style })}`, { join: act.id }) : does(s.trial.lose, { rest: act.id });
    case 'steal': return success ? does(SCHOOL_WORDS.steal.win, { steal: act.id }, { deed: { text: `${s.name}의 비전을 훔쳤다`, good: -1 } }) : does(SCHOOL_WORDS.steal.lose, { caught: act.id });
    case 'work': { const work = s.works[dayOf(open) % 2]; return does(success ? work.win : work.lose, { worked: success }); }
    case 'leave': return does(SCHOOL_WORDS.leave, { leave: true });
    case 'ask': return does(say(SCHOOL_WORDS.ask), { known: act.id });
    case 'told': return does(say(SCHOOL_WORDS.told), { known: act.id }, open.schools.mine?.id === 'gaebang' ? {} : { gold: -SCHOOL.PRICE });
    case 'back': return does(say(SCHOOL_WORDS.back), { back: act.id }, { stability: 4, deed: { text: `${s.name}의 열쇠를 돌려주었다`, good: 2 } });
    case 'sell': return does(say(SCHOOL_WORDS.sold), { sell: act.id }, { gold: SCHOOL.SOLD, stability: -4, deed: { text: `${s.name}의 열쇠를 팔았다`, good: -2 } });
    default: return does(say(SCHOOL_WORDS.read), { read: act.id });
  }
}

/** The crest of a school that was met or joined in this turn, as a picture for the story, or null. */
export function crestNews(before, after) {
  const [was, now] = [before, after].map(s => s.story?.open?.schools);
  if (!now) return null;
  const joined = now.mine && now.mine.id !== was?.mine?.id ? now.mine.id : null;
  const id = [joined, ...Object.keys(now.met).filter(x => !was?.met[x])].find(x => CRESTS[x]);
  return id ? { src: `/assets/crest/${id}.webp?v=2`, name: `${CRESTS[id].name}의 문장`, words: id === joined ? `${SCHOOL_WORDS.crest} · ${CRESTS[id].words}` : CRESTS[id].words } : null;
}

/** Carries it out. Changes `state`; returns { deltas, texts }. */
export function schoolAfter(state, did, day) {
  const { open } = state.story;
  const all = open.schools;
  const deltas = [];
  const texts = [];
  if (!all) return { deltas, texts };
  const badge = (label, kind = 'pos') => deltas.push({ label, kind });
  const merit = by => {
    const { mine } = all;
    if (!mine) return;
    const before = rankOf(mine.merit);
    const was = mine.merit;
    mine.merit = Math.max(SCHOOL.STEPS[before], mine.merit + by); // A step once reached is kept
    if (mine.merit !== was) badge(`${SCHOOLS[mine.id].name}의 공 ${mine.merit > was ? '+' : ''}${mine.merit - was}`, mine.merit > was ? 'pos' : 'neg');
    const now = rankOf(mine.merit);
    if (now > before) { badge(`${SCHOOLS[mine.id].name} ${nameOfRank(mine.id, now)}`); texts.push(fill(SCHOOL_WORDS.up, { s: SCHOOLS[mine.id].name, r: nameOfRank(mine.id, now) })); }
  };
  if (did.meet) { all.met[did.meet] = day; deltas.push(...rep(state, did.meet, 5)); }
  if (did.rest) all.rest[did.rest] = day;
  if (did.rested) all.rest.key = day;
  if (did.join) {
    Object.assign(all, { mine: { id: did.join, day, merit: 0, worked: 0 }, stolen: null });
    badge(`${SCHOOLS[did.join].name} 입문 · ${SCHOOLS[did.join].style}`);
    deltas.push(...rep(state, did.join, 20));
    const rival = state.factions.find(f => f.id === SCHOOLS[did.join].rival);
    if (rival) { rival.rep = Math.max(-100, rival.rep - 8); badge(`${rival.name} -8`, 'neg'); }
  }
  if (did.steal) { all.stolen = did.steal; badge(`훔쳐 배운 ‘${SCHOOLS[did.steal].art}’ · ${SCHOOLS[did.steal].how}`); deltas.push(...rep(state, did.steal, -45)); }
  if (did.caught) { all.rest[did.caught] = day; deltas.push(...rep(state, did.caught, -15)); }
  if (did.worked !== undefined && all.mine) { all.mine.worked = day; if (did.worked) deltas.push(...rep(state, all.mine.id, 2)); merit(did.worked ? SCHOOL.WORK : SCHOOL.TRIED); }
  if (did.leave && all.mine) { const { id } = all.mine; all.mine = null; all.rest[id] = day; badge(`${SCHOOLS[id].name}에서 나왔다`, 'neg'); deltas.push(...rep(state, id, -30)); }
  if (did.known && all.keys[did.known]) all.keys[did.known].known = day;
  if (did.got && all.keys[did.got]) { all.keys[did.got].held = day; badge(`${SCHOOLS[did.got].key.thing} · ${SCHOOLS[did.got].name}의 열쇠`); }
  if (did.slipped && all.keys[did.slipped]) { // It walks on
    const key = all.keys[did.slipped];
    Object.assign(key, { c: pick(CITIES.filter(c => c.id !== key.c), chance(open, `walk-${did.slipped}-${day}`)).id, known: 0 });
    badge('열쇠가 다른 도시로 옮겨 갔다', 'neg');
  }
  const learn = id => { if (!all.lines.includes(id)) { all.lines.push(id); badge(`최초의 봉인 기록 ${all.lines.length}/${SCHOOL_IDS.length}`, 'div'); } };
  if (did.back && all.keys[did.back]) {
    delete all.keys[did.back];
    all.safe[did.back] = day + SCHOOL.SAFE;
    deltas.push(...rep(state, did.back, 30));
    learn(did.back);
    merit(all.mine?.id === did.back ? SCHOOL.HOME : SCHOOL.AWAY_KEY);
  }
  if (did.sell && all.keys[did.sell]) { all.keys[did.sell].sold = day; deltas.push(...rep(state, did.sell, -60)); if (all.mine?.id === did.sell) { all.mine = null; badge(`${SCHOOLS[did.sell].name}에서 쫓겨났다`, 'neg'); } }
  if (did.read) learn(did.read);
  if (did.helped && all.mine && SCHOOLS[all.mine.id].rival === did.helped) merit(SCHOOL.RIVAL);
  if (did.beast && all.mine) {
    const { spares } = SCHOOLS[all.mine.id];
    const isTheirs = !spares || !did.beast.bloody; // Those who kill do not mind how
    if (did.beast.isNamed) texts.push(fill(SCHOOL_WORDS[isTheirs ? (spares ? 'spared' : 'slain') : 'strayed'], wordsOf(all.mine.id, { b: did.beast.name })));
    merit(isTheirs ? (did.beast.isNamed ? SCHOOL.BEAST : SCHOOL.SMALL) : did.beast.isNamed ? SCHOOL.OTHER_WAY : 0);
  }
  return { deltas, texts };
}

/** For the notebook, the news and the engine page, or null. */
export function schoolStatus(state) {
  const { open } = state.story;
  const all = open?.schools;
  if (!all) return null;
  const { mine } = all;
  const rank = mine && rankOf(mine.merit);
  const way = wayOf(state);
  return {
    mine: mine ? { id: mine.id, name: SCHOOLS[mine.id].name, rank: nameOfRank(mine.id, rank), merit: mine.merit, next: rank < 4 ? SCHOOL.STEPS[rank + 1] : null, art: SCHOOLS[mine.id].art, how: SCHOOLS[mine.id].how, level: way.level + 1 } : null,
    stolen: way?.stolen ? { name: SCHOOLS[way.id].name, art: SCHOOLS[way.id].art, how: SCHOOLS[way.id].how } : null,
    list: SCHOOL_IDS.map(id => {
      const k = all.keys[id];
      return { id, name: SCHOOLS[id].name, city: getCity(SCHOOLS[id].city).name, c: SCHOOLS[id].city, place: SCHOOLS[id].place, head: SCHOOLS[id].head, style: SCHOOLS[id].style, how: SCHOOLS[id].how, stance: SCHOOLS[id].stance, rep: repOf(state, id), met: Boolean(all.met[id]),
        key: !k ? '' : k.sold ? `${SCHOOLS[id].key.thing}: 당신이 팔았다` : k.held ? `${SCHOOLS[id].key.thing}: 당신이 갖고 있다` : k.known ? `${SCHOOLS[id].key.thing}: ${getCity(k.c).name}에 있다고 한다` : `${SCHOOLS[id].key.thing}: 사라졌다` };
    }),
    lost: Object.keys(all.keys).length, lines: SCHOOL_IDS.filter(id => all.lines.includes(id)).map(id => ({ name: SCHOOLS[id].name, text: SCHOOLS[id].key.line })), of: SCHOOL_IDS.length
  };
}
/** What the AI has to know. */
export function schoolLine(state, cityId) {
  const way = wayOf(state);
  const { open } = state.story;
  if (!open.schools) return '';
  const near = SCHOOL_IDS.filter(id => SCHOOLS[id].city === cityId);
  const { mine } = open.schools;
  return [
    way ? `주인공은 ${mine ? `${SCHOOLS[way.id].name}의 ${nameOfRank(way.id, rankOf(mine.merit))}다` : `${SCHOOLS[way.id].name}의 비전을 훔쳐 배웠다. 그 문파 사람이 알아보면 숨기거나 달아난다`}. 싸울 때는 ‘${SCHOOLS[way.id].style}’으로 움직인다(${SCHOOLS[way.id].how}). 기술 이름을 외치지 말고 몸의 움직임으로만 보인다. 계급이 오르고 내리는 일은 시스템이 정한다.` : '',
    near.length ? `이 도시에 있는 문파: ${near.map(id => `${SCHOOLS[id].place}(${SCHOOLS[id].about})`).join(' / ')}. 이 장면과 이어질 때만 사람들의 말이나 스치는 제자로 비친다.` : ''
  ].filter(Boolean).join('\n');
}
