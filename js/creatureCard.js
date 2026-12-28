// The bars of somebody who is called, a servant or a summoned beast: 체력, how long the hero's 귀력 lasts for it, and the souls it has eaten.
import { GROWTH, creatureStatus } from './core/servantBody.js?v=1.8.0';
import { demonNamed, levelAfterFall } from './core/demons.js?v=1.2.0';

const bar = (kind, part, words) => `<span class="servant-hp"><span class="bar-track"><span class="bar-fill ${kind}" style="width:${Math.round(Math.max(0, Math.min(1, part)) * 100)}%"></span></span><small>${words}</small></span>`;
/** `ghost`: { now, max, words } of 귀력, or null where it is told elsewhere. */
export function creatureBars(state, skill, who, ghost = null) {
  const c = creatureStatus(state, skill, who);
  if (!c) return '';
  return `${bar('hp', c.hp / c.max, `체력 ${c.hp} / ${c.max}`)}${ghost ? bar('mp', ghost.now / Math.max(1, ghost.max), ghost.words) : ''}${bar('xp', c.xp / c.need, `먹은 혼 ${c.xp} / ${c.need}`)}`;
}
/** Its picture as it is now. */
export function creaturePicture(state, skill, who) {
  const c = creatureStatus(state, skill, who);
  return c ? `<img class="creature-face" src="${c.look.src}" alt="${c.look.name}" width="640" height="640" loading="lazy">` : '';
}
/** What a tap on it tells. */
export function creatureWords(state, skill, who) {
  const c = creatureStatus(state, skill, who);
  if (!c) return '';
  const falls = c.level > 1 ? `쓰러지면 Lv.${demonNamed(c.name) ? levelAfterFall(c.level) : 1}로 돌아갑니다` : '쓰러지면 하루 동안 부를 수 없습니다';
  const rest = who?.id ? '재우면' : '한동안 부르지 않으면';
  return [
    `${c.look.name}: ${c.look.about.replace(/\.$/, '')}`,
    c.look.next ? `Lv.${c.look.next}에서 모습이 바뀝니다` : '더 바뀔 모습이 없습니다',
    c.growth ? `레벨로 판정 +${c.growth}` : `Lv.${GROWTH.step}부터 판정이 오릅니다`,
    c.isLow && c.level > 1 ? `위태롭습니다. ${falls}. ${rest} Lv.${c.level}을 지킬 수 있습니다` : `${falls}. ${rest} 체력이 돌아옵니다`
  ].join('. ') + '.';
}
