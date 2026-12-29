// The same scene of the running world for everybody who tries a style: fixed place, people and result.
// Pure: no DOM, no network, no storage.
import { CITIES } from './earthAtlas.js?v=1.1.0';
import { adventureWorld, newOpenGame } from './adventure.js?v=1.128.0';
import { createCampaignState, executeTurnCommit, generateOfflineOutcome, settleGift } from './turnPipeline.js?v=2.142.0';
import { drink } from './soulBinding.js?v=1.49.0';
import { readAct, syncCast, trialAt } from './openWorld.js?v=1.122.1';
import { checkCast } from './worldCast.js?v=1.28.0';

export const TRIALS = { battle: '전투', mood: '분위기', talk: '대화' };

const BUSAN = CITIES.find(c => c.name === '부산').id;
const STAGE = checkCast({
  people: [{ id: 'trialp', name: '도해림', role: '부두의 배 수리공', voice: '무뚝뚝한 존댓말. 말끝을 흐린다', goal: '돌아오지 않는 배를 기다린다', about: '손등에 용접 자국이 있다. 밤마다 부두의 불을 켜 둔다.', side: 'neutral', city: BUSAN }],
  beasts: [{ id: 'trialb', name: '닻을 끄는 것', look: '녹슨 닻을 등에 박은 짐승이 부두 끝에서 몸을 일으킨다. 어깨가 화물차보다 높고, 젖은 비늘 사이로 바닷물이 흐른다.', level: 3, habit: 'press', city: BUSAN }]
}).cast;
const WON = { outcome: 'success', outcomeLabel: '판정 성공', statKey: 'PWR', statName: '무력', d20: 14, modifier: 1, mod: 1, total: 15, dc: 12 };

/** { world, state, text, meta, roll }: everything one turn of the AI needs. */
export function trialScene(base, kind, rng = Math.random) {
  const started = newOpenGame(base, rng);
  const cls = started.origins[0].classes[0];
  const state = settleGift(drink(createCampaignState(started, '', cls, { ...cls.stats }), 'sip', rng), started);
  trialAt(state, BUSAN);
  syncCast(state, STAGE, 'trial');
  const at = (now, text, roll = null) => ({ world: adventureWorld(base, now), state: now, text, meta: readAct(now, text), roll });
  if (kind === 'battle') {
    const hunt = at(state, '닻을 끄는 것을 찾아 부두로 간다.');
    const { state: met } = executeTurnCommit(state, hunt.world, { turnId: 'trial', actionText: hunt.text, roll: null, outcome: generateOfflineOutcome(hunt.world, state, hunt.text, hunt.meta, null), choiceMeta: hunt.meta });
    return at(met, '쇠 갈고리를 움켜쥐고 짐승의 어깨로 뛰어올라 내리친다.', WON);
  }
  if (kind === 'talk') {
    const { open } = state.story;
    const npc = state.npcs.find(n => n.id === 'w-trialp');
    npc.at = open.spot;
    open.scene.npcs = [...new Set([...open.scene.npcs, npc.id])];
    return at(state, '도해림에게 왜 밤마다 불을 켜 두는지 묻는다.');
  }
  return at(state, '불 꺼진 거리를 천천히 걸으며 주위를 둘러본다.');
}
