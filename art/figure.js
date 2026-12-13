// Renderizador SVG del muñeco (silueta humana de perfil) — Yo+. Solo strings; navegador y Node.
import { solveGround, samplePose, DIMS } from './rig.js';

export const VIEW = { w: 480, h: 360, groundY: 300, cx: 240, scale: 1.2 };

// ---------- color ----------
function hex2rgb(h) {
  h = String(h || '#000').trim();
  if (h[0] !== '#') return [128, 128, 128];
  if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function rgb2hex(c) { return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => v + (B[i] - v) * t)); }
const dark = (c, t) => mix(c, '#05060a', t);
const light = (c, t) => mix(c, '#ffffff', t);

// ---------- geometría ----------
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const pt = (p) => f1(p[0]) + ' ' + f1(p[1]);

// Catmull-Rom -> bezier. Puntos [x,y,corner?]
function smooth(pts, closed = true) {
  const n = pts.length;
  const g = (i) => pts[(i + n) % n];
  let d = 'M' + pt(pts[0]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = closed ? g(i - 1) : pts[Math.max(0, i - 1)];
    const p1 = g(i);
    const p2 = g(i + 1);
    const p3 = closed ? g(i + 2) : pts[Math.min(n - 1, i + 2)];
    const t1 = p1[2] ? [0, 0] : [(p2[0] - p0[0]) / 6, (p2[1] - p0[1]) / 6];
    const t2 = p2[2] ? [0, 0] : [(p3[0] - p1[0]) / 6, (p3[1] - p1[1]) / 6];
    d += 'C' + pt([p1[0] + t1[0], p1[1] + t1[1]]) + ' ' + pt([p2[0] - t2[0], p2[1] - t2[1]]) + ' ' + pt(p2);
  }
  return d + (closed ? 'Z' : '');
}

function profAt(prof, s) {
  if (s <= prof[0][0]) return prof[0][1];
  for (let i = 1; i < prof.length; i++) {
    if (s <= prof[i][0]) {
      const a = prof[i - 1], b = prof[i];
      let u = (s - a[0]) / (b[0] - a[0] || 1);
      u = u * u * (3 - 2 * u);
      return a[1] + (b[1] - a[1]) * u;
    }
  }
  return prof[prof.length - 1][1];
}

// Extremidad con volumen: A,B en px; prof = [[s, radio_cm]...]; sc px/cm
function limb(A, B, prof, sc, o = {}) {
  const s0 = o.s0 ?? 0, s1 = o.s1 ?? 1;
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const L = Math.hypot(dx, dy) || 1;
  const d = [dx / L, dy / L], n = [-d[1], d[0]];
  const N = 14;
  const left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const s = s0 + (s1 - s0) * (i / N);
    const r = profAt(prof, s) * sc;
    const c = [A[0] + dx * s, A[1] + dy * s];
    left.push([c[0] + n[0] * r, c[1] + n[1] * r]);
    right.push([c[0] - n[0] * r, c[1] - n[1] * r]);
  }
  const rE = profAt(prof, s1) * sc, rS = profAt(prof, s0) * sc;
  let p = 'M' + pt(left[0]);
  for (let i = 1; i <= N; i++) p += 'L' + pt(left[i]);
  p += (o.capB === 'flat') ? 'L' + pt(right[N]) : 'A' + f1(rE) + ' ' + f1(rE) + ' 0 0 0 ' + pt(right[N]);
  for (let i = N - 1; i >= 0; i--) p += 'L' + pt(right[i]);
  p += (o.capA === 'flat') ? 'Z' : 'A' + f1(rS) + ' ' + f1(rS) + ' 0 0 0 ' + pt(left[0]) + 'Z';
  return p;
}

