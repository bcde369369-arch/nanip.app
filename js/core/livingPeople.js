// Living People: everybody in the open world goes on living while the player is elsewhere.
// Each has fear, hope and a grudge that move every day. When one of them runs over there is first a sign, then it happens.
// Rules only: nothing here reads the clock, the screen or an AI. Where people can go is told by the caller.
import { clamp } from './gameBrain.js';
import { seeded } from './soulEngine.js?v=1.5.0';
import { LETTERS, NEWS_OF, WRAITH_WAYS } from './livingWords.js?v=1.0.0';

export const SIGN_DAYS = 2; // From the sign to what it brings
const SEARCH_DAYS = 3; // How long somebody missing can still be found after being seen
const AWAY_DAYS = 4;
const MOST_MISSING = 2; // At one time, so that they can be looked for
const CALM_DAYS = 9; // Somebody who came back is left in peace
const MOST_DEAD = 3; // In one game, the war not counted twice
const EDGE = { grudge: 60, fear: 65, despair: 20, hope: 76 };
/** Every mood goes back to the middle by itself, this much a day. */
const DRIFT = { fear: { over: 32, down: -4, up: 2 }, hope: { over: 56, down: -2, under: 46, up: 3 }, grudge: { down: -1 } };
/** What a day does to somebody, by what is so on that day. */
const DAILY = {
  bentFear: { fear: 13 }, bentDespair: { hope: -9 }, bentGrudge: { grudge: 10 }, bentHope: { hope: 7 },
  siege: { fear: 22, hope: -8 }, feud: { fear: 7, hope: -3 }, held: { fear: 14, hope: -12, grudge: 6 }, dark: { hope: -3 }, bright: { hope: 3 },
  badDay: { fear: 8, hope: -10 }, goodDay: { fear: -8, hope: 10 }, isWith: { fear: -8, hope: 4, grudge: -6 }
};
const MOURNING = { hope: -8, grudge: 8 };
const COMFORT = { fear: -30, hope: 25, grudge: -30 };
/** What becomes of somebody nobody found, as parts of 1. The rest come back changed. */
const FATE = { wraith: 0.35, dead: 0.25 };
const LOST_IN_FALL = 0.3;
const LUCK = 0.2; // The part of all days that are bad ones, and as many are good ones
const DARK = 35, BRIGHT = 65; // The state of the world that people feel
const DISTRUST = 40; // Only who trusts the player less than this goes over to another side
/** The numbers of this engine, for its page. */
export const LIFE_RULES = { SIGN_DAYS, SEARCH_DAYS, AWAY_DAYS, MOST_MISSING, CALM_DAYS, MOST_DEAD, EDGE, DRIFT, DAILY, MOURNING, COMFORT, FATE, LOST_IN_FALL, LUCK, DARK, BRIGHT, DISTRUST };
/** Never lost for good, never an enemy. */
const KEPT = new Set(['jisu']);

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const livesOf = open => (open.lives ||= { people: {}, log: [], dead: 0 });
const chanceOf = (open, name) => seeded(open.seed, codeOf(`life-${name}`));
const pick = (list, number) => list[Math.floor(number * list.length)];

/** The inner life of one person, made the first time it is asked for. */
function lifeOf(open, npc) {
  const lives = livesOf(open).people;
  const near = key => Math.floor(chanceOf(open, `${npc.id}-${key}`) * 21) - 10;
  return (lives[npc.id] ||= { fear: 32 + near('fear'), hope: 50 + near('hope'), grudge: 18 + near('grudge'), bent: pick(['fear', 'despair', 'grudge', 'hope', 'hope', 'calm'], chanceOf(open, `${npc.id}-bent`)), sign: null, is: null, since: 0, grown: 0, fled: 0 });
}
const seen = (open, npc) => open.lives?.people[npc.id] || null;

function shift(life, by) { for (const [key, n] of Object.entries(by)) life[key] = clamp(life[key] + n, 0, 100); }

