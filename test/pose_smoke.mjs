// Prueba real en Chromium (Playwright): sirve el repo, carga app/pose.js (wasm + modelo locales) y lo corre sobre un video.
// Uso: node test/pose_smoke.mjs   (requiere playwright y, opcional, ffmpeg)
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let code = 0;
try {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); const logs = [];
  page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  const ext = []; page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) ext.push(r.url()); });
  page.on('requestfailed', (r) => logs.push('requestfailed: ' + r.url()));
  // video de archivo vía ffmpeg (si existe): PNG del muñeco -> webm de 3 s
  let vid = null; const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'pose-'));
  try { await page.goto(`http://127.0.0.1:${port}/test/pose_smoke.html`); await page.waitForFunction('window.ready'); await page.setViewportSize({ width: 480, height: 360 });
    const svg = await page.evaluate(async () => { const m = await import('../art/figure.js'); return m.renderFigure({}, { bg: '#fff', width: 480 }); });
    fs.writeFileSync(path.join(tmp, 'f.svg'), svg); const p2 = await browser.newPage({ viewport: { width: 480, height: 360 } }); await p2.setContent(svg); await p2.screenshot({ path: path.join(tmp, 'f.png') }); await p2.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', path.join(tmp, 'f.png'), '-t', '3', '-r', '15', '-c:v', 'libvpx', '-pix_fmt', 'yuv420p', path.join(tmp, 'f.webm')]);
    fs.copyFileSync(path.join(tmp, 'f.webm'), path.join(root, 'test', '_smoke.webm')); vid = '/test/_smoke.webm';
  } catch (e) { logs.push('sin video ffmpeg: ' + e.message.split('\n')[0]); }
  const out = await page.evaluate((u) => window.run(u), vid);
  console.log(JSON.stringify(out, null, 1)); console.log(logs.join('\n'));
  console.log('peticiones externas:', ext.length ? ext.join(', ') : 'ninguna');
  if (out.fatal || out.errors.length || ext.length) code = 1;
  await browser.close();
} finally { srv.kill(); try { fs.unlinkSync(path.join(root, 'test', '_smoke.webm')); } catch { /* */ } }
process.exit(code);
