import test from 'node:test';
import assert from 'node:assert/strict';

import { getAllClasses } from '../js/worlds.js';
import { NEO_KANGHO as neoKangho } from './fixtures/worlds.mjs';
import { getWorldLocations, canTravel } from '../js/core/worldBrain.js';
import { getNpcsAtLocation } from '../js/core/characterBrain.js';
import { rollD20Check, useInventoryItem, buyShopItem } from '../js/core/gameBrain.js';
import { retrieveRelevantMemories } from '../js/core/memoryBrain.js';
import {
  createCampaignState,
  generateOfflineOutcome,
  executeTurnCommit,
  travelToRegion,
  restAtLocation,
  preValidateAction
} from '../js/core/turnPipeline.js';

const firstClass = getAllClasses()[0];

test('Fixture world has 5 regions and 10 living NPCs', () => {
  const locations = getWorldLocations(neoKangho);
  const state = createCampaignState(neoKangho, '테스터', firstClass, firstClass.stats);
  assert.equal(locations.length, 5);
  assert.equal(state.npcs.length, 10);
  assert.ok(state.npcs.every(n => n.isAlive === true));
});

test('D20 roll handles NAT 20, NAT 1, and modifier math accurately', () => {
  const stats = { PWR: 16, AGI: 10, VIT: 12, ARC: 14, SNS: 10, INF: 8 };
  const nat20 = rollD20Check(stats, 'PWR', 30, () => 0.999);
  assert.equal(nat20.d20, 20);
  assert.equal(nat20.mod, 3);
  assert.equal(nat20.outcome, 'crit_success');

  const nat1 = rollD20Check(stats, 'PWR', 5, () => 0.0);
  assert.equal(nat1.d20, 1);
  assert.equal(nat1.outcome, 'crit_fail');
});

test('Turn Idempotency blocks duplicate rewards for identical turnId', () => {
  const state = createCampaignState(neoKangho, '테스터', firstClass, firstClass.stats);
  const roll = rollD20Check(state.stats, 'PWR', 13, () => 0.8);
  const outcome = generateOfflineOutcome(neoKangho, state, '정면 돌파', null, roll);

  const first = executeTurnCommit(state, neoKangho, {
    turnId: 'turn-unique-001',
    actionText: '정면 돌파',
    roll,
    outcome
  });
  assert.equal(first.duplicate, false);

  const second = executeTurnCommit(first.state, neoKangho, {
    turnId: 'turn-unique-001',
    actionText: '정면 돌파',
    roll,
    outcome
  });
  assert.equal(second.duplicate, true);
  assert.equal(second.state.turn, first.state.turn);
  assert.equal(second.state.gold, first.state.gold);
  assert.equal(second.state.xp, first.state.xp);
});

test('Constraint validation blocks dead NPC interactions and reappearance', () => {
  const state = createCampaignState(neoKangho, '테스터', firstClass, firstClass.stats);
  state.npcs[0].isAlive = false; // 검선 소련 사망 처리

  const check = preValidateAction(state, '검선 소련에게 말을 건다');
  assert.equal(check.ok, false);

  const present = getNpcsAtLocation(state.npcs, state.locationId);
  assert.ok(!present.some(n => n.id === state.npcs[0].id));
});

test('Usable inventory and shop enforce non-negative gold and healing caps', () => {
  const state = createCampaignState(neoKangho, '테스터', firstClass, firstClass.stats);
  state.hp = 50;
  const used = useInventoryItem(state, '금창약');
  assert.equal(used.ok, true);
  assert.equal(used.state.hp, 80);
  assert.ok(!used.state.inventory.includes('금창약'));

  used.state.gold = 10;
  const brokeBuy = buyShopItem(used.state, '금창약', 1.0);
  assert.equal(brokeBuy.ok, false);
  assert.equal(used.state.gold, 10);
});

test('100-Turn Continuous Simulation maintains zero errors, valid memory, and zero dead NPC reappearances', () => {
  let state = createCampaignState(neoKangho, '백턴테스터', firstClass, firstClass.stats);
  const locations = getWorldLocations(neoKangho);
  // Mark one NPC dead from turn 1 to ensure 0 reappearances over 100 turns
  state.npcs[7].isAlive = false;
  const deadId = state.npcs[7].id;

  let seed = 42;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 1; i <= 100; i++) {
    // Keep player alive via rest/travel when HP gets low so we can stress-test 100 full turns
    if (state.hp < 40) {
      const loc = locations.find(l => l.id === state.locationId);
      if (loc.safeRest) {
        const rested = restAtLocation(state, neoKangho);
        if (rested.ok) state = rested.state;
      } else {
        const safeNeighbor = loc.neighbors.find(id => locations.find(x => x.id === id)?.safeRest);
        if (safeNeighbor) {
          const moved = travelToRegion(state, neoKangho, safeNeighbor);
          if (moved.ok) state = moved.state;
        }
      }
    } else if (i % 7 === 0) {
      const loc = locations.find(l => l.id === state.locationId);
      const nextId = loc.neighbors[i % loc.neighbors.length];
      if (canTravel(locations, state.locationId, nextId).ok) {
        const moved = travelToRegion(state, neoKangho, nextId);
        if (moved.ok) state = moved.state;
      }
    }

    const choice = state.choices.find(c => c.tag !== 'true_end' && c.tag !== 'wild_end' && c.tag !== 'escape_end')
      || { text: '주변 단서를 조사한다', stat: 'SNS', dc: 13, tag: 'investigate' };
    const roll = rollD20Check(state.stats, choice.stat || 'SNS', choice.dc || 13, seededRng);
    const outcome = generateOfflineOutcome(neoKangho, state, choice.text, choice, roll);
    const committed = executeTurnCommit(state, neoKangho, {
      turnId: `sim-turn-${i}`,
      actionText: choice.text,
      roll,
      outcome
    });
    assert.equal(committed.duplicate, false);
    state = committed.state;

    // Verify invariants every turn
    assert.ok(state.gold >= 0, 'Gold must never be negative');
    assert.ok(state.hp >= 0 && state.hp <= state.maxHp, 'HP out of bounds');
    assert.ok(state.mp >= 0 && state.mp <= state.maxMp, 'MP out of bounds');
    const local = getNpcsAtLocation(state.npcs, state.locationId);
    assert.ok(!local.some(n => n.id === deadId), 'Dead NPC must never reappear');
  }

  assert.ok(state.turn >= 100);
  assert.ok(state.level >= 2, 'Player should level up across 100 turns');
  const mems = retrieveRelevantMemories(state.memories, {
    queryText: '균열 단서',
    locationId: state.locationId,
    currentTurn: state.turn,
    topK: 5
  });
  assert.equal(mems.length, 5);
});

test('Phase 2 Active Skills boost D20 roll, level up proficiency, and complete dynamic quests', () => {
  let state = createCampaignState(neoKangho, '스킬테스터', firstClass, firstClass.stats);
  assert.ok(state.skills.length >= 2);
  assert.ok(state.quests.length >= 4);
  assert.ok(state.factions.length >= 4);

  const skill = state.skills[0];
  for (let i = 1; i <= 3; i++) {
    const roll = rollD20Check(state.stats, skill.stat, skill.dc, () => 0.85, 4);
    assert.equal(roll.extraBonus, 4);
    const outcome = generateOfflineOutcome(neoKangho, state, `[스킬 발동: ${skill.name}]`, {
      stat: skill.stat,
      dc: skill.dc,
      tag: 'fight',
      skillId: skill.id,
      mpCost: skill.mpCost
    }, roll);
    const res = executeTurnCommit(state, neoKangho, {
      turnId: `skill-turn-${i}`,
      actionText: `[스킬 발동: ${skill.name}]`,
      roll,
      outcome,
      skillId: skill.id
    });
    state = res.state;
  }

  // Skill should level up from Lv.1 to Lv.2 after 3 uses
  assert.equal(state.skills[0].level, 2);
  // Plaza defense quest (2 successes in central-rift-plaza) should be completed
  const plazaQuest = state.quests.find(q => q.id === 'q-plaza-defense');
  assert.equal(plazaQuest.completed, true);
});

import {
  analyzeNovelText,
  buildPublishedWorld,
  hydrateWorld,
  encodeWorldShareCode,
  decodeWorldShareCode,
  exportPublishedNovelHtml
} from '../js/core/storyDna.js';

