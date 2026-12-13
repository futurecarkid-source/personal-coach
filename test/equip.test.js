// Posiciones nuevas (DF, LAT) y equipo nuevo (escalón, conos, banda): los planes respetan lo que la persona tiene.
import * as E from '../engine/index.js';
import { ALL } from '../engine/library.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('✘', m); } else console.log('✔', m); };
const base = { age: 15, days: 4, minutes: 60, years: 4, foot: 'R', weeks: 8 };
for (const [name, a] of [['defensa central sin equipo', { ...base, pos: ['DF'], posMain: 'DF', eq: [] }], ['lateral con todo', { ...base, pos: ['LAT'], posMain: 'LAT', eq: ['balon', 'pared', 'arco', 'lazo', 'escalon', 'conos', 'banda'] }], ['central + escalón', { ...base, pos: ['DF', 'MC'], posMain: 'DF', eq: ['balon', 'escalon'] }]]) {
  const s = E.createState(a, 7); E.generatePlan(s, { startDate: '2026-12-14', weeks: 6 });
  const have = s.profile.equipment; const items = []; for (const d of s.plan.weeks.flatMap((w) => w.days)) for (const it of d.session?.items || []) items.push(it.id);
  const wrong = items.filter((id) => ALL.find((e) => e.id === id)?.eq.some((q) => !have.includes(q)));
  ok(items.length > 20 && wrong.length === 0, `${name}: ${items.length} ejercicios, ${wrong.length} piden equipo que no hay`);
}
ok(ALL.some((e) => e.eq.includes('banda')) && ALL.some((e) => e.eq.includes('conos')) && ALL.some((e) => e.eq.includes('escalon')), 'hay ejercicios de escalón, conos y banda');
ok(!ALL.find((e) => e.id === 'fifa_banco_f_1').eq.includes('escalon'), 'plancha FIFA no exige escalón');
if (bad) process.exit(1); console.log('\nTodas las pruebas de equipo pasan');
