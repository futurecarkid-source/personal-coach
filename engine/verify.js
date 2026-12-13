// Verificador de invariantes: si algo (un bug, un archivo manipulado) rompe la seguridad, lo detecta.
import { byId } from './library.js';
import { DAY_TYPES, HARD_TYPES, limits } from './rules.js';
export function verifyPlan(state) {
  const errors = []; const { plan, profile } = state; if (!plan?.weeks?.length) return { ok: false, errors: ['sin plan'] };
  let prev = null; let prevType = null;
  plan.weeks.forEach((w, wi) => {
    const lim = limits(profile, w.mult); let contacts = 0, sessions = 0, rest = 0;
    for (const d of w.days) {
      const ss = [d.session, ...(d.extras || [])].filter(Boolean);
      if (!d.session) rest++; else sessions++;
      if (d.session && HARD_TYPES.has(d.session.type) && prevType && HARD_TYPES.has(prevType)) errors.push(`${d.date}: dos días duros seguidos`);
      prevType = d.session ? d.session.type : null;
      for (const s of d.session ? [d.session] : []) {
        if (!DAY_TYPES[s.type]) errors.push(`${d.date}: tipo inválido`);
        if (s.minutes > lim.maxMinutes + 5) errors.push(`${d.date}: sesión de ${s.minutes} min`);
        if (s.contacts > lim.sessionContacts + 5) errors.push(`${d.date}: contactos de sesión ${s.contacts}`);
        if (s.items.length < (['MATCH', 'REC', 'TEC_L', 'TEST'].includes(s.type) ? 2 : 3)) errors.push(`${d.date}: sesión casi vacía`);
        contacts += s.contacts;
      }
      for (const s of ss) for (const it of s.items) {
        const e = byId[it.id]; if (!e) { errors.push(`${d.date}: ejercicio inexistente`); continue; }
        if (!e.eq.every((q) => profile.equipment.includes(q))) errors.push(`${d.date}: falta equipo para ${e.id}`);
        if (profile.flags.kneeOrHeel && e.impact >= 2) errors.push(`${d.date}: impacto alto con molestia (${e.id})`);
        if (it.sets < 1 || it.sets > 10) errors.push(`${d.date}: series fuera de rango`);
      }
    }
    if (rest < 1) errors.push(`semana ${w.n}: sin día de descanso`);
    if (contacts > lim.weekContacts + 10) errors.push(`semana ${w.n}: ${contacts} contactos > ${lim.weekContacts}`);
    const bl = w.baseLoad ?? w.load; if (prev != null && wi % 4 !== 0 && w.mult >= 1 && bl > prev * 1.2) errors.push(`semana ${w.n}: carga sube >20%`);
    prev = bl;
  });
  return { ok: errors.length === 0, errors };
}
