// Adventure: puts together a different story for every game after the prologue.
// The die gives the first ability; the seed in the save decides everything else, so reloading never changes it.
import { ADVERSARIES, COMPANIONS, DAUGHTERS } from './adventurePeople.js?v=1.0.0';
import { ENDS, HOMES, SECRETS } from './adventureEnds.js?v=1.0.0';
import { FOE_SOULS } from './foeSouls.js?v=1.0.0';
import { DEEP_ROAD, deepRooms, roomsFor } from './tomb.js?v=1.6.0';
import { OBSTACLES, OUTSIDES } from './adventureWorlds.js?v=1.0.0';
import { VOICES } from './adventureVoices.js?v=1.1.0';
import { createSouls, seeded } from './soulEngine.js?v=1.9.0';
import { DEMONS } from './demons.js?v=1.3.0';
import { firstDemon, firstSoul, giftOf } from './soulBinding.js?v=1.49.0';
import { PEOPLE, TRUTHS } from './earthStory.js?v=1.6.0';
import { openBook, openEndings, worldNow } from './openWorld.js?v=1.120.0';
import { BOTTLE_LAST_LINES } from './oldManScenes.js?v=1.4.0';

const SOUL_SCENES = [0, 2, 3, 5, 6, 7, 10]; // The first ability comes at once, six more on the way
const MIDDLE = ['friend1', 'trace', 'foe', 'price', 'friend2']; // These may come in any order
const FIRST_MIDDLE = 3; // After the voice, the way out and the world outside
const REUNION = FIRST_MIDDLE + MIDDLE.length;
const GOOD_ENDS = ['gatekeeper', 'abyssFather', 'wayHome', 'twoOfUs'];

/** The last lines of the prologue as it was in the first adventures (plan.v 1). */
export const LAST_LINES = '그리고 그 고통 속에서, 목소리가 들려왔다.\n말이 아니었다. 소리도 아니었다. 머릿속 가장 깊은 곳에서 직접 울리는, 늙고 메마른 음성이었다.';

const ABOUT = '플레이어는 열한 살 딸 윤수정을 찾는 아버지 윤대성이다. 이혼하고 대구에서 혼자 사는 마흔세 살 회사원이다. 체험학습을 간 딸이 의성 운봉사 산불에서 사라졌다. 딸을 찾아 산에 들어간 그는 땅 밑으로 떨어졌고, 시체 더미 위에서 연 상자 속 경전이 몸에 새겨졌다. 그때부터 머릿속에서 늙고 메마른 음성이 들린다. 귀력은 경전의 힘을 부르는 기운이다. 주인공과 수정은 가족이다. 가족애만 그린다.';

// Since plan.v 2 the old man tells his story to everybody, and the ability is the hero's own
const ABOUT_BOTTLE = '플레이어는 열한 살 딸 윤수정을 찾는 아버지 윤대성이다. 이혼하고 대구에서 혼자 사는 마흔세 살 회사원이다. 체험학습을 간 딸이 의성 운봉사 산불에서 사라졌다. 딸을 찾아 산에 들어간 그는 땅 밑으로 떨어졌고, 시체 더미 위에서 연 상자 속 칠혼기록경이 몸에 새겨졌다. 칠혼기록경은 멸문한 퇴마 가문의 두 다리 잃은 노인이 만든 경전으로, 영혼을 금제하여 종으로 부리게 해 준다. 상자 안의 물을 앞에 두고 그는 자기 안에 잠들어 있던 이능력 하나를 깨웠다. 귀력은 영혼을 붙들고 이능력을 쓰는 데 드는 기운이다. 주인공과 수정은 가족이다. 가족애만 그린다.';
const ABOUT_SOUL = '플레이어는 열한 살 딸 윤수정을 찾는 아버지 윤대성이다. 이혼하고 대구에서 혼자 사는 마흔세 살 회사원이다. 체험학습을 간 딸이 의성 운봉사 산불에서 사라졌다. 딸을 찾아 산에 들어간 그는 땅 밑으로 떨어졌고, 시체 더미 위에서 연 상자 속 칠혼기록경이 몸에 새겨졌다. 칠혼기록경은 멸문한 퇴마 가문의 두 다리 잃은 노인이 만든 경전으로, 영혼을 금제하여 종으로 부리게 해 준다. 상자 안의 병에 들어 있던 혼 하나가 그의 첫 종이 되었다. 운봉사 지하의 전각은 백여덟 짐승 가운데 하나인 아르가쉬를 봉인하던 곳인데, 이번 불에 결계가 깨져 짐승은 이미 땅 위로 나갔다. 귀력은 영혼을 붙들고 종을 부리는 데 드는 기운이다. 주인공과 수정은 가족이다. 가족애만 그린다.';
const ONE_BOTTLE = '상자 안의 병에 들어 있던 혼 하나가 그의 첫 종이 되었다.';
const OTHER_VOICE = '침묵은 오래가지 않았다. 노인이 아니었다. 이 경전을 먼저 열었던 누군가의 목소리가, 깨어난 힘의 결을 따라 올라온다.';

