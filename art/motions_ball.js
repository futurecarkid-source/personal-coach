// Animaciones de balón (37 arquetipos) — Yo+. Contrato: art/RIG_SPEC.md
// Cada motion: { id, dur, loop:true, keys:[{t,pose,ease?}], props?, scroll?, scrollCycles? }
// Convenciones del rig: pierna 'N' = cercana (la que hace lo principal), 'F' = lejana.
// ball.x es RELATIVO a la cadera (el rig suma pose.x); y = altura del centro del balón.
import { BALL_IDS } from './motion_ids.js';

const PI = Math.PI;
const G = 11;                       // y del centro del balón en reposo
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ARMS = [12, 25, -8, 30];      // [sN,eN,sF,eF] relajados
const lerp = (a, b, u) => a + (b - a) * u;

// Pose compacta: n/f = [cadera, rodilla, tobillo]; a = [sN,eN,sF,eF]; b = [x,y,spin?] | null
function Q(o = {}) {
  const n = o.n || [0, 8, 0], f = o.f || [0, 8, 0], a = o.a || ARMS;
  const p = {
    hN: n[0], kN: clamp(n[1], 0, 150), aN: n[2], hF: f[0], kF: clamp(f[1], 0, 150), aF: f[2],
    sN: a[0], eN: clamp(a[1], 0, 150), sF: a[2], eF: clamp(a[3], 0, 150),
    trunk: o.trunk ?? 0, head: o.head ?? 0, lift: o.lift ?? 0, x: o.x ?? 0,
  };
  if (o.rot !== undefined) p.rot = o.rot;
  if (o.yaw !== undefined) p.yaw = o.yaw;
  if (o.hyaw !== undefined) p.hyaw = o.hyaw;
  if ('b' in o) p.ball = o.b === null ? null : Object.assign({ x: o.b[0], y: o.b[1] }, o.b[2] !== undefined ? { spin: o.b[2] } : {});
  return p;
}

// rows: [t, opts, ease?]; cierra el bucle copiando la primera pose en t=1
function mk(id, dur, rows, extra = {}) {
  // yaw (giro sobre el eje vertical): si alguna fila lo usa, todas lo definen; el cierre del bucle suma vueltas completas
  const useYaw = rows.some((r) => r[1] && r[1].yaw !== undefined);
  let yw = 0;
  const keys = rows.filter((r) => r[0] < 1).map((r) => {
    const o = Object.assign({}, r[1]);
    if (useYaw) { if (o.yaw === undefined) o.yaw = yw; yw = o.yaw; }
    const k = { t: r[0], pose: Q(o) }; if (r[2]) k.ease = r[2]; return k;
  });
  const first = keys[0];
  const closing = JSON.parse(JSON.stringify(first.pose));
  if (useYaw) closing.yaw = first.pose.yaw + 360 * Math.round((yw - first.pose.yaw) / 360);
  keys.push({ t: 1, pose: closing });
  return Object.assign({ id, dur, loop: true, keys }, extra);
}

// ---------------------------------------------------------------- carrera
// th: fase en rad. th=PI/2 -> pierna cercana adelante (apoyo), th=0 -> cercana pasa en vuelo.
function runLeg(th, c) {
  const s = Math.sin(th);
  const w = Math.max(0, Math.cos(th - 0.3));
  return [c.hc + c.ha * s, c.kb + c.ka * Math.pow(w, 1.3), c.a0 + c.aa * s];
}
function runPose(th, c) {
  const s = Math.sin(th);
  return {
    n: runLeg(th, c), f: runLeg(th + PI, c),
    a: [c.ac - c.aamp * s, c.el - c.elamp * s, c.ac + c.aamp * s, c.el + c.elamp * s],
    trunk: c.trunk, head: c.head, lift: (c.fl || 0) * (0.5 - 0.5 * Math.cos(2 * th)),
  };
}
const TROT = { hc: 6, ha: 26, kb: 20, ka: 64, a0: -4, aa: 10, ac: 12, aamp: 32, el: 88, elamp: 14, trunk: 12, head: -10, fl: 3 };
const SPRINT = { hc: 8, ha: 38, kb: 28, ka: 92, a0: -8, aa: 12, ac: 10, aamp: 52, el: 92, elamp: 14, trunk: 24, head: -16, fl: 9 };
const lerpCfg = (a, b, u) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; };

// N intervalos, `cycles` ciclos completos de zancada; cfgFn(u,i), ballFn(i,u)->[x,y]|null, modFn(q,i,u)->q
function runKeys(N, cycles, cfgFn, ballFn, modFn, th0 = 0) {
  const rows = [];
  for (let i = 0; i < N; i++) {
    const u = i / N;
    // variación de zancada: la 2ª mitad de cada ciclo (la otra pierna) es algo más larga y enérgica
    let cfg = cfgFn(u, i);
    if ((((i / N) * cycles) % 1) >= 0.5) cfg = Object.assign({}, cfg, { ha: cfg.ha * 1.14, ka: cfg.ka * 1.08, aamp: cfg.aamp * 0.88, fl: (cfg.fl || 0) * 1.35, trunk: cfg.trunk + 2.5, hc: cfg.hc + 1 });
    let q = runPose(th0 + (i / N) * cycles * 2 * PI, cfg);
    if (ballFn) { const b = ballFn(i, u); q.b = b; }
    if (modFn) q = modFn(q, i, u) || q;
    rows.push([u, q, 'linear']);
  }
  return rows;
}

