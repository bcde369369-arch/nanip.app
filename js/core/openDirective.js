// Tells the AI how to write one turn of the open world: where, who, what is known, what just happened, and what may be added.
import { SECTS } from './sectStory.js?v=1.3.0';
import { frontOf } from './warFigures.js?v=1.3.0';
import { SCHOOLS, schoolLine } from './nineSchools.js?v=1.15.0';
import { SEAL_HOUSES, sealLine } from './sealHouses.js?v=1.17.0';
import { STRONG_HOUSES, strongLine } from './strongHouses.js?v=1.3.0';
import { DARK_HOUSES, darkLine } from './bloodCold.js?v=1.2.0';
import { mindLine } from './factionMind.js?v=1.3.0';
import { CLANS, huntIn } from './fiveClans.js?v=1.6.0';
import { rulerHere } from './powerMap.js?v=1.102.0';
import { chaebolStatus, countryOf, houseOf } from './chaebol.js?v=1.9.0';
import { lifeWords } from './livingPeople.js?v=1.9.0';
import { PEOPLE } from './earthStory.js?v=1.7.0';
import { STORY_PATHS } from './storyArc.js?v=1.143.0';
import { formDirective } from './forms.js?v=1.39.0';
import { colorWords } from './coloring.js?v=1.11.0';
import { carvingWords } from './carving.js?v=1.20.0';
import { ventureDirective } from './venture.js?v=1.29.0';
import { intrigueDirective } from './intrigue.js?v=1.26.0';
import { huntDirective } from './bookHunt.js?v=1.9.0';
import { tradeDirective } from './bookTrade.js?v=1.7.0';
import { magicDirective } from './magic.js?v=1.8.0';
import { heartDirective } from './heartRules.js?v=1.25.0';
import { sectDirective } from './hiddenSects.js?v=1.9.0';
import { groupDirective } from './ownHouse.js?v=1.23.0';
import { leagueDirective } from './sectLeague.js?v=1.11.0';
import { musterDirective } from './sectMuster.js?v=1.12.0';
import { ruleDirective } from './sectRule.js?v=1.14.0';
import { clashDirective } from './sectClash.js?v=1.15.0';
import { guideDirective } from './demonGuide.js?v=1.1.0';
import { rivalDirective } from './demonRivals.js?v=1.2.0';
import { argashDirective } from './argash.js?v=1.0.0';
import { learnedDirective } from './learned.js?v=1.5.0';
import { hourOf, isReal } from './realClock.js?v=1.1.0';
import { bindingDirective } from './soulBinding.js?v=1.49.0';
import { headStatus } from './powerHeads.js?v=1.1.0';
import { beastsIn, named, sentIn, DAUGHTER, applyOpen, openStatus, tiesHere, spotOf, truthOf, factionName } from './openWorld.js?v=1.125.0';

const HOUR_WORDS = ['새벽', '낮', '해 질 녘', '밤'];
const HEAT_WORDS = ['아무도 쫓지 않는다', '몇 사람이 얼굴을 기억한다', '경찰이 이름을 묻고 다닌다', '수배 전단이 붙었다', '여러 나라가 쫓고 있다', '어디를 가도 숨을 곳이 드물다'];
const STYLE = '짧고 담백한 문장. 대사가 아닌 문장은 현재형 ‘~다’로 끝낸다(‘걸었다’가 아니라 ‘걷는다’). 꾸미는 말과 비유를 아끼고 눈에 보이는 물건과 몸짓으로 보여 준다. ‘~하는 듯했다’, ‘일념 하나로’ 같은 익숙한 표현을 쓰지 않는다. 정리하거나 다짐하는 문장으로 끝내지 말고 보이는 장면에서 끝낸다.';

const STYLE_LEFT = '대사가 아닌 문장은 현재형 ‘~다’로 끝낸다(‘걸었다’가 아니라 ‘걷는다’). 나머지는 아래 [문체]의 방식을 따른다. 정리하거나 다짐하는 문장으로 끝내지 말고 보이는 장면에서 끝낸다.';

const FIGHTS = new Set(['fight', 'gate', 'front', 'hunt']);
/** The child is found and stands beside the player. */
export const isChildHere = state => Boolean(state.story.open.found && state.story.open.scene.npcs.includes(DAUGHTER));

