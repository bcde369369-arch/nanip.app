// Heart Calc: what one use of an ability comes to, for a chosen art, 성, body and form. For the writer's engine page.
// It has no rules of its own: it sets up a small game and asks the rules that the real game asks.
import { getStatMod } from './gameBrain.js';
import { successChance } from './contest.js?v=1.123.0';
import { SHAPES } from './matchup.js?v=1.2.0';
import { ENERGIES, SOURCE_FITS } from './affinity.js?v=1.4.0';
import { fitOf, FORMS, formsOf, payOf, pressOf } from './forms.js?v=1.39.0';
import { ART_GRADES, HEART_ARTS } from './heartArts.js?v=1.7.0';
import { limitOf, rulesOf, savingNow, setBeyond, severityOf, stageOf, strainOf, vesselOf } from './heartRules.js?v=1.25.0';
import { SOUL_RANKS } from './soulEngine.js?v=1.9.0';
import { canChange, CHANGES, eatOf } from './heartDepths.js?v=1.2.0';
import { LOADS } from './pour.js?v=1.1.0';
import { getSkillBonus } from './skillBrain.js?v=1.4.0';

const clamp = (value, low, high) => Math.min(high, Math.max(low, Math.round(Number(value) || 0)));

/** The art in the middle of its grade, for when only a grade is chosen. */
export function typicalArt(grade) {
  const list = HEART_ARTS.filter(a => a.grade === grade).sort((a, b) => a.saving - b.saving || a.growth - b.growth);
  return list[Math.floor(list.length / 2)] || null;
}

export const DEFAULTS = { artId: null, n: 1, stored: 0, vit: 12, change: '', energy: '', key: '', foe: '', form: 0, load: 'once', uses: 0, rank: 'middle', level: 1, stat: 14, dc: 13, mp: 80, maxMp: 100 };

/** Brings what was typed into what the game allows. */
export function tidy(input) {
  const given = { ...DEFAULTS, ...input };
  const art = HEART_ARTS.find(a => a.id === given.artId) || null;
  const change = canChange(art) && CHANGES[given.change] ? given.change : '';
  const limit = art && limitOf(art) && limitOf(art) * (change ? 2 : 1);
  const maxMp = clamp(given.maxMp, 20, 500);
  return {
    artId: art?.id || null, n: art ? clamp(given.n, 1, art.stages) : 1, stored: art ? clamp(given.stored, 0, limit ? limit * 1.5 : 1e6) : 0,
    change, vit: clamp(given.vit, 1, 20), form: clamp(given.form, 0, FORMS.length - 1), foe: SHAPES[given.foe] || given.foe === 'thin' ? given.foe : '', energy: ENERGIES[given.energy] ? given.energy : '', key: Object.values(SOURCE_FITS).flat().includes(given.key) ? given.key : '', load: LOADS[given.load] ? given.load : 'once', uses: clamp(given.uses, 0, 99), rank: SOUL_RANKS.some(r => r.id === given.rank) ? given.rank : DEFAULTS.rank,
    level: clamp(given.level, 1, 5), stat: clamp(given.stat, 1, 20), dc: clamp(given.dc, 5, 25), maxMp, mp: clamp(given.mp, 0, maxMp)
  };
}

function smallGame(given) {
  const rank = SOUL_RANKS.find(r => r.id === given.rank);
  const skill = { id: 'gift', soul: true, gift: true, kind: 'martial', name: '바람 검기', desc: '', path: given.energy, stat: given.key, rank: rank.id, bonus: rank.bonus, level: given.level, formUses: FORMS.map(() => given.uses), mpCost: rank.mp, price: {} };
  const hearts = { main: given.artId, known: given.artId ? [given.artId] : [], used: 0, taken: 0, grown: 0, taught: [], tries: 0, stored: given.stored, forms: FORMS.length, stages: given.artId ? { [given.artId]: { n: given.n, points: 0 } } : {}, changes: given.change ? { [given.artId]: [given.change] } : {} };
  const state = { stats: { VIT: given.vit }, hp: 100, maxHp: 100, mp: given.mp, maxMp: given.maxMp, skills: [skill], log: [], story: { open: { event: given.foe ? { foe: {}, ...(given.foe === 'thin' ? { thin: true } : { shape: given.foe }) } : null, hours: 0 }, hearts } };
  return { skill, state: setBeyond(state, true) };
}

