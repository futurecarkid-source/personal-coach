// Simulación adversarial (sim2): perfiles extremos, huecos, operaciones intercaladas, fechas límite y valores hostiles.
// Verifica invariantes de seguridad en el plan Y en lo que la app realmente muestra (todaysSession). SEEDS=n para más semillas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../engine/index.js';
const SEEDS = Number(process.env.SEEDS) || 3; const PERSONAS = Number(process.env.PERSONAS) || 5; // SEEDS=10 PERSONAS=8 para la corrida completa (~3 min)
const finite = (o, path, bad, depth = 0) => { if (depth > 12) return; if (typeof o === 'number') { if (!Number.isFinite(o)) bad.push(path); } else if (o && typeof o === 'object') for (const k of Object.keys(o)) finite(o[k], path + '.' + k, bad, depth + 1); };
const HARD = new Set(['FIS', 'TEST']);
const EQS = [[], ['balon'], ['pared'], ['arco'], ['lazo'], ['balon', 'pared'], ['pared', 'lazo'], ['balon', 'pared', 'arco', 'lazo'], ['arco', 'lazo']];
const STARTS = ['2026-12-14', '2026-12-28', '2027-01-27', '2028-02-21', '2027-02-24', '2027-03-29', '2026-12-31', '2028-02-29', '2027-06-30'];
const dupIds = (items) => { const seen = new Set(); for (const i of items) { if (seen.has(i.id)) return i.id; seen.add(i.id); } return null; };