/** What kind of scene a turn is, for the style: the main kind first, then what it is mixed with. */
export function sceneKinds(state, verdict, text = '') {
  const { open } = state.story;
  const { event } = open;
  const { type } = verdict.act || {};
  if (verdict.kind === 'final') return ['feeling', 'hook'];
  if (type === 'refuse') return [];
  if (type === 'gate' && !isChildHere(state)) return ['horror', 'battle'];
  if (type === 'event' && event?.type === 'creature' && !isChildHere(state)) return ['battle', 'horror'];
  if (FIGHTS.has(type) || (type === 'event' && event?.foe)) return ['battle', 'hook'];
  if (event?.type === 'reunion') return ['feeling', 'talk'];
  const speaks = type === 'free' && /(묻는다|물어|말을 건|말한다|대화|이야기를 나|인사|[“"])/.test(text);
  if (speaks || ['talk', 'join', 'part', 'band'].includes(type)) return ['talk', 'feeling'];
  if (verdict.fx?.spot || verdict.fx?.made || ['wait', 'free', 'search', 'travel', 'go', 'scene'].includes(type)) {
    if (isChildHere(state) || open.piece !== null) return ['mood', 'method'];
    const { warHere, city, hour } = openStatus(state);
    return warHere ? ['horror', 'mood'] : [0, 3].includes(hour.phaseIndex) || beastsIn(open, city.id).length ? ['mood', 'horror'] : ['mood', 'method'];
  }
  return type === 'rest' ? ['feeling', 'mood'] : ['method', 'mood'];
}

const MASTERS = new Set(['sect', 'sectCore', 'sectKeeper', 'sectOrder', 'sectRise', 'sectLeague', 'clans', 'heir', 'hunter', 'council', 'councilTurn']);
const CROWDS = new Set(['siege', 'feud', 'revolt', 'patrol', 'clash', 'sectMuster', 'chase', 'houseMen', 'ambush']);
/** Whom the player fights in this turn, as the telling of a fight needs it: { id, name, goal, kind, isLasting }, or null. */
export function foeToTell(state, verdict) {
  const { open } = state.story;
  const { event } = open;
  if (event && verdict.act?.type === 'event') {
    const kind = event.type === 'creature' || event.beast ? 'beast' : MASTERS.has(event.type) ? 'master' : CROWDS.has(event.type) ? 'crowd' : 'person';
    return { id: `e-${event.type}-${event.beast || event.title}`, name: event.foe?.name || (kind === 'crowd' ? '상대편' : event.title), goal: event.foe?.goal || '', kind, isLasting: false };
  }
  const npc = state.npcs.find(n => n.id === verdict.act?.who);
  if (npc) return { id: npc.id, name: npc.name, goal: npc.goal || '', kind: SECTS[npc.faction] || CLANS[npc.faction] || SCHOOLS[npc.faction] || SEAL_HOUSES[npc.faction] || STRONG_HOUSES[npc.faction] || DARK_HOUSES[npc.faction] ? 'master' : 'person', isLasting: true };
  return verdict.act?.type === 'front' ? { id: 'front', name: '상대편', goal: '', kind: 'crowd', isLasting: false } : null;
}

const trustWords = trust => (trust >= 75 ? '깊이 믿는다' : trust >= 50 ? '믿는 편이다' : trust >= 25 ? '아직 잘 모른다' : '경계한다');

function personLine(state, npc) {
  const memory = state.story.open.mem[npc.id] || [];
  const life = lifeWords(state.story.open, npc);
  const lately = life && [life.mood, life.sign, life.now].filter(Boolean).join('. ');
  return `- ${npc.name}: ${npc.role}. 말투: ${npc.voice}. 바라는 것: ${npc.goal}.${npc.about ? ` 어떤 사람: ${npc.about}` : ''}${npc.skill ? ` 할 수 있는 것: ${npc.skill}` : ''}${lately ? ` 요즘: ${lately}. 말로 설명하지 말고 태도와 손짓에 배어 나오게 한다.` : ''}${npc.guest && tiesHere(state, npc).length ? ` 아는 사람: ${tiesHere(state, npc).map(t => `${t.npc.name}(${t.label}${t.npc.isAlive ? '' : ', 죽었다'})`).join(', ')}. 이 관계에 맞게 말하고 움직인다. ‘배신할 사람’이나 ‘속이고 있는 상대’는 아직 아무도 모르니 작은 낌새로만 보인다.` : ''}${npc.lived ? ` 꿈에서 본 듯 희미하게 남은 다른 날의 기억: ${npc.lived.lines.join(' / ')}. 까닭은 모르지만 주인공이 낯익다.${npc.lived.bond === 'friend' ? ' 왠지 마음이 놓인다.' : npc.lived.bond === 'foe' ? ' 왠지 꺼림칙하다.' : ''}${npc.lived.dead ? ' 제가 죽는 꿈을 꾼 적이 있다.' : ''} 이 세계에서 실제로 있었던 일처럼 말하지 않고, 낯익은 느낌으로만 드러낸다.` : ''}${npc.young ? ' 미성년자다. 성적으로 그리거나 다치게 그리지 않는다.' : ''} 주인공을 ${trustWords(npc.trust)}.${memory.length ? ` 기억하는 일: ${memory.slice(-3).join(' / ')}` : ' 처음 만났거나 아직 나눈 일이 없다.'}`;
}

/** Whether this turn takes the player to a place that has not been told yet. */
export function placeToTell(state, verdict) {
  const { open } = state.story;
  const id = verdict.fx.made ? verdict.fx.made.id : verdict.fx.spot;
  if (!id || open.descs[id] || open.seen.includes(id)) return null;
  const spot = verdict.fx.made || spotOf(open, id);
  return { name: spot.name, isMade: Boolean(verdict.fx.made) };
}

/** What has become of people while the player was elsewhere. */
function livesLine(state) {
  const { open } = state.story;
  const gone = state.npcs.filter(n => open.met.includes(n.id) && lifeWords(open, n)?.now).map(n => `${n.name} — ${lifeWords(open, n).now}`);
  return gone.length ? `주인공이 없는 사이에도 사람들은 살아간다. 지금까지 일어난 일(바꾸거나 되돌리지 마라. 죽은 사람과 사라진 사람은 나오지 않는다): ${gone.slice(-6).join(' / ')}` : '';
}

/** How the powers stand, so that nobody speaks of a fallen one as if it stood. */
function powersLine(state) {
  const { powers, isOutside, city } = openStatus(state);
  const list = powers.filter(f => f.now);
  const ruler = isOutside && rulerHere(state, city.country);
  const here = ruler ? `이 나라에서 가장 힘이 센 세력은 ${ruler}이다(거리의 표식이나 사람들의 말로만 비친다).` : '';
  return here || list.length ? [here, list.length ? `세력의 판세(어긋나게 쓰지 마라. 이 장면과 이어질 때만 거리의 표식, 사람들의 말에 비친다): ${list.slice(0, 7).map(f => `${f.name} — ${f.now}`).join(' / ')}` : ''].filter(Boolean).join('\n') : '';
}

/** The great houses of money: only what this place needs, so that the AI does not make up another owner. */
function houseLine(state) {
  const { open } = state.story;
  const { isOutside, city } = openStatus(state);
  if (!isOutside || !open.chaebol) return '';
  const list = chaebolStatus(open);
  const here = list.filter(h => h.city === city.id);
  const isHome = h => h.country === countryOf(city.id);
  const nameOf = id => list.find(h => h.id === id).name;
  const busy = list.filter(h => /다툼|쓰러졌다|인수|끊겼다/.test(h.now)).filter(h => isHome(h) || !h.small).sort((x, y) => isHome(y) - isHome(x)).slice(0, 3);
  return [
    ...here.map(h => `이 도시에는 ${h.name}의 본사가 있다(${h.trade}). ${h.about} ${h.gone ? `지금은 무너져 ${nameOf(h.gone.by)}의 것이 되었다.` : `지금: ${h.now}. 총수 ${h.head}.`} 간판, 직원, 소문으로만 비친다.`),
    busy.length || here.length ? `재벌들의 사정(누가 무엇을 사고 누가 무너지는지는 시스템이 정한다. 지어내지 마라. 뉴스나 사람들의 말로만 짧게 비친다): ${busy.map(h => `${h.name} — ${h.now}`).join(' / ') || '큰 다툼은 없다'}` : ''
  ].filter(Boolean).join('\n');
}

/** What the author sent to this city. */
function castLine(state) {
  const { open } = state.story;
  const { city } = openStatus(state);
  const beasts = beastsIn(open, city.id);
  const ringed = huntIn(open, city.id);
  const sent = open.event ? [] : sentIn(open, city.id).filter(e => e.city);
  const near = (open.cast?.factions || []).filter(f => f.spot.startsWith(`${city.id}:`));
  return [
    schoolLine(state, city.id),
    sealLine(state, city.id),
    strongLine(state, city.id),
    darkLine(state),
    mindLine(state, spotOf(state.story.open, state.story.open.spot)?.faction, id => factionName(state.story.open, id)),
    ringed ? `‘${ringed.name}’ 둘레에 여섯 가문의 천막이 섰다: ${Object.keys(ringed.in).map(id => `${CLANS[id].name}(짐승을 ${CLANS[id].aim})`).join(', ')}. 누구의 뜻대로 되는지는 시스템이 정한다. 멀리 보이는 천막과 사람들의 말로만 쓴다.` : '',
    beasts.length && !open.event ? `이 도시에 괴수가 나타났다는 소문이 돈다: ${beasts.map(b => `${b.name}(${b.lord ? '이 도시를 제 것으로 삼은 거대한 괴수. ' : b.won ? '주인공과 마주친 적이 있고 주인공을 기억하는 괴수. ' : ''}${b.look.slice(0, 80)})`).join(' / ')}. 소문과 흔적까지만 쓰고 직접 마주치게 하지는 마라.` : '',
    sent.length ? `이 도시에서 벌어지는 일(소문으로만 들린다. 현장에 가거나 해결되게 하지는 마라): ${sent.slice(0, 2).map(e => `${e.name} — ${e.news || e.text.slice(0, 80)}`).join(' / ')}` : '',
    near.length ? `이 도시에 자리 잡은 세력: ${near.map(f => `${f.name} — ${f.about.slice(0, 120)}`).join(' / ')}` : ''
  ].filter(Boolean).join('\n');
}

/** The invasion as far as this scene needs it, and what people call the player. */
function warLine(state) {
  const { war, warHere, city } = openStatus(state);
  if (!war) return '';
  const race = warHere && war.races.find(r => r.name === warHere.race);
  const front = frontOf(state.story.open, city.id);
  const { powers } = state.story.open;
  const heads = headStatus(state.story.open, id => powers?.f[id] && !powers.f[id].gone).filter(h => !h.isEmpty && (h.id !== truthOf(state.story.open).faction || state.story.open.settled)).map(h => `${h.role} ${h.name}`);
  return [
    `게이트 너머의 네 무리가 지구의 도시를 빼앗고 있다. 지금까지 ${war.held.length}곳이 넘어갔다. 어느 도시가 공격받거나 넘어갔는지는 시스템이 정하니 새로 지어내지 마라.`,
    race && warHere.state === 'siege' ? `${city.name}은(는) 지금 ${race.name}의 공격을 받고 있다. ${race.about} 사이렌, 짐을 싸는 사람, 모래주머니가 배경에 보인다. 아직 도시가 넘어가거나 지켜진 것은 아니다.` : '',
    race && warHere.rise ? `${city.name}의 사람들이 지금 ${race.name}에 맞서 봉기했다. 거리에 불이 켜져 있다. 아직 끝나지 않았다.` : race && warHere.state === 'held' ? `${city.name}은(는) ${race.name}이(가) 차지한 도시다. ${race.about} 점령당한 도시의 일상을 그린다.` : '',
    heads.length ? `지금 세력의 우두머리: ${heads.join(', ')}. 누가 죽고 누가 그 자리에 앉는지는 시스템이 정한다. 이들을 죽이거나 바꾸지 마라.` : '',
    front ? `이 도시를 두고 싸우는 두 사람의 이름은 정해져 있다. 지키는 쪽: ${front.cap.role} ${front.cap.name}. 쳐들어온 쪽의 선봉장: ${front.champ.name}.${front.avenger ? ` ${front.avenger.name}: ${front.avenger.tie}, 선봉장에게 복수하러 왔다.` : ''} 이들의 생사는 시스템이 정하니 죽이거나 살리지 마라.` : '',
    war.called ? `세상은 주인공을 ${named(war.called)} 부른다(${war.called.label}). 처음 보는 사람도 소문으로 안다. ${{ savior: '반기거나 기대한다.', conqueror: '두려워하거나 잘 보이려 한다.', watcher: '기대하지 않는다.' }[war.called.way]} 서술자는 그 길을 칭찬하거나 나무라지 않는다.` : '주인공이 세상을 지킬지, 가질지, 지켜보기만 할지는 아직 정해지지 않았다. 서술자가 권하거나 나무라지 마라.'
  ].filter(Boolean).join(' ');
}

/** Who is where this turn ends: on the way to another place, the people there. */
export function peopleAt(world, state, verdict) {
  let after = state;
  if (verdict.fx?.spot || verdict.fx?.made) { after = structuredClone(state); applyOpen(after, world, verdict, null, STORY_PATHS); }
  return after.story.open.scene.npcs.map(id => after.npcs.find(n => n.id === id)).filter(n => n && n.isAlive !== false && n.id !== DAUGHTER);
}

export function openDirective(world, state, verdict, choiceMeta) {
  const { open } = state.story;
  const base = [
    '\n[이야기 진행 규칙 — 반드시 지킬 것]',
    `주인공은 ${state.playerName}이다. ${world.story.about} 서술에서는 이름 대신 ‘당신’이라고만 부르고 ‘주인공’이라는 말은 쓰지 않는다.`,
    '무대는 하룻밤 사이 하늘이 갈라지고 게이트가 열린 지금의 지구다. 무공, 마법, 이세계 종족이 나타났다. 나라와 도시는 실제 이름을 쓰되 실제로 살아 있는 사람, 실제 회사·학교·종교 단체의 이름은 쓰지 않는다.',
    '수정이는 열한 살 아이다. 어떤 경우에도 성적으로 그리거나 다치게 그리지 않는다. 가족의 정만 그린다.',
    '사람마다 적힌 말투를 그대로 지킨다. 사투리라고 적힌 사람만 사투리를 쓰고, 나머지는 표준어로 말한다.',
    `문체: ${world.hasStyle ? STYLE_LEFT : STYLE}`
  ];
  const souls = bindingDirective(state, choiceMeta?.skillId);
  if (souls) base.push(souls);
  base.push([argashDirective(state), rivalDirective(state), learnedDirective(state), heartDirective(state), magicDirective(state), tradeDirective(state), huntDirective(state), intrigueDirective(state), ventureDirective(state), groupDirective(state), sectDirective(state), clashDirective(state), ruleDirective(state), musterDirective(state), leagueDirective(state), carvingWords(state), colorWords(state), formDirective(state, choiceMeta)].filter(Boolean).join('\n'));
  if (verdict.kind === 'final') {
    return [...base, `이번에 이야기가 끝난다. 결말은 ‘${verdict.ending.title}’로 정해졌다. 다음을 뼈대로 여운 있게 쓰고 다른 결말로 바꾸지 마라:\n${verdict.ending.text}`, '다른 사람들과 세상의 뒷이야기는 시스템이 이어서 보여 준다. 미리 쓰지 마라. "ideas"와 "people"은 빈 배열로 둔다.'].join('\n');
  }

  // On the way to another place, the people there are the ones to write about
  const moved = verdict.fx.spot || verdict.fx.made ? structuredClone(state) : null;
  if (moved) applyOpen(moved, world, verdict, null, STORY_PATHS);
  const after = moved || state;
  const status = openStatus(after);
  const present = after.story.open.scene.npcs;
  const here = state.npcs.concat(after.npcs.filter(n => !state.npcs.some(s => s.id === n.id))).filter(n => present.includes(n.id));
  const daughter = open.found && here.some(n => n.id === DAUGHTER);
  const with_ = status.companions.map(n => n.name);
  const absent = PEOPLE.filter(p => !present.includes(p.id) && open.met.includes(p.id)).map(p => p.name);
  const place = placeToTell(state, verdict);
  const { act, fx } = verdict;
  const lines = [
    moved ? `떠난 곳: ${spotOf(open, open.spot).name}. 아래는 도착한 곳이다. 가는 길은 짧게 쓰고 도착한 곳을 길게 쓴다.` : '',
    `지금: ${status.hour.day}일째 ${HOUR_WORDS[status.hour.phaseIndex]}. ${status.country} ${status.city.name}, ${status.place}.${open.piece !== null ? '' : ` 이 나라: ${status.situation.name}. ${status.situation.text}`}`,
    isReal(open) ? `시각은 ${hourOf(open.hours)}시이다. 낮과 밤은 이 시각에 맞춘다. 결과에 적혀 있지 않으면 몇 시간이 지났다거나 날이 바뀌었다고 쓰지 마라.` : '',
    warLine(after),
    `주인공이 좇는 것: ${status.lead.text}. 주인공은 자유롭다. 다른 일을 해도 막거나 나무라지 말고 그 일을 진지하게 그린다.`,
    `이 자리에 있는 사람:\n${here.filter(n => n.id !== DAUGHTER).map(n => personLine(state, n)).join('\n') || '- 이름 있는 사람은 없다'}${with_.length ? `\n이 가운데 ${with_.join(', ')}은(는) 주인공과 함께 다니는 동료다. 말없이 사라지게 하지 말고 한 번은 움직이거나 말하게 한다.` : ''}`,
    daughter ? '수정이도 곁에 있다. 말투: 씩씩하고 엉뚱하다. “아빠, 나 열한 살이야.” 무서우면 말이 많아진다.' : '수정이는 아직 찾지 못했다. 모습도 목소리도 나오지 않는다.',
    absent.length ? `아는 사이지만 여기 없는 사람: ${absent.join(', ')}. 전화나 회상이 아니면 등장시키지 마라.` : '',
    open.event?.foe ? `앞을 막아선 이: ${open.event.foe.name}(${open.event.foe.role}). 말투: ${open.event.foe.voice}. 상황: ${open.event.text}` : open.event ? `지금 벌어지는 일: ${open.event.text}` : '',
    status.clues.length ? `주인공이 지금까지 알아낸 것(어긋나는 말을 쓰지 마라):\n${status.clues.map(c => `- ${c.text}`).join('\n')}` : '주인공은 수정이에게 무슨 일이 있었는지 아직 아무것도 모른다.',
    open.settled ? `수정이를 데려간 일은 끝났다. 진실: ${truthOf(open).truth}` : '아직 밝혀지지 않은 진실이 더 있다. 짐작해서 쓰거나 암시하거나 새 단서를 지어내지 마라. 누가 데려갔는지도 위에 적힌 것까지만 쓴다.',
    `쫓기는 정도: ${HEAT_WORDS[open.heat]}. 주머니 사정: ${state.gold < 10 ? '거의 빈손이다' : state.gold < 80 ? '넉넉하지 않다' : '당분간 버틸 만하다'}.`,
    open.deeds.length ? `세상에 알려진 주인공의 일: ${open.deeds.slice(-3).map(d => d.text).join(' / ')}` : '',
    castLine(after),
    livesLine(after),
    powersLine(after),
    houseLine(after),
    open.guests?.factions.length ? `이 세계에는 이런 세력도 있다(이 장면과 이어질 때만 쓴다): ${open.guests.factions.map(f => `${f.name} — ${f.about.slice(0, 120)}`).join(' / ')}` : '',
    open.news.length ? `요즘 뉴스: ${open.news.slice(0, 2).map(n => n.text).join(' / ')}` : '',
    open.log.length ? `지금까지 겪은 일(이어서 써라):\n${open.log.slice(-7).map((h, i) => `${i + 1}. ${h.at} — ${h.did}${h.ok === null ? '' : h.ok ? ' → 해냈다' : ' → 실패했다'}. ${h.result}`).join('\n')}` : '',
    world.story.plan?.first?.demon ? guideDirective(world.story.plan.first.name, open.piece !== null) : open.piece !== null ? `주인공은 아직 땅 밑에 있다. 머릿속 음성(${world.story.voiceName})은 몸이 없고 주인공에게만 들린다. 그 말은 『 』 안에 쓴다. 말투: ${world.story.voice.voice}.` : '머릿속 음성은 꼭 필요할 때가 아니면 말하지 않는다. 말하면 『 』 안에 짧게 쓴다.',
    `\n[이번에 일어난 일] 주인공의 행동: ${verdict.did}\n${verdict.act?.type === 'aside' ? `주인공이 싸움이나 시도 없이 말을 걸거나 둘러보았다. 물은 것에 맞게 첫 하인이 제 성격대로 대답한다. 모르는 일은 모른다고 하거나 딴청을 부린다. 앞에 놓인 것은 풀리지 않고 자리도 옮기지 않는다. 새 사실이나 새 위험을 만들지 마라. 지금 있는 곳: ${open.event?.title || ''} — ${(open.event?.text || '').slice(-260)}` : `결과(뜻을 바꾸지 말고 장면으로 펼친다): ${verdict.tell}`}`,
    verdict.rolled ? '' : '이번 행동은 막는 것이 없는 보통의 일이다. 싸움이나 새 위기를 만들지 말고, 말과 작은 뒤집힘으로 읽는 맛을 낸다.',
    verdict.reveal ? '위 결과에 적힌 사실은 이번에 밝혀진다. 하나도 빠뜨리지 말고, 어떻게 알게 되었는지 장면으로 보여 준다. 그보다 더 밝히지는 마라.' : act.type === 'talk' ? '이 대화로 수정이의 일에 대한 새 사실이 나오지는 않는다. 그 사람의 사연과 요즘 세상 이야기를 나눈다.' : '',
    fx.event ? `장면 끝에 새 일이 벌어진다. 시스템이 바로 이어서 보여 주므로 ${fx.event.type === 'reunion' ? '수정이를 만나는 순간은 쓰지 말고, 문 앞에 닿는 데서 멈춘다' : '그 일은 쓰지 말고 바로 앞에서 멈춘다'}.${fx.event.type === 'sent' ? ` 바로 이어질 모습: “${fx.event.text.slice(0, 260)}” 가는 길만 짧게 쓰고, 이 모습을 미리 쓰거나 이와 다른 모습을 지어내지 마라.` : ''}` : '',
    place ? `처음 와 보는 곳이다(${place.name}). "place"에 이곳이 어떤 곳인지 두 문장으로 적는다. 다시 왔을 때도 그대로일 것만 적는다. 이 도시와 나라에 어울리는 실제 같은 모습에 달라진 세상의 흔적을 하나 넣는다.` : '',
    fx.event || open.event ? '"people"과 "ideas"는 빈 배열로 둔다.' : [
      '장면에 새 사람이 나와 말하거나 주인공을 상대하면(가게 주인, 직원, 손님) 이름표, 간판, 소개, 남이 부르는 소리로 이름이 드러나게 쓰고 "people"에 한 명 적는다. 그 사람은 다음에 와도 이곳에 있다. 이미 이야기할 사람이 있으면 새로 만들지 않는다. 실제 인물의 이름은 쓰지 않는다. 이름은 이 나라 사람답게 짓는다.',
      '"ideas"에는 이 장면에서 이어서 해 볼 만한 서로 다른 행동을 셋 적는다. 방금 쓴 장면의 물건과 사람을 쓰고, 한 문장 20~60자, ‘~한다.’로 끝낸다. 결과나 숨은 사실을 미리 말하지 마라. "path"는 angel(지키고 돕는다), demon(힘으로 빼앗고 부순다), human(말하고 손잡는다), watcher(숨고 지켜본다) 가운데 하나다.'
    ].join('\n'),
    '수정이를 찾거나, 큰 적을 만나거나, 다른 도시로 옮겨 가는 일은 시스템이 정한다. 위에 적힌 만큼만 움직인다.'
  ];
  return [...base, ...lines.filter(Boolean)].join('\n');
}
