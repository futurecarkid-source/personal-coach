// Rutinas predefinidas (no adaptadas al usuario) compuestas con ejercicios REALES de la biblioteca.
// Se generan de forma determinista (hash FNV-1a, sin Math.random) con selectores sobre pilar/sub/tags/equipo/espacio/nivel.
// Forma: { id, name, cat, tags, minutes, level, eq[], space, pillars[], pos[], desc, items:[{id,sets,min}], realMin }
//  - minutes = duración nominal; realMin = duración real con el temporizador (buildTimeline). Siempre dentro de ±20 %.
//  - eq = unión del equipo de sus ejercicios ([] = sin material). Nunca pesas ni máquinas.
//  - Contactos pliométricos totales ≤ ROUTINE_MAX_CONTACTS (por debajo del límite de sesión del perfil más conservador).
import { ALL, byId } from './library.js';
import { makeItem, limits } from './planner.js';
import { buildTimeline, parseWork } from './timeline.js';

export const ROUTINE_MAX_CONTACTS = 100;
export const ROUTINE_CATS = Object.freeze({
  tecnica: 'Técnica', tactica: 'Táctica', mental: 'Mental', fisico: 'Físico', recuperacion: 'Recuperación', calentamiento: 'Calentamiento',
  solo_balon: 'Solo con balón', casa: 'Sin balón / en casa', techado: 'Espacio pequeño techado', pasto: 'Pasto 30x15',
  prepartido: 'Pre-partido', postpartido: 'Post-partido', dia_malo: 'Día malo',
});
const LEVELS = Object.freeze({
  principiante: { lvl: [1, 2], t: 1.3, rpe: 6 }, medio: { lvl: [2, 3], t: 2.5, rpe: 8 }, avanzado: { lvl: [3, 5], t: 3.8, rpe: 9 }, todos: { lvl: [1, 3], t: 1.8, rpe: 6 },
});
const LEVEL_LABEL = { principiante: 'Principiante', medio: 'Medio', avanzado: 'Avanzado', todos: 'Todos los niveles' };
const SPACE_RANK = { small: 0, medium: 1, large: 2 };
const SPACE_OF = ['small', 'medium', 'large'];
const DEFAULT_EQ = ['balon', 'pared', 'arco'];

// ---------- utilidades deterministas ----------
const fnv = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const itemSec = (e, sets) => { const w = parseWork(makeItem(e, 1, 1)).sec; return 10 + sets * w + (sets - 1) * e.rest + Math.max(10, e.rest); };
const needs = (e) => e.eq.filter((q) => q !== 'ninguno');
const MOTION_DEDUPE = new Set(['tecnico', 'tactico', 'fisico']);
const MAX_ITEM_SEC = 780; // ningún ejercicio ocupa más de ~13 min seguidos
const OVERHEAD = 14; // intro + outro del temporizador

// Cuántas rutinas ya usan cada ejercicio: pequeña penalización para repartir la variedad (determinista: las especificaciones se expanden siempre en el mismo orden).
const USAGE = {};
// ---------- selección ----------
function pool(sel, band, eqOk, id) {
  const pillars = [].concat(sel.p); const lvMax = band.lvl[1] + (pillars.some((p) => ['tecnico', 'fisico'].includes(p)) ? 0 : 1); const rpeMax = sel.rpe ?? band.rpe; const spMax = SPACE_RANK[sel.sp ?? 'large'];
  const out = [];
  for (const e of ALL) {
    if (!pillars.includes(e.pillar) || e.pillar === 'test') continue;
    if (sel.sub && !sel.sub.includes(e.sub)) continue; if (e.sub === 'video' && !sel.video) continue;
    if (!needs(e).every((q) => eqOk.includes(q))) continue; if (sel.needEq && !e.eq.includes(sel.needEq)) continue; if (sel.noEq && needs(e).length) continue;
    if (SPACE_RANK[e.space] > spMax || (sel.spMin && SPACE_RANK[e.space] < SPACE_RANK[sel.spMin])) continue;
    if (e.lvl > lvMax || e.rpe > rpeMax || e.impact > (sel.impact ?? 2)) continue;
    if (sel.any && !sel.any.some((t) => e.tags.includes(t))) continue; if (sel.not && sel.not.some((t) => e.tags.includes(t))) continue;
    if (sel.fam && !sel.fam.test(e.fam)) continue; if (sel.pos && e.pos !== 'all' && !e.pos.includes(sel.pos)) continue; if (sel.posOnly && (e.pos === 'all' || !e.pos.includes(sel.posOnly))) continue;
    let sc = fnv(id + '|' + e.id) * 2.5 - Math.abs(e.lvl - band.t) * 1.2 - (e.pillar === 'prep' ? 0 : Math.min(2.4, 0.12 * (USAGE[e.id] || 0)));
    for (const [i, t] of (sel.any || []).entries()) if (e.tags.includes(t)) sc += 2 - i * 0.15;
    for (const t of sel.pref || []) if (e.tags.includes(t)) sc += 1.2;
    if (sel.pos && e.pos !== 'all' && e.pos.includes(sel.pos)) sc += 2.5; if (sel.sp && e.space === sel.sp) sc += 0.4;
    out.push({ e, sc });
  }
  return out.sort((a, b) => b.sc - a.sc || (a.e.id < b.e.id ? -1 : 1)).map((x) => x.e);
}
// Elige el número de series que más se acerca al tiempo objetivo (s) respetando los contactos.
function bestSets(e, targetSec, contactsLeft) {
  const fixed = ['prep', 'rec', 'mental'].includes(e.pillar); const lo = fixed ? e.sets : Math.max(1, e.sets - 1), hi = e.pillar === 'rec' ? (parseWork(makeItem(e, 1, 1)).sec <= 60 ? e.sets + 2 : e.sets) : fixed || e.rpe >= 7 ? e.sets : Math.min(8, e.sets + 2);
  let best = lo, bd = Infinity; for (let s = lo; s <= hi; s++) { const d = Math.abs(itemSec(e, s) - targetSec); if (d < bd) { bd = d; best = s; } }
  while (best > 1 && !fixed && e.contacts && Math.round((e.contacts * best) / e.sets) > contactsLeft) best--;
  return best;
}
function compose(spec, minutes, levelName, id) {
  const band = LEVELS[levelName]; const eqOk = spec.eqOk ?? DEFAULT_EQ; let blocks = spec.blocks.filter((b) => !(b.opt && minutes < (b.optMin ?? 15)));
  let total = Math.max(60, minutes * 60 - OVERHEAD); const items = []; const used = new Set(); const usedMotion = new Set(); let contacts = 0, shareLeft = blocks.reduce((s, b) => s + b.share, 0);
  for (const [bi, b] of blocks.entries()) {
    const last = bi === blocks.length - 1; let target = total * (b.share / shareLeft); shareLeft -= b.share; const cands = pool(b, band, eqOk, id);
    const fresh = () => cands.filter((e) => !used.has(e.fam) && !used.has(e.id) && (!MOTION_DEDUPE.has(e.pillar) || e.motion === 'ver_video' || !usedMotion.has(e.motion)));
    let guard = 0;
    while (target > 40 && guard++ < 8) {
      const list = fresh(); if (!list.length) break; let pick = null;
      for (const e of list.slice(0, 10)) { const s = bestSets(e, target, ROUTINE_MAX_CONTACTS - contacts); const sec = itemSec(e, s); const cc = e.contacts ? Math.round((e.contacts * s) / e.sets) : 0; if (cc + contacts > ROUTINE_MAX_CONTACTS) continue; if (sec > MAX_ITEM_SEC) continue; if (sec <= target * 1.3 + 25 || (last && sec <= target + minutes * 60 * 0.12)) { pick = { e, s, sec, cc }; break; } }
      if (!pick) break;
      items.push({ id: pick.e.id, sets: pick.s, min: Math.max(1, Math.round(pick.sec / 60)), _sec: pick.sec }); used.add(pick.e.fam); used.add(pick.e.id); if (pick.e.motion !== 'ver_video') usedMotion.add(pick.e.motion); contacts += pick.cc; target -= pick.sec; total -= pick.sec;
    }
  }
  // Relleno final: si faltan más de ~12 % del tiempo, añade el ejercicio de los bloques que mejor encaje.
  for (let k = 0, slack = minutes * 60 * 0.12; k < 4 && total > slack; k++) {
    let best = null;
    for (const b of blocks) for (const e of pool(b, band, eqOk, id).filter((x) => !used.has(x.fam) && !used.has(x.id) && (!MOTION_DEDUPE.has(x.pillar) || x.motion === 'ver_video' || !usedMotion.has(x.motion))).slice(0, 12)) {
      const s = bestSets(e, total, ROUTINE_MAX_CONTACTS - contacts); const sec = itemSec(e, s); const cc = e.contacts ? Math.round((e.contacts * s) / e.sets) : 0;
      if (cc + contacts > ROUTINE_MAX_CONTACTS || sec > total + slack || sec > MAX_ITEM_SEC) continue; const d = Math.abs(total - sec); if (!best || d < best.d) best = { e, s, sec, cc, d };
    }
    if (!best) break;
    items.push({ id: best.e.id, sets: best.s, min: Math.max(1, Math.round(best.sec / 60)) }); used.add(best.e.fam); used.add(best.e.id); if (best.e.motion !== 'ver_video') usedMotion.add(best.e.motion); contacts += best.cc; total -= best.sec;
  }
  return items.map(({ id: i, sets, min }) => ({ id: i, sets, min }));
}

