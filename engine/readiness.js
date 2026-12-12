// Preparación diaria, carga aguda:crónica (ACWR) y avisos de bienestar. Nada de esto es diagnóstico.
import { clamp } from './recommender.js';
const DAYMS = 86400000, t = (iso) => Date.parse(iso + 'T00:00:00Z');
export function readinessScore(c) {
  const e = clamp(c.energy ?? 3, 1, 5), sl = clamp(c.sleep ?? 8, 3, 12), m = clamp(c.mood ?? 3, 1, 5), a = clamp(c.anxiety ?? 2, 0, 10), p = clamp(c.pain ?? 0, 0, 10);
  return Math.round(100 * (0.28 * (e - 1) / 4 + 0.26 * clamp((sl - 4) / 5, 0, 1) + 0.18 * (m - 1) / 4 + 0.14 * (1 - a / 10) + 0.14 * (1 - p / 10)));
}
export function readinessTrend(state, date) {
  const days = Object.keys(state.checkins).filter((d) => t(d) <= t(date) && t(date) - t(d) <= 7 * DAYMS).sort();
  if (!days.length) return null; let v = null;
  for (const d of days) { const s = readinessScore(state.checkins[d]); v = v == null ? s : 0.6 * v + 0.4 * s; }
  return Math.round(v);
}
// ACWR: carga de los últimos 7 días / promedio semanal de 28 días. >1.3 precaución, >1.5 riesgo.
export function acwr(state, date) {
  const h = state.history.filter((x) => t(x.date) <= t(date)); if (h.length < 4) return null;
  const first = Math.min(...h.map((x) => t(x.date))); if (t(date) - first < 14 * DAYMS) return null;
  const sum = (d) => h.filter((x) => t(date) - t(x.date) < d * DAYMS).reduce((s, x) => s + x.load, 0);
  const acute = sum(7), chronic = sum(28) / 4; if (chronic <= 0) return null;
  return +(acute / chronic).toFixed(2);
}
export function wellbeingAlerts(state, date) {
  const out = []; const recent = Object.keys(state.checkins).filter((d) => t(d) <= t(date) && t(date) - t(d) < 7 * DAYMS).sort().map((d) => ({ d, ...state.checkins[d] }));
  if (recent.filter((c) => c.anxiety >= 7).length >= 3 || recent.filter((c) => c.mood <= 2).length >= 3)
    out.push({ type: 'bienestar', msg: 'Has marcado ansiedad alta o ánimo bajo varios días. Cuéntaselo a tus papás o a tu psicólogo/médico: es normal pedir apoyo. Esta app te acompaña, pero no reemplaza a un profesional.' });
  const last3 = recent.slice(-3); if (last3.length === 3 && last3.every((c) => c.pain >= 3))
    out.push({ type: 'dolor', msg: 'Llevas 3 días con dolor. Descansa de saltos y sprints y que tus papás te lleven a un médico o fisioterapeuta.' });
  if (recent.length >= 4 && recent.slice(-4).every((c) => c.sleep < 6.5)) out.push({ type: 'sueno', msg: 'Estás durmiendo poco varios días. Es la mejor "pastilla" para crecer y rendir: intenta acostarte 45 min antes.' });
  const r = acwr(state, date); if (r != null && r > 1.5) out.push({ type: 'carga', msg: `Tu carga subió demasiado (ACWR ${r}). El plan baja el volumen unos días para evitar lesión.` });
  return out;
}
