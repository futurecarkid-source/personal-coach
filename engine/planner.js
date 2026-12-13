// Planificador v2: fases, descarga, límites de seguridad, rotación, check-in + ACWR + preparación,
// partidos (taper/recuperación), pruebas cada 4 semanas, playlists, cambio de ejercicio y explicaciones.
import { ALL as EXERCISES, byId, clipFor, LADDERS } from './library.js';
import { recordAttempt, variantFor } from './skills.js';
import { ensureCoverage } from './coverage.js';
import { createModel, selectDiverse, recordFeedback, decay, clamp, rng, scoreExercise } from './recommender.js';
import { buildProfile } from './profile.js';
import { DAY_TYPES, WEEK, HARD_TYPES, limits, eligible } from './rules.js';
import { verifyPlan } from './verify.js';
import { learnSession, fitnessFatigue, effortFlag, fbOf, numOr } from './brain.js';
import { readinessScore, readinessTrend, acwr, wellbeingAlerts } from './readiness.js';
import { sanitizeAnswers, isIso } from './sanitize.js';

export { limits, DAY_TYPES };
const DAY = 86400000;
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
export const nextMonday = (iso) => addDays(iso, (7 - ((new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7)) % 7);
const clone = (x) => structuredClone(x);

export function makeItem(e, sets, min) {
  const contacts = e.contacts ? Math.round((e.contacts * sets) / e.sets) : 0;
  const reps = e.work ? (e.work.mode === 'time' ? `${e.work.sec} s` : `${e.work.reps}${e.work.perSide ? ' por lado' : ' reps'}`) : e.reps;
  return { id: e.id, name: e.name, pillar: e.pillar, sub: e.sub, sets, reps, min, rpe: e.rpe, how: e.how || (e.steps || []).join(' '), q: e.q, clip: clipFor(e.id), contacts, req: e.req, fam: e.fam, step: e.step, stage: e.stage, motion: e.motion, motionOpts: e.motionOpts, work: e.work, rest: e.rest, steps: e.steps, cues: e.cues, mistakes: e.mistakes, tags: e.tags, space: e.space };
}
// Ajusta series para respetar los límites reales de contactos (no los estimados). Devuelve null si ni con 1 serie cabe.
function fitItem(e, sets, mins, used, lim) {
  let it = makeItem(e, sets, mins);
  while (it.contacts && (used.week + it.contacts > lim.weekContacts || used.session + it.contacts > lim.sessionContacts) && sets > 1) it = makeItem(e, --sets, mins);
  return it.contacts && (used.week + it.contacts > lim.weekContacts || used.session + it.contacts > lim.sessionContacts) ? null : it;
}
ensureCoverage.makeItem = (e, sets, min) => makeItem(e, sets, min);
const stats = (items) => ({ minutes: items.reduce((s, i) => s + i.min, 0), load: Math.round(items.reduce((s, i) => s + i.min * i.rpe, 0)), contacts: items.reduce((s, i) => s + i.contacts, 0) });
const mk = (typeKey, items, extra = {}) => ({ type: typeKey, title: DAY_TYPES[typeKey].name, items, ...stats(items), done: false, ...extra });

// índice por pilar: eligible() descarta de entrada lo que no es del pilar, así que filtrar solo ese subconjunto da el mismo resultado y el mismo orden
const BY_PILLAR = new Map(); for (const e of EXERCISES) { if (!BY_PILLAR.has(e.pillar)) BY_PILLAR.set(e.pillar, []); BY_PILLAR.get(e.pillar).push(e); }
const pool = (pillar) => BY_PILLAR.get(pillar) || [];
function buildSession(profile, model, typeKey, minutes, ctx) {
  const dt = DAY_TYPES[typeKey]; const { used, lim } = ctx; const items = [];
  for (const bl of dt.blocks) {
    let budget = Math.round(minutes * bl.share), guard = 0;
    while (budget >= 4 && guard++ < 4) {
      let c = pool(bl.pillar).filter((e) => eligible(e, profile, bl, dt, { model: ctx.real || model, day: ctx.day }) && !items.some((i) => i.id === e.id) && e.min * 0.6 <= budget);
      c = c.filter((e) => !e.contacts || (used.week + e.contacts * 0.7 <= lim.weekContacts && used.session + e.contacts * 0.7 <= lim.sessionContacts));
      if (!c.length) break;
      const e = selectDiverse(c, { profile, model, day: ctx.day, boost: ctx.boost || {}, r: ctx.r }, 1, items.map((i) => byId[i.id]))[0];
      const scale = clamp(budget / e.min, 0.7, 1.4); const sets = Math.max(1, Math.round(e.sets * scale)); const mins = Math.max(2, Math.round(e.min * scale));
      const it = fitItem(e, sets, mins, used, lim); if (!it) { guard++; continue; } used.week += it.contacts; used.session += it.contacts;
      model.last[e.id] = ctx.day; model.seen[e.id] = (model.seen[e.id] || 0) + 1; items.push(it); budget -= mins;
    }
  }
  if (items.length < 3) { // poco equipo: relaja subcategorías para que nunca quede una sesión vacía
    const pillars = [...new Set(dt.blocks.map((b) => b.pillar))];
    for (const pl of pillars) { let g = 0; while (items.length < 3 && g++ < 3) {
      let c = pool(pl).filter((e) => eligible(e, profile, { pillar: pl }, dt, { model: ctx.real || model, day: ctx.day }) && !items.some((i) => i.id === e.id) && (!e.contacts || used.session + e.contacts * 0.7 <= lim.sessionContacts));
      if (!c.length) break; const e = selectDiverse(c, { profile, model, day: ctx.day, boost: ctx.boost || {}, r: ctx.r }, 1, [])[0];
      const it = fitItem(e, Math.max(1, Math.round(e.sets * 0.8)), e.min, used, lim); if (!it) { g++; continue; } used.week += it.contacts; used.session += it.contacts; items.push(it); } }
  }
  return mk(typeKey, items);
}
const phaseOf = (i, total) => { const f = (i + 1) / total; return f <= 0.4 ? 'Base' : f <= 0.8 ? 'Desarrollo' : 'Afinación'; };
const weekMult = (i) => ((i + 1) % 4 === 0 ? 0.78 : 1 + 0.09 * (i % 4));

export function createState(rawAnswers, seed = 1) {
  const { answers, issues } = sanitizeAnswers(rawAnswers);
  const profile = buildProfile(answers);
  return { v: 2, seed: (seed >>> 0) || 1, answers, issues, profile, model: createModel(profile), plan: null, extras: [], matches: [], history: [], checkins: {}, retests: [], progress: { xp: 0, pb: {}, snapshots: [] }, rate: {} };
}

export function generatePlan(state, { startDate, weeks, weekOffset = 0, totalWeeks, prevLoad: prev0 = null } = {}) {
  if (!isIso(startDate)) throw new Error('startDate debe ser AAAA-MM-DD');
  const { profile } = state; const total = clamp(Math.round(weeks || profile.preseasonWeeks), 1, 24); const grand = totalWeeks || weekOffset + total;
  const model = { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } };
  const r = rng(state.seed + 7 + weekOffset); const plan = { startDate, weeks: [] }; let prevLoad = Number.isFinite(+prev0) && prev0 > 0 ? +prev0 : null;
  for (let w = 0; w < total; w++) {
    const gw = w + weekOffset; let mult = weekMult(gw), week = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const lim = limits(profile, mult); const used = { week: 0, session: 0 }; const days = []; const sched = WEEK[profile.days] || WEEK[4];
      for (let d = 0; d < 7; d++) {
        const date = addDays(startDate, w * 7 + d), t = sched[d];
        if (!t) { days.push({ date, rest: true, session: null }); continue; }
        used.session = 0;
        const minutes = Math.round(clamp(profile.minutes * mult * (t === 'TEC_L' || t === 'REC' ? 0.7 : 1), 25, lim.maxMinutes));
        days.push({ date, rest: false, session: buildSession(profile, model, t, minutes, { used, lim, day: gw * 7 + d, r, real: state.model }) });
      }
      let load = days.reduce((s, x) => s + (x.session?.load || 0), 0);
      week = { n: gw + 1, phase: phaseOf(gw, grand), mult: +mult.toFixed(2), days, load, baseLoad: load, contacts: used.week };
      week.coverage = ensureCoverage(state, week, lim, model, r, gw); load = week.load = week.baseLoad = days.reduce((a, x) => a + (x.session?.load || 0), 0); week.contacts = days.reduce((a, x) => a + (x.session?.contacts || 0), 0);
      if (prevLoad == null || gw % 4 === 0 || gw % 4 === 3 || load <= prevLoad * 1.15) break; mult *= 0.92;
    }
    // Pruebas cada 4 semanas (semana de descarga): en un día cuyos vecinos NO sean duros.
    if ((gw + 1) % 4 === 0) {
      const lastPrev = plan.weeks.at(-1)?.days[6]?.session?.type;
      const nb = (i) => [i > 0 ? week.days[i - 1].session?.type : lastPrev, i < 6 ? week.days[i + 1].session?.type : null];
      const idx = week.days.findIndex((d, i) => d.session && ['TEC_L', 'TEC', 'TAC'].includes(d.session.type) && !HARD_TYPES.has(d.session.type) && nb(i).every((x) => !HARD_TYPES.has(x)));
      if (idx >= 0) { const lim = limits(profile, week.mult); const used = { week: week.contacts - (week.days[idx].session.contacts || 0), session: 0 };
        const s = buildSession(profile, model, 'TEST', 40, { used, lim, day: gw * 7, r, real: state.model });
        if (s.items.some((i) => i.pillar === 'test')) { week.days[idx].session = s; week.contacts = used.week; week.load = week.days.reduce((a, x) => a + (x.session?.load || 0), 0); } }
    }
    plan.weeks.push(week); prevLoad = week.load;
  }
  state.plan = plan; applyMatches(state);
  state.verify = verifyPlan(state);
  if (!state.verify.ok && profile.days > 3) { // red de seguridad: reduce un día y reintenta una vez
    const p2 = { ...profile, days: profile.days - 1 }; const s2 = { ...state, profile: p2, plan: null }; generatePlan(s2, { startDate, weeks: total, weekOffset, totalWeeks: grand, prevLoad: prev0 });
    if (s2.verify.ok) { state.profile = p2; state.plan = s2.plan; state.verify = s2.verify; state.autoReduced = true; }
  }
  return state.plan;
}

