// Prologue screen: the author's prologue scene by scene, then the bottle and the first die, then the game.
import { PROLOGUE_SCENES } from './core/sevenSoulsPrologue.js?v=1.2.0';
import { BOTTLE_PROLOGUE } from './core/oldManScenes.js?v=1.2.0';
import { renderGift, renderSoulMeeting, spinSoulReels } from './soulPanel.js?v=1.53.0';
import { SOUL_SIZES } from './core/soulBinding.js?v=1.43.0';
import { showSpin } from './reelFx.js?v=1.7.0';
import { playD20RollAnimation } from './diceFx.js?v=1.6.0';

const KEY = 'nanip_prologue_v2';

/** One picture per scene, shown after the line that holds `after`. The files are assets/prologue/1.webp and so on. */
export const PROLOGUE_ART = [
  { after: '손에 쥔 휴대폰이 차갑게 식는 것을', alt: '회의실 밖 복도에서 휴대폰을 귀에 대고 굳어 있는 윤대성' },
  { after: '하늘을 한 움큼 그어버린 것처럼', alt: '검게 변한 하늘을 향해 운전대를 꽉 쥐고 달리는 윤대성' },
  { after: '명단을 든 공무원의 팔을 잡았다', alt: '사람들로 가득한 대피소에서 공무원의 팔을 붙잡은 윤대성' },
  { after: '연기 사이로 기와지붕의 끝선이', alt: '연기 속 산길을 오르는 윤대성, 그 위로 불타는 절' },
  { after: '양손으로 상자를 주워 들었다', alt: '불타는 산신각 앞에서 검은 상자를 주워 든 윤대성' },
  { after: '어둠 속에서, 천천히 일어섰다', alt: '한 줄기 빛 아래 상자를 쥐고 일어선 윤대성' },
  { after: '한 손으로 여전히 코와 입을 막은 채', alt: '뼈가 쌓인 돌방에서 입을 막고 상자를 든 윤대성' },
  { after: '등을 기대고 주저앉았다', alt: '눈 감은 석상들 아래 주저앉은 윤대성' },
  { after: '천천히, 열었다', alt: '두 손으로 상자의 뚜껑을 여는 윤대성' },
  { after: '그 조각들이 그의 몸으로 스며들었다', alt: '펼쳐진 경전에서 떠오른 글자들이 윤대성의 몸으로 스며드는 순간, 상자 안에 놓인 작은 병' },
  { after: '울부짖을 사람이 남아있지 않았으니까', alt: '구름 속의 거대한 신들과 숲에서 나온 괴물들이 내려다보는 작은 마을' },
  { after: '말 그대로 갈라졌어', alt: '찢어진 밤하늘 아래 촛불 원 가운데 선 아버지와 바위 뒤의 어린 아들' },
  { after: '무릎 꿇고 절하던 사람들이', alt: '횃불을 들고 대문 앞에 몰려온 사람들, 문틈으로 내다보는 아이' },
  { after: '그리고 돌아오지 않았어', alt: '바위틈에 웅크린 아이와 불타는 집으로 돌아가는 늙은 호위의 등' },
  { after: '일곱 개의 빈자리를', alt: '등잔불 아래 경전을 쓰는 노인, 벽에 파인 사람 모양의 빈자리 일곱 개' },
  { after: '병이었다. 상자 안에 있던', alt: '푸르게 빛나는 작은 병을 들고 바라보는 윤대성' }
];
const artUrl = at => `/assets/prologue/${at + 1}.webp?v=2`;

/** { at: the scene to go on with, read: whether the end was ever reached } */
export function loadPrologueProgress() {
  try { return { at: 0, read: false, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { at: 0, read: false }; }
}

function keepProgress(change) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadPrologueProgress(), ...change })); } catch {}
}

const giftRollShown = (offer, soul) => ({ ...soulRollShown(offer), outcomeLabel: SOUL_SIZES[soul.size].name });

export const soulRollShown = offer => ({
  d20: offer.die,
  outcome: offer.rank === 'wild' ? 'crit_fail' : offer.rank === 'legend' ? 'crit_success' : 'success',
  outcomeLabel: `${offer.rankName} 영혼`
});

/**
 * Opens the prologue where it was left.
 * With `hasBottle` the old man tells his story and the player chooses how to drink; without it the prologue ends at the voice.
 * onRoll(how) starts the game, saves it and returns what was already decided (or null when the story has none);
 * onAnswer(id) binds the soul or takes the ability; onDone() goes on to the game; onLeave() goes back to the lobby.
 */
