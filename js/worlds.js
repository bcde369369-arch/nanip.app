export const STAT_DEFS = [
  { key: 'PWR', name: '무력', desc: '근력·외공·로봇 출력·물리 파괴' },
  { key: 'AGI', name: '기동', desc: '민첩·경공·부스터·회피·은신' },
  { key: 'VIT', name: '내구', desc: '체력·기혈·합금 장갑·외계 재생' },
  { key: 'ARC', name: '이능', desc: '마력·내공·AI 해킹·사이오닉' },
  { key: 'SNS', name: '감각', desc: '직감·심안·레이더·초감각 분석' },
  { key: 'INF', name: '영향력', desc: '매력·위엄·지휘·정신 감응' }
];

export const ORIGINS = [
  {
    id: 'murim',
    label: '무림인',
    badge: 'MURIM',
    classes: [
      {
        id: 'murim-sword',
        origin: '무림인',
        name: '정파 검객 (화산·무당)',
        desc: '외공과 신법의 조화. 검기를 두르고 정면으로 운명을 베는 무림 고수.',
        stats: { PWR: 14, AGI: 14, VIT: 12, ARC: 13, SNS: 11, INF: 10 },
        items: ['청강검', '금창약']
      },
      {
        id: 'murim-blood',
        origin: '무림인',
        name: '혈교 무인 (마교)',
        desc: '압도적인 내공과 위엄으로 강호의 질서를 뒤흔드는 패도의 무인.',
        stats: { PWR: 15, AGI: 11, VIT: 13, ARC: 14, SNS: 9, INF: 12 },
        items: ['혈마도', '혈단']
      },
      {
        id: 'murim-shadow',
        origin: '무림인',
        name: '암영 살수 (당가·살수막)',
        desc: '신법과 심안에 특화. 암기와 독, 은신으로 표적을 제압한다.',
        stats: { PWR: 11, AGI: 16, VIT: 10, ARC: 11, SNS: 15, INF: 11 },
        items: ['비수 7자루', '만독해독단']
      }
    ]
  },
  {
    id: 'fantasy',
    label: '판타지',
    badge: 'FANTASY',
    classes: [
      {
        id: 'fantasy-paladin',
        origin: '판타지',
        name: '성기사 (팔라딘)',
        desc: '강인한 내구와 신성한 영향력으로 아군을 지키는 최전선의 수호자.',
        stats: { PWR: 14, AGI: 9, VIT: 15, ARC: 12, SNS: 10, INF: 14 },
        items: ['성광의 대검', '치유 성수']
      },
      {
        id: 'fantasy-wizard',
        origin: '판타지',
        name: '대마법사 (위저드)',
        desc: '압도적인 이능과 마법 분석력으로 세계의 법칙을 비트는 마탑의 이단아.',
        stats: { PWR: 8, AGI: 11, VIT: 10, ARC: 17, SNS: 15, INF: 13 },
        items: ['고대 룬 지팡이', '마나 결정']
      }
    ]
  },
  {
    id: 'robot',
    label: '기계·로봇',
    badge: 'MECHA',
    classes: [
      {
        id: 'robot-android',
        origin: '기계·로봇',
        name: '전투 안드로이드 (MK-IX)',
        desc: '티타늄 합금 장갑과 고출력 액추에이터를 탑재한 차원 투입형 전투 기체.',
        stats: { PWR: 16, AGI: 12, VIT: 16, ARC: 11, SNS: 12, INF: 7 },
        items: ['플라즈마 블레이드', '자가수복 나노팩']
      },
      {
        id: 'robot-ai',
        origin: '기계·로봇',
        name: '전술 해킹 드론 코어',
        desc: '양자 연산과 정밀 레이더로 적의 약점과 시스템을 완전히 장악한다.',
        stats: { PWR: 9, AGI: 14, VIT: 11, ARC: 16, SNS: 16, INF: 8 },
        items: ['양자 해킹 모듈', '광학 위장막']
      }
    ]
  },
  {
    id: 'alien',
    label: '외계인',
    badge: 'ALIEN',
    classes: [
      {
        id: 'alien-psionic',
        origin: '외계인',
        name: '성간 사이오닉 (에테르 종족)',
        desc: '염동력과 정신 감응으로 시공간의 경계를 넘나드는 고등 외계 지성체.',
        stats: { PWR: 9, AGI: 12, VIT: 10, ARC: 17, SNS: 14, INF: 15 },
        items: ['공명 수정체', '차원 도약 장치']
      },
      {
        id: 'alien-hunter',
        origin: '외계인',
        name: '은하 현상금 사냥꾼',
        desc: '외계 생체 강화와 초감각 추적술로 어떤 차원의 표적도 놓치지 않는다.',
        stats: { PWR: 14, AGI: 15, VIT: 13, ARC: 11, SNS: 14, INF: 9 },
        items: ['중력 포획망', '생체 재생 앰플']
      }
    ]
  },
  {
    id: 'modern',
    label: '현대인',
    badge: 'MODERN',
    classes: [
      {
        id: 'modern-specops',
        origin: '현대인',
        name: '특수부대 출신 각성자',
        desc: '실전 전술과 냉철한 판단력으로 어떤 극한 상황에서도 돌파구를 연다.',
        stats: { PWR: 14, AGI: 13, VIT: 14, ARC: 10, SNS: 13, INF: 12 },
        items: ['전술 단검', '응급 처치 키트']
      },
      {
        id: 'modern-negotiator',
        origin: '현대인',
        name: '차원 협상가 · 전략가',
        desc: '인간 심리와 정보전에 통달해 말 한마디로 세력 구도를 뒤집는다.',
        stats: { PWR: 9, AGI: 11, VIT: 11, ARC: 12, SNS: 15, INF: 17 },
        items: ['위조 신분증 세트', '암호 단말기']
      }
    ]
  },
  {
    id: 'cosmic',
    label: '심연·인외',
    badge: 'ABYSS',
    classes: [
      {
        id: 'cosmic-apostle',
        origin: '심연·인외',
        name: '심연의 사도 (코즈믹 호러)',
        desc: '금기의 별빛과 비유클리드 이능을 다루며 적의 이성을 침식하는 이계의 사도.',
        stats: { PWR: 10, AGI: 12, VIT: 11, ARC: 17, SNS: 15, INF: 9 },
        items: ['봉인된 금서 단편', '별빛 잉크병']
      },
      {
        id: 'cosmic-vampire',
        origin: '심연·인외',
        name: '혈족 군주 (다크 인외)',
        desc: '압도적 신체 재생과 밤의 위압감으로 인간 세계의 질서를 내려다보는 고위 인외.',
        stats: { PWR: 15, AGI: 14, VIT: 13, ARC: 12, SNS: 9, INF: 11 },
        items: ['진홍의 인장 반지', '밤안개 망토']
      }
    ]
  }
];

