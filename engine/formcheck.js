// Análisis de técnica a partir de landmarks de pose (formato MediaPipe: 33 puntos {x,y,z,visibility}).
// Puro: sin DOM, sin red. Corre en Node y navegador. NO diagnostica lesiones ni sustituye a un entrenador.
//
// Convención: x,y normalizados 0..1 (y crece hacia abajo). Si el video no es cuadrado, pasa {aspect: ancho/alto}
// para que los ángulos no se deformen. Todas las medidas son ESTIMACIONES 2D (una sola cámara): útiles para
// orientar, no para medir al milímetro.
//
// Umbrales (documentados junto a cada regla). Se evalúa la MEDIANA de las repeticiones, así un frame ruidoso
// o una sola repetición rara no dispara un aviso.

export const SAFETY_NOTE = 'Esto es solo una guía hecha por una app, no un diagnóstico. Si sientes dolor (no cansancio), para, y cuéntaselo a un adulto o a tu entrenador.';

// ---------- catálogo + guía de cámara ----------
export const FORM_KINDS = Object.freeze([
  { id: 'flexion', name: 'Flexión de brazos', view: 'lateral', reps: true, distance: '2 a 3 metros', camera: [
    'Pon el celular en el suelo o en una silla baja, apoyado y quieto (no en la mano).',
    'Párate de LADO a la cámara: se debe ver tu cuerpo completo de la cabeza a los pies.',
    'Quédate a 2-3 metros y con buena luz; ropa que no sea del mismo color que la pared.',
    'Haz 5 a 8 repeticiones seguidas, bajando y subiendo con calma.'] },
  { id: 'sentadilla', name: 'Sentadilla', view: 'lateral', reps: true, distance: '2 a 3 metros', camera: [
    'Celular apoyado a la altura de tu cadera, quieto.',
    'Lateral: de perfil para ver profundidad, espalda y talones. Frontal (opcional, otro video): para ver si las rodillas se juntan.',
    'Que se vea todo tu cuerpo, de la cabeza a los pies, a 2-3 metros.',
    'Haz 5 repeticiones sin apuro.'] },
  { id: 'plancha', name: 'Plancha', view: 'lateral', reps: false, distance: '2 a 3 metros', camera: [
    'Celular en el suelo, apoyado y quieto.',
    'De lado a la cámara, con el cuerpo entero a la vista (cabeza a pies).',
    'Quédate a 2-3 metros, con buena luz.',
    'Mantén la plancha entre 20 y 40 segundos.'] },
  { id: 'zancada', name: 'Zancada', view: 'lateral', reps: true, distance: '3 metros', camera: [
    'Celular apoyado a la altura de tu cadera, quieto.',
    'De lado a la cámara, con espacio para dar el paso hacia adelante sin salirte del cuadro.',
    'Que se vean los dos pies y la cabeza todo el tiempo (unos 3 metros).',
    'Haz 4 a 6 zancadas con la misma pierna adelante.'] },
  { id: 'puente', name: 'Puente de glúteo', view: 'lateral', reps: true, distance: '2 metros', camera: [
    'Celular en el suelo, apoyado y quieto.',
    'Acuéstate de lado a la cámara: se deben ver hombros, cadera, rodillas y pies.',
    'Quédate a unos 2 metros, con buena luz.',
    'Haz 8 a 10 repeticiones; arriba, aprieta y aguanta 1 segundo.'] },
  { id: 'salto', name: 'Salto vertical', view: 'lateral', reps: true, distance: '3 metros', camera: [
    'Celular apoyado y quieto a la altura de tu cintura; no lo muevas durante el salto.',
    'De lado a la cámara, con todo tu cuerpo a la vista, incluso en el aire (deja espacio arriba).',
    'Unos 3 metros; empieza parado 1 segundo antes de saltar.',
    'Haz 3 a 5 saltos con pausa entre ellos, cayendo en el mismo lugar.'] },
  { id: 'una_pierna', name: 'Sentadilla a una pierna', view: 'frontal', reps: true, distance: '2 a 3 metros', camera: [
    'Celular apoyado a la altura de tu cadera, quieto. Cerca de una pared o silla por seguridad.',
    'De FRENTE a la cámara, para ver si la rodilla se va hacia adentro y si la cadera se cae.',
    'Que se vea todo tu cuerpo, de la cabeza a los pies.',
    'Haz 3 a 5 repeticiones con cada pierna (un video por pierna).'] },
  { id: 'patada', name: 'Patada o pase simple', view: 'lateral', reps: true, distance: '3 metros', camera: [
    'Celular apoyado y quieto, a la altura de tu cadera.',
    'De lado: que se vea tu pierna que patea completa y la de apoyo.',
    'Unos 3 metros y espacio para el balanceo de la pierna.',
    'Haz 4 a 6 patadas suaves al aire o contra un rebote, siempre con la misma pierna.'] },
]);
export const formKind = (id) => FORM_KINDS.find((k) => k.id === id) || null;

// ---------- utilidades numéricas ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (a) => a.filter(Number.isFinite);
const median = (a) => { const s = finite(a).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { const s = finite(a).sort((x, y) => x - y); if (!s.length) return NaN; return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]; };
const std = (a) => { const f = finite(a); if (f.length < 2) return 0; const m = f.reduce((x, y) => x + y, 0) / f.length; return Math.sqrt(f.reduce((x, y) => x + (y - m) ** 2, 0) / f.length); };
const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : null);
const r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });

// Ángulo en grados en el vértice b (a-b-c), 2D. NaN si algún segmento es de largo 0.
export function jointAngle(a, b, c) {
  const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - b.x, vy = c.y - b.y;
  const m = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  return m ? Math.acos(clamp((ux * vx + uy * vy) / m, -1, 1)) * 180 / Math.PI : NaN;
}
// Inclinación del segmento cadera->hombro respecto a la vertical (0 = erguido, 90 = horizontal).
const leanDeg = (hip, sh) => Math.atan2(Math.abs(sh.x - hip.x), hip.y - sh.y) * 180 / Math.PI;

