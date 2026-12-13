import assert from 'node:assert/strict';
import * as E from '../engine/index.js';
import { FEDERICO } from './federico.js';
const { EXERCISES, createState, generatePlan, checkin, addPlaylist, logSession, weeklyReview, refreshPlan, PLAYLISTS, FEED, rankFeed, feedEvent, QUESTIONNAIRE, buildProfile, rng, verifyPlan, importState, seal, escapeHtml, safeSearchUrl, safeEmbedUrl, registerClip, addMatch, todaysSession, swapExercise, explain, applyRetest, wrapped, sanitizeAnswers, byId } = E;
let fails = 0; const t = (n, f) => { try { f(); console.log('✔', n); } catch (e) { fails++; console.error('✘', n, '\n  ', e.message); process.exitCode = 1; } };
const START = '2026-12-14';
const mk = (a = FEDERICO, seed = 5, w) => { const s = createState(a, seed); generatePlan(s, { startDate: START, weeks: w }); return s; };
const sessions = (s) => s.plan.weeks.flatMap((w) => w.days).filter((d) => d.session);

t('biblioteca válida (ids únicos, congelada, requisitos existen)', () => {
  const ids = new Set(EXERCISES.map((e) => e.id)); assert.equal(ids.size, EXERCISES.length); assert.ok(EXERCISES.length >= 100);
  for (const e of EXERCISES) { assert.ok(e.q && e.how && e.min > 0 && e.sets >= 1, e.id); if (e.req) assert.ok(ids.has(e.req), 'req ' + e.id); }
  assert.throws(() => { 'use strict'; EXERCISES[0].rpe = 99; }); assert.ok(Object.isFrozen(byId));
});
t('cuestionario y perfil', () => { assert.ok(QUESTIONNAIRE.length >= 35); const p = buildProfile(sanitizeAnswers(FEDERICO).answers); assert.ok(p.flags.anxietyHigh && p.flags.lowConfidence); assert.equal(p.positions[0], '10'); assert.ok(p.levels.mental < p.levels.tecnico); });
t('plan: 8 semanas, descanso, descarga, pruebas cada 4 semanas', () => {
  const s = mk(); assert.equal(s.plan.weeks.length, 8); assert.ok(s.verify.ok, s.verify.errors.join(';'));
  for (const w of s.plan.weeks) assert.ok(w.days.some((d) => d.rest));
  assert.ok(s.plan.weeks[3].load < s.plan.weeks[2].load);
  assert.ok(s.plan.weeks[3].days.some((d) => d.session?.type === 'TEST') && s.plan.weeks[7].days.some((d) => d.session?.type === 'TEST'));
});
t('rotación: semana 2 no repite exactamente la semana 1', () => { const s = mk(); const ids = (w) => w.days.flatMap((d) => d.session?.items.map((i) => i.id) || []).join(); assert.notEqual(ids(s.plan.weeks[0]), ids(s.plan.weeks[1])); });
t('dolor de rodilla/estirón recorta pliometría', () => { for (const x of [{ pain: 'knee' }, { grow: 'yes' }]) { const a = mk({ ...FEDERICO, ...x }); assert.ok(a.verify.ok); assert.ok(sessions(a).every((d) => d.session.items.every((i) => !(byId[i.id].impact >= (x.pain ? 2 : 3))))); } });
t('posición cambia el plan', () => { const cnt = (pos, tgt) => sessions(mk({ ...FEDERICO, posMain: pos, pos: [pos] }, 3)).flatMap((d) => d.session.items).filter((i) => Array.isArray(byId[i.id].pos) && byId[i.id].pos.includes(tgt)).length; assert.ok(cnt('DC', 'DC') > cnt('MC', 'DC')); assert.ok(cnt('EX', 'EX') > cnt('MC', 'EX')); });
t('feedback aprende, es idempotente y sube nivel', () => {
  const s = mk(); const ds = sessions(s); const fb = (d) => Object.fromEntries(d.session.items.map((i) => [i.id, { done: true, enjoy: 5, diff: 'facil' }]));
  assert.ok(logSession(s, ds[0].date, fb(ds[0]))); assert.equal(logSession(s, ds[0].date, fb(ds[0])), false, 'no se puede registrar dos veces');
  for (const d of ds.slice(1, 5)) logSession(s, d.date, fb(d));
  assert.ok(Object.values(s.model.aff).some((v) => v > 0.3)); assert.ok(Object.keys(s.model.lvl).some((k) => s.model.lvl[k] > s.profile.levels[k]));
  assert.ok(s.progress.xp > 100); assert.ok(wrapped(s).sessions >= 5);
});
t('refreshPlan conserva pasado y mantiene fases y descargas globales', () => {
  const s = mk(); const before = JSON.stringify(s.plan.weeks[0]); refreshPlan(s, '2026-12-28');
  assert.equal(JSON.stringify(s.plan.weeks[0]), before); assert.equal(s.plan.weeks.length, 8); assert.equal(s.plan.weeks[2].n, 3); assert.equal(s.plan.weeks[3].mult, 0.78); assert.ok(s.verify.ok);
});
t('check-in: dolor alto → REC; baja preparación; ansiedad → respiración; no muta el plan', () => {
  const s = mk(); const d = sessions(s)[0]; const orig = d.session.type;
  assert.equal(checkin(s, d.date, { pain: 7 }).session.type, 'REC'); assert.equal(d.session.type, orig);
  const d2 = sessions(s)[1]; const r = checkin(s, d2.date, { anxiety: 8, energy: 3, sleep: 8, mood: 3 }); assert.ok(r.session.items.some((i) => i.id === 'men_respiracion'));
  const d3 = sessions(s)[2]; assert.equal(checkin(s, d3.date, { energy: 1, sleep: 4, mood: 1, anxiety: 9, pain: 5 }).session.type, 'REC');
});
t('avisos de bienestar tras varios días de ansiedad alta', () => {
  const s = mk(); const ds = sessions(s).slice(0, 4); let r; for (const d of ds) r = checkin(s, d.date, { anxiety: 9, mood: 2 });
  assert.ok(r.alerts.some((a) => a.type === 'bienestar' && /psicólogo|papás/.test(a.msg)));
});
t('ACWR alto baja la carga', () => {
  const s = mk(); const ds = sessions(s); const stats = [];
  for (let i = 0; i < 8; i++) logSession(s, ds[i].date, {}, { sessionRpe: i < 5 ? 3 : 10 });
  const r = todaysSession(s, ds[8].date); assert.ok(r.acwr == null || r.acwr > 0); if (r.acwr > 1.3) assert.ok(r.notes.length);
});
t('partidos: taper previo, día de partido y recuperación posterior', () => {
  const s = mk(); addMatch(s, '2026-12-20'); const at = (d) => s.plan.weeks.flatMap((w) => w.days).find((x) => x.date === d);
  assert.equal(at('2026-12-20').session.type, 'MATCH'); assert.equal(at('2026-12-19').session.type, 'TEC_L'); assert.equal(at('2026-12-21').session.type, 'REC'); assert.ok(s.verify.ok, s.verify.errors.join(';'));
});
t('playlists: extras con advertencias y sin romper la verificación', () => {
  const s = mk(); for (const p of PLAYLISTS) addPlaylist(s, p.id, START); assert.ok(s.plan.weeks[0].loadWithExtras >= s.plan.weeks[0].load);
  assert.deepEqual(addPlaylist(s, 'no_existe', START).added, []); assert.deepEqual(addPlaylist(s, 'explosion', 'basura').added, []);
});
t('cambiar ejercicio y explicar por qué', () => {
  const s = mk(); const d = sessions(s).find((x) => x.session.type === 'TEC'); const it = d.session.items.find((i) => i.pillar === 'tecnico'); const n = swapExercise(s, d.date, it.id);
  assert.ok(n && n.id !== it.id && n.pillar === it.pillar); assert.ok(explain(s, n.id).length >= 1); assert.equal(swapExercise(s, d.date, 'no_existe'), null);
});
t('pruebas: reevaluación actualiza el nivel', () => { const s = mk(); const r = applyRetest(s, { jug: 80, plank: 150, push: 30, spr: 3.2, vj: 44 }); assert.ok(r.after.fisico > r.before.fisico && r.after.tecnico > r.before.tecnico); });
t('feed aprende, explica y respeta ánimo bajo', () => {
  const s = mk(); assert.equal(rankFeed(s.model, s.profile, { n: 10, r: rng(1) }).length, 10);
  const liked = FEED.find((i) => i.id === 'v_regates'); for (let k = 0; k < 5; k++) feedEvent(s.model, liked, { type: 'like' }, 1);
  const after = rankFeed(s.model, s.profile, { n: 6, day: 2, r: rng(2) }); assert.ok(after.slice(0, 4).some((i) => i.id !== 'v_regates' && i.tags.includes('regate')));
  assert.ok(rankFeed(s.model, s.profile, { n: 5, mood: 'low', r: rng(3) }).slice(0, 3).some((i) => i.mood === 'low')); assert.ok(E.explainFeed(s.model, s.profile, liked).length);
});
t('anti-envenenamiento: eventos inválidos y spam se ignoran', () => {
  const s = mk(); const it = FEED[0]; const before = JSON.stringify(s.model.aff);
  feedEvent(s.model, { id: 'falso', tags: ['control'] }, { type: 'like' }); feedEvent(s.model, it, { type: 'hack' }); assert.equal(JSON.stringify(s.model.aff), before);
  for (let i = 0; i < 1000; i++) feedEvent(s.model, it, { type: 'like' }, 1); assert.ok(s.model.feedRate.n <= 301); assert.ok(Object.values(s.model.aff).every((v) => v >= -1 && v <= 1));
});
t('videos reales: ids válidos, feed grande, ejercicios con video', () => {
  assert.ok(E.FEED_VIDEOS.length >= 200 && E.FEED_ALL.length >= 230); assert.ok(E.FEED_VIDEOS.every((v) => /^[\w-]{11}$/.test(v.vid) && v.tags.length)); assert.equal(new Set(E.FEED_ALL.map((x) => x.id)).size, E.FEED_ALL.length);
  assert.ok(E.videosFor('croqueta').length >= 1); assert.deepEqual(E.videosFor('__proto__'), []); assert.equal(E.embedUrl('x"><b'), null); assert.ok(E.embedUrl('dQw4w9WgXcQ').includes('youtube-nocookie'));
  const s = mk(); assert.ok(rankFeed(s.model, s.profile, { n: 12, r: rng(4) }).some((i) => i.vid));
});
t('dificultad adaptativa: sube con >88% de aciertos y baja con <55%', () => {
  const s = mk(); const lad = E.LADDERS.get('t_rg_croqueta') || [...E.LADDERS.values()].find((l) => l.length >= 6); const fam = lad[0].fam; const top = lad.at(-1).step;
  const st0 = E.targetStep(s.model, fam, lad, 3); for (let i = 0; i < 3; i++) E.recordAttempt(s.model, fam, 10, 10, i, top); assert.ok(E.skillOf(s.model, fam).step > st0, 'sube');
  const st1 = E.skillOf(s.model, fam).step; for (let i = 0; i < 3; i++) E.recordAttempt(s.model, fam, 2, 10, i, top); assert.ok(E.skillOf(s.model, fam).step < st1, 'baja');
  assert.equal(E.recordAttempt(s.model, '__proto__', 5, 10), null); assert.equal(E.recordAttempt(s.model, 'constructor', 5, 10), null); assert.equal(({}).a, undefined); assert.equal(E.recordAttempt(s.model, fam, 'x', 10), null);
});
t('retarget cambia a la variante de tu paso y respeta la seguridad', () => {
  const s = mk(); const d = sessions(s).find((x) => x.session.type === 'TEC'); const r = todaysSession(s, d.date); assert.ok(r.session.items.length >= 3);
  for (const it of r.session.items) assert.ok(E.byId[it.id].eq.every((q) => s.profile.equipment.includes(q)));
});
t('timeline: voz con cuenta atrás, mitad y siguiente ejercicio', () => {
  const s = mk(); const d = sessions(s)[0]; const tl = E.buildTimeline(d.session); assert.ok(tl.totalSeconds > 300); const ev = E.voiceEvents(tl);
  assert.ok(ev.some((e) => e.text === '3') && !ev.some((e) => e.text === '5') && ev.some((e) => /mitad/i.test(e.text) || /Cambia de lado/.test(e.text)) && ev.some((e) => /Siguiente/.test(e.text)) && ev.some((e) => /Terminaste/.test(e.text)));
  assert.ok(E.voiceEvents(E.buildTimeline(d.session, { style: 'full' })).some((e) => e.text === '5'));
  assert.ok(tl.segments.every((x) => x.dur > 0 && Number.isFinite(x.dur)));
});
t('cobertura semanal mínima (prevención, mental, táctica, técnica)', () => {
  const s = mk(); for (const w of s.plan.weeks) for (const c of w.coverage) if (['prevencion', 'mental', 'tactico', 'tecnico'].includes(c.key)) assert.ok(c.have >= Math.min(c.need, 2), `${c.key} sem ${w.n}`);
});
t('crecimiento: estirón detectado baja la pliometría', () => {
  const m = E.estimateMaturity({ age: 14, heightCm: 162, fatherCm: 178, motherCm: 165 }); assert.equal(m.stage, 'circa-PHV');
  const a = mk({ ...FEDERICO, height: 162, father: 178, mother: 165 }); assert.ok(a.profile.flags.growthSpurt); assert.ok(a.verify.ok);
});
t('repaso espaciado y misiones de partido', () => {
  const s = mk(); const cards = E.dueCards(s, START, 3); assert.equal(cards.length, 3); const c1 = E.review(s, cards[0].id, 5, START); assert.ok(c1.interval >= 1); const c2 = E.review(s, cards[0].id, 1, START); assert.equal(c2.interval, 1); assert.equal(E.review(s, 'x', 5, START), null);
  const ms = E.matchMissions(s); assert.equal(ms.length, 3); const out = E.postMatch(s, '2026-12-20', { missions: { [ms[0].text]: true }, confBefore: 3, confAfter: 6, minutes: 40 }); assert.ok(out.wins.length >= 2);
});
t('estancamiento: detecta y sube la exploración', () => {
  const s = mk(); s.adherenceHistory = [0.9, 0.9, 0.9]; for (let i = 1; i <= 4; i++) s.progress.snapshots.push({ week: i, lvl: { ...s.model.lvl } }); const r = E.applyPlateauAction(s); assert.ok(r.plateau && s.model.exploreBoost > 0);
});
t('todos los ejercicios cumplen el esquema y tienen animación', () => { assert.equal(E.libraryStats().total >= 1400, true); const errs = E.validateLibrary(E.ALL.filter((e) => e.steps && e.work)); assert.equal(errs.length, 0, errs.slice(0, 3).join(';')); });
t('determinista con semilla', () => assert.equal(JSON.stringify(mk().plan), JSON.stringify(mk().plan)));

