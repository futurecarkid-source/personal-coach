import * as E from '../engine/index.js';
import { h, ic, $, iso, fmtDate, toast, sheet, ring, icon, pillTag, PILLAR, mmss } from './ui.js';
import { LOGO_WEB, BALL_SVG } from './logo.js';
import { mountFigure, staticFrame } from './anim.js';
import { openPlayer, videoList, videoCard } from './player.js';
import { voice_ } from './voice.js';
import { musicSheet, restoreMusic } from './music.js';
import { screenCamera } from './camera.js';

const KEY = 'yomas.state', MKEY = 'yomas.meta';
let S = null; let meta = { name: '', voice: true, rate: 1.02, saved: [], hidden: [], heights: [] }; let tab = 'hoy'; const ui = { libMode: 'ex', rcat: '', rmin: 0, rq: '', rlim: 30, cal: null, calSel: null, q: '', pillar: '', pos: '', lim: 40, feedTab: 'tu', mixes: null, quiz: null };
try { Object.assign(meta, JSON.parse(localStorage.getItem(MKEY) || '{}')); } catch { /* meta nueva */ }
meta.vmode ||= meta.voice === false ? 'off' : 'guia'; voice_.setMode(meta.vmode); voice_.setRate(meta.rate); restoreMusic();
const saveMeta = () => localStorage.setItem(MKEY, JSON.stringify(meta));
const save = () => { try { localStorage.setItem(KEY, E.saveState(S)); } catch { toast('No pude guardar: poco espacio en el teléfono'); } };
try { const raw = localStorage.getItem(KEY); if (raw) { const r = E.loadState(raw); if (r.ok) S = r.state; } } catch { S = null; }
const today = () => iso(); const dayNum = () => Math.max(0, E.diffDays(S.plan.startDate, today()));
const level = () => Math.floor(Math.sqrt(S.progress.xp / 50)) + 1;
function ensurePlan() { const last = S.plan.weeks.at(-1).days.at(-1).date; if (today() > last || today() < S.plan.startDate) { E.generatePlan(S, { startDate: today(), weeks: 4 }); save(); toast('Nuevo bloque listo'); } }

// ---------------- Onboarding ----------------
function onboarding() {
  const app = $('#app'); app.replaceChildren(); const ans = {}; const Q = E.QUESTIONNAIRE; let i = -2; const body = h('div', { class: 'view', style: { display: 'flex', flexDirection: 'column', justifyContent: 'center' } }); app.append(body);
  const step = () => {
    body.replaceChildren();
    if (i === -2) return body.append(h('div', { class: 'center' }, h('div', { html: LOGO_WEB(74), style: { display: 'flex', justifyContent: 'center', marginBottom: '18px' } }), h('h1', {}, 'Tu entrenador de fútbol'), p('Un plan solo para ti, que aprende de ti.'), h('div', { class: 'glass card', style: { textAlign: 'left', marginTop: '18px' } }, h('p', { class: 'small row' }, ic('clock'), '8 minutos'), h('p', { class: 'small row' }, ic('shield'), 'Todo queda en tu teléfono'), h('p', { class: 'small row' }, ic('heart'), 'No reemplaza a tu médico ni entrenador')), h('button', { class: 'btn pri big', on: { click: () => { i = -1; step(); } } }, 'Empezar')));
    if (i === -1) { const inp = h('input', { type: 'text', placeholder: 'Tu nombre o apodo', maxLength: 24, value: meta.name }); return body.append(h('h2', {}, '¿Cómo te llamas?'), p('', 'mut'), inp, h('div', { style: { height: '16px' } }), h('button', { class: 'btn pri big', on: { click: () => { meta.name = inp.value.trim().slice(0, 24) || 'Crack'; saveMeta(); i = 0; step(); } } }, 'Siguiente')); }
    if (i >= Q.length) return finish();
    const q = Q[i]; const pct = i / Q.length; const next = () => { i++; step(); };
    const ctrl = h('div', {});
    if (q.type === 'number') { let v = ans[q.id] ?? q.def ?? ''; const inp = h('input', { type: 'number', min: q.min, max: q.max, step: q.step || 1, value: v, placeholder: q.optional ? 'opcional' : '', style: { textAlign: 'center', fontSize: '28px', fontWeight: 800 }, on: { input: (e) => { ans[q.id] = e.target.value === '' ? undefined : +e.target.value; } } }); if (v !== '') ans[q.id] = v; ctrl.append(h('div', { class: 'row' }, h('button', { class: 'btn', on: { click: () => { inp.value = Math.max(q.min, (+inp.value || q.def || q.min) - (q.step || 1)); ans[q.id] = +inp.value; } } }, '−'), inp, h('button', { class: 'btn', on: { click: () => { inp.value = Math.min(q.max, (+inp.value || q.def || q.min) + (q.step || 1)); ans[q.id] = +inp.value; } } }, '+'))); }
    else if (q.type === 'scale') { const row = h('div', { class: 'row', style: { justifyContent: 'space-between' } }); [1, 2, 3, 4, 5].forEach((n) => row.append(h('button', { class: 'chip' + (ans[q.id] === n ? ' on' : ''), style: { flex: 1, justifyContent: 'center', padding: '16px 0', fontSize: '20px' }, on: { click: (e) => { ans[q.id] = n; [...row.children].forEach((c) => c.classList.remove('on')); e.currentTarget.classList.add('on'); } } }, String(n)))); ctrl.append(row, h('p', { class: 'small mut center' }, q.hint)); }
    else { const multi = q.type === 'multi'; const box = h('div', { class: multi ? 'row wrap' : '' }); q.opts.forEach((o) => { const on = () => (multi ? (ans[q.id] || []).includes(o.v) : ans[q.id] === o.v); const b = h('button', { class: multi ? 'chip' + (on() ? ' on' : '') : 'opt' + (on() ? ' ok' : ''), on: { click: () => { if (multi) { const a = (ans[q.id] ||= []); const k = a.indexOf(o.v); k < 0 ? a.push(o.v) : a.splice(k, 1); b.classList.toggle('on'); } else { ans[q.id] = o.v; [...box.children].forEach((c) => c.classList.remove('ok')); b.classList.add('ok'); } } } }, o.l); box.append(b); }); ctrl.append(box); }
    body.append(h('div', { class: 'bar', style: { marginBottom: '22px' } }, h('i', { style: { width: pct * 100 + '%' } })), h('span', { class: 'pill' }, q.sec), h('h2', { style: { fontSize: '26px', margin: '10px 0 18px' } }, q.q), ctrl, h('div', { style: { height: '20px' } }), h('div', { class: 'row' }, i > 0 ? h('button', { class: 'btn', on: { click: () => { i--; step(); } } }, '←') : null, h('button', { class: 'btn pri sp', on: { click: next } }, i === Q.length - 1 ? 'Crear mi plan' : q.optional || q.type === 'scale' ? 'Siguiente' : 'Siguiente')));
  };
  const p = (t, c = '') => h('p', { class: c }, t);
  function finish() {
    body.replaceChildren(h('div', { class: 'center' }, h('div', { html: BALL_SVG(60) }), h('h2', { style: { marginTop: '14px' } }, 'Armando tu plan…'), p('', 'mut')));
    setTimeout(() => { S = E.createState(ans, (Date.now() % 100000) + 1); E.generatePlan(S, { startDate: today() }); save(); if (S.profile.flags.needsAdultOk) toast('Muéstrale tu plan a tus papás o entrenador'); shell(); }, 900);
  }
  step();
}

