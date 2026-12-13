// Rig 2D de perfil (cinemática directa) — Yo+. Contrato: art/RIG_SPEC.md
// Coordenadas de salida: cm, x adelante, y ARRIBA, suelo y=0. Sin DOM (navegador y Node).

export const DIMS = {
  thigh: 40, shank: 39, foot: 23, trunk: 50, neckHead: 28, arm: 27, forearm: 25,
  ankleH: 7,        // altura del tobillo sobre la suela
  heelBack: 5,      // tobillo -> talón (hacia atrás)
  toeFwd: 18,       // tobillo -> punta (hacia adelante)
  headR: 10.5, ballR: 11, handLen: 8,
};

export const NEUTRAL = {
  rot: 0, trunk: 0, head: 0, sN: 4, eN: 12, sF: -4, eF: 12,
  hN: 0, kN: 0, aN: 0, hF: 0, kF: 0, aF: 0, lift: 0, x: 0, yaw: 0, hyaw: 0, abN: 0, abF: 0, aaN: 0, aaF: 0, ball: null,
};

const RAD = Math.PI / 180;
const NUM_KEYS = ['rot', 'trunk', 'head', 'sN', 'eN', 'sF', 'eF', 'hN', 'kN', 'aN', 'hF', 'kF', 'aF', 'lift', 'x', 'yaw', 'hyaw', 'abN', 'abF', 'aaN', 'aaF'];

export function fullPose(p) {
  const o = Object.assign({}, NEUTRAL);
  if (p) for (const k in p) if (p[k] !== undefined) o[k] = p[k];
  for (const k of NUM_KEYS) if (typeof o[k] !== 'number' || !isFinite(o[k])) o[k] = NEUTRAL[k];
  return o;
}

// dirección desde ángulo "colgando": 0 = abajo, + = adelante
const dirDown = (deg) => [Math.sin(deg * RAD), -Math.cos(deg * RAD)];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s];

function leg(hip, h, k, a) {
  const d1 = dirDown(h);
  const knee = add(hip, d1, DIMS.thigh);
  const sAng = h - k;
  const d2 = dirDown(sAng);
  const ankle = add(knee, d2, DIMS.shank);
  const th = sAng + 90 + a;               // dirección del pie (talón->punta), 90 = horizontal hacia adelante
  const f = dirDown(th);
  const g = [-Math.cos(th * RAD), -Math.sin(th * RAD)]; // "abajo" del pie
  const heel = add(add(ankle, f, -DIMS.heelBack), g, DIMS.ankleH);
  const toe = add(add(ankle, f, DIMS.toeFwd), g, DIMS.ankleH);
  return { hip, knee, ankle, heel, toe, footAng: th, shankAng: sAng, thighAng: h };
}

function arm(sh, s, e) {
  const elbow = add(sh, dirDown(s), DIMS.arm);
  const fAng = s + e;
  const wrist = add(elbow, dirDown(fAng), DIMS.forearm);
  const hand = add(wrist, dirDown(fAng), DIMS.handLen);
  return { shoulder: sh, elbow, wrist, hand, upperAng: s, foreAng: fAng };
}

function rotCW(pt, rot) {
  const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD);
  return [pt[0] * c + pt[1] * s, -pt[0] * s + pt[1] * c];
}

/**
 * Cinemática directa + auto-suelo.
 * Devuelve { pose, joints:{hip,shoulder,neck,head,headTop,headAng,N:{...},F:{...}}, ball, dy, minY }
 * joints en cm absolutos (x incluye pose.x, y sobre el suelo). dy = traslación vertical aplicada.
 */
export function solveGround(poseIn) {
  const pose = fullPose(poseIn);
  const hip = [0, 0];
  const tAng = pose.trunk;                       // 0 = vertical, + adelante
  const tdir = [Math.sin(tAng * RAD), Math.cos(tAng * RAD)];
  const shoulder = add(hip, tdir, DIMS.trunk);
  const hAng = tAng + pose.head;
  const hdir = [Math.sin(hAng * RAD), Math.cos(hAng * RAD)];
  const neck = add(shoulder, tdir, 2);
  const headC = add(shoulder, hdir, DIMS.neckHead - DIMS.headR);
  const headTop = add(shoulder, hdir, DIMS.neckHead);
  const J = {
    hip, shoulder, neck, head: headC, headTop, trunkAng: tAng, headAng: hAng,
    N: Object.assign(leg(hip, pose.hN, pose.kN, pose.aN), { arm: arm(shoulder, pose.sN, pose.eN) }),
    F: Object.assign(leg(hip, pose.hF, pose.kF, pose.aF), { arm: arm(shoulder, pose.sF, pose.eF) }),
  };
  // rotación global alrededor de la cadera
  const R = (p) => rotCW(p, pose.rot);
  const rot = {
    hip: R(hip), shoulder: R(shoulder), neck: R(neck), head: R(headC), headTop: R(headTop),
    trunkAng: tAng + pose.rot, headAng: hAng + pose.rot,
  };
  for (const side of ['N', 'F']) {
    const L = J[side], A = L.arm;
    rot[side] = {
      hip: R(L.hip), knee: R(L.knee), ankle: R(L.ankle), heel: R(L.heel), toe: R(L.toe),
      footAng: L.footAng - pose.rot, shankAng: L.shankAng - pose.rot, thighAng: L.thighAng - pose.rot,
      arm: {
        shoulder: R(A.shoulder), elbow: R(A.elbow), wrist: R(A.wrist), hand: R(A.hand),
        upperAng: A.upperAng - pose.rot, foreAng: A.foreAng - pose.rot,
      },
    };
  }
  // punto más bajo (con radios de volumen)
  const cands = [
    [rot.hip, 10], [rot.shoulder, 8], [rot.head, DIMS.headR],
  ];
  for (const side of ['N', 'F']) {
    const L = rot[side];
    cands.push([L.heel, 0], [L.toe, 0], [L.knee, 6], [L.arm.elbow, 4.5], [L.arm.hand, 4.5]);
  }
  let minY = Infinity;
  for (const [p, r] of cands) minY = Math.min(minY, p[1] - r);
  const dy = -minY + pose.lift;
  const T = (p) => [p[0] + pose.x, p[1] + dy];
  const out = {
    hip: T(rot.hip), shoulder: T(rot.shoulder), neck: T(rot.neck), head: T(rot.head), headTop: T(rot.headTop),
    trunkAng: rot.trunkAng, headAng: rot.headAng,
  };
  for (const side of ['N', 'F']) {
    const L = rot[side], A = L.arm;
    out[side] = {
      hip: T(L.hip), knee: T(L.knee), ankle: T(L.ankle), heel: T(L.heel), toe: T(L.toe),
      footAng: L.footAng, shankAng: L.shankAng, thighAng: L.thighAng,
      arm: {
        shoulder: T(A.shoulder), elbow: T(A.elbow), wrist: T(A.wrist), hand: T(A.hand),
        upperAng: A.upperAng, foreAng: A.foreAng,
      },
    };
  }
  let ball = null;
  if (pose.ball && typeof pose.ball === 'object') {
    // ball.y = altura del CENTRO sobre el suelo (se limita a >= radio para no hundirse)
    ball = { x: pose.x + (pose.ball.x || 0), y: Math.max(DIMS.ballR, pose.ball.y || 0), spin: pose.ball.spin || 0, r: DIMS.ballR };
  }
  return { pose, joints: out, ball, dy, minY, x: pose.x };
}

