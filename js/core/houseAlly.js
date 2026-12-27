// House Allies: the player's group joins hands with a great house. They stand together against takeovers, ask things of each other, and part.
// Trust decides everything, and the player sees it. Nobody turns on the player without days of warning.
// Pure rules on `open.venture.group`: `allies` { id: { day, trust, head, asked, gift, lent, turn } }, `plea` { house, kind, until, … }, `past` [id], `refused` { id: day }. Money is counted in 만 원.
import { CHAEBOL_RULES, FIRMS, HOUSES, houseOf } from './chaebol.js?v=1.7.0';
import { grudgeOf } from './intrigue.js?v=1.10.0';
import { moneyText } from './money.js?v=1.0.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';
import { ME } from './venture.js?v=1.12.0';

/** `KINDS`: what the promise costs, what the trade brings a day, what one help costs, and how much harder the house is to win. */
export const ALLY = {
  MOST: 2, KINDS: { small: { name: '작은 집', gift: 3000, trade: 300, help: 3000, dc: 0 }, home: { name: '우리나라 재벌', gift: 6000, trade: 600, help: 6000, dc: 2 }, wide: { name: '세계 재벌', gift: 12000, trade: 1000, help: 10000, dc: 4 } },
  DC: 14, LEAST: 8, FAVOUR: 2, FAVOUR_MOST: 4, FAMED: 25, FAMED_MOST: 2, FOE: 2, POOR: 2, RIVAL: 3, HARD: 20, BROKEN: 1, BROKEN_MOST: 3, AGAIN: 5, STIR: 10,
  START: 55, FIRM: 40, CALL: 60, CALLED: -25, VOTE: [0, 2, 3], GUARD: [0, 3, 4], INSIDE: 2,
  PLEA_DAYS: 3, PLEA_REST: 5, STRIKE: 0.15, PUSH: -0.25, LOAN_DAYS: 8, LOAN_BACK: 1.1, STRUCK: 25,
  TRUST: { guard: 20, loan: 15, strike: 12, no: -12, silent: -20, gift: 10, mend: 25, unmended: -5, heir: -15, rival: -15 },
  DRIFT: { people: 1, quiet: -1, money: -3 }, EVERY: 3, GIFT_REST: 5, COLD: 25, TURN: 3, MEND_DC: 12, BROKE: { fame: -10, grudge: 40 }, WILL: 80, TIE: -35
};
export const ALLY_HOWS = ['ally', 'plea', 'gift', 'mend', 'leave'];
const dayOf = open => Math.floor((22 + open.hours) / 24) + 1; // as in openWorld.js
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const nameOf = id => houseOf(id).name;
const kindOf = id => { const h = houseOf(id); return h.wide ? 'wide' : h.small ? 'small' : 'home'; };
export const allyKind = id => ALLY.KINDS[kindOf(id)];
const tieOf = (c, a, b) => c.ties[[a, b].sort().join('|')] ?? 0;
const groupIn = open => open.venture?.group || null;
export const alliesIn = open => Object.keys(groupIn(open)?.allies || {});
export const isAlly = (open, id) => alliesIn(open).includes(id);
const trustOf = (open, id) => groupIn(open).allies[id].trust;
/** Those who would really come: their trust is not worn out. */
const firmAllies = (open, but) => alliesIn(open).filter(id => id !== but && trustOf(open, id) >= ALLY.FIRM);
/** How much a vote, or a defence, is easier with them. `but`: the house it goes against. */
export const voteHelp = (open, but) => ALLY.VOTE[firmAllies(open, but).length];
export const guardAlly = (open, but) => ALLY.GUARD[firmAllies(open, but).length];
/** The ally that can end a raid with one call. */
export const allyToCall = (open, against) => alliesIn(open).filter(id => id !== against && trustOf(open, id) >= ALLY.CALL).sort((a, b) => trustOf(open, b) - trustOf(open, a))[0] || null;
/** The worst enemy a house has among those still standing. */
const foeOf = (c, id) => HOUSES.map(h => h.id).filter(x => x !== id && !c.f[x].gone && tieOf(c, id, x) <= ALLY.TIE).sort((a, b) => tieOf(c, id, a) - tieOf(c, id, b))[0] || null;
const isPoor = (c, id) => c.f[id].cash < (houseOf(id).small ? CHAEBOL_RULES.SMALL_POOR : CHAEBOL_RULES.POOR);
const ownsFirm = open => Object.values(open.chaebol.firms).includes(ME);

