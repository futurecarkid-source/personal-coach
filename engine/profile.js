// Convierte respuestas + pruebas en un perfil numérico del jugador.
import { estimateMaturity } from './maturity.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mean = (xs) => { const v = xs.filter((x) => x != null && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
// Mapea un valor a 1..5 interpolando entre 5 umbrales (referencias aprox. para chicos de 14 años).
function lvlFrom(v, th, higher = true) {
  if (v == null) return null;
  const t = higher ? th : th.map((x) => -x); const x = higher ? v : -v;
  if (x <= t[0]) return 1; if (x >= t[4]) return 5;
  for (let i = 0; i < 4; i++) if (x < t[i + 1]) return 1 + i + (x - t[i]) / (t[i + 1] - t[i]);
  return 5;
}
const NORMS = { jug: [0, 5, 15, 40, 100], spr: [3.9, 3.6, 3.4, 3.2, 3.0], vj: [25, 30, 36, 42, 48], plank: [20, 45, 75, 120, 180], push: [5, 12, 20, 30, 40] };
const SCALE = { s_ctrl: 'control', s_drib: 'regate', s_pass: 'pase', s_shot: 'remate', s_weak: 'pie_debil', s_scan: 'escaneo', s_pos: 'posicion', s_dec: 'decision', s_speed: 'velocidad', s_jump: 'explosividad', s_end: 'resistencia' };
const INTEREST_TAGS = { jugadas: ['regate', '1v1', 'remate'], entrevistas: ['mentalidad', 'confianza'], tactica: ['posicion', 'escaneo', 'decision'], mentalidad: ['confianza', 'resiliencia', 'enfoque'], entrenos: ['control', 'explosividad', 'primer_toque'], historias: ['resiliencia', 'confianza'] };

export function buildProfile(a) {
  const age = a.age ?? 14;
  const self = (id) => (a[id] != null ? clamp(+a[id], 1, 5) : null);
  const t = {
    jug: lvlFrom(a.jug, NORMS.jug), spr: lvlFrom(a.spr, NORMS.spr, false), vj: lvlFrom(a.vj, NORMS.vj),
    plank: lvlFrom(a.plank, NORMS.plank), push: lvlFrom(a.push, NORMS.push),
  };
  const levels = {
    tecnico: mean([mean(['s_ctrl', 's_drib', 's_pass', 's_shot', 's_weak'].map(self)), t.jug, t.jug]) ?? 2,
    tactico: mean(['s_scan', 's_pos', 's_dec'].map(self)) ?? 2,
    fisico: mean([mean(['s_speed', 's_jump', 's_end'].map(self)), t.spr, t.vj, t.plank, t.push]) ?? 2,
    mental: mean([self('m_conf'), a.m_anx != null ? 6 - self('m_anx') : null, self('m_err'), self('m_focus')]) ?? 2,
  };
  for (const k in levels) levels[k] = +clamp(levels[k], 1, 5).toFixed(2);

  const weak = Object.entries(SCALE).map(([id, tag]) => [tag, self(id)]).filter(([, v]) => v != null).sort((x, y) => x[1] - y[1]);
  const weakTags = weak.filter(([, v]) => v <= 3).slice(0, 5).map(([tag, v]) => ({ tag, w: +(0.4 + (4 - v) * 0.2).toFixed(2) }));
  // causa de la "magia que no aparece en partido"
  const magia = { miedo: ['confianza', 'resiliencia'], decision: ['decision', 'escaneo'], tiempo: ['primer_toque', 'escaneo'], fisico: ['resistencia'] }[a.magic] || [];
  for (const tag of magia) if (!weakTags.find((x) => x.tag === tag)) weakTags.push({ tag, w: 0.5 });
  if (a.m_conf != null && a.m_conf <= 3 && !weakTags.find((x) => x.tag === 'confianza')) weakTags.push({ tag: 'confianza', w: 0.6 });
  if (a.foot === 'R' || a.foot === 'L') { const p = weakTags.find((x) => x.tag === 'pie_debil'); if (!p) weakTags.push({ tag: 'pie_debil', w: 0.35 }); }

  const interests = {};
  for (const l of a.likes || []) for (const tag of INTEREST_TAGS[l] || []) interests[tag] = (interests[tag] || 0) + 0.25;

  const POSTAGS = { MC: ['pase', 'resistencia', 'decision', 'presion'], 10: ['pase', 'giro', 'escaneo', 'posicion'], DC: ['remate', 'desmarque', 'precision'], EX: ['1v1', 'regate', 'centro', 'velocidad'], DF: ['juego_aereo', 'posicion', 'decision', 'pase', 'presion'], LAT: ['velocidad', 'resistencia', 'centro', '1v1', 'decision'] };
  const POSEXP = { DF: ['DF', 'MC'], LAT: ['LAT', 'EX', 'MC'] };
  for (const p of [a.posMain, ...(a.pos || [])].filter(Boolean).slice(0, 2)) for (const tag of POSTAGS[p] || []) interests[tag] = (interests[tag] || 0) + (p === a.posMain ? 0.2 : 0.1);
  const positions = [a.posMain, ...(a.pos || []).filter((p) => p !== a.posMain)].filter(Boolean);
  const maturity = estimateMaturity({ age, heightCm: a.height, fatherCm: a.father, motherCm: a.mother });
  return {
    maturity, age, years: a.years ?? 0, positions: positions.length ? positions : ['MC'], posAll: [...new Set((positions.length ? positions : ['MC']).flatMap((p) => POSEXP[p] || [p]))], foot: a.foot || 'R',
    levels, weakTags, interests, goal: a.goal || 'titular', preseasonWeeks: clamp(a.weeks ?? 8, 2, 16),
    days: clamp(+(a.days ?? 4), 3, 6), minutes: clamp(+(a.minutes ?? 60), 30, 90), when: a.when || 'pm',
    equipment: (Array.isArray(a.eq) ? a.eq : ['balon']).concat('ninguno'), space: a.space || 'ambos',
    flags: {
      anxietyHigh: (a.m_anx ?? 0) >= 4, lowConfidence: (a.m_conf ?? 5) <= 2.5, sleepLow: (a.sleep ?? 8) < 7.5,
      pain: a.pain && a.pain !== 'none' ? a.pain : null, kneeOrHeel: ['knee', 'heel'].includes(a.pain),
      growthSpurt: a.grow === 'yes' || maturity.growthSpurt, injuryHistory: a.inj === 'yes', needsAdultOk: a.adult !== 'yes',
    },
    baseline: { norms: t },
  };
}
