import { createState, generatePlan, todaysSession, explain, addMatch, rankFeed, explainFeed } from '../engine/index.js';
import { FEDERICO } from './federico.js';
const s = createState(FEDERICO, 5); generatePlan(s, { startDate: '2026-12-14' }); addMatch(s, '2026-12-19');
console.log('Niveles:', s.profile.levels, '| verificación:', s.verify.ok ? 'OK' : s.verify.errors);
const w = s.plan.weeks[0];
for (const d of w.days) console.log(d.date, d.session ? `${d.session.title} (${d.session.minutes} min)` : 'descanso');
const t = todaysSession(s, '2026-12-15'); console.log('\nMartes:', t.session.items.map((i) => `${i.name} [${i.sets}×${i.reps}]`).join('\n  '));
console.log('\n¿Por qué', t.session.items[1].name, '?', explain(s, t.session.items[1].id));
console.log('\nFeed:'); for (const i of rankFeed(s.model, s.profile, { n: 4 })) console.log(' -', i.title, '·', explainFeed(s.model, s.profile, i)[0]);