/** Whether a house would sit down at all, and what the check asks: { dc, why } or { no }. */
export function askOf(open, id) {
  const c = open.chaebol;
  const g = groupIn(open);
  if (!c || !g || !houseOf(id) || c.f[id].gone || isAlly(open, id)) return { no: '' };
  if (!ownsFirm(open)) return { no: '재벌에게서 가져온 회사가 하나는 있어야 상대해 준다' };
  if (alliesIn(open).length >= ALLY.MOST) return { no: `동맹은 ${ALLY.MOST}곳까지다` };
  if ((g.past || []).includes(id)) return { no: '한 번 깨진 약속은 다시 맺지 않는다' };
  if (g.raid?.house === id || (g.bid && c.firms[g.bid.firm] === id)) return { no: '지금 다투는 집이다' };
  if (grudgeOf(open, id) >= ALLY.HARD) return { no: '나에게 원한이 있다' };
  const wait = ALLY.AGAIN - (dayOf(open) - (g.refused?.[id] ?? -99));
  if (wait > 0) return { no: `거절당했다. ${wait}일 뒤에 다시 청할 수 있다` };
  const why = [];
  let dc = ALLY.DC + allyKind(id).dc;
  const ease = (by, text) => { if (by) { dc -= by; why.push(`${text} ${by > 0 ? '-' : '+'}${Math.abs(by)}`); } };
  ease(Math.min(ALLY.FAVOUR_MOST, (open.intrigue?.favour?.[id] || 0) * ALLY.FAVOUR), '일을 도와준 적이 있다');
  ease(Math.min(ALLY.FAMED_MOST, Math.floor(g.fame / ALLY.FAMED)), '내 그룹의 평판');
  ease(HOUSES.some(h => h.id !== id && !c.f[h.id].gone && grudgeOf(open, h.id) >= ALLY.HARD && tieOf(c, id, h.id) <= ALLY.TIE) ? ALLY.FOE : 0, '맞서는 집이 같다');
  ease(isPoor(c, id) ? ALLY.POOR : 0, '돈이 급하다');
  ease(alliesIn(open).some(x => tieOf(c, id, x) <= ALLY.TIE) ? -ALLY.RIVAL : 0, '내 동맹과 사이가 나쁘다');
  ease(-Math.min(ALLY.BROKEN_MOST, (g.broken || 0) * ALLY.BROKEN), '약속이 깨진 적이 있다');
  return { dc: Math.max(ALLY.LEAST, dc), why };
}

const PLEAS = {
  guard: { ask: '{h}의 총수가 직접 전화했다. 인사를 건너뛴다. {e:이} {f:을} 노린다고 한다. “혼자 막을 수는 있습니다. 혼자가 아니라는 것을 보이고 싶습니다.” 이틀 안에 끝날 일이다.', yes: '당신의 돈이 {f}의 주식 옆에 나란히 선다. 많은 돈은 아니다. 하지만 {e}의 사람들은 이름이 두 개인 것을 본다. {h}에서 상자가 온다. 귤이다. 열어 보니 하나도 무르지 않았다.', no: '어렵다고 한다. 전화기 너머에서 종이를 접는 소리가 난다. “알겠습니다.” {h}의 총수는 화를 내지 않는다. 그것이 조금 무섭다.', yesText: '{h}의 {f:을} 함께 막는다.', note: '{h}의 {f:을} 함께 막았다' },
  loan: { ask: '{h}에서 사람이 왔다. 앉으라고 해도 앉지 않는다. 월급날이 사흘 남았다고 한다. 얼마가 모자란지는 봉투에 적어 왔다. 봉투를 내미는 손이 봉투보다 희다.', yes: '돈을 보낸다. {h}에서 영수증이 온다. 손으로 쓴 것이다. 갚을 날이 적혀 있고, 그 밑에 한 줄이 더 있다. ‘잊지 않겠습니다.’ 지운 자국이 있다. 처음에는 다른 말을 썼던 모양이다.', no: '봉투를 돌려준다. {h}의 사람은 그것을 두 손으로 받는다. 문을 닫을 때 소리가 나지 않게 닫는다.', yesText: '{h}에 돈을 빌려준다.', note: '{h}에 돈을 빌려주었다' },
  strike: { ask: '{h}의 총수가 저녁을 산다. 고기를 다 자를 때까지 말이 없다. “{e:이} 요즘 시끄럽더군요.” 칼을 내려놓는다. 부탁이라는 말은 끝까지 쓰지 않는다. 접시 밑에 접힌 종이가 있다.', yes: '종이에 적힌 이야기를 기자에게 준다. 아침 신문에 {e}의 이름이 나온다. {h}에서 아무 연락이 없다. 고맙다는 뜻이다. {e}에서도 연락이 없다. 그것은 다른 뜻이다.', no: '종이를 펴지 않고 돌려준다. {h}의 총수는 웃는다. “제가 고기를 너무 많이 시켰군요.” 계산은 이미 되어 있다.', yesText: '{h}의 부탁대로 {e:을} 흔든다.', note: '{h}의 부탁으로 {e:을} 흔들었다' }
};
const pleaWords = p => ({ h: nameOf(p.house), e: p.foe ? nameOf(p.foe) : '', f: p.firm ? FIRMS[p.firm].name : '' });
const plain = { tag: 'open', path: null, foe: null, duel: null, roll: false };

