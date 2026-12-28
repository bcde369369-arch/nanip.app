// The people of the war who have a name: those who hold a city, those who lead the invaders, who killed whom, who takes the empty place, and who is out for revenge.
// `open.legends` = { born, champs: { race: [figure ×3] }, caps: { city: figure }, hidden: { city: figure }, fronts: { city: front }, owed: [avenger], dead: [line] }.
// Everything follows from the seed, the day and the city, so that the world is the same however often somebody looks in. Grown people only: nobody of the player's own ever stands here.
import { getCity, getCountry } from './earthAtlas.js?v=1.1.0';
import { fill } from './particles.js?v=1.0.0';
import { seeded } from './soulEngine.js?v=1.8.0';
import { RACES, RACE_IDS } from './earthWar.js?v=1.8.0';

export const FIGURES = { CHAMPIONS: 3, OWED: 10, DEAD: 160, FALLS: 0.12, REVENGE: 0.3, FEARED: 0.06, DIES: 0.5, FLEES: 0.32, GREAT: 3 };
const words = text => text.split(' ');
const FOES = {
  legion: { names: words('바르카즈 모르그렌 젤카드 두르카 벨하드 아즈렌 크로발 사르민 이그라스 노르카인 탈루스 하즈벤'), titles: ['사슬을 끄는', '이름을 지우는', '검은 저울의', '재를 밟는', '문패를 떼는', '마지막 줄의', '쇠못을 박는', '등불을 끄는', '빈 갑옷의', '두 번 세는'] },
  horn: { names: words('우르단 고르카 타르문 하르가 보르치 즈룩 카르누 무르타 토르굴 사르칸 자르후 벨트룩'), titles: ['뿔 부러진', '돌을 이는', '천둥을 모는', '마른 강의', '긴 그림자의', '젖은 발굽의', '바람을 묶은', '늦게 우는', '붉은 언덕의', '잠들지 않는'] },
  winter: { names: words('이르멘 세르넬 아델린 비올렌 루시엔 에이렌 카르넬 오르웬 티렌 모르넬 일레인 네벨'), titles: ['흰 장갑의', '열세 번째 창문의', '숨을 세는', '얼어붙은 호수의', '인사를 받지 않는', '긴 밤의', '눈먼 사냥꾼', '유리 검의', '잊힌 정원의', '봄을 묻은'] },
  swarm: { names: words('울음 메아리 목구멍 배고픔 숨소리 날개 이빨 속삭임 껍질 그늘 발소리 헛기침'), titles: ['천 개의', '종을 삼킨', '돌아오지 않는', '골목을 먹는', '이름을 따라 하는', '잠든 척하는', '문을 두드리는', '마지막까지 남은', '비를 몰고 온', '벽 속의'] }
};
const PEOPLE = {
  KR: words('무진 태건 해솔 은호 재하 선우 명주 수련 혜원 인겸 도경 정란 상백 여진'), JP: words('겐지로 아오이 마사토 치즈루 다이스케 하루에 신이치 미사키 고로 유리에 렌조 사요 간타 도모에'),
  CN: words('웨이둥 메이린 젠화 쉐란 즈궈 위전 하오란 슈잉 창밍 리화 더하이 윈샤 궈칭 란팡'), 아시아: words('아르준 수니타 바야르 나시마 텐진 라티 누르잔 차이 마니샤 이르판 소마 아이샤 쿠엔 다라'),
  중동: words('하산 나디아 이브라힘 파티마 살림 자이나브 나세르 라니아 칼레드 야스민 무라트 셰린 다우드 마리암'), 유럽: words('니콜라이 마르타 얀 카테리나 스테판 잉그리드 로렌초 헬가 토마시 브리짓 페드루 올레나 에릭 조안나'),
  북아메리카: words('워런 테레사 데숀 루스 헥터 캐럴 마커스 이네스 월터 조세핀 레이먼 파멜라 어니스트 글로리아'), 남아메리카: words('라울 파울라 에르네스토 셀리아 이그나시오 루시엘라 주앙 아나이 구스타보 마르가리타 넬송 소냐 하이메 로레나'),
  아프리카: words('오코에 은디아예 만수르 테스파예 압디 자밀라 쿠두 와리스 음바리 헤란 살리프 네마 바바툰데 아디스'), 오세아니아: words('타마티 셰릴 와이레무 도린 키리 앵거스 말라에 노린 테오 마거릿 라투 베벌리 하미 루타'), 남극: words('스벤 마리트 이고르 나오미 알프레도 그레타 올라프 다리야')
};
const FAMILY = words('한 서 강 윤 백 남궁 표 도 채 민 구 류 석 마');
const POSTS = ['방어대장', '소방서장', '퇴역 대령', '민병대장', '구급대장', '항만 노조 위원장', '경비대장', '다리의 지휘관', '시장 대행', '산악 구조대장', '열차 기관사 출신의 대장', '사냥꾼 조합장'];
const TIES = ['의 동생', '의 부관', '의 오랜 친구', '의 배우자', '의 제자', '의 마지막 부하'];

