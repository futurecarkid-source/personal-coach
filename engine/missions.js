// Misiones de partido: llevan lo entrenado al juego. Antes: 2–3 misiones medibles. Después: reflexión que alimenta el modelo.
import { clamp } from './recommender.js';
const M = (tag, text, pos = 'all') => ({ tag, text, pos });
export const MISSIONS = [
  M('escaneo', 'Antes de recibir, mira por encima del hombro 2 veces. Cuenta cuántas veces lo lograste.'), M('escaneo', 'Antes de cada saque o pase atrás, mira dónde está el espacio libre.'),
  M('primer_toque', 'Orienta tu primer toque hacia el espacio libre en al menos 5 recepciones.'), M('pie_debil', 'Haz 3 pases cortos con tu pie débil sin que nadie te lo pida.'),
  M('confianza', 'Pide el balón 5 veces en el primer tiempo (con "mío" o con la mano).'), M('confianza', 'Intenta UNA jugada de las difíciles cuando haya 2 m de espacio. Cuentan los intentos, no los aciertos.'),
  M('resiliencia', 'Después de un error, usa tu palabra clave y vuelve a posición en 3 segundos.'), M('respiracion', 'Haz tus 4 respiraciones antes de salir y en cada pausa.'),
  M('decision', 'Antes de cada pase, elige entre 2 opciones y toma la de menor riesgo si hay duda.'), M('desmarque', 'Haz 3 desmarques de ruptura cuando el pasador levante la cabeza.', ['DC', 'EX', '10']),
  M('1v1', 'Si te quedas de frente a un defensa con espacio, mira su pie de apoyo y decide lado.', ['EX', 'DC', '10']), M('remate', 'Busca 2 remates de primera con el pie de apoyo firme.', ['DC', '10', 'EX']),
  M('presion', 'Presiona al primer pase atrás o mal control del rival, con carrera curva.'), M('posicion', 'Cada vez que no tengas el balón, ubícate en una línea de pase y comunica.', ['MC', '10']),
  M('pase', 'Haz un cambio de frente preciso cuando el equipo esté cargado a un lado.', ['MC', '10']), M('centro', 'Cruza raso al punto penal en 3 ocasiones.', ['EX']),
  M('velocidad', 'Haz 3 carreras a máxima velocidad al espacio (aunque no te den el balón).'), M('enfoque', 'Cuando te distraigas, vuelve a tu palabra clave y a la respiración.'),
];
export function matchMissions(state, n = 3) {
  const pos = state.profile.positions[0]; const weak = state.profile.weakTags.map((w) => w.tag);
  const score = (m) => (weak.includes(m.tag) ? 2 : 0) + (m.pos === 'all' || (state.profile.posAll || [pos]).some((q) => m.pos.includes(q)) ? 1 : -5) + ((state.model.aff[m.tag] || 0) < 0.5 ? 0.3 : 0) - ((state.missionsDone?.[m.text] || 0) >= 3 ? 1.5 : 0);
  const sorted = [...MISSIONS].sort((a, b) => score(b) - score(a)); const out = [], used = new Set();
  for (const m of sorted) { if (used.has(m.tag)) continue; used.add(m.tag); out.push(m); if (out.length >= n) break; } return out;
}
// Reflexión post-partido: {missions:{texto:true/false}, confBefore:1-10, confAfter:1-10, enjoyed:1-5, minutes}
export function postMatch(state, date, r = {}) {
  const log = (state.matchLog ??= []); const done = (state.missionsDone ??= {});
  const entry = { date, confBefore: clamp(+r.confBefore || 5, 1, 10), confAfter: clamp(+r.confAfter || 5, 1, 10), enjoyed: clamp(Math.round(+r.enjoyed) || 3, 1, 5), minutes: clamp(+r.minutes || 0, 0, 120), ok: 0, total: 0 };
  for (const m of MISSIONS) if (r.missions && Object.hasOwn(r.missions, m.text)) { entry.total++; if (r.missions[m.text] === true) { entry.ok++; done[m.text] = (done[m.text] || 0) + 1; state.model.aff[m.tag] = clamp((state.model.aff[m.tag] || 0) + 0.08, -1, 1); } }
  log.push(entry); if (log.length > 200) log.shift();
  const wins = []; if (entry.ok) wins.push(`Cumpliste ${entry.ok} de ${entry.total} misiones.`); if (entry.confAfter > entry.confBefore) wins.push(`Tu confianza subió de ${entry.confBefore} a ${entry.confAfter}.`); if (entry.minutes >= 30) wins.push(`Jugaste ${entry.minutes} minutos.`);
  return { entry, wins: wins.length ? wins : ['Competir ya es ganar experiencia. Anota una cosa que aprendiste.'], trend: confidenceTrend(state) };
}
export function confidenceTrend(state) { const l = (state.matchLog || []).slice(-5); if (l.length < 2) return null; const f = (x) => x.reduce((s, e) => s + e.confAfter, 0) / x.length; const h = Math.floor(l.length / 2); return +(f(l.slice(h)) - f(l.slice(0, h))).toFixed(2); }