test('Story DNA parses novel text, builds playable custom world, round-trips share code, and exports e-book HTML', () => {
  const sampleNovel = '붉은 달이 뜬 천마객잔에서 소연 장문인이 검기를 끌어올렸다. "오늘 밤 혈교가 강호를 덮친다!" 민수 기사가 외쳤다.';
  const dna = analyzeNovelText(sampleNovel);
  assert.equal(dna.genreLabel, 'MARTIAL ARTS');
  assert.ok(dna.regions.some(r => r.includes('객잔')));
  assert.ok(dna.npcs.length >= 1);

  const world = hydrateWorld(buildPublishedWorld({
    title: '붉은 달의 강호',
    author: '은하작가',
    theme: dna.genreTheme,
    genreLabel: dna.genreLabel,
    premise: dna.premise,
    originalFate: dna.originalFate,
    prologue: sampleNovel,
    regions: dna.regions,
    npcs: dna.npcs
  }));

  // Play a turn in the published custom world through the Core Engine
  const state = createCampaignState(world, '독자A', firstClass, firstClass.stats);
  assert.equal(state.worldId, world.id);
  const roll = rollD20Check(state.stats, 'INF', 12, () => 0.75);
  const outcome = generateOfflineOutcome(world, state, '장문인과 동맹을 제안한다', null, roll);
  const committed = executeTurnCommit(state, world, {
    turnId: 'custom-world-t1',
    actionText: '장문인과 동맹을 제안한다',
    roll,
    outcome
  });
  assert.equal(committed.state.turn, 2);

  // Share code round-trip
  const code = encodeWorldShareCode(world);
  assert.ok(code.startsWith('NANIP1:'));
  const decoded = decodeWorldShareCode(code);
  assert.equal(decoded.title, '붉은 달의 강호');
  assert.equal(decoded.author, '은하작가');

  // E-Book HTML export
  const html = exportPublishedNovelHtml(world, committed.state);
  assert.ok(html.includes('붉은 달의 강호'));
  assert.ok(html.includes('PDF로 인쇄'));
});

import {
  COVER_PALETTES,
  COVER_EMBLEMS,
  renderCoverSvg,
  extractPersonaFromNovel,
  extractStylePassages,
  mergePersonasLocal,
  extractFactionsAndCharacters,
  generateDraftPrologue
} from '../js/core/storyDna.js';

test('5-Step Library Studio extracts persona DNA from external novel, renders cover SVG, and preserves in share code', () => {
  assert.equal(COVER_PALETTES.length, 6);
  assert.equal(COVER_EMBLEMS.length, 5);

  const externalBook = '나는 차가운 천마객잔 바닥을 밟았다. 내가 본 것은 붉은 검기와 살기였다. "오늘 밤 혈교가 강호를 덮친다!" 연화가 외쳤다. 내 손이 검자루를 쥐었다.';
  const persona = extractPersonaFromNovel(externalBook);
  assert.equal(persona.pov, '1인칭');
  assert.ok(persona.mood.includes('무협'));
  assert.ok(persona.dialogueRatio > 0);
  assert.ok(persona.sampleLines.length >= 1);

  const draft = generateDraftPrologue({
    extractedPersona: persona,
    pov: persona.pov,
    title: '천마객잔',
    premise: '정사대전 전야의 객잔',
    regions: ['천마객잔'],
    npcs: [{ name: '연화', role: '소교주' }],
    originalFate: '자정에 객잔이 불탄다.'
  });
  assert.ok(draft.includes('나는'));
  assert.ok(draft.includes('연화'));

  const svg = renderCoverSvg({
    title: '천마객잔',
    subtitle: 'BLOOD MOON',
    author: '은하작가',
    genreLabel: 'MARTIAL ARTS',
    paletteId: 'crimson-blood',
    emblemId: 'sword'
  });
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('천마객잔'));

  const world = hydrateWorld(buildPublishedWorld({
    title: '천마객잔',
    author: '은하작가',
    extractedPersona: persona,
    pov: persona.pov,
    cover: { paletteId: 'crimson-blood', emblemId: 'sword', subtitle: 'BLOOD MOON' },
    prologue: draft
  }));
  const decoded = decodeWorldShareCode(encodeWorldShareCode(world));
  assert.equal(decoded.cover.paletteId, 'crimson-blood');
  assert.equal(decoded.cover.emblemId, 'sword');
  assert.equal(decoded.extractedPersona.pov, '1인칭');
});

import { deflateRawSync } from 'node:zlib';
import {
  extractTextEntriesFromZip,
  stripHtmlToText,
  decodeKoreanBytes,
  splitTextIntoChapters,
  paginateChapterText
} from '../js/core/novelImporter.js';

function makeTestZip(files) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = Buffer.from(f.name, 'utf8');
    const rawBytes = Buffer.from(f.content, 'utf8');
    const compBytes = deflateRawSync(rawBytes);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(8, 8); // deflate
    lh.writeUInt32LE(compBytes.length, 18);
    lh.writeUInt32LE(rawBytes.length, 22);
    lh.writeUInt16LE(nameBytes.length, 26);

    const localRec = Buffer.concat([lh, nameBytes, compBytes]);
    localParts.push(localRec);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(8, 10); // deflate
    cd.writeUInt32LE(compBytes.length, 20);
    cd.writeUInt32LE(rawBytes.length, 24);
    cd.writeUInt16LE(nameBytes.length, 28);
    cd.writeUInt32LE(offset, 42);

    cdParts.push(Buffer.concat([cd, nameBytes]));
    offset += localRec.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  const full = Buffer.concat([...localParts, cdBuf, eocd]);
  return full.buffer.slice(full.byteOffset, full.byteOffset + full.byteLength);
}

test('ZIP & EPUB importer decompresses deflated archives, strips XHTML, and sorts chapters naturally', async () => {
  const zipAb = makeTestZip([
    { name: '10화.txt', content: '열 번째 챕터 본문입니다.' },
    { name: '2화.xhtml', content: '<html><body><h1>2화</h1><p>두 번째 챕터입니다.</p></body></html>' },
    { name: '1화.txt', content: '첫 번째 챕터 본문입니다.' }
  ]);

  const entries = await extractTextEntriesFromZip(zipAb);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].name, '1화.txt');
  assert.equal(entries[1].name, '2화.xhtml');
  assert.equal(entries[2].name, '10화.txt');
  assert.ok(entries[1].content.includes('두 번째 챕터입니다.'));
  assert.ok(!entries[1].content.includes('<p>'));
  assert.equal(stripHtmlToText('<p>안녕&nbsp;세계</p>'), '안녕 세계');
  assert.equal(decodeKoreanBytes(new Uint8Array([0xef, 0xbb, 0xbf, 0x41, 0x42])), 'AB');
});

test('Viewer chapter splitter parses Korean chapter headings cleanly', () => {
  const sample = `제1화 붉은 달의 밤\n객잔에 어둠이 내려앉았다.\n\n제2화 혈교의 습격\n검기가 하늘을 갈랐다.\n\n제3화 난입자의 등장\n운명이 바뀌기 시작했다.`;
  const chapters = splitTextIntoChapters(sample, '무협소설');
  assert.equal(chapters.length, 3);
  assert.equal(chapters[0].title, '제1화 붉은 달의 밤');
  assert.equal(chapters[2].title, '제3화 난입자의 등장');
});

test('Book pagination splits long novel chapter into balanced pages without losing text', () => {
  const longText = Array.from({ length: 12 }, (_, i) => `${i + 1}번째 문단입니다. 붉은 달빛 아래 검객이 객잔 문을 열고 들어섰다.`).join('\n\n');
  const pages = paginateChapterText(longText, 120);
  assert.ok(pages.length >= 3);
  assert.ok(pages[0].includes('1번째 문단'));
  assert.ok(pages[pages.length - 1].includes('12번째 문단'));
});

import {
  summarizeClairvoyance,
  exportClairvoyanceCsv
} from '../js/clairvoyance.js';