// ---------- Partidos: taper, partido y recuperación ----------
export function addMatch(state, date, kind = 'partido') {
  if (!isIso(date) || state.matches.length >= 60) return false;
  if (!['partido', 'prueba'].includes(kind)) kind = 'partido';
  if (!state.matches.some((m) => m.date === date)) state.matches.push({ date, kind }); if (state.plan) { applyMatches(state); state.verify = verifyPlan(state); } return true;
}
function dayAt(state, date) { return state.plan?.weeks.flatMap((w) => w.days).find((d) => d.date === date); }
function force(state, date, type, minutes) {
  const d = dayAt(state, date); if (!d) return; const wk = state.plan.weeks.find((w) => w.days.includes(d)); const lim = limits(state.profile, wk?.mult ?? 1);
  const others = (wk?.days || []).filter((x) => x !== d).reduce((a, x) => a + (x.session?.contacts || 0), 0);
  d.rest = false; d.session = buildSession(state.profile, { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } }, type, minutes, { used: { week: others, session: 0 }, lim, day: diffDays(state.plan.startDate, date), r: rng(state.seed + 11), real: state.model });
}
export function applyMatches(state) {
  if (!state.plan) return;
  for (const m of state.matches) {
    const d0 = dayAt(state, m.date); if (!d0) continue;
    const prev = dayAt(state, addDays(m.date, -1)), prev2 = dayAt(state, addDays(m.date, -2)), next = dayAt(state, addDays(m.date, 1));
    force(state, m.date, 'MATCH', 30); d0.session.title = m.kind === 'prueba' ? 'Día de prueba con club' : 'Día de partido';
    if (prev) force(state, prev.date, 'TEC_L', 35);
    if (prev2?.session && HARD_TYPES.has(prev2.session.type)) force(state, prev2.date, 'FIS_S', 40);
    if (next && next.session && DAY_TYPES[next.session.type] && next.session.type !== 'REC') force(state, next.date, 'REC', 30);
  }
  for (const w of state.plan.weeks) { // regla de oro: al menos 1 día de descanso por semana, aunque haya partido
    if (w.days.some((d) => !d.session)) continue; const rank = (d) => (d.session.type === 'MATCH' || d.session.type === 'TEST' ? 99 : d.session.type === 'REC' ? 0 : d.session.type === 'TEC_L' ? 1 : 2 + d.session.load / 1000);
    const c = [...w.days].sort((x, y) => rank(x) - rank(y))[0]; if (rank(c) < 99) { c.session = null; c.rest = true; c.extras = c.extras || []; }
    w.contacts = w.days.reduce((a, x) => a + (x.session?.contacts || 0), 0);
  }
  for (const w of state.plan.weeks) w.load = w.days.reduce((a, x) => a + (x.session?.load || 0), 0);
}

