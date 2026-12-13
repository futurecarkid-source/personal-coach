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
t('repeticiones seguidas sin "bloqueo" arriba y con ruido: la sentadilla y la flexión no pierden repeticiones', () => {
  // 6 repeticiones: fondo ~85°, arriba solo ~148° entre repeticiones (175° solo al inicio y al final), ruido ±5°
  const r = G.rng(11), per = 30; const sig = Array.from({ length: 30 + per * 6 + 30 }, (_, i) => (i < 30 || i >= 30 + per * 6 ? 175 : 116.5 + 31.5 * Math.cos(2 * Math.PI * (i - 30) / per)) + (r() - 0.5) * 10);
  assert.equal(findReps(sig, { up: 0.6 }).reps.length, 6);
  assert.ok(findReps(sig).reps.length < 6, 'con 0,7 esta serie perdería repeticiones (documenta por qué existe `up`)');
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

// ---- robustez con landmarks "reales" (ruido, oclusiones, recortes, video girado) ----
const noise = (fr, a, seed = 1) => { const r = G.rng(seed); return fr.map((f) => f.map((p) => ({ ...p, x: p.x + (r() - 0.5) * 2 * a, y: p.y + (r() - 0.5) * 2 * a }))); };
const dropFrames = (fr, pr, seed = 2) => { const r = G.rng(seed); return fr.map((f) => (r() < pr ? null : f)); };
const occlude = (fr, idxs, every, seed = 3) => { const r = G.rng(seed); return fr.map((f, i) => (i % every ? f : f.map((p, k) => (idxs.includes(k) ? { ...p, visibility: 0.05, x: r(), y: r() } : p)))); };
const rot90 = (fr) => fr.map((f) => f.map((p) => ({ ...p, x: 1 - p.y, y: p.x })));
const rot180 = (fr) => fr.map((f) => f.map((p) => ({ ...p, x: 1 - p.x, y: 1 - p.y })));
const SEV_OK = new Set(['info', 'leve', 'media', 'alta']);
const ALL = { flexion: () => G.pushupFrames(), sentadilla: () => G.squatFrames(), plancha: () => G.plankFrames(), zancada: () => G.lungeFrames(), puente: () => G.bridgeFrames(), salto: () => G.jumpFrames(), una_pierna: () => G.singleLegFrames(), patada: () => G.squatFrames() };
const FPS_OF = { salto: 15 };

t('pocos datos: 1 o 2 repeticiones nunca dan puntaje alto', () => {
  const one = analyzeForm('flexion', G.pushupFrames({ reps: 1 }), { fps: 10 }); assert.equal(one.reps, 1); assert.ok(one.score <= 70, 'score ' + one.score); has(one, 'pocas_reps');
  const two = analyzeForm('sentadilla', G.squatFrames({ reps: 2 }), { fps: 10 }); assert.equal(two.reps, 2); assert.ok(two.score <= 80, 'score ' + two.score); has(two, 'pocas_reps');
  assert.ok(!one.goodPoints.includes('¡Buena técnica! Sigue así.'));
  const full = analyzeForm('flexion', G.pushupFrames({ reps: 5 }), { fps: 10 }); not(full, 'pocas_reps'); assert.ok(full.score >= 90);
});
t('pose casi nunca detectada: sin puntaje; detectada a medias: puntaje limitado', () => {
  for (const k of ['flexion', 'sentadilla', 'plancha', 'puente']) { const r = analyzeForm(k, dropFrames(ALL[k](), 0.85), { fps: 10 }); assert.equal(r.score, null, k + ' ' + r.score); has(r, 'poca_deteccion'); }
  const half = analyzeForm('flexion', dropFrames(G.pushupFrames(), 0.35), { fps: 10 }); assert.ok(half.score === null || half.score <= 75, 'score ' + half.score);
  assert.ok(analyzeForm('flexion', dropFrames(G.pushupFrames(), 0.1), { fps: 10 }).score >= 90, '10 % de huecos es tolerable');
});
t('video girado 90 o 180 grados: lo dice claro y no da puntaje ni elogios falsos', () => {
  for (const k of ['sentadilla', 'zancada', 'salto', 'una_pierna']) for (const [n, f] of [['90', rot90], ['180', rot180]]) { const r = analyzeForm(k, f(ALL[k]()), { fps: FPS_OF[k] || 10 }); assert.equal(r.score, null, k + n); has(r, 'video_girado'); assert.equal(r.goodPoints.length, 0); }
  for (const k of ['flexion', 'plancha', 'puente']) { const r = analyzeForm(k, rot90(ALL[k]()), { fps: 10 }); assert.equal(r.score, null, k); has(r, 'video_girado'); assert.equal(r.goodPoints.length, 0); }
  const r = analyzeForm('sentadilla', rot90(G.squatFrames()), { fps: 10 }); assert.match(r.issues.find((i) => i.id === 'video_girado').msg, /girado|de lado/i);
});
t('cuerpo cortado por el cuadro (pies fuera) o muy poco visible: sin puntaje y con aviso que nombra la parte', () => {
  const cut = (fr) => fr.map((f) => f.map((p, i) => ([27, 28, 29, 30, 31, 32].includes(i) ? { ...p, y: 1.08 + Math.abs(p.y - 0.8), visibility: 0.04 } : p)));
  for (const k of ['flexion', 'plancha', 'sentadilla', 'puente']) { const r = analyzeForm(k, cut(ALL[k]()), { fps: 10 }); assert.equal(r.score, null, k); has(r, 'cuerpo_cortado'); assert.match(r.issues.find((i) => i.id === 'cuerpo_cortado').msg, /tobillo|pies/i); assert.equal(r.goodPoints.length, 0); }
  const faint = G.pushupFrames().map((f) => f.map((p) => ({ ...p, visibility: 0.1 }))); assert.equal(analyzeForm('flexion', faint, { fps: 10 }).score, null);
});
t('oclusión intermitente con basura: no inventa repeticiones ni cadera caída', () => {
  const r = analyzeForm('flexion', occlude(G.pushupFrames(), [13, 14, 15, 16, 25, 26, 27, 28], 4), { fps: 10 }); assert.ok(r.reps >= 5 && r.reps <= 7, 'reps ' + r.reps); not(r, 'cadera_caida'); not(r, 'cadera_alta');
  const s = analyzeForm('sentadilla', occlude(G.squatFrames(), [25, 26, 27, 28], 5), { fps: 10 }); assert.ok(s.reps >= 4 && s.reps <= 6, 'reps ' + s.reps);
});
t('jitter fuerte (±0,02 del cuadro): mismas repeticiones y sin avisos falsos en ejecución buena', () => {
  for (const k of ['flexion', 'sentadilla', 'puente', 'zancada']) { const g = analyzeForm(k, ALL[k](), { fps: 10 }); const r = analyzeForm(k, noise(ALL[k](), 0.02), { fps: 10 }); assert.equal(r.reps, g.reps, k); assert.deepEqual(ids(r), [], k + ' ' + ids(r)); }
});
t('recortes: video que empieza o termina a mitad de una repetición cuenta ±1 y no se rompe', () => {
  const fr = G.pushupFrames({ reps: 6 }); const per = 24; // 2,4 s a 10 fps
  for (const [a, b] of [[12, 0], [0, 12], [18, 15], [30, 30]]) { const r = analyzeForm('flexion', fr.slice(a, fr.length - b), { fps: 10 }); assert.ok(r.reps >= 4 && r.reps <= 6, `${a},${b} reps ${r.reps}`); not(r, 'profundidad'); not(r, 'cadera_caida'); }
  void per;
});
t('pausas largas en medio de la serie no cambian el conteo ni el puntaje', () => {
  const fr = G.squatFrames({ reps: 5 }); const pause = Array.from({ length: 100 }, () => fr[35]); const withPause = [...fr.slice(0, 60), ...pause, ...fr.slice(60)];
  const a = analyzeForm('sentadilla', fr, { fps: 10 }), b = analyzeForm('sentadilla', withPause, { fps: 10 }); assert.equal(b.reps, a.reps); assert.deepEqual(ids(b), ids(a));
});
t('fotogramas por segundo distintos (5 a 15): el conteo y los avisos se mantienen', () => {
  for (const fps of [5, 8, 12, 15]) { const r = analyzeForm('sentadilla', G.squatFrames({ fps }), { fps }); assert.equal(r.reps, 5, 'fps ' + fps); assert.deepEqual(ids(r), [], 'fps ' + fps); const f = analyzeForm('flexion', G.pushupFrames({ fps }), { fps }); assert.equal(f.reps, 6, 'fps ' + fps); }
});
t('video vertical (9:16) con aspect correcto da lo mismo que cuadrado; los errores se siguen viendo', () => {
  const asp = 9 / 16; const toPortrait = (fr) => fr.map((f) => f.map((p) => ({ ...p, x: (asp / 2 + 0.6 * (p.x - 0.5)) / asp, y: 0.5 + 0.6 * (p.y - 0.5) }))); // misma figura, 60 % de tamaño, en un cuadro 9:16
  const g = analyzeForm('sentadilla', toPortrait(G.squatFrames()), { fps: 10, aspect: asp }); assert.equal(g.reps, 5); assert.deepEqual(ids(g), []);
  const b = analyzeForm('sentadilla', toPortrait(G.squatFrames({ kneeBottom: 135 })), { fps: 10, aspect: asp }); has(b, 'profundidad');
  const f = analyzeForm('flexion', toPortrait(G.pushupFrames({ sag: 0.12 })), { fps: 10, aspect: asp }); has(f, 'cadera_caida');
});
t('basura numérica (NaN, Infinity, undefined, visibilidad rara): nunca revienta y el puntaje es null o 0..100', () => {
  const junk = (fr, seed) => { const r = G.rng(seed); return fr.map((f) => f.map((p) => { const q = r(); return q < 0.04 ? { x: NaN, y: p.y, z: 0, visibility: p.visibility } : q < 0.06 ? { x: Infinity, y: -Infinity, z: NaN } : q < 0.08 ? { x: p.x, y: p.y } : q < 0.1 ? { ...p, visibility: -3 } : q < 0.12 ? { ...p, visibility: 9 } : p; })); };
  for (const k of Object.keys(ALL)) for (let s = 1; s <= 3; s++) {
    const r = analyzeForm(k, junk(ALL[k](), s), { fps: FPS_OF[k] || 10 }); assert.ok(r.score === null || (r.score >= 0 && r.score <= 100), k + ' ' + r.score); assert.ok(Array.isArray(r.issues) && Array.isArray(r.goodPoints));
    for (const i of r.issues) assert.ok(SEV_OK.has(i.severity) && i.msg && i.tip, k);
  }
  for (const bad of [[[]], [[], []], [{}], [[1, 2, 3]], 'x', 5, null, { length: 40 }]) { const r = analyzeForm('flexion', bad, { fps: 10 }); assert.equal(r.score, null); }
  for (const o of [{ fps: 0 }, { fps: -3 }, { fps: NaN }, { aspect: 0 }, { aspect: -1 }, { aspect: 'a' }, { side: 'x' }, { heightCm: -5 }]) assert.doesNotThrow(() => analyzeForm('salto', G.jumpFrames(), o));
});
t('cuerpo diminuto o todos los puntos iguales: sin puntaje y sin elogios', () => {
  const same = G.plankFrames().map((f) => f.map(() => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.9 }))); const r = analyzeForm('plancha', same, { fps: 10 }); assert.equal(r.score, null); assert.equal(r.goodPoints.length, 0);
  const tiny = G.pushupFrames().map((f) => f.map((p) => ({ ...p, x: 0.5 + (p.x - 0.5) * 0.08, y: 0.5 + (p.y - 0.5) * 0.08 }))); const s = analyzeForm('flexion', tiny, { fps: 10 }); assert.equal(s.score, null); has(s, 'muy_lejos');
});
t('mensajes para adolescentes: sin jerga médica ni diagnósticos, cortos y con consejo', () => {
  const bad = /lesi[oó]n|diagn[oó]stic|patolog|tendin|ligament|menisc|escoliosis|\bvalgo\b|\bvaro\b|hiperlordosis|cifosis|rotura|desgarro|ac[uú]sa|tienes un problema/i;
  const rs = [analyzeForm('flexion', G.pushupFrames({ sag: 0.12, bottomH: 0.185, headDrop: 0.14 }), { fps: 10, pain: true }), analyzeForm('sentadilla', G.squatFrames({ kneeBottom: 135, leanBottom: 72, heelLift: 0.07 }), { fps: 10 }), analyzeForm('salto', G.jumpFrames({ preKnee: 168, landKnee: 172 }), { fps: 15 }), analyzeForm('una_pierna', G.singleLegFrames({ valgus: 0.07, pelvisDrop: 0.06 }), { fps: 10 }), analyzeForm('sentadilla', G.squatFrontFrames({ valgus: 0.035 }), { fps: 10 }), analyzeForm('sentadilla', rot90(G.squatFrames()), { fps: 10 }), analyzeForm('flexion', G.pushupFrames({ reps: 1 }), { fps: 10 })];
  for (const r of rs) for (const i of [...r.issues, ...r.goodPoints.map((m) => ({ msg: m, tip: 'x' }))]) { assert.ok(!bad.test(i.msg + ' ' + i.tip), i.msg); assert.ok(i.msg.length <= 160 && (i.tip || '').length <= 260, 'largo: ' + i.msg); }
  assert.match(rs[0].safety, /no es un diagn|no un diagn|solo es una gu/i);
});
if (!fails) console.log('formcheck OK');
