// The fight for a city as it goes, minute by minute, between the siren and the end that earthWar.js decides.
// Nothing is kept: every line follows from the city, the day it began and the minute, so whoever looks in later reads the same. `lean`: -1 to 1, how the fight will end as things stand.
import { RISE_DAYS, SIEGE_DAYS, endOf } from './earthWar.js?v=1.9.0';
import { getCity } from './earthAtlas.js?v=1.1.0';
import { fill } from './particles.js?v=1.0.0';
import { dawnOf } from './realClock.js?v=1.1.0';
import { MORE } from './frontWords.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.9.0';

export const FRONT = { STEP: 0.15, LOW: 25, HIGH: 72, TURN: 5 }; // STEP: hours of the game between two lines of one city
const PLACES = ['서쪽 다리', '시청 광장', '지하철 환승 통로', '병원 옥상', '고가도로', '시장 골목', '정수장', '버스 차고지', '도서관', '소방서 뒷길', '철교', '방송탑', '주차장 5층', '종탑', '곡물 창고', '발전소 정문', '우체국 계단', '경기장 북문', '터널 입구', '호텔 로비', '공사장', '세관 건물', '동쪽 언덕', '강변도로'];
// {p} the place, {k} who holds the city, {r} what they are, {x} the one who leads the invaders, {n} the invaders, {a} the one out for revenge, {o} the one to avenge
export const LINES = {
  grind: [
    '{p}에서 총성이 이어진다. 어느 쪽도 물러서지 않는다.', '{p}의 주인이 한 시간 사이에 두 번 바뀌었다.', '{n:이} {p:을} 두드린다. 문은 아직 문이다.', '{p}에 모래주머니가 한 줄 더 쌓인다. 나르는 사람 중에 은행원도 있고 제빵사도 있다.', '{p} 쪽이 조용해졌다. 조용한 쪽을 아무도 좋아하지 않는다.',
    '양쪽이 {p}에서 부상자를 거두고 있다. 십 분쯤 아무도 쏘지 않는다.', '{p}의 가로등이 하나씩 꺼진다. 누가 끄는지는 보이지 않는다.', '탄약이 {p}까지 사람 손으로 올라간다. 줄이 길다.', '{p}에서 연기가 오른다. 바람이 도시 쪽으로 분다.', '{r} {k:이} {p}의 지도를 새로 그린다. 지울 것이 많다.',
    '확성기 소리가 {p:을} 넘어온다. 항복하라는 말은 아니다. 이름을 부르고 있다.', '{p}에서 문짝을 뜯어 방패를 만든다. 문패가 그대로 달려 있다.', '정찰 나간 셋 중 둘이 {p:으로} 돌아왔다. 세 번째 자리를 비워 둔다.', '{x}의 깃발이 {p} 앞에 멈췄다. 재고 있는 것이다.', '{p}의 시계가 멎었다. 사람들은 포성으로 시간을 센다.', '{k:이} 물통을 들고 {p:을} 돈다. 한 사람에 두 모금씩이다.',
    '{p}에서 저격이 한 발. 그 뒤로 아무도 고개를 들지 않는다.', '{n}의 전령이 {p} 앞에 돌을 놓고 간다. 돌에는 사람 수가 적혀 있다. 거의 맞다.', '{p}의 벽에 구멍이 났다. 책장으로 막는다. 책은 빼지 않았다.', '두 이능력자가 {p} 위에서 부딪쳤다. 창문이 네 블록까지 나갔다.', '{p}에서 멈춘 트럭을 사람들이 밀어 올린다. 시동은 걸리지 않는다.', '{k:이} {p}에서 무전기를 바꿔 든다. 아까 것은 이제 저쪽 말만 나온다.',
    '{x:이} 앞줄을 바꾼다. 물러난 줄은 상처를 감추지 않는다.', '{p}에 비가 온다. 불은 꺼졌고 진흙이 무릎까지 온다.', '{p}의 땅이 두 번 울렸다. 밑에서 무언가 파고 있다.', '{p}에서 의사 한 명이 양쪽을 다 꿰매고 있다. 아무도 말리지 않는다.', '드론 하나가 {p} 위를 돈다. 누구 것인지 묻는 사이에 떨어졌다.'
  ],
  losing: [
    '{p:이} 뚫렸다. 남은 선은 하나다.', '{p}의 무전이 응답하지 않는다. 세 번째 부르고 있다.', '{n:이} {p:을} 지났다. 지나온 길에 불이 켜지지 않는다.', '피란 줄이 {p}까지 이어졌다. 뒤쪽 줄이 뛰기 시작한다.', '{r} {k:이} 물러나라고 말한다. 자신은 {p}에 남는다.', '{p}에서 마지막 탄약 상자가 열렸다. 절반이 비어 있다.',
    '{x:이} {p}에 직접 나타났다. 앞줄이 말없이 갈라진다.', '{p}의 문이 안쪽에서 열렸다. 누가 열었는지 말하는 사람이 없다.', '다친 사람들을 {p:으로} 옮긴다. 침대가 모자라 문짝을 쓴다.', '{p:이} 불탄다. 끄러 가는 사람이 없다.', '{n}의 그림자가 {p} 벽을 넘어온다. 몸은 아직 오지 않았다.', '{r} {k:이} {p}에서 명단을 태운다. 넘겨주지 않으려는 것이다.', '{p}에서 흰 천이 올라갔다가 다시 내려온다. 안에서 다투고 있다.', '{x:이} {p}의 문을 두드린다. 이미 열린 문이다. 예의인지 조롱인지 모른다.', '방송국이 {p}의 소식을 읽다가 멈춘다. 종이 넘기는 소리만 난다.'
  ],
  winning: [
    '{p:을} 되찾았다. 누가 창문에 이불보를 흔든다.', '{n:이} {p}에서 물러난다. 뒷걸음이 아니라 등을 보인다.', '{k:이} {p}에서 웃는 것을 봤다는 사람이 있다. 아무도 믿지 않는다.', '{p}의 바리케이드가 앞으로 옮겨 간다. 이번에는 앞으로다.', '이웃 도시의 트럭이 {p}에 닿았다. 빵과 탄약이 반씩 실려 있다.', '{x}의 깃발이 {p}에서 보이지 않는다.',
    '{p}에 불이 들어왔다. 사람들이 전구를 올려다본다.', '{p} 앞에 버려진 무기가 쌓인다. {n}의 것이다.', '{r} {k:이} {p}의 사람들을 세 시간씩 재운다. 사흘 만의 잠이다.', '{p}에서 노랫소리가 들린다. 음정은 엉망이다.', '{n}의 나팔이 {p} 너머에서 두 번 울렸다. 모이라는 소리라고 한다.', '{p}의 다친 사람들이 스스로 걸어 내려온다.', '{x:이} 줄을 다시 세운다. 줄이 아까보다 짧다.', '{p}에서 잡힌 {n}의 병사가 물을 청한다. 누가 물통을 던져 준다.', '{k:이} {p}에 의자를 놓고 앉았다. 이틀 만에 처음 앉는다.'
  ],
  breaks: ['{p:이} 한꺼번에 무너졌다. 먼지 속에서 사람들이 이름을 부른다.', '{x:이} 신호를 올렸다. {p:이} 삼십 분 만에 넘어갔다.', '{p} 지하에서 {n:이} 올라왔다. 아무도 바닥을 보고 있지 않았다.', '{p:을} 지키던 줄이 끊겼다. 끊긴 자리로 {n:이} 쏟아진다.', '안개가 {p:을} 덮었다. 걷혔을 때 그 자리에 다른 깃발이 있다.'],
  rallies: ['{k:이} 직접 {p:으로} 뛰어들었다. 뒤에서 사람들이 따라 뛴다.', '밤새 숨어 있던 사람들이 {p}의 뒤를 쳤다. {n:이} 둘로 갈라진다.', '{p}에서 이능력자 하나가 손을 들었다. 다리 위가 텅 비었다.', '{p}의 종이 울린다. 멀쩡한 사람은 모두 나오라는 소리다.', '{r} {k:이} {p}의 다리를 끊었다. 건너오던 것들이 함께 떨어진다.'],
  opening: ['사이렌이 울린다. {r} {k:이} 외투를 걸치며 뛰어나온다.', '{n}의 맨 앞줄이 보인다. 이끄는 자는 {x}.', '역으로 가는 길과 방어선으로 가는 길이 갈린다. {p} 앞에서 가족들이 갈라선다.', '{p}에 첫 불이 올랐다. 아직은 하나다.'],
  last: ['양쪽 모두 {p:으로} 모인다. 여기서 끝날 것이다.', '{k:이} 남은 사람을 센다. 두 번 세고 수첩을 덮는다.', '{x:이} {p} 앞에 섰다. 더 보낼 줄이 없는 것은 저쪽도 마찬가지다.', '무전기마다 같은 말이 돈다. 해가 뜰 때까지만.', '{p}에서 마지막 줄이 일어선다. 앉아 있을 자리가 없어서다.'],
  night: ['{p}의 불을 모두 껐다. 숨소리로 옆 사람을 확인한다.', '어둠 속에서 누가 {p:을} 두드린다. 암호는 맞다. 목소리가 다르다.', '{p} 위로 달이 떴다. 저쪽의 눈들이 한꺼번에 빛난다.', '새벽 근무가 {p:으로} 올라간다. 내려오는 줄이 더 짧다.', '{p}에서 누가 잠꼬대를 한다. 아무도 깨우지 않는다.'],
  revenge: ['{a:이} {p}에 도착했다. {x:이} 어디 있느냐고만 묻는다.', '{a:은} 쉬지 않는다. 칼집에 새긴 이름은 {x}.', '{p}에서 {a:이} {x:을} 보았다. 거리가 백 걸음도 되지 않았다.', '{x}의 앞줄이 {p}에서 열렸다. 연 사람은 {a} 혼자다.'],
  legion: ['{n:이} {p} 앞에서 명단을 읽는다. 읽힌 집의 불이 꺼진다.', '{p}의 문패가 모두 떼어졌다. 숫자가 대신 걸려 있다.', '하늘에서 사슬이 내려와 {p}의 지붕을 붙든다. 건물이 조금 기운다.', '{x:이} {p}에서 장부를 넘긴다. 넘길 때마다 어느 창문이 조용해진다.'],
  horn: ['뿔나팔이 세 번 울렸다. {p}의 유리가 남김없이 떨어진다.', '집채만 한 짐승이 {p:을} 들이받는다. 두 번째에 벽이 휜다.', '{x:이} {p} 앞에서 방패를 두드린다. 일대일로 붙자는 뜻이라고 한다.', '{n:이} {p}의 쓰러진 적에게 외투를 덮고 지나간다. 이긴 쪽의 예의라고 한다.'],
  winter: ['{p}에 눈이 내린다. 이 도시는 지금 여름이다.', '흰 마차가 {p}에 섰다. 문이 열리고, 아무도 내리지 않는다.', '{p:을} 지키던 여섯이 선 채로 얼었다. 하나는 웃고 있다.', '{x:이} {p:으로} 초대장을 보냈다. 받은 사람의 손끝이 하얗다.'],
  swarm: ['{p}에서 울음소리가 난다. 달려간 사람은 돌아오지 않았다.', '{p}의 사람들이 신발을 벗었다. 발소리가 그것들을 부른다.', '{n:이} {p:을} 지나간다. 지나가는 데 십칠 분이 걸렸다.', '{p} 쪽 하늘에서 날개 소리가 난다. 구름이 낮아진다.']
};
const RISES = ['{p}의 벽마다 같은 말이 적혔다. ‘오늘.’', '{r} {k:이} {p}에서 손을 들었다. 창문마다 사람이 나온다.', '{p} 근처의 가게들이 문을 부수어 땔감으로 내놓는다.', '{n}의 순찰이 {p}에서 돌아오지 않는다.', '부엌칼과 대걸레 자루가 {p}에 줄을 선다.', '{p}에서 빼앗긴 깃발을 되찾았다. 피 대신 페인트로 다시 칠한다.', '{x:이} {p}에 불을 놓으라고 했다. 불을 든 쪽이 먼저 돌아선다.', '{p} 밑의 하수도에서 사람들이 올라온다. 몇 달 만의 하늘이다.'];