// ---------- Adaptación diaria ----------
export function sanitizeCheckin(c) {
  c = c && typeof c === 'object' ? c : {};
  const n = (v, a, b, d) => (numOr(v) != null ? clamp(numOr(v), a, b) : d); // null/''/true no cuentan como 0 (mood:null daba ánimo 1)
  return { energy: n(c.energy, 1, 5, 3), sleep: n(c.sleep, 0, 14, 8), mood: n(c.mood, 1, 5, 3), anxiety: n(c.anxiety, 0, 10, 2), pain: n(c.pain, 0, 10, 0) };
}
export function adaptSession(state, base, s, date) {
  const notes = []; let out = clone(base); const { readiness, ratio, pain } = s;
  const toRec = (why) => { out = mk('REC', rebuildItems(state, 'REC', date, 30), { note: why }); };
  if (pain >= 6) { toRec('Dolor alto: hoy solo recuperación. Si sigue mañana, habla con tus papás y un médico.'); notes.push('dolor'); }
  else {
    if (pain >= 3) { out.items = out.items.filter((i) => !i.contacts && i.rpe <= 7); notes.push('sin saltos ni esfuerzos altos por molestia'); }
    const ff = fitnessFatigue(state, date); if (ff && ff.freshness < 35 && out.type !== 'REC') { out.items = out.items.filter((i) => i.rpe < 8); notes.push('sin esfuerzos máximos: llevas fatiga acumulada'); }
    else if (effortFlag(state.model) === 'duro' && out.type !== 'REC') { out.items = out.items.filter((i) => i.rpe < 8); notes.push('te ha costado más de lo esperado: bajo la intensidad'); }
    if (ratio != null && ratio > 1.5) { out = mk('TEC_L', rebuildItems(state, 'TEC_L', date, 35), { note: 'Carga acumulada muy alta: hoy descarga.' }); notes.push('descarga por carga alta'); }
    else if (ratio != null && ratio > 1.3) { out.items = out.items.filter((i) => i.rpe < 8); notes.push('sin esfuerzos máximos por carga alta'); }
    if (readiness != null && readiness < 40 && out.type !== 'REC') { toRec('Hoy tu cuerpo pide descanso: sesión suave de recuperación.'); notes.push('preparación baja'); }
    else if (readiness != null && readiness < 60 && out.type !== 'REC') { out.items = out.items.filter((i) => i.rpe <= 6).map((i) => ({ ...i, sets: Math.max(1, Math.round(i.sets * 0.8)) })); notes.push('intensidad reducida'); }
    if ((s.anxiety >= 7 || s.mood <= 2) && !out.items.some((i) => i.id === 'men_respiracion')) { out.items.unshift(makeItem(byId.men_respiracion, 1, 5)); notes.push('respiración al inicio'); }
  }
  if (out.items.length < 2) toRec('Sesión vacía tras ajustes: recuperación activa.');
  Object.assign(out, stats(out.items)); return { session: out, notes };
}
function rebuildItems(state, type, date, mins) {
  const m = { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } };
  // los contactos que ya llevan los demás días de la semana cuentan: una sesión de reemplazo no puede reventar el tope semanal
  const wk = state.plan?.weeks.find((w) => w.days.some((d) => d.date === date)); const others = (wk?.days || []).filter((d) => d.date !== date).reduce((a, d) => a + (d.session?.contacts || 0), 0);
  return buildSession(state.profile, m, type, mins, { used: { week: others, session: 0 }, lim: limits(state.profile, wk?.mult ?? 1), day: Math.max(0, state.plan ? diffDays(state.plan.startDate, date) : 0), r: rng(state.seed + 3), real: state.model }).items;
}
// Dificultad adaptativa: cada ejercicio se cambia por la variante de su familia que corresponde a tu paso actual.
export function retarget(state, session, date) {
  const out = clone(session); const dt = DAY_TYPES[out.type]; const dnum = state.plan ? diffDays(state.plan.startDate, date) : 0;
  // La variante nunca puede duplicar un ejercicio de la sesión ni empujar los contactos pliométricos por encima de los límites reales.
  const wk = state.plan?.weeks.find((w) => w.days.some((d) => d.date === date)); const lim = limits(state.profile, wk?.mult ?? 1);
  const weekOthers = (wk?.days || []).filter((d) => d.date !== date).reduce((a, d) => a + (d.session?.contacts || 0), 0);
  let sessC = out.items.reduce((a, i) => a + (i.contacts || 0), 0);
  const taken = new Set(out.items.map((i) => i.id));
  out.items = out.items.map((it) => { const ladder = LADDERS.get(it.fam || it.id); if (!ladder || ladder.length < 2) return it;
    const v = variantFor(state.model, it.fam, ladder, state.model.lvl[it.pillar] ?? 2); if (!v || v.id === it.id) return it;
    if (taken.has(v.id)) return it;
    if (!eligible(v, state.profile, { pillar: v.pillar }, dt, { model: state.model, day: dnum })) return it;
    const n = makeItem(v, it.sets, it.min); const dC = n.contacts - (it.contacts || 0);
    if (dC > 0 && (sessC + dC > lim.sessionContacts || weekOthers + sessC + dC > lim.weekContacts)) return it;
    sessC += dC; taken.delete(it.id); taken.add(v.id); n.retargeted = true; return n; });
  Object.assign(out, stats(out.items)); return out;
}
// Sesión de hoy: combina plan + check-in + tendencia de preparación + ACWR + avisos de bienestar.
export function todaysSession(state, date) {
  const day = dayAt(state, date); if (!day) return { session: null, reason: 'fuera del plan', alerts: wellbeingAlerts(state, date) };
  const alerts = wellbeingAlerts(state, date);
  if (!day.session) return { session: null, rest: true, alerts };
  const c = state.checkins[date]; const rd = c ? readinessScore(c) : readinessTrend(state, date);
  const { session, notes } = adaptSession(state, day.session, { readiness: rd, ratio: acwr(state, date), pain: c?.pain ?? 0, anxiety: c?.anxiety ?? 0, mood: c?.mood ?? 3 }, date);
  const rt = retarget(state, session, date); return { session: rt, notes, readiness: rd, acwr: acwr(state, date), alerts, extras: day.extras || [] };
}
export function checkin(state, date, data) {
  if (!isIso(date)) throw new Error('fecha inválida'); state.checkins[date] = sanitizeCheckin(data);
  const keys = Object.keys(state.checkins).sort(); while (keys.length > 120) delete state.checkins[keys.shift()];
  return todaysSession(state, date);
}

