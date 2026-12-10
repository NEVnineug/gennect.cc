// Static site build: renders src/content/<lang>.mjs through src/render.mjs
// into index.html (UA) and en/index.html (EN). Run: npm run build
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage } from './render.mjs';
import { renderApp } from './render-app.mjs';
import appUk from './content/app-uk.mjs';
import appEn from './content/app-en.mjs';
import uk from './content/uk.mjs';
import en from './content/en.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Cache-busting version: hash of the CSS and JS that pages reference.
const version = createHash('sha1')
  .update(['css/site.css', 'css/app.css', 'js/site.js', 'js/demos.js', 'js/studio.js', 'js/app.js'].map((f) => readFileSync(join(root, f))).join(''))
  .digest('hex').slice(0, 10);

for (const [content, out] of [[uk, 'index.html'], [en, 'en/index.html']]) {
  const file = join(root, out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, renderPage(content, { version }));
  console.log('built', out);
}

// Client dashboard demo: app/ and en/app/ (opened after the configurator).
for (const [content, app, out, base] of [[uk, appUk, 'app/index.html', '../'], [en, appEn, 'en/app/index.html', '../../']]) {
  const file = join(root, out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, renderApp({ ...content, app }, { version, base }));
  console.log('built', out);
}
