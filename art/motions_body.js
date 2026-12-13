// Animaciones de CUERPO (físico / mental) — Yo+. Contrato: art/RIG_SPEC.md
// Convenciones (ver rig.js): ángulos de brazo y pierna son relativos a la VERTICAL del cuerpo (antes de `rot`),
// NO al tronco. Con `rot`, el ángulo "mundo" de un miembro = ángulo - rot (0 = hacia el suelo, + = adelante).
// Pie plano en el suelo: aN = kN - hN + rot.
import { mirrorPose, NEUTRAL } from './rig.js';

const L = (h, k, a) => ({ hN: h, kN: k, aN: a === undefined ? k - h : a });
const R = (h, k, a) => ({ hF: h, kF: k, aF: a === undefined ? k - h : a });
const LL = (h, k, a) => Object.assign(L(h, k, a), R(h, k, a));
const A = (s, e) => ({ sN: s, eN: e });
const B = (s, e) => ({ sF: s, eF: e });
const AA = (s, e) => Object.assign(A(s, e), B(s, e));
const P = (...o) => Object.assign({}, ...o);
const K = (t, pose, ease) => (ease ? { t, pose, ease } : { t, pose });
const clone = (o) => JSON.parse(JSON.stringify(o));

// Construye keys de un ciclo simétrico: `half` = keys en t in [0,.5) (la 1ª en t=0); la 2ª mitad es el espejo (N<->F).
function cyc(half) {
  const keys = [];
  for (const [t, pose, ease] of half) keys.push(K(t, pose, ease));
  for (const [t, pose, ease] of half) keys.push(K(t + 0.5, mirrorPose(pose), ease));
  keys.push(K(1, clone(half[0][1]), half[0][2]));
  return keys;
}

// Medio ciclo de carrera/marcha: 4 subposes (t=0 contacto, .125 apoyo medio, .25 despegue, .375 vuelo/avance).
function runHalf(p) {
  const q = Object.assign({ tr: 8, hh: -6, hF: 30, hB: 25, kc: 20, kt: 45, kmid: 35, kr: 105, arm: 40, ae: 90, fl: 6, aTO: -35, aC: 0 }, p);
  const ah = (s) => Object.assign(A(-s, q.ae), B(s, q.ae));
  return [
    [0, P({ trunk: q.tr, head: q.hh, lift: 0 }, L(q.hF, q.kc, q.aC), R(-q.hB, q.kt, q.aTO), ah(q.arm))],
    [0.125, P({ trunk: q.tr, head: q.hh, lift: q.fl * 0.1 }, L(q.hF * 0.1, q.kmid, Math.min(28, q.kmid - q.hF * 0.1)), R(q.hF * 0.25, q.kr, -10), ah(q.arm * 0.5))],
    [0.25, P({ trunk: q.tr, head: q.hh, lift: q.fl * 0.7 }, L(-q.hB, q.kc * 0.6, q.aTO), R(q.hF * 0.85, q.kr * 0.5, 0), ah(0))],
    [0.375, P({ trunk: q.tr, head: q.hh, lift: q.fl }, L(-q.hB * 0.85, q.kt, q.aTO), R(q.hF, q.kc + 8, q.aC), ah(-q.arm * 0.6))],
  ];
}
// v = variación entre zancadas (la segunda es ~v más larga/enérgica): evita el ciclo "robótico"
function runCycle(p, v = 0.12) {
  const half = runHalf(p);
  const q = Object.assign({ hF: 30, hB: 25, kr: 105, arm: 40, fl: 6, tr: 8, kt: 45 }, p);
  const half2 = v ? runHalf(Object.assign({}, p, { hF: q.hF * (1 + v), hB: q.hB * (1 - v * 0.6), kr: Math.min(140, q.kr * (1 + v * 0.5)), arm: q.arm * (1 - v * 0.7), fl: q.fl * (1 + v * 1.4), tr: q.tr + v * 8, kt: q.kt * (1 + v * 0.4) })) : half;
  const keys = [];
  for (const [t, pose] of half) keys.push(K(t, pose));
  for (const [t, pose] of half2) keys.push(K(t + 0.5, mirrorPose(pose)));
  keys.push(K(1, clone(half[0][1])));
  return keys;
}
function lerpObj(a, b, u) {
  const o = {};
  for (const k of Object.keys(a)) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * u : a[k];
  return o;
}
// Secuencia de medios ciclos con nivel de intensidad 0..1 (solo 2 subposes por medio ciclo: contacto y vuelo)
function runSeq(slow, fast, levels) {
  const n = levels.length;
  const keys = [];
  for (let i = 0; i < n; i++) {
    const half = runHalf(lerpObj(slow, fast, levels[i]));
    const sel = [half[0], half[3]];
    sel.forEach(([dt, pose], j) => {
      const t = (i + (j === 0 ? 0 : 0.6)) / n;
      keys.push(K(t, i % 2 ? mirrorPose(pose) : pose));
    });
  }
  keys.push(K(1, clone(keys[0].pose)));
  return keys;
}
const mot = (id, dur, keys, extra) => Object.assign({ id, dur, loop: true, keys }, extra || {});

// ===== poses de apoyo reutilizables =====
const STAND = P(LL(0, 0, 0), AA(4, 12));
// plancha: rot r, brazo vertical (s=r)
const plank = (r, e = 0, o = {}) => P({ rot: r, trunk: 0, head: 0, hN: 0, kN: 0, aN: -8, hF: 0, kF: 0, aF: -8 }, AA(r, e), o);
// tendido boca arriba: rot -90 + th
const bridgeDown = P({ rot: -90, trunk: 0, head: 0 }, LL(55, 125, -20), AA(0, 0));
const bridgeUp = P({ rot: -112, trunk: 0, head: 4 }, LL(0, 107, -5), AA(-22, 0));
const seated = (o = {}) => P({ trunk: 2, head: 0 }, LL(90, 90, 0), AA(38, 12), o);
const seatBench = [{ type: 'bench', x: -2, w: 56, h: 38 }];

