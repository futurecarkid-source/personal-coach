// Esqueleto canónico (22 huesos) + cinemática directa + IK de dos huesos. Puro (sin DOM).
import { DEG, QID, qAxis, qFromBasis, qMul, qRot, v3, type Quat, type Vec3 } from './math';

export const BODY = {
  hipsY: 0.95, // altura de la pelvis con el personaje de pie
  spine: 0.12, chest: 0.2, neck: 0.2, head: 0.11,
  shoulderX: 0.185, shoulderY: 0.15,
  hipX: 0.09, hipDrop: 0.04,
  thigh: 0.44, shin: 0.43, ankleH: 0.08, toeLen: 0.17, heelLen: 0.06,
  upperArm: 0.3, foreArm: 0.26, hand: 0.1,
  ballR: 0.11,
} as const;

export type Side = 'L' | 'R';
const sgn = (s: Side) => (s === 'L' ? 1 : -1);

export type Joint = { pos: Vec3; rot: Quat };
export type BodyState = {
  hips: Joint; spine: Joint; chest: Joint; neck: Joint; head: Joint;
  shoulderL: Joint; shoulderR: Joint;
  upperArmL: Joint; upperArmR: Joint; lowerArmL: Joint; lowerArmR: Joint; handL: Joint; handR: Joint;
  upperLegL: Joint; upperLegR: Joint; lowerLegL: Joint; lowerLegR: Joint; footL: Joint; footR: Joint;
  /** Puntos de la suela (mundo): talón y punta, por lado. */
  soles: Record<Side, { heel: Vec3; toe: Vec3 }>;
  /** Fin de la mano / punta del pie (para dibujo). */
  handTip: Record<Side, Vec3>;
};

export type Arm =
  | { flexDeg?: number; abductDeg?: number; rotDeg?: number; elbowDeg?: number }
  | { reachTo: Vec3; pole?: Vec3 };
export type Leg =
  | { hipFlexDeg?: number; hipAbdDeg?: number; hipRotDeg?: number; kneeDeg?: number; ankleDeg?: number }
  | { footTo: Vec3; footPitchDeg?: number; footYawDeg?: number; pole?: Vec3 };
export type PoseParams = {
  pelvis?: { tiltDeg?: number; rotDeg?: number };
  trunk?: { flexDeg?: number; sideBendDeg?: number; rotDeg?: number };
  head?: { flexDeg?: number; rotDeg?: number };
  armL?: Arm; armR?: Arm; legL?: Leg; legR?: Leg;
};
export type RootParams = { drop?: number; lift?: number; shift?: [number, number]; rotYDeg?: number };

/** Posición del punto de apoyo de la suela bajo el tobillo. */
export function standFoot(side: Side, spread = 0.1): Vec3 {
  return [sgn(side) * (BODY.hipX + spread - 0.1 + 0.0), 0, 0.02];
}

/** IK analítico de dos huesos: devuelve la posición de la articulación media. */
export function solveTwoBone(root: Vec3, target: Vec3, l1: number, l2: number, pole: Vec3): { mid: Vec3; end: Vec3 } {
  let d = v3.sub(target, root);
  let dist = v3.len(d);
  const maxReach = (l1 + l2) * 0.9995;
  const minReach = Math.abs(l1 - l2) + 1e-4;
  const dir = v3.norm(d);
  dist = Math.min(Math.max(dist, minReach), maxReach);
  d = v3.scale(dir, dist);
  const end = v3.add(root, d);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  const p = v3.sub(pole, v3.scale(dir, v3.dot(pole, dir)));
  const pn = v3.len(p) < 1e-6 ? ([0, 0, 1] as Vec3) : v3.norm(p);
  const mid = v3.add(v3.add(root, v3.scale(dir, a)), v3.scale(pn, h));
  return { mid, end };
}

/** Orientación de un hueso que apunta (hacia −y local) en `dir`, con "anterior" lo más cercano a `hint`. */
export function boneFromDir(dir: Vec3, hint: Vec3): Quat {
  const y = v3.scale(v3.norm(dir), -1);
  let z = v3.sub(hint, v3.scale(y, v3.dot(hint, y)));
  if (v3.len(z) < 1e-5) z = [0, 0, 1];
  z = v3.norm(z);
  const x = v3.cross(y, z);
  return qFromBasis(x, y, z);
}

const J = (pos: Vec3, rot: Quat): Joint => ({ pos, rot });
const place = (parent: Joint, offset: Vec3, local: Quat = QID): Joint =>
  J(v3.add(parent.pos, qRot(parent.rot, offset)), qMul(parent.rot, local));