// ---------- bloques reutilizables ----------
const WU_B = { p: 'prep', any: ['calentamiento'], pref: ['balon', 'control'], needEq: 'balon', share: 0.17, opt: true };
const WU_N = { p: 'prep', any: ['calentamiento'], pref: ['ramp', 'activacion', 'movilidad'], noEq: true, share: 0.17, opt: true };
const WU_S = { p: 'fisico', sub: ['prevencion'], any: ['movilidad', 'equilibrio', 'propiocepcion', 'core', 'tobillo'], noEq: true, sp: 'small', rpe: 4, impact: 0, share: 0.17, opt: true };
const CD = { p: 'rec', any: ['estiramiento', 'movilidad', 'flexibilidad'], not: ['caminata'], share: 0.13, opt: true };
const CD_R = { p: 'rec', any: ['respiracion', 'calma', 'estiramiento'], share: 0.13, opt: true, optMin: 20 };
const CD_S = { p: 'rec', any: ['estiramiento', 'movilidad', 'respiracion'], not: ['caminata'], sp: 'small', share: 0.13, opt: true };
const M = (sub, o = {}) => ({ p: 'mental', sub, share: 0.3, ...o });
const T = (o) => ({ p: 'tecnico', share: 0.4, ...o });
const F = (o) => ({ p: 'fisico', share: 0.4, ...o });
const TC = (o) => ({ p: 'tactico', share: 0.4, ...o });

const SPECS = [];
// S(cat, nombre, descripción, { mins, levels, blocks, eqOk, pos, tags, sp? })
const S = (cat, name, desc, o) => SPECS.push({ cat, name, desc, levels: ['todos'], ...o });

