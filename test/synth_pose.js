// Generador de landmarks SINTÉTICOS (33 puntos MediaPipe) para probar engine/formcheck.js sin video.
// Esqueleto 2D simple; todo en coordenadas normalizadas (y hacia abajo). Ruido determinista (seed).
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const blank = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.5 }));
const set = (lm, i, p, v = 0.95) => { lm[i] = { x: p[0], y: p[1], z: 0, visibility: v }; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const polar = (len, deg) => [len * Math.sin(deg * Math.PI / 180), -len * Math.cos(deg * Math.PI / 180)]; // 0 = arriba, + = adelante (+x)
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (1 - Math.cos(Math.PI * clamp01(t))) / 2;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
// Dos eslabones: devuelve la rodilla/codo entre P0 y P1 con longitudes a, b; pick(c1,c2) elige solución.
function twoLink(p0, p1, a, b, pick) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; let d = Math.hypot(dx, dy); const dd = Math.min(d, a + b - 1e-6);
  const x = (a * a - b * b + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, a * a - x * x));
  const ux = dx / d, uy = dy / d; const c1 = [p0[0] + ux * x - uy * h, p0[1] + uy * x + ux * h], c2 = [p0[0] + ux * x + uy * h, p0[1] + uy * x - ux * h];
  return pick(c1, c2);
}
function jitter(frames, seed, amp = 0.004) { const r = rng(seed); for (const f of frames) for (const p of f) { p.x += (r() - 0.5) * 2 * amp; p.y += (r() - 0.5) * 2 * amp; } return frames; }
// Copia el cuerpo "cercano" al lado lejano con visibilidad menor.
function mirrorSides(lm, near) { const far = near === 'left' ? 'right' : 'left'; for (const [l, r] of [[11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32], [7, 8]]) { const n = near === 'left' ? l : r, f = near === 'left' ? r : l; lm[f] = { ...lm[n], x: lm[n].x + 0.006, visibility: 0.35 }; } void far; }

// ---------- flexión lateral: cuerpo mirando a la derecha ----------
// opts: bottomH (altura del hombro abajo; 0.135 buena, 0.185 poca profundidad), sag (+ cadera caída, - cadera alta), headDrop, reps, fps
export function pushupFrames({ reps = 6, fps = 10, bottomH = 0.135, topH = 0.2, sag = 0, headDrop = 0, near = 'right', seed = 3 } = {}) {
  const out = [], n = Math.round(fps * 2.4 * reps) + Math.round(fps), grd = 0.78, A = [0.12, grd], Lb = 0.58, W = [0.7, grd];
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) / fps / 2.4) % 1; // 0 arriba, .5 abajo
    const k = i < fps * 0.5 ? 0 : (ph < 0.5 ? ease(ph * 2) : ease(2 - ph * 2)); // 0 arriba .. 1 abajo
    const h = lerp(topH, bottomH, k);
    const S = [A[0] + Math.sqrt(Lb * Lb - h * h), grd - h];
    const lm = blank();
    const line = (t) => [S[0] + (A[0] - S[0]) * t, S[1] + (A[1] - S[1]) * t];
    const hip = add(line(0.34), [0, sag * Lb]), knee = add(line(0.68), [0, sag * Lb * 0.5]);
    const E = twoLink(S, W, 0.11, 0.1, (c1, c2) => (c1[0] < c2[0] ? c1 : c2)); // codo hacia atrás (los pies)
    const dir = [(S[0] - A[0]) / Lb, (S[1] - A[1]) / Lb];
    const ear = add(add(S, [dir[0] * 0.07, dir[1] * 0.07]), [0, headDrop * Lb]);
    set(lm, 0, add(ear, [0.04, 0.01])); set(lm, 12, S); set(lm, 14, E); set(lm, 16, W); set(lm, 24, hip); set(lm, 26, knee); set(lm, 28, A); set(lm, 8, ear);
    set(lm, 30, add(A, [-0.02, 0.01])); set(lm, 32, add(A, [0.03, 0.01]));
    mirrorSides(lm, 'right'); if (near === 'left') { /* mismo esqueleto, lado izquierdo como cercano */ const c = blank(); for (let j = 0; j < 33; j++) c[j] = { ...lm[j] }; for (const [l, r] of [[11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32], [7, 8]]) { c[l] = { ...lm[r], visibility: 0.95 }; c[r] = { ...lm[r], x: lm[r].x + 0.006, visibility: 0.35 }; } out.push(c); continue; }
    out.push(lm);
  }
  return jitter(out, seed);
}

