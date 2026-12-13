// Validación estricta de entradas: nada que venga del usuario/almacenamiento se usa sin pasar por aquí.
import { QUESTIONNAIRE } from './questionnaire.js';
export const isIso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const num = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v) ? +v : null;
export function sanitizeAnswers(raw) {
  const answers = {}, issues = []; const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  for (const q of QUESTIONNAIRE) {
    const v = Object.hasOwn(src, q.id) ? src[q.id] : undefined;
    if (v === undefined || v === null || v === '') { if (q.def != null) answers[q.id] = q.def; continue; }
    if (q.type === 'number') { const n = num(v); if (n == null) { issues.push(`${q.id}: no es número`); if (q.def != null) answers[q.id] = q.def; } else { if (n < q.min || n > q.max) issues.push(`${q.id}: fuera de rango, ajustado`); answers[q.id] = Math.min(q.max, Math.max(q.min, n)); } }
    else if (q.type === 'scale') { const n = num(v); if (n == null) issues.push(`${q.id}: no es número`); else answers[q.id] = Math.min(5, Math.max(1, Math.round(n))); }
    else if (q.type === 'single') { if (v !== null && typeof v === 'object') { issues.push(`${q.id}: opción inválida`); continue; } const o = q.opts.find((x) => String(x.v) === String(v)); if (o) answers[q.id] = o.v; else issues.push(`${q.id}: opción inválida`); }
    else if (q.type === 'multi') { const arr = Array.isArray(v) ? v.slice(0, 12) : []; const ok = [...new Set(arr.filter((x) => x === null || typeof x !== 'object').map(String))].filter((x) => q.opts.some((o) => String(o.v) === x)); answers[q.id] = ok; }
  }
  for (const k of Object.keys(src)) if (!QUESTIONNAIRE.some((q) => q.id === k)) issues.push(`${String(k).slice(0, 30)}: clave desconocida ignorada`);
  return { answers, issues };
}