export function resolveBody(p: PoseParams, root: RootParams = {}): BodyState {
  const yaw = root.rotYDeg ?? 0;
  const shift = root.shift ?? [0, 0];
  const hipsRot = qMul(qMul(qAxis('y', yaw + (p.pelvis?.rotDeg ?? 0)), qAxis('x', p.pelvis?.tiltDeg ?? 0)), QID);
  const hips = J([shift[0], BODY.hipsY - (root.drop ?? 0) + (root.lift ?? 0), shift[1]], hipsRot);

  const tr = p.trunk ?? {};
  const f = tr.flexDeg ?? 0, sb = tr.sideBendDeg ?? 0, rt = tr.rotDeg ?? 0;
  const lumbar = (k: number) => qMul(qMul(qAxis('y', rt * k), qAxis('z', -sb * k)), qAxis('x', f * k));
  const spine = place(hips, [0, BODY.spine, 0], lumbar(0.4));
  const chest = place(spine, [0, BODY.chest, 0], lumbar(0.6));
  const neck = place(chest, [0, BODY.neck, 0]);
  const head = place(neck, [0, BODY.head, 0], qMul(qAxis('y', p.head?.rotDeg ?? 0), qAxis('x', p.head?.flexDeg ?? 0)));

  const forward: Vec3 = qRot(qAxis('y', yaw + (p.pelvis?.rotDeg ?? 0)), [0, 0, 1]);

  const arm = (side: Side) => {
    const a = side === 'L' ? p.armL : p.armR;
    const sh = place(chest, [sgn(side) * BODY.shoulderX, BODY.shoulderY, 0]);
    if (a && 'reachTo' in a) {
      const pole = a.pole ?? [sgn(side) * 0.35, -0.5, -1];
      const { mid, end } = solveTwoBone(sh.pos, a.reachTo, BODY.upperArm, BODY.foreArm, pole);
      const ua = J(sh.pos, boneFromDir(v3.sub(mid, sh.pos), [0, 0, 1]));
      const la = J(mid, boneFromDir(v3.sub(end, mid), [0, 0, 1]));
      const hand = J(end, la.rot);
      return { sh, ua, la, hand };
    }
    const q = a ?? {};
    const local = qMul(qMul(qAxis('z', sgn(side) * (q.abductDeg ?? 0)), qAxis('x', -(q.flexDeg ?? 0))), qAxis('y', q.rotDeg ?? 0));
    const ua = J(sh.pos, qMul(sh.rot, local));
    const la = place(ua, [0, -BODY.upperArm, 0], qAxis('x', -(q.elbowDeg ?? 0)));
    const hand = place(la, [0, -BODY.foreArm, 0]);
    return { sh, ua, la, hand };
  };
  const leg = (side: Side) => {
    const l = side === 'L' ? p.legL : p.legR;
    const hipJ = place(hips, [sgn(side) * BODY.hipX, -BODY.hipDrop, 0]);
    if (l && 'footTo' in l) {
      const ankleT = v3.add(l.footTo, [0, BODY.ankleH, 0]);
      const pole = l.pole ?? v3.add(v3.scale(forward, 1), [sgn(side) * 0.12, 0, 0]);
      const { mid, end } = solveTwoBone(hipJ.pos, ankleT, BODY.thigh, BODY.shin, pole);
      const ul = J(hipJ.pos, boneFromDir(v3.sub(mid, hipJ.pos), forward));
      const ll = J(mid, boneFromDir(v3.sub(end, mid), forward));
      const foot = J(end, qMul(qAxis('y', yaw + (p.pelvis?.rotDeg ?? 0) + (l.footYawDeg ?? 0)), qAxis('x', -(l.footPitchDeg ?? 0))));
      return { hipJ, ul, ll, foot };
    }
    const q = l ?? {};
    const local = qMul(qMul(qAxis('z', sgn(side) * (q.hipAbdDeg ?? 0)), qAxis('x', -(q.hipFlexDeg ?? 0))), qAxis('y', sgn(side) * (q.hipRotDeg ?? 0)));
    const ul = J(hipJ.pos, qMul(hips.rot, local));
    const ll = place(ul, [0, -BODY.thigh, 0], qAxis('x', q.kneeDeg ?? 0));
    const foot = place(ll, [0, -BODY.shin, 0], qAxis('x', -(q.ankleDeg ?? 0)));
    return { hipJ, ul, ll, foot };
  };

  const aL = arm('L'), aR = arm('R'), lL = leg('L'), lR = leg('R');
  const sole = (foot: Joint) => ({
    heel: v3.add(foot.pos, qRot(foot.rot, [0, -BODY.ankleH, -BODY.heelLen])),
    toe: v3.add(foot.pos, qRot(foot.rot, [0, -BODY.ankleH, BODY.toeLen])),
  });
  const tip = (h: Joint) => v3.add(h.pos, qRot(h.rot, [0, -BODY.hand, 0]));
  return {
    hips, spine, chest, neck, head,
    shoulderL: aL.sh, shoulderR: aR.sh,
    upperArmL: aL.ua, upperArmR: aR.ua, lowerArmL: aL.la, lowerArmR: aR.la, handL: aL.hand, handR: aR.hand,
    upperLegL: lL.ul, upperLegR: lR.ul, lowerLegL: lL.ll, lowerLegR: lR.ll, footL: lL.foot, footR: lR.foot,
    soles: { L: sole(lL.foot), R: sole(lR.foot) },
    handTip: { L: tip(aL.hand), R: tip(aR.hand) },
  };
}

export const DEG_TO_RAD = DEG;
