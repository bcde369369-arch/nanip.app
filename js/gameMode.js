// Which of the two games visitors get, as it stands on the site: the open world or one fixed scenario. And the switch between them.
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = time => new Date(time).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const MODES = {
  free: ['자유 모험', '이능력을 얻은 뒤 저마다 다른 이야기를 합니다. 아래 ‘자유 모험 편집’에서 보낸 것이 나옵니다.'],
  fixed: ['고정 시나리오', '모두가 관리자가 써 둔 같은 줄거리를 합니다. 아래 ‘자유 모험 편집’에서 보낸 것은 나오지 않습니다.']
};

/** 'free', 'fixed', or '' when the site could not be asked. live: what loadLiveScenario gives. */
export const modeOf = live => (live.isUnsure ? '' : live.scenario ? 'fixed' : 'free');

/** A scenario in a few words. */
export const outlineOf = s => `${s.acts.length}막 · 장면 ${s.acts.reduce((n, a) => n + a.scenes.length, 0)}개`;

/**
 * root: element to fill. getLive(): what the site has. reload(): asks the site again.
 * getEditor(): the scenario editor { current, publish, publishVersion, takeDown, versions }. getUser(), signIn(): the Google account.
 * onMode(mode): called when the mode is known or changes. onEdit(): shows the scenario editor.
 */
export function createGameMode({ root, getLive, reload, getEditor, getUser, signIn, onMode, onEdit, toast }) {
  let choosing = null; // { versions } while a scenario is chosen
  let busy = '';
  let told; // the mode onMode heard last

  function choiceHtml() {
    const now = getEditor().current();
    const rows = [[
      'draft', now.isBuiltIn ? '처음부터 들어 있던 기본 이야기' : '편집기에 있는 시나리오', outlineOf(now.scenario),
      now.errors ? `올리기 전에 고칠 곳이 ${now.errors}개 있습니다.` : ''
    ], ...choosing.versions.filter(v => v.scenario).map(v => [String(v.version), `버전 ${v.version}${v.note ? ` · ${v.note}` : ''}`, `${outlineOf(v.scenario)} · ${when(v.publishedAt)}에 올림`, ''])];
    return `<div class="cast-form mode-choice"><h4>어떤 시나리오로 바꿀까요?</h4>
      <div class="cast-list">${rows.map(([id, name, about, wrong]) => `<article class="cast-card"><div><strong>${esc(name)}</strong><small>${esc(about)}</small>${wrong ? `<p>${esc(wrong)}</p>` : ''}</div>
        <div class="cast-buttons">${wrong ? '<button type="button" class="pill-btn" data-mode-edit>고치러 가기</button>' : `<button type="button" class="pill-btn" data-mode-use="${esc(id)}" ${busy ? 'disabled' : ''}>이것으로 바꾸기</button>`}</div></article>`).join('')}</div>
      <p class="field-help">줄거리를 먼저 읽거나 고치려면 ‘시나리오 고치기’를 누르세요.</p>
      <div class="cast-buttons"><button type="button" class="btn btn-secondary" data-mode-edit>시나리오 고치기</button><button type="button" class="btn btn-secondary" data-mode-cancel>그만두기</button></div></div>`;
  }

  function render() {
    const live = getLive();
    const mode = modeOf(live);
    if (told !== mode) { told = mode; onMode(mode); }
    root.innerHTML = `<h4>지금 게임 방식</h4>
      ${mode ? '' : '<p class="omen-box" role="status">사이트에 나가 있는 방식을 확인하지 못했습니다. 인터넷 연결을 살펴본 뒤 다시 확인해 주세요. <button type="button" class="pill-btn" data-mode-again>다시 확인</button></p>'}
      <div class="mode-list">${Object.entries(MODES).map(([id, [name, about]]) => `<div class="mode-card ${id === mode ? 'is-on' : ''}" ${id === mode ? 'aria-current="true"' : ''}>
        <span class="mode-mark" aria-hidden="true">${id === mode ? '✓' : ''}</span>
        <div><strong>${name}</strong>${id === mode ? ' <b class="cast-state same">지금 사용 중</b>' : ''}<p>${about}</p>${id === 'fixed' && mode === 'fixed' ? `<p>버전 ${live.version} · ${outlineOf(live.scenario)}${live.publishedAt ? ` · ${when(live.publishedAt)}에 올림` : ''}</p>` : ''}
        ${mode && id !== mode && !choosing ? `<div class="cast-buttons"><button type="button" class="pill-btn" data-mode-to="${id}" ${busy ? 'disabled' : ''}>${busy || (id === 'free' ? '자유 모험으로 돌아가기' : '고정 시나리오로 바꾸기')}</button></div>` : ''}</div></div>`).join('')}</div>
      ${choosing ? choiceHtml() : ''}
      <p class="field-help">바꾸면 새로 시작하는 사람부터 적용됩니다. 이미 하던 사람은 시작한 방식 그대로 이어집니다.</p>`;
  }

  async function run(words, job) {
    busy = words;
    render();
    try { await job(); } catch (err) { toast(err.message); }
    busy = '';
    render();
  }

  root.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || busy) return;
    const { dataset: d } = button;
    if ('modeAgain' in d) await run('확인하는 중', reload);
    else if ('modeCancel' in d) { choosing = null; render(); }
    else if ('modeEdit' in d) { choosing = null; render(); onEdit(); }
    else if (d.modeTo && !getUser()) await run('로그인하는 중', async () => { await signIn(); toast('로그인했습니다. 한 번 더 눌러 주세요.'); });
    else if (d.modeTo === 'free') await run('바꾸는 중', async () => { await getEditor().takeDown(); await reload(); });
    else if (d.modeTo === 'fixed') await run('불러오는 중', async () => { const versions = await getEditor().versions(); if (versions) choosing = { versions }; });
    else if (d.modeUse) {
      const { versions } = choosing;
      await run('바꾸는 중', async () => {
        await (d.modeUse === 'draft' ? getEditor().publish() : getEditor().publishVersion(versions.find(v => String(v.version) === d.modeUse)));
        await reload(); // another device may have been first
      });
      if (modeOf(getLive()) === 'fixed') { choosing = null; render(); }
    }
  });

  return { render };
}
