// Those who stand at the head of the powers and of the great houses: a sign, a death, two who want the chair, and a new head, or a power that breaks in two.
// `open.heads` = { f: { power: { name, role, since } }, plot: { id, day, stage, foe, how, a, b } | null, last, houses, count, used: [names], born: [{ id, name, about, city, of, head }] }.
// Rules only: everything follows from the seed and the day. The head of those who took the daughter does not die before that story is over.
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';

/** Days of the game: a real week has 28. `CHANCE`: a day, once `GAP` days have gone by. */
export const HEADS = { FROM: 8, GAP: 9, CHANCE: 0.09, DEATH: 2, CLAIM: 1, UNREST: 2, END: 3, SPLITS: 3, HOUSE_GAP: 16, HOUSE_CHANCE: 0.05, HEIRS_AFTER: 90 };
const words = text => text.split('|');
const people = (first, last, isGlued = false) => ({ first: words(first), last: words(last), isGlued });
const KIN = {
  cult: { name: '시그룬', role: '새벽교단의 어머니', ...people('흰 손의|첫 종의|맨발의|재를 쓴|새벽을 본|등불의|노래하는|눈 감은', '라그닐|아스타|요한네|벨리사|엘리안|오딜|힐데|마테아|소렌|이르사') },
  agency: { name: '권도현', role: '균열대책본부장', ...people('문|주|엄|차|노|변|탁|연', '태경|인혁|유라|세명|지언|상규|미현|도원|영서|재문', true) },
  clan: { name: '백청운', role: '청산회 장문인', ...people('모용|서문|당|남궁|팽|제갈|황보|단', '란|혁|소연|휘|지운|무결|설하|청|비월|산하', true) },
  market: { name: '자이드', role: '붉은 시장의 저울 주인', ...people('두 손가락|말 없는|외눈|웃는|빚 없는|세 번 판|새벽의|유리병', '라시드|유안|카밀|베르|소화|마놀로|제넵|피오|탄유|로사') },
  demon: { name: '이자크', role: '마계의 대사', ...people('일곱 혀의|거울 없는|재의|붉은 인장의|거꾸로 웃는|긴 손가락의|서명하는|촛농의', '벨로나|모르딘|자렌트|아스비엘|라케시|오르페나|두마|셀릭|카론드|이베트') },
  keeper: { name: '인티', role: '문지기들의 맏이', ...people('등대의|우물의|종지기|눈먼|책장의|고갯마루의|열쇠 없는|눈길의', '이트라|노엔|사미|할단|우르미|테오하|다와|케이코|루멘|온') }
};
const POSTS = ['오래된 부관', '금고지기', '호위대장', '첫째 제자', '의심받는 심복', '돌아온 옛사람', '젊은 서기', '남쪽 지부의 주인'];
const SPLIT_NAMES = { cult: ['저녁교단', '재의 교단', '맨발의 형제들'], agency: ['균열감시단', '회색 본부', '제2대책반'], clan: ['북청산', '청산 유문', '검은 청산'], market: ['푸른 시장', '빚 없는 시장', '새벽 난전'], demon: ['마계 망명정부', '붉은 인장회', '서명하지 않은 자들'], keeper: ['문을 여는 자들', '열쇠 없는 자들', '등대 사람들'] };

