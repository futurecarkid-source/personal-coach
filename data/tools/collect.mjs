// Recolecta videos de YouTube (búsqueda + oembed) -> data/videos.json
import fs from 'fs';
import { MOTION_IDS } from '../../art/motion_ids.js';
const CACHE = '/tmp/yt_cache.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : { s: {}, o: {} };
let reqs = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const save = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
const BAD = /apuesta|pronóstic|pronostic|casino|\bbet\b|1xbet|betano|pelea|fight|tragedia|muert|accidente|desnud|sexy|18\+|porn|polémic|polemic|escándalo|insult|\bhot\b|materazzi|padel|pádel|corredores|masa muscular|debate|batidos|rotura|rehabilitaci|lesión de|tenis|baloncesto|hoops|golf/i;

async function search(q) {
  if (cache.s[q]) return cache.s[q];
  let h = '';
  for (let t = 0; t < 3; t++) {
    await sleep(t ? 30000 : 400); reqs++;
    try {
      const r = await fetch('https://www.youtube.com/results?hl=es&search_query=' + encodeURIComponent(q), { signal: AbortSignal.timeout(20000), redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'es' } });
      if (r.status === 200) { h = await r.text(); break; }
    } catch {}
  }
  if (!h) return [];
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
  await sleep(300); reqs++;
  let res = null;
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + vid), { signal: AbortSignal.timeout(20000) });
    if (r.ok) { const j = await r.json(); res = { title: j.title, author: j.author_name }; }
  } catch {}
  cache.o[vid] = res; save(); return res;
}
const ES = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|para|cómo|como|con|tu|tus|que|por|un|una|y|en|mejor|ejercicio|fútbol|futbol|entrevista|entrenamiento)\b/i;
const lang = t => ES.test(t) ? 'es' : 'en';
const used = new Set();

async function pick(q, n, minS, maxS, preferEs = true) {
  const res = await search(q);
  let c = res.filter(v => v.sec >= minS && v.sec <= maxS && !BAD.test(v.title) && !used.has(v.vid));
  if (preferEs) c = [...c.filter(v => lang(v.title) === 'es'), ...c.filter(v => lang(v.title) !== 'es')];
  const got = [];
  for (const v of c.slice(0, n + 4)) {
    if (got.length >= n) break;
    if (reqs > 760) break;
    const o = await oembed(v.vid);
    if (!o) continue;
    used.add(v.vid);
    got.push({ vid: v.vid, title: o.title, author: o.author, sec: v.sec, lang: lang(o.title) });
  }
  return got;
}