const circ = (c, r, fill, extra = '') => `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

// ---------- paleta ----------
const DEFAULT_KIT = { shirt: '#FF7A1A', shorts: '#111111', socks: '#111111', boots: '#454b57', accent: '#FF7A1A', number: 10 };
const SKIN = '#E3AE8A', HAIR = '#2a1f1b';

let UID = 0;

function palette(opts, far) {
  const kit = Object.assign({}, DEFAULT_KIT, opts.kit || {});
  const skin = opts.skin || SKIN, hair = opts.hair || HAIR;
  const k = far ? 0.34 : 0;
  const m = (c) => (far ? dark(c, k) : c);
  return {
    kit, shirt: m(kit.shirt), shirtD: dark(m(kit.shirt), 0.18), shirtL: light(m(kit.shirt), 0.12),
    shorts: m(kit.shorts), shortsL: light(m(kit.shorts), 0.12), socks: m(kit.socks), accent: m(kit.accent),
    boots: m(kit.boots), bootsD: dark(m(kit.boots), 0.35), bootsL: light(m(kit.boots), 0.18),
    skin: far ? mix(skin, '#1a0f0c', 0.30) : skin, skinD: dark(far ? mix(skin, '#1a0f0c', 0.30) : skin, 0.16), hair,
  };
}

// ---------- partes ----------
const THIGH = [[0, 9.6], [0.35, 8.6], [0.8, 6.8], [1, 5.6]];
const CALF = [[0, 5.5], [0.25, 6.7], [0.55, 5.2], [0.85, 3.7], [1, 3.6]];
const SOCK = [[0, 5.9], [0.25, 7.0], [0.55, 5.5], [0.85, 4.0], [1, 3.9]];
const UARM = [[0, 5.4], [0.4, 5.5], [1, 4.0]];
const FARM = [[0, 4.1], [0.28, 4.5], [1, 3.0]];
const SHORTTUBE = [[0, 10.8], [0.6, 11.6], [1, 12.4]];
const SLEEVE = [[0, 7.0], [1, 7.8]];

function drawBoot(L, P, sc, W) {
  const ank = W(L.ankle);
  const th = L.footAng * Math.PI / 180;
  const f = [Math.sin(th), -Math.cos(th)];          // adelante (mundo, y arriba)
  const up = [Math.cos(th), Math.sin(th)];           // arriba del pie (mundo)
  const BS = 1.1;
  const T = (a, b, c) => { const q = W([L.ankle[0] + f[0] * a * BS + up[0] * b * BS, L.ankle[1] + f[1] * a * BS + up[1] * b * BS]); if (c) q.push(1); return q; };
  const upper = [
    T(-5.8, -3.6), T(-5.2, 0.6, 1), T(-4.2, 4.2), T(0.5, 5.0), T(3.8, 4.6), T(5.2, 2.2),
    T(8.0, -0.3), T(12.5, -2.0), T(16.8, -3.2), T(18.6, -4.4), T(18.8, -5.4, 1), T(-5.6, -5.4, 1),
  ];
  const upperD = smooth(upper, true);
  let s = '';
  // suela + tacos
  const sole = [T(-5.8, -5.0), T(18.9, -5.0), T(18.7, -6.4), T(15, -6.5), T(-5.5, -6.5)];
  s += path('M' + sole.map(pt).join('L') + 'Z', P.bootsD);
  for (const x of [-3.8, 0.2, 11.6, 16.2]) {
    const a = T(x - 1.1, -6.4), b = T(x + 1.1, -6.4), c = T(x + 0.7, -7.2), d = T(x - 0.7, -7.2);
    s += path('M' + [a, b, c, d].map(pt).join('L') + 'Z', P.bootsD);
  }
  s += path(upperD, P.boots);
  // brillo / franja lateral
  const stripe = [T(-2, 0.2), T(5.5, 1.2), T(11.2, -1.4), T(11.8, -2.4), T(5, -0.5), T(-2.4, -1.4)];
  s += path('M' + stripe.map(pt).join('L') + 'Z', P.bootsL, 'opacity=".75"');
  // lengüeta y cordones
  const tongue = [T(2.6, 4.2), T(6.6, 5.6), T(7.4, 4.6), T(4.8, 2.2)];
  s += path('M' + tongue.map(pt).join('L') + 'Z', P.bootsL);
  for (const x of [6.4, 8.6, 10.8]) {
    const a = T(x, -0.1 - (x - 6.4) * 0.28), b = T(x + 0.4, 1.9 - (x - 6.4) * 0.3);
    s += `<path d="M${pt(a)}L${pt(b)}" stroke="${P.bootsD}" stroke-width="${f1(0.8 * sc)}" stroke-linecap="round" fill="none"/>`;
  }
  // talón (contrafuerte)
  s += path(smooth([T(-5.8, -3.6), T(-5.2, 0.6, 1), T(-3.2, 3.8), T(-1.8, 0.2), T(-2.8, -4.0), T(-5.6, -5.4, 1)], true), P.bootsD, 'opacity=".55"');
  return s;
}

function drawHand(L, P, sc, W) {
  const A = L.arm;
  const a = W(A.wrist), b = W(A.hand);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1, d = [dx / len, dy / len], n = [-d[1], d[0]];
  let s = path(limb(a, b, [[0, 3.0], [0.45, 4.0], [1, 2.7]], sc), P.skin);
  // pulgar
  const t0 = [a[0] + d[0] * len * 0.35, a[1] + d[1] * len * 0.35];
  const t1 = [t0[0] + d[0] * 4.2 * sc + n[0] * 2.4 * sc, t0[1] + d[1] * 4.2 * sc + n[1] * 2.4 * sc];
  s += path(limb(t0, t1, [[0, 1.5], [1, 1.2]], sc), P.skin);
  return s;
}

// brazo completo (piel + manga). side: 'N'|'F'
function drawArm(L, P, sc, W, id) {
  const A = L.arm;
  const sh = W(A.shoulder), el = W(A.elbow), wr = W(A.wrist);
  let s = '';
  s += path(limb(el, wr, FARM, sc), P.skin);
  s += circ(el, 4.1 * sc, P.skin);
  s += drawHand(L, P, sc, W);
  s += path(limb(sh, el, UARM, sc, {}), P.skin);
  // sombra del bíceps
  // manga (≈48% del brazo) con borde acento
  s += path(limb(sh, el, SLEEVE, sc, { s0: 0, s1: 0.5, capA: 'round', capB: 'flat' }), P.shirt);
  s += circ(sh, 7.2 * sc, P.shirt);
  const cuffA = [sh[0] + (el[0] - sh[0]) * 0.46, sh[1] + (el[1] - sh[1]) * 0.46];
  const cuffB = [sh[0] + (el[0] - sh[0]) * 0.5, sh[1] + (el[1] - sh[1]) * 0.5];
  s += path(limb(cuffA, cuffB, [[0, 7.6], [1, 7.8]], sc, { capA: 'flat', capB: 'flat' }), P.shirtD, 'opacity=".35"');
  return s;
}

function drawLeg(L, P, sc, W, id, torsoFrame) {
  const hip = W(L.hip), kn = W(L.knee), an = W(L.ankle);
  let s = '';
  // muslo (piel) + rodilla
  s += path(limb(hip, kn, THIGH, sc), P.skin);
  s += circ(kn, 5.6 * sc, P.skin);
  // pantorrilla (piel) hasta la media
  s += path(limb(kn, an, CALF, sc), P.skin);
  // media larga (desde ~13% bajo la rodilla hasta el tobillo)
  s += path(limb(kn, an, SOCK, sc, { s0: 0.14, s1: 1, capA: 'flat' }), P.socks);
  // franjas acento en la caña
  const stripeA = limb(kn, an, SOCK, sc, { s0: 0.2, s1: 0.27, capA: 'flat', capB: 'flat' });
  const stripeB = limb(kn, an, SOCK, sc, { s0: 0.3, s1: 0.34, capA: 'flat', capB: 'flat' });
  s += path(stripeA, P.accent) + path(stripeB, P.accent);
  // tope elástico de la media
  s += path(limb(kn, an, SOCK, sc, { s0: 0.14, s1: 0.185, capA: 'flat', capB: 'flat' }), P.socks === P.accent ? P.shirtD : light(P.socks, 0.16));
  // sombra suave bajo la rodilla
  s += path(limb(kn, an, [[0, 2.2], [1, 1.2]], sc, { s0: 0.45, s1: 1, capA: 'flat', capB: 'flat' }), '#000', 'opacity=".07" transform="translate(' + f1(-1.4 * sc) + ' 0)"');
  s += drawBoot(L, P, sc, W);
  // pantaloneta (tubo suelto)
  const dx = kn[0] - hip[0], dy = kn[1] - hip[1];
  s += path(limb(hip, kn, SHORTTUBE, sc, { s0: 0, s1: 0.6, capB: 'flat' }), P.shorts);
  const e0 = [hip[0] + dx * 0.56, hip[1] + dy * 0.56], e1 = [hip[0] + dx * 0.6, hip[1] + dy * 0.6];
  s += path(limb(e0, e1, [[0, 12.0], [1, 12.4]], sc, { capA: 'flat', capB: 'flat' }), P.accent === P.shorts ? P.shortsL : P.accent, 'opacity=".9"');
  return s;
}

// torso + cuello + cabeza: marco local (u a lo largo del tronco, v hacia adelante)
function frameOf(origin, angDeg, W) {
  const a = angDeg * Math.PI / 180;
  const dir = [Math.sin(a), Math.cos(a)], nrm = [Math.cos(a), -Math.sin(a)];
  return (u, v, corner) => {
    const p = W([origin[0] + dir[0] * u + nrm[0] * v, origin[1] + dir[1] * u + nrm[1] * v]);
    if (corner) p.push(1);
    return p;
  };
}

function drawTorso(S, opts, sc, W, id, pal) {
  const J = S.joints;
  const T = frameOf(J.hip, J.trunkAng, W);
  const P = pal;
  let s = '';
  // pelvis / pantaloneta
  const pelvis = [T(15, -9.4), T(15.4, 9.6), T(7, 11.4), T(-3, 11), T(-9.5, 6.5), T(-10.5, -2.5), T(-7, -10), T(3, -11.2)];
  s += path(smooth(pelvis, true), P.shorts);
  const band = [T(15.2, -9.4), T(15.6, 9.6), T(13, 9.8), T(12.6, -9.8)];
  s += path('M' + band.map(pt).join('L') + 'Z', P.shortsL, 'opacity=".9"');
  // camiseta
  const shirt = [
    T(6, -11.4, 1), T(15, -10.2), T(27, -10.6), T(38, -11.6), T(46, -10.0), T(51.2, -6.6), T(52.5, -2.4),
    T(52.5, 3.4), T(49.2, 9.0), T(40, 13.0), T(29, 12.0), T(18, 10.8), T(6, 13.2, 1),
  ];
  s += path(smooth(shirt, true), `url(#${id}sh)`);
  // dobladillo
  const hem = [T(6, -11.4), T(6, 13.2), T(8.4, 13), T(8.4, -11.2)];
  s += path('M' + hem.map(pt).join('L') + 'Z', P.shirtD, 'opacity=".35"');
  // pliegue/sombra lateral
  s += path(smooth([T(10, -9.5), T(24, -8.0), T(38, -9.6), T(44, -9.8), T(36, -6.5), T(22, -5.0), T(10, -6.8)], true), P.shirtD, 'opacity=".22"');
  // cuello de la camiseta
  const col = [T(50.4, -4.6), T(52.9, -2.6), T(52.9, 4.0), T(51, 5.4), T(49.8, 1.4)];
  s += path(smooth(col, true), P.accent === P.shirt ? P.shirtD : P.accent, 'opacity=".95"');
  // número
  const num = String(P.kit.number ?? '').trim();
  if (num) {
    const c = T(31.5, 0.5);
    const rotDeg = J.trunkAng;
    s += `<text x="${f1(c[0])}" y="${f1(c[1])}" transform="rotate(${f1(rotDeg - 0)} ${f1(c[0])} ${f1(c[1])})" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${f1(10.5 * sc)}" text-anchor="middle" dominant-baseline="central" fill="#fff" opacity=".92">${num}</text>`;
  }
  return s;
}

