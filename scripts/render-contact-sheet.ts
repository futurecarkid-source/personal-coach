// npm run figure:contact [-- <filtro>] : renderiza la hoja de contactos con Chromium y guarda un PNG.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { existsSync } from 'node:fs';

const only = process.argv[2];
const out = process.argv[3] ?? 'docs/3d/contacto.png';
mkdirSync('docs/3d', { recursive: true });
const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://localhost:5199/dev/contact.html${only ? `?only=${encodeURIComponent(only)}` : ''}`);
  await page.waitForFunction('window.__done === true', null, { timeout: 20000 }).catch(() => { throw new Error('No terminó de renderizar:\n' + errs.join('\n')); });
  await page.locator('#c').screenshot({ path: out });
  if (errs.length) console.error('Errores de consola:\n' + errs.join('\n'));
  console.log('OK ->', out);
} finally {
  await browser.close();
  await server.close();
}