function smooth(a, w) {
  const h = w >> 1; const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - h); j <= Math.min(a.length - 1, i + h); j++) if (Number.isFinite(a[j])) { s += a[j]; n++; } out[i] = n ? s / n : NaN; }
  return out;
}
function fillNaN(a) { let last = NaN; const o = a.slice(); for (let i = 0; i < o.length; i++) { if (Number.isFinite(o[i])) last = o[i]; else o[i] = last; } for (let i = o.length - 1; i >= 0; i--) { if (Number.isFinite(o[i])) last = o[i]; else o[i] = last; } return o; }

// ---------- lados y vista ----------
const IDX = {
  left: { ear: 7, sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27, he: 29, ft: 31 },
  right: { ear: 8, sh: 12, el: 14, wr: 16, hip: 24, kn: 26, an: 28, he: 30, ft: 32 },
};
const VIS_KEYS = ['sh', 'el', 'wr', 'hip', 'kn', 'an'];
const NEED_IDX = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
// Un frame sirve si trae los 33 puntos con coordenadas numéricas en los que usamos (basura o huecos => se trata como "sin pose").
const validFrame = (f) => Array.isArray(f) && f.length >= 33 && NEED_IDX.every((i) => f[i] && typeof f[i] === 'object' && typeof f[i].x === 'number' && typeof f[i].y === 'number');
// Visibilidad segura en 0..1: sin dato => 1 (modelos sin visibilidad); número raro (NaN) => 0.
const visOf = (p) => (p && p.visibility != null ? (Number.isFinite(p.visibility) ? clamp(p.visibility, 0, 1) : 0) : 1);
// Bajo este valor el modelo "no ve" el punto: sus coordenadas son una suposición y se tratan como faltantes.
const VIS_MIN = 0.15;
const GATED = new Set([11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]);

// Lado del cuerpo más visible ('left' | 'right'), sumando la visibilidad de hombro..tobillo.
export function detectSide(frames) {
  let l = 0, r = 0;
  for (const f of frames) { if (!validFrame(f)) continue; for (const k of VIS_KEYS) { l += visOf(f[IDX.left[k]]); r += visOf(f[IDX.right[k]]); } }
  return r > l ? 'right' : 'left';
}
// 'frontal' si los hombros se ven anchos respecto al torso, si no 'lateral'.
export function detectView(frames, aspect = 1) {
  const rs = [];
  for (const f of frames) { if (!validFrame(f)) continue; const w = Math.abs(f[11].x - f[12].x) * aspect; const sm = { x: (f[11].x + f[12].x) / 2 * aspect, y: (f[11].y + f[12].y) / 2 }; const hm = { x: (f[23].x + f[24].x) / 2 * aspect, y: (f[23].y + f[24].y) / 2 }; const t = dist(sm, hm); if (t > 0.02) rs.push(w / t); }
  return median(rs) > 0.55 ? 'frontal' : 'lateral';
}

// ---------- detección de repeticiones ----------
// Recibe una señal donde el "fondo" de la repetición es un VALOR BAJO (si es al revés, pásala negada).
// Histéresis: baja de 30% del rango y vuelve a subir de 70% (`up`) => 1 repetición. Rango mínimo para ignorar ruido.
// `up` = 0.6 en ejercicios de subir/bajar simples (flexión, sentadilla, puente): en personas reales las repeticiones seguidas rara vez
// "bloquean" arriba del todo y con ruido o poco tamaño en cuadro el pico intermedio queda justo bajo 70 % (se perdía una repetición).
export function findReps(sig, { minRange = 25, up = 0.7 } = {}) {
  const lo0 = pct(sig, 0.05), hi0 = pct(sig, 0.95), range = hi0 - lo0;
  if (!(range >= minRange)) return { reps: [], lo: lo0, hi: hi0, range };
  const hiT = lo0 + up * range, loT = lo0 + 0.3 * range;
  const reps = []; let state = null, start = 0;
  for (let i = 0; i < sig.length; i++) {
    const v = sig[i];
    if (state === null) { if (v > hiT) { state = 'up'; start = i; } else if (v < loT) { state = 'down'; start = 0; } }
    else if (state === 'up') { if (v > hiT) start = i; else if (v < loT) state = 'down'; }
    else if (v > hiT) { // down -> up: repetición completa
      let b = start; for (let j = start; j <= i; j++) if (sig[j] < sig[b]) b = j;
      reps.push({ start, bottom: b, end: i }); state = 'up'; start = i;
    }
  }
  return { reps, lo: lo0, hi: hi0, range };
}

// ---------- contexto ----------
function makeCtx(frames, o) {
  const fps = o.fps > 0 ? o.fps : 10, aspect = o.aspect > 0 ? o.aspect : 1;
  const first = frames.findIndex(validFrame);
  if (first < 0) return null;
  const fr = []; let last = frames[first];
  for (let i = 0; i < frames.length; i++) { if (validFrame(frames[i])) last = frames[i]; fr.push(i < first ? frames[first] : last); }
  const side = o.side === 'left' || o.side === 'right' ? o.side : detectSide(fr);
  const view = o.view === 'frontal' || o.view === 'lateral' ? o.view : detectView(fr, aspect);
  const J = IDX[side];
  const P = (f, i) => { const p = f[i], v = visOf(p); return Number.isFinite(p.x) && Number.isFinite(p.y) && (v >= VIS_MIN || !GATED.has(i)) ? { x: p.x * aspect, y: p.y, v } : { x: NaN, y: NaN, v }; };
  const S = (fn) => smooth(fillNaN(fr.map(fn)), fps >= 20 ? 5 : 3);
  const side_ = (f, k) => P(f, J[k]);
  const pair = (f, a, b) => mid(P(f, a), P(f, b));
  return { fr, raw: frames.filter(validFrame), share: frames.filter(validFrame).length / (frames.length || 1), fps, aspect, side, view, J, P, S, sp: side_, pair, n: fr.length, dur: fr.length / fps };
}
const ISSUE_PTS = { alta: 25, media: 15, leve: 8, info: 0 };
const mkIssue = (id, severity, msg, tip) => ({ id, severity, msg, tip });