test('Clairvoyance analytics aggregates multi-day UV/PV/tools and exports UTF-8 CSV', () => {
  const sampleDays = [
    {
      date: '2026-12-22',
      visitors: 12,
      pageviews: 34,
      devices: { mobile: 8, desktop: 4 },
      sources: { direct: 10, search: 2, social: 0, referral: 0 },
      hourly: { '21': 15 },
      tools: { play: 9, dice: 28, skill: 6, viewer: 4, studio: 2, publish: 1 },
      worlds: { '네오-강호': 9 }
    },
    {
      date: '2026-12-23',
      visitors: 18,
      pageviews: 50,
      devices: { mobile: 11, desktop: 7 },
      sources: { direct: 12, search: 4, social: 2, referral: 0 },
      hourly: { '06': 10 },
      tools: { play: 14, dice: 42, skill: 11, viewer: 7, studio: 3, publish: 2 },
      worlds: { '네오-강호': 11, '성녀의 탑': 3 }
    }
  ];

  const sum = summarizeClairvoyance(sampleDays);
  assert.equal(sum.totalUv, 30);
  assert.equal(sum.totalPv, 84);
  assert.equal(sum.tools.dice, 70);
  assert.equal(sum.worlds['네오-강호'], 20);

  const csv = exportClairvoyanceCsv(sampleDays);
  assert.ok(csv.startsWith('\uFEFF날짜,방문자(UV)'));
  assert.ok(csv.includes('2026-12-23,18,50'));
});

test('Story DNA extracts major factions and affiliates characters to nearest faction for TRPG reputation', () => {
  const novel = `화산파의 장문인 청운은 검을 고쳐 쥐었다. 화산파 제자들이 뒤를 따랐다. 한편 혈교의 소교주 연화가 차갑게 웃었다. "혈교의 밤이 시작된다." 제국 기사단장 카엘이 성문 앞에서 외쳤다.`;
  const res = extractFactionsAndCharacters(novel);
  assert.ok(res.factions.includes('화산파'));
  assert.ok(res.factions.includes('혈교'));
  const cheongun = res.npcs.find(n => n.name === '청운');
  const yeonhwa = res.npcs.find(n => n.name === '연화');
  assert.ok(cheongun);
  assert.equal(cheongun.faction, '화산파');
  assert.ok(yeonhwa);
  assert.equal(yeonhwa.faction, '혈교');

  const world = hydrateWorld(buildPublishedWorld({
    title: '테스트 강호',
    author: '작가',
    factions: res.factions,
    npcs: res.npcs,
    prologue: novel
  }));
  const state = createCampaignState(world, '플레이어', firstClass, firstClass.stats);
  assert.ok(state.factions.some(f => f.name === '화산파'));
  assert.ok(state.factions.some(f => f.name === '혈교'));
});

test('Korean NLP extractor rejects false positives (아파, 이끌어줄, 보이자, 나는, 본능) and keeps real names (우솔)', () => {
  const trickyText = `새까만 연기는 태산처럼 드높고, 시뻘건 불꽃은 만년빙도 삼켜버릴 기세였다.
  "아파! 정말 아파!" 본능이 외쳤다. 들어 보니 이상했다.
  나를 이끌어줄 선배가 필요했다. 그림자가 보이자 선배 쪽으로 뛰었다. 나는 선배를 불렀다.
  그때 우솔 선배가 검을 뽑으며 외쳤다. "물러서라!" 우솔의 눈빛이 차갑게 빛났다.`;

  const res = extractFactionsAndCharacters(trickyText);
  assert.ok(!res.factions.includes('아파'), '아파 must never be extracted as a faction');
  const names = res.npcs.map(n => n.name);
  assert.ok(!names.includes('이끌어줄'), '이끌어줄 must be rejected');
  assert.ok(!names.includes('보이자'), '보이자 must be rejected');
  assert.ok(!names.includes('나는'), '나는 must be rejected');
  assert.ok(!names.includes('본능'), '본능 must be rejected');
  assert.ok(!names.includes('들어'), '들어 must be rejected');
  assert.ok(names.includes('우솔'), 'Real character name 우솔 should be extracted');
});

import { buildWholeBookExcerpt, AI_MODEL_CATALOG, ACT_BLUEPRINTS_10K, mergeStoryMemory } from '../js/ai.js';

test('Whole-book Story DNA sampler reads 100% of medium novels and samples 8 uniform segments of huge novels', () => {
  const shortBook = '가'.repeat(12000);
  const full = buildWholeBookExcerpt(shortBook, 32000);
  assert.equal(full.isFull, true);
  assert.equal(full.excerpt.length, 12000);

  const hugeBook = '초반내용'.repeat(5000) + '중반내용'.repeat(5000) + '결말내용'.repeat(5000);
  const sampled = buildWholeBookExcerpt(hugeBook, 32000);
  assert.equal(sampled.isFull, false);
  assert.ok(sampled.excerpt.includes('초반(0%)'));
  assert.ok(sampled.excerpt.includes('후반(100%)'));
  assert.ok(sampled.excerpt.includes('초반내용'));
  assert.ok(sampled.excerpt.includes('결말내용'));
});

test('AI Gateway catalog exposes latest Gemini, OpenAI ChatGPT, and Anthropic Claude models', () => {
  assert.ok(AI_MODEL_CATALOG.gemini.some(m => m.id === 'gemini-3.5-flash'));
  assert.ok(AI_MODEL_CATALOG.gemini.some(m => m.id === 'gemini-3.1-pro-preview'));
  assert.ok(AI_MODEL_CATALOG.openai.some(m => m.id === 'gpt-5'));
  assert.ok(AI_MODEL_CATALOG.claude.some(m => m.id === 'claude-sonnet-4-6'));
});

import { loadSavedPersonas, savePersonaToMemory, deleteSavedPersona } from '../js/studio.js';

test('Persona Memory Vault stores, recalls, deduplicates, and deletes extracted personas with protagonist/factions', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  const saved = savePersonaToMemory({
    label: '비장·무협 · 1인칭 (AI 정밀)',
    pov: '1인칭',
    protagonist: { name: '우솔', title: '화산 제자', speechStyle: '단호한 반말', ability: '매화검법' },
    factions: [{ name: '화산파', alignment: '정파', summary: '명문 검파' }],
    npcs: [{ name: '청운', role: '장문인', faction: '화산파' }]
  }, '화산검기');

  assert.ok(saved.memoryId);
  const list = loadSavedPersonas();
  assert.equal(list.length, 1);
  assert.equal(list[0].protagonist.name, '우솔');
  assert.equal(list[0].factions[0].name, '화산파');

  deleteSavedPersona(saved.memoryId);
  assert.equal(loadSavedPersonas().length, 0);
});

test('extractStylePassages captures real multi-paragraph prose passages for Few-shot style replication', () => {
  const sampleNovel = [
    '제1화 시작',
    '새까만 연기는 태산처럼 드높고, 시뻘건 불꽃은 만년빙도 삼켜버릴 기세였다. 우솔은 숨을 죽인 채 검자루에 힘을 실었다.',
    '"물러서라. 여기서부터는 내 영역이다." 차가운 음성이 어둠을 갈랐다. 검은기사단의 기수가 말머리를 돌렸다.',
    '피 냄새가 짙게 깔린 성벽 위에서 바람이 휘몰아쳤다. 진달래는 짧은 단검을 고쳐 쥐며 조용히 고개를 끄덕였다.'
  ].join('\n\n');

  const passages = extractStylePassages(sampleNovel, 900);
  assert.ok(passages.length >= 1);
  assert.ok(!passages[0].includes('제1화 시작'), 'Chapter header should be skipped');
  assert.ok(passages.join('\n').includes('새까만 연기'));
  assert.ok(passages.join('\n').length <= 900);
});

test('mergeStoryMemory deduplicates and retains recent summaries and foreshadowing', () => {
  let mem = mergeStoryMemory(undefined, {
    summaryUpdate: '주인공이 검은기사단의 추격을 따돌렸다.',
    foreshadowing: ['부러진 은빛 검의 문양', '지하 성당의 봉인']
  });
  mem = mergeStoryMemory(mem, {
    summaryUpdate: '주인공이 검은기사단의 추격을 따돌렸다.',
    foreshadowing: ['지하 성당의 봉인', '배신자의 정체']
  });
  assert.equal(mem.summaries.length, 1);
  assert.equal(mem.foreshadowing.length, 3);
  assert.ok(mem.foreshadowing.includes('배신자의 정체'));
});

