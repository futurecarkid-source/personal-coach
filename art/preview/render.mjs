// Uso: node art/preview/render.mjs  -> genera art/preview/sheet.png (hoja de poses) y poses sueltas
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { renderFigure } from '../figure.js';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
export const POSES = {
  de_pie: {},
  trote: { hN: 40, kN: 20, hF: -30, kF: 70, sN: -40, eN: 80, sF: 40, eF: 80, trunk: 8, aF: -20 },
  sentadilla: { hN: 95, kN: 110, hF: 95, kF: 110, aN: 15, aF: 15, trunk: 38, sN: 80, eN: 10, sF: 80, eF: 10 },
  plancha: { rot: 78, sN: 90, eN: 0, sF: 90, eF: 0, aN: -75, aF: -75, trunk: 0, head: -10 },
  puente: { rot: -90, hN: -55, kN: 95, hF: -55, kF: 95, sN: -10, eN: 5, sF: -10, eF: 5, aN: 40, aF: 40 },
  patada: { ball: { x: 38, y: 12 }, hN: 70, kN: 10, hF: -25, kF: 15, sN: -40, eN: 40, sF: 60, eF: 40, trunk: -8, aN: -30 },
  salto: { lift: 40, hN: 30, kN: 60, hF: 20, kF: 50, sN: 160, eN: 20, sF: 160, eF: 20, aN: -30, aF: -30 },
  sentado: { hN: 90, kN: 90, hF: 90, kF: 90, aN: 0, aF: 0, sN: 20, eN: 90, sF: 20, eF: 90, trunk: -3 },
};
export async function sheet(poses, out, cols = 4, opts = {}) {
  const names = Object.keys(poses);
  const cells = names.map((n) => `<div class=c><div class=l>${n}</div>${renderFigure(poses[n], Object.assign({ bg: '#1b2030' }, opts))}</div>`).join('');
  const html = `<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},480px);gap:4px;font:12px sans-serif;color:#9ab"><style>.c{position:relative}.l{position:absolute;left:6px;top:4px}</style>${cells}</body></html>`;
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: opts.dsf || 2, viewport: { width: cols * 484, height: 364 * Math.ceil(names.length / cols) } });
  await p.setContent(html); await p.screenshot({ path: out }); await b.close();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await sheet(POSES, path.join(dir, 'sheet.png'), 4);