/**
 * One use: { given, art, form, chance, bonus, parts: [{ label, by }], cost, uses, saving, fill, growth, strain, backlash, severity, vessel, isOpen, canPay, isHollow, fit }.
 * `isOpen`: this 성 opens the form. A form that is not open is reckoned as one kept from a deeper art.
 */
export function reckon(input) {
  const given = tidy(input);
  const { state, skill } = smallGame(given);
  const art = HEART_ARTS.find(a => a.id === given.artId) || null;
  const form = formsOf(state).open[given.form];
  const meta = { skillId: skill.id, form: given.form, load: given.load };
  const parts = [{ label: '능력치', by: getStatMod(given.stat) }, { label: '이능력', by: getSkillBonus(skill) }, ...pressOf(state, meta)];
  const bonus = parts.reduce((sum, p) => sum + p.by, 0);
  const { cost, canUse, isHollow } = payOf(state, skill, form, given.load);
  const vessel = vesselOf(state);
  const rules = art && rulesOf(art, stageOf(state, art).n);
  return {
    given, art, form, bonus, parts: parts.filter(p => p.by), chance: successChance(bonus, given.dc), cost, canPay: canUse, isHollow, uses: cost ? Math.floor(given.mp / cost) : 0,
    saving: art ? savingNow(state, art) : 0, eat: eatOf(given.rank, art), fill: rules && { when: rules.fill, amount: rules.amount }, price: rules && { every: rules.every, words: rules.price },
    strain: strainOf(state, cost)?.chance || 0, backlash: vessel?.risk || 0, fit: fitOf(state, skill, given.form), severity: vessel?.over ? severityOf(vessel.over) : null, vessel, isOpen: !form.isShallow
  };
}

/** The danger with just enough 공력 left for one use. */
const strainAtEdge = input => reckon({ ...input, mp: reckon(input).cost }).strain;

/** What each grade can be: read from the rules, never written down twice. */
export function gradeTable() {
  return [null, ...Object.keys(ART_GRADES)].map(grade => {
    if (!grade) { const r = reckon({}); return { grade: null, name: '심법 없음', stages: null, limit: 0, saving: [0, 0], strength: [press(r), press(r)], vit: null, strain: strainAtEdge({}), forms: 1 }; }
    const arts = HEART_ARTS.filter(a => a.grade === grade);
    const savings = arts.map(a => a.saving);
    const limits = arts.map(limitOf);
    const { id: artId, stages } = arts[0];
    const { vit } = rulesOf(arts[0]);
    const first = reckon({ artId, n: 1, vit });
    const last = reckon({ artId, n: stages, vit });
    return { grade, name: ART_GRADES[grade].name, stages, limit: limits.includes(null) ? null : [Math.min(...limits), Math.max(...limits)], saving: [Math.min(...savings), Math.max(...savings)], strength: [press(first), press(last)], vit, strain: strainAtEdge({ artId, n: stages, vit }), forms: FORMS.filter(f => f.from <= stages).length };
  });
}
const press = r => r.parts.filter(p => p.label.startsWith('심법')).reduce((sum, p) => sum + p.by, 0);

/** The danger past the limit, with a body strong enough. */
export function overTable() {
  const art = typicalArt('low');
  return [5, 15, 25, 35, 45, 50].map(percent => {
    const r = reckon({ artId: art.id, n: art.stages, vit: 20, stored: limitOf(art) * (1 + percent / 100) });
    return { percent, by: r.vessel.by, risk: r.backlash, severity: r.severity };
  });
}
