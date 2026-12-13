import assert from 'node:assert/strict';
import * as E from '../engine/index.js';
import * as G from './synth_pose.js';
const { analyzeForm, FORM_KINDS, findReps, jointAngle, detectSide } = E;
let fails = 0; const t = (n, f) => { try { f(); console.log('✔', n); } catch (e) { fails++; console.error('✘', n, '\n  ', e.message); process.exitCode = 1; } };
const ids = (r) => r.issues.map((i) => i.id);
const has = (r, id) => assert.ok(ids(r).includes(id), `esperaba "${id}", hubo: ${ids(r).join(',') || '(nada)'} score=${r.score} m=${JSON.stringify(r.metrics)}`);
const not = (r, id) => assert.ok(!ids(r).includes(id), `no esperaba "${id}" score=${r.score} m=${JSON.stringify(r.metrics)}`);

t('FORM_KINDS: ejercicios completos con guía de cámara de 3-4 puntos', () => {
  const need = ['flexion', 'sentadilla', 'plancha', 'zancada', 'puente', 'salto', 'una_pierna', 'patada'];
  for (const id of need) { const k = FORM_KINDS.find((x) => x.id === id); assert.ok(k, id); assert.ok(k.name && k.view && k.distance, id); assert.ok(k.camera.length >= 3 && k.camera.length <= 4, id); }
  assert.ok(Object.isFrozen(FORM_KINDS));
});
t('utilidades: ángulo, histéresis de repeticiones, lado visible', () => {
  assert.ok(Math.abs(jointAngle({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }) - 90) < 1e-9);
  const sig = Array.from({ length: 100 }, (_, i) => 120 + 50 * Math.cos(i / 100 * Math.PI * 2 * 4)); assert.equal(findReps(sig).reps.length, 4);
  assert.equal(findReps(sig.map((v) => 150 + (v - 150) * 0.05)).reps.length, 0, 'ruido pequeño no cuenta');
  const fr = G.pushupFrames({ reps: 2 }); assert.equal(detectSide(fr), 'right');
  const sw = fr.map((f) => f.map((p, i) => (i < 33 ? { ...p, visibility: 1 - p.visibility + 0.3 } : p))); assert.equal(detectSide(sw), 'left');
});
t('entradas malas: sin datos / ejercicio desconocido, no revienta', () => {
  assert.equal(analyzeForm('flexion', [], {}).score, null); assert.equal(analyzeForm('flexion', [null, null, null, null, null, null], {}).score, null);
  assert.equal(analyzeForm('baile', G.pushupFrames()).issues[0].id, 'ejercicio_desconocido'); assert.equal(analyzeForm('flexion', undefined).score, null);
  const r = analyzeForm('flexion', G.plankFrames({ seconds: 10 })); assert.equal(r.score, null); has(r, 'sin_datos'); // sin repeticiones
});
t('seguridad: nota siempre presente y dolor => parar', () => {
  const r = analyzeForm('flexion', G.pushupFrames(), { fps: 10, pain: true }); assert.match(r.safety, /dolor/); has(r, 'dolor'); assert.ok(r.score <= 75);
});

// ---- flexión ----
t('flexión buena: 6 reps, puntaje alto, sin issues', () => {
  const r = analyzeForm('flexion', G.pushupFrames(), { fps: 10 });
  assert.equal(r.reps, 6); assert.ok(r.score >= 90, 'score ' + r.score); assert.deepEqual(ids(r), []); assert.ok(r.goodPoints.length >= 3); assert.equal(r.metrics.side, 'right');
});
t('flexión: cadera caída', () => { const r = analyzeForm('flexion', G.pushupFrames({ sag: 0.12 }), { fps: 10 }); has(r, 'cadera_caida'); not(r, 'cadera_alta'); assert.ok(r.score < 90); });
t('flexión: cadera arriba', () => { const r = analyzeForm('flexion', G.pushupFrames({ sag: -0.13 }), { fps: 10 }); has(r, 'cadera_alta'); not(r, 'cadera_caida'); });
t('flexión: poca profundidad', () => { const g = analyzeForm('flexion', G.pushupFrames(), { fps: 10 }); const r = analyzeForm('flexion', G.pushupFrames({ bottomH: 0.175 }), { fps: 10 }); has(r, 'profundidad'); assert.ok(r.metrics.elbowAtBottom > g.metrics.elbowAtBottom + 15); assert.ok(r.score < g.score); });
t('flexión: cabeza caída', () => { const r = analyzeForm('flexion', G.pushupFrames({ headDrop: 0.14 }), { fps: 10 }); has(r, 'cabeza_caida'); });
t('flexión: funciona a 15 fps', () => {
  const r = analyzeForm('flexion', G.pushupFrames({ fps: 15 }), { fps: 15 }); assert.equal(r.reps, 6); assert.deepEqual(ids(r), []);
});
t('flexión: tolera frames sin pose (null)', () => { const fr = G.pushupFrames(); for (let i = 3; i < fr.length; i += 9) fr[i] = null; const r = analyzeForm('flexion', fr, { fps: 10 }); assert.equal(r.reps, 6); assert.ok(r.score >= 85); });