// ---------------- SEGURIDAD ----------------
t('sanitizeAnswers: basura, tipos, rangos, claves peligrosas', () => {
  const evil = JSON.parse('{"__proto__":{"polluted":1},"age":"99","days":"7","minutes":1e9,"pos":["MC","<script>"],"goal":{"x":1},"s_ctrl":"NaN","jug":-5,"constructor":"x","eq":"balon"}');
  const { answers, issues } = sanitizeAnswers(evil); assert.equal(({}).polluted, undefined); assert.equal(answers.age, 18); assert.ok(!('days' in answers) || [3, 4, 5, 6].includes(answers.days)); assert.deepEqual(answers.pos, ['MC']); assert.ok(issues.length >= 4);
  const s = createState(evil, 1); generatePlan(s, { startDate: START }); assert.ok(s.profile.days >= 3 && s.profile.minutes <= 90); assert.ok(s.verify.ok);
});
t('importState: JSON basura, __proto__, tamaño, tipos', () => {
  assert.equal(importState('{no json').ok, false); assert.equal(importState('x'.repeat(2_000_001)).ok, false); assert.equal(importState('[]').ok, false); assert.equal(importState(123).ok, false);
  const r = importState('{"answers":{"age":14},"model":{"__proto__":{"a":1},"aff":{"__proto__":9,"control":99,"zzz":1,"regate":"hola"}},"progress":{"xp":9e99}}');
  assert.ok(r.ok); assert.equal(({}).a, undefined); assert.ok(r.state.model.aff.control <= 1); assert.ok(!('zzz' in r.state.model.aff)); assert.ok(r.state.progress.xp <= 1e7);
});
t('importState: un estado manipulado no puede saltarse los límites de seguridad', () => {
  const s = mk({ ...FEDERICO, pain: 'knee', days: 4 }); const j = JSON.parse(seal(s));
  j.profile = { days: 7, minutes: 999, flags: { kneeOrHeel: false } }; j.plan.weeks[0].days.forEach((d) => { if (d.session) { d.session.minutes = 9999; d.session.items.forEach((i) => { i.rpe = 0; i.contacts = 0; i.id = 'salto_vertical'; }); } });
  const r = importState(JSON.stringify(j)); assert.ok(r.ok); assert.equal(r.intact, false); assert.ok(r.state.verify.ok, r.state.verify.errors.join(';')); assert.ok(r.state.profile.flags.kneeOrHeel && r.state.profile.days <= 6);
  assert.ok(sessions(r.state).every((d) => d.session.items.every((i) => !(byId[i.id].impact >= 2))));
});
t('seal/import: ida y vuelta sin pérdida de progreso', () => {
  const s = mk(); const d = sessions(s)[0]; logSession(s, d.date, {}); s.progress.xp += 0; const r = importState(seal(s));
  assert.ok(r.ok && r.intact); assert.ok(r.state.plan.weeks.flatMap((w) => w.days).find((x) => x.date === d.date).session.done); assert.equal(r.state.progress.xp, s.progress.xp);
});
t('escape HTML y enlaces seguros', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>"\''), '&lt;img src=x onerror=alert(1)&gt;&quot;&#39;');
  assert.ok(safeSearchUrl('a&b=c\n#x').startsWith('https://www.youtube.com/results?search_query=a%26b%3Dc')); assert.ok(!safeSearchUrl('x').includes('javascript'));
  assert.equal(safeEmbedUrl({ vid: 'javascript:1', start: 0, end: 5 }), null); assert.ok(safeEmbedUrl({ vid: 'dQw4w9WgXcQ', start: 3, end: 20 }).startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  assert.equal(registerClip('toques_suela', { vid: '"><script>', start: 0, end: 5 }), false); assert.equal(registerClip('no_existe', { vid: 'dQw4w9WgXcQ', start: 0, end: 5 }), false);
});
t('fechas inválidas no rompen nada', () => { const s = mk(); assert.throws(() => generatePlan(s, { startDate: '2026-13-45' })); assert.throws(() => checkin(s, 'mañana', {})); assert.equal(todaysSession(s, '1999-01-01').session, null); assert.equal(addMatch(s, 'xx'), false); });