// ========== TÉCNICA ==========
const TECH_LV = ['principiante', 'medio', 'avanzado'];
S('tecnica', 'Conducción', 'Conduce con ambos pies, cambia de ritmo y levanta la cabeza.', { mins: [10, 20, 30], levels: TECH_LV, tags: ['conduccion', 'balon'], blocks: [WU_B, T({ any: ['conduccion', 'cambio_ritmo', 'regate'], pref: ['conduccion'], share: 0.6 }), CD] });
S('tecnica', 'Pase y apoyo', 'Pase raso, de primera y con ambos pies. Precisión antes que fuerza.', { mins: [15, 30], levels: TECH_LV, tags: ['pase', 'precision', 'balon'], eqOk: ['balon', 'pared'], blocks: [WU_B, T({ any: ['pase', 'precision'], pref: ['pase'], share: 0.62 }), CD] });
S('tecnica', 'Control y primer toque', 'Recibe, orienta y deja el balón listo en el primer toque.', { mins: [10, 20], levels: TECH_LV, tags: ['control', 'primer_toque', 'balon'], eqOk: ['balon', 'pared'], blocks: [WU_B, T({ any: ['primer_toque', 'control'], pref: ['orientado', 'primer_toque'], share: 0.6 }), CD] });
S('tecnica', 'Regate y 1 contra 1', 'Fintas, cambio de ritmo y salida en velocidad después del regate.', { mins: [15, 30], levels: TECH_LV, tags: ['regate', '1v1', 'finta', 'balon'], blocks: [WU_B, T({ any: ['regate', 'finta', '1v1'], pref: ['cambio_ritmo', 'finta'], share: 0.62 }), CD] });
S('tecnica', 'Definición', 'Remates a portería desde distintos ángulos con ambos pies.', { mins: [20, 45], levels: TECH_LV, tags: ['remate', 'definicion', 'balon', 'arco'], eqOk: ['balon', 'pared', 'arco'], blocks: [WU_B, T({ sub: ['remate'], any: ['remate', 'precision'], pref: ['remate'], needEq: 'arco', share: 0.62 }), CD] });
S('tecnica', 'Pie débil', 'Tu otro pie también juega: pases, control y remates con el pie menos hábil.', { mins: [15, 30], levels: TECH_LV, tags: ['pie_debil', 'balon'], eqOk: ['balon', 'pared', 'arco'], blocks: [WU_B, T({ any: ['pie_debil'], share: 0.65 }), CD] });
S('tecnica', 'Jueguitos', 'Malabares progresivos: pie, muslo y cambio de superficie.', { mins: [10, 20], levels: TECH_LV, tags: ['jueguitos', 'control', 'balon'], blocks: [T({ any: ['jueguitos'], share: 0.75 }), T({ any: ['control', 'coordinacion'], not: ['remate'], share: 0.25 })] });
S('tecnica', 'Pared y rebote', 'Pases contra la pared: ritmo, precisión y control del rebote.', { mins: [10, 20], levels: TECH_LV, tags: ['pared', 'pase', 'primer_toque', 'balon'], eqOk: ['balon', 'pared'], blocks: [WU_B, T({ needEq: 'pared', pref: ['pase', 'primer_toque'], share: 0.7 }), CD] });

// ========== TÁCTICA ==========
S('tactica', 'Orientación del cuerpo', 'Escanea antes de recibir y orienta el primer toque hacia donde vas a jugar.', { mins: [10, 20], levels: TECH_LV, tags: ['orientacion', 'escaneo', 'primer_toque'], eqOk: ['balon', 'pared'], blocks: [WU_B, TC({ any: ['orientacion', 'escaneo', 'primer_toque'], pref: ['orientacion'], share: 0.45 }), T({ any: ['primer_toque', 'orientado'], share: 0.25 }), CD] });
S('tactica', 'Toma de decisión', 'Lee la jugada, elige rápido y ejecuta: señales, espacios y transiciones.', { mins: [15, 30], levels: TECH_LV, tags: ['decision', 'lectura', 'escaneo'], blocks: [WU_B, TC({ any: ['decision', 'lectura', 'escaneo'], pref: ['decision'], share: 0.7 }), M(['enfoque', 'visual'], { share: 0.1, optMin: 30, opt: true }), CD] });
for (const [pos, label, pref, fam] of [['MC', 'Volante mixto (MC)', ['posicion', 'transicion', 'presion'], /^(tc_pos_mc|tac_pos_mixto|tc_trans)/], ['10', 'Mediapunta (10)', ['pase', 'giro', 'espacio'], /^(tc_pos_10|tac_pos_10|tc_espacios)/], ['DC', 'Delantero (DC)', ['desmarque', 'remate', 'timing'], /^(tc_pos_dc|tac_delantero)/], ['EX', 'Extremo (EX)', ['desmarque', 'centro', '1v1'], /^(tc_pos_ex|tac_extremo)/]])
  S('tactica', `Desmarques y posición · ${label}`, `Movimientos sin balón y lectura de espacios propios del puesto ${pos}.`, { mins: [20], levels: TECH_LV, pos: [pos], tags: ['desmarque', 'posicion', 'lectura', 'pos_' + pos.toLowerCase()], blocks: [WU_B, TC({ fam, any: ['posicion'], pref, pos, share: 0.3 }), TC({ fam: /desmarque/, any: ['desmarque'], pref, pos, share: 0.25 }), T({ any: ['pase', 'primer_toque', 'remate', 'regate', 'centro'], pref, pos, share: 0.2 }), CD] });
S('tactica', 'Lectura de espacios (sin balón)', 'Escaneo, comunicación y ocupación de espacios; ideal en casa o en el patio.', { mins: [10, 15], levels: ['principiante', 'medio'], tags: ['lectura', 'espacio', 'escaneo', 'sin_balon'], eqOk: [], blocks: [TC({ any: ['lectura', 'escaneo', 'espacio', 'comunicacion', 'decision'], share: 0.9 })] });

// ========== MENTAL ==========
const ML = ['principiante', 'medio'];
S('mental', 'Respiración para soltar tensión', 'Respiración diafragmática y cuadrada para bajar pulsaciones y despejar la cabeza.', { mins: [5, 10, 15], levels: ML, tags: ['respiracion', 'calma'], eqOk: [], blocks: [M(['respiracion'], { any: ['respiracion'], share: 0.7 }), M(['respiracion', 'reset'], { any: ['relajacion', 'calma', 'anclaje', 'respiracion'], share: 0.3, opt: true, optMin: 10 })] });
S('mental', 'Visualización de jugadas', 'Ve y siente tus jugadas favoritas antes de jugarlas.', { mins: [10, 15, 20], levels: ML, tags: ['visualizacion', 'confianza'], eqOk: [], blocks: [M(['respiracion'], { any: ['respiracion', 'calma'], share: 0.25 }), M(['visual'], { share: 0.75 })] });
S('mental', 'Calma antes del partido', 'Rutina de calma y foco para llegar tranquilo al partido.', { mins: [10, 15], levels: ML, tags: ['calma', 'pre_partido', 'respiracion'], eqOk: [], blocks: [M(['respiracion', 'enfoque'], { any: ['respiracion', 'calma'], pref: ['pre_partido'], share: 0.55 }), M(['enfoque', 'visual', 'reset'], { any: ['pre_partido', 'rutina', 'palabra_clave', 'visualizacion', 'ancla'], share: 0.45 })] });
S('mental', 'Confianza', 'Recuerda lo que haces bien: diario de logros, autoconversación y retos pequeños.', { mins: [10, 15, 20], levels: ML, tags: ['confianza', 'autoconversacion'], eqOk: [], blocks: [M(['confianza'], { share: 0.7 }), M(['visual', 'reset', 'enfoque'], { any: ['visualizacion', 'confianza', 'reset', 'palabra_clave'], share: 0.3 })] });
S('mental', 'Manejo de la ansiedad', 'Anclaje al presente, palabra clave y respiración cuando la cabeza va muy rápido.', { mins: [5, 10, 15, 20], levels: ML, tags: ['ansiedad', 'calma', 'anclaje'], eqOk: [], blocks: [M(['respiracion', 'reset'], { any: ['ansiedad', 'anclaje', 'grounding', 'respiracion'], pref: ['ansiedad'], share: 0.55 }), M(['enfoque', 'confianza', 'reset'], { any: ['ansiedad', 'palabra_clave', 'miedo', 'calma'], share: 0.45, opt: true, optMin: 10 })] });

