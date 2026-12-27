// 익힌 것: heart arts, martial arts, magic and summoning at a glance, under the bars of the hero. Each line opens for more.
import { learnedStatus, starWord } from './core/learned.js?v=1.1.0';

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const line = (key, name, value, more) => `<details data-key="${esc(key)}"><summary><span>${esc(name)}</span><b>${esc(value)}</b></summary><p>${more.filter(Boolean).map(esc).join('<br>')}</p></details>`;
const group = (title, note, lines, empty) => `<section><h4>${title}${note ? `<span>${esc(note)}</span>` : ''}</h4>${lines.length ? lines.join('') : `<p class="learned-none">${empty}</p>`}</section>`;
const onward = (star, word) => (star.more ? `${star.more}번 더 쓰면 ${star.n + 1}${word}` : '끝까지 익혔습니다');

export function renderLearned(panel, state) {
  const l = learnedStatus(state);
  panel.classList.toggle('hidden', !l);
  if (!l) return;
  const open = new Set([...panel.querySelectorAll('details[open]')].map(d => d.dataset.key));
  const { circle, soul } = l;
  const servants = l.servants.map(s => line(`s-${s.id}`, s.name, s.awake ? '깨어 있음' : '잠듦',
    [[s.size, s.skill?.name].filter(Boolean).join(' · '), s.skill?.desc, s.drain ? `불러 두면 한 시간에 귀력 ${s.drain}` : '']));
  panel.innerHTML = [
    group('심법', '', l.hearts.map(h => line(`h-${h.id}`, h.name, `${h.at.n}성 / ${h.at.most}성`,
      [`${h.grade}${h.isMain ? ' · 지금 쓰는 심법' : ''}`, h.at.isDone ? '끝까지 익혔습니다' : h.at.atWall ? '벽에 닿았습니다. 넘어야 다음 성으로 갑니다' : `다음 성까지 수련 ${h.at.need - h.at.points}`])), '심법을 배우지 않았습니다.'),
    group('무공', '', l.martial.map(({ skill, star }) => line(`k-${skill.id}`, skill.name, `${star.n}성 / ${star.most}성`,
      [skill.desc, onward(star, '성'), l.hasHeart ? '' : '받쳐 줄 심법이 없어 제 힘이 다 실리지 않습니다'])), '무공을 배우지 않았습니다.'),
    group('마법', circle.n ? `${circle.n}서클` : '', l.magic.map(m => line(`k-${m.skill.id}`, m.skill.name, `${m.circle}서클 마법`, [m.skill.desc, `마력 ${m.skill.mpCost}`]))
      .concat(circle.n ? [`<p class="learned-none">${circle.next ? `최대 마력 ${circle.mana} · ${circle.n + 1}서클까지 ${circle.next - circle.mana}` : '더 오를 서클이 없습니다.'}</p>`] : []), '마법을 배우지 않았습니다.'),
    group('소환술', soul.n ? `${soul.n}혼` : '', [
      ...l.summon.map(({ skill, star }) => line(`k-${skill.id}`, skill.name, `${star.n}단계 / ${star.most}단계`, [skill.kindName, skill.desc, onward(star, '단계')])),
      `<p class="learned-sub">칠혼기록경의 종 <b>${l.awake} / ${l.places}</b></p>`, ...(servants.length ? servants : ['<p class="learned-none">묶어 둔 종이 없습니다.</p>']),
      `<p class="learned-none">최대 귀력 ${soul.ghost}${soul.next ? ` · ${soul.n + 1}혼까지 ${soul.next - soul.ghost}` : ' · 더 오를 혼이 없습니다'}</p>`
    ], ''),
    l.other.length ? group('이능력', '', l.other.map(({ skill, star }) => line(`k-${skill.id}`, skill.name, `${star.n}${starWord(skill)} / ${star.most}${starWord(skill)}`, [skill.kindName, skill.desc, onward(star, '단계')])), '') : ''
  ].join('');
  for (const d of panel.querySelectorAll('details')) d.open = open.has(d.dataset.key);
}
