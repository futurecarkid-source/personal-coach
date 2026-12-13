// Calidad y seguridad del contenido (ejercicios + rutinas): coherencia de equipo, texto, progresiones y variedad.
import assert from 'node:assert/strict';
import { ALL, byId } from '../engine/library.js';
import { ROUTINES } from '../engine/routines.js';
import { validateLibrary } from '../engine/schema.js';
const t = (n, f) => { try { f(); console.log('✔', n); } catch (e) { console.log('✘', n, '\n  ', e.message); process.exitCode = 1; } };
const body = (e) => [e.name, ...e.steps].join(' ');
t('biblioteca: validateLibrary sin errores', () => assert.deepEqual(validateLibrary(ALL.filter((e) => e.work)), []));
t('seguridad: sin cargas externas, dietas ni extremos', () => {
  for (const e of ALL) { const b = body(e);
    assert.ok(!/mancuerna|kettlebell|barra con|lastre|dieta|ayuno|adelgaz|calor[ií]as|restricci[oó]n cal/i.test(b), e.id);
    assert.ok(!/hasta (que )?(duela|queme)|a tope|agotar/i.test(b), e.id + ' extremo');
    if (e.impact >= 2) { assert.ok(e.rest >= 40 || e.sets === 1, e.id + ' descanso pliometría'); assert.ok(e.rpe <= 8 && e.contacts <= 150, e.id); }
    if (e.rpe >= 7) assert.ok(e.rest >= 40 || e.sets === 1, e.id + ' descanso'); }
});
t('mental: lo que trabaja ansiedad lleva aviso de que no reemplaza a un profesional', () => {
  for (const e of ALL.filter((x) => x.pillar === 'mental' && (x.tags.includes('ansiedad') || ['men_respiracion', 'men_enfoque_54321', 'men_reset_error', 'men_valentia', 'men_exposicion', 'men_pre_partido', 'men_autoconversacion'].includes(x.id))))
    assert.ok(e.steps.some((s) => /no reemplaza a un psic/.test(s)), e.id);
  for (const e of ALL.filter((x) => x.pillar === 'mental')) assert.ok(!/exposici[oó]n gradual|terapia|diagn[oó]stic|trauma/i.test(e.name), e.id + ' tono clínico');
});
t('coherencia: equipo declarado vs lo que dicen los pasos', () => {
  for (const e of ALL) { const b = body(e);
    if (e.eq.includes('lazo')) assert.ok(/lazo|cuerda/i.test(b), e.id);
    if (/\blazo\b/i.test(e.name) && e.pillar !== 'mental') assert.ok(e.eq.includes('lazo'), e.id + ' menciona lazo');
    if (e.eq.includes('arco') && e.id.startsWith('t_')) assert.ok(/arco|porter|rincon|rincón/i.test(b), e.id); }
});
t('progresiones: regress/progress existen, son simétricas y suben (step, lvl, rpe no bajan)', () => {
  for (const e of ALL) { if (e.progress) { const p = byId[e.progress]; assert.ok(p, e.id); assert.equal(p.regress, e.id, e.id + ' simetría'); assert.ok(p.step > e.step && p.lvl >= e.lvl && p.rpe >= e.rpe, `${e.id}->${p.id}`); } if (e.regress) assert.ok(byId[e.regress], e.id); }
});
t('texto: sin decimales con punto, sin "con el pie" duplicado ni pasos vacíos', () => {
  for (const e of ALL) { for (const s of e.steps) { assert.ok(!/\d\.\d+ ?(m|metros)\b/.test(s), e.id + ' decimal: ' + s); assert.ok(!/con el pie (derecho|izquierdo) con el pie/.test(s) && !/con (la planta|el interior|el exterior) con el pie/.test(s), e.id + ' ' + s); assert.ok(s.trim().length >= 8, e.id); } }
  for (const e of ALL.filter((x) => /^(jg_cabeza|ae_)/.test(x.fam))) assert.ok(!/pie derecho|pie izquierdo|ambos pies/.test(body(e)), e.id + ' cabeceo con pies');
});
t('variedad de texto: ningún primer paso se repite más de 12 veces', () => {
  const m = {}; for (const e of ALL) m[e.steps[0]] = (m[e.steps[0]] || 0) + 1;
  for (const [k, v] of Object.entries(m)) assert.ok(v <= 12, v + 'x ' + k.slice(0, 60));
  assert.ok(Object.keys(m).length >= 380, 'pocos primeros pasos distintos: ' + Object.keys(m).length);
});
t('legacy: pasos propios (no los dos genéricos) y reps sin "N×M"', () => {
  for (const e of ALL.filter((x) => !x.work)) { assert.ok(!e.steps.includes('Respira y mantén buena postura.'), e.id); assert.ok(!/\d×\d/.test(e.reps || ''), e.id + ' reps ' + e.reps); }
});
t('rutinas: variedad (ningún ejercicio en más del 15 % salvo calentamientos), short y desc sin nivel duplicado', () => {
  const u = {}; for (const r of ROUTINES) for (const i of r.items) u[i.id] = (u[i.id] || 0) + 1;
  for (const [id, n] of Object.entries(u)) if (byId[id].pillar !== 'prep') assert.ok(n <= ROUTINES.length * 0.15, id + ' en ' + n + ' rutinas');
  for (const r of ROUTINES) { assert.ok(r.short && r.short.length > 8, r.id); assert.ok(!/ Nivel (principiante|medio|avanzado)\.$/.test(r.desc), r.id); }
});
t('rutinas: hay lazo, techado y todos los puestos', () => {
  assert.ok(ROUTINES.some((r) => r.tags.includes('lazo') && r.eq.includes('lazo')));
  assert.ok(ROUTINES.some((r) => r.cat === 'techado' && !r.eq.length));
  for (const p of ['MC', '10', 'DC', 'EX']) assert.ok(ROUTINES.some((r) => r.pos.includes(p)), p);
});