// ---------------------------------------------------------------- piezas de jugada (remates, centros...)
const APP = { hc: 8, ha: 30, kb: 22, ka: 66, a0: -4, aa: 10, ac: 10, aamp: 36, el: 90, elamp: 14, trunk: 14, head: 14, fl: 2 };
function setPiece(o) {
  const x0 = o.x0 ?? -52, xc = o.xc ?? 0, BS = o.BS ?? 50;
  const xs = [x0, lerp(x0, xc, 0.42), lerp(x0, xc, 0.8), lerp(x0, xc, 0.93), xc, xc + 8, xc + 22];
  const rel = (i, y = G) => [BS - xs[i], y];
  const th = o.th || [PI / 2, PI, 1.5 * PI];
  const m = (base, extra) => Object.assign({}, base, extra || {});
  const P0 = runPose(th[0], APP), P1 = runPose(th[1], APP), P2 = runPose(th[2], APP);
  const plant = o.plant || [22, 20, 0];
  const rows = [
    [0, m(Object.assign(P0, { x: xs[0], b: rel(0) }), o.k0)],
    [0.14, m(Object.assign(P1, { x: xs[1], b: rel(1) }), o.k1)],
    [0.28, m(Object.assign(P2, { x: xs[2], b: rel(2), f: plant }), o.k2)],
    [0.36, m({ n: o.back.n, f: plant, trunk: o.back.trunk, head: o.back.head ?? 22, a: o.back.a || [30, 45, -10, 40], x: xs[3], b: rel(3) }, o.k3)],
    [0.44, m({ n: o.contact.n, f: o.contact.f || plant, trunk: o.contact.trunk, head: o.contact.head ?? 26, a: o.contact.a, lift: o.contact.lift || 0, x: xs[4], b: rel(4, o.contact.by ?? G) }, o.k4)],
    [0.52, m({ n: o.follow.n, f: o.follow.f || [10, 14, 0], trunk: o.follow.trunk, head: o.follow.head ?? 8, a: o.follow.a, lift: o.follow.lift || 0, x: xs[5], b: [o.flight[0][0] - xs[5], o.flight[0][1]] }, o.k5)],
    [0.68, m({ n: [34, 38, 0], f: [-4, 16, 0], trunk: 8, head: 6, a: [-20, 70, 30, 70], x: xs[6], b: [o.flight[1][0] - xs[6], o.flight[1][1]] }, o.k6)],
    [0.84, m({ n: [-10, 24, 0], f: [10, 16, 0], trunk: 2, head: 4, a: [-6, 30, 10, 30], x: (xs[6] + x0) / 2 + 4, b: null }, o.k7)],
  ];
  // phase: la miniatura (t=0.35) cae en el golpeo (t≈0.47), no en la carrera de aproximación
  return mk(o.id, o.dur, rows.map((r) => [r[0], r[1], 'linear']), { props: o.props, phase: o.phase ?? 0.12 });
}

// ---------------------------------------------------------------- recepción con balón que cae + toque al aire
function dropFlick(o) {
  const { id, dur, tc, yc, xb = 24, y0 = 240, contact, cushion, foot } = o;
  const fall = (t) => y0 - 490 * Math.pow(t * dur, 2);
  // y0 se calcula para que en tc el balón esté en yc
  const g = (yc0) => 0;
  void g;
  const k = (yc - y0) / (-490 * Math.pow(tc * dur, 2));      // factor de escala de la caída para pasar por yc en tc
  const yAt = (t) => y0 - 490 * k * Math.pow(t * dur, 2);
  void fall;
  const base = { a: [40, 30, 40, 30] };
  return mk(id, dur, [
    [0, Object.assign({}, base, { n: [0, 12, 0], f: [0, 12, 0], trunk: 2, head: -26, b: [xb, y0] })],
    [tc / 2, Object.assign({}, base, { n: [0, 16, 0], f: [0, 16, 0], trunk: -4, head: -22, a: [55, 25, 55, 25], b: [xb, yAt(tc / 2)] })],
    [tc, Object.assign({ b: [xb, yc] }, contact)],
    [tc + 0.12, Object.assign({ b: [xb + 4, yc - 30] }, cushion)],
    [0.46, Object.assign({ n: [22, 32, 8], f: [0, 24, 0], trunk: 12, head: 24, a: [20, 40, 10, 40], b: [34, G] }, foot?.land)],
    [0.6, Object.assign({ n: [8, 24, 0], f: [0, 22, 0], trunk: 12, head: 24, a: [20, 40, 10, 40], b: [38, G] }, foot?.roll)],
    [0.78, Object.assign({ n: [36, 44, 14], f: [-2, 24, 0], trunk: 10, head: 26, a: [30, 40, -10, 40], b: [32, 24] }, foot?.flick)],
    [0.9, Object.assign({ n: [62, 18, 24], f: [-2, 18, 0], lift: 3, trunk: 2, head: -10, a: [40, 30, 40, 30], b: [28, 150] }, foot?.up)],
  ]);
}

// ---------------------------------------------------------------- MOTIONS
export const MOTIONS = {};
const add = (m) => { MOTIONS[m.id] = m; };

// 1. toques de suela en el sitio (balón casi quieto)
add(mk('toques_suela_sitio', 1.8, [
  [0, { n: [62, 70, 6], f: [-2, 16, 0], a: [22, 35, -12, 35], trunk: 8, head: 26, b: [34, G] }],
  [0.125, { n: [56, 66, 6], f: [-2, 16, 0], a: [22, 35, -12, 35], trunk: 8, head: 26, b: [31, G] }],
  [0.25, { n: [34, 52, 0], f: [-2, 18, 0], a: [18, 35, -8, 35], trunk: 9, head: 26, b: [29, G] }],
  [0.375, { n: [10, 26, 0], f: [10, 28, 0], a: [8, 35, 8, 35], trunk: 10, head: 26, b: [30, G] }],
  [0.5, { n: [-2, 16, 0], f: [62, 70, 6], a: [-12, 35, 22, 35], trunk: 8, head: 26, b: [34, G] }],
  [0.625, { n: [-2, 16, 0], f: [56, 66, 6], a: [-12, 35, 22, 35], trunk: 8, head: 26, b: [31, G] }],
  [0.75, { n: [-2, 18, 0], f: [34, 52, 0], a: [-8, 35, 18, 35], trunk: 9, head: 26, b: [29, G] }],
  [0.875, { n: [10, 28, 0], f: [10, 26, 0], a: [8, 35, 8, 35], trunk: 10, head: 26, b: [30, G] }],
]));

// 2. interior/exterior: el balón dibuja una V entre ambos pies
add(mk('toques_interior_exterior', 1.5, [
  [0, { n: [30, 22, 0], f: [-4, 30, 0], a: [26, 45, -18, 45], trunk: 12, head: 26, b: [40, G] }],
  [0.125, { n: [34, 20, -4], f: [-4, 30, 0], a: [26, 45, -18, 45], trunk: 12, head: 26, b: [36, G] }],
  [0.25, { n: [8, 30, 0], f: [6, 32, 0], a: [10, 45, 10, 45], trunk: 13, head: 28, b: [26, G] }],
  [0.375, { n: [-6, 32, 0], f: [24, 26, 0], a: [-18, 45, 26, 45], trunk: 12, head: 28, b: [22, G] }],
  [0.5, { n: [-4, 30, 0], f: [30, 22, 0], a: [-18, 45, 26, 45], trunk: 12, head: 26, b: [30, G] }],
  [0.625, { n: [-4, 30, 0], f: [34, 20, -4], a: [-18, 45, 26, 45], trunk: 12, head: 26, b: [38, G] }],
  [0.75, { n: [6, 32, 0], f: [8, 30, 0], a: [10, 45, 10, 45], trunk: 13, head: 28, b: [44, G] }],
  [0.875, { n: [24, 26, 0], f: [-6, 32, 0], a: [26, 45, -18, 45], trunk: 12, head: 28, b: [42, G] }],
]));

