// Planificador: fases de pretemporada, progresión de carga con semana de descarga,
// límites de seguridad para 14 años, check-in diario, playlists de 7 días y revisión semanal.
import { EXERCISES } from './exercises.js';
import { createModel, selectDiverse, recordFeedback, decay, clamp, rng } from './recommender.js';
import { buildProfile } from './profile.js';

const DAY = 86400000;
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const dow = (iso) => (new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 = lunes
const diffDays = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);

// Bloques por tipo de día: {pillar, subs, share}
const B = (pillar, subs, share) => ({ pillar, subs, share });
export const DAY_TYPES = {
  TEC: { name: 'Técnica con balón', rpeCap: 8, blocks: [B('prep', ['calent'], .12), B('tecnico', ['dominio', 'regate', 'pase'], .4), B('tecnico', ['remate', 'giro'], .28), B('mental', ['confianza', 'reset', 'visual'], .08), B('rec', ['rec'], .12)] },
  FIS: { name: 'Explosividad y velocidad', rpeCap: 9, hard: true, blocks: [B('prep', ['calent'], .14), B('fisico', ['plyo', 'speed'], .3), B('fisico', ['agility'], .14), B('fisico', ['strength'], .2), B('fisico', ['core'], .08), B('rec', ['rec'], .14)] },
  FIS_S: { name: 'Fuerza, core y prevención', rpeCap: 7, blocks: [B('prep', ['calent'], .15), B('fisico', ['strength'], .35), B('fisico', ['core'], .2), B('fisico', ['plyo'], .1), B('rec', ['rec'], .2)] },
  TAC: { name: 'Táctica y mente', rpeCap: 7, blocks: [B('prep', ['calent'], .12), B('tactico', ['lectura', 'posicion', 'decision'], .3), B('tecnico', ['pase', 'dominio'], .28), B('mental', ['respiracion', 'visual', 'confianza', 'enfoque'], .18), B('rec', ['rec'], .12)] },
  INTEG: { name: 'Integrado tipo partido', rpeCap: 8, blocks: [B('prep', ['calent'], .12), B('tecnico', ['regate', 'remate', 'giro'], .25), B('tactico', ['decision', 'posicion'], .15), B('fisico', ['agility', 'speed'], .2), B('mental', ['reset', 'enfoque'], .1), B('rec', ['rec'], .18)] },
  TEC_L: { name: 'Técnica suave', rpeCap: 6, blocks: [B('prep', ['calent'], .15), B('tecnico', ['dominio', 'pase'], .5), B('mental', ['confianza', 'visual'], .15), B('rec', ['rec'], .2)] },
  REC: { name: 'Recuperación activa', rpeCap: 3, rest: true, blocks: [B('rec', ['rec'], .6), B('mental', ['respiracion', 'confianza', 'visual'], .3), B('prep', ['calent'], .1)] },
};
const WEEK = {
  3: ['TEC', null, 'FIS', null, 'TAC', null, null],
  4: ['TEC', null, 'FIS', 'TAC', null, 'INTEG', null],
  5: ['TEC', 'FIS', null, 'TAC', 'INTEG', 'TEC_L', null],
  6: ['TEC', 'FIS', 'TAC', null, 'INTEG', 'FIS_S', 'REC'],
};
// Playlists estilo Spotify: 7 días con énfasis por etiquetas (se personalizan con tu modelo).
export const PLAYLISTS = [
  { id: 'primer_toque', name: 'Primer toque', desc: 'Control orientado y velocidad de pensamiento.', boost: { primer_toque: 1, control: 0.8, escaneo: 0.6 }, days: ['TEC', null, 'TAC', null, 'TEC_L', null, null] },
  { id: 'explosion', name: 'Piernas de explosión', desc: 'Pliometría segura + velocidad + fuerza.', boost: { explosividad: 1, aceleracion: 0.8, salto: 0.6 }, days: ['FIS', null, 'FIS_S', null, 'INTEG', null, 'REC'] },
  { id: 'mente_crack', name: 'Mente de crack', desc: 'Confianza, reset de errores y respiración.', boost: { confianza: 1, resiliencia: 1, respiracion: 0.7 }, days: ['TAC', 'REC', 'TEC_L', null, 'TAC', null, 'REC'] },
  { id: 'uno_vs_uno', name: 'Extremo 1v1', desc: 'Regates y decisiones por banda.', boost: { '1v1': 1, regate: 0.8, cambio_ritmo: 0.7 }, days: ['TEC', null, 'INTEG', null, 'TEC', null, 'REC'] },
  { id: 'diez_vision', name: 'El 10 con visión', desc: 'Pase, giro y recepción entre líneas.', boost: { giro: 1, pase: 0.8, escaneo: 0.8, posicion: 0.6 }, days: ['TAC', null, 'TEC', null, 'INTEG', null, 'REC'] },
  { id: 'killer_9', name: 'Delantero killer', desc: 'Remate, desmarque y definición.', boost: { remate: 1, desmarque: 0.8, precision: 0.6 }, days: ['TEC', null, 'TAC', null, 'TEC', null, 'REC'] },
  { id: 'pie_debil', name: 'Los dos pies', desc: 'Pie débil en todo.', boost: { pie_debil: 1.2, control: 0.5, remate: 0.4 }, days: ['TEC', 'TEC_L', null, 'TEC', null, 'TEC_L', null] },
  { id: 'recarga', name: 'Semana de recarga', desc: 'Descarga activa antes de un partido o prueba.', boost: { prevencion: 1, movilidad: 1, confianza: 0.6 }, days: ['TEC_L', 'REC', null, 'TAC', null, 'REC', null] },
];