export function getAllClasses() {
  return ORIGINS.flatMap(o => o.classes);
}

export const WORLDS = [
  {
    id: 'neo-kangho-rift',
    theme: 'fantasy',
    genreLabel: 'OMNIVERSE',
    title: '균열 도시 네오-강호 : 로봇과 외계인이 강림한 날',
    premise: '차원 붕괴로 무림의 천마신교, 판타지 제국의 성탑, 폭주한 AI 로봇 군단, 성간 외계 함대가 한 하늘 아래 충돌했다. 원작에서 인류는 24시간 안에 멸망한다.',
    originalFate: '원작 타임라인: 1시간 뒤, 궤도 외계 모함과 폭주 로봇 군단이 네오-강호 중앙 광장을 초토화한다.',
    mpLabel: '에너지',
    maxTurns: 8,
    npcs: [
      { id: 'ryeon', name: '검선 소련', role: '무림 연합 최후의 검객', trust: 30 },
      { id: 'unit7', name: '유닛-07 아이리스', role: '자아를 각성한 안드로이드', trust: 25 }
    ],
    opening: (playerName, cls) =>
      `붉은 차원 균열이 하늘을 가르는 네오-강호의 밤. 네온사인 빛이 기와지붕 위로 쏟아지고, 상공에서는 거대한 외계 모함이 보랏빛 에너지 포를 충전하고 있다.\n\n"${cls.origin} 출신 ${cls.name} ${playerName}… 차원 경보를 뚫고 여기에 난입한 건가?"\n\n검을 뽑아 든 무림 고수 '소련'과 푸른 센서를 번뜩이는 각성 안드로이드 '유닛-07 아이리스'가 동시에 당신을 돌아본다. 원작 《균열의 날》대로라면 곧 로봇 군단의 포격이 이 광장을 지워버린다.`,
    initialChoices: [
      { text: '무력으로 선봉 전투 로봇의 장갑을 정면 돌파해 기선을 제압한다.', hint: '무력(PWR) DC 13', tag: 'fight', stat: 'PWR', dc: 13 },
      { text: '이능(마력·내공·해킹)으로 상공 외계 모함의 조준 신호를 교란한다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 },
      { text: '소련과 아이리스에게 1시간 뒤의 멸망 시나리오를 설득해 동맹을 맺는다.', hint: '영향력(INF) DC 12', tag: 'trust', stat: 'INF', dc: 12 }
    ],
    beats: [
      {
        omen: '원작 타임라인: 외계 함대 사령관 "제라크"가 강호 중앙 탑에 강하한다.',
        events: {
          fight: '거대한 충격음과 함께 선봉 전투 로봇이 두 동강 난다! 소련이 감탄하며 검을 고쳐 쥔다. "기이한 무공이로군. 함께 길을 열자!"',
          magic: '당신이 방출한 이능 파동이 외계 함대의 조준망을 뒤흔든다. 아이리스의 센서가 급격히 깜빡인다. "신호 교란 성공. 확률이 14%에서 58%로 상승했습니다!"',
          trust: '당신의 설득에 무림인과 안드로이드가 처음으로 등을 맞댄다. 원작에서 서로를 적대하던 두 세력이 당신을 중심으로 결집한다.',
          custom: '차원 경계를 넘어온 당신만의 독창적인 난입 행동에 전장의 법칙이 뒤틀린다.'
        },
        choices: [
          { text: '기동력을 살려 외계 사령관 제라크의 지휘 포드에 기습 침투한다.', hint: '기동(AGI) DC 14', tag: 'scheme', stat: 'AGI', dc: 14 },
          { text: '감각을 극대화해 로봇 군단의 중앙 제어 코어 위치를 간파한다.', hint: '감각(SNS) DC 13', tag: 'investigate', stat: 'SNS', dc: 13 },
          { text: '내구력으로 포격을 정면 버텨내며 연합군의 반격 시간을 번다.', hint: '내구(VIT) DC 14', tag: 'sacrifice', stat: 'VIT', dc: 14 }
        ]
      },
      {
        omen: '최종 분기: 차원 핵이 폭주한다. 모든 세계의 운명이 당신의 마지막 주사위에 달렸다.',
        events: {
          scheme: '전광석화 같은 침투로 외계 사령관 제라크의 지휘석에 도달했다! 외계 지성체가 경악하며 통신을 열어온다.',
          investigate: '도시 지하에 숨겨진 AI 중앙 제어 코어를 완벽히 찾아냈다. 아이리스가 즉시 접속 케이블을 뻗는다.',
          sacrifice: '포화의 폭풍을 몸으로 버텨내자, 소련과 아이리스가 일제히 궁극의 협공을 준비한다!',
          custom: '당신의 활약으로 네오-강호의 하늘에 새로운 빛이 갈라진다. 이제 최종 결단의 순간이다.'
        },
        choices: [
          { text: '이능을 극한까지 끌어올려 차원 균열을 안정화하고 공존의 시대를 연다.', hint: '이능(ARC) DC 15 · 진엔딩', tag: 'true_end', stat: 'ARC', dc: 15 },
          { text: '외계 사령관과 로봇 군단을 압도적인 영향력으로 굴복시켜 새 지배자가 된다.', hint: '영향력(INF) DC 16 · 패왕 루트', tag: 'wild_end', stat: 'INF', dc: 16 },
          { text: '무력으로 차원 핵을 단칼에 파괴해 모든 침공 세력을 강제 추방한다.', hint: '무력(PWR) DC 15 · 파괴 루트', tag: 'escape_end', stat: 'PWR', dc: 15 }
        ]
      }
    ]
  },
  {
    id: 'saintess-tower',
    theme: 'fantasy',
    genreLabel: 'FANTASY',
    title: '멸망 7일 전, 성녀의 탑에 난입하다',
    premise: '마왕군 침공 D-7. 원작에서 성녀 아리아는 왕국을 지키기 위해 스스로 영혼을 불태우고 비극적인 결말을 맞는다. 당신은 지금 막 성녀의 탑 회랑에 떨어졌다.',
    originalFate: '원작 타임라인: 3시간 뒤, 암살자가 성녀의 침소에 잠입해 성유물을 파괴한다.',
    mpLabel: '에너지',
    maxTurns: 8,
    npcs: [
      { id: 'aria', name: '성녀 아리아', role: '비극의 원작 주인공', trust: 35 },
      { id: 'kael', name: '성기사단장 카엘', role: '탑의 수호자', trust: 20 }
    ],
    opening: (playerName, cls) =>
      `차가운 대리석 바닥의 감촉과 함께 당신의 시야가 트였다. 붉은 달빛이 스테인드글라스를 뚫고 쏟아지는 이곳은 소설 《최후의 성녀》 1권 14장 — 멸망 7일 전의 '성녀의 탑' 회랑이다.\n\n"${cls.origin}의 ${cls.name} ${playerName}…? 분명 결계 안에는 외부인이 들어올 수 없을 텐데."\n\n은빛 머리카락을 흩날리며 돌아선 성녀 아리아와 검자루를 쥔 성기사단장 카엘이 당신을 주시한다. 원작대로라면 오늘 밤, 암살자가 이 탑의 성유물을 부수고 비극이 시작된다.`,
    initialChoices: [
      { text: '오늘 밤 암살자가 침입한다고 아리아와 카엘을 강하게 설득한다.', hint: '영향력(INF) DC 12', tag: 'warn', stat: 'INF', dc: 12 },
      { text: '감각을 집중해 회랑 그림자 속 암살자의 흔적을 먼저 찾아낸다.', hint: '감각(SNS) DC 13', tag: 'investigate', stat: 'SNS', dc: 13 },
      { text: '이능을 펼쳐 성탑 결계의 균열을 직접 보수해 실력을 증명한다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 }
    ],
    beats: [
      {
        omen: '원작 타임라인: 자정 직전, 탑의 외곽 결계가 내부 배신자에 의해 해제된다.',
        events: {
          warn: '당신의 단호한 경고에 아리아의 눈동자가 흔들린다. "방금 제 예지몽에서도 같은 피 냄새를 맡았어요." 카엘이 즉시 병력을 재배치한다.',
          investigate: '회랑 기둥 뒤에서 검은 잿가루와 끊어진 결계 실을 발견했다! 카엘의 표정이 굳어지며 탑 전체에 비상종이 울린다.',
          magic: '당신의 이능이 성탑 결계와 공명하며 푸른 빛을 뿜어낸다. 아리아가 경이로운 눈빛으로 당신을 바라본다.',
          custom: '예상치 못한 당신의 난입 행동에 회랑의 공기가 단숨에 뒤바뀐다.'
        },
        choices: [
          { text: '성유물실로 달려가 매복한 암살자 무리를 정면으로 제압한다.', hint: '무력(PWR) DC 14', tag: 'fight', stat: 'PWR', dc: 14 },
          { text: '기동력을 발휘해 암살자 수장의 배후를 기습 포박한다.', hint: '기동(AGI) DC 14', tag: 'scheme', stat: 'AGI', dc: 14 },
          { text: '아리아 앞을 막아서며 암살자의 독침 세례를 내구력으로 버텨낸다.', hint: '내구(VIT) DC 13', tag: 'sacrifice', stat: 'VIT', dc: 13 }
        ]
      },
      {
        omen: '최종 분기: 마왕군 선봉대가 성탑 문 앞에 도착한다. 성녀의 운명이 결정된다.',
        events: {
          fight: '암살자들의 대형이 당신의 일격에 무너지며 성유물실이 완벽히 방어되었다!',
          scheme: '어둠 속을 가른 기습으로 암살자 수장 "검은 까마귀"의 단검을 떨궈냈다!',
          sacrifice: '당신이 독침을 몸으로 막아내자 아리아가 눈물을 머금고 치유의 빛을 쏟아붓는다.',
          custom: '당신이 써 내려간 선택이 원작의 비극을 정면으로 뒤흔든다.'
        },
        choices: [
          { text: '아리아의 희생 의식을 막고 이능으로 새로운 연합 결계를 완성한다.', hint: '이능(ARC) DC 15 · 진엔딩', tag: 'true_end', stat: 'ARC', dc: 15 },
          { text: '성유물의 힘을 직접 개방해 마왕군 선봉대를 무력으로 분쇄한다.', hint: '무력(PWR) DC 16 · 이단 루트', tag: 'wild_end', stat: 'PWR', dc: 16 },
          { text: '카엘과 아리아를 설득해 탑을 벗어나 반격의 거점을 세운다.', hint: '영향력(INF) DC 14 · 생존 루트', tag: 'escape_end', stat: 'INF', dc: 14 }
        ]
      }
    ]
  },
  {
    id: 'blood-cult-inn',
    theme: 'murim',
    genreLabel: 'MARTIAL ARTS',
    title: '혈교 멸문 전야, 객잔의 무명객',
    premise: '정파 연합의 야습을 하루 앞둔 서역 경계의 낡은 객잔. 원작에서 화산파와 혈교는 서로의 오해 끝에 피비린내 나는 공멸을 맞는다.',
    originalFate: '원작 타임라인: 두 시진 뒤, 객잔 술독에 독이 풀리며 정사대전의 도화선이 당겨진다.',
    mpLabel: '에너지',
    maxTurns: 8,
    npcs: [
      { id: 'yeonhwa', name: '소교주 연화', role: '혈교의 차기 후계자', trust: 25 },
      { id: 'cheongun', name: '장문인 청운', role: '화산파의 대협', trust: 30 }
    ],
    opening: (playerName, cls) =>
      `비릿한 황사 바람이 객잔 문틈을 때린다. 탁자 위 촛불이 흔들리는 이곳은 무협지 《혈화만리》 3권의 비극이 시작되는 '취월객잔'.\n\n구석 자리에 삿갓을 눌러쓴 혈교 소교주 연화가 차가운 눈으로 술잔을 돌리고 있고, 이층 난간에서는 화산파 장문인 청운이 은밀히 아래를 살피고 있다.\n\n"${cls.origin}의 ${cls.name} ${playerName}이라 했나. 이 밤에 취월객잔을 찾은 걸 보니, 목숨이 꽤나 질긴 모양이군."`,
    initialChoices: [
      { text: '주방 술독을 단칼에 베어 독기를 폭로하고 양측의 시선을 사로잡는다.', hint: '무력(PWR) DC 13', tag: 'warn', stat: 'PWR', dc: 13 },
      { text: '연화의 탁자에 합석해 화산파 야습의 흑막을 설득력 있게 밝힌다.', hint: '영향력(INF) DC 13', tag: 'trust', stat: 'INF', dc: 13 },
      { text: '감각을 열어 객잔 지붕에 숨어든 흑막의 밀사를 먼저 포착한다.', hint: '감각(SNS) DC 12', tag: 'investigate', stat: 'SNS', dc: 12 }
    ],
    beats: [
      {
        omen: '원작 타임라인: 흑막 "천면귀"가 정파와 혈교 양쪽에 거짓 밀서를 보낸다.',
        events: {
          warn: '술독이 갈라지며 시커먼 독기가 쏟아진다! 연화와 청운 모두 칼자루에서 손을 떼고 당신을 주목한다.',
          trust: '연화의 눈매가 가늘어진다. "네 말이 사실이라면, 오늘 밤 빚은 반드시 갚아주지."',
          investigate: '지붕 너머 살기를 정확히 짚어냈다! 청운 장문인이 탄복하며 이층에서 뛰어내린다.',
          custom: '객잔의 팽팽한 살기 한가운데 당신이 던진 한 수가 강호의 흐름을 비튼다.'
        },
        choices: [
          { text: '기동력을 폭발시켜 객잔 뒷마당의 천면귀 밀사를 단숨에 생포한다.', hint: '기동(AGI) DC 14', tag: 'fight', stat: 'AGI', dc: 14 },
          { text: '이능을 끌어올려 객잔에 숨겨진 수십 개의 독침 함정을 일거에 무력화한다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 },
          { text: '연화와 청운 사이에 서서 위엄으로 양측의 검기를 잠재우고 회담을 연다.', hint: '영향력(INF) DC 15', tag: 'scheme', stat: 'INF', dc: 15 }
        ]
      },
      {
        omen: '최종 분기: 새벽이 밝아오며 정파 연합 본대와 혈교 정예가 객잔을 포위한다.',
        events: {
          fight: '천면귀의 밀사를 포박해 던지자 품에서 정파와 혈교 양측의 위조 인장이 쏟아져 나온다!',
          magic: '당신의 에너지 파동이 사방의 독침을 단번에 쳐내자 양측 고수들이 경외감을 품는다.',
          scheme: '검을 맞대려던 연화와 청운이 처음으로 서로의 진심을 확인한다.',
          custom: '당신의 선택이 피의 밤을 새로운 국면으로 이끌었다.'
        },
        choices: [
          { text: '정파와 혈교 연합을 성사시켜 진짜 흑막 천면귀를 토벌한다.', hint: '영향력(INF) DC 15 · 강호 평정', tag: 'true_end', stat: 'INF', dc: 15 },
          { text: '압도적 무력으로 양측을 제압하고 스스로 새 강호의 패자가 된다.', hint: '무력(PWR) DC 16 · 패도 루트', tag: 'wild_end', stat: 'PWR', dc: 16 },
          { text: '진실만 남긴 채 새벽안개 속으로 홀연히 자취를 감춘다.', hint: '기동(AGI) DC 13 · 무명협객', tag: 'escape_end', stat: 'AGI', dc: 13 }
        ]
      }
    ]
  },
  {
    id: 'seoul-line-2',
    theme: 'apocalypse',
    genreLabel: 'APOCALYPSE',
    title: '서울 지하철 2호선, 마지막 열차',
    premise: '원인 불명의 감염 사태 3일 차. 을지로3가역 봉쇄 직전, 원작의 생존자들은 서로를 의심하다 열차 문을 열지 못해 전멸한다.',
    originalFate: '원작 타임라인: 15분 뒤, 발전기가 멈추며 플랫폼 비상등이 꺼지고 감염자들이 쏟아져 들어온다.',
    mpLabel: '에너지',
    maxTurns: 8,
    npcs: [
      { id: 'jinho', name: '기관사 박진호', role: '마지막 2호선 운행자', trust: 35 },
      { id: 'seoyoon', name: '서윤', role: '생존자 그룹 리더', trust: 20 }
    ],
    opening: (playerName, cls) =>
      `치이익— 깨진 안내 방송음과 함께 지하철 2호선 마지막 열차가 을지로3가역에 급정거한다. 붉은 비상등이 깜빡이는 승강장 너머로 감염자들의 발소리가 가까워진다.\n\n"문 닫아! 지금 안 출발하면 다 죽어!" 생존자 리더 서윤이 소리치고, 운전실의 기관사 박진호는 떨리는 손으로 레버를 쥔다.\n\n원작 《지하철 2호선 생존기》에서 이 열차는 15분 뒤 정전과 함께 무덤이 된다. ${cls.origin}의 ${cls.name} ${playerName}, 지금이 난입의 순간이다.`,
    initialChoices: [
      { text: '15분 뒤 정전이 온다고 설득하고 비상 발전실 복구 팀을 꾸린다.', hint: '영향력(INF) DC 12', tag: 'warn', stat: 'INF', dc: 12 },
      { text: '기동력으로 셔터 제어반까지 달려가 감염자 유입을 차단한다.', hint: '기동(AGI) DC 13', tag: 'investigate', stat: 'AGI', dc: 13 },
      { text: '이능으로 지하철 비상 전력망을 직접 과충전해 출력을 되살린다.', hint: '이능(ARC) DC 14', tag: 'magic', stat: 'ARC', dc: 14 }
    ],
    beats: [
      {
        omen: '원작 타임라인: 3호차에서 숨어 있던 감염자가 나타나며 열차 내부가 패닉에 빠진다.',
        events: {
          warn: '당신의 구체적인 경고에 서윤이 의심을 거두고 손전등을 건넨다. "10분 안에 복구 못 하면 바로 출발합니다."',
          investigate: '무거운 철제 셔터가 굉음과 함께 내려앉으며 감염자 무리를 아슬아슬하게 막아냈다.',
          magic: '꺼져가던 열차 전조등이 눈부시게 켜지며 모터가 힘차게 회전한다!',
          custom: '혼란에 빠진 승강장에서 당신의 냉철한 움직임이 생존자들의 희망이 된다.'
        },
        choices: [
          { text: '감각으로 3호차의 초기 감염자를 사전에 찾아내 신속히 격리한다.', hint: '감각(SNS) DC 13', tag: 'fight', stat: 'SNS', dc: 13 },
          { text: '무력으로 선로에 쓰러진 철골 장애물을 단숨에 치워낸다.', hint: '무력(PWR) DC 14', tag: 'scheme', stat: 'PWR', dc: 14 },
          { text: '내구력을 믿고 열차 후미를 막아서며 감염자 떼를 저지한다.', hint: '내구(VIT) DC 14', tag: 'sacrifice', stat: 'VIT', dc: 14 }
        ]
      },
      {
        omen: '최종 분기: 터널 출구가 무너져 있다. 마지막 탈출 경로를 선택해야 한다.',
        events: {
          fight: '3호차 구석의 위협을 사전에 차단해 원작의 대참사를 막아냈다!',
          scheme: '선로를 가로막던 철골이 치워지자 박진호 기관사가 경적을 울린다!',
          sacrifice: '당신이 후미를 완벽히 버텨내며 승객 전원이 무사히 열차에 탑승했다!',
          custom: '당신의 판단 덕분에 생존자 전원이 아직 살아 있다.'
        },
        choices: [
          { text: '선로를 전환해 한강 철교 너머 안전 거점으로 전속력 돌파한다.', hint: '기동(AGI) DC 14 · 완전 생존', tag: 'true_end', stat: 'AGI', dc: 14 },
          { text: '군 구조대에 좌표를 송신하고 을지로3가역을 요새화해 버틴다.', hint: '내구(VIT) DC 15 · 거점 방어', tag: 'wild_end', stat: 'VIT', dc: 15 },
          { text: '지하 비밀 통로로 소수 정예와 함께 지상으로 탈출한다.', hint: '감각(SNS) DC 14 · 은밀 탈출', tag: 'escape_end', stat: 'SNS', dc: 14 }
        ]
      }
    ]
  }
];

export const UPCOMING_WORLDS = [
  {
    genreLabel: 'ROMANCE',
    title: '로맨스 난입 · 공작가의 파혼 선언',
    premise: '소설 속 악녀의 약혼식 날, 초대받지 않은 손님으로 난입해 운명의 인연을 다시 쓰는 궁정 로맨스.'
  },
  {
    genreLabel: 'SCI-FI',
    title: 'SF 난입 · 궤도 정거장 에덴-9',
    premise: 'AI 반란 1시간 전, 우주 정거장의 이름 없는 존재로 깨어나 인류와 기계의 미래를 바꾸는 SF.'
  }
];
