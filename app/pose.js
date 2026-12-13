// Estimación de pose EN EL DISPOSITIVO con MediaPipe Tasks Vision (vendorizado en ../vendor/mediapipe/).
// Nada de video ni de landmarks sale del dispositivo: wasm y modelo se cargan desde rutas locales.
//
// API:
//   LIMITS                                   { maxSeconds: 60, maxWidth: 640, defaultFps: 12 }
//   loadPose({delegate='CPU', base})         -> PoseLandmarker (singleton, modo VIDEO; fallback GPU->CPU)
//   releasePose()                            cierra el modelo y libera memoria wasm
//   analyzeVideoElement(video, {kind, onProgress, fps, signal, side, heightCm, maxMs, seekTimeoutMs})
//        -> {frames, fps, aspect, width, height, duration, detected, skipped, zoom, analysis?}
//        zoom > 1 = no se veía a nadie en el cuadro entero y se analizó acercando a una zona (cámara lejos)
//        Errores (PoseError.code): too_long | no_video | unsupported | slow | load | detect | aborted
//   releaseVideo(video, url?)                suelta el video (pausa, quita src, revoca el blob URL) para liberar memoria
//   liveCamera(video, {kind, onFrame, facingMode='user', fps=12})
//        -> Promise<{stop(), frames(), analyze(opts), running}>
import { analyzeForm } from '../engine/formcheck.js';

export const LIMITS = Object.freeze({ maxSeconds: 60, maxWidth: 640, defaultFps: 12, liveMaxFrames: 60 * 15,
  seekTimeoutMs: 5000,      // tiempo máximo para que el video llegue a un instante (en móviles lentos un seek puede tardar)
  maxAnalysisMs: 4 * 60e3,  // tope total del análisis: pasado eso se corta con un mensaje claro en vez de dejar la app colgada
  maxSkipRatio: 0.25,
  maxFrames: 420 });        // tope de fotogramas por video: a 60 s se baja a ~7 fps en vez de tardar minutos en el teléfono    // si no se pudieron leer más de 25 % de los fotogramas, el video no es confiable
const BASE = new URL('../vendor/mediapipe/', import.meta.url).href;
const MODEL = 'pose_landmarker_lite.task';

// Zonas que se prueban si el modelo no ve a nadie en el cuadro entero (persona pequeña): centro a 60 % y a 45 %, mitad izquierda y mitad derecha.
const ROIS = [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }, { x: 0.275, y: 0.275, w: 0.45, h: 0.45 }, { x: 0, y: 0.25, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.25, w: 0.5, h: 0.5 }];

let _lm = null, _loading = null, _lib = null, _delegate = null;
let _clock = 0; // marca de tiempo (ms) estrictamente creciente, compartida por todos los usos del modelo

export class PoseError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const MSG = {
  too_long: 'El video dura más de 60 segundos. Recórtalo o graba uno más corto.',
  no_video: 'No pude leer ese video en este dispositivo. Prueba con otro formato (mp4) o graba uno nuevo.',
  unsupported: 'Este teléfono no puede abrir ese formato de video. Graba uno nuevo con la cámara o prueba con un mp4.',
  slow: 'El video tardó demasiado en cargar en este teléfono. Prueba con uno más corto (10 a 30 segundos) o más liviano.',
  load: 'No pude cargar el modelo de pose en este dispositivo.',
  detect: 'El analizador falló a mitad del video. Cierra otras apps y prueba otra vez con un video más corto.',
  camera: 'No pude abrir la cámara. Revisa el permiso del navegador o sube un video.',
  aborted: 'Análisis cancelado.',
};
const err = (code, extra) => new PoseError(code, MSG[code] + (extra ? ' (' + extra + ')' : ''));
const MEDIA_ERR = { 1: 'cancelado', 2: 'error de red o lectura', 3: 'archivo dañado', 4: 'formato no compatible' };
const videoErr = (video) => { const c = video && video.error && video.error.code; return c ? err(c === 4 ? 'unsupported' : 'no_video', MEDIA_ERR[c] || 'código ' + c) : null; };

