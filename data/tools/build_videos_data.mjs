// Regenera engine/videos_data.js desde data/videos.json (filtra ids inválidos, etiquetas desconocidas y temas pesados).
import fs from 'node:fs';
const v = JSON.parse(fs.readFileSync(new URL('../videos.json', import.meta.url), 'utf8'));
const ID = /^[\w-]{11}$/; const drop = new Set(['sS315j2rZxM']);
const BAD = /(apuesta|casino|sexy|desnud|porn|accidente|pelea|violen|racis|droga|alcohol|cerveza|pronóstic|pronostic|1xbet|bwin|betplay|suicid|muerte)/i;
const TAGS = new Set(['control','primer_toque','regate','1v1','finta','remate','precision','pase','pared','giro','escaneo','decision','posicion','desmarque','presion','velocidad','aceleracion','agilidad','explosividad','salto','fuerza','core','resistencia','movilidad','prevencion','confianza','resiliencia','enfoque','respiracion','visualizacion','pie_debil','juego_aereo','centro','volea','coordinacion','equilibrio','rutina']);
const ok = (x) => ID.test(x.vid) && !drop.has(x.vid) && !BAD.test(x.title || '') && x.sec > 0 && x.sec <= 2400;
const clean = (x) => ({ vid: x.vid, title: String(x.title).slice(0, 140), author: String(x.author || '').slice(0, 60), sec: x.sec | 0, lang: x.lang || 'es' });
const ex = {}; for (const [k, a] of Object.entries(v.exercise)) ex[k] = a.filter(ok).map(clean);
const seen = new Set();
const feed = v.feed.filter(ok).filter((x) => !seen.has(x.vid) && seen.add(x.vid)).map((x) => ({ id: 'yt_' + x.vid, type: x.type, title: String(x.title).slice(0, 140), body: String(x.why || '').slice(0, 200), vid: x.vid, author: String(x.author || '').slice(0, 60), sec: x.sec | 0, lang: x.lang || 'es', tags: (x.tags || []).filter((t) => TAGS.has(t)).slice(0, 4), pos: x.pos === 'all' || !x.pos ? 'all' : x.pos.filter((p) => ['MC', '10', 'DC', 'EX'].includes(p)), mood: x.mood === 'low' ? 'low' : 'any' })).filter((x) => x.tags.length);
fs.writeFileSync(new URL('../../engine/videos_data.js', import.meta.url), '// Generado desde data/videos.json (IDs reales de YouTube comprobados con oEmbed). No editar a mano.\nexport const VIDEOS = Object.freeze(' + JSON.stringify({ exercise: ex, feed }) + ');\n');
console.log('ejercicios con video:', Object.values(ex).filter((a) => a.length).length, '· videos de ejercicio:', Object.values(ex).flat().length, '· feed:', feed.length);