const SAY = {
  sign: ['{r} {k:이} 사흘째 보이지 않는다. {n:은} 감기라고 한다. 아무도 믿지 않는다.', '{r} {k}의 방에 밤새 불이 켜져 있다. 의사가 들어갔다가 말없이 나왔다.', '{n}의 회의에 빈 의자가 하나 있었다. 가장 큰 의자다.', '{r} {k:이} 음식을 먼저 먹어 볼 사람을 구한다고 한다.'],
  killed: ['{r} {k:이} 죽었다. 탁자 위에 {f}의 표식이 놓여 있다. 일부러 두고 간 것이다.', '{r} {k}의 차가 다리 위에서 멈췄다. 운전하던 사람은 {f}의 사람이었다. 열한 해를 숨어 있었다.', '{f}에서 보낸 꽃이 {r} {k}의 방에 있었다. 아침에 향기를 맡은 사람은 {k} 하나다.'],
  betrayed: ['{r} {k:이} 죽었다. 문은 안에서 잠겨 있었고, 열쇠를 가진 사람은 {n}에 둘뿐이다.', '{r} {k:이} 잔을 들고 고맙다고 말했다. 따라 준 사람은 같은 {n}의 사람이다. 그 잔이 마지막이었다.', '{n}의 회의가 삼십 분 일찍 끝났다. 모두 나왔고, {r} {k}만 나오지 않았다.'],
  faded: ['{r} {k:이} 숨을 거두었다. 마지막 말은 이름 하나였다. 들은 사람은 그 이름을 말하지 않는다.', '{r} {k:이} 의자에 앉은 채 식어 있었다. 손에 쓰다 만 편지가 있다. 받을 사람의 이름이 비어 있다.'],
  claim: ['{n}의 문이 두 개가 되었다. 앞문에는 {q} {a:이}, 뒷문에는 {w} {b:이} 서 있다.', '{q} {a:이} 유언장을 꺼냈다. {w} {b:도} 유언장을 꺼냈다. {n:은} 둘 다 진짜라고 한다.', '{n}의 장례식에서 향로가 엎어졌다. {q} {a:과} {w} {b:이} 같은 향로를 잡고 있었다.'],
  unrest: ['{n}의 금고가 비었다. {a:은} {b:을} 보고, {b:은} {a:을} 본다.', '{a}의 호위 셋이 하룻밤 사이에 {b}의 호위가 되었다.', '{b:이} {n}의 옛 사람들을 저녁에 불렀다. 온 사람보다 오지 않은 사람을 적는다고 한다.', '{a}의 방 창문이 깨졌다. 돌에 묶인 종이에는 날짜만 적혀 있다. 이틀 뒤다.'],
  crowned: ['{n}의 새 주인은 {a:이다}. {b:은} 가장 먼저 무릎을 꿇었다. 가장 오래 꿇고 있었다.', '{a:이} 빈 의자에 앉았다. {b:은} 문가에 서서 끝까지 앉지 않았다.', '{n}에서 {a}의 이름을 부르는 소리가 세 번 났다. {b}의 이름을 부르던 사람들도 따라 불렀다.'],
  purged: ['{n}의 새 주인은 {a:이다}. {b}의 의자는 그날 밤에 치워졌다. {b:은} 보이지 않는다.', '{b:이} 화해의 잔을 들었다. {a:은} 들지 않았다. {n}의 주인은 이제 하나다.'],
  split: ['{n:이} 갈라졌다. {b:이} 사람 절반을 데리고 걸어 나갔다. 새 문패의 글자는 {s:이다}.', '{b:이} {n}의 문패를 반으로 쪼개 절반을 가져갔다. 오늘부터 그들은 {s:이다}.'],
  slain: ['{n}의 총수 {k:이} 엘리베이터에서 내리지 못했다. 돈은 {f}에서 나왔다는 말이 돈다. {a:과} {b:이} 같은 병원에 다른 차로 왔다.', '{n}의 총수 {k:이} 탄 비행기가 닿지 않았다. 정비사는 전날 {f}에 취직했다. {a:과} {b:이} 상복을 입고 서로 다른 문으로 들어간다.', '{n}의 총수 {k:이} 만찬장에서 쓰러졌다. 옆자리는 {f}의 자리였고, 비어 있었다. 빈 의자를 {a:과} {b:이} 함께 본다.'],
  heirs: ['{n}의 총수 {k:이} 식탁에 의자 둘을 더 놓았다. {a:과} {b:이다}. 둘은 서로에게 소금을 건네지 않는다.']
};

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const pick = (list, n) => list[Math.floor(n * list.length)];
const kinOf = (all, id) => KIN[id] || KIN[all.born.find(b => b.id === id)?.root];
const blank = () => ({ f: {}, plot: null, last: 0, houses: 0, count: 0, used: [], born: [] });
/** The heads as they stand. Looking changes nothing. */
export function headsOf(open) {
  const all = open.heads || blank();
  return { ...all, f: { ...Object.fromEntries(Object.entries(KIN).map(([id, k]) => [id, { name: k.name, role: k.role, since: 1 }])), ...all.f } };
}
/** The powers that broke away from another. */
export const bornPowers = open => open.heads?.born || [];

/**
 * One day. `tools`: nameOf(id), isUp(id): stands, kept(id): may not lose its head, tie(a, b): how two feel, ids: all powers, sway(id, by), warm(a, b, by), seat(id): a city,
 * join(power): a new one enters the world; houses: { c: open.chaebol, list: [{ id, name, city }], foe(id) } or null.
 * Changes `open.heads`; returns { lines: [{ t, k, b, a, c }], dead: [{ n, r, c, w }] }.
 */
