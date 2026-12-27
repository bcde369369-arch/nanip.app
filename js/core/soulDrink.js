// Soul Drink: whoever falls leaves a soul, the scripture drinks it, and nothing else makes the hero and those who are called grow.
// Beasts are drunk at once; the strong and the human are always asked about, in the meeting of soulBinding.js.

/** What a soul is worth when it is drunk, by its size, and what else a big one leaves behind. */
export const WORTH = { wisp: 50, grudge: 105, great: 235, king: 470, god: 900 };
export const DRUNK_MAX = { great: 5, king: 8, god: 12 }; // More room for 귀력, only once it is weakened
export const SHARE = { called: 0.08, used: 0.16, fed: 0.4 }; // What of a soul's worth reaches those who are called: standing by, having won it, or getting it whole
/** What stays of a soul by the way a thing was ended: beaten down, sent off, or only seen off. */
export const PART = { demon: 1, angel: 0.5, human: 0.5, watcher: 0.3 };
export const TIRES = { step: 0.1, least: 0.3, kinds: 60 }; // The same kind again and again feeds less
export const HUMAN = { more: 1.5, room: 2, eaten: 4, bond: 2 };

/** Whether the hero grows by souls: the open world, once the scripture is there. */
export const isDrinking = state => Boolean(state.story?.open && state.story.souls?.v === 2 && state.powers);

const sum = foe => Object.values(foe.stats || {}).reduce((a, b) => a + b, 0) || 66;
/** A soul's size from what the living one could do. */
export const sizeOf = foe => (sum(foe) < 66 ? 'wisp' : sum(foe) < 80 ? 'grudge' : 'great');
export const beastWorth = foe => Math.max(40, Math.min(180, (sum(foe) - 50) * 4));

/** How much of its worth the same kind still gives. */
export const freshness = (book, name) => Math.max(TIRES.least, 1 - TIRES.step * (book.drunk?.[name] || 0));

/** Remembers one more of a kind. Only the latest kinds are kept, so that a long life stays small. */
export function countDrunk(book, name) {
  const { [name]: had = 0, ...rest } = book.drunk || {};
  book.drunk = Object.fromEntries([...Object.entries(rest), [name, had + 1]].slice(-TIRES.kinds));
}

const BEASTS = new Set(['creature', 'patrol']);
const CAPTAINS = new Set(['siege', 'revolt']);
const PEOPLE = new Set(['ambush', 'hunter', 'houseMen', 'clash', 'feud']); // Nameless ones, who do not come back
const STRONG = 4; // The level from which a beast's soul stands on its own feet

/**
 * What an event leaves behind once it went well: { name, worth, part, ask, human, size, foe }, or null.
 * `ask` means that the soul stays and waits for an answer.
 */
export function fallenOf(event, way, path) {
  if (!event?.foe || way?.leave || way?.flee || way?.sells || way?.loot) return null;
  const { foe, type } = event;
  const part = PART[path] || PART.human;
  const isBeast = BEASTS.has(type) || CAPTAINS.has(type) || foe.faction === '게이트 너머';
  const human = PEOPLE.has(type) || (type === 'sent' && !isBeast);
  const isKilled = path === 'demon' && !event.wraith;
  const strong = isBeast && (CAPTAINS.has(type) || (event.level || 0) >= STRONG);
  const size = CAPTAINS.has(type) ? 'great' : (event.level || 0) >= STRONG ? (event.level >= 5 ? 'king' : 'great') : sizeOf(foe);
  return {
    name: foe.name, foe: { name: foe.name, stats: foe.stats }, size, human, part: event.wraith || !(isBeast || human) ? Math.min(part, PART.angel) : part, // The others live on
    worth: strong || human ? WORTH[size] : beastWorth(foe), ask: isKilled && (strong || human), beast: isBeast
  };
}