// Línea hombro->tobillo: desviación vertical de un punto, normalizada por el largo (hombro-tobillo). + = por debajo de la línea.
function lineDev(sh, an, p) {
  const dx = an.x - sh.x; if (Math.abs(dx) < 1e-6) return NaN;
  const y = sh.y + (p.x - sh.x) * (an.y - sh.y) / dx;
  return (p.y - y) / (Math.hypot(dx, an.y - sh.y) || 1);
}
// Altura "adimensional" de la cadera: y de cadera / largo cadera-tobillo (se compara entre frames).
const legLenMed = (c) => median(c.fr.map((f) => dist(c.pair(f, 23, 24), c.pair(f, 27, 28))));
const repWin = (reps, n) => { const m = new Array(n).fill(false); for (const r of reps) for (let i = r.start; i <= r.end && i < n; i++) m[i] = true; return m; };
const medRep = (arr, reps, key = 'bottom') => median(reps.map((r) => arr[r[key]]));

// ---------- analizadores por ejercicio ----------
function pushBodyLine(c, issues, good, metrics, mask) {
  const sh = c.fr.map((f) => c.sp(f, 'sh')), an = c.fr.map((f) => c.sp(f, 'an')), hp = c.fr.map((f) => c.sp(f, 'hip')), ear = c.fr.map((f) => c.sp(f, 'ear'));
  const dev = smooth(fillNaN(sh.map((s, i) => lineDev(s, an[i], hp[i]))), 3);
  const head = smooth(fillNaN(sh.map((s, i) => lineDev(s, an[i], ear[i]))), 3);
  const sel = (a) => a.filter((_, i) => !mask || mask[i]);
  const sag = pct(sel(dev), 0.8), pike = pct(sel(dev), 0.2), hd = median(sel(head));
  metrics.hipDeviation = r2(median(sel(dev))); metrics.headDeviation = r2(hd);
  if (!Number.isFinite(sag) || !Number.isFinite(pike)) { /* no se pudo medir la línea del cuerpo: no se elogia ni se acusa */ }
  else if (sag > 0.06) issues.push(mkIssue('cadera_caida', sag > 0.11 ? 'media' : 'leve', 'Tu cadera se va hacia el suelo, como si la espalda se "colgara".', 'Aprieta la panza y los glúteos como si alguien te fuera a dar un empujoncito: tu cuerpo debe quedar derechito como una tabla.'));
  else if (pike < -0.07) issues.push(mkIssue('cadera_alta', pike < -0.12 ? 'media' : 'leve', 'Tu cadera queda muy arriba, como una montañita.', 'Baja la cadera hasta que hombros, cadera y tobillos hagan una línea. Imagina que una regla te toca la espalda de punta a punta.'));
  else good.push('Tu cuerpo queda en línea recta: cadera ni caída ni alta.');
  if (!Number.isFinite(hd)) { /* sin dato de cabeza */ }
  else if (hd > 0.08) issues.push(mkIssue('cabeza_caida', 'leve', 'Dejas caer la cabeza hacia el suelo.', 'Mira un punto del piso unos 30 cm delante de tus manos, con el cuello largo y relajado.'));
  else if (hd < -0.14) issues.push(mkIssue('cabeza_alta', 'leve', 'Levantas mucho la cabeza.', 'Mira al suelo justo delante de tus manos para que el cuello siga la línea de la espalda.'));
  else good.push('La cabeza sigue la línea del cuerpo.');
  return { dev, head };
}

function aFlexion(c) {
  const issues = [], good = [], metrics = {};
  const elbow = c.S((f) => jointAngle(c.sp(f, 'sh'), c.sp(f, 'el'), c.sp(f, 'wr')));
  const { reps } = findReps(elbow, { minRange: 35, up: 0.6 });
  metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté repeticiones completas. Filma de lado, con el cuerpo entero a la vista.' };
  const mask = repWin(reps, c.n);
  if (c.view === 'frontal') {
    issues.push(mkIssue('vista', 'info', 'Para flexiones se revisa mejor desde un lado.', 'Repite el video con la cámara de perfil para revisar la cadera y la profundidad.'));
    const flare = [];
    for (const r of reps) { const f = c.fr[r.bottom]; const sw = Math.abs(c.P(f, 11).x - c.P(f, 12).x); if (sw > 0.03) flare.push(Math.abs(c.P(f, 13).x - c.P(f, 14).x) / sw); }
    const fl = median(flare); metrics.elbowSpreadRatio = r2(fl);
    if (fl > 1.9) issues.push(mkIssue('codos_abiertos', 'leve', 'Tus codos se abren mucho hacia los lados (como una "T").', 'Acerca los codos al cuerpo, a unos 45° (como una flecha ↓, no una T). Cuidas tus hombros y empujas mejor.'));
    else if (Number.isFinite(fl)) good.push('Tus codos van a una distancia razonable del cuerpo.');
    return { reps: reps.length, issues, good, metrics };
  }
  const bot = medRep(elbow, reps); metrics.elbowAtBottom = r1(bot);
  if (bot > 120) issues.push(mkIssue('profundidad', 'media', 'Bajas muy poco: tus codos casi no se doblan.', 'Baja hasta que los codos hagan casi un ángulo recto (90°) y el pecho quede cerca del suelo. Si cuesta, apoya las rodillas y baja bien: es mejor que hacerlas a medias.'));
  else if (bot > 100) issues.push(mkIssue('profundidad', 'leve', 'Puedes bajar un poquito más.', 'Intenta que los codos lleguen a unos 90° antes de subir. Cuenta "1-2" bajando.'));
  else good.push('Bajas lo suficiente: los codos llegan a unos 90° o más.');
  pushBodyLine(c, issues, good, metrics, mask);
  return { reps: reps.length, issues, good, metrics };
}

