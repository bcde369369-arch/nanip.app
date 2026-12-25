// Close call: an action that fails by a hair can still be won, for a price the player chooses.
import { getScene } from './storyArc.js?v=1.9.0';

const HAIR = 2; // Points short of the target

export const PRICES = {
  hp: { label: '체력 25를 내준다', cost: 25, name: '체력', text: '몸이 부서지는 것을 감수했다' },
  bond: { label: '서아와의 유대 6을 내준다', cost: 6, name: '서아와의 유대', text: '딸과 함께한 기억 하나를 내려놓았다' },
  stability: { label: '세계 안정 6을 내준다', cost: 6, name: '세계 안정', text: '도시가 그 대가를 대신 치르게 했다' }
};

const heldBy = (state, kind) => (kind === 'hp' ? state : state.story);

/** Prices the player can still pay for this roll, or [] when there is nothing to decide. */
export function openPrices(world, state, meta, roll) {
  if (!world.story || !state.story?.contests || roll.outcome !== 'fail') return [];
  if (!meta?.path || meta.tag === 'explore' || getScene(world, state.story).isFinale) return [];
  const short = roll.contest ? -roll.contest.margin : roll.dc - roll.total;
  if (short > HAIR) return [];
  // The price itself never kills, and nobody can pay with what is not there
  return Object.keys(PRICES).filter(kind => heldBy(state, kind)[kind] >= PRICES[kind].cost + (kind === 'hp' ? 1 : 0));
}

export const payFor = (roll, kind) => ({ ...roll, outcome: 'success', outcomeLabel: '대가를 치른 성공', price: kind });

/** Takes the price when the turn is recorded. Changes the given state; returns badges. */
export function settlePrice(state, roll) {
  const price = PRICES[roll?.price];
  if (!price) return [];
  const holder = heldBy(state, roll.price);
  holder[roll.price] = Math.max(roll.price === 'hp' ? 1 : 0, holder[roll.price] - price.cost);
  return [{ label: `치른 대가: ${price.name} -${price.cost}`, kind: 'neg' }];
}

export const priceDirective = roll => (PRICES[roll?.price] ? `거의 놓칠 뻔했지만 주인공은 ${PRICES[roll.price].text}. 그 덕분에 겨우 해냈다. 무엇을 잃었는지 장면으로 보여 줘라.` : '');