const EQ = {
toques_suela_sitio:'toques de suela fútbol ejercicio tutorial',toques_interior_exterior:'toques interior exterior en V ejercicio fútbol',toques_alternos:'toques rápidos alternos pies veloces ejercicio balón',jueguitos_pie:'cómo hacer jueguitos tutorial principiantes',jueguitos_muslo_cabeza:'jueguitos con muslo y cabeza tutorial',conduccion_trote:'conducción de balón cabeza arriba ejercicio',conduccion_zigzag:'conducción zigzag conos ejercicio fútbol',croqueta:'croqueta regate tutorial',elastico:'elástico flip flap tutorial regate',ruleta:'ruleta marsellesa Zidane tutorial regate',bicicleta_paso:'bicicleta regate paso por encima tutorial',cruyff:'giro Cruyff tutorial',corte_interior:'regate corte hacia adentro extremo tutorial',cambio_ritmo_conduccion:'cambio de ritmo conducción regate tutorial',finta_cuerpo:'finta de cuerpo fútbol tutorial 1 contra 1',pase_pared:'pase de pared ejercicio individual fútbol',pase_largo:'cómo dar pase largo con empeine tutorial',control_pecho:'control de pecho fútbol tutorial',control_muslo:'control con el muslo fútbol tutorial',control_orientado:'control orientado primer toque tutorial',recepcion_giro:'recibir de espaldas y girar fútbol tutorial',remate_empeine:'cómo patear fuerte con empeine tutorial',remate_colocado:'remate colocado con interior tutorial definición',volea:'cómo hacer una volea tutorial',cabeceo:'técnica de cabeceo fútbol tutorial',tiro_libre:'tiro libre técnica tutorial cómo cobrar',penal:'cómo cobrar un penal técnica fútbol',centro:'cómo centrar al área técnica tutorial',escaneo_cabeza:'escaneo fútbol mirar antes de recibir',desmarque_carrera:'desmarque de ruptura delantero tutorial',pressing_carrera_curva:'presión carrera curva cerrar línea de pase',tijera_amague:'amague de tiro cambio de pie regate',rabona:'cómo hacer la rabona tutorial',conduccion_pie_debil:'mejorar pie débil ejercicios fútbol',control_dos_toques:'pared control y pase dos toques ejercicio individual',giro_cruyff_pared:'recepción y giro Cruyff tutorial',hablar_comunicar:'comunicación en el fútbol hablar pedir balón',sprint_salida:'salida explosiva sprint técnica fútbol',trote:'trote suave calentamiento fútbol',skipping:'skipping A ejercicio técnica de carrera',talones_gluteo:'talones al glúteo ejercicio técnica de carrera',zancada_caminando:'zancada caminando técnica correcta',sentadilla:'sentadilla técnica correcta peso corporal',sentadilla_salto:'sentadilla con salto técnica',salto_vertical:'salto vertical contramovimiento técnica aterrizaje',salto_largo:'salto largo a pies juntos técnica',bounding:'bounding ejercicio pliometría zancadas saltadas',patinador_lateral:'salto patinador lateral ejercicio',pogo:'pogo jumps ejercicio pliometría tobillo',lazo_basico:'saltar la cuerda técnica básica',lazo_doble:'cómo hacer doble salto de cuerda',shuttle_cambio_direccion:'cambio de dirección frenada ejercicio agilidad',plancha:'plancha abdominal técnica correcta',plancha_lateral:'plancha lateral técnica correcta',flexion:'flexiones de brazos técnica correcta',puente_gluteo:'puente de glúteo técnica correcta',dead_bug:'dead bug ejercicio core técnica',bird_dog:'bird dog ejercicio técnica',nordic:'curl nórdico isquios prevención lesiones',elevacion_talones:'elevación de talones a un pie gemelos',sentadilla_bulgara:'sentadilla búlgara cómo hacerla',salto_tijera:'salto de zancada alternando piernas ejercicio',burpee_suave:'burpee técnica correcta sin salto',escalera_pies:'escalera de agilidad ejercicios pies rápidos',cuesta_sprint:'sprints en cuesta entrenamiento futbolistas',aterrizaje_controlado:'aprender a aterrizar saltos prevención rodilla',plancha_hombros:'plancha tocando hombros ejercicio',copenhague:'plancha copenhague aductores ejercicio',puente_isometrico:'puente de glúteo a una pierna isométrico',jumping_jacks:'jumping jacks técnica calentamiento',mountain_climbers:'mountain climbers técnica correcta',respiracion_sentado:'respiración cuadrada ansiedad deportistas',visualizacion_sentado:'visualización deportiva guiada fútbol',escribir_diario:'diario deportivo cómo escribir objetivos futbolista',estiramiento_cuadriceps:'estiramiento de cuádriceps técnica',estiramiento_isquios:'estiramiento de isquiotibiales técnica',movilidad_cadera_90_90:'movilidad de cadera 90 90 ejercicio',caminata:'caminar para recuperación activa deportistas',ver_video:'análisis de video futbolista aprender mirando partidos',gato_camello:'gato camello ejercicio movilidad columna',rotacion_toracica:'rotación torácica ejercicio movilidad',circulos_cadera:'círculos de cadera movilidad calentamiento',equilibrio_unipodal:'equilibrio a un pie ejercicio propiocepción futbolistas',paso_lateral_banda:'pasos laterales en cuclillas ejercicio glúteo medio',skater_hop_lento:'skater hop salto lateral control ejercicio',carrera_progresiva:'carrera progresiva aceleración ejercicio',tuck_jump_suave:'tuck jump salto rodillas al pecho ejercicio',saltos_cajon_bajo:'salto al cajón técnica aterrizaje pliometría',balanceo_piernas:'balanceo de piernas movilidad dinámica calentamiento',sentadilla_pared:'sentadilla isométrica en la pared ejercicio'
};
const F = (q, type, tags, pos, mood, why, n = 2, maxS = 1500) => ({ q, type, tags, pos, mood, why, n, maxS });
const FEED = [
F('Cristiano Ronaldo entrevista mentalidad entrenamiento','entrevista',['confianza','rutina'],'all','low','CR7 explica su disciplina y mentalidad de trabajo.'),
F('Cristiano Ronaldo consejos jóvenes futbolistas','mentalidad',['confianza','resiliencia'],'all','low','Consejos de Cristiano para quien empieza.'),
F('Messi entrevista cómo ve el juego','entrevista',['escaneo','decision'],['10','EX'],'any','Messi habla de leer el juego y decidir.'),
F('Messi consejos para jóvenes futbolistas','mentalidad',['confianza','resiliencia'],'all','low','Mensaje de Messi sobre esfuerzo y disfrute.'),
F('Luka Modrić entrevista mentalidad centrocampista','entrevista',['decision','resiliencia'],['MC','10'],'low','Modrić cuenta su camino y cómo piensa el mediocampo.'),
F('Modrić cómo jugar de centrocampista análisis','tactica',['escaneo','pase','posicion'],['MC'],'any','Cómo Modrić se orienta y reparte el juego.'),
F('Kevin De Bruyne entrevista cómo piensa el juego','entrevista',['decision','pase'],['MC','10'],'any','De Bruyne explica su lectura y pase.'),
F('De Bruyne análisis táctico pase mediapunta','tactica',['pase','decision','posicion'],['10','MC'],'any','Cómo crea juego un mediapunta moderno.'),
F('Vinícius Júnior entrevista superación','historia',['resiliencia','confianza'],['EX'],'low','Vinícius y cómo afronta la presión y las críticas.'),
F('Vinícius Jr regate extremo análisis 1 contra 1','tactica',['regate','1v1'],['EX'],'any','Cómo desborda un extremo de élite.'),
F('James Rodríguez entrevista carrera','entrevista',['pase','confianza'],['10'],'low','James habla de su carrera como enganche.'),
F('James Rodríguez mejores pases técnica zurda','video',['pase','precision'],['10'],'any','Pases y control de James para inspirarte.'),
F('Iniesta entrevista cómo jugar al fútbol','entrevista',['escaneo','control'],['MC','10'],'any','Iniesta sobre control y visión del juego.'),
F('Xavi entrevista escaneo mirar antes de recibir','entrevista',['escaneo','decision'],['MC'],'any','Xavi y la importancia de mirar antes de recibir.'),
F('Zidane entrevista mentalidad','entrevista',['control','confianza'],['10','MC'],'low','Zidane sobre calma y elegancia.'),
F('Ronaldinho entrevista disfrutar jugar al fútbol','entrevista',['confianza','regate'],['10','EX'],'low','Disfrutar el fútbol es clave para rendir.'),
F('Neymar entrevista infancia fútbol calle','historia',['regate','confianza'],['EX','10'],'low','Neymar y el origen de su creatividad.'),
F('Haaland entrevista rutina entrenamiento delantero','entrevista',['rutina','remate'],['DC'],'any','La rutina de un delantero goleador.'),
F('Mbappé entrevista mentalidad velocidad','entrevista',['velocidad','confianza'],['DC','EX'],'any','Mbappé habla de mentalidad y velocidad.'),
F('Lamine Yamal entrevista','entrevista',['confianza','regate'],['EX'],'low','Un jugador joven que triunfa a tu edad.'),
F('Pedri entrevista cómo juega mediocampo','entrevista',['escaneo','control'],['MC','10'],'any','Pedri y su forma de mirar y jugar de primeras.'),
F('Bellingham entrevista mentalidad centrocampista','entrevista',['confianza','decision'],['MC','10'],'low','Bellingham sobre ambición y trabajo.'),
F('Lewandowski entrevista delantero cómo rematar','entrevista',['remate','posicion'],['DC'],'any','Lewandowski sobre el remate y la posición.'),
F('Casemiro entrevista mentalidad volante','entrevista',['resiliencia','posicion'],['MC'],'any','Casemiro sobre el rol del volante.'),
F('Rodri entrevista mediocampista cómo piensa','entrevista',['posicion','decision'],['MC'],'any','Rodri y la inteligencia posicional.'),
F('Luis Díaz entrevista historia superación','historia',['resiliencia','confianza'],['EX'],'low','De La Guajira al mundo.'),
F('Falcao entrevista mentalidad delantero','entrevista',['resiliencia','remate'],['DC'],'low','Falcao sobre perseverar tras las lesiones.'),
F('Cuadrado entrevista historia extremo','historia',['resiliencia','velocidad'],['EX'],'low','Historia de un extremo trabajador.'),
F('historia de superación futbolista que lo logró','historia',['resiliencia','confianza'],'all','low','Historia real de perseverancia.'),
F('documental superación futbolista cortos motivación','historia',['resiliencia'],'all','low','Motivación con historias reales.'),
F('N\'Golo Kanté historia humildad entrevista','historia',['resiliencia'],['MC'],'low','Humildad y trabajo de un volante campeón.'),
F('cómo manejar los errores en el fútbol psicología deportiva','mentalidad',['resiliencia','enfoque'],'all','low','Aprender a soltar el error y seguir.'),
F('ansiedad antes de un partido psicología deportiva','mentalidad',['respiracion','confianza'],'all','low','Herramientas para los nervios pre-partido.'),
F('confianza en uno mismo futbolista psicología deportiva','mentalidad',['confianza'],'all','low','Cómo construir confianza.'),
F('rutina pre-partido futbolista mental','mentalidad',['rutina','enfoque'],'all','low','Rutina mental antes de jugar.'),
F('visualización deportiva fútbol cómo hacerla','mentalidad',['visualizacion','enfoque'],'all','low','Visualiza antes de jugar.'),
F('respiración para controlar nervios deportistas','mentalidad',['respiracion'],'all','low','Respira y baja pulsaciones.'),
F('miedo a fallar fútbol juvenil psicología','mentalidad',['confianza','resiliencia'],'all','low','Cómo perder el miedo a fallar.'),
F('concentración y enfoque en el partido psicólogo deportivo','mentalidad',['enfoque'],'all','any','Mantén el foco en el juego.'),
F('autoconfianza adolescentes deporte charla','mentalidad',['confianza'],'all','low','Charla sobre confianza en la adolescencia.'),
F('presión de los padres fútbol juvenil psicología deportiva','mentalidad',['resiliencia'],'all','low','Gestionar la presión externa.'),
F('mentalidad ganadora deportistas charla motivacional','mentalidad',['confianza','resiliencia'],'all','low','Motivación para entrenar a diario.'),
F('cómo recuperarte después de una mala actuación futbolista','mentalidad',['resiliencia'],'all','low','Pasa página tras un mal partido.'),
F('diálogo interno positivo deportistas','mentalidad',['confianza','enfoque'],'all','low','Habla contigo con respeto.'),
F('rol del volante mixto análisis táctico','tactica',['posicion','decision'],['MC'],'any','Funciones del mediocentro.'),
F('movimientos del mediocentro cómo posicionarse táctica','tactica',['posicion','escaneo'],['MC'],'any','Dónde colocarte para recibir.'),
F('mediapunta enganche posicionamiento entre líneas táctica','tactica',['posicion','desmarque'],['10'],'any','Recibir entre líneas.'),
F('cómo juega un número 10 táctica fútbol','tactica',['posicion','pase'],['10'],'any','Rol del 10 explicado.'),
F('movimientos del delantero centro desmarques táctica','tactica',['desmarque','posicion'],['DC'],'any','Movimientos del 9.'),
F('extremo cómo desbordar 1 contra 1 táctica','tactica',['1v1','regate'],['EX'],'any','Desborde de extremo.'),
F('cómo recibir entre líneas fútbol','tactica',['posicion','primer_toque'],['10','MC'],'any','Recibir en zonas peligrosas.'),
F('pressing y presión tras pérdida explicado fútbol','tactica',['presion'],'all','any','Cómo se presiona en equipo.'),
F('triángulos de pase y apoyos fútbol táctica','tactica',['pase','posicion'],['MC'],'any','Crear líneas de pase.'),
F('toma de decisiones en el fútbol cómo decidir rápido','tactica',['decision','escaneo'],'all','any','Decide más rápido.'),
F('análisis jugada mediocentro pase entre líneas','tactica',['pase','decision'],['MC','10'],'any','Pases que rompen líneas.'),
F('escaneo fútbol cómo mirar alrededor antes de recibir tutorial','video',['escaneo','primer_toque'],'all','any','Entrena el escaneo.'),
F('primer toque orientado ejercicio tutorial','video',['primer_toque','control'],'all','any','Mejora tu primer toque.'),
F('mejorar primer toque entrenamiento individual','entreno',['primer_toque','control'],'all','any','Rutina para el primer toque.'),
F('control y pase ejercicio con pared individual','entreno',['control','pase','pared'],'all','any','Ejercicio con pared.'),
F('regates fáciles y efectivos tutorial','video',['regate','finta'],['EX','10'],'any','Regates sencillos.'),
F('cómo driblar y superar al defensor 1 contra 1 tips','video',['1v1','regate'],['EX','10'],'any','Tips de 1 contra 1.'),
F('fintas y amagues fútbol tutorial','video',['finta','regate'],'all','any','Amagues para engañar.'),
F('cómo mejorar la definición delantero ejercicios','entreno',['remate','precision'],['DC','10'],'any','Definir mejor.'),
F('remate de media distancia técnica mediapunta','video',['remate','precision'],['10','MC'],'any','Tiro desde fuera del área.'),
F('cómo patear con potencia y precisión técnica','video',['remate','precision'],'all','any','Golpeo sólido.'),
F('juego aéreo y cabezazo técnica ejercicios','video',['juego_aereo'],['DC'],'any','Mejorar cabezazos.'),
F('volea y remate de primera ejercicios','entreno',['volea','remate'],['DC','EX'],'any','Rematar de primera.'),
F('centros precisos técnica extremo','video',['centro','precision'],['EX'],'any','Centros al área.'),
F('entrenamiento individual en casa fútbol espacio reducido','entreno',['control','coordinacion'],'all','any','Entrena en poco espacio.'),
F('ejercicios de balón en casa sin conos','entreno',['control','regate'],'all','any','Sin material.'),
F('rutina de técnica individual con balón 15 minutos','entreno',['control','rutina'],'all','any','Rutina rápida.'),
F('ejercicios con pared y balón entrenamiento solo','entreno',['pase','pared'],'all','any','Entrena solo.'),
F('mejorar pie débil fútbol rutina','entreno',['pie_debil'],'all','any','Equilibra tus dos pies.'),
F('conducción de balón con conos ejercicios','entreno',['regate','control'],'all','any','Conducción con conos.'),
F('coordinación y agilidad con balón ejercicios','entreno',['coordinacion','agilidad'],'all','any','Coordinación con balón.'),
F('pliometría para futbolistas jóvenes ejercicios','entreno',['explosividad','salto'],'all','any','Pliometría segura.'),
F('velocidad y aceleración futbolistas entrenamiento','entreno',['velocidad','aceleracion'],'all','any','Mejora la aceleración.'),
F('agilidad escalera ejercicios futbol juvenil','entreno',['agilidad','coordinacion'],'all','any','Pies rápidos.'),
F('fuerza para adolescentes futbolistas peso corporal','entreno',['fuerza','core'],'all','any','Fuerza sin pesas.'),
F('core abdominales para futbolistas ejercicios','entreno',['core'],'all','any','Core estable.'),
F('resistencia aeróbica futbolista juvenil entrenamiento','entreno',['resistencia'],'all','any','Más resistencia.'),
F('movilidad y estiramientos para futbolistas','entreno',['movilidad'],'all','low','Movilidad diaria.'),
F('calentamiento dinámico futbol antes de entrenar','entreno',['movilidad','prevencion'],'all','any','Calienta bien.'),
F('prevención de lesiones fútbol ejercicios FIFA 11+','entreno',['prevencion'],'all','any','Programa preventivo.'),
F('prevención de lesiones de rodilla y tobillo futbolistas','entreno',['prevencion','equilibrio'],'all','any','Cuida rodillas y tobillos.'),
F('ejercicios isquiotibiales prevención lesión futbolistas','entreno',['prevencion','fuerza'],'all','any','Isquios fuertes.'),
F('equilibrio y propiocepción futbolistas ejercicios','entreno',['equilibrio','prevencion'],'all','any','Equilibrio.'),
F('nutrición del futbolista joven qué comer','video',['rutina'],'all','any','Comer para rendir.'),
F('alimentación antes y después del partido adolescentes','video',['rutina'],'all','any','Qué comer el día del partido.'),
F('sueño y descanso deportistas jóvenes rendimiento','video',['rutina'],'all','low','Dormir mejor para rendir.'),
F('hidratación futbolistas jóvenes','video',['rutina'],'all','any','Hidratación.'),
F('crecimiento adolescentes deportistas entrenamiento cómo cuidarse','video',['prevencion'],'all','any','Cuidarse en el estirón.'),
F('cómo ser mejor futbolista consejos entrenador','video',['rutina','enfoque'],'all','any','Consejos de entrenador.'),
F('hábitos de futbolistas profesionales','video',['rutina','confianza'],'all','low','Hábitos de pros.'),
F('Guardiola charla juego de posición explicado','tactica',['posicion','decision'],['MC','10'],'any','Juego de posición.'),
F('Cruyff frases y filosofía fútbol','historia',['decision','posicion'],'all','any','Filosofía de Cruyff.'),
F('Jorge Valdano charla fútbol pensar','entrevista',['decision'],'all','any','Pensar el juego.'),
F('Marcelo Bielsa charla entrenador fútbol','entrevista',['decision','enfoque'],'all','any','Ideas de Bielsa.'),
F('Juan Román Riquelme entrevista enganche','entrevista',['pase','posicion'],['10'],'any','Riquelme y el 10 clásico.'),
F('Ángel Di María entrevista historia','historia',['resiliencia','velocidad'],['EX'],'low','Di María y su carrera.'),
F('Radamel Falcao Cafú Ronaldo Nazário entrevista consejos jóvenes','mentalidad',['confianza','resiliencia'],'all','low','Consejos de leyendas.'),
F('Toni Kroos entrevista pase control','entrevista',['pase','control','escaneo'],['MC'],'any','Kroos y el pase.'),
F('Griezmann entrevista juego mediapunta','entrevista',['decision','posicion'],['10','DC'],'any','Griezmann y el juego inteligente.'),
F('Salah entrevista entrenamiento esfuerzo','entrevista',['resiliencia','velocidad'],['EX'],'low','Salah y el trabajo diario.'),
F('Jude Bellingham Pedri Gavi jóvenes talentos consejos','mentalidad',['confianza'],'all','low','Jóvenes que triunfan.'),
F('entrevista futbolista profesional consejos para jóvenes que quieren ser profesionales','mentalidad',['resiliencia','confianza'],'all','low','Consejos de profesionales.',3),
F('qué hacer cuando no juegas titular fútbol juvenil mentalidad','mentalidad',['resiliencia','confianza'],'all','low','Paciencia y trabajo cuando no juegas.',3),
F('entrenamiento de volante mixto ejercicios técnica y táctica','entreno',['pase','escaneo','posicion'],['MC'],'any','Trabajo específico de volante.',3),
F('entrenamiento mediapunta ejercicios giro y pase entre líneas','entreno',['giro','pase','primer_toque'],['10'],'any','Trabajo específico de mediapunta.',3),
F('cómo mejorar velocidad de reacción futbolistas ejercicios','entreno',['velocidad','agilidad'],'all','any','Reacciona antes.',3),
F('trucos para dominar el balón nivel principiante técnica individual','video',['control','coordinacion'],'all','any','Dominio de balón básico.',3),
F('historia de Messi de niño superación hormona crecimiento','historia',['resiliencia'],'all','low','De niño pequeño a leyenda.',3),
F('James Rodríguez historia infancia Envigado superación','historia',['resiliencia','confianza'],['10'],'low','Un colombiano que llegó a lo más alto.',3),
F('Cristiano Ronaldo historia de superación infancia Madeira','historia',['resiliencia'],'all','low','De Madeira al mundo.',3),
F('entrevista Luka Modrić infancia guerra superación','historia',['resiliencia'],['MC'],'low','Modrić superó una infancia difícil.',3),
F('motivación fútbol juvenil sueño de ser profesional constancia','mentalidad',['resiliencia'],'all','low','Constancia para llegar lejos.',3),
F('entrenamiento mental futbolista psicología deportiva jóvenes','mentalidad',['enfoque','confianza'],'all','low','Entrena la mente.',3),
];

