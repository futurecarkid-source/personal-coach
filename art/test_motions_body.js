// node art/test_motions_body.js — verifica art/motions_body.js
import { MOTIONS } from './motions_body.js';
import { BODY_IDS } from './motion_ids.js';
import { samplePose, solveGround } from './rig.js';

let fails = 0;
const fail = (m) => { fails++; console.error('FAIL', m); };
const ok = (c, m) => { if (!c) fail(m); };

const RANGE = {
  rot: [-130, 190], trunk: [-30, 90], head: [-60, 60],
  sN: [-190, 280], sF: [-190, 280], eN: [0, 150], eF: [0, 150],
  hN: [-80, 125], hF: [-80, 125], kN: [0, 170], kF: [0, 170],
  aN: [-110, 45], aF: [-110, 45], lift: [0, 60], x: [-80, 80],
};
const NUM = Object.keys(RANGE);

ok(BODY_IDS.length === 53, 'BODY_IDS debe tener 53 ids, tiene ' + BODY_IDS.length);
for (const id of BODY_IDS) ok(MOTIONS[id], 'falta motion ' + id);
for (const id of Object.keys(MOTIONS)) ok(BODY_IDS.includes(id), 'motion no registrado en BODY_IDS: ' + id);

for (const id of BODY_IDS) {
  const m = MOTIONS[id]; if (!m) continue;
  ok(m.id === id, id + ': id interno distinto');
  ok(m.loop === true, id + ': loop debe ser true');
  ok(typeof m.dur === 'number' && m.dur >= 0.3 && m.dur <= 20, id + ': dur fuera de rango ' + m.dur);
  ok(Array.isArray(m.keys) && m.keys.length >= 5 && m.keys.length <= 17, id + ': nº de keys ' + (m.keys && m.keys.length));
  const ts = m.keys.map((k) => k.t);
  ok(ts[0] === 0, id + ': primera key debe ser t=0');
  ok(ts[ts.length - 1] === 1, id + ': última key debe ser t=1');
  for (let i = 1; i < ts.length; i++) ok(ts[i] > ts[i - 1], id + ': t no estrictamente creciente en ' + i);
  // bucle cerrado: t=0 y t=1 idénticas campo a campo
  const a = m.keys[0].pose, b = m.keys[m.keys.length - 1].pose;
  for (const f of Object.keys(a)) ok(JSON.stringify(a[f]) === JSON.stringify(b[f]), `${id}: bucle abierto en ${f} (${a[f]} vs ${b[f]})`);
  // todas las keys definen los mismos campos (si no, samplePose interpola solo entre las que lo definen)
  const f0 = Object.keys(a).sort().join();
  for (const k of m.keys) ok(Object.keys(k.pose).sort().join() === f0, id + ': keys con campos distintos en t=' + k.t);
  // rangos de ángulos
  for (const k of m.keys) for (const f of NUM) {
    const v = k.pose[f]; if (v === undefined) continue;
    ok(typeof v === 'number' && isFinite(v), `${id} t=${k.t}: ${f} no numérico`);
    ok(v >= RANGE[f][0] && v <= RANGE[f][1], `${id} t=${k.t}: ${f}=${v} fuera de [${RANGE[f]}]`);
  }
  // continuidad del bucle: muestreo fino, sin saltos grandes entre muestras consecutivas
  const N = 240; let prev = samplePose(m, 0);
  for (let i = 1; i <= N; i++) {
    const cur = samplePose(m, i / N);
    for (const f of NUM) if (f in cur && f in prev) {
      const jump = Math.abs(cur[f] - prev[f]);
      const lim = f === 'lift' || f === 'x' ? 40 : 90;
      ok(jump <= lim, `${id}: salto brusco en ${f} (${jump.toFixed(1)}) cerca de t=${(i / N).toFixed(3)}`);
    }
    prev = cur;
  }
  ok(Math.abs(JSON.stringify(samplePose(m, 0)) === JSON.stringify(samplePose(m, 1)) ? 0 : 1) === 0, id + ': samplePose(0) != samplePose(1)');
  // solveGround: nada bajo el suelo y sin NaN
  for (let i = 0; i < 40; i++) {
    const S = solveGround(samplePose(m, i / 40));
    const J = S.joints;
    const pts = [J.hip, J.shoulder, J.head, J.N.heel, J.N.toe, J.F.heel, J.F.toe, J.N.arm.hand, J.F.arm.hand, J.N.knee, J.F.knee];
    for (const p of pts) { ok(p.every(isFinite), id + ': NaN'); ok(p[1] >= -0.5, `${id}: articulación bajo el suelo (${p[1].toFixed(1)}) t=${(i / 40).toFixed(2)}`); }
    ok(Math.min(...pts.map((p) => p[1])) <= S.pose.lift + 12, id + ': cuerpo flotando sin lift (t=' + (i / 40).toFixed(2) + ')');
  }
  // props válidos
  for (const p of m.props || []) ok(['wall', 'goal', 'marks', 'rope', 'mat', 'bench', 'hill', 'wallTarget', 'band'].includes(p.type), id + ': prop desconocido ' + p.type);
}
// ritmos clave
const dur = (id) => MOTIONS[id].dur;
ok(dur('sentadilla') >= 2.5 && dur('sentadilla') <= 3.5, 'sentadilla ~3 s');
ok(dur('pogo') <= 0.45, 'pogo ~0.35 s');
ok(dur('respiracion_sentado') === 16, 'respiración cuadrada = 16 s');
{
  const m = MOTIONS.respiracion_sentado; const d = m.keys.map((k) => k.t);
  ok(d.includes(0.25) && d.includes(0.5) && d.includes(0.75), 'respiración: 4 fases en 0/.25/.5/.75');
}
{ // sentadilla: bajada más lenta que subida
  const m = MOTIONS.sentadilla; const h = (t) => samplePose(m, t).hN;
  let tb = 0; for (let t = 0; t <= 1; t += 0.005) if (h(t) > h(tb)) tb = t;
  let tDown0 = 0; for (let t = 0; t <= tb; t += 0.005) if (h(t) > 5) { tDown0 = t; break; }
  let tUp1 = 1; for (let t = 1; t >= tb; t -= 0.005) if (h(t) > 5) { tUp1 = t; break; }
  ok((tb - tDown0) > (tUp1 - tb) * 1.4, 'sentadilla: bajada debe ser más lenta que la subida');
}
if (fails) { console.error(`\n${fails} fallos`); process.exit(1); }
console.log(`OK: ${BODY_IDS.length} motions de cuerpo verificados`);
