// Living Records: what each person lived through, day by day, how it ends for them, and the story of the whole world.
// It only reads what the living people and factions wrote down. Nothing here changes a game.
import { seeded } from './soulEngine.js?v=1.5.0';

/** One line of a life. {w} is the place or the side it was about. */
export const RECORD_WORDS = {
  'sign-fear': '겁에 질려 밤마다 짐을 쌌다 풀었다', 'sign-despair': '희망을 잃고 사람을 피하기 시작했다', 'sign-grudge': '원망이 쌓여 낯선 사람들을 만났다', 'sign-hope': '무언가에 새벽부터 매달렸다',
  calmed: '마음을 다잡고 하던 일로 돌아갔다', saved: '당신이 끝까지 들어 주어 마음을 붙잡았다', grown: '못 하던 일을 해내고 단단해졌다', awakened: '스스로 이능력에 눈떴다',
  fled: '집을 떠나 {w}(으)로 피난했다', returned: '피난을 마치고 집으로 돌아왔다', missing: '모습을 감추었다', sighted: '{w}에서 보았다는 소문이 돌았다', changed: '제 발로 돌아왔지만 어디 있었는지 말하지 않았다',
  turned: '자리를 버리고 {w} 쪽으로 갔다', dead: '게이트 근처에서 아이들을 먼저 내보내고 세상을 떠났다', lost: '도시가 넘어가던 밤 다리 위에 남아 세상을 떠났다', wraith: '돌아오지 못하고 그림자가 되었다',
  released: '당신이 그림자를 떠나보냈다', killed: '당신의 손에 쓰러졌다', joined: '당신과 함께 길을 나섰다', parted: '당신과 갈라져 제 길로 갔다', orphaned: '몸담았던 {w}이(가) 무너졌다'
};
const BY_PLAYER = new Set(['saved', 'released', 'killed', 'joined', 'parted']);
const DOUBLE = /(\S)(\(으\)로|이\(가\))/g;
/** "포항(으)로" and "청산회이(가)" with the right particle. */
const smooth = text => text.replace(DOUBLE, (_, last, form) => {
  const code = last.charCodeAt(0) - 0xAC00;
  const end = code >= 0 && code < 11172 ? code % 28 : 0;
  return last + (form === '이(가)' ? (end ? '이' : '가') : end && end !== 8 ? '으로' : '로');
});

/** The life of one person: [{ day, text, mine }], the oldest first. `mine` marks what they remember of the player. */
export function recordOf(open, npc) {
  const own = (open.lives?.log || []).filter(e => e.id === npc.id && RECORD_WORDS[e.kind]).map(e => ({ day: e.day, text: smooth(RECORD_WORDS[e.kind].replace('{w}', e.where || '먼 곳')), mine: BY_PLAYER.has(e.kind) }));
  const told = (open.mem?.[npc.id] || []).map(line => /^(\d+)일째 (.*?): (.*)$/s.exec(line)).filter(m => m && m[3] !== '힘들 때 끝까지 들어 주었다').map(([, day, place, words]) => ({ day: Number(day), text: `${place}. ${words}`, mine: true }));
  return [...own, ...told].sort((a, b) => a.day - b.day).slice(-16);
}

const LAST = {
  dead: ['{n}의 이름은 작은 돌에 새겨졌다. 그날 먼저 나온 아이들이 해마다 꽃을 두고 간다. 아이들은 매년 키가 크다.', '{n}의 빈자리는 채워지지 않았다. 사람들은 그 의자를 치우지 않기로 했다.'],
  lost: ['다리에 {n}의 이름이 붙었다. 건너는 사람들은 가운데쯤에서 한 번 걸음을 늦춘다.'],
  wraith: ['밤이면 아직 {n}의 목소리가 들린다. 말끝은 늘 같다. 끝까지 들어 준 사람이 없었다.'],
  released: ['{n}의 마지막 말은 당신만 들었다. 당신은 그 말을 전해야 할 사람들에게 전했다. 그 뒤로 밤이 조용하다.'],
  missing: ['{n:은} 끝내 돌아오지 않았다. 벽에 붙은 종이의 사진은 바랬지만, 전화번호는 누군가 해마다 새로 적는다.'],
  turned: ['{n:은} {s}의 표식을 달고 살았다. 당신과 길에서 마주친 날, 둘 다 먼저 고개를 돌리지 않았다. 그뿐이었다.'],
  turnedFriend: ['{n:은} {s}의 표식을 달고도 당신의 전화를 받았다. 어느 편이냐고 묻지 않는 사람이 하나쯤은 있어야 한다고 했다.']
};
const MORE = {
  saved: '힘들던 날 끝까지 들어 준 사람이 있었다고, 가끔 남에게 말한다.',
  awakened: '손끝의 빛은 이제 마음대로 켜고 끈다. 동네 아이들이 제일 좋아한다.',
  grown: '예전 같으면 못 했을 일이라고, 스스로도 가끔 놀란다.',
  fled: '떠날 때 쌌던 가방은 아직 문 옆에 있다. 이제는 비어 있다.'
};

