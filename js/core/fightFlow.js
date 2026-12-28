// What makes a fight a story: each exchange does something else, the other one fights for a reason and in a way of its own,
// and what was broken stays broken in the scenes after it. Who wins and what it costs is decided by the dice and the rules;
// the ledger of wounds is only for the telling and changes no number. Pure: no DOM, no storage, no network.

const LASTS = 12; // Turns a wound is spoken of
const MANY = 8;
const SOON = 2; // Within so many turns it is still the same fight
const AFTER = 3; // Turns in which people still behave like after a fight

export const PHASES = {
  read: '첫 합이다. 당신은 아직 상대를 모른다. 상대가 어떻게 움직이고 무엇을 쓰는지 부딪혀 보고 하나를 알아낸다. 승부는 아직 나지 않는다.',
  turn: '앞 합에서 알아낸 것이 이번에 쓰인다. 서 있던 자리나 손에 든 것이 바뀌면서 판이 뒤집힌다. 앞 합과 같은 움직임은 다시 나오지 않는다.',
  cost: '오래 끈 싸움이다. 둘 다 숨이 차고 앞에서 다친 곳이 말을 듣지 않는다. 움직임은 적고 하나하나가 무겁다. 무엇을 잃고 있는지 보인다.',
  end: '이번에 싸움이 끝난다. 끝내는 것은 앞에서 이미 보인 물건이나 버릇이다. 끝난 뒤의 모습이 세 문장 넘게 나온다. 누가 어떻게 서 있거나 누워 있고, 무엇이 부서졌는지.',
  swift: '한 번에 갈리는 싸움이다. 노려보는 순간, 부딪히는 순간, 끝난 뒤의 모습이 다 들어간다. 가장 긴 것은 끝난 뒤다. 그때 처음으로 말을 주고받는다.'
};
export const KINDS = {
  beast: '상대는 짐승이거나 건너온 것이다. 사람처럼 겨루지 않는다. 먹거나 지키거나 자리를 넓히려고 움직이고, 아플 때도 사람과 다르게 군다. 말하지 않는다. 몸집과 무게, 다니는 길, 소리로 그린다.',
  master: '상대는 오래 익힌 사람이다. 크게 움직이지 않는다. 당신이 움직이기 전에 이미 자리를 잡고 있고, 숨과 발 디딤으로 다음을 읽는다. 기술 이름을 외치지 않는다.',
  crowd: '여럿이 얽힌 싸움이다. 한 사람의 얼굴과 한 자리만 골라 따라간다. 밀리고 떠밀리며 누가 누구 편인지 잠깐씩 놓친다.',
  person: '상대는 싸움으로 먹고사는 사람이 아니거나, 직업으로 배운 사람이다. 하던 일의 버릇이 싸움에 나온다. 멋지지 않고 서툴고 급하다.'
};
// One or two in a fight and not all of them, or every fight is the same fight
export const DETAILS = [
  { id: 'sound', say: '큰 소리 하나를 한 줄에 혼자 세운다. 그 물건만 낼 수 있는 소리로 새로 짓고, 무슨 소리였는지는 다음 문장에서 밝힌다.' },
  { id: 'miss', say: '당신이 상대의 움직임을 놓치는 순간이 한 번 있다. 알아챘을 때는 자리가 바뀌어 있다.' },
  { id: 'crowd', say: '곁에 있던 사람 하나가 뜻밖의 짓을 한다. 그것으로 싸움이 얼마나 심한지 드러난다. 아무도 없는 곳이면 부서진 것으로 대신한다.' },
  { id: 'thing', say: '이 자리의 하찮은 물건 하나가 손에 잡히고, 그 물건답게 쓰인다.' },
  { id: 'hush', say: '큰 소리를 쓰지 않는다. 숨소리, 신발 끄는 소리, 옷 스치는 소리만으로 싸운다.' },
  { id: 'wrong', say: '생각대로 되지 않은 움직임이 하나 있고, 그 실수가 뜻밖의 결과를 낳는다.' }
];
/** How somebody takes it afterwards. won: whether the player won. */
export const MOODS = {
  angry: { won: true, say: '분해서 말끝이 거칠다. 되갚겠다는 뜻을 숨기지 않는다' }, scared: { won: true, say: '당신이 움직일 때마다 움찔한다. 묻는 말에 서둘러 대답하고 거리를 둔다' },
  deal: { won: true, say: '더 맞지 않으려고 내줄 것을 찾는다. 셈이 빠르다' }, shut: { won: true, say: '입을 닫는다. 꼭 할 말만 하고 눈을 마주치지 않는다' },
  scorn: { won: false, say: '당신을 얕본다. 이제 조심하지 않는다' }, ask: { won: false, say: '왜 덤볐는지 묻는다. 대답을 듣기 전에는 다른 이야기를 하지 않는다' }, wary: { won: false, say: '이기고도 등을 보이지 않는다. 손이 닿는 거리에 당신을 두지 않는다' }
};