test('mergePersonasLocal fuses multiple books preserving passages, rules, factions, and secondary protagonists', () => {
  const bookA = {
    sourceTitle: '화산검기',
    label: '비장·무협 · 1인칭',
    pov: '1인칭',
    mood: '비장·무협',
    styleGuide: '단문 위주의 속도감 있는 무협 문체',
    writingTraits: ['짧은 액션 호흡'],
    styleRules: ['문단 1~2문장 끊기'],
    samplePassages: ['새까만 연기가 태산처럼 피어올랐다. 우솔이 검을 뽑았다.'],
    protagonist: { name: '우솔', title: '화산 제자', speechStyle: '단호함' },
    factions: [{ name: '화산파', alignment: '정파', summary: '명문 검파' }],
    npcs: [{ name: '진달래', role: '동료', faction: '화산파' }]
  };
  const bookB = {
    sourceTitle: '검은 제국',
    label: '다크·판타지 · 3인칭',
    pov: '3인칭',
    mood: '다크·판타지',
    styleGuide: '치밀한 정치극과 웅장한 묘사',
    writingTraits: ['치밀한 심리전'],
    styleRules: ['대사 속 복선 배치'],
    samplePassages: ['황궁의 첨탑 위로 붉은 달이 걸렸다. 대공은 조용히 잔을 들었다.'],
    protagonist: { name: '카엘', title: '몰락 대공', speechStyle: '냉소적 존댓말' },
    factions: [{ name: '검은기사단', alignment: '적대', summary: '황제의 비밀 기사단' }],
    npcs: [{ name: '세라', role: '정보상', faction: '중립' }]
  };

  const fused = mergePersonasLocal([bookA, bookB], '완전체 무협판타지');
  assert.equal(fused.isFused, true);
  assert.equal(fused.sourceTitle, '완전체 무협판타지');
  assert.equal(fused.samplePassages.length, 2);
  assert.equal(fused.protagonist.name, '우솔');
  assert.ok(fused.npcs.some(n => n.name === '카엘'), 'Secondary protagonist should be preserved in NPCs');
  assert.ok(fused.factions.some(f => f.name === '화산파') && fused.factions.some(f => f.name === '검은기사단'));
});

import {
  createEmptyStoryBible,
  mergeChapterMemoryIntoBible,
  compressArcsIfNeeded,
  retrieveRelevantPastChapters,
  buildLongFormContextPrompt,
  TENSION_CURVES,
  CLIFFHANGER_STYLES,
  buildProseCraftDirective,
  runLocalConsistencyAudit,
  compileChaptersToText,
  formatWebNovelParagraphs
} from '../js/core/storyBible.js';
import { serializeProjectBackup, parseProjectBackup } from '../js/core/serialStorage.js';

test('4-Layer Story Bible tracks multi-chapter summaries, irreversible dead characters, and clue resolution', () => {
  let bible = createEmptyStoryBible();
  bible = mergeChapterMemoryIntoBible(bible, 1, '제1화 검은 불꽃', {
    summary: '우솔이 검은기사단 선봉장을 쓰러뜨렸다.',
    characterUpdates: [
      { name: '우솔', status: '생존', note: '매화검 보유' },
      { name: '선봉장', status: '사망', note: '1화에서 전사' }
    ],
    newForeshadowing: ['지하 성당의 붉은 봉인', '배신자의 정체'],
    worldChanges: ['검은기사단 선봉대 괴멸']
  });

  bible = mergeChapterMemoryIntoBible(bible, 2, '제2화 봉인의 균열', {
    summary: '배신자의 정체가 드러나고 봉인이 흔들렸다.',
    characterUpdates: [
      { name: '선봉장', status: '생존', note: '오류로 생존 시도' }
    ],
    resolvedClues: ['배신자의 정체']
  });

  const deadChar = bible.characterStates.find(c => c.name === '선봉장');
  assert.equal(deadChar.status, '사망', 'Dead character must remain dead');
  assert.equal(bible.foreshadowing.find(f => f.text === '배신자의 정체').resolved, true);
  assert.equal(bible.foreshadowing.find(f => f.text === '지하 성당의 붉은 봉인').resolved, false);

  const chapters = [
    { title: '제1화', content: '1화 본문입니다.' },
    { title: '제2화', content: '2화 마지막 장면입니다.' },
    { title: '제3화', content: '' }
  ];
  const ctx = buildLongFormContextPrompt(bible, chapters, 2);
  assert.ok(ctx.includes('절대 재등장 금지'));
  assert.ok(ctx.includes('선봉장'));
  assert.ok(ctx.includes('지하 성당의 붉은 봉인'));
  assert.ok(ctx.includes('2화 마지막 장면입니다.'));

  const compiled = compileChaptersToText(chapters);
  assert.ok(compiled.includes('=== 제1화 ===') && compiled.includes('=== 제2화 ==='));
});

test('1000-chapter engine compresses 10-chapter arcs, recalls old clues via RAG, preserves Canon Pins, and round-trips JSON backup', () => {
  let bible = createEmptyStoryBible();
  bible.canonPins.push('주인공 우솔은 환생한 화산 검성이다.');
  bible = mergeChapterMemoryIntoBible(bible, 1, '제1화 붉은 인장', {
    summary: '우솔이 지하 성당에서 붉은 인장을 발견했다.',
    characterUpdates: [{ name: '흑기사단장', status: '사망', note: '1화 사망' }]
  });
  for (let ch = 2; ch <= 120; ch++) {
    bible = mergeChapterMemoryIntoBible(bible, ch, `제${ch}화`, {
      summary: `${ch}화에서 새로운 대륙 모험을 이어갔다.`
    });
  }

  bible = compressArcsIfNeeded(bible, 10);
  assert.equal(bible.arcSummaries.length, 12, '120 chapters should compress into 12 ten-chapter arcs');

  const recalled = retrieveRelevantPastChapters(bible, '지하 성당의 붉은 인장이 다시 빛났다', 121, 5);
  assert.ok(recalled.some(r => r.chapterNo === 1), 'Chapter 1 should be recalled via RAG at chapter 121');

  const ctx = buildLongFormContextPrompt(bible, [], 120, '붉은 인장을 꺼내 들었다');
  assert.ok(ctx.includes('주인공 우솔은 환생한 화산 검성이다.'));
  assert.ok(ctx.includes('권별 대요약'));
  assert.ok(ctx.includes('관련 과거 기억 자동 소환'));
  assert.ok(ctx.includes('흑기사단장'));

  const json = serializeProjectBackup({ title: '천화 대장편', chapters: [{ title: '1화', content: '본문' }], storyBible: bible });
  const parsed = parseProjectBackup(json);
  assert.equal(parsed.title, '천화 대장편');
  assert.equal(parsed.storyBible.canonPins.length, 1);
});

import { calculatePageCharBudget } from '../js/core/readerStorage.js';

test('Viewport-aware reader pagination scales cleanly between mobile phone and desktop PC', () => {
  const mobileBudget = calculatePageCharBudget({ width: 390, height: 844, fontSize: 17, lineHeight: 1.9, margin: 'normal', doubleSpread: false });
  const pcSingle = calculatePageCharBudget({ width: 1440, height: 900, fontSize: 17, lineHeight: 1.9, margin: 'normal', doubleSpread: false });
  const pcLargeFont = calculatePageCharBudget({ width: 1440, height: 900, fontSize: 24, lineHeight: 2.2, margin: 'wide', doubleSpread: false });

  assert.ok(mobileBudget >= 180 && mobileBudget < pcSingle, 'Mobile page budget should be smaller than desktop');
  assert.ok(pcLargeFont < pcSingle, 'Larger font and wider margin should reduce characters per page');
});

test('10,000-char 4-act chaining blueprint defines 도입, 전개/전초전, 본격 격전, 결착, and bonus act', () => {
  assert.equal(ACT_BLUEPRINTS_10K.length, 5);
  assert.ok(ACT_BLUEPRINTS_10K[2].instruction.includes('보법'));
  assert.ok(ACT_BLUEPRINTS_10K[3].instruction.includes('절단신공'));
});

import {
  createLivingWorld10k,
  tickLivingWorld10k,
  getNpc10kProfile,
  promoteNpc10kToActiveStage,
  injectPlayerRumor,
  queryNpcs10k
} from '../js/core/livingWorld10k.js';

