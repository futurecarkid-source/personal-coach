// Cobertura semanal mínima (lo que la evidencia dice que no puede faltar) + relleno automático.
import { ALL as EXERCISES } from './library.js';
import { DAY_TYPES, eligible, HARD_TYPES } from './rules.js';
import { selectDiverse, clamp } from './recommender.js';
const nonRec = (s) => s && !['REC', 'TEST', 'MATCH'].includes(s.type);
const has = (s, f) => s.items.some(f);
export function requirements(profile, sessions) {
  const n = sessions.filter(nonRec).length; const r = [];
  r.push({ key: 'prevencion', need: Math.min(2, n), test: (s) => has(s, (i) => i.tags?.includes('prevencion') && i.pillar === 'fisico'), pick: (e) => e.tags.includes('prevencion') && e.pillar === 'fisico' && e.min <= 8 });
  if (!profile.flags.kneeOrHeel && !profile.flags.pain) r.push({ key: 'velocidad_max', need: Math.min(1, n), test: (s) => has(s, (i) => (i.tags?.includes('velocidad') || i.tags?.includes('aceleracion')) && i.rpe >= 7), pick: (e) => (e.tags.includes('velocidad') || e.tags.includes('aceleracion')) && e.rpe >= 7 && e.sub === 'speed', only: ['FIS', 'INTEG'] });
  if (profile.weakTags.some((w) => w.tag === 'pie_debil')) r.push({ key: 'pie_debil', need: Math.min(2, n), test: (s) => has(s, (i) => i.tags?.includes('pie_debil')), pick: (e) => e.tags.includes('pie_debil') && e.pillar === 'tecnico' && e.min <= 8, only: ['TEC', 'TEC_L', 'TAC', 'INTEG'] });
  r.push({ key: 'mental', need: Math.min(3, n), test: (s) => has(s, (i) => i.pillar === 'mental'), pick: (e) => e.pillar === 'mental' && e.min <= 8 });
  r.push({ key: 'tactico', need: Math.min(2, n), test: (s) => has(s, (i) => i.pillar === 'tactico'), pick: (e) => e.pillar === 'tactico' && e.min <= 10 });
  r.push({ key: 'tecnico', need: Math.min(3, n), test: (s) => has(s, (i) => i.pillar === 'tecnico'), pick: (e) => e.pillar === 'tecnico' && e.min <= 10, only: ['TEC', 'TEC_L', 'TAC', 'INTEG', 'FIS_S'] });
  return r;
}
export function coverageReport(profile, sessions) { return requirements(profile, sessions).map((q) => ({ key: q.key, need: q.need, have: sessions.filter((s) => nonRec(s) && q.test(s)).length })); }
// Inserta (antes de la vuelta a la calma) el mejor ejercicio que cubra lo que falta. Respeta minutos máximos, contactos y reglas de elegibilidad.
export function ensureCoverage(state, week, lim, model, r, gw) {
  const { profile } = state; const sessions = week.days.map((d) => d.session).filter(Boolean);
  for (const q of requirements(profile, sessions)) {
    let have = sessions.filter((s) => nonRec(s) && q.test(s)).length; let guard = 0;
    while (have < q.need && guard++ < 6) {
      const slots = sessions.filter((s) => nonRec(s) && !q.test(s) && (!q.only || q.only.includes(s.type)) && s.minutes + 4 <= lim.maxMinutes).sort((a, b) => a.minutes - b.minutes);
      let done = false;
      for (const s of slots) {
        const dt = DAY_TYPES[s.type]; const dayIdx = gw * 7;
        const pool = EXERCISES.filter((e) => q.pick(e) && eligible(e, profile, { pillar: e.pillar }, { ...dt, rpeCap: Math.max(dt.rpeCap, q.key === 'velocidad_max' ? 8 : 0) }, { model: state.model, day: dayIdx }) && !s.items.some((i) => i.id === e.id) && s.minutes + e.min * 0.7 <= lim.maxMinutes && (!e.contacts || s.contacts + e.contacts * 0.7 <= lim.sessionContacts));
        if (!pool.length) continue;
        const e = selectDiverse(pool, { profile, model, day: dayIdx, boost: {}, r }, 1, [])[0]; const sets = Math.max(1, Math.round(e.sets * 0.7)); const min = Math.max(3, Math.round(e.min * 0.7));
        const contacts = e.contacts ? Math.round((e.contacts * sets) / e.sets) : 0; if (contacts && (s.contacts + contacts > lim.sessionContacts || week.contacts + contacts > lim.weekContacts)) continue;
        const k = s.items.findIndex((i) => i.pillar === 'rec');
        // makeItem vive en planner; se inyecta para evitar importación circular
        const it = (ensureCoverage.makeItem || (() => null))(e, sets, min); if (!it) continue;
        s.items.splice(k < 0 ? s.items.length : k, 0, it); s.minutes += min; s.load += Math.round(min * e.rpe); s.contacts += contacts; week.contacts += contacts; have++; done = true; break;
      }
      if (!done) break;
    }
  }
  return coverageReport(profile, sessions);
}