const codeOf = text => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) | 0, 7);
const luck = (open, name) => seeded(open.seed, codeOf(name));
const pick = (list, n) => list[Math.floor(n * list.length)];

function humanOf(open, cityId, key) {
  const { country } = getCity(cityId);
  const name = pick(PEOPLE[country] || PEOPLE[getCountry(country).part], luck(open, `${key}-name`));
  return { name: country === 'KR' ? `${pick(FAMILY, luck(open, `${key}-family`))}${name}` : name, wins: 0 };
}
/** Somebody who lives there, for the stories of the news. */
export const someoneOf = (open, cityId, key) => humanOf(open, cityId, key).name;
function championOf(open, all, race, key) {
  const { names, titles } = FOES[race];
  const alive = new Set((all.champs[race] || []).map(c => c.name));
  for (let i = 0; ; i++) {
    const name = `${pick(titles, luck(open, `${key}-title-${i}`))} ${pick(names, luck(open, `${key}-name-${i}`))}`;
    if (!alive.has(name) || i > 8) { all.born += 1; return { id: `${race}-${all.born}`, name, race, took: 0 }; }
  }
}
/** The people of the war. `isKept`: write what is made up here into the game, for whoever changes it. */
export function legendsOf(open, isKept = false) {
  if (open.legends) return open.legends;
  const all = { born: 0, champs: {}, caps: {}, hidden: {}, fronts: {}, owed: [], dead: [] };
  for (const race of RACE_IDS) for (let i = 0; i < FIGURES.CHAMPIONS; i++) (all.champs[race] ||= []).push(championOf(open, all, race, `first-${race}-${i}`));
  if (isKept) open.legends = all;
  return all;
}
const capOf = (open, all, city, day) => all.caps[city] || { ...humanOf(open, city, `cap-${city}-${day}`), role: pick(POSTS, luck(open, `cap-${city}-${day}-post`)) };
const rebelOf = (open, all, city, day) => all.hidden[city] || { ...humanOf(open, city, `rebel-${city}-${day}`), role: '저항군 대장' };

function meet(open, all, city, by, day, isRising) {
  const list = all.champs[by];
  const cap = isRising ? rebelOf(open, all, city, day) : capOf(open, all, city, day);
  // Who has somebody to avenge goes where that one is, and to one place at a time
  const busy = new Set(Object.entries(all.fronts).filter(([id]) => id !== city).map(([, f]) => f.avenger?.name));
  const free = all.owed.filter(o => !busy.has(o.name));
  const hunted = luck(open, `hunt-${city}-${day}`) < 0.6 && list.find(c => free.some(o => o.champ === c.id));
  const champ = hunted || pick(list, luck(open, `lead-${city}-${day}`));
  const avenger = free.find(o => o.champ === champ.id && o.name !== cap.name) || null;
  return { champ: champ.id, by, cap: structuredClone(cap), avenger: avenger && { ...avenger }, day };
}
/** Who faces whom in a city that is fought over: { cap, champ, avenger }, or null. Also for the fights that began before anybody had a name. */
export function frontOf(open, cityId) {
  const at = open.war?.cities[cityId];
  if (!at || !(at.state === 'siege' || at.rise)) return null;
  const all = legendsOf(open);
  const front = all.fronts[cityId]?.by === at.by ? all.fronts[cityId] : meet(open, all, cityId, at.by, (at.rise || at).day, Boolean(at.rise));
  return { ...front, champ: all.champs[at.by].find(c => c.id === front.champ) || all.champs[at.by][0], isRising: Boolean(at.rise) };
}