const byId = (list, id) => list.find(x => x.id === id);

const hasFinal = word => { const code = word.charCodeAt(word.length - 1) - 0xAC00; return code >= 0 && code < 11172 && code % 28 > 0; };
const PARTICLES = { 이: ['이', '가'], 은: ['은', '는'], 을: ['을', '를'], 과: ['과', '와'], 이다: ['이다', '다'] };
const withParticle = (word, particle) => word + PARTICLES[particle][hasFinal(word) ? 0 : 1];

const fits = (outside, { kind, daughter, foe }) => !(outside.not.voices || []).includes(kind)
  && !(daughter && outside.not.daughters.includes(daughter.id)) && !(foe && outside.not.adversaries.includes(foe.id));

/** Chooses the pieces of one adventure. `offer` is the first ability the die gave. */
export function planAdventure(seed, offer) {
  let n = 7000; // Far away from the numbers the abilities use
  const pick = list => list[Math.floor(seeded(seed, n++) * list.length)];
  const kind = offer.kind;
  const outside = pick(OUTSIDES.filter(o => fits(o, { kind })));
  const daughter = pick(DAUGHTERS.filter(d => fits(outside, { kind, daughter: d })));
  const foe = pick(ADVERSARIES.filter(a => fits(outside, { kind, foe: a }) && !(a.not?.daughters || []).includes(daughter.id)));
  const friends = COMPANIONS.filter(c => !outside.not.companions.includes(c.id));
  const friend1 = pick(friends);
  const friend2 = pick(friends.filter(f => f !== friend1));
  const left = [...MIDDLE];
  const order = MIDDLE.map(() => { const part = pick(left); left.splice(left.indexOf(part), 1); return part; });
  return {
    v: 2, seed, kind, ability: offer.name, voice: VOICES[kind].name || offer.name.split(' ').slice(1).join(' '),
    obstacle: pick(OBSTACLES).id, outside: outside.id, daughter: daughter.id, friends: [friend1.id, friend2.id], foe: foe.id, secret: pick(SECRETS).id, order
  };
}

/** How many different storylines there are, leaving abilities and choices aside. */
export function countStorylines() {
  const orders = MIDDLE.reduce((product, _, i) => product * (i + 1), 1);
  let sum = 0;
  for (const kind of Object.keys(VOICES)) for (const outside of OUTSIDES.filter(o => fits(o, { kind }))) {
    const friends = COMPANIONS.length - outside.not.companions.length;
    for (const daughter of DAUGHTERS.filter(d => fits(outside, { kind, daughter: d }))) {
      sum += friends * (friends - 1) * ADVERSARIES.filter(a => fits(outside, { kind, foe: a }) && !(a.not?.daughters || []).includes(daughter.id)).length;
    }
  }
  return sum * OBSTACLES.length * SECRETS.length * orders;
}

/** A number of its own for every plan, used to number the endings. */
function storylineNumber(plan) {
  const at = (list, id) => list.findIndex(x => (x.id || x) === id);
  const digits = [
    [Object.keys(VOICES).indexOf(plan.kind), 6], [at(OBSTACLES, plan.obstacle), OBSTACLES.length], [at(OUTSIDES, plan.outside), OUTSIDES.length],
    [at(DAUGHTERS, plan.daughter), DAUGHTERS.length], [at(COMPANIONS, plan.friends[0]), COMPANIONS.length], [at(COMPANIONS, plan.friends[1]), COMPANIONS.length],
    [at(ADVERSARIES, plan.foe), ADVERSARIES.length], [at(SECRETS, plan.secret), SECRETS.length]
  ];
  return digits.reduce((sum, [digit, base]) => sum * base + digit, 0);
}

