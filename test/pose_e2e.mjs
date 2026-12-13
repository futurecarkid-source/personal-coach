// Prueba de PUNTA A PUNTA de "Mi técnica" con el mejor video sintético posible dentro del entorno:
//   1) renderiza el muñeco (art/figure.js + art/motions*.js) a PNG/JPG con Chromium (Playwright) y arma .webm con ffmpeg
//      (640x480, fondo claro, cuerpo grande y completo, 15 fps, 5-10 repeticiones, variantes "mal hechas" con la pose modificada);
//   2) sube cada video por el flujo de la app (input file -> blob URL -> app/pose.js -> engine/formcheck.js) en Chromium real;
//   3) compara con la VERDAD de la figura (solveGround) y reporta: % de frames con pose, repeticiones vs reales, issues, error de ángulos.
// Uso:  node test/pose_e2e.mjs [--only flexion,plancha] [--out DIR] [--reuse] [--fps 12] [--json]
// Requiere playwright (global o local), ffmpeg y python3. NO forma parte de `npm test` (tarda minutos y necesita navegador).
// Un muñeco dibujado NO es una persona: sirve para probar el flujo y la geometría, no para calibrar umbrales con personas reales.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MOTIONS } from '../art/motions.js';
import { renderMotionFrame } from '../art/figure.js';
import { samplePose, solveGround } from '../art/rig.js';

