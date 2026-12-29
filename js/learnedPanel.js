// 익힌 것: heart arts, martial arts, magic and summoning at a glance, under the bars of the hero. Each line opens for more.
// The servants of the scripture are no skill of the hero: they stand in a box of their own (soulPanel.js), and here only while they are out.
import { CRESTS, schoolStatus } from './core/nineSchools.js?v=1.11.0';
import { learnedStatus, starWord } from './core/learned.js?v=1.5.0';
import { creatureOf, creatureStatus, isBeast } from './core/servantBody.js?v=1.9.0';
import { GHOST, staysFor } from './core/ghostPower.js?v=1.0.0';
import { awakeServants, callingOf, drainOf } from './core/soulBinding.js?v=1.49.0';
import { payOf } from './core/forms.js?v=1.39.0';
import { creatureBars, creaturePicture, creatureWords } from './creatureCard.js?v=1.8.0';

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const line = (key, name, value, more) => `<details data-key="${esc(key)}"><summary><span>${esc(name)}</span><b>${esc(value)}</b></summary><p>${more.filter(Boolean).map(esc).join('<br>')}</p></details>`;
const group = (title, note, lines, empty) => `<section><h4>${title}${note ? `<span>${esc(note)}</span>` : ''}</h4>${lines.length ? lines.join('') : `<p class="learned-none">${empty}</p>`}</section>`;
const onward = (star, word) => (star.more ? `${star.more}번 더 쓰면 ${star.n + 1}${word}` : '끝까지 익혔습니다');

/** Somebody who can be called or is out now, with bars that are always seen. */
function card(state, skill, who, about, ghost, more) {
  const c = creatureStatus(state, skill, who);
  return `<details class="creature${c.isLow ? ' is-low' : ''}" data-key="c-${esc(skill.id)}"><summary>${creaturePicture(state, skill, who)}<span>${esc(c.name)} <small>${esc(about)}</small></span><b>Lv.${c.level}</b>${creatureBars(state, skill, who, ghost)}</summary><p>${[...more, creatureWords(state, skill, who)].filter(Boolean).map(esc).join('<br>')}</p></details>`;
}
/** Beasts first, then the servants who are out. The other abilities of this kind have no body. */
function summoned(state, list) {
  const { ghost } = state.powers || {};
  const calling = callingOf(state);
  const cards = list.map(({ skill, star }) => {
    const who = creatureOf(state, skill);
    if (!who || !isBeast(skill)) return line(`k-${skill.id}`, skill.name, `${star.n}단계 / ${star.most}단계`, [skill.kindName, skill.desc, onward(star, '단계')]);
    const { cost } = payOf(state, skill, null, 'once');
    const { wait } = creatureStatus(state, skill);
    const near = staysFor(state, skill);
    return card(state, skill, who, wait ? `쓰러짐 · 게임 ${Math.ceil(wait)}시간 뒤` : near ? '곁에 남아 있음' : '소환수', { ...ghost, words: `귀력 앞으로 ${Math.floor(ghost.now / cost)}번 (한 번에 ${cost})` }, [skill.desc, `한 번 부르면 게임 ${GHOST.stay}시간 동안 곁에 남고, 그동안은 귀력이 ${Math.round((1 - GHOST.again) * 100)}% 덜 듭니다${near ? '. 지금 곁에 있습니다' : ''}`, `솜씨 ${star.n}단계 / ${star.most}단계. ${onward(star, '단계')}`]);
  });
  return cards.concat(calling ? awakeServants(state).map(s => {
    const skill = state.skills.find(k => k.servant === s.id);
    return card(state, skill, s, '불러 둔 종', { ...ghost, words: `귀력 앞으로 ${calling.hours}시간 (시간당 ${drainOf(s)})` }, [`${skill.name}. ${skill.desc}`, '재우기와 해제는 칠혼기록경 칸에서 합니다']);
  }) : []);
}

export function renderLearned(panel, state) {
  const l = learnedStatus(state);
  panel.classList.toggle('hidden', !l);
  if (!l) return;
  const open = new Set([...panel.querySelectorAll('details[open]')].map(d => d.dataset.key));
  const { circle } = l;
  const school = state.story?.open && schoolStatus(state);
  const { mine = null, stolen = null } = school || {};
  panel.innerHTML = [
    mine ? group('문파', '', [...(CRESTS[mine.id] ? [`<img class="school-crest" src="/assets/map/${mine.id}.webp?v=2" alt="${esc(CRESTS[mine.id].name)}의 문장" width="160" height="160">`] : []), line('school', mine.name, mine.rank, [`${mine.art} ${mine.level}단계 · ${mine.how}`, mine.next ? `다음 계급까지 공 ${mine.next - mine.merit}` : '더 오를 계급이 없습니다'])], '') : stolen ? group('훔친 비전', '', [line('school', stolen.art, stolen.name, [stolen.how, '그 문파에 들키면 쫓깁니다'])], '') : '',
    group('심법', '', l.hearts.map(h => line(`h-${h.id}`, h.name, `${h.at.n}성 / ${h.at.most}성`,
      [`${h.grade}${h.isMain ? ' · 지금 쓰는 심법' : ''}`, h.at.isDone ? '끝까지 익혔습니다' : h.at.atWall ? '벽에 닿았습니다. 넘어야 다음 성으로 갑니다' : `다음 성까지 수련 ${h.at.need - h.at.points}`])), '심법을 배우지 않았습니다.'),
    group('무공', '', l.martial.map(({ skill, star }) => line(`k-${skill.id}`, skill.name, `${star.n}성 / ${star.most}성`,
      [skill.desc, onward(star, '성'), l.hasHeart ? '' : '받쳐 줄 심법이 없어 제 힘이 다 실리지 않습니다'])), '무공을 배우지 않았습니다.'),
    group('마법', circle.n ? `${circle.n}서클` : '', l.magic.map(m => line(`k-${m.skill.id}`, m.skill.name, `${m.circle}서클 마법`, [m.skill.desc, `마력 ${m.skill.mpCost}`]))
      .concat(circle.n ? [`<p class="learned-none">${circle.next ? `최대 마력 ${circle.mana} · ${circle.n + 1}서클까지 ${circle.next - circle.mana}` : '더 오를 서클이 없습니다.'}</p>`] : []), '마법을 배우지 않았습니다.'),
    group('소환술', '', summoned(state, l.summon), '부를 수 있는 소환수도, 지금 불러 둔 종도 없습니다.'),
    l.other.length ? group('이능력', '', l.other.map(({ skill, star }) => line(`k-${skill.id}`, skill.name, `${star.n}${starWord(skill)} / ${star.most}${starWord(skill)}`, [skill.kindName, skill.desc, onward(star, '단계')])), '') : ''
  ].join('');
  for (const d of panel.querySelectorAll('details')) d.open = open.has(d.dataset.key);
}