/** Turns written pieces into scenes. `words` fills in names, `ids` says who is meant by a role. */
function sceneMaker(words, ids) {
  const fill = text => text.replace(/\{(음성|능력)(?:\|(이다|이|은|을|과))?\}/g, (_, key, particle) => (particle ? withParticle(words[key], particle) : words[key]));
  const makeScene = (piece, { loc, npcs, friend }) => {
    const idOf = role => ({ 음성: ids.voice, 적: ids.foe, 동료: friend })[role];
    return {
      loc, npcs, title: piece.title, text: fill(piece.text),
      choices: piece.choices.map(([path, stat, dc, text, win, lose, options = {}]) => {
        const [role, to] = options.f?.split(':') || [];
        return {
          path, stat, dc, text: fill(text), win: fill(win), lose: fill(lose), isFight: Boolean(options.fight || options.duel),
          fate: role ? { npc: idOf(role), to } : null, skill: null, foe: options.foe ? idOf(options.foe) : null,
          mark: options.mark ? { npc: idOf(options.mark[0]), by: options.mark[1], label: options.mark[2] } : null, duel: options.duel || null
        };
      })
    };
  };
  return { fill, makeScene };
}

/** The base world telling the adventure of this plan. */
export function composeAdventure(base, plan) {
  const hasBottle = plan.v >= 2;
  const voice = VOICES[plan.kind];
  const opening = hasBottle ? { ...voice.first, ...(voice.again || { text: `${OTHER_VOICE}\n\n${voice.first.text}` }) } : voice.first;
  const lastLines = hasBottle ? BOTTLE_LAST_LINES : LAST_LINES;
  const obstacle = byId(OBSTACLES, plan.obstacle);
  const outside = byId(OUTSIDES, plan.outside);
  const daughter = byId(DAUGHTERS, plan.daughter);
  const friends = plan.friends.map(id => byId(COMPANIONS, id));
  const foe = byId(ADVERSARIES, plan.foe);
  const secret = byId(SECRETS, plan.secret);

  const ids = { voice: `v-${plan.kind}`, foe: `a-${foe.id}`, friends: friends.map(f => `c-${f.id}`) };
  const { fill, makeScene } = sceneMaker({ 음성: plan.voice, 능력: plan.ability }, ids);

  const middle = {
    friend1: () => makeScene(friends[0], { loc: 'road', npcs: [ids.friends[0]], friend: ids.friends[0] }),
    friend2: () => makeScene(friends[1], { loc: 'road', npcs: [ids.friends[1]], friend: ids.friends[1] }),
    trace: () => makeScene(daughter.trace, { loc: 'road', npcs: [] }),
    foe: () => makeScene(foe.first, { loc: 'road', npcs: [ids.foe] }),
    price: () => makeScene(voice.price, { loc: 'refuge', npcs: [ids.voice] })
  };
  const secretScene = makeScene(secret, { loc: 'temple', npcs: ['sujeong', ids.voice] });
  for (const choice of secretScene.choices) if (choice.path === 'human') choice.mark = { npc: ids.foe, by: 2, label: secret.mark };
  const scenes = [
    makeScene(opening, { loc: 'tomb', npcs: [ids.voice] }),
    makeScene(obstacle, { loc: 'tomb', npcs: [ids.voice] }),
    makeScene(outside, { loc: 'road', npcs: [ids.voice] }),
    ...plan.order.map(part => middle[part]()),
    makeScene(daughter.reunion, { loc: 'nest', npcs: ['sujeong'] }),
    secretScene,
    makeScene(foe.last, { loc: 'temple', npcs: ['sujeong', ids.foe] })
  ];
  for (const i of SOUL_SCENES) scenes[i].soul = true;
  scenes.at(-1).isLastBeforeEnd = true;
  if (hasBottle) scenes.at(-1).foeSoul = { npc: ids.foe, ...FOE_SOULS[foe.id] };
  const act = (title, goal, from, to) => ({ title, goal, scenes: scenes.slice(from, to) });
  const foeFrom = FIRST_MIDDLE + plan.order.indexOf('foe');
  const both = `${withParticle(friends[0].npc.name, '과')} ${withParticle(friends[1].npc.name, '이')}`;

  const locations = [
    { id: 'tomb', name: '운봉사 지하', danger: 3, priceMultiplier: 1, safeRest: false, neighbors: ['temple'], desc: '천 년 된 절 아래 숨겨진 돌방과 통로. 시체와 뼈가 산을 이루고, 석상들이 벽을 등지고 서 있다.' },
    { id: 'temple', name: outside.place[0], danger: 3, priceMultiplier: 1.2, safeRest: false, neighbors: ['tomb', 'road'], desc: outside.place[1] },
    { id: 'road', name: '산 아래 길', danger: 2, priceMultiplier: 1, safeRest: false, neighbors: ['temple', 'refuge', 'nest', 'lair'], desc: outside.fact },
    { id: 'refuge', name: outside.refuge[0], danger: 1, priceMultiplier: 1, safeRest: true, shop: true, neighbors: ['road'], desc: outside.refuge[1] },
    // Not on the map until the story has been there
    { id: 'nest', from: REUNION, name: daughter.place[0], danger: 3, priceMultiplier: 1, safeRest: false, neighbors: ['road'], desc: daughter.place[1] },
    { id: 'lair', from: foeFrom + 1, name: foe.lair[0], danger: 4, priceMultiplier: 1.3, safeRest: false, neighbors: ['road'], desc: foe.lair[1] }
  ];
  const person = (id, npc, locationId, trust, secretText = '') => ({ id, faction: '경전', ...npc, locationId, trust, secret: secretText, knownFacts: [] });
  const npcs = [
    { ...base.npcs.find(n => n.id === 'sujeong'), locationId: 'nest', secret: '', knownFacts: [] },
    person(ids.voice, { ...voice.npc, name: plan.voice }, 'tomb', 25),
    person(ids.friends[0], friends[0].npc, 'road', 35),
    person(ids.friends[1], friends[1].npc, 'road', 35),
    person(ids.foe, foe.npc, 'lair', 5)
  ];

  return {
    ...base,
    scenario: undefined,
    locations,
    npcs,
    factions: [...new Set(npcs.map(n => n.faction))],
    quests: [
      { id: 'q-tomb', title: '눈 감은 석상들', desc: '운봉사 지하에서 판정 2회 성공', targetLoc: 'tomb', goal: 2, progress: 0, completed: false, reward: { xp: 80, gold: 90, item: '' } },
      { id: 'q-road', title: '낯선 길', desc: '산 아래 길에서 판정 3회 성공', targetLoc: 'road', goal: 3, progress: 0, completed: false, reward: { xp: 80, gold: 80, item: '전술 보급팩' } },
      { id: 'q-temple', title: '다시 산으로', desc: '운봉사에서 판정 2회 성공', targetLoc: 'temple', goal: 2, progress: 0, completed: false, reward: { xp: 90, gold: 100, item: '금창약' } }
    ],
    openingText: lastLines,
    opening: () => lastLines,
    story: {
      ...base.story,
      about: hasBottle ? ABOUT_BOTTLE : ABOUT,
      plan,
      number: storylineNumber(plan),
      voiceName: plan.voice,
      // Each truth is given to the AI only from the scene that brings it up
      facts: [
        { from: 0, text: fill(voice.fact) }, ...(hasBottle && !voice.again ? [{ from: 0, text: '경전에는 그것을 먼저 열었던 이들의 목소리가 남아 있다. 지금 들리는 음성은 주인공의 이능력과 닮은 힘을 쓰던 이다. 경전을 만든 노인은 말을 마치고 침묵했다.' }] : []), { from: 2, text: outside.fact }, { from: foeFrom, text: foe.fact },
        { from: REUNION, text: daughter.fact }, { from: REUNION + 1, text: fill(secret.fact) }
      ],
      acts: [
        act('땅 밑의 음성', '산 채로 이곳을 나간다', 0, 2),
        act('달라진 세상', '무엇이 달라졌는지 알아낸다', 2, 4),
        act('흔적을 따라', '수정이의 흔적을 쫓는다', 4, 6),
        act('딸이 있는 곳', '수정이에게 닿는다', 6, 9),
        act('마지막 밤', '감추어진 일을 마주한다', 9, 11)
      ],
      finale: {
        title: '마지막 선택', goal: '이 힘으로 무엇을 할지 정한다', loc: 'temple', npcs: ['sujeong', ids.voice, ...ids.friends],
        text: fill(`${secret.finale}\n\n${both} 조금 떨어진 곳에서 당신을 기다린다.`),
        choices: [['angel', 'ARC', 14], ['demon', 'PWR', 14], ['human', 'INF', 14], ['watcher', 'SNS', 13]].map(([path, stat, dc], i) => ({ path, stat, dc, text: fill(secret.last[i]) }))
      },
      endings: Object.fromEntries(Object.entries(ENDS).map(([key, { title, text }]) => [key, {
        title, text: fill(text.replace('{마무리}', () => secret.settled[GOOD_ENDS.includes(key) ? 0 : 1]).replace('{집}', () => HOMES[daughter.id]))
      }])),
      extraEndings: [],
      boundFates: hasBottle ? { [ids.foe]: FOE_SOULS[foe.id].bound } : {},
      fates: Object.fromEntries([[ids.voice, voice.fates], [ids.friends[0], friends[0].fates], [ids.friends[1], friends[1].fates], [ids.foe, foe.fates]]
        .map(([id, fates]) => [id, Object.fromEntries(Object.entries(fates).map(([to, text]) => [to, fill(text)]))])),
      city: outside.city,
      cityId: outside.id,
      links: []
    }
  };
}