/** The endings by what somebody lived through, for the engine page: `LAST` replaces the written one, `MORE` follows it. */
export const LIFE_ENDINGS = { LAST, MORE };

/** How the life of somebody ends, by what they lived through: { text, instead } or null. `instead` takes the place of the written ending. */
export function lastOf(open, npc, isFriend) {
  const kinds = (open.lives?.log || []).filter(e => e.id === npc.id).map(e => e.kind);
  const is = open.lives?.people[npc.id]?.is;
  const had = kind => kinds.includes(kind);
  const key = npc.isAlive ? (is === 'missing' ? 'missing' : is === 'turned' ? (isFriend ? 'turnedFriend' : 'turned') : null) : had('released') ? 'released' : is === 'wraith' ? 'wraith' : had('lost') ? 'lost' : had('dead') ? 'dead' : null;
  if (key) return { text: LAST[key][Math.floor(seeded(open.seed, npc.id.length * 31 + npc.id.charCodeAt(0)) * LAST[key].length)].replaceAll('{s}', npc.faction), instead: true };
  const more = npc.isAlive && ['saved', 'awakened', 'grown', 'fled'].find(had);
  return more ? { text: MORE[more], instead: false } : null;
}
/** Lives the ending should tell of although nobody wrote one for them. */
export const isEventful = (open, npc) => (open.lives?.log || []).some(e => e.id === npc.id && ['saved', 'awakened', 'turned', 'dead', 'lost', 'wraith', 'missing', 'killed', 'joined'].includes(e.kind));

const POWER_LINE = {
  war: '{a} 대 {b}, 전쟁이 시작되었다', peace: '{a} 대 {b}, 싸움이 멈추었다', fall: '{b}, {a}에게 무너졌다', pact: '{a} · {b}, 동맹을 맺었다', broken: '{a} · {b}, 동맹이 깨졌다'
};
const LIFE_LINE = { awakened: '이능력에 눈뜸', turned: '편을 바꿈', dead: '세상을 떠남', lost: '세상을 떠남', wraith: '그림자가 됨', released: '그림자를 떠나보냄', missing: '실종', killed: '당신에게 쓰러짐' };
/** The whole world by days: [{ day, kind: 'mine' | 'power' | 'life', text }]. `nameOf` names a faction, `met` lists whom the player knew. */
export function chronicleOf(open, { nameOf, met }) {
  const clues = open.found_at.map(f => ({ day: f.day, kind: 'mine', text: `수정이의 실마리를 찾았다 (${f.index + 1}/5)` }));
  const deeds = open.deeds.map(d => ({ day: d.day, kind: 'mine', text: d.text }));
  const powers = (open.powers?.log || []).filter(e => POWER_LINE[e.kind]).map(e => ({ day: e.day, kind: 'power', text: POWER_LINE[e.kind].replace('{a}', nameOf(e.a)).replace('{b}', nameOf(e.b)) }));
  const lives = (open.lives?.log || []).filter(e => LIFE_LINE[e.kind] && met.includes(e.id)).map(e => ({ day: e.day, kind: 'life', text: `${e.name}, ${LIFE_LINE[e.kind]}` }));
  const first = { day: 1, kind: 'mine', text: '산 밑 어둠 속에서 살아 나왔다' };
  const all = [first, ...clues, ...deeds, ...powers, ...lives];
  return all.filter((e, i) => all.findIndex(x => x.day === e.day && x.text === e.text) === i).sort((a, b) => a.day - b.day);
}