function aPlancha(c) {
  const issues = [], good = [], metrics = {};
  if (c.dur < 5) return { reps: 0, issues, good, metrics, noData: true, hint: 'El video es muy corto: necesito al menos 5 segundos de plancha.' };
  const { dev } = pushBodyLine(c, issues, good, metrics, null);
  // Elbow bajo hombro (plancha de antebrazos): |x codo - x hombro| / largo del cuerpo.
  const off = c.fr.map((f) => { const s = c.sp(f, 'sh'), a = c.sp(f, 'an'); return Math.abs(c.sp(f, 'el').x - s.x) / (dist(s, a) || 1); });
  metrics.elbowOffset = r2(median(off));
  if (median(off) > 0.12) issues.push(mkIssue('codos_lejos', 'leve', 'Tus codos no quedan justo debajo de los hombros.', 'Pon los codos directamente bajo los hombros (o las manos bajo los hombros si estás en plancha alta). Así el peso se reparte mejor.'));
  // Tiempo estable: racha más larga con la cadera dentro de ±0.07 de la línea.
  const ok = dev.map((d) => Math.abs(d) < 0.07); let best = 0, run = 0; for (const v of ok) { run = v ? run + 1 : 0; best = Math.max(best, run); }
  metrics.holdSeconds = r1(best / c.fps); metrics.durationSeconds = r1(c.dur);
  if (metrics.holdSeconds >= 20) good.push('Aguantas ' + Math.round(metrics.holdSeconds) + ' s con el cuerpo alineado. ¡Muy bien!');
  else issues.push(mkIssue('tiempo', metrics.holdSeconds < 10 ? 'media' : 'leve', 'Aguantaste ' + Math.round(metrics.holdSeconds) + ' s con buena postura. ¡Buen comienzo!', 'Meta: 20 s bien hechos. Sube de a 5 s por semana; si la cadera se cae, mejor para y descansa, y vuelve a empezar.'));
  // Temblor: desviación de la cadera respecto a su media móvil de ~1 s.
  const hy = c.fr.map((f) => c.sp(f, 'hip').y), ma = smooth(hy, Math.max(3, Math.round(c.fps) | 1)); const len = median(c.fr.map((f) => dist(c.sp(f, 'sh'), c.sp(f, 'an'))));
  const shake = std(hy.map((v, i) => v - ma[i])) / (len || 1); metrics.shake = r2(shake * 100) ;
  if (shake > 0.012) issues.push(mkIssue('temblor', 'info', 'Se nota que tu cuerpo tiembla un poco.', 'Es normal cuando los músculos se cansan. Respira lento y, si tiembla mucho, descansa un momento.'));
  return { reps: 0, issues, good, metrics };
}

// Hundimiento de la cadera normalizado por el largo de pierna (para vistas frontal o lateral).
function dropSeries(c) { const L = legLenMed(c) || 1; return { L, d: c.S((f) => c.pair(f, 23, 24).y / L) }; }
// Colapso de rodillas hacia adentro (frontal): cociente separación de rodillas / de tobillos; menor = más valgo.
function valgusRatio(c) { return c.S((f) => { const ad = Math.abs(c.P(f, 27).x - c.P(f, 28).x); return ad > 0.04 ? Math.abs(c.P(f, 25).x - c.P(f, 26).x) / ad : NaN; }); }

function aSentadilla(c) {
  const issues = [], good = [], metrics = {};
  const lateral = c.view !== 'frontal';
  let reps;
  let depthSig;
  if (lateral) { depthSig = c.S((f) => jointAngle(c.sp(f, 'hip'), c.sp(f, 'kn'), c.sp(f, 'an'))); reps = findReps(depthSig, { minRange: 35, up: 0.6 }).reps; }
  else { const { d } = dropSeries(c); depthSig = d.map((v) => -v); reps = findReps(depthSig, { minRange: 0.15 }).reps; }
  metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté sentadillas completas. Filma el cuerpo entero y baja un poco más.' };
  if (lateral) {
    const kn = medRep(depthSig, reps); metrics.kneeAtBottom = r1(kn);
    if (kn > 120) issues.push(mkIssue('profundidad', 'media', 'Bajas poco: las rodillas casi no se doblan.', 'Baja como si te sentaras en una silla, hasta que los muslos queden casi paralelos al suelo. Si te cuesta, agárrate de algo o baja a una silla.'));
    else if (kn > 100) issues.push(mkIssue('profundidad', 'leve', 'Puedes bajar un poquito más.', 'Intenta que la cadera baje hasta la altura de las rodillas, siempre sin dolor y con los talones en el suelo.'));
    else good.push('Buena profundidad: bajas hasta unos muslos casi paralelos o más.');
    const trunk = c.S((f) => leanDeg(c.sp(f, 'hip'), c.sp(f, 'sh'))); const tb = medRep(trunk, reps); metrics.trunkLeanAtBottom = r1(tb);
    if (tb > 60) issues.push(mkIssue('torso_inclinado', 'media', 'Tu torso se inclina mucho hacia adelante.', 'Saca el pecho, mira al frente y lleva los brazos adelante para equilibrarte. Si puedes, baja un poco menos hasta ganar fuerza y movilidad.'));
    else if (tb > 50) issues.push(mkIssue('torso_inclinado', 'leve', 'Tu torso se inclina algo hacia adelante.', 'Piensa en "pecho orgulloso" y mira al frente; empuja el suelo con todo el pie.'));
    else good.push('El torso se mantiene bastante erguido.');
    const lift = c.S((f) => { const sh = dist(c.sp(f, 'kn'), c.sp(f, 'an')) || 1; return (c.sp(f, 'ft').y - c.sp(f, 'he').y) / sh; });
    const delta = medRep(lift, reps) - pct(lift, 0.1); metrics.heelLift = r2(delta);
    if (delta > 0.12) issues.push(mkIssue('talones', 'leve', 'Parece que los talones se levantan del suelo.', 'Empuja el suelo con todo el pie, sobre todo el talón. Si cuesta, separa un poco los pies o apoya talones en un libro delgado mientras ganas movilidad de tobillo.'));
    else good.push('Los talones se quedan en el suelo.');
  } else {
    const { d } = dropSeries(c); const drop = median(reps.map((r) => d[r.bottom] - median([d[r.start], d[r.end]]))); metrics.hipDropRatio = r2(drop);
    if (drop < 0.3) issues.push(mkIssue('profundidad', 'media', 'Bajas poco: tu cadera casi no baja.', 'Baja como si te sentaras. Para revisar la profundidad con más precisión, graba una vez de lado.'));
    else if (drop < 0.45) issues.push(mkIssue('profundidad', 'leve', 'Puedes bajar un poquito más.', 'Intenta que la cadera baje hasta cerca de la altura de las rodillas, sin dolor.'));
    else good.push('Buena profundidad.');
    const vr = valgusRatio(c); const base = median(reps.flatMap((r) => [vr[r.start], vr[r.end]])); const bot = medRep(vr, reps); const rel = bot / base; metrics.kneeSpreadRatio = r2(rel);
    if (rel < 0.85) issues.push(mkIssue('rodillas_adentro', rel < 0.7 ? 'media' : 'leve', 'Tus rodillas se juntan hacia adentro al bajar.', 'Empuja las rodillas hacia afuera, hacia donde apuntan los dedos de los pies. Imagina que "abres el suelo" con los pies.'));
    else if (Number.isFinite(rel)) good.push('Las rodillas siguen la dirección de tus pies.');
  }
  return { reps: reps.length, issues, good, metrics };
}