/** What the player does to somebody stays with them. `by` is how the trust changed. */
export function feel(open, npc, by, moods = null) {
  const life = lifeOf(open, npc);
  if (moods) return shift(life, moods);
  shift(life, by > 0 ? { hope: by, fear: -by, grudge: -by } : { grudge: -by * 2, hope: by, fear: -by });
}

/** What troubles somebody now: 'fear', 'despair', 'grudge', 'missing', or null. */
export function troubleOf(open, npc) {
  const life = seen(open, npc);
  if (!life || !npc.isAlive) return null;
  return life.is === 'missing' ? 'missing' : life.sign && life.sign.kind !== 'hope' ? life.sign.kind : null;
}

/** Somebody listened to the end. */
export function comfort(open, npc, day) {
  const life = lifeOf(open, npc);
  const was = troubleOf(open, npc);
  life.sign = null;
  shift(life, COMFORT);
  life.bent = 'calm';
  if (life.is === 'missing') { Object.assign(life, { is: 'back', since: day, rest: day + CALM_DAYS }); delete life.seenAt; delete npc.away; }
  if (was) note(open, npc, day, 'saved');
  return was;
}

/** Writes down a moment of somebody's life. `where` is the place or the side it was about. */
export function note(open, npc, day, kind, where = '') {
  const lives = livesOf(open);
  lives.log = [...lives.log, { id: npc.id, name: npc.name, day, kind, ...(where ? { where } : {}) }].slice(-300);
}

/** The sign that a mood shows, the strongest first. */
function signFrom(npc, life, { isWith }) {
  const over = [
    ['grudge', npc.trust < DISTRUST && !KEPT.has(npc.id) && life.is !== 'turned' ? life.grudge - EDGE.grudge : -1],
    ['fear', life.fear - EDGE.fear], ['despair', EDGE.despair - life.hope], ['hope', life.grown < 2 ? life.hope - EDGE.hope : -1]
  ].filter(([kind, by]) => by >= 0 && (!isWith || kind === 'hope')).sort((a, b) => b[1] - a[1]);
  return over[0]?.[0] || null;
}
const stillOver = (life, kind) => ({ grudge: life.grudge >= EDGE.grudge - 12, fear: life.fear >= EDGE.fear - 12, despair: life.hope <= EDGE.despair + 12, hope: life.hope >= EDGE.hope - 12 }[kind]);

/** One day of one mood. */
function daily(open, npc, life, day, { siege, held, feud, stability, isWith }) {
  const luck = chanceOf(open, `${npc.id}-luck-${day}`);
  const { fear, hope, grudge } = DRIFT;
  shift(life, { fear: life.fear > fear.over ? fear.down : fear.up, hope: life.hope < hope.under ? hope.up : life.hope > hope.over ? hope.down : 0, grudge: grudge.down });
  shift(life, { fear: DAILY.bentFear, despair: DAILY.bentDespair, grudge: DAILY.bentGrudge, hope: DAILY.bentHope }[life.bent] || {});
  if (siege) shift(life, DAILY.siege);
  if (feud) shift(life, DAILY.feud);
  if (held) shift(life, DAILY.held);
  if (stability < DARK) shift(life, DAILY.dark);
  if (stability > BRIGHT) shift(life, DAILY.bright);
  if (luck < LUCK) shift(life, DAILY.badDay);
  if (luck > 1 - LUCK) shift(life, DAILY.goodDay);
  if (isWith) shift(life, DAILY.isWith);
}

function grow(npc, life, awake) {
  const [stat] = Object.entries(npc.stats || {}).sort((a, b) => b[1] - a[1])[0] || [];
  if (awake) { npc.stats = { ...npc.stats, ARC: Math.min(20, (npc.stats?.ARC || 8) + 4) }; npc.trait = '스스로 눈뜬 이능력이 있다'; }
  else if (stat) npc.stats = { ...npc.stats, [stat]: Math.min(20, npc.stats[stat] + 2) };
  life.grown += 1;
  life.hope = 55;
}