// ---- sentadilla ----
t('sentadilla lateral buena', () => { const r = analyzeForm('sentadilla', G.squatFrames(), { fps: 10 }); assert.equal(r.reps, 5); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues)); assert.deepEqual(ids(r), []); });
t('sentadilla: poca profundidad', () => { const r = analyzeForm('sentadilla', G.squatFrames({ kneeBottom: 135 }), { fps: 10 }); has(r, 'profundidad'); assert.ok(r.score < 90); });
t('sentadilla: torso muy inclinado', () => { const r = analyzeForm('sentadilla', G.squatFrames({ leanBottom: 72 }), { fps: 10 }); has(r, 'torso_inclinado'); });
t('sentadilla: talones levantados', () => { const r = analyzeForm('sentadilla', G.squatFrames({ heelLift: 0.07 }), { fps: 10 }); has(r, 'talones'); });
t('sentadilla frontal buena y con rodillas hacia adentro (valgo)', () => {
  const g = analyzeForm('sentadilla', G.squatFrontFrames(), { fps: 10 }); assert.equal(g.metrics.view, 'frontal'); assert.equal(g.reps, 5); assert.deepEqual(ids(g), [], JSON.stringify(g.metrics));
  const b = analyzeForm('sentadilla', G.squatFrontFrames({ valgus: 0.035 }), { fps: 10 }); has(b, 'rodillas_adentro'); assert.ok(b.score < g.score);
  const s = analyzeForm('sentadilla', G.squatFrontFrames({ depth: 0.5 }), { fps: 10 }); has(s, 'profundidad');
});

// ---- plancha ----
t('plancha buena: 25 s estables', () => { const r = analyzeForm('plancha', G.plankFrames(), { fps: 10 }); assert.ok(r.metrics.holdSeconds >= 20); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues)); not(r, 'cadera_caida'); not(r, 'tiempo'); });
t('plancha: cadera caída y poco tiempo', () => { const r = analyzeForm('plancha', G.plankFrames({ sag: 0.13, seconds: 25 }), { fps: 10 }); has(r, 'cadera_caida'); has(r, 'tiempo'); assert.ok(r.score < 80); const s = analyzeForm('plancha', G.plankFrames({ seconds: 8 }), { fps: 10 }); has(s, 'tiempo'); });

// ---- zancada ----
t('zancada buena', () => { const r = analyzeForm('zancada', G.lungeFrames(), { fps: 10 }); assert.equal(r.reps, 5); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues) + JSON.stringify(r.metrics)); });
t('zancada: poca profundidad y torso inclinado', () => {
  const a = analyzeForm('zancada', G.lungeFrames({ hipBottomY: 0.5 }), { fps: 10 }); has(a, 'profundidad');
  const b = analyzeForm('zancada', G.lungeFrames({ leanBottom: 50 }), { fps: 10 }); has(b, 'torso_inclinado');
});
t('zancada: rodilla pasa mucho el tobillo', () => { const r = analyzeForm('zancada', G.lungeFrames({ front: 0.35 }), { fps: 10 }); has(r, 'rodilla_adelante'); });

// ---- puente ----
t('puente bueno: extensión completa', () => { const r = analyzeForm('puente', G.bridgeFrames(), { fps: 10 }); assert.equal(r.reps, 8); assert.ok(r.metrics.hipExtensionTop >= 165, JSON.stringify(r.metrics)); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues)); });
t('puente: extensión incompleta', () => { const r = analyzeForm('puente', G.bridgeFrames({ topHip: 145 }), { fps: 10 }); has(r, 'extension'); assert.ok(r.score < 90); });

// ---- salto ----
t('salto bueno: 3 saltos, aterrizaje suave', () => { const r = analyzeForm('salto', G.jumpFrames(), { fps: 15, heightCm: 160 }); assert.equal(r.reps, 3); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues) + JSON.stringify(r.metrics)); assert.ok(r.metrics.jumpCm > 5 && r.metrics.jumpCm < 40, JSON.stringify(r.metrics)); });
t('salto: sin flexión previa y aterrizaje rígido', () => {
  const r = analyzeForm('salto', G.jumpFrames({ preKnee: 168, landKnee: 172 }), { fps: 15 }); has(r, 'flexion_previa'); has(r, 'aterrizaje_rigido'); assert.ok(r.score < 70);
  assert.ok(analyzeForm('salto', G.jumpFrames({ landKnee: 172 }), { fps: 15 }).issues.some((i) => i.id === 'aterrizaje_rigido' && i.severity === 'alta' && /dolor/.test(i.tip)));
});
t('salto: sin saltos => sin datos', () => { const r = analyzeForm('salto', G.jumpFrames({ rise: 0.001 }), { fps: 15 }); assert.equal(r.score, null); });

// ---- una pierna ----
t('sentadilla a una pierna buena (frontal)', () => { const r = analyzeForm('una_pierna', G.singleLegFrames(), { fps: 10 }); assert.equal(r.reps, 4); assert.equal(r.metrics.stanceLeg, 'right'); assert.ok(r.score >= 90, r.score + JSON.stringify(r.issues) + JSON.stringify(r.metrics)); });
t('una pierna: rodilla adentro y pelvis que cae', () => {
  const a = analyzeForm('una_pierna', G.singleLegFrames({ valgus: 0.07 }), { fps: 10 }); has(a, 'rodilla_adentro'); not(a, 'pelvis_cae');
  const b = analyzeForm('una_pierna', G.singleLegFrames({ pelvisDrop: 0.06 }), { fps: 10 }); has(b, 'pelvis_cae'); not(b, 'rodilla_adentro');
});

// ---- consistencia general ----
t('puntajes en rango y mensajes en español con consejo', () => {
  const rs = [analyzeForm('flexion', G.pushupFrames({ sag: 0.12, bottomH: 0.185, headDrop: 0.14 }), { fps: 10 }), analyzeForm('sentadilla', G.squatFrames({ kneeBottom: 135, leanBottom: 72, heelLift: 0.07 }), { fps: 10 })];
  for (const r of rs) { assert.ok(r.score >= 0 && r.score <= 100 && r.score < 75, String(r.score)); for (const i of r.issues) { assert.ok(i.id && ['info', 'leve', 'media', 'alta'].includes(i.severity) && i.msg.length > 10 && i.tip.length > 10); } }
});
if (!fails) console.log('formcheck OK');