function drawHead(S, sc, W, P) {
  const J = S.joints;
  const H = frameOf(J.head, 90 - 90 + J.headAng, W);    // u = eje cabeza (arriba), v = adelante
  // OJO: frameOf usa origen en mundo; el origen es el centro de la cabeza
  const skull = [
    H(10.6, -1.5), H(9.6, 4.2), H(6.2, 8.2), H(2.8, 9.4), H(1.4, 10.0, 1), H(0.4, 12.0), H(-1.1, 10.0, 1), H(-2.4, 9.2),
    H(-4.6, 9.6), H(-6.4, 8.0), H(-8.8, 6.4), H(-10.7, 3.2), H(-10.2, -2.6), H(-7.6, -7.4), H(-3, -10), H(3, -10.4), H(8, -8),
  ];
  let s = '';
  // cuello
  const nb = W([J.shoulder[0] - 0, J.shoulder[1]]);
  const hc = W(J.head);
  s += path(limb([nb[0], nb[1]], [hc[0], hc[1]], [[0, 4.9], [0.5, 4.1], [1, 4.4]], sc), P.skin);
  s += path(limb([nb[0], nb[1]], [hc[0], hc[1]], [[0, 4.9], [1, 4.9]], sc, { s0: 0.05, s1: 0.5, capA: 'flat', capB: 'flat' }), P.skinD, 'opacity=".45"');
  s += path(smooth(skull, true), P.skin);
  // mandíbula sombra sutil
  s += path(smooth([H(-4, -1), H(-9, 2), H(-10.5, -1), H(-7, -7), H(-3, -6)], true), P.skinD, 'opacity=".28"');
  // cabello corto
  const hair = [
    H(5.6, 8.0), H(9.9, 4.6), H(11.6, -1.0), H(10.4, -6.6), H(5.2, -10.8), H(-1.6, -10.9), H(-6.2, -8.4), H(-7.2, -5.6, 1),
    H(-3.0, -5.6), H(0.6, -4.6), H(2.8, -1.0), H(3.8, 3.4), H(4.8, 6.6),
  ];
  s += path(smooth(hair, true), P.hair);
  // oreja
  s += path(smooth([H(1.6, -2.4), H(0.4, -4.4), H(-2.2, -4.4), H(-3.2, -2.4), H(-2.0, -0.4), H(0.4, -0.4)], true), P.skinD);
  // ojo y ceja
  const e = H(3.6, 6.6);
  s += circ(e, 0.95 * sc, '#2a1a15');
  const b0 = H(5.7, 5.2), b1 = H(5.6, 8.6);
  s += `<path d="M${pt(b0)}L${pt(b1)}" stroke="${P.hair}" stroke-width="${f1(0.9 * sc)}" stroke-linecap="round"/>`;
  // boca
  const m0 = H(-4.2, 8.2), m1 = H(-4.4, 6.0);
  s += `<path d="M${pt(m0)}L${pt(m1)}" stroke="${dark(P.skin, 0.4)}" stroke-width="${f1(0.55 * sc)}" stroke-linecap="round" opacity=".7"/>`;
  return s;
}

// ---------- balón (diseño plano) ----------
function drawBall(ball, sc, W, id) {
  if (!ball) return '';
  const c = W([ball.x, ball.y]);
  const r = ball.r * sc;
  let s = '';
  // sombra suave en el suelo (más tenue y pequeña cuanto más alto)
  const g = W([ball.x, 0]);
  const hh = Math.max(0, ball.y - ball.r);
  const k = Math.max(0.35, 1 - hh / 160);
  s += `<ellipse cx="${f1(g[0])}" cy="${f1(g[1] + 1.5)}" rx="${f1(r * 0.95 * k)}" ry="${f1(r * 0.17 * k)}" fill="#000" opacity="${f1(0.22 * k)}"/>`;
  s += `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="#FFFFFF" stroke="#D9D9D9" stroke-width="${f1(Math.max(1, 0.07 * r))}" data-ball="1"/>`;
  return s;
}