export const MOTIONS = {};
const add = (m) => { MOTIONS[m.id] = m; };

// ---------------- CARRERAS ----------------
{
  const crouch = P({ trunk: 58, head: -34, lift: 0 }, L(82, 96), R(48, 118, 15), AA(40, 8));
  const drive = (side) => P({ trunk: 40, head: -22 }, side ? mirrorPose(L(-30, 15, -40)) : {}, {});
  // salida: crouch → empuje → 3 apoyos (zancadas) → desaceleración corta a crouch
  const push = P({ trunk: 42, head: -26, lift: 4 }, L(60, 80, 0), R(-38, 5, -35), A(-55, 90), B(60, 90));
  const s1 = P({ trunk: 38, head: -24, lift: 8 }, L(10, 100, -10), R(55, 80, 0), A(55, 90), B(-60, 90));
  const s2 = P({ trunk: 34, head: -20, lift: 0 }, L(-30, 10, -35), R(45, 40, 5), A(-45, 90), B(50, 90));
  const s3 = P({ trunk: 28, head: -16, lift: 7 }, L(40, 90, 0), R(-25, 60, -30), A(40, 90), B(-45, 90));
  const s4 = P({ trunk: 22, head: -12, lift: 0 }, L(-20, 20, -30), R(32, 35, 5), A(-40, 88), B(45, 88));
  add(mot('sprint_salida', 3.0, [
    K(0, crouch), K(0.14, crouch), K(0.26, push, 'in'), K(0.38, s1, 'linear'), K(0.5, s2, 'linear'),
    K(0.62, s3, 'linear'), K(0.74, s4, 'linear'), K(0.88, P({ trunk: 30, head: -14 }, L(35, 70, -10), R(-5, 40, -15), AA(20, 80))), K(1, crouch),
  ], { scroll: 1 }));
}
add(mot('trote', 0.72, runCycle({ tr: 6, hh: -4, hF: 24, hB: 18, kc: 22, kt: 40, kmid: 38, kr: 100, arm: 32, ae: 90, fl: 3 }), { scroll: 1 }));
add(mot('skipping', 0.9, cyc([
  [0, P({ trunk: 2, head: 0, lift: 0 }, L(85, 100, 0), R(0, 4, -5), A(-35, 85), B(40, 85))],
  [0.125, P({ trunk: 2, head: 0, lift: 3 }, L(88, 95, 5), R(-4, 2, -35), A(-30, 85), B(35, 85))],
  [0.25, P({ trunk: 1, head: 0, lift: 0 }, L(40, 70, 0), R(-8, 6, -20), A(0, 85), B(5, 85))],
  [0.375, P({ trunk: 1, head: 0, lift: 0 }, L(5, 15, 0), R(-4, 8, -10), A(20, 85), B(-20, 85))],
]), { scroll: 1 }));
add(mot('talones_gluteo', 0.8, cyc([
  [0, P({ trunk: 6, head: -3, lift: 0 }, L(6, 12, 0), R(-8, 135, -40), A(30, 90), B(-25, 90))],
  [0.125, P({ trunk: 6, head: -3, lift: 3 }, L(2, 18, 0), R(-4, 140, -45), A(15, 90), B(-12, 90))],
  [0.25, P({ trunk: 6, head: -3, lift: 2 }, L(-6, 10, -20), R(10, 110, -30), A(0, 90), B(0, 90))],
  [0.375, P({ trunk: 6, head: -3, lift: 0 }, L(-12, 25, -25), R(15, 70, -10), A(-15, 90), B(15, 90))],
]), { scroll: 1 }));
add(mot('caminata', 1.1, runCycle({ tr: 3, hh: -2, hF: 22, hB: 16, kc: 3, kt: 18, kmid: 12, kr: 50, arm: 24, ae: 25, fl: 0, aTO: -12, aC: 10 }), { scroll: 1 }));
add(mot('carrera_progresiva', 4.0, runSeq(
  { tr: 4, hh: -3, hF: 20, hB: 15, kc: 18, kt: 35, kmid: 32, kr: 90, arm: 28, ae: 90, fl: 2 },
  { tr: 14, hh: -8, hF: 42, hB: 34, kc: 25, kt: 60, kmid: 45, kr: 125, arm: 55, ae: 90, fl: 14 },
  [0.0, 0.15, 0.3, 0.5, 0.75, 1.0, 0.75, 0.4]), { scroll: 1 }));