const SWAP = [['sN', 'sF'], ['eN', 'eF'], ['hN', 'hF'], ['kN', 'kF'], ['aN', 'aF'], ['abN', 'abF'], ['aaN', 'aaF']];
export function mirrorPose(pose) {
  const o = Object.assign({}, pose);
  for (const [a, b] of SWAP) {
    const hasA = a in pose, hasB = b in pose;
    if (hasA) o[b] = pose[a]; else delete o[b];
    if (hasB) o[a] = pose[b]; else delete o[a];
  }
  if (pose.ball && typeof pose.ball === 'object') o.ball = Object.assign({}, pose.ball);
  return o;
}

export function mirrorMotion(motion) {
  const m = Object.assign({}, motion);
  m.keys = (motion.keys || []).map((k) => Object.assign({}, k, { pose: mirrorPose(k.pose || {}) }));
  if (motion.props) m.props = motion.props.map((p) => Object.assign({}, p));
  return m;
}

// ---- interpolación ----
const EASE = {
  linear: (u) => u,
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  inOut: (u) => u * u * (3 - 2 * u),
};
const ease = (name, u) => (EASE[name] || EASE.inOut)(u);

// Valor de un campo en tNorm, con ciclo (t=1 ≡ t=0). Cada campo usa solo las keys que lo definen.
function sampleField(keys, field, t, loop, isBall) {
  const pts = [];
  for (const k of keys) if (k.pose && field in k.pose) pts.push({ t: k.t, v: k.pose[field], e: k.ease });
  if (!pts.length) return undefined;
  pts.sort((a, b) => a.t - b.t);
  if (pts.length === 1) return pts[0].v;
  let a = null, b = null, ta, tb;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].t <= t) a = pts[i];
    if (pts[i].t > t && !b) b = pts[i];
  }
  if (!a) { // antes de la primera: segmento envolvente desde la última
    if (!loop) return pts[0].v;
    a = pts[pts.length - 1]; ta = a.t - 1; b = pts[0]; tb = b.t;
  } else if (!b) {
    if (!loop) return a.v;
    ta = a.t; b = pts[0]; tb = b.t + 1;
  } else { ta = a.t; tb = b.t; }
  const span = tb - ta;
  const u = span <= 1e-9 ? 1 : (t - ta) / span;
  const w = ease(a.e, Math.min(1, Math.max(0, u)));
  if (isBall) {
    const va = a.v, vb = b.v;
    if (!va || !vb) return w < 1 ? va : vb; // sin balón en un extremo: mantener hasta el final del tramo
    return {
      x: va.x + (vb.x - va.x) * w, y: va.y + (vb.y - va.y) * w,
      spin: (va.spin || 0) + ((vb.spin || 0) - (va.spin || 0)) * w,
    };
  }
  return a.v + (b.v - a.v) * w;
}

export function samplePose(motion, tNorm) {
  const loop = motion.loop !== false;
  let t = tNorm + (loop ? (motion.phase || 0) : 0);   // phase: desfase del ciclo (miniatura = pose más reconocible)
  if (loop) { t = ((t % 1) + 1) % 1; } else t = Math.min(1, Math.max(0, t));
  const keys = motion.keys || [];
  const out = {};
  for (const f of NUM_KEYS) {
    const v = sampleField(keys, f, t, loop, false);
    if (v !== undefined) out[f] = v;
  }
  const b = sampleField(keys, 'ball', t, loop, true);
  if (b !== undefined) out.ball = b;
  return out;
}

export default { DIMS, NEUTRAL, fullPose, solveGround, mirrorPose, mirrorMotion, samplePose };