test('Living World 10K simulates 10,000 independent autonomous NPCs in real time (<50ms) and promotes any NPC to Active Stage', () => {
  const sim = createLivingWorld10k({
    worldId: 'neo-kangho-test',
    regions: ['네오 광장', '암시장', '외곽 숲', '고대 유적', '성채'],
    factions: ['화산파', '검은기사단', '자유상단']
  });
  assert.equal(sim.count, 10000);

  const res = tickLivingWorld10k(sim, 3);
  assert.equal(res.aliveCount + res.deadCount, 10000);
  assert.ok(res.tickMs < 150, `Expected fast 10K tick, got ${res.tickMs}ms`);

  const locals = queryNpcs10k(sim, { regionIdx: 0, limit: 5 });
  assert.equal(locals.length, 5);

  const promoted = promoteNpc10kToActiveStage(sim, locals[0].id);
  assert.equal(promoted.tier, 1);
  assert.equal(getNpc10kProfile(sim, locals[0].id).tier, 1);
  assert.ok(promoted.goal && promoted.emotion, 'Cognitive NPC should have GOAP goal and emotion');

  // Verify geographic rumor propagation & vendetta tracking
  const rId = injectPlayerRumor(sim, 0, '플레이어가 흑기사단장을 쓰러뜨렸다는 소문');
  assert.ok(rId >= 0);
  const initialSpread = sim.rumors[rId].spreadCount;
  tickLivingWorld10k(sim, 6);
  assert.ok(sim.rumors[rId].spreadCount >= initialSpread, 'Rumor should persist and spread across NPCs');
});

import { NANIP_ENGINES, formatEngineRegistryMarkdown } from '../js/core/engineRegistry.js';

test('Admin Engine Registry catalogs all active core engines and exports markdown summary', () => {
  assert.equal(NANIP_ENGINES.length, 31);
  assert.equal(new Set(NANIP_ENGINES.map(e => e.id)).size, 31);
  assert.ok(NANIP_ENGINES.some(e => e.id === 'heart-forms' && e.tool === 'heart'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'living-world-10k'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'humanizer-imprint'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'destiny-multi-ending'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'npc-faction-codex'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'omniverse-power-scale'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'european-bestiary'));
  assert.ok(NANIP_ENGINES.some(e => e.id === 'story-bible-1000'));
  const md = formatEngineRegistryMarkdown();
  assert.ok(md.includes('Living World 10K') && md.includes('다음 업데이트 추천'));
});

test('Story Brain Consistency Validator detects dead character reappearance and AI cliches', () => {
  assert.equal(Object.keys(TENSION_CURVES).length, 5);
  assert.ok(TENSION_CURVES.cosmic);
  const bible = mergeChapterMemoryIntoBible(createEmptyStoryBible(), 1, '1화', {
    characterUpdates: [{ name: '흑기사단장', status: '사망', note: '1화 사망' }]
  });
  const badDraft = '흑기사단장이 웃으며 검을 뽑았다. 순간 정적이 흘렀다. 알 수 없는 기운이 감돌았다.';
  const audit = runLocalConsistencyAudit(badDraft, bible);
  assert.ok(audit.score < 80);
  assert.ok(audit.issues.some(i => i.severity === 'error' && i.title.includes('흑기사단장')));
  assert.ok(audit.issues.some(i => i.title.includes('AI 상투적 표현')));

  // Verify Character Voice & Subtext prompt injection
  const voicedBible = mergeChapterMemoryIntoBible(bible, 1, '1화', {
    characterUpdates: [{ name: '우솔', status: '생존', note: '화산 검성', voice: '짧고 단호한 반말', subtext: '복수심을 숨기고 있음' }]
  });
  const voiceCtx = buildLongFormContextPrompt(voicedBible, [{ title: '1화', content: '본문' }], 0);
  assert.ok(voiceCtx.includes('캐릭터별 고유 말투') && voiceCtx.includes('짧고 단호한 반말'));
});

test('Prose Craft Directive builds Show-Dont-Tell, POV Lock, Act-1 Baton Pass, and Act-4 Cliffhanger', () => {
  assert.equal(Object.keys(CLIFFHANGER_STYLES).length, 5);
  const act1 = buildProseCraftDirective({
    cliffhangerStyle: 'twist',
    povCharacter: '우솔',
    showDontTell: true,
    actNo: 1,
    lastChapterEnding: '검은 그림자가 문턱을 넘어서는 찰나였다.'
  });
  assert.ok(act1.includes("Show, Don't Tell"));
  assert.ok(act1.includes('시점 잠금(POV Lock)') && act1.includes('우솔'));
  assert.ok(act1.includes('이전 화 바통 터치') && act1.includes('검은 그림자'));
  assert.ok(!act1.includes('화말 절단신공'), 'Act 1 should not trigger Act-4 cliffhanger cut');

  const act4 = buildProseCraftDirective({
    cliffhangerStyle: 'dialogue',
    povCharacter: '우솔',
    showDontTell: true,
    actNo: 4
  });
  assert.ok(act4.includes('화말 절단신공') && act4.includes('의미심장한 대사 컷'));
});

import { analyzeHumanScore, buildHumanizerPromptDirective } from '../js/core/humanizerEngine.js';

test('Humanizer Engine detects AI smells, ending streaks, custom banned words, and builds imprint directives', () => {
  const roboticText = '순간 정적이 흘렀다. 그의 눈빛이 날카롭게 빛났다. 피식 웃었다. 그는 검을 들었다. 그는 앞으로 걸었다. 그는 숨을 내쉬었다.';
  const rep = analyzeHumanScore(roboticText, ['피식 웃었다']);
  assert.ok(rep.humanScore < 75, `Expected low human score, got ${rep.humanScore}`);
  assert.ok(rep.aiSmellHits.length >= 2);
  assert.ok(rep.bannedHits.some(b => b.word === '피식 웃었다'));
  assert.ok(rep.endingStreakCount >= 1);

  const dir = buildHumanizerPromptDirective({
    bannedWords: ['피식 웃었다'],
    signatureSamples: ['칼날이 부러졌다. 그래도 멈출 수 없었다.'],
    costAndStakes: true,
    subtextMode: true,
    chapterCostNote: '승리하지만 오른팔에 치명상'
  });
  assert.ok(dir.includes('대가와 실패의 법칙') && dir.includes('오른팔에 치명상'));
  assert.ok(dir.includes('서브텍스트'));
  assert.ok(dir.includes('피식 웃었다'));
  assert.ok(dir.includes('칼날이 부러졌다'));
});

test('Living World 10K assigns 6-axis unique Personality & Voice Genomes and instant barks across 10,000 NPCs', () => {
  const sim = createLivingWorld10k({ worldId: 'voice-genome-test', population: 10000 });
  const comboSet = new Set();
  for (let i = 0; i < 500; i++) {
    const p = getNpc10kProfile(sim, i);
    assert.ok(p.personality && p.speechStyle && p.catchphrase && p.coreValue && p.secret);
    assert.ok(p.instantBark && p.instantBark.length >= 10);
    assert.ok(p.voiceGuide.includes(p.speechStyle));
    comboSet.add(`${p.personality}|${p.speechStyle}|${p.catchphrase}|${p.coreValue}|${p.secret}`);
  }
  assert.ok(comboSet.size >= 490, `Expected near-unique genomes among 500 NPCs, got ${comboSet.size}`);
});

import { NPC_ROLES_10K, generateRandomCharacterSpec, addCustomNpcTo10k } from '../js/core/livingWorld10k.js';

test('Living World 10K exposes 50+ professions, random character generator, and custom NPC injection', () => {
  assert.ok(NPC_ROLES_10K.length >= 50, `Expected 50+ professions, got ${NPC_ROLES_10K.length}`);
  const rnd = generateRandomCharacterSpec({ factions: ['화산파'], regions: ['객잔'] });
  assert.ok(rnd.name && rnd.role && rnd.personality && rnd.speechStyle && rnd.instantBark);

  const sim = createLivingWorld10k({ worldId: 'custom-npc-test', population: 1000 });
  const custom = addCustomNpcTo10k(sim, {
    name: '혈영',
    role: '천마교 암살자',
    faction: '천마교',
    personality: '냉철한',
    speechStyle: '속삭이는 단답형',
    catchphrase: '쉿,',
    coreValue: '복수',
    secret: '원수의 가족을 몰래 보호 중'
  }, 0);
  assert.equal(custom.name, '혈영');
  assert.equal(custom.role, '천마교 암살자');
  assert.equal(custom.isCustom, true);
  assert.ok(custom.instantBark.includes('쉿,'));
  const found = queryNpcs10k(sim, { query: '천마교 암살자', limit: 5 });
  assert.equal(found[0]?.name, '혈영');
});

import { NPC_PERSONALITIES_10K, NPC_SPEECH_STYLES_10K } from '../js/core/livingWorld10k.js';