add(mot('cuesta_sprint', 0.75, runCycle({ tr: 24, hh: -16, hF: 52, hB: 28, kc: 55, kt: 60, kmid: 55, kr: 125, arm: 50, ae: 90, fl: 7 }), { scroll: 1, props: [{ type: 'hill', angle: 10 }] }));
add(mot('bounding', 1.05, runCycle({ tr: 10, hh: -6, hF: 55, hB: 40, kc: 15, kt: 25, kmid: 25, kr: 95, arm: 45, ae: 90, fl: 28 }), { scroll: 1 }));
{
  const run = runCycle({ tr: 14, hh: -8, hF: 34, hB: 26, kc: 25, kt: 50, kmid: 40, kr: 105, arm: 45, ae: 90, fl: 9 });
  // shuttle: 1 ciclo de carrera, frenada profunda (tronco atrás, cadera baja) y reaceleración
  const brake = P({ trunk: -8, head: 4, lift: 0 }, L(45, 40, 0), R(15, 105, 10), A(60, 70), B(-30, 80));
  const plant = P({ trunk: 20, head: -10, lift: 0 }, L(70, 85, 0), R(-10, 90, 5), A(50, 80), B(-40, 80));
  const out = P({ trunk: 38, head: -20, lift: 4 }, L(-35, 5, -35), R(50, 60, 0), A(55, 90), B(-60, 90));
  const keys = [];
  run.slice(0, 5).forEach((k) => keys.push(K(k.t * 0.5, k.pose)));
  keys.push(K(0.56, brake), K(0.68, plant), K(0.82, out), K(0.93, P({ trunk: 28, head: -14, lift: 6 }, L(30, 85, 0), R(-30, 20, -35), A(-40, 90), B(55, 90))));
  keys.push(K(1, clone(keys[0].pose)));
  add(mot('shuttle_cambio_direccion', 3.2, keys, { scroll: 1 }));
}