// ========== FÍSICO ==========
S('fisico', 'Velocidad y aceleración', 'Salidas explosivas, cambios de ritmo y mecánica de carrera. Descansa bien entre series.', { mins: [15, 30], levels: TECH_LV, tags: ['velocidad', 'aceleracion'], eqOk: [], blocks: [WU_N, F({ sub: ['velocidad', 'speed', 'agilidad'], any: ['velocidad', 'aceleracion', 'reaccion', 'pies_rapidos'], share: 0.5 }), F({ sub: ['fuerza', 'strength', 'core'], any: ['fuerza', 'gluteo', 'piernas', 'core'], impact: 0, share: 0.2, opt: true, optMin: 30 }), CD] });
S('fisico', 'Pliometría segura', 'Saltos de bajo volumen con aterrizaje controlado. Pocos contactos, calidad máxima.', { mins: [15, 20], levels: TECH_LV, tags: ['pliometria', 'salto', 'seguro'], eqOk: [], blocks: [WU_N, F({ sub: ['pliometria', 'plyo', 'prevencion'], any: ['pliometria', 'aterrizaje', 'salto'], pref: ['aterrizaje', 'prevencion'], noEq: true, sp: 'small', rpe: 6, share: 0.5 }), F({ sub: ['core', 'fuerza', 'prevencion'], any: ['core', 'gluteo', 'estabilidad', 'equilibrio'], impact: 0, rpe: 5, share: 0.2 }), CD] });
S('fisico', 'Fuerza con peso corporal', 'Sentadillas, zancadas, puentes y flexiones sin material. Técnica limpia y control.', { mins: [20, 30, 45], levels: TECH_LV, tags: ['fuerza', 'peso_corporal', 'piernas'], eqOk: [], blocks: [WU_N, F({ sub: ['fuerza', 'strength'], any: ['fuerza', 'piernas', 'gluteo', 'unilateral'], impact: 0, share: 0.5 }), F({ sub: ['core', 'fuerza', 'strength'], any: ['core', 'pecho', 'brazos', 'estabilidad'], impact: 0, share: 0.25 }), CD] });
S('fisico', 'Core y estabilidad', 'Zona media fuerte: planchas, anti-rotación y control lumbar.', { mins: [10, 15], levels: TECH_LV, tags: ['core', 'estabilidad', 'lumbar'], eqOk: [], blocks: [F({ sub: ['core', 'prevencion'], any: ['core', 'estabilidad', 'plancha', 'lumbar', 'oblicuos'], impact: 0, share: 0.9 })] });
S('fisico', 'Movilidad activa', 'Cadera, tobillos y columna: más rango de movimiento para jugar mejor.', { mins: [10, 20], levels: ['principiante', 'medio'], tags: ['movilidad', 'articular'], eqOk: [], blocks: [{ p: 'prep', any: ['movilidad', 'articular', 'zonas'], noEq: true, impact: 0, share: 0.55 }, { p: 'rec', any: ['movilidad', 'suave', 'estiramiento'], share: 0.45 }] });
S('fisico', 'Prevención de lesiones', 'Isquios, aductores, tobillo y rodilla: el trabajo que evita lesiones (estilo FIFA 11+).', { mins: [15, 30], levels: TECH_LV, tags: ['prevencion', 'rodilla', 'tobillo', 'equilibrio'], eqOk: ['balon'], blocks: [WU_N, F({ sub: ['prevencion'], any: ['prevencion', 'propiocepcion', 'isquios', 'aductores', 'tobillo', 'rodilla', 'equilibrio'], impact: 1, share: 0.7 }), CD] });
S('fisico', 'Agilidad y cambios de dirección', 'Pies rápidos, escalera dibujada y frenado seguro.', { mins: [20], levels: TECH_LV, tags: ['agilidad', 'cambio_direccion', 'pies_rapidos'], eqOk: [], blocks: [WU_N, F({ sub: ['agilidad', 'agility', 'velocidad'], any: ['agilidad', 'cambio_direccion', 'pies_rapidos', 'zigzag', 'desaceleracion'], share: 0.65 }), CD] });