const DEATHS = {
  held: ['{c} {r} {k:이} 무너지는 다리를 끝까지 지켰다. 도시는 남았고 {k:은} 돌아오지 않았다.'],
  fell: ['{r} {k:이} 마지막 방어선에서 쓰러졌다. 상대는 {x}.', '{x:이} {c}의 시청 계단을 오른다. {r} {k:은} 그 계단에 누워 있다.', '{r} {k}의 무전이 끊겼다. 마지막 말은 ‘아직 사람들이 건너고 있다’였다.', '{c}의 {r} {k:이} 죽었다. {x:은} 그의 투구를 문 앞에 걸어 두고 지나갔다.'],
  crushed: ['{r} {k:이} 광장에서 쓰러졌다. {c}의 불이 하나씩 꺼진다.', '{x:이} {k}의 이름을 확인하고 지운다. {c}의 봉기는 이틀을 채우지 못했다.']
};
const FELLED = {
  cap: ['{r} {k:이} {x:을} 쓰러뜨렸다. {c}의 종이 모두 울린다.', '{x:이} {c}의 다리 위에서 쓰러졌다. {k:은} 한참 동안 칼을 놓지 못했다.', '{x}의 깃발이 내려왔다. {k:은} 그것을 밟지 않고 접었다.'],
  avenger: ['{a:이} {x}의 앞에 섰다. {o}의 이름을 말하고, 끝냈다.', '{x:이} 쓰러졌다. 쓰러뜨린 사람은 {a}. {o:을} 잃은 지 {z}일 만이다.'],
  mine: ['{x:이} {k}의 손에 쓰러졌다. {c}의 사람들이 그 이름을 벽에 적는다.'],
  foe: ['{x:이} {y}의 손에 쓰러졌다. 침략자들끼리의 싸움이다.']
};
const HEIRS = ['그 자리에 {h:이} 섰다.', '하루도 지나지 않아 {h}의 이름이 들려온다.', '빈자리는 {h}의 것이 되었다.'];
const FEARS = { 3: '{x:이} 무너뜨린 도시가 셋이 되었다. 사람들이 그 이름을 외우기 시작한다.', 6: '{x:이} 여섯 번째 도시를 무너뜨렸다. 다음 도시의 역에 줄이 선다.', 10: '{x:이} 열 번째 도시를 무너뜨렸다. 지도에서 그가 지나온 길이 보인다.', 16: '{x:이} 열여섯 번째 도시를 무너뜨렸다. 이제 부모들은 그 이름을 밤에 말하지 않는다.' };
const STANDS = { 3: '{c}의 {r} {k:이} 세 번째로 도시를 지켜 냈다. 다른 도시들이 지키는 법을 묻는다.', 6: '{c}의 {r} {k:이} 여섯 번째로 지켜 냈다. 적들이 그 도시를 돌아간다.' };

/**
 * What a turn of the war means for those who have a name. `move`: { kind, city, by, from } as in warDay; `at`: { day, hour, minute }; `mine`: the player's name, when it was the player who won.
 * Changes `open.legends`. Returns lines for the news: [{ t, k, b, c }].
 */