const out = { generated: new Date().toISOString().slice(0, 10), exercise: {}, feed: [] };
const ids = Object.keys(MOTION_IDS);
const MAIN = new Set(['jueguitos_pie','croqueta','elastico','ruleta','bicicleta_paso','cruyff','corte_interior','pase_pared','control_pecho','control_muslo','control_orientado','remate_empeine','remate_colocado','volea','tiro_libre','centro','sentadilla','plancha','respiracion_sentado','conduccion_zigzag','conduccion_trote','pase_largo','recepcion_giro','sprint_salida','salto_vertical','cabeceo','penal','rabona','escaneo_cabeza','escalera_pies']);
// feed primero (prioridad), luego ejercicios
let k = 0;
for (const f of FEED) {
  const got = await pick(f.q, f.n, 30, f.maxS);
  for (const g of got) out.feed.push({ id: 'v_' + g.vid.toLowerCase().replace(/[^a-z0-9]/g, ''), ...g, type: f.type, tags: f.tags.slice(0, 4), pos: f.pos, mood: f.mood, why: f.why });
  if (++k % 10 === 0) console.error('feed', k, out.feed.length, 'reqs', reqs);
}
for (const id of ids) {
  const got = await pick(EQ[id] || id.replace(/_/g, ' ') + ' fútbol tutorial', MAIN.has(id) ? 2 : 1, 20, 480);
  if (got.length) out.exercise[id] = got;
}
console.error('reqs', reqs, 'feed', out.feed.length, 'exercise', Object.keys(out.exercise).length);
fs.writeFileSync(new URL('../videos.json', import.meta.url), JSON.stringify(out, null, 1));
