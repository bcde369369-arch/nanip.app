import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const part = (from, to) => html.slice(html.indexOf(from), html.indexOf(to));

test('The desk keeps the scene list, the text and the tools apart', () => {
  const list = part('<aside class="desk-list"', '<div class="desk-main">');
  const main = part('<div class="desk-main">', '<aside class="desk-tools"');
  const tools = part('<aside class="desk-tools"', '<!-- STEP 4');
  assert.match(list, /id="studioChapterTabs"/);
  assert.match(main, /id="studioPrologue"/);
  for (const id of ['aiDraftWriteBtn', 'aiContinueSceneBtn', 'storyBiblePanel', 'authorDirectionNote', 'humanizerPanel']) assert.ok(tools.includes(`id="${id}"`), id);
});

test('No studio button that the app listens to went missing or appears twice', () => {
  const studio = part('<div id="studioModal"', '<!-- Cloud Sync');
  const ids = [...studio.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of app.matchAll(/\$\('((?:studio|editor|ai|direct|bible|author|chapter)\w+)'\)\??\.addEventListener/g)) {
    if (!html.includes(`id="${id}"`)) assert.fail(`${id} is not on the page`);
  }
});

test('Focus writing styles aim at the studio window', () => {
  assert.ok(!/editor-zen-active #studioModal \.modal-card/.test(css));
  assert.match(css, /editor-zen-active \.desk-tools/);
  assert.match(html, /class="modal studio-modal"/);
});