// --------- Límites de seguridad (14 años) ---------
export function limits(profile, loadMult = 1) {
  let c = 220 + 80 * (profile.levels.fisico - 1);          // contactos pliométricos por semana
  if (profile.flags.growthSpurt) c *= 0.6;                  // estirón: tendones/placas de crecimiento sensibles
  if (profile.flags.kneeOrHeel) c *= 0.4;
  if (profile.flags.injuryHistory) c *= 0.8;
  c *= Math.min(1, 0.7 + 0.3 * loadMult);
  return { weekContacts: Math.round(c), sessionContacts: Math.round(Math.min(c * 0.5, 140)), maxMinutes: profile.age <= 14 ? 90 : 105 };
}
const eligible = (e, profile, block, day) => {
  if (e.pillar !== block.pillar) return false;
  if (e.id === 'wu_balon' && day.hard) return false;
  if (block.subs && !block.subs.includes(e.sub)) return false;
  if (!e.eq.every((q) => profile.equipment.includes(q))) return false;
  if (e.rpe > day.rpeCap) return false;
  if (profile.flags.kneeOrHeel && e.impact >= 2) return false;
  if (profile.flags.growthSpurt && e.impact >= 3) return false;
  if (profile.flags.anxietyHigh && e.pressure >= 2) return false;
  if (e.pos !== 'all' && !profile.positions.some((p) => e.pos.includes(p))) return false;
  if (e.lvl > Math.ceil(profile.levels[e.pillar === 'prep' || e.pillar === 'rec' ? 'fisico' : e.pillar] + 1.2)) return false;
  return true;
};

function buildSession(profile, model, typeKey, minutes, ctx) {
  const dt = DAY_TYPES[typeKey]; const { used } = ctx; const items = []; const lim = ctx.lim;
  for (const bl of dt.blocks) {
    let budget = Math.round(minutes * bl.share); let guard = 0;
    while (budget >= 4 && guard++ < 4) {
      let cands = EXERCISES.filter((e) => eligible(e, profile, bl, dt) && !items.some((i) => i.id === e.id));
      cands = cands.filter((e) => e.min * 0.6 <= budget);
      cands = cands.filter((e) => !e.contacts || (used.week + e.contacts * 0.7 <= lim.weekContacts && used.session + e.contacts * 0.7 <= lim.sessionContacts));
      if (!cands.length) break;
      const e = selectDiverse(cands, { profile, model, day: ctx.day, boost: ctx.boost, r: ctx.r }, 1, items.map((i) => EXERCISES.find((x) => x.id === i.id)))[0];
      const scale = clamp(budget / e.min, 0.7, 1.4);
      const sets = Math.max(1, Math.round(e.sets * scale)); const mins = Math.round(e.min * scale);
      const contacts = e.contacts ? Math.round((e.contacts * sets) / e.sets) : 0;
      used.week += contacts; used.session += contacts; model.last[e.id] = ctx.day; model.seen[e.id] = (model.seen[e.id] || 0) + 1;
      items.push({ id: e.id, name: e.name, pillar: e.pillar, sub: e.sub, sets, reps: e.reps, min: mins, rpe: e.rpe, how: e.how, q: e.q, clip: e.clip, contacts });
      budget -= mins;
    }
  }
  const total = items.reduce((s, i) => s + i.min, 0);
  const load = items.reduce((s, i) => s + i.min * i.rpe, 0);
  return { type: typeKey, title: dt.name, items, minutes: total, load: Math.round(load), contacts: items.reduce((s, i) => s + i.contacts, 0), done: false };
}

