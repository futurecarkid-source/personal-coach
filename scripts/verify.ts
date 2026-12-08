// npm run verify: encadena los pasos que existan, en orden; se detiene en el primer fallo.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

type Step = { name: string; cmd: string; when?: () => boolean };
const has = (p: string) => () => existsSync(p);

const steps: Step[] = [
  { name: 'tipos', cmd: 'npx tsc --noEmit' },
  { name: 'lint', cmd: 'npx eslint .' },
  { name: 'fronteras del motor', cmd: 'npx tsx scripts/check-boundaries.ts' },
  { name: 'contraste', cmd: 'npx tsx scripts/check-contrast.ts', when: has('scripts/check-contrast.ts') },
  { name: 'base de conocimiento', cmd: 'npx tsx scripts/validate-kb.ts', when: has('scripts/validate-kb.ts') },
  { name: 'pruebas unitarias', cmd: 'npx vitest run tests/unit' },
  { name: 'pruebas de propiedades', cmd: 'npx vitest run tests/property', when: () => existsSync('tests/property') && hasTests('tests/property') },
  { name: 'simulación', cmd: 'npx tsx scripts/simulate.ts', when: has('scripts/simulate.ts') },
  { name: 'build', cmd: 'npx vite build' },
  { name: 'presupuestos de tamaño', cmd: 'npx tsx scripts/check-budgets.ts', when: has('scripts/check-budgets.ts') },
  { name: 'e2e (Chromium emulado; WebKit si E2E_WEBKIT=1)', cmd: 'npx playwright test', when: () => existsSync('playwright.config.ts') && hasTests('tests/e2e') },
];

import { readdirSync } from 'node:fs';
function hasTests(dir: string): boolean {
  return existsSync(dir) && readdirSync(dir).some((f) => /\.(test|spec)\.ts$/.test(f));
}

let n = 0;
for (const s of steps) {
  if (s.when && !s.when()) { console.log(`- ${s.name}: (aún no aplica)`); continue; }
  n++;
  console.log(`\n▶ ${s.name}: ${s.cmd}`);
  const r = spawnSync(s.cmd, { shell: true, stdio: 'inherit' });
  if (r.status !== 0) { console.error(`\n✖ verify falló en "${s.name}"`); process.exit(r.status ?? 1); }
}
console.log(`\n✔ verify OK (${n} pasos ejecutados)`);