function aZancada(c) {
  const issues = [], good = [], metrics = {};
  const { d } = dropSeries(c);
  const reps = findReps(d.map((v) => -v), { minRange: 0.12 }).reps;
  metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté zancadas completas. Filma de lado y con el cuerpo entero a la vista.' };
  const dirv = Math.sign(median(c.fr.map((f) => c.P(f, 0).x - c.pair(f, 23, 24).x))) || 1;
  const rows = reps.map((r) => {
    const f = c.fr[r.bottom];
    const legs = ['left', 'right'].map((s) => { const J = IDX[s]; return { an: c.P(f, J.an), kn: c.P(f, J.kn), hp: c.P(f, J.hip), sh: c.P(f, J.sh) }; });
    const fr_ = legs[0].an.x * dirv >= legs[1].an.x * dirv ? legs[0] : legs[1];
    const shin = dist(fr_.kn, fr_.an) || 1;
    return { knee: jointAngle(fr_.hp, fr_.kn, fr_.an), fwd: (fr_.kn.x - fr_.an.x) * dirv / shin, lean: leanDeg(fr_.hp, fr_.sh) };
  });
  const knee = median(rows.map((r) => r.knee)), fwd = median(rows.map((r) => r.fwd)), lean = median(rows.map((r) => r.lean));
  metrics.frontKneeAtBottom = r1(knee); metrics.kneeOverAnkle = r2(fwd); metrics.trunkLean = r1(lean);
  if (knee > 130) issues.push(mkIssue('profundidad', 'media', 'Bajas poco en la zancada.', 'Baja recto hacia el suelo hasta que la rodilla de adelante llegue a unos 90° y la de atrás casi roce el piso.'));
  else if (knee > 112) issues.push(mkIssue('profundidad', 'leve', 'Puedes bajar un poco más.', 'Intenta que la rodilla de adelante llegue a unos 90°, sin dolor.'));
  else good.push('Buena profundidad en la zancada.');
  if (fwd > 0.55) issues.push(mkIssue('rodilla_adelante', 'leve', 'La rodilla de adelante se va mucho más allá del tobillo.', 'Da un paso un poco más largo, para que la espinilla quede casi vertical y el talón de adelante bien apoyado.'));
  else good.push('La rodilla de adelante queda cerca de encima del tobillo.');
  if (lean > 45) issues.push(mkIssue('torso_inclinado', 'media', 'Tu torso se inclina mucho hacia adelante.', 'Sube el pecho y baja en línea recta, como en un ascensor. Mira al frente.'));
  else if (lean > 30) issues.push(mkIssue('torso_inclinado', 'leve', 'Tu torso se inclina un poco hacia adelante.', 'Piensa en bajar "como en un ascensor" con la espalda recta.'));
  else good.push('El torso se mantiene erguido.');
  return { reps: reps.length, issues, good, metrics };
}

function aPuente(c) {
  const issues = [], good = [], metrics = {};
  const hipA = c.S((f) => jointAngle(c.sp(f, 'sh'), c.sp(f, 'hip'), c.sp(f, 'kn')));
  const { reps } = findReps(hipA.map((v) => -v), { minRange: 25, up: 0.6 });
  metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté repeticiones. Acuéstate de lado a la cámara y sube bien la cadera.' };
  const tops = reps.map((r) => { let m = -1; for (let i = r.start; i <= r.end; i++) m = Math.max(m, hipA[i]); return m; });
  const top = median(tops); metrics.hipExtensionTop = r1(top);
  if (top < 150) issues.push(mkIssue('extension', 'media', 'No llegas a estirar del todo la cadera arriba.', 'Empuja el suelo con los talones y sube la cadera hasta que hombros, cadera y rodillas hagan una línea recta. Aprieta los glúteos arriba.'));
  else if (top < 165) issues.push(mkIssue('extension', 'leve', 'Casi: te falta subir un poquito más la cadera.', 'Aprieta fuerte los glúteos al final y sube hasta formar una línea recta de hombros a rodillas.'));
  else good.push('Extiendes la cadera por completo arriba.');
  const holds = reps.map((r, k) => { let n = 0; for (let i = r.start; i <= r.end; i++) if (hipA[i] >= tops[k] - 6) n++; return n / c.fps; }); const hold = median(holds); metrics.holdTopSeconds = r1(hold);
  if (hold < 0.5) issues.push(mkIssue('pausa', 'info', 'Casi no te quedas arriba.', 'Arriba, aprieta los glúteos y aguanta 1 segundo antes de bajar con control.'));
  else good.push('Haces una pausa arriba, ¡eso trabaja más los glúteos!');
  const knee = c.S((f) => jointAngle(c.sp(f, 'hip'), c.sp(f, 'kn'), c.sp(f, 'an'))); const kt = median(reps.map((r) => knee[r.bottom])); metrics.kneeAtTop = r1(kt);
  if (kt > 135) issues.push(mkIssue('pies_lejos', 'leve', 'Tus pies parecen quedar lejos de la cadera.', 'Acerca los talones a los glúteos: las rodillas deben quedar dobladas a unos 90° arriba.'));
  else if (kt < 60) issues.push(mkIssue('pies_cerca', 'info', 'Tus pies parecen muy pegados a la cadera.', 'Aléjalos un poco para sentir el trabajo en los glúteos y no en la parte de atrás del muslo.'));
  return { reps: reps.length, issues, good, metrics };
}

