// The magic panel under the heart art: 마력, the spells known, the books in the bag, and where the next one may come from.
import { SPELL_GRADES, magicStatus } from './core/magic.js?v=1.0.0';
import { getSkillBonus } from './core/skillBrain.js';
import { STAT_DEFS } from './worlds.js';

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const statName = key => STAT_DEFS.find(d => d.key === key)?.name || key;

export function renderMagicPanel(panel, state, spot, { busy, odds, onAct }) {
  const m = magicStatus(state, spot);
  panel.classList.toggle('hidden', !m);
  if (!m) return;
  const acts = [];
  const button = (choice, label) => `<button type="button" class="pill-btn" data-act="${acts.push(choice) - 1}" ${busy || choice.blocked ? 'disabled' : ''}>${label}</button>`;
  const row = (spell, note, choice, label) => `<li><div><b>${esc(spell.name)}</b> <small>${SPELL_GRADES[spell.grade].name} · ${esc(spell.element)}${note}</small><br><span>${esc(spell.does)}. ${choice.blocked ? esc(choice.blocked) : choice.roll ? esc(odds(choice)) : ''}</span></div>${button(choice, label)}</li>`;
  const isOpened = m.mana.max > 0;
  panel.innerHTML = `<summary><strong>마법</strong> ${m.spells.length ? `배운 마법 ${m.spells.length}` : '아직 없음'}${m.books.length ? ` · 읽을 마법서 ${m.books.length}` : ''}${m.sale.length ? ' · 마법서를 파는 곳' : ''}</summary>
    ${isOpened ? `<div class="ha-train"><div>최대 마력 <b>${m.mana.max}</b> / ${m.mana.most}</div>
      ${button(m.gather, '마력 모으기')}<p>${m.gather.blocked ? esc(m.gather.blocked) : `${esc(odds(m.gather))} · ${esc(m.gather.note)}`}</p></div>` : ''}
    ${m.books.length ? `<p><b>가진 마법서</b></p><ul>${m.books.map(b => row(b.spell, b.noted ? ' · 풀이가 적힘' : '', b.choice, '읽기')).join('')}</ul>` : ''}
    ${m.sale.length ? `<p><b>붉은 시장의 마법서</b> 가진 돈 ${state.gold}만 원</p><ul>${m.sale.map(b => row(b.spell, ` · ${b.price}만 원`, b.choice, '사기')).join('')}</ul>` : ''}
    ${m.spells.length ? `<p><b>배운 마법</b></p><ul>${m.spells.map(s => `<li><div><b>${esc(s.name)}</b> <small>Lv.${s.level} · ${statName(s.stat)} +${getSkillBonus(s)} · 마력 ${s.mpCost}</small><br><span>${esc(s.desc)}</span></div></li>`).join('')}</ul>` : ''}
    <p>마법은 마법서를 읽어 배웁니다. 붉은 시장에서 사거나, 게이트가 있는 곳을 살피거나, 괴수를 물리치면 나옵니다. 이능이 높고 당신을 깊이 믿는 사람이 풀이가 적힌 책을 주기도 합니다.</p>
    <p>${isOpened ? '마법을 자주 쓰고 게이트 앞에서 마력을 모으면 최대 마력이 커집니다.' : '첫 마법을 배우면 마력이 열립니다.'} 높은 등급의 책은 최대 마력이 커야 읽힙니다(${SPELL_GRADES.filter(g => g.need).map(g => `${g.name} ${g.need}`).join(', ')}).</p>`;
  for (const btn of panel.querySelectorAll('[data-act]')) btn.addEventListener('click', () => onAct(acts[Number(btn.dataset.act)]));
}