// ---------- guías (estela / flecha / fantasma) ----------
const GC = '#FFB066';
function arrowHead(p, d, size, color, op) {
  const n = [-d[1], d[0]];
  const a = [p[0] - d[0] * size + n[0] * size * 0.55, p[1] - d[1] * size + n[1] * size * 0.55];
  const b = [p[0] - d[0] * size - n[0] * size * 0.55, p[1] - d[1] * size - n[1] * size * 0.55];
  return `<path d="M${pt(a)}L${pt(p)}L${pt(b)}" fill="none" stroke="${color}" stroke-width="${f1(size * 0.32)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
}
// Dibuja trayecto tenue (puntos W-px) + flecha si hay dirección clara.
function trailSVG(pts, sc, ballR = 0) {
  if (!pts || pts.length < 2) return '';
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (len < 14 * sc) return '';
  // con balón: la estela termina en el borde del balón y la flecha va delante de él
  let ext = null;
  if (ballR) {
    const q0 = pts[pts.length - 1];
    let k0 = pts.length - 2, ex = 0, ey = 0;
    while (k0 >= 0 && Math.hypot(ex, ey) < 6 * sc) { ex = q0[0] - pts[k0][0]; ey = q0[1] - pts[k0][1]; k0--; }
    const el = Math.hypot(ex, ey);
    if (el < 2) return '';
    ext = [ex / el, ey / el];
    pts = pts.slice();
    pts[pts.length - 1] = [q0[0] - ext[0] * ballR * 1.05, q0[1] - ext[1] * ballR * 1.05];
    if (pts.length > 2 && Math.hypot(pts[pts.length - 1][0] - pts[pts.length - 2][0], pts[pts.length - 1][1] - pts[pts.length - 2][1]) < 1) pts.splice(pts.length - 2, 1);
    pts.push(null);
    pts.pop();
    var tip = [q0[0] + ext[0] * ballR * 1.9, q0[1] + ext[1] * ballR * 1.9];
  }
  const d = 'M' + pts.map(pt).join('L');
  let s = `<path d="${d}" fill="none" stroke="${GC}" stroke-opacity=".5" stroke-width="${f1(1.7 * sc)}" stroke-dasharray="${f1(3.2 * sc)} ${f1(3.6 * sc)}" stroke-linecap="round" stroke-linejoin="round" data-guide="trail"/>`;
  // flecha en la punta: dirección media de los últimos tramos
  if (ballR) {
    s += `<g data-guide="arrow">${arrowHead(tip, ext, 5.2 * sc, GC, 0.8)}</g>`;
    return s;
  }
  const q = pts[pts.length - 1];
  let k = pts.length - 2, dx = 0, dy = 0;
  while (k >= 0 && Math.hypot(dx, dy) < 9 * sc) { dx = q[0] - pts[k][0]; dy = q[1] - pts[k][1]; k--; }
  const L = Math.hypot(dx, dy);
  if (L > 3) s += `<g data-guide="arrow">${arrowHead(q, [dx / L, dy / L], 5.2 * sc, GC, 0.7)}</g>`;
  return s;
}

const LIMBS = {
  toeN: (J) => J.N.toe, toeF: (J) => J.F.toe, handN: (J) => J.N.arm.hand, handF: (J) => J.F.arm.hand,
};
const GK = new WeakMap();
// pie/mano de mayor recorrido relativo a la cadera en el ciclo
function mainLimb(motion) {
  if (GK.has(motion)) return GK.get(motion);
  let best = 'toeN', bv = -1;
  for (const k of ['toeN', 'toeF']) {
    let lo = [1e9, 1e9], hi = [-1e9, -1e9];
    for (let i = 0; i < 24; i++) {
      const J = solveGround(samplePose(motion, i / 24)).joints; const p = LIMBS[k](J);
      const q = [p[0] - J.hip[0], p[1] - J.hip[1]];
      lo = [Math.min(lo[0], q[0]), Math.min(lo[1], q[1])]; hi = [Math.max(hi[0], q[0]), Math.max(hi[1], q[1])];
    }
    const v = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
    if (v > bv) { bv = v; best = k; }
  }
  GK.set(motion, best);
  return best;
}

// Datos de guías en cm: { pts:[[x,y]...], kind:'ball'|'limb', fwd?, jump? }
export function guideData(motion, tNorm, opts = {}) {
  const loop = motion.loop !== false;
  const span = opts.trailSpan ?? 0.2, N = 12;
  const tw = (t) => (loop ? t : Math.max(0, Math.min(1, t)));
  const now = solveGround(samplePose(motion, tw(tNorm)));
  const hasBall = (motion.keys || []).some((k) => k.pose && k.pose.ball);
  const pts = [];
  let kind = 'limb';
  const limb = LIMBS[mainLimb(motion)];
  for (let i = 0; i <= N; i++) {
    const S = solveGround(samplePose(motion, tw(tNorm - span + span * (i / N))));
    if (hasBall && S.ball) { kind = 'ball'; pts.push([S.ball.x, S.ball.y]); } else {
      const p = limb(S.joints);
      pts.push([p[0] - S.joints.hip[0] + now.joints.hip[0], p[1]]);
    }
  }
  // el balón puede "saltar" al cerrar el bucle: se conserva solo el tramo continuo final
  for (let i = pts.length - 1; i > 0; i--) {
    if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 45) { pts.splice(0, i); break; }
  }
  // tendencia vertical (saltos) y avance (carreras)
  const a = solveGround(samplePose(motion, tw(tNorm - 0.03))), b = solveGround(samplePose(motion, tw(tNorm + 0.03)));
  const dLift = b.joints.hip[1] - a.joints.hip[1];
  return { pts, kind, fwd: !!motion.scroll, jumpDir: (now.pose.lift || 0) > 8 && Math.abs(dLift) > 1.5 ? Math.sign(dLift) : 0, hip: now.joints.hip, head: now.joints.headTop };
}

function guidesSVG(g, sc, W) {
  if (!g) return '';
  let s = trailSVG(g.pts.map(W), sc, g.kind === 'ball' ? 11 * sc : 0);
  if (g.fwd) {
    const a = W([g.hip[0] + 38, 14]);
    s += `<g data-guide="arrow"><path d="M${pt([a[0] - 16 * sc, a[1]])}L${pt(a)}" stroke="${GC}" stroke-opacity=".55" stroke-width="${f1(1.7 * sc)}" stroke-linecap="round" fill="none"/>${arrowHead(a, [1, 0], 5.2 * sc, GC, 0.7)}</g>`;
  }
  if (g.jumpDir) {
    const a = W([g.hip[0] - 40, g.head[1] - 20 + (g.jumpDir > 0 ? 30 : 0)]);
    const d = [0, -g.jumpDir];
    s += `<g data-guide="arrow"><path d="M${pt([a[0], a[1] + g.jumpDir * 14 * sc])}L${pt(a)}" stroke="${GC}" stroke-opacity=".55" stroke-width="${f1(1.7 * sc)}" stroke-linecap="round" fill="none"/>${arrowHead(a, d, 5.2 * sc, GC, 0.7)}</g>`;
  }
  return s;
}

// ---------- utilería / suelo ----------
function propsBack(props, ctx) {
  const { sc, W, scrollX } = ctx;
  let s = '';
  for (const p of props || []) {
    const x = p.x ?? 0;
    switch (p.type) {
      case 'wall': {
        const a = W([x, 0]), w = (p.w ?? 14) * sc, h = (p.h ?? 220) * sc;
        s += `<rect x="${f1(a[0])}" y="${f1(a[1] - h)}" width="${f1(w)}" height="${f1(h)}" fill="url(#${ctx.id}wall)"/>`;
        s += `<rect x="${f1(a[0])}" y="${f1(a[1] - h)}" width="${f1(3 * sc * 0.5)}" height="${f1(h)}" fill="#fff" opacity=".12"/>`;
        for (let y = 20; y < (p.h ?? 220); y += 22) s += `<path d="M${f1(a[0])} ${f1(a[1] - y * sc)}H${f1(a[0] + w)}" stroke="#000" stroke-opacity=".08" stroke-width="1"/>`;
        break;
      }
      case 'wallTarget': {
        const a = W([x, p.h ?? 70]), r = (p.r ?? 28) * sc;
        for (let i = 3; i >= 1; i--) s += `<ellipse cx="${f1(a[0])}" cy="${f1(a[1])}" rx="${f1(r * i / 3 * 0.45)}" ry="${f1(r * i / 3)}" fill="${i % 2 ? '#FF7A1A' : '#fff'}" opacity=".9"/>`;
        break;
      }
      case 'goal': {
        const h = p.h ?? 200, dep = p.depth ?? 70;
        const a = W([x, 0]), top = W([x, h]), bt = W([x + dep, 0]), bb = W([x + dep, h * 0.9]);
        s += `<path d="M${pt(top)}L${pt(bb)}L${pt(bt)}L${pt(a)}Z" fill="#fff" opacity=".07"/>`;
        // red
        for (let i = 1; i < 8; i++) {
          const t = i / 8;
          const p1 = [top[0] + (bb[0] - top[0]) * t, top[1] + (bb[1] - top[1]) * t], p2 = [a[0] + (bt[0] - a[0]) * t, a[1]];
          s += `<path d="M${pt(p1)}L${pt(p2)}" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>`;
        }
        for (let i = 1; i < 6; i++) { const t = i / 6; const pa = [top[0] + (a[0] - top[0]) * 0, top[1] + (a[1] - top[1]) * t], pb = [bb[0] + (bt[0] - bb[0]) * 0, bb[1] + (bt[1] - bb[1]) * t]; s += `<path d="M${pt(pa)}L${pt(pb)}" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>`; }
        s += `<path d="M${pt(bt)}L${pt(bb)}L${pt(top)}" fill="none" stroke="#e8eaee" stroke-width="${f1(1.6 * sc)}" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
        s += `<path d="M${pt(a)}L${pt(top)}" fill="none" stroke="#fff" stroke-width="${f1(2.2 * sc)}" stroke-linecap="round"/>`;
        break;
      }
      case 'mat': {
        const w = p.w ?? 180, a = W([x, 0]);
        const w2 = w * sc, th = 4 * sc;
        s += `<rect x="${f1(a[0] - w2 / 2)}" y="${f1(a[1])}" width="${f1(w2)}" height="${f1(th)}" rx="${f1(th / 2)}" fill="${p.color || '#2f9e9a'}"/>`;
        s += `<rect x="${f1(a[0] - w2 / 2)}" y="${f1(a[1])}" width="${f1(w2)}" height="${f1(th * 0.4)}" rx="${f1(th / 3)}" fill="#fff" opacity=".22"/>`;
        break;
      }
      case 'bench': {
        const w = p.w ?? 60, h = p.h ?? 30, a = W([x, 0]);
        const w2 = w * sc, h2 = h * sc;
        s += `<rect x="${f1(a[0] - w2 / 2)}" y="${f1(a[1] - h2)}" width="${f1(w2)}" height="${f1(5 * sc)}" rx="${f1(2 * sc)}" fill="#8a6a4a"/>`;
        s += `<rect x="${f1(a[0] - w2 / 2 + 4 * sc)}" y="${f1(a[1] - h2 + 5 * sc)}" width="${f1(4 * sc)}" height="${f1(h2 - 5 * sc)}" fill="#5c4630"/>`;
        s += `<rect x="${f1(a[0] + w2 / 2 - 8 * sc)}" y="${f1(a[1] - h2 + 5 * sc)}" width="${f1(4 * sc)}" height="${f1(h2 - 5 * sc)}" fill="#5c4630"/>`;
        break;
      }
      case 'marks': {
        const xs = p.xs || (p.count ? Array.from({ length: p.count }, (_, i) => x + i * (p.spacing ?? 60)) : [x]);
        const period = (p.spacing ?? 60) * xs.length;
        for (const xx of xs) {
          let px = xx + scrollX;
          if (scrollX && period) px = ((px + 240) % (period + 360) + (period + 360)) % (period + 360) - 240;
          const a = W([px, 0]);
          if (p.kind === 'bottle') {
            s += `<rect x="${f1(a[0] - 3 * sc)}" y="${f1(a[1] - 20 * sc)}" width="${f1(6 * sc)}" height="${f1(20 * sc)}" rx="${f1(2 * sc)}" fill="${p.color || '#3aa6ff'}" opacity=".92"/><rect x="${f1(a[0] - 1.5 * sc)}" y="${f1(a[1] - 24 * sc)}" width="${f1(3 * sc)}" height="${f1(5 * sc)}" rx="1" fill="#e8eaee"/>`;
          } else {
            s += `<path d="M${f1(a[0] - 7 * sc)} ${f1(a[1])}L${f1(a[0])} ${f1(a[1] - 15 * sc)}L${f1(a[0] + 7 * sc)} ${f1(a[1])}Z" fill="${p.color || '#ffd23f'}"/><rect x="${f1(a[0] - 8.5 * sc)}" y="${f1(a[1] - 1.2 * sc)}" width="${f1(17 * sc)}" height="${f1(2.4 * sc)}" rx="1.2" fill="${dark(p.color || '#ffd23f', 0.18)}"/>`;
          }
        }
        break;
      }
      default: break;
    }
  }
  return s;
}

