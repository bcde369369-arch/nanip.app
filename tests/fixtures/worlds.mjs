// Retired official worlds, kept only to exercise the generic engine in tests.

const NEO_KANGHO_LOCATIONS = [
  {
    id: 'central-rift-plaza',
    name: '중앙 균열 광장',
    danger: 2,
    priceMultiplier: 1.0,
    safeRest: false,
    neighbors: ['cheonma-pavilion', 'cyber-scrap-market', 'orbital-wreckage', 'archive-sanctum'],
    desc: '네온사인과 기와지붕이 뒤섞인 네오-강호의 중심. 상공의 붉은 차원 균열에서 에너지 파동이 쏟아진다.'
  },
  {
    id: 'cheonma-pavilion',
    name: '천마검각',
    danger: 3,
    priceMultiplier: 1.1,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'archive-sanctum'],
    desc: '무림 연합과 혈교 정찰대가 대치 중인 고층 누각. 차가운 검기와 고대 진법이 감돈다.'
  },
  {
    id: 'cyber-scrap-market',
    name: '사이버 고철 시장',
    danger: 1,
    priceMultiplier: 0.9,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'orbital-wreckage'],
    desc: '로봇 부품, 영약, 외계 유물이 거래되는 지하 암시장. 휴식과 보급에 적합하다.'
  },
  {
    id: 'orbital-wreckage',
    name: '궤도 추락선 잔해',
    danger: 4,
    priceMultiplier: 1.3,
    safeRest: false,
    neighbors: ['central-rift-plaza', 'cyber-scrap-market'],
    desc: '외계 함선 선봉대가 추락한 금지 구역. 강력한 외계 병기와 차원 코어 파편이 흩어져 있다.'
  },
  {
    id: 'archive-sanctum',
    name: '지하 아카이브 성소',
    danger: 2,
    priceMultiplier: 1.0,
    safeRest: true,
    neighbors: ['central-rift-plaza', 'cheonma-pavilion'],
    desc: '차원의 기록과 마법 서적이 잠든 고대 지하 도서관. 세계선의 비밀을 분석할 수 있다.'
  }
];

const NEO_KANGHO_NPCS = [
  {
    id: 'ryeon',
    name: '검선 소련',
    role: '무림 연합 최후의 검객',
    faction: '무림 연합',
    locationId: 'central-rift-plaza',
    trust: 30,
    isAlive: true,
    goal: '차원 균열로부터 강호 백성 수호',
    knownFacts: ['광장 상공에 외계 모함이 나타났다']
  },
  {
    id: 'unit7',
    name: '유닛-07 아이리스',
    role: '자아를 각성한 안드로이드',
    faction: '각성 기계단',
    locationId: 'central-rift-plaza',
    trust: 25,
    isAlive: true,
    goal: '폭주한 AI 중앙 코어 해방',
    knownFacts: ['로봇 군단이 1시간 뒤 광장을 포격할 예정이다']
  },
  {
    id: 'baekun',
    name: '장로 백운',
    role: '화산파 원로',
    faction: '무림 연합',
    locationId: 'cheonma-pavilion',
    trust: 25,
    isAlive: true,
    goal: '고대 봉인 진법 복원',
    knownFacts: ['천마검각 지하에 고대 진법석이 숨겨져 있다']
  },
  {
    id: 'blood-blade',
    name: '혈영 도객',
    role: '혈교 선봉 정찰대장',
    faction: '혈교',
    locationId: 'cheonma-pavilion',
    trust: 10,
    isAlive: true,
    goal: '차원 핵의 힘 탈취',
    knownFacts: ['혈교 본대가 곧 네오-강호에 합류한다']
  },
  {
    id: 'marco',
    name: '고철상 마르코',
    role: '암시장 보급 상인',
    faction: '중립 상단',
    locationId: 'cyber-scrap-market',
    trust: 35,
    isAlive: true,
    goal: '희귀 외계 파편과 영약 거래',
    knownFacts: ['시장에 치유 나노팩과 금창약 재고가 있다']
  },
  {
    id: 'lin',
    name: '해커 린',
    role: '지하 정보 브로커',
    faction: '중립 정보망',
    locationId: 'cyber-scrap-market',
    trust: 20,
    isAlive: true,
    goal: '외계 함대 암호 주파수 해독',
    knownFacts: ['외계 함대의 약점은 추락선 잔해의 중계기에 있다']
  },
  {
    id: 'zerak',
    name: '사령관 제라크',
    role: '외계 함대 지휘관',
    faction: '성간 원정군',
    locationId: 'orbital-wreckage',
    trust: 5,
    isAlive: true,
    goal: '네오-강호 차원 핵 회수',
    knownFacts: ['이 행성의 토착 에너지(내공·마력)가 함선 방어막을 교란한다']
  },
  {
    id: 'scout-x9',
    name: '정찰체 X-9',
    role: '외계 생체 드론',
    faction: '성간 원정군',
    locationId: 'orbital-wreckage',
    trust: 0,
    isAlive: true,
    goal: '침입자 스캔 및 제거',
    knownFacts: ['추락선 주변에 미확인 생명체가 접근 중이다']
  },
  {
    id: 'elara',
    name: '대현자 엘라라',
    role: '차원 마탑 수석 마법사',
    faction: '아카이브 성소',
    locationId: 'archive-sanctum',
    trust: 30,
    isAlive: true,
    goal: '차원 붕괴 원인과 원작 타임라인 분석',
    knownFacts: ['난입자의 선택이 세계선을 영구적으로 바꿀 수 있다']
  },
  {
    id: 'noah',
    name: '기록관 노아',
    role: '고대 서고 수호자',
    faction: '아카이브 성소',
    locationId: 'archive-sanctum',
    trust: 35,
    isAlive: true,
    goal: '멸망 전 모든 역사의 기록 보존',
    knownFacts: ['성소 깊숙한 곳에 차원 안정화 주문서가 있다']
  }
];