// ========== RECUPERACIÓN ==========
S('recuperacion', 'Estiramiento suave', 'Estiramientos largos y relajados para soltar piernas y espalda.', { mins: [10, 20], levels: ['todos'], tags: ['estiramiento', 'flexibilidad'], eqOk: [], blocks: [{ p: 'rec', any: ['estiramiento', 'flexibilidad'], share: 0.7 }, { p: 'rec', any: ['respiracion', 'calma', 'movilidad'], share: 0.3, opt: true, optMin: 10 }] });
S('recuperacion', 'Post-entreno completo', 'Camina, estira y respira para bajar pulsaciones tras entrenar.', { mins: [15], levels: ['todos'], tags: ['post_entreno', 'recuperacion'], eqOk: [], blocks: [{ p: 'rec', any: ['caminata', 'activa', 'movilidad'], share: 0.35 }, { p: 'rec', any: ['estiramiento', 'flexibilidad'], share: 0.4 }, { p: 'rec', any: ['respiracion', 'calma', 'foam'], share: 0.25 }] });
S('recuperacion', 'Descanso activo', 'Caminata y movilidad suave para un día de descanso; sin esfuerzo.', { mins: [30], levels: ['todos'], tags: ['descanso_activo', 'caminata'], eqOk: [], blocks: [{ p: 'rec', any: ['caminata', 'activa', 'aerobico_suave'], share: 0.4 }, { p: 'rec', any: ['movilidad', 'suave'], share: 0.3 }, { p: 'rec', any: ['respiracion', 'calma', 'estiramiento'], share: 0.3 }] });
S('recuperacion', 'Masaje con botella y estiramiento', 'Automasaje con una botella o pelota blanda y estiramientos cortos.', { mins: [10], levels: ['todos'], tags: ['foam', 'masaje', 'estiramiento'], eqOk: [], blocks: [{ p: 'rec', any: ['foam', 'masaje', 'miofascial'], share: 0.4 }, { p: 'rec', any: ['estiramiento', 'flexibilidad'], share: 0.4 }, { p: 'rec', any: ['respiracion', 'calma', 'movilidad'], share: 0.2 }] });
S('recuperacion', 'Respiración de recuperación', 'Respiración lenta y relajación para que el cuerpo pase a modo descanso.', { mins: [5, 10], levels: ['todos'], tags: ['respiracion', 'calma', 'parasimpatico'], eqOk: [], blocks: [{ p: 'rec', any: ['respiracion', 'calma', 'parasimpatico'], share: 0.6 }, M(['respiracion'], { any: ['respiracion', 'relajacion'], share: 0.4 })] });
S('recuperacion', 'Hábitos de sueño e hidratación', 'Pequeños hábitos que más rinden: dormir mejor, beber agua, comer a tiempo.', { mins: [5], levels: ['todos'], tags: ['sueno', 'hidratacion', 'habitos'], eqOk: [], blocks: [{ p: 'rec', any: ['sueno', 'descanso'], share: 0.5 }, { p: 'rec', any: ['hidratacion', 'nutricion', 'habito'], share: 0.5 }] });

// ========== CALENTAMIENTO ==========
S('calentamiento', 'Calentamiento con balón', 'Activa el cuerpo y los pies con balón antes de entrenar o jugar.', { mins: [10, 15], levels: ['principiante', 'medio'], tags: ['calentamiento', 'balon'], eqOk: ['balon'], blocks: [{ p: 'prep', any: ['calentamiento'], needEq: 'balon', share: 0.55 }, { p: 'prep', any: ['calentamiento', 'activacion', 'movilidad'], share: 0.45 }] });
S('calentamiento', 'Calentamiento sin balón', 'Movilidad, activación de glúteos y carrera suave. Se puede hacer en cualquier lugar.', { mins: [10, 15], levels: ['principiante', 'medio'], tags: ['calentamiento', 'sin_balon', 'activacion'], eqOk: [], blocks: [{ p: 'prep', any: ['movilidad', 'ramp', 'dinamico', 'zonas'], pref: ['movilidad'], noEq: true, share: 0.5 }, { p: 'prep', any: ['activacion', 'gluteo', 'rapido', 'dinamico'], noEq: true, share: 0.5 }] });
S('calentamiento', 'Calentamiento RAMP completo', 'Elevar, activar, movilizar y potenciar: el calentamiento largo antes de una sesión intensa.', { mins: [15], levels: ['medio', 'avanzado'], tags: ['calentamiento', 'ramp'], eqOk: ['balon'], blocks: [{ p: 'prep', any: ['ramp'], share: 0.4 }, { p: 'prep', any: ['activacion', 'movilidad'], share: 0.3 }, { p: 'prep', any: ['balon'], needEq: 'balon', share: 0.3 }] });
S('calentamiento', 'Calentamiento rápido (sin tiempo)', 'Cinco minutos para llegar al entrenamiento con el cuerpo listo.', { mins: [5], levels: ['todos'], tags: ['calentamiento', 'rapido', 'sin_tiempo'], eqOk: ['balon'], blocks: [{ p: 'prep', any: ['rapido', 'sin_tiempo'], share: 1 }] });

// ========== SOLO CON BALÓN ==========
S('solo_balon', 'Solo con balón: toque y conducción', 'Todo lo que puedes hacer con un balón y nada más: toques, conducción y jueguitos.', { mins: [10, 20, 30, 45, 60], levels: TECH_LV, tags: ['solo_balon', 'balon', 'conduccion'], eqOk: ['balon'], blocks: [WU_B, T({ any: ['control', 'coordinacion', 'primer_toque'], share: 0.3 }), T({ any: ['conduccion', 'regate', 'cambio_ritmo'], share: 0.3 }), T({ any: ['jueguitos', 'control', 'pie_debil'], share: 0.25 }), CD] });
S('solo_balon', 'Solo con balón: pie débil y giros', 'Con un balón en un espacio medio: pie débil, giros y fintas.', { mins: [20, 30], levels: TECH_LV, tags: ['solo_balon', 'pie_debil', 'giro'], eqOk: ['balon'], blocks: [WU_B, T({ any: ['pie_debil'], share: 0.4 }), T({ any: ['giro', 'finta', 'regate'], share: 0.35 }), CD] });

// ========== SIN BALÓN / EN CASA ==========
S('casa', 'En casa: piernas y core', 'Sin balón y sin material: fuerza con peso corporal y core.', { mins: [10, 20, 30, 45, 60], levels: TECH_LV, tags: ['casa', 'sin_balon', 'fuerza', 'core'], eqOk: [], blocks: [WU_N, F({ sub: ['fuerza', 'strength'], any: ['fuerza', 'piernas', 'gluteo'], impact: 0, share: 0.32 }), F({ sub: ['core', 'prevencion'], any: ['core', 'estabilidad', 'equilibrio'], impact: 0, share: 0.25 }), F({ sub: ['prevencion', 'fuerza'], any: ['prevencion', 'tobillo', 'isquios'], impact: 0, share: 0.15 }), CD] });
S('casa', 'En casa: mente y movilidad', 'Sin balón: movilidad, respiración y visualización para un día tranquilo.', { mins: [10, 20, 30], levels: ML, tags: ['casa', 'sin_balon', 'movilidad', 'visualizacion'], eqOk: [], blocks: [{ p: 'rec', any: ['movilidad', 'suave'], share: 0.35 }, M(['respiracion'], { any: ['respiracion'], share: 0.25 }), M(['visual', 'confianza'], { share: 0.4 })] });