/** One thing to do with an ally, or null: ally 'house' | plea 'yes|no' | gift 'house' | mend 'house' | leave 'house'. The caller has seen that the group is there and nothing else is going on. */
export function allyAct(state, how, id) {
  const { open } = state.story;
  const g = groupIn(open);
  const day = dayOf(open);
  const make = (text, more = {}) => ({ ...plain, ...more, act: { type: 'group', how, id }, text });
  if (how === 'ally') {
    const { dc } = askOf(open, id);
    return dc && state.gold >= allyKind(id).gift ? make(`${fill('{h}의 총수를 만나 손을 잡자고 한다.', { h: nameOf(id) })}`, { roll: true, path: 'human', stat: 'INF', dc }) : null;
  }
  if (how === 'plea') {
    const p = g.plea;
    if (!p || !['yes', 'no'].includes(id) || (id === 'yes' && state.gold < p.sum)) return null;
    return make(id === 'yes' ? fill(PLEAS[p.kind].yesText, pleaWords(p)) : fill('{h}의 부탁을 거절한다.', pleaWords(p)));
  }
  const ally = Object.hasOwn(g.allies || {}, id) ? g.allies[id] : null;
  if (!ally) return null;
  const words = { h: nameOf(id) };
  if (how === 'gift') return !ally.turn && ally.trust < 100 && day - (ally.gift ?? -99) >= ALLY.GIFT_REST && state.gold >= giftOf(id) ? make(fill('{h}에 선물을 보낸다.', words)) : null;
  if (how === 'mend') return ally.turn ? make(fill('{h}에 직접 찾아가 이야기한다.', words), { roll: true, path: 'human', stat: 'INF', dc: ALLY.MEND_DC }) : null;
  return how === 'leave' ? make(fill('{h:과} 맺은 동맹을 끝낸다.', words)) : null;
}
const giftOf = id => Math.round(allyKind(id).gift / 3);

/** What stands on the buttons of the scene: a plea, and an ally that is about to turn. `of(how, id, note)` makes one. */
export function allyChoices(open, of) {
  const g = groupIn(open);
  const day = dayOf(open);
  const p = g.plea;
  const turning = alliesIn(open).find(id => g.allies[id].turn);
  return [
    ...(turning ? [of('mend', turning, `${nameOf(turning)}의 마음이 떠났다 · ${Math.max(0, g.allies[turning].turn - day)}일 남음`), of('leave', turning, '배신당하기 전에 끝낸다')] : []),
    ...(p && !turning ? [of('plea', 'yes', `신뢰 +${ALLY.TRUST[p.kind]}${p.sum ? ` · 돈 -${moneyText(p.sum)}${p.kind === 'loan' ? ` (${ALLY.LOAN_DAYS}일 뒤 돌려받음)` : ''}` : ''}${p.kind === 'strike' ? ` · ${nameOf(p.foe)}의 원한 +${ALLY.STRUCK}` : ''}`), of('plea', 'no', `신뢰 ${ALLY.TRUST.no} · ${Math.max(0, p.until - day)}일 남음`)] : [])
  ];
}

