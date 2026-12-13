// Reglas puras compartidas (planificador, verificador y seguridad). Sin efectos secundarios.
import { clamp } from './recommender.js';
const Bk = (pillar, subs, share) => ({ pillar, subs, share });
export const DAY_TYPES = Object.freeze({
  TEC: { name: 'Técnica con balón', rpeCap: 8, blocks: [Bk('prep', ['calent'], .12), Bk('tecnico', ['dominio', 'regate', 'pase'], .4), Bk('tecnico', ['remate', 'giro'], .28), Bk('mental', ['confianza', 'reset', 'visual'], .08), Bk('rec', ['rec'], .12)] },
  FIS: { name: 'Explosividad y velocidad', rpeCap: 9, hard: true, blocks: [Bk('prep', ['calent'], .14), Bk('fisico', ['plyo', 'speed'], .3), Bk('fisico', ['agility'], .14), Bk('fisico', ['strength'], .2), Bk('fisico', ['core'], .08), Bk('rec', ['rec'], .14)] },
  FIS_S: { name: 'Fuerza, core y prevención', rpeCap: 7, blocks: [Bk('prep', ['calent'], .15), Bk('fisico', ['strength'], .35), Bk('fisico', ['core'], .2), Bk('fisico', ['plyo'], .1), Bk('rec', ['rec'], .2)] },
  TAC: { name: 'Táctica y mente', rpeCap: 7, blocks: [Bk('prep', ['calent'], .12), Bk('tactico', ['lectura', 'posicion', 'decision'], .3), Bk('tecnico', ['pase', 'dominio'], .28), Bk('mental', ['respiracion', 'visual', 'confianza', 'enfoque'], .18), Bk('rec', ['rec'], .12)] },
  INTEG: { name: 'Integrado tipo partido', rpeCap: 8, blocks: [Bk('prep', ['calent'], .12), Bk('tecnico', ['regate', 'remate', 'giro'], .25), Bk('tactico', ['decision', 'posicion'], .15), Bk('fisico', ['agility', 'speed'], .2), Bk('mental', ['reset', 'enfoque'], .1), Bk('rec', ['rec'], .18)] },
  TEC_L: { name: 'Técnica suave', rpeCap: 6, blocks: [Bk('prep', ['calent'], .15), Bk('tecnico', ['dominio', 'pase'], .5), Bk('mental', ['confianza', 'visual'], .15), Bk('rec', ['rec'], .2)] },
  REC: { name: 'Recuperación activa', rpeCap: 3, rest: true, blocks: [Bk('rec', ['rec'], .6), Bk('mental', ['respiracion', 'confianza', 'visual'], .3), Bk('prep', ['calent'], .1)] },
  MATCH: { name: 'Día de partido', rpeCap: 5, blocks: [Bk('prep', ['calent'], .5), Bk('mental', ['enfoque', 'visual', 'respiracion', 'confianza'], .5)] },
  TEST: { name: 'Día de pruebas', rpeCap: 9, blocks: [Bk('prep', ['calent'], .3), Bk('test', ['test'], .7)] },
});
export const WEEK = Object.freeze({
  3: ['TEC', null, 'FIS', null, 'TAC', null, null],
  4: ['TEC', null, 'FIS', 'TAC', null, 'INTEG', null],
  5: ['TEC', 'FIS', null, 'TAC', 'INTEG', 'TEC_L', null],
  6: ['TEC', 'FIS', 'TAC', null, 'INTEG', 'FIS_S', 'REC'],
});
export const HARD_TYPES = new Set(['FIS', 'TEST']);
// Contactos pliométricos y minutos máximos según perfil (más estrictos con estirón, dolor o lesiones).
export function limits(profile, loadMult = 1) {
  let c = 220 + 80 * (profile.levels.fisico - 1);
  if (profile.flags.growthSpurt) c *= 0.6;
  if (profile.flags.kneeOrHeel) c *= 0.4;
  if (profile.flags.injuryHistory) c *= 0.8;
  if (profile.flags.pain) c *= 0.7;
  c *= Math.min(1, 0.7 + 0.3 * loadMult);
  return { weekContacts: Math.round(c), sessionContacts: Math.round(Math.min(c * 0.5, 140)), maxMinutes: profile.age <= 14 ? 90 : 105 };
}
export const typeOf = (key) => DAY_TYPES[key];
export function eligible(e, profile, block, dt, { model, day = 0 } = {}) {
  if (e.pillar !== block.pillar) return false;
  if (block.subs && !block.subs.includes(e.sub)) return false;
  if (e.id === 'wu_balon' && dt.hard) return false;
  if (!e.eq.every((q) => profile.equipment.includes(q))) return false;
  if (e.rpe > dt.rpeCap) return false;
  if (profile.flags.kneeOrHeel && e.impact >= 2) return false;
  if (profile.flags.pain && e.impact >= 3) return false;
  if (profile.flags.growthSpurt && e.impact >= 3) return false;
  if (profile.flags.anxietyHigh && e.pressure >= 2) return false;
  if (e.id === 'cabeceo' && profile.age < 12) return false;
  if (e.pos !== 'all' && !(profile.posAll || profile.positions).some((p) => e.pos.includes(p))) return false;
  if (!['prep', 'rec', 'test'].includes(e.pillar)) {
    const lv = profile.levels[e.pillar] ?? 2;
    if (e.lvl > Math.ceil(lv + 1.2)) return false;
    if (e.req && model && (model.seen[e.req] || 0) < 2 && lv < e.lvl - 0.5) return false; // desbloqueo por progresión
  }
  if (model?.block?.[e.id] > day) return false; // no te gustó 3 veces: descansa 4 semanas
  return true;
}
export { clamp };