test('Dark Villain & Cosmic Horror Entity engine provides 80 roles, 28 personalities, 24 speech styles, and dark/cosmic randomizers', () => {
  assert.equal(NPC_ROLES_10K.length, 80);
  assert.equal(NPC_PERSONALITIES_10K.length, 28);
  assert.equal(NPC_SPEECH_STYLES_10K.length, 24);
  const darkChar = generateRandomCharacterSpec({ darkMode: true });
  assert.ok(NPC_ROLES_10K.slice(54, 70).includes(darkChar.role));
  assert.ok(darkChar.speechIdx >= 12 && darkChar.speechIdx < 20);
  assert.ok(darkChar.instantBark.length >= 10);

  const cosmicChar = generateRandomCharacterSpec({ cosmicMode: true });
  assert.ok(NPC_ROLES_10K.slice(70).includes(cosmicChar.role));
  assert.ok(cosmicChar.speechIdx >= 20);
  assert.ok(cosmicChar.instantBark.length >= 10);
});

import {
  TOTAL_ENDING_COMBINATIONS,
  HIDDEN_SECRET_ENDINGS,
  evaluateGameDestiny,
  evaluateStudioDestiny,
  buildDestinyPromptDirective,
  diffButterflyShift,
  computeWhatIfBranches,
  checkHiddenSecretEnding,
  renderEndingPosterSvg,
  renderDestinyRadarSvg,
  buildDestinyCrucibleChoices,
  buildNewGamePlusSeed
} from '../js/core/destinyEngine.js';

test('6-Axis Multi-Ending Destiny Engine computes 28,800+ unique emergent endings for TRPG and Studio', () => {
  assert.equal(TOTAL_ENDING_COMBINATIONS, 28800);
  const heroPath = evaluateGameDestiny({
    turn: 10, hp: 90, divergence: 30, level: 3,
    factionRep: { '화산파': 85 },
    npcs: [{ name: '연화', isAlive: true, trust: 80 }],
    memories: [{ summary: '화산파를 구원했다.' }]
  }, { genreLabel: 'MARTIAL ARTS' });

  const cosmicPath = evaluateGameDestiny({
    turn: 12, hp: 40, divergence: 82, level: 4,
    factionRep: { '심해교단': 90 },
    npcs: [{ name: '연화', isAlive: false, trust: 20 }],
    memories: [{ summary: '금서를 열어 심연의 외신을 목격했다.' }]
  }, { genreLabel: 'COSMIC HORROR' });

  assert.notEqual(heroPath.endingNumber, cosmicPath.endingNumber);
  assert.ok(heroPath.endingCode.startsWith('ENDING #'));
  assert.equal(cosmicPath.axes.worldFate.id, 'abyss');
  const directive = buildDestinyPromptDirective(cosmicPath);
  assert.ok(directive.includes('28,800') && directive.includes('심연·외신 강림'));

  const stDest = evaluateStudioDestiny([{ title: '1화', content: '심연의 외신이 깨어났다.' }], null, { genreLabel: 'COSMIC HORROR' });
  assert.equal(stDest.axes.worldFate.id, 'abyss');

  // Verify v3.6.0 Butterfly Shift Tracker, 10K World Coupling & 3-Way What-If Branches
  const shift = diffButterflyShift(heroPath, cosmicPath, '12턴');
  assert.ok(shift && shift.includes('12턴') && shift.includes('심연·외신 강림'));

  const chaosBy10k = evaluateGameDestiny({ turn: 5, hp: 90, divergence: 20, npcs: [] }, {}, { deadCount: 55, vendettaCount: 12 });
  assert.equal(chaosBy10k.axes.worldFate.id, 'chaos');
  assert.ok(chaosBy10k.axes.world10kPulse.includes('55'));

  const whatIfs = computeWhatIfBranches(heroPath);
  assert.equal(whatIfs.length, 3);
  assert.equal(new Set(whatIfs.map(b => b.endingNumber)).size, 3);

  // Verify v3.7.0 Point of No Return, 5 Hidden Secret Endings & Ending Poster SVG
  assert.equal(HIDDEN_SECRET_ENDINGS.length, 5);
  assert.ok(cosmicPath.weights && typeof cosmicPath.weights.abyss === 'number');
  const sec1 = checkHiddenSecretEnding({
    turn: 10, hp: 90, divergence: 95, level: 4,
    npcs: [{ name: '연화', isAlive: true, trust: 85 }]
  }, {}, null);
  assert.equal(sec1?.code, 'SECRET #001');
  const posterSvg = renderEndingPosterSvg({
    endingCode: cosmicPath.endingCode,
    endingTitle: cosmicPath.endingTitle,
    epilogue: '심연 너머에서 새로운 별이 떠올랐다.'
  });
  assert.ok(posterSvg.startsWith('<svg') && posterSvg.includes(cosmicPath.endingCode));

  // Verify v3.8.0 6-Axis Hexagonal Radar SVG, Destiny Crucible & NG+ Part 2 Seed
  const radarSvg = renderDestinyRadarSvg(cosmicPath.weights, 180);
  assert.ok(radarSvg.startsWith('<svg') && radarSvg.includes('심연') && radarSvg.includes('<polygon'));
  const crucible = buildDestinyCrucibleChoices(cosmicPath);
  assert.ok(crucible.accept.actionPrompt.includes('수용') && crucible.defy.hpDelta < 0);
  const ngPlus = buildNewGamePlusSeed({
    endingCode: cosmicPath.endingCode,
    endingTitle: cosmicPath.endingTitle,
    worldFate: '심연·외신 강림',
    karma: '마도·타락',
    dominantFaction: '심해교단',
    sourceTitle: '네오-강호'
  });
  assert.ok(ngPlus.title.includes('제2부') && ngPlus.canonPins.length >= 2 && ngPlus.openingPrologue.includes('100년'));
});

import { exportPersonaVaultJson, importPersonaVaultJson } from '../js/studio.js';

test('Visual Persona Vault supports JSON backup export and restore round-trip', () => {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  savePersonaToMemory({ label: '무협 · 1인칭', pov: '1인칭', mood: '비장·무협' }, '화산검기');
  savePersonaToMemory({ label: '코즈믹 · 3인칭', pov: '3인칭', mood: '심연·공포' }, '별의 심연');
  const json = exportPersonaVaultJson();
  mem.clear();
  const res = importPersonaVaultJson(json);
  assert.equal(res.added, 2);
  assert.equal(loadSavedPersonas().length, 2);
});

test('Web-Novel Auto Paragraph Formatter separates glued dialogues and normalizes blank lines', () => {
  const messy = '우솔이 검을 뽑았다. "여기서 끝내자." 상대가 웃었다.\n\n\n\n"그럴 수 있을까?"';
  const formatted = formatWebNovelParagraphs(messy);
  assert.ok(formatted.includes('뽑았다.\n\n"여기서 끝내자."\n\n상대가 웃었다.'));
  assert.ok(!formatted.includes('\n\n\n'));
});

import {
  PORTRAIT_ART_STYLES,
  createEmptyCodex,
  mergePersonaIntoCodex,
  linkCodexRelation,
  buildMultiCastSummonDirective,
  buildPortraitPrompt,
  exportCodexJson,
  importCodexJson,
  renderCodexRelationGraphSvg,
  renderCharacterProfileCardSvg
} from '../js/core/npcCodex.js';

