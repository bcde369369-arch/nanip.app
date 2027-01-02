// One card for each power of the world: what it wants, what it cannot bear, how it behaves. Everything else (who likes whom, who fights, what is said of it) follows from the cards.
// To add a power by hand: one line here. The author's room makes the same card out of the words written there (readCard).

/** What can be wanted or hated. `rival`: two who want it get in each other's way. `join`: two who want it stand together. `find`: the words that mean it. */
export const TRAITS = {
  land: { name: '땅', rival: 14, find: /땅|영토|도시를|거리를|구역|점령|지배/, why: '둘 다 같은 거리를 제 것이라고 부른다.' },
  money: { name: '돈', rival: 9, find: /돈|재물|장사|상단|상인|거래|황금|이익|부를/, why: '한 사람의 주머니에 두 손이 들어갔다.' },
  relic: { name: '유물', rival: 14, find: /유물|기록경|보물|비급|신병|신물/, why: '하나뿐인 물건을 두 곳이 찾고 있다.' },
  beast: { name: '괴수', rival: 8, find: /괴수|짐승|괴물|영물|마물/, why: '같은 짐승의 발자국을 따라가다 마주쳤다.' },
  power: { name: '힘', rival: 7, find: /힘|강함|강해|최강|무력|정복|천하/, why: '누가 더 센지 아직 정하지 못했다.' },
  secret: { name: '비밀', rival: 6, find: /비밀|정보|숨긴|은밀|소문/, why: '서로 알아서는 안 될 것을 알고 있다.' },
  faith: { name: '믿음', rival: 15, find: /신앙|믿음|교단|종교|숭배|교리|신을|신의/, why: '두 곳의 신이 같은 밤에 다른 이름을 불렀다.' },
  blood: { name: '피', rival: 4, find: /피를|피의|피와|죽음|살인|암살|학살|복수|제물/, why: '갚을 피가 남았다고 한다.' },
  order: { name: '질서', join: 11, find: /질서|규율|평화|법을|안정/, why: '밤에 불이 켜진 거리를 함께 원한다.' },
  people: { name: '사람', join: 11, find: /사람을|사람들을|백성|약자|치료|구한다|보호|돌본다/, why: '같은 사람들을 등 뒤에 두고 있다.' },
  close: { name: '문을 닫는 일', join: 14, find: /봉인|문을 닫|막는다|막아/, why: '열려서는 안 되는 것이 있다고 함께 믿는다.' },
  open: { name: '문을 여는 일', join: 14, find: /문을 연|문을 열|해방|해제|자유|푼다/, why: '잠긴 것을 보면 둘 다 손이 먼저 나간다.' },
  honor: { name: '의리', join: 9, find: /명예|정의|협의|의리|약속|신의를/, why: '한번 한 말을 물리지 않는 곳끼리 알아보았다.' },
  betray: { name: '배신', find: /배신|거짓|속임|배반/, why: '등을 보인 적이 있다.' },
  noise: { name: '소란', find: /소란|시끄|눈에 띄/, why: '너무 시끄럽다고 한다.' }
};
/** How a power behaves, whatever it feels. */
export const TEMPERS = {
  fierce: { name: '사납다', find: /사납|거칠|잔인|잔혹|난폭|호전|싸움을/ }, // Quarrels sooner
  calm: { name: '차분하다', find: /차분|조용|신중|온화|참는/ }, // Quarrels later
  sly: { name: '교활하다', find: /교활|음흉|속을 알|계산|냉정/ }, // Leaves an ally sooner
  loyal: { name: '의리 있다', find: /의리|충성|약속|신의/ } // Leaves an ally only when nothing is left
};

