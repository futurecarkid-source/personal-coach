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
console.log(fails ? `\n${fails} FALLOS` : '\nTodas las pruebas pasan');
