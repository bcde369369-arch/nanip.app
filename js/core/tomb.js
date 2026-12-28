// The way out of the tomb: which room comes next, and what each way through it leaves behind. The texts are in tombStory.js.
import { BONES_SOUL, DEEP, DEEP_CRACK, DEEP_DOOR, DEEP_OUTSIDE, DEEP_ROOMS, DEEP_SKIPPED, BESIDE } from './deepStory.js?v=1.1.0';
import { guided } from './demonGuide.js?v=1.0.0';
import { demonLoss, demonWords } from './demons.js?v=1.2.0';
import { withParticle } from './particles.js?v=1.0.0';
import { DUEL_HINT, PRICE_HINT, TOMB, TOMB_ROOMS, WRITER, VOICE_LINES, TOMB_OUTSIDE, TOMB_AFTER, SECOND_CRACK, SKIPPED } from './tombStory.js?v=1.0.0';

export { FIRST_NEWS, SKIPPED } from './tombStory.js?v=1.0.0';
export const TOMB_ROAD = ['opening', ...TOMB_ROOMS];
export const DEEP_ROAD = DEEP_ROOMS; // Since adventure.v 5
export const LEAST_HP = 10; // Nobody dies before they have seen the sky
const SOUL = { size: 'grudge', worth: 110 }; // Enough for the first new level, however it is taken in
const ROOTED = { size: 'great', worth: 200 };

/** The rooms as this player hears them: the voice in the scripture is another one for every kind of ability. */
export const roomsFor = kind => Object.fromEntries(TOMB_ROOMS.map(id => [id, { ...TOMB[id], text: TOMB[id].text.replace('{말}', (VOICE_LINES[kind] || VOICE_LINES.exorcism)[id]) }]));

/** The rooms of the newer way, with the first servant in them: { name, kind }. */
export function deepRooms({ name, kind, demon }) {
  const told = (id, text) => (demon ? demonWords(demon, id, text) : text).replace('{곁}', BESIDE[id]?.[kind] || BESIDE[id]?.body || '').replace(/\{종(?::([^}]+))?\}/g, (_, particle) => (particle ? withParticle(name, particle) : name));
  return Object.fromEntries(DEEP_ROOMS.map(id => {
    const room = DEEP[id] || DEEP_DOOR;
    return [id, { ...room, ...(demon ? { last: told(id, room.last || ''), guide: demon } : {}), text: told(id, room.text), ways: room.ways.map(w => ({ ...w, text: told(id, w.text), win: told(id, w.win), ...(w.lose ? { lose: told(id, (demon && w.path === 'angel' && demonLoss(demon, id)) || w.lose) } : {}) })) }];
  }));
}

const DOING = '당신은 생각한 대로 한다.';
/** What one try in a room does, for the way that was chosen or, for something of the player's own, by its spirit. */
export function judgeRoom(event, { way, path, success, words, usedSkill }) {
  const { room } = event;
  const from = DEEP[room] || TOMB[room];
  const last = event.guide ? guided(event.guide, room, from.last || '') : from.last;
  const lost = !success;
  const did = lost ? null : way || from.ways.find(w => w.path === path) || from.ways[0];
  const tell = lost ? [way && !event.tried?.includes(way.text) ? way.lose : '', last].filter(Boolean).join('\n\n')
    : way ? way.win : [usedSkill ? words : words.split('\n\n')[0] + `\n\n${DOING}`, from.through].join('\n\n');
  const fx = { tell, tomb: { room, path: lost ? 'last' : did.path } };
  if (did?.deed) fx.deed = did.deed;
  if (did?.rep) fx.rep = did.rep;
  if (way && did?.item) fx.item = did.item;
  if (room === 'bones') fx.fallen = { ...BONES_SOUL, ...(event.guide ? { gulp: guided(event.guide, 'bones', BONES_SOUL.gulp) } : {}), name: '해골귀신', foe: { name: '해골귀신', stats: event.foe.stats } };
  if (room === 'monk') fx.asked = true;
  if (room === 'breath') fx.learns = 'breath';
  if (room === 'wake') fx.fallen = { ...SOUL, name: '열쇠 깎던 남자', foe: { name: '열쇠 깎던 남자', stats: event.foe.stats }, human: true, part: 1, ask: true, soon: true, look: WRITER.look, story: WRITER.story };
  if (room === 'door' && !lost) {
    const isBroken = did.path === 'demon';
    fx.fallen = { ...ROOTED, name: '여덟 손의 석상', foe: { name: '여덟 손의 석상', stats: event.foe.stats }, human: false, part: isBroken ? 1 : 0.5, ask: false, gulp: '갈라진 돌 틈에서 천 년 묵은 숨이 빠져나온다. 손바닥이 저절로 그쪽을 향한다. 입안에 돌가루 맛이 돌고, 당신이 아닌 것이 당신의 목으로 한 번 묻는다. “까닭.”' };
  }
  return fx;
}

/** The first look at the world, after the last door. */
export function outsideFor(path, isDeep = false) {
  const door = TOMB.door;
  return (isDeep ? DEEP_OUTSIDE : TOMB_OUTSIDE).replace('{밖}', path === 'known' ? (isDeep ? DEEP_SKIPPED : SKIPPED) : path === 'last' ? door.lastOut : (door.ways.find(w => w.path === path) || door.ways[0]).out);
}

/** Whether the first rooms are still ahead. Until then only what is needed is shown. */
export const isInTomb = state => (state.story?.open?.piece ?? null) !== null && state.story.adventure?.v >= 4;
/** One line for whoever does something for the first time, or ''. */
export function hintNow(state) {
  if (isInTomb(state)) return state.story.souls?.now ? TOMB.hand.soul : state.story.pending ? PRICE_HINT : state.story.duel ? DUEL_HINT : state.story.open.event?.hint || '';
  const { tomb } = state.story?.open || {};
  return tomb?.door && state.turn - tomb.turn <= 1 ? '이제 어디로든 갈 수 있습니다. 지도에서 도시를 고르거나, 가고 싶은 곳을 적어 보세요.' : '';
}

/** What the world tells on a day because of what was done under the ground: [{ text, by, say }]. */
export function tombNews(open, day) {
  const { tomb } = open;
  if (!tomb?.door) return [];
  const list = (TOMB_AFTER[tomb.door] || []).filter(([d]) => d === day - tomb.day).map(([, text, by]) => ({ text, by }));
  if (day - tomb.day === SECOND_CRACK.day) list.push({ text: SECOND_CRACK.news, by: SECOND_CRACK.by, say: tomb.monk || tomb.deep ? DEEP_CRACK : SECOND_CRACK.text, big: true });
  return list;
}