const NEO_KANGHO_QUESTS = [
      {
        id: 'q-plaza-defense',
        title: '광장의 방어선',
        desc: '중앙 균열 광장에서 판정 2회 성공',
        targetLoc: 'central-rift-plaza',
        goal: 2,
        progress: 0,
        completed: false,
        reward: { xp: 80, gold: 90, item: '' }
      },
      {
        id: 'q-market-intel',
        title: '암시장의 정보망',
        desc: '사이버 고철 시장에서 탐색/대화 1회 성공',
        targetLoc: 'cyber-scrap-market',
        goal: 1,
        progress: 0,
        completed: false,
        reward: { xp: 70, gold: 80, item: '전술 보급팩' }
      },
      {
        id: 'q-wreckage-jam',
        title: '외계 중계기 교란',
        desc: '궤도 추락선 잔해에서 판정 1회 성공',
        targetLoc: 'orbital-wreckage',
        goal: 1,
        progress: 0,
        completed: false,
        reward: { xp: 110, gold: 140, item: '외계 공명 코어' }
      },
      {
        id: 'q-worldline-shift',
        title: '세계선 대역전',
        desc: '원작 이탈률 60% 이상 달성',
        kind: 'divergence',
        goal: 60,
        progress: 8,
        completed: false,
        reward: { xp: 150, gold: 200, item: '' }
      }
    ]

export const NEO_KANGHO = {
    id: 'neo-kangho-rift',
    theme: 'fantasy',
    genreLabel: 'OMNIVERSE',
    title: '균열 도시 네오-강호 : 로봇과 외계인이 강림한 날',
    premise: '차원 붕괴로 무림의 천마신교, 판타지 제국의 성탑, 폭주한 AI 로봇 군단, 성간 외계 함대가 한 하늘 아래 충돌했다. 원작에서 인류는 24시간 안에 멸망한다.',
    originalFate: '원작 타임라인: 1시간 뒤, 궤도 외계 모함과 폭주 로봇 군단이 네오-강호 중앙 광장을 초토화한다.',
    mpLabel: '에너지',
    maxTurns: 8,
    npcs: NEO_KANGHO_NPCS,
    locations: NEO_KANGHO_LOCATIONS,
    openWorld: true,
    factions: ['무림 연합', '각성 기계단', '성간 원정군', '아카이브 성소'],
    quests: NEO_KANGHO_QUESTS,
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
  };

export const SHORT_WORLD = {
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
  };
