// Motor de recomendación tipo Spotify: afinidad por etiquetas que aprende de tu feedback,
// necesidad por debilidades, ajuste de nivel, novedad, exploración (UCB) y diversidad (MMR).
import { spacingNeed, enjoySample } from './brain.js';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createModel(profile) {
  const aff = {}; for (const [k, v] of Object.entries(profile.interests || {})) aff[k] = v;
  return { aff, n: {}, lvl: { ...profile.levels }, streak: { facil: {}, dificil: {} }, ret: Object.create(null), enj: Object.create(null), rpeBias: 0, rpeN: 0, seen: {}, last: {}, skips: {}, block: {}, N: 0, lastDecay: null };
}
const SETS = new WeakMap(); const setOf = (a) => { let s = SETS.get(a); if (!s) SETS.set(a, (s = new Set(a))); return s; }; // caché: los arrays de etiquetas de la biblioteca son fijos
const jaccard = (a, b) => { const A = typeof a === 'object' && a ? setOf(a) : new Set(a), B = typeof b === 'object' && b ? setOf(b) : new Set(b); let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i || 1); };
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function posFit(e, positions) {
  if (e.pos === 'all') return 0.5;
  if (e.pos.includes(positions[0])) return 1;
  if (positions.some((p) => e.pos.includes(p))) return 0.7;
  return 0.05;
}
export function pillarWeights(profile, model) {
  const w = {}; for (const p of ['tecnico', 'tactico', 'fisico', 'mental']) w[p] = clamp(1 + (3.2 - model.lvl[p]) * 0.3, 0.6, 1.8);
  if (profile.goal === 'confianza') w.mental *= 1.25; if (profile.goal === 'fisico') w.fisico *= 1.25;
  return w;
}
export function daysSince(model, id, day) { const l = model.last[id]; return l == null ? 99 : day - l; }

// day: número de día (0 = primer día del plan)
export function scoreExercise(e, ctx) {
  const { profile, model, day = 0, boost = {}, r = Math.random } = ctx;
  const pw = pillarWeights(profile, model)[e.pillar] ?? 0.8;
  const aff = e.tags.length ? mean(e.tags.map((t) => model.aff[t] || 0)) : 0;
  const lvl = model.lvl[e.pillar] ?? 2;
  const fit = Math.exp(-((e.lvl - (lvl + 0.4)) ** 2) / (2 * 0.8 ** 2));
  const need = Math.min(1, e.tags.reduce((s, t) => s + (profile.weakTags.find((x) => x.tag === t)?.w || 0), 0));
  const nov = Math.min(1, daysSince(model, e.id, day) / 14);
  const n = model.seen[e.id] || 0; const explore = (0.25 + (model.exploreBoost || 0)) * Math.sqrt(Math.log(model.N + 2) / (n + 1));
  let pen = 0;
  if (profile.flags.anxietyHigh && e.pressure >= 2) pen += 0.6; else if (profile.flags.lowConfidence && e.pressure >= 1) pen += 0.1;
  const b = e.tags.reduce((s, t) => s + (boost[t] || 0), 0) * 0.5;
  // Cuanto más sencillo para un aprendiz, más prioridad al nivel; los ejercicios muy por debajo/por encima se descartan en fit.
  return 1.2 * pw + 0.9 * aff + 1.0 * fit + 1.5 * posFit(e, profile.posAll || profile.positions) + 0.9 * nov + 1.0 * need + 0.8 * spacingNeed(model, e, day) + 0.9 * enjoySample(model, e.id, r) + explore + b - pen + r() * 0.06;
}

// Selección con diversidad (MMR): evita repetir lo mismo en la misma sesión.
export function selectDiverse(cands, ctx, k, pickedSoFar = []) {
  const scored = cands.map((e) => ({ e, s: scoreExercise(e, ctx) }));
  const out = [];
  while (out.length < k && scored.length) {
    let bi = 0, bv = -1e9;
    scored.forEach((c, i) => {
      const sim = Math.max(0, ...[...pickedSoFar, ...out].map((p) => jaccard(p.tags, c.e.tags) * 0.7 + (p.sub === c.e.sub ? 0.3 : 0)));
      const v = 0.75 * c.s - 0.25 * sim * 3;
      if (v > bv) { bv = v; bi = i; }
    });
    out.push(scored.splice(bi, 1)[0].e);
  }
  return out;
}

// Feedback: {done, skipped, enjoy 1-5, diff 'facil'|'ok'|'dificil', rpe}
export function recordFeedback(model, e, fb, day = 0) {
  const r = fb.skipped ? -0.8 : clamp(0.7 * (((fb.enjoy ?? 3) - 3) / 2) + 0.3 * (fb.done === false ? -0.5 : 1), -1, 1);
  model.N++; model.seen[e.id] = (model.seen[e.id] || 0) + 1; model.last[e.id] = day;
  for (const t of e.tags) {
    const c = model.n[t] = (model.n[t] || 0) + 1; const a = Math.max(0.15, 1 / (c + 1));
    model.aff[t] = (model.aff[t] || 0) + a * (r - (model.aff[t] || 0));
  }
  const key = e.pillar; const st = model.streak; if (!Number.isFinite(model.lvl[key])) return; // calentar/recuperar no tienen nivel propio
  if (fb.diff === 'facil') { st.facil[key] = (st.facil[key] || 0) + 1; st.dificil[key] = 0; if (st.facil[key] >= 2) { model.lvl[key] = clamp(model.lvl[key] + 0.12, 1, 5); st.facil[key] = 0; } }
  else if (fb.diff === 'dificil') { st.dificil[key] = (st.dificil[key] || 0) + 1; st.facil[key] = 0; if (st.dificil[key] >= 2) { model.lvl[key] = clamp(model.lvl[key] - 0.12, 1, 5); st.dificil[key] = 0; } }
  else if (fb.done) model.lvl[key] = clamp(model.lvl[key] + 0.02, 1, 5);
  return model;
}
// Olvido lento: tus gustos recientes pesan más (vida media 60 días).
export function decay(model, days) { const f = Math.pow(0.5, days / 60); for (const k in model.aff) model.aff[k] *= f; return model; }