const PARTS = ['손목', '손가락', '팔꿈치', '어깨', '팔', '갈비뼈', '옆구리', '무릎', '발목', '정강이', '허벅지', '다리', '턱', '어금니', '이마', '뺨', '코', '귀', '등', '손등', '손바닥', '발등', '쇄골', '날개', '꼬리', '뿔'];
const partOf = text => PARTS.find(p => String(text).includes(p)) || '';

/** A wound the AI named, or null. Nothing that kills, maims for good, or concerns the child. */
export function readHurt(raw) {
  const text = typeof raw === 'string' ? raw.replace(/[<>{}\[\]`"“”]/g, '').replace(/\s+/g, ' ').trim().replace(/[.]$/, '') : '';
  return text.length >= 5 && text.length <= 60 && partOf(text) && !/수정이|아이|딸|죽|숨이 끊|숨이 멎|잘려|잘린|떨어져 나|눈알|실명|없음|[a-z]{3}/i.test(text) ? text : null;
}

/** The big sounds of a text that stand alone on a line. */
export const soundsOf = text => String(text || '').split(/\n+/).map(l => l.trim()).filter(l => l.length <= 14 && /^[가-힣]{1,8}[!.…]*[!…][!.…]*$|^[가-힣]{1,4}[.]$/.test(l)).map(l => l.replace(/[^가-힣]/g, ''));

const pickAt = (list, seed, turn, salt) => list[(Math.floor(Math.abs(seed || 0)) + turn * 5 + salt) % list.length];

/** The wounds that are still told of: those of the player and of who is here. people: [{ id, name }]. */
export const woundsNow = (open, turn, people = []) => (open.wounds || []).filter(w => turn - w.turn <= LASTS && (w.who === 'you' || people.some(p => p.id === w.who)));

/**
 * One exchange of a fight, or null. foe: { id, name, goal, kind, isLasting }: isLasting when it is somebody who is met again.
 * hits: whether the player strikes; who drives the other one off, or hides, breaks nobody's bones.
 * isOver: whether the rules end the fight with this turn.
 */
export function planFight({ open, turn, foe, isWon = true, isOver = false, hits = true }) {
  if (!foe) return null;
  const last = open.fight && open.fight.key === foe.id && turn - open.fight.turn <= SOON ? open.fight : null;
  const round = last ? last.round + 1 : 1;
  const phase = isOver ? (round === 1 ? 'swift' : 'end') : ['read', 'turn'][round - 1] || 'cost';
  const old = open.fight?.details || [];
  const fresh = DETAILS.filter(d => !old.includes(d.id));
  const first = pickAt(fresh, open.seed, turn, 0);
  const second = pickAt(fresh.filter(d => d !== first && !(['sound', 'hush'].includes(d.id) && ['sound', 'hush'].includes(first.id))), open.seed, turn, 3);
  const moods = Object.keys(MOODS).filter(m => MOODS[m].won === isWon && m !== open.fight?.mood);
  return { key: foe.id, foe, round, phase, isWon, hits, details: [first, second], mood: foe.kind === 'beast' || (isWon && !hits) ? null : pickAt(moods, open.seed, turn, 1), sounds: open.fight?.sounds || [], parts: open.fight?.parts || [] };
}

export function fightInWords({ foe, phase, details, sounds, parts, mood, isWon, hits, round }) {
  return [
    `- 싸움의 ${round}번째 합(꼭 지킨다): ${PHASES[phase]}`,
    `- ${KINDS[foe.kind]}`,
    foe.kind !== 'beast' && foe.goal && `- ${foe.name}에게는 물러설 수 없는 까닭이 있다(${foe.goal}). 그 까닭이 말이 아니라 몸을 어디에 두는지, 무엇을 지키는지로 드러난다.`,
    ...details.map(d => `- ${d.say}`),
    foe.kind !== 'beast' && '- 싸우는 동안의 말은 이 싸움을 두고 하는 말이다. 두세 마디로 짧다. 맞은 사람은 숨이 차고 말이 끊긴다. 평소에 하던 걱정이나 푸념, 규정 이야기로 태연하게 돌아가지 않는다.',
    mood && ['end', 'swift'].includes(phase) && `- 끝난 뒤 ${foe.name}의 태도: ${MOODS[mood].say}.`,
    sounds.length && `- 전에 쓴 소리라서 다시 쓰지 않는다: ${sounds.join(', ')}.`,
    parts.length && `- 전에 다친 곳이라서 이번에는 다른 데를 다친다: ${parts.join(', ')}.`,
    // Said last: the AI likes the player to win, whatever the dice said
    isWon ? `- 이번에 이기는 쪽은 당신이고, ${hits ? '몸이 상하는 쪽은 상대다' : '아무도 뼈가 부러지지 않는다. 때려눕힌 것이 아니라 다른 수로 넘어선 것이다. 얼마나 아슬아슬했는지가 재미다'}. 위 결과에 적힌 문장을 그대로 옮기지 말고, 부딪히기 전과 끝난 뒤를 새로 채운다.`
      : `- 이번에 지는 쪽은 당신이다(바꿀 수 없다). ${['end', 'swift'].includes(phase) ? `당신이 쓰러지거나 밀려나면서 끝난다. 상대(${foe.name})는 쓰러지지도 주저앉지도 달아나지도 않고 그 자리에 서 있다.` : `당신의 공격은 듣지 않는다. 상대(${foe.name})는 아직 멀쩡하고 싸움은 이어진다.`} 몸이 상하는 쪽도 당신이다.`
  ].filter(Boolean).join('\n');
}

/** Written after the scene of a fight. Whose wound it is has been decided by the dice. */
export const hurtField = ({ isWon, foe, hits }) => (isWon && !hits ? '' : `"hurt": "이번에 ${isWon ? foe.name : '당신'}의 몸에서 새로 다친 곳 하나와 그래서 못 하게 된 움직임을 한 구절로(보기: 왼쪽 무릎이 꺾여 뛰지 못한다). 죽거나 몸을 영영 잃는 일은 적지 않는다",`);

/** How somebody speaks while blows are exchanged: only the manner, not what they like to talk of. */
export const voiceInFight = voice => String(voice || '').split(/(?<=[^.])\.\s/)[0];

/** What still hurts, and how the one who fought behaves: for the scenes after a fight, and for the next exchange. */
export function woundsInWords(open, turn, people = []) {
  const wounds = woundsNow(open, turn, people);
  const { fight } = open;
  const other = fight?.mood && turn > fight.turn && turn - fight.turn <= AFTER && people.find(p => p.id === fight.key);
  return [
    wounds.length && `- 아직 낫지 않은 상처. 그 몸으로 움직이고, 다친 데를 멀쩡한 듯 쓰지 않는다. 왼쪽과 오른쪽을 바꾸지 않는다. 아래 말을 그대로 옮기지 말고, 물건을 놓치거나 다른 손을 쓰는 모습으로 한 번만 보인다: ${wounds.map(w => `${w.who === 'you' ? '당신' : people.find(p => p.id === w.who).name}: ${w.text}`).join(' / ')}`,
    other && `- ${other.name}은(는) 얼마 전 당신과 싸웠다. 아무 일 없던 사람처럼 굴지 않는다. ${MOODS[fight.mood].say}. 이것이 평소 말투보다 먼저다.`
  ].filter(Boolean).join('\n');
}

/** What the game remembers: fields for `open`. */
export function keepFight(open, turn, plan, { hurt, text } = {}) {
  const wounds = (open.wounds || []).filter(w => turn - w.turn <= LASTS);
  if (!plan) return { wounds };
  const said = plan.isWon && !plan.hits ? null : readHurt(hurt);
  const who = plan.isWon ? (plan.foe.isLasting || !['end', 'swift'].includes(plan.phase) ? plan.key : null) : 'you';
  const part = said && partOf(said);
  return {
    // The same place hurt twice is one wound, the later one
    wounds: said && who ? [...wounds.filter(w => !(w.who === who && partOf(w.text) === part)), { who, text: said, turn }].slice(-MANY) : wounds,
    fight: {
      key: plan.key, turn, round: plan.round, mood: plan.mood,
      details: [...(open.fight?.details || []), ...plan.details.map(d => d.id)].slice(-3),
      sounds: [...new Set([...(open.fight?.sounds || []), ...soundsOf(text)])].slice(-5),
      parts: [...new Set([...(open.fight?.parts || []), part].filter(Boolean))].slice(-3)
    }
  };
}