export function judgeAlly(open, { how, id }, success) {
  const g = groupIn(open);
  if (how === 'ally') {
    const foe = foeOf(open.chaebol, id);
    const words = { h: nameOf(id), g: g.name, w: open.chaebol.f[id].head };
    if (!success) return { tell: fill('{w:은} 끝까지 듣는다. 그리고 창밖을 한 번 본다. “좋은 말씀입니다.” 나올 때 보니 당신의 찻잔만 비어 있다. {h}의 찻잔에는 손을 댄 자국이 없다.', words), fx: { hours: 2, group: { refused: id, note: fill('{h:이} 동맹을 거절했다', words) } } };
    return { tell: fill('{w:은} 종이를 두 장 꺼낸다. 한 장은 비어 있다. “약속은 짧을수록 오래갑니다.” 빈 종이 아래쪽에 두 사람이 이름을 쓴다. 위에 무엇을 적을지는 나중에 정하기로 한다. {h}의 비서가 그 종이를 금고에 넣는다. 이제 {g:은} 혼자가 아니다.', words),
      fx: { hours: 3, gold: -allyKind(id).gift, deed: { text: fill('{h:과} 손을 잡았다', words), good: 0 }, group: { allied: id, fame: 2, note: fill('{h:과} 동맹을 맺었다', words) }, ...(foe && !isAlly(open, foe) ? { house: { grudge: { [foe]: ALLY.STIR } } } : {}) } };
  }
  if (how === 'plea') {
    const p = g.plea;
    const words = pleaWords(p);
    const isYes = id === 'yes';
    if (!isYes) return { tell: fill(PLEAS[p.kind].no, words), fx: { hours: 1, group: { plea: 'no', trust: { [p.house]: ALLY.TRUST.no }, note: fill('{h}의 부탁을 거절했다', words) } } };
    const more = { guard: { house: { nudge: [{ kind: 'back', firm: p.firm, push: ALLY.PUSH }], grudge: { [p.foe]: ALLY.STIR } } }, loan: { house: { nudge: [{ kind: 'blow', house: p.house, cash: 8 }] } }, strike: { way: ['conqueror', 2], house: { nudge: [{ kind: 'blow', house: p.foe, fame: -8, cash: -3 }], grudge: { [p.foe]: ALLY.STRUCK } } } }[p.kind];
    return { tell: fill(PLEAS[p.kind].yes, words), fx: { hours: 2, ...(p.sum ? { gold: -p.sum } : {}), ...more, group: { plea: 'yes', trust: { [p.house]: ALLY.TRUST[p.kind] }, note: fill(PLEAS[p.kind].note, words) } } };
  }
  const words = { h: nameOf(id) };
  if (how === 'gift') return { tell: fill('무엇을 보낼지 비서가 묻는다. 비싼 것은 말고, 하고 당신이 말한다. 시골에서 난 쌀 한 가마니를 보낸다. {h}의 총수는 그것으로 밥을 지어 먹었다고 전해 왔다. 직접 지었다고 한다.', words), fx: { hours: 1, gold: -giftOf(id), group: { gift: id, trust: { [id]: ALLY.TRUST.gift } } } };
  if (how === 'mend') return success ? { tell: fill('세 시간을 기다린다. 의자가 딱딱하다. 네 번째로 나온 비서가 눈을 피하지 않는다. {h}의 총수는 당신의 구두를 먼저 본다. 진흙이 묻어 있다. “걸어오셨습니까.” 그날 서랍에 넣어 둔 서류 하나가 찢긴다.', words), fx: { hours: 4, group: { mended: id, trust: { [id]: ALLY.TRUST.mend }, note: fill('{h}의 마음을 돌렸다', words) } } }
    : { tell: fill('{h}의 총수는 자리에 없다고 한다. 창문에 불이 켜져 있다. 당신이 올려다보자 불이 꺼진다. 아직 며칠이 남았다.', words), fx: { hours: 4, group: { trust: { [id]: ALLY.TRUST.unmended } } } };
  return { tell: fill('금고에서 종이를 돌려받는다. 위쪽은 끝까지 비어 있었다. {h}의 비서가 문까지 따라 나온다. 악수는 짧고, 미움은 없다.', words), fx: { hours: 1, group: { left: id, note: fill('{h:과}의 동맹을 끝냈다', words) } } };
}