for (const [kind, more] of Object.entries(MORE)) (kind === 'rises' ? RISES : LINES[kind]).push(...more);

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
/** When the fight began and when it is settled, in hours of the game. */
export function spanOf(at) {
  const end = endOf(at);
  const to = dawnOf(end.day) + end.hour;
  return { from: to - (at.rise ? RISE_DAYS : SIEGE_DAYS) * 24, to };
}
/** How much of the city its people hold at an hour, 0 to 100. */
export function gaugeAt(seed, city, at, lean, hour) {
  const { from, to } = spanOf(at);
  const p = clamp((hour - from) / (to - from), 0, 1);
  const code = codeOf(`${city}-${from}`);
  const wave = n => Math.sin((hour - from) / (3.1 + n * 4.3 + seeded(seed, code + n) * 3) + seeded(seed, code + 10 + n) * 6.3);
  const start = at.rise ? 34 : 60;
  return clamp(Math.round(start + (50 - start) * p + lean * 44 * p ** 1.7 + (wave(0) * 8 + wave(1) * 11 + wave(2) * 7) * (1 - p ** 4)), 3, 97);
}

/** The lines of one city between two hours: [{ d, h, m, k: 'front', c, t, at, id }]. `front` as from frontOf in warFigures.js. */
export function beatsOf(seed, city, at, front, lean, since, now) {
  const { from, to } = spanOf(at);
  const code = codeOf(`${city}-${from}`);
  const first = Math.max(0, Math.floor((since - from) / FRONT.STEP) - 1);
  const last = Math.min(Math.floor((now - from) / FRONT.STEP), Math.ceil((to - from) / FRONT.STEP) - 2);
  const out = [];
  const rand = (i, n) => seeded(seed, code + i * 13 + n);
  for (let i = first; i <= last; i++) {
    const hour = from + (i + 0.1 + rand(i, 0) * 0.8) * FRONT.STEP;
    if (hour <= since || hour > now || hour >= to) continue;
    const part = (hour - from) / (to - from);
    const gauge = gaugeAt(seed, city, at, lean, hour);
    const change = gauge - gaugeAt(seed, city, at, lean, hour - 1.2);
    const of24 = (((hour + 22) % 24) + 24) % 24;
    const roll = rand(i, 1);
    const kind = i < 3 ? (at.rise ? 'rises' : 'opening') : part > 0.95 ? 'last' : front.avenger && roll < 0.09 ? 'revenge' : roll > 0.8 ? (at.rise ? 'rises' : at.by) : of24 < 5 && roll > 0.68 ? 'night'
      : change <= -FRONT.TURN && roll < 0.4 ? 'breaks' : change >= FRONT.TURN && roll < 0.4 ? 'rallies' : gauge < FRONT.LOW ? 'losing' : gauge > FRONT.HIGH ? 'winning' : 'grind';
    const list = kind === 'rises' ? RISES : LINES[kind];
    const n = (Math.floor(rand(0, 5) * list.length) + i * 11) % list.length; // One after another, so that a city does not repeat itself soon
    const t = fill(list[n], { p: PLACES[(Math.floor(rand(0, 6) * PLACES.length) + i * 7) % PLACES.length], k: front.cap.name, r: front.cap.role, x: front.champ.name, n: front.raceName, a: front.avenger?.name || '', o: front.avenger?.for || '' });
    const dayHour = hour + 22;
    out.push({ d: Math.floor(dayHour / 24) + 1, h: Math.floor(of24), m: Math.floor(of24 % 1 * 60), k: 'front', c: city, city: getCity(city).name, t, at: hour, id: `${kind}-${n}` });
  }
  return out;
}
/** Many cities at once, the oldest first, without the same words twice in a row of `gap`. */
export function mingle(lines, gap = 24) {
  const heard = [];
  return lines.sort((a, b) => a.at - b.at).filter(x => {
    if (x.id && heard.slice(-gap).includes(x.id)) return false;
    heard.push(x.id || '');
    return true;
  });
}