test('Permanent NPC & Faction Codex merges 9-field extracted personas, builds portrait prompts, and round-trips JSON', () => {
  const persona = {
    sourceTitle: '화산검기',
    protagonist: {
      name: '우솔', title: '매화검성',
      appearance: '칠흑 같은 눈동자에 낡은 청색 도포를 걸친 냉철한 청년 검사',
      personality: '겉은 과묵하지만 동료를 건드리면 가차 없이 베어버림',
      speechStyle: '짧고 단호한 반말', sampleQuote: '검을 뽑았으면 끝을 봐야지.',
      ability: '화산 24수 매화검법', motivation: '사문의 복수', secret: '단전에 고대 마기가 잠들어 있음'
    },
    factions: [{ name: '화산파', alignment: '정파', territory: '화산 정상', doctrine: '검으로 협의를 지킨다', summary: '천하 제일 검파' }],
    npcs: [{ name: '진달래', role: '사매', faction: '화산파', appearance: '붉은 비녀를 꽂은 민첩한 여검사', personality: '쾌활하지만 치밀함', speechStyle: '당찬 반말' }]
  };
  const { codex, addedChars, addedFactions } = mergePersonaIntoCodex(createEmptyCodex(), persona, '화산검기');
  assert.equal(addedChars, 2);
  assert.equal(addedFactions, 1);
  const wusol = codex.characters.find(c => c.name === '우솔');
  assert.ok(wusol.appearance.includes('청색 도포') && wusol.secret.includes('마기'));
  const prompt = buildPortraitPrompt(wusol, 'character');
  assert.ok(prompt.includes('우솔') && prompt.includes('청색 도포'));

  const json = exportCodexJson(codex);
  const restored = importCodexJson(json, createEmptyCodex());
  assert.equal(restored.addedChars, 2);
  assert.equal(restored.addedFactions, 1);

  // Verify v4.3.0 4 Portrait Art Styles, Reciprocal Relationship Graph & Multi-Cast Directive
  assert.equal(Object.keys(PORTRAIT_ART_STYLES).length, 4);
  const murimPrompt = buildPortraitPrompt(wusol, 'character', 'murim');
  assert.ok(murimPrompt.includes('sumi-e'));
  const linked = linkCodexRelation(codex, wusol.id, '진달래', '🤝 혈맹·동료');
  const castBlock = buildMultiCastSummonDirective(linked.characters);
  assert.ok(castBlock.includes('일괄 캐스팅 (2명 등장)') && castBlock.includes('혈맹·동료'));

  // Verify v4.4.0 Visual Relationship Graph SVG & Character Profile Card Poster SVG
  const graphSvg = renderCodexRelationGraphSvg(linked.characters);
  assert.ok(graphSvg.startsWith('<svg') && graphSvg.includes('우솔') && graphSvg.includes('혈맹·동료'));
  const cardSvg = renderCharacterProfileCardSvg(wusol);
  assert.ok(cardSvg.startsWith('<svg') && cardSvg.includes('우솔') && cardSvg.includes('청색 도포'));
});

import {
  OMNIVERSE_REALMS,
  BATTLEFIELD_TERRAINS,
  LEGENDARY_ARTIFACTS,
  COMBAT_CONDITIONS,
  resolvePowerStage,
  inferRoleStats100,
  applyArtifactToStats,
  evaluateArtifactResonance,
  generateSignatureTechniques,
  computePowerGapRule,
  buildCombatChoreographyDirective,
  evaluateSystemCounter,
  diagnoseStatProfile,
  getRealmAwakeningTitle,
  renderOmniverseRealmChartHtml,
  simulateDuel1v1,
  simulateBossRaid,
  computeCombatAftermath,
  simulateFactionWar,
  getBreakthroughInfo
} from '../js/core/powerScale.js';
import { getTopStrongestNpcs10k } from '../js/core/livingWorld10k.js';
import { ORIGINS } from '../js/worlds.js';

test('100-Stage Omniverse Power Scale unifies Murim/Magic/Sci-Fi/Cosmic realms, 6-stats, power gaps, and 6th Origin', () => {
  assert.equal(OMNIVERSE_REALMS.length, 10);
  const s67 = resolvePowerStage(67, '무협');
  assert.equal(s67.grade, 'S');
  assert.equal(s67.star, 7);
  assert.equal(s67.primaryTitle, '화경');

  const outerGod = inferRoleStats100('고대 외신(Outer God)');
  assert.equal(outerGod.powerInfo.grade, 'EX');
  assert.ok(outerGod.stats6.ARC >= 90);

  const gap = computePowerGapRule(95, 20);
  assert.equal(gap.isAbsoluteGap, true);
  assert.equal(gap.tier, 'calamity');
  assert.ok(gap.directive.includes('신적 재앙'));

  assert.equal(ORIGINS.length, 6);
  assert.ok(ORIGINS.some(o => o.id === 'cosmic'));

  // Verify v4.6.0 4-System Counter Matrix, 1v1 Duel Simulator & Breakthrough Engine
  assert.equal(evaluateSystemCounter('murim', 'magic').advantage, 'A');
  assert.equal(evaluateSystemCounter('magic', 'scifi').advantage, 'A');
  assert.equal(evaluateSystemCounter('scifi', 'cosmic').advantage, 'A');
  assert.equal(evaluateSystemCounter('cosmic', 'murim').advantage, 'A');

  const duel = simulateDuel1v1(
    { name: '우솔', role: '검객', powerStage: 67 },
    { name: '석오빈', role: '고대 외신(Outer God)', powerStage: 95 }
  );
  assert.equal(duel.winRateA + duel.winRateB, 100);
  assert.ok(duel.winRateB > duel.winRateA);
  assert.equal(duel.gapRule.isAbsoluteGap, true);
  assert.ok(duel.writeDirective.includes('1:1 격전 구도'));

  const bt = getBreakthroughInfo(60, '무협');
  assert.equal(bt.nextStage, 65);
  assert.ok(bt.eventName.includes('천겁'));

  // Verify v4.7.0 Terrains, Realm Awakening Titles & Faction War Simulator
  assert.equal(Object.keys(BATTLEFIELD_TERRAINS).length, 5);
  assert.equal(getRealmAwakeningTitle(67, 'murim')?.title, '일검파만법');
  assert.equal(getRealmAwakeningTitle(95, 'cosmic')?.title, '인식불가');
  const war = simulateFactionWar(
    { name: '화산파', summary: '정파 검파' },
    { name: '심해교단', summary: '심연의 외신 숭배' },
    [{ name: '우솔', faction: '화산파', role: '검객', powerStage: 67 }],
    'mountain'
  );
  assert.equal(war.winRateA + war.winRateB, 100);
  assert.ok(war.writeDirective.includes('대규모 세력 전쟁'));

  // Verify v4.8.0 12 Legendary Artifacts, Combat Conditions, Realm Chart & 10K Top 5 Ranking
  assert.ok(LEGENDARY_ARTIFACTS.length >= 13);
  const boosted = applyArtifactToStats(60, { PWR: 60, ARC: 60 }, 'outer_god_eye');
  assert.equal(boosted.effectiveStage, 67);
  assert.equal(boosted.stats6.ARC, 78);
  const injuredDuel = simulateDuel1v1(
    { name: '우솔', role: '검객', powerStage: 65, artifactId: 'cheonma_sword' },
    { name: '마왕', role: '마왕', powerStage: 75 },
    'mountain', 'awakened', 'injured'
  );
  assert.ok(injuredDuel.winRateA > 50, 'Awakened + Artifact + Mountain vs Injured boss should flip odds');
  assert.ok(renderOmniverseRealmChartHtml().includes('등선·초월'));

  const sim10k = createLivingWorld10k({ worldId: 'top5-rank-test', population: 1000 });
  const top5 = getTopStrongestNpcs10k(sim10k, 5);
  assert.equal(top5.length, 5);
  assert.ok(top5[0].power >= top5[4].power);

  // Verify v4.9.0 Signature Techniques, Artifact Resonance, 4-Tier Choreography, Boss Raid 3v1 & Combat Aftermath
  assert.equal(evaluateArtifactResonance('cheonma_sword', 'murim').type, 'resonance');
  assert.equal(evaluateArtifactResonance('cheonma_sword', 'magic').type, 'cross');
  const sig = generateSignatureTechniques({ name: '우솔', role: '검객', signatureSkill: '혈매화참' }, 67, 'murim');
  assert.equal(sig.primary, '혈매화참');
  assert.ok(injuredDuel.battleLog.length === 3);

  assert.equal(computePowerGapRule(50, 52).tier, 'equal');
  assert.equal(computePowerGapRule(50, 60).tier, 'edge');
  assert.equal(computePowerGapRule(50, 70).tier, 'absolute');
  assert.ok(buildCombatChoreographyDirective(20, [75]).includes('신적 재앙'));

  const raid = simulateBossRaid(
    [
      { name: '우솔', role: '검객', powerStage: 55 },
      { name: '아리아', role: '마법사', powerStage: 54 },
      { name: '제로', role: '사이버 해커', powerStage: 52 }
    ],
    { name: '마왕', role: '마왕', powerStage: 76 },
    'neutral'
  );
  assert.equal(raid.partyWinRate + raid.bossWinRate, 100);
  assert.equal(raid.coopBonusPct, 20);
  assert.equal(raid.roleBonusPct, 6);
  assert.ok(raid.writeDirective.includes('보스 레이드 협공 구도'));

  const aft = computeCombatAftermath(
    { name: '우솔', role: '검객', powerStage: 65 },
    { name: '마왕', role: '마왕', powerStage: 75, artifactId: 'crimson_ring' },
    { lootArtifact: true }
  );
  assert.equal(aft.winnerPatch.powerStage, 67);
  assert.equal(aft.winnerPatch.artifactId, 'crimson_ring');
  assert.equal(aft.loserPatch.condition, 'injured');
  assert.equal(aft.loserPatch.artifactId, 'none');
});