// ---------- plancha lateral (cuerpo quieto) ----------
export function plankFrames({ seconds = 25, fps = 10, sag = 0, seed = 4 } = {}) {
  const out = [], grd = 0.8, A = [0.12, grd], S = [0.66, 0.66], W = [0.7, grd], E = [0.68, grd];
  const Lb = Math.hypot(S[0] - A[0], S[1] - A[1]);
  for (let i = 0; i < seconds * fps; i++) {
    const lm = blank(); const line = (t) => [S[0] + (A[0] - S[0]) * t, S[1] + (A[1] - S[1]) * t];
    set(lm, 12, S); set(lm, 14, E); set(lm, 16, W); set(lm, 24, add(line(0.34), [0, sag * Lb])); set(lm, 26, line(0.68)); set(lm, 28, A); set(lm, 8, add(S, [0.05, 0.03])); set(lm, 0, add(S, [0.09, 0.05]));
    set(lm, 30, add(A, [-0.02, 0.01])); set(lm, 32, add(A, [0.03, 0.01])); mirrorSides(lm, 'right'); out.push(lm);
  }
  return jitter(out, seed, 0.003);
}

// ---------- pierna lateral (compartido por sentadilla, salto): cuerpo mirando a la derecha ----------
function leg(A, shinDeg, kneeAng, leanDeg, heel = 0) {
  const K = add(A, polar(0.22, shinDeg)); const thighDeg = shinDeg - (180 - kneeAng);
  const H = add(K, polar(0.24, thighDeg)); const Sh = add(H, polar(0.28, leanDeg));
  return { A, K, H, Sh, heel: add(A, [-0.03, 0.03 - heel]), toe: add(A, [0.08, 0.03]), ear: add(Sh, [0.02, -0.06]), nose: add(Sh, [0.05, -0.08]) };
}
function legLm(L, elbowOff = [0.03, 0.15]) {
  const lm = blank(); set(lm, 0, L.nose); set(lm, 8, L.ear); set(lm, 12, L.Sh); set(lm, 14, add(L.Sh, elbowOff)); set(lm, 16, add(L.Sh, [0.1, 0.2]));
  set(lm, 24, L.H); set(lm, 26, L.K); set(lm, 28, L.A); set(lm, 30, L.heel); set(lm, 32, L.toe); mirrorSides(lm, 'right'); return lm;
}

// opts: kneeBottom (80 profunda / 140 poca), lean (inclinación torso abajo), heelLift (0..0.08)
export function squatFrames({ reps = 5, fps = 10, kneeBottom = 80, leanBottom = 35, heelLift = 0, seed = 5 } = {}) {
  const out = [], per = 3 * fps, n = per * reps + fps;
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) % per) / per; const k = i < fps * 0.5 ? 0 : (ph < 0.5 ? ease(ph * 2) : ease(2 - ph * 2));
    const knee = lerp(176, kneeBottom, k), lean = lerp(5, leanBottom, k), shin = lerp(2, 30, k);
    out.push(legLm(leg([0.5, 0.85], shin, knee, lean, heelLift * k), [0.03, 0.12]));
  }
  return jitter(out, seed);
}

