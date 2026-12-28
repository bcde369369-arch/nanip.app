// What moves a story on from scene to scene. An AI that is asked for one good scene after another circles: the same bead,
// the same broom, and a man who never answers. The rules count how long one place has lasted and what has worn out,
// and say what this scene has to give. What was learned is written down, so that it is neither asked twice nor contradicted.
// Pure: no DOM, no storage, no network.
import { readThread } from './sceneThreads.js?v=1.1.0';

const FACTS = 12; // So many are remembered in the whole game
const TOLD = 4; // and so many are told to the AI
const LONG = 3; // Turns at one place after which the matter there has to come to an end

const ENDING = /(?:에게서|으로부터|에서는|에서|에게|으로|까지|부터|처럼|보다|이나|은|는|이|가|을|를|의|에|로|과|와|도|만)$/;
const PLAIN = new Set(['당신', '대답', '손가락', '손바닥', '손끝', '바닥', '사람', '이것', '그것', '여기', '거기', '자리', '소리', '목소리', '얼굴', '고개', '천천히', '하나', '다시', '아래', '앞으로', '뒤로', '위로', '안으로', '순간', '까닭', '때문', '무엇', '누가', '어디', '아무', '그대', '쪽으로', '사이', '모습', '생각', '이야기', '물음', '질문', '마음', '이름', '어제', '오늘', '지금', '아침', '새벽', '옆으로', '스님', '시선', '표정', '눈빛', '입술', '어깨']);

/** The things a text speaks of: words that carried a particle, without it. */
export function thingsOf(text) {
  return new Set((String(text || '').match(/[가-힣]+/g) || []).flatMap(w => {
    const bare = w.replace(ENDING, '');
    return bare !== w && bare.length >= 2 && !PLAIN.has(bare) && !/[다며고서게지]$/.test(bare) ? [bare] : [];
  }));
}

/** What came up in at least three of the last four scenes, the most used first. names: words that may always come back. */
export function wornThings(scenes, names = []) {
  const last = scenes.slice(-4);
  if (last.length < 3) return [];
  const sets = last.map(thingsOf);
  const count = {};
  for (const set of sets) for (const w of set) count[w] = (count[w] || 0) + 1;
  const all = last.join(' ');
  const times = w => all.split(w).length;
  return Object.keys(count).filter(w => count[w] >= 3 && !names.some(n => n.includes(w) || w.includes(n))).sort((a, b) => times(b) - times(a)).slice(0, 5);
}

const ASKS = /(묻|물어|따지|캐묻|이유|까닭|정체|무슨|누구|왜|어디|이야기를 (?:나눈|듣|들)|말을 건|보여 ?준|\?)/;
/** Whether what the player does calls for an answer. */
export const isAsking = text => ASKS.test(String(text || ''));

export const GAINS = {
  answer: '상대가 이번에는 묻는 말에 바로 대답한다. 누가, 언제, 무엇을 왜 했는지가 든 사실 하나를 쉬운 말로 털어놓는다. 첫 대답을 피하더라도 장면이 끝나기 전에 반드시 말한다. 알아듣지 못할 비유로 대신하지 않는다.',
  want: '상대가 당신에게 지금 당장 바라는 것을 말한다. 작고 구체적인 일이다. 그 일을 바라는 까닭이 우습거나 짠하다. 들어줄지 말지는 정하지 않고 플레이어에게 남긴다.',
  bond: '상대가 스스로 겪은 일 하나를 말한다. 잘못한 일이거나 아까운 일이다. 듣고 나면 앞서 이상해 보이던 행동이 이해된다.',
  meet: '이곳에서 일하거나 머무는 어른 한 사람이 당신에게 말을 건다. 앞 장면에서 말을 나눈 이름 없는 사람이 있으면 바로 그 사람이다. 이름이 드러나고, 지금 골치 아픈 일이 하나 있다. 당신에게 무엇을 바라는지 말한다.',
  trace: '물건이나 글씨에서 먼저 왔던 사람(이름이나 하던 일이 있는 어른)이 여기서 겪은 일 하나를 알게 된다. 누가 무엇을 하다가 어떻게 되었는지 알 수 있게 쓴다.',
  after: '방금 끝난 싸움이 남긴 것 하나가 이야기를 움직인다. 부서진 것, 떨어뜨린 것, 본 사람 가운데 하나다. 그 일로 사이나 할 수 있는 일이 달라진다. 싸움이 없었던 듯이 이어 가지 않는다.',
  close: '여기서 이어지던 일이 이번 장면에서 매듭지어진다. 만지작거리던 물건은 쓰이거나, 임자에게 가거나, 망가져서 더 볼 것이 없어진다. 왜 그랬는지 까닭도 한 문장으로 밝혀진다. 새 물건이나 새 수수께끼를 꺼내지 않는다.'
};