// ---------- Registro, XP, récords ----------
const DIFFS = new Set(['facil', 'ok', 'dificil']);
export function logSession(state, date, fbMap = {}, opts) {
  const sessionRpe = opts?.sessionRpe;
  const day = dayAt(state, date); if (!day?.session || day.session.done) return false; // idempotente: no se puede inflar el modelo repitiendo
  const s = todaysSession(state, date).session || day.session; const idx = diffDays(state.plan.startDate, date);
  let n = 0; for (const it of s.items) {
    const e = byId[it.id]; if (!e) continue; const raw = fbOf(fbMap, it.id);
    const fb = { done: raw.done !== false, skipped: raw.skipped === true, enjoy: clamp(Math.round(+raw.enjoy || 3), 1, 5), diff: DIFFS.has(raw.diff) ? raw.diff : 'ok' };
    recordFeedback(state.model, e, fb, idx); { const ladder = LADDERS.get(e.fam); const mm = numOr(raw.made), tt = numOr(raw.total); if (ladder && mm != null && tt != null) recordAttempt(state.model, e.fam, mm, tt, idx, ladder.at(-1).step); } if (fb.skipped) { state.model.skips[e.id] = (state.model.skips[e.id] || 0) + 1; if (state.model.skips[e.id] >= 3) state.model.block[e.id] = idx + 28; }
    const pv = numOr(raw.value); if (pv != null && pv >= 0 && pv < 1e4) { const v = pv, prev = state.progress.pb[e.id]; if (prev == null || v > prev) { state.progress.pb[e.id] = v; if (prev != null) state.progress.xp += 15; } }
    n++;
  }
  day.session.done = true; const rpe = numOr(sessionRpe) != null ? clamp(numOr(sessionRpe), 1, 10) : null; learnSession(state.model, s.items, fbMap, idx, rpe);
  const load = rpe ? Math.round(s.minutes * rpe) : s.load; state.history.push({ date, type: s.type, load, minutes: s.minutes }); if (state.history.length > 800) state.history.shift();
  state.progress.xp += Math.round(load / 10) + 20; return n > 0;
}

