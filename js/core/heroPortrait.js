// Which picture of the hero stands in the status panel. Wounds show first, then the way the world has seen him go.
import { calledNow } from './earthWar.js?v=1.5.0';

/** At or below these parts of the full health. */
export const WOUNDS = { FADING: 0.2, HURT: 0.5 };
export const PORTRAITS = {
  calm: { now: '아직 이름 없는 아버지', alt: '느슨한 넥타이에 양복을 입은 윤대성' },
  hurt: { now: '다쳤다', alt: '얼굴이 긁히고 양복이 찢어진 윤대성' },
  fading: { now: '쓰러지기 직전', alt: '이마에 붕대를 감고 고개를 떨군 윤대성' },
  savior: { now: '구원자의 얼굴', alt: '새벽빛 속에서 낡은 목도리를 두르고 옅게 웃는 윤대성' },
  conqueror: { now: '정복자의 얼굴', alt: '커다란 그림자를 등지고 차갑게 내려다보는 윤대성' },
  watcher: { now: '방관자의 얼굴', alt: '비 내리는 창가에서 얼굴 반쪽이 그늘에 가린 윤대성' }
};

/** { id, src, alt, now, called } for a game on the open earth, or null: only there is the hero always the same man. */
export function portraitOf(state) {
  const open = state?.story?.open;
  if (!open) return null;
  const called = calledNow(open.war);
  const health = state.hp / (state.maxHp || 100);
  const id = health <= WOUNDS.FADING ? 'fading' : health <= WOUNDS.HURT ? 'hurt' : called?.way || 'calm';
  return { id, src: `/assets/hero/${id}.webp?v=1`, ...PORTRAITS[id], called: called?.name || '' };
}
