import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'public/index.html'), 'utf8');
const css = readFileSync(join(root, 'public/styles.css'), 'utf8');
const js = readFileSync(join(root, 'public/app.js'), 'utf8');
let worker = readFileSync(join(root, 'src/worker.js'), 'utf8');

for (const [token, content] of [['"__HTML__"', html], ['"__CSS__"', css], ['"__JS__"', js]]) {
  if (!worker.includes(token)) throw new Error(`Placeholder ${token} tidak ditemukan di src/worker.js`);
  // WAJIB fungsi replacer: string replacement menafsirkan pola $ (mis. $$ di
  // app.js menjadi $) dan merusak aset yang disajikan -> SyntaxError di browser.
  worker = worker.replace(token, () => JSON.stringify(content));
}
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/worker.js'), worker);
console.log(`dist/worker.js ${(worker.length / 1024).toFixed(1)} KiB`);