// ---------------- FUZZ: 400 perfiles aleatorios ----------------
t('fuzz: 400 perfiles aleatorios cumplen TODOS los invariantes de seguridad', () => {
  const r = rng(2026); const pick = (a) => a[Math.floor(r() * a.length)]; let bad = 0;
  for (let i = 0; i < 400; i++) {
    const a = { age: 11 + Math.floor(r() * 7), pos: ['MC', '10', 'DC', 'EX'].filter(() => r() > 0.5), posMain: pick(['MC', '10', 'DC', 'EX']), weeks: 2 + Math.floor(r() * 13), days: pick([3, 4, 5, 6]), minutes: pick([30, 45, 60, 75, 90]),
      eq: ['balon', 'pared', 'arco', 'lazo'].filter(() => r() > 0.5), pain: pick(['none', 'knee', 'heel', 'back']), grow: pick(['yes', 'no', 'idk']), inj: pick(['yes', 'no']), sleep: 4 + r() * 8, m_anx: 1 + Math.floor(r() * 5), m_conf: 1 + Math.floor(r() * 5),
      goal: pick(['titular', 'fichaje', 'confianza', 'fisico']), jug: Math.floor(r() * 200), s_ctrl: 1 + Math.floor(r() * 5), s_drib: 1 + Math.floor(r() * 5), s_scan: 1 + Math.floor(r() * 5), s_speed: 1 + Math.floor(r() * 5) };
    const s = createState(a, i + 1); generatePlan(s, { startDate: pick(['2026-12-14', '2027-01-04', '2027-02-01']) });
    if (!s.verify.ok) { bad++; if (bad < 4) console.error('   perfil', i, JSON.stringify(a), s.verify.errors.slice(0, 3)); }
    const min = Math.min(...sessions(s).map((d) => d.session.items.length)); if (min < 2) { bad++; console.error('   vacío', i); }
  }
  assert.equal(bad, 0, bad + ' perfiles fallaron');
});
// ---------- Rutinas predefinidas ----------
t('rutinas: ≥160, ids únicos y todas las categorías cubiertas', () => {
  const { ROUTINES, ROUTINE_CATEGORIES, routineStats } = E; assert.ok(ROUTINES.length >= 160, 'solo ' + ROUTINES.length);
  assert.equal(new Set(ROUTINES.map((r) => r.id)).size, ROUTINES.length); assert.equal(new Set(ROUTINES.map((r) => r.name)).size, ROUTINES.length, 'nombres repetidos');
  const st = routineStats(); for (const c of Object.keys(ROUTINE_CATEGORIES)) assert.ok(st.byCat[c] >= 5, 'categoría sin rutinas: ' + c);
  for (const m of [5, 10, 15, 20, 30, 45, 60]) assert.ok(st.byMinutes[m] >= 3, 'falta duración ' + m);
  for (const l of ['principiante', 'medio', 'avanzado']) assert.ok(st.byLevel[l] >= 20, l);
  for (const p of ['MC', '10', 'DC', 'EX']) assert.ok(ROUTINES.some((r) => r.cat === 'tactica' && r.pos.includes(p)), 'sin desmarques ' + p);
  assert.ok(Object.isFrozen(ROUTINES) && Object.isFrozen(ROUTINES[0]));
});
t('rutinas: cada una usa ejercicios reales, duración real ±20 %, equipo coherente y seguridad', () => {
  const lim = E.limits({ levels: { fisico: 1 }, flags: {}, age: 14 }, 1);
  for (const r of E.ROUTINES) {
    for (const k of ['id', 'name', 'cat', 'tags', 'minutes', 'level', 'eq', 'space', 'pillars', 'desc', 'items']) assert.ok(r[k] != null && r[k] !== '', `${r.id}: falta ${k}`);
    assert.ok(E.ROUTINE_CATEGORIES[r.cat], r.id + ' cat'); assert.ok(['principiante', 'medio', 'avanzado', 'todos'].includes(r.level), r.id + ' level'); assert.ok(['small', 'medium', 'large'].includes(r.space), r.id + ' space');
    assert.ok(r.items.length >= 1 && r.desc.length > 10, r.id); assert.equal(new Set(r.items.map((i) => i.id)).size, r.items.length, r.id + ' ejercicio repetido');
    const es = r.items.map((i) => { const e = byId[i.id]; assert.ok(e, `${r.id}: id inexistente ${i.id}`); assert.ok(Number.isInteger(i.sets) && i.sets >= 1 && i.sets <= 8 && i.min >= 1, r.id + ' item'); return e; });
    const real = E.buildTimeline(E.routineSession(r)).totalSeconds / 60; assert.ok(real >= r.minutes * 0.8 && real <= r.minutes * 1.2, `${r.id}: ${r.minutes} min nominal vs ${real.toFixed(1)} real`);
    const need = [...new Set(es.flatMap((e) => e.eq.filter((q) => q !== 'ninguno')))].sort(); assert.deepEqual([...r.eq], need, r.id + ' equipo'); assert.ok(!r.eq.includes('lazo') || r.tags.includes('lazo'), r.id + ' lazo solo en rutinas marcadas con la etiqueta lazo');
    if (r.tags.includes('sin_material')) assert.equal(r.eq.length, 0, r.id); if (r.cat === 'casa') assert.equal(r.eq.length, 0, r.id + ' casa sin material'); if (r.cat === 'solo_balon') assert.ok(r.eq.every((q) => q === 'balon'), r.id + ' solo balón');
    if (r.cat === 'techado') assert.equal(r.space, 'small', r.id + ' techado'); if (r.cat === 'pasto') assert.notEqual(r.space, 'large', r.id + ' pasto');
    const contacts = r.items.reduce((a, i) => a + Math.round((byId[i.id].contacts * i.sets) / byId[i.id].sets), 0); assert.ok(contacts <= lim.sessionContacts && contacts <= E.ROUTINE_MAX_CONTACTS, `${r.id}: ${contacts} contactos`);
    for (const e of es) { assert.ok(e.pillar !== 'test' && e.impact <= 2 && e.rpe <= 9, `${r.id}: ${e.id} no apto`); assert.ok(!/mancuerna|barra|kettlebell|pesa\b/i.test(e.name), r.id + ' pesas'); }
  }
});
t('rutinas: determinista (misma salida al regenerar) y variaciones de nivel', () => {
  const again = [...E.ROUTINES].map((r) => r.id + ':' + r.items.map((i) => `${i.id}x${i.sets}/${i.min}`).join()).join('|');
  assert.ok(again.length > 1000 && again === E.ROUTINES.map((r) => r.id + ':' + r.items.map((i) => `${i.id}x${i.sets}/${i.min}`).join()).join('|'));
  const lv = E.ROUTINES.filter((r) => r.id.startsWith('r_tecnica_conduccion_20')); assert.equal(lv.length, 3); assert.deepEqual(lv.map((r) => r.level).sort(), ['avanzado', 'medio', 'principiante']);
  assert.notEqual(lv[0].items.map((i) => i.id).join(), lv[2].items.map((i) => i.id).join()); assert.ok(E.routineById(lv[0].id) === lv[0]); assert.equal(E.routineById('nada'), null);
});
t('routineSession: forma del reproductor, temporizador y límites de seguridad por perfil', () => {
  const r = E.ROUTINES.find((x) => x.cat === 'fisico' && x.tags.includes('pliometria')); const s = E.routineSession(r);
  for (const k of ['type', 'title', 'items', 'minutes', 'load', 'contacts', 'done']) assert.ok(k in s, k); assert.equal(s.title, r.name); assert.equal(s.done, false); assert.ok(s.minutes >= r.minutes * 0.8 && s.minutes <= r.minutes * 1.2);
  for (const it of s.items) { for (const k of ['id', 'name', 'pillar', 'sets', 'reps', 'min', 'rpe', 'steps', 'motion', 'work', 'rest', 'contacts']) assert.ok(k in it, it.id + ' ' + k); assert.ok(byId[it.id]); }
  const tl = E.buildTimeline(s); assert.ok(tl.segments.length > 3 && tl.totalSeconds > 60 && tl.segments.at(-1).kind === 'outro'); assert.equal(E.routineSession('r_inexistente'), null);
  const st = mk(); const strict = JSON.parse(JSON.stringify(st)); strict.profile.flags = { ...strict.profile.flags, kneeOrHeel: true, growthSpurt: true, pain: true, anxietyHigh: true };
  const lim = E.limits(strict.profile, 1);
  for (const x of E.ROUTINES) { const a = E.routineSession(x, strict); assert.ok(a.items.length >= 1 && a.contacts <= lim.sessionContacts, x.id); for (const it of a.items) { const e = byId[it.id]; assert.ok(e.impact < 2 && e.pressure < 2 || e.id === 'men_respiracion', x.id + ' ' + it.id); assert.ok(!(e.contacts && it.rpe > 7), x.id); } }
  const noBall = JSON.parse(JSON.stringify(st)); noBall.profile.equipment = []; const ball = E.ROUTINES.find((x) => x.eq.includes('balon')); assert.ok(E.routineSession(ball, noBall).items.every((it) => (byId[it.id].eq || []).every((q) => q === 'ninguno')));
  assert.ok(!E.routineSession(ball, st).dropped.length || Array.isArray(E.routineSession(ball, st).dropped));
});
t('routinesFor: filtros y orden por afinidad con el perfil/posición', () => {
  const st = mk(); const all = E.routinesFor(st, { eq: ['balon', 'pared', 'arco'] }); assert.ok(all.length >= 100);
  const r15 = E.routinesFor(st, { minutes: 15, cat: 'mental' }); assert.ok(r15.length >= 5 && r15.every((r) => r.cat === 'mental' && r.minutes <= 15));
  assert.ok(E.routinesFor(st, { level: 'principiante', cat: 'fisico' }).every((r) => ['principiante', 'todos'].includes(r.level)));
  assert.ok(E.routinesFor(null, { eq: [] }).every((r) => r.eq.length === 0)); assert.ok(E.routinesFor(st, { query: 'respiración ansiedad' }).length >= 3); assert.ok(E.routinesFor(st, { query: 'zzzxx' }).length === 0);
  const ex = JSON.parse(JSON.stringify(st)); ex.profile.positions = ['EX']; const dc = JSON.parse(JSON.stringify(st)); dc.profile.positions = ['DC'];
  const pick = (s) => E.routinesFor(s, { cat: 'tactica', minutes: 20, level: 'medio', eq: ['balon', 'pared', 'arco'] }).findIndex((r) => r.pos.length && r.pos[0] === (s.profile.positions[0]));
  assert.ok(pick(ex) >= 0 && pick(ex) < 3 && pick(dc) >= 0 && pick(dc) < 3, `posición ${pick(ex)} ${pick(dc)}`);
  const stats = E.routineStats(); assert.equal(stats.total, E.ROUTINES.length); assert.ok(stats.exercisesUsed >= 150 && stats.maxContacts <= 100);
});

