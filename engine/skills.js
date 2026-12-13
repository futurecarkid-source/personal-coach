// Escaleras de habilidad: cada familia de ejercicios (fam) tiene pasos 1..8. La dificultad se ajusta al "punto de desafío":
// el aprendizaje es máximo cuando aciertas ~70–85 %. Si aciertas >88 % sube; si <55 % baja. Estimación bayesiana (Beta) con olvido.
import { clamp } from './recommender.js';
export function buildLadders(lib) { const m = new Map(); for (const e of lib) { const f = e.fam || e.id; if (!m.has(f)) m.set(f, []); m.get(f).push(e); } for (const a of m.values()) a.sort((x, y) => (x.step || x.lvl) - (y.step || y.lvl)); return m; }
const validFam = (f) => typeof f === 'string' && /^[a-z0-9_]{2,60}$/.test(f) && f !== '__proto__' && f !== 'constructor' && f !== 'prototype';
// Mapa sin prototipo: ninguna clave puede alcanzar Object.prototype.
export const skillOf = (model, fam) => { if (!validFam(fam)) throw new Error('familia inválida'); const m = (model.skill ??= Object.create(null)); return (m[fam] ??= { a: 0, b: 0, step: null, last: -1, n: 0 }); };
// Registra un intento: made de total (p. ej. 7 de 10). Olvido suave 10 % para que mande lo reciente.
export function recordAttempt(model, fam, made, total, day = 0, top = 8) {
  if (!validFam(fam) || !Number.isFinite(+made) || !Number.isFinite(+total) || total <= 0 || total > 500) return null; made = clamp(+made, 0, +total);
  const s = skillOf(model, fam); s.a = s.a * 0.9 + made; s.b = s.b * 0.9 + (total - made); s.n += total; s.last = day; s.top = top; evaluate(s, top); return s;
}
function evaluate(s, top) {
  if (s.step == null || s.a + s.b < 8) return; const p = successRate(s);
  if (p > 0.88 && s.step < top) { s.step++; s.a *= 0.3; s.b *= 0.3; s.promoted = true; }
  else if (p < 0.55 && s.step > 1) { s.step--; s.a *= 0.3; s.b *= 0.3; s.promoted = false; }
}
export const successRate = (s) => (s.a + 1) / (s.a + s.b + 2);
// Paso objetivo para hoy (solo lectura). Inicial según nivel del jugador en el pilar; recordAttempt lo sube/baja de a uno.
export function targetStep(model, fam, ladder, playerLevel = 2) {
  if (!Number.isFinite(playerLevel)) playerLevel = 2;
  const s = skillOf(model, fam); const top = ladder.at(-1).step || ladder.length;
  if (s.step == null) s.step = clamp(Math.round(((playerLevel - 1) / 4) * (top - 1)) + 1, 1, top);
  return s.step;
}
export function variantFor(model, fam, ladder, playerLevel) { const st = targetStep(model, fam, ladder, playerLevel); return ladder.reduce((best, e) => (Math.abs((e.step || e.lvl) - st) < Math.abs((best.step || best.lvl) - st) ? e : best), ladder[0]); }
// Etapa de transferencia: cuando el paso 'aislado' domina, se pasa a presión → decisión → juego (lo que lleva la magia al partido).
export const STAGE_ORDER = ['aislado', 'presion', 'decision', 'juego'];