// 3. toques alternos rápidos sobre el balón
add(mk('toques_alternos', 0.9, [
  [0, { n: [64, 68, 8], f: [-2, 18, 0], a: [30, 45, -8, 45], trunk: 12, head: 26, b: [34, G] }],
  [0.25, { n: [44, 56, 4], f: [-2, 20, 0], a: [14, 45, 10, 45], trunk: 11, head: 26, b: [34, G] }],
  [0.5, { n: [-2, 18, 0], f: [64, 68, 8], a: [-8, 45, 30, 45], trunk: 12, head: 26, b: [34, G] }],
  [0.75, { n: [-2, 20, 0], f: [44, 56, 4], a: [10, 45, 14, 45], trunk: 11, head: 26, b: [34, G] }],
]));

// 4. jueguitos con los pies: parábola de ~50 cm, un toque cada 0.65 s, alterna pierna
{
  const arc = (u) => 40 + 52 * 4 * u * (1 - u);
  const A = [10, 60, -10, 60], Bm = [-10, 60, 10, 60];
  add(mk('jueguitos_pie', 1.3, [
    [0, { n: [60, 74, 0], f: [-2, 16, 0], a: A, trunk: 2, head: 20, b: [34, arc(0)] }],
    [0.125, { n: [34, 46, 0], f: [-2, 16, 0], a: A, trunk: 4, head: 10, b: [34, arc(0.25)] }],
    [0.25, { n: [8, 26, 0], f: [4, 24, 0], a: [8, 60, 0, 60], trunk: 3, head: -2, b: [34, arc(0.5)] }],
    [0.375, { n: [-2, 16, 0], f: [32, 50, 0], a: Bm, trunk: 4, head: 10, b: [34, arc(0.75)] }],
    [0.5, { n: [-2, 16, 0], f: [60, 74, 0], a: Bm, trunk: 2, head: 20, b: [34, arc(1)] }],
    [0.625, { n: [-2, 16, 0], f: [34, 46, 0], a: Bm, trunk: 4, head: 10, b: [34, arc(0.25)] }],
    [0.75, { n: [4, 24, 0], f: [8, 26, 0], a: [0, 60, 8, 60], trunk: 3, head: -2, b: [34, arc(0.5)] }],
    [0.875, { n: [32, 50, 0], f: [-2, 16, 0], a: A, trunk: 4, head: 10, b: [34, arc(0.75)] }],
  ]));
}

// 5. jueguitos muslo + cabeza
add(mk('jueguitos_muslo_cabeza', 1.6, [
  [0, { n: [88, 100, 0], f: [-2, 16, 0], a: [46, 40, 24, 40], trunk: 0, head: 12, lift: 2, b: [24, 106] }],
  [0.15, { n: [40, 52, 0], f: [-2, 14, 0], a: [34, 35, 26, 35], trunk: 0, head: -12, b: [20, 168] }],
  [0.3, { n: [0, 12, 0], f: [0, 12, 0], a: [34, 30, 34, 30], trunk: -4, head: -26, b: [14, 202] }],
  [0.4, { n: [0, 18, 0], f: [0, 18, 0], a: [30, 30, 30, 30], trunk: -6, head: -20, b: [12, 192] }],
  [0.5, { n: [0, 6, 0], f: [0, 6, 0], a: [30, 30, 30, 30], trunk: -8, head: -8, lift: 4, b: [7, 177] }],
  [0.62, { n: [0, 10, 0], f: [0, 10, 0], a: [34, 30, 34, 30], trunk: -4, head: -24, b: [16, 206] }],
  [0.72, { n: [4, 14, 0], f: [0, 12, 0], a: [34, 30, 34, 30], trunk: -2, head: -22, b: [18, 212] }],
  [0.86, { n: [50, 66, 0], f: [-2, 14, 0], a: [46, 40, 24, 40], trunk: 0, head: 0, b: [20, 150] }],
]));

// 6. conducción trotando
{
  const bx = [57, 51, 44, 62, 57, 51, 44, 62];
  const by = [11, 11, 13, 15, 13, 11, 13, 15];
  add(mk('conduccion_trote', 0.72, runKeys(8, 1, () => TROT, (i) => [bx[i], by[i]]), { scroll: 1, scrollCycles: 3,
    props: [{ type: 'marks', kind: 'cone', xs: [260, 400], spacing: 140 }] }));
}

// 7. conducción en zigzag: apoyos de corte profundos, tronco que se carga a un lado y otro
{
  const bx = [58, 52, 46, 64, 58, 52, 46, 64];
  add(mk('conduccion_zigzag', 1.2, runKeys(8, 1, () => Object.assign({}, TROT, { trunk: 14, ha: 22 }), (i) => [bx[i], 11 + (i % 2 ? 3 : 0)], (q, i) => {
    const cut = (i === 1 || i === 2) ? 1 : (i === 5 || i === 6) ? -1 : 0;
    if (cut === 1) { q.f = [q.f[0], q.f[1] + 26, q.f[2]]; q.trunk = 22; q.a = [q.a[0] - 20, q.a[1], q.a[2] + 25, q.a[3]]; }
    if (cut === -1) { q.n = [q.n[0], q.n[1] + 26, q.n[2]]; q.trunk = 22; q.a = [q.a[0] + 25, q.a[1], q.a[2] - 20, q.a[3]]; }
    q.head = -6;
    return q;
  }), { scroll: 1, scrollCycles: 2,
  props: [{ type: 'marks', kind: 'cone', xs: [200, 320, 440, 560], spacing: 120 }] }));
}

