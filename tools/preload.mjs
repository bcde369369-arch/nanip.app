// Writes into index.html which modules the page needs, so that the browser asks for all of them at once and not one layer after another.
// Run it after the version of any module has changed: node tools/preload.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMPORT = /(?:^|\n)\s*(?:import|export)\b[^'"`;]*?['"](\.{1,2}\/[^'"]+)['"]/g;

/** Every module that js/app.js brings with it, by address. */
export function modulesOf(html) {
  const [, start] = /<script type="module" src="\.\/([^"]+)"/.exec(html);
  const found = new Set([start]);
  for (const address of found) {
    const file = address.split('?')[0];
    for (const [, to] of readFileSync(join(root, file), 'utf8').matchAll(IMPORT)) found.add(relative(root, join(root, dirname(file), to)).replaceAll('\\', '/'));
  }
  return [...found];
}
export const withPreload = html => html.replace(/(<!-- preload[^>]*-->\n)[\s\S]*?(  <!-- \/preload -->)/, (_, open, close) => `${open}${modulesOf(html).map(m => `  <link rel="modulepreload" href="./${m}">\n`).join('')}${close}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(root, 'index.html');
  const html = readFileSync(file, 'utf8');
  writeFileSync(file, withPreload(html));
  console.log(modulesOf(html).length, 'modules');
}