/** The shadow of somebody who was not found. It stands where they were last seen until someone faces it. */
export const wraithOf = (npc, city) => ({ id: `wraith-${npc.id}`, of: npc.id, name: `${npc.name}의 그림자`, city, level: 2, habit: 'feint',
  look: `${npc.name}의 옷을 입고 있다. 걸음걸이도 같다. 그런데 발이 땅에 닿지 않고, 입에서 나오는 말이 모두 한 박자 늦다. 끝맺지 못한 말만 되풀이한다.` });
export { WRAITH_WAYS };

/**
 * One day of everybody. `people` are those who live by these rules; `where` answers for a person:
 * { city, siege, held, fell, isWith, met }, and `world` finds places: refuge(npc), hiding(npc) → { spot, city, text }, side(npc) → name.
 * Changes the people and `open.lives`; returns [{ npc, kind, text, letter, big, met, tie }] in the order it happened.
 */
export function livePeople(open, people, day, { stability, where, world }) {
  const lives = livesOf(open);
  const out = [];
  const tell = (npc, kind, at, more = {}) => {
    note(open, npc, day, kind, more.place || more.side);
    const words = pick(NEWS_OF[kind], chanceOf(open, `${npc.id}-${kind}-${day}`));
    out.push({ npc, kind, met: at.met, text: words.replaceAll('{p}', more.place || '').replaceAll('{s}', more.side || ''), ...more });
  };
  const leave = (npc, life, is, spot) => { life.is = is; life.since = day; life.sign = null; npc.away = { spot }; };
  const die = (npc, life, at, kind) => { lives.dead += 1; npc.isAlive = false; delete npc.away; life.is = 'dead'; life.since = day; life.sign = null; tell(npc, kind, at, { big: at.met }); mourn(npc); };
  const mourn = gone => { for (const p of people) if (p !== gone && p.isAlive && p.faction === gone.faction) shift(lifeOf(open, p), MOURNING); };
  const mayDie = npc => !KEPT.has(npc.id) && lives.dead < MOST_DEAD;

  for (const npc of people) {
    const life = lifeOf(open, npc);
    const at = where(npc);
    if (life.is === 'missing') { search(npc, life, at); continue; }
    if (at.fell && !at.isWith) { // The siege was the warning
      if (mayDie(npc) && chanceOf(open, `${npc.id}-fall-${day}`) < LOST_IN_FALL) { die(npc, life, at, 'lost'); continue; }
      const to = world.refuge(npc);
      leave(npc, life, 'fled', to.spot); tell(npc, 'fled', at, { place: to.text }); continue;
    }
    daily(open, npc, life, day, { ...at, stability });
    if (life.is === 'fled' && day - life.since >= AWAY_DAYS && !at.homeLost) { delete npc.away; life.is = 'back'; life.since = day; life.fear = Math.min(life.fear, 35); tell(npc, 'returned', at); }
    if (life.sign && day - life.sign.day >= SIGN_DAYS) comesTrue(npc, life, at);
  }

  // One new sign a day at most, and those the player knows are heard of first
  const waiting = people.filter(npc => npc.isAlive && !lifeOf(open, npc).sign && lifeOf(open, npc).is !== 'missing' && day - (lifeOf(open, npc).rest ?? -9) >= 2)
    .map(npc => ({ npc, at: where(npc) })).map(p => ({ ...p, kind: signFrom(p.npc, lifeOf(open, p.npc), p.at) })).filter(p => p.kind);
  if (waiting.length && people.filter(npc => lifeOf(open, npc).sign).length < 4) {
    const first = waiting.sort((a, b) => Number(b.at.met) - Number(a.at.met) || chanceOf(open, `${a.npc.id}-turn-${day}`) - chanceOf(open, `${b.npc.id}-turn-${day}`))[0];
    lifeOf(open, first.npc).sign = { kind: first.kind, day };
    tell(first.npc, `sign-${first.kind}`, first.at, { letter: first.at.met && !first.at.isWith ? LETTERS[first.npc.id]?.[first.kind] || pick(LETTERS.anyone[first.kind], chanceOf(open, `${first.npc.id}-letter`)) : null });
  }
  return out;

  function comesTrue(npc, life, at) {
    const { kind } = life.sign;
    life.sign = null;
    life.rest = day;
    if (!stillOver(life, kind)) { tell(npc, 'calmed', at); return; }
    if (kind === 'hope') { const awake = life.grown > 0; grow(npc, life, awake); tell(npc, awake ? 'awakened' : 'grown', at); return; }
    if (at.isWith) { tell(npc, 'calmed', at); return; }
    if (kind === 'grudge') {
      const side = world.side(npc);
      Object.assign(life, { is: 'turned', since: day, grudge: 30 });
      npc.trust = Math.min(npc.trust, 8);
      npc.faction = side;
      tell(npc, 'turned', at, { side, big: at.met });
      return;
    }
    if (kind === 'fear' && !life.fled) {
      const to = world.refuge(npc);
      life.fled += 1; life.fear = 40;
      leave(npc, life, 'fled', to.spot); tell(npc, 'fled', at, { place: to.text });
      return;
    }
    if (people.filter(p => lifeOf(open, p).is === 'missing').length >= MOST_MISSING) { life.sign = { kind, day }; return; }
    life.city = at.city;
    leave(npc, life, 'missing', null); tell(npc, 'missing', at, { big: at.met });
  }

  function search(npc, life, at) {
    if (!life.seenAt) {
      const to = world.hiding(npc, life.city);
      life.seenAt = day; life.city = to.city; npc.away = { spot: to.spot };
      tell(npc, 'sighted', at, { place: to.text });
      return;
    }
    if (day - life.seenAt < SEARCH_DAYS) return;
    const number = chanceOf(open, `${npc.id}-fate-${day}`);
    const { city } = life;
    delete life.seenAt;
    if (mayDie(npc) && number < FATE.wraith + FATE.dead) {
      die(npc, life, at, number < FATE.wraith ? 'wraith' : 'dead');
      if (number < FATE.wraith) { life.is = 'wraith'; open.wraiths = [...(open.wraiths || []), wraithOf(npc, city)]; }
      return;
    }
    delete npc.away;
    Object.assign(life, { is: 'back', since: day, fear: 38, hope: 45, bent: 'calm', rest: day + CALM_DAYS });
    npc.trust = clamp(npc.trust - 5, 0, 100);
    tell(npc, 'changed', at);
  }
}

