import { writeFileSync } from 'node:fs';
import { ICON_SVG } from './app/logo.js';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
writeFileSync('icons/icon.svg', ICON_SVG(512));
const b = await chromium.launch(); const p = await b.newPage();
for (const [name, size, pad] of [['icon-180', 180, 0], ['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-maskable-512', 512, 0.06]]) {
  await p.setViewportSize({ width: size, height: size }); await p.setContent(`<body style="margin:0">${ICON_SVG(size, pad)}</body>`); await p.screenshot({ path: `icons/${name}.png` }); }
await b.close(); console.log('iconos listos');