function propRope(props, S, ctx, phaseDefault) {
  const { sc, W } = ctx;
  let s = '';
  for (const p of props || []) {
    if (p.type !== 'rope') continue;
    const ph = ((p.phase ?? phaseDefault ?? 0) % 1 + 1) % 1;
    const Hh = W(S.joints.N.arm.hand), Hf = W(S.joints.F.arm.hand);
    const hx = (Hh[0] + Hf[0]) / 2, hy = (Hh[1] + Hf[1]) / 2;
    const ang = ph * Math.PI * 2;       // 0 = bajo los pies, 0.5 = sobre la cabeza
    const gx = W([S.joints.hip[0], 0]);
    // posición de la cuerda: y desde suelo (ph=0) hasta ~175cm (ph=.5)
    const yT = gx[1] - 2 - ((1 - Math.cos(ang)) / 2) * 172 * sc;
    const xT = hx + Math.sin(ang) * 28 * sc;
    const c1 = [hx + Math.sin(ang) * 40 * sc + 10 * sc, (hy + yT) / 2];
    const w = `stroke="#e9eef5" stroke-width="${f1(1.5 * sc)}" fill="none" stroke-linecap="round"`;
    s += `<path d="M${pt(Hf)}C${pt([c1[0] - 6 * sc, hy + (yT - hy) * 0.25])} ${pt([xT - 14 * sc, yT])} ${pt([xT, yT])}C${pt([xT + 16 * sc, yT])} ${pt([c1[0] + 12 * sc, hy + (yT - hy) * 0.25])} ${pt(Hh)}" ${w}/>`;
    s += circ(Hh, 2.2 * sc, '#ff7a1a') + circ(Hf, 2.2 * sc, '#ff7a1a');
  }
  return s;
}

