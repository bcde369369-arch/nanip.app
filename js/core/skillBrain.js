// Skill Brain: Origin-Specific Active Skills & Proficiency Progression

export const ORIGIN_SKILLS = {
  '무림인': [
    { id: 'plum-sword-qi', name: '매화검기', stat: 'PWR', mpCost: 16, bonus: 4, dc: 14, desc: '검기를 실어 정면의 적과 장애물을 일도양단한다.' },
    { id: 'air-step', name: '허공답보', stat: 'AGI', mpCost: 14, bonus: 4, dc: 13, desc: '허공을 디디며 적의 공격을 회피하고 사각으로 파고든다.' }
  ],
  '판타지': [
    { id: 'holy-judgment', name: '성광의 심판', stat: 'ARC', mpCost: 18, bonus: 4, dc: 14, desc: '고대 룬과 성광을 엮어 적의 마법과 결계를 붕괴시킨다.' },
    { id: 'aegis-vow', name: '수호의 서약', stat: 'VIT', mpCost: 14, bonus: 4, dc: 13, desc: '강철 같은 의지로 아군을 보호하고 역풍을 버텨낸다.' }
  ],
  '기계·로봇': [
    { id: 'plasma-overdrive', name: '플라즈마 오버드라이브', stat: 'PWR', mpCost: 18, bonus: 4, dc: 14, desc: '출력을 임계치까지 끌어올려 고열 플라즈마 일격을 가한다.' },
    { id: 'quantum-breach', name: '양자 프로토콜 해킹', stat: 'ARC', mpCost: 15, bonus: 4, dc: 13, desc: '적의 무기 체계와 보안망을 원격으로 마비시킨다.' }
  ],
  '외계인': [
    { id: 'psionic-nova', name: '사이오닉 충격파', stat: 'ARC', mpCost: 18, bonus: 4, dc: 14, desc: '염동력 파동으로 전장의 적과 투사체를 한 번에 밀어낸다.' },
    { id: 'mind-resonance', name: '정신 감응 동조', stat: 'INF', mpCost: 14, bonus: 4, dc: 13, desc: '상대의 심층 의식과 공명해 진심을 끌어내고 설득한다.' }
  ],
  '현대인': [
    { id: 'tactical-weakpoint', name: '전술 약점 간파', stat: 'SNS', mpCost: 15, bonus: 4, dc: 13, desc: '전장의 구조와 적의 약점을 초단위로 분석해 무력화한다.' },
    { id: 'crisis-negotiation', name: '위기 협상술', stat: 'INF', mpCost: 13, bonus: 4, dc: 13, desc: '이해관계를 정확히 찔러 적대 세력의 균열을 만든다.' }
  ]
};