// Sentadilla frontal. valgus: cuánto se juntan las rodillas al bajar (0..0.05). depth: 0..1 (1 = hasta el paralelo)
export function squatFrontFrames({ reps = 5, fps = 10, depth = 1, valgus = 0, seed = 6 } = {}) {
  const out = [], per = 3 * fps, n = per * reps + fps;
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) % per) / per; const k = i < fps * 0.5 ? 0 : (ph < 0.5 ? ease(ph * 2) : ease(2 - ph * 2)); const s = k * depth;
    const lm = blank(); const hy = 0.4 + 0.26 * s, ky = lerp(0.62, 0.66, s), ay = 0.86;
    const kx = 0.075 - valgus * s;
    for (const [sg, l, r] of [[-1, 11, 12], [1, 11, 12]]) void sg, void l, void r;
    const L = (idx, dx, y) => set(lm, idx, [0.5 + dx, y]);
    L(11, -0.1, hy - 0.27); L(12, 0.1, hy - 0.27); L(13, -0.12, hy - 0.12); L(14, 0.12, hy - 0.12); L(15, -0.1, hy - 0.02); L(16, 0.1, hy - 0.02);
    L(23, -0.06, hy); L(24, 0.06, hy); L(25, -kx, ky); L(26, kx, ky); L(27, -0.08, ay); L(28, 0.08, ay); L(29, -0.08, ay + 0.01); L(30, 0.08, ay + 0.01); L(31, -0.09, ay + 0.02); L(32, 0.09, ay + 0.02);
    L(0, 0, hy - 0.37); out.push(lm);
  }
  return jitter(out, seed, 0.003);
}

// ---------- puente de glúteo lateral ----------
// opts: topHip = ángulo hombro-cadera-rodilla arriba (175 bueno, 135 malo)
export function bridgeFrames({ reps = 8, fps = 10, topHip = 175, seed = 7 } = {}) {
  const out = [], per = 3 * fps, n = per * reps + fps; const S = [0.12, 0.78];
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) % per) / per; const k = i < fps * 0.5 ? 0 : (ph < 0.3 ? ease(ph / 0.3) : ph < 0.55 ? 1 : ease((1 - ph) / 0.45));
    const psi = lerp(110, topHip, k), rise = lerp(0.01, 0.15, k * (topHip - 100) / 75);
    const H = [S[0] + Math.sqrt(0.28 * 0.28 - rise * rise), S[1] - rise];
    const u = [(S[0] - H[0]) / 0.28, (S[1] - H[1]) / 0.28]; const th = psi * Math.PI / 180; const rot = (a) => [u[0] * Math.cos(a) - u[1] * Math.sin(a), u[0] * Math.sin(a) + u[1] * Math.cos(a)];
    let v = rot(th); const v2 = rot(-th); if (v2[1] < v[1]) v = v2; // la rodilla va hacia arriba
    const K = [H[0] + 0.24 * v[0], H[1] + 0.24 * v[1]]; const A = [K[0] + 0.1, Math.min(0.8, K[1] + 0.2)];
    const lm = blank(); set(lm, 0, [S[0] - 0.08, S[1] - 0.01]); set(lm, 12, S); set(lm, 14, [S[0] + 0.1, 0.79]); set(lm, 16, [S[0] + 0.2, 0.79]); set(lm, 24, H); set(lm, 26, K); set(lm, 28, A); set(lm, 30, add(A, [-0.02, 0.01])); set(lm, 32, add(A, [0.05, 0.01]));
    mirrorSides(lm, 'right'); out.push(lm);
  }
  return jitter(out, seed, 0.003);
}

// ---------- zancada lateral (mirando a la derecha) ----------
// opts: hipBottomY (profundidad: 0.6 buena, 0.46 poca), front (x del pie delantero), lean (torso)
export function lungeFrames({ reps = 5, fps = 10, hipBottomY = 0.6, front = 0.72, back = 0.2, leanBottom = 8, seed = 8 } = {}) {
  const out = [], per = 3 * fps, n = per * reps + fps;
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) % per) / per; const k = i < fps * 0.5 ? 0 : (ph < 0.5 ? ease(ph * 2) : ease(2 - ph * 2));
    const hx = (front + back) / 2 - 0.02, hy = lerp(0.4, hipBottomY, k); const H = [hx, hy];
    const F = [front, 0.85], B = [back, lerp(0.85, 0.83, k)];
    const kf = twoLink(H, F, 0.24, 0.22, (a, b) => (a[0] > b[0] ? a : b)); const kb = twoLink(H, B, 0.24, 0.22, (a, b) => (a[1] > b[1] ? a : b));
    const Sh = add(H, polar(0.28, lerp(3, leanBottom, k)));
    const lm = blank(); set(lm, 0, add(Sh, [0.04, -0.08])); set(lm, 12, Sh); set(lm, 24, H); set(lm, 26, kf); set(lm, 28, F); set(lm, 30, add(F, [-0.03, 0.03])); set(lm, 32, add(F, [0.07, 0.03]));
    set(lm, 23, H, 0.9); set(lm, 25, kb, 0.9); set(lm, 27, B, 0.9); set(lm, 29, add(B, [-0.03, 0.0]), 0.9); set(lm, 31, add(B, [0.05, 0.03]), 0.9); set(lm, 11, Sh, 0.9);
    set(lm, 14, add(Sh, [0.02, 0.14])); set(lm, 16, add(Sh, [0.05, 0.28]));
    out.push(lm);
  }
  return jitter(out, seed, 0.003);
}

