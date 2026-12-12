// Uso: node art/preview_ball/sheets.mjs [id ...]  -> art/preview_ball/<id>.png (contact sheet 4x2)
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { renderMotionFrame } from '../figure.js';
import { MOTIONS } from '../motions_ball.js';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(MOTIONS);
const NF = 8;
const b = await chromium.launch();
const p = await b.newPage({ deviceScaleFactor: 1, viewport: { width: 4 * 484, height: 2 * 364 } });
for (const id of ids) {
  const m = MOTIONS[id];
  const ts = m.keys.slice(0, -1).map((k) => k.t);
  const pick = ts.length <= NF ? ts : Array.from({ length: NF }, (_, i) => ts[Math.round(i * (ts.length - 1) / (NF - 1))]);
  const cells = pick.map((t) => `<div class=c><div class=l>${id} t=${t.toFixed(3)}</div>${renderMotionFrame(m, t, { bg: '#1b2030' })}</div>`).join('');
  await p.setContent(`<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,480px);gap:4px;font:12px sans-serif;color:#9ab"><style>.c{position:relative}.l{position:absolute;left:6px;top:4px}</style>${cells}</body></html>`);
  await p.screenshot({ path: path.join(dir, id + '.png') });
}
await b.close();