function groundSVG(ctx, opts) {
  const { id } = ctx;
  const gy = VIEW.groundY;
  let s = `<rect x="0" y="${gy}" width="${VIEW.w}" height="${VIEW.h - gy}" fill="url(#${id}gr)"/>`;
  s += `<path d="M0 ${gy}H${VIEW.w}" stroke="#8791a5" stroke-opacity=".55" stroke-width="1.5"/>`;
  // marcas de suelo (se desplazan con scrollX)
  const period = opts.tickPeriod || 70;
  const off = ((ctx.scrollX % period) + period) % period;
  let t = '';
  for (let x = -period + off; x < VIEW.w / ctx.sc + period; x += period) {
    const px = VIEW.cx + (x - VIEW.w / ctx.sc / 2) * ctx.sc;
    t += `M${f1(px)} ${gy + 9}h${f1(14 * ctx.sc)}`;
  }
  s += `<path d="${t}" stroke="#8791a5" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>`;
  return s;
}

function shadowSVG(S, ctx) {
  const { sc, W, id } = ctx;
  const pts = [];
  const J = S.joints;
  pts.push(J.hip, J.shoulder, J.head);
  for (const k of ['N', 'F']) { pts.push(J[k].heel, J[k].toe, J[k].knee, J[k].arm.hand); }
  let lo = 1e9, hi = -1e9;
  for (const p of pts) {
    if (p[1] > 90 + (S.pose.lift || 0)) continue;       // solo lo que está cerca del suelo
    lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]);
  }
  if (lo > hi) { lo = J.hip[0] - 14; hi = J.hip[0] + 14; }
  const lift = S.pose.lift || 0;
  const cx = (lo + hi) / 2, rx = Math.max(24, (hi - lo) / 2 + 16) * (1 - Math.min(0.5, lift / 160));
  const c = W([cx, 0]);
  const op = Math.max(0.12, 0.42 - lift / 220);
  return `<ellipse cx="${f1(c[0])}" cy="${f1(c[1] + 1.5)}" rx="${f1(rx * sc)}" ry="${f1(rx * sc * 0.13)}" fill="url(#${id}shd)" opacity="${f1(op * 10) / 10 * 1}"/>`;
}

function defs(id, P, pose, S, sc, W) {
  const J = S.joints;
  const hipW = W(J.hip);
  const a = J.trunkAng * Math.PI / 180;
  const nrm = [Math.cos(a), -Math.sin(a)];
  const back = W([J.hip[0] - nrm[0] * 11, J.hip[1] - nrm[1] * 11]);
  const front = W([J.hip[0] + nrm[0] * 12, J.hip[1] + nrm[1] * 12]);
  void hipW;
  return `<defs>
<linearGradient id="${id}sh" gradientUnits="userSpaceOnUse" x1="${f1(back[0])}" y1="${f1(back[1])}" x2="${f1(front[0])}" y2="${f1(front[1])}"><stop offset="0" stop-color="${dark(P.shirt, 0.16)}"/><stop offset=".55" stop-color="${P.shirt}"/><stop offset="1" stop-color="${light(P.shirt, 0.14)}"/></linearGradient>
<radialGradient id="${id}shd" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8791a5" stop-opacity=".22"/><stop offset="1" stop-color="#8791a5" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a8497"/><stop offset="1" stop-color="#5b6577"/></linearGradient>
</defs>`;
}