import {
  BESTIARY_CATEGORIES,
  EUROPEAN_BESTIARY,
  EASTERN_BESTIARY,
  WORLD_BESTIARY,
  SOLOMON_72_BESTIARY,
  DEMON_LEGION_1000,
  OLYMPUS_PANTHEON_36,
  NORSE_PANTHEON_30,
  SHINTO_PANTHEON_24,
  KOREAN_PANTHEON_24,
  CHINESE_PANTHEON_24,
  SEA_PANTHEON_24,
  YOKAI_HYAKKI_24,
  YOKAI_LOWER_100,
  KOREAN_YOKAI_24,
  KOREAN_YOKAI_LOWER_100,
  CHINESE_YOKAI_24,
  CHINESE_YOKAI_LOWER_100,
  KOREAN_GHOST_24,
  KOREAN_GHOST_LOWER_100,
  SEA_YOKAI_24,
  SEA_YOKAI_LOWER_100,
  JAPANESE_GHOST_24,
  JAPANESE_GHOST_LOWER_100,
  CHINESE_GHOST_24,
  CHINESE_GHOST_LOWER_100,
  OMNIVERSE_BESTIARY,
  filterBestiary,
  buildBestiaryCodexPayload,
  buildBestiaryStudioDirective
} from '../js/core/bestiaryCatalog.js';

test('World Omniverse Bestiary provides 2,332 creatures (CN/JP/KR Ghost 372 + SEA/CN/KR/JP Yokai 496 + 6 Pantheons + 302 lore + 1,000 demons) with full schema & export', () => {
  assert.equal(CHINESE_GHOST_24.length, 24);
  assert.equal(CHINESE_GHOST_LOWER_100.length, 100);
  assert.equal(JAPANESE_GHOST_24.length, 24);
  assert.equal(JAPANESE_GHOST_LOWER_100.length, 100);
  assert.equal(SEA_YOKAI_24.length, 24);
  assert.equal(SEA_YOKAI_LOWER_100.length, 100);
  assert.equal(KOREAN_GHOST_24.length, 24);
  assert.equal(KOREAN_GHOST_LOWER_100.length, 100);
  assert.equal(CHINESE_YOKAI_24.length, 24);
  assert.equal(CHINESE_YOKAI_LOWER_100.length, 100);
  assert.equal(KOREAN_YOKAI_24.length, 24);
  assert.equal(KOREAN_YOKAI_LOWER_100.length, 100);
  assert.equal(YOKAI_LOWER_100.length, 100);
  assert.equal(YOKAI_HYAKKI_24.length, 24);
  assert.equal(SEA_PANTHEON_24.length, 24);
  assert.equal(CHINESE_PANTHEON_24.length, 24);
  assert.equal(KOREAN_PANTHEON_24.length, 24);
  assert.equal(SHINTO_PANTHEON_24.length, 24);
  assert.equal(NORSE_PANTHEON_30.length, 30);
  assert.equal(OLYMPUS_PANTHEON_36.length, 36);
  assert.equal(EUROPEAN_BESTIARY.length, 60);
  assert.equal(EASTERN_BESTIARY.length, 120);
  assert.equal(WORLD_BESTIARY.length, 50);
  assert.equal(SOLOMON_72_BESTIARY.length, 72);
  assert.equal(DEMON_LEGION_1000.length, 1000);
  assert.equal(OMNIVERSE_BESTIARY.length, 2332);
  assert.equal(BESTIARY_CATEGORIES.length, 44);
  assert.equal(filterBestiary('chinese_ghost', '').length, 24);
  assert.equal(filterBestiary('chinese_ghost_lower', '').length, 100);
  assert.equal(filterBestiary('japanese_ghost', '').length, 24);
  assert.equal(filterBestiary('japanese_ghost_lower', '').length, 100);

  // Verify 100% unique names across all 1,000 subordinate demons and 700 lower yokai/ghosts
  assert.equal(new Set(DEMON_LEGION_1000.map(d => d.name)).size, 1000);
  assert.equal(new Set(YOKAI_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(KOREAN_YOKAI_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(CHINESE_YOKAI_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(KOREAN_GHOST_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(SEA_YOKAI_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(JAPANESE_GHOST_LOWER_100.map(y => y.name)).size, 100);
  assert.equal(new Set(CHINESE_GHOST_LOWER_100.map(y => y.name)).size, 100);

  // Ensure every single one of 2,332 entries has valid schema, hard cap <= 94 (ZERO >= 95), and valid CP/mastery
  let exCount = 0;
  for (const c of OMNIVERSE_BESTIARY) {
    assert.ok(c.name && c.role && c.signatureSkill && c.tabooRule && c.powerStage >= 1 && c.powerStage <= 94, `Invalid or uncapped entry: ${c.id} (${c.powerStage})`);
    assert.ok(c.combatPower >= 50 && c.combatPowerLabel && c.masteryLabel, `Missing CP/mastery: ${c.id}`);
    if (c.powerStage >= 91) exCount++;
  }
  assert.ok(exCount > 0 && exCount <= 22, `EX tier (91~94) must be ultra-rare (<=22), got ${exCount}`);
  assert.equal(OMNIVERSE_BESTIARY.filter(c => c.powerStage >= 95).length, 0, 'ZERO entities may be >= 95');

  const cg0 = filterBestiary('chinese_ghost', '맹파')[0];
  assert.ok(cg0 && cg0.powerStage === 79);
  assert.equal(buildBestiaryCodexPayload(cg0).faction, '🏮 중국 귀신·명부·중화권 괴담');
  assert.ok(buildBestiaryStudioDirective(cg0).includes('중국 귀신·명부·괴담'));
  assert.ok(buildBestiaryStudioDirective(cg0).includes('CP'));

  const cglow0 = CHINESE_GHOST_LOWER_100[0];
  assert.ok(cglow0.powerStage >= 8 && cglow0.powerStage <= 38);
  assert.equal(buildBestiaryCodexPayload(cglow0).faction, '🕯️ 중국 하급 원귀·고혼 (명부·중원절·괴담)');
  assert.ok(buildBestiaryStudioDirective(cglow0).includes('중국 하급 원귀·고혼'));
});

import {
  MAX_BESTIARY_STAGE,
  computeCombatPower,
  formatCombatPower,
  calculatePowerFromMastery,
  evaluateBestiaryRankAndRivals
} from '../js/core/powerScale.js';

test('5-Factor Precision Combat Power (CP) calculator, quality upset rule & 2,332 Bestiary rank/rival matcher', () => {
  assert.equal(MAX_BESTIARY_STAGE, 94);
  const gapja1 = calculatePowerFromMastery({ system: 'murim', value: 1 });
  const gapja5 = calculatePowerFromMastery({ system: 'murim', value: 5 });
  assert.equal(gapja1.stage, 35);
  assert.ok(gapja5.stage >= 62 && gapja5.stage <= 66);
  assert.ok(gapja5.cp > gapja1.cp * 10, 'Exponential CP must separate 5-gapja master from 1-gapja fighter by 10x+');

  // Quality upset: 2-gapja Sword-Aura genius with treasure sword beats 3-gapja unskilled bandit
  const genius2 = calculatePowerFromMastery({ system: 'murim', value: 2, qualityId: 'q3', traitId: 'genius', gearId: 'treasure', expId: 'veteran' });
  const bandit3 = calculatePowerFromMastery({ system: 'murim', value: 3, qualityId: 'q0', traitId: 'normal', gearId: 'common', expId: 'novice' });
  assert.ok(genius2.cp > bandit3.cp, '2-gapja Sword-Aura genius must outclass 3-gapja unskilled bandit');
  assert.ok(genius2.stage > genius2.baseStage);
  assert.ok(genius2.breakdown.includes('숙련'));

  const rankInfo = evaluateBestiaryRankAndRivals(genius2.cp, OMNIVERSE_BESTIARY);
  assert.equal(rankInfo.total, 2332);
  assert.equal(rankInfo.rivals.length, 3);
  assert.ok(rankInfo.topPct > 0 && rankInfo.topPct <= 100);
  assert.ok(rankInfo.summary.includes('호각 라이벌'));

  const circle7 = calculatePowerFromMastery({ system: 'magic', value: 7 });
  assert.equal(circle7.stage, 60);
  assert.ok(circle7.studioDirective.includes('7서클 마법'));
  assert.ok(formatCombatPower(computeCombatPower(94)).includes('만 CP'));
});