/** Skills learned inside an authored story. `path` is the road a use of the skill counts for. */
export const STORY_SKILLS = [
  { id: 'breath', name: '숨 고르기', path: 'human', stat: 'ARC', mpCost: 13, bonus: 4, dc: 13, tag: 'story', desc: '아이를 재우던 호흡으로 몸속의 기운을 다스린다.',
    win: '들숨 넷, 날숨 여섯. 날뛰던 기운이 가라앉고 눈앞이 또렷해진다. 지금 해야 할 일이 보인다.', lose: '숨이 자꾸 끊긴다. 기운은 손목에서 맴돌다 흩어진다.' },
  { id: 'forbidden-art', name: '금지된 심법', path: 'demon', stat: 'PWR', mpCost: 16, bonus: 4, dc: 13, tag: 'fight', desc: '검은 기운을 끌어올려 앞을 막는 것을 부순다.',
    win: '검은 기운이 손끝까지 차오른다. 앞을 막던 것이 종잇장처럼 찢긴다. 가까운 불빛 하나가 꺼진다.', lose: '기운이 거꾸로 솟는다. 입안에 쇠 맛이 번지고 무릎이 꺾인다.' },
  { id: 'guarding-fist', name: '지키는 주먹', path: 'angel', stat: 'VIT', mpCost: 14, bonus: 4, dc: 13, tag: 'fight', desc: '등 뒤의 사람을 지키려고 물러서지 않고 버틴다.',
    win: '발이 땅에 뿌리를 내린 듯 움직이지 않는다. 등 뒤에 선 사람들은 아무도 다치지 않았다.', lose: '버티던 팔이 밀려난다. 등 뒤에서 누군가 넘어지는 소리가 들린다.' },
  { id: 'closing-light', name: '문을 닫는 빛', path: 'angel', stat: 'ARC', mpCost: 16, bonus: 4, dc: 13, tag: 'story', desc: '손에 받아 든 빛으로 벌어진 틈을 닫는다.',
    win: '손안의 빛이 실처럼 풀려 틈을 꿰맨다. 바람이 멎는다. 무언가 하나를 또 잊은 것 같은데, 무엇인지 모르겠다.', lose: '빛이 손가락 사이로 새어 나간다. 틈은 비웃듯 조금 더 벌어진다.' },
  { id: 'asking-back', name: '되묻는 말', path: 'human', stat: 'INF', mpCost: 12, bonus: 4, dc: 13, tag: 'story', desc: '상대가 숨긴 마음을 되물어 대답을 끌어낸다.',
    win: '짧은 물음 하나에 상대의 말이 멈춘다. 침묵 끝에 나온 대답은 처음과 다르다.', lose: '물음은 허공에 흩어진다. 상대는 듣지 못한 척 고개를 돌린다.' },
  { id: 'price-reading', name: '값을 헤아리는 눈', path: 'watcher', stat: 'SNS', mpCost: 12, bonus: 4, dc: 13, tag: 'story', desc: '나서지 않고 지켜보며 누가 무엇을 치르는지 읽어 낸다.',
    win: '한 걸음 물러서자 모두가 감춘 것이 보인다. 누가 무엇을 치를지 알지만, 당신은 말하지 않는다.', lose: '너무 오래 지켜보았다. 알아챘을 때는 이미 누군가 값을 치른 뒤다.' },
  { id: 'shadow-step', name: '어둠 걸음', path: 'demon', stat: 'AGI', mpCost: 16, bonus: 4, dc: 13, tag: 'story', desc: '계약으로 얻은 어둠을 길로 삼아 단숨에 건너간다.',
    win: '그림자 하나를 밟자 다음 그림자가 발밑에 와 있다. 지나온 자리의 불이 모두 꺼져 있다.', lose: '어둠이 발목을 놓아주지 않는다. 빠져나왔을 때는 제자리다.' }
];

/**
 * Learns a story skill. A failed attempt still teaches it, one point weaker; learning it again raises its level.
 * Returns the skill and whether it is new, or null for an unknown id.
 */
export function learnStorySkill(skills, skillId, success = true) {
  const known = skills.find(s => s.id === skillId);
  if (known) {
    known.level = Math.min(5, known.level + 1);
    return { skill: known, isNew: false };
  }
  const found = STORY_SKILLS.find(s => s.id === skillId);
  if (!found) return null;
  const { win, lose, ...kept } = found;
  const skill = { ...kept, bonus: success ? found.bonus : found.bonus - 1, level: 1, uses: 0 };
  skills.push(skill);
  return { skill, isNew: true };
}

export function createInitialSkills(originName) {
  const list = ORIGIN_SKILLS[originName] || ORIGIN_SKILLS['현대인'];
  return list.map(s => ({ ...s, level: 1, uses: 0 }));
}

export function getSkillBonus(skill) {
  return (skill.bonus || 3) + Math.min(3, (skill.level || 1) - 1) + (skill.growth || 0); // `growth`: the level of a servant or beast, see servantBody.js
}

export function advanceSkillProficiency(skills, skillId) {
  const skill = (skills || []).find(s => s.id === skillId);
  if (!skill) return null;
  skill.uses = (skill.uses || 0) + 1;
  const threshold = skill.level * 3;
  if (skill.uses >= threshold && skill.level < 5) {
    skill.level += 1;
    return `${skill.name} 숙련도 상승! Lv.${skill.level} (보정 +${getSkillBonus(skill)})`;
  }
  return null;
}
