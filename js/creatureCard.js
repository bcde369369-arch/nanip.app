// The bars of somebody who is called, a servant or a summoned beast: 체력, how long the hero's 귀력 lasts for it, and what it has learned in fights.
import { GROWTH, creatureStatus } from './core/servantBody.js?v=1.1.0';

const bar = (kind, part, words) => `<span class="servant-hp"><span class="bar-track"><span class="bar-fill ${kind}" style="width:${Math.round(Math.max(0, Math.min(1, part)) * 100)}%"></span></span><small>${words}</small></span>`;
/** `ghost`: { now, max, words } of 귀력, or null where it is told elsewhere. */
export function creatureBars(state, skill, who, ghost = null) {
  const c = creatureStatus(state, skill, who);
  if (!c) return '';
  return `${bar('hp', c.hp / c.max, `체력 ${c.hp} / ${c.max}`)}${ghost ? bar('mp', ghost.now / Math.max(1, ghost.max), ghost.words) : ''}${bar('xp', c.xp / c.need, `경험 ${c.xp} / ${c.need}`)}`;
}
/** What a tap on it tells. */
export function creatureWords(state, skill, who) {
  const c = creatureStatus(state, skill, who);
  if (!c) return '';
  const rest = who?.id ? '재우면' : '한동안 부르지 않으면';
  return [
    c.growth ? `레벨로 판정 +${c.growth}` : `Lv.${GROWTH.step}부터 판정이 오릅니다`,
    c.isLow && c.level > 1 ? `위태롭습니다. 쓰러지면 Lv.1로 돌아갑니다. ${rest} Lv.${c.level}을 지킬 수 있습니다` : `쓰러지면 Lv.1로 돌아갑니다. ${rest} 체력이 돌아옵니다`
  ].join('. ') + '.';
}