export function headsDay(open, day, tools) {
  const lines = [];
  const dead = [];
  const all = open.heads = structuredClone(headsOf(open));
  const luck = name => seeded(open.seed, codeOf(`heads-${day}-${name}`));
  const say = (kind, more, { k = 'power', b = false, a = null, c = null } = {}) => lines.push({ t: fill(pick(SAY[kind], luck(`say-${kind}`)), more), k, b, a, c });
  const named = (kin, key) => {
    for (let i = 0; ; i++) {
      const first = pick(kin.first, luck(`${key}-first-${i}`));
      const name = `${first}${kin.isGlued ? '' : ' '}${pick(kin.last, luck(`${key}-last-${i}`))}`;
      if (!all.used.includes(name) || i > 12) { all.used = [...all.used, name].slice(-60); return name; }
    }
  };
  for (const b of all.born) all.f[b.id] ||= { name: b.head, role: `${b.name}의 우두머리`, since: day };

  const claimants = id => {
    const kin = kinOf(all, id);
    const i = Math.floor(luck('post') * POSTS.length);
    return { a: { name: named(kin, 'a'), post: POSTS[i] }, b: { name: named(kin, 'b'), post: POSTS[(i + 3) % POSTS.length] } };
  };
  // The one the player brought down does not sit there again
  const lost = !all.plot && tools.beaten && KIN[tools.beaten] && all.f[tools.beaten].name === KIN[tools.beaten].name && tools.isUp(tools.beaten) ? tools.beaten : null;
  if (lost) { all.plot = { id: lost, day, stage: 1, how: 'faded', foe: null, ...claimants(lost) }; all.f[lost] = { name: '', role: KIN[lost].role, since: day }; }

  const p = all.plot;
  if (p && !tools.isUp(p.id)) all.plot = null;
  else if (p) {
    const head = all.f[p.id];
    const n = tools.nameOf(p.id);
    const seat = tools.seat(p.id);
    const f = p.foe ? tools.nameOf(p.foe) : '';
    const gone = day - p.day;
    if (p.stage === 0 && gone >= HEADS.DEATH) {
      say(p.how, { r: head.role, k: head.name, n, f }, { b: true, a: 'head', c: seat });
      dead.push({ n: head.name, r: head.role, c: seat, w: p.how === 'killed' ? `${f}의 손에` : p.how === 'betrayed' ? `${n} 안의 누군가에게` : '' });
      tools.sway(p.id, -6);
      if (p.how === 'killed') tools.warm(p.id, p.foe, -40);
      Object.assign(p, { stage: 1, day, ...claimants(p.id) });
      all.f[p.id] = { name: '', role: head.role, since: day };
    } else if (p.stage === 1 && gone >= HEADS.CLAIM) { say('claim', { n, a: p.a.name, b: p.b.name, q: p.a.post, w: p.b.post }, { b: true, c: seat }); Object.assign(p, { stage: 2, day }); }
    else if (p.stage === 2 && gone >= HEADS.UNREST) { say('unrest', { n, a: p.a.name, b: p.b.name }, { c: seat }); tools.sway(p.id, -3); Object.assign(p, { stage: 3, day }); }
    else if (p.stage === 3 && gone >= HEADS.END) {
      const [won, lost] = luck('won') < 0.5 ? [p.a, p.b] : [p.b, p.a];
      const role = KIN[p.id]?.role || `${n}의 우두머리`;
      const how = luck('end');
      const root = KIN[p.id] ? p.id : all.born.find(b => b.id === p.id)?.root;
      const free = (SPLIT_NAMES[root] || []).filter(s => !all.born.some(b => b.name === s));
      all.f[p.id] = { name: won.name, role, since: day };
      if (how < 0.3 && all.born.length < HEADS.SPLITS && free.length) {
        const name = pick(free, luck('split'));
        const id = `rift${all.born.length + 1}`;
        const city = tools.seat(p.id, 1);
        all.born.push({ id, name, root, of: p.id, city, head: lost.name, day, about: fill(`${n}에서 갈라져 나왔다. {b:을} 따라 나온 사람들이다. 옛 이름을 말하면 고개를 돌린다.`, { b: lost.name }) });
        all.f[id] = { name: lost.name, role: `${name}의 우두머리`, since: day };
        say('split', { n, a: won.name, b: lost.name, s: name }, { b: true, a: 'split', c: city });
        tools.sway(p.id, -14);
        tools.join(all.born.at(-1));
      } else {
        const isPurged = how > 0.72;
        say(isPurged ? 'purged' : 'crowned', { n, a: won.name, b: lost.name }, { b: true, a: 'crown', c: seat });
        if (isPurged) dead.push({ n: lost.name, r: `${n}의 ${lost.post}`, c: seat, w: `${won.name}에게` });
        tools.sway(p.id, isPurged ? 6 : 2);
      }
      all.plot = null;
      all.last = day;
    }
  } else if (day >= HEADS.FROM && day - all.last >= HEADS.GAP && luck('begin') < HEADS.CHANCE) {
    const list = tools.ids.filter(id => all.f[id]?.name && tools.isUp(id) && !tools.kept(id));
    const id = pick(list, luck('who'));
    if (id) {
      const foes = tools.ids.filter(x => x !== id && tools.isUp(x)).map(x => ({ x, tie: tools.tie(id, x) })).sort((a, b) => a.tie - b.tie);
      const how = foes[0]?.tie < -20 && luck('how') < 0.6 ? 'killed' : luck('how2') < 0.6 ? 'betrayed' : 'faded';
      all.plot = { id, day, stage: 0, how, foe: how === 'killed' ? foes[0].x : null, a: null, b: null };
      all.count += 1;
      say('sign', { r: all.f[id].role, k: all.f[id].name, n: tools.nameOf(id) }, { c: tools.seat(id) });
    }
  }

  // The great houses. What comes after a death is the quarrel that chaebol.js already knows
  const { c, list, foe } = tools.houses || {};
  if (c) {
    const isBusy = c.ill || c.quarrel;
    const sure = list.filter(h => !c.f[h.id].gone);
    if (!isBusy && day >= HEADS.FROM && day - all.houses >= HEADS.HOUSE_GAP && luck('house') < HEADS.HOUSE_CHANCE) {
      const h = pick(sure.filter(x => c.f[x.id].heirs.length === 2), luck('house-who'));
      const by = h && foe(h.id);
      if (by) {
        const [a, b] = c.f[h.id].heirs;
        say('slain', { n: h.name, k: c.f[h.id].head, f: by.name, a, b }, { k: 'money', b: true, a: 'head', c: h.city });
        dead.push({ n: c.f[h.id].head, r: `${h.name}의 총수`, c: h.city, w: `${by.name}의 돈으로` });
        c.quarrel = { house: h.id, day };
        by.hate();
        all.houses = day;
      }
    }
    // A house does not end with one generation: in time two more grow into it
    const bare = sure.find(h => !c.f[h.id].heirs.length && day - (c.f[h.id].since || 0) >= HEADS.HEIRS_AFTER && c.quarrel?.house !== h.id);
    if (bare && luck('heirs') < 0.4) {
      const f = c.f[bare.id];
      const family = familyOf(bare.first, f.head);
      const pool = family.isKorean ? words('서준|하영|도윤|유진|민재|소희|태오|은재|규현|다인') : words('레온|마야|오스카|이리스|율리안|노라|빅터|셀마|다리우스|에바');
      const free = pool.filter(g => !f.head.includes(g));
      const i = Math.floor(luck('heir-name') * free.length);
      f.heirs = [free[i], free[(i + 3) % free.length]].map(g => (family.isKorean ? `${family.name}${g}` : family.isFirst ? `${family.name} ${g}` : `${g} ${family.name}`));
      f.since = day;
      if (bare.isHeard) say('heirs', { n: bare.name, k: f.head, a: f.heirs[0], b: f.heirs[1] }, { k: 'money', c: bare.city });
    }
  }
  return { lines, dead };
}
/** The name a family shares, from the first head and an heir of the list, or from the head of today. */
export function familyOf(first, head) {
  const names = [first?.head, ...(first?.heirs || []), head].filter(Boolean);
  const parts = names.map(n => n.split(' '));
  if (parts.every(p => p.length === 1)) { let n = 0; while (names.every(x => x[n] === names[0][n]) && n < names[0].length - 1) n += 1; return { name: names[0].slice(0, Math.max(1, n)), isKorean: true }; }
  const last = parts[0].at(-1);
  return parts.every(p => p.at(-1) === last) ? { name: last } : { name: parts[0][0], isFirst: true };
}
/** For the window and for the AI: [{ id, name, role, since, isEmpty }]. */
export const headStatus = (open, isUp = () => true) => Object.entries(headsOf(open).f).filter(([id]) => isUp(id)).map(([id, h]) => ({ id, ...h, isEmpty: !h.name, two: open.heads?.plot?.id === id && open.heads.plot.stage >= 2 ? [open.heads.plot.a, open.heads.plot.b] : null }));