/** Announcing a takeover of an ally's own company ends the alliance: what it costs on top. */
export const betrayal = (open, house) => (isAlly(open, house) ? { fame: ALLY.BROKE.fame, broke: house, grudge: { [house]: ALLY.BROKE.grudge } } : null);
/** Ends an alliance. Money lent stays owed until its day. Changes `g`. */
function part(g, id) {
  const { lent } = g.allies[id];
  delete g.allies[id];
  g.past = [...(g.past || []), id];
  if (g.plea?.house === id) g.plea = null;
  if (lent) g.owed = [...(g.owed || []), { house: id, ...lent }];
}
const trust = (g, id, by) => { const a = g.allies?.[id]; if (!a) return 0; const was = a.trust; a.trust = clamp(was + by); return a.trust - was; };

/** What a turn did to the allies. `did` is `fx.group`. Changes `open.venture.group`, which is a copy already. */
export function settleAlly(open, did, badge) {
  const g = groupIn(open);
  const day = dayOf(open);
  if (did.refused) { g.refused = { ...g.refused, [did.refused]: day }; badge('동맹을 거절당함', 'neg'); }
  if (did.allied) {
    const c = open.chaebol;
    g.allies = { ...g.allies, [did.allied]: { day, trust: ALLY.START, head: c.f[did.allied].head, asked: day } };
    badge(`${nameOf(did.allied)} 동맹`, 'pos');
    for (const id of alliesIn(open)) if (id !== did.allied && tieOf(c, id, did.allied) <= ALLY.TIE) { const by = trust(g, id, ALLY.TRUST.rival); badge(`${nameOf(id)} 신뢰 ${by}`, 'neg'); }
  }
  if (did.plea && g.plea) {
    const { house, kind, sum } = g.plea;
    if (did.plea === 'yes' && kind === 'loan') g.allies[house].lent = { sum: Math.round(sum * ALLY.LOAN_BACK), due: day + ALLY.LOAN_DAYS };
    g.plea = null;
  }
  if (did.gift) g.allies[did.gift].gift = day;
  for (const [id, by] of Object.entries(did.trust || {})) { const d = trust(g, id, by); if (d) badge(`${nameOf(id)} 신뢰 ${d > 0 ? '+' : ''}${d} (${g.allies[id].trust})`, d > 0 ? 'pos' : 'neg'); }
  if (did.left || did.broke) g.broken = (g.broken || 0) + 1;
  if (did.mended) g.allies[did.mended].turn = null;
  for (const id of [did.left, did.broke]) if (id && g.allies?.[id]) { part(g, id); badge(`${nameOf(id)} 동맹 끝`, id === did.broke ? 'neg' : 'div'); }
}