// ---------------- FUERZA INFERIOR ----------------
{
  const top = P({ trunk: 2, head: 0 }, LL(0, 0, 0), AA(4, 12));
  const mid = P({ trunk: 24, head: -14 }, LL(55, 62, 7), AA(50, 6));
  const bot = P({ trunk: 40, head: -26 }, LL(96, 105, 9), AA(82, 5));
  add(mot('sentadilla', 3.0, [K(0, top), K(0.28, mid), K(0.56, bot), K(0.64, bot), K(0.74, mid, 'out'), K(0.88, top, 'out'), K(1, top)]));
}
{
  const top = P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12));
  const bot = P({ trunk: 38, head: -24 }, LL(88, 98, 10), AA(-20, 15));
  const extend = P({ trunk: 0, head: 0, lift: 6 }, LL(0, 0, -45), AA(170, 5));
  const air = P({ trunk: 0, head: 0, lift: 30 }, LL(5, 14, -35), AA(155, 5));
  const land = P({ trunk: 20, head: -10, lift: 0 }, LL(60, 75, 12), AA(60, 20));
  const deep = P({ trunk: 38, head: -24 }, LL(85, 95, 10), AA(70, 10));
  add(mot('sentadilla_salto', 2.6, [K(0, top), K(0.3, bot, 'in'), K(0.4, extend, 'out'), K(0.5, air, 'out'), K(0.6, land, 'in'), K(0.68, deep, 'out'), K(0.86, top), K(1, top)]));
}
{
  const top = P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12));
  const dip = P({ trunk: 28, head: -16 }, LL(65, 78, 10), AA(-45, 10));
  const take = P({ trunk: 0, head: 0, lift: 8 }, LL(0, 0, -50), AA(165, 5));
  const apex = P({ trunk: 0, head: -2, lift: 34 }, LL(6, 20, -30), AA(160, 5));
  const touch = P({ trunk: 6, head: 0, lift: 2 }, LL(2, 4, -25), AA(100, 10));
  const absorb = P({ trunk: 32, head: -18, lift: 0 }, LL(72, 88, 12), AA(40, 15));
  add(mot('salto_vertical', 2.2, [K(0, top), K(0.2, dip, 'in'), K(0.3, take, 'out'), K(0.4, apex, 'out'), K(0.5, touch, 'in'), K(0.58, absorb, 'out'), K(0.82, top), K(1, top)]));
}
{
  const top = P({ trunk: 2, x: -25 }, LL(0, 0, 0), AA(4, 12));
  const dip = P({ trunk: 40, head: -24, x: -25 }, LL(70, 85, 12), AA(-65, 10));
  const take = P({ trunk: 26, head: -14, lift: 7, x: -15 }, LL(10, 6, -50), AA(150, 5));
  const air = P({ trunk: 20, head: -8, lift: 26, x: 8 }, LL(60, 50, -10), AA(140, 20));
  const reach = P({ trunk: 22, head: -10, lift: 16, x: 26 }, LL(75, 25, 5), AA(110, 25));
  const land = P({ trunk: 42, head: -26, lift: 0, x: 32 }, LL(85, 100, 12), AA(70, 20));
  add(mot('salto_largo', 2.6, [K(0, top), K(0.22, dip, 'in'), K(0.3, take, 'out'), K(0.4, air, 'out'), K(0.48, reach, 'linear'), K(0.56, land, 'in'), K(0.74, P({ trunk: 6, x: 32 }, LL(0, 0, 0), AA(4, 12))), K(0.92, top), K(1, top)]));
}
// vista frontal: el patinador salta de un pie al otro DE LADO (x = desplazamiento lateral); la 2ª mitad es el espejo (x invertido)
function skaterFront(id, dur, hold) {
  const half = [
    [0, P({ trunk: 14, x: -26, lift: 0 }, L(40, 62), R(0, 14, 0), A(0, 40), B(0, 40), { abN: -2, abF: 38, aaN: 62, aaF: 34 })],
    [hold, P({ trunk: 12, x: -24, lift: 0 }, L(30, 48), R(0, 20, 0), A(0, 40), B(0, 40), { abN: -2, abF: 40, aaN: 70, aaF: 28 })],
    [hold + 0.1, P({ trunk: 6, x: -8, lift: 22 }, L(4, 8, 0), R(0, 30, 0), A(0, 30), B(0, 30), { abN: 6, abF: 22, aaN: 40, aaF: 66 })],
    [hold + 0.2, P({ trunk: 14, x: 24, lift: 0 }, L(0, 70, 0), R(40, 62), A(0, 40), B(0, 40), { abN: -26, abF: -2, aaN: 34, aaF: 62 })],
  ];
  const keys = [];
  for (const [t, pose] of half) keys.push(K(t, pose));
  for (const [t, pose] of half) { const m = mirrorPose(pose); m.x = -pose.x; keys.push(K(t + 0.5, m)); }
  keys.push(K(1, clone(half[0][1])));
  return mot(id, dur, keys, { view: 'front' });
}
add(skaterFront('patinador_lateral', 1.4, 0.12));
add(skaterFront('skater_hop_lento', 4.0, 0.26));
add(mot('pogo', 0.4, cyc([
  [0, P({ trunk: 4, head: -2, lift: 0 }, LL(14, 30, 14), AA(22, 40))],
  [0.25, P({ trunk: 2, head: -2, lift: 19 }, LL(-2, 0, -58), AA(14, 30))],
])));
add(mot('lazo_basico', 0.5, [
  K(0, P({ trunk: 3, lift: 0 }, LL(3, 12, 6), AA(32, 78))),
  K(0.25, P({ trunk: 2, lift: 4 }, LL(0, 4, -30), AA(26, 85))),
  K(0.5, P({ trunk: 2, lift: 7 }, LL(0, 0, -34), AA(30, 72))),
  K(0.75, P({ trunk: 2, lift: 3 }, LL(2, 6, -20), AA(38, 68))),
  K(1, P({ trunk: 3, lift: 0 }, LL(3, 12, 6), AA(32, 78))),
], { props: [{ type: 'rope', cycles: 1 }] }));
add(mot('lazo_doble', 0.7, [
  K(0, P({ trunk: 4, lift: 0 }, LL(8, 22, 10), AA(34, 78))),
  K(0.2, P({ trunk: 2, lift: 8 }, LL(2, 8, -45), AA(24, 86))),
  K(0.4, P({ trunk: 2, lift: 26 }, LL(14, 40, -30), AA(30, 70))),
  K(0.6, P({ trunk: 2, lift: 22 }, LL(10, 32, -28), AA(40, 66))),
  K(0.8, P({ trunk: 5, lift: 4 }, LL(6, 20, -10), AA(36, 74))),
  K(1, P({ trunk: 4, lift: 0 }, LL(8, 22, 10), AA(34, 78))),
], { props: [{ type: 'rope', cycles: 2 }] }));
add(mot('salto_tijera', 1.7, cyc([
  [0, P({ trunk: 4, head: 0, lift: 0 }, LL(6, 12, 4), AA(6, 10))],
  [0.1, P({ trunk: 10, head: -2, lift: 0 }, LL(30, 48, 10), AA(-10, 20))],
  [0.2, P({ trunk: 2, head: -4, lift: 30 }, L(44, 24, -20), R(-36, 22, -40), A(158, 8), B(150, 8))],
  [0.32, P({ trunk: 4, head: -2, lift: 3 }, L(40, 52, 8), R(-34, 44, -28), A(150, 8), B(145, 8))],
  [0.42, P({ trunk: 2, head: 0, lift: 20 }, LL(2, 6, -30), AA(60, 10))],
])));
add(mot('tuck_jump_suave', 2.2, [
  K(0, P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12))),
  K(0.2, P({ trunk: 26, head: -14 }, LL(55, 68, 9), AA(-35, 12)), 'in'),
  K(0.3, P({ trunk: 2, lift: 10 }, LL(0, 0, -45), AA(150, 5)), 'out'),
  K(0.42, P({ trunk: 8, head: -4, lift: 30 }, LL(88, 105, 10), AA(70, 30)), 'out'),
  K(0.52, P({ trunk: 2, lift: 14 }, LL(10, 10, -25), AA(80, 15)), 'in'),
  K(0.6, P({ trunk: 30, head: -16, lift: 0 }, LL(65, 80, 10), AA(40, 20)), 'in'),
  K(0.82, P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12))),
  K(1, P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12))),
]));
{
  const stand = (x, lift) => P({ trunk: 2, x, lift }, LL(0, 0, 0), AA(4, 12));
  add(mot('saltos_cajon_bajo', 4.0, [
    K(0, stand(-48, 0)),
    K(0.14, P({ trunk: 30, head: -16, x: -48 }, LL(65, 80, 10), AA(-45, 10)), 'in'),
    K(0.22, P({ trunk: 8, head: -4, x: -36, lift: 18 }, LL(40, 55, -15), AA(130, 20)), 'out'),
    K(0.3, P({ trunk: 24, head: -12, x: -2, lift: 25 }, LL(75, 90, 12), AA(60, 20))),
    K(0.45, stand(0, 25)),
    K(0.62, P({ trunk: 10, head: -4, x: 28, lift: 6 }, LL(30, 30, -20), AA(60, 20)), 'in'),
    K(0.72, P({ trunk: 28, head: -14, x: 40, lift: 0 }, LL(60, 75, 10), AA(45, 15)), 'out'),
    K(0.85, stand(40, 0)),
    K(1, stand(-48, 0)),
  ], { props: [{ type: 'bench', x: 0, w: 46, h: 25 }] }));
}
add(mot('aterrizaje_controlado', 3.4, [
  K(0, P({ trunk: 2, x: -6, lift: 25 }, LL(0, 0, 0), AA(4, 12))),
  K(0.18, P({ trunk: 4, x: 4, lift: 25 }, L(14, 10, -4), R(-6, 4, -5), AA(20, 12))),
  K(0.34, P({ trunk: 6, x: 18, lift: 8 }, LL(8, 8, -20), AA(55, 14)), 'in'),
  K(0.42, P({ trunk: 34, head: -18, x: 22, lift: 0 }, LL(78, 92, 12), AA(65, 15)), 'out'),
  K(0.62, P({ trunk: 28, head: -14, x: 22 }, LL(70, 82, 10), AA(50, 15))),
  K(0.8, P({ trunk: 4, x: 22 }, LL(0, 0, 0), AA(4, 12))),
  K(0.92, P({ trunk: 2, x: 4, lift: 12 }, LL(0, 0, 0), AA(4, 12))),
  K(1, P({ trunk: 2, x: -6, lift: 25 }, LL(0, 0, 0), AA(4, 12))),
], { props: [{ type: 'bench', x: -8, w: 46, h: 25 }] }));
{
  const lungeBot = P({ trunk: 6, head: -2 }, L(76, 92, 16), R(-14, 98, -75), AA(20, 110));
  add(mot('zancada_caminando', 3.4, [
    K(0, P({ trunk: 2 }, LL(0, 0, 0), AA(20, 110))),
    K(0.18, P({ trunk: 4, lift: 0 }, L(38, 20, 0), R(-14, 8, -35), AA(20, 110))),
    K(0.38, lungeBot, 'in'),
    K(0.52, lungeBot),
    K(0.7, P({ trunk: 4 }, L(30, 30, 10), R(-8, 20, -30), AA(20, 110)), 'out'),
    K(0.86, P({ trunk: 2 }, L(10, 8, 0), R(-4, 6, -10), AA(20, 110))),
    K(1, P({ trunk: 2 }, LL(0, 0, 0), AA(20, 110))),
  ]));
}
{
  const top = P({ trunk: 8, head: -3 }, L(18, 14, -4), R(-45, 33, -80), AA(30, 100));
  const bot = P({ trunk: 18, head: -9 }, L(80, 95, 15), R(-35, 105, -80), AA(30, 100));
  add(mot('sentadilla_bulgara', 3.6, [K(0, top), K(0.45, bot), K(0.54, bot), K(0.68, P({ trunk: 12, head: -6 }, L(45, 52, 7), R(-40, 70, -80), AA(30, 100)), 'out'), K(0.84, top, 'out'), K(1, top)],
    { props: [{ type: 'bench', x: -58, w: 44, h: 45 }] }));
}
add(mot('elevacion_talones', 3.0, [
  K(0, P({ trunk: 2, head: 0 }, L(0, 0, 0), R(-8, 85, -30), A(60, 10), B(65, 10))),
  K(0.3, P({ trunk: 2, head: 0 }, L(0, 0, -55), R(-8, 85, -30), A(60, 10), B(65, 10)), 'out'),
  K(0.46, P({ trunk: 2, head: 0 }, L(0, 0, -55), R(-8, 85, -30), A(60, 10), B(65, 10))),
  K(0.9, P({ trunk: 2, head: 0 }, L(0, 0, 0), R(-8, 85, -30), A(60, 10), B(65, 10)), 'in'),
  K(1, P({ trunk: 2, head: 0 }, L(0, 0, 0), R(-8, 85, -30), A(60, 10), B(65, 10))),
], { props: [{ type: 'wall', x: 42 }] }));
{
  const wall = { type: 'wall', x: 46 };
  const mk = (h, k, a) => P({ trunk: 6, head: 0 }, L(h, k, a), R(0, 0, 0), A(78, 6), B(78, 6));
  add(mot('balanceo_piernas', 2.2, [K(0, mk(-28, 25, -20)), K(0.25, mk(10, 12, 0)), K(0.5, mk(48, 8, 4)), K(0.75, mk(10, 12, 0)), K(1, mk(-28, 25, -20))], { props: [wall] }));
}
add(mot('sentadilla_pared', 5.0, [
  K(0, P({ trunk: 0, head: 0 }, LL(0, 0, 0), AA(30, 90))),
  K(0.25, P({ trunk: 0, head: 0 }, LL(90, 90, 0), AA(30, 90)), 'inOut'),
  K(0.5, P({ trunk: 0, head: 0 }, LL(90, 90, 0), AA(36, 88))),
  K(0.75, P({ trunk: 0, head: 0 }, LL(90, 90, 0), AA(30, 90))),
  K(0.88, P({ trunk: 0, head: 0 }, LL(30, 35, 5), AA(30, 90)), 'out'),
  K(1, P({ trunk: 0, head: 0 }, LL(0, 0, 0), AA(30, 90))),
], { props: [{ type: 'wall', x: -14 }] }));
add(mot('paso_lateral_banda', 2.0, (() => {
  // vista frontal, semi-sentadilla con banda en las rodillas: la pierna lateral abre, la otra la sigue; luego al otro lado
  const w = (x, abN, abF) => P({ trunk: 20, head: -10, x }, L(58, 82), R(58, 82), AA(0, 90), { abN, abF, aaN: 24, aaF: 24 });
  const half = [[0, w(-14, 12, 12)], [0.14, w(-6, 12, 24)], [0.3, w(8, 14, 14)]];
  const keys = [];
  for (const [t, pose] of half) keys.push(K(t, pose));
  for (const [t, pose] of half) { const m = mirrorPose(pose); m.x = -pose.x; keys.push(K(t + 0.5, m)); }
  keys.push(K(1, clone(half[0][1])));
  return keys;
})(), { view: 'front', props: [{ type: 'band' }] }));