function weekPhase(i, total) { const f = (i + 1) / total; return f <= 0.4 ? 'Base' : f <= 0.8 ? 'Desarrollo' : 'Afinación'; }
function weekMult(i) { return (i + 1) % 4 === 0 ? 0.78 : 1 + 0.09 * (i % 4); } // 1.0, 1.09, 1.18, 0.78 (descarga)

export function createState(answers, seed = 1) {
  const profile = buildProfile(answers);
  return { v: 1, seed, profile, model: createModel(profile), plan: null, extras: [], history: [], checkins: {} };
}
export function generatePlan(state, { startDate, weeks } = {}) {
  const { profile } = state; const model = { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } }; const total = weeks || profile.preseasonWeeks; const r = rng(state.seed + 7);
  const plan = { startDate, weeks: [] }; let prevLoad = null;
  for (let w = 0; w < total; w++) {
    let mult = weekMult(w), week = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const lim = limits(profile, mult); const used = { week: 0, session: 0 };
      const days = []; const sched = WEEK[profile.days];
      for (let d = 0; d < 7; d++) {
        const date = addDays(startDate, w * 7 + d); const t = sched[d];
        if (!t) { days.push({ date, rest: true, session: null }); continue; }
        used.session = 0;
        const dayIdx = w * 7 + d;
        const minutes = Math.round(clamp(profile.minutes * mult * (t === 'TEC_L' || t === 'REC' ? 0.7 : 1), 25, lim.maxMinutes));
        days.push({ date, rest: false, session: buildSession(profile, model, t, minutes, { used, lim, day: dayIdx, r, boost: {} }) });
      }
      const load = days.reduce((s, x) => s + (x.session?.load || 0), 0);
      week = { n: w + 1, phase: weekPhase(w, total), mult: +mult.toFixed(2), days, load, contacts: used.week };
      if (prevLoad == null || w % 4 === 3 || load <= prevLoad * 1.15) break;
      mult *= 0.92; // la carga no puede subir más de ~15% semana a semana
    }
    plan.weeks.push(week); prevLoad = week.load;
  }
  state.plan = plan; return plan;
}

// ---- Check-in diario: adapta la sesión de hoy según cómo estás ----
export function checkin(state, date, { energy = 3, sleep = 8, mood = 3, anxiety = 2, pain = 0 } = {}) {
  state.checkins[date] = { energy, sleep, mood, anxiety, pain };
  const day = state.plan?.weeks.flatMap((w) => w.days).find((d) => d.date === date);
  if (!day || !day.session) return { adapted: false, notes: [] };
  const s = day.session, notes = [];
  if (pain >= 6) { day.session = rebuild(state, date, 'REC'); day.session.note = 'Dolor alto: hoy solo recuperación. Si sigue mañana, habla con tus papás y un médico.'; notes.push('dolor'); return { adapted: true, notes, session: day.session }; }
  if (pain >= 3) { s.items = s.items.filter((i) => !i.contacts); s.minutes = s.items.reduce((a, i) => a + i.min, 0); notes.push('sin saltos por molestia'); }
  if (energy <= 2 || sleep < 6) { s.items = s.items.filter((i) => i.rpe <= 6); s.items.forEach((i) => (i.sets = Math.max(1, Math.round(i.sets * 0.7)))); notes.push('intensidad reducida por poca energía/sueño'); }
  if (anxiety >= 7 || mood <= 2) { const e = EXERCISES.find((x) => x.id === 'men_respiracion'); if (!s.items.some((i) => i.id === e.id)) s.items.unshift({ id: e.id, name: e.name, pillar: 'mental', sub: e.sub, sets: 1, reps: e.reps, min: e.min, rpe: 1, how: e.how, q: e.q, clip: null, contacts: 0 }); notes.push('respiración al inicio (ánimo/ansiedad)'); }
  s.minutes = s.items.reduce((a, i) => a + i.min, 0); s.load = Math.round(s.items.reduce((a, i) => a + i.min * i.rpe * 1, 0)); s.contacts = s.items.reduce((a, i) => a + i.contacts, 0);
  return { adapted: notes.length > 0, notes, session: s };
}
function rebuild(state, date, type) {
  const lim = limits(state.profile, 1); const used = { week: 0, session: 0 };
  return buildSession(state.profile, state.model, type, 35, { used, lim, day: diffDays(state.plan.startDate, date), r: rng(state.seed + 3), boost: {} });
}