/** A day of the allies. `g` is a copy already. Returns the money of the trade. `raid(house)`: an ally has turned and comes for a company, false when there is none. */
export function allyDay(state, day, { tell, write, raid }) {
  const { open } = state.story;
  const c = open.chaebol;
  const g = groupIn(open);
  let earned = 0;
  const back = d => {
    if (c.f[d.house].gone) { tell('받지 못한 돈', fill('{h:이} 없어졌다. 당신이 빌려준 돈도 함께 없어졌다. 영수증만 남았다. 손으로 쓴 것이다.', { h: nameOf(d.house) })); return; }
    state.gold += d.sum;
    tell('돌아온 돈', fill(`{h:이} ${moneyText(d.sum)}을 갚았다. 하루도 늦지 않았다.`, { h: nameOf(d.house) }));
  };
  const isDue = d => d.due <= day || Boolean(c.f[d.house].gone);
  for (const d of (g.owed || []).filter(isDue)) back(d);
  g.owed = (g.owed || []).filter(d => !isDue(d));

  for (const id of alliesIn(open)) {
    const a = g.allies[id];
    const h = nameOf(id);
    if (a.lent && isDue({ house: id, ...a.lent })) { back({ house: id, ...a.lent }); a.lent = null; }
    if (c.f[id].gone) {
      const firm = a.trust >= ALLY.WILL && Object.keys(FIRMS).filter(f => FIRMS[f].home === id && c.firms[f] !== ME && c.firms[f] === c.f[id].gone.by)[0];
      part(g, id);
      if (firm) { open.chaebol = structuredClone(c); open.chaebol.firms[firm] = ME; }
      tell('빈 금고', fill(firm ? '{h:이} 무너졌다. 마지막 날 총수가 금고를 열어 종이 한 장을 보냈다. 아래쪽에는 두 사람의 이름이 있고, 비어 있던 위쪽에 한 줄이 적혀 있다. ‘{f:은} 이 사람에게.’' : '{h:이} 무너졌다. 두 사람의 이름이 적힌 종이는 누가 가져갔는지 모른다. 위쪽은 끝까지 비어 있었다.', { h, f: firm ? FIRMS[firm].name : '' }));
      write(fill(firm ? '{h:이} 무너지며 {f:을} 남겼다' : '동맹 {h:이} 무너졌다', { h, f: firm ? FIRMS[firm].name : '' }));
      continue;
    }
    if (a.trust >= ALLY.FIRM) earned += allyKind(id).trade;
    if (a.head !== c.f[id].head) {
      a.head = c.f[id].head;
      trust(g, id, ALLY.TRUST.heir);
      tell('새 얼굴', fill('{h}의 새 총수 {w:이} 금고 속의 종이를 꺼내 읽는다. 읽을 것이 별로 없다. “이건 아버지의 약속이군요.” 버리지는 않는다. 다시 넣지도 않는다.', { h, w: a.head }));
    }
    if ((day - a.day) % ALLY.EVERY === 0 && day > a.day) trust(g, id, ALLY.DRIFT[g.policy]);
  }

  if (g.plea && (day > g.plea.until || (g.plea.kind === 'guard' && !c.bids.some(b => b.firm === g.plea.firm && b.from === g.plea.house)))) {
    const { house, kind } = g.plea;
    g.plea = null;
    trust(g, house, ALLY.TRUST.silent);
    tell('답하지 않은 부탁', fill(kind === 'guard' ? '{h}의 싸움은 당신 없이 끝났다. 이겼는지 졌는지는 신문에서 읽었다. 귤은 오지 않았다.' : '{h}에서 다시 연락이 오지 않는다. 한 번 더 물었다면 대답했을 것이다. 그들도 그것을 안다.', { h: nameOf(house) }));
  }
  for (const id of alliesIn(open)) {
    const a = g.allies[id];
    const h = nameOf(id);
    if (a.turn && day > a.turn) {
      part(g, id);
      g.broken = (g.broken || 0) + 1;
      const isRaid = raid(id);
      tell('찢어진 종이', fill(isRaid ? '{h:이} 등을 돌렸다. 당신의 회사 안을 가장 잘 아는 집이 당신의 회사를 사 모은다. 종이는 반으로 찢겨 우편으로 왔다. 당신의 이름이 있는 쪽만.' : '{h:이} 등을 돌렸다. 종이는 반으로 찢겨 우편으로 왔다. 당신의 이름이 있는 쪽만.', { h }));
      write(fill('{h:이} 등을 돌렸다', { h }));
    } else if (!a.turn && a.trust <= ALLY.COLD) {
      a.turn = day + ALLY.TURN;
      tell('식은 찻잔', fill(`{h}에 간 비서가 일찍 돌아왔다. 차가 식어서 나왔다고 한다. 벽에 걸려 있던 두 집의 사진이 없고, 못만 남아 있었다고 한다. ${ALLY.TURN}일 안에 마음을 돌리지 않으면 등을 돌린다.`, { h }));
    }
  }
  if (!g.plea) {
    const id = alliesIn(open).filter(x => !g.allies[x].turn).sort((x, y) => (g.allies[x].asked || 0) - (g.allies[y].asked || 0)).find(x => {
      const p = pleaFor(open, x, day);
      if (p) g.plea = p;
      return p;
    });
    if (id) { g.allies[id].asked = day; tell(fill('{h}의 부탁', { h: nameOf(id) }), fill(PLEAS[g.plea.kind].ask, pleaWords(g.plea))); }
  }
  return earned;
}
/** What an ally needs of the player today, or null. */
function pleaFor(open, id, day) {
  const c = open.chaebol;
  const a = groupIn(open).allies[id];
  const { help } = allyKind(id);
  const bid = c.bids.find(b => b.from === id && b.by !== ME && !isAlly(open, b.by));
  if (bid && a.asked !== day && !(a.seen === `${bid.firm}-${bid.day}`)) { a.seen = `${bid.firm}-${bid.day}`; return { house: id, kind: 'guard', until: day + ALLY.PLEA_DAYS, firm: bid.firm, foe: bid.by, sum: help }; }
  if (day - (a.asked || 0) < ALLY.PLEA_REST) return null;
  if (isPoor(c, id) && !a.lent) return { house: id, kind: 'loan', until: day + ALLY.PLEA_DAYS, sum: help };
  const foe = foeOf(c, id);
  return foe && !isAlly(open, foe) && seeded(open.seed, codeOf(`plea-${day}-${id}`)) < ALLY.STRIKE ? { house: id, kind: 'strike', until: day + ALLY.PLEA_DAYS, foe, sum: 0 } : null;
}