// ---------------- CORE / SUELO ----------------
add(mot('plancha', 4.0, [
  K(0, plank(77, 90, { trunk: 0, head: 0 })),
  K(0.25, plank(76.7, 90, { trunk: 0.7, head: -0.5 })),
  K(0.5, plank(76.4, 90, { trunk: 1.2, head: -1 })),
  K(0.75, plank(76.7, 90, { trunk: 0.7, head: -0.5 })),
  K(1, plank(77, 90, { trunk: 0, head: 0 })),
], { props: [{ type: 'mat', x: 0 }] }));
add(mot('plancha_lateral', 4.5, (() => {
  // vista casi frontal: cuerpo recto sobre el antebrazo; se hunde la cadera (hN/hF<0) y se vuelve a elevar
  const sp = (rot, h, ex = {}) => P({ rot, trunk: 0, head: 0, hN: h, kN: 0, aN: -8, hF: h, kF: 0, aF: -8 }, A(rot - 180, 4), B(rot, 90), ex);
  // rot ajustado para que los pies SIGAN en el suelo mientras la cadera baja (72.5) o sube (87.5)
  return [K(0, sp(84, 0)), K(0.28, sp(72.5, -18), 'inOut'), K(0.4, sp(72.5, -18)), K(0.66, sp(87.5, 6, { head: -3 }), 'inOut'), K(0.8, sp(87.5, 6, { head: -3 })), K(1, sp(84, 0))];
})(), { props: [{ type: 'mat', x: 0 }] }));
{
  const up = plank(68, 2, { aN: -10, aF: -10 });
  const down = plank(81, 130, { trunk: 0, head: -4, sN: 21, sF: 21, eN: 130, eF: 130 });
  add(mot('flexion', 3.4, [K(0, up), K(0.5, down), K(0.58, down), K(0.88, up, 'out'), K(1, up)], { props: [{ type: 'mat', x: 0 }] }));
}
add(mot('puente_gluteo', 4.8, [
  K(0, bridgeDown), K(0.26, bridgeUp, 'out'), K(0.64, bridgeUp), K(0.72, P({}, bridgeUp, { rot: -113 })), K(0.92, bridgeDown, 'inOut'), K(1, bridgeDown),
], { props: [{ type: 'mat', x: 0 }] }));
{
  const tab = (nA, nL, fA, fL) => P({ rot: -90, trunk: 0, head: 0 }, { hN: 90, kN: 90, aN: -90 + 90 - 90 + 0, hF: 90, kF: 90, aF: 0 });
  // tabletop: muslo vertical (h=90), tibia horizontal (k=90); brazos arriba (s=90)
  const base = P({ rot: -90, trunk: 0, head: 0 }, { hN: 90, kN: 90, aN: 0, hF: 90, kF: 90, aF: 0, sN: 90, eN: 0, sF: 90, eF: 0 });
  const extNarmFleg = P(base, { sN: 178, eN: 0, hF: 8, kF: 6, aF: 0 });
  const extFarmNleg = P(base, { sF: 178, eF: 0, hN: 8, kN: 6, aN: 0 });
  add(mot('dead_bug', 5.0, [K(0, base), K(0.22, extNarmFleg), K(0.28, extNarmFleg), K(0.5, base), K(0.72, extFarmNleg), K(0.78, extFarmNleg), K(1, base)], { props: [{ type: 'mat', x: 0 }] }));
}
{
  const r = 80;
  const base = P({ rot: r, trunk: 0, head: -4 }, { hN: r, kN: 90, aN: -90, hF: r, kF: 90, aF: -90, sN: r, eN: 0, sF: r, eF: 0 });
  const a1 = P(base, { sN: r + 90, eN: 0, hF: -10, kF: 0, aF: -10 });
  const a2 = P(base, { sF: r + 90, eF: 0, hN: -10, kN: 0, aN: -10 });
  add(mot('bird_dog', 5.0, [K(0, base), K(0.2, a1), K(0.32, a1), K(0.5, base), K(0.7, a2), K(0.82, a2), K(1, base)], { props: [{ type: 'mat', x: 0 }] }));
}
{
  const k = (phi, a, e) => P({ rot: 0, trunk: phi, head: -phi * 0.4 }, { hN: -phi, kN: 90 - phi, aN: -90, hF: -phi, kF: 90 - phi, aF: -90 }, AA(a, e));
  add(mot('nordic', 6.5, [K(0, k(0, 30, 90)), K(0.12, k(8, 40, 80)), K(0.55, k(62, 75, 40), 'in'), K(0.68, k(76, 40, 120)), K(0.8, k(70, 40, 115), 'out'), K(0.92, k(15, 55, 70)), K(1, k(0, 30, 90))], { props: [{ type: 'mat', x: 0 }] }));
}
{
  const hp = (side) => plank(68, 2, { aN: -10, aF: -10 });
  const base = hp();
  const tapN = P(base, { sN: 108, eN: 150 });
  const tapF = P(base, { sF: 108, eF: 150 });
  add(mot('plancha_hombros', 3.2, [K(0, base), K(0.2, tapN), K(0.3, tapN), K(0.5, base), K(0.7, tapF), K(0.8, tapF), K(1, base)], { props: [{ type: 'mat', x: 0 }] }));
}
add(mot('copenhague', 4.5, (() => {
  // pierna de arriba apoyada en el banco; la de abajo sube a tocarla (aductores) con la cadera elevada
  const c = (rot, hF, kF, aF, h = 0) => P({ rot, trunk: 0, head: 0 }, { hN: h, kN: 0, aN: -8, hF, kF, aF, sN: -rot + 12, eN: 4, sF: rot, eF: 90 });
  return [K(0, c(92, -4, 70, -30, -8)), K(0.3, c(96, 4, 40, -20, 0), 'inOut'), K(0.48, c(98, 10, 2, -8, 4)), K(0.64, c(98, 10, 2, -8, 4)), K(0.84, c(94, -2, 50, -24, -4), 'inOut'), K(1, c(92, -4, 70, -30, -8))];
})(), { props: [{ type: 'bench', x: -88, w: 40, h: 40 }, { type: 'mat', x: 0 }] }));
{
  const up = P({ rot: -112, trunk: 0, head: 4 }, { hN: 0, kN: 107, aN: -5, hF: 0, kF: 0, aF: 0, sN: -22, eN: 0, sF: -22, eF: 0 });
  const dn = P({ rot: -108, trunk: 0, head: 4 }, { hN: 0, kN: 100, aN: -8, hF: -2, kF: 0, aF: 0, sN: -20, eN: 0, sF: -20, eF: 0 });
  add(mot('puente_isometrico', 4.0, [K(0, up), K(0.25, P({}, up, { rot: -110 })), K(0.5, dn), K(0.75, P({}, up, { rot: -110 })), K(1, up)], { props: [{ type: 'mat', x: 0 }] }));
}
add(mot('mountain_climbers', 1.2, cyc([
  [0, P(plank(68, 2), { hN: 62, kN: 85, aN: -20, hF: 0, kF: 0, aF: -10 })],
  [0.2, P(plank(68, 2), { hN: 40, kN: 55, aN: -20, hF: 12, kF: 20, aF: -10 })],
  [0.35, P(plank(68, 2), { hN: 10, kN: 15, aN: -10, hF: 40, kF: 55, aF: -20 })],
]), { props: [{ type: 'mat', x: 0 }] }));
{
  const st = P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12));
  const sq = P({ trunk: 50, head: -30 }, LL(105, 135, 30), AA(8, 8));
  const pl = plank(68, 2, { aN: -10, aF: -10 });
  add(mot('burpee_suave', 5.5, [
    K(0, st), K(0.16, sq), K(0.3, P(pl, { hN: 60, kN: 60, hF: 60, kF: 60, aN: -20, aF: -20 })), K(0.42, pl), K(0.52, pl),
    K(0.64, sq), K(0.8, P({ trunk: 4 }, LL(0, 0, 0), AA(170, 5))), K(1, st),
  ], { props: [{ type: 'mat', x: 0 }] }));
}
add(mot('jumping_jacks', 0.9, (() => {
  // vista frontal: ab = apertura de piernas, aa = apertura de brazos (0 colgando, 90 horizontal, 170 sobre la cabeza)
  const j = (lift, ab, aa) => P({ trunk: 0, lift }, LL(0, 0, 0), AA(0, 6), { abN: ab, abF: ab, aaN: aa, aaF: aa });
  return [K(0, j(0, 3, 4)), K(0.25, j(10, 9, 95)), K(0.5, j(0, 16, 166)), K(0.75, j(10, 9, 95)), K(1, j(0, 3, 4))];
})(), { view: 'front', phase: 0.0 }));
add(mot('escalera_pies', 0.8, cyc([
  [0, P({ trunk: 14, head: -8, lift: 0 }, L(40, 70, 5), R(0, 6, -5), A(-30, 90), B(35, 90))],
  [0.12, P({ trunk: 14, head: -8, lift: 3 }, L(22, 50, 0), R(-4, 14, -25), A(-12, 90), B(15, 90))],
  [0.25, P({ trunk: 14, head: -8, lift: 0 }, L(6, 12, -5), R(14, 40, -10), A(8, 90), B(-8, 90))],
  [0.38, P({ trunk: 14, head: -8, lift: 3 }, L(-4, 14, -25), R(22, 55, 0), A(25, 90), B(-25, 90))],
]), { props: [{ type: 'marks', kind: 'ladder' }] }));