// ---------- vista FRONTAL (opts.front / motion.view:'front', y a mitad de un giro con yaw) ----------
// Se deriva del mismo esqueleto: alturas (y) del perfil + desplazamientos laterales fijos. `abN/abF` (grados) abren la pierna
// hacia afuera y `aaN/aaF` abren el brazo (0 = colgando, 90 = horizontal, 170 = casi vertical arriba) rotando la cadena proyectada.
// El lado N queda a la izquierda de la pantalla (así al girar el perfil hacia la cámara el brazo/pierna cercanos van a la izquierda).
const D2R = Math.PI / 180;
const rotOut = (side, vy, deg) => [side * -vy * Math.sin(deg * D2R), vy * Math.cos(deg * D2R)];
function drawBootFront(c, P, sc, W) {
  // c = [x,y] del tobillo (cm); bota vista de frente: puntera redondeada y suela
  const a0 = W([c[0] - 5.4, c[1] - 1.5]), b0 = W([c[0] + 5.4, c[1] - 9.2]);
  const a = [Math.min(a0[0], b0[0]), Math.max(a0[1], b0[1])], b = [Math.max(a0[0], b0[0]), Math.min(a0[1], b0[1])]; // sin tamaños negativos en giros y vista frontal
  const w = b[0] - a[0], h = a[1] - b[1], cx = (a[0] + b[0]) / 2;
  let s = path(`M${f1(a[0])} ${f1(b[1] + h * 0.55)}Q${f1(a[0])} ${f1(b[1])} ${f1(cx)} ${f1(b[1])}Q${f1(b[0])} ${f1(b[1])} ${f1(b[0])} ${f1(b[1] + h * 0.55)}L${f1(b[0] + w * 0.06)} ${f1(a[1] - h * 0.25)}L${f1(a[0] - w * 0.06)} ${f1(a[1] - h * 0.25)}Z`, P.boots);
  s += `<rect x="${f1(a[0] - w * 0.08)}" y="${f1(a[1] - h * 0.28)}" width="${f1(w * 1.16)}" height="${f1(h * 0.28)}" rx="${f1(h * 0.1)}" fill="${P.bootsD}"/>`;
  s += path(`M${f1(a[0] + w * 0.22)} ${f1(b[1] + h * 0.5)}Q${f1(cx)} ${f1(b[1] + h * 0.3)} ${f1(b[0] - w * 0.22)} ${f1(b[1] + h * 0.5)}`, 'none', `stroke="${P.bootsL}" stroke-width="${f1(1.1 * sc)}" stroke-linecap="round" opacity=".8"`);
  return s;
}
function drawLegFront(L, P, sc, W) {
  const hip = W(L.hip), kn = W(L.knee), an = W(L.ankle);
  let s = path(limb(hip, kn, THIGH, sc), P.skin) + circ(kn, 5.4 * sc, P.skin) + path(limb(kn, an, CALF, sc), P.skin);
  s += path(limb(kn, an, SOCK, sc, { s0: 0.14, s1: 1, capA: 'flat' }), P.socks);
  s += path(limb(kn, an, SOCK, sc, { s0: 0.2, s1: 0.27, capA: 'flat', capB: 'flat' }), P.accent) + path(limb(kn, an, SOCK, sc, { s0: 0.3, s1: 0.34, capA: 'flat', capB: 'flat' }), P.accent);
  s += drawBootFront(L.ankle, P, sc, W);
  s += path(limb(hip, kn, SHORTTUBE, sc, { s0: 0, s1: 0.6, capB: 'flat' }), P.shorts);
  const dx = kn[0] - hip[0], dy = kn[1] - hip[1];
  s += path(limb([hip[0] + dx * 0.56, hip[1] + dy * 0.56], [hip[0] + dx * 0.6, hip[1] + dy * 0.6], [[0, 12.0], [1, 12.4]], sc, { capA: 'flat', capB: 'flat' }), P.accent === P.shorts ? P.shortsL : P.accent, 'opacity=".9"');
  return s;
}
function drawTorsoFront(cx, yh, ys, P, sc, W) {
  const k = Math.max(0.35, (ys - yh) / DIMS.trunk);
  const T = (x, u, corner) => { const p = W([cx + x, yh + u * k]); if (corner) p.push(1); return p; };
  let s = path(smooth([T(-13.6, 9), T(0, 8.4), T(13.6, 9), T(14.4, -2), T(11, -9.5), T(0, -6), T(-11, -9.5), T(-14.4, -2)], true), P.shorts);
  const shirt = [T(-5.2, 51.4, 1), T(-12.5, 50.2), T(-18.6, 47.4), T(-18.0, 41), T(-14.6, 33), T(-13.2, 22), T(-14.0, 6), T(0, 5.4), T(14.0, 6), T(13.2, 22), T(14.6, 33), T(18.0, 41), T(18.6, 47.4), T(12.5, 50.2), T(5.2, 51.4, 1), T(0, 46.5)];
  s += path(smooth(shirt, true), P.shirt);
  s += path(smooth([T(-14.0, 6), T(14.0, 6), T(14.0, 8.6), T(-14.0, 8.6)], true), P.shirtD, 'opacity=".35"');
  s += path(smooth([T(-12, 40), T(-3, 36), T(-2, 12), T(-11, 14)], true), P.shirtD, 'opacity=".12"');
  s += path(smooth([T(-6.2, 51.8), T(0, 44.6), T(6.2, 51.8), T(3.4, 52.6), T(0, 49.6), T(-3.4, 52.6)], true), P.accent === P.shirt ? P.shirtD : P.accent, 'opacity=".95"');
  return s;
}
function drawHeadFront(hc, nb, P, sc, W) {
  const C = (x, y) => W([hc[0] + x, hc[1] + y]);
  let s = path(limb(W([hc[0], nb[1]]), W([hc[0], hc[1]]), [[0, 5.2], [1, 4.8]], sc), P.skin);
  s += circ(C(-9.5, -1), 2.1 * sc, P.skinD) + circ(C(9.5, -1), 2.1 * sc, P.skinD);
  s += path(smooth([C(0, 10.9), C(7.4, 8.4), C(9.6, 1.5), C(7.6, -5.8), C(3.6, -10.4), C(0, -11.2), C(-3.6, -10.4), C(-7.6, -5.8), C(-9.6, 1.5), C(-7.4, 8.4)], true), P.skin);
  s += path(smooth([C(-9.9, 3), C(-9.2, 8.2), C(-4.8, 11.6), C(0, 12.2), C(4.8, 11.6), C(9.2, 8.2), C(9.9, 3), C(8.2, 3.6), C(4.6, 7.6), C(0, 8.4), C(-4.6, 7.6), C(-8.2, 3.6)], true), P.hair);
  for (const sx of [-1, 1]) {
    s += circ(C(sx * 3.7, 1.2), 0.95 * sc, '#2a1a15');
    s += `<path d="M${pt(C(sx * 2.0, 3.6))}L${pt(C(sx * 5.6, 3.9))}" stroke="${P.hair}" stroke-width="${f1(0.9 * sc)}" stroke-linecap="round"/>`;
  }
  s += `<path d="M${pt(C(-2.4, -5.2))}Q${pt(C(0, -6.6))} ${pt(C(2.4, -5.2))}" stroke="${dark(P.skin, 0.4)}" stroke-width="${f1(0.6 * sc)}" stroke-linecap="round" fill="none" opacity=".75"/>`;
  return s;
}
function bodyFrontSVG(S, opts, ctx, noBall) {
  const { sc, W } = ctx;
  const J = S.joints, P = palette(opts, false), cx = J.hip[0];
  const proj = (side, key, root, rootX, deg) => {
    const L = J[key], v = (q) => rotOut(side, q[1] - root[1], deg);
    const o = (q) => { const r = v(q); return [rootX + r[0], root[1] + r[1]]; };
    return { L, o };
  };
  const legs = [['N', -1, S.pose.abN], ['F', 1, S.pose.abF]].map(([key, sd, ab]) => {
    const { L, o } = proj(sd, key, J.hip, cx + sd * 6.4, ab || 0);
    return { hip: [cx + sd * 6.4, J.hip[1]], knee: o(L.knee), ankle: o(L.ankle) };
  });
  const arms = [['N', -1, S.pose.aaN], ['F', 1, S.pose.aaF]].map(([key, sd, aa]) => {
    const { L, o } = proj(sd, key, J.shoulder, cx + sd * 16.4, aa || 0);
    const A = L.arm;
    return { arm: { shoulder: [cx + sd * 16.4, J.shoulder[1]], elbow: o(A.elbow), wrist: o(A.wrist), hand: o(A.hand) } };
  });
  let s = '';
  for (const l of legs) s += drawLegFront(l, P, sc, W);
  if (S.ball && !noBall) s += drawBall(S.ball, sc, W);
  if ((opts.props || []).some((p) => p.type === 'band')) {
    const a = W(legs[0].knee), b = W(legs[1].knee), m = (a[1] + b[1]) / 2;
    s += `<path d="M${pt([a[0] - 4 * sc, a[1]])}Q${pt([(a[0] + b[0]) / 2, m + 3 * sc])} ${pt([b[0] + 4 * sc, b[1]])}" stroke="#ef4b3f" stroke-width="${f1(3 * sc)}" stroke-linecap="round" fill="none" data-prop="band"/>`;
  }
  s += drawTorsoFront(cx, J.hip[1], J.shoulder[1], P, sc, W);
  for (const a of arms) s += drawArm(a, P, sc, W);
  s += drawHeadFront([cx, J.head[1]], J.shoulder, P, sc, W);
  return `<g data-front="1"${S.pose.yaw ? ` data-yaw="${f1(S.pose.yaw)}"` : ''}>${s}</g>`;
}