const KIND_BY = { PWR: 'martial', AGI: 'martial', VIT: 'body', ARC: 'magic', SNS: 'psychic', INF: 'exorcism' };
export const kindOf = foe => KIND_BY[Object.entries(foe.stats || { VIT: 1 }).sort((a, b) => b[1] - a[1])[0][0]];

/** How the soul of a fallen one looks and what it tells when somebody listens. */
export const REMAINS = {
  human: [
    ['쓰러진 사람은 다시 일어나지 않는다. 그 위에 똑같이 생긴 것이 하나 더 앉아, 식어 가는 제 손을 주무르고 있다.', '시켜서 한 일이라고 한다. 누가 시켰느냐고 묻자 한참 생각한다. 얼굴이 기억나지 않는다고, 돈 받은 날짜만 기억난다고 한다.'],
    ['바닥에 고인 붉은 것 위로 김이 오른다. 김은 흩어지지 않고 어깨가 되고 목이 된다. 목은 아직 꺾인 쪽으로 기울어 있다.', '집에 불을 켜 두고 나왔다고 한다. 그 말만 되풀이한다. 끄러 가야 한다고.'],
    ['입이 열린 채 굳은 얼굴에서 같은 얼굴이 하나 빠져나온다. 그것은 당신의 손부터 본다. 손에 묻은 것이 제 것인지 확인하는 눈이다.', '당신을 먼저 본 순간 달아날까 했다고 한다. 달아났으면 살았겠느냐고 묻는다. 대답을 기다리는 얼굴이다.'],
    ['죽은 사람의 그림자가 몸을 두고 일어선다. 등에 난 구멍으로 뒤편 벽이 보인다. 그림자는 그 구멍에 자꾸 손을 넣어 본다.', '오늘이 마지막 일이었다고 한다. 다들 그렇게 말하는 줄 알지만 자기는 정말이었다고 한다.']
  ],
  beast: [
    ['김이 오르는 사체 위로 같은 모양의 검은 것이 천천히 몸을 일으킨다. 갈라진 배에서 아직 소리가 난다. 여러 사람의 목소리다.', '말이 아니라 냄새로 전해 온다. 먼 곳의 흙냄새다. 그쪽에서도 무언가에 쫓겨 왔다.'],
    ['잘린 자리마다 검은 실이 기어 나와 서로를 찾는다. 다 이어지자 눈이 뜬다. 살아 있을 때보다 하나 많다.', '배가 고팠던 적은 없다고 한다. 멈추면 더 큰 것이 뒤에서 먹기 때문에 앞으로 왔다고 한다.'],
    ['쓰러진 자리의 땅이 숨을 쉰다. 부풀었다 꺼질 때마다 그 형체가 조금씩 또렷해진다. 이빨이 가장 먼저 돌아온다.', '이름을 묻자 처음으로 가만히 있는다. 그쪽에서는 아무도 이름을 묻지 않았다.']
  ]
};

/** A few words when the scripture drinks by itself. {n} is what fell. */
export const GULPS = [
  '죽은 {n}의 입에서 검은 김이 새어 나온다. 손바닥이 저절로 그쪽을 향한다. 막을 새도 없이 빨려 든다. 혀끝에 쇠 맛이 돈다.',
  '{n}의 사체가 눈앞에서 쪼그라든다. 가죽만 남을 때까지 세 번 숨을 쉬었을 뿐이다. 배가 부르다. 그 사실이 가장 싫다.',
  '품속의 경전이 저 혼자 펼쳐진다. {n}에게서 뽑혀 나온 것이 글자 사이로 스며들고, 종이가 꿀꺽 소리를 낸다.',
  '눈 안쪽의 푸른 숫자가 오른다. {n}의 마지막 경련이 당신의 손목에서 똑같이 한 번 되풀이된다.',
  '검은 것이 핏줄을 거꾸로 타고 올라온다. 심장에 닿는 순간 {n}의 눈으로 당신을 본다. 아주 잠깐이다. 당신이 더 무서운 쪽이었다.'
];
