// Comprueba con oEmbed que cada video siga disponible/embebible. Caché en /tmp, concurrencia 4, reintentos suaves.
// Uso: node data/tools/check_oembed.mjs [--apply]   (--apply quita de videos.json los 401/404)
import fs from 'node:fs';
const F = new URL('../videos.json', import.meta.url); const CACHE = '/tmp/oembed_cache.json';
const d = JSON.parse(fs.readFileSync(F, 'utf8'));
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const ids = [...new Set([...d.feed.map((x) => x.vid), ...Object.values(d.exercise).flat().map((x) => x.vid)])];
const todo = ids.filter((i) => !cache[i] || !(cache[i] === 200 || cache[i] === 401 || cache[i] === 404));
let q = [...todo], done = 0, stop = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function one(id) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`);
      if (r.status === 429 || r.status === 403) { stop = true; cache[id] = r.status; return; }
      if (r.status >= 500) { await sleep(1500 * (t + 1)); continue; }
      cache[id] = r.status; return;
    } catch { await sleep(1500 * (t + 1)); }
  }
  cache[id] = 'err';
}
async function worker() { while (q.length && !stop) { await one(q.shift()); if (++done % 100 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(done, '/', todo.length); } await sleep(120); } }
await Promise.all([1, 2, 3, 4].map(worker));
fs.writeFileSync(CACHE, JSON.stringify(cache));
const cnt = {}; for (const i of ids) cnt[cache[i] ?? 'pend'] = (cnt[cache[i] ?? 'pend'] || 0) + 1;
console.log('ids', ids.length, cnt, stop ? 'PARADO por bloqueo' : '');
if (process.argv.includes('--apply') && !stop) {
  const bad = new Set(ids.filter((i) => cache[i] === 401 || cache[i] === 404));
  const nf = d.feed.length; d.feed = d.feed.filter((x) => !bad.has(x.vid));
  let ne = 0; for (const k of Object.keys(d.exercise)) { const b = d.exercise[k].length; d.exercise[k] = d.exercise[k].filter((x) => !bad.has(x.vid)); ne += b - d.exercise[k].length; }
  fs.writeFileSync(F, JSON.stringify(d, null, 1) + '\n'); console.log('quitados feed', nf - d.feed.length, 'ejercicio', ne);
}
