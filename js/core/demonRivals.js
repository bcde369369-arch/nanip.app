// The three demons whose bottles the hero left closed. Each is bound to somebody else, moves from city to city and grows, whether anybody looks or not.
// A master who is left alone too long is eaten up by what the demon is, and then nobody commands it. Two ways to win against one, then it is the player who decides.
// story.open.rivals = { list: { [id]: { c: city, lv, from: day it appears, next: day of its next deed, raids, alone, met, won: [], paired, end: 'bind' | 'sky' | 'keep', day } } }. Pure rules, no AI.
import { DEMONS, DEMON_IDS, demonNamed, demonSoul } from './demons.js?v=1.1.0';
import { demonsOut } from './demonGrowth.js?v=1.0.0';
import { CITIES, distanceKm, getCity } from './earthAtlas.js?v=1.1.0';
import { withParticle } from './particles.js?v=1.0.0';
import { FIRST_RIVAL_NEWS, PAIRS, RIVALS } from './rivalTales.js?v=1.0.0';
import { makeAbility, seeded } from './soulEngine.js?v=1.9.0';

export const RIVAL = { FROM: [2, 6, 11], LV: 3, UP: 2, LOST: 15, MOST: 60, REST: [4, 7], WINS: 2, BACK: 10, COMES: 0.5, WORTH: 900, HELP: 2, DC: { talk: 13, save: 13, strike: 14 } };
const chance = (open, name) => seeded(open.seed, [...`rival-${name}`].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 23));
const listOf = open => open?.rivals?.list || {};
const homeCities = CITIES.filter(c => c.id.startsWith('KR')).map(c => c.id);
const fill = (text, c) => text.replace(/\{c\}/g, getCity(c).name);
/** While it has a master it stays in his country; alone it goes wherever a road goes. */
function goOn(open, id, x, day, here) {
  const taken = Object.values(listOf(open)).map(r => r.c);
  const near = x.alone ? CITIES.filter(c => c.id !== x.c).sort((a, b) => distanceKm(getCity(x.c), a) - distanceKm(getCity(x.c), b)).slice(0, 8).map(c => c.id) : homeCities;
  const free = near.filter(c => !taken.includes(c) && c !== here);
  return free[Math.floor(chance(open, `${id}-go-${day}`) * free.length)];
}
/** In what order the other three come, from the seed of the world. */
export const rivalOrder = (open, own) => DEMON_IDS.filter(id => id !== own).map(id => [chance(open, `order-${id}`), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);

/** A day of them. Changes `open.rivals`; returns { news: [{ c, t, b }], shakes }. */
export function rivalDay(state, day, { here, isBusy = false } = {}) {
  const { open, adventure, souls } = state.story;
  const news = [];
  const own = adventure?.first?.demon;
  if (!own || open.piece !== null) return { news, shakes: 0 };
  if (!open.rivals) {
    open.rivals = { list: {} };
    rivalOrder(open, own).forEach((id, i) => { open.rivals.list[id] = { c: null, lv: RIVAL.LV, from: day + RIVAL.FROM[i], next: day + RIVAL.FROM[i], raids: 0, alone: false, met: 0, won: [], paired: [] }; });
    news.push({ t: FIRST_RIVAL_NEWS, b: true });
  }
  let shakes = 0;
  for (const [id, x] of Object.entries(isBusy ? {} : listOf(open))) {
    if (x.end === 'bind' && !souls?.now && !souls?.servants.some(s => demonNamed(s.name) === id)) { // The chains broke: it gathers itself again. Whatever else was done with it is for good
      const last = (state.story.history || []).filter(h => h.scene?.includes(`‘${DEMONS[id].name}’`)).at(-1);
      if (last && /묶으려|빼앗길/.test(last.did) && day - x.day < RIVAL.BACK) { Object.assign(x, { end: null, alone: true, won: [], next: x.day + RIVAL.BACK, met: 0, isBack: true }); continue; }
    }
    if (x.end || day < x.next) continue;
    const isSought = (x.met || x.raids === 1) && !x.isBack && x.sought !== x.met; // It smells the one bound to the hero and comes by itself: once before they have met, and once after each meeting
    x.c = isSought ? here : goOn(open, id, x, day, here);
    if (isSought) x.sought = x.met;
    const { raid, first, freed, alone } = RIVALS[id].news;
    if (x.raids) x.lv = Math.min(RIVAL.MOST, x.lv + RIVAL.UP);
    const isFreed = !x.alone && x.lv >= RIVAL.LOST;
    news.push({ c: x.c, b: true, t: fill(isFreed ? freed : x.alone ? alone : x.raids ? raid[(x.raids - 1) % raid.length] : first, x.c) });
    if (isFreed) { x.alone = true; x.met = 0; }
    if (x.alone) shakes -= 1;
    x.raids += 1;
    delete x.isBack;
    const [least, most] = RIVAL.REST;
    x.next = day + least + Math.floor(chance(open, `${id}-rest-${day}`) * (most - least + 1));
  }
  return { news, shakes };
}

const hereOf = (open, city) => Object.entries(listOf(open)).filter(([, x]) => x.raids && !x.end && !x.isBack && x.c === city);
const nameOf = (id, x) => (x.alone ? DEMONS[id].name : `${RIVALS[id].master}의 ${DEMONS[id].name}`);
export function rivalChoices(open, city) {
  if (open.event || open.finale || open.piece !== null) return [];
  return hereOf(open, city).slice(0, 1).map(([id, x]) => ({
    tag: 'open', path: null, foe: null, duel: null, roll: false, act: { type: 'rival', id }, text: x.alone ? `${withParticle(DEMONS[id].name, '이')} 있다는 곳으로 간다.` : `${withParticle(RIVALS[id].master, '을')} 찾아간다.`,
    note: `${nameOf(id, x)} · Lv.${x.lv}`
  }));
}
/** The one that finds the player on this turn, or null. */
export const rivalComes = (open, city, day, number) => (number < RIVAL.COMES && hereOf(open, city).find(([, x]) => x.sought === x.met && x.met < day)?.[0]) || null;

const KINDS = ['talk', 'strike', 'save'];
const STATS = { varkadum: { PWR: 18, AGI: 13, VIT: 16, ARC: 12, SNS: 14, INF: 13 }, gramorr: { PWR: 15, AGI: 8, VIT: 20, ARC: 14, SNS: 12, INF: 12 }, nervia: { PWR: 11, AGI: 13, VIT: 16, ARC: 18, SNS: 15, INF: 16 }, velkasion: { PWR: 10, AGI: 14, VIT: 12, ARC: 16, SNS: 19, INF: 18 } };
const BY = { talk: ['human', 'INF'], strike: ['demon', 'PWR'], save: ['angel', 'VIT'] };
const pairOf = (a, b) => PAIRS[`${a}-${b}`] || PAIRS[`${b}-${a}`];
/** What it is to stand before it: an event for openWorld.js. Whatever worked once is not offered again. */
export function rivalEvent(state, id, withFoe) {
  const { open } = state.story;
  const x = listOf(open)[id];
  const d = DEMONS[id];
  const r = RIVALS[id];
  const mine = demonsOut(state).map(o => o.id).find(o => o !== id && !x.paired.includes(o));
  const harder = Math.min(4, Math.floor(x.lv / 6));
  const texts = kind => (x.alone ? { talk: r.aloneTalk, strike: r.aloneStrike || r.strike }[kind] : r[kind]);
  const ways = KINDS.filter(k => texts(k) && !x.won.includes(k)).map(k => ({ path: BY[k][0], stat: BY[k][1], dc: RIVAL.DC[k] + harder, how: k, ...(k === 'strike' ? { duel: true } : {}), ...texts(k) }));
  return {
    type: 'rival', id, title: x.alone ? d.name : `${r.master}, 그리고 ${d.name}`, habit: 'press', pair: mine || null,
    text: `${x.alone ? r.alone : x.won.length ? r.again : r.scene}${mine ? `\n\n${pairOf(mine, id)}` : ''}`,
    foe: withFoe(x.alone ? { name: d.name, role: `${d.epithet}, 주인 없는 고대 악마`, voice: d.mind.slice(0, 80), goal: '다음에 할 일을 스스로 정한다', stats: STATS[id] }
      : { name: r.master, role: `${r.role}, ${d.name}의 주인`, voice: r.voice, goal: '이 힘을 놓지 않는다', stats: STATS[id] }, x.alone ? '봉인병' : '봉인병의 주인'),
    ways: [...ways, { path: 'watcher', easy: true, how: 'leave', note: '물러난다', text: '오늘은 물러난다.', win: '당신은 등을 보이지 않고 물러난다. 아무도 쫓아오지 않는다. 쫓아올 필요가 없다는 얼굴이다. 어디 사는지 아는 얼굴이다.' }]
  };
}
const LOST = `눈을 떴을 때는 아침이다. 누가 외투를 덮어 놓았다. 당신의 외투다. 주머니에 있던 것도 그대로다.

봐준 것이다. 그게 제일 분하다.`;
function endEvent(open, id) {
  const r = RIVALS[id];
  const x = listOf(open)[id];
  const { name } = DEMONS[id];
  return {
    type: 'rivalEnd', id, title: `${withParticle(name, '이')} 멈춘다`, foe: null, text: (x.alone && r.aloneEnd) || r.end,
    ways: [
      { path: 'demon', easy: true, how: 'bind', note: '혼박금제 · 실패하면 달아난다', text: `${withParticle(name, '을')} 내 경전에 묶는다.`, win: '당신은 경전을 펼친다. 빈자리가 숨을 쉰다. 앞에 선 것이 그 자리를 내려다본다. 들어가 본 적 있는 자리를 보는 눈이다.' },
      { path: 'angel', easy: true, how: 'sky', note: '세계 안정 +6 · 다시 오지 않는다', text: '하늘로 보내 준다.', win: r.sky },
      { path: 'human', easy: true, how: 'keep', note: `그 도시에서 당신을 돕는다`, text: '묶지도 보내지도 않는다. 약속 하나를 받고 놓아둔다.', win: r.keep }
    ]
  };
}
/** How a meeting ends. `rival` is put into the world by rivalAfter. */
export function judgeRival(open, event, { way, success, words }) {
  const { id } = event;
  const x = listOf(open)[id];
  const { name, epithet, legend, looks } = DEMONS[id];
  if (event.type === 'rivalEnd') {
    const how = way?.how || 'keep';
    const die = 1 + Math.floor(chance(open, `${id}-die`) * 20);
    let n = 0;
    const { skill } = demonSoul(id, die, by => makeAbility(by, () => chance(open, `${id}-made-${n++}`), DEMONS[id].kind));
    return {
      rival: { id, end: how },
      ...(how === 'sky' ? { stability: 6, deed: { text: `${epithet}, ${withParticle(name, '을')} 하늘로 보냈다`, good: 5 } } : {}),
      ...(how === 'keep' ? { stability: 2, deed: { text: `${withParticle(name, '을')} 묶지 않고 놓아두었다`, good: 2 } } : {}),
      ...(how === 'bind' ? { fallen: { name, exact: true, demon: skill, lv: x.lv, heard: x.won.includes('talk'), foe: { name, stats: STATS[id] }, size: 'great', worth: RIVAL.WORTH, human: false, beast: true, part: 1, ask: true, look: looks[1], story: legend } } : {})
    };
  }
  const base = { rival: { id, pair: event.pair } };
  if (!success) return { ...base, thrown: true, tell: `${words}\n\n${LOST}` };
  const how = way?.how || 'own';
  if (how === 'leave') return base;
  const isDone = new Set([...x.won, how]).size >= RIVAL.WINS;
  const good = { talk: 2, save: 3, strike: 1, own: 1 }[how];
  return { ...base, rival: { ...base.rival, how }, stability: how === 'save' ? 3 : 1, deed: { text: { talk: `${nameOf(id, x)} 앞에서 싸우지 않고 이야기를 들었다`, save: `${withParticle(name, '이')} 붙잡은 사람들을 데리고 나왔다`, strike: `${withParticle(name, '과')} 맞붙어 물러서게 했다`, own: `${withParticle(name, '을')} 제 식대로 막아 냈다` }[how], good }, ...(isDone ? { event: endEvent(open, id) } : {}) };
}
const AFTER = { win: '{n:이} {c}에서 물러났다. 누가 막았는지 아는 사람들이 서로 이름을 묻는다.', bind: '{n:이} {c}에서 마지막으로 보였다. 누군가의 손등에서 검은 글자가 타고 있었다고 한다.', sky: '{c} 하늘에 새벽 세 시부터 재가 내렸다. 땅에 닿기 전에 모두 위로 올라갔다. 병 자국 하나가 저절로 지워졌다.', keep: '{c}에 이상한 이웃이 하나 생겼다. 무섭지만 약속은 지킨다고 한다.' };
/** Puts it into the world. Changes `open.rivals`; returns the news, or null. `isMore`: the last choice is still to come. */
export function rivalAfter(open, { id, how, end, pair }, { day, city, isMore = false }) {
  const x = listOf(open)[id];
  if (!x) return null;
  if (pair && !x.paired.includes(pair)) x.paired.push(pair);
  x.met = day;
  if (how && !x.won.includes(how)) x.won.push(how);
  if (end) Object.assign(x, { end, day, c: city });
  else if (how && !isMore) { x.c = goOn(open, id, x, day, city); x.next = day + RIVAL.REST[0]; }
  const kind = end || (how && !isMore ? 'win' : null);
  return kind ? { c: city, b: true, t: AFTER[kind].replace('{n:이}', withParticle(DEMONS[id].name, '이')).replace('{c}', getCity(city).name) } : null;
}

/** The one that was left in this city and keeps its word there, or null. It stands by the hero in whatever begins there: `event.kept`. */
export const keptIn = (open, city) => Object.keys(listOf(open)).find(id => listOf(open)[id].end === 'keep' && listOf(open)[id].c === city) || null;
export function rivalHelp(state) {
  const event = state.story?.open?.event;
  return event?.kept && event.foe ? { label: `약속을 지키는 ${DEMONS[event.kept].name}`, by: RIVAL.HELP } : null;
}
/** For the status: [{ name, what, at, city }]. */
export const rivalStatus = open => Object.entries(listOf(open)).filter(([, x]) => x.raids && !x.isBack && (!x.end || x.end === 'keep')).map(([id, x]) => ({
  name: DEMONS[id].name, isLoose: !x.end, at: x.c, city: getCity(x.c).name, what: x.end === 'keep' ? '약속을 지키는 고대 악마' : `고대 악마 Lv.${x.lv} · ${x.alone ? '주인이 없다' : `주인 ${RIVALS[id].master}`}${x.won.length ? ` · 이긴 적 ${x.won.length}/${RIVAL.WINS}` : ''}`
}));
/** For the AI: where they are, so that it does not make up another. */
export function rivalDirective(state) {
  const list = rivalStatus(state.story?.open);
  return list.length ? `고르지 않은 봉인병의 악마들: ${list.map(r => `${r.name}(${r.what}, ${r.city})`).join(', ')}. 소문으로만 비추고, 주인공이 있는 곳에 마음대로 등장시키거나 죽이지 마라.` : '';
}