function aSalto(c, o) {
  const issues = [], good = [], metrics = {};
  const ay = c.S((f) => (c.P(f, 27).y + c.P(f, 28).y) / 2);
  const base = pct(ay, 0.8); const rise = ay.map((v) => Math.max(0, base - v));
  const gr = c.fr.map((f, i) => (rise[i] < 0.01 ? dist(c.pair(f, 11, 12), c.pair(f, 27, 28)) : NaN)); const bodyLen = median(gr);
  const H = bodyLen / 0.82; // hombro ≈ 82% de la estatura
  if (!(H > 0.05)) return { reps: 0, issues, good, metrics, noData: true, hint: 'No pude medir tu cuerpo. Filma de lado con el cuerpo entero a la vista.' };
  const rel = rise.map((v) => v / H);
  const jumps = []; let i = 0;
  while (i < rel.length) {
    if (rel[i] > 0.025) { let j = i, pk = i; while (j < rel.length && rel[j] > 0.025) { if (rel[j] > rel[pk]) pk = j; j++; } if (rel[pk] >= 0.04) jumps.push({ takeoff: i, apex: pk, land: j - 1, rel: rel[pk] }); i = j; } else i++;
  }
  metrics.reps = jumps.length;
  if (!jumps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté saltos. Deja espacio arriba en el cuadro y salta con ganas.' };
  const knee = c.S((f) => jointAngle(c.sp(f, 'hip'), c.sp(f, 'kn'), c.sp(f, 'an')));
  const w1 = Math.round(c.fps), w2 = Math.round(c.fps * 0.5);
  const minIn = (a, s, e) => { let m = Infinity; for (let k = Math.max(0, s); k <= Math.min(a.length - 1, e); k++) m = Math.min(m, a[k]); return m; };
  const pre = median(jumps.map((j) => minIn(knee, j.takeoff - w1, j.takeoff)));
  const land = median(jumps.map((j) => minIn(knee, j.land, j.land + w2)));
  metrics.jumpHeightRel = r2(median(jumps.map((j) => j.rel))); metrics.bestJumpHeightRel = r2(Math.max(...jumps.map((j) => j.rel)));
  if (o.heightCm > 0) { metrics.jumpCm = r1(metrics.jumpHeightRel * o.heightCm); metrics.bestJumpCm = r1(metrics.bestJumpHeightRel * o.heightCm); }
  metrics.kneeBeforeJump = r1(pre); metrics.kneeOnLanding = r1(land);
  if (pre > 145) issues.push(mkIssue('flexion_previa', 'media', 'Casi no flexionas las rodillas antes de saltar.', 'Antes de despegar, baja la cadera como para sentarte y mueve los brazos hacia atrás; luego empuja fuerte el suelo y salta con los brazos arriba.'));
  else if (pre > 125) issues.push(mkIssue('flexion_previa', 'leve', 'Podrías flexionar un poco más antes de saltar.', 'Baja un poquito más la cadera antes de empujar: esa "carga" te da más impulso.'));
  else good.push('Cargas bien las piernas antes de saltar.');
  if (land > 155) issues.push(mkIssue('aterrizaje_rigido', 'alta', 'Caes con las piernas casi estiradas, y eso golpea mucho las rodillas.', 'Cae como "gato": primero la punta del pie, luego el talón, y dobla rodillas y cadera para absorber el golpe. Si sientes dolor, para y avisa a un adulto o a tu entrenador.'));
  else if (land > 140) issues.push(mkIssue('aterrizaje_rigido', 'leve', 'Tu aterrizaje podría ser más suave.', 'Dobla un poco más las rodillas al caer y deja que la cadera baje para amortiguar el golpe.'));
  else good.push('Aterrizas suave, con las rodillas flexionadas.');
  if (c.view === 'frontal') {
    const vr = valgusRatio(c); const b0 = pct(vr, 0.9); const lv = median(jumps.map((j) => minIn(vr, j.land, j.land + w2))); metrics.landingKneeSpreadRatio = r2(lv / b0);
    if (lv / b0 < 0.8) issues.push(mkIssue('rodillas_adentro', 'media', 'Al caer, tus rodillas se van hacia adentro.', 'Al aterrizar, mantén las rodillas sobre los pies, apuntando a donde apuntan los dedos.'));
  }
  return { reps: jumps.length, issues, good, metrics };
}

function aUnaPierna(c) {
  const issues = [], good = [], metrics = {};
  const ay = { l: median(c.fr.map((f) => c.P(f, 27).y)), r: median(c.fr.map((f) => c.P(f, 28).y)) };
  const stance = ay.l >= ay.r ? 'left' : 'right'; const J = IDX[stance], Jo = IDX[stance === 'left' ? 'right' : 'left']; metrics.stanceLeg = stance;
  const L = median(c.fr.map((f) => dist(c.P(f, J.hip), c.P(f, J.an)))) || 1;
  const d = c.S((f) => c.P(f, J.hip).y / L);
  const reps = findReps(d.map((v) => -v), { minRange: 0.1 }).reps;
  metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté repeticiones. Filma de frente con el cuerpo entero a la vista.' };
  const drop = median(reps.map((r) => d[r.bottom] - median([d[r.start], d[r.end]]))); metrics.hipDropRatio = r2(drop);
  if (drop < 0.18) issues.push(mkIssue('profundidad', 'leve', 'Bajas poco; para empezar está bien, ve aumentando.', 'Baja hasta donde puedas controlar sin que la rodilla tiemble ni se vaya hacia adentro; agárrate de una silla o pared si lo necesitas.'));
  else good.push('Bajas con buen rango para esta sentadilla.');
  if (c.view === 'frontal') {
    const dirIn = Math.sign(c.fr.reduce((s, f) => s + (c.P(f, Jo.hip).x - c.P(f, J.hip).x), 0)) || 1;
    const knDev = c.S((f) => { const h = c.P(f, J.hip), k = c.P(f, J.kn), a = c.P(f, J.an); const lx = h.x + (k.y - h.y) * (a.x - h.x) / ((a.y - h.y) || 1); return (k.x - lx) * dirIn / (dist(h, a) || 1); });
    const kd = Math.max(0, medRep(knDev, reps)) ; metrics.kneeInward = r2(kd);
    if (kd > 0.12) issues.push(mkIssue('rodilla_adentro', 'media', 'Tu rodilla se va hacia adentro al bajar.', 'Piensa en empujar la rodilla hacia el dedo gordo y hacia afuera. Baja menos hasta controlarlo; una pared o silla de apoyo te ayuda.'));
    else if (kd > 0.07) issues.push(mkIssue('rodilla_adentro', 'leve', 'Tu rodilla tiende a irse un poco hacia adentro.', 'Mantén la rodilla alineada con el segundo dedo del pie al bajar.'));
    else good.push('La rodilla se mantiene alineada con el pie.');
    const pel = c.S((f) => (c.P(f, Jo.hip).y - c.P(f, J.hip).y) / (Math.abs(c.P(f, Jo.hip).x - c.P(f, J.hip).x) || 1)); const pd = Math.max(0, medRep(pel, reps)); metrics.pelvisDrop = r2(pd);
    if (pd > 0.25) issues.push(mkIssue('pelvis_cae', 'media', 'Tu cadera se cae hacia el lado de la pierna que está en el aire.', 'Aprieta el glúteo de la pierna de apoyo y mantén la cadera "nivelada", como una mesa. Practica con menos bajada.'));
    else if (pd > 0.12) issues.push(mkIssue('pelvis_cae', 'leve', 'Tu cadera se inclina un poco.', 'Intenta mantener las dos caderas a la misma altura mientras bajas.'));
    else good.push('Mantienes la cadera nivelada.');
  } else {
    const trunk = c.S((f) => leanDeg(c.P(f, J.hip), c.P(f, J.sh))); const tl = medRep(trunk, reps); metrics.trunkLeanAtBottom = r1(tl);
    if (tl > 55) issues.push(mkIssue('torso_inclinado', 'leve', 'Te inclinas mucho hacia adelante.', 'Saca el pecho y lleva los brazos al frente para equilibrarte.'));
    else good.push('Torso bien controlado.');
    issues.push(mkIssue('vista', 'info', 'De perfil no puedo ver si la rodilla se va hacia adentro ni si la cadera se cae.', 'Si puedes, graba otro video de frente para revisar esas dos cosas.'));
  }
  return { reps: reps.length, issues, good, metrics };
}

function aPatada(c) {
  const issues = [], good = [], metrics = {};
  const dirv = Math.sign(median(c.fr.map((f) => c.P(f, 0).x - c.pair(f, 23, 24).x))) || 1;
  const L = legLenMed(c) || 1;
  const reach = ['left', 'right'].map((s) => { const J = IDX[s]; return c.S((f) => (c.P(f, J.an).x - c.P(f, J.hip).x) * dirv / L); });
  const kick = reach[1].length && (Math.max(...reach[0]) - Math.min(...reach[0])) >= (Math.max(...reach[1]) - Math.min(...reach[1])) ? 0 : 1;
  const J = IDX[kick ? 'right' : 'left']; const Jp = IDX[kick ? 'left' : 'right']; metrics.kickLeg = kick ? 'right' : 'left';
  const sig = reach[kick].map((v) => -v); const reps = findReps(sig, { minRange: 0.3 }).reps; metrics.reps = reps.length;
  if (!reps.length) return { reps: 0, issues, good, metrics, noData: true, hint: 'No detecté patadas. Filma de lado, con ambas piernas a la vista.' };
  const peakIdx = reps.map((r) => { let b = r.bottom; return b; });
  const ext = c.S((f) => jointAngle(c.P(f, J.hip), c.P(f, J.kn), c.P(f, J.an))); const e = median(peakIdx.map((i) => ext[i])); metrics.kneeAtContact = r1(e);
  if (e < 140) issues.push(mkIssue('extension', 'leve', 'Tu pierna casi no se estira al golpear.', 'Termina el movimiento estirando la rodilla hacia adelante (como "empujar" el balón), sin forzar.'));
  else good.push('Estiras bien la pierna al golpear.');
  const rch = median(peakIdx.map((i) => -sig[i])); metrics.legReach = r2(rch);
  if (rch < 0.35) issues.push(mkIssue('balanceo', 'info', 'El balanceo de la pierna es corto.', 'Lleva la pierna un poco más atrás y haz que el pie pase delante del cuerpo; empieza suave y ve aumentando.'));
  const back = c.S((f) => (c.P(f, J.sh).x - c.pair(f, 23, 24).x) * dirv / (dist(c.pair(f, 11, 12), c.pair(f, 23, 24)) || 1)); const bk = median(peakIdx.map((i) => back[i])); metrics.trunkBackLean = r2(-bk);
  if (bk < -0.35) issues.push(mkIssue('torso_atras', 'leve', 'Te inclinas hacia atrás al patear.', 'Mantén el pecho encima del balón o un poquito adelante; la pierna de apoyo con la rodilla suave.'));
  else good.push('El torso se mantiene estable al patear.');
  const pk = c.S((f) => jointAngle(c.P(f, Jp.hip), c.P(f, Jp.kn), c.P(f, Jp.an))); const pkn = median(peakIdx.map((i) => pk[i])); metrics.plantKnee = r1(pkn);
  if (pkn > 176) issues.push(mkIssue('apoyo_rigido', 'info', 'Tu pierna de apoyo está muy estirada.', 'Dobla suavemente la rodilla de apoyo para tener más equilibrio y control.'));
  return { reps: reps.length, issues, good, metrics };
}

// Partes del lado visible que cada ejercicio necesita ver (si no se ven, no se puntúa) y cómo nombrarlas.
const REQUIRED = { flexion: ['sh', 'el', 'wr', 'hip', 'an'], plancha: ['sh', 'el', 'hip', 'an'], sentadilla: ['sh', 'hip', 'kn', 'an'], zancada: ['sh', 'hip', 'kn', 'an'], puente: ['sh', 'hip', 'kn', 'an'], salto: ['sh', 'hip', 'kn', 'an'], una_pierna: ['sh', 'hip', 'kn', 'an'], patada: ['sh', 'hip', 'kn', 'an'] };
const PART = { sh: 'los hombros', el: 'los codos', wr: 'las manos', hip: 'las caderas', kn: 'las rodillas', an: 'los tobillos y los pies' };
const LYING = new Set(['flexion', 'plancha', 'puente']); // cuerpo tendido: el torso va casi horizontal
const ANALYZERS = { flexion: aFlexion, sentadilla: aSentadilla, plancha: aPlancha, zancada: aZancada, puente: aPuente, salto: aSalto, una_pierna: aUnaPierna, patada: aPatada };

// ---------- API pública ----------
/**
 * analyzeForm(kind, frames, {fps=10, side, view, aspect=1, heightCm, pain})
 *  kind   : id de FORM_KINDS
 *  frames : array de frames; cada frame es un array de 33 landmarks {x,y,z,visibility} (null/[] si no hubo pose)
 *  Devuelve {kind, reps, score (0-100 o null si no hubo datos), issues:[{id,severity,msg,tip}], metrics, goodPoints, safety}
 *  severity: 'info' (0 pts) | 'leve' (-8) | 'media' (-15) | 'alta' (-25)
 */
export function analyzeForm(kind, frames, opts = {}) {
  opts = opts && typeof opts === 'object' ? opts : {};
  const k = formKind(kind);
  const base = { kind, reps: 0, score: null, issues: [], metrics: {}, goodPoints: [], safety: SAFETY_NOTE };
  // Aviso de dolor: va siempre primero, incluso si no hubo datos suficientes para puntuar.
  const pain = () => { if (opts.pain) base.issues.push(mkIssue('dolor', 'alta', 'Dijiste que sentiste dolor. Para el ejercicio por hoy.', 'Cuéntaselo a un adulto o a tu entrenador antes de seguir. Esta app no puede saber qué te pasa.')); };
  const stop = (id, msg, tip) => { pain(); base.issues.push(mkIssue(id, 'info', msg, tip)); return base; };
  if (!k) { base.issues.push(mkIssue('ejercicio_desconocido', 'info', 'No conozco ese ejercicio todavía.', 'Elige uno de la lista.')); return base; }
  const c = Array.isArray(frames) ? makeCtx(frames, opts) : null;
  if (!c || c.n < 5) return stop('sin_datos', 'No pude ver tu cuerpo en el video.', 'Filma de nuevo con buena luz, el celular quieto y tu cuerpo completo dentro del cuadro.');
  base.metrics = { frames: c.n, detectedShare: r2(c.share) };
  // 1) ¿Se vio el cuerpo durante el video?
  if (c.share < 0.5) return stop('poca_deteccion', 'Solo pude ver tu cuerpo en una parte del video.', 'Filma de nuevo con más luz, el celular quieto y tu cuerpo entero dentro del cuadro. Ropa que contraste con la pared ayuda.');
  // 2) ¿Están a la vista las partes que este ejercicio necesita (no tapadas ni fuera del cuadro)?
  const missing = REQUIRED[kind].filter((q) => { const j = c.J[q]; const ok = c.raw.filter((f) => visOf(f[j]) >= 0.3 && f[j].x > -0.03 && f[j].x < 1.03 && f[j].y > -0.03 && f[j].y < 1.03).length; return ok < 0.6 * c.raw.length; });
  if (missing.length) return stop('cuerpo_cortado', 'No se ven bien ' + missing.map((q) => PART[q]).join(', ') + ' en el video.', 'Aléjate un poco o gira el celular a horizontal para que tu cuerpo entre completo, con buena luz y nada tapándote.');
  // 3) ¿Video girado o al revés? (se mide con el torso: de pie debe ir cabeza arriba; tendido debe ir casi horizontal)
  const up = median(c.fr.map((f) => { const sh = c.pair(f, 11, 12), hp = c.pair(f, 23, 24), L = dist(sh, hp); return L > 0.02 ? (hp.y - sh.y) / L : NaN; }));
  if (LYING.has(kind) ? Math.abs(up) > 0.85 : up < 0.35) return stop('video_girado', LYING.has(kind) ? 'En el video tu cuerpo no se ve tendido: parece que está girado (de lado o al revés).' : 'El video parece estar girado (de lado o al revés).', 'Grábalo con el celular normal (vertical u horizontal) y con tu cabeza hacia arriba; si lo giraste después, prueba con el video original.');
  // 4) ¿Se te ve demasiado pequeño?
  const size = median(c.fr.map((f) => dist(c.pair(f, 11, 12), c.pair(f, 27, 28))));
  base.metrics.bodySize = r2(size);
  if (!(size >= 0.12)) return stop('muy_lejos', 'Se te ve muy pequeño en el video.', 'Acércate o acerca el celular hasta que tu cuerpo ocupe buena parte del cuadro (unos 2-3 metros).');
  const vis = median(c.fr.map((f) => median(VIS_KEYS.map((q) => visOf(f[c.J[q]])))));
  const res = ANALYZERS[kind](c, opts);
  const issues = [];
  pain(); issues.push(...base.issues); base.issues = [];
  if (vis < 0.5) issues.push(mkIssue('poca_visibilidad', 'info', 'Se ve poco tu cuerpo, así que algunas medidas pueden fallar.', 'Prueba con más luz, ropa que contraste con el fondo y todo tu cuerpo dentro del cuadro.'));
  if (c.share < 0.8) issues.push(mkIssue('poca_deteccion', 'info', 'En parte del video no pude ver bien tu cuerpo, así que el resultado es menos exacto.', 'Filma con más luz y el celular quieto para que te siga todo el tiempo.'));
  issues.push(...res.issues);
  Object.assign(base, { reps: res.reps, issues, goodPoints: res.good, metrics: { ...base.metrics, ...res.metrics, side: c.side, view: c.view, fps: c.fps, frames: c.n, durationSeconds: r1(c.dur), visibility: r2(vis) } });
  if (res.noData) { issues.push(mkIssue('sin_datos', 'info', res.hint, 'Mira las instrucciones de cámara de este ejercicio y prueba otra vez.')); base.goodPoints = []; return base; }
  // Pocos datos => nunca un puntaje alto: con 1-2 repeticiones el resultado es solo una pista.
  let cap = 100;
  if (kind !== 'plancha' && res.reps < 3) { cap = res.reps < 2 ? 70 : 80; issues.push(mkIssue('pocas_reps', 'info', 'Solo conté ' + res.reps + (res.reps === 1 ? ' repetición' : ' repeticiones') + ', así que este resultado es menos confiable.', 'Haz 4 o 5 seguidas, sin pausas largas, para poder revisar mejor tu técnica.')); }
  if (vis < 0.5 || c.share < 0.8) cap = Math.min(cap, 75);
  base.score = Math.min(cap, clamp(Math.round(100 - issues.reduce((s, x) => s + (ISSUE_PTS[x.severity] || 0), 0)), 0, 100));
  if (base.score >= 85 && !issues.some((x) => x.severity === 'alta')) base.goodPoints.unshift('¡Buena técnica! Sigue así.');
  return base;
}

export default { analyzeForm, FORM_KINDS, formKind, findReps, jointAngle, detectSide, detectView, SAFETY_NOTE };