export function openPrologue({ hasBottle, replacesSave, escapeHtml, onRoll, onAnswer, onDone, onLeave }) {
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

  const scenes = hasBottle ? BOTTLE_PROLOGUE : PROLOGUE_SCENES;
  const goOn = () => (hasBottle ? showBottle() : showDie());

  const showScene = at => {
    const { read } = loadPrologueProgress();
    const last = at === scenes.length - 1;
    keepProgress(last ? { at, read: true } : { at });
    const [title, ...rest] = at === 0 ? scenes[0].split('\n\n') : [null, ...scenes[at].split('\n\n')];
    const { after, alt } = PROLOGUE_ART[at];
    const picture = `<img class="prologue-art" src="${artUrl(at)}" alt="${escapeHtml(alt)}" width="1200" height="800" />`;
    if (!last) new Image().src = artUrl(at + 1); // Ready before the page is turned
    view.innerHTML = `
      <header class="prologue-bar">
        <button type="button" class="pill-btn" data-leave>나가기</button>
        <span class="prologue-count">${at + 1} / ${scenes.length}</span>
        <button type="button" class="pill-btn ${read && !last ? '' : 'hidden'}" data-skip>${hasBottle ? '병으로' : '주사위로'} 건너뛰기</button>
      </header>
      <article class="prologue-text" tabindex="-1">
        ${title ? `<h1>${escapeHtml(title)}</h1>` : ''}
        ${rest.map(block => block.split('\n').map(line => `<p>${escapeHtml(line)}</p>${line.includes(after) ? picture : ''}`).join('')).map(html => (html.startsWith('<p>[ ') ? `<div class="prologue-status">${html}</div>` : html)).join('<div class="prologue-gap"></div>')}
      </article>
      <footer class="prologue-nav">
        <button type="button" class="btn btn-secondary ${at ? '' : 'hidden'}" data-back>이전</button>
        <button type="button" class="btn btn-primary" data-next>계속</button>
      </footer>`;
    view.scrollTop = 0;
    view.querySelector('.prologue-text').focus({ preventScroll: true });
    view.querySelector('[data-leave]').addEventListener('click', () => close(onLeave));
    view.querySelector('[data-skip]').addEventListener('click', goOn);
    view.querySelector('[data-back]').addEventListener('click', () => showScene(at - 1));
    view.querySelector('[data-next]').addEventListener('click', () => (last ? goOn() : showScene(at + 1)));
  };

  /** How to call the soul in the bottle; then the die says who it is and the symbols add a trait. */
  const showBottle = () => {
    const at = scenes.length - 1;
    const box = document.createElement('div');
    box.className = 'prologue-soul';
    view.classList.add('prologue-dark');
    view.innerHTML = `
      <header class="prologue-bar"><button type="button" class="pill-btn" data-leave>나가기</button></header>
      <img class="prologue-bottle" src="${artUrl(at)}" alt="${escapeHtml(PROLOGUE_ART[at].alt)}" width="1200" height="800" />`;
    view.appendChild(box);
    view.scrollTop = 0;
    view.querySelector('[data-leave]').addEventListener('click', () => close(onLeave));
    const onDrink = async how => {
      box.querySelectorAll('button').forEach(b => { b.disabled = true; });
      const now = onRoll(how);
      const { offer } = now;
      keepProgress({ at: 0 }); // The next new game reads from the beginning again
      await playD20RollAnimation(giftRollShown(offer, now.soul), { title: '병 속의 혼' });
      box.replaceChildren();
      view.replaceChildren(box);
      await spinSoulReels(box, offer);
      await showSpin(offer.trait, { title: '덤으로 붙는 특징', text: `${offer.trait.name}, ${offer.trait.text}` });
      renderGift(box, now, { busy: false, escapeHtml, onTake: () => { onAnswer(); close(onDone); } });
      box.querySelector('.choice-btn').focus({ preventScroll: true });
    };
    renderGift(box, { offer: null, first: true }, { busy: false, escapeHtml, onDrink });
    const note = document.createElement('p');
    note.className = 'field-help';
    note.textContent = `결과는 바로 저장되어 다시 고를 수 없습니다.${replacesSave ? ' 지금 저장된 이야기는 새 이야기로 바뀝니다.' : ''}`;
    box.appendChild(note);
    box.querySelector('.choice-btn').focus({ preventScroll: true });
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

  showScene(Math.min(loadPrologueProgress().at, scenes.length - 1));
}