// ----- In words -----

const NOW = { fled: '집을 떠나 피난 중이다', missing: '실종되었다', back: '한동안 떠나 있다가 돌아왔다', turned: '지금까지의 자리를 버리고 다른 편에 섰다', dead: '세상을 떠났다', wraith: '그림자가 되어 떠돈다' };
const SIGN = { grudge: '원망이 쌓여 마음이 돌아서고 있다', fear: '겁에 질려 떠날 생각을 한다', despair: '희망을 잃고 사람을 피한다', hope: '무언가를 해낼 것 같은 얼굴이다' };
/** How somebody is, in words: { mood, sign, now, isWorry }. Null for one whose life has not begun yet. */
export function lifeWords(open, npc) {
  const life = seen(open, npc);
  if (!life) return null;
  const mood = !npc.isAlive || life.is === 'missing' ? '' : life.grudge >= 48 ? '원망하고 있다' : life.fear >= 52 ? '불안해한다' : life.hope <= 32 ? '지쳐 있다' : life.hope >= 65 ? '희망에 차 있다' : '그럭저럭 지낸다';
  const grown = npc.isAlive && life.grown ? ['', '전보다 단단해졌다', '스스로 이능력에 눈떴다'][life.grown] : '';
  return { mood, sign: life.sign ? SIGN[life.sign.kind] : '', now: [NOW[life.is] || '', grown].filter(Boolean).join('. '), isWorry: Boolean(troubleOf(open, npc)) };
}