// ---------------- Shell ----------------
function shell() {
  if (!S) return onboarding(); try { ensurePlan(); } catch (e) { console.error(e); }
  const app = $('#app'); app.replaceChildren(); const view = h('div', { class: 'view', id: 'view' }); app.append(view);
  const bar = h('nav', { class: 'tabbar glass' }); [['hoy', 'Hoy'], ['cal', 'Plan'], ['lib', 'Biblioteca'], ['feed', 'Feed'], ['yo', 'Yo']].forEach(([k, l]) => bar.append(h('button', { class: 'tab' + (tab === k ? ' on' : ''), 'aria-label': l, on: { click: () => { tab = k; shell(); } } }, icon(k === 'hoy' ? 'hoy' : k), l))); app.append(bar);
  ({ hoy: screenHoy, cal: screenCal, lib: screenLib, feed: screenFeed, yo: screenYo })[tab](view);
}
const header = (right) => h('div', { class: 'top' }, h('div', { html: LOGO_WEB(34) }), right || null);

// ---------------- HOY ----------------
function screenHoy(v) {
  const date = today(); const T = E.todaysSession(S, date); const ci = S.checkins[date];
  v.append(header(h('div', { class: 'chip' }, 'Nivel ' + level() + ' · ' + S.progress.xp + ' XP')), h('p', { class: 'mut', style: { margin: '0' } }, fmtDate(date)), h('h1', {}, `Hola, ${meta.name || 'crack'}`));
  for (const a of T.alerts || []) v.append(h('div', { class: 'glass card', style: { borderColor: '#FF7A1A', marginTop: '12px' } }, h('p', { class: 'small' }, a.msg)));
  const rd = T.readiness; v.append(h('div', { class: 'glass card row', style: { marginTop: '14px' } }, ring(rd == null ? 0 : rd / 100, 74, 8), h('div', { class: 'sp' }, h('h3', {}, rd == null ? '¿Cómo estás hoy?' : `Preparación ${rd}/100`), h('p', { class: 'small mut' }, ci ? (T.notes?.length ? 'Sesión ajustada' : 'Listo para entrenar') : '20 segundos'), (() => { const ff = E.fitnessFatigue(S, date); return ff ? h('p', { class: 'small mut', style: { margin: 0 } }, 'Frescura ' + ff.freshness + '/100') : null; })()), h('button', { class: 'btn sm', on: { click: checkinSheet } }, ic('heart', 15), ci ? 'Cambiar' : 'Check-in')));
  if (T.session) {
    const s = T.session; const first = s.items.find((i) => !['prep', 'rec'].includes(i.pillar)) || s.items[0];
    v.append(h('div', { class: 'glass card' }, h('div', { class: 'row' }, h('div', { class: 'sp' }, h('span', { class: 'pill' }, s.done ? 'Completada' : 'Tu sesión de hoy'), h('h2', { style: { marginTop: '6px' } }, s.title), h('p', { class: 'small mut' }, `${s.minutes} min · ${s.items.length} ejercicios`)), h('div', { class: 'row', html: BALL_SVG(30) })), s.note ? h('p', { class: 'small' }, s.note) : null,
      h('div', { class: 'stage', style: { margin: '10px 0' }, id: 'heroFig' }), h('button', { class: 'btn pri big', disabled: s.done, on: { click: () => startSession(s, date, false) } }, s.done ? ic('check') : ic('play'), s.done ? 'Hecha' : 'Empezar'), h('div', { style: { marginTop: '14px' } }, s.items.slice(0, 5).map((it) => h('div', { class: 'row small', style: { padding: '4px 0' } }, pillTag(it.pillar), h('span', { class: 'sp' }, it.name), h('span', { class: 'mut' }, it.min + ' min')))), s.items.length > 5 ? h('p', { class: 'small mut' }, `y ${s.items.length - 5} más…`) : null, h('button', { class: 'btn ghost big', on: { click: () => sessionSheet(s) } }, 'Ver detalle')));
    const hf = $('#heroFig'); if (hf && first) mountFigure(hf, first.motion, { side: first.motionOpts?.side === 'L' ? 'L' : 'R', speed: first.motionOpts?.speed || 1 });
  } else v.append(h('div', { class: 'glass card' }, h('h2', {}, 'Hoy descansas'), h('p', { class: 'mut' }, 'Ahí es donde creces.'), h('div', { class: 'row wrap' }, h('button', { class: 'btn sm', on: { click: () => quick('mental') } }, '10 min de mente'), h('button', { class: 'btn sm', on: { click: () => quick('tecnico') } }, '15 min de balón'))));
  // misiones de partido cercanos
  const nm = S.matches.filter((m) => m.date >= date && E.diffDays(date, m.date) <= 3).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (nm) v.append(h('div', { class: 'glass card' }, h('h3', {}, `${nm.kind === 'prueba' ? 'Prueba' : 'Partido'} ${E.diffDays(date, nm.date) === 0 ? 'HOY' : 'en ' + E.diffDays(date, nm.date) + ' días'}`), h('p', { class: 'small mut' }, ''), E.matchMissions(S).map((m) => h('p', { class: 'small' }, m.text)), h('button', { class: 'btn sm', on: { click: () => postMatchSheet(nm.date) } }, 'Ya jugué')));
  // mezclas
  v.append(h('div', { class: 'sec' }, 'Mezclas'), h('div', { class: 'scroll-x' }, (ui.mixes?.date === date ? ui.mixes.list : (ui.mixes = { date, list: E.dailyMixes(S, date) }).list).map((m) => h('button', { class: 'glass card', style: { textAlign: 'left', margin: 0 }, on: { click: () => sessionSheet(m.session, true) } }, h('h3', {}, m.name), h('p', { class: 'small mut' }, m.desc), h('p', { class: 'small' }, `${m.session.minutes} min · ${m.session.items.length} ejercicios`)))));
  // repaso
  const card = (ui.quiz ||= E.dueCards(S, date, 1)[0]); if (card) v.append(quizCard(card, date));
  v.append(h('div', { class: 'row wrap', style: { margin: '6px 0 14px' } }, h('button', { class: 'chip', on: { click: () => quick('tecnico') } }, ic('ball', 15), '15 min'), h('button', { class: 'chip', on: { click: () => quick('fisico') } }, ic('bolt', 15), 'Fuerza'), h('button', { class: 'chip', on: { click: () => quick('mental') } }, ic('leaf', 15), 'Calma')));
}
function quizCard(c, date) {
  const box = h('div', { class: 'glass card' }, h('span', { class: 'pill' }, 'Repaso de 1 minuto'), h('p', { class: 'q', style: { margin: '10px 0' } }, c.q)); let done = false;
  c.opts.forEach((o, k) => { const b = h('button', { class: 'opt', on: { click: () => { if (done) return; done = true; const ok = k === c.a; b.classList.add(ok ? 'ok' : 'no'); box.querySelectorAll('.opt')[c.a].classList.add('ok'); E.review(S, c.id, ok ? 5 : 1, date); save(); box.append(h('p', { class: 'small' }, c.why), h('button', { class: 'btn sm', on: { click: () => { ui.quiz = E.dueCards(S, date, 1)[0]; shell(); } } }, 'Otra')); } } }, o); box.append(b); }); return box;
}
function checkinSheet() {
  const d = { energy: 3, sleep: 8, mood: 3, anxiety: 2, pain: 0, ...(S.checkins[today()] || {}) };
  const slider = (key, label, min, max, step, fmt = (x) => x) => { const val = h('b', {}, fmt(d[key])); return h('div', { style: { margin: '14px 0' } }, h('div', { class: 'row' }, h('span', { class: 'sp' }, label), val), h('input', { type: 'range', min, max, step, value: d[key], on: { input: (e) => { d[key] = +e.target.value; val.textContent = fmt(d[key]); } } })); };
  sheet((close) => h('div', {}, h('h2', {}, '¿Cómo estás hoy?'), slider('energy', 'Energía', 1, 5, 1), slider('sleep', 'Horas que dormiste', 3, 12, 0.5, (x) => x + ' h'), slider('mood', 'Ánimo', 1, 5, 1), slider('anxiety', 'Nervios / ansiedad', 0, 10, 1), slider('pain', 'Dolor o molestia', 0, 10, 1), h('button', { class: 'btn pri big', on: { click: () => { const r = E.checkin(S, today(), d); save(); close(); toast(r.notes?.length ? 'Sesión ajustada' : 'Listo'); shell(); } } }, 'Guardar')));
}
function quick(focus) { const s = E.quickSession(S, today(), 15, focus); if (!s) return; sessionSheet(s, true); }
function sessionSheet(s, extra = false) {
  sheet((close) => h('div', {}, h('h2', {}, s.title), h('p', { class: 'mut small' }, `${s.minutes} min · ${s.items.length} ejercicios`), s.items.map((it) => h('button', { class: 'item', on: { click: () => exerciseSheet(E.byId[it.id] || it) } }, h('div', { class: 'th', html: staticFrame(it.motion) }), h('div', { class: 'tx' }, h('h3', {}, it.name), h('p', { class: 'small mut' }, `${it.sets}× ${it.reps} · ${it.min} min`), pillTag(it.pillar)))), (extra || s.type) && !s.done ? h('button', { class: 'btn pri big', on: { click: () => { close(); startSession(s, today(), extra); } } }, '▶ Empezar') : null));
}
function startSession(s, date, extra) {
  const before = new Set(E.achievements(S).filter((a) => a.done).map((a) => a.id)); voice_.say('Vamos con ' + s.title);
  openPlayer({ S, session: s, date, title: s.title, onDone: (map, rpe) => { if (extra) E.logExtra(S, date, s, map, { sessionRpe: rpe }); else E.logSession(S, date, map, { sessionRpe: rpe }); const w = Math.floor(E.diffDays(S.plan.startDate, date) / 7) + 1; (S.adherenceHistory ||= []).push(1); E.applyPlateauAction(S); save();
    const now = E.achievements(S).filter((a) => a.done && !before.has(a.id)); toast(now.length ? 'Logro: ' + now[0].name : 'Sesión guardada'); ui.mixes = null; shell(); } });
}
function postMatchSheet(date) {
  const ms = E.matchMissions(S); const done = {}; const d = { confBefore: 5, confAfter: 5, enjoyed: 4, minutes: 40 }; const slider = (k, label, min, max) => { const v = h('b', {}, d[k]); return h('div', { style: { margin: '10px 0' } }, h('div', { class: 'row' }, h('span', { class: 'sp' }, label), v), h('input', { type: 'range', min, max, value: d[k], on: { input: (e) => { d[k] = +e.target.value; v.textContent = d[k]; } } })); };
  sheet((close) => h('div', {}, h('h2', {}, '¿Cómo te fue?'), ms.map((m) => h('label', { class: 'row', style: { margin: '10px 0' } }, h('input', { type: 'checkbox', on: { change: (e) => (done[m.text] = e.target.checked) } }), h('span', { class: 'small' }, m.text))), slider('confBefore', 'Confianza antes (1-10)', 1, 10), slider('confAfter', 'Confianza después (1-10)', 1, 10), slider('minutes', 'Minutos jugados', 0, 90), h('button', { class: 'btn pri big', on: { click: () => { const r = E.postMatch(S, date, { ...d, missions: done }); save(); close(); toast(r.wins[0]); shell(); } } }, 'Guardar')));
}

