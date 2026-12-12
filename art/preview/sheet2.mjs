// node art/preview/sheet2.mjs out.png [--ghost] [--light] id1 id2 ...  -> contact sheet (6 frames por id)
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { MOTIONS } from '../motions.js';
import { renderMotionFrame } from '../figure.js';
const args = process.argv.slice(2);
const out = args.shift();
const ghost = args.includes('--ghost'), light = args.includes('--light');
const ids = args.filter((a) => !a.startsWith('--'));
const N = 6, W = 250, H = 188;
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1.4, viewport: { width: W * N + 10, height: (H + 4) * ids.length } });
let rows = '';
for (const id of ids) {
  const m = MOTIONS[id]; let c = '';
  for (let i = 0; i < N; i++) { const t = i / N; c += `<div class=c><div class=l>${id} ${t.toFixed(2)}</div>${renderMotionFrame(m, t, { bg: light ? '#eef1f6' : '#1b2030', width: W, ghost, viewBox: "60 40 360 270" })}</div>`; }
  rows += c;
}
await p.setContent(`<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${N},${W}px);gap:2px;font:10px sans-serif;color:#9ab"><style>.c{position:relative}.l{position:absolute;left:5px;top:3px;color:#8fa}svg{display:block}</style>${rows}</body></html>`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