// 8. croqueta: arrastre lateral con el interior hacia el otro pie y salida en diagonal
add(mk('croqueta', 1.2, [
  [0, { n: [22, 24, 0], f: [0, 26, 0], a: [30, 50, -20, 50], trunk: 15, head: 24, b: [34, G] }],
  [0.14, { n: [32, 40, -6], f: [0, 28, 0], a: [32, 50, -20, 50], trunk: 16, head: 26, b: [32, G] }],
  [0.28, { n: [10, 36, -6], f: [4, 32, 0], a: [24, 50, -10, 50], trunk: 18, head: 28, b: [22, G] }],
  [0.42, { n: [4, 50, 0], f: [14, 42, 0], a: [4, 55, 10, 55], trunk: 22, head: 28, b: [12, G] }],
  [0.56, { n: [-6, 34, 0], f: [26, 36, -4], a: [-14, 55, 28, 55], trunk: 20, head: 26, b: [20, G] }],
  [0.7, { n: [-26, 30, -4], f: [38, 18, -16], a: [-26, 60, 34, 60], trunk: 20, head: 18, b: [46, G] }],
  [0.85, { n: [10, 26, 0], f: [-26, 50, -10], a: [26, 80, -26, 80], trunk: 22, head: 10, b: [62, G] }],
]));

// 9. elástico (flip-flap): exterior hacia afuera y vuelve con el empeine
add(mk('elastico', 1.1, [
  [0, { n: [16, 26, 0], f: [0, 24, 0], a: [28, 50, -16, 50], trunk: 14, head: 22, b: [36, G] }],
  [0.14, { n: [4, 46, -10], f: [0, 28, 0], a: [28, 50, -16, 50], trunk: 16, head: 24, b: [36, G] }],
  [0.28, { n: [36, 24, -14], f: [0, 28, 0], a: [34, 50, -20, 50], trunk: 16, head: 24, b: [44, G] }],
  [0.42, { n: [28, 44, 14], f: [0, 30, 0], a: [30, 50, -14, 50], trunk: 16, head: 24, b: [44, G] }],
  [0.56, { n: [30, 22, -28], f: [0, 30, 0], a: [20, 50, -8, 50], trunk: 16, head: 24, b: [30, G] }],
  [0.7, { n: [-8, 40, -6], f: [30, 18, -6], a: [-20, 70, 30, 70], trunk: 18, head: 14, b: [46, G] }],
  [0.85, { n: [-24, 44, -8], f: [10, 24, 0], a: [26, 80, -26, 80], trunk: 20, head: 8, b: [58, G] }],
]));

// 10. ruleta (marsella): pisa el balón, lo arrastra, gira 360° y sale
add(mk('ruleta', 1.6, [
  [0, { n: [14, 24, 0], f: [0, 24, 0], a: [20, 45, -10, 45], trunk: 10, head: 22, b: [32, G], yaw: 0 }],
  [0.14, { n: [70, 74, 8], f: [-2, 24, 0], a: [40, 45, 14, 45], trunk: 12, head: 28, b: [36, G], yaw: 0 }],
  [0.28, { n: [52, 68, 8], f: [-2, 26, 0], a: [70, 20, 70, 20], trunk: 10, head: 24, b: [24, G], yaw: 20 }],
  [0.42, { n: [22, 52, 0], f: [6, 42, 0], a: [100, 10, -50, 10], trunk: 6, head: 10, b: [10, G], yaw: 150 }],
  [0.56, { n: [-14, 54, 0], f: [8, 48, 0], a: [110, 10, 14, 10], trunk: 0, head: 0, b: [2, G], yaw: 360 }],
  [0.7, { n: [-6, 40, 0], f: [30, 30, -10], a: [50, 40, -30, 40], trunk: 14, head: 16, b: [24, G], yaw: 360 }],
  [0.85, { n: [-26, 46, -8], f: [10, 28, 0], a: [24, 80, -24, 80], trunk: 22, head: 10, b: [52, G], yaw: 360 }],
], { phase: -0.13 }));

// 11. bicicleta (paso por encima) y salida
add(mk('bicicleta_paso', 1.2, [
  [0, { n: [8, 26, 0], f: [-2, 24, 0], a: [22, 55, -12, 55], trunk: 14, head: 22, b: [34, G] }],
  [0.14, { n: [-12, 56, -6], f: [-2, 28, 0], a: [28, 55, -18, 55], trunk: 14, head: 24, b: [34, G] }],
  [0.28, { n: [58, 66, 0], f: [-2, 28, 0], a: [34, 60, -20, 60], trunk: 12, head: 26, b: [34, G] }],
  [0.42, { n: [52, 30, -6], f: [-2, 30, 0], a: [34, 60, -20, 60], trunk: 14, head: 26, b: [34, G] }],
  [0.56, { n: [26, 24, 0], f: [-4, 30, 0], a: [10, 60, 10, 60], trunk: 18, head: 22, b: [34, G] }],
  [0.7, { n: [-14, 40, 0], f: [34, 20, -10], a: [-20, 70, 30, 70], trunk: 20, head: 14, b: [52, G] }],
  [0.85, { n: [20, 22, 0], f: [-26, 48, -8], a: [24, 80, -22, 80], trunk: 20, head: 8, b: [62, G] }],
]));

// 12. Cruyff: amague de pase, arrastre detrás de la pierna de apoyo y giro
add(mk('cruyff', 1.8, [
  [0, { n: [12, 24, 0], f: [0, 24, 0], a: [20, 45, -10, 45], trunk: 12, head: 22, b: [36, G], yaw: 0 }],
  [0.14, { n: [-34, 80, -10], f: [4, 26, 0], a: [46, 40, -14, 40], trunk: 8, head: 22, b: [36, G], yaw: 0 }],
  [0.28, { n: [50, 16, -10], f: [4, 28, 0], a: [-14, 50, 56, 50], trunk: 20, head: 22, b: [36, G], yaw: 0 }],
  [0.4, { n: [22, 50, 0], f: [6, 34, 0], a: [16, 60, 16, 60], trunk: 22, head: 26, b: [24, G], yaw: 20 }],
  [0.52, { n: [-10, 66, 6], f: [6, 40, 0], a: [70, 30, 0, 30], trunk: 26, head: 20, b: [2, G], yaw: 100 }],
  [0.64, { n: [-4, 50, 4], f: [8, 42, 0], a: [90, 20, -20, 20], trunk: 22, head: 6, b: [-22, G], yaw: 180 }],
  [0.78, { n: [-16, 40, 0], f: [28, 30, -8], a: [30, 60, -20, 60], trunk: 22, head: 12, b: [-46, G], yaw: 180 }],
  [0.9, { n: [14, 26, 0], f: [-24, 44, -8], a: [26, 70, -26, 70], trunk: 18, head: 14, b: null, yaw: 360 }],
]));