// ---------- salto vertical lateral ----------
// landKnee: ángulo de rodilla al aterrizar (125 suave / 170 rígido); preKnee: ángulo antes del salto (100 / 170)
export function jumpFrames({ jumps = 3, fps = 15, preKnee = 105, landKnee = 125, rise = 0.12, seed = 9 } = {}) {
  const out = []; const seq = [];
  const hold = (n, f) => { for (let i = 0; i < n; i++) seq.push(f(i / Math.max(1, n - 1))); };
  hold(Math.round(fps * 1.2), () => ({ knee: 176, up: 0 }));
  for (let j = 0; j < jumps; j++) {
    hold(Math.round(fps * 0.5), (t) => ({ knee: lerp(176, preKnee, ease(t)), up: 0 }));
    hold(Math.round(fps * 0.2), (t) => ({ knee: lerp(preKnee, 172, t), up: 0 }));
    hold(Math.round(fps * 0.5), (t) => ({ knee: 172, up: rise * Math.sin(Math.PI * t) }));
    hold(Math.round(fps * 0.3), (t) => ({ knee: lerp(landKnee, 176, ease(t)), up: 0 })); // aterrizaje: ya "abajo" y se levanta
    hold(Math.round(fps * 1.0), () => ({ knee: 176, up: 0 }));
  }
  for (const s of seq) { const A = [0.5, 0.85 - s.up]; out.push(legLm(leg(A, s.knee < 150 ? 15 : 3, s.knee, s.knee < 150 ? 25 : 4))); }
  return jitter(out, seed, 0.003);
}

// ---------- sentadilla a una pierna frontal ----------
// opts: valgus (0..0.06), pelvisDrop (0..0.05), depth (0..1)
export function singleLegFrames({ reps = 4, fps = 10, depth = 1, valgus = 0, pelvisDrop = 0, seed = 10 } = {}) {
  const out = [], per = 3 * fps, n = per * reps + fps;
  for (let i = 0; i < n; i++) {
    const ph = i < fps * 0.5 ? 0 : ((i - fps * 0.5) % per) / per; const k = i < fps * 0.5 ? 0 : (ph < 0.5 ? ease(ph * 2) : ease(2 - ph * 2)); const s = k * depth;
    const hy = 0.4 + 0.2 * s; const lm = blank(); const L = (idx, x, y) => set(lm, idx, [x, y]);
    // pierna de apoyo = derecha (landmarks pares), x=0.56; la libre = izquierda x=0.44
    L(11, 0.4, hy - 0.27 + pelvisDrop * s * 2); L(12, 0.6, hy - 0.27); L(23, 0.44, hy + pelvisDrop * s); L(24, 0.56, hy);
    L(26, 0.56 - valgus * s, lerp(0.63, 0.69, s)); L(28, 0.56, 0.86); L(30, 0.56, 0.87); L(32, 0.57, 0.88);
    L(25, 0.44, hy + 0.2); L(27, 0.44, hy + 0.34); L(29, 0.44, hy + 0.35); L(31, 0.44, hy + 0.36);
    L(13, 0.38, hy - 0.12); L(14, 0.62, hy - 0.12); L(0, 0.5, hy - 0.37); out.push(lm);
  }
  return jitter(out, seed, 0.003);
}