/** What was seen first above the ground in games begun before the rooms of tomb.js. */
const OUTSIDE = '재 섞인 바람이 얼굴에 닿는다. 당신은 불탄 운봉사 마당에 서 있다. 해가 뜨는지 지는지 알 수 없는 하늘에, 세로로 가느다란 금이 가 있다.\n\n주머니에서 휴대폰이 켜진다. 밀린 뉴스가 한꺼번에 뜬다. 어젯밤 세계 곳곳에서 하늘이 갈라졌다. 어떤 나라는 문을 닫았고, 어떤 나라에서는 사람이 하늘을 날았다고 한다. 부재중 전화는 스물두 통. 수정이의 이름은 없다.\n\n수정이는 살아 있다. 어디엔가. 이 산이든, 지구 반대편이든.';

/** Chooses what an open game keeps from beginning to end: its seed and the one truth. `offer` is the ability in the bottle. */
export function planOpen(seed, offer) {
  const pick = (list, n) => list[Math.floor(seeded(seed, 7100 + n) * list.length)];
  return { v: 4, seed, kind: offer.kind, ability: offer.name, voice: VOICES[offer.kind].name || offer.name.split(' ').slice(1).join(' '), obstacle: pick(OBSTACLES, 1).id, truth: pick(TRUTHS, 2).id };
}

