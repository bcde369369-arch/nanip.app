// NANIP Core Engine Registry & Update Center (v2.4.0)
// Single source of truth for all installed engines shown in the Admin Dashboard.

export const NANIP_PLATFORM_VERSION = '7.2.0';

/** `tool`: a page of its own that opens from the list. */
export const NANIP_ENGINES = [
  {
    id: 'world-map',
    category: 'game',
    name: '세계 지도 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/mapView.js', 'js/core/earthAtlas.js', 'js/core/earthShapes.js', 'js/worldMap.js'],
    summary: '실제 해안선과 도시의 위도, 경도를 그림 지도에 맞춘다. 확대하는 만큼 도시와 이름을 더 보여 주고, 이름이 겹치면 중요한 것만 남긴다. 두 도시 사이의 거리로 교통편, 시간, 돈을 정한다.',
    nextUpdate: '유럽과 북아메리카의 자세한 그림, 지나온 길 표시',
    tool: 'map-world'
  },
  {
    id: 'power-map',
    category: 'game',
    name: '세력도 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/powerMap.js', 'js/worldMap.js'],
    summary: '세력마다 본거지가 셋 있고, 힘을 거리로 나눈 값이 가장 큰 세력이 그 나라의 주인이 된다. 전쟁으로 힘과 도시가 바뀌면 경계도 움직인다. 무너진 세력의 본거지는 이긴 쪽이 차지한다.',
    nextUpdate: '내가 세운 모임의 땅, 지난날의 세력도 다시 보기',
    tool: 'map-powers'
  },
  {
    id: 'hidden-sects',
    category: 'game',
    name: '숨은 세력 엔진',
    version: 'v1.5.0',
    status: 'active',
    files: ['js/core/hiddenSects.js', 'js/core/sectStory.js', 'js/core/sectRumors.js', 'js/core/sectTrial.js'],
    summary: '보통 사람은 모르는 일곱 세력(마교, 혈교, 북해빙궁, 성전의 빛, 역성단, 오독교, 남만야수궁)이 흔적으로만 비치다가 이름을 드러낸다. 둘째 날부터 어느 도시의 이상한 소문으로 먼저 들려오고, 그 도시에 가면 흔적 하나를 바로 본다. 힘을 주고 마음, 기억, 온기, 세계의 안정을 가져가는 유혹이 한 번 오고, 땅끝의 근거지에서 끝낼지, 가질지, 돌려놓을지, 떠날지를 정한다. 정복자, 구원자, 묻는 사람, 방관자를 돌려 본다.',
    nextUpdate: '세력마다 다른 두 번째 만남',
    tool: 'living-sects'
  },
  {
    id: 'sect-clash',
    category: 'game',
    name: '세력 충돌 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/sectClash.js', 'js/core/clashStory.js', 'js/core/sectTrial.js'],
    summary: '숨은 세력 둘이 맞붙는다. 조짐, 마주침, 다섯 가지 선택(이쪽 편, 저쪽 편, 구한다, 멈춘다, 지켜본다)을 거쳐 평판과 힘, 근거지의 난도가 바뀐다. 만나지 못하면 저희끼리 끝난다. 다섯 가지로 맞는 사람을 돌려 본다.',
    nextUpdate: '내가 가진 세력이 싸움에 나서는 일',
    tool: 'living-clash'
  },
  {
    id: 'sect-rule',
    category: 'game',
    name: '세력의 주인 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/sectRule.js', 'js/core/ruleStory.js', 'js/core/sectTrial.js'],
    summary: '근거지를 가진 세력에 명령(찾아라, 지켜라, 거둬라, 쳐라)을 내린다. 세력마다 반기는 일과 싫어하는 일이 있고, 충성이 떨어지면 조짐이 보인 뒤에 돌아선다. 누르거나, 들어 주거나, 놓아준다. 여섯 종류의 주인을 돌려 본다.',
    nextUpdate: '명령의 갈래 늘리기',
    tool: 'living-rule'
  },
  {
    id: 'sect-keeper',
    category: 'game',
    name: '남겨 둘 사람 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/sectKeeper.js', 'js/core/keeperStory.js', 'js/core/sectTrial.js'],
    summary: '자리를 비운 사이 세력을 맡을 사람(믿는 사람, 묶은 영혼, 본래 맡던 사람)을 고른다. 맡은 사람은 제 성격대로 명령하고, 세력 사람들은 날마다 그쪽으로 기운다. 징조가 먼저 보인 뒤에 세력을 빼앗긴다. 다섯 가지로 돌려 본다.',
    nextUpdate: '맡은 사람끼리의 다툼',
    tool: 'living-keeper'
  },
  {
    id: 'sect-muster',
    category: 'game',
    name: '내 세력 참전 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/sectMuster.js', 'js/core/musterStory.js', 'js/core/musterTrial.js', 'js/core/sectClash.js', 'js/core/livingFactions.js'],
    summary: '주인공이 가진 세력을 세력 충돌과 세력 전쟁에 보낸다. 편을 들거나, 사이에 낀 사람을 지키거나, 물러서거나, 화해한다. 보낸 힘만큼 이길 힘이 바뀌고, 결과에 따라 힘과 충성과 평판이 달라진다. 다섯 종류의 주인을 돌려 본다.',
    nextUpdate: '싸움터에서 벌어지는 일',
    tool: 'living-muster'
  },
  {
    id: 'sect-league',
    category: 'game',
    name: '세력 연합 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/sectLeague.js', 'js/core/leagueStory.js', 'js/core/leagueTrial.js', 'js/core/sectMuster.js'],
    summary: '주인공이 가진 세력 둘 이상을 하나로 묶어 함께 싸우게 한다. 화합이 높을수록 힘이 더해지고, 사이 나쁜 짝은 다툰다. 다툼을 풀지 않으면 연합이 깨진다. 네 종류의 주인을 돌려 본다.',
    nextUpdate: '연합의 이름과 깃발',
    tool: 'living-league'
  },
  {
    id: 'living-people',
    category: 'game',
    name: '살아 있는 세계 1단계 · 인물 엔진',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/livingPeople.js', 'js/core/livingWords.js', 'js/core/livingTrial.js'],
    summary: '인물마다 두려움, 희망, 원한이 하루마다 바뀐다. 넘치면 먼저 조짐이 보이고, 이틀 뒤 성장, 각성, 피난, 배신, 실종으로 이어진다. 찾지 못하면 죽거나 그림자가 된다.',
    nextUpdate: '인물끼리의 우정과 원한',
    tool: 'living-people'
  },
  {
    id: 'living-factions',
    category: 'game',
    name: '살아 있는 세계 2단계 · 세력 전쟁 엔진',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/livingFactions.js', 'js/core/powerMap.js', 'js/core/livingTrial.js'],
    summary: '세력마다 힘과 땅, 서로의 감정이 있다. 암투가 쌓이면 이틀의 위협 뒤에 전쟁이 나고, 가까워지면 동맹을 맺는다. 약해진 세력은 무너지고 이긴 쪽이 그 자리를 차지한다.',
    nextUpdate: '내가 세운 모임이 세력 싸움에 참여하기',
    tool: 'living-factions'
  },
  {
    id: 'living-records',
    category: 'game',
    name: '살아 있는 세계 3단계 · 살아온 기록 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/livingRecords.js', 'js/core/livingTrial.js'],
    summary: '인물과 세력에게 일어난 일, 당신이 한 일을 날짜별로 모은다. 살아온 일에 따라 결말의 뒷이야기가 바뀌고, 세계의 연대기가 남는다.',
    nextUpdate: '지난 게임의 연대기를 모아 두고 다시 읽기',
    tool: 'living-records'
  },
  {
    id: 'chaebol',
    category: 'game',
    name: '재벌 1단계 · 재벌 전쟁 엔진',
    version: 'v5.0.0',
    status: 'active',
    files: ['js/core/houseList.js', 'js/core/chaebol.js', 'js/chaebolPanel.js', 'js/core/livingTrial.js'],
    summary: '세계의 재벌 100집(우리나라 열 집)이 회사 230곳을 두고 인수전, 빚 독촉, 동맹, 배신, 후계 다툼을 벌인다. 침략으로 본사 도시가 넘어가면 돈길이 끊긴다. 큰일 전에는 반드시 징조가 나온다.',
    nextUpdate: '재벌과 손잡거나 재벌이 되는 길',
    tool: 'living-houses'
  },
  {
    id: 'house-intrigue',
    category: 'game',
    name: '재벌 2단계 · 암투와 원한 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/intrigue.js', 'js/core/houseTrial.js', 'js/houseTrialPanel.js'],
    summary: '플레이어가 경호, 문서, 증언의 일을 맡거나 묶은 영혼이 아는 비밀로 재벌의 판을 바꾼다. 손에 넣은 것을 넘기거나, 팔거나, 신문사에 보낸다. 손해를 본 집의 원한은 징조를 보인 뒤 해결사와 묶인 계좌로 돌아온다.',
    nextUpdate: '해결사와의 인연',
    tool: 'living-intrigue'
  },
  {
    id: 'house-market',
    category: 'game',
    name: '재벌 3단계 · 내 돈의 시장 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/venture.js', 'js/venturePanel.js', 'js/core/houseTrial.js', 'js/houseTrialPanel.js'],
    summary: '재벌 회사의 주식을 사고팔고, 작은 회사를 세 곳까지 갖고, 재건이나 파멸에 돈을 댄다. 값은 뽑기가 아니라 재벌의 형편과 벌어진 일로만 바뀐다. 재벌이 내 회사를 넘기라고 요구하기도 한다.',
    nextUpdate: '주식으로 의결권 갖기',
    tool: 'living-market'
  },
  {
    id: 'house-group',
    category: 'game',
    name: '재벌 4단계 · 재벌이 되는 길 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/ownHouse.js', 'js/groupPanel.js', 'js/core/groupTrial.js', 'js/houseTrialPanel.js'],
    summary: '작은 회사를 묶어 그룹을 세우고, 재벌의 회사를 사들이고, 인수 공격을 막으며 세계 재벌 순위를 오른다. 방침(사람, 그대로, 돈)이 벌이와 세계 안정, 세상이 보는 눈을 바꾼다. 다섯 종류의 사람을 돌려 본다.',
    nextUpdate: '회사 안에서 일어나는 일',
    tool: 'living-group'
  },
  {
    id: 'house-ally',
    category: 'game',
    name: '재벌 동맹 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/houseAlly.js', 'js/core/ownHouse.js', 'js/groupPanel.js', 'js/core/groupTrial.js', 'js/houseTrialPanel.js'],
    summary: '내 그룹이 재벌과 손을 잡는다. 인수와 방어를 돕고, 부탁을 주고받고, 신뢰가 떨어지면 며칠의 징조 뒤에 등을 돌린다. 네 가지 방법으로 동맹을 돌려 본다.',
    nextUpdate: '동맹끼리의 다툼에서 편 고르기',
    tool: 'living-ally'
  },
  {
    id: 'heart-forms',
    category: 'game',
    name: '심법 · 초식 · 무공 엔진',
    version: 'v1.7.0',
    status: 'active',
    files: ['js/core/heartRules.js', 'js/core/heartDepths.js', 'js/core/forms.js', 'js/core/pour.js', 'js/core/affinity.js', 'js/core/matchup.js', 'js/core/heartArts.js', 'js/core/heartCalc.js'],
    summary: '심법 1,000개, 수련과 벽 넘기, 쌓은 공력과 한계치, 한계 넘기와 역류, 상급부터 스스로 변하는 변성, 등급마다 다른 힘, 담지 못할 무공이 부르는 잠식, 심법의 깊이로 정해지는 무공의 위력, 성에 따라 열리는 초식 네 개. 초식마다 숙련이 쌓이고, 공력을 두 배나 전부 실을 수 있다. 공력이 모자라면 빈 초식이 되고, 대결에서는 공력이 남은 합만큼 초식이 이어진다. 심법의 계열과 원천이 무공의 기운과 능력치에 맞으면 강해지고, 상극은 숙련으로 이겨 낸다. 상대가 크거나 빠르거나 여럿이거나 맞수일 때 저마다 잘 듣는 초식이 다르다. 대결에서는 합마다 펼칠 초식을 고른다.',
    nextUpdate: '전승 무공',
    tool: 'heart'
  },
  {
    id: 'three-powers',
    category: 'game',
    name: '세 가지 힘 엔진 (귀력 · 공력 · 마력)',
    version: 'v1.2.0',
    status: 'active',
    tool: 'living-powers',
    files: ['js/core/powerTrial.js', 'js/core/powers.js', 'js/core/soulBinding.js'],
    summary: '종·소환수·퇴마술은 귀력, 무공·신체 능력은 공력, 마법·초능력은 마력을 쓴다. 귀력 100, 공력 0, 마력 0으로 시작하고, 이능력이나 심법을 처음 얻으면 맞는 힘이 50으로 열린다. 레벨은 영혼으로 오르므로 귀력만 10 커지고, 공력과 마력은 무공과 마법을 익힐 때 커진다. 불러 둔 종은 한 시간마다 귀력을 쓴다.',
    nextUpdate: '세 힘의 상성'
  },
  {
    id: 'ghost-power',
    category: 'game',
    name: '귀력과 소환 유지 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-calling',
    files: ['js/core/ghostPower.js', 'js/core/soulBinding.js', 'js/core/forms.js', 'js/core/powerTrial.js'],
    summary: '종을 부르는 값, 곁에 두는 값, 힘을 시키는 값을 한곳에서 셈한다. 부를 때 한 시간치를 먼저 내고, 한 시간마다 혼의 크기와 레벨만큼 귀력을 낸다. Lv.1은 본래 값의 60%, Lv.36부터 두 배이고, 진심으로 따르면 절반이다. 힘을 시키는 값은 레벨마다 2%씩 오르고, 진심으로 따르면 싸고, 주인보다 강해져 제 뜻대로 굴면 비싸다. 귀력이 모자라면 억지로 묶인 종부터 하나씩 경전으로 돌아간다. 소환수는 한 번 부르면 게임 2시간 동안 곁에 남아 그동안 40% 싸다.',
    nextUpdate: '귀력을 빼앗는 적, 귀력이 짙은 곳'
  },
  {
    id: 'book-trade',
    category: 'game',
    name: '비급 거래 엔진',
    version: 'v1.3.0',
    status: 'active',
    tool: 'living-trade',
    files: ['js/core/powerTrial.js', 'js/core/bookTrade.js', 'js/core/bookHunt.js', 'js/core/money.js'],
    summary: '책은 아주 구하기 힘들어 한 달에 한 권 만나기도 어렵다. 심법서와 마법서는 가장 하찮은 것도 1억 원이 넘고 보통 사람은 있는 줄도 모른다. 비급을 손에 넣거나, 아는 사람에게 듣거나, 붉은 시장이 믿어야 뒷방이 보인다. 돈이 모자라면 괴수의 응어리, 묶은 종, 쓰지 않는 심법, 읽지 않은 마법서를 저울에 올려 값을 치른다. 최상급부터는 돈으로 살 수 없다. 시장의 위험한 부탁을 들어주면 비급을 보수로 받고, 받아 온 상자를 가로챌 수도 있다. 비급을 가졌다는 소문이 커지면 먼저 뒤를 밟는 조짐이 보이고 그 뒤에 추격자가 온다.',
    nextUpdate: '추격자와의 인연'
  },
  {
    id: 'magic',
    category: 'game',
    name: '마법 엔진',
    version: 'v1.2.0',
    status: 'active',
    tool: 'living-magic',
    files: ['js/core/powerTrial.js', 'js/core/magic.js', 'js/core/spells.js'],
    summary: '책은 아주 구하기 힘들어 한 달에 한 권 만나기도 어렵다. 마법서 24권을 읽어 마법을 배운다. 붉은 시장의 뒷방, 게이트, 괴수, 믿어 주는 사람에게서 책을 얻고, 첫 마법이 마력을 연다. 마법을 쓰고 게이트 앞에서 마력을 모으면 최대 마력이 300까지 커지고, 그래야 높은 등급의 책이 읽힌다.',
    nextUpdate: '마법끼리 맞물리기'
  },
  {
    id: 'growth',
    category: 'game',
    name: '성장 엔진 (한 대로 자란다)',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/growth.js', 'js/core/powers.js'],
    summary: '영혼을 흡수해 레벨이 오르면 체력과 귀력이, 무공을 익히면 그 무공이 쓰는 능력치와 공력이, 마법을 익히면 그 마법이 쓰는 능력치와 마력이 오른다. 배울 때, 그리고 숙련이 4·8·12에 닿을 때 한 걸음씩 나아간다. 능력치 +1에 드는 걸음은 13까지 1, 15까지 2, 17까지 3, 19까지 4이고 20이 끝이다. 오르는 순간 짧은 장면이 나온다.',
    nextUpdate: '성과 서클에 따른 효과'
  },
  {
    id: 'learned',
    category: 'game',
    name: '익힌 것 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/learned.js', 'js/core/spells.js'],
    summary: '상태창에 심법, 무공, 마법, 소환술을 한데 모아 보여 준다. 묶은 종은 익힌 것이 아니므로 칠혼기록경 칸에 따로 있다. 무공은 쓴 횟수로 1성에서 12성까지, 마법은 최대 마력으로 1서클에서 9서클까지 나눈다. 오르는 순간 짧은 장면이 나온다. 성공률과 위력은 바꾸지 않는다.',
    nextUpdate: '성과 서클에 따른 효과'
  },
  {
    id: 'engraving',
    category: 'game',
    name: '각인무공 엔진',
    version: 'v1.2.0',
    status: 'active',
    files: ['js/core/engraving.js', 'js/core/carving.js', 'js/core/heirs.js', 'js/core/coloring.js', 'js/core/artMakers.js'],
    summary: '심법마다 만든 사람과 새겨진 기억 세 장면이 있다. 각인은 한 사람에게만 머물고, 상급부터는 세상에 하나뿐이다. 붉은 시장의 뒷방에서 보고 사거나, 사연을 묻거나, 훔치거나, 내 것을 판다. 내 공력과 기억을 떼어 동료와 종에게 새겨 주고, 맡긴 기억을 돌려받는다. 일인전승은 소문을 따라가 세 번의 시험을 넘어야 이어받고, 깊은 심법을 오래 쓰면 만든 사람에게 물든다.',
    nextUpdate: '심법과 무공의 궁합',
    tool: 'engraving'
  },
  {
    id: 'open-world',
    category: 'game',
    name: '열린 세상 엔진 (자유 모험)',
    version: 'v1.12.0',
    status: 'active',
    files: ['js/core/openWorld.js', 'js/core/earthAtlas.js', 'js/core/earthLife.js', 'js/core/earthStory.js'],
    summary: '지구 전체를 무대로 이동, 시간, 사람, 부탁, 단서, 사건을 정한다. 직접 쓴 문장을 읽어 어떤 행동인지 가려낸다.',
    nextUpdate: '본편 늘리기, 방관자의 생활'
  },
  {
    id: 'earth-war',
    category: 'game',
    name: '침략 전쟁과 세 갈래 길 엔진',
    version: 'v2.1.0',
    status: 'active',
    tool: 'living-war',
    files: ['js/core/earthWar.js'],
    summary: '네 이종족이 밀물과 썰물처럼 도시를 빼앗고 잃는다. 점령된 도시에서는 봉기가 일어나고, 종족끼리도 싸운다. 굳거나 한쪽이 다 이기는 일이 없다. 플레이어의 행동에 따라 세상이 구원자, 정복자, 방관자로 부른다.',
    nextUpdate: '새 종족과 외계인, 점령해 다스리기'
  },
  {
    id: 'real-time',
    category: 'game',
    name: '현실 시간 · 속보 엔진',
    version: 'v1.1.0',
    status: 'active',
    tool: 'living-time',
    files: ['js/core/realClock.js', 'js/core/newsWire.js', 'js/core/openWorld.js', 'js/newsPanel.js', 'js/worldClock.js'],
    summary: '현실 6시간에 게임 속 하루가 간다. 이동, 잠, 품팔이는 걸린 만큼 시계를 넘긴다. 접속하지 않은 시간은 다시 켤 때 한꺼번에 계산하고, 그동안 플레이어의 돈, 책, 동료, 약속한 날짜는 지킨다. 일어난 일을 시각과 함께 속보로 남기고 세력의 흥망성쇠를 날마다 적는다.',
    nextUpdate: '모두가 함께 쓰는 하나의 세계, 휴대폰 알림'
  },
  {
    id: 'live-world',
    category: 'game',
    name: '전장 중계 · 이름 있는 죽음 엔진',
    version: 'v2.1.0',
    status: 'active',
    tool: 'living-names',
    files: ['js/core/warFigures.js', 'js/core/frontLine.js', 'js/core/frontWords.js', 'js/livePanel.js'],
    summary: '싸우는 도시마다 지키는 대장과 종족의 선봉장이 이름을 갖는다. 싸움은 형세가 오르내리며 분 단위로 중계되고, 끝은 침략 전쟁 엔진의 결과와 같다. 쓰러지면 후임이 나오고, 복수하려는 사람이 선봉장을 쫓아다닌다. 문장은 규칙이 쓰므로 AI 비용이 들지 않는다. 아이와 플레이어의 사람은 죽지 않는다.',
    nextUpdate: '이름난 자와의 만남'
  },
  {
    id: 'power-heads',
    category: 'game',
    name: '우두머리의 죽음과 후계 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-heads',
    files: ['js/core/powerHeads.js', 'js/core/chaebol.js'],
    summary: '세력의 우두머리와 재벌 총수도 죽는다. 전조, 죽음, 두 후계자의 다툼을 거쳐 새 주인이 앉거나 세력이 갈라진다. 딸을 데려간 세력의 주인은 그 이야기가 끝나기 전에는 죽지 않는다.',
    nextUpdate: '숨은 세력의 후계, 계속 태어나는 새 세력'
  },
  {
    id: 'living-beasts',
    category: 'game',
    name: '이름 있는 괴물 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-beasts',
    files: ['js/core/livingBeasts.js'],
    summary: '게이트에서 나온 괴물이 떠돌고 자라고 서로 잡아먹는다. 오래 버틴 것은 이름을 얻고, 가장 큰 것은 도시의 주인이 된다. 주인공을 이긴 괴물은 세상에 남아 자라며 주인공을 기억한다.',
    nextUpdate: '괴물끼리의 무리, 새 종류'
  },
  {
    id: 'five-clans',
    category: 'game',
    name: '육대세가 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-clans',
    files: ['js/core/fiveClans.js', 'js/core/clanStory.js'],
    summary: '이름 있는 괴수를 두고 여섯 가문이 다툰다. 베거나, 산 채로 잡거나, 봉인하거나, 맨손으로 이기거나, 계약한다. 한 가문의 뜻만 이루어지고, 주인공은 편을 들거나 모두 속일 수 있다. 가문마다 숨기는 일이 있다. AI를 쓰지 않는다.',
    nextUpdate: '번호가 붙은 108짐승'
  },
  {
    id: 'seal-houses',
    category: 'game',
    name: '봉인과 해제 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-seals',
    files: ['js/core/sealHouses.js', 'js/core/sealStory.js'],
    summary: '봉마검류는 계약으로 묶고, 해금가는 기억을 받고 연다. 칠혼기록경에는 자물쇠가 일곱 개 있어 열수록 귀력이 늘고 기억이 사라진다. 계약을 어기면 집행검사가 온다. 도시에 봉인된 것을 두고 두 집안이 다투고, 바다 밑의 문이 조금씩 열린다. AI를 쓰지 않는다.',
    nextUpdate: '패천문과 천산문, 용혈문과 청한파'
  },
  {
    id: 'strong-houses',
    category: 'game',
    name: '힘의 문파 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-strong',
    files: ['js/core/strongHouses.js', 'js/core/strongStory.js'],
    summary: '패천문이 대구의 거리 일곱 곳을 하나씩 차지한다. 거리마다 다른 놀이로 이기면 의자가 플레이어의 것이 되고, 지켜야 한다. 다섯 곳을 가지면 문주와 돌의자를 두고 겨룬다. 천산문은 들어가면 문이 닫히고, 다섯 번 단련하거나 부딪치거나 달아나야 나온다. AI를 쓰지 않는다.',
    nextUpdate: '용혈문과 청한파'
  },
  {
    id: 'faction-mind',
    category: 'game',
    name: '세력 통합 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-mind',
    files: ['js/core/factionMind.js', 'js/core/factionCards.js', 'js/core/livingFactions.js'],
    summary: '세력마다 카드 한 장(바라는 것, 못 견디는 것, 성격)이 있다. 카드 두 장을 견주어 관계를 정하고, 전쟁과 배신을 기억하고, 편이 갈린다. 플레이어가 한쪽을 도우면 그 친구와 적도 반응한다. 편집실에 넣은 세력도 설명에서 카드를 읽어 바로 함께 움직인다. AI를 쓰지 않는다.',
    nextUpdate: '여섯 세력의 큰 싸움과 무림맹'
  },
  {
    id: 'blood-and-cold',
    category: 'game',
    name: '용혈과 청한 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-dark',
    files: ['js/core/bloodCold.js', 'js/core/bloodColdStory.js'],
    summary: '용혈문의 피 다섯 잔은 몸을 강하게 하고 사람에게서 멀어지게 한다. 밤마다 피가 부른다. 청한파는 플레이어를 가장 미워하는 세력의 돈을 받고 찾아온다. 의뢰인을 묻거나, 두 번 살아남거나, 되사거나, 돌려보낸다. 용의 피는 청한곡의 추위로만 식는다. AI를 쓰지 않는다.',
    nextUpdate: '여섯 세력의 큰 싸움'
  },
  {
    id: 'nine-schools',
    category: 'game',
    name: '구파일방 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-schools',
    files: ['js/core/nineSchools.js', 'js/core/schoolStory.js'],
    summary: '아홉 문파와 개방이 제자를 받는다. 입문 시험을 넘으면 문파마다 싸우는 방식이 달라지고, 공을 쌓아 다섯 계급을 오른다. 떠나거나 비전을 훔칠 수도 있다. 봉인 열쇠 열 개가 하나씩 사라지고, 찾아 돌려주면 최초의 봉인 기록이 한 줄씩 드러난다. AI를 쓰지 않는다.',
    nextUpdate: '무림맹, 번호가 붙은 108짐승'
  },
  {
    id: 'dragon-council',
    category: 'game',
    name: '오룡회 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-council',
    files: ['js/core/dragonCouncil.js', 'js/core/councilStory.js'],
    summary: '여섯 가주의 숨은 회의. 3표, 4표, 만장일치로 열 가지 안건을 정하고, 그 결정이 전쟁과 세력과 괴수를 바꾼다. 모르는 동안에는 이유 없는 사건으로만 보인다. 알게 되면 표를 설득하거나 사거나 위협할 수 있다. AI를 쓰지 않는다.',
    nextUpdate: '플레이어가 안건 내기, 가주의 교체'
  },
  {
    id: 'news-tales',
    category: 'game',
    name: '연재 속보 · 발견된 기록 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-tales',
    files: ['js/core/tales.js', 'js/core/taleScenes.js', 'js/core/foundRecords.js', 'js/readingRoom.js'],
    summary: '속보가 한 도시의 한 사람을 여러 장면에 걸쳐 따라간다. 무너지는 도시의 결말은 실제 전쟁의 결과가 정한다. 누가 남긴 기록은 조각조각 발견되고, 마지막 조각이 나오면 그곳에 직접 갈 수 있다. AI를 쓰지 않는다.',
    nextUpdate: '새 이야기 틀, 이야기 속 인물을 게임에서 만나기'
  },
  {
    id: 'writing-engine',
    category: 'game',
    name: '글쓰기 엔진 (문체 + 작법 + 떡밥 + 전개 + 싸움 + 여러 턴 이야기 + 장면 창고)',
    version: 'v6.1.0',
    status: 'active',
    files: ['js/core/sceneShelf.js', 'js/core/shelfScenes.js', 'js/core/writingEngine.js', 'js/core/tellingWays.js', 'js/core/sceneThreads.js', 'js/core/sceneFlow.js', 'js/core/fightFlow.js', 'js/core/askTales.js', 'js/core/askBank.js', 'js/core/grip.js', 'js/core/houseStyle.js', 'js/ai.js'],
    summary: '이동, 휴식, 일, 살펴보기, 의뢰처럼 평범한 턴은 미리 써 둔 창고 글에서 가장 맞는 것을 꺼내고, 싸움과 사건은 게임이 가진 글을 처음 한 번 그대로 써서 AI 비용 없이 들려준다. 본 글은 다시 나오지 않고, 이어서 두 번까지만 쓰며, 맞는 글이 없으면 AI가 쓴다. 사람들의 부탁에서 시작하는 이야기를 네 장면(부탁, 어긋남, 진실, 고른 일의 결과)에 걸쳐 들려준다. 숨은 진실을 먼저 정해 두므로 앞의 이상한 점이 뒤에서 맞아떨어진다. 두 길 모두 잃는 것이 있고, 플레이어가 고른 대로 끝나며, 나중에 그 뒤끝이 돌아온다. 자리를 비우면 플레이어 없이 끝난다. 장면의 종류를 보고 문체에서 맞는 부분을 꺼내고, 작법 창고 50가지에서 한두 가지를 골라 지시 하나로 합친다. 최근에 쓴 작법은 빼고 문체와 잘 맞는 것을 먼저 고른다. 부딪치면 게임 결과, 작법, 문체 차례로 앞선다. 첫 문장을 여는 법을 돌려 쓰고, 무서운 장면이 이어지면 숨을 돌리게 한다. 까닭 없이 남겨 둔 것을 장부에 적어 두었다가 몇 턴 뒤 같은 곳에서 풀어 준다. 한곳에 머문 턴을 세어 장면마다 알게 되는 것을 하나 주고, 네 번째에는 그 일을 매듭짓는다. 밝혀진 사실은 적어 두어 뒤집히지 않게 하고, 여러 번 나온 물건은 쉬게 한다. 싸움은 합마다 하는 일이 다르고, 상대가 짐승인지 무림인인지 여럿인지에 따라 다르게 쓴다. 다친 곳은 상처 장부에 적어 열두 턴 동안 글에서 이어진다(능력치는 바꾸지 않는다). 플레이어가 재밌었다고 한 짜임을 더 자주 고른다. 나온 글은 AI 없이 검사하고, 크게 걸린 글만 한 번 다시 쓴다.',
    nextUpdate: '소설에서 작법 추출하기, 인물마다 말버릇 기억하기'
  },
  {
    id: 'first-rooms',
    category: 'game',
    name: '운봉사 지하 · 첫 15분 엔진',
    version: 'v2.0.0',
    status: 'active',
    files: ['js/core/tomb.js', 'js/core/deepStory.js', 'js/core/tombStory.js', 'js/core/lastWords.js'],
    summary: '프롤로그 다음에 오는 여덟 장면. 병 속의 혼이 첫 하인이 되고, 세 갈래 길과 함정, 해골귀신, 이길 수 없는 남자를 지나 땅속의 전각에 닿는다. 마지막 스님에게 비밀을 듣고 《토납공》을 배워 공력을 열고 나온다. 단추로 고른 길은 써 둔 글이라 AI 비용이 들지 않고, 여기서는 죽지 않는다. 스님의 마지막 말을 해월에게 전할지 숨길지에 따라 세상이 다르게 기억한다.',
    nextUpdate: '장면 그림, 토납공을 두고 열한 사람이 버틴 까닭'
  },
  {
    id: 'argash',
    category: 'game',
    name: '아르가쉬 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/argash.js'],
    summary: '운봉사에서 풀려난 첫째 짐승. 주인공이 보지 않아도 며칠에 한 번 도시를 옮겨 다니며 습격하고 속보에 오른다. 떠는 사람을 쫓고, 한 번 본 사람은 도시를 건너 따라온다. 숨을 세면 놓친다. 등에 박힌 사슬을 세 번 끊어야 쓰러지고, 쓰러지면 그 혼을 종으로 삼을 수도 있다.',
    nextUpdate: '백여덟 짐승의 나머지, 짐승을 쫓는 세력'
  },
  {
    id: 'breaking-news',
    category: 'game',
    name: '긴급 속보 · 따라가기 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-alerts',
    files: ['js/newsAlert.js', 'js/core/newsWire.js', 'js/core/follow.js'],
    summary: '큰일에 무게를 매겨 가장 큰 하나만 그림과 함께 띄운다. 주사위와 싸움 중에는 끼어들지 않는다. 별표한 이름과 도시는 연대기가 쌓이고 소식이 먼저 온다. 쓰러지면 복수하려는 사람을 이어서 따라갈 수 있다.',
    nextUpdate: '휴대폰 알림'
  },
  {
    id: 'sect-rumors',
    category: 'game',
    name: '숨은 세력 소문 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-rumors',
    files: ['js/core/sectRumors.js', 'js/core/hiddenSects.js'],
    summary: '이름을 모르는 숨은 세력의 흔적이 이상한 소문으로 먼저 온다. 소문난 도시는 지도에 물음표로 보이고, 찾아가면 정체의 한 조각을 본다. 흔적이 모여야 이름이 드러난다. 일곱 세력에 소문이 셋씩 있다.',
    nextUpdate: '소문끼리 이어지는 사건'
  },
  {
    id: 'contest-duel',
    category: 'game',
    name: '대결 판정 · 세 문양 엔진',
    version: 'v1.20.0',
    status: 'active',
    files: ['js/core/contest.js', 'js/core/duel.js', 'js/core/fateReels.js', 'js/core/closeCall.js'],
    summary: '나와 상대의 능력치 차이, 약점, 신뢰, 부상을 더해 성공 확률을 정한다. 큰 싸움은 세 번 겨루고, 중요한 순간에는 세 문양이 함께 나온다.',
    nextUpdate: '초식과 상대의 버릇 맞물리기'
  },
  {
    id: 'mephisto-dice',
    category: 'game',
    name: '메피스토의 주사위',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/mephisto.js', 'js/core/boneDie.js', 'js/mephistoFx.js'],
    summary: '메인 화면에서 주사위를 굴리면 메피스토가 나타나 뼈 주사위를 굴린다. 정이십면체를 계산해 나온 숫자가 정확히 앞을 보게 멈추고, 숫자에 따라 표정과 말이 달라진다. 게임의 숫자는 바꾸지 않는다.',
    nextUpdate: '게임 안에서 20이나 1이 나올 때 나타나기'
  },
  {
    id: 'ability-souls',
    category: 'game',
    name: '칠혼기록경 · 이능력과 영혼 구속 엔진',
    version: 'v1.6.0',
    status: 'active',
    tool: 'living-binding',
    files: ['js/core/soulBook.js', 'js/core/soulEngine.js', 'js/core/soulBinding.js', 'js/core/foeSouls.js'],
    summary: '기운, 쓰는 법, 대가, 알맞은 때를 짝지어 이능력을 만든다. 영혼은 크기가 클수록 묶기 어렵고, 묶으면 종이 된다. 종은 모두 일곱까지이고, 쓸 때마다 귀력이 들고, 상처를 나누어 받으며, 해제하면 하늘로 떠나 돌아오지 않는다.',
    nextUpdate: '종의 배신 사건'
  },
  {
    id: 'soul-drink',
    category: 'game',
    name: '영혼 흡수 엔진',
    version: 'v1.0.0',
    status: 'active',
    tool: 'living-souls',
    files: ['js/core/soulDrink.js', 'js/core/soulBinding.js'],
    summary: '주인공의 경험은 혼으로만 오른다. 쓰러뜨린 적의 혼을 들이켜면 흡수한 혼이 쌓여 레벨과 귀력이 오르고, 보내 주면 절반이 남는다. 같은 것만 들이켜면 배가 덜 찬다. 큰 혼과 사람의 혼은 꼭 묻고, 사람의 혼을 들이켜면 잠식이 쌓이고 딸과의 유대가 준다.',
    nextUpdate: '초반 레벨의 빠르기'
  },
  {
    id: 'creature-level',
    category: 'game',
    name: '소환종 레벨 엔진',
    version: 'v1.1.0',
    status: 'active',
    tool: 'living-creatures',
    files: ['js/core/servantBody.js', 'js/core/creatureLook.js'],
    summary: '칠혼기록경의 종과 소환술로 부르는 소환수에게 체력과 레벨을 준다. 주인공처럼 영혼으로만 자란다. 주인공이 들이켜면 불러 둔 종에게 8%, 그 혼을 쓰러뜨린 종에게 16%가 흘러가고, 만난 혼을 통째로 먹이면 40%를 얻되 주인공에게는 남지 않는다. 레벨마다 최대 체력이 10 늘고, 다섯 레벨마다 판정이 1 오른다(최대 5). 큰 혼일수록 느리게 자란다. 체력이 다하면 쓰러져 Lv.1로 돌아가고 게임 24시간 동안 부를 수 없다. 능력과 솜씨, 따르는 마음은 남는다. Lv.5, 10, 20에서 모습이 바뀌고(열여섯 갈래: 사람, 여인, 무사, 술사, 도깨비, 늑대, 범, 곰, 멧돼지, 사슴, 여우, 거미, 거북, 날짐승, 뱀과 용, 불), 그림이 이야기에 나오며 AI도 그 모습대로 쓴다. 접속하지 않은 동안에는 다치지 않는다.',
    nextUpdate: '큰 혼만의 특별한 모습'
  },
  {
    id: 'four-demons',
    category: 'game',
    name: '네 악마 엔진',
    version: 'v3.0.0',
    status: 'active',
    files: ['js/core/demons.js', 'js/core/demonGrowth.js', 'js/core/demonTales.js', 'js/core/demonRivals.js', 'js/core/rivalTales.js', 'js/core/soulBinding.js'],
    summary: '상자 속 네 봉인병 가운데 하나를 골라 고대 악마를 첫 하인으로 묶는다. 바르카둠은 베고, 그라모르는 막고, 네르비아는 꿰매고, 벨카시온은 약점을 읽는다. 누구를 고르는지는 플레이어가, 깨어난 힘의 등급은 주사위가 정한다. 모두 Lv.1의 작은 몸으로 나와 영혼을 먹고 자라며, 제 힘으로 얻은 혼은 25% 더 먹는다. 지하 여덟 방에서 저마다 다른 말과 행동을 한다. Lv.5·10·20·35·60·100에서 권능이 하나씩 열리고, 쓰러지면 한 단계만 돌아간다. 함께 다니면 단점이 사건을 부르고, 거기서 고른 것에 따라 주인을 보는 눈이 바뀐다. 주인보다 세 레벨 이상 강해지면 명령을 제 식대로 풀이한다. 고르지 않은 셋은 다른 주인을 만나 도시를 옮겨 다니며 자란다. 오래 두면 주인을 잃고 홀로 떠돈다. 두 번 이기면 묶을지, 하늘로 보낼지, 놓아둘지 고른다.',
    nextUpdate: '중간 단계 그림'
  },
  {
    id: 'ending-engine',
    category: 'game',
    name: '조합형 결말 엔진',
    version: 'v1.26.0',
    status: 'active',
    files: ['js/core/endingEngine.js', 'js/core/endingTuner.js', 'js/core/storyArc.js'],
    summary: '선택과 유대, 세계 안정으로 결말을 짝지어 낸다. 시나리오를 올리기 전에 어떤 결말이 얼마나 나오는지 계산한다.',
    nextUpdate: '길마다 다른 결말, 결말 뒤 계속하기'
  },
  {
    id: 'world-cast',
    category: 'game',
    name: '도시괴전기 편집 · 사건 보내기 엔진',
    version: 'v1.10.0',
    status: 'active',
    files: ['js/core/worldCast.js', 'js/castEditor.js'],
    summary: '관리자가 보낸 인물, 괴수, 세력, 사건, 문체를 모두의 게임에 넣는다. 보낼 때와 읽을 때 두 번 검사한다.',
    nextUpdate: '앞 결과에 따라 이어지는 사건'
  },
  {
    id: 'persona-vault',
    category: 'studio',
    name: '페르소나 저장 엔진',
    version: 'v1.5.0',
    status: 'active',
    files: ['js/core/workBook.js', 'js/core/personaVault.js', 'js/core/budgetRead.js'],
    summary: '소설에서 인물, 세력, 무공을 정해진 비용 안에서 뽑아 작품별로 쌓아 두고, 내 것으로 바꾼 것만 불러 쓴다.',
    nextUpdate: '읽는 도중 기기 사이 맞추기'
  },
  {
    id: 'style-engine',
    category: 'studio',
    name: '문체 엔진 · 새 문체 조합',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/styleEngine.js', 'js/core/styleBlend.js', 'js/core/styleTrial.js', 'js/core/darkScenes.js'],
    summary: '장면마다 문장 길이와 쓰는 방식을 뽑고, 두세 작품의 강한 점을 골라 새 문체를 만든다. 원문은 넣지 않는다.',
    nextUpdate: '실제 소설 두 편을 섞은 결과 견주기'
  },
  // Game & NPC Brains
  {
    id: 'living-world-10k',
    category: 'game',
    name: 'Living World 10K 지능형 NPC · 다크/코즈믹 호러 엔진',
    version: 'v3.4.0',
    status: 'active',
    files: ['js/core/livingWorld10k.js'],
    summary: '80종 직업·인외·코즈믹 호러 존재(외신·인식재해·마왕·귀신·괴물·사이코패스 포함) + 자유 직업, 28종 성격 × 24종 말투(1,478,400조합), 다크/코즈믹 랜덤 생성기, 10,000명 즉석 대사, GOAP·복수극·입소문 지원.',
    nextUpdate: '세력 간 영토 점령전(전쟁), 지역별 물가 변동 경제 연동, 오프라인 경과 시뮬레이션'
  },
  {
    id: 'world-brain',
    category: 'game',
    name: 'World Brain (세계 · 시간 · 지역 엔진)',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/worldBrain.js'],
    summary: '5개 연결 지역 이동, 시간대(새벽·낮·황혼·심야) 흐름, 안전 휴식 회복, 커스텀 출판 세계관의 동적 지역 생성을 관리.',
    nextUpdate: '날씨·계절 변화, 지역 위험도 및 야간 인카운터 확률 연동'
  },
  {
    id: 'character-brain',
    category: 'game',
    name: 'Character Brain (주연 NPC · 지식 격리)',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/characterBrain.js'],
    summary: '현장 주연 NPC의 신뢰도, 개인 기억(knownFacts) 정보 격리, 사망 NPC 재등장 원천 차단, 자율 이동 틱 처리.',
    nextUpdate: '호감도 단계별 로맨스/배신 이벤트 및 비밀 거래 시스템'
  },
  {
    id: 'omniverse-power-scale',
    category: 'game',
    name: '100단계 경지 피라미드(상한 94) · 5대 정밀 전투력(CP) 공식 · 2,332종 서열/라이벌 매칭 엔진',
    version: 'v7.2.0',
    status: 'active',
    files: ['js/core/powerScale.js', 'js/core/bestiaryCatalog.js', 'js/core/livingWorld10k.js', 'js/ai.js'],
    summary: '전 도감 2,332종 94단계 상한 피라미드(95+ 0종) + 5대 정밀 전투력 공식(양 × 질적 경지 × 체질·혈통 × 무기·보패 × 실전·컨디션) + 실시간 2,332종 서열 상위(%) & 호각 라이벌 3인 자동 매칭 + 유물 공명 + 보스 레이드(3:1) 지원.',
    nextUpdate: '세력 전쟁 결과의 10,000 NPC 세계 영토 점령 및 경제 물가 자동 연동'
  },
  {
    id: 'european-bestiary',
    category: 'game',
    name: '전 세계 옴니버스 신화·괴물·요괴·귀신·악마 백과 (Bestiary 2,332종: 아시아 요괴·귀신 868 + 6대 신화 162 + 솔로몬 1,072 + 세계 230)',
    version: 'v7.0.0',
    status: 'active',
    files: ['js/core/bestiaryCatalog.js', 'js/core/chineseGhostCatalog.js', 'js/core/chineseGhostLower100.js', 'js/core/japaneseGhostCatalog.js', 'js/core/japaneseGhostLower100.js', 'js/core/seaYokaiCatalog.js', 'js/core/seaYokaiLower100.js', 'js/core/koreanGhostCatalog.js', 'js/core/koreanGhostLower100.js', 'js/core/chineseYokaiCatalog.js', 'js/core/chineseYokaiLower100.js', 'js/core/koreanYokaiCatalog.js', 'js/core/koreanYokaiLower100.js', 'js/core/yokaiLower100.js', 'js/core/yokaiHyakkiCatalog.js', 'js/core/seaPantheonCatalog.js', 'js/core/chinesePantheonCatalog.js', 'js/core/koreanPantheonCatalog.js', 'js/core/shintoPantheonCatalog.js', 'js/core/norsePantheonCatalog.js', 'js/core/olympusPantheonCatalog.js', 'js/core/solomon72Catalog.js', 'js/core/demonLegion1000.js'],
    summary: '중국 귀신·명부·중화권 괴담 24종(염라대왕·맹파·최판관·홍의여귀·음병차도·낙두귀·귀타장·홍의소녀·베이징 375번 막차 유령 등) + 중국 하급 원귀 100종 + 한·중·일·동남아 요괴/귀신 744 + 6대 신화(162) + 솔로몬 1,072악마 + 세계 괴물 230종 = 총 2,332종 대통합 완비.',
    nextUpdate: '이집트 신화(라·아누비스·오시리스) & 인도 힌두 신화(시바·비슈누·인드라) 판테온 확장 팩'
  },
  {
    id: 'game-brain',
    category: 'game',
    name: 'Game Brain (통합 6대 능력치 · D20 심판)',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/gameBrain.js'],
    summary: '무림·판타지·로봇·외계인을 아우르는 통합 6대 능력치(PWR/AGI/VIT/ARC/SNS/INF), D20 판정 수학, XP·레벨업, 골드·상점·소비 아이템을 알고리즘으로 공정하게 계산.',
    nextUpdate: '장비 장착 슬롯(무기·방어구·유물) 및 상태이상(출혈·중독·광폭) 규칙'
  },
  {
    id: 'skill-brain',
    category: 'game',
    name: 'Skill & Origin Brain (5대 기원 · 스킬)',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/skillBrain.js'],
    summary: '무림인·판타지·기계/로봇·외계인·현대인 5대 기원과 10종 액티브 스킬 발동, 사용 횟수에 따른 숙련도(Lv.1~5) 자동 성장.',
    nextUpdate: '스킬 조합 연계기(콤보) 및 커스텀 고유 무공/마법 창작'
  },
  {
    id: 'quest-brain',
    category: 'game',
    name: 'Quest & Faction Brain (퀘스트 · 세력 평판)',
    version: 'v1.2.1',
    status: 'active',
    files: ['js/core/questBrain.js'],
    summary: '동적 퀘스트 진행·보상, 전술 전투 처리, 외부 소설에서 추출된 세력까지 자동 연동되는 세력 평판 시스템.',
    nextUpdate: '10,000 NPC 세계 연대기 사건에서 자동 생성되는 돌발 의뢰 퀘스트'
  },
  {
    id: 'destiny-multi-ending',
    category: 'game',
    name: '6축 운명 레이더 · 운명의 기로 · 3시대 연대기 · NG+ 계승 엔진',
    version: 'v3.8.0',
    status: 'active',
    files: ['js/core/destinyEngine.js', 'js/ai.js'],
    summary: '28,800+ 자연 결말 + 실시간 육각형 6축 운명 레이더(SVG) + 변곡점 운명의 기로(수용/역행) 클라이맥스 + 10년·100년·1,000년 뒤 3시대 연대기 에필로그 + 결말 100년 뒤 제2부(NG+) 자동 계승 + 타임리프·히든 5종·포스터 카드 지원.',
    nextUpdate: '클라우드 동기화 기반 전 세계 독자별 엔딩 도달 비율(%) 통계'
  },
  {
    id: 'memory-pipeline',
    category: 'game',
    name: 'Memory Brain & Turn Pipeline (장기 기억 · 멱등성)',
    version: 'v1.1.0',
    status: 'active',
    files: ['js/core/memoryBrain.js', 'js/core/turnPipeline.js'],
    summary: '중요 사건의 인과 기억 저장 및 Top-K 하이브리드 검색, turnId 기반 중복 보상 차단(Idempotency)으로 100턴+ 연속 플레이 보장.',
    nextUpdate: '원작 타임라인 분기점(Fate Divergence) 트리 시각화'
  },

  // 2. Creative Studio & Long-Form Engines (4)
  {
    id: 'story-dna',
    category: 'studio',
    name: 'Story DNA · 비주얼 페르소나 보관함 & 맞춤 비율 조합 믹서',
    version: 'v3.9.0',
    status: 'active',
    files: ['js/core/storyDna.js', 'js/studio.js', 'js/ai.js'],
    summary: '외부 소설(.txt/.zip/.rar/.epub) 문체·인물·세력·Few-shot 정밀 추출, 카드형 비주얼 페르소나 보관함(12권), 책별 역할 지정(문체·대사·세계관·분위기) & 반영 비중(%) 맞춤 조합 믹서, 보관함 .json 백업·복원 지원.',
    nextUpdate: '공개 페르소나 마켓플레이스 공유 및 1클릭 조합 프리셋 템플릿'
  },
  {
    id: 'story-bible-1000',
    category: 'studio',
    name: '1,000화 대장편 기억장부 (Story Bible)',
    version: 'v1.9.0',
    status: 'active',
    files: ['js/core/storyBible.js'],
    summary: '회차별 원고 관리(추가·삭제·넓게 편집·복사), 10화 단위 권별 자동 압축, 과거 회차 키워드 RAG 자동 소환, 영구 고정 설정(Canon Pin), 사망 인물 재등장 차단.',
    nextUpdate: '인물 관계도 그래프 시각화 및 AI 설정 모순 자동 검사기'
  },
  {
    id: 'ai-coauthor-10k',
    category: 'studio',
    name: '1만 자 4막 연쇄 집필 & 프로 문장 연출 AI 공동작가',
    version: 'v2.9.0',
    status: 'active',
    files: ['js/ai.js', 'js/core/storyBible.js'],
    summary: '4막 설계도(Beat Sheet) 편집 후 1만 자 연쇄 집필, 화말 절단신공 5종 + 다음 화 바통 터치, Show-Don\'t-Tell 감각 밀도, 시점 잠금(POV Lock), 캐릭터별 말투·속내, 드래그 부분 수술 5종, 자가 비평 2단 퇴고, 설정 모순 자동 검수·원클릭 수정, 베타 독자 3인 시뮬레이션.',
    nextUpdate: '수정 전/후 나란히 비교(Diff) 뷰 및 회차별 독자 이탈 히트맵'
  },
  {
    id: 'humanizer-imprint',
    category: 'studio',
    name: '휴머나이저(De-AI) & 작가 필체 각인 엔진',
    version: 'v3.0.0',
    status: 'active',
    files: ['js/core/humanizerEngine.js', 'js/ai.js'],
    summary: 'AI 번역투·어미 3연속 반복·문장 리듬(Burstiness)을 실시간 분석해 인간미 지수(0~100점) 표시, 원클릭 De-AI 교정, 대가·실패 & 악역 철학, 서브텍스트 심리전, 내 금지어 사전, 작가 본인 필체 3문단 각인 지원.',
    nextUpdate: '회차별 인간미 점수 추이 그래프 및 수정 전/후 문장별 Diff 하이라이트'
  },
  {
    id: 'npc-faction-codex',
    category: 'studio',
    name: '영구 NPC · 세력 도감 · 관계도 그래프 · 오디션 · AI 초상화',
    version: 'v4.4.0',
    status: 'active',
    files: ['js/core/npcCodex.js', 'functions/api/image.js'],
    summary: '9항목 초정밀 인물·5항목 세력 자동 수집, 시각적 인물 관계도 SVG 그래프, 원클릭 AI 설정 심화, 실시간 말투 오디션, 4종 화풍 AI 초상화, 공식 캐릭터 프로필 카드(.svg), 다중 일괄 캐스팅 & 역방향 수집 지원.',
    nextUpdate: '도감 캐릭터 전용 음성(TTS) 톤 프리셋 및 클라우드 팀 공유 도감'
  },
  {
    id: 'serial-storage',
    category: 'studio',
    name: 'Serial IndexedDB 대용량 저장소',
    version: 'v1.9.0',
    status: 'active',
    files: ['js/core/serialStorage.js'],
    summary: '5MB localStorage 한계를 넘어 수백 MB(1,000화+) 원고와 기억장부를 브라우저 IndexedDB에 자동 저장하고, 원클릭 .json 전체 백업·복원 지원.',
    nextUpdate: 'Google 로그인 연동 Firestore 클라우드 장편 자동 동기화'
  },
  {
    id: 'cloud-sync',
    category: 'platform',
    name: '클라우드 저장 · 이어하기 엔진',
    version: 'v1.0.0',
    status: 'active',
    files: ['js/core/cloudSync.js', 'js/core/librarySync.js'],
    summary: '같은 구글 계정이면 휴대폰에서 하던 게임을 PC에서 잇는다. 저장이 실패하면 간격을 늘려 다시 올리고, 두 기기의 기록이 갈라지면 어느 쪽을 쓸지 묻는다. 페르소나와 작품 도감도 기기마다 같게 맞춘다.',
    nextUpdate: '두 기기에서 실제로 이어 보기'
  },

  // 3. Reader, AI Gateway & Platform Engines (4)
  {
    id: 'fullscreen-reader',
    category: 'platform',
    name: '풀스크린 뷰어 & 압축 해제 엔진',
    version: 'v2.0.0',
    status: 'active',
    files: ['js/core/novelImporter.js', 'js/core/readerStorage.js'],
    summary: '.zip/.rar(WASM)/.epub/.txt 즉시 해제 및 EUC-KR 자동 복구, 100dvh 풀스크린 3분할 탭·PC 휠 넘김, 화면 맞춤 페이지네이션, IndexedDB 최근 책장(8권), TTS·자동스크롤·이 장면 난입.',
    nextUpdate: 'TTS 문장 싱크 하이라이트·자동 페이지 넘김·취침 타이머 및 책 속 키워드 검색'
  },
  {
    id: 'multi-ai-gateway',
    category: 'platform',
    name: '3대 Multi-AI Gateway & 자동 페일오버',
    version: 'v2.1.2',
    status: 'active',
    files: ['functions/api/turn.js', 'js/ai.js'],
    summary: 'Google Gemini · OpenAI ChatGPT · Anthropic Claude 3대 AI 통합 서버 중계(CORS 해결), 창작 소설용 안전 필터 최적화, 홍콩 엣지 502 시 서울(ICN) pages.dev 자동 우회.',
    nextUpdate: '사용자별 일일 AI 토큰·비용 실시간 계량 및 스트리밍 타이핑 출력'
  },
  {
    id: 'dice-fx-sfx',
    category: 'platform',
    name: 'D20 주사위 FX & Web Audio 효과음',
    version: 'v1.1.2',
    status: 'active',
    files: ['js/diceFx.js'],
    summary: '20면체 주사위 회전·결과 연출 오버레이와 외부 음원 없는 Web Audio 합성 효과음(ON/OFF 지원).',
    nextUpdate: '치명타·레벨업·전투 승리 전용 사운드 이펙트 및 독서 ASMR 배경음'
  },
  {
    id: 'ai-spending',
    category: 'platform',
    name: 'AI 비용 지킴이',
    version: 'v1.0.0',
    status: 'active',
    files: ['functions/_lib/spending.mjs', 'functions/_lib/adminToken.mjs', 'functions/api/turn.js', 'functions/api/image.js'],
    summary: '한 사람이 하루 100번, 사이트 전체가 하루 3,000원까지만 AI를 쓰게 한다. 그림과 소설 추출은 관리자만. 넘으면 게임이 써 둔 글로 이어진다. 접속 주소는 매일 바뀌는 이름으로 가려서 센다.',
    nextUpdate: '저장소(D1) 연결로 정확히 세기, 로그인한 사람마다 세기'
  },
  {
    id: 'clairvoyance-admin',
    category: 'platform',
    name: '천리안(Clairvoyance) 통계 & 관리자 센터',
    version: 'v2.4.0',
    status: 'active',
    files: ['js/clairvoyance.js', 'functions/api/admin.js', 'js/core/engineRegistry.js'],
    summary: 'UV/PV 트렌드(날짜 클릭 드릴다운), 24시간 히트맵, 기기·유입경로, 기능별 활동, 실시간 펄스, UTF-8 CSV 내보내기, 코어 엔진 현황판 통합 관리.',
    nextUpdate: 'Firestore 기반 전 세계 사용자 합산 실시간 통계 대시보드'
  }
];

const count = id => NANIP_ENGINES.filter(e => id === 'all' || e.category === id).length;
export const ENGINE_CATEGORIES = [['all', '전체'], ['game', '🎮 게임 · NPC'], ['studio', '✍️ 집필 · 스튜디오'], ['platform', '📖 뷰어 · AI · 인프라']]
  .map(([id, label]) => ({ id, label: `${label} (${count(id)})` }));

export function formatEngineRegistryMarkdown() {
  const lines = [
    `# ⚙️ NANIP 코어 엔진 현황 (Platform v${NANIP_PLATFORM_VERSION} · 총 ${NANIP_ENGINES.length}개 엔진)`,
    ''
  ];
  for (const eng of NANIP_ENGINES) {
    lines.push(`- **${eng.name}** (${eng.version}) — \`${eng.files.join(', ')}\``);
    lines.push(`  - 기능: ${eng.summary}`);
    lines.push(`  - 다음 업데이트 추천: ${eng.nextUpdate}`);
  }
  return lines.join('\n');
}