// ---------------- MOVILIDAD / ESTIRAMIENTOS ----------------
add(mot('estiramiento_cuadriceps', 8.0, [
  K(0, P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12))),
  K(0.2, P({ trunk: 2 }, L(-8, 140, -30), R(0, 0, 0), A(-18, 8), B(55, 25))),
  K(0.4, P({ trunk: 3, head: 0 }, L(-14, 152, -40), R(0, 0, 0), A(-22, 5), B(55, 25))),
  K(0.75, P({ trunk: 3 }, L(-16, 153, -40), R(0, 0, 0), A(-22, 5), B(52, 25))),
  K(0.9, P({ trunk: 2 }, L(-8, 140, -30), R(0, 0, 0), A(-18, 8), B(55, 25))),
  K(1, P({ trunk: 2 }, LL(0, 0, 0), AA(4, 12))),
]));
add(mot('estiramiento_isquios', 8.0, (() => {
  // sentado en el borde del banco: pierna cercana estirada (talón al suelo, puntera arriba), tronco se pliega hacia el pie
  const base = (tr, ar) => P({ trunk: tr, head: tr * -0.4 }, L(66, 0, 18), R(90, 90, 0), A(ar, 5), B(ar - 4, 5));
  return [K(0, base(4, 15)), K(0.3, base(30, 28), 'inOut'), K(0.5, base(50, 34)), K(0.75, base(52, 35)), K(0.92, base(10, 18)), K(1, base(4, 15))];
})(), { props: seatBench }));
add(mot('movilidad_cadera_90_90', 6.0, (() => {
  // sentado en banco: las rodillas caen alternas hacia un lado y otro (en perfil: sube/baja la rodilla) con tronco erguido
  const s = (h1, h2, tr) => P({ trunk: tr, head: 0 }, L(h1, h1, 0), R(h2, h2, 0), A(10, 40), B(5, 45));
  return [K(0, s(100, 82, 4)), K(0.25, s(92, 90, 8)), K(0.5, s(82, 100, 4)), K(0.75, s(92, 90, 8)), K(1, s(100, 82, 4))];
})(), { props: seatBench }));
add(mot('circulos_cadera', 4.0, (() => {
  // manos en la cadera; la pelvis dibuja un círculo (cadera adelante / tronco atrás, y al revés)
  const c = (x, tr, k) => P({ trunk: tr, head: 0, x }, LL(k, k * 1.4, 0), AA(-25, 115));
  return [K(0, c(6, -7, 3)), K(0.25, c(0, 0, 8)), K(0.5, c(-6, 7, 3)), K(0.75, c(0, 0, 0)), K(1, c(6, -7, 3))];
})()));
add(mot('equilibrio_unipodal', 4.0, (() => {
  const e = (tr, sn, sf, x) => P({ trunk: tr, head: 0, x }, L(0, 0, 0), R(70, 85, 0), A(sn, 5), B(sf, 5));
  return [K(0, e(2, 60, -50, 0)), K(0.25, e(4, 70, -40, 1.5)), K(0.5, e(2, 55, -55, 0)), K(0.75, e(0, 65, -45, -1.5)), K(1, e(2, 60, -50, 0))];
})()));
add(mot('gato_camello', 5.0, (() => {
  const r = 80;
  const q = (tr, hd) => P({ rot: r, trunk: tr, head: hd }, { hN: r, kN: 90, aN: -90, hF: r, kF: 90, aF: -90, sN: r, eN: 0, sF: r, eF: 0 });
  return [K(0, q(0, 0)), K(0.25, q(-16, -22)), K(0.5, q(0, 0)), K(0.75, q(16, 20)), K(1, q(0, 0))];
})(), { props: [{ type: 'mat', x: 0 }] }));
add(mot('rotacion_toracica', 5.0, (() => {
  const r = 80;
  const base = { hN: r, kN: 90, aN: -90, hF: r, kF: 90, aF: -90 };
  const q = (tr, sn, en, hd) => P({ rot: r, trunk: tr, head: hd }, base, { sN: sn, eN: en, sF: r, eF: 0 });
  return [K(0, q(0, 150, 100, -6)), K(0.28, q(-6, r + 175, 10, -20)), K(0.5, q(-6, r + 178, 6, -22)), K(0.8, q(0, 150, 100, -6)), K(1, q(0, 150, 100, -6))];
})(), { props: [{ type: 'mat', x: 0 }] }));

