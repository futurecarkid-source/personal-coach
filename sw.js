// Service worker de Yo+: funciona sin internet (app, motor, ejercicios y animaciones). Los videos de YouTube sí requieren internet.
// Estrategia: se precarga el "shell" al instalar; después, todo lo del mismo origen (incluido vendor/ con el wasm de "Mi técnica") se sirve de caché
// y se actualiza en segundo plano (la versión nueva se usa al volver a abrir la app). Cambia V si borras o renombras archivos.
const V = 'yomas-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './app/styles.css', './icons/icon.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './app/anim.js','./app/camera.js','./app/logo.js','./app/main.js','./app/music.js','./app/player.js','./app/pose.js','./app/ui.js','./app/voice.js','./art/figure.js','./art/motion_ids.js','./art/motions.js','./art/motions_ball.js','./art/motions_body.js','./art/rig.js','./engine/brain.js','./engine/coverage.js','./engine/exercises.js','./engine/extras.js','./engine/feed.js','./engine/formcheck.js','./engine/index.js','./engine/library.js','./engine/lib_tecnico.js','./engine/lib_fisico.js','./engine/maturity.js','./engine/missions.js','./engine/planner.js','./engine/plateau.js','./engine/profile.js','./engine/questionnaire.js','./engine/readiness.js','./engine/recommender.js','./engine/routines.js','./engine/rules.js','./engine/sanitize.js','./engine/schema.js','./engine/security.js','./engine/skills.js','./engine/srs.js','./engine/timeline.js','./engine/verify.js','./engine/videos_data.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || req.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(V); const nav = req.mode === 'navigate';
    const hit = await c.match(req, { ignoreSearch: nav });
    const net = fetch(nav ? req.url : req, { cache: 'no-cache' }).then((r) => { if (r.ok && r.status === 200) c.put(nav ? req.url : req, r.clone()).catch(() => {}); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; } catch { return (nav && (await c.match('./index.html'))) || Response.error(); }
  })());
});