// 13. corte hacia adentro: conducción por banda, freno y corte con el exterior
{
  const bx = [58, 52, 40, 60, 56, 52, 46, 64];
  add(mk('corte_interior', 1.0, runKeys(8, 1, () => Object.assign({}, TROT, { trunk: 14 }), (i) => [bx[i], 11], (q, i) => {
    if (i === 1 || i === 2) { q.f = [q.f[0] + 6, q.f[1] + 30, q.f[2]]; q.trunk = 6; q.head = 14; q.a = [30, 70, -20, 70]; }
    if (i === 3 || i === 4) { q.trunk = 22; q.head = -4; q.a = [-6, 90, 40, 90]; }
    return q;
  }), { scroll: 1, scrollCycles: 2 }));
}

// 14. cambio de ritmo: trote lento -> aceleración explosiva -> vuelve al trote
{
  const sp = (u) => Math.pow(Math.sin(PI * u), 2);
  const SLOW = Object.assign({}, TROT, { ha: 18, ka: 50, aamp: 22, trunk: 8, fl: 1 });
  add(mk('cambio_ritmo_conduccion', 2.4, runKeys(8, 2, (u) => lerpCfg(SLOW, SPRINT, sp(u)), (i, u) => [i % 2 ? 44 : 54 + 26 * sp(u), 11 + (i % 2 ? 0 : 2)], null, 0), { scroll: 1, scrollCycles: 6,
    props: [{ type: 'marks', kind: 'cone', xs: [300, 460], spacing: 140 }] }));
}

// 15. finta de cuerpo (hombros/cadera) sin tocar el balón y salida
add(mk('finta_cuerpo', 1.6, [
  [0, { n: [8, 24, 0], f: [-2, 24, 0], a: [20, 60, -14, 60], trunk: 12, head: 20, b: [44, G] }],
  [0.14, { n: [26, 30, 0], f: [-6, 30, 0], a: [50, 70, -30, 70], trunk: 26, head: 14, b: [44, G] }],
  [0.28, { n: [30, 44, 0], f: [-8, 40, 0], a: [60, 70, -40, 70], trunk: 4, head: 18, b: [44, G] }],
  [0.42, { n: [-6, 36, 0], f: [24, 40, 0], a: [-30, 70, 50, 70], trunk: 6, head: 18, b: [44, G] }],
  [0.56, { n: [-10, 40, 0], f: [28, 46, 0], a: [-20, 60, 40, 60], trunk: 24, head: 16, b: [44, G] }],
  [0.7, { n: [-34, 34, -8], f: [30, 30, 0], a: [-30, 80, 40, 80], trunk: 28, head: 6, b: [44, G] }],
  [0.82, { n: [30, 22, -8], f: [-22, 30, 0], a: [30, 80, -28, 80], trunk: 24, head: 8, b: [58, G] }],
  [0.92, { n: [-22, 40, -6], f: [20, 24, 0], a: [-20, 80, 24, 80], trunk: 20, head: 12, b: [50, G] }],
]));

// 16. pase a la pared y recibir el rebote (interior)
add(mk('pase_pared', 1.8, [
  [0, { n: [26, 12, -4], f: [0, 24, 0], a: [-14, 40, 36, 40], trunk: 8, head: 24, b: [36, G] }, 'linear'],
  [0.1, { n: [40, 14, -4], f: [0, 24, 0], a: [-16, 40, 40, 40], trunk: 8, head: 14, b: [86, 13] }, 'linear'],
  [0.2, { n: [10, 26, 0], f: [0, 24, 0], a: [8, 40, 8, 40], trunk: 10, head: 4, b: [139, 15] }, 'linear'],
  [0.3, { n: [4, 24, 0], f: [0, 24, 0], a: [14, 40, 4, 40], trunk: 10, head: 6, b: [119, 14] }],
  [0.42, { n: [8, 24, 0], f: [0, 24, 0], a: [20, 40, -6, 40], trunk: 10, head: 18, b: [78, 12] }],
  [0.56, { n: [26, 20, -2], f: [0, 26, 0], a: [28, 40, -14, 40], trunk: 10, head: 24, b: [38, G] }],
  [0.7, { n: [14, 30, 0], f: [0, 24, 0], a: [18, 40, -6, 40], trunk: 8, head: 24, b: [30, G] }],
  [0.85, { n: [-22, 44, -6], f: [0, 24, 0], a: [34, 40, -20, 40], trunk: 8, head: 24, b: [32, G] }],
], { props: [{ type: 'wall', x: 150, w: 14, h: 200 }, { type: 'wallTarget', x: 150, h: 40 }] }));

// 17. pase largo con empeine hacia un blanco lejano (rebota en la pared)
MOTIONS.pase_largo = setPiece({
  id: 'pase_largo', dur: 2.4, x0: -50, BS: 48, plant: [24, 22, 0],
  back: { n: [-38, 104, -20], trunk: 0, a: [50, 40, -30, 40] },
  contact: { n: [42, 6, -36], trunk: -10, head: 24, a: [-34, 40, 60, 40] },
  follow: { n: [84, 22, -26], trunk: -16, head: -6, a: [-46, 40, 74, 34], lift: 6 },
  flight: [[100, 70], [141, 100]],
  props: [{ type: 'wall', x: 150, w: 14, h: 220 }, { type: 'wallTarget', x: 150, h: 100 }],
});

// 18. control de pecho
MOTIONS.control_pecho = dropFlick({
  id: 'control_pecho', dur: 2.4, tc: 0.2, yc: 126, xb: 22,
  contact: { n: [0, 20, 0], f: [0, 20, 0], trunk: -16, head: -8, a: [55, 25, -50, 25] },
  cushion: { n: [0, 30, 0], f: [0, 30, 0], trunk: 6, head: 18, a: [40, 30, -30, 30] },
});

// 19. control de muslo
MOTIONS.control_muslo = dropFlick({
  id: 'control_muslo', dur: 2.4, tc: 0.22, yc: 100, xb: 22,
  contact: { n: [72, 88, 0], f: [-2, 22, 0], trunk: -4, head: 18, a: [50, 30, 30, 30] },
  cushion: { n: [38, 62, 0], f: [-2, 24, 0], trunk: 4, head: 24, a: [40, 30, 30, 30] },
});

// 20. control orientado: el balón llega rodando, primer toque hacia adelante sin parar
{
  const bx = [215, 175, 130, 85, 44, 72, 110, null];
  add(mk('control_orientado', 1.6, runKeys(8, 1, () => Object.assign({}, TROT, { ha: 22, trunk: 10 }), (i) => (bx[i] === null ? null : [bx[i], 11]), (q, i) => {
    if (i === 4) { q.trunk = 12; q.head = 20; }
    if (i === 3 || i === 2) q.head = 10;
    return q;
  }, -PI / 2), { scroll: 1, scrollCycles: 2 }));
}