const card = (name, wants, hates, temper, more = {}) => ({ name, wants: wants.split(' '), hates: hates ? hates.split(' ') : [], temper, ...more });
export const CARDS = {
  cult: card('새벽교단', 'faith open people', 'close', 'sly'),
  agency: card('균열대책본부', 'order close secret', 'faith blood', 'calm', { might: 6 }),
  yamikage: card('야미카게', 'close power beast', 'betray', 'fierce', { city: 'JP3', might: 6 }),
  meca: card('MECA', 'order power secret', 'faith', 'fierce', { city: 'US0', might: 6, with: { agency: -40 } }),
  clan: card('청산회', 'honor people', 'betray blood money', 'loyal'),
  corp: card('노바렌 그룹', 'money secret relic', 'order noise', 'sly', { might: 4 }),
  market: card('붉은 시장', 'money secret', 'order betray', 'calm'),
  demon: card('마계 사절단', 'open power blood', 'faith', 'sly'),
  keeper: card('문지기들', 'close people', 'open noise', 'calm'),
  // Hidden until their names are known
  magyo: card('마교', 'power faith land', 'order', 'fierce', { might: 6 }),
  hyeolgyo: card('혈교', 'blood faith', 'order people', 'fierce'),
  bingung: card('북해빙궁', 'secret honor', 'blood noise', 'calm'),
  light: card('성전의 빛', 'faith order', 'blood open', 'fierce'),
  yeok: card('역성단', 'faith open', 'order', 'sly'),
  odok: card('오독교', 'beast secret', 'people', 'sly'),
  yasu: card('남만야수궁', 'beast land', 'money', 'fierce'),
  // The five great houses
  namgung: card('남궁세가', 'honor land power', 'betray', 'loyal', { city: 'CN1' }),
  tang: card('사천당가', 'secret blood', 'order', 'sly', { city: 'CN3' }),
  zhuge: card('제갈세가', 'secret order', 'noise', 'calm', { city: 'CN2' }),
  hwangbo: card('황보세가', 'power beast', 'betray', 'fierce', { city: 'CN0' }),
  gold: card('황금세가', 'money relic', 'honor', 'sly', { city: 'HK0' }),
  mo: card('모용세가', 'secret close', 'open noise', 'calm', { city: 'CN7' }),
  // The nine schools and the beggars
  sorim: card('소림', 'close honor people', 'blood', 'calm', { city: 'CN0', might: 5 }),
  mudang: card('무당파', 'order close', 'noise blood', 'calm', { city: 'CN5', might: 3 }),
  hwasan: card('화산파', 'honor power', 'betray', 'fierce', { city: 'CN2' }),
  ami: card('아미파', 'people order', 'blood', 'loyal', { city: 'CN3' }),
  gonryun: card('곤륜파', 'secret close', 'open noise', 'calm', { city: 'CN8' }),
  gongdong: card('공동파', 'land power', 'money', 'fierce', { city: 'CN6' }),
  cheongseong: card('청성파', 'money secret', 'noise', 'sly', { city: 'HK0' }),
  jeomchang: card('점창파', 'power honor', 'noise', 'fierce', { city: 'CN7' }),
  haenam: card('해남파', 'land blood', 'order', 'fierce', { city: 'CN4' }),
  gaebang: card('개방', 'people secret', 'money', 'loyal', { city: 'KR2' }),
  // The six houses of Korea
  bongma: card('봉마검류', 'close order', 'open', 'loyal', { city: 'KR0', with: { haegeum: -44, keeper: 26, sorim: 20 } }),
  haegeum: card('해금가', 'open relic', 'close', 'sly', { city: 'KR1', with: { market: 24, demon: 12 } }),
  pacheon: card('패천문', 'land power', 'betray order', 'fierce', { city: 'KR2', might: 5, with: { gaebang: -30 } }),
  cheonsan: card('천산문', 'close power', 'noise', 'calm', { city: 'KR30', might: 5, with: { keeper: 14 } }),
  yonghyeol: card('용혈문', 'blood power beast', 'close', 'fierce', { city: 'KR17', with: { agency: -40, cheonghan: -12, hyeolgyo: -26 } }),
  cheonghan: card('청한파', 'money secret', 'noise betray', 'calm', { city: 'KR29', with: { corp: 18, bingung: -16 } })
};
export const CARD_NAMES = Object.values(CARDS).map(c => c.name);

const named = (list, text) => Object.keys(list).filter(k => list[k].find.test(text) || text.includes(list[k].name));
const MOST = 4;
/** A card out of plain words: { name, kind, about, want, hate, temper }. What is said to be hated is not taken for a wish. */
export function readCard({ name = '', kind = '', about = '', want = '', hate = '', temper = '', side = '' } = {}) {
  const lines = `${kind}. ${about}`.split(/[.!?。\n]+/);
  const isHate = line => /싫어|미워|증오|혐오|용서하지|적으로|원수/.test(line);
  const hates = named(TRAITS, [hate, ...(hate ? [] : lines.filter(isHate))].join(' ')).slice(0, MOST);
  const told = want ? named(TRAITS, want) : [];
  const wants = (told.length ? told : named(TRAITS, lines.filter(l => !isHate(l)).join(' '))).filter(k => k !== 'betray' && k !== 'noise' && !hates.includes(k)).slice(0, MOST);
  const mood = named(TEMPERS, `${temper} ${temper ? '' : about}`)[0] || (side === 'foe' ? 'fierce' : 'calm');
  return { name, wants: wants.length ? wants : ['power'], hates, temper: mood, isGuess: !want };
}
