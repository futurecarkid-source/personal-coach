// node art/preview_body/sheet.mjs id1 id2 ...  (sin args = todos) -> art/preview_body/<id>.png
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { MOTIONS } from '../motions_body.js';
import { renderMotionFrame } from '../figure.js';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MOTIONS);
const N = 6, W = 320, H = 240;
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1.5, viewport: { width: W * 3 + 8, height: H * 2 + 8 } });
for (const id of ids) {
  const m = MOTIONS[id];
  const cells = [];
  for (let i = 0; i < N; i++) { const t = i / N; cells.push(`<div class=c><div class=l>${id} t=${t.toFixed(2)}</div>${renderMotionFrame(m, t, { bg: '#1b2030', width: W })}</div>`); }
  await p.setContent(`<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(3,${W}px);gap:4px;font:11px sans-serif;color:#9ab"><style>.c{position:relative}.l{position:absolute;left:6px;top:4px}svg{display:block}</style>${cells.join('')}</body></html>`);
  await p.screenshot({ path: path.join(dir, id + '.png') });
}
await b.close();
