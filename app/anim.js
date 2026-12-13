// Muñeco 2D animado: reproduce una animación en bucle dentro de un contenedor.
import { MOTIONS, renderMotionFrame, mirrorMotion } from '../art/motions.js';
const cache = new Map();
const motionFor = (id, side) => { const k = id + '|' + side; if (!cache.has(k)) { const m = MOTIONS[id] || MOTIONS.caminata; cache.set(k, side === 'L' ? mirrorMotion(m) : m); } return cache.get(k); };
export const staticFrame = (id, t = 0.35, opts = {}) => { try { return renderMotionFrame(motionFor(id, 'R'), t, { ...opts, guides: false }); } catch { return ''; } };
export function mountFigure(el, id, { side = 'R', speed = 1, ghost = false, fps = 30 } = {}) {
  const m = motionFor(id, side === 'L' ? 'L' : 'R'); let raf = 0, last = 0, t0 = performance.now(), paused = false, off = 0; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = (t) => { try { el.innerHTML = renderMotionFrame(m, t, { ghost }); } catch { /* frame inválido */ } };
  const loop = (now) => { if (!el.isConnected) return; raf = requestAnimationFrame(loop); if (paused || now - last < 1000 / fps) return; last = now; const per = (m.dur * 1000) / Math.max(0.3, speed); draw(((now - t0 + off) % per) / per); };
  if (reduce) draw(0.4); else raf = requestAnimationFrame(loop);
  return { stop: () => cancelAnimationFrame(raf), pause: (p = true) => { if (p && !paused) off += performance.now() - t0; if (!p && paused) t0 = performance.now(); paused = p; } };
}