// ---------------- PLAN / CALENDARIO ----------------
function screenCal(v) {
  const now = new Date(); ui.cal ||= { y: now.getFullYear(), m: now.getMonth() + 1 }; ui.calSel ||= today(); const { y, m } = ui.cal; const cells = E.calendarMonth(S, y, m); const names = new Date(y, m - 1, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' });
  v.append(header(), h('div', { class: 'row' }, h('button', { class: 'btn sm', on: { click: () => { ui.cal = m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 }; shell(); } } }, '‹'), h('h2', { class: 'sp center', style: { margin: 0 } }, names[0].toUpperCase() + names.slice(1).replace(' de ', ' · ')), h('button', { class: 'btn sm', on: { click: () => { ui.cal = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 }; shell(); } } }, '›')), h('div', { style: { height: '10px' } }));
  const grid = h('div', { class: 'cal glass card' }, ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => h('div', { class: 'h' }, d))); cells.forEach((c) => grid.append(h('button', { class: 'day' + (c.inMonth ? '' : ' out') + (c.date === today() ? ' today' : '') + (c.date === ui.calSel ? ' sel' : ''), on: { click: () => { ui.calSel = c.date; shell(); } } }, +c.date.slice(8), h('div', { class: 'row', style: { gap: '3px', height: '8px' } }, c.match ? h('i', { class: 'match' }) : null, c.type ? h('i', { class: c.done ? 'done' : '' }) : c.rest ? h('i', { class: 'rest' }) : null, c.extras ? h('i', { style: { background: '#7fd4ff' } }) : null)))); v.append(grid);
  const sel = ui.calSel; const day = S.plan.weeks.flatMap((w) => w.days).find((d) => d.date === sel); const mt = S.matches.find((x) => x.date === sel);
  v.append(h('div', { class: 'glass card' }, h('h3', {}, fmtDate(sel)), mt ? h('p', {}, (mt.kind === 'prueba' ? 'Día de prueba' : 'Día de partido')) : null,
    day?.session ? h('div', {}, h('p', { class: 'small mut' }, `${day.session.title} · ${day.session.minutes} min${day.session.done ? ' · hecha' : ''}`), h('button', { class: 'btn sm', on: { click: () => sessionSheet(E.todaysSession(S, sel).session || day.session) } }, 'Ver ejercicios'), sel === today() && !day.session.done ? h('button', { class: 'btn pri sm', style: { marginLeft: '8px' }, on: { click: () => startSession(E.todaysSession(S, sel).session, sel, false) } }, 'Empezar') : null) : h('p', { class: 'mut small' }, day ? 'Descanso' : 'Fuera del plan'),
    (day?.extras || []).map((x) => h('button', { class: 'item', style: { marginTop: '8px' }, on: { click: () => sessionSheet(x, true) } }, h('div', { class: 'tx' }, h('h3', {}, x.title), h('p', { class: 'small mut' }, x.minutes + ' min')))),
    h('div', { class: 'row wrap', style: { marginTop: '10px' } }, h('button', { class: 'chip', on: { click: () => { E.addMatch(S, sel, 'partido'); save(); shell(); toast('Partido agregado'); } } }, 'Partido'), h('button', { class: 'chip', on: { click: () => { E.addMatch(S, sel, 'prueba'); save(); shell(); toast('Prueba agregada'); } } }, 'Prueba'), mt ? h('button', { class: 'chip', on: { click: () => postMatchSheet(sel) } }, 'Cómo me fue') : null)));
  v.append(h('div', { class: 'sec' }, 'Playlists de 7 días'), h('p', { class: 'small mut', style: { marginTop: 0 } }, 'Desde el ' + fmtDate(sel, { day: 'numeric', month: 'short' }) + ').'), ...E.PLAYLISTS.map((p) => h('div', { class: 'glass card row' }, h('div', { class: 'sp' }, h('h3', {}, p.name), h('p', { class: 'small mut' }, p.desc)), h('button', { class: 'btn sm', on: { click: () => { const r = E.addPlaylist(S, p.id, sel); save(); toast(r.added.length ? `Agregadas ${r.added.length} sesiones` : 'No hay días libres desde esa fecha'); shell(); } } }, 'Agregar'))));
}