const require = createRequire(import.meta.url);
let chromium; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch { /* siguiente */ } }
if (!chromium) { console.error('No encuentro playwright'); process.exit(2); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const OUT = path.resolve(arg('out', path.join(process.env.TMPDIR || os.tmpdir(), 'pose_e2e')));
const ONLY = (arg('only', '') || '').split(',').filter(Boolean);
const REUSE = !!arg('reuse', false), FPS = 15, W = 640, H = 480;
const AFPS = +arg('fps', 12);
fs.mkdirSync(OUT, { recursive: true });

// ---------- verdad geométrica y variantes "mal hechas" ----------
const clone = (o) => JSON.parse(JSON.stringify(o));
// Escala la amplitud del movimiento respecto a la 1ª pose (menos profundidad / menos recorrido).
function amp(m, f) { const q = clone(m); const base = q.keys[0].pose; for (const k of q.keys) for (const n of Object.keys(k.pose)) if (typeof k.pose[n] === 'number' && typeof base[n] === 'number') k.pose[n] = base[n] + (k.pose[n] - base[n]) * f; return q; }
// Cadera caída (s>0) o alta (s<0) en tablas: tronco y piernas giran s grados respecto a la cadera.
function sag(m, s) { const q = clone(m); for (const k of q.keys) { const p = k.pose; p.trunk = (p.trunk || 0) - s; p.hN = (p.hN || 0) - s; p.hF = (p.hF || 0) - s; } return q; }
// Salto con aterrizaje rígido y sin carga previa: reduce la flexión de la "caída" y de la absorción.
function stiff(m) { const q = clone(m); const top = q.keys[0].pose; for (const i of [1, 5]) for (const n of Object.keys(q.keys[i].pose)) if (typeof q.keys[i].pose[n] === 'number') q.keys[i].pose[n] = top[n] + (q.keys[i].pose[n] - top[n]) * 0.3; return q; }

// id: nombre del video; kind: ejercicio de formcheck; motion; reps; gap: pausa (s) entre repeticiones; expect/forbid: issues esperados.
const SPECS_ALL = [
  { id: 'flexion_ok', kind: 'flexion', m: MOTIONS.flexion, reps: 6, forbid: ['cadera_caida', 'cadera_alta', 'profundidad'] },
  { id: 'flexion_cadera_caida', kind: 'flexion', m: sag(MOTIONS.flexion, 14), reps: 6, expect: ['cadera_caida'] },
  { id: 'flexion_poca_profundidad', kind: 'flexion', m: amp(MOTIONS.flexion, 0.35), reps: 6, expect: ['profundidad'] },
  { id: 'sentadilla_ok', kind: 'sentadilla', m: MOTIONS.sentadilla, reps: 6, forbid: ['profundidad'] },
  { id: 'sentadilla_poca_profundidad', kind: 'sentadilla', m: amp(MOTIONS.sentadilla, 0.4), reps: 6, expect: ['profundidad'] },
  { id: 'plancha_ok', kind: 'plancha', m: MOTIONS.plancha, reps: 0, seconds: 25, forbid: ['cadera_caida', 'cadera_alta'] },
  { id: 'plancha_cadera_caida', kind: 'plancha', m: sag(MOTIONS.plancha, 14), reps: 0, seconds: 25, expect: ['cadera_caida'] },
  { id: 'zancada_ok', kind: 'zancada', m: MOTIONS.zancada_caminando, reps: 5, forbid: ['profundidad'] },
  { id: 'zancada_poca_profundidad', kind: 'zancada', m: amp(MOTIONS.zancada_caminando, 0.5), reps: 5, expect: ['profundidad'] },
  { id: 'puente_ok', kind: 'puente', m: MOTIONS.puente_gluteo, reps: 6, forbid: ['extension'] },
  { id: 'puente_poca_extension', kind: 'puente', m: amp(MOTIONS.puente_gluteo, 0.45), reps: 6, expect: ['extension'] },
  { id: 'salto_ok', kind: 'salto', m: MOTIONS.salto_vertical, reps: 5, gap: 1.2, forbid: ['aterrizaje_rigido'] },
  { id: 'salto_rigido', kind: 'salto', m: stiff(MOTIONS.salto_vertical), reps: 5, gap: 1.2, expect: ['flexion_previa'] },
  { id: 'patada_ok', kind: 'patada', m: MOTIONS.pase_pared, reps: 6 },
];
const SPECS = SPECS_ALL.filter((s) => !ONLY.length || ONLY.some((o) => s.id.startsWith(o)));

// Variantes DERIVADAS (ffmpeg) de un video ya renderizado: cámara vertical, girado, poca luz, ruido, lejos, pies cortados, fps variable, recorte.
// vf: filtro de ffmpeg; extra: argumentos extra; expectScore: 'null' = se espera "sin puntaje" (mensaje claro); expect/forbid: issues.
const BG = '0xf4f4f4';
const DERIVED = [
  { id: 'sentadilla_vertical_3x4', from: 'sentadilla_ok', vf: 'crop=360:480:140:0,scale=480:640', forbid: ['profundidad'] },
  { id: 'sentadilla_vertical_9x16', from: 'sentadilla_ok', vf: 'crop=270:480:185:0,scale=360:640', forbid: ['profundidad'] },
  { id: 'sentadilla_girada_90', from: 'sentadilla_ok', vf: 'transpose=1', expectNull: true, expect: ['video_girado'] },
  { id: 'flexion_girada_90', from: 'flexion_ok', vf: 'transpose=1', expectNull: true, expect: ['video_girado'] },
  // Teléfono: los píxeles están girados y el archivo trae metadatos de rotación; el navegador debe mostrarlo derecho (si no, saldría "video_girado").
  { id: 'sentadilla_mp4_con_metadatos_de_rotacion', from: 'sentadilla_ok', vf: 'transpose=2', mp4: true, rotMeta: 270, forbid: ['video_girado', 'profundidad'] },
  { id: 'sentadilla_oscura', from: 'sentadilla_ok', vf: 'eq=brightness=-0.38:contrast=0.65', forbid: ['profundidad'] },
  { id: 'sentadilla_ruido_y_borrosa', from: 'sentadilla_ok', vf: 'gblur=sigma=2,noise=alls=25:allf=t', forbid: ['profundidad'] },
  // Persona pequeña en el cuadro (cámara lejos): el modelo pierde al sujeto por debajo de cierto tamaño.
  { id: 'sentadilla_lejos_60pct', from: 'sentadilla_ok', vf: `scale=384:288,pad=640:480:128:96:${BG}`, expectNull: false },
  { id: 'sentadilla_lejos_45pct', from: 'sentadilla_ok', vf: `scale=288:216,pad=640:480:176:132:${BG}`, expectNull: false },
  { id: 'sentadilla_lejos_30pct', from: 'sentadilla_ok', vf: `scale=192:144,pad=640:480:224:168:${BG}`, expectNull: false },
  { id: 'sentadilla_lejos_30pct_a_la_derecha', from: 'sentadilla_ok', vf: `scale=192:144,pad=640:480:400:168:${BG}`, expectNull: false },
  // Pies fuera del cuadro de verdad (el video termina más arriba): el modelo debe decir que no ve los pies, no inventarlos.
  { id: 'sentadilla_pies_cortados', from: 'sentadilla_ok', vf: 'crop=640:330:0:0', expectNull: true, expect: ['cuerpo_cortado'] },
  { id: 'flexion_fps_variable', from: 'flexion_ok', vf: "select='gt(random(1),0.35)'", extra: ['-vsync', 'vfr'], forbid: ['cadera_caida', 'profundidad'] },
  { id: 'sentadilla_empieza_a_mitad', from: 'sentadilla_ok', vf: 'null', pre: ['-ss', '2.3'], post: ['-t', '12'], reps: 4, forbid: ['profundidad'] },
].filter((d) => !ONLY.length || ONLY.some((o) => d.id.startsWith(o) || d.from.startsWith(o)));
const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function frameTimes(s, seed) {
  if (s.seconds) { const n = Math.round(s.seconds * FPS); return Array.from({ length: n }, (_, i) => ((i / FPS) / s.m.dur) % 1); }
  const r = rng(seed), out = []; const hold = (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) out.push(0); };
  hold(1.0);
  for (let k = 0; k < s.reps; k++) { const d = s.m.dur * (0.9 + 0.22 * r()); const n = Math.round(d * FPS); for (let i = 0; i < n; i++) out.push(i / n); if (s.gap) hold(s.gap); }
  hold(1.0); return out;
}
// Encuadre: caja que contiene todo el cuerpo en todo el movimiento -> escala y desplazamiento para llenar ~80 % del cuadro.
function fit(m) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i <= 100; i++) {
    const S = solveGround(samplePose(m, i / 100)); const J = S.joints; const pts = [J.hip, J.shoulder, J.head, J.headTop, ...['N', 'F'].flatMap((q) => [J[q].knee, J[q].ankle, J[q].heel, J[q].toe, J[q].arm.elbow, J[q].arm.hand])];
    for (const p of pts) { x0 = Math.min(x0, p[0] - 10); x1 = Math.max(x1, p[0] + 10); y0 = Math.min(y0, p[1] - 10); y1 = Math.max(y1, p[1] + 10); }
    y0 = Math.min(y0, 0); // el suelo
  }
  const sc = Math.min(2.6, 0.84 * 480 / (x1 - x0), 0.82 * 360 / (y1 - y0)), base = 1.2;
  const cy = 300 - ((y0 + y1) / 2) * sc * 1; // y del centro en px del lienzo de 480x360
  return { scale: sc / base, offsetX: -(x0 + x1) / 2, vy: cy - 180 };
}
// Verdad por frame (lado cercano N): ángulos de rodilla y codo y desviación de cadera respecto a la línea hombro-tobillo.
function truthAt(m, tn) {
  const J = solveGround(samplePose(m, tn)).joints, N = J.N; const ang = (a, b, c) => { const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1]; return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1)))) * 180 / Math.PI; };
  const sh = N.arm.shoulder, an = N.ankle, hp = N.hip; const dx = an[0] - sh[0]; const yl = sh[1] + (hp[0] - sh[0]) * (an[1] - sh[1]) / (dx || 1e-9);
  return { knee: ang(N.hip, N.knee, N.ankle), elbow: ang(sh, N.arm.elbow, N.arm.wrist), hipDevUp: (hp[1] - yl) / Math.hypot(dx, an[1] - sh[1]) /* + = cadera ARRIBA de la línea (y hacia arriba) */ };
}

