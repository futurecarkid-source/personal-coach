// "Mi técnica": grabas o eliges un video y se analiza EN TU TELÉFONO (nada se sube). Corrige la postura con pose estimada.
import * as E from '../engine/index.js';
import { h, ic, toast } from './ui.js';
const SEV = { alta: '#ff6b6b', media: '#ffb347', leve: '#ffd98a', info: '#9ad0ff' };
export function screenCamera(v, { header, seg, heightCm }) {
  let kind = E.FORM_KINDS[0]; const out = h('div', {}); const info = h('div', {}); let pain = false;
  const pick = h('div', { class: 'scroll-x', style: { margin: '10px 0' } }, E.FORM_KINDS.map((k) => h('button', { class: 'chip' + (k.id === kind.id ? ' on' : ''), on: { click: (e) => { kind = k; [...pick.children].forEach((c) => c.classList.remove('on')); e.currentTarget.classList.add('on'); draw(); } } }, k.name)));
  function draw() { out.replaceChildren(); info.replaceChildren(h('div', { class: 'glass card' }, h('h3', {}, 'Cómo filmar: ' + kind.name), h('p', { class: 'small mut' }, `Vista ${kind.view} · a ${kind.distance}`), h('ol', { class: 'steps' }, kind.camera.map((t) => h('li', {}, t))))); }
  const file = h('input', { type: 'file', accept: 'video/*', class: 'hide', on: { change: async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(f); } } });
  const rec = h('input', { type: 'file', accept: 'video/*', capture: 'environment', class: 'hide', on: { change: async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(f); } } });
  async function run(f) {
    if (f.size > 120e6) return toast('Video muy pesado: máximo 60 segundos');
    const ctl = new AbortController(); const bar = h('div', { class: 'bar' }, h('i', { style: { width: '2%' } })); const msg = h('p', { class: 'small mut' }, 'Cargando el analizador (la primera vez tarda un poco)…');
    out.replaceChildren(h('div', { class: 'glass card' }, h('h3', {}, 'Analizando en tu teléfono'), msg, bar, h('button', { class: 'btn sm', style: { marginTop: '12px' }, on: { click: () => ctl.abort() } }, 'Cancelar')));
    const video = h('video', { muted: true, playsInline: true, preload: 'auto' }); video.muted = true; const url = URL.createObjectURL(f); video.src = url; let P = null;
    try {
      P = await import('./pose.js');
      const r = await P.analyzeVideoElement(video, { kind: kind.id, heightCm, signal: ctl.signal, onProgress: (p) => { msg.textContent = 'Mirando tu movimiento…'; bar.firstChild.style.width = Math.max(2, Math.round(p * 100)) + '%'; } });
      show(E.analyzeForm(kind.id, r.frames, { fps: r.fps, aspect: r.aspect, heightCm, pain }));
    } catch (err) {
      out.replaceChildren(h('div', { class: 'glass card' }, h('h3', {}, err?.code === 'aborted' ? 'Cancelado' : err?.code === 'too_long' ? 'El video dura más de 60 s' : 'No pude analizar ese video'), h('p', { class: 'small mut' }, err?.code === 'aborted' ? 'Cuando quieras, elige otro video.' : (err?.message || 'Prueba otro video, con buena luz y el cuerpo completo en cuadro.'))));
      console.warn(err);
    } finally { try { P?.releaseVideo ? P.releaseVideo(video, url) : URL.revokeObjectURL(url); P?.releasePose?.(); } catch { /* nada que liberar */ } }
  }
  function show(a) {
    setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    const sc = a.score;
    out.replaceChildren(h('div', { class: 'glass card' }, h('div', { class: 'row' }, h('div', {}, h('div', { class: 'big-num' }, sc == null ? '—' : sc), h('p', { class: 'small mut', style: { margin: 0 } }, sc == null ? 'sin datos' : 'de 100 · ' + a.reps + ' repeticiones'))), a.goodPoints?.length ? h('div', {}, h('div', { class: 'sec' }, 'Bien'), a.goodPoints.map((g) => h('p', { class: 'small' }, g))) : null),
      a.issues.length ? h('div', { class: 'glass card' }, h('div', { class: 'sec', style: { marginTop: 0 } }, 'Corregir'), a.issues.map((i) => h('div', { style: { margin: '12px 0', paddingLeft: '10px', borderLeft: `3px solid ${SEV[i.severity] || '#999'}` } }, h('p', { style: { margin: 0 } }, i.msg), i.tip ? h('p', { class: 'small mut', style: { margin: '4px 0 0' } }, i.tip) : null))) : null,
      h('p', { class: 'small mut' }, a.safety || E.SAFETY_NOTE), h('div', { class: 'row wrap' }, h('button', { class: 'btn', on: { click: () => { pain = true; out.replaceChildren(h('div', { class: 'glass card' }, h('h3', {}, 'Para y descansa'), h('p', {}, 'Si algo duele, no sigas. Cuéntaselo a un adulto o a tu entrenador. Si sigue, que lo vea un médico.'))); out.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } }, 'Me dolió')));
  }
  v.append(header(), h('h1', {}, 'Mi técnica'), h('p', { class: 'mut small' }, 'Se analiza en tu teléfono. No se sube nada.'), seg, pick, info, h('div', { class: 'row', style: { margin: '6px 0 14px' } }, h('button', { class: 'btn pri sp', on: { click: () => rec.click() } }, ic('cam'), 'Grabar'), h('button', { class: 'btn sp', on: { click: () => file.click() } }, ic('up'), 'Elegir video')), file, rec, out);
  draw();
}