// ---------- API ----------
function bodySVG(S, opts, ctx, id) {
  const { sc, W } = ctx;
  const J = S.joints;
  const Pn = palette(opts, false), Pf = palette(opts, true);
  // yaw (opcional): giro del cuerpo sobre su eje vertical, se dibuja como compresión horizontal (con volteo > 90°)
  const yaw = S.pose.yaw || 0;
  let wrap = (x) => x;
  let flipped = false;
  if (yaw % 360 !== 0) {
    const c = Math.cos(yaw * Math.PI / 180);
    const sx = (c < 0 ? -1 : 1) * Math.max(0.4, Math.abs(c));
    flipped = sx < 0;
    const px = W(J.hip)[0];
    wrap = (x) => `<g transform="translate(${f1(px)} 0) scale(${f1(sx * 1000) / 1000} 1) translate(${f1(-px)} 0)" data-yaw="${f1(yaw)}">${x}</g>`;
  }
  // vista frontal: total (opts.front) o parcial a mitad de un giro (|cos(yaw)| bajo): fundido corto entre perfil y frente
  const fw = opts.front ? 1 : (yaw % 360 === 0 ? 0 : Math.max(0, Math.min(1, (0.5 - Math.abs(Math.cos(yaw * Math.PI / 180))) / 0.25)));
  if (fw >= 1) return { body: bodyFrontSVG(S, opts, ctx), defs: defs(id, Pn, null, S, sc, W) };
  let body = '';
  const PnT = flipped ? Object.assign({}, Pn, { kit: Object.assign({}, Pn.kit, { number: '' }) }) : Pn;
  let headSVG = drawHead(S, sc, W, Pn);
  const hy = S.pose.hyaw || 0;     // giro SOLO de la cabeza (mirar por encima del hombro): compresión horizontal con volteo > 90°
  if (hy % 360 !== 0) {
    const c = Math.cos(hy * Math.PI / 180), sx = (c < 0 ? -1 : 1) * Math.max(0.42, Math.abs(c)), nx = W(J.neck)[0];
    headSVG = `<g transform="translate(${f1(nx)} 0) scale(${f1(sx * 1000) / 1000} 1) translate(${f1(-nx)} 0)" data-hyaw="${f1(hy)}">${headSVG}</g>`;
  }
  body += wrap(drawArm(J.F, Pf, sc, W, id) + drawLeg(J.F, Pf, sc, W, id) + drawTorso(S, opts, sc, W, id, PnT) + headSVG);
  if (S.ball && !(fw > 0)) body += drawBall(S.ball, sc, W, id);
  body += wrap(drawLeg(J.N, Pn, sc, W, id) + drawArm(J.N, Pn, sc, W, id));
  if (fw > 0) body = `<g opacity="${f1((1 - fw) * 100) / 100}">${body}</g><g opacity="${f1(fw * 100) / 100}">${bodyFrontSVG(S, opts, ctx, true)}</g>${S.ball ? drawBall(S.ball, sc, W, id) : ''}`;
  return { body, defs: defs(id, Pn, null, S, sc, W) };
}

export function renderFigure(poseIn, opts = {}) {
  const id = opts.id || ('f' + (++UID).toString(36) + '_');
  const sc = VIEW.scale * (opts.scale || 1);
  const S = solveGround(poseIn || {});
  const W = (p) => [VIEW.cx + p[0] * sc + (opts.offsetX || 0) * sc, VIEW.groundY - p[1] * sc];
  const props = opts.props || [];
  const scrollX = opts.scrollX || 0;
  const ctx = { sc, W, id, scrollX };
  const hill = props.find((p) => p.type === 'hill');
  const ang = hill ? (hill.angle ?? 10) : 0;
  const showGround = opts.showGround !== false;
  const guides = opts.guides !== false;

  let body = '';
  if (opts.shadow !== false) body += shadowSVG(S, ctx);
  let defsStr = '';
  if (opts.ghostPose) {
    const gid = id + 'g_';
    const GS = solveGround(opts.ghostPose);
    const gb = bodySVG(GS, opts, ctx, gid);
    defsStr += gb.defs;
    body += `<g opacity=".25" data-ghost="1">${gb.body}</g>`;
  }
  const main = bodySVG(S, opts, ctx, id);
  defsStr += main.defs;
  if (guides && opts.guideData) body += guidesSVG(opts.guideData, sc, W);
  body += main.body;

  let scene = '';
  if (hill) {
    const gy = VIEW.groundY, cx = VIEW.cx;
    const L = 700, rad = ang * Math.PI / 180;
    const x1 = cx - L, y1 = gy + Math.tan(rad) * L, x2 = cx + L, y2 = gy - Math.tan(rad) * L;
    scene += `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}L${f1(x2)} ${VIEW.h + 400}L${f1(x1)} ${VIEW.h + 400}Z" fill="#8791a5" fill-opacity=".14"/>`;
    scene += `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" stroke="#8791a5" stroke-opacity=".6" stroke-width="1.5"/>`;
    scene += `<g transform="rotate(${-ang} ${VIEW.cx} ${VIEW.groundY})">${propsBack(props.filter((p) => p.type !== 'hill'), ctx)}${body}${propRope(props, S, ctx, opts.phase)}</g>`;
  } else {
    if (showGround) scene += groundSVG(ctx, opts);
    scene += propsBack(props, ctx) + body + propRope(props, S, ctx, opts.phase);
  }
  const bg = opts.bg ? `<rect width="${VIEW.w}" height="${VIEW.h}" fill="${opts.bg}"/>` : '';
  const size = opts.width ? ` width="${opts.width}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${opts.viewBox || `0 0 ${VIEW.w} ${VIEW.h}`}"${size} role="img" aria-label="${opts.label || 'Figura de entrenamiento'}">${bg}${defsStr}${scene}</svg>`;
}

// opts.guides (true): estela del balón/pie principal + flecha de dirección. opts.ghost (false): pose siguiente al 25 %.
export function renderMotionFrame(motion, tNorm, opts = {}) {
  const pose = samplePose(motion, tNorm);
  const o = Object.assign({}, opts);
  o.props = (motion.props || []).concat(opts.props || []);
  if (motion.view === 'front') o.front = true;
  if (motion.scroll) o.scrollX = -((((tNorm % 1) + 1) % 1) * (motion.scrollCycles || 2) * 70) + (opts.scrollX || 0);
  const rope = (motion.props || []).find((p) => p.type === 'rope');
  if (rope) o.phase = (((tNorm % 1) + 1) % 1) * (rope.turns || 1);
  if (opts.guides !== false) { o.guideData = guideData(motion, tNorm, opts); if (motion.view === 'front') o.guideData.pts = []; }
  if (opts.ghost) {
    const keys = (motion.keys || []).map((k) => k.t).sort((a, b) => a - b);
    const t0 = ((tNorm + (motion.phase || 0)) % 1 + 1) % 1;
    let nt = keys.find((t) => t > t0 + 0.04);
    if (nt === undefined) nt = 1 + (keys.find((t) => t > 0.04) ?? 0.1);
    nt = Math.min(nt, t0 + 0.3);
    o.ghostPose = samplePose(motion, nt - (motion.phase || 0));
  }
  return renderFigure(pose, o);
}

export default { renderFigure, renderMotionFrame, guideData, VIEW };
void DIMS;