async function render(browser, s, seed, forceReuse) {
  const vid = path.join(OUT, s.id + '.webm'); const times = frameTimes(s, seed);
  const gt = times.map((tn) => truthAt(s.m, tn));
  fs.writeFileSync(path.join(OUT, s.id + '.truth.json'), JSON.stringify({ fps: FPS, gt, times }));
  if ((REUSE || forceReuse) && fs.existsSync(vid)) return { vid, frames: times.length, gt };
  const dir = path.join(OUT, s.id + '_png'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const f = fit(s.m); const page = await browser.newPage({ viewport: { width: W, height: H } });
  const cache = new Map();
  for (let i = 0; i < times.length; i++) {
    const key = times[i].toFixed(5); let file = cache.get(key);
    if (!file) {
      const svg = renderMotionFrame(s.m, times[i], { bg: '#f4f4f4', showGround: false, shadow: false, guides: false, scale: f.scale, offsetX: f.offsetX, viewBox: `0 ${f.vy.toFixed(1)} 480 360` });
      await page.setContent(`<body style="margin:0;background:#f4f4f4">${svg.replace('<svg ', `<svg width="${W}" height="${H}" `)}`);
      file = path.join(dir, 'u' + i + '.jpg'); await page.screenshot({ path: file, type: 'jpeg', quality: 95 }); cache.set(key, file);
    }
    fs.copyFileSync(file, path.join(dir, 'f' + String(i).padStart(5, '0') + '.jpg'));
  }
  await page.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'), '-c:v', 'libvpx', '-b:v', '3M', '-crf', '8', '-pix_fmt', 'yuv420p', '-r', String(FPS), vid]);
  fs.rmSync(dir, { recursive: true, force: true });
  return { vid, frames: times.length, gt };
}

// ---------- análisis en el navegador ----------
const port = await new Promise((res) => { const sv = net.createServer().listen(0, () => { const p = sv.address().port; sv.close(() => res(p)); }); });
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const median = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
let code = 0; const rows = [];
try {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ext = []; const logs = [];
  const jobs = SPECS.map((s) => ({ s, base: true })).concat(DERIVED.map((d) => ({ s: { ...SPECS_ALL.find((b) => b.id === d.from), ...d, reps: d.reps ?? SPECS_ALL.find((b) => b.id === d.from).reps }, base: false, d })));
  for (let si = 0; si < jobs.length; si++) {
    const { s, base, d } = jobs[si]; const t0 = Date.now(); let r;
    if (base) r = await render(browser, s, 1000 + SPECS_ALL.findIndex((b) => b.id === s.id));
    else {
      const bs = SPECS_ALL.find((b) => b.id === d.from); const src = (await render(browser, bs, 1000 + SPECS_ALL.indexOf(bs), true)).vid; const vid = path.join(OUT, d.id + (d.mp4 ? '.mp4' : '.webm'));
      const enc = d.mp4 ? ['-c:v', 'libx264', '-pix_fmt', 'yuv420p'] : ['-c:v', 'libvpx', '-b:v', '3M', '-crf', '8', '-pix_fmt', 'yuv420p'];
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(d.pre || []), '-i', src, '-vf', d.vf, ...(d.extra || []), ...(d.post || []), ...enc, d.rotMeta ? vid + '.tmp.mp4' : vid]);
      if (d.rotMeta) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-display_rotation', String(d.rotMeta), '-i', vid + '.tmp.mp4', '-c', 'copy', vid]); fs.unlinkSync(vid + '.tmp.mp4'); }
      r = { vid, gt: null };
    }
    const page = await browser.newPage();
    page.on('request', (q) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(q.url())) ext.push(q.url()); });
    page.on('console', (m) => { if (m.type() === 'error' && !/^INFO:/.test(m.text())) logs.push(s.id + ' ' + m.text()); }); page.on('pageerror', (e) => logs.push(s.id + ' pageerror: ' + e.message));
    await page.goto(`http://127.0.0.1:${port}/test/pose_e2e.html`); await page.waitForFunction('window.ready');
    const pr = page.evaluate(([k, o]) => window.runUpload(k, o), [s.kind, { fps: AFPS, keep: true }]);
    await page.setInputFiles('#f', r.vid); const res = await pr; await page.close();
    const row = { id: s.id, kind: s.kind, realReps: s.reps || null, ms: res.ms };
    if (!res.ok && d && d.expectError) { console.log(s.id, 'error esperado', res.code); rows.push({ ...row, error: res.code }); continue; }
    if (!res.ok) { row.error = res.code + ': ' + res.msg; code = 1; rows.push(row); console.log(row.id, 'ERROR', row.error); continue; }
    row.frames = res.n; row.zoom = res.zoom; row.detected = res.detected; row.detectRate = +(res.detected / res.n).toFixed(3); row.reps = res.a.reps; row.score = res.a.score; row.issues = res.a.issues.map((i) => i.id); row.metrics = res.a.metrics;
    // error de ángulos contra la verdad (lado cercano), comparando por tiempo
    const errs = { knee: [], elbow: [] };
    for (let i = 0; r.gt && i < res.n; i++) {
      const L = res.lm[i]; if (!L) continue; const tt = Math.min(r.gt.length - 1, Math.round(i / AFPS * FPS)); const g = r.gt[tt]; const side = res.a.metrics.side === 'right' ? 1 : 0;
      const P = (k) => L[k]; const a = (A, B, C) => { const u = [A[0] - B[0], A[1] - B[1]], v = [C[0] - B[0], C[1] - B[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] * res.aspect ** 2 + u[1] * v[1]) / (Math.hypot(u[0] * res.aspect, u[1]) * Math.hypot(v[0] * res.aspect, v[1]) || 1)))) * 180 / Math.PI; };
      // índices en lm: 0:sh_l 1:sh_r 2:el_l 3:el_r 4:wr_l 5:wr_r 6:hip_l 7:hip_r 8:kn_l 9:kn_r 10:an_l 11:an_r
      errs.knee.push(Math.abs(a(P(6 + side), P(8 + side), P(10 + side)) - g.knee)); errs.elbow.push(Math.abs(a(P(0 + side), P(2 + side), P(4 + side)) - g.elbow));
    }
    row.errKnee = r.gt ? +median(errs.knee).toFixed(1) : null; row.errElbow = r.gt ? +median(errs.elbow).toFixed(1) : null; row.videoSize = res.w + 'x' + res.h;
    row.expectOk = (s.expect || []).every((x) => row.issues.includes(x)); row.forbidOk = (s.forbid || []).every((x) => !row.issues.includes(x)); if (s.expectNull === true) row.expectOk = row.expectOk && row.score === null; else if (s.expectNull === false) row.expectOk = row.expectOk && row.score !== null;
    rows.push(row);
    console.log(`${s.id.padEnd(28)} detectados ${String(res.detected).padStart(4)}/${String(res.n).padEnd(4)} (${(row.detectRate * 100).toFixed(0)}%${res.zoom > 1 ? ', zoom x' + res.zoom : ''}) reps ${row.reps}/${s.reps || '-'} score ${row.score} issues [${row.issues.join(',')}] errRodilla ${row.errKnee ?? '-'}° errCodo ${row.errElbow ?? '-'}° ${row.expectOk && row.forbidOk ? '' : ' <-- NO COINCIDE'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  // ---- flujo de errores de la app: archivo que no es video, video de más de 60 s, casos límite del módulo ----
  const edgePage = await browser.newPage(); edgePage.on('request', (q) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(q.url())) ext.push(q.url()); });
  const upload = async (file, kind) => { await edgePage.goto(`http://127.0.0.1:${port}/test/pose_e2e.html`); await edgePage.waitForFunction('window.ready'); const pr = edgePage.evaluate(([k, o]) => window.runUpload(k, o), [kind, { fps: AFPS }]); await edgePage.setInputFiles('#f', file); return pr; };
  const junk = path.join(OUT, 'basura.webm'); fs.writeFileSync(junk, Buffer.from(Array.from({ length: 4096 }, (_, i) => (i * 7919) % 251)));
  let r1 = await upload(junk, 'sentadilla'); console.log('archivo que no es video   ->', r1.ok ? 'SIN ERROR (mal)' : r1.code + ' | ' + r1.msg, r1.ms + ' ms'); if (r1.ok) code = 1;
  const sq = path.join(OUT, 'sentadilla_ok.webm');
  if (fs.existsSync(sq)) {
    const long = path.join(OUT, 'largo_66s.webm'); if (!fs.existsSync(long)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '3', '-i', sq, '-c', 'copy', long]);
    let r2 = await upload(long, 'sentadilla'); console.log('video de más de 60 s      ->', r2.ok ? 'SIN ERROR (mal)' : r2.code + ' | ' + r2.msg, r2.ms + ' ms'); if (r2.ok || r2.code !== 'too_long') code = 1;
    await edgePage.goto(`http://127.0.0.1:${port}/test/pose_e2e.html`); await edgePage.waitForFunction('window.ready');
    fs.copyFileSync(sq, path.join(root, 'test', '_edge.webm')); // el servidor solo sirve el repo
    const edge = await edgePage.evaluate((u) => window.runEdge(u), '/test/_edge.webm');
    try { fs.unlinkSync(path.join(root, 'test', '_edge.webm')); } catch { /* */ }
    console.log('casos límite del módulo:', JSON.stringify(edge, null, 1)); if (edge.errors.length) code = 1;
  }
  await edgePage.close();
  await browser.close();
  console.log('peticiones externas:', ext.length ? ext.join(', ') : 'ninguna'); if (logs.length) console.log('errores de consola:\n' + logs.join('\n'));
  if (ext.length) code = 1;
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rows, null, 1));
  if (arg('json', false)) console.log(JSON.stringify(rows, null, 1));
  console.log('videos y reporte en', OUT);
} finally { srv.kill(); }
process.exit(code);