// ---- Playlists (extras en el calendario) ----
export function addPlaylist(state, playlistId, startDate) {
  const pl = PLAYLISTS.find((p) => p.id === playlistId); if (!pl) throw new Error('playlist inexistente');
  const warnings = [], added = [];
  const r = rng(state.seed + startDate.length + playlistId.length);
  const all = state.plan.weeks.flatMap((w) => w.days);
  pl.days.forEach((t, i) => {
    if (!t) return;
    const date = addDays(startDate, i); const slot = all.find((d) => d.date === date); if (!slot) return;
    const lim = limits(state.profile, 1); const used = { week: 0, session: 0 };
    // Si ya hay sesión dura ese día, la extra baja a técnica suave; nunca 2 días FIS seguidos.
    const prev = all.find((d) => d.date === addDays(date, -1))?.session?.type;
    const type = slot.session && DAY_TYPES[slot.session.type].hard ? 'TEC_L' : prev === 'FIS' && t === 'FIS' ? 'FIS_S' : t;
    if (type !== t) warnings.push(`${date}: ${t} cambiado a ${type} para proteger tu recuperación`);
    const minutes = slot.session ? 30 : Math.round(state.profile.minutes * 0.8);
    const s = buildSession(state.profile, state.model, type, minutes, { used, lim, day: diffDays(state.plan.startDate, date), r, boost: pl.boost });
    s.extra = playlistId; s.title = `${pl.name} · ${s.title}`;
    slot.extras = slot.extras || []; slot.extras.push(s); added.push(date);
  });
  // chequeo de carga semanal
  for (const w of state.plan.weeks) {
    const load = w.days.reduce((s, d) => s + (d.session?.load || 0) + (d.extras || []).reduce((a, e) => a + e.load, 0), 0);
    w.loadWithExtras = load; if (load > w.load * 1.3) warnings.push(`Semana ${w.n}: demasiado volumen total (+${Math.round((load / w.load - 1) * 100)}%). Quita una sesión extra o muévela.`);
  }
  state.extras.push({ id: playlistId, startDate }); return { added, warnings };
}

// ---- Registro y revisión semanal ----
export function logSession(state, date, feedbackByExercise = {}) {
  const day = state.plan.weeks.flatMap((w) => w.days).find((d) => d.date === date); if (!day?.session) return;
  day.session.done = true; const idx = diffDays(state.plan.startDate, date);
  for (const it of day.session.items) { const e = EXERCISES.find((x) => x.id === it.id); recordFeedback(state.model, e, feedbackByExercise[it.id] || { done: true, enjoy: 3 }, idx); }
  state.history.push({ date, type: day.session.type, load: day.session.load });
}
export function weeklyReview(state, weekN) {
  const w = state.plan.weeks[weekN - 1]; const sessions = w.days.filter((d) => d.session); const done = sessions.filter((d) => d.session.done).length;
  const adherence = sessions.length ? done / sessions.length : 0; const out = { week: weekN, adherence: +adherence.toFixed(2), levels: { ...state.model.lvl }, suggestions: [] };
  if (adherence < 0.6) out.suggestions.push('Baja a un día menos o 15 min menos por sesión: mejor constante que perfecto.');
  const top = Object.entries(state.model.aff).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k); out.topTags = top;
  const low = Object.entries(state.model.lvl).sort((a, b) => a[1] - b[1])[0]; out.focusNext = low[0];
  return out;
}
// Cada semana: olvido suave + regenera semanas futuras con el modelo ya aprendido.
export function refreshPlan(state, fromDate) {
  const old = state.plan; decay(state.model, 7);
  const idx = Math.max(0, Math.floor(diffDays(old.startDate, fromDate) / 7));
  const remaining = old.weeks.length - idx; if (remaining <= 0) return old;
  const fresh = generatePlan({ ...state, plan: null }, { startDate: addDays(old.startDate, idx * 7), weeks: remaining });
  state.plan = { startDate: old.startDate, weeks: [...old.weeks.slice(0, idx), ...fresh.weeks.map((w, i) => ({ ...w, n: idx + i + 1 }))] };
  return state.plan;
}