// ---------- Sesiones extra a demanda (mezclas, rápidas) ----------
export function extraSession(state, date, type, minutes, boost = {}, title = null) {
  if (!DAY_TYPES[type] || !isIso(date)) return null; const mins = clamp(Math.round(+minutes) || 20, 8, 45); const lim = limits(state.profile, 1);
  const m = { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } };
  const s = buildSession(state.profile, m, type, mins, { used: { week: 0, session: 0 }, lim, day: state.plan ? Math.max(0, diffDays(state.plan.startDate, date)) : 0, r: rng(state.seed + date.length * 97 + mins), boost, real: state.model });
  if (title) s.title = title; s.extra = type; return s;
}
export function logExtra(state, date, session, fbMap = {}, opts) {
  const sessionRpe = opts?.sessionRpe;
  if (!session?.items?.length || !isIso(date)) return false; const idx = state.plan ? diffDays(state.plan.startDate, date) : 0;
  for (const it of session.items) { const e = byId[it.id]; if (!e) continue; const raw = fbOf(fbMap, it.id); recordFeedback(state.model, e, { done: raw.done !== false, skipped: raw.skipped === true, enjoy: clamp(Math.round(+raw.enjoy || 3), 1, 5), diff: DIFFS.has(raw.diff) ? raw.diff : 'ok' }, idx); }
  const rpe = numOr(sessionRpe) != null ? clamp(numOr(sessionRpe), 1, 10) : null; learnSession(state.model, session.items, fbMap, idx, rpe); const load = rpe ? Math.round(session.minutes * rpe) : Math.round(session.load * 0.9);
  state.history.push({ date, type: 'EXTRA', load, minutes: session.minutes }); state.progress.xp += Math.round(load / 12) + 10; return true;
}
// ---------- Playlists ----------
export const PLAYLISTS = Object.freeze([
  { id: 'primer_toque', name: 'Primer toque', desc: 'Control orientado y velocidad de pensamiento.', boost: { primer_toque: 1, control: 0.8, escaneo: 0.6 }, days: ['TEC', null, 'TAC', null, 'TEC_L', null, null] },
  { id: 'explosion', name: 'Piernas de explosión', desc: 'Pliometría segura + velocidad + fuerza.', boost: { explosividad: 1, aceleracion: 0.8, salto: 0.6 }, days: ['FIS', null, 'FIS_S', null, 'INTEG', null, 'REC'] },
  { id: 'mente_crack', name: 'Mente de crack', desc: 'Confianza, reset de errores y respiración.', boost: { confianza: 1, resiliencia: 1, respiracion: 0.7 }, days: ['TAC', 'REC', 'TEC_L', null, 'TAC', null, 'REC'] },
  { id: 'uno_vs_uno', name: 'Extremo 1v1', desc: 'Regates y decisiones por banda.', boost: { '1v1': 1, regate: 0.8, cambio_ritmo: 0.7 }, days: ['TEC', null, 'INTEG', null, 'TEC', null, 'REC'] },
  { id: 'diez_vision', name: 'El 10 con visión', desc: 'Pase, giro y recepción entre líneas.', boost: { giro: 1, pase: 0.8, escaneo: 0.8, posicion: 0.6 }, days: ['TAC', null, 'TEC', null, 'INTEG', null, 'REC'] },
  { id: 'killer_9', name: 'Delantero killer', desc: 'Remate, desmarque y definición.', boost: { remate: 1, desmarque: 0.8, precision: 0.6 }, days: ['TEC', null, 'TAC', null, 'TEC', null, 'REC'] },
  { id: 'pie_debil', name: 'Los dos pies', desc: 'Pie débil en todo.', boost: { pie_debil: 1.2, control: 0.5, remate: 0.4 }, days: ['TEC', 'TEC_L', null, 'TEC', null, 'TEC_L', null] },
  { id: 'recarga', name: 'Semana de recarga', desc: 'Descarga activa antes de un partido o prueba.', boost: { prevencion: 1, movilidad: 1, confianza: 0.6 }, days: ['TEC_L', 'REC', null, 'TAC', null, 'REC', null] },
]);
export function addPlaylist(state, playlistId, startDate) {
  const pl = PLAYLISTS.find((p) => p.id === playlistId); if (!pl || !isIso(startDate)) return { added: [], warnings: ['playlist o fecha inválida'] };
  const warnings = [], added = []; const r = rng(state.seed + 31);
  pl.days.forEach((t, i) => {
    if (!t) return; const date = addDays(startDate, i), slot = dayAt(state, date); if (!slot) { warnings.push(`${date}: fuera del plan`); return; }
    if (state.matches.some((m) => m.date === date)) { warnings.push(`${date}: día de partido, sin extras`); return; }
    if ((slot.extras || []).some((x) => x.extra === playlistId)) return;
    const prev = dayAt(state, addDays(date, -1))?.session?.type; const nxt = dayAt(state, addDays(date, 1))?.session?.type;
    let type = slot.session && (HARD_TYPES.has(slot.session.type) || slot.session.type === 'INTEG') ? 'TEC_L' : t;
    if (HARD_TYPES.has(type) && (HARD_TYPES.has(prev) || HARD_TYPES.has(nxt))) type = 'FIS_S';
    if (type !== t) warnings.push(`${date}: ${t} cambiado a ${type} para proteger tu recuperación`);
    const mins = slot.session ? 30 : Math.round(state.profile.minutes * 0.8); const lim = limits(state.profile, 1);
    const s = buildSession(state.profile, { ...state.model, last: { ...state.model.last }, seen: { ...state.model.seen } }, type, mins, { used: { week: 0, session: 0 }, lim, day: diffDays(state.plan.startDate, date), r, boost: pl.boost, real: state.model });
    s.extra = playlistId; s.title = `${pl.name} · ${s.title}`; (slot.extras = slot.extras || []).push(s); added.push(date);
  });
  for (const w of state.plan.weeks) { w.loadWithExtras = w.days.reduce((s, d) => s + (d.session?.load || 0) + (d.extras || []).reduce((a, e) => a + e.load, 0), 0); if (w.loadWithExtras > w.load * 1.3) warnings.push(`Semana ${w.n}: demasiado volumen total (+${Math.round((w.loadWithExtras / w.load - 1) * 100)}%). Quita un extra o muévelo.`); }
  state.extras.push({ id: playlistId, startDate }); if (state.extras.length > 40) state.extras.shift(); return { added, warnings };
}