// Solo se permite cargar el modelo desde el mismo origen de la app: nada de red externa.
function sameOrigin(base) { try { if (typeof location === 'undefined' || !location.origin || location.origin === 'null') return true; return new URL(base, location.href).origin === location.origin; } catch { return false; } }

export async function loadPose({ delegate = 'CPU', base = BASE } = {}) {
  if (_lm) return _lm;
  if (_loading) return _loading;
  _loading = (async () => {
    try {
      if (!sameOrigin(base)) throw new Error('el modelo debe cargarse del mismo origen');
      _lib ||= await import(/* webpackIgnore: true */ base + 'vision_bundle.mjs');
      const fileset = await _lib.FilesetResolver.forVisionTasks(base + 'wasm');
      const make = (d) => _lib.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: base + MODEL, delegate: d },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
      try { _lm = await make(delegate); _delegate = delegate; }
      catch (e) { if (delegate === 'CPU') throw e; _lm = await make('CPU'); _delegate = 'CPU'; } // GPU falló -> CPU
      return _lm;
    } catch (e) { _lm = null; throw err('load', e && e.message); }
    finally { _loading = null; }
  })();
  return _loading;
}
export const poseDelegate = () => _delegate;
export function releasePose() { try { _lm && _lm.close(); } catch { /* ya cerrado */ } _lm = null; _delegate = null; }
// Suelta un <video> y su blob URL (el que lo creó es quien debe llamarlo; analyzeVideoElement no toca el src del llamador).
export function releaseVideo(video, url) {
  try { if (video) { video.pause && video.pause(); video.removeAttribute && video.removeAttribute('src'); video.srcObject = null; video.load && video.load(); } } catch { /* */ }
  try { if (url) URL.revokeObjectURL(url); } catch { /* */ }
}

const nextTs = (tMs) => { _clock = Math.max(_clock + 1, Math.round(tMs)); return _clock; };
const toFrame = (res) => (res && res.landmarks && res.landmarks[0] ? res.landmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })) : null);