// ========== ESPACIO PEQUEÑO TECHADO ==========
S('techado', 'Espacio pequeño: toques y control', 'Garaje, pasillo o sala: toques cortos con balón, sin desplazarte.', { mins: [10, 20, 30], levels: TECH_LV, tags: ['techado', 'espacio_pequeno', 'control', 'balon'], eqOk: ['balon'], sp: 'small', blocks: [WU_S, T({ sp: 'small', any: ['control', 'primer_toque', 'coordinacion', 'conduccion'], share: 0.7 }), CD_S] });
S('techado', 'Espacio pequeño: pared y precisión', 'Con una pared cercana: pases cortos, rebotes y precisión.', { mins: [10, 20], levels: TECH_LV, tags: ['techado', 'espacio_pequeno', 'pared', 'pase'], eqOk: ['balon', 'pared'], sp: 'small', blocks: [WU_S, T({ sp: 'small', needEq: 'pared', any: ['pase', 'primer_toque', 'precision', 'control'], share: 0.7 }), CD_S] });
S('techado', 'Espacio pequeño: sin balón', 'Techado y sin balón: equilibrio, core, fuerza suave y respiración.', { mins: [15, 30], levels: ['principiante', 'medio'], tags: ['techado', 'espacio_pequeno', 'sin_balon'], eqOk: [], sp: 'small', blocks: [WU_S, F({ sp: 'small', sub: ['core', 'fuerza', 'prevencion'], any: ['core', 'fuerza', 'equilibrio', 'estabilidad'], impact: 0, share: 0.5 }), M(['respiracion', 'visual'], { sp: 'small', share: 0.2 }), CD_S] });
S('techado', 'Espacio pequeño: pliometría de bajo impacto', 'Pocos saltos controlados en poco espacio (sin escaleras ni salidas largas).', { mins: [15], levels: ['principiante', 'medio'], tags: ['techado', 'espacio_pequeno', 'pliometria'], eqOk: [], sp: 'small', blocks: [WU_S, F({ sp: 'small', sub: ['pliometria', 'prevencion'], any: ['pliometria', 'aterrizaje', 'tobillo'], noEq: true, rpe: 5, share: 0.5 }), CD_S] });

S('techado', 'Espacio pequeño: lazo y pies rápidos', 'Con el lazo en un rincón techado: ritmo, tobillos y coordinación con pocos saltos y buena técnica.', { mins: [15, 20], levels: ['principiante', 'medio', 'avanzado'], tags: ['techado', 'espacio_pequeno', 'lazo', 'coordinacion', 'pliometria'], eqOk: ['lazo'], sp: 'small', blocks: [WU_S, F({ needEq: 'lazo', sp: 'small', sub: ['pliometria'], any: ['coordinacion', 'pliometria', 'ritmo'], rpe: 6, share: 0.6 }), CD_S] });
S('fisico', 'Lazo: coordinación y resistencia suave', 'Saltos de lazo en bloques cortos, con descansos largos; pensado para sumar coordinación sin cargar las articulaciones.', { mins: [15, 20], levels: ['principiante', 'medio', 'avanzado'], tags: ['lazo', 'coordinacion', 'seguro'], eqOk: ['lazo'], sp: 'small', blocks: [WU_N, F({ needEq: 'lazo', sp: 'small', sub: ['pliometria'], any: ['coordinacion', 'pliometria'], rpe: 6, share: 0.45 }), F({ sub: ['core', 'prevencion'], any: ['core', 'estabilidad', 'equilibrio'], noEq: true, impact: 0, rpe: 5, share: 0.25 }), CD] });

// ========== PASTO 30x15 ==========
S('pasto', 'Pasto 30x15: balón y decisiones', 'Mini campo de 30x15 con balón: conducción, pase y lectura.', { mins: [20, 30, 45], levels: TECH_LV, tags: ['pasto', 'campo_30x15', 'balon', 'decision'], eqOk: ['balon', 'pared', 'arco'], sp: 'medium', blocks: [WU_B, T({ sp: 'medium', spMin: 'medium', any: ['conduccion', 'regate', 'pase', 'control'], share: 0.3 }), TC({ sp: 'medium', any: ['decision', 'lectura', 'escaneo', 'posicion'], share: 0.3 }), T({ sp: 'medium', any: ['remate', 'precision', 'giro', 'primer_toque'], share: 0.15 }), CD] });
S('pasto', 'Pasto 30x15: velocidad con balón', 'Salidas, cambios de ritmo y regates en tramos de hasta 20 metros.', { mins: [20, 30], levels: TECH_LV, tags: ['pasto', 'campo_30x15', 'velocidad', 'regate'], eqOk: ['balon'], sp: 'medium', blocks: [WU_B, T({ sp: 'medium', any: ['conduccion', 'cambio_ritmo', '1v1', 'regate'], share: 0.4 }), F({ sp: 'medium', sub: ['velocidad', 'agilidad', 'speed', 'agility'], any: ['velocidad', 'aceleracion', 'agilidad'], share: 0.3 }), CD] });
S('pasto', 'Pasto 30x15: sin balón', 'Carrera, agilidad y movilidad en un campo pequeño, sin balón.', { mins: [15, 30], levels: TECH_LV, tags: ['pasto', 'campo_30x15', 'sin_balon', 'agilidad'], eqOk: [], sp: 'medium', blocks: [WU_N, F({ sp: 'medium', sub: ['velocidad', 'agilidad', 'speed', 'agility', 'pliometria'], any: ['agilidad', 'velocidad', 'cambio_direccion', 'aceleracion'], share: 0.6 }), CD] });