/** The same for the way that begins with a soul in the bottle. The old man himself is the voice; `first` is the servant. */
export function planDeep(seed, demon = null) {
  const { obstacle, truth } = planOpen(seed, giftOf(seed));
  const first = demon ? firstDemon(seed, demon) : firstSoul(seed);
  return { v: demon ? 6 : 5, seed, kind: 'exorcism', ability: first.skill.name, voice: VOICES.exorcism.name, obstacle, truth, first: { name: first.name, kind: first.skill.kind, ...(demon ? { demon } : {}) } };
}

/** The world of an open game as far as it never changes. What changes is kept in the save, see openWorld.js. */
export function composeOpen(base, plan) {
  const voice = VOICES[plan.kind];
  const { fill, makeScene } = sceneMaker({ 음성: plan.voice, 능력: plan.ability }, {});
  const opening = { ...voice.first, ...(voice.again || { text: `${OTHER_VOICE}\n\n${voice.first.text}` }) };
  const place = { loc: 'tomb', npcs: [] };
  const person = npc => ({ secret: '', knownFacts: [], locationId: 'offstage', ...npc });
  return {
    ...base,
    scenario: undefined,
    locations: [{ id: 'tomb', name: '운봉사 지하', danger: 2, priceMultiplier: 1, safeRest: false, neighbors: [], desc: '천 년 된 절 아래 숨겨진 돌방.' }],
    npcs: [person(base.npcs.find(n => n.id === 'sujeong')), ...PEOPLE.map(({ after, day, night, ...npc }) => person(npc))],
    factions: [],
    quests: [],
    openingText: BOTTLE_LAST_LINES,
    opening: () => BOTTLE_LAST_LINES,
    story: {
      ...base.story,
      open: true,
      about: plan.v >= 6 ? ABOUT_SOUL.replace(ONE_BOTTLE, `상자 안에는 고대 악마를 봉한 병이 넷 있었고, 그가 연 병에서 나온 ${withParticle(plan.first.name, '이')} 그의 첫 종이 되었다.`) : plan.v >= 5 ? ABOUT_SOUL : ABOUT_BOTTLE,
      plan,
      // Who speaks to the hero under the ground: the demon that was chosen, or the old man in games from before the four bottles
      voiceName: plan.first?.demon ? plan.first.name : plan.voice,
      voice: { ...voice.npc, fact: fill(voice.fact), ...(plan.first?.demon ? { voice: DEMONS[plan.first.demon].mind } : {}) },
      ...(plan.v >= 5 ? { rooms: deepRooms(plan.first), road: DEEP_ROAD } : plan.v >= 4 ? { rooms: roomsFor(plan.kind) } : {}),
      pieces: { opening: makeScene(opening, place), obstacle: makeScene(byId(OBSTACLES, plan.obstacle), place) },
      outside: OUTSIDE,
      finale: {
        title: '마지막 선택', goal: '이 힘으로 어떻게 살 것인지 정한다', loc: 'home', npcs: ['sujeong'],
        text: '수정이가 옆에서 잠들어 있다. 창밖의 하늘에는 아직 금이 가 있다.\n\n손바닥의 문양이 희미하게 빛난다. 여기까지 온 길이 거기 다 적혀 있는 것 같다. 이제 어떤 사람으로 살 것인지, 당신이 정해야 한다.',
        choices: [
          ['angel', 'ARC', 14, '문이 열린 곳마다 찾아가 막아서는 사람이 된다.'], ['demon', 'PWR', 14, '아무도 딸을 건드리지 못할 만큼 두려운 이름이 된다.'],
          ['human', 'INF', 13, '수정이의 손을 잡고 집으로 돌아간다.'], ['watcher', 'SNS', 13, '세상의 일에서 물러나 조용한 곳에서 지켜본다.']
        ].map(([path, stat, dc, text]) => ({ path, stat, dc, text }))
      },
      acts: [], endings: openEndings(), extraEndings: [], fates: {}, links: []
    }
  };
}