// ---------------- EJERCICIOS ----------------
const rname = (n) => String(n).replace(/ · \d+ min/, '').replace(/ · (Principiante|Medio|Avanzado)$/i, '');
const RCAT = [['', 'Todas'], ['tecnica', 'Técnica'], ['tactica', 'Táctica'], ['fisico', 'Físico'], ['mental', 'Mente'], ['calentamiento', 'Calentar'], ['prepartido', 'Pre-partido'], ['postpartido', 'Post-partido'], ['recuperacion', 'Recuperar'], ['dia_malo', 'Día malo'], ['solo_balon', 'Solo balón'], ['casa', 'En casa'], ['techado', 'Techado'], ['pasto', 'Pasto']];
function screenRoutines(v) {
  const mins = [0, 5, 10, 15, 20, 30, 45, 60]; const list = h('div', {});
  const seg = h('div', { class: 'row', style: { margin: '10px 0' } }, [['ex', 'Ejercicios'], ['ru', 'Rutinas'], ['cam', 'Mi técnica']].map(([k, l]) => h('button', { class: 'chip' + (ui.libMode === k ? ' on' : ''), on: { click: () => { ui.libMode = k; shell(); } } }, l)));
  v.append(header(), h('h1', {}, 'Rutinas'), h('p', { class: 'mut small' }, `${E.ROUTINES.length} rutinas · 5 a 60 min`), seg,
    h('div', { class: 'scroll-x', style: { marginBottom: '8px' } }, RCAT.map(([k, l]) => h('button', { class: 'chip' + (ui.rcat === k ? ' on' : ''), on: { click: () => { ui.rcat = k; shell(); } } }, l))),
    h('div', { class: 'scroll-x', style: { marginBottom: '8px' } }, mins.map((m) => h('button', { class: 'chip' + (ui.rmin === m ? ' on' : ''), on: { click: () => { ui.rmin = m; shell(); } } }, m ? m + ' min' : 'Cualquier duración'))),
    h('input', { type: 'search', placeholder: 'Buscar rutina…', value: ui.rq, on: { input: (e) => { ui.rq = e.target.value; clearTimeout(screenRoutines.t); screenRoutines.t = setTimeout(draw, 180); } } }), h('div', { style: { height: '8px' } }), list);
  function draw() {
    const res = E.routinesFor(S, { cat: ui.rcat || undefined, minutes: ui.rmin || undefined, query: ui.rq || undefined, limit: ui.rlim });
    list.replaceChildren(...res.map((r) => h('button', { class: 'item', on: { click: () => routineSheet(r) } }, h('div', { class: 'tx' }, h('h3', {}, rname(r.name)), h('p', { class: 'small mut' }, `${r.minutes} min · ${r.items.length} ejercicios · ${({ todos: 'todos los niveles', principiante: 'inicial', medio: 'medio', avanzado: 'avanzado' })[r.level] || r.level}`), h('p', { class: 'small mut', style: { margin: 0 } }, r.desc)))), res.length >= ui.rlim ? h('button', { class: 'btn big', on: { click: () => { ui.rlim += 30; draw(); } } }, 'Ver más') : null, !res.length ? h('p', { class: 'mut center' }, 'Nada con esos filtros.') : null);
  }
  draw();
}
function routineSheet(r) { const s = E.routineSession(r, S); s.title = rname(r.name); sheet((close) => h('div', {}, h('h2', {}, rname(r.name)), h('p', { class: 'mut small' }, r.desc), h('p', { class: 'small mut' }, `${s.minutes} min · ${s.items.length} ejercicios${s.dropped?.length ? ' · ajustada a tu perfil' : ''}`), s.items.map((it) => h('button', { class: 'item', on: { click: () => exerciseSheet(E.byId[it.id] || it) } }, h('div', { class: 'th', html: staticFrame(it.motion) }), h('div', { class: 'tx' }, h('h3', {}, it.name), h('p', { class: 'small mut' }, `${it.sets}× ${it.reps} · ${it.min} min`)))), h('div', { style: { height: '10px' } }), h('button', { class: 'btn pri big', on: { click: () => { close(); startSession(s, today(), true); } } }, 'Empezar'))); }
function screenLib(v) {
  if (ui.libMode === 'ru') return screenRoutines(v);
  if (ui.libMode === 'cam') return screenCamera(v, { header, heightCm: meta.heights.at(-1)?.cm || S.answers.height, seg: h('div', { class: 'row', style: { margin: '6px 0' } }, [['ex', 'Ejercicios'], ['ru', 'Rutinas'], ['cam', 'Mi técnica']].map(([k, l]) => h('button', { class: 'chip' + (ui.libMode === k ? ' on' : ''), on: { click: () => { ui.libMode = k; shell(); } } }, l))) });
  const s = h('input', { type: 'search', placeholder: 'Buscar', value: ui.q, on: { input: (e) => { ui.q = e.target.value; ui.lim = 40; clearTimeout(screenLib.t); screenLib.t = setTimeout(() => draw(), 180); } } });
  const chips = h('div', { class: 'row wrap', style: { margin: '10px 0' } }); const list = h('div', {});
  [['', 'Todos'], ['tecnico', 'Técnica'], ['tactico', 'Táctica'], ['fisico', 'Físico'], ['mental', 'Mente'], ['rec', 'Recuperar']].forEach(([k, l]) => chips.append(h('button', { class: 'chip' + (ui.pillar === k ? ' on' : ''), on: { click: () => { ui.pillar = k; ui.lim = 40; shell(); } } }, l)));
  v.append(header(), h('h1', {}, 'Ejercicios'), h('div', { class: 'row', style: { margin: '6px 0' } }, [['ex', 'Ejercicios'], ['ru', 'Rutinas'], ['cam', 'Mi técnica']].map(([k, l]) => h('button', { class: 'chip' + (ui.libMode === k ? ' on' : ''), on: { click: () => { ui.libMode = k; shell(); } } }, l))), h('p', { class: 'mut small' }, `${E.ALL.length} ejercicios animados`), s, chips, list);
  function draw() { const res = E.searchLibrary(S, ui.q, { pillar: ui.pillar || undefined, limit: ui.lim }); list.replaceChildren(...res.map((e) => h('button', { class: 'item', on: { click: () => exerciseSheet(e) } }, h('div', { class: 'th', html: staticFrame(e.motion) }), h('div', { class: 'tx' }, h('h3', {}, e.name), h('p', { class: 'small mut' }, `${e.sets}× ${e.work ? (e.work.mode === 'time' ? e.work.sec + ' s' : e.work.reps + ' reps') : e.reps} · ${e.min} min`), h('div', { class: 'row wrap', style: { gap: '6px' } }, pillTag(e.pillar), h('span', { class: 'pill' }, 'Nivel ' + e.lvl))))), res.length >= ui.lim ? h('button', { class: 'btn big', on: { click: () => { ui.lim += 40; draw(); } } }, 'Ver más') : null, !res.length ? h('p', { class: 'mut center' }, 'Sin resultados') : null); }
  draw();
}
export function exerciseSheet(e) {
  let fig; const stage = h('div', { class: 'stage' }); const det = (x) => x || {};
  sheet((close) => { setTimeout(() => (fig = mountFigure(stage, e.motion, { side: e.motionOpts?.side === 'L' ? 'L' : 'R', speed: e.motionOpts?.speed || 1 })), 0);
    const nav = (id) => E.byId[id] && h('button', { class: 'chip', on: { click: () => { close(); exerciseSheet(E.byId[id]); } } }, id === e.regress ? '← Más fácil' : 'Más difícil →');
    const single = { title: e.name, minutes: e.min, items: [E.makeItem(e, e.sets, e.min)] };
    return h('div', {}, stage, h('h2', { style: { marginTop: '12px' } }, e.name), h('div', { class: 'row wrap', style: { gap: '6px' } }, pillTag(e.pillar), h('span', { class: 'pill' }, 'Nivel ' + e.lvl), h('span', { class: 'pill' }, e.min + ' min'), e.eq?.filter((x) => x !== 'ninguno').map((x) => h('span', { class: 'pill' }, x))),
      h('h3', { style: { marginTop: '14px' } }, 'Cómo se hace'), h('ol', { class: 'steps' }, (e.steps?.length ? e.steps : [e.how]).map((x) => h('li', {}, x))), e.cues?.length ? h('p', { class: 'small' }, e.cues.join(' · ')) : null, e.mistakes?.length ? h('p', { class: 'small mut' }, 'Evita: ' + e.mistakes.join(' · ')) : null,
      h('div', { class: 'row wrap' }, e.regress ? nav(e.regress) : null, e.progress ? nav(e.progress) : null), h('div', { style: { height: '10px' } }), h('button', { class: 'btn pri big', on: { click: () => { close(); fig?.stop(); openPlayer({ S, session: { title: e.name, minutes: e.min, items: single.items, type: 'EXTRA' }, date: today(), title: e.name, onDone: () => { toast('¡Buen trabajo!'); } }); } } }, ic('play'), 'Probar'), videoList(e.motion, e.q));
  }, { onClose: () => fig?.stop() });
}

