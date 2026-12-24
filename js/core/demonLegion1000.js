// NANIP Solomon 72 Subordinate Demon Legion — 1,000 Procedural Unique Demons (v5.6.0)
// Deterministic, zero-collision 1,000 lower-tier demons assigned directly under the 72 Demons of Solomon.
import { SOLOMON_72_BESTIARY } from './solomon72Catalog.js?v=5.5.0';

// 25 x 10 x 4 = 1,000 mathematically guaranteed unique demon names (Korean + Latin)
const NAME_PREFIXES = [
  ['발', 'Val'], ['모르', 'Mor'], ['아즈', 'Az'], ['벨', 'Bel'], ['카르', 'Kar'],
  ['말', 'Mal'], ['드라', 'Dra'], ['자르', 'Zar'], ['네르', 'Ner'], ['골', 'Gol'],
  ['바르', 'Bar'], ['시르', 'Sir'], ['오르', 'Or'], ['베르', 'Ver'], ['칼', 'Kal'],
  ['노르', 'Nor'], ['탈', 'Tal'], ['크라', 'Kra'], ['제르', 'Zer'], ['울', 'Ul'],
  ['아브', 'Ab'], ['사르', 'Sar'], ['라즈', 'Raz'], ['페르', 'Fer'], ['하르', 'Har']
];
const NAME_MIDDLES = [
  ['카', 'ka'], ['고', 'go'], ['라', 'ra'], ['메', 'me'], ['투', 'tu'],
  ['비', 'vi'], ['소', 'so'], ['나', 'na'], ['제', 'ze'], ['리', 'ri']
];
const NAME_SUFFIXES = [
  ['스', 's'], ['온', 'on'], ['엘', 'el'], ['아스', 'as']
];

const LOWER_TIERS = [
  { id: 'demon_viscount', label: '지옥 자작', en: 'Viscount', count: 100, minStage: 51, maxStage: 62, roleDesc: '72악마 최측근 부관' },
  { id: 'demon_baron', label: '지옥 남작', en: 'Baron', count: 150, minStage: 41, maxStage: 50, roleDesc: '군단 선봉 지휘관' },
  { id: 'demon_knight', label: '지옥 기사단장', en: 'Hell Knight', count: 200, minStage: 31, maxStage: 40, roleDesc: '정예 전투 장교' },
  { id: 'demon_fiend', label: '하급 마족·악귀', en: 'Lesser Fiend', count: 250, minStage: 21, maxStage: 30, roleDesc: '전위 돌격·암살 마졸' },
  { id: 'demon_imp', label: '임프·사역마', en: 'Imp & Familiar', count: 300, minStage: 8, maxStage: 20, roleDesc: '정찰·계약·잡역 악마' }
];

const DOMAINS = [
  { name: '혈염', skill: '지옥 혈염 참격', look: '붉게 갈라진 흑요석 피부에서 유황 불꽃이 피어오르는', weak: '성수와 빙결 결계에 혈염이 급속히 꺼짐' },
  { name: '역병', skill: '부패 포자 분출', look: '녹색 독안개가 스며 나오는 해골 가면과 찢어진 망토를 두른', weak: '정화 화염과 은제 부적으로 독기를 중화 가능' },
  { name: '공허', skill: '심연 그림자 절단', look: '별빛 없는 어둠이 몸체 대신 소용돌이치는 텅 빈 갑주의', weak: '강렬한 태양광과 성광 진언에 실체가 드러남' },
  { name: '빙결', skill: '코키토스 동결 창', look: '서리가 낀 창백한 피부와 얼음 뿔이 솟은 냉혹한', weak: '고열 화염 마법과 태양 금속 무기에 취약' },
  { name: '탐욕', skill: '황금 사슬 속박', look: '녹슨 황금 장신구와 저주받은 동전으로 갑옷을 엮은', weak: '욕심 없는 순수한 의지 앞에서는 사슬이 끊어짐' },
  { name: '환각', skill: '광기 거울 미궁', look: '수많은 눈동자가 박힌 보랏빛 날개와 기괴한 가면을 쓴', weak: '종소리와 정신 방어 인장으로 환각을 파쇄 가능' },
  { name: '뇌전', skill: '검은 낙뢰 연쇄', look: '보랏빛 전기가 튀는 청동 뿔과 번개 문양이 새겨진', weak: '대지 절연 결계나 흑요석 봉인에 전력이 흡수됨' },
  { name: '부패', skill: '녹슨 강철 침식', look: '녹슨 사슬과 뼈조각을 몸에 박아 넣은 흉측한 거구의', weak: '성유를 바른 둔기와 정화 화염에 뼈가 부서짐' },
  { name: '강철', skill: '지옥 철갑 돌격', look: '지옥 대장간에서 벼린 검은 강철 외골격으로 무장한', weak: '관절 틈새의 마력핵을 번개나 관통기로 노리면 붕괴' },
  { name: '그림자', skill: '무음 배후 암습', look: '바닥의 그림자와 하나가 되어 낫 같은 손톱을 감춘', weak: '사방에서 빛을 비춰 그림자를 지우면 강제 실체화' }
];