// ---------- Cambiar ejercicio y explicar por qué ----------
export function swapExercise(state, date, exerciseId) {
  const day = dayAt(state, date); const idx = day?.session?.items.findIndex((i) => i.id === exerciseId); if (idx == null || idx < 0) return null;
  const cur = byId[exerciseId]; const dt = DAY_TYPES[day.session.type]; const dnum = diffDays(state.plan.startDate, date);
  const block = { pillar: cur.pillar, subs: [cur.sub] };
  let c = EXERCISES.filter((e) => e.id !== cur.id && eligible(e, state.profile, block, dt, { model: state.model, day: dnum }) && !day.session.items.some((i) => i.id === e.id));
  if (!c.length) c = EXERCISES.filter((e) => e.id !== cur.id && eligible(e, state.profile, { pillar: cur.pillar }, dt, { model: state.model, day: dnum }) && !day.session.items.some((i) => i.id === e.id));
  const sim = (e) => e.tags.filter((t) => cur.tags.includes(t)).length / new Set([...e.tags, ...cur.tags]).size;
  c = c.filter((e) => !e.contacts || (day.session.contacts - day.session.items[idx].contacts + e.contacts * 0.7 <= limits(state.profile, 1).sessionContacts));
  c.sort((a, b) => sim(b) + 0.1 * scoreExercise(b, { profile: state.profile, model: state.model, day: dnum, r: () => 0.5 }) - (sim(a) + 0.1 * scoreExercise(a, { profile: state.profile, model: state.model, day: dnum, r: () => 0.5 })));
  const old = day.session.items[idx];
  // los contactos REALES (ya escalados por series) deben caber en el tope de la sesión y de la semana
  const wk = state.plan.weeks.find((w) => w.days.includes(day)); const lim = limits(state.profile, wk?.mult ?? 1);
  const sessOthers = day.session.contacts - (old.contacts || 0); const weekOthers = (wk?.days || []).reduce((a, d) => a + (d.session?.contacts || 0), 0) - (old.contacts || 0);
  let neu = null, e = null; for (const cand of c) { const it = makeItem(cand, clamp(Math.round(cand.sets * old.min / cand.min), 1, 10), Math.max(2, Math.min(old.min, Math.round(cand.min * 1.4))));
    if (!it.contacts || (sessOthers + it.contacts <= lim.sessionContacts && weekOthers + it.contacts <= lim.weekContacts)) { neu = it; e = cand; break; } }
  if (!neu) return null;
  day.session.items[idx] = neu;
  Object.assign(day.session, stats(day.session.items));
  for (const t of cur.tags) state.model.aff[t] = (state.model.aff[t] || 0) - 0.05; // señal suave: "no me gustó"
  return day.session.items[idx];
}
export function explain(state, exerciseId) {
  const e = byId[exerciseId]; if (!e) return []; const out = []; const p = state.profile, m = state.model;
  for (const w of p.weakTags) if (e.tags.includes(w.tag)) out.push(`Trabaja tu punto a mejorar: ${w.tag.replace('_', ' ')}`);
  const liked = e.tags.filter((t) => (m.aff[t] || 0) > 0.25); if (liked.length) out.push(`Te ha gustado entrenar: ${liked.slice(0, 2).join(', ')}`);
  if (e.pos !== 'all' && e.pos.includes(p.positions[0])) out.push(`Es clave para tu posición (${p.positions[0]})`);
  const lv = m.lvl[e.pillar]; if (lv != null && Math.abs(e.lvl - lv - 0.4) < 0.9) out.push('Tiene el nivel justo para ti ahora');
  if (e.req) out.push('Desbloqueado por tu progreso');
  return out.length ? out : ['Variedad: te ayuda a no estancarte'];
}