// ---------------- FEED ----------------
function screenFeed(v) {
  const hidden = new Set(meta.hidden), saved = new Set(meta.saved); const day = dayNum(); const mood = (S.checkins[today()]?.anxiety >= 6 || S.checkins[today()]?.mood <= 2) ? 'low' : 'ok';
  v.append(header(), h('div', { class: 'row' }, h('h1', { class: 'sp' }, 'Feed'), h('button', { class: 'btn sm', on: { click: () => { ui.feedCache = null; ui.feedN = 12; shell(); } } }, ic('sync', 16))), h('div', { class: 'row', style: { margin: '10px 0' } }, [['tu', 'Para ti'], ['sav', 'Guardados']].map(([k, l]) => h('button', { class: 'chip' + (ui.feedTab === k ? ' on' : ''), on: { click: () => { ui.feedTab = k; shell(); } } }, l))));
  const items = ui.feedTab === 'sav' ? E.FEED_ALL.filter((x) => saved.has(x.id)) : (ui.feedCache ||= E.rankFeed(S.model, S.profile, { n: 400, mood, day, boost: E.feedContext(S, today()) }).filter((x) => !hidden.has(x.id)));
  if (!items.length) v.append(h('p', { class: 'mut center' }, ui.feedTab === 'sav' ? 'Nada guardado' : 'Sin más por ahora'));
  ui.feedN ||= 12; const shown = ui.feedTab === 'sav' ? items : items.slice(0, ui.feedN);
  for (const it of shown) {
    const act = (type) => { E.feedEvent(S.model, it, { type }, day); save(); };
    const bar = h('div', { class: 'row', style: { marginTop: '8px' } }, h('button', { class: 'chip', 'aria-label': 'Me gusta', on: { click: (e) => { act('like'); e.currentTarget.classList.add('on'); toast('Más como este'); } } }, ic('heart', 17)), h('button', { class: 'chip' + (saved.has(it.id) ? ' on' : ''), on: { click: (e) => { if (saved.has(it.id)) { meta.saved = meta.saved.filter((x) => x !== it.id); saved.delete(it.id); } else { meta.saved.push(it.id); saved.add(it.id); act('save'); } saveMeta(); e.currentTarget.classList.toggle('on'); } } }, ic('mark', 17)), h('span', { class: 'sp' }), h('button', { class: 'chip', on: { click: () => { act('hide'); meta.hidden.push(it.id); saveMeta(); ui.feedCache = null; shell(); } } }, 'No me interesa'));
    const why = h('p', { class: 'small mut', style: { margin: '6px 0 0' } }, '↳ ' + E.explainFeed(S.model, S.profile, it)[0]);
    v.append(it.vid ? h('div', { class: 'glass card' }, h('span', { class: 'pill' }, it.type), videoCard(it), it.body ? h('p', { class: 'small' }, it.body) : null, why, bar) : it.type === 'frase' ? h('div', { class: 'quote', style: { marginBottom: '14px' } }, h('span', { class: 'pill' }, 'Frase'), h('h3', { style: { margin: '10px 0' } }, '“' + it.title + '”'), h('p', { class: 'small' }, it.body), why, bar) : h('div', { class: 'glass card' }, h('span', { class: 'pill' }, it.type), h('h3', { style: { margin: '8px 0' } }, it.title), h('p', {}, it.body), h('a', { class: 'small', style: { color: '#FF9A4D' }, href: E.safeSearchUrl(it.q || it.title), target: '_blank', rel: 'noopener noreferrer' }, 'Ver en YouTube'), why, bar));
  }
  if (ui.feedTab !== 'sav' && ui.feedN < items.length) { const more = h('div', { style: { height: '60px', textAlign: 'center' }, class: 'mut small' }, 'Cargando más…'); v.append(more); const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); ui.feedN += 12; const y = v.scrollTop; shell(); $('#view').scrollTop = y; } }, { rootMargin: '600px' }); setTimeout(() => io.observe(more), 50); }
}