const MOODS = [[80, '한집 같다'], [60, '전화하면 온다'], [ALLY.FIRM, '아직은 서로를 본다'], [ALLY.COLD + 1, '말이 줄었다'], [0, '마음이 떠났다']];
export const moodOf = n => MOODS.find(([from]) => n >= from)[1];
export function allyStatus(open) {
  const g = groupIn(open);
  const day = dayOf(open);
  const c = open.chaebol;
  const rowOf = id => ({ id, name: nameOf(id), kind: allyKind(id).name, gift: allyKind(id).gift, trade: allyKind(id).trade, ...askOf(open, id) });
  const rows = alliesIn(open).length >= ALLY.MOST || !ownsFirm(open) ? [] : HOUSES.map(h => h.id).filter(id => !c.f[id].gone && !isAlly(open, id)).map(rowOf).filter(r => r.dc).sort((a, b) => a.dc - b.dc || b.trade - a.trade);
  return {
    list: alliesIn(open).map(id => { const a = g.allies[id]; return { id, name: nameOf(id), kind: allyKind(id).name, trust: a.trust, mood: moodOf(a.trust), trade: a.trust >= ALLY.FIRM ? allyKind(id).trade : 0, gift: giftOf(id), giftIn: Math.max(0, ALLY.GIFT_REST - (day - (a.gift ?? -99))), lent: a.lent ? { sum: a.lent.sum, left: Math.max(0, a.lent.due - day) } : null, turnIn: a.turn ? Math.max(0, a.turn - day) : null }; }),
    plea: g.plea && { house: nameOf(g.plea.house), kind: g.plea.kind, sum: g.plea.sum, left: Math.max(0, g.plea.until - day), text: fill(PLEAS[g.plea.kind].yesText, pleaWords(g.plea)) },
    ready: ownsFirm(open), isFull: alliesIn(open).length >= ALLY.MOST,
    rows: Object.fromEntries(Object.entries(ALLY.KINDS).map(([key, k]) => [key, rows.filter(r => r.kind === k.name).slice(0, 6)]))
  };
}
export function allyJobs(open) {
  const g = groupIn(open);
  const day = dayOf(open);
  const p = g.plea;
  return [
    ...alliesIn(open).filter(id => g.allies[id].turn).map(id => ({ id: `turn-${id}`, title: `${nameOf(id)}의 식은 마음`, step: '찾아가 마음을 돌리거나, 먼저 동맹을 끝낸다', at: `어디서나 · ${Math.max(0, g.allies[id].turn - day)}일 남음`, done: 0, of: 1 })),
    ...(p ? [{ id: 'plea', title: `${nameOf(p.house)}의 부탁`, step: '들어줄지 거절할지 정한다', at: `어디서나 · ${Math.max(0, p.until - day)}일 남음`, done: 0, of: 1 }] : [])
  ];
}
export function allyDirective(open) {
  const g = groupIn(open);
  const list = alliesIn(open);
  return list.length ? ` 동맹: ${list.map(id => `${nameOf(id)}(${moodOf(g.allies[id].trust)})`).join(', ')}.${g.plea ? ` ${nameOf(g.plea.house)}의 부탁에 주인공은 아직 답하지 않았다.` : ''} 동맹을 맺고 깨는 일은 시스템이 정하니 지어내지 마라.` : '';
}
export function allyAfter(open) {
  const g = groupIn(open);
  const best = alliesIn(open).sort((a, b) => trustOf(open, b) - trustOf(open, a))[0];
  if (best) return ` ${fill('{h:과} 이름을 나란히 쓴 종이는 아직 금고에 있다. 위쪽은 비어 있다. 두 집 모두 그것을 채우자고 하지 않는다.', { h: nameOf(best) })}`;
  return g.past?.length ? ' 금고에는 반으로 찢긴 종이가 있다. 당신의 이름이 있는 쪽이다.' : '';
}
