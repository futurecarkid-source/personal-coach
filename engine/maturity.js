// Crecimiento y madurez (estimación simple, NO diagnóstico). Estatura adulta ≈ (padre + madre + 13) / 2 (±8,5 cm).
import { clamp } from './recommender.js';
export function estimateMaturity({ age = 14, heightCm, fatherCm, motherCm, history = [] } = {}) {
  const ok = (v, a, b) => Number.isFinite(+v) && v >= a && v <= b; const out = { known: false, stage: 'desconocido', plyoMult: 1, growthSpurt: false, notes: [] };
  if (ok(heightCm, 120, 210)) {
    out.known = true;
    if (ok(fatherCm, 140, 210) && ok(motherCm, 135, 200)) { out.predictedAdult = Math.round((+fatherCm + +motherCm + 13) / 2); out.percentAdult = +clamp(heightCm / out.predictedAdult, 0.5, 1).toFixed(3); }
    const h = (history || []).filter((x) => x && Number.isFinite(+x.cm) && /^\d{4}-\d{2}-\d{2}$/.test(x.date)).sort((a, b) => a.date.localeCompare(b.date));
    if (h.length >= 2) { const a = h.at(-2), b = h.at(-1); const months = (Date.parse(b.date) - Date.parse(a.date)) / 2629800000; if (months >= 0.7) out.velocityCmYear = +(((b.cm - a.cm) / months) * 12).toFixed(1); }
    const p = out.percentAdult;
    if ((p && p >= 0.84 && p < 0.93) || (out.velocityCmYear && out.velocityCmYear >= 7)) { out.stage = 'circa-PHV'; out.growthSpurt = true; out.plyoMult = 0.6;
      out.notes.push('Estás en la etapa de estirón (o cerca): tendones y huesos están más sensibles. El plan baja saltos y carga de carrera, y sube coordinación, técnica y movilidad.'); }
    else if (p && p < 0.84) { out.stage = 'pre-PHV'; out.notes.push('Aún te falta crecer: gran momento para técnica, coordinación y velocidad de pies.'); }
    else if (p) { out.stage = 'post-PHV'; out.notes.push('Ya pasaste lo más fuerte del estirón: puedes subir fuerza y potencia poco a poco.'); }
    else if (age <= 14) out.notes.push('Mide tu estatura cada mes: si creces más de 0,6 cm/mes el plan protege tus articulaciones automáticamente.');
  }
  return out;
}
export const habitTargets = (age) => ({ sleepHours: age <= 15 ? [8, 10] : [8, 9.5], waterLitres: age <= 14 ? 2 : 2.5, notes: ['Proteína en cada comida, fruta y verdura a diario.', 'No hagas dietas restrictivas: tu cuerpo necesita energía para crecer y entrenar.', 'Si tienes dudas de comida, consulta con un nutricionista deportivo.'] });