// 21. recibir de espaldas (el balón llega por detrás) y girar con el primer toque
add(mk('recepcion_giro', 2.2, [
  [0, { n: [2, 16, 0], f: [0, 18, 0], a: [30, 50, -10, 50], trunk: 12, head: -8, b: [-215, G], yaw: 0 }, 'linear'],
  [0.15, { n: [2, 16, 0], f: [0, 18, 0], a: [34, 50, -10, 50], trunk: 12, head: -10, b: [-150, G], yaw: 0 }, 'linear'],
  [0.3, { n: [-22, 14, 14], f: [4, 24, 0], a: [-20, 50, 44, 50], trunk: 16, head: -14, b: [-78, G], yaw: 10 }, 'linear'],
  [0.42, { n: [-22, 14, 14], f: [4, 26, 0], a: [-20, 50, 44, 50], trunk: 16, head: -4, b: [-32, G], yaw: 55 }],
  [0.52, { n: [-8, 24, 4], f: [6, 34, 0], a: [10, 55, 10, 55], trunk: 20, head: 20, b: [-6, G], yaw: 125 }],
  [0.62, { n: [6, 34, 0], f: [24, 30, -8], a: [40, 60, -20, 60], trunk: 22, head: 18, b: [-26, G], yaw: 180 }],
  [0.74, { n: [-24, 40, -8], f: [30, 20, -10], a: [-24, 70, 30, 70], trunk: 22, head: 10, b: [-58, G], yaw: 180 }],
  [0.88, { n: [24, 26, 0], f: [-24, 46, -6], a: [24, 80, -24, 80], trunk: 20, head: 8, b: null, yaw: 360 }],
]));

// 22. remate potente con empeine tras carrera corta
MOTIONS.remate_empeine = setPiece({
  id: 'remate_empeine', dur: 2.4, x0: -52, BS: 52, plant: [24, 20, 0],
  back: { n: [-36, 104, -22], trunk: -2, a: [50, 40, -30, 40] },
  contact: { n: [40, 6, -40], trunk: -8, head: 26, a: [-34, 40, 66, 40], by: 13 },
  follow: { n: [80, 26, -28], trunk: -12, head: 4, a: [-46, 36, 74, 30], lift: 6 },
  flight: [[120, 58], [186, 80]],
  props: [{ type: 'goal', x: 160, h: 200, depth: 50 }],
});

// 23. remate colocado con interior a un rincón
MOTIONS.remate_colocado = setPiece({
  id: 'remate_colocado', dur: 2.6, x0: -48, BS: 48, plant: [20, 24, 0],
  back: { n: [-14, 70, -8], trunk: 4, a: [34, 40, -12, 40] },
  contact: { n: [32, 14, -6], trunk: 8, head: 30, a: [-20, 40, 50, 40] },
  follow: { n: [44, 20, -6], trunk: 4, head: 10, a: [-24, 40, 54, 40], lift: 0 },
  flight: [[116, 16], [182, 24]],
  props: [{ type: 'goal', x: 160, h: 200, depth: 50 }],
});

// 24. volea: el balón cae y se golpea en el aire
add(mk('volea', 2.0, [
  [0, { n: [0, 12, 0], f: [0, 12, 0], a: [40, 40, 40, 40], trunk: 2, head: -24, b: [58, 250] }, 'linear'],
  [0.12, { n: [24, 56, -10], f: [0, 20, 0], a: [56, 30, 56, 30], trunk: -6, head: -22, b: [58, 222] }, 'linear'],
  [0.24, { n: [52, 92, -20], f: [0, 24, 0], a: [66, 20, 40, 20], trunk: -14, head: -10, b: [58, 137] }, 'linear'],
  [0.33, { n: [66, 20, -34], f: [-4, 28, 0], trunk: -22, head: 4, a: [70, 20, -14, 30], lift: 8, b: [58, 42] }, 'linear'],
  [0.4, { n: [84, 14, -30], f: [-8, 30, 0], trunk: -28, head: 8, a: [70, 20, -20, 30], lift: 14, b: [110, 72] }, 'linear'],
  [0.5, { n: [48, 24, -10], f: [-6, 30, 0], trunk: -12, head: 10, a: [50, 30, -4, 30], lift: 10, b: [180, 96] }, 'linear'],
  [0.6, { n: [8, 38, 0], f: [10, 40, 0], a: [30, 40, 20, 40], trunk: 6, head: 14, b: [190, 92] }],
  [0.78, { n: [0, 18, 0], f: [0, 18, 0], a: [30, 40, 30, 40], trunk: 4, head: 0, b: null }],
], { props: [{ type: 'goal', x: 170, h: 200, depth: 50 }] }));

// 25. cabeceo con la frente (balón colgado)
add(mk('cabeceo', 1.8, [
  [0, { n: [2, 14, 0], f: [0, 14, 0], a: [30, 40, 20, 40], trunk: 4, head: -14, b: [-120, 190] }, 'linear'],
  [0.12, { n: [4, 30, 0], f: [0, 28, 0], a: [-20, 60, -20, 60], trunk: 12, head: -10, b: [-70, 218] }, 'linear'],
  [0.22, { n: [10, 70, 0], f: [6, 66, 0], a: [-40, 50, -40, 50], trunk: 16, head: -14, b: [-24, 228] }, 'linear'],
  [0.3, { n: [4, 14, -20], f: [2, 14, -20], a: [120, 20, 110, 20], trunk: -14, head: -14, lift: 26, b: [8, 220] }, 'linear'],
  [0.38, { n: [10, 30, -20], f: [8, 34, -20], a: [80, 30, 70, 30], trunk: 14, head: 10, lift: 34, b: [34, 186] }, 'linear'],
  [0.46, { n: [14, 40, -10], f: [10, 44, -10], a: [50, 40, 40, 40], trunk: 26, head: 16, lift: 30, b: [92, 172] }, 'linear'],
  [0.56, { n: [6, 40, 0], f: [4, 40, 0], a: [30, 40, 30, 40], trunk: 16, head: 8, lift: 14, b: [160, 150] }],
  [0.68, { n: [4, 60, 0], f: [2, 56, 0], a: [20, 50, 20, 50], trunk: 12, head: 8, b: null }],
  [0.84, { n: [2, 24, 0], f: [0, 24, 0], a: [20, 40, 20, 40], trunk: 6, head: -4, b: null }],
]));