// ---------------- YO ----------------
function screenYo(v) {
  const c = E.scoutCard(S); const ach = E.achievements(S);
  v.append(header(), h('div', { class: 'scout' }, h('div', { class: 'row' }, h('div', {}, h('div', { class: 'ovr' }, c.ovr), h('b', {}, c.positions[0] + ' · ' + c.age + ' años')), h('div', { class: 'sp' }), h('div', { html: BALL_SVG(54) })), h('h2', { style: { margin: '8px 0 2px' } }, meta.name || 'Jugador'), h('div', { class: 'grid2 small', style: { fontWeight: 700 } }, Object.entries(c.levels).map(([k, val]) => h('div', {}, val + '  ' + PILLAR[k][0]))), h('p', { class: 'small', style: { marginBottom: 0 } }, `${c.sessions} sesiones · ${c.xp} XP · Nivel ${level()}`)));
  v.append(h('div', { class: 'glass card', style: { marginTop: '14px' } }, h('h3', {}, 'Tus pilares'), Object.entries(S.model.lvl).map(([k, val]) => h('div', { style: { margin: '10px 0' } }, h('div', { class: 'row small' }, h('span', { class: 'sp' }, PILLAR[k][0]), h('b', {}, val.toFixed(1) + ' / 5')), h('div', { class: 'bar' }, h('i', { style: { width: (val / 5) * 100 + '%' } })))), E.weeklyInsights(S, today()).map((t) => h('p', { class: 'small' }, '• ' + t))));
  v.append(h('div', { class: 'glass card' }, h('h3', {}, 'Logros ', h('span', { class: 'mut small' }, `${ach.filter((a) => a.done).length}/${ach.length}`)), h('div', { class: 'row wrap', style: { marginTop: '10px' } }, ach.map((a) => h('button', { class: 'badge' + (a.done ? ' on' : ''), title: a.name, on: { click: () => toast(`${a.name}: ${a.desc}`) } }, ic(a.done ? 'trophy' : 'shield', 22))))));
  v.append(h('div', { class: 'glass card' }, h('h3', {}, 'Pruebas físicas'), h('p', { class: 'small mut' }, 'Cada 4 semanas'), h('div', { class: 'small' }, Object.entries({ jueguitos: c.tests.jueguitos, 'sprint 20 m (s)': c.tests.sprint20, 'salto (cm)': c.tests.saltoCm, 'plancha (s)': c.tests.plancha, flexiones: c.tests.flexiones }).map(([k, val]) => h('div', { class: 'row', style: { padding: '3px 0' } }, h('span', { class: 'sp' }, k), h('b', {}, val ?? '—')))), h('button', { class: 'btn sm', style: { marginTop: '10px' }, on: { click: testsSheet } }, 'Anotar nuevas marcas')));
  const mt = E.estimateMaturity({ age: S.profile.age, heightCm: meta.heights.at(-1)?.cm || S.answers.height, fatherCm: S.answers.father, motherCm: S.answers.mother, history: meta.heights }); const hb = E.habitTargets(S.profile.age);
  v.append(h('div', { class: 'glass card' }, h('h3', {}, 'Crecer'), mt.known ? h('p', { class: 'small' }, `Etapa: ${mt.stage}${mt.predictedAdult ? ' · altura adulta estimada ~' + mt.predictedAdult + ' cm' : ''}${mt.velocityCmYear ? ' · creciendo ' + mt.velocityCmYear + ' cm/año' : ''}`) : null, (mt.notes || []).map((n) => h('p', { class: 'small' }, n)), h('p', { class: 'small' }, `😴 Duerme ${hb.sleepHours[0]}–${hb.sleepHours[1]} h · 💧 ${hb.waterLitres} L de agua`), hb.notes.map((n) => h('p', { class: 'small mut' }, '• ' + n)), h('button', { class: 'btn sm', on: { click: heightSheet } }, 'Anotar mi estatura')));
  v.append(h('div', { class: 'glass card' }, h('h3', {}, 'Ajustes'), h('p', { class: 'small mut', style: { margin: '10px 0 6px' } }, 'Voz en las sesiones'), h('div', { class: 'row wrap' }, [['guia', 'Guía mínima'], ['full', 'Completa'], ['beeps', 'Solo pitidos'], ['off', 'Silencio']].map(([k, l]) => h('button', { class: 'chip' + (meta.vmode === k ? ' on' : ''), on: { click: (e) => { meta.vmode = k; voice_.setMode(k); saveMeta(); [...e.currentTarget.parentNode.children].forEach((c) => c.classList.remove('on')); e.currentTarget.classList.add('on'); } } }, l))), h('p', { class: 'small mut' }, 'Mínima = 3, 2, 1 y frases cortas. Ideal con música.'), h('button', { class: 'btn sm', style: { margin: '6px 0 14px' }, on: { click: musicSheet } }, ic('music', 15), 'Música'), h('div', { class: 'row wrap' }, h('button', { class: 'btn sm', on: { click: exportData } }, ic('down', 15), 'Exportar'), h('label', { class: 'btn sm' }, ic('up', 15), 'Importar', h('input', { type: 'file', accept: 'application/json', class: 'hide', on: { change: importData } })), h('button', { class: 'btn sm', on: { click: resetAll } }, ic('trash', 15), 'Borrar')), h('p', { class: 'small mut', style: { marginTop: '12px' } }, 'Todo queda en tu teléfono. No reemplaza a médico, psicólogo ni entrenador. Si algo duele o agobia, habla con un adulto.')));
}
function testsSheet() {
  const f = {}; const fld = (k, l, step = 1) => h('div', { style: { margin: '10px 0' } }, h('p', { class: 'small mut', style: { margin: '0 0 4px' } }, l), h('input', { type: 'number', step, placeholder: String(S.answers[k] ?? ''), on: { input: (e) => (f[k] = e.target.value === '' ? undefined : +e.target.value) } }));
  sheet((close) => h('div', {}, h('h2', {}, 'Mis marcas'), fld('jug', 'Jueguitos seguidos'), fld('spr', 'Sprint 20 m (segundos)', 0.1), fld('vj', 'Salto vertical (cm)'), fld('plank', 'Plancha (segundos)'), fld('push', 'Flexiones seguidas'), h('button', { class: 'btn pri big', on: { click: () => { const r = E.applyRetest(S, f); save(); close(); toast('Perfil actualizado'); shell(); } } }, 'Guardar')));
}
function heightSheet() { const inp = h('input', { type: 'number', min: 120, max: 210, step: 0.5, placeholder: 'cm' }); sheet((close) => h('div', {}, h('h2', {}, 'Mi estatura'), h('p', { class: 'small mut' }, 'Descalzo, contra la pared. Una vez al mes.'), inp, h('div', { style: { height: '12px' } }), h('button', { class: 'btn pri big', on: { click: () => { const cm = +inp.value; if (!(cm >= 120 && cm <= 210)) return toast('Revisa el número'); meta.heights.push({ date: today(), cm }); meta.heights = meta.heights.slice(-36); saveMeta(); const mt = E.estimateMaturity({ age: S.profile.age, heightCm: cm, fatherCm: S.answers.father, motherCm: S.answers.mother, history: meta.heights }); if (mt.growthSpurt && !S.profile.flags.growthSpurt) { S.profile.flags.growthSpurt = true; E.refreshPlan(S, today()); toast('Estirón: bajé los saltos'); } else toast('Anotado'); save(); close(); shell(); } } }, 'Guardar'))); }
function exportData() { const b = new Blob([E.saveState(S)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(b), download: `yo-mas-${today()}.json` }); document.body.append(a); a.click(); a.remove(); }
function importData(e) { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2_000_000) return toast('Archivo muy grande'); f.text().then((t) => { const r = E.loadState(t); if (!r.ok) return toast('Archivo no válido'); S = r.state; save(); toast(r.intact ? 'Datos importados' : 'Importado y revisado'); shell(); }); }
function resetAll() { sheet((close) => h('div', {}, h('h2', {}, '¿Borrar todo?'), h('p', { class: 'mut' }, 'Se borra tu plan y tu progreso.'), h('div', { class: 'row mt' }, h('button', { class: 'btn sp', on: { click: close } }, 'Cancelar'), h('button', { class: 'btn pri sp', on: { click: () => { localStorage.removeItem(KEY); S = null; close(); shell(); } } }, 'Borrar')))); }

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
window.__yo = { get S() { return S; }, E }; // depuración
shell();