// ---------------- SENTADO / MENTAL ----------------
{
  // respiración cuadrada 16 s: inhalar 4, sostener 4, exhalar 4, sostener 4
  const b = (tr, sh, hd) => P({ trunk: tr, head: hd }, LL(90, 90, 0), AA(38 + sh, 12));
  add(mot('respiracion_sentado', 16.0, [K(0, b(1, 0, 0)), K(0.25, b(-2.5, 3, -2)), K(0.5, b(-2.5, 3, -2)), K(0.75, b(1, 0, 0)), K(1, b(1, 0, 0))], { props: seatBench }));
}
add(mot('visualizacion_sentado', 10.0, (() => {
  const v = (tr, hd, sh) => P({ trunk: tr, head: hd }, LL(90, 90, 0), AA(38 + sh, 12));
  return [K(0, v(1, 6, 0)), K(0.3, v(0, 3, 1)), K(0.55, v(-1, 0, 2)), K(0.8, v(0.5, 4, 1)), K(1, v(1, 6, 0))];
})(), { props: seatBench }));
add(mot('escribir_diario', 2.4, (() => {
  const w = (s, e, tr) => P({ trunk: tr, head: 34 }, LL(90, 90, 0), { sN: s, eN: e, sF: 28, eF: 84 });
  return [K(0, w(38, 66, 18)), K(0.2, w(42, 74, 18.5)), K(0.4, w(36, 70, 19)), K(0.6, w(44, 78, 18.5)), K(0.8, w(40, 70, 18)), K(1, w(38, 66, 18))];
})(), { props: seatBench.concat([{ type: 'bench', x: 50, w: 46, h: 66 }]) }));
add(mot('ver_video', 6.0, (() => {
  const v = (hd, e, tr) => P({ trunk: tr, head: hd }, LL(90, 90, 0), { sN: 34, eN: e, sF: 30, eF: e + 6 });
  return [K(0, v(24, 108, 8)), K(0.3, v(22, 106, 7.5)), K(0.45, v(26, 112, 8)), K(0.7, v(24, 108, 8.5)), K(1, v(24, 108, 8))];
})(), { props: seatBench }));

// Normalización: samplePose interpola cada campo SOLO entre las keys que lo definen, así que todo campo usado
// en alguna key se declara en todas (valor neutral si faltaba); t redondeado.
const FIELDS = ['rot', 'trunk', 'head', 'sN', 'eN', 'sF', 'eF', 'hN', 'kN', 'aN', 'hF', 'kF', 'aF', 'lift', 'x'];
for (const m of Object.values(MOTIONS)) {
  const used = FIELDS.filter((f) => m.keys.some((k) => f in k.pose));
  for (const k of m.keys) {
    k.t = Math.round(k.t * 1e4) / 1e4;
    for (const f of used) if (!(f in k.pose)) k.pose[f] = NEUTRAL[f];
  }
}
export default MOTIONS;
