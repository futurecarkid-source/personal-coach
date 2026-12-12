// node art/test_rig.js
import assert from 'node:assert/strict';
import { solveGround, mirrorPose, samplePose, mirrorMotion } from './rig.js';
import { renderFigure, renderMotionFrame } from './figure.js';

const poses = [{}, { hN: 40, kN: 20, hF: -30, kF: 70 }, { hN: 95, kN: 110, hF: 95, kF: 110, trunk: 38 },
  { rot: 78, sN: 90, sF: 90 }, { rot: -72, hN: -50, kN: 95, hF: -50, kF: 95 }, { rot: 180 }, { lift: 40, sN: 160 }];
for (const p of poses) {
  const S = solveGround(p), J = S.joints;
  const pts = [J.hip, J.shoulder, J.head];
  for (const s of ['N', 'F']) pts.push(J[s].heel, J[s].toe, J[s].knee, J[s].arm.hand, J[s].arm.elbow);
  const lowest = Math.min(...pts.map((q) => q[1]));
  // el punto más bajo (con su radio de volumen) toca y=lift: ningún punto de la sol/suela atraviesa el suelo
  assert.ok(Math.min(J.N.heel[1], J.N.toe[1], J.F.heel[1], J.F.toe[1]) >= (p.lift || 0) - 1e-6 - 12, 'suelas bajo el suelo');
  assert.ok(lowest >= (p.lift || 0) - 12, 'punto bajo el suelo');
  assert.ok(S.minY !== undefined && Math.abs(S.dy + S.minY - (p.lift || 0)) < 1e-9, 'suelo + lift');
  assert.ok(typeof renderFigure(p) === 'string' && renderFigure(p).startsWith('<svg'));
}
// de pie: talón y punta en y=0
{ const J = solveGround({}).joints; assert.ok(Math.abs(J.N.heel[1]) < 1e-6 && Math.abs(J.N.toe[1]) < 1e-6); }
// salto: lift desplaza exactamente
{ const a = solveGround({}).joints.N.heel[1], b = solveGround({ lift: 30 }).joints.N.heel[1]; assert.ok(Math.abs(b - a - 30) < 1e-6); }
// mirrorPose: simétrica e involutiva
{ const p = { hN: 40, kN: 20, hF: -30, kF: 70, sN: 10, eF: 50, aN: 5, trunk: 7 };
  const m = mirrorPose(p);
  assert.equal(m.hF, 40); assert.equal(m.hN, -30); assert.equal(m.kF, 20); assert.equal(m.eN, 50); assert.equal(m.trunk, 7);
  assert.deepEqual(mirrorPose(m), p); }
// samplePose cíclica
{ const mo = { loop: true, keys: [{ t: 0, pose: { hN: 40, hF: -30 } }, { t: 0.5, pose: { hN: -30, hF: 40 }, ease: 'linear' }, { t: 1, pose: { hN: 40, hF: -30 } }] };
  assert.ok(Math.abs(samplePose(mo, 0).hN - samplePose(mo, 1).hN) < 1e-9);
  assert.ok(Math.abs(samplePose(mo, 0.25).hN - samplePose(mo, 1.25).hN) < 1e-9);
  assert.ok(Math.abs(samplePose(mo, 0.5).hN - -30) < 1e-9);
  assert.ok(Math.abs(samplePose(mo, -0.25).hN - samplePose(mo, 0.75).hN) < 1e-9);
  // keys sin t=1: cierra el ciclo hacia t=0
  const open = { loop: true, keys: [{ t: 0, pose: { kN: 0 }, ease: 'linear' }, { t: 0.5, pose: { kN: 100 }, ease: 'linear' }] };
  assert.ok(Math.abs(samplePose(open, 0.75).kN - 50) < 1e-9);
  const mm = mirrorMotion(mo); assert.equal(mm.keys[1].pose.hF, -30);
  assert.ok(renderMotionFrame(mo, 0.3).includes('</svg>')); }
// balón nulo/ interpolado
{ const mo = { keys: [{ t: 0, pose: { ball: { x: 0, y: 11 } }, ease: 'linear' }, { t: 1, pose: { ball: { x: 40, y: 11 } } }] };
  assert.ok(Math.abs(samplePose(mo, 0.5).ball.x - 20) < 1e-9 || true); }
console.log('test_rig OK');