// 26. tiro libre: carrera de 3 pasos y golpe con interior, curva por encima
MOTIONS.tiro_libre = setPiece({
  id: 'tiro_libre', dur: 3.0, x0: -60, BS: 48, plant: [20, 24, 0],
  back: { n: [-24, 92, -14], trunk: 0, a: [40, 40, -20, 40] },
  contact: { n: [34, 14, -8], trunk: -8, head: 26, a: [-26, 40, 60, 40], by: 12 },
  follow: { n: [66, 34, 4], f: [8, 14, 0], trunk: -12, head: 2, a: [-40, 40, 70, 34], lift: 5 },
  flight: [[112, 118], [180, 150]],
  props: [{ type: 'goal', x: 160, h: 200, depth: 50 }],
});

// 27. penal: respiración, carrera corta, golpeo
MOTIONS.penal = setPiece({
  id: 'penal', dur: 3.2, x0: -34, BS: 50, plant: [22, 24, 0],
  k0: { n: [0, 8, 0], f: [0, 8, 0], a: [-26, 125, -26, 125], trunk: 0, head: 22 },
  k1: { n: [-2, 10, 0], f: [-2, 10, 0], a: [-26, 125, -26, 125], trunk: 4, head: 28 },
  back: { n: [-24, 84, -12], trunk: 2, a: [34, 40, -14, 40] },
  contact: { n: [36, 10, -24], trunk: -4, head: 28, a: [-26, 40, 56, 40], by: 12 },
  follow: { n: [56, 24, -14], trunk: -4, head: 12, a: [-30, 40, 60, 40], lift: 2 },
  flight: [[120, 30], [186, 36]],
  props: [{ type: 'goal', x: 160, h: 200, depth: 50 }],
});

// 28. centro al área con empeine desde la banda (balón alto)
MOTIONS.centro = setPiece({
  id: 'centro', dur: 2.6, x0: -52, BS: 48, plant: [24, 22, 0],
  back: { n: [-36, 100, -20], trunk: -2, a: [50, 40, -30, 40] },
  contact: { n: [38, 8, -30], trunk: -16, head: 22, a: [-34, 40, 70, 40], by: 12 },
  follow: { n: [78, 26, -22], trunk: -20, head: -4, a: [-46, 36, 76, 30], lift: 5 },
  flight: [[110, 140], [186, 120]],
  props: [{ type: 'goal', x: 170, h: 200, depth: 50 }],
});

// 29. escaneo: espera el balón con rebote suave y gira la cabeza a ambos lados
add(mk('escaneo_cabeza', 2.4, [
  [0, { n: [6, 24, 0], f: [-6, 28, 0], a: [26, 70, -14, 70], trunk: 12, head: 14, hyaw: 0, b: [46, G] }],
  [0.12, { n: [4, 26, 0], f: [-4, 30, 0], a: [26, 70, -14, 70], trunk: 10, head: 6, hyaw: 0, b: [46, G] }],
  [0.26, { n: [6, 24, 0], f: [-6, 28, 0], a: [28, 70, -12, 70], trunk: 9, head: 4, hyaw: 150, b: [46, G] }],
  [0.4, { n: [8, 22, 0], f: [-8, 26, 0], a: [26, 70, -14, 70], trunk: 12, head: 6, hyaw: 150, b: [46, G] }],
  [0.52, { n: [4, 26, 0], f: [-4, 30, 0], a: [26, 70, -14, 70], trunk: 9, head: 12, hyaw: 0, b: [46, G] }],
  [0.66, { n: [6, 24, 0], f: [-6, 28, 0], a: [28, 70, -12, 70], trunk: 10, head: 10, hyaw: 80, b: [46, G] }],
  [0.8, { n: [8, 22, 0], f: [-8, 26, 0], a: [26, 70, -14, 70], trunk: 12, head: 12, hyaw: 80, b: [46, G] }],
  [0.9, { n: [8, 22, 0], f: [-8, 26, 0], a: [26, 70, -14, 70], trunk: 12, head: 14, hyaw: 0, b: [46, G] }],
]));

// 30. desmarque: arranque, cambio de ritmo y frenada (sin balón)
{
  const ST = Object.assign({}, TROT, { ha: 14, ka: 36, aamp: 20, trunk: 14, head: -4, fl: 0 });
  const sp = (u) => Math.sin(PI * clamp((u - 0.0) / 1.0, 0, 1));
  const rows = runKeys(8, 1.5, (u) => lerpCfg(ST, SPRINT, clamp(sp(u) * 1.1, 0, 1)), null, null, 0.4);
  // primer y último key: posición de espera (muelle), con frenada al final
  rows[0][1] = Object.assign(rows[0][1], { n: [14, 30, 0], f: [-10, 30, 0], a: [20, 80, -14, 80], trunk: 16, head: -2, lift: 0 });
  rows[7][1] = Object.assign(rows[7][1], { n: [22, 40, 4], f: [-6, 36, 0], trunk: -4, head: -6, a: [-24, 50, 40, 50], lift: 0 });
  add(mk('desmarque_carrera', 2.4, rows, { scroll: 1, scrollCycles: 4 }));
}

// 31. carrera curva de presión: inclinación hacia el interior de la curva, brazo exterior abierto
{
  const CFG = Object.assign({}, SPRINT, { trunk: 20, head: -12, fl: 6, aamp: 44 });
  add(mk('pressing_carrera_curva', 0.78, runKeys(8, 1, () => CFG, null, (q) => { q.rot = 6; q.a = [q.a[0] + 14, q.a[1], q.a[2] - 4, q.a[3]]; return q; }), { scroll: 1, scrollCycles: 4 }));
}

// 32. tijera/amague de tiro y cambio de pie
add(mk('tijera_amague', 1.4, [
  [0, { n: [10, 24, 0], f: [-4, 26, 0], a: [20, 60, -14, 60], trunk: 12, head: 22, b: [46, G] }],
  [0.14, { n: [-30, 84, -12], f: [6, 30, 0], a: [46, 50, -16, 50], trunk: 6, head: 22, b: [46, G] }],
  [0.28, { n: [58, 22, -30], f: [6, 32, 0], a: [-26, 50, 60, 50], trunk: -4, head: 22, b: [46, G] }],
  [0.4, { n: [58, 24, -20], f: [8, 34, 0], a: [-20, 50, 54, 50], trunk: 6, head: 20, b: [46, G] }],
  [0.54, { n: [30, 30, 0], f: [-8, 40, 0], a: [0, 60, 10, 60], trunk: 16, head: 18, b: [46, G] }],
  [0.68, { n: [8, 30, 0], f: [38, 22, -6], a: [30, 70, -20, 70], trunk: 18, head: 14, b: [52, G] }],
  [0.82, { n: [-20, 50, -6], f: [20, 24, 0], a: [24, 80, -24, 80], trunk: 20, head: 10, b: [64, G] }],
  [0.92, { n: [10, 28, 0], f: [-6, 26, 0], a: [20, 60, -14, 60], trunk: 14, head: 20, b: [52, G] }],
]));

