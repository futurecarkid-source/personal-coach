// Frontera dura: src/engine/** es puro (sin React/DOM/three/dexie, sin Date.now, new Date(), Math.random).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'src/engine';
const FORBIDDEN_IMPORTS = /^(react|react-dom|react-router-dom|dexie|three|zustand)(\/|$)/;
const FORBIDDEN_PATTERNS: [RegExp, string][] = [
  [/\bDate\.now\s*\(/, 'Date.now()'],
  [/\bnew\s+Date\s*\(\s*\)/, 'new Date() sin argumento'],
  [/\bMath\.random\s*\(/, 'Math.random()'],
  [/\b(window|document|localStorage|sessionStorage|navigator)\b/, 'acceso al DOM/navegador'],
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
  });
}

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export function checkSource(file: string, raw: string): string[] {
  const src = stripComments(raw);
  const errors: string[] = [];
  for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const spec = m[1] ?? '';
    if (FORBIDDEN_IMPORTS.test(spec)) errors.push(`${file}: import prohibido "${spec}"`);
    if (/(^|\/)(app|data|viewer2d|viewer3d|audio|pwa)(\/|$)/.test(spec) && spec.startsWith('.'))
      errors.push(`${file}: el motor no puede importar de la capa de UI/datos ("${spec}")`);
  }
  for (const [re, label] of FORBIDDEN_PATTERNS)
    if (re.test(src)) errors.push(`${file}: uso prohibido de ${label}`);
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = existsSync(ROOT) ? walk(ROOT) : [];
  const errors = files.flatMap((f) => checkSource(f, readFileSync(f, 'utf8')));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`check-boundaries OK (${files.length} archivos en ${ROOT})`);
}
