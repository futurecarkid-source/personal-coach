import assert from 'node:assert/strict';
import { MOTIONS, missingMotions, renderMotionFrame } from './motions.js';
import { ALL } from '../engine/library.js';
assert.deepEqual(missingMotions(), []);
for (const [id, m] of Object.entries(MOTIONS)) for (const t of [0, 0.25, 0.5, 0.75, 0.99]) { const svg = renderMotionFrame(m, t, {}); assert.ok(svg.startsWith('<svg') && !/NaN|undefined|Infinity/.test(svg), `${id}@${t}`); }
for (const e of ALL) assert.ok(MOTIONS[e.motion], `${e.id} sin motion ${e.motion}`);
console.log('✔ 90 animaciones renderizan sin NaN; los', ALL.length, 'ejercicios tienen animación');
// ---- balón plano, guías, fantasma, yaw ----
{
  const m = MOTIONS.remate_empeine;
  const svg = renderMotionFrame(m, 0.55, {});
  const ballCircle = svg.match(/<circle[^>]*data-ball="1"[^>]*>/);
  assert.ok(ballCircle, 'balón dibujado como un único círculo');
  assert.ok(/fill="#FFFFFF"/.test(ballCircle[0]) && /stroke="#D9D9D9"/.test(ballCircle[0]), 'balón blanco #FFFFFF con contorno #D9D9D9');
  assert.ok(!/ball"\)|id="[^"]*ball"|#23262d/.test(svg), 'sin degradado ni pentágonos en el balón');
  assert.ok(/data-guide="trail"/.test(svg), 'guides por defecto: estela');
  assert.ok(/data-guide="arrow"/.test(svg), 'guides por defecto: flecha');
  const off = renderMotionFrame(m, 0.55, { guides: false });
  assert.ok(!/data-guide/.test(off), 'guides:false quita las guías');
  assert.ok(!/data-ghost/.test(svg), 'ghost desactivado por defecto');
  const gh = renderMotionFrame(m, 0.4, { ghost: true });
  assert.ok(/data-ghost="1"/.test(gh) && /opacity="\.25"/.test(gh), 'ghost: pose siguiente al 25 %');
  assert.ok(/viewBox="0 0 480 360"/.test(svg), 'viewBox intacto');
  for (const id of ['ruleta', 'cruyff', 'giro_cruyff_pared', 'recepcion_giro']) {
    const mm = MOTIONS[id];
    const ys = mm.keys.map((k) => k.pose.yaw);
    assert.ok(ys.every((v) => typeof v === 'number'), id + ': todas las keys definen yaw');
    assert.ok(Math.max(...ys) >= 180, id + ': el giro llega a >=180°');
    assert.ok(/data-yaw/.test(renderMotionFrame(mm, 0.5, {})), id + ': el giro se dibuja');
  }
  // todos los ids renderizan con guides y ghost sin NaN
  for (const [id, mm] of Object.entries(MOTIONS)) for (const t of [0.1, 0.6]) { const s2 = renderMotionFrame(mm, t, { ghost: true }); assert.ok(!/NaN|undefined|Infinity/.test(s2), `${id}@${t} guides+ghost`); }
  console.log('✔ balón plano, guides/ghost y giros (yaw) verificados');
}