/** Everything about where the story goes in this scene: { gain, worn, facts, near, stay }. near: names of places close by. */
export function planFlow({ open, turn, text = '', scenes = [], where = 'alone', names = [], near = [], isHard = false, isRevealed = false, isPaid = false, hasTale = false }) {
  const last = open.flow;
  const stay = last && last.spot === open.spot && last.below === (open.piece !== null) ? last.stay + 1 : 0;
  const facts = (open.facts || []).filter(f => f.spot === open.spot && f.below === (open.piece !== null)).slice(-TOLD);
  const worn = wornThings(scenes, names);
  const asks = isAsking(text);
  // What the rules reveal, or a thread that is paid, is gain enough
  const gain = hasTale || isHard || open.event || isRevealed || isPaid ? null
    : open.fight && turn - open.fight.turn === 1 && where === 'person' ? 'after'
    : stay >= LONG ? 'close'
      : where === 'below' ? null
        : where === 'alone' ? (last?.gain === 'meet' ? 'trace' : 'meet')
          : asks && last?.gain !== 'answer' ? 'answer'
            : ['want', 'bond', 'answer'].filter(g => g !== last?.gain)[(open.seed + turn) % (last && ['want', 'bond', 'answer'].includes(last.gain) ? 2 : 3)];
  return { gain, worn, facts, near: near.slice(0, 1), stay: gain === 'close' || hasTale ? 0 : stay };
}

export function flowInWords({ gain, worn, facts }) {
  return [
    gain && `- 이번 장면에서 이야기가 나아가는 곳(꼭 지킨다): ${GAINS[gain]} 세상의 큰 비밀이나 수정이의 일과는 잇지 않는다.`,
    worn.length && `- 여러 번 나와 닳은 것: ${worn.join(', ')}. 이번에는 사람이 말하면서 만지작거리는 물건으로 쓰지 않는다. 꼭 필요하면 한 번만 적는다. 다른 몸짓과 다른 물건을 쓴다.`,
    facts.length && `- 이곳에서 이미 밝혀진 것(그대로 참이다. 알고 보니 아니었다고 뒤집지 않고, 처음 듣는 듯이 다시 밝히지도 않는다): ${facts.map(f => f.text).join(' / ')}`
  ].filter(Boolean).join('\n');
}

/** Written after the scene: what is now known. */
export const FLOW_AFTER = '"fact": "이 장면에서 새로 알게 된 사실 하나. 누가 무엇을 왜 했는지 한 문장으로. 새로 알게 된 것이 없으면 빈 문자열",';
export const ideasInWords = ({ near }) => `- "ideas"의 셋은 서로 다른 데로 간다. 하나는 이번에 알게 된 것을 가지고 하는 일, ${near.length ? `하나는 다른 곳으로 가는 일(‘${near[0]} 쪽으로 간다.’처럼 곳의 이름을 그대로 적는다),` : '하나는 다른 사람이나 다른 물건에게 가는 일,'} 하나는 엉뚱하거나 대담한 일이다. 셋 모두 같은 물건을 들여다보는 일이면 안 된다.`;

/** What the game remembers: fields for `open`. */
export function keepFlow(open, turn, { gain, stay }, fact) {
  const below = open.piece !== null;
  const text = readThread(fact);
  const old = open.facts || [];
  return {
    flow: { spot: open.spot, below, stay, gain },
    facts: text && !old.some(f => f.text === text) ? [...old, { text, spot: open.spot, below, turn }].slice(-FACTS) : old
  };
}

/** Ways to go on that lead somewhere: at most one of them about what has worn out. */
export function freshIdeas(ideas, worn) {
  if (!Array.isArray(ideas)) return ideas;
  let used = false;
  return ideas.filter(i => {
    if (!worn.some(w => String(i?.text || '').includes(w))) return true;
    if (used) return false;
    return (used = true);
  });
}
