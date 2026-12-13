// Amplía data/videos.json (feed) con más búsquedas de YouTube + oEmbed (misma vía que collect.mjs). Aditivo y sin duplicar.
// Uso: node data/tools/collect_more.mjs   (si YouTube responde distinto de 200 en 3 intentos seguidos, se detiene)
import fs from 'fs';
const CACHE = '/tmp/yt_cache.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : { s: {}, o: {} };
const FILE = new URL('../videos.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const save = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
let reqs = 0, blocked = 0, STOP = false;
const MAXREQ = +process.env.MAXREQ || 1600;
const BAD = /apuesta|pronóstic|pronostic|casino|\bbet\b|1xbet|betano|pelea|fight|tragedia|muert|accidente|desnud|sexy|18\+|porn|polémic|polemic|escándalo|escandalo|insult|\bhot\b|materazzi|padel|pádel|corredores|masa muscular|debate|batidos|rotura|rehabilitaci|lesión de|lesion de|tenis|baloncesto|hoops|golf|racis|política|politica|presidente|gobierno|guerra|ruedas? de prensa|conferencia de prensa|press conference|cotilleo|chisme|novia|esposa|infiel|divorcio|drog|alcohol|cerveza|polémica|rumor|fichaje bomba|clickbait|humilla|destroza|llora|expulsad|agred|violen|bronca|culp|critic|odio|hate|ataque|funeral|cáncer|cancer|suicid|vs\.? (real|barça|barca)|clásico|clasico|shorts? humor|memes?|\bfifa\s?\d|ea fc|efootball|pes \d|gameplay|roblox|minecraft|reacciona|reaction|trailer|netflix|serie|película|pelicula|nsfw|trampa|dopaje|doping|sanci|multa|demanda|juicio|carcel|cárcel|arrest|robo|ladrón|mafia|narco|dinero|salario|sueldo|millones|fortuna|mansión|mansion|lujos?|coches?|auto de|casa de|vida de lujo|abuso/i;
const CLICK = /increíble|increible|impactante|no creer|nadie|shock|brutal|locura|se acab|terrible|insólito|insolito|viral|🔥{2,}|🤯|😱|!!!|¡¡|secreto que|te dejará|dejó sin palabras|exposed|destroyed|insane|crazy|you won'?t believe|gone wrong|worst|humiliat|embarrass/i;
async function search(q) {
  if (cache.s[q]) return cache.s[q];
  if (STOP || reqs >= MAXREQ) return [];
  let h = '';
  for (let t = 0; t < 3; t++) {
    await sleep(t ? 30000 : 600); reqs++;
    try {
      const r = await fetch('https://www.youtube.com/results?hl=es&search_query=' + encodeURIComponent(q), { signal: AbortSignal.timeout(20000), redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'es' } });
      if (r.status === 200) { h = await r.text(); blocked = 0; break; }
      console.error('status', r.status, q);
    } catch (e) { console.error('err', e.message); }
  }
  if (!h) { if (++blocked >= 3) { STOP = true; console.error('BLOQUEO: se detiene la recolección'); } return []; }
  const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  const out = [];
  if (m) {
    const d = JSON.parse(m[1]);
    (function w(o) { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { const v = o.videoRenderer; const len = v.lengthText?.simpleText; if (len) { const p = len.split(':').map(Number); const sec = p.reduce((a, b) => a * 60 + b, 0); out.push({ vid: v.videoId, title: v.title?.runs?.[0]?.text || '', author: v.ownerText?.runs?.[0]?.text || '', sec }); } } for (const k in o) w(o[k]); })(d);
  }
  cache.s[q] = out; save(); return out;
}
async function oembed(vid) {
  if (vid in cache.o) return cache.o[vid];
  if (STOP || reqs >= MAXREQ) return null;
  await sleep(300); reqs++;
  let res = null;
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + vid), { signal: AbortSignal.timeout(20000) });
    if (r.ok) { const j = await r.json(); res = { title: j.title, author: j.author_name }; blocked = 0; }
    else if (r.status === 429 || r.status === 403) { if (++blocked >= 3) { STOP = true; console.error('BLOQUEO oembed', r.status); } return null; }
  } catch {}
  cache.o[vid] = res; save(); return res;
}
const ES = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|para|cómo|como|con|tu|tus|que|por|un|una|y|en|mejor|ejercicio|fútbol|futbol|entrevista|entrenamiento)\b/i;
const lang = t => ES.test(t) ? 'es' : 'en';
// Etiquetas coherentes con el título (si el título aporta señales, mandan sobre la query).
const TAGRULES = [
  [/regate|dribl|croqueta|elástico|elastico|ruleta|bicicleta|finta|amague|skill|1 contra 1|1v1|uno contra uno/i, ['regate', '1v1', 'finta']],
  [/primer toque|control orientado|controlar|control de balón|recepci|first touch/i, ['primer_toque', 'control']],
  [/pase|passing|asistencia|visión de juego|vision/i, ['pase', 'decision']],
  [/remate|definici|finaliz|disparo|tiro|gol(es)? de|shooting|finishing|volea|golpeo|penal|libre/i, ['remate', 'precision']],
  [/cabece|juego aéreo|header/i, ['juego_aereo']],
  [/centro|centrar|cross/i, ['centro']],
  [/escane|mirar|visión periférica|scanning|orientaci/i, ['escaneo', 'decision']],
  [/desmarque|movimiento sin balón|ruptura|off the ball/i, ['desmarque', 'posicion']],
  [/posicion|posición|táctic|tactic|entre líneas|lineas|línea|rol |función|funciones|marcaje|ocupa|espacios|juego de posición|3-?4-?3|4-?3-?3|4-?4-?2|4-?2-?3-?1|mediocent|mediapunta|volante|enganche|pivote/i, ['posicion', 'decision']],
  [/presi[óo]n|pressing|recuperar|robo de balón|transici/i, ['presion']],
  [/velocidad|sprint|aceleraci|rápid|speed/i, ['velocidad', 'aceleracion']],
  [/agilidad|coordinaci|escalera|pies rápidos|footwork|conos/i, ['agilidad', 'coordinacion']],
  [/pliom|salto|explosiv|jump/i, ['explosividad', 'salto']],
  [/fuerza|core|abdomin|glúteo|gluteo|sentadilla|plancha|peso corporal|strength/i, ['fuerza', 'core']],
  [/resistencia|cardio|aeróbic|aerobic|stamina|endurance|físic|fisic/i, ['resistencia']],
  [/movilidad|estira|stretch|flexibilidad|calentamiento|warm/i, ['movilidad', 'prevencion']],
  [/lesi|prevenci|rodilla|tobillo|isquio|injury/i, ['prevencion']],
  [/equilibrio|propiocep|balance/i, ['equilibrio']],
  [/ansiedad|nervios|respira|calma|calm|anxiety|breath/i, ['respiracion', 'enfoque']],
  [/visualiz/i, ['visualizacion', 'enfoque']],
  [/confianza|autoestima|mentalidad|mindset|motivaci|superaci|resilien|perseveran|constancia|disciplina|sueño de|historia de|cómo llegó|inspir/i, ['confianza', 'resiliencia']],
  [/concentraci|enfoque|foco|focus|mental/i, ['enfoque']],
  [/pie débil|pie debil|zurdo|ambos pies|weak foot|both feet/i, ['pie_debil']],
  [/pared|rebote|wall/i, ['pared']],
  [/alimenta|nutrici|comer|comida|dieta|desayuno|sueño|dormir|descanso|hidrata|sleep|nutrition|recuper/i, ['rutina', 'prevencion']],
  [/rutina|h[áa]bito|disciplina|routine|habit|plan de entrenamiento/i, ['rutina']],
  [/giro|girar|turn/i, ['giro', 'primer_toque']],
];
const TAGSET = new Set(['control','primer_toque','regate','1v1','finta','remate','precision','pase','pared','giro','escaneo','decision','posicion','desmarque','presion','velocidad','aceleracion','agilidad','explosividad','salto','fuerza','core','resistencia','movilidad','prevencion','confianza','resiliencia','enfoque','respiracion','visualizacion','pie_debil','juego_aereo','centro','volea','coordinacion','equilibrio','rutina']);
function tagsFor(title, qtags) {
  const t = [];
  for (const [re, tg] of TAGRULES) if (re.test(title)) for (const x of tg) if (!t.includes(x)) t.push(x);
  const base = t.length ? [...t.slice(0, 2), ...qtags.filter(x => t.includes(x))].filter((x, i, a) => a.indexOf(x) === i) : qtags;
  const out = base.filter(x => TAGSET.has(x)).slice(0, 4);
  return out.length ? out : qtags.slice(0, 3);
}
function posFor(title, qpos) {
  const p = [];
  if (/mediocent|volante|pivote|centrocampista|mixto|midfield|box to box|\b(modri[cć]|kroos|casemiro|rodri|kant[eé]|pedri|gavi|xavi|iniesta|busquets|valderrama|bellingham|valverde)\b/i.test(title)) p.push('MC');
  if (/mediapunta|enganche|n[úu]mero 10|\b10\b|playmaker|bruyne|james|riquelme|zidane|ronaldinho|messi|[öo]degaard|modri/i.test(title)) p.push('10');
  if (/delantero|9|goleador|striker|centre.?forward|haaland|lewandowski|benzema|falcao|ronaldo|cr7|cristiano|finaliz/i.test(title)) p.push('DC');
  if (/extremo|banda|winger|vin[ií]cius|salah|mbapp|yamal|di mar[ií]a|luis d[ií]az|cuadrado|neymar|robben|desborde/i.test(title)) p.push('EX');
  return p.length ? p : qpos;
}
const mkWhy = (type, a) => ({ tactica: 'Lección táctica para entender mejor el juego.', entrevista: 'Escucha cómo piensa y se prepara un profesional.', historia: 'Una historia real que inspira a seguir adelante.', mentalidad: 'Herramientas mentales para jugar con calma y confianza.', entreno: 'Entrenamiento práctico que puedes repetir.', video: 'Aprende viendo y luego llévalo al campo.' }[type] || 'Contenido para mejorar.');
const have = new Set([...data.feed.map(v => v.vid), ...Object.values(data.exercise).flat().map(v => v.vid)]);
const added = [];
const PEOPLE = ['De Bruyne','Modrić','Pedri','Messi','Cristiano Ronaldo','Bellingham','Vinícius Júnior','Salah','James Rodríguez','Valderrama','Kroos','Iniesta','Xavi','Zidane','Ronaldinho','Neymar','Haaland','Mbappé','Lamine Yamal','Rodri','Casemiro','Kanté','Griezmann','Odegaard','Luis Díaz','Falcao','Cuadrado','Riquelme','Busquets','Gavi','Valverde','Di María','Lewandowski','Benzema','Maradona','Pelé','Cruyff','Ronaldo Nazário','Henry','Zlatan'];
const Q = [];
const add = (q, type, tags, pos = 'all', mood = 'any', n = 6, maxS = 1800) => Q.push({ q, type, tags, pos, mood, n, maxS });
const POSP = { MC: ['Modrić','Kroos','Pedri','Rodri','Casemiro','Kanté','Busquets','Valderrama','Gavi','Valverde','Xavi','Iniesta'], '10': ['De Bruyne','James Rodríguez','Riquelme','Zidane','Odegaard','Bellingham','Messi','Ronaldinho'], DC: ['Haaland','Lewandowski','Benzema','Falcao','Cristiano Ronaldo','Mbappé','Henry'], EX: ['Vinícius Júnior','Salah','Lamine Yamal','Di María','Luis Díaz','Cuadrado','Neymar','Mbappé'] };
for (const [pos, names] of Object.entries(POSP)) for (const p of names) {
  add(`${p} análisis de juego cómo juega`, 'tactica', ['posicion', 'decision'], [pos]);
  add(`${p} movimientos y técnica tutorial aprende de ${p}`, 'video', ['control', 'decision'], [pos]);
  add(`${p} entrevista mentalidad consejos`, 'entrevista', ['confianza', 'resiliencia'], [pos], 'low');
  add(`${p} historia superación`, 'historia', ['resiliencia', 'confianza'], [pos], 'low', 4);
}
for (const p of ['Maradona','Pelé','Cruyff','Ronaldo Nazário','Zlatan','Ronaldinho','Cristiano Ronaldo','Messi']) {
  add(`${p} mejores jugadas análisis técnica`, 'video', ['regate', 'control'], 'all', 'any', 5);
  add(`${p} entrevista consejos para jóvenes`, 'mentalidad', ['confianza', 'resiliencia'], 'all', 'low', 5);
}
for (const p of ['Messi','Cristiano Ronaldo','Bellingham','De Bruyne','Modrić','Pedri','Vinícius','Salah','Haaland','Mbappé','James Rodríguez']) {
  add(`${p} english interview mindset advice`, 'entrevista', ['confianza', 'resiliencia'], 'all', 'low', 4, 1800);
  add(`${p} analysis how he plays tactical breakdown`, 'tactica', ['posicion', 'decision'], 'all', 'any', 4, 1800);
  add(`${p} training routine tips`, 'entreno', ['rutina', 'control'], 'all', 'any', 3, 1500);
}
const TOP = [
 ['técnica individual','video',['control','coordinacion']],['control orientado','video',['primer_toque','control']],['pase raso interior y exterior','video',['pase','precision']],['pase filtrado y entre líneas','tactica',['pase','decision']],['cambio de orientación pase largo','video',['pase']],['conducción con la cabeza arriba','video',['control','escaneo']],['regate corto en espacio reducido','video',['regate','1v1']],['fintas para 1 contra 1','video',['finta','1v1']],['giro con balón de espaldas','video',['giro','primer_toque']],['protección del balón cuerpo','video',['control','posicion']],['recibir de perfil','tactica',['posicion','primer_toque']],['jugar a un toque y dos toques','entreno',['primer_toque','pase']],['remate con interior colocado','video',['remate','precision']],['remate de primera','video',['remate','volea']],['tiro libre técnica','video',['remate','precision']],['finalización dentro del área','entreno',['remate','precision']],['cabezazo en el área','video',['juego_aereo']],['centros y remates','entreno',['centro','remate']],['juego de posición explicado','tactica',['posicion','decision']],['salida de balón desde atrás','tactica',['pase','posicion']],['pressing y repliegue','tactica',['presion','posicion']],['transiciones ataque defensa','tactica',['presion','decision']],['pivote defensivo cómo jugar','tactica',['posicion','decision']],['volante mixto funciones','tactica',['posicion','decision']],['mediocampista box to box','tactica',['posicion','resistencia']],['mediapunta cómo jugar entre líneas','tactica',['posicion','desmarque']],['delantero centro movimientos','tactica',['desmarque','remate']],['extremo desborde y centro','tactica',['1v1','centro']],['extremo invertido diagonal','tactica',['posicion','remate']],['falso 9','tactica',['posicion','desmarque']],['3 contra 1 rondo','entreno',['pase','presion']],['rondo ejercicios de posesión','entreno',['pase','primer_toque']],['juego reducido 4 contra 4','entreno',['decision','pase']],['fútbol en espacios reducidos técnica','video',['control','regate']],['fútbol sala técnica individual','video',['regate','control']],['fútbol 7 formativo ejercicios','entreno',['pase','decision']],['fútbol base formación valores','video',['rutina','confianza']],['cómo ser fichado por un club','video',['confianza','rutina']],['pruebas en clubes consejos','video',['confianza','enfoque']],['cómo afrontar una prueba de fútbol','mentalidad',['confianza','enfoque']],['captación de talentos cantera','video',['confianza']],['cómo destacar en una prueba de selección','video',['enfoque','confianza']],['academia de fútbol cómo entra un joven','video',['confianza']],
 ['entrenamiento en casa con balón sin espacio','entreno',['control','coordinacion']],['entrenar fútbol en casa departamento','entreno',['control','coordinacion']],['rutina de entrenamiento en casa futbolistas','entreno',['rutina','core']],['entrenamiento físico en casa futbolista juvenil','entreno',['fuerza','core']],['ejercicios de agilidad en casa','entreno',['agilidad','coordinacion']],['ejercicios de pliometría en casa','entreno',['explosividad','salto']],['calentamiento antes del partido','entreno',['movilidad','prevencion']],['preparación física futbolista juvenil','entreno',['fuerza','resistencia']],['entrenamiento de velocidad futbolistas jóvenes','entreno',['velocidad','aceleracion']],['entrenamiento de resistencia fútbol juvenil','entreno',['resistencia']],['fuerza para futbolistas adolescentes','entreno',['fuerza','core']],['core estabilidad futbolistas','entreno',['core']],['movilidad de cadera futbolistas','entreno',['movilidad']],['recuperación después del entrenamiento jóvenes','entreno',['prevencion','movilidad']],['alimentación del futbolista juvenil','video',['rutina']],['desayuno y comidas del deportista adolescente','video',['rutina']],['qué comer antes de un partido','video',['rutina']],['dormir bien deportista joven','video',['rutina','prevencion']],['hidratación en el fútbol','video',['rutina']],['hábitos diarios de un futbolista','video',['rutina','confianza']],
 ['superar los nervios antes de un partido','mentalidad',['respiracion','confianza']],['ansiedad deportiva en jóvenes futbolistas','mentalidad',['respiracion','enfoque']],['respiración para calmar nervios deportista','mentalidad',['respiracion']],['visualización para futbolistas','mentalidad',['visualizacion','enfoque']],['confianza y autoestima en el deporte juvenil','mentalidad',['confianza']],['cómo superar el miedo a equivocarse en el fútbol','mentalidad',['confianza','resiliencia']],['mentalidad de crecimiento deportistas','mentalidad',['resiliencia','confianza']],['superar una racha mala futbolista','mentalidad',['resiliencia']],['concentración en el partido','mentalidad',['enfoque']],['diálogo interno positivo en el deporte','mentalidad',['confianza','enfoque']],['rutina mental antes de competir','mentalidad',['rutina','enfoque']],['psicología deportiva para jóvenes futbolistas','mentalidad',['enfoque','confianza']],['disciplina y constancia en el deporte','mentalidad',['rutina','resiliencia']],['historia de superación futbolista','historia',['resiliencia']],['futbolista que llegó desde la nada historia inspiradora','historia',['resiliencia','confianza']],['documental fútbol formativo cantera','historia',['resiliencia']],['entrevista entrenador de fútbol formativo consejos','entrevista',['decision','enfoque']],['charla motivacional futbolistas','mentalidad',['confianza','resiliencia']],['qué hacer si eres suplente fútbol juvenil','mentalidad',['resiliencia','confianza']],['disfrutar el fútbol sin presión','mentalidad',['confianza']]
];
for (const [q, type, tags] of TOP) { add(q, type, tags, 'all', type === 'mentalidad' || type === 'historia' ? 'low' : 'any', 7); add(q + ' tutorial explicado', type, tags, 'all', type === 'mentalidad' || type === 'historia' ? 'low' : 'any', 5); }
for (const q of ['soccer individual skills training at home','soccer first touch drills','how to scan the field soccer midfielder','midfielder positioning explained','playmaker number 10 tactical analysis','winger 1v1 dribbling tutorial','striker movement off the ball tutorial','small sided games youth soccer','youth soccer training session drills','how to get scouted soccer youth','soccer trials tips','sports anxiety young athletes soccer','soccer mindset young players','pre game routine soccer players','soccer nutrition teenage players','sleep recovery young athletes','home workout soccer players no equipment','soccer speed agility drills youth','soccer inspiring story overcome','football skills small spaces futsal tutorial']) add(q, /anxiety|mindset|routine|inspiring/.test(q) ? 'mentalidad' : 'video', ['control','decision'], 'all', /anxiety|mindset|inspiring/.test(q) ? 'low' : 'any', 6);
// QFILE=queries.json (array de [q,type,tags,mood]) permite lanzar una tanda extra de búsquedas.
if (process.env.QFILE) { Q.length = 0; for (const [q, type, tags, mood] of JSON.parse(fs.readFileSync(process.env.QFILE, 'utf8'))) add(q, type, tags, 'all', mood || 'any', 7); }
const seenQ = new Set();
let qi = 0;
for (const f of Q) {
  if (STOP || reqs >= MAXREQ) break;
  if (seenQ.has(f.q)) continue; seenQ.add(f.q);
  const res = await search(f.q);
  let c = res.filter(v => v.sec >= 40 && v.sec <= f.maxS && !BAD.test(v.title) && !CLICK.test(v.title) && !have.has(v.vid));
  const en = /english|how to|soccer|tutorial$/.test(f.q) && !/[áéíóúñ]/.test(f.q);
  c = en ? c : [...c.filter(v => lang(v.title) === 'es'), ...c.filter(v => lang(v.title) !== 'es')];
  let got = 0;
  for (const v of c) {
    if (got >= f.n || STOP || reqs >= MAXREQ) break;
    const o = await oembed(v.vid);
    if (!o || BAD.test(o.title) || CLICK.test(o.title)) { have.add(v.vid); continue; }
    have.add(v.vid); got++;
    const title = o.title;
    added.push({ id: 'v_' + v.vid.toLowerCase().replace(/[^a-z0-9]/g, ''), vid: v.vid, title, author: o.author, sec: v.sec, lang: lang(title), type: f.type, tags: tagsFor(title, f.tags), pos: posFor(title, f.pos), mood: f.mood, why: mkWhy(f.type) });
  }
  if (++qi % 10 === 0) console.error('q', qi, '/', Q.length, 'nuevos', added.length, 'reqs', reqs);
}
data.feed.push(...added);
data.generated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(FILE, JSON.stringify(data, null, 1));
console.error('FIN nuevos', added.length, 'feed', data.feed.length, 'reqs', reqs, 'stop', STOP);