function sizeFor(vw, vh) { const w = Math.min(LIMITS.maxWidth, vw), h = Math.max(1, Math.round(vh * w / vw)); return { w, h }; }
function makeCanvas(w, h) { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Espera un evento del <video>. Rechaza si el video da error, si se cancela (signal) o si pasa el tiempo.
function waitEvent(el, ev, ms = 4000, signal) {
  return new Promise((res, rej) => {
    let done = false; const off = () => { done = true; clearTimeout(to); el.removeEventListener(ev, ok); el.removeEventListener('error', bad); if (signal) signal.removeEventListener('abort', ab); };
    const ok = () => { if (!done) { off(); res(); } }, bad = () => { if (!done) { off(); rej(videoErr(el) || err('no_video')); } }, ab = () => { if (!done) { off(); rej(err('aborted')); } };
    const to = setTimeout(() => { if (!done) { off(); const e = err('slow', ev); e.timeout = true; rej(e); } }, ms);
    el.addEventListener(ev, ok, { once: true }); el.addEventListener('error', bad, { once: true });
    if (signal) { if (signal.aborted) return ab(); signal.addEventListener('abort', ab, { once: true }); }
  });
}
// Lleva el video al instante t. Devuelve true si llegó; false si el móvil no respondió (tras un reintento con un empujoncito).
async function seek(video, t, signal, ms = LIMITS.seekTimeoutMs) {
  if (Math.abs(video.currentTime - t) < 1e-3 && video.readyState >= 2) return true;
  for (let attempt = 0; attempt < 2; attempt++) {
    const p = waitEvent(video, 'seeked', ms, signal); video.currentTime = attempt ? t + 0.002 : t;
    try { await p; return true; } catch (e) { if (!e.timeout) throw e; }
  }
  return false;
}
async function ensureMeta(video, signal) {
  const e0 = videoErr(video); if (e0) throw e0;
  if (video.readyState < 1) { try { await waitEvent(video, 'loadedmetadata', 8000, signal); } catch (e) { throw e.timeout ? err('no_video', 'no cargó a tiempo') : e; } }
}
// Los .webm de MediaRecorder reportan duration = Infinity: se corrige saltando al final.
async function realDuration(video, signal) {
  if (Number.isFinite(video.duration)) return video.duration;
  const p = waitEvent(video, 'durationchange', 4000, signal).catch((e) => { if (!e.timeout) throw e; }); video.currentTime = 1e7; await p;
  const d = Number.isFinite(video.duration) ? video.duration : video.currentTime; await seek(video, 0, signal); return d;
}

export async function analyzeVideoElement(video, { kind, onProgress, fps = LIMITS.defaultFps, signal, side, heightCm, maxMs = LIMITS.maxAnalysisMs, seekTimeoutMs = LIMITS.seekTimeoutMs } = {}) {
  if (signal && signal.aborted) throw err('aborted');
  await ensureMeta(video, signal);
  video.muted = true; video.playsInline = true; try { video.pause(); } catch { /* */ }
  const duration = await realDuration(video, signal);
  if (!(duration > 0) || !(video.videoWidth > 0) || !(video.videoHeight > 0)) throw videoErr(video) || err('no_video');
  if (duration > LIMITS.maxSeconds + 0.5) throw err('too_long');
  fps = Math.max(5, Math.min(15, Number.isFinite(fps) ? fps : LIMITS.defaultFps, LIMITS.maxFrames / duration));
  const lm = await loadPose();
  const { w, h } = sizeFor(video.videoWidth, video.videoHeight);
  const cv = makeCanvas(w, h), ctx = cv.getContext('2d', { willReadFrequently: false });
  const total = Math.max(1, Math.floor(duration * fps)), step = 1 / fps; const t0 = _clock + 1000, started = Date.now();
  const vw = video.videoWidth, vh = video.videoHeight;
  let roi = ROIS[0], rescued = false; // zona del cuadro que se le pasa al modelo (por defecto el cuadro entero)
  // Dibuja el instante t (zona roi) en el lienzo y devuelve los landmarks en coordenadas del cuadro ENTERO (o null).
  const grab = (t, r) => { ctx.drawImage(video, r.x * vw, r.y * vh, r.w * vw, r.h * vh, 0, 0, w, h); let res = null; try { res = lm.detectForVideo(cv, nextTs(t0 + t * 1000)); } catch (e) { releasePose(); throw err('detect', e && e.message); } const f = toFrame(res); return f && (r === ROIS[0] ? f : f.map((p) => ({ ...p, x: r.x + p.x * r.w, y: r.y + p.y * r.h }))); };
  const frames = []; let detected = 0, skipped = 0, streak = 0;
  try {
    for (let i = 0; i < total; i++) {
      if (signal && signal.aborted) throw err('aborted');
      if (Date.now() - started > maxMs) throw err('slow', 'más de ' + (maxMs < 10000 ? (maxMs / 1000).toFixed(1) : Math.round(maxMs / 1000)) + ' s');
      // Si en los primeros fotogramas no se ve a nadie, quizá la persona sale pequeña (cámara lejos): se prueban acercamientos al centro y a las mitades.
      if (i === 8 && detected === 0 && !rescued) {
        rescued = true; const times = Array.from({ length: 8 }, (_, k) => duration * (0.1 + 0.1 * k)); let best = 0;
        for (const r of ROIS.slice(1)) { let n = 0; for (const t of times) { if (signal && signal.aborted) throw err('aborted'); if (await seek(video, Math.min(duration - 0.01, t), signal, seekTimeoutMs) && grab(Math.min(duration - 0.01, t), r)) n++; } if (n > best) { best = n; roi = r; } if (n >= 5) break; }
        if (best >= 2) { frames.length = 0; detected = 0; skipped = 0; streak = 0; i = -1; continue; } roi = ROIS[0];
      }
      const t = Math.min(duration - 0.01, i * step);
      if (!(await seek(video, t, signal, seekTimeoutMs))) { // el móvil no llegó a ese instante: se salta ese fotograma, pero no se sigue si es sistemático
        frames.push(null); skipped++; streak++;
        if (streak >= 6 || skipped > total * LIMITS.maxSkipRatio) throw err('slow', 'no pude leer fotogramas del video');
      } else {
        streak = 0; const f = grab(t, roi); frames.push(f); if (f) detected++;
      }
      if (onProgress) { try { onProgress((i + 1) / total, { frame: i + 1, total, detected, skipped }); } catch { /* un error de la interfaz no debe tumbar el análisis */ } }
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0)); // deja respirar a la interfaz
    }
  } finally {
    try { cv.width = 0; cv.height = 0; } catch { /* libera la memoria del lienzo (iOS lo limita) */ }
  }
  try { await seek(video, 0, signal, 1500); } catch { /* */ }
  const out = { frames, fps, aspect: video.videoWidth / video.videoHeight, width: w, height: h, duration, detected, skipped, zoom: roi === ROIS[0] ? 1 : +(1 / roi.w).toFixed(2) };
  if (kind) out.analysis = analyzeForm(kind, frames, { fps, aspect: out.aspect, side, heightCm });
  return out;
}

