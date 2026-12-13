// Producto: mezclas diarias (estilo Spotify), sesiones rápidas, logros, tarjeta de scout, búsqueda, calendario, persistencia.
import { ALL, byId, LADDERS } from './library.js';
import { extraSession, addDays, diffDays } from './planner.js';
import { eligible, DAY_TYPES } from './rules.js';
import { importState, seal, fingerprint } from './security.js';
import { clamp } from './recommender.js';
import { readinessTrend } from './readiness.js';
import { fitnessFatigue, effortFlag, weekdayProfile, coolingSkills } from './brain.js';

const top = (o, n, f = () => true) => Object.entries(o).filter(([k, v]) => f(k, v)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
// Tres mezclas de 20 min para hoy: lo que más necesitas, lo que más te gusta y algo nuevo.
export function dailyMixes(state, date) {
  const m = state.model; const weak = Object.fromEntries(state.profile.weakTags.map((w) => [w.tag, w.w * 1.5]));
  const loved = Object.fromEntries(top(m.aff, 4, (k, v) => v > 0.1).map((k) => [k, 1]));
  const seenTags = new Set(Object.keys(m.n)); const fresh = Object.fromEntries([...new Set(ALL.flatMap((e) => e.tags))].filter((t) => !seenTags.has(t)).slice(0, 6).map((t) => [t, 1.2]));
  const mk = (id, name, desc, type, boost) => { const s = extraSession(state, date, type, 20, boost, name); return s && { id, name, desc, session: s }; };
  return [mk('mix_debil', 'Mezcla: tu punto a mejorar', 'Lo que más te va a subir de nivel.', 'TEC_L', weak), mk('mix_gusto', 'Mezcla: tus favoritos', 'Lo que más disfrutas, para entrenar con ganas.', 'TEC_L', loved), mk('mix_nuevo', 'Mezcla: descubre algo nuevo', 'Ejercicios que aún no has probado.', 'TAC', fresh)].filter(Boolean);
}
const FOCUS = { tecnico: 'TEC_L', fisico: 'FIS_S', tactico: 'TAC', mental: 'REC' };
export function quickSession(state, date, minutes = 15, focus = 'tecnico') { const type = FOCUS[focus] || 'TEC_L'; return extraSession(state, date, type, Math.min(30, minutes), {}, `Rápida de ${minutes} min · ${focus}`); }

// ---------- Logros ----------
const A = (id, name, desc, test) => ({ id, name, desc, test });
const cnt = (st, f) => st.history.filter(f).length;
export const ACHIEVEMENTS = [
  A('first', 'Primer paso', 'Completa tu primera sesión.', (s) => s.history.length >= 1), A('s5', 'Constante', '5 sesiones completadas.', (s) => s.history.length >= 5), A('s10', 'En ritmo', '10 sesiones.', (s) => s.history.length >= 10), A('s25', 'Hábito de crack', '25 sesiones.', (s) => s.history.length >= 25), A('s50', 'Imparable', '50 sesiones.', (s) => s.history.length >= 50),
  A('xp500', '500 XP', 'Suma 500 XP.', (s) => s.progress.xp >= 500), A('xp2000', '2.000 XP', 'Suma 2.000 XP.', (s) => s.progress.xp >= 2000),
  A('week1', 'Semana completa', 'Haz todas las sesiones de una semana.', (s) => s.plan.weeks.some((w) => { const ss = w.days.filter((d) => d.session); return ss.length && ss.every((d) => d.session.done); })),
  A('streak3', 'Racha de 3', '3 sesiones planeadas seguidas.', (s) => maxStreak(s) >= 3), A('streak7', 'Racha de 7', '7 sesiones planeadas seguidas.', (s) => maxStreak(s) >= 7),
  A('pb', 'Récord personal', 'Rompe un récord en un ejercicio.', (s) => Object.keys(s.progress.pb).length >= 1 && s.progress.xp >= 15),
  A('weak5', 'Dos pies', 'Entrena tu pie débil 5 veces.', (s) => seenTag(s, 'pie_debil') >= 5), A('scan5', 'Ojos de crack', 'Entrena el escaneo 5 veces.', (s) => seenTag(s, 'escaneo') >= 5),
  A('mind10', 'Mente fuerte', '10 ejercicios mentales hechos.', (s) => seenPillar(s, 'mental') >= 10), A('breath', 'Respira', 'Haz 3 respiraciones guiadas.', (s) => seenTag(s, 'respiracion') >= 3),
  A('tact10', 'Cerebro de 10', '10 ejercicios tácticos.', (s) => seenPillar(s, 'tactico') >= 10), A('phys10', 'Piernas de acero', '10 ejercicios físicos.', (s) => seenPillar(s, 'fisico') >= 10),
  A('level2', 'Subiste de nivel', 'Sube un pilar 0,5 puntos.', (s) => Object.keys(s.model.lvl).some((k) => s.model.lvl[k] - s.profile.levels[k] >= 0.5)),
  A('quiz10', 'Estudioso', 'Repasa 10 tarjetas de táctica.', (s) => Object.keys(s.srs || {}).length >= 10), A('match1', 'Debut', 'Registra tu primer partido.', (s) => (s.matchLog || []).length >= 1),
  A('mission', 'Misionero', 'Cumple 5 misiones de partido.', (s) => Object.values(s.missionsDone || {}).reduce((a, b) => a + b, 0) >= 5), A('conf', 'Confianza en alza', 'Sube tu confianza en un partido.', (s) => (s.matchLog || []).some((m) => m.confAfter > m.confBefore)),
  A('checkin7', 'Te conoces', '7 check-ins diarios.', (s) => Object.keys(s.checkins).length >= 7), A('retest', 'Medirse', 'Haz las pruebas físicas.', (s) => s.retests.length >= 1), A('mix', 'Explorador', 'Completa una mezcla diaria.', (s) => cnt(s, (h) => h.type === 'EXTRA') >= 1),
];
const seenTag = (s, tag) => Object.entries(s.model.seen).reduce((a, [id, n]) => a + (byId[id]?.tags.includes(tag) ? n : 0), 0);
const seenPillar = (s, p) => Object.entries(s.model.seen).reduce((a, [id, n]) => a + (byId[id]?.pillar === p ? n : 0), 0);
function maxStreak(s) { let best = 0, cur = 0; for (const d of s.plan.weeks.flatMap((w) => w.days).filter((d) => d.session && d.session.type !== 'MATCH')) { cur = d.session.done ? cur + 1 : (d.date > (s.history.at(-1)?.date || '0') ? cur : 0); best = Math.max(best, cur); } return best; }
export function achievements(state) { return ACHIEVEMENTS.map((a) => { let ok = false; try { ok = !!a.test(state); } catch { /* estado incompleto */ } return { id: a.id, name: a.name, desc: a.desc, done: ok }; }); }

// ---------- Tarjeta de scout (como una carta de jugador) ----------
export function scoutCard(state) {
  const L = state.model.lvl; const avg = L.tecnico * 0.35 + L.fisico * 0.25 + L.tactico * 0.2 + L.mental * 0.2; const ovr = clamp(Math.round(40 + (avg - 1) * 14.5), 40, 99);
  const a = state.answers; const tests = { jueguitos: a.jug ?? null, sprint20: a.spr ?? null, saltoCm: a.vj ?? null, plancha: a.plank ?? null, flexiones: a.push ?? null };
  const tags = top(state.model.aff, 3, (k, v) => v > 0.05); const weak = state.profile.weakTags.slice(0, 3).map((w) => w.tag);
  return { ovr, age: state.profile.age, positions: state.profile.positions, foot: state.profile.foot, levels: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, Math.round(40 + (v - 1) * 14.5)])), tests, strengths: tags, toImprove: weak, sessions: state.history.length, xp: state.progress.xp, pbs: state.progress.pb, matches: (state.matchLog || []).length };
}
// ---------- Búsqueda en la biblioteca (sin tildes) ----------
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const INDEX = ALL.map((e) => ({ e, text: norm(`${e.name} ${e.fam} ${e.tags.join(' ')} ${e.sub} ${e.pillar} ${(e.pos === 'all' ? '' : e.pos.join(' '))}`) }));
export function searchLibrary(state, q = '', f = {}) {
  const toks = norm(q).split(/\s+/).filter(Boolean).slice(0, 6); const lim = clamp(+f.limit || 60, 1, 200);
  const out = []; for (const { e, text } of INDEX) {
    if (f.pillar && e.pillar !== f.pillar) continue; if (f.sub && e.sub !== f.sub) continue; if (f.pos && e.pos !== 'all' && !e.pos.includes(f.pos)) continue; if (f.maxMin && e.min > f.maxMin) continue;
    if (state && f.mine !== false && !e.eq.every((x) => state.profile.equipment.includes(x))) continue; if (state && f.safe !== false && !eligible(e, state.profile, { pillar: e.pillar }, { rpeCap: 10, hard: false }, { model: state.model, day: 0 })) continue;
    let sc = 0; for (const t of toks) { if (!text.includes(t)) { sc = -1; break; } sc += norm(e.name).includes(t) ? 3 : 1; } if (sc < 0 || (!toks.length && 0)) continue;
    out.push({ e, sc: sc + (e.step === 1 ? 0.2 : 0) });
  } return out.sort((a, b) => b.sc - a.sc || a.e.step - b.e.step).slice(0, lim).map((x) => x.e);
}
// ---------- Calendario de un mes ----------
export function calendarMonth(state, year, month /* 1-12 */) {
  const first = `${year}-${String(month).padStart(2, '0')}-01`; const lead = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7; const days = new Date(Date.UTC(year, month, 0)).getUTCDate(); const map = new Map(); for (const d of state.plan?.weeks.flatMap((w) => w.days) || []) map.set(d.date, d);
  const cells = []; for (let i = -lead; i < days + ((7 - ((lead + days) % 7)) % 7); i++) { const date = addDays(first, i); const d = map.get(date); const inMonth = i >= 0 && i < days; cells.push({ date, inMonth, inPlan: !!d, rest: !!d && !d.session, type: d?.session?.type || null, title: d?.session?.title || null, done: !!d?.session?.done, extras: d?.extras?.length || 0, match: state.matches.some((m) => m.date === date) }); }
  return cells;
}
export function weeklyInsights(state, date) {
  const out = []; const r = readinessTrend(state, date); if (r != null) out.push(r >= 70 ? `Tu preparación va en ${r}/100: buen momento para apretar.` : r >= 50 ? `Tu preparación está en ${r}/100: entrena, pero escucha a tu cuerpo.` : `Tu preparación está baja (${r}/100): prioriza dormir y comer bien.`);
  const lv = Object.entries(state.model.lvl).sort((a, b) => b[1] - a[1]); out.push(`Tu pilar más fuerte es ${lv[0][0]} y el que más puedes subir es ${lv.at(-1)[0]}.`);
  const tags = top(state.model.aff, 2, (k, v) => v > 0.15); if (tags.length) out.push(`Lo que más disfrutas últimamente: ${tags.join(' y ').replace(/_/g, ' ')}.`);
  const ff = fitnessFatigue(state, date); if (ff) out.push(ff.freshness >= 65 ? `Frescura ${ff.freshness}/100: cuerpo listo para apretar.` : ff.freshness >= 40 ? `Frescura ${ff.freshness}/100: carga normal, cuida el sueño.` : `Frescura ${ff.freshness}/100: llevas fatiga acumulada, el plan baja la intensidad.`);
  const ef = effortFlag(state.model); if (ef === 'duro') out.push('Tus sesiones te cuestan más de lo planeado: bajo la intensidad hasta que se sienta bien.'); else if (ef === 'facil') out.push('Te sientes más cómodo de lo esperado: el plan subirá un poco el reto.');
  const wd = weekdayProfile(state); if (wd && wd.bestRate - wd.worstRate >= 0.25) out.push(`Cumples más los ${wd.best} y menos los ${wd.worst}: pon lo más duro el ${wd.best}.`);
  const cool = coolingSkills(state.model, Math.max(0, state.plan ? Math.round((Date.parse(date) - Date.parse(state.plan.startDate)) / 86400000) : 0), 2).map((f) => LADDERS.get(f)?.[0]?.name || f.replace(/_/g, ' ')); if (cool.length) out.push(`Se te están enfriando: ${cool.join(' y ')}. Repásalo pronto.`);
  if (state.plateauNote) out.push(state.plateauNote); return out;
}
// ---------- Persistencia (localStorage-friendly) ----------
export function saveState(state) { return seal(state); }
export function loadState(text) {
  try { const raw = JSON.parse(text); const { _sig, ...rest } = raw; const stable = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
    if (_sig && _sig === fingerprint(stable(rest), 7) && rest.v === 2) { rest.model.skill = Object.assign(Object.create(null), rest.model.skill || {}); return { ok: true, state: rest, intact: true }; } } catch { /* cae a importState */ }
  return importState(text);
}
export { diffDays };
