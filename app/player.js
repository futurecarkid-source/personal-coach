// Reproductor de sesión: temporizador por ejercicio, voz ("5, 4, 3, 2, 1", mitad, siguiente), muñeco animado y pasos escritos.
import * as E from '../engine/index.js';
import { h, ic, $, mmss, ring, setRing, sheet, toast, pillTag, celebrate } from './ui.js';
import { mountFigure } from './anim.js';
import { voice_ } from './voice.js';
import { musicSheet, showMusic } from './music.js';
import { embedUrl } from '../engine/security.js';

export function openPlayer({ S, session, date, title, onDone }) {
  const tl = E.buildTimeline(session, { style: voice_.mode === 'full' ? 'full' : 'guia' }), segs = tl.segments, items = session.items; const byEx = Object.fromEntries(items.map((i) => [i.id, i]));
  let finished = false, idx = 0, el = 0, run = true, fired = new Set(), fig = null, lock = null, last = performance.now(), figKey = '';
  const root = h('div', { class: 'player' }); document.body.append(root);
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {});
  const segBar = h('div', { class: 'segs' }), stage = h('div', { class: 'stage' }), nameEl = h('h2', { class: 'center' }), subEl = h('div', { class: 'center mut small' }), phaseEl = h('div', { class: 'phase center' }), timerEl = h('div', { class: 'timer' });
  const rg = ring(0, 150, 12), doneBtn = h('button', { class: 'btn pri', on: { click: () => next() } }, 'Listo');
  const stepsBox = h('div', { class: 'glass card', style: { maxHeight: '26vh', overflowY: 'auto', margin: '10px 0 0' } });
  const playBtn = h('button', { class: 'btn', 'aria-label': 'Pausa', on: { click: () => toggle() } }, ic('pause', 22));
  const vbtn = h('button', { class: 'btn sm ghost', 'aria-label': 'Voz', on: { click: () => { voice_.set(!voice_.on); vbtn.textContent = voice_.on ? 'Voz' : 'Mudo'; } } }, voice_.on ? 'Voz' : 'Mudo'); const mbtn = h('button', { class: 'btn sm ghost', 'aria-label': 'Música', on: { click: () => musicSheet() } }, ic('music'));
  root.append(h('div', { class: 'row', style: { gap: '12px' } }, h('button', { class: 'btn sm ghost', 'aria-label': 'Salir de la sesión', on: { click: () => confirmExit() } }, ic('x')), segBar, mbtn, vbtn), h('div', { style: { height: '10px' } }), stage, h('div', { style: { height: '8px' } }), nameEl, subEl, phaseEl,
    h('div', { class: 'row', style: { justifyContent: 'center', margin: '4px 0' } }, h('div', { class: 'ring' , style: { position: 'relative' } }, rg, h('div', { class: 'c' }, timerEl))), h('div', { class: 'row', style: { justifyContent: 'center', gap: '14px' } }, h('button', { class: 'btn', 'aria-label': 'Anterior', on: { click: () => jump(-1) } }, ic('prev', 22)), playBtn, doneBtn, h('button', { class: 'btn', 'aria-label': 'Siguiente', on: { click: () => jump(1) } }, ic('next', 22))), stepsBox);
  timerEl.style.fontSize = '40px'; doneBtn.classList.add('hide');
  const cur = () => segs[idx]; const itemOf = (s) => (s?.exId ? byEx[s.exId] : null);
  function previewItem() { const s = cur(); if (s.kind === 'intro') return items[0]; const it = itemOf(s); if (!it) return null; if (s.kind === 'rest' && segs[idx + 1]?.kind === 'move') { const k = items.findIndex((x) => x.id === it.id); return items[k + 1] || it; } return it; }
  function render() {
    const s = cur(); const it = previewItem(); const total = items.length; const doneN = it ? items.findIndex((x) => x.id === it.id) : s.kind === 'outro' ? total : -1;
    segBar.replaceChildren(...items.map((x, i) => h('i', { class: i < doneN ? 'd' : i === doneN ? 'n' : '' })));
    const label = s.kind === 'work' ? '¡Trabaja!' : s.kind === 'rest' ? 'Descansa' : s.kind === 'move' ? 'Prepárate' : s.kind === 'intro' ? 'Respira' : 'Fin'; phaseEl.textContent = label; phaseEl.className = 'phase center ' + (s.kind === 'work' ? 'work' : s.kind === 'rest' ? 'rest' : '');
    nameEl.textContent = it ? it.name : title || 'Sesión'; subEl.textContent = s.kind === 'work' || s.kind === 'rest' ? `Serie ${s.set || ''}${s.of ? ' de ' + s.of : ''}${s.reps ? ' · ' + s.reps + ' repeticiones' : ''}`.replace('Serie  ', '') : it ? `Ejercicio ${doneN + 1} de ${total}` : '';
    const key = it ? it.id + (s.kind === 'work' ? 'w' : 'i') : 'none'; if (key !== figKey) { fig?.stop(); figKey = key; if (it) fig = mountFigure(stage, it.motion || 'caminata', { side: it.motionOpts?.side === 'L' ? 'L' : 'R', speed: it.motionOpts?.speed || 1 }); else { stage.innerHTML = ''; fig = null; } }
    fig?.pause(s.kind === 'rest' || !run);
    doneBtn.classList.toggle('hide', !(s.kind === 'work' && s.manual)); stepsBox.replaceChildren(...(it ? [h('h3', {}, 'Cómo se hace'), h('ol', { class: 'steps' }, (it.steps?.length ? it.steps : [it.how || '']).map((x) => h('li', {}, x))), it.cues?.length ? h('p', { class: 'small' }, it.cues.join(' · ')) : null, it.mistakes?.length ? h('p', { class: 'small mut' }, 'Evita: ', it.mistakes.join(' · ')) : null, h('div', { class: 'row wrap' }, pillTag(it.pillar), h('button', { class: 'chip', on: { click: () => videos(it) } }, ic('play', 14), 'Ver video'))] : [h('p', { class: 'mut' }, s.kind === 'outro' ? '¡Sesión terminada!' : 'Prepárate. Respira hondo.')]));
  }
  function speakEvents() { const s = cur(); for (const [i, c] of s.say.entries()) { const at = c.at >= 0 ? c.at : s.dur + c.at; const k = idx + ':' + i; if (!fired.has(k) && el >= at) { fired.add(k); if (/^\d$/.test(c.text)) voice_.beep(c.text === '1' ? 1100 : 880, 80); if (!(s.kind === 'work' && /^\d$/.test(c.text) && s.dur > 20 && false)) voice_.say(c.text); } } }
  function go(n) { idx = Math.max(0, Math.min(segs.length - 1, n)); el = 0; fired = new Set(); voice_.cancel(); render(); if (cur().kind === 'outro') finish(); }
  const next = () => go(idx + 1); const jump = (d) => { if (d < 0) { const k = [...segs.keys()].slice(0, idx).reverse().find((i) => segs[i].kind === 'move' || segs[i].kind === 'intro'); go(el > 3 || k == null ? [...segs.keys()].slice(0, idx + 1).reverse().find((i) => segs[i].kind === 'move' || segs[i].kind === 'intro') ?? 0 : k); } else { const k = segs.findIndex((x, i) => i > idx && (x.kind === 'move' || x.kind === 'outro')); go(k < 0 ? segs.length - 1 : k); } };
  function toggle() { run = !run; playBtn.replaceChildren(ic(run ? 'pause' : 'play', 22)); playBtn.setAttribute('aria-label', run ? 'Pausa' : 'Seguir'); fig?.pause(!run || cur().kind === 'rest'); if (!run) voice_.cancel(); }
  showMusic(true);
  const timer = setInterval(() => { const now = performance.now(); const dt = (now - last) / 1000; last = now; if (!run || cur().kind === 'outro') return; const s = cur(); el += dt; speakEvents();
    const remain = s.dur - el; timerEl.textContent = s.manual && s.kind === 'work' ? (s.reps ? '×' + s.reps : '✓') : mmss(remain); if (!s.manual && remain > 0 && remain <= 3 && Math.ceil(remain) !== timerEl._t) { timerEl._t = Math.ceil(remain); timerEl.classList.remove('tick'); void timerEl.offsetWidth; timerEl.classList.add('tick'); } setRing(rg, s.manual && s.kind === 'work' ? Math.min(1, el / s.dur) : el / s.dur);
    if (el >= s.dur && !(s.manual && s.kind === 'work')) next(); }, 100);
  function cleanup() { showMusic(false); clearInterval(timer); fig?.stop(); voice_.cancel(); lock?.release?.().catch(() => {}); root.remove(); }
  function hold(build) { const was = run; run = false; fig?.pause(true); sheet(build, { onClose: () => { if (was) { run = true; last = performance.now(); fig?.pause(cur().kind === 'rest'); } } }); }
  function confirmExit() { hold((close) => h('div', {}, h('h2', {}, '¿Salir de la sesión?'), h('p', { class: 'mut' }, 'Tu progreso de hoy no se guardará.'), h('div', { class: 'row mt' }, h('button', { class: 'btn sp', on: { click: close } }, 'Seguir'), h('button', { class: 'btn pri sp', on: { click: () => { close(); cleanup(); } } }, 'Salir')))); }
  function videos(it) { hold(() => videoList(it.motion, it.q)); }
  function finish() { if (finished) return; finished = true; run = false; voice_.say('Terminaste. Buen trabajo.'); celebrate(); feedbackSheet(); }
  function feedbackSheet() {
    const fb = Object.fromEntries(items.map((i) => [i.id, { enjoy: 4, diff: 'ok', skipped: false, made: null, total: 10 }])); let rpe = 6;
    const rows = items.map((it) => { const f = fb[it.id]; const ladder = E.LADDERS.get(it.fam); const mk = (val, lbl, key, set) => h('button', { class: 'chip', 'aria-label': ({ '😕': 'Me gustó poco', '😐': 'Normal' })[lbl] || null, on: { click: (e) => { set(); [...e.target.parentNode.children].forEach((c) => c.classList.remove('on')); e.target.classList.add('on'); } } }, lbl);
      const made = h('input', { type: 'number', min: 0, max: 100, placeholder: 'aciertos', style: { width: '90px', padding: '8px 10px' }, on: { input: (e) => (f.made = Math.max(0, Math.min(100, +e.target.value || 0))) } }), tot = h('input', { type: 'number', min: 1, max: 100, value: 10, style: { width: '70px', padding: '8px 10px' }, on: { input: (e) => (f.total = Math.max(1, Math.min(100, +e.target.value || 10))) } });
      return h('div', { class: 'glass card' }, h('h3', {}, it.name), h('div', { class: 'row wrap', style: { margin: '8px 0' } }, mk(0, '😕', 0, () => (f.enjoy = 2)), mk(0, '😐', 0, () => (f.enjoy = 3)), h('button', { class: 'chip on', 'aria-label': 'Me encantó', on: { click: (e) => { f.enjoy = 5; [...e.target.parentNode.children].forEach((c) => c.classList.remove('on')); e.target.classList.add('on'); } } }, '😄'), h('span', { class: 'sp' }), mk(0, 'Fácil', 0, () => (f.diff = 'facil')), h('button', { class: 'chip on', on: { click: (e) => { f.diff = 'ok'; [...e.target.parentNode.children].forEach((c) => c.classList.remove('on')); e.target.classList.add('on'); } } }, 'Justo'), mk(0, 'Difícil', 0, () => (f.diff = 'dificil'))),
        ladder && ladder.length > 1 && it.pillar === 'tecnico' ? h('div', { class: 'row small mut' }, 'Aciertos ', made, ' de ', tot) : null, h('label', { class: 'small mut row' }, h('input', { type: 'checkbox', on: { change: (e) => (f.skipped = e.target.checked) } }), 'Lo salté / no me gustó')); });
    const rpeLbl = h('b', {}, '6'); const range = h('input', { type: 'range', min: 1, max: 10, value: 6, on: { input: (e) => { rpe = +e.target.value; rpeLbl.textContent = rpe; } } });
    sheet((close) => h('div', {}, h('h2', {}, '¡Buen trabajo!'), h('p', { class: 'mut' }, 'Tus respuestas hacen que el plan se adapte a ti.'), h('h3', {}, 'Qué tan duro fue en total: ', rpeLbl, '/10'), range, h('div', { style: { height: '14px' } }), ...rows, h('button', { class: 'btn pri big', on: { click: () => { const map = Object.fromEntries(items.map((i) => { const f = fb[i.id]; return [i.id, { done: !f.skipped, skipped: f.skipped, enjoy: f.enjoy, diff: f.diff, made: f.made, total: f.total }]; })); close(); cleanup(); onDone(map, rpe); } } }, 'Guardar y terminar')), { modal: true });
  }
  render(); go(0);
}
export function videoList(motionId, q) {
  const vs = E.videosFor(motionId); const box = h('div', {}, h('h2', {}, 'Videos de este ejercicio'));
  if (!vs.length) box.append(h('p', { class: 'mut' }, 'Aún no tenemos un video verificado para este movimiento.')); else for (const v of vs) box.append(videoCard(v));
  box.append(h('a', { class: 'btn big', href: E.safeSearchUrl(q || motionId), target: '_blank', rel: 'noopener noreferrer' }, 'Más en YouTube')); return box;
}
export function videoCard(v) {
  const wrap = h('div', { class: 'video' }); const thumb = h('img', { src: `https://i.ytimg.com/vi/${encodeURIComponent(v.vid)}/mqdefault.jpg`, alt: '', loading: 'lazy' });
  const play = h('button', { class: 'play', 'aria-label': 'Reproducir video: ' + (v.title || ''), on: { click: () => { const u = embedUrl(v.vid); if (!u) return; wrap.replaceChildren(h('iframe', { src: u + '&autoplay=1', allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin', title: v.title })); } } }, h('span', { html: '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg>' }));
  wrap.append(thumb, play); return h('div', {}, wrap, h('p', { class: 'small' }, v.title, h('span', { class: 'mut' }, ' · ', v.author || '', v.sec ? ' · ' + mmss(v.sec) : '')));
}