export async function liveCamera(video, { kind, onFrame, onError, facingMode = 'user', fps = LIMITS.defaultFps } = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw err('camera', 'no disponible');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode, width: { ideal: LIMITS.maxWidth }, height: { ideal: 480 } }, audio: false }); }
  catch (e) { throw err('camera', e && e.name); }
  const stopTracks = () => { for (const t of stream.getTracks()) t.stop(); };
  let lm; try { lm = await loadPose(); } catch (e) { stopTracks(); throw e; }
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  try { await video.play(); } catch (e) { stopTracks(); video.srcObject = null; throw err('camera', e && e.name); }
  const w = Math.min(LIMITS.maxWidth, video.videoWidth || LIMITS.maxWidth), h = Math.round((video.videoHeight || 480) * w / (video.videoWidth || 640));
  const cv = makeCanvas(w, h), ctx = cv.getContext('2d');
  const frames = []; let running = true, last = 0; const gap = 1000 / fps; const t0 = performance.now(); const base = _clock + 1000;
  const handle = { running: true, frames: () => frames.slice(), stop() { if (!running) return; running = false; handle.running = false; stopTracks(); try { video.pause(); } catch { /* */ } video.srcObject = null; try { cv.width = 0; cv.height = 0; } catch { /* */ } },
    analyze: (o = {}) => analyzeForm(kind, frames, { fps, aspect: w / h, ...o }) };
  const loop = (now) => {
    if (!running) return;
    schedule();
    if (now - last < gap || video.readyState < 2) return; last = now;
    try {
      ctx.drawImage(video, 0, 0, w, h);
      const f = toFrame(lm.detectForVideo(cv, nextTs(base + performance.now() - t0))); frames.push(f); if (frames.length > LIMITS.liveMaxFrames) frames.shift();
      if (onFrame) onFrame({ landmarks: f, index: frames.length - 1, frames: frames.length });
    } catch (e) { handle.stop(); releasePose(); if (onError) onError(err('detect', e && e.message)); }
  };
  const schedule = () => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback((n) => loop(n)) : requestAnimationFrame(loop));
  schedule();
  return handle;
}

export default { LIMITS, loadPose, releasePose, releaseVideo, poseDelegate, analyzeVideoElement, liveCamera, PoseError };
