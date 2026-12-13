// "Cerebro" extra del algoritmo: 5 mecanismos que aprenden de cómo entrena cada persona. Todo puro y determinista.
//  1) Forma/fatiga (modelo tipo Banister: CTL 42 d, ATL 7 d)  → frescura 0-100
//  2) Repaso espaciado por familia de ejercicio (curva del olvido)  → qué habilidad se está enfriando
//  3) Posterior de gusto por ejercicio (Beta) con muestreo tipo Thompson  → explora sin repetir lo que no le gusta
//  4) Calibración de esfuerzo: esperado vs. percibido (sesgo RPE)  → ajusta cuando "cuesta más de lo planeado"
//  5) Perfil por día de la semana  +  contexto para el feed (partido cerca, lo que acaba de entrenar)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DAY = 86400000, ms = (iso) => Date.parse(iso + 'T00:00:00Z');
const KEY = /^[a-z0-9_]{1,48}$/; const own = (o, k) => Object.hasOwn(o, k);
const gauss = (r) => { const u = r() || 1e-9, v = r() || 1e-9; return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// ---------- 1) Forma y fatiga ----------
export function fitnessFatigue(state, date) {
  const h = (state.history || []).filter((x) => x && ms(x.date) <= ms(date)); if (h.length < 3) return null;
  const byDay = new Map(); for (const x of h) byDay.set(x.date, (byDay.get(x.date) || 0) + clamp(+x.load || 0, 0, 2000));
  const start = Math.max(Math.min(...[...byDay.keys()].map(ms)), ms(date) - 400 * DAY); const n = Math.round((ms(date) - start) / DAY); // ventana de 400 días que termina en `date` (antes se cortaba al inicio y se ignoraba lo reciente)
  let ctl = 0, atl = 0;
  for (let i = 0; i <= n; i++) { const d = new Date(start + i * DAY).toISOString().slice(0, 10); const l = byDay.get(d) || 0; ctl += (l - ctl) / 42; atl += (l - atl) / 7; }
  let tot = 0; for (const [d, l] of byDay) if (ms(date) - ms(d) < 28 * DAY) tot += l; const chronic = Math.max(ctl, tot / 28, 20); const ratio = atl / chronic; const tsb = ctl - atl;
  const rec = h.filter((x) => ms(date) - ms(x.date) < 7 * DAY && +x.minutes > 0); const rpe7 = rec.length ? rec.reduce((a, x) => a + Math.min(10, clamp(+x.load || 0, 0, 2000) / +x.minutes), 0) / rec.length : 0; // esfuerzo percibido medio de la semana
  return { ctl: +ctl.toFixed(1), atl: +atl.toFixed(1), tsb: +tsb.toFixed(1), rpe7: +rpe7.toFixed(1), freshness: Math.round(clamp(65 - 70 * (ratio - 1) - clamp((rpe7 - 7) * 15, 0, 30), 0, 100)) };
}

// ---------- 2) Repaso espaciado ----------
export function retrievability(model, fam, day) { const r = model.ret && own(model.ret, fam) ? model.ret[fam] : null; if (!r) return null; const S = r.S > 0 && Number.isFinite(r.S) ? r.S : 2.5, t = Number.isFinite(r.t) ? r.t : day; return Math.exp(-Math.max(0, day - t) / S); }
export function reinforce(model, fam, day, quality = 0.7) {
  if (!KEY.test(String(fam))) return; model.ret ||= Object.create(null);
  const r = own(model.ret, fam) ? model.ret[fam] : { t: day, S: 2.5, n: 0 }; const R = r.n ? Math.exp(-Math.max(0, day - r.t) / r.S) : 1;
  // efecto de espaciado: repasar cuando ya se olvidó un poco da más estabilidad que repetir de inmediato
  r.S = clamp(r.S * (1 + clamp(quality, 0, 1) * (0.25 + 0.9 * (1 - R))) + (quality < 0.3 ? -0.5 : 0), 1, 90); r.t = day; r.n = Math.min(500, r.n + 1); model.ret[fam] = r;
}
// 0 = recién practicado, 1 = muy olvidado, 0.35 = nunca practicado
export function spacingNeed(model, e, day) { if (!e.fam) return 0; const R = retrievability(model, e.fam, day); return R == null ? 0.35 : clamp(1 - R, 0, 1) * (e.pillar === 'fisico' ? 0.6 : 1); }

// ---------- 3) Gusto por ejercicio ----------
export function learnEnjoy(model, id, fb) {
  if (!KEY.test(String(id).toLowerCase())) return; model.enj ||= Object.create(null); const k = own(model.enj, id) ? model.enj[id] : { a: 0, b: 0 };
  if (fb.skipped || (fb.enjoy ?? 3) <= 2) k.b = Math.min(50, k.b + 1); else if ((fb.enjoy ?? 3) >= 4) k.a = Math.min(50, k.a + 1); else { k.a += 0.25; k.b += 0.25; } model.enj[id] = k;
}
export function enjoySample(model, id, r) {
  const k = model.enj && own(model.enj, id) ? model.enj[id] : null; if (!k) return 0;
  const n = k.a + k.b, m = (k.a + 1) / (n + 2), sd = Math.sqrt((m * (1 - m)) / (n + 3)); return clamp(m + sd * gauss(r) - 0.5, -0.5, 0.5);
}

// ---------- 4) Calibración de esfuerzo ----------
export function expectedRpe(items) { let w = 0, s = 0; for (const it of items || []) { const m = Math.max(1, +it.min || 1); w += m; s += m * clamp(+it.rpe || 5, 1, 10); } return w ? +(s / w).toFixed(2) : null; }
export function calibrate(model, expected, reported) {
  if (expected == null || !Number.isFinite(+reported)) return; const err = clamp(+reported - expected, -6, 6); model.rpeN = Math.min(1000, (model.rpeN || 0) + 1);
  const a = Math.max(0.2, 1 / model.rpeN); model.rpeBias = clamp((model.rpeBias || 0) + a * (err - (model.rpeBias || 0)), -4, 4);
}
export const effortFlag = (model) => ((model.rpeN || 0) >= 3 ? (model.rpeBias > 1.4 ? 'duro' : model.rpeBias < -1.4 ? 'facil' : 'ok') : 'ok');

// feedback de un ejercicio, siempre un objeto (tolera mapa nulo, entradas nulas o no-objetos)
// número real o null: null/''/booleanos/arrays NO cuentan como 0 (la app manda made:null cuando no se anotó nada)
export const numOr = (v) => ((typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v) ? +v : null);
export const fbOf = (map, id) => { const v = map && typeof map === 'object' && own(map, id) ? map[id] : null; return v && typeof v === 'object' ? v : {}; };
// ---------- aprendizaje de una sesión completa ----------
export function learnSession(model, items, fbMap, day, sessionRpe) {
  for (const it of items || []) {
    if (!it?.fam) continue; const raw = fbOf(fbMap, it.id); const skipped = raw.skipped === true;
    const mm = numOr(raw.made), tt = numOr(raw.total); const sr = mm != null && tt > 0 ? clamp(mm / tt, 0, 1) : null;
    const q = skipped ? 0.1 : sr != null ? 0.3 + 0.7 * sr : 0.4 + 0.12 * (clamp(Math.round(+raw.enjoy || 3), 1, 5) - 1);
    if (!skipped) reinforce(model, it.fam, day, q); learnEnjoy(model, it.id, { skipped, enjoy: Math.round(+raw.enjoy || 3) });
  }
  if (numOr(sessionRpe) != null) calibrate(model, expectedRpe(items), numOr(sessionRpe));
}

// ---------- 5) Día de la semana y contexto del feed ----------
export function weekdayProfile(state) {
  const dow = (iso) => new Date(ms(iso)).getUTCDay(); const done = Array(7).fill(0), planned = Array(7).fill(0); const last = (state.history || []).at(-1)?.date; if (!last || !state.plan) return null;
  const doneDates = new Set((state.history || []).map((x) => x.date));
  for (const w of state.plan.weeks) for (const d of w.days) if (d.session && d.date <= last && d.session.type !== 'REC') { planned[dow(d.date)]++; if (d.session.done || doneDates.has(d.date)) done[dow(d.date)]++; }
  const rates = planned.map((p, i) => (p >= 3 ? done[i] / p : null)); const ok = rates.map((r, i) => [r, i]).filter(([r]) => r != null); if (ok.length < 3) return null;
  const NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']; ok.sort((a, b) => b[0] - a[0]);
  return { best: NAMES[ok[0][1]], worst: NAMES[ok.at(-1)[1]], bestRate: +ok[0][0].toFixed(2), worstRate: +ok.at(-1)[0].toFixed(2), rates };
}
export function feedContext(state, date) {
  const b = {}; const add = (ts, w) => { for (const t of ts) b[t] = Math.max(b[t] || 0, w); };
  const soon = (state.matches || []).filter((m) => ms(m.date) >= ms(date) && ms(m.date) - ms(date) <= 2 * DAY);
  if (soon.length) add(['mentalidad', 'confianza', 'pre_partido', 'respiracion', 'posicion', 'decision'], 1);
  const recent = (state.history || []).filter((h) => ms(date) - ms(h.date) <= DAY && ms(date) >= ms(h.date)).length;
  if (recent) add(['recuperacion', 'sueno', 'nutricion', 'hidratacion'], 0.6);
  const f = fitnessFatigue(state, date); if (f && f.freshness < 40) add(['recuperacion', 'sueno', 'calma'], 0.8);
  const hi = (state.checkins || {})[date]; if (hi && (hi.anxiety >= 6 || hi.mood <= 2)) add(['calma', 'respiracion', 'confianza', 'resiliencia'], 1);
  return b;
}

// habilidades que se están enfriando (practicadas ≥2 veces y con baja retención)
export function coolingSkills(model, day, k = 3) {
  return Object.entries(model.ret || {}).filter(([, r]) => r.n >= 2).map(([fam, r]) => [fam, Math.exp(-Math.max(0, day - r.t) / r.S)]).filter(([, R]) => R < 0.5).sort((a, b) => a[1] - b[1]).slice(0, k).map(([fam]) => fam);
}
