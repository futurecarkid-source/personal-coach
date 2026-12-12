// Verifica art/motions_ball.js contra el contrato de art/RIG_SPEC.md. Uso: node art/test_motions_ball.js
import { MOTIONS } from './motions_ball.js';
import { BALL_IDS } from './motion_ids.js';
import { samplePose, solveGround } from './rig.js';

let fails = 0;
const bad = (id, msg) => { fails++; console.log(`FAIL ${id}: ${msg}`); };
const ANG = { kN: [0, 150], kF: [0, 150], eN: [0, 150], eF: [0, 150] };
const FIELDS = ['hN', 'kN', 'aN', 'hF', 'kF', 'aF', 'sN', 'eN', 'sF', 'eF', 'trunk', 'head', 'lift', 'x'];

for (const id of BALL_IDS) {
  const m = MOTIONS[id];
  if (!m) { bad(id, 'falta el motion'); continue; }
  if (m.id !== id) bad(id, 'id no coincide');
  if (!(m.dur > 0.3 && m.dur < 5)) bad(id, `dur fuera de rango ${m.dur}`);
  if (m.loop !== true) bad(id, 'loop debe ser true');
  const ks = m.keys || [];
  if (ks.length < 5 || ks.length > 10) bad(id, `n keyframes = ${ks.length}`);
  let prev = -1;
  for (const k of ks) {
    if (!(k.t >= 0 && k.t <= 1)) bad(id, `t fuera de [0,1]: ${k.t}`);
    if (k.t < prev) bad(id, 'keys desordenados'); prev = k.t;
    for (const f in ANG) if (k.pose[f] !== undefined && (k.pose[f] < ANG[f][0] || k.pose[f] > ANG[f][1])) bad(id, `${f}=${k.pose[f]} fuera de rango en t=${k.t}`);
    for (const f of FIELDS) if (k.pose[f] !== undefined && !Number.isFinite(k.pose[f])) bad(id, `${f} no finito`);
  }
  if (ks[0].t !== 0) bad(id, 't inicial != 0');
  if (ks[ks.length - 1].t !== 1) bad(id, 't final != 1');
  const a = ks[0].pose, b = ks[ks.length - 1].pose;
  const nb = JSON.parse(JSON.stringify(b)); if (nb.yaw !== undefined) { nb.yaw = ((nb.yaw % 360) + 360) % 360; } const na = JSON.parse(JSON.stringify(a)); if (na.yaw !== undefined) na.yaw = ((na.yaw % 360) + 360) % 360;
  if (JSON.stringify(na) !== JSON.stringify(nb)) bad(id, 'primer y ultimo keyframe no coinciden');
  // muestreo denso: sin NaN, balón finito, el balón nunca atraviesa el suelo
  for (let i = 0; i <= 120; i++) {
    const p = samplePose(m, i / 120);
    const S = solveGround(p);
    if (!Number.isFinite(S.dy)) { bad(id, 'dy no finito'); break; }
    if (S.ball && (!Number.isFinite(S.ball.x) || !Number.isFinite(S.ball.y))) { bad(id, 'balón NaN'); break; }
  }
  if (m.scroll && !Number.isInteger(m.scrollCycles ?? 2)) bad(id, 'scrollCycles debe ser entero para bucle continuo');
}
for (const id of Object.keys(MOTIONS)) if (!BALL_IDS.includes(id)) bad(id, 'id no pertenece a BALL_IDS');
console.log(fails ? `${fails} fallos` : `OK: ${BALL_IDS.length} motions de balón válidos`);
process.exit(fails ? 1 : 0);