const composed = new Map();

/** The world a saved adventure is played in, or null when the save belongs to another kind of story. */
export function adventureWorld(base, state) {
  const plan = state.story?.adventure;
  if (!plan) return null;
  const key = `${base.id}|${JSON.stringify(plan)}`;
  if (!composed.has(key)) composed.set(key, plan.v >= 3 ? composeOpen(base, plan) : composeAdventure(base, plan));
  return worldNow(composed.get(key), state);
}

/** A new adventure: which one it is follows from the ability the bottle will wake. */
export function newAdventure(base, rng = Math.random) {
  const { seed } = createSouls(rng);
  return composeAdventure(base, planAdventure(seed, giftOf(seed)));
}

/** A new game in the open world. `isDeep`: with the soul in the bottle and the hall under the ground, as every new game of a player is; `demon`: whose bottle was opened. */
export function newOpenGame(base, rng = Math.random, { isDeep = false, demon = null } = {}) {
  const { seed } = createSouls(rng);
  return composeOpen(base, isDeep || demon ? planDeep(seed, demon) : planOpen(seed, giftOf(seed)));
}

/** Everybody and every kind of world an adventure can bring, for the collection of endings. */
export function adventureBook() {
  const cast = [
    ...Object.entries(VOICES).map(([kind, v]) => ({ id: `v-${kind}`, name: v.name || '경전에 묶인 요괴', fates: v.fates })),
    ...COMPANIONS.map(c => ({ id: `c-${c.id}`, name: c.npc.name, fates: c.fates })),
    ...ADVERSARIES.map(a => ({ id: `a-${a.id}`, name: a.npc.name, fates: a.fates, bound: FOE_SOULS[a.id].bound }))
  ];
  const open = openBook();
  return { endings: { ...open.endings, ...ENDS }, cast: [...open.cast, ...cast], cities: [...open.cities, ...OUTSIDES.map(({ id, name, city }) => ({ id, name, city }))] };
}
