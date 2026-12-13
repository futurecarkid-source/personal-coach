// Simulación larga: 60 personas distintas entrenan 6 semanas con respuestas aleatorias. Revisa seguridad y valores sanos.
import assert from 'node:assert/strict';
import * as E from '../engine/index.js';
const r = E.rng(Number(process.env.SEED) || 77); const pick = (a) => a[Math.floor(r() * a.length)]; let fails = 0, sessionsDone = 0;
const finite = (o, path, bad) => { if (typeof o === 'number') { if (!Number.isFinite(o)) bad.push(path); } else if (o && typeof o === 'object') for (const k of Object.keys(o)) finite(o[k], path + '.' + k, bad); };
for (let i = 0; i < 60; i++) {
  const a = { age: 11 + Math.floor(r() * 7), pos: ['MC', '10', 'DC', 'EX'].filter(() => r() > 0.4), posMain: pick(['MC', '10', 'DC', 'EX']), weeks: 4 + Math.floor(r() * 8), days: pick([3, 4, 5, 6]), minutes: pick([30, 45, 60, 75]), eq: ['balon', 'pared', 'arco', 'lazo'].filter(() => r() > 0.4), pain: pick(['none', 'none', 'knee', 'heel']), grow: pick(['yes', 'no', 'idk']), inj: pick(['yes', 'no']), sleep: 5 + r() * 6, m_anx: 1 + Math.floor(r() * 5), m_conf: 1 + Math.floor(r() * 5), goal: pick(['titular', 'fichaje', 'confianza', 'fisico']) };
  try {
    const s = E.createState(a, i + 1); E.generatePlan(s, { startDate: '2026-12-14' }); const days = s.plan.weeks.flatMap((w) => w.days).slice(0, 42); const lim0 = E.limits(s.profile, 1);
    for (const [k, d] of days.entries()) {
      if (r() < 0.12) continue; // días que no entrena
      if (r() < 0.6) E.checkin(s, d.date, { energy: 1 + Math.floor(r() * 5), sleep: 4 + r() * 7, mood: 1 + Math.floor(r() * 5), anxiety: Math.floor(r() * 11), pain: r() < 0.9 ? 0 : Math.floor(r() * 9) });
      if (r() < 0.04) E.addMatch(s, d.date, pick(['partido', 'prueba']));
      const T = E.todaysSession(s, d.date); if (!T.session || T.session.done) continue;
      const items = T.session.items; assert.ok(items.length >= 1, 'sesión vacía');
      const contacts = items.reduce((x, it) => x + (it.contacts || 0), 0); assert.ok(contacts <= Math.max(lim0.session ?? 1e9, 400), 'contactos ' + contacts);
      if ((T.readiness ?? 100) < 40 || T.session.type === 'REC') assert.ok(items.every((it) => (it.rpe || 0) <= 7), 'recuperación con esfuerzo alto');
      const fb = {}; for (const it of items) fb[it.id] = { enjoy: 1 + Math.floor(r() * 5), diff: pick(['facil', 'ok', 'ok', 'dificil']), skipped: r() < 0.05, made: Math.floor(r() * 11), total: 10, value: r() < 0.1 ? Math.floor(r() * 50) : undefined };
      if (E.logSession(s, d.date, fb, { sessionRpe: 1 + Math.floor(r() * 10) })) sessionsDone++;
      if (k % 7 === 6) { E.weeklyReview(s, 1 + Math.floor(k / 7)); }
    }
    const bad = []; finite(s.model, 'model', bad); finite(s.progress, 'progress', bad); assert.deepEqual(bad, [], 'NaN/Infinity ' + bad.slice(0, 3));
    for (const p of ['tecnico', 'tactico', 'fisico', 'mental']) assert.ok(s.model.lvl[p] >= 1 && s.model.lvl[p] <= 5);
    assert.ok(Math.abs(s.model.rpeBias) <= 4); assert.ok(({}).a === undefined && ({}).S === undefined);
    const ff = E.fitnessFatigue(s, days.at(-1).date); if (ff) assert.ok(ff.freshness >= 0 && ff.freshness <= 100);
    const back = E.loadState(E.saveState(s)); assert.ok(back.ok && back.intact, 'ida y vuelta'); assert.ok(E.rankFeed(back.state.model, back.state.profile, { n: 10, day: 30, boost: E.feedContext(back.state, days.at(-1).date) }).length === 10);
    E.refreshPlan(s, days.at(-1).date); assert.ok(s.verify.ok, 'plan tras refresh: ' + JSON.stringify(s.verify.errors?.slice(0, 2)));
  } catch (e) { fails++; if (fails < 5) console.error('✘ perfil', i, JSON.stringify(a), '\n  ', e.message); }
}
console.log(fails ? `✘ sim: ${fails} fallos` : `✔ sim: 60 personas × 6 semanas (${sessionsDone} sesiones) sin fallos`); if (fails) process.exitCode = 1;
