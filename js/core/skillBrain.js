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

export function createInitialSkills(originName) {
  const list = ORIGIN_SKILLS[originName] || ORIGIN_SKILLS['현대인'];
  return list.map(s => ({ ...s, level: 1, uses: 0 }));
}

export function getSkillBonus(skill) {
  return (skill.bonus || 3) + Math.min(3, (skill.level || 1) - 1);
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