export function settleFigures(open, move, at, mine = '') {
  const all = legendsOf(open, true);
  const { kind, city, by } = move;
  const c = getCity(city).name;
  const key = `${city}-${at.day}-${kind}`;
  const roll = what => luck(open, `${what}-${key}`);
  const out = [];
  const say = (t, more, b = false, k = 'dead', a = null) => out.push({ t: fill(t, more), k, b, c: city, a });
  if (['besieged', 'near', 'rose'].includes(kind)) { all.fronts[city] = meet(open, all, city, by, at.day, kind === 'rose'); return out; }

  const bury = (name, role, side, w) => { all.dead = [...all.dead, { d: at.day, h: at.hour, m: at.minute, n: name, r: role, s: side, c: city, w }].slice(-FIGURES.DEAD); };
  const heir = (champ, race) => {
    const list = all.champs[race];
    const next = championOf(open, all, race, `next-${race}-${all.born}`);
    list[list.indexOf(champ)] = next;
    for (const f of Object.values(all.fronts)) if (f.champ === champ.id) f.champ = next.id;
    all.owed = all.owed.filter(o => o.champ !== champ.id); // Nobody is left to avenge
    return fill(pick(HEIRS, roll('heir')), { h: next.name });
  };
  const roleOf = (champ, race) => `${RACES[race].name}의 선봉장${champ.took ? ` · 무너뜨린 도시 ${champ.took}곳` : ''}`;

  if (kind === 'taken') {
    const winner = pick(all.champs[by], roll('lead'));
    winner.took += 1;
    const loser = pick(all.champs[move.from], roll('lose'));
    if (roll('dies') < 0.35) { bury(loser.name, roleOf(loser, move.from), 'foe', `${winner.name}에게`); say(`${pick(FELLED.foe, 0)} ${heir(loser, move.from)}`, { x: loser.name, y: winner.name }, loser.took >= FIGURES.GREAT); }
    return out;
  }
  const front = all.fronts[city]?.by === by ? all.fronts[city] : meet(open, all, city, by, at.day, ['freed', 'crushed'].includes(kind));
  delete all.fronts[city];
  const champ = all.champs[by].find(x => x.id === front.champ) || all.champs[by][0];
  const { cap } = front;
  const avenger = front.avenger && all.owed.find(o => o.name === front.avenger.name && o.champ === champ.id);
  const who = { c, k: cap.name, r: cap.role, x: champ.name, a: avenger ? avenger.name : '', o: avenger?.for || '', z: avenger ? Math.max(1, at.day - avenger.day) : 0 };

  if (kind === 'held' || kind === 'freed') {
    delete all.hidden[city];
    if (!mine) {
      cap.wins += 1;
      all.caps[city] = kind === 'freed' ? { ...cap, role: '방어대장' } : cap;
      if (STANDS[cap.wins]) say(STANDS[cap.wins], who, cap.wins > 3, 'people');
    }
    const risk = mine ? 0.6 : FIGURES.FALLS + (avenger ? FIGURES.REVENGE : 0) + (champ.took >= FIGURES.GREAT ? FIGURES.FEARED : 0);
    if (roll('foe') < risk) {
      const how = mine ? 'mine' : avenger ? 'avenger' : 'cap';
      bury(champ.name, roleOf(champ, by), 'foe', `${mine || (avenger ? avenger.name : cap.name)}에게`);
      say(`${pick(FELLED[how], roll('felled'))} ${heir(champ, by)}`, { ...who, ...(mine ? { k: mine } : {}) }, champ.took >= FIGURES.GREAT || how !== 'cap', 'dead', champ.took >= FIGURES.GREAT ? 'champ' : null);
    } else if (!mine && kind === 'held' && roll('cap') < 0.07) {
      delete all.caps[city];
      bury(cap.name, `${c} ${cap.role}`, 'man', `${champ.name}에게`);
      say(DEATHS.held[0], who, cap.wins >= FIGURES.GREAT, 'dead', cap.wins >= FIGURES.GREAT ? 'cap' : null);
    }
    return out;
  }
  // The city is lost, or its rising
  if (kind === 'fell') { champ.took += 1; if (FEARS[champ.took]) say(FEARS[champ.took], who, champ.took >= 6, 'people'); }
  delete all.caps[city];
  delete all.hidden[city];
  const fate = roll('fate');
  if (fate < FIGURES.DIES) {
    bury(cap.name, `${c} ${cap.role}`, 'man', `${champ.name}에게`);
    say(pick(DEATHS[kind], roll('death')), who, cap.wins >= FIGURES.GREAT, 'dead', cap.wins >= FIGURES.GREAT ? 'cap' : null);
    if (roll('tie') < 0.55) {
      const born = { ...humanOf(open, city, `avenger-${key}`), for: cap.name, tie: `${cap.name}${pick(TIES, roll('kin'))}`, champ: champ.id, day: at.day };
      if (born.name !== cap.name) { all.owed = [...all.owed, born].slice(-FIGURES.OWED); if (roll('told') < 0.5) say('{e} {a:이} {x}의 이름을 칼집에 새겼다. 어디에 있는지 묻고 다닌다고 한다.', { ...who, a: born.name, e: born.tie }, false, 'people'); }
    }
  } else if (fate < FIGURES.DIES + FIGURES.FLEES) {
    all.hidden[city] = { ...cap, role: '돌아온 대장' };
    if (kind === 'fell') say('{r} {k:은} 잡히지 않았다. {c}의 하수도 어딘가에서 아직 무전이 잡힌다.', who, false, 'people');
  }
  if (avenger && roll('avenger') < 0.35) {
    all.owed = all.owed.filter(o => o !== avenger);
    bury(avenger.name, avenger.tie, 'man', `${champ.name}에게`);
    say('{a:은} {x}의 앞까지 갔다. 거기까지였다. {o}의 이름이 새겨진 칼집만 돌아왔다.', who);
  }
  return out;
}

/** For the window: the fallen, the newest first, and the ones who are feared or trusted most now. */
export function figureStatus(open) {
  if (!open.war) return null;
  const all = legendsOf(open);
  return {
    dead: [...all.dead].reverse().map(x => ({ ...x, city: getCity(x.c).name })),
    champs: RACE_IDS.flatMap(race => all.champs[race].map(c => ({ ...c, raceName: RACES[race].name, hunters: all.owed.filter(o => o.champ === c.id) }))).sort((a, b) => b.took - a.took),
    avengers: all.owed.map(o => ({ ...o, prey: RACE_IDS.flatMap(r => all.champs[r]).find(c => c.id === o.champ)?.name || '' })).reverse(),
    caps: Object.entries(all.caps).map(([city, c]) => ({ ...c, id: city, city: getCity(city).name })).filter(c => c.wins > 0).sort((a, b) => b.wins - a.wins)
  };
}
