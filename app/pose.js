// Estimación de pose EN EL DISPOSITIVO con MediaPipe Tasks Vision (vendorizado en ../vendor/mediapipe/).
// Nada de video ni de landmarks sale del dispositivo: wasm y modelo se cargan desde rutas locales.
//
// API:
//   LIMITS                                   { maxSeconds: 60, maxWidth: 640, defaultFps: 12 }
//   loadPose({delegate='CPU', base})         -> PoseLandmarker (singleton, modo VIDEO; fallback GPU->CPU)
//   releasePose()                            cierra el modelo y libera memoria wasm
//   analyzeVideoElement(video, {kind, onProgress, fps, signal, side, heightCm})
//        -> {frames, fps, aspect, width, height, duration, detected, analysis?}
//   liveCamera(video, {kind, onFrame, facingMode='user', fps=12})
//        -> Promise<{stop(), frames(), analyze(opts), running}>
import { analyzeForm } from '../engine/formcheck.js';

export const LIMITS = Object.freeze({ maxSeconds: 60, maxWidth: 640, defaultFps: 12, liveMaxFrames: 60 * 15 });
const BASE = new URL('../vendor/mediapipe/', import.meta.url).href;
const MODEL = 'pose_landmarker_lite.task';

let _lm = null, _loading = null, _lib = null, _delegate = null;
let _clock = 0; // marca de tiempo (ms) estrictamente creciente, compartida por todos los usos del modelo

export class PoseError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const MSG = {
  too_long: 'El video dura más de 60 segundos. Recórtalo o graba uno más corto.',
  no_video: 'No pude leer ese video en este dispositivo. Prueba con otro formato (mp4) o graba uno nuevo.',
  load: 'No pude cargar el modelo de pose en este dispositivo.',
  camera: 'No pude abrir la cámara. Revisa el permiso del navegador o sube un video.',
  aborted: 'Análisis cancelado.',
};
const err = (code, extra) => new PoseError(code, MSG[code] + (extra ? ' (' + extra + ')' : ''));

export async function loadPose({ delegate = 'CPU', base = BASE } = {}) {
  if (_lm) return _lm;
  if (_loading) return _loading;
  _loading = (async () => {
    try {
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

const nextTs = (tMs) => { _clock = Math.max(_clock + 1, Math.round(tMs)); return _clock; };
const toFrame = (res) => (res && res.landmarks && res.landmarks[0] ? res.landmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })) : null);

function sizeFor(vw, vh) { const w = Math.min(LIMITS.maxWidth, vw), h = Math.round(vh * w / vw); return { w, h }; }
function makeCanvas(w, h) { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const waitEvent = (el, ev, ms = 4000) => new Promise((res, rej) => { const to = setTimeout(() => { el.removeEventListener(ev, ok); rej(err('no_video', 'tiempo agotado')); }, ms); const ok = () => { clearTimeout(to); res(); }; el.addEventListener(ev, ok, { once: true }); });
async function seek(video, t) { if (Math.abs(video.currentTime - t) < 1e-3 && video.readyState >= 2) return; const p = waitEvent(video, 'seeked'); video.currentTime = t; await p; }
async function ensureMeta(video) { if (video.readyState < 1) await waitEvent(video, 'loadedmetadata', 8000); }
// Los .webm de MediaRecorder reportan duration = Infinity: se corrige saltando al final.
async function realDuration(video) {
  if (Number.isFinite(video.duration)) return video.duration;
  const p = waitEvent(video, 'durationchange', 4000).catch(() => {}); video.currentTime = 1e7; await p; const d = Number.isFinite(video.duration) ? video.duration : video.currentTime; await seek(video, 0); return d;
}

export async function analyzeVideoElement(video, { kind, onProgress, fps = LIMITS.defaultFps, signal, side, heightCm } = {}) {
  await ensureMeta(video);
  video.muted = true; video.playsInline = true; try { video.pause(); } catch { /* */ }
  const duration = await realDuration(video);
  if (!(duration > 0) || !video.videoWidth) throw err('no_video');
  if (duration > LIMITS.maxSeconds + 0.5) throw err('too_long');
  fps = Math.max(5, Math.min(15, fps));
  const lm = await loadPose();
  const { w, h } = sizeFor(video.videoWidth, video.videoHeight);
  const cv = makeCanvas(w, h), ctx = cv.getContext('2d', { willReadFrequently: false });
  const total = Math.max(1, Math.floor(duration * fps)), step = 1 / fps; const t0 = _clock + 1000;
  const frames = []; let detected = 0;
  for (let i = 0; i < total; i++) {
    if (signal && signal.aborted) throw err('aborted');
    const t = Math.min(duration - 0.01, i * step); await seek(video, t);
    ctx.drawImage(video, 0, 0, w, h);
    const f = toFrame(lm.detectForVideo(cv, nextTs(t0 + t * 1000))); frames.push(f); if (f) detected++;
    if (onProgress) onProgress((i + 1) / total, { frame: i + 1, total, detected });
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0)); // deja respirar a la interfaz
  }
  try { await seek(video, 0); } catch { /* */ }
  const out = { frames, fps, aspect: video.videoWidth / video.videoHeight, width: w, height: h, duration, detected };
  if (kind) out.analysis = analyzeForm(kind, frames, { fps, aspect: out.aspect, side, heightCm });
  return out;
}

export async function liveCamera(video, { kind, onFrame, facingMode = 'user', fps = LIMITS.defaultFps } = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw err('camera', 'no disponible');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode, width: { ideal: LIMITS.maxWidth }, height: { ideal: 480 } }, audio: false }); }
  catch (e) { throw err('camera', e && e.name); }
  const stopTracks = () => { for (const t of stream.getTracks()) t.stop(); };
  let lm; try { lm = await loadPose(); } catch (e) { stopTracks(); throw e; }
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  try { await video.play(); } catch (e) { stopTracks(); throw err('camera', e && e.name); }
  const w = Math.min(LIMITS.maxWidth, video.videoWidth || LIMITS.maxWidth), h = Math.round((video.videoHeight || 480) * w / (video.videoWidth || 640));
  const cv = makeCanvas(w, h), ctx = cv.getContext('2d');
  const frames = []; let running = true, last = 0; const gap = 1000 / fps; const t0 = performance.now(); const base = _clock + 1000;
  const handle = { running: true, frames: () => frames.slice(), stop() { if (!running) return; running = false; handle.running = false; stopTracks(); video.srcObject = null; },
    analyze: (o = {}) => analyzeForm(kind, frames, { fps, aspect: w / h, ...o }) };
  const loop = (now) => {
    if (!running) return;
    schedule();
    if (now - last < gap || video.readyState < 2) return; last = now;
    ctx.drawImage(video, 0, 0, w, h);
    const f = toFrame(lm.detectForVideo(cv, nextTs(base + performance.now() - t0))); frames.push(f); if (frames.length > LIMITS.liveMaxFrames) frames.shift();
    if (onFrame) onFrame({ landmarks: f, index: frames.length - 1, frames: frames.length });
  };
  const schedule = () => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback((n) => loop(n)) : requestAnimationFrame(loop));
  schedule();
  return handle;
}

export default { LIMITS, loadPose, releasePose, poseDelegate, analyzeVideoElement, liveCamera, PoseError };
