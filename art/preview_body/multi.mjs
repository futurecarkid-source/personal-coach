// node art/preview_body/multi.mjs out.png id1 id2 ...  (4 fotogramas por animación, una fila cada una)
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { MOTIONS } from '../motions_body.js';
import { renderMotionFrame } from '../figure.js';
const [out, ...ids] = process.argv.slice(2);
const W = 300, H = 225, N = 5;
const rows = ids.map((id) => { let c = ''; for (let i = 0; i < N; i++) c += `<div class=c><div class=l>${id} ${(i / N).toFixed(2)}</div>${renderMotionFrame(MOTIONS[id], i / N, { bg: '#1b2030', width: W })}</div>`; return c; }).join('');
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1.2, viewport: { width: W * N, height: H * ids.length } });
await p.setContent(`<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${N},${W}px);font:11px sans-serif;color:#9ab"><style>.c{position:relative}.l{position:absolute;left:6px;top:4px}svg{display:block}</style>${rows}</body></html>`);
await p.screenshot({ path: out }); await b.close();
