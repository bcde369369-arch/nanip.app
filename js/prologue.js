// Prologue screen: the author's prologue scene by scene, then the first die in the dark, then the game.
import { PROLOGUE_SCENES } from './core/sevenSoulsPrologue.js?v=1.2.0';
import { renderSoulMeeting, spinSoulReels } from './soulPanel.js?v=1.2.0';
import { playD20RollAnimation } from './diceFx.js?v=1.4.0';

const KEY = 'nanip_prologue_v1';

/** { at: the scene to go on with, read: whether the end was ever reached } */
export function loadPrologueProgress() {
  try { return { at: 0, read: false, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { at: 0, read: false }; }
}

function keepProgress(change) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadPrologueProgress(), ...change })); } catch {}
}

export const soulRollShown = offer => ({
  d20: offer.die,
  outcome: offer.rank === 'wild' ? 'crit_fail' : offer.rank === 'legend' ? 'crit_success' : 'success',
  outcomeLabel: `${offer.rankName} 영혼`
});

/**
 * Opens the prologue where it was left.
 * onRoll() starts the game, saves it and returns the soul meeting already decided (or null when the story has none);
 * onAnswer(id) binds the soul; onDone() goes on to the game; onLeave() goes back to the lobby.
 */
export function openPrologue({ replacesSave, escapeHtml, onRoll, onAnswer, onDone, onLeave }) {
  const view = document.createElement('main');
  view.className = 'prologue';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', '프롤로그');
  const others = [...document.body.children].filter(el => el.id !== 'diceOverlay' && !el.inert);
  others.forEach(el => { el.inert = true; });
  document.body.classList.add('reading-prologue');
  document.body.appendChild(view);

  const close = next => {
    view.remove();
    others.forEach(el => { el.inert = false; });
    document.body.classList.remove('reading-prologue');
    next();
  };

  const showScene = at => {
    const { read } = loadPrologueProgress();
    const last = at === PROLOGUE_SCENES.length - 1;
    keepProgress(last ? { at, read: true } : { at });
    const [title, ...rest] = at === 0 ? PROLOGUE_SCENES[0].split('\n\n') : [null, ...PROLOGUE_SCENES[at].split('\n\n')];
    view.innerHTML = `
      <header class="prologue-bar">
        <button type="button" class="pill-btn" data-leave>나가기</button>
        <span class="prologue-count">${at + 1} / ${PROLOGUE_SCENES.length}</span>
        <button type="button" class="pill-btn ${read && !last ? '' : 'hidden'}" data-skip>주사위로 건너뛰기</button>
      </header>
      <article class="prologue-text" tabindex="-1">
        ${title ? `<h1>${escapeHtml(title)}</h1>` : ''}
        ${rest.map(block => block.split('\n').map(line => `<p>${escapeHtml(line)}</p>`).join('')).join('<div class="prologue-gap"></div>')}
      </article>
      <footer class="prologue-nav">
        <button type="button" class="btn btn-secondary ${at ? '' : 'hidden'}" data-back>이전</button>
        <button type="button" class="btn btn-primary" data-next>계속</button>
      </footer>`;
    view.scrollTop = 0;
    view.querySelector('.prologue-text').focus({ preventScroll: true });
    view.querySelector('[data-leave]').addEventListener('click', () => close(onLeave));
    view.querySelector('[data-skip]').addEventListener('click', showDie);
    view.querySelector('[data-back]').addEventListener('click', () => showScene(at - 1));
    view.querySelector('[data-next]').addEventListener('click', () => (last ? showDie() : showScene(at + 1)));
  };

  const showDie = () => {
    view.classList.add('prologue-dark');
    view.innerHTML = `
      <div class="prologue-die">
        <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 92 27v46L50 96 8 73V27zM50 4 26 62h48zM8 27l18 35M92 27 74 62M26 62 8 73m66-11 18 11M26 62l24 34 24-34" /></svg>
        <p>어둠 속에서 주사위 하나가 만져진다.</p>
        <button type="button" class="btn btn-primary" data-roll>주사위를 굴린다</button>
        <p class="field-help">주사위가 당신의 첫 이능력을 정하고, 그 이능력에서 당신만의 이야기가 시작됩니다. 결과는 바로 저장되어 다시 굴릴 수 없습니다.${replacesSave ? ' 지금 저장된 이야기는 새 이야기로 바뀝니다.' : ''}</p>
        <button type="button" class="pill-btn" data-leave>나가기</button>
      </div>`;
    view.scrollTop = 0;
    view.querySelector('[data-leave]').addEventListener('click', () => close(onLeave));
    const roll = view.querySelector('[data-roll]');
    roll.focus();
    roll.addEventListener('click', async () => {
      roll.disabled = true;
      const meeting = onRoll();
      keepProgress({ at: 0 }); // The next new game reads from the beginning again
      if (!meeting) { close(onDone); return; }
      await playD20RollAnimation(soulRollShown(meeting.offer), { title: '첫 이능력' });
      const box = document.createElement('div');
      box.className = 'prologue-soul';
      view.replaceChildren(box);
      await spinSoulReels(box, meeting.offer);
      renderSoulMeeting(box, meeting, { busy: false, escapeHtml, onAnswer: id => { onAnswer(id); close(onDone); } });
      box.querySelector('.choice-btn').focus({ preventScroll: true });
    });
  };

  showScene(Math.min(loadPrologueProgress().at, PROLOGUE_SCENES.length - 1));
}
