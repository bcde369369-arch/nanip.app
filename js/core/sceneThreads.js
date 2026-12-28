// The ledger of things left unexplained. A scene may leave one behind; the rules bring it back some turns later,
// first stranger than before and then with its reason, so that what is told holds together over many turns.
// The AI names what it left and tells how it ends. When it comes back is decided here. Pure: no DOM, no storage, no network.

const MOST = 6; // So many stay open in the whole world
const HERE = 1; // and one at a place: two about the same corner make the story circle
const WAIT = 4; // Turns before one may come back
const OLD = 60; // After so many turns it is forgotten

/** A thread the AI named, or null when it cannot be used. The child is never one: a false trace of her would spoil the story. */
export function readThread(raw) {
  const text = typeof raw === 'string' ? raw.replace(/[<>{}\[\]`"“”]/g, '').replace(/\s+/g, ' ').trim() : '';
  return text.length >= 6 && text.length <= 90 && /[가-힣]/.test(text) && !/수정이|윤수정|크레파스|작은 (?:발자국|손)|아이|딸|없음|[a-z]{3}/i.test(text) ? text : null;
}

/** Which one comes back this turn: { thread, step } with step 'odd' or 'reason', or null. */
export function dueThread(open, turn, { isBusy = false } = {}) {
  if (isBusy) return null; // a fight or a great event has its own end
  // Only at the place where it was left: told elsewhere, it has to be dragged in
  const thread = (open.threads || []).find(t => t.below === (open.piece !== null) && t.spot === open.spot && turn - t.last >= WAIT && turn - t.born <= OLD);
  return thread ? { thread, step: thread.step ? 'reason' : 'odd' } : null;
}

/** Whether this scene may leave something new. */
export function mayLeave(open, turn) {
  const list = (open.threads || []).filter(t => turn - t.born <= OLD);
  return list.length < MOST && list.filter(t => t.spot === open.spot).length < HERE;
}

/** The ledger after a scene was told. */
export function keepThreads(open, turn, { due = null, left = null } = {}) {
  const below = open.piece !== null;
  let list = (open.threads || []).filter(t => t.below === below && turn - t.born <= OLD);
  if (due) list = due.step === 'reason' ? list.filter(t => t.id !== due.thread.id) : list.map(t => (t.id === due.thread.id ? { ...t, step: 1, last: turn } : t));
  const text = readThread(left);
  if (text && !due && mayLeave({ ...open, threads: list }, turn)) list = [...list, { id: `${turn}`, text, spot: open.spot, below, born: turn, last: turn, step: 0 }];
  return list;
}

export function threadInWords({ thread, step }) {
  return step === 'odd'
    ? `- 이번 장면에서 뒤집히는 것: 전에 까닭 없이 남겨 둔 것이 다시 나온다. 남겨 둔 것: “${thread.text}”. 전에 본 것과 한 가지가 달라졌거나, 새로 하나를 알게 된다. 까닭은 아직 다 밝히지 않는다. 처음 본 듯이 쓰지 않는다.`
    : `- 이번 장면에서 뒤집히는 것: 전에 남겨 둔 것의 까닭이 밝혀진다. 남겨 둔 것: “${thread.text}”. 까닭은 어떤 어른이 겪은 작고 구체적인 일이다. 우습거나 짠하다. 귀신의 짓이라거나 알 수 없다고 얼버무리지 않는다. 세상의 큰 비밀이나 수정이의 일과는 잇지 않는다.`;
}