// ========== PRE-PARTIDO ==========
S('prepartido', 'Pre-partido: activación y mente', 'La víspera o el mismo día: activación corta, calma y foco. Sin cansarte.', { mins: [10, 15, 20, 30], levels: ['principiante', 'medio'], tags: ['pre_partido', 'activacion', 'calma'], eqOk: ['balon'], blocks: [{ p: 'prep', any: ['prepartido', 'calentamiento'], pref: ['prepartido', 'rapido'], share: 0.45 }, M(['respiracion', 'enfoque'], { any: ['pre_partido', 'rutina', 'respiracion', 'calma'], share: 0.3 }), M(['visual', 'confianza'], { any: ['visualizacion', 'palabra_clave', 'autoconversacion'], share: 0.25, opt: true, optMin: 15 })] });
S('prepartido', 'Pre-partido: toque y confianza', 'Toques suaves con balón y visualización para llegar con confianza.', { mins: [10, 20], levels: ['medio', 'avanzado'], tags: ['pre_partido', 'balon', 'confianza'], eqOk: ['balon'], blocks: [{ p: 'prep', any: ['calentamiento'], needEq: 'balon', share: 0.4 }, T({ any: ['control', 'primer_toque'], rpe: 5, share: 0.3 }), M(['visual', 'confianza', 'enfoque'], { share: 0.3 })] });

// ========== POST-PARTIDO ==========
S('postpartido', 'Post-partido: soltar el cuerpo', 'Camina, estira y respira justo después del partido.', { mins: [10, 20], levels: ['todos'], tags: ['post_partido', 'recuperacion', 'estiramiento'], eqOk: [], blocks: [{ p: 'rec', any: ['caminata', 'activa', 'movilidad'], share: 0.35 }, { p: 'rec', any: ['estiramiento', 'flexibilidad'], share: 0.45 }, { p: 'rec', any: ['respiracion', 'calma'], share: 0.2, opt: true, optMin: 10 }] });
S('postpartido', 'Post-partido: cerrar el partido (mente)', 'Revisa lo que salió bien, aprende de los errores y suelta el resultado.', { mins: [10, 15], levels: ['todos'], tags: ['post_partido', 'reencuadre', 'aprendizaje'], eqOk: [], blocks: [M(['reset'], { any: ['postpartido', 'reencuadre', 'aprendizaje', 'errores'], share: 0.55 }), M(['respiracion', 'confianza'], { any: ['respiracion', 'calma', 'confianza', 'gratitud'], share: 0.45 })] });
S('postpartido', 'Post-partido: recuperación completa', 'Cuerpo y mente en una sola rutina: estiramiento, masaje con botella y cierre mental.', { mins: [20, 30], levels: ['todos'], tags: ['post_partido', 'recuperacion', 'mental'], eqOk: [], blocks: [{ p: 'rec', any: ['caminata', 'activa', 'movilidad'], share: 0.25 }, { p: 'rec', any: ['estiramiento', 'foam', 'masaje'], share: 0.4 }, M(['reset', 'respiracion'], { any: ['postpartido', 'reencuadre', 'respiracion', 'calma'], share: 0.35 })] });

// ========== DÍA MALO ==========
S('dia_malo', 'Día malo: solo cuerpo suave', 'Cansado o sin ganas: respiración, movilidad y algo pequeño con balón si quieres.', { mins: [5, 10, 15, 20], levels: ['todos'], tags: ['dia_malo', 'calma', 'suave'], eqOk: ['balon'], blocks: [M(['respiracion'], { any: ['respiracion', 'calma'], share: 0.4 }), { p: 'rec', any: ['movilidad', 'suave', 'estiramiento'], share: 0.35 }, T({ any: ['control', 'coordinacion'], rpe: 4, share: 0.25, opt: true, optMin: 15 })] });
S('dia_malo', 'Día malo: levantar el ánimo', 'Pequeñas victorias: gratitud, logros y autoconversación positiva.', { mins: [5, 10, 15], levels: ['todos'], tags: ['dia_malo', 'confianza', 'animo'], eqOk: [], blocks: [M(['confianza'], { any: ['gratitud', 'logros', 'autoconversacion', 'victorias', 'confianza'], share: 0.65 }), M(['respiracion', 'reset'], { any: ['respiracion', 'calma', 'reset'], share: 0.35 })] });
S('dia_malo', 'Día malo: tras un error o una derrota', 'Cuando algo salió mal: reencuadra, resetea y vuelve a empezar.', { mins: [10, 15, 20], levels: ['todos'], tags: ['dia_malo', 'errores', 'reset', 'reencuadre'], eqOk: [], blocks: [M(['reset'], { any: ['reset', 'errores', 'reencuadre'], share: 0.55 }), M(['visual', 'confianza'], { any: ['visualizacion', 'confianza', 'error'], share: 0.3 }), { p: 'rec', any: ['respiracion', 'calma'], share: 0.15, opt: true, optMin: 15 }] });

// ---------- Expansión de las especificaciones en rutinas ----------
function expand(spec) {
  const out = [];
  for (const minutes of spec.mins) for (const level of spec.levels) {
    const multiLevel = spec.levels.length > 1; const base = `${spec.name} · ${minutes} min`; const name = multiLevel ? `${base} · ${LEVEL_LABEL[level]}` : base;
    const id = `r_${spec.cat}_${slug(spec.name)}_${minutes}${multiLevel ? '_' + level.slice(0, 3) : ''}`;
    const items = compose(spec, minutes, level, id); if (!items.length) continue; for (const it of items) USAGE[it.id] = (USAGE[it.id] || 0) + 1;
    const es = items.map((i) => byId[i.id]); const eq = [...new Set(es.flatMap(needs))].sort(); const space = SPACE_OF[Math.max(...es.map((e) => SPACE_RANK[e.space]))];
    const pillars = [...new Set(es.map((e) => e.pillar))]; const tags = [...new Set([spec.cat, ...(spec.tags || []), level === 'todos' ? 'todos_los_niveles' : level, `${minutes}min`, ...(eq.length ? [] : ['sin_material'])])];
    const r = { id, name, cat: spec.cat, tags, minutes, level, eq, space, pillars, pos: spec.pos || [], desc: spec.desc, short: spec.desc.split(/(?<=\.)\s/)[0], items };
    r.realMin = +(buildTimeline(rawSession(r)).totalSeconds / 60).toFixed(1); out.push(r);
  }
  return out;
}
function rawSession(r) { return { title: r.name, minutes: r.minutes, items: r.items.map((i) => makeItem(byId[i.id], i.sets, i.min)) }; }