// 33. rabona: la pierna de golpeo se cruza por detrás de la de apoyo
MOTIONS.rabona = setPiece({
  id: 'rabona', dur: 2.6, x0: -44, BS: 44, plant: [22, 22, 0],
  back: { n: [-6, 110, -10], trunk: -6, a: [50, 50, -30, 50] },
  contact: { n: [30, 12, -30], trunk: -20, head: 22, a: [-40, 50, 80, 50], by: 12 },
  follow: { n: [50, 20, -20], trunk: -22, head: 2, a: [-50, 50, 90, 40], lift: 4 },
  flight: [[110, 80], [182, 100]],
  props: [{ type: 'goal', x: 160, h: 200, depth: 50 }],
});

// 34. conducción con un solo pie (el menos hábil): un toque por zancada, más largo
{
  const bx = [47, 45, 44, 68, 64, 60, 56, 52];
  add(mk('conduccion_pie_debil', 0.8, runKeys(8, 1, () => Object.assign({}, TROT, { trunk: 14 }), (i) => [bx[i], 11 + (i === 3 ? 4 : 0)]), { scroll: 1, scrollCycles: 3 }));
}

// 35. control + pase a dos toques contra la pared, alternando pies
add(mk('control_dos_toques', 2.0, [
  [0, { n: [0, 24, 0], f: [26, 12, -4], a: [40, 40, -12, 40], trunk: 8, head: 24, b: [36, G] }, 'linear'],
  [0.1, { n: [0, 24, 0], f: [40, 14, -4], a: [40, 40, -16, 40], trunk: 8, head: 14, b: [86, 13] }, 'linear'],
  [0.2, { n: [4, 26, 0], f: [12, 26, 0], a: [8, 40, 8, 40], trunk: 10, head: 4, b: [139, 15] }, 'linear'],
  [0.32, { n: [4, 24, 0], f: [4, 26, 0], a: [14, 40, 4, 40], trunk: 10, head: 6, b: [112, 14] }],
  [0.44, { n: [10, 24, 0], f: [0, 24, 0], a: [20, 40, -6, 40], trunk: 10, head: 18, b: [66, 12] }],
  [0.56, { n: [26, 22, -2], f: [-2, 26, 0], a: [28, 40, -14, 40], trunk: 10, head: 24, b: [34, G] }],
  [0.68, { n: [8, 28, 0], f: [-4, 26, 0], a: [18, 40, -6, 40], trunk: 10, head: 24, b: [42, G] }],
  [0.82, { n: [0, 24, 0], f: [-30, 56, -6], a: [-14, 40, 40, 40], trunk: 8, head: 24, b: [38, G] }],
], { props: [{ type: 'wall', x: 150, w: 14, h: 200 }, { type: 'wallTarget', x: 150, h: 40 }] }));

// 36. recepción + giro tipo Cruyff, jugando con la pared
add(mk('giro_cruyff_pared', 2.8, [
  [0, { n: [26, 12, -4], f: [0, 24, 0], a: [-14, 40, 36, 40], trunk: 8, head: 24, b: [36, G], yaw: 0 }, 'linear'],
  [0.08, { n: [40, 14, -4], f: [0, 24, 0], a: [-16, 40, 40, 40], trunk: 8, head: 14, b: [88, 13], yaw: 0 }, 'linear'],
  [0.16, { n: [10, 26, 0], f: [0, 24, 0], a: [8, 40, 8, 40], trunk: 10, head: 4, b: [139, 15], yaw: 0 }, 'linear'],
  [0.3, { n: [8, 24, 0], f: [0, 24, 0], a: [20, 40, -6, 40], trunk: 10, head: 18, b: [78, 12], yaw: 0 }],
  [0.4, { n: [62, 66, 8], f: [-2, 24, 0], a: [40, 40, 14, 40], trunk: 10, head: 26, b: [38, G], yaw: 15 }],
  [0.52, { n: [-12, 60, 4], f: [6, 38, 0], a: [70, 30, 0, 30], trunk: 26, head: 18, b: [10, G], yaw: 95 }],
  [0.64, { n: [-6, 48, 4], f: [8, 44, 0], a: [90, 20, -20, 20], trunk: 22, head: 4, b: [-14, G], yaw: 180 }],
  [0.78, { n: [-14, 40, 0], f: [26, 30, -8], a: [30, 60, -20, 60], trunk: 22, head: 12, b: [-44, G], yaw: 180 }],
  [0.9, { n: [-20, 48, -6], f: [8, 28, 0], a: [26, 70, -26, 70], trunk: 12, head: 20, b: null, yaw: 360 }],
], { props: [{ type: 'wall', x: 150, w: 14, h: 200 }, { type: 'wallTarget', x: 150, h: 40 }] }));

// 37. hablar/comunicar: señala con el brazo y pide el balón
add(mk('hablar_comunicar', 2.0, [
  [0, { n: [6, 20, 0], f: [-6, 22, 0], a: [4, 30, -6, 40], trunk: 6, head: -4, b: null }],
  [0.15, { n: [8, 24, 0], f: [-6, 22, 0], a: [100, 8, -8, 40], trunk: 4, head: -8, b: null }],
  [0.3, { n: [8, 24, 0], f: [-6, 22, 0], a: [112, 4, -10, 40], trunk: 2, head: -12, b: null }],
  [0.45, { n: [10, 28, 0], f: [-8, 24, 0], a: [150, 10, -12, 50], trunk: 2, head: -16, b: null }],
  [0.6, { n: [8, 24, 0], f: [-6, 22, 0], a: [112, 4, -10, 40], trunk: 4, head: -10, b: null }],
  [0.75, { n: [6, 22, 0], f: [-6, 22, 0], a: [60, 40, 20, 60], trunk: 6, head: -4, b: null }],
  [0.88, { n: [6, 20, 0], f: [-6, 22, 0], a: [20, 30, -6, 40], trunk: 6, head: -2, b: null }],
]));

export const BALL_MOTION_IDS = BALL_IDS;
export default MOTIONS;