export function sessionInv(s, sess, where, errs, { contactsOk = true } = {}) {
  if (!sess) return; const { profile } = s; const lim = E.limits(profile, 1);
  const d = dupIds(sess.items); if (d) errs.push(`${where}: duplicado ${d}`);
  if (!sess.items.length) errs.push(`${where}: vacía`);
  const c = sess.items.reduce((a, i) => a + (i.contacts || 0), 0);
  if (contactsOk && c > lim.sessionContacts + 5) errs.push(`${where}: contactos de sesión ${c} > ${lim.sessionContacts}`);
  for (const it of sess.items) {
    const e = E.byId[it.id]; if (!e) { errs.push(`${where}: id inexistente ${it.id}`); continue; }
    if (!e.eq.every((q) => profile.equipment.includes(q))) errs.push(`${where}: equipo ${e.id}`);
    if (profile.flags.kneeOrHeel && e.impact >= 2) errs.push(`${where}: impacto con rodilla/talón ${e.id}`);
    if (profile.flags.pain && e.impact >= 3) errs.push(`${where}: impacto alto con dolor ${e.id}`);
    if (profile.flags.growthSpurt && e.impact >= 3) errs.push(`${where}: impacto alto con estirón ${e.id}`);
    if (!(it.sets >= 1 && it.sets <= 10)) errs.push(`${where}: sets ${it.sets}`);
    if (!Number.isFinite(it.min) || it.min < 1) errs.push(`${where}: min ${it.min}`);
  }
}
export function planInv(s, tag) {
  const errs = []; const v = E.verifyPlan(s); if (!v.ok) errs.push(...v.errors.map((x) => tag + ' verify: ' + x));
  let prevType = null;
  for (const w of s.plan.weeks) {
    const lim = E.limits(s.profile, w.mult); let rest = 0, contacts = 0, withExtras = 0;
    for (const d of w.days) {
      if (!d.session) rest++; sessionInv(s, d.session, tag + ' ' + d.date, errs);
      if (d.session && HARD.has(d.session.type) && HARD.has(prevType)) errs.push(`${tag} ${d.date}: duros seguidos`);
      prevType = d.session ? d.session.type : null;
      contacts += d.session?.contacts || 0; withExtras += d.session?.contacts || 0;
      for (const x of d.extras || []) { sessionInv(s, x, tag + ' extra ' + d.date, errs); withExtras += x.contacts || 0; }
    }
    if (rest < 1) errs.push(`${tag} semana ${w.n}: sin descanso`);
    if (contacts > lim.weekContacts + 10) errs.push(`${tag} semana ${w.n}: contactos ${contacts} > ${lim.weekContacts}`);
    if (withExtras > lim.weekContacts + 10) errs.push(`${tag} semana ${w.n}: contactos con extras ${withExtras} > ${lim.weekContacts}`);
  }
  const bad = []; finite(s.plan, 'plan', bad); if (bad.length) errs.push(tag + ' NaN en plan ' + bad.slice(0, 2));
  return errs;
}
export function stateInv(s, tag) {
  const errs = []; const bad = []; finite(s, 'state', bad); if (bad.length) errs.push(tag + ' NaN/Infinity ' + bad.slice(0, 3));
  for (const p of ['tecnico', 'tactico', 'fisico', 'mental']) { const l = s.model.lvl[p]; if (!(Number.isFinite(l) && l >= 1 && l <= 5)) errs.push(`${tag} nivel ${p}=${l}`); }
  for (const p of ['tecnico', 'tactico', 'fisico', 'mental']) { const l = s.profile.levels[p]; if (!(Number.isFinite(l) && l >= 1 && l <= 5)) errs.push(`${tag} nivel perfil ${p}=${l}`); }
  if (!(Math.abs(s.model.rpeBias || 0) <= 4)) errs.push(tag + ' rpeBias');
  if (({}).a !== undefined || ({}).polluted !== undefined) errs.push(tag + ' prototipo contaminado');
  return errs;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function runPersona(seed, i) {
  const r = E.rng(seed * 1000 + i + 1); const pick = (a) => a[Math.floor(r() * a.length)]; const errs = []; const A = (m) => errs.push(m);
  const a = { age: 10 + Math.floor(r() * 9), pos: ['MC', '10', 'DC', 'EX'].filter(() => r() > 0.5), posMain: pick(['MC', '10', 'DC', 'EX']), weeks: pick([2, 4, 8, 12, 16]), days: pick([3, 4, 5, 6]), minutes: pick([30, 45, 60, 75, 90]), eq: pick(EQS), pain: pick(['none', 'none', 'knee', 'heel', 'back', 'other']), grow: pick(['yes', 'no', 'idk']), inj: pick(['yes', 'no']), sleep: 4 + r() * 8, m_anx: pick([1, 3, 5, 5]), m_conf: pick([1, 2, 5]), goal: pick(['titular', 'fichaje', 'confianza', 'fisico']), s_speed: 1 + Math.floor(r() * 5), s_jump: 1 + Math.floor(r() * 5), jug: pick([0, 3, 50, 500]), plank: pick([0, 30, 300]), push: pick([0, 8, 80]), spr: pick([undefined, 2.5, 6]), vj: pick([undefined, 10, 80]), height: pick([undefined, 130, 160, 190]), father: pick([undefined, 170]), mother: pick([undefined, 160]) };
  const tag = `[seed ${seed} p${i} ${JSON.stringify({ age: a.age, eq: a.eq, pain: a.pain, grow: a.grow, inj: a.inj, days: a.days, min: a.minutes, w: a.weeks })}]`;
  if (process.env.DBG) console.log(JSON.stringify({ a, seed: seed * 100 + i + 1 }));
  const s = E.createState(a, seed * 100 + i + 1); const start = pick(STARTS); const weeks = pick([4, 12, 24, undefined]);
  E.generatePlan(s, { startDate: start, weeks }); const s2 = E.createState(a, seed * 100 + i + 1); E.generatePlan(s2, { startDate: start, weeks });
  if (!same(s.plan, s2.plan)) A(tag + ' no determinista');
  errs.push(...planInv(s, tag + ' inicial'));
  let all = s.plan.weeks.flatMap((w) => w.days); let k = 0; let gap = 0; let logged = 0;
  const ops = []; const L = (x) => ops.push(x); let dumped = false; const dump = (date) => { if (process.env.DUMP && !dumped) { dumped = true; fs.writeFileSync(process.env.DUMP, JSON.stringify({ date, state: JSON.parse(E.saveState(s)) })); } };
  const todayCheck = (date, label) => {
    const T = E.todaysSession(s, date); if (!T.session) return T; const e2 = []; sessionInv(s, T.session, `${tag} hoy ${date} ${label}`, e2); if (e2.length && !errs.some((x) => x.includes('OPS'))) e2.push('OPS: ' + ops.slice(-12).join(' | ')); errs.push(...e2);
    const wk = s.plan.weeks.find((w) => w.days.some((d) => d.date === date)); if (wk) { const lim = E.limits(s.profile, wk.mult); const others = wk.days.filter((d) => d.date !== date).reduce((x, d) => x + (d.session?.contacts || 0), 0); if (others + T.session.contacts > lim.weekContacts + 10) dump(date), A(`${tag} hoy ${date}: contactos semana ${others + T.session.contacts} > ${lim.weekContacts} (plan ${wk.days.reduce((x, d) => x + (d.session?.contacts || 0), 0)}, mult ${wk.mult}) OPS: ${ops.slice(-8).join(' | ')}`); }
    return T;
  };
  while (k < all.length) {
    const d = all[k]; const date = d.date;
    if (gap > 0) { gap--; k++; continue; }
    if (r() < 0.03) gap = 14 + Math.floor(r() * 8); // hueco de 2-3 semanas sin entrenar
    const rr = r();
    if (rr < 0.4) L('ck'+date), E.checkin(s, date, { energy: pick([1, 3, 5]), sleep: pick([2, 6, 9, 20]), mood: pick([1, 3, 5]), anxiety: pick([0, 5, 10]), pain: r() < 0.7 ? 0 : pick([2, 3, 6, 10]) });
    if (r() < 0.06) { L('match' + date); E.addMatch(s, date, pick(['partido', 'prueba'])); } if (r() < 0.04) { const d2 = all[Math.min(all.length - 1, k + 1)].date; E.addMatch(s, d2); E.addMatch(s, E.addDays(d2, 1)); E.addMatch(s, E.addDays(d2, 2)); }
    if (r() < 0.05) { L('playlist' + date); E.addPlaylist(s, pick(E.PLAYLISTS).id, date); }
    if (r() < 0.04) { L('swap' + date); const T = E.todaysSession(s, date); if (T.session) E.swapExercise(s, date, pick(T.session.items).id); }
    if (r() < 0.03) { L('refresh' + date); E.refreshPlan(s, date); }
    if (r() < 0.03) L('retest' + date), E.applyRetest(s, { jug: pick([0, 20, 200]), spr: pick([3.1, 4.5]), vj: pick([20, 50]), plank: pick([10, 100]), push: pick([2, 30]) });
    if (r() < 0.03) { L('load' + date); const rt = E.loadState(E.saveState(s)); if (!rt.ok) A(tag + ' loadState ' + rt.error); else { s.plan.weeks.forEach((w) => w.days.forEach((x) => { if (x.session?.done) { const y = rt.state.plan.weeks.flatMap((q) => q.days).find((q) => q.date === x.date); if (y?.session && !y.session.done) A(`${tag} import perdió done ${x.date}`); } })); Object.assign(s, rt.state); } }
    if (r() < 0.02) { // importState a mitad
      const im = E.importState(E.saveState(s)); if (!im.ok) A(tag + ' importState ' + im.error); else { if (!im.intact) A(tag + ' importState no intacto'); Object.assign(s, im.state); } }
    const T = todayCheck(date, ''); all = s.plan.weeks.flatMap((w) => w.days);
    if (T.session && !T.session.done && r() > 0.12) {
      const fb = {}; for (const it of T.session.items) fb[it.id] = { enjoy: pick([1, 3, 5, NaN, 'x', null]), diff: pick(['facil', 'ok', 'dificil', 'zzz', {}]), skipped: r() < 0.1, made: pick([0, 5, 10, 'a', -3, 1e9, Infinity, null, '', true]), total: pick([10, 0, -1, NaN]), value: pick([undefined, 5, 1e9, -1, NaN, 'x']) };
      const rpe = pick([1, 5, 10, 10, 10, NaN, 'x', undefined, 99, -5, null]); if (r() < 0.1) { for (const k of Object.keys(fb)) fb[k] = pick([null, 5, 'x', [], {}]); }
      const snap = () => JSON.stringify([s.model, s.history, s.progress]); const ok1 = E.logSession(s, date, fb, { sessionRpe: rpe }); if (ok1) logged++;
      const mid = snap(); const ok2 = E.logSession(s, date, fb, { sessionRpe: rpe }); if (ok2) A(tag + ' logSession no idempotente'); if (snap() !== mid) A(tag + ' logSession repetido cambió el estado');
    }
    if (r() < 0.05) { const ex = E.extraSession(s, date, pick(['TEC', 'FIS', 'FIS_S', 'TAC', 'REC', 'INTEG', 'TEC_L']), pick([5, 20, 45, 999, NaN, 'x']), {}); if (ex) { const e2 = []; sessionInv(s, ex, tag + ' extraSession', e2); errs.push(...e2); E.logExtra(s, date, ex, {}, { sessionRpe: 10 }); } }
    if (r() < 0.05) { const m = E.dailyMixes(s, date); if (!Array.isArray(m) && typeof m !== 'object') A(tag + ' dailyMixes'); }
    k++;
  }
  // extensión: nuevo bloque tras terminar (como hace la app) y con weekOffset
  const last = s.plan.weeks.at(-1).days.at(-1).date; const nextStart = E.addDays(last, 1);
  E.generatePlan(s, { startDate: nextStart, weeks: 4 }); errs.push(...planInv(s, tag + ' bloque2'));
  const prev = s.plan.weeks.at(-1).baseLoad; E.generatePlan(s, { startDate: E.addDays(nextStart, 28), weeks: 4, weekOffset: 4, totalWeeks: 12, prevLoad: prev }); errs.push(...planInv(s, tag + ' bloque3'));
  for (const w of [1, 2, 3, 99, 0, -1]) { try { E.weeklyReview(s, w); } catch (e) { A(tag + ' weeklyReview ' + w + ' ' + e.message); } }
  errs.push(...stateInv(s, tag + ' final'));
  const rt = E.loadState(E.saveState(s)); if (!rt.ok || !rt.intact) A(tag + ' ida y vuelta'); else { errs.push(...planInv(rt.state, tag + ' tras ida y vuelta')); if (JSON.stringify(JSON.parse(E.saveState(rt.state)).model.lvl) === undefined) A('x'); }
  try { E.wrapped(s); E.scoutCard(s); E.achievements(s); E.weeklyInsights(s, last); E.calendarMonth(s, 2027, 2); E.detectPlateau(s); E.matchMissions(s); } catch (e) { A(tag + ' extras lanzó ' + e.message); }
  return { errs, logged };
}

// ---------- Regresiones de fallas halladas en la auditoría ----------
export function regresiones() {
  const out = []; const ok = (c, m) => { if (!c) out.push(m); };
  const base = { age: 14, posMain: 'MC', days: 5, minutes: 60, eq: ['balon', 'pared'], weeks: 8 };
  const play = (s, n, fb, rpe) => { let c = 0; for (const d of s.plan.weeks.flatMap((w) => w.days)) { if (!d.session || c >= n) continue; const T = E.todaysSession(s, d.date); const map = fb ? Object.fromEntries(T.session.items.map((i) => [i.id, fb])) : {}; E.logSession(s, d.date, map, { sessionRpe: rpe }); c++; } };
  { // la app manda made:null / value:null por defecto: no es "0 aciertos" ni récord 0
    const s = E.createState(base, 9); E.generatePlan(s, { startDate: '2026-12-14' }); play(s, 12, { enjoy: 4, diff: 'ok', made: null, total: 10, value: null }, 6);
    ok(Object.values(s.model.skill).every((k) => k.b === 0 && k.a === 0), 'made:null se registró como fallo'); ok(Object.keys(s.progress.pb).length === 0, 'value:null creó récords de 0');
    const s2 = E.createState(base, 9); E.generatePlan(s2, { startDate: '2026-12-14' }); play(s2, 6, { enjoy: 4, diff: 'ok', made: 9, total: 10 }, 6); ok(Object.values(s2.model.skill).some((k) => k.a > 0), 'made real no se registra');
  }
  { // sin ningún equipo: ni balón ni pared
    const s = E.createState({ ...base, eq: [] }, 3); ok(s.profile.equipment.length === 1 && s.profile.equipment[0] === 'ninguno', 'sin equipo no debe asumir balón'); E.generatePlan(s, { startDate: '2026-12-14', weeks: 12 }); const e = planInv(s, 'sinequipo'); ok(!e.length, e.slice(0, 2).join(';'));
    const s3 = E.createState({ age: 14 }, 3); ok(s3.profile.equipment.includes('balon'), 'sin responder el cuestionario sí se asume balón');
  }
  { // variantes adaptativas (retarget): sin duplicados ni topes de saltos superados, aun con dificultad subida a tope
    for (const a of [{ ...base, age: 13, eq: [], pain: 'back', days: 3, minutes: 90, inj: 'yes' }, { ...base, age: 11, eq: ['arco'], days: 6, minutes: 75, grow: 'yes' }, { ...base, eq: ['balon', 'pared', 'arco', 'lazo'], days: 6, minutes: 90 }]) {
      const s = E.createState(a, 21); E.generatePlan(s, { startDate: '2026-12-14', weeks: 12 }); for (const k of Object.keys(s.model.skill || {})) delete s.model.skill[k]; for (const p of Object.keys(s.model.lvl)) s.model.lvl[p] = 5; const e = [];
      for (const d of s.plan.weeks.flatMap((w) => w.days)) if (d.session) sessionInv(s, E.todaysSession(s, d.date).session, d.date, e); ok(!e.length, 'retarget: ' + e.slice(0, 2).join(';'));
    }
  }
  { // sesión de reemplazo (dolor/baja preparación) no revienta el tope semanal de saltos
    const s = E.createState({ ...base, days: 6, minutes: 90, grow: 'yes', inj: 'yes' }, 4); E.generatePlan(s, { startDate: '2026-12-14', weeks: 8 }); const e = [];
    for (const wk of s.plan.weeks) for (const d of wk.days) { if (!d.session) continue; E.checkin(s, d.date, { energy: 1, sleep: 3, mood: 1, anxiety: 9, pain: 7 }); const T = E.todaysSession(s, d.date); sessionInv(s, T.session, d.date, e);
      const lim = E.limits(s.profile, wk.mult); const others = wk.days.filter((x) => x !== d).reduce((a, x) => a + (x.session?.contacts || 0), 0); if (others + T.session.contacts > lim.weekContacts + 10) e.push('semana ' + wk.n); }
    ok(!e.length, 'reemplazo REC: ' + e.slice(0, 2).join(';'));
  }
  { // swapExercise respeta contactos reales
    const s = E.createState({ ...base, days: 4, eq: ['balon', 'pared', 'arco', 'lazo'], age: 12 }, 5); E.generatePlan(s, { startDate: '2026-12-14', weeks: 8 }); const e = [];
    for (const d of s.plan.weeks.flatMap((w) => w.days)) if (d.session) for (const it of [...d.session.items]) { E.swapExercise(s, d.date, it.id); } ok(!planInv(s, 'swap').length, 'swapExercise rompió límites: ' + planInv(s, 'swap').slice(0, 2).join(';'));
  }
  { // retest que baja el nivel físico rehace el plan futuro con topes nuevos y conserva el estirón medido
    const s = E.createState({ ...base, days: 6, minutes: 90, jug: 500, plank: 300, push: 80, spr: 3, vj: 80 }, 6); E.generatePlan(s, { startDate: '2026-12-14', weeks: 12 }); s.profile.flags.growthSpurt = true; E.refreshPlan(s, '2026-12-14'); play(s, 6, null, 5);
    E.checkin(s, '2026-12-21', { energy: 3, sleep: 8, mood: 3, anxiety: 0, pain: 0 }); E.applyRetest(s, { jug: 0, spr: 5, vj: 10, plank: 0, push: 0 }); ok(s.profile.flags.growthSpurt === true, 'applyRetest borró el estirón');
    const lim = E.limits(s.profile, 1); const fut = s.plan.weeks.slice(2); ok(fut.every((w) => w.days.reduce((a, d) => a + (d.session?.contacts || 0), 0) <= E.limits(s.profile, w.mult).weekContacts + 10), 'plan futuro excede topes tras retest'); void lim;
  }
  { // entradas hostiles: nunca lanzan
    const s = E.createState(base, 2); E.generatePlan(s, { startDate: '2026-12-14' }); const d = '2026-12-14';
    try { E.checkin(s, d); E.checkin(s, d, null); E.checkin(s, d, { mood: null, energy: '', sleep: true, anxiety: [], pain: {} }); ok(s.checkins[d].mood === 3 && s.checkins[d].energy === 3 && s.checkins[d].sleep === 8, 'null/""/true contaron como 0');
      E.logSession(s, d, null, null); E.logSession(s, '2026-12-15', { x: null }, { sessionRpe: null }); ok(!Number.isFinite(s.model.rpeBias) || s.model.rpeN === 0, 'sessionRpe:null calibró como 1');
      E.refreshPlan(E.createState({}), '2026-12-14'); E.refreshPlan(s, 'x'); } catch (e) { out.push('hostil lanzó: ' + e.message); }
  }
  { // importación: tamaño, anidado, proto, respuestas con objetos raros, flags y datos persistidos
    ok(E.importState('x'.repeat(2_000_001)).ok === false, '2MB'); let deep = '1'; for (let i = 0; i < 50000; i++) deep = '{"a":' + deep + '}'; ok(E.importState(deep).ok === false, 'anidado'); ok(E.importState('{"answers":{"goal":{"toString":1},"pos":[{"toString":1}],"posMain":{"a":1}}}').ok === true, 'answers con objetos');
    const r = E.importState('{"__proto__":{"polluted":1},"constructor":{"prototype":{"p2":1}},"model":{"aff":{"__proto__":{"x":1}}}}'); ok(r.ok && ({}).polluted === undefined && ({}).p2 === undefined && ({}).x === undefined, 'prototipo contaminado');
    const s = E.createState({ ...base, age: 12 }, 1); E.generatePlan(s, { startDate: '2026-12-14' }); s.profile.flags.growthSpurt = true; E.review(s, 'c_space', 4, '2026-12-14'); E.postMatch(s, '2026-12-20', { confBefore: 3, confAfter: 6 }); const j = JSON.parse(E.saveState(s)); j.x = 1;
    const im = E.importState(JSON.stringify(j)); ok(im.ok && !im.intact, 'firma'); ok(im.state.profile.flags.growthSpurt === true, 'importState perdió estirón'); ok(im.state.srs?.c_space?.reps === 1 && im.state.matchLog?.length === 1, 'importState perdió srs/matchLog');
    j.srs = { __proto__: 1, c_space: { due: {} }, '<x>': { due: '2026-01-01' } }; j.matchLog = [null, { date: 'x' }]; const im2 = E.importState(JSON.stringify(j)); ok(im2.ok && Object.keys(im2.state.srs).length === 0 && im2.state.matchLog.length === 0, 'srs/matchLog sin sanear');
    const html = JSON.parse(E.saveState(s)); html.history = [{ date: '2026-01-01', type: '<script>x</script>', load: 1, minutes: 1 }]; ok(E.importState(JSON.stringify(html)).state.history[0].type.length <= 8, 'type sin limitar'); ok(!/[<>"]/.test(E.escapeHtml('<a "b">')), 'escapeHtml');
  }
  { // cerebro: casos raros
    const s = E.createState(base, 8); ok(E.fitnessFatigue(s, '2026-12-20') === null && E.coolingSkills(s.model, 5).length === 0, 'historia vacía');
    s.history = [1, 2, 3].map((i) => ({ date: '2031-01-0' + i, type: 'T', load: 300, minutes: 50 })); ok(E.fitnessFatigue(s, '2026-12-20') === null, 'fechas futuras cuentan');
    s.history = [{ date: '2026-12-14', load: 1e12, minutes: 1e12 }, { date: '2026-12-15', load: Infinity, minutes: NaN }, { date: '2026-12-16', load: 'x', minutes: 5 }]; const f = E.fitnessFatigue(s, '2026-12-17'); ok(f && Number.isFinite(f.freshness) && f.freshness >= 0 && f.freshness <= 100, 'enorme/NaN: ' + JSON.stringify(f));
    s.history = []; for (let i = 0; i < 600; i++) s.history.push({ date: E.addDays('2025-01-01', i), type: 'T', load: i < 590 ? 50 : 900, minutes: 60 }); const g = E.fitnessFatigue(s, E.addDays('2025-01-01', 600)); ok(g.freshness < 20 && g.rpe7 <= 10, 'historia >400 días ignora lo reciente: ' + JSON.stringify(g));
    s.model.ret = { a_b: { t: 1e9, S: 0, n: 5 }, c_d: { t: -5, S: NaN, n: 5 } }; ok(Number.isFinite(E.retrievability(s.model, 'a_b', 10)) && Number.isFinite(E.retrievability(s.model, 'c_d', 10)), 'retrievability NaN');
    ok(Number.isFinite(E.enjoySample({ enj: { x: { a: 0, b: 0 } } }, 'x', () => 0)), 'enjoySample con r=0');
    const q = E.createState(base, 8); E.generatePlan(q, { startDate: '2026-12-14' }); play(q, 40, null, 10); ok(E.effortFlag(q.model) === 'duro' && q.model.rpeBias <= 4, 'rpe 10 siempre'); const types = q.plan.weeks.flatMap((w) => w.days).filter((d) => d.session && d.session.done).length;
    let rec = 0, n = 0; for (const d of q.plan.weeks.flatMap((w) => w.days)) if (d.session && !d.session.done) { n++; if (E.todaysSession(q, d.date).session?.type === 'REC') rec++; } ok(rec <= n * 0.2, `rpe 10 siempre vuelve todo recuperación (${rec}/${n})`); void types;
  }
  { // rendimiento (cotas holgadas): generatePlan 12 semanas, todaysSession, rankFeed
    const s = E.createState({ ...base, days: 6, minutes: 90, eq: ['balon', 'pared', 'arco', 'lazo'] }, 3); let t0 = performance.now(); E.generatePlan(s, { startDate: '2026-12-14', weeks: 12 }); const tg = performance.now() - t0; ok(tg < 1500, 'generatePlan 12 sem ' + tg.toFixed(0) + 'ms');
    t0 = performance.now(); for (let i = 0; i < 20; i++) E.todaysSession(s, '2026-12-16'); ok((performance.now() - t0) / 20 < 50, 'todaysSession lento'); t0 = performance.now(); for (let i = 0; i < 20; i++) E.rankFeed(s.model, s.profile, { n: 10, day: 5 }); ok((performance.now() - t0) / 20 < 50, 'rankFeed lento');
  }
  return out;
}
let fails = 0, sessions = 0, n = 0;
if (process.argv[1]?.endsWith('sim2.test.js')) {
  const rg = regresiones(); if (rg.length) { fails++; console.error('✘ regresiones:\n   ' + rg.join('\n   ')); } else console.log('✔ sim2: regresiones de la auditoría (made:null, retarget, REC semanal, swap, retest, importState, cerebro, rendimiento)');
  for (let seed = 1; seed <= SEEDS; seed++) for (let i = 0; i < PERSONAS; i++) {
    n++; try { const { errs, logged } = runPersona(seed, i); sessions += logged; if (errs.length) { fails++; if (fails <= 8) console.error('✘', errs.slice(0, 4).join('\n   ')); } } catch (e) { fails++; if (fails <= 8) console.error('✘ excepción seed', seed, 'p', i, e.stack.split('\n').slice(0, 4).join('\n')); }
  }
  console.log(fails ? `✘ sim2: ${fails}/${n} personas con fallos` : `✔ sim2: ${n} personas (${SEEDS} semillas, 10-18 años, equipos y fechas extremos, ${sessions} sesiones) sin fallos`); if (fails) process.exitCode = 1;
}