const PERSONALITIES = [
  '군주에게 광신적으로 충성하며 명령을 잔혹하게 집행하는 성격',
  '상관의 자리를 노리며 공적을 탐내는 교활한 야심가 기질',
  '계약자의 작은 말실수를 파고들어 영혼을 낚아채려는 궤변가',
  '피비린내 나는 정면 격돌과 공포의 비명을 즐기는 호전적 전투광',
  '냉정하고 사무적으로 영혼의 대가를 계산하는 지옥 관료 성향',
  '장난기 어린 잔인함으로 약자를 천천히 몰아넣는 비열한 사냥꾼',
  '고대 전장의 명예를 흉내 내며 강자와의 승부를 갈망하는 타락 기사',
  '인간의 욕망과 비밀을 수집해 거래하는 음습한 정보 브로커'
];

const SPEECH_STYLES = [
  '“군주님의 명이다. 네 영혼을 바쳐라.” 묵직하고 위압적인 명령체',
  '“크크, 계약서 작은 글씨를 안 읽었군?” 비열하게 낄낄거리는 반말',
  '“귀하의 욕망, 아주 훌륭한 대가로 매입하겠습니다.” 차가운 존댓말',
  '“피와 유황의 냄새가 좋군!” 거칠고 호전적인 전사 어조',
  '“도망쳐 봤자 그림자는 늘 발밑에 있지.” 나직하고 섬뜩한 속삭임',
  '“크하하! 고작 이 정도로 지옥 군단에 맞서겠다고?” 오만한 조롱체'
];

let _cachedLegion1000 = null;

export function getDemonLegion1000() {
  if (_cachedLegion1000) return _cachedLegion1000;
  const list = [];
  let cursor = 0;

  for (const tier of LOWER_TIERS) {
    for (let k = 0; k < tier.count; k++) {
      const i = cursor++;
      const p = NAME_PREFIXES[i % 25];
      const m = NAME_MIDDLES[Math.floor(i / 25) % 10];
      const s = NAME_SUFFIXES[Math.floor(i / 250) % 4];
      const koName = `${p[0]}${m[0]}${s[0]}`;
      const enName = `${p[1]}${m[1]}${s[1]}`;

      const h = (Math.imul(i + 1, 2654435761) >>> 0);
      const master = SOLOMON_72_BESTIARY[(i * 7 + (h % 5)) % SOLOMON_72_BESTIARY.length];
      const dom = DOMAINS[(h >>> 4) % DOMAINS.length];
      const pers = PERSONALITIES[(h >>> 9) % PERSONALITIES.length];
      const speech = SPEECH_STYLES[(h >>> 14) % SPEECH_STYLES.length];
      const stageSpan = tier.maxStage - tier.minStage + 1;
      const powerStage = tier.minStage + ((h >>> 19) % stageSpan);
      const code = `DL${String(i + 1).padStart(4, '0')}`;
      const skill = `${dom.name}·${dom.skill}`;

      list.push({
        id: `demon_legion_${i + 1}`,
        region: 'demon_legion',
        code,
        name: koName,
        enName,
        masterName: master.name,
        masterRankNo: master.rankNo,
        origin: `${master.name}(제${master.rankNo}위) 직속 군단`,
        category: tier.id,
        role: `${tier.label} · ${dom.name} ${tier.roleDesc}`,
        powerStage,
        signatureSkill: skill,
        appearance: `${dom.look} ${tier.label} 악마. 가슴에 ${master.name} 군단의 검은 낙인이 새겨져 있다.`,
        personality: pers,
        speechStyle: speech,
        tabooRule: `소속·약점: ${master.name} 제${master.rankNo}군단 소속(${tier.en}). ${dom.weak}.`,
        ability: `${skill} · ${master.name} 군단 지휘 체계`
      });
    }
  }

  _cachedLegion1000 = list;
  return _cachedLegion1000;
}

export const DEMON_LEGION_TIERS = LOWER_TIERS;
