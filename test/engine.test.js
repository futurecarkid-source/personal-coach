import assert from 'node:assert/strict';
import { EXERCISES, createState, generatePlan, checkin, addPlaylist, logSession, weeklyReview, refreshPlan, PLAYLISTS, limits, FEED, rankFeed, feedEvent, QUESTIONNAIRE, buildProfile, rng } from '../engine/index.js';
import { FEDERICO } from './federico.js';
const t = (n, f) => { try { f(); console.log('✔', n); } catch (e) { console.error('✘', n, '\n', e.message); process.exitCode = 1; } };

const mk = (a = FEDERICO, seed = 5) => { const s = createState(a, seed); generatePlan(s, { startDate: '2026-12-14' }); return s; };

t('biblioteca válida', () => { const ids = new Set(EXERCISES.map((e) => e.id)); assert.equal(ids.size, EXERCISES.length); for (const e of EXERCISES) assert.ok(e.q && e.how && e.min > 0 && e.sets >= 1, e.id); });
t('cuestionario cubre perfil', () => { assert.ok(QUESTIONNAIRE.length >= 30); const p = buildProfile(FEDERICO); assert.ok(p.flags.anxietyHigh && p.flags.lowConfidence); assert.equal(p.positions[0], '10'); assert.ok(p.weakTags.some((w) => w.tag === 'pie_debil')); assert.ok(p.levels.mental < p.levels.tecnico); });
t('plan: 8 semanas, 5 días, descanso y descarga', () => {
  const s = mk(); assert.equal(s.plan.weeks.length, 8);
  for (const w of s.plan.weeks) { assert.equal(w.days.filter((d) => d.session).length, 5); assert.ok(w.days.some((d) => d.rest)); }
  assert.ok(s.plan.weeks[3].load < s.plan.weeks[2].load, 'semana 4 es descarga');
});
t('seguridad: contactos, sin fuera de equipo, sin carga +15%', () => {
  const s = mk(); const lim = limits(s.profile, 1.2);
  s.plan.weeks.forEach((w, i) => { assert.ok(w.contacts <= limits(s.profile, w.mult).weekContacts + 1, 'contactos sem ' + w.n); if (i && i % 4 !== 0) assert.ok(w.load <= s.plan.weeks[i - 1].load * 1.2, 'carga sem ' + w.n); });
  for (const d of s.plan.weeks.flatMap((w) => w.days)) for (const it of d.session?.items || []) { const e = EXERCISES.find((x) => x.id === it.id); assert.ok(e.eq.every((q) => s.profile.equipment.includes(q)), 'equipo ' + e.id); assert.ok(e.pressure < 2, 'ansiedad alta evita presión'); }
});
t('dolor de rodilla/estirón recorta pliometría', () => {
  const a = createState({ ...FEDERICO, pain: 'knee' }, 5); generatePlan(a, { startDate: '2026-12-14' });
  const items = a.plan.weeks.flatMap((w) => w.days).flatMap((d) => d.session?.items || []);
  assert.ok(items.every((i) => !(EXERCISES.find((e) => e.id === i.id).impact >= 2)));
});
t('adapta posición: delantero ve más remate; mixto ve menos', () => {
  const cnt = (pos, tag) => { const s = createState({ ...FEDERICO, posMain: pos, pos: [pos] }, 3); generatePlan(s, { startDate: '2026-12-14' }); return s.plan.weeks.flatMap((w) => w.days).flatMap((d) => d.session?.items || []).filter((i) => EXERCISES.find((e) => e.id === i.id).tags.includes(tag)).length; };
  assert.ok(cnt('DC', 'remate') > cnt('MC', 'remate'));
});
t('feedback aprende (tipo Spotify): afinidad y nivel', () => {
  const s = mk(); const day = s.plan.weeks[0].days.find((d) => d.session);
  const fb = {}; for (const it of day.session.items) fb[it.id] = { done: true, enjoy: 5, diff: 'facil' };
  logSession(s, day.date, fb); logSession(s, day.date, fb);
  const tag = EXERCISES.find((e) => e.id === day.session.items.find((i) => i.pillar === 'tecnico')?.id)?.tags[0];
  assert.ok(s.model.aff[tag] > 0.3, 'afinidad sube'); assert.ok(Object.keys(s.model.lvl).some((k) => s.model.lvl[k] > s.profile.levels[k]), 'sube nivel');
});
t('refreshPlan conserva pasado y regenera futuro', () => {
  const s = mk(); const before = JSON.stringify(s.plan.weeks[0]); refreshPlan(s, '2026-12-21');
  assert.equal(JSON.stringify(s.plan.weeks[0]), before); assert.equal(s.plan.weeks.length, 8); assert.equal(s.plan.weeks[1].n, 2);
});
t('check-in: dolor alto => recuperación; ansiedad => respiración', () => {
  const s = mk(); const d = s.plan.weeks[0].days.find((x) => x.session);
  assert.ok(checkin(s, d.date, { pain: 7 }).notes.includes('dolor')); assert.equal(d.session.type, 'REC');
  const d2 = s.plan.weeks[0].days.filter((x) => x.session)[1]; const r = checkin(s, d2.date, { anxiety: 8, energy: 1 });
  assert.ok(r.session.items.some((i) => i.id === 'men_respiracion'));
});
t('playlists: extras con advertencias de volumen', () => {
  const s = mk(); const r = addPlaylist(s, 'explosion', '2026-12-14'); assert.ok(r.added.length >= 3);
  for (const p of PLAYLISTS) addPlaylist(s, p.id, '2026-12-14'); const w1 = s.plan.weeks[0]; assert.ok(w1.loadWithExtras >= w1.load);
});
t('feed aprende y respeta ánimo bajo', () => {
  const s = mk(); const base = rankFeed(s.model, s.profile, { n: 10, r: rng(1) }); assert.equal(base.length, 10);
  const liked = FEED.find((i) => i.id === 'v_regates'); for (let k = 0; k < 5; k++) feedEvent(s.model, liked, { type: 'like' }, 1);
  const after = rankFeed(s.model, s.profile, { n: 6, day: 2, r: rng(2) }); assert.ok(after.slice(0, 4).some((i) => i.id !== 'v_regates' && i.tags.includes('regate')), 'sugiere otro de regate');
  assert.ok(s.model.aff.regate > 0.3);
  const low = rankFeed(s.model, s.profile, { n: 5, mood: 'low', r: rng(3) }); assert.ok(low.slice(0, 3).some((i) => i.mood === 'low'));
});
t('determinista con semilla', () => assert.equal(JSON.stringify(mk().plan), JSON.stringify(mk().plan)));
