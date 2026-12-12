// Detecta estancamiento: buena asistencia pero sin mejora → cambia el estímulo (más variedad + reevaluación).
export function detectPlateau(state) {
  const snaps = state.progress.snapshots; if (snaps.length < 4) return { plateau: false };
  const last = snaps.slice(-4); const out = { plateau: false, pillars: [] };
  for (const p of ['tecnico', 'tactico', 'fisico', 'mental']) { const gain = last.at(-1).lvl[p] - last[0].lvl[p]; if (gain < 0.06) out.pillars.push(p); }
  const adh = (state.adherenceHistory || []).slice(-3); const adherent = adh.length >= 3 && adh.reduce((a, b) => a + b, 0) / adh.length >= 0.75;
  if (adherent && out.pillars.length) { out.plateau = true; out.action = 'Cambio de estímulo: más variantes nuevas de ' + out.pillars.join(', ') + ' y una prueba física extra esta semana.'; }
  return out;
}
export function applyPlateauAction(state) { const r = detectPlateau(state); if (r.plateau) { state.model.exploreBoost = 0.3; state.plateauNote = r.action; } else state.model.exploreBoost = 0; return r; }