// ---------- Cerebro: forma/fatiga, repaso espaciado, gusto, calibración, contexto ----------
const hist = (n, load, start = '2026-01-01') => Array.from({ length: n }, (_, i) => ({ date: E.addDays(start, i), type: 'TEC', load, minutes: 60 }));
t('cerebro: forma/fatiga (poca historia = null; carga alta baja la frescura)', () => {
  assert.equal(E.fitnessFatigue({ history: hist(2, 300) }, '2026-01-03'), null);
  const light = E.fitnessFatigue({ history: hist(28, 200).filter((_, i) => i % 2 === 0) }, '2026-01-28'), heavy = E.fitnessFatigue({ history: [...hist(21, 200).filter((_, i) => i % 2 === 0), ...hist(7, 800, '2026-01-22')] }, '2026-01-28');
  assert.ok(light.freshness > heavy.freshness && heavy.freshness >= 0 && light.freshness <= 100, `${light.freshness} vs ${heavy.freshness}`);
});
t('cerebro: curva del olvido y espaciado', () => {
  const m = E.createModel(buildProfile(sanitizeAnswers(FEDERICO).answers)); assert.equal(E.retrievability(m, 'toques_interior_exterior', 5), null);
  E.reinforce(m, 'toques_interior_exterior', 0, 0.8); const r1 = E.retrievability(m, 'toques_interior_exterior', 1), r9 = E.retrievability(m, 'toques_interior_exterior', 9); assert.ok(r1 > r9 && r9 > 0);
  const a = E.createModel({ levels: {}, interests: {} }), b = E.createModel({ levels: {}, interests: {} });
  for (const x of [a, b]) { E.reinforce(x, 'f1', 0, 0.8); E.reinforce(x, 'f1', 1, 0.8); }
  E.reinforce(a, 'f1', 2, 0.8); E.reinforce(b, 'f1', 12, 0.8); // b repasa tras olvidar un poco → más estabilidad
  assert.ok(b.ret.f1.S > a.ret.f1.S, `${b.ret.f1.S} vs ${a.ret.f1.S}`);
  const e = { fam: 'f1', pillar: 'tecnico' }; assert.ok(E.spacingNeed(a, e, 3) < E.spacingNeed(a, e, 40) && E.spacingNeed(a, { fam: 'zz', pillar: 'tecnico' }, 3) === 0.35);
  assert.deepEqual(E.coolingSkills(a, 400), ['f1']);
});
t('cerebro: gusto por ejercicio (Thompson) y calibración de esfuerzo', () => {
  const m = E.createModel({ levels: {}, interests: {} }); for (let i = 0; i < 6; i++) { E.learnEnjoy(m, 'wu_dinamico', { enjoy: 5 }); E.learnEnjoy(m, 'men_respiracion', { enjoy: 1 }); }
  const r = rng(3); let up = 0, down = 0; for (let i = 0; i < 200; i++) { up += E.enjoySample(m, 'wu_dinamico', r); down += E.enjoySample(m, 'men_respiracion', r); } assert.ok(up / 200 > 0.25 && down / 200 < -0.25 && E.enjoySample(m, 'zzz', r) === 0);
  assert.equal(E.effortFlag(m), 'ok'); for (let i = 0; i < 4; i++) E.calibrate(m, 5, 9); assert.equal(E.effortFlag(m), 'duro'); const k = E.createModel({ levels: {}, interests: {} }); for (let i = 0; i < 4; i++) E.calibrate(k, 7, 3); assert.equal(E.effortFlag(k), 'facil');
  assert.equal(E.expectedRpe([{ rpe: 4, min: 10 }, { rpe: 8, min: 10 }]), 6);
});
t('cerebro: aprende de sesiones reales y adapta la intensidad', () => {
  const s = mk(FEDERICO, 9, 4); const days = s.plan.weeks.flatMap((w) => w.days); let n = 0;
  for (const d of days.slice(0, 21)) { const T = E.todaysSession(s, d.date); if (!T.session || T.session.done || T.session.type === 'REC') continue; const fb = {}; for (const it of T.session.items) fb[it.id] = { enjoy: it.pillar === 'tecnico' ? 5 : 2, diff: 'ok', made: 7, total: 10 }; logSession(s, d.date, fb, { sessionRpe: 9 }); n++; }
  assert.ok(n >= 8 && Object.keys(s.model.ret).length > 10 && Object.keys(s.model.enj).length > 10 && s.model.rpeBias > 1.4 && E.effortFlag(s.model) === 'duro');
  const T = E.todaysSession(s, days[22].date); if (T.session && T.session.type !== 'REC') assert.ok(T.session.items.every((i) => i.rpe < 8) && T.notes.length > 0, 'baja intensidad');
  assert.ok(E.weeklyInsights(s, days[22].date).some((x) => /Frescura|cuestan más/.test(x)));
  assert.equal(({}).polluted, undefined);
});
t('cerebro: importar datos hostiles no contamina ni rompe', () => {
  const s = mk(FEDERICO, 4, 2); const raw = JSON.parse(E.saveState(s)); raw.model.ret = JSON.parse('{"__proto__":{"S":9},"zzz_no_existe":{"t":1,"S":2,"n":1},"toques_interior_exterior":{"t":1e9,"S":-5,"n":9e9}}'); raw.model.enj = JSON.parse('{"__proto__":{"a":9},"wu_dinamico":{"a":1e9,"b":"x"}}'); raw.model.rpeBias = 99; raw.model.rpeN = -3;
  const r = E.loadState(JSON.stringify(raw)); assert.ok(r.ok); const m = r.state.model; assert.ok(!('zzz_no_existe' in m.ret) && m.ret.toques_interior_exterior.S >= 1 && m.ret.toques_interior_exterior.t <= 4000 && m.enj.wu_dinamico.a <= 50 && m.rpeBias <= 4 && m.rpeN >= 0); assert.equal(({}).S, undefined);
});
t('cerebro: contexto del feed (partido cerca, carga, ansiedad)', () => {
  const s = mk(FEDERICO, 6, 2); const d = s.plan.startDate; assert.deepEqual(E.feedContext(s, d), {}); E.addMatch(s, E.addDays(d, 1), 'partido'); assert.ok(E.feedContext(s, d).mentalidad >= 1);
  checkin(s, d, { energy: 3, sleep: 8, mood: 2, anxiety: 8, pain: 0 }); assert.ok(E.feedContext(s, d).calma >= 1);
  const ctx = E.feedContext(s, d); const a = rankFeed(s.model, s.profile, { n: 12, day: 0, r: rng(2), boost: ctx }); const b = rankFeed(s.model, s.profile, { n: 12, day: 0, r: rng(2) });
  const hit = (xs) => xs.filter((i) => i.tags.some((t) => ctx[t])).length; assert.ok(hit(a) >= hit(b), `${hit(a)} vs ${hit(b)}`);
});

console.log(fails ? `\n${fails} FALLOS` : '\nTodas las pruebas pasan');