// ---------- Revisión semanal, refresco, pruebas ----------
export function weeklyReview(state, weekN) {
  const w = state.plan.weeks[weekN - 1]; if (!w) return null; const ss = w.days.filter((d) => d.session); const done = ss.filter((d) => d.session.done).length;
  const adherence = ss.length ? done / ss.length : 0; const out = { week: weekN, adherence: +adherence.toFixed(2), levels: { ...state.model.lvl }, suggestions: [] };
  if (adherence < 0.6) out.suggestions.push('Baja un día o 15 min por sesión: mejor constante que perfecto.');
  if (adherence >= 0.9) out.suggestions.push('Semana redonda. El plan sube un poco la dificultad si tus sesiones se sienten fáciles.');
  out.topTags = Object.entries(state.model.aff).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  out.focusNext = Object.entries(state.model.lvl).sort((a, b) => a[1] - b[1])[0][0];
  state.progress.snapshots.push({ week: weekN, lvl: { ...state.model.lvl } }); if (state.progress.snapshots.length > 60) state.progress.snapshots.shift();
  return out;
}
export function refreshPlan(state, fromDate) {
  const old = state.plan; if (!old?.weeks?.length || !isIso(fromDate)) return old; decay(state.model, 7);
  const idx = clamp(Math.floor(diffDays(old.startDate, fromDate) / 7), 0, old.weeks.length); const remaining = old.weeks.length - idx; if (remaining <= 0) return old;
  const tmp = { ...state, plan: null, matches: state.matches };
  generatePlan(tmp, { startDate: addDays(old.startDate, idx * 7), weeks: remaining, weekOffset: idx, totalWeeks: old.weeks.length, prevLoad: idx > 0 ? old.weeks[idx - 1].baseLoad ?? old.weeks[idx - 1].load : null });
  state.plan = { startDate: old.startDate, weeks: [...old.weeks.slice(0, idx), ...tmp.plan.weeks] }; applyMatches(state); state.verify = verifyPlan(state); return state.plan;
}
// Resultado de las pruebas de las semanas 4/8/12: actualiza tu perfil y mide mejora real.
export function applyRetest(state, results) {
  const { answers: a } = sanitizeAnswers({ ...state.answers, ...Object.fromEntries(['jug', 'spr', 'vj', 'plank', 'push'].filter((k) => results && results[k] != null).map((k) => [k, results[k]])) });
  const before = { ...state.profile.levels }; const p2 = buildProfile(a);
  for (const k of ['tecnico', 'fisico']) state.model.lvl[k] = clamp(0.5 * state.model.lvl[k] + 0.5 * p2.levels[k], 1, 5);
  const old = state.profile; const oldLim = limits(old, 1);
  // el estirón detectado midiendo estatura vive solo en el perfil (no en las respuestas): un nuevo perfil no puede borrarlo
  state.answers = a; state.profile = { ...p2, flags: { ...p2.flags, growthSpurt: !!(p2.flags.growthSpurt || old.flags?.growthSpurt) }, levels: { ...p2.levels, ...state.model.lvl } };
  state.retests.push({ at: Object.keys(state.checkins).sort().pop() || null, before, after: { ...state.model.lvl } }); if (state.retests.length > 20) state.retests.shift();
  // si el nuevo perfil tiene límites de saltos más estrictos, el plan futuro se rehace para no exceder los topes nuevos
  const nl = limits(state.profile, 1);
  if (state.plan && (nl.weekContacts < oldLim.weekContacts || nl.sessionContacts < oldLim.sessionContacts)) {
    const at = [state.history.at(-1)?.date, Object.keys(state.checkins).sort().pop(), state.plan.startDate].filter(isIso).sort().pop(); refreshPlan(state, at);
  }
  return { before, after: { ...state.model.lvl } };
}
// "Wrapped": resumen de tu progreso (como el de Spotify).
export function wrapped(state) {
  const h = state.history; const minutes = h.reduce((s, x) => s + x.minutes, 0); const xp = state.progress.xp;
  const level = Math.floor(Math.sqrt(xp / 50)) + 1; const days = state.plan.weeks.flatMap((w) => w.days).filter((d) => d.session && d.date <= (h.at(-1)?.date || '0'));
  let best = 0, cur = 0; for (const d of days) { cur = d.session.done ? cur + 1 : 0; best = Math.max(best, cur); }
  return { sessions: h.length, minutes, xp, level, streak: cur, bestStreak: best, topTags: Object.entries(state.model.aff).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k), prs: { ...state.progress.pb }, levels: { ...state.model.lvl } };
}
