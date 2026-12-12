import { createState, generatePlan, FEED, rankFeed } from '../engine/index.js';
import { FEDERICO } from './federico.js';
const s = createState(FEDERICO, 5); generatePlan(s, { startDate: '2026-12-14' });
console.log('Niveles:', s.profile.levels, '\nDébiles:', s.profile.weakTags.map((w) => w.tag).join(', '));
for (const w of s.plan.weeks.slice(0, 2)) { console.log(`\n== Semana ${w.n} ${w.phase} x${w.mult} carga ${w.load} contactos ${w.contacts}`);
  for (const d of w.days) console.log(d.date, d.session ? `${d.session.title} (${d.session.minutes} min): ${d.session.items.map((i) => i.name.split(' ').slice(0, 3).join(' ')).join(' | ')}` : 'descanso'); }
console.log('\nFeed:', rankFeed(s.model, s.profile, { n: 6, mood: 'low' }).map((i) => i.title).join('\n  '));
