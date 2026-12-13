// Esquema oficial de ejercicios v3 + validador. Cualquier librería generada debe pasar validateExercise().
import { MOTION_IDS } from '../art/motion_ids.js';
const PILLARS = ['prep', 'tecnico', 'tactico', 'fisico', 'mental', 'rec', 'test'], STAGES = ['aislado', 'presion', 'decision', 'juego'], EQ = ['ninguno', 'balon', 'pared', 'arco', 'lazo', 'escalon', 'conos', 'banda'], POS = ['MC', '10', 'DC', 'EX', 'DF', 'LAT'];
/* Forma:
 { id, fam, step(1..8), stage|null, name, pillar, sub, tags[], lvl(1..5), rpe(1..10), min, sets, work:{mode:'time',sec} | {mode:'reps',reps,perSide?:bool}, rest(sec),
   eq[], space:'small'|'medium'|'large', pos:'all'|[...], impact(0..3), contacts, hard, pressure(0..3),
   motion:<id de MOTION_IDS>, motionOpts:{side?:'R'|'L'|'both', speed?:0.5..2}, steps:[3..7 textos], cues:[2..3], mistakes:[1..3], regress:id|null, progress:id|null, q } */
export function validateExercise(e) {
  const err = []; const need = (c, m) => { if (!c) err.push(`${e?.id}: ${m}`); };
  need(e && typeof e.id === 'string' && /^[a-z0-9_]{3,60}$/.test(e.id), 'id inválido'); if (err.length) return err;
  need(typeof e.fam === 'string' && e.fam.length > 1, 'fam'); need(Number.isInteger(e.step) && e.step >= 1 && e.step <= 8, 'step');
  need(e.stage === null || STAGES.includes(e.stage), 'stage'); need(typeof e.name === 'string' && e.name.length >= 4 && e.name.length <= 90, 'name'); need(PILLARS.includes(e.pillar), 'pillar');
  need(typeof e.sub === 'string', 'sub'); need(Array.isArray(e.tags) && e.tags.length >= 1 && e.tags.every((t) => typeof t === 'string'), 'tags');
  need(Number.isInteger(e.lvl) && e.lvl >= 1 && e.lvl <= 5, 'lvl'); need(e.rpe >= 1 && e.rpe <= 10, 'rpe'); need(e.min >= 2 && e.min <= 30, 'min'); need(Number.isInteger(e.sets) && e.sets >= 1 && e.sets <= 8, 'sets');
  need(e.work && ((e.work.mode === 'time' && e.work.sec >= 5 && e.work.sec <= 900) || (e.work.mode === 'reps' && e.work.reps >= 1 && e.work.reps <= 100)), 'work'); need(e.rest >= 0 && e.rest <= 180, 'rest');
  need(Array.isArray(e.eq) && e.eq.every((q) => EQ.includes(q)), 'eq'); need(['small', 'medium', 'large'].includes(e.space), 'space');
  need(e.pos === 'all' || (Array.isArray(e.pos) && e.pos.every((p) => POS.includes(p))), 'pos'); need([0, 1, 2, 3].includes(e.impact), 'impact'); need(e.contacts >= 0 && e.contacts <= 400, 'contacts');
  need(e.impact === 0 ? e.contacts === 0 : e.contacts > 0, 'contacts coherente con impact'); need([0, 1, 2, 3].includes(e.pressure), 'pressure');
  need(Object.hasOwn(MOTION_IDS, e.motion), 'motion no existe: ' + e.motion); need(Array.isArray(e.steps) && e.steps.length >= 3 && e.steps.length <= 7 && e.steps.every((s) => typeof s === 'string' && s.length >= 8), 'steps');
  need(Array.isArray(e.cues) && e.cues.length >= 2, 'cues'); need(Array.isArray(e.mistakes) && e.mistakes.length >= 1, 'mistakes'); need(typeof e.q === 'string' && e.q.length > 5, 'q');
  if (['fisico'].includes(e.pillar) && e.impact >= 2) need(e.rpe <= 9 && e.contacts <= 150, 'pliometría excesiva para 14 años'); need(!/peso|mancuerna|barra|banda|kettlebell|pesa/i.test(e.name + e.steps.join(' ')) || /peso corporal|sin peso|pesas? no/i.test(e.steps.join(' ')), 'sin material de gimnasio');
  return err;
}
export function validateLibrary(list) { const errs = []; const ids = new Set(); for (const e of list) { if (ids.has(e.id)) errs.push('id repetido ' + e.id); ids.add(e.id); errs.push(...validateExercise(e)); }
  for (const e of list) { if (e.regress && !ids.has(e.regress)) errs.push(`${e.id}: regress inexistente`); if (e.progress && !ids.has(e.progress)) errs.push(`${e.id}: progress inexistente`); } return errs; }