export const ROUTINES = Object.freeze(SPECS.flatMap(expand).map((r) => Object.freeze({ ...r, tags: Object.freeze(r.tags), eq: Object.freeze(r.eq), pillars: Object.freeze(r.pillars), pos: Object.freeze(r.pos), items: Object.freeze(r.items.map((i) => Object.freeze(i))) })));
const BY_ID = Object.freeze(Object.fromEntries(ROUTINES.map((r) => [r.id, r])));
export const routineById = (id) => BY_ID[id] || null;
export const ROUTINE_CATEGORIES = ROUTINE_CATS;

// ---------- Sesión lista para el reproductor ----------
// Misma forma que planner.mk()/extraSession: { type, title, items:[makeItem…], minutes, load, contacts, done, extra }.
// Con state: respeta equipo, lesiones/dolor/estirón, ansiedad y los límites de contactos del perfil (limits()).
// Sin state: usa el perfil más conservador sin banderas (nivel físico 1).
const REF_PROFILE = Object.freeze({ levels: { fisico: 1 }, flags: {}, age: 14, equipment: ['balon', 'pared', 'arco', 'lazo'], positions: [] });
export function routineSession(routine, state) {
  const r = typeof routine === 'string' ? routineById(routine) : routine; if (!r || !Array.isArray(r.items)) return null;
  const p = state?.profile || REF_PROFILE; const f = p.flags || {}; const lim = limits(p, 1); const dropped = []; const items = [];
  let contacts = 0;
  for (const raw of r.items) {
    const e = byId[raw.id]; if (!e) continue; const sets = Math.max(1, Math.min(8, Math.round(+raw.sets) || e.sets)); const min = Math.max(1, Math.round(+raw.min) || e.min);
    if (!needs(e).every((q) => (p.equipment || []).includes(q))) { dropped.push([e.id, 'equipo']); continue; }
    if ((f.kneeOrHeel && e.impact >= 2) || ((f.pain || f.growthSpurt) && e.impact >= 3) || (f.pain && (e.contacts || e.rpe > 7)) || (f.anxietyHigh && e.pressure >= 2)) { dropped.push([e.id, 'seguridad']); continue; }
    if (e.id === 'cabeceo' && p.age < 12) { dropped.push([e.id, 'edad']); continue; }
    let s = sets, it = makeItem(e, s, min);
    while (it.contacts && contacts + it.contacts > lim.sessionContacts && s > 1) it = makeItem(e, --s, min);
    if (it.contacts && contacts + it.contacts > lim.sessionContacts) { dropped.push([e.id, 'contactos']); continue; }
    contacts += it.contacts; items.push(it);
  }
  if (!items.length) items.push(makeItem(byId.men_respiracion || byId[r.items[0]?.id], 1, 5));
  const tl = buildTimeline({ title: r.name, minutes: r.minutes, items }); const minutes = Math.max(1, Math.round(tl.totalSeconds / 60));
  return { type: 'EXTRA', title: r.name, items, minutes, load: Math.round(items.reduce((a, i) => a + i.min * i.rpe, 0)), contacts, done: false, extra: 'RUTINA', routine: r.id, cat: r.cat, level: r.level, dropped };
}

// ---------- Búsqueda y afinidad ----------
const LV_NUM = { principiante: 1.3, medio: 2.5, avanzado: 3.8, todos: null };
function affinity(r, state) {
  if (!state?.profile) return 0; const p = state.profile; let s = 0;
  const posMatch = r.pos.length ? (p.positions || []).some((x) => r.pos.includes(x)) : null; s += posMatch === true ? 4 : posMatch === false ? -3 : 0.3;
  const lvl = LV_NUM[r.level]; if (lvl != null) { const main = r.pillars.filter((x) => p.levels?.[x] != null); if (main.length) s -= Math.abs(main.reduce((a, x) => a + p.levels[x], 0) / main.length - lvl) * 1.1; }
  for (const w of p.weakTags || []) if (r.tags.includes(w.tag) || r.items.some((i) => byId[i.id].tags.includes(w.tag))) s += 1.5 * w.w;
  for (const [tag, v] of Object.entries(state.model?.aff || {})) if (v > 0.1 && r.items.some((i) => byId[i.id].tags.includes(tag))) s += v;
  if (p.flags?.anxietyHigh && r.pillars.includes('mental')) s += 0.8;
  const sess = routineSession(r, state); if (sess) s -= 3 * (1 - sess.items.length / r.items.length);
  return s;
}
// minutes = tiempo disponible (máximo); level = principiante|medio|avanzado; eq = equipo disponible (por defecto el del perfil); query = texto libre.
export function routinesFor(state, { cat, minutes, level, eq, query, limit } = {}) {
  const have = eq || state?.profile?.equipment; const cats = cat ? [].concat(cat) : null; const toks = norm(query).split(/\s+/).filter(Boolean).slice(0, 6); const out = [];
  for (const r of ROUTINES) {
    if (cats && !cats.includes(r.cat)) continue; if (minutes && r.minutes > +minutes) continue; if (level && r.level !== level && r.level !== 'todos') continue;
    if (have && !r.eq.every((q) => have.includes(q))) continue;
    let q = 0; if (toks.length) { const text = norm(`${r.name} ${r.desc} ${r.tags.join(' ')} ${ROUTINE_CATS[r.cat]}`); if (!toks.every((t) => text.includes(t))) continue; q = toks.reduce((a, t) => a + (norm(r.name).includes(t) ? 2 : 0.5), 0); }
    out.push({ r, sc: affinity(r, state) + q + (minutes ? -Math.abs(r.minutes - minutes) / Math.max(10, minutes) : 0) });
  }
  const res = out.sort((a, b) => b.sc - a.sc || (a.r.id < b.r.id ? -1 : 1)).map((x) => x.r); return limit ? res.slice(0, limit) : res;
}
export function routineStats() {
  const by = (f) => ROUTINES.reduce((m, r) => { for (const k of [].concat(f(r))) m[k] = (m[k] || 0) + 1; return m; }, {});
  return { total: ROUTINES.length, byCat: by((r) => r.cat), byMinutes: by((r) => r.minutes), byLevel: by((r) => r.level), bySpace: by((r) => r.space), noMaterial: ROUTINES.filter((r) => !r.eq.length).length, maxContacts: Math.max(...ROUTINES.map((r) => routineSession(r).contacts)), exercisesUsed: new Set(ROUTINES.flatMap((r) => r.items.map((i) => i.id))).size };
}
