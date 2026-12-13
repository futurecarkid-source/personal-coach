// Biblioteca física / mental / prep / rec / test para Yo+ (Federico, 14 años). Solo peso corporal.
// Se genera por código: familias (escaleras de dificultad) × variantes escritas a mano.
// Ids = <familia>_<paso>. Marcas = botellas, ropa o piedras (sin conos). Pliometría: bajo volumen y aterrizaje controlado.
export const LIB_FISICO = [];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DISC = 'Esto es apoyo para entrenar la mente y no reemplaza a un psicólogo ni a un médico; si la ansiedad es fuerte o dura varios días, cuéntaselo a un adulto de confianza o a un profesional.';
const SEGS = ['Todo con peso corporal, sin material extra.', 'Solo necesitas tu peso corporal; nada de material extra.', 'Se hace con tu peso corporal y nada más.', 'Sin pesas ni material: tu peso corporal es suficiente.'];
const SEG_LAZO = 'Solo necesitas el lazo y tu peso corporal.';
const hashK = (str) => { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; };
// B: p pillar, sub, m motion, t tags, eq, space, imp, pos, pr, r0/dr (rpe inicial y aumento por paso), w work base, s sets, rest, c contactos por serie,
// pre/post pasos fijos, cues, mis, qs (búsqueda), disc (aviso apoyo no clínico)
// V: [nombre, detalle(s), {w,s,rest,c,imp,m,rpe,lvl,sp,eq,cue,mis,tags}]
const PRE_SEEN = {};
const PRE_ALT = {};
function fam(key, B, V) {
  const n = V.length;
  V.forEach(([name, det, o = {}], i) => {
    const step = i + 1, id = `${key}_${step}`;
    const w = o.w || B.w, s = o.s ?? B.s, imp = o.imp ?? B.imp ?? 0;
    const rpe = o.rpe ?? clamp(Math.round(B.r0 + i * B.dr), 1, B.p === 'fisico' ? 8 : 9);
    const reps = w.mode === 'reps' ? w.reps * (w.perSide ? 2 : 1) : 0;
    let c = 0;
    if (imp > 0) c = o.c ?? B.c ?? reps;
    let sets = s;
    if (imp > 0) while (c * sets > 150 && sets > 1) sets--;
    const t = (w.mode === 'time' ? w.sec : reps * 3 || 20);
    const min = clamp(Math.round((sets * (t + (o.rest ?? B.rest)) / 60) + 2), 2, 30);
    const pre = [...(B.pre || [])];
    // Primera frase variada entre familias que compartían la misma plantilla de calentamiento.
    if (pre.length && PRE_ALT[pre[0]]) { const k = (PRE_SEEN[pre[0]] ||= []); if (!k.includes(key)) k.push(key); pre[0] = PRE_ALT[pre[0]][(k.indexOf(key)) % PRE_ALT[pre[0]].length]; }
    if (B.p === 'fisico' && pre.length) pre[0] = pre[0] + ' ' + ((B.eq || []).includes('lazo') ? SEG_LAZO : SEGS[(hashK(key) + step) % SEGS.length]);
    const steps = [...pre, ...(Array.isArray(det) ? det : [det]), ...(B.post || [])]; if (B.disc) steps.push(DISC);
    LIB_FISICO.push({
      id, fam: key, step, stage: null, name, pillar: B.p, sub: B.sub, tags: [...B.t, ...(o.tags || [])],
      lvl: o.lvl ?? clamp(Math.round(1 + (n > 1 ? i * 4 / (n - 1) : 0)), 1, 5), rpe, min, sets, work: w, rest: o.rest ?? B.rest,
      eq: o.eq || B.eq || ['ninguno'], space: B.space || 'small', pos: B.pos || 'all', impact: imp, contacts: imp > 0 ? c * sets : 0,
      hard: rpe >= 7, pressure: o.pr ?? B.pr ?? 0, motion: o.m || B.m, motionOpts: { side: 'both', speed: o.sp ?? 1 },
      steps, cues: [...(o.cue ? [o.cue] : []), ...B.cues].slice(0, 3), mistakes: [...(o.mis ? [o.mis] : []), ...B.mis].slice(0, 3),
      regress: i > 0 ? `${key}_${i}` : null, progress: i < n - 1 ? `${key}_${i + 2}` : null, q: `${name} ${B.qs || ''}`.trim(),
    });
  });
}
const T = (sec) => ({ mode: 'time', sec }), R = (reps, perSide = false) => ({ mode: 'reps', reps, perSide });
const AT = 'Aterriza en la punta del pie y baja el talón, con rodillas suaves y alineadas con los pies.';

// ===================== FÍSICO: PLIOMETRÍA =====================
fam('lazo_ritmo', { p: 'fisico', sub: 'pliometria', m: 'lazo_basico', t: ['pliometria', 'coordinacion', 'tobillo'], eq: ['lazo'], space: 'small', imp: 1, r0: 3, dr: 0.7, w: T(30), s: 3, rest: 45, c: 35,
  pre: ['Calienta tobillos con 10 elevaciones de talones y mide el lazo: la mitad debe llegar a tus axilas al pisarlo.'], post: ['Descansa caminando y sacude las piernas entre series.'],
  cues: ['Saltos bajitos, 2 a 3 cm', 'Muñecas giran el lazo, no los brazos', 'Cae en la punta y suave'], mis: ['Saltar demasiado alto', 'Girar con todo el brazo'], qs: 'saltar la cuerda técnica fútbol' }, [
  ['Lazo: salto básico a pies juntos', 'Gira el lazo con las muñecas y salta apenas 2 o 3 cm a pies juntos durante 30 segundos, ritmo cómodo.', { w: T(30), c: 35 }],
  ['Lazo: trote en el lugar alternando pies', 'Salta alternando un pie y el otro como si trotaras, el lazo pasa en cada dos apoyos.', { w: T(30), c: 40 }],
  ['Lazo: rebote ligero estilo boxeador', 'Pasa el lazo con rebotes pequeños, alternando el peso entre los pies y manteniendo el ritmo constante.', { w: T(30), c: 40 }],
  ['Lazo: un pie a la vez (10 + 10)', 'Haz 10 saltos solo sobre el pie derecho y 10 sobre el izquierdo sin parar el lazo; si fallas, retoma.', { w: R(10, true), c: 20, s: 3 }],
  ['Lazo: lateral izquierda-derecha', 'Salta con el lazo moviéndote 15 cm a la izquierda y 15 cm a la derecha sobre una línea imaginaria.', { w: T(25), c: 35 }],
  ['Lazo: adelante y atrás', 'Con el lazo girando, salta 15 cm hacia adelante y 15 cm hacia atrás, a pies juntos.', { w: T(25), c: 35 }],
  ['Lazo: tijera con pie adelante y atrás', 'Alterna un pie adelante y el otro atrás en cada salto, con el lazo pasando suave y el tronco erguido.', { w: T(25), c: 35 }],
  ['Lazo: ritmo de carrera rápido', 'Pasa el lazo con pies veloces, como un trote muy rápido en el sitio, 20 segundos intensos con buena técnica.', { w: T(20), c: 40, s: 3, rest: 60 }]]);

fam('lazo_coord', { p: 'fisico', sub: 'pliometria', m: 'lazo_basico', t: ['pliometria', 'coordinacion', 'ritmo'], eq: ['lazo'], space: 'small', imp: 1, r0: 3, dr: 0.8, w: T(30), s: 3, rest: 45, c: 30,
  pre: ['Despeja 3 metros de espacio y revisa que el lazo gire sin enredarse.'], post: ['Termina con 20 segundos de caminata suave.'],
  cues: ['Mira al frente, no a los pies', 'Codos pegados al cuerpo', 'Respira constante'], mis: ['Contener la respiración', 'Aterrizar con los talones duros'], qs: 'saltar la cuerda coordinación pies' }, [
  ['Lazo: giro lento con pausa entre saltos', 'Salta y espera con los pies en el suelo antes del siguiente giro; aprende el momento exacto del salto.', { w: R(12), c: 12 }],
  ['Lazo: rodillas altas suaves al pasar', 'Salta alternando pies subiendo la rodilla hasta la cadera sin saltar alto; el ritmo es lento y firme.', { w: T(25), c: 30 }],
  ['Lazo: talón-punta alternando', 'En cada salto toca con el talón al frente y vuelve; alterna el pie derecho y el izquierdo.', { w: T(25), c: 30 }],
  ['Lazo: abrir y cerrar piernas', 'Salta abriendo los pies al ancho de hombros y cerrándolos, igual que un jumping jack con lazo.', { w: T(25), c: 30 }],
  ['Lazo: giro doble suave (intentos de 5)', 'Intenta pasar el lazo dos veces por salto; cuenta 5 intentos buenos por serie y descansa si pierdes el ritmo.', { w: R(5), c: 8, m: 'lazo_doble', s: 4, rest: 60, rpe: 6 }],
  ['Lazo: secuencia de cuatro estilos', 'Haz 25 segundos de cada estilo (juntos, alterno, un pie, tijera) sin parar el lazo, y descansa al terminar.', { w: T(100), c: 100, s: 1, rest: 0, rpe: 6 }]]);

fam('pogo', { p: 'fisico', sub: 'pliometria', m: 'pogo', t: ['pliometria', 'tobillo', 'reactividad'], space: 'small', imp: 2, r0: 3, dr: 0.7, w: T(15), s: 3, rest: 60, c: 25,
  pre: ['Busca piso firme y plano, techado o pasto parejo, y calienta tobillos con 10 elevaciones de talón.'], post: [AT],
  cues: ['Tobillos firmes como un resorte', 'Rodillas casi estiradas', 'Contacto corto con el suelo'], mis: ['Doblar mucho las rodillas', 'Aterrizar con el talón'], qs: 'pogo jumps tobillo fútbol' }, [
  ['Pogo en el sitio a pies juntos', 'Rebota 15 segundos con tobillos rígidos, subiendo apenas 3 cm del suelo y sin mover los pies de lugar.', { c: 25 }],
  ['Pogo con brazos coordinados', 'Rebota con las palmas empujando hacia abajo en cada rebote, el tronco quieto y la mirada al frente.', { c: 25 }],
  ['Pogo avanzando 1 metro', 'Rebota y avanza un paso pequeño con cada serie de 5 rebotes; regresa caminando.', { w: R(10), c: 10, s: 4 }],
  ['Pogo lateral sobre una línea', 'Salta de lado a lado sobre una línea dibujada, con rebotes cortos de 20 cm de ancho.', { c: 25 }],
  ['Pogo alterno de pie a pie', 'Rebota alternando el apoyo derecho e izquierdo con 5 saltos por pie, tobillo firme.', { w: R(8, true), c: 16, s: 3 }],
  ['Pogo con cambio de ritmo', 'Haz 5 rebotes lentos y 5 rápidos seguidos, repitiéndolo durante la serie con aterrizajes suaves.', { w: T(20), c: 30 }]]);

fam('vertical', { p: 'fisico', sub: 'pliometria', m: 'salto_vertical', t: ['pliometria', 'potencia', 'salto'], space: 'small', imp: 2, r0: 3, dr: 0.7, w: R(5), s: 3, rest: 75, c: 5,
  pre: ['Calienta con 10 sentadillas y 10 pogo suaves en un piso firme.'], post: [AT, 'Descansa caminando; calidad primero, pocas repeticiones por serie.'],
  cues: ['Brazos atrás, luego arriba', 'Empuja el suelo con fuerza', 'Cae suave, en silencio'], mis: ['Caer con las rodillas hacia adentro', 'Hacer más repeticiones de las indicadas'], qs: 'salto vertical técnica para jóvenes' }, [
  ['Salto vertical con aterrizaje de pausa', 'Salta un 60% de tu esfuerzo y quédate 2 segundos quieto al caer, con rodillas flexionadas y alineadas.', { w: R(5), c: 5 }],
  ['Salto de contramovimiento suave', 'Baja en un cuarto de sentadilla y salta con esfuerzo moderado; cae en el mismo sitio.', { w: R(5), c: 5 }],
  ['Salto vertical con brazos al 80%', 'Balancea los brazos atrás y arriba y salta con 80% de esfuerzo; cae y estabiliza 2 segundos.', { w: R(5), c: 5 }],
  ['Salto vertical a tocar un punto alto', 'Marca un punto alto en la pared o una rama y salta a tocarlo con una mano, aterrizando controlado.', { w: R(5), c: 5, pr: 1 }],
  ['Tres saltos verticales seguidos', 'Salta tres veces seguidas con rebotes cortos sin pausa; en el tercero cae suave y para.', { w: R(3), c: 9, s: 3 }],
  ['Salto de rodillas al pecho suave', 'Salta subiendo las rodillas hacia el pecho solo hasta donde puedas sin encorvarte y cae suave.', { w: R(4), c: 4, m: 'tuck_jump_suave', rpe: 6 }],
  ['Salto vertical a un pie asistido', 'Apóyate con una mano en la pared y salta con un solo pie 4 veces por lado; cae controlado.', { w: R(4, true), c: 8, rpe: 7 }]]);

fam('largo', { p: 'fisico', sub: 'pliometria', m: 'salto_largo', t: ['pliometria', 'potencia', 'salto'], space: 'medium', imp: 2, r0: 3, dr: 0.7, w: R(5), s: 3, rest: 75, c: 5,
  pre: ['Marca una línea de salida y calienta con 10 sentadillas y 6 saltos pequeños en el sitio.'], post: [AT, 'Camina de regreso y repite sin prisa.'],
  cues: ['Brazos atrás y luego adelante', 'Cadera atrás al despegar', 'Cae con el pecho sobre las rodillas'], mis: ['Caer con las piernas rectas', 'Frenar con el cuerpo inclinado hacia atrás'], qs: 'salto largo técnica a pies juntos' }, [
  ['Salto largo a pies juntos con parada', 'Salta hacia adelante a esfuerzo moderado y queda quieto 2 segundos al caer.', { c: 5 }],
  ['Salto largo con brazos al 70%', 'Balancea los brazos atrás y adelante, salta con 70% de esfuerzo y estabiliza el aterrizaje.', { c: 5 }],
  ['Salto largo al 85% con parada', 'Aumenta la distancia con 85% de esfuerzo, mide con una marca y cae sin perder el equilibrio.', { c: 5 }],
  ['Dos saltos largos seguidos', 'Haz dos saltos largos con un pequeño rebote entre ambos y detente en el segundo aterrizaje.', { w: R(3), c: 6 }],
  ['Salto largo y trote de 5 metros', 'Salta, estabiliza un segundo y trota 5 metros suave para volver a la línea.', { c: 5 }],
  ['Salto largo a un pie con parada', 'Salta sobre una pierna, cae sobre la misma y aguanta 2 segundos; 4 por lado con cuidado.', { w: R(4, true), c: 8, rpe: 7 }],
  ['Triple salto alternando pies (3 saltos)', 'Haz tres saltos seguidos alternando pie derecho, izquierdo y cae con ambos; 3 intentos por serie.', { w: R(3), c: 9, imp: 3, rpe: 7 }]]);

fam('patinador', { p: 'fisico', sub: 'pliometria', m: 'patinador_lateral', t: ['pliometria', 'lateral', 'agilidad'], space: 'small', imp: 2, r0: 3, dr: 0.6, w: R(8), s: 3, rest: 60, c: 8,
  pre: ['Marca dos puntos a la distancia indicada y calienta con pasos laterales en cuclillas.'], post: ['Cae sobre el pie de afuera, rodilla sobre el tobillo, y aguanta un instante antes del siguiente salto.'],
  cues: ['Cadera atrás al aterrizar', 'Brazo opuesto cruza el cuerpo', 'Pecho alto'], mis: ['Rodilla que se cae hacia adentro', 'Saltar demasiado lejos'], qs: 'skater jumps salto patinador' }, [
  ['Patinador: paso lateral sin salto', 'Empuja con una pierna y desliza al otro lado apoyando, sin despegar los dos pies; 40 cm de distancia.', { w: R(10), c: 10, imp: 1 }],
  ['Patinador lento con parada de 2 segundos', 'Salta de lado a lado con 50 cm de distancia y quédate 2 segundos sobre el pie al caer.', { w: R(8), c: 8, m: 'skater_hop_lento' }],
  ['Patinador corto de 60 centímetros', 'Salta lateralmente 60 cm con un pie y cae sobre el otro; ritmo medio, sin parada larga.', { w: R(8), c: 8 }],
  ['Patinador medio de 1 metro', 'Aumenta la distancia a 1 metro con control; mide con dos marcas en el suelo.', { w: R(8), c: 8 }],
  ['Patinador continuo a ritmo medio', 'Encadena saltos laterales sin parada durante 15 segundos con aterrizajes suaves.', { w: T(15), c: 20 }],
  ['Patinador con giro de brazos', 'Mantén el ritmo continuo y balancea los brazos de forma amplia al cruzar, tronco firme.', { w: T(15), c: 20 }],
  ['Patinador largo con parada', 'Salta 1,3 metros y detente 2 segundos en cada aterrizaje; solo 6 saltos por serie.', { w: R(6), c: 6, rpe: 7 }]]);

fam('bounding', { p: 'fisico', sub: 'pliometria', m: 'bounding', t: ['pliometria', 'zancada', 'potencia'], space: 'large', imp: 2, r0: 4, dr: 0.7, w: R(6), s: 3, rest: 90, c: 6,
  pre: ['Calienta con trote y skipping suave; usa pasto parejo y firme o piso techado.'], post: ['Camina de vuelta a la salida y recupera 90 segundos entre series.'],
  cues: ['Zancada larga y relajada', 'Empuje potente con el pie de atrás', 'Brazos opuestos a las piernas'], mis: ['Saltar demasiado alto', 'Caer con las rodillas rígidas'], qs: 'bounding ejercicio zancadas saltadas fútbol' }, [
  ['Marcha de zancada larga sin salto', 'Camina alargando mucho la zancada y empujando con el pie de atrás durante 10 metros.', { imp: 1, c: 10, w: R(10) }],
  ['Zancada saltada baja de 6 pasos', 'Haz zancadas saltadas sobre el pasto, ligeras y bajas; 6 pasos sin buscar altura.', { c: 6 }],
  ['Bounding a 10 metros al 70%', 'Alarga los pasos saltados con 70% de esfuerzo y recorre 10 metros con control.', { w: R(7), c: 7 }],
  ['Bounding alterno con brazos coordinados', 'Brazo izquierdo con pierna derecha y viceversa; foco en la coordinación y ritmo parejo.', { w: R(7), c: 7 }],
  ['Bounding con sprint final de 5 metros', 'Haz 6 saltos largos y al final corre 5 metros acelerando, bajando velocidad poco a poco.', { w: R(6), c: 11, imp: 3, rpe: 7 }],
  ['Bounding de 15 metros controlado', 'Recorre 15 metros con zancadas saltadas y aterrizajes seguros; haz solo 2 o 3 pasadas por serie.', { w: R(10), c: 16, imp: 3, rpe: 7, s: 2 }]]);

fam('tijera_saltada', { p: 'fisico', sub: 'pliometria', m: 'salto_tijera', t: ['pliometria', 'zancada', 'equilibrio'], space: 'small', imp: 2, r0: 3, dr: 0.8, w: R(8), s: 3, rest: 60, c: 8,
  pre: ['Calienta con 10 zancadas caminando y busca piso firme.'], post: ['Mantén el tronco erguido y que la rodilla delantera no pase mucho de los dedos.'],
  cues: ['Tronco erguido', 'Rodilla delantera sobre el tobillo', 'Cae silencioso'], mis: ['Caer con el tronco inclinado', 'Pasos demasiado largos'], qs: 'split squat jump suave aterrizaje' }, [
  ['Zancada estática lenta de preparación', 'Pie derecho adelante, baja 3 segundos hasta una zancada cómoda y sube; 6 por lado sin saltar.', { w: R(6, true), c: 12, imp: 1 }],
  ['Zancada alternando con pausa', 'Cambia de pierna caminando con pausa de 1 segundo abajo; mantén el equilibrio y brazos libres.', { w: R(8), c: 8, imp: 1 }],
  ['Tijera saltada lenta de 6 por lado', 'Salta suavemente cambiando de pierna en el aire, con pausa de 1 segundo al aterrizar en zancada.', { w: R(6, true), c: 12 }],
  ['Tijera saltada continua de 12', 'Alterna piernas en el aire con ritmo constante; cuenta 12 saltos por serie.', { w: R(12), c: 12 }],
  ['Tijera con aterrizaje de pausa de 2 segundos', 'Salta, cambia pies y detente 2 segundos en la zancada; sube con control y repite 8 veces.', { w: R(8), c: 8 }],
  ['Tijera saltada de 20 segundos', 'Ritmo moderado durante 20 segundos con técnica limpia; si pierdes el control, para y reinicia.', { w: T(20), c: 22, rpe: 7 }]]);

fam('aterrizaje', { p: 'fisico', sub: 'prevencion', m: 'aterrizaje_controlado', t: ['prevencion', 'pliometria', 'rodilla', 'aterrizaje'], space: 'small', imp: 1, r0: 3, dr: 0.6, w: R(5), s: 3, rest: 60, c: 5,
  pre: ['Prepara un escalón estable de 10 a 20 cm como máximo (nunca más) y un piso plano y firme.'], post: ['Revisa cada aterrizaje: rodillas alineadas con los pies, cadera atrás y silencio al caer.'],
  cues: ['Cae en silencio', 'Rodillas sobre los pies', 'Cadera atrás, pecho alto'], mis: ['Rodillas hacia adentro', 'Caer con las piernas rígidas', 'Usar escalones altos'], qs: 'aterrizaje controlado prevención lesiones fútbol' }, [
  ['Aterrizaje: salto de 10 cm desde el suelo', 'Sube desde el suelo con un salto pequeño de 10 cm y cae silencioso en la misma posición.', { imp: 1, c: 5 }],
  ['Aterrizaje: bajar de un escalón de 10 cm', 'Da un paso desde el escalón, cae en media sentadilla y quédate 2 segundos.', { imp: 1, c: 5 }],
  ['Aterrizaje: escalón de 20 cm con pausa', 'Baja del escalón de 20 cm y aguanta 2 segundos, rodillas apuntando a los dedos.', { imp: 2, c: 5, rpe: 4 }],
  ['Aterrizaje desde escalón y salto vertical', 'Cae del escalón de 20 cm y salta hacia arriba de inmediato con esfuerzo moderado; vuelve a aterrizar.', { imp: 2, c: 8, rpe: 5, w: R(4) }],
  ['Aterrizaje lateral desde un escalón', 'De lado al escalón de 10 cm, baja y cae sobre ambos pies, rodillas alineadas; cambia de lado.', { imp: 2, c: 8, w: R(4, true), rpe: 5 }],
  ['Aterrizaje a un pie desde escalón de 10 cm', 'Baja del escalón y cae solo sobre un pie, aguantando 3 segundos; 4 por pierna.', { imp: 2, c: 8, w: R(4, true), rpe: 6 }],
  ['Aterrizaje con giro de 90 grados', 'Salta con un giro de un cuarto de vuelta y cae estable, sin mover los pies; alterna el sentido del giro.', { imp: 2, c: 8, w: R(4, true), rpe: 6 }]]);

fam('escalon_bajo', { p: 'fisico', sub: 'pliometria', m: 'saltos_cajon_bajo', t: ['pliometria', 'potencia', 'escalon'], space: 'small', imp: 1, r0: 3, dr: 0.7, w: R(6), s: 3, rest: 60, c: 6,
  pre: ['Usa un escalón estable de 20 cm o menos, nunca más alto, y pisa siempre con toda la planta.'], post: ['Siempre baja caminando o con un paso controlado; no saltes hacia abajo desde el escalón.'],
  cues: ['Pisa todo el escalón', 'Empuja con la pierna de arriba', 'Baja con calma'], mis: ['Resbalar por apoyar mal el pie', 'Bajar de golpe saltando'], qs: 'step up explosivo escalón bajo' }, [
  ['Subir y bajar el escalón caminando', 'Sube con pie derecho, baja con izquierdo y cambia de pierna cada repetición; ritmo lento.', { imp: 1, c: 6, w: R(10) }],
  ['Subir con rodilla arriba', 'Sube con firmeza y lleva la rodilla contraria hacia adelante y arriba antes de bajar controlado.', { imp: 1, c: 6, w: R(8, true), rpe: 4 }],
  ['Salto sobre escalón de 10 centímetros', 'Salta con ambos pies sobre el escalón de 10 cm, estabiliza y baja con un paso.', { imp: 2, c: 6 }],
  ['Salto sobre escalón de 20 centímetros', 'Salta con ambos pies sobre el escalón de 20 cm y baja caminando uno por uno.', { imp: 2, c: 6 }],
  ['Subir con impulso y bajar controlado', 'Sube con empuje fuerte de una pierna y baja con 3 segundos de control; 5 por pierna.', { imp: 2, c: 10, w: R(5, true), rpe: 6 }],
  ['Salto sobre escalón con parada de 2 segundos', 'Salta, aterriza en media sentadilla, aguanta 2 segundos y baja caminando.', { imp: 2, c: 6, rpe: 6 }],
  ['Salto lateral sobre escalón', 'De lado al escalón, salta con ambos pies y baja caminando por el otro lado; 5 por lado.', { imp: 2, c: 10, w: R(5, true), rpe: 7 }]]);

// ===================== FÍSICO: VELOCIDAD =====================
const CAL_V = 'Calienta 5 minutos: trote, skipping, talones al glúteo y dos aceleraciones progresivas al 70%.';
PRE_ALT[CAL_V] = [CAL_V, 'Antes de arrancar, trota 5 minutos y suma skipping, talones al glúteo y dos aceleraciones que sientas como un 70% de tu máximo.', 'Haz un calentamiento de 5 minutos: trote suave, skipping, talones al glúteo y dos carreras progresivas a un ritmo cómodo (70%).', 'Activa el cuerpo 5 minutos con trote, skipping, talones al glúteo y dos aceleraciones que vayan de suave a fuerte (hasta un 70%).', 'Date 5 minutos de trote con skipping y talones al glúteo, y cierra con dos aceleraciones al 70% de esfuerzo.'];
fam('salida', { p: 'fisico', sub: 'velocidad', m: 'sprint_salida', t: ['velocidad', 'aceleracion', 'salida'], space: 'large', imp: 2, r0: 4, dr: 0.5, w: R(4), s: 2, rest: 90, c: 26,
  pre: [CAL_V, 'Marca una salida y una meta a 10 metros con botellas o ropa.'], post: ['Camina de regreso; recupera completo antes de la siguiente carrera.'],
  cues: ['Cuerpo inclinado hacia adelante', 'Pasos cortos y potentes al inicio', 'Brazos rápidos'], mis: ['Pararse erguido de golpe', 'Salir sin calentar'], qs: 'técnica de salida aceleración fútbol' }, [
  ['Salida de 3 apoyos inclinados (10 m)', 'Inclínate hacia adelante como si fueras a caer y empuja con 3 apoyos largos antes de pasar a pasos de carrera; 10 metros.', {}],
  ['Salida en zancada con pie atrás', 'Pie dominante atrás en zancada corta, empuja fuerte al sonar tu cuenta mental y corre 10 metros.', {}],
  ['Salida de pie con caída hacia adelante', 'Párate relajado, deja caer el cuerpo hacia adelante y corre 10 metros al perder el equilibrio.', {}],
  ['Salida tras dos rebotes de pogo', 'Haz 2 pogo cortos y arranca de inmediato 10 metros, usando el impulso del rebote.', {}],
  ['Salida desde media sentadilla', 'Quédate 2 segundos en media sentadilla y sal al instante a 10 metros; empuja el suelo hacia atrás.', {}],
  ['Salida lateral con giro de 90 grados', 'De lado a la meta, gira la cadera y arranca 10 metros; alterna el lado cada serie.', { c: 28 }],
  ['Salida con paso cruzado', 'Cruza el pie lejano por delante y arranca 10 metros; mantén el pecho adelante.', { c: 28 }],
  ['Salida con toque largo de balón', 'Toca el balón 5 metros adelante con el pie y corre a alcanzarlo, controlándolo en la meta.', { eq: ['balon'], c: 28, rpe: 7, pr: 1 }]]);

fam('sprint_dist', { p: 'fisico', sub: 'velocidad', m: 'sprint_salida', t: ['velocidad', 'sprint', 'lineal'], space: 'large', imp: 2, r0: 4, dr: 0.5, w: R(4), s: 2, rest: 120, c: 30,
  pre: [CAL_V, 'Mide la distancia con pasos grandes (1 paso = 1 m) y marca salida y meta.'], post: ['Camina de vuelta y descansa 2 minutos; la calidad cuenta, no la cantidad.'],
  cues: ['Alta frecuencia de pasos', 'Relaja la cara y los hombros', 'Sigue corriendo 3 pasos pasada la meta'], mis: ['Tensar el cuello', 'Frenar antes de la meta'], qs: 'técnica de sprint velocidad fútbol' }, [
  ['Sprint de 5 metros (cuatro salidas)', 'Corre 5 metros con la mejor salida posible, al 85%, y regresa caminando.', { w: R(5), c: 25 }],
  ['Sprint de 10 metros al 90%', 'Acelera 10 metros al 90% con técnica limpia y desacelera en 3 pasos.', { w: R(4), c: 28 }],
  ['Sprint de 15 metros', 'Corre 15 metros acelerando hasta el paso 8 y mantén el ritmo hasta la meta.', { w: R(4), c: 36 }],
  ['Sprint de 20 metros al 90%', 'Acelera hasta los 12 m y mantén; después frena en 4 pasos; 4 repeticiones.', { w: R(4), c: 40 }],
  ['Sprint de 25 metros con balón largo', 'Toca el balón 10 m adelante y corre al 90% sin dejar que se aleje; 4 repeticiones.', { w: R(4), eq: ['balon'], c: 42 }],
  ['Sprint de 30 metros progresivo', 'Acelera suave los primeros 10 m, aumenta a 90% hasta el metro 25 y desacelera.', { w: R(3), c: 50, rpe: 7 }],
  ['Sprint 5-10-15 escalonado', 'Corre 5 m al 70%, otros 10 m al 85% y los 15 últimos al 90%, con transición fluida.', { w: R(3), c: 55, rpe: 7 }],
  ['Sprint de 30 metros con regreso trotando', 'Corre 30 m al 90% y regresa trotando 30 m; 3 vueltas cuidando la técnica.', { w: R(3), c: 55, rpe: 8, rest: 150 }]]);

fam('cuesta_v', { p: 'fisico', sub: 'velocidad', m: 'cuesta_sprint', t: ['velocidad', 'cuesta', 'fuerza'], space: 'large', imp: 2, r0: 3, dr: 0.8, w: R(4), s: 3, rest: 90, c: 26,
  pre: [CAL_V, 'Elige una cuesta suave de la finca con pasto firme, de unos 10 a 15 metros y sin piedras sueltas.'], post: ['Baja siempre caminando para descansar y cuidar las rodillas.'],
  cues: ['Inclínate hacia la pendiente', 'Rodillas arriba', 'Empuja el suelo hacia atrás'], mis: ['Bajar corriendo', 'Pisar con talones'], qs: 'sprint en cuesta fútbol entrenamiento' }, [
  ['Cuesta: caminata rápida', 'Sube caminando con pasos largos y brazos activos, inclinado hacia adelante.', { imp: 1, c: 20, w: R(4), rpe: 3 }],
  ['Cuesta: trote de 10 metros', 'Sube trotando con rodillas arriba y baja caminando; mantén la respiración controlada.', { imp: 1, c: 20, w: R(5), rpe: 4 }],
  ['Cuesta: sprint corto de 8 metros', 'Acelera 8 m cuesta arriba con pasos cortos y rápidos; baja caminando.', { c: 16, w: R(5) }],
  ['Cuesta: sprint de 12 metros', 'Sube 12 m al 90%, relaja la cara y mantén la técnica hasta el final.', { c: 22, w: R(4) }],
  ['Cuesta: sprint y bajada con trote suave', 'Sube 10 m rápido y desciende trotando muy suave pisando con la planta; 4 repeticiones.', { c: 24, w: R(4), rpe: 6 }],
  ['Cuesta: sprint conduciendo balón', 'Conduce el balón cuesta arriba 10 m con toques largos y acelera al final; baja caminando.', { c: 24, eq: ['balon'], w: R(4), rpe: 7 }]]);

fam('resist_cuerpo', { p: 'fisico', sub: 'velocidad', m: 'sprint_salida', t: ['velocidad', 'fuerza', 'aceleracion', 'resistidos'], space: 'medium', imp: 1, r0: 3, dr: 0.8, w: R(6), s: 3, rest: 75, c: 12,
  pre: ['Calienta con trote suave, círculos de cadera y 10 sentadillas; resistir con tu propio cuerpo, sin material.'], post: ['Respira profundo y suelta tensión en hombros y cuello entre series.'],
  cues: ['Línea recta de cabeza a talón', 'Empuja fuerte contra el suelo', 'Cuerpo firme'], mis: ['Arquear la espalda baja', 'Encoger los hombros'], qs: 'ejercicios de aceleración con peso corporal fútbol' }, [
  ['Empuje de pared inclinada, 10 segundos', 'Apoya las manos en una pared o árbol firme, cuerpo en diagonal a 45 grados, y empuja el suelo 10 segundos estático.', { w: T(10), imp: 0, rpe: 4, c: 0 }],
  ['Gateo de oso por 8 metros', 'Avanza a cuatro apoyos con rodillas a 5 cm del suelo y espalda recta; 8 metros ida y vuelta.', { w: R(2), imp: 0, rpe: 5, c: 0 }],
  ['Empuje de pared alternando rodillas', 'En posición diagonal contra la pared, sube una rodilla y luego la otra a ritmo rápido durante 10 segundos.', { w: T(10), imp: 1, c: 18, rpe: 5 }],
  ['Marcha de aceleración con rodilla alta', 'Camina con rodilla alta y empuje fuerte hacia atrás, de lento a rápido en 8 metros.', { w: R(4), imp: 1, c: 24, rpe: 5 }],
  ['Carrera inclinada de 5 metros', 'Parte inclinado, corre 5 m con pasos cortos muy potentes, poco a poco ganas postura vertical.', { w: R(5), c: 20, imp: 2, rpe: 6 }],
  ['Gateo de oso y sprint de 8 metros', 'Haz 4 metros de gateo de oso, levántate y corre 8 m acelerando; 4 repeticiones.', { w: R(4), c: 30, imp: 2, rpe: 7 }]]);

fam('accel_posicion', { p: 'fisico', sub: 'velocidad', m: 'sprint_salida', t: ['velocidad', 'aceleracion', 'reaccion'], space: 'large', imp: 2, r0: 4, dr: 0.5, w: R(4), s: 2, rest: 90, c: 24,
  pre: [CAL_V, 'Marca una meta a 10 metros y despeja el terreno.'], post: ['Regresa caminando y repite alternando lados o brazos.'],
  cues: ['Levántate rápido', 'Primeros pasos cortos', 'Brazos fuertes'], mis: ['Perder tiempo pensando', 'Pasos muy largos al inicio'], qs: 'aceleración desde posiciones diferentes fútbol' }, [
  ['Aceleración desde de pie en 10 metros', 'Párate con los pies juntos y arranca fuerte, con buena técnica, durante 10 metros y con el cuerpo inclinado.', {}],
  ['Aceleración desde de rodillas', 'Arrodíllate en pasto blando, levántate de inmediato con un pie adelante y corre 10 metros.', {}],
  ['Aceleración desde sentado en el suelo', 'Siéntate con las piernas estiradas, ponte en pie rápido y corre 10 metros.', {}],
  ['Aceleración desde boca abajo', 'Acuéstate boca abajo con las manos junto al pecho, empuja, levántate y corre 10 metros.', { c: 26 }],
  ['Aceleración desde de espaldas girando', 'Parte de espaldas a la meta, gira rápido y arranca 10 metros sin perder equilibrio.', { c: 26 }],
  ['Aceleración desde posición lateral', 'De lado con los pies abiertos, cruza el pie de adentro y arranca; alterna el lado cada vez.', { c: 26 }],
  ['Aceleración desde plancha alta', 'Desde la plancha alta, impúlsate con las manos, recoge las piernas y corre 10 metros.', { c: 28, rpe: 7 }]]);

fam('reaccion_senal', { p: 'fisico', sub: 'velocidad', m: 'desmarque_carrera', t: ['velocidad', 'reaccion', 'decision', 'senal'], space: 'large', imp: 2, r0: 4, dr: 0.5, w: R(5), s: 2, rest: 75, c: 20, pr: 1,
  pre: [CAL_V, 'Marca una salida y una meta a 6 a 8 metros; la señal te dice cuándo salir, no antes.'], post: ['Regresa caminando y anota cuántas salidas fueron limpias (sin adelantarte a la señal).'],
  cues: ['Atento a la señal', 'Primer paso explosivo', 'No adivines'], mis: ['Salir antes de la señal', 'Esperar demasiado'], qs: 'ejercicios de reacción velocidad fútbol' }, [
  ['Reacción: balón soltado, sprint antes del segundo bote', 'Suelta el balón desde la altura del pecho y corre a atraparlo antes de que bote por segunda vez.', { eq: ['balon'] }],
  ['Reacción: rebote en la pared', 'Lanza el balón a la pared y sal a recibirlo apenas rebota, controlándolo.', { eq: ['balon', 'pared'] }],
  ['Reacción: cuenta regresiva aleatoria', 'Cuenta mentalmente un número entre 3 y 7 sin que sepas cuándo parar; sal en el instante que dices "ya".', {}],
  ['Reacción: señal sonora de un familiar', 'Pide a un familiar que aplauda o silbe sin avisar; sal 8 metros apenas lo oigas.', {}],
  ['Reacción: dos marcas y señal de color', 'Pon dos prendas de colores; tu familiar nombra el color y corres a esa marca 6 metros.', { w: R(6) }],
  ['Reacción: señal y giro antes del sprint', 'Con la señal, gira 180 grados y corre 8 metros hacia el lado de la meta.', { c: 22, w: R(5) }],
  ['Reacción: finta y salida', 'Haz una finta a un lado, oye la señal y arranca al lado opuesto; 6 metros.', { c: 22, w: R(5), rpe: 7 }]]);

// ===================== FÍSICO: AGILIDAD Y CAMBIO DE DIRECCIÓN =====================
const CAL_A = 'Calienta 5 minutos: trote, pasos laterales, skipping y 2 aceleraciones cortas al 70%.';
PRE_ALT[CAL_A] = [CAL_A, 'Trota 5 minutos y combina pasos laterales, skipping y dos aceleraciones cortas al 70% para soltar las piernas.', 'Antes de empezar haz 5 minutos de trote con pasos laterales y skipping, y termina con dos arranques cortos al 70%.', 'Calentamiento de 5 minutos: trote, desplazamientos laterales, skipping y 2 aceleraciones cortas a un 70% de esfuerzo.'];
fam('cod_5105', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'cambio_direccion', 'test'], space: 'medium', imp: 2, r0: 4, dr: 0.6, w: R(3), s: 2, rest: 90, c: 18,
  pre: [CAL_A, 'Marca tres puntos en línea, separados 5 m: izquierda, centro y derecha, con botellas o ropa.'], post: ['Frena siempre con 2 o 3 pasos cortos y rodilla sobre el tobillo; descansa completo.'],
  cues: ['Baja la cadera al frenar', 'Empuja con el pie de afuera', 'Cabeza arriba'], mis: ['Frenar con las piernas rígidas', 'Cruzar los pies al girar'], qs: 'ejercicio 5-10-5 cambio de dirección fútbol' }, [
  ['5-10-5 caminando para aprender el patrón', 'Empieza en el centro, camina 5 m a la derecha, 10 m a la izquierda y 5 m de vuelta al centro, tocando cada marca.', { rpe: 2 }],
  ['5-10-5 al trote suave', 'Repite el patrón trotando al 50%, frenando en 3 pasos y girando hacia afuera.', {}],
  ['5-10-5 al 70%', 'Corre el patrón al 70% con apoyos cortos antes de cada giro y pie de afuera firme.', {}],
  ['5-10-5 al 85%', 'Corre el patrón al 85% con giros rápidos y la cadera baja en cada cambio.', {}],
  ['5-10-5 con balón conducido', 'Conduce el balón a lo largo del patrón con toques cortos, cuidando el control en cada giro.', { eq: ['balon'], rpe: 7 }],
  ['5-10-5 con salida lateral y reacción', 'Parte de lado, elige mentalmente derecha o izquierda al sonar tu palabra y ejecuta el patrón al 85%.', { rpe: 7, pr: 1 }]]);

fam('cod_t', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'cambio_direccion', 'lateral'], space: 'medium', imp: 2, r0: 4, dr: 0.6, w: R(3), s: 2, rest: 90, c: 20,
  pre: [CAL_A, 'Arma una T: base a 10 m del centro y dos marcas a 5 m a cada lado del centro.'], post: ['Para entre cambios con apoyos cortos y respira antes de la siguiente serie.'],
  cues: ['Pasos laterales sin cruzar', 'Pecho al frente', 'Frena y empuja'], mis: ['Cruzar los pies', 'Mirar al suelo'], qs: 'agility T drill fútbol' }, [
  ['T: caminando el recorrido', 'Camina la T completa: adelante 10 m, lateral 5 m, regreso lateral 10 m y regreso atrás, sin cruzar los pies.', { rpe: 2 }],
  ['T: trote suave con paso lateral', 'Trota adelante y haz pasos laterales de 5 m a cada lado; vuelve hacia atrás caminando.', {}],
  ['T: al 70%', 'Haz la T al 70% con apoyos cortos antes de cada cambio.', {}],
  ['T: al 85%', 'Aumenta a 85% con transiciones fluidas y cadera baja en los cambios.', {}],
  ['T: con balón conducido', 'Conduce el balón con toques cortos por toda la T, parando el balón en cada vértice.', { eq: ['balon'], rpe: 7 }],
  ['T: con orden de dirección aleatoria', 'Escoge derecha o izquierda al llegar al centro lanzando una moneda; reacciona sin pensar.', { rpe: 7, pr: 1 }]]);

fam('zigzag_marcas', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'cambio_direccion', 'zigzag'], space: 'medium', imp: 1, r0: 3, dr: 0.7, w: R(4), s: 3, rest: 60, c: 24,
  pre: ['Coloca 5 marcas (botellas o prendas) separadas 3 m en zigzag y calienta con trote suave.'], post: ['Regresa caminando y descansa con respiraciones profundas.'],
  cues: ['Gira desde la cadera', 'Pasos cortos al girar', 'Mira la siguiente marca'], mis: ['Cruzar los pies', 'Girar con el tronco sin las piernas'], qs: 'zigzag con conos sin balón agilidad' }, [
  ['Zigzag caminando con giro de cadera', 'Camina en zigzag alrededor de las marcas, rodeando cada una con pasos medianos.', { rpe: 2 }],
  ['Zigzag al trote', 'Trota rodeando las marcas con pasos cortos y apoyos suaves.', {}],
  ['Zigzag al 70%', 'Corre al 70% con el cuerpo inclinado hacia el lado de cada giro.', { imp: 2 }],
  ['Zigzag con paso lateral de ida y vuelta', 'Desplázate lateralmente en cada tramo sin cruzar los pies y regresa corriendo hacia atrás.', { imp: 2 }],
  ['Zigzag al 85%', 'Corre rápido y busca frenar en 2 pasos junto a cada marca.', { imp: 2, rpe: 7 }],
  ['Zigzag con balón y cabeza arriba', 'Conduce el balón por las marcas con toques cortos y levanta la mirada al final de cada tramo.', { eq: ['balon'], imp: 1, rpe: 7 }]]);

fam('escalera_dibujada', { p: 'fisico', sub: 'agilidad', m: 'escalera_pies', t: ['agilidad', 'coordinacion', 'pies_rapidos'], space: 'small', imp: 1, r0: 3, dr: 0.5, w: R(4), s: 3, rest: 45, c: 28,
  pre: ['Dibuja con tiza, piedra o una cuerda una escalera de 8 cuadros de 40 cm en el suelo; calienta tobillos con 10 elevaciones de talón.'], post: ['Camina un poco entre pasadas para recuperar el ritmo.'],
  cues: ['Pies rápidos y ligeros', 'Mira al frente', 'Brazos al ritmo de los pies'], mis: ['Pisar sobre las líneas', 'Mirar los pies todo el tiempo'], qs: 'escalera de agilidad ejercicios pies rápidos fútbol' }, [
  ['Escalera: un pie en cada cuadro', 'Camina rápido con un pie en cada cuadro, primero lento y cada vez más ágil; 4 pasadas.', { rpe: 3 }],
  ['Escalera: dos pies en cada cuadro', 'Pisa con ambos pies en cada cuadro avanzando; ritmo constante y sin pisar líneas.', {}],
  ['Escalera: lateral con pasos cruzados', 'De lado, cruza el pie de atrás por delante en cada cuadro y vuelve hacia afuera.', {}],
  ['Escalera: dentro y fuera (in-out)', 'Ambos pies entran, salen a los costados y avanzan al siguiente cuadro, ritmo medio.', {}],
  ['Escalera: shuffle estilo icky', 'Un pie entra, el otro lo sigue, salen los dos de lado y repiten al siguiente cuadro.', {}],
  ['Escalera: patrón de tres tiempos', 'Entra con el pie derecho, luego izquierdo, luego sale con derecho; sigue ese patrón en todos los cuadros.', { rpe: 5 }],
  ['Escalera: pies veloces con ritmo de samba', 'Aumenta la velocidad con pequeños saltitos rápidos hacia adelante y atrás en cada cuadro.', { rpe: 6 }],
  ['Escalera: patrones con giro de 90 grados', 'Combina un patrón de dos cuadros y gira a un lado, aprendiendo nuevas combinaciones; 3 pasadas.', { rpe: 6, pr: 1 }]]);

fam('agi_reaccion', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'reaccion', 'decision'], space: 'medium', imp: 2, r0: 4, dr: 0.6, w: R(6), s: 2, rest: 75, c: 20, pr: 1,
  pre: [CAL_A, 'Marca dos puntos a 4 metros a cada lado de tu posición central.'], post: ['Camina a la posición central entre repeticiones y respira profundo.'],
  cues: ['Piernas flexionadas', 'Mira, decide, empuja', 'Primer paso explosivo'], mis: ['Decidir antes de la señal', 'Piernas rectas en la espera'], qs: 'ejercicios de agilidad con reacción fútbol' }, [
  ['Agilidad: moneda a izquierda o derecha', 'Lanza una moneda: cara es izquierda, cruz derecha; sal 4 m, toca y vuelve al centro.', {}],
  ['Agilidad: rebote del balón contra la pared', 'Lanza el balón a la pared; sal hacia el lado en que rebota y tócalo con las manos.', { eq: ['balon', 'pared'] }],
  ['Agilidad: señal de un familiar con la mano', 'Un familiar señala izquierda o derecha con la mano, tú sales hacia el lado indicado.', {}],
  ['Agilidad: reacción y retroceso', 'Tras la señal, avanza 3 m rápido y vuelve en retroceso, sin cruzar pies.', {}],
  ['Agilidad: reacción con dos marcas lejanas', 'Marcas separadas 6 m; corre a la señalada y regresa, con cambios rápidos de dirección.', { rpe: 7, c: 24 }],
  ['Agilidad: reacción con balón al pie', 'Controla un balón y, al oír la señal, conduce 4 m a la marca indicada y vuelve.', { eq: ['balon'], rpe: 7, c: 24 }]]);

fam('frenado', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'desaceleracion', 'prevencion', 'rodilla'], space: 'medium', imp: 2, r0: 3, dr: 0.7, w: R(4), s: 3, rest: 75, c: 18,
  pre: [CAL_A, 'Marca una línea de frenada a 10 metros; practicar frenar bien protege tus rodillas.'], post: ['Revisa las huellas o la sensación: debes parar en 2 o 3 pasos, sin deslizar.'],
  cues: ['Cadera baja y atrás', 'Pecho sobre las rodillas', 'Pasos cortos al frenar'], mis: ['Frenar con las piernas estiradas', 'Rodillas que se van hacia adentro'], qs: 'cómo frenar en carrera desaceleración fútbol' }, [
  ['Frenado desde trote en 3 pasos', 'Trota 8 m y frena en 3 pasos cortos con cadera baja, quédate 2 segundos en equilibrio.', { imp: 1, c: 12, rpe: 3 }],
  ['Frenado desde carrera al 60%', 'Corre 10 m al 60% y frena en 3 pasos controlados; mantén la posición 2 segundos.', {}],
  ['Frenado y salida al lado contrario', 'Frena en 3 pasos y sal de inmediato de vuelta, empujando con el pie de afuera.', {}],
  ['Frenado a 70% con parada de equilibrio', 'Corre al 70% y frena con 2 pasos; la rodilla delantera mantiene la línea con el tobillo.', {}],
  ['Frenado con giro de 90 grados', 'Frena y gira 90 grados hacia la izquierda y luego a la derecha en intentos alternos.', { rpe: 6 }],
  ['Frenado con balón conducido', 'Conduce el balón 8 m, frena con 3 pasos y para el balón con la planta; mantén la cadera baja.', { eq: ['balon'], rpe: 6 }]]);

// ===================== FÍSICO: FUERZA CON PESO CORPORAL =====================
const CAL_F = 'Calienta 4 minutos: trote suave, círculos de cadera y 10 sentadillas sin carga.';
PRE_ALT[CAL_F] = [CAL_F, 'Antes de empezar, 4 minutos de trote suave, círculos de cadera y 10 sentadillas solo con tu peso.', 'Soltarse primero: trota suave 4 minutos, haz círculos de cadera y 10 sentadillas sin peso extra.', 'Dedica 4 minutos a trotar suave, mover la cadera en círculos y hacer 10 sentadillas sin carga.', 'Entra en calor 4 minutos con trote suave, círculos de cadera y 10 sentadillas livianas, sin carga.'];
const CAL_F2 = 'Calienta 3 minutos con movilidad de hombros y cadera.';
fam('sentadilla_f', { p: 'fisico', sub: 'fuerza', m: 'sentadilla', t: ['fuerza', 'piernas', 'sentadilla'], space: 'small', r0: 3, dr: 0.6, w: R(10), s: 3, rest: 60,
  pre: [CAL_F, 'Pies al ancho de hombros, puntas ligeramente hacia afuera.'], post: ['Mantén la espalda recta y los talones pegados al suelo en todo momento.'],
  cues: ['Rodillas siguen la línea de los pies', 'Pecho alto', 'Sube empujando el suelo'], mis: ['Rodillas que se van hacia adentro', 'Levantar los talones'], qs: 'sentadilla peso corporal técnica adolescentes' }, [
  ['Sentadilla asistida hasta tocar un escalón', 'Baja hasta rozar con la cadera un escalón o silla firme detrás de ti y sube sin impulso; 10 repeticiones.', {}],
  ['Sentadilla lenta de 3 segundos', 'Baja contando 3 segundos y sube en 1; mantén la espalda recta y las rodillas alineadas.', {}],
  ['Sentadilla con pausa de 2 segundos', 'Baja, aguanta 2 segundos abajo sin relajar y sube con fuerza; 8 repeticiones.', { w: R(8) }],
  ['Sentadilla sumo con apertura amplia', 'Abre los pies más que los hombros, puntas hacia afuera 45 grados, y baja con el torso erguido.', {}],
  ['Sentadilla estrecha con pies cercanos', 'Pies al ancho de caderas, brazos al frente para equilibrar, baja lo máximo que controles.', {}],
  ['Sentadilla con tempo 4-2-1', 'Baja en 4 segundos, aguanta 2 y sube en 1; 8 repeticiones muy limpias.', { w: R(8), rpe: 6 }],
  ['Sentadilla con balón apretado entre rodillas', 'Sujeta un balón entre las rodillas y baja y sube sin que se escape; activa los aductores.', { eq: ['balon'], rpe: 6 }],
  ['Sentadilla uno y medio', 'Baja, sube a la mitad, baja de nuevo y sube del todo: es una repetición; 6 repeticiones.', { w: R(6), rpe: 7 }]]);

fam('zancada_f', { p: 'fisico', sub: 'fuerza', m: 'zancada_caminando', t: ['fuerza', 'piernas', 'zancada'], space: 'medium', r0: 3, dr: 0.7, w: R(8, true), s: 3, rest: 60,
  pre: [CAL_F, 'Despeja un tramo de 6 metros y mantén el tronco erguido durante todo el ejercicio.'], post: ['La rodilla delantera apunta a los dedos y nunca se hunde hacia adentro.'],
  cues: ['Rodilla de adelante sobre el tobillo', 'Tronco erguido', 'Sube empujando con el talón'], mis: ['Paso demasiado corto', 'Rodilla que cae hacia adentro'], qs: 'zancadas peso corporal técnica fútbol' }, [
  ['Zancada estática con apoyo de mano', 'Con una mano en la pared, baja con una pierna adelante y sube sin saltar; 8 por lado.', {}],
  ['Zancada estática sin apoyo', 'Pie adelante, baja la rodilla trasera hacia el suelo y sube; 8 por lado con equilibrio.', {}],
  ['Zancada caminando', 'Avanza alternando piernas con pasos largos, tocando el suelo con la rodilla trasera suavemente.', { w: R(10) }],
  ['Zancada reversa', 'Da un paso atrás y baja, regresa al inicio; es más suave para las rodillas y mejora el equilibrio.', {}],
  ['Zancada lateral', 'Da un paso largo al lado, flexiona esa rodilla con la cadera atrás y vuelve; 8 por lado.', {}],
  ['Zancada con giro de torso', 'Baja en zancada y gira el torso hacia la pierna de adelante con los brazos juntos al frente.', { rpe: 6 }],
  ['Zancada caminando con pausa de 2 segundos', 'Pausa 2 segundos abajo en cada zancada y empuja con control para el siguiente paso.', { w: R(8), rpe: 7 }]]);

fam('bulgara_f', { p: 'fisico', sub: 'fuerza', m: 'sentadilla_bulgara', t: ['fuerza', 'piernas', 'unilateral'], space: 'small', r0: 4, dr: 0.8, w: R(6, true), s: 3, rest: 75,
  pre: [CAL_F, 'Apoya el empeine trasero en un escalón o tronco firme de 25 a 35 cm; el pie de adelante queda a un paso largo.'], post: ['Sube empujando con el pie de adelante, sin saltar y con el tronco recto.'],
  cues: ['Rodilla delantera sobre el tobillo', 'Baja recto, no hacia adelante', 'Cadera nivelada'], mis: ['Pie delantero demasiado cerca', 'Rodilla que se mete hacia adentro'], qs: 'sentadilla búlgara peso corporal técnica' }, [
  ['Búlgara con apoyo de mano y rango corto', 'Sostente de una pared y baja solo un cuarto con control; 6 por lado.', {}],
  ['Búlgara con rango medio', 'Sin apoyo, baja hasta que el muslo esté casi paralelo al suelo y sube controlado.', {}],
  ['Búlgara con bajada de 3 segundos', 'Baja contando 3 segundos y sube en 1; 6 por lado, controlando el equilibrio.', {}],
  ['Búlgara con pausa de 2 segundos', 'Aguanta 2 segundos abajo y sube con firmeza; 6 por lado.', { rpe: 6 }],
  ['Búlgara con bajada de 4 segundos', 'Baja en 4 segundos, mantén la cadera nivelada y sube sin impulsar; 5 por lado.', { w: R(5, true), rpe: 7 }],
  ['Búlgara sosteniendo el balón al pecho', 'Sostén un balón contra el pecho para sumar equilibrio y control mientras bajas; 5 por lado.', { eq: ['balon'], w: R(5, true), rpe: 7 }]]);

fam('puente_f', { p: 'fisico', sub: 'fuerza', m: 'puente_gluteo', t: ['fuerza', 'gluteo', 'isquios', 'prevencion'], space: 'small', r0: 3, dr: 0.6, w: R(12), s: 3, rest: 45,
  pre: ['Acuéstate boca arriba con rodillas dobladas, talones a 25 cm de los glúteos y brazos al lado.'], post: ['Sube hasta formar una línea recta entre hombros, cadera y rodillas, sin arquear la espalda.'],
  cues: ['Aprieta los glúteos arriba', 'Costillas abajo', 'Empuja con los talones'], mis: ['Arquear la zona lumbar', 'Empujar con la punta de los pies'], qs: 'puente de glúteo ejercicios progresión' }, [
  ['Puente de glúteo a dos pies', 'Sube la cadera, aprieta 1 segundo arriba y baja lento; 12 repeticiones.', {}],
  ['Puente de glúteo con pausa de 3 segundos', 'Mantén 3 segundos arriba apretando los glúteos y baja en 2 segundos; 10 repeticiones.', { w: R(10) }],
  ['Marcha en puente', 'Con la cadera arriba, levanta una rodilla hacia el pecho y alterna sin dejar caer la cadera.', { w: R(10) }],
  ['Puente a un pie con apoyo de la otra rodilla', 'Cruza una pierna sobre el muslo contrario y sube con un solo pie; 8 por lado.', { w: R(8, true) }],
  ['Puente a un pie con pierna estirada', 'Estira una pierna al frente y empuja con el otro pie; 8 por lado sin que la cadera gire.', { w: R(8, true), rpe: 5 }],
  ['Puente con los pies sobre un escalón', 'Eleva los pies en un escalón bajo y sube la cadera; más rango y más trabajo de isquios.', { w: R(10), rpe: 5 }],
  ['Puente a un pie con pausa', 'Puente a un pie y mantén 3 segundos arriba; 6 por lado, cadera nivelada.', { w: R(6, true), rpe: 6 }],
  ['Puente con talones sobre el balón', 'Apoya los talones en un balón y sube la cadera sin que ruede; 8 repeticiones lentas.', { eq: ['balon'], w: R(8), rpe: 7 }]]);

fam('talones_f', { p: 'fisico', sub: 'fuerza', m: 'elevacion_talones', t: ['fuerza', 'gemelos', 'tobillo', 'prevencion'], space: 'small', r0: 3, dr: 0.8, w: R(15), s: 3, rest: 45,
  pre: ['Párate cerca de una pared o árbol para apoyar una mano; si tienes, usa un escalón para mayor recorrido.'], post: ['Sube y baja sin rebotar y con los tobillos alineados.'],
  cues: ['Sube lo más alto que puedas', 'Baja lento 3 segundos', 'Tobillos rectos'], mis: ['Rebotar abajo', 'Tobillos que se doblan hacia afuera'], qs: 'elevación de talones gemelos ejercicio fútbol' }, [
  ['Elevación de talones a dos pies', 'Sube a puntas y baja en 3 segundos; 15 repeticiones controladas.', {}],
  ['Elevación de talones con tempo lento', 'Sube en 2 segundos, aguanta 1 arriba y baja en 4; 12 repeticiones.', { w: R(12) }],
  ['Elevación de talones a un pie con apoyo', 'Con una mano en la pared, sube y baja con una sola pierna; 10 por lado.', { w: R(10, true) }],
  ['Elevación de talones a un pie sin apoyo', 'Haz lo mismo sin apoyar la mano; 10 por lado manteniendo el equilibrio.', { w: R(10, true) }],
  ['Elevación de talones en escalón con rango completo', 'Pisa con el metatarso en el escalón y baja el talón por debajo del escalón; 10 por lado.', { w: R(10, true), rpe: 6 }],
  ['Elevación de talones con pausa de 2 segundos', 'A un pie, sube, aguanta 2 segundos arriba y baja lento; 8 por lado.', { w: R(8, true), rpe: 7 }]]);

fam('flexion_f', { p: 'fisico', sub: 'fuerza', m: 'flexion', t: ['fuerza', 'pecho', 'brazos'], space: 'small', r0: 3, dr: 0.6, w: R(8), s: 3, rest: 60,
  pre: [CAL_F2, 'Coloca las manos al ancho de los hombros y mantén el cuerpo en línea recta de cabeza a talones.'], post: ['Aprieta abdomen y glúteos para que la espalda baja no se hunda.'],
  cues: ['Cuerpo en una sola línea', 'Codos a 45 grados', 'Pecho casi al suelo'], mis: ['Caderas caídas', 'Codos abiertos hacia los lados'], qs: 'flexiones progresión principiantes' }, [
  ['Flexión en la pared', 'De pie frente a la pared, inclina el cuerpo hacia ella y empuja; 12 repeticiones controladas.', { w: R(12) }],
  ['Flexión inclinada en un escalón alto', 'Manos sobre un escalón o banca de 40 cm y cuerpo recto; baja el pecho y empuja; 10 repeticiones.', { w: R(10) }],
  ['Flexión en rodillas', 'Apoyado en las rodillas con el cuerpo recto desde rodillas a cabeza; 10 repeticiones.', { w: R(10) }],
  ['Flexión en rodillas con bajada de 3 segundos', 'Baja contando 3 segundos y sube rápido; 8 repeticiones muy limpias.', { w: R(8) }],
  ['Flexión completa de pocas repeticiones', 'Haz flexiones completas de cuerpo recto; si tu técnica falla, regresa a rodillas; 5 por serie.', { w: R(5), rpe: 6 }],
  ['Flexión completa con tempo 3-1-1', 'Baja en 3 segundos, pausa 1 abajo, sube en 1; 5 repeticiones.', { w: R(5), rpe: 7 }],
  ['Flexión con pausa abajo de 2 segundos', 'Baja hasta casi tocar el suelo, pausa 2 segundos y sube; 5 repeticiones.', { w: R(5), rpe: 7 }],
  ['Flexión con toque de hombro', 'Sube y toca el hombro opuesto con una mano, alterna; 6 toques sin girar la cadera.', { w: R(6), rpe: 8, m: 'plancha_hombros' }]]);

fam('plancha_f', { p: 'fisico', sub: 'core', m: 'plancha', t: ['core', 'estabilidad', 'plancha'], space: 'small', r0: 3, dr: 0.6, w: T(20), s: 3, rest: 45,
  pre: ['Busca un suelo plano de pasto o piso y coloca los codos justo debajo de los hombros.'], post: ['Respira normal durante todo el tiempo; si la espalda baja se hunde, termina la serie.'],
  cues: ['Cuerpo recto como una tabla', 'Aprieta abdomen y glúteos', 'Cuello neutro'], mis: ['Caderas hundidas', 'Contener la respiración'], qs: 'plancha técnica progresión fútbol' }, [
  ['Plancha en rodillas sobre antebrazos', 'Apoya las rodillas y mantén la línea de rodillas a cabeza durante 20 segundos.', { w: T(20) }],
  ['Plancha sobre antebrazos de 20 segundos', 'Apoya antebrazos y puntas de pie; mantén cuerpo recto y glúteos firmes.', { w: T(20) }],
  ['Plancha sobre antebrazos de 30 segundos', 'Igual que la anterior, 30 segundos con respiración tranquila.', { w: T(30) }],
  ['Plancha sobre antebrazos de 40 segundos', 'Mantén 40 segundos sin dejar que las caderas caigan.', { w: T(40) }],
  ['Plancha alta con toque de hombro', 'En plancha alta, toca el hombro opuesto con una mano sin mover las caderas; 12 toques por serie.', { w: R(12), m: 'plancha_hombros', rpe: 5 }],
  ['Plancha lateral en rodillas', 'De lado sobre el antebrazo y las rodillas dobladas, eleva la cadera 15 segundos por lado.', { w: T(15), m: 'plancha_lateral' }],
  ['Plancha lateral completa', 'Apoya el antebrazo y el borde del pie, cuerpo recto de cabeza a pies, 20 segundos por lado.', { w: T(20), m: 'plancha_lateral', rpe: 6 }],
  ['Plancha con elevación alterna de pierna', 'En plancha sobre antebrazos, levanta una pierna 3 segundos sin girar la cadera y alterna.', { w: T(30), rpe: 7 }]]);

fam('trepador', { p: 'fisico', sub: 'core', m: 'mountain_climbers', t: ['core', 'cardio', 'hombros'], space: 'small', r0: 3, dr: 0.7, w: T(20), s: 3, rest: 45,
  pre: ['Colócate en plancha alta, manos bajo los hombros, cuerpo recto.'], post: ['Si se encorva la espalda, baja la velocidad.'],
  cues: ['Cadera baja y estable', 'Rodilla hacia el pecho', 'Hombros sobre las manos'], mis: ['Subir mucho la cadera', 'Saltar con los pies'], qs: 'mountain climbers técnica' }, [
  ['Trepador muy lento', 'Lleva una rodilla al pecho y regresa, 1 segundo por movimiento; 20 segundos.', { w: T(20), sp: 0.5 }],
  ['Trepador lento con pausa', 'Rodilla al pecho y 1 segundo de pausa antes de regresar; 20 segundos.', { w: T(20), sp: 0.6 }],
  ['Trepador a ritmo medio', 'Alterna rodillas con ritmo constante y cadera quieta; 20 segundos.', { w: T(20) }],
  ['Trepador cruzado', 'Lleva la rodilla hacia el codo opuesto y alterna; 20 segundos controlados.', { w: T(20) }],
  ['Trepador con ritmo rápido de 15 segundos', 'Aumenta la velocidad conservando la cadera estable; 15 segundos y descanso largo.', { w: T(15), rpe: 7, rest: 60 }],
  ['Trepador por intervalos 10 lento y 10 rápido', 'Alterna 10 segundos lentos con 10 rápidos sin perder la forma; una serie de 30 segundos.', { w: T(30), rpe: 7, rest: 60 }]]);

fam('pared_isom', { p: 'fisico', sub: 'fuerza', m: 'sentadilla_pared', t: ['fuerza', 'isometrico', 'piernas'], space: 'small', r0: 3, dr: 0.7, w: T(20), s: 3, rest: 60,
  pre: ['Apoya la espalda contra una pared firme, pies a 50 cm de la pared y al ancho de hombros.'], post: ['Respira con calma; si te tiemblan las piernas mucho, sube un poco y descansa.'],
  cues: ['Espalda pegada a la pared', 'Rodillas sobre los tobillos', 'Respira sin parar'], mis: ['Rodillas demasiado adelante', 'Aguantar la respiración'], qs: 'sentadilla isométrica pared wall sit' }, [
  ['Sentadilla isométrica en pared a 20 segundos', 'Baja hasta que los muslos casi queden paralelos al suelo y mantén 20 segundos.', { w: T(20) }],
  ['Sentadilla isométrica en pared a 30 segundos', 'Mantén 30 segundos con respiración tranquila.', { w: T(30) }],
  ['Sentadilla isométrica en pared a 40 segundos', 'Mantén 40 segundos con rodillas sobre los tobillos.', { w: T(40) }],
  ['Pared isométrica con balón entre rodillas', 'Aprieta un balón entre las rodillas durante 30 segundos mientras mantienes la posición.', { eq: ['balon'], w: T(30), rpe: 5 }],
  ['Pared isométrica con brazos al frente', 'Estira los brazos hacia adelante mientras mantienes la posición 30 segundos.', { w: T(30), rpe: 5 }],
  ['Pared isométrica a un pie', 'Con un pie levantado, mantén 15 segundos por pierna con la espalda apoyada.', { w: T(15), rpe: 7 }]]);

// ----- Core -----
fam('deadbug_f', { p: 'fisico', sub: 'core', m: 'dead_bug', t: ['core', 'estabilidad', 'lumbar'], space: 'small', r0: 2, dr: 0.7, w: R(8, true), s: 3, rest: 45,
  pre: ['Acuéstate boca arriba con los brazos al cielo y las rodillas dobladas a 90 grados sobre la cadera.'], post: ['Mantén la espalda baja pegada al suelo todo el ejercicio.'],
  cues: ['Espalda baja pegada al suelo', 'Movimientos lentos', 'Respira al extender'], mis: ['Despegar la espalda baja', 'Ir muy rápido'], qs: 'dead bug ejercicio core técnica' }, [
  ['Dead bug solo con brazos', 'Baja un brazo hacia atrás sin mover las piernas y alterna; 8 por lado.', {}],
  ['Dead bug solo con piernas', 'Estira una pierna hacia el suelo sin tocarlo y alterna; 8 por lado.', {}],
  ['Dead bug brazo y pierna contrarios', 'Extiende brazo derecho y pierna izquierda a la vez; vuelve y cambia; 8 por lado.', {}],
  ['Dead bug lento de 4 segundos', 'Extiende en 4 segundos y vuelve en 4, sin despegar la espalda; 6 por lado.', { w: R(6, true) }],
  ['Dead bug con balón entre mano y rodilla', 'Sostén un balón entre la mano derecha y la rodilla izquierda y cambia con control.', { eq: ['balon'], w: R(6, true), rpe: 5 }],
  ['Dead bug con pausa de 3 segundos', 'Pausa 3 segundos extendido, sin dejar que se arquee la espalda; 6 por lado.', { w: R(6, true), rpe: 6 }]]);

fam('birddog_f', { p: 'fisico', sub: 'core', m: 'bird_dog', t: ['core', 'estabilidad', 'gluteo', 'lumbar'], space: 'small', r0: 2, dr: 0.7, w: R(8, true), s: 3, rest: 45,
  pre: ['Ponte en cuatro apoyos con manos bajo los hombros y rodillas bajo las caderas, espalda neutra.'], post: ['La cadera queda nivelada; imagina un vaso de agua sobre tu espalda.'],
  cues: ['Cadera nivelada', 'Estira largo, no alto', 'Cuello alineado'], mis: ['Girar la cadera', 'Subir la pierna demasiado'], qs: 'bird dog ejercicio core técnica' }, [
  ['Bird-dog solo con brazos', 'Extiende un brazo adelante, mantén 2 segundos y alterna; 8 por lado.', {}],
  ['Bird-dog solo con piernas', 'Extiende una pierna atrás a la altura de la cadera y alterna; 8 por lado.', {}],
  ['Bird-dog brazo y pierna contrarios', 'Extiende brazo y pierna opuestos, mantén 3 segundos y alterna; 8 por lado.', {}],
  ['Bird-dog con codo a rodilla', 'Extiende y luego junta codo y rodilla bajo el cuerpo, redondeando suave; 8 por lado.', {}],
  ['Bird-dog con pausa de 5 segundos', 'Sostén 5 segundos extendido sin mover la cadera; 6 por lado.', { w: R(6, true), rpe: 5 }],
  ['Bird-dog con rodillas elevadas 3 centímetros', 'Levanta las rodillas 3 cm del suelo mientras alternas brazos; 6 por lado.', { w: R(6, true), rpe: 6 }]]);

fam('core_rot', { p: 'fisico', sub: 'core', m: 'dead_bug', t: ['core', 'oblicuos', 'rotacion'], space: 'small', r0: 3, dr: 0.7, w: R(12), s: 3, rest: 45,
  pre: ['Busca un tapete o pasto seco y suave; el cuello siempre relajado.'], post: ['Controla el movimiento y evita tirar del cuello con las manos.'],
  cues: ['Gira desde el tronco', 'Movimiento controlado', 'Respira constante'], mis: ['Jalar el cuello', 'Mover rápido sin control'], qs: 'ejercicios de core oblicuos sin peso' }, [
  ['Toques alternos de talón acostado', 'Acostado con rodillas dobladas, estira lateralmente el brazo para tocar el talón y alterna; 12 por lado.', { w: R(12, true) }],
  ['Bicicleta abdominal lenta', 'Lleva el codo hacia la rodilla opuesta con control en 2 segundos y alterna; 10 por lado.', { w: R(10, true) }],
  ['Giro ruso sin carga', 'Sentado con los pies en el suelo y torso inclinado, gira el tronco de lado a lado; 12 por lado.', { w: R(12, true) }],
  ['Barquito (hollow) de 15 segundos', 'Acostado, levanta hombros y piernas un poco con la espalda baja pegada; 15 segundos.', { w: T(15), rpe: 5 }],
  ['Giro ruso con pies levantados', 'Eleva los pies 10 cm y gira el tronco con control; 10 por lado.', { w: R(10, true), rpe: 6 }],
  ['Tabla con giro lateral de cadera', 'En plancha sobre antebrazos, gira la cadera hacia un lado y regresa; 8 por lado.', { w: R(8, true), rpe: 6 }]]);

fam('lumbar_f', { p: 'fisico', sub: 'core', m: 'bird_dog', t: ['core', 'lumbar', 'espalda', 'prevencion'], space: 'small', r0: 2, dr: 0.7, w: R(10), s: 3, rest: 45,
  pre: ['Acuéstate boca abajo sobre un tapete o pasto, con la frente apoyada y los brazos al lado o extendidos.'], post: ['Eleva solo lo que puedas sin dolor; si sientes molestia lumbar, detente.'],
  cues: ['Sube con los glúteos y la espalda', 'Cuello neutro', 'Movimiento lento'], mis: ['Levantar la cabeza demasiado', 'Hacer fuerza con el cuello'], qs: 'ejercicios de espalda baja superman fútbol' }, [
  ['Superman estático de 10 segundos', 'Eleva pecho y piernas 5 cm del suelo, mantén 10 segundos y baja suave.', { w: T(10) }],
  ['Superman alterno brazo y pierna', 'Levanta brazo derecho y pierna izquierda, alterna con control; 10 repeticiones.', {}],
  ['Cobra suave con manos en el suelo', 'Empuja suavemente con las manos y eleva el pecho sin estirar los codos; 8 repeticiones.', { w: R(8) }],
  ['Superman con pausa de 5 segundos', 'Mantén 5 segundos arriba, aprieta glúteos y baja lento; 8 repeticiones.', { w: R(8), rpe: 5 }],
  ['Natación acostado en el suelo', 'Aletea brazos y piernas alternados con movimientos cortos; 20 segundos.', { w: T(20), rpe: 5 }]]);

fam('stepup_f', { p: 'fisico', sub: 'fuerza', m: 'sentadilla_bulgara', t: ['fuerza', 'piernas', 'unilateral', 'escalon'], space: 'small', r0: 3, dr: 0.7, w: R(8, true), s: 3, rest: 60,
  pre: [CAL_F, 'Usa un escalón estable de 20 a 30 cm; pisa siempre con toda la planta del pie.'], post: ['Baja sin caer; el pie de abajo toca suave.'],
  cues: ['Pie completo sobre el escalón', 'Sube con la pierna de arriba', 'Baja lento'], mis: ['Empujar con el pie de abajo', 'Inclinar el tronco'], qs: 'step up escalón ejercicio piernas fútbol' }, [
  ['Subida al escalón lenta', 'Sube a un escalón de 20 cm empujando con la pierna de arriba y baja con control; 8 por lado.', {}],
  ['Subida al escalón con rodilla arriba', 'Al subir, lleva la otra rodilla hacia adelante y arriba y mantén 1 segundo.', {}],
  ['Subida con bajada de 3 segundos', 'Sube en 1 y baja en 3 segundos tocando el suelo con el talón; 8 por lado.', {}],
  ['Subida a escalón de 30 centímetros', 'Usa un escalón un poco más alto, con el torso erguido y empuje constante; 8 por lado.', { rpe: 5 }],
  ['Subida lateral al escalón', 'De lado al escalón, sube y baja del mismo lado con control; 8 por lado.', { rpe: 5 }],
  ['Subida con pausa arriba de 2 segundos', 'Sube, mantén 2 segundos en un pie arriba y baja lento; 6 por lado.', { w: R(6, true), rpe: 6 }]]);

fam('pistol_f', { p: 'fisico', sub: 'fuerza', m: 'sentadilla', t: ['fuerza', 'piernas', 'unilateral', 'equilibrio'], space: 'small', r0: 4, dr: 0.7, w: R(6, true), s: 3, rest: 75,
  pre: [CAL_F, 'Ten una pared, árbol o poste firme cerca para apoyarte si lo necesitas.'], post: ['Baja con control; si la rodilla se mete hacia adentro, sube y reduce el rango.'],
  cues: ['Rodilla sobre el pie', 'Pecho alto', 'Baja solo hasta donde controles'], mis: ['Dejarse caer', 'Pie que se levanta del suelo'], qs: 'sentadilla a una pierna progresión asistida' }, [
  ['Sentadilla a una pierna sentándote en un banco', 'Baja con una pierna hasta sentarte en un escalón y sube con esa misma pierna; 6 por lado.', {}],
  ['Sentadilla a una pierna con apoyo de pared', 'Apoya una mano en la pared y baja a rango medio con una pierna; 6 por lado.', {}],
  ['Sentadilla a una pierna con rango corto', 'Sin apoyo, baja 20 cm con una pierna y sube, pie libre al frente; 6 por lado.', {}],
  ['Sentadilla a una pierna con tempo de 3 segundos', 'Baja en 3 segundos hasta rango medio y sube con control; 5 por lado.', { w: R(5, true), rpe: 6 }],
  ['Sentadilla a una pierna con rango casi completo', 'Baja lo máximo que puedas con técnica y sube con ayuda de una mano si es necesario; 5 por lado.', { w: R(5, true), rpe: 7 }],
  ['Sentadilla a una pierna con pausa de 2 segundos', 'Baja a rango medio, pausa 2 segundos y sube sin apoyo; 4 por lado.', { w: R(4, true), rpe: 7 }]]);

// ===================== FÍSICO: PREVENCIÓN =====================
fam('nordico_r', { p: 'fisico', sub: 'prevencion', m: 'nordic', t: ['prevencion', 'isquios', 'rodilla'], space: 'small', r0: 3, dr: 0.8, w: R(5), s: 3, rest: 75,
  pre: ['Arrodíllate en pasto blando; pide a un adulto que sujete tus tobillos o engánchalos bajo un mueble firme y estable.'], post: ['Baja controlando con isquios y glúteos; al final amortigua con las manos sin quedarte tirado.'],
  cues: ['Cuerpo recto de rodillas a cabeza', 'Cadera extendida', 'Baja lo más lento que puedas'], mis: ['Doblarse por la cadera', 'Caer de golpe'], qs: 'nórdico regresivo isquiotibiales prevención' }, [
  ['Puente de isquios deslizando talones', 'Acostado sobre una toalla en piso techado, desliza los talones hacia afuera y regresa; 8 repeticiones.', { w: R(8), rpe: 3 }],
  ['Nórdico isométrico de 10 grados', 'Inclínate hacia adelante solo 10 grados y mantén 5 segundos, cuerpo recto; 5 repeticiones.', { w: R(5) }],
  ['Nórdico bajada de 2 segundos con manos listas', 'Baja inclinándote hacia adelante en 2 segundos y amortigua con las manos; sube con empuje de los brazos.', { w: R(5) }],
  ['Nórdico bajada de 3 segundos', 'Baja en 3 segundos hasta donde controles y amortigua con las manos; 5 repeticiones.', { w: R(5) }],
  ['Nórdico bajada de 4 segundos', 'Baja en 4 segundos, cuerpo recto, y amortigua suave; 4 repeticiones.', { w: R(4), rpe: 7 }],
  ['Nórdico bajada de 5 segundos con ayuda mínima', 'Baja lo más lento posible (5 segundos) y empuja poco con las manos al subir; 4 repeticiones.', { w: R(4), rpe: 8 }]]);

fam('copenhague_s', { p: 'fisico', sub: 'prevencion', m: 'copenhague', t: ['prevencion', 'aductores', 'ingle', 'core'], space: 'small', r0: 3, dr: 0.8, w: T(15), s: 3, rest: 60,
  pre: ['Prepara un escalón o banca estable de 30 a 40 cm y un pasto o tapete suave debajo.'], post: ['Si sientes dolor en la ingle, detén el ejercicio y baja la dificultad.'],
  cues: ['Cuerpo alineado', 'Cadera arriba', 'Respira suave'], mis: ['Cadera caída', 'Rodilla de apoyo que se tuerce'], qs: 'copenhagen plank aductores prevención fútbol' }, [
  ['Aductores: apretar el balón entre rodillas', 'Acostado, aprieta un balón entre las rodillas 5 segundos y suelta; 10 repeticiones.', { eq: ['balon'], w: R(10), rpe: 3 }],
  ['Puente con balón entre rodillas', 'Sube en puente con el balón apretado entre las rodillas y baja lento; 10 repeticiones.', { eq: ['balon'], w: R(10), rpe: 4 }],
  ['Copenhague corto con rodilla apoyada', 'De lado, antebrazo en el suelo, apoya la rodilla de arriba sobre el escalón y eleva la cadera 15 segundos por lado.', { w: T(15) }],
  ['Copenhague con pie sobre el escalón, 15 segundos', 'Apoya el borde interno del pie sobre el escalón y eleva la cadera; 15 segundos por lado.', { w: T(15) }],
  ['Copenhague con pie sobre el escalón, 20 segundos', 'Igual con 20 segundos por lado, cuerpo alineado y respirando.', { w: T(20), rpe: 6 }],
  ['Copenhague con subidas de cadera', 'Desde la posición, baja la cadera 10 cm y sube; 6 repeticiones por lado con control.', { w: R(6, true), rpe: 7 }]]);

fam('unipodal', { p: 'fisico', sub: 'prevencion', m: 'equilibrio_unipodal', t: ['prevencion', 'equilibrio', 'tobillo', 'propiocepcion'], space: 'small', r0: 2, dr: 0.5, w: T(20), s: 3, rest: 30,
  pre: ['Párate descalzo en un sitio firme; si te falta confianza, ten una pared o árbol cerca.'], post: ['Cambia de pierna y compara cuál es más difícil: esa necesita más práctica.'],
  cues: ['Mira un punto fijo', 'Cadera nivelada', 'Rodilla suave'], mis: ['Bloquear la rodilla', 'Mover mucho los brazos'], qs: 'equilibrio a una pierna ejercicios fútbol prevención' }, [
  ['Equilibrio a un pie con ojos abiertos, 20 segundos', 'Levanta un pie y mantén el equilibrio 20 segundos por lado con rodilla suave.', { w: T(20) }],
  ['Equilibrio a un pie con ojos abiertos, 30 segundos', 'Igual, 30 segundos por lado con brazos libres.', { w: T(30) }],
  ['Equilibrio a un pie con brazos cruzados', 'Cruza los brazos sobre el pecho y mantén 30 segundos por lado.', { w: T(30) }],
  ['Equilibrio a un pie con giros de cabeza', 'Mueve la cabeza lento a derecha e izquierda mientras mantienes 20 segundos por lado.', { w: T(20) }],
  ['Equilibrio a un pie sobre una toalla doblada', 'Pisa una toalla doblada (superficie inestable) y mantén 20 segundos por lado.', { w: T(20), rpe: 4 }],
  ['Equilibrio a un pie con ojos cerrados, 10 segundos', 'Cierra los ojos solo si tienes pared cerca; 10 segundos por lado.', { w: T(10), rpe: 5 }],
  ['Equilibrio con toques a marcas como un reloj', 'Con el pie libre toca marcas en el suelo a las 12, 3 y 9 mientras apoyas el otro pie; 6 por lado.', { w: R(6, true), rpe: 5 }],
  ['Equilibrio a un pie con ojos cerrados, 20 segundos', 'Con pared cerca por seguridad, mantén 20 segundos por lado con ojos cerrados.', { w: T(20), rpe: 6 }]]);

fam('equilibrio_balon', { p: 'fisico', sub: 'prevencion', m: 'equilibrio_unipodal', t: ['prevencion', 'equilibrio', 'balon', 'coordinacion'], eq: ['balon'], space: 'small', r0: 3, dr: 0.6, w: T(30), s: 3, rest: 30,
  pre: ['Busca pasto parejo o piso firme y ten el balón a mano.'], post: ['Cambia de pie de apoyo en cada serie.'],
  cues: ['Mantén la mirada alta', 'Rodilla de apoyo suave', 'Tronco tranquilo'], mis: ['Mirar solo el balón', 'Apoyar la rodilla rígida'], qs: 'equilibrio con balón a un pie ejercicio' }, [
  ['Equilibrio a un pie pasando el balón alrededor de la cintura', 'Apoya un pie y pasa el balón de mano a mano alrededor de la cintura durante 30 segundos.', {}],
  ['Equilibrio a un pie rebotando el balón con las manos', 'Rebota el balón en el suelo y atrápalo mientras mantienes un pie; 30 segundos.', {}],
  ['Equilibrio a un pie con toques de suela', 'Toca el balón alternando la suela del pie libre sobre el balón en el suelo, apoyado en el otro pie.', {}],
  ['Equilibrio a un pie lanzando el balón al aire', 'Lanza el balón 30 cm hacia arriba y atrápalo sin mover el pie de apoyo; 30 segundos.', { rpe: 5 }],
  ['Equilibrio a un pie con pase a la pared', 'Pásale el balón a la pared con la mano y recíbelo sin cambiar de pie; 20 pases.', { eq: ['balon', 'pared'], w: R(20), rpe: 5 }],
  ['Equilibrio a un pie con toques de interior', 'Mantén el apoyo con un pie y toca el balón con el interior del otro hacia un lado y otro; 20 segundos.', { w: T(20), rpe: 6 }]]);

fam('fifa_banco_f', { p: 'fisico', sub: 'prevencion', m: 'plancha', t: ['prevencion', 'core', 'plancha', 'fifa11'], space: 'small', r0: 3, dr: 0.7, w: T(20), s: 3, rest: 45,
  pre: ['Estilo FIFA 11+ (banco frontal): busca un suelo plano y apoya codos justo bajo los hombros.'], post: ['Mantén la cadera alineada; si se hunde, termina la serie.'],
  cues: ['Cuerpo recto', 'Abdomen firme', 'Respira normal'], mis: ['Caderas caídas', 'Subir la cadera como pirámide'], qs: 'FIFA 11+ banco frontal plancha' }, [
  ['FIFA 11+ banco frontal: 20 segundos', 'Mantén la plancha frontal sobre antebrazos 20 segundos con cuerpo en línea.', { w: T(20) }],
  ['FIFA 11+ banco frontal: 30 segundos', 'Mantén 30 segundos con respiración tranquila.', { w: T(30) }],
  ['FIFA 11+ banco frontal alternando pierna', 'Levanta una pierna 2 segundos y alterna; 6 por pierna sin girar la cadera.', { w: R(6, true), rpe: 5 }],
  ['FIFA 11+ banco frontal con rodilla al codo', 'En plancha, lleva una rodilla al codo del mismo lado, alterna con control; 6 por lado.', { w: R(6, true), rpe: 6 }],
  ['FIFA 11+ banco frontal de 40 segundos', 'Mantén 40 segundos sin dejar caer la cadera.', { w: T(40), rpe: 7 }]]);

fam('fifa_banco_lat', { p: 'fisico', sub: 'prevencion', m: 'plancha_lateral', t: ['prevencion', 'core', 'oblicuos', 'fifa11'], space: 'small', r0: 3, dr: 0.7, w: T(15), s: 3, rest: 45,
  pre: ['Estilo FIFA 11+ (banco lateral): acuéstate de lado sobre un antebrazo con el codo bajo el hombro.'], post: ['Cambia de lado y descansa igual tiempo.'],
  cues: ['Cadera alta', 'Hombro estable', 'Cuerpo en una línea'], mis: ['Cadera caída', 'Hombro encogido'], qs: 'FIFA 11+ banco lateral plancha lateral' }, [
  ['FIFA 11+ banco lateral en rodillas: 15 segundos', 'Con las rodillas dobladas, eleva la cadera y mantén 15 segundos por lado.', { w: T(15) }],
  ['FIFA 11+ banco lateral con pies apoyados: 15 segundos', 'Piernas estiradas y pies apilados, mantén 15 segundos por lado.', { w: T(15) }],
  ['FIFA 11+ banco lateral con subidas de cadera', 'Baja la cadera 10 cm sin tocar el suelo y sube; 8 por lado.', { w: R(8, true), rpe: 5 }],
  ['FIFA 11+ banco lateral con pierna levantada', 'Levanta la pierna de arriba 2 segundos y baja; 6 por lado.', { w: R(6, true), rpe: 6 }],
  ['FIFA 11+ banco lateral de 25 segundos', 'Mantén 25 segundos por lado con respiración normal.', { w: T(25), rpe: 7 }]]);

fam('fifa_saltos', { p: 'fisico', sub: 'prevencion', m: 'aterrizaje_controlado', t: ['prevencion', 'pliometria', 'rodilla', 'fifa11'], space: 'small', imp: 2, r0: 3, dr: 0.7, w: R(8), s: 2, rest: 45, c: 8,
  pre: ['Estilo FIFA 11+ (saltos controlados): usa un suelo firme y parejo; foco en rodillas alineadas.'], post: [AT],
  cues: ['Rodillas sobre los pies', 'Aterriza en silencio', 'Cadera atrás'], mis: ['Rodillas hacia adentro', 'Caer con las piernas rectas'], qs: 'FIFA 11+ saltos controlados prevención' }, [
  ['FIFA 11+ salto vertical con aterrizaje suave', 'Salta a media altura, cae con las rodillas flexionadas y para 2 segundos; 8 repeticiones.', { rpe: 3 }],
  ['FIFA 11+ salto lateral sobre una línea', 'Salta de lado a lado sobre una línea con pies juntos, aterrizando suave; 8 repeticiones.', {}],
  ['FIFA 11+ salto adelante y atrás sobre una línea', 'Salta hacia delante y hacia atrás sobre la línea con rodillas alineadas; 8 repeticiones.', {}],
  ['FIFA 11+ salto en zigzag', 'Salta en diagonal hacia adelante alternando izquierda y derecha; 8 saltos con parada breve.', {}],
  ['FIFA 11+ salto de rodillas a pecho suave', 'Salta subiendo las rodillas un poco y cae silencioso; 6 repeticiones.', { w: R(6), c: 6, m: 'tuck_jump_suave', rpe: 5 }],
  ['FIFA 11+ salto con giro de 90 grados', 'Salta con un cuarto de vuelta y cae estable sin mover los pies; 8 saltos alternando el sentido.', { rpe: 6 }]]);

fam('fifa_correr', { p: 'fisico', sub: 'prevencion', m: 'trote', t: ['prevencion', 'movilidad', 'calentamiento', 'fifa11'], space: 'large', imp: 1, r0: 2, dr: 0.5, w: R(4), s: 2, rest: 30, c: 40,
  pre: ['Estilo FIFA 11+ (carreras): marca una línea de 15 m y calienta con trote suave.'], post: ['Termina con 20 segundos de caminata y respiración profunda.'],
  cues: ['Rodillas alineadas', 'Movimientos fluidos', 'Pisa suave'], mis: ['Perder el control de las rodillas', 'Ir demasiado rápido'], qs: 'FIFA 11+ parte 1 carreras' }, [
  ['FIFA 11+ trote ida y vuelta de 15 metros', 'Trota 15 m, regresa caminando y repite; ritmo suave y respirando fácil.', {}],
  ['FIFA 11+ trote con cadera hacia afuera', 'Cada 3 pasos, gira la cadera hacia afuera abriendo la rodilla, y sigue trotando 15 m.', {}],
  ['FIFA 11+ trote con cadera hacia adentro', 'Cada 3 pasos, gira la cadera hacia adentro cerrando la rodilla, 15 m de recorrido.', {}],
  ['FIFA 11+ trote con pasos laterales cruzados', 'Avanza lateral cruzando un pie por delante y por detrás con ritmo suave.', {}],
  ['FIFA 11+ trote con aceleraciones cortas', 'Trota 10 m y acelera 5 m al 75%, frenando con control.', { rpe: 5 }],
  ['FIFA 11+ trote con giros y paso atrás', 'Trota, gira en un paso y vuelve en retroceso unos metros; alterna el lado.', { rpe: 5 }]]);

fam('tobillo_prop', { p: 'fisico', sub: 'prevencion', m: 'equilibrio_unipodal', t: ['prevencion', 'tobillo', 'propiocepcion', 'esguince'], space: 'small', r0: 2, dr: 0.7, w: T(30), s: 3, rest: 30,
  pre: ['Quítate los zapatos y busca un suelo seguro con una pared al alcance.'], post: ['Haz ambos tobillos: el menos estable necesita más práctica.'],
  cues: ['Tobillo firme', 'Mirada al frente', 'Movimientos lentos'], mis: ['Dejar caer el pie hacia adentro', 'Ir demasiado rápido'], qs: 'ejercicios de tobillo propiocepción fútbol' }, [
  ['Tobillo: alfabeto con el pie en el aire', 'Sentado, dibuja las letras del abecedario con el pie sin mover la pierna; 1 vuelta por pie.', { w: R(26), rpe: 1 }],
  ['Tobillo: equilibrio en media punta', 'De pie, sube a la punta de los pies y mantén el equilibrio 20 segundos.', { w: T(20) }],
  ['Tobillo: equilibrio a un pie de talón a punta', 'En un pie, mueve el cuerpo de talón a punta lento; 10 por lado.', { w: R(10, true) }],
  ['Tobillo: alcance a tres direcciones', 'Apoya un pie y con el otro toca marcas al frente, a un lado y atrás; 5 por lado.', { w: R(5, true), rpe: 4 }],
  ['Tobillo: saltitos suaves en el sitio a un pie', 'Con una mano en la pared, haz 10 saltitos suaves sobre un pie, cayendo en la punta; 10 por lado.', { w: R(10, true), imp: 1, c: 20, rpe: 5 }]]);

fam('valgo_ctrl', { p: 'fisico', sub: 'prevencion', m: 'sentadilla', t: ['prevencion', 'rodilla', 'control_motor', 'ligamento'], space: 'small', r0: 3, dr: 0.7, w: R(8), s: 3, rest: 45,
  pre: ['Colócate frente a un espejo o pídele a alguien que mire tus rodillas; dibuja una línea en el suelo para guiar la dirección.'], post: ['Si la rodilla se mete hacia adentro, baja menos y empuja las rodillas hacia afuera.'],
  cues: ['Rodilla hacia el segundo dedo', 'Empuja las rodillas hacia afuera', 'Cadera atrás'], mis: ['Rodillas que colapsan hacia adentro', 'Talones levantados'], qs: 'valgo de rodilla control ejercicios prevención' }, [
  ['Sentadilla frente al espejo con rodillas alineadas', 'Baja lento y comprueba que las rodillas siguen la dirección de los pies; 8 repeticiones.', {}],
  ['Sentadilla con empuje de rodillas hacia afuera', 'En cada bajada, abre las rodillas hacia afuera sin despegar los pies; 8 repeticiones.', {}],
  ['Sentadilla lateral con pasos pequeños', 'En media sentadilla, da 8 pasos laterales pequeños a cada lado sin que las rodillas colapsen.', { m: 'paso_lateral_banda', w: R(8, true) }],
  ['Zancada con control frente al espejo', 'Haz zancadas lentas mirando la rodilla delantera; que no se meta ni sobrepase el segundo dedo; 6 por lado.', { m: 'zancada_caminando', w: R(6, true) }],
  ['Salto suave con aterrizaje y revisión', 'Salta 8 veces suave, cayendo y revisando que las rodillas mantienen su línea; para 2 segundos en cada una.', { imp: 2, c: 8, m: 'aterrizaje_controlado', rpe: 5 }],
  ['Sentadilla a una pierna asistida con control de rodilla', 'Con apoyo de pared, baja poco con una pierna manteniendo la rodilla alineada; 5 por lado.', { w: R(5, true), rpe: 6 }]]);

// ===================== FÍSICO: RESISTENCIA =====================
fam('int_1515', { p: 'fisico', sub: 'resistencia', m: 'carrera_progresiva', t: ['resistencia', 'intervalos', 'aerobico'], space: 'large', imp: 1, r0: 4, dr: 0.6, w: T(180), s: 2, rest: 120, c: 40,
  pre: ['Calienta 5 minutos con trote suave y movilidad; cada bloque es 6 repeticiones de 15 segundos rápido y 15 segundos suave (caminando o trotando).'], post: ['Entre bloques camina 2 minutos y toma agua; cada bloque es esfuerzo sostenible, no al límite.'],
  cues: ['Respira por nariz y boca', 'Postura alta al correr', 'Controla el ritmo, no te agotes al principio'], mis: ['Salir muy rápido en las primeras repeticiones', 'Saltarse el calentamiento'], qs: 'intervalos 15-15 fútbol resistencia' }, [
  ['Intervalos 15-15: dos bloques de 4 repeticiones suaves', 'Alterna 15 segundos trote rápido (60%) y 15 segundos caminata, 4 repeticiones por bloque.', { w: T(120), rpe: 4 }],
  ['Intervalos 15-15: bloques de 6 al 70%', 'En cada bloque haz 6 repeticiones de 15 segundos al 70% y 15 segundos caminando.', {}],
  ['Intervalos 15-15: tres bloques al 75%', 'Tres bloques de 6 repeticiones al 75% con 90 segundos entre bloques.', { s: 3, rest: 90 }],
  ['Intervalos 15-15 con balón conducido', 'Conduce el balón con toques cortos durante los 15 segundos rápidos y para el balón en los 15 de descanso.', { eq: ['balon'], s: 3 }],
  ['Intervalos 15-15 con cambios de dirección', 'En cada intervalo rápido, corre 8 m, toca la marca y vuelve; en los 15 de descanso camina al inicio.', { s: 3 }],
  ['Intervalos 15-15 ida y vuelta de 20 metros', 'Corre 20 m ida y vuelta en 15 segundos al 80% y descansa 15; 6 repeticiones por bloque.', { s: 3, rpe: 7 }],
  ['Intervalos 15-15: tres bloques al 80%', 'Tres bloques de 6 repeticiones al 80% con 90 segundos de recuperación activa.', { s: 3, rpe: 7, rest: 90 }]]);

fam('int_3030', { p: 'fisico', sub: 'resistencia', m: 'carrera_progresiva', t: ['resistencia', 'intervalos', 'aerobico'], space: 'large', imp: 1, r0: 4, dr: 0.7, w: T(240), s: 2, rest: 120, c: 50,
  pre: ['Calienta 5 minutos con trote suave; cada bloque es 4 repeticiones de 30 segundos fuerte y 30 segundos suave.'], post: ['Camina 2 a 3 minutos entre bloques y toma agua.'],
  cues: ['Ritmo parejo', 'Respiración rítmica', 'Hombros relajados'], mis: ['Esfuerzo desigual entre repeticiones', 'Olvidarse de hidratarse'], qs: 'intervalos 30-30 fútbol resistencia' }, [
  ['Intervalos 30-30: dos bloques suaves al 60%', 'Alterna 30 segundos de trote al 60% y 30 de caminata; 4 repeticiones por bloque.', { rpe: 4 }],
  ['Intervalos 30-30 al 70%', 'Corre 30 segundos al 70% y camina 30; 4 repeticiones por bloque.', {}],
  ['Intervalos 30-30 con balón', 'Conduce el balón 30 segundos con ritmo medio y descansa caminando 30; 4 repeticiones.', { eq: ['balon'] }],
  ['Intervalos 30-30 al 75% en tres bloques', 'Tres bloques de 4 repeticiones al 75% con 2 minutos entre bloques.', { s: 3 }],
  ['Intervalos 30-30 con cambios de dirección', 'Dibuja un circuito en forma de 8 de 20 m y recórrelo 30 segundos rápido y 30 caminando.', { s: 3, rpe: 6 }],
  ['Intervalos 30-30 al 80% en tres bloques', 'Tres bloques de 4 repeticiones al 80% con 2 minutos de recuperación activa.', { s: 3, rpe: 7 }]]);

fam('trote_prog', { p: 'fisico', sub: 'resistencia', m: 'trote', t: ['resistencia', 'aerobico', 'continuo'], space: 'large', imp: 1, r0: 3, dr: 0.6, w: T(480), s: 1, rest: 0, c: 100,
  pre: ['Calienta con 3 minutos de caminata y movilidad; elige un circuito marcado en la finca.'], post: ['Termina con 3 minutos de caminata y estiramientos suaves.'],
  cues: ['Puedes hablar mientras trotas', 'Zancadas cortas y suaves', 'Mirada al frente'], mis: ['Empezar muy rápido', 'Encorvarse'], qs: 'trote continuo progresivo fútbol resistencia' }, [
  ['Trote continuo de 8 minutos muy suave', 'Mantén un ritmo en el que puedas conversar durante 8 minutos.', { w: T(480), c: 90 }],
  ['Trote continuo de 10 minutos', 'Mismo ritmo suave 10 minutos; si te cansas, camina 1 minuto y retoma.', { w: T(600), c: 100 }],
  ['Trote progresivo de 12 minutos', 'Aumenta un poco el ritmo cada 3 minutos, terminando cómodo pero más rápido.', { w: T(720), c: 110 }],
  ['Trote con cuatro aceleraciones de 10 segundos', 'Trota 10 minutos y cada 2 minutos acelera 10 segundos al 80%, recuperando trotando.', { w: T(600), c: 110, rpe: 5 }],
  ['Trote dos bloques de 8 minutos', 'Haz dos bloques de 8 minutos con 2 minutos de caminata entre ellos.', { w: T(480), s: 2, rest: 120, c: 70, rpe: 5 }],
  ['Trote progresivo de 15 minutos', 'Aumenta el ritmo cada 5 minutos, último tramo moderado y bien controlado.', { w: T(900), c: 140, rpe: 6 }]]);

fam('persecucion', { p: 'fisico', sub: 'resistencia', m: 'desmarque_carrera', t: ['resistencia', 'juego', 'velocidad', 'diversion'], space: 'large', imp: 1, r0: 4, dr: 0.6, w: T(30), s: 4, rest: 60, c: 30, pr: 1,
  pre: ['Delimita un área con botellas o prendas, de unos 20 x 15 metros; es un juego, diviértete.'], post: ['Recupera caminando y estira piernas suave al terminar.'],
  cues: ['Cabeza levantada', 'Cambios de ritmo', 'Respira constante'], mis: ['Correr en línea recta sin pensar', 'Frenar demasiado rápido sin cuidado'], qs: 'juegos de persecución fútbol resistencia niños' }, [
  ['Persecución al balón: patea largo y alcanza', 'Patea el balón largo y corre a alcanzarlo antes de que pare; vuelve caminando.', { eq: ['balon'], w: R(6), c: 24, imp: 2 }],
  ['Persecución con la sombra: pilla-pilla contigo mismo', 'Corre entre 4 marcas tocando cada una con la mano; mejora tu tiempo en cada serie.', { w: T(30) }],
  ['Pilla-pilla con un familiar en el área', 'Un familiar te persigue en el área; evítalo con cambios de dirección durante 30 segundos.', { w: T(30) }],
  ['Pilla-pilla con balón', 'Conduce el balón en el área mientras un familiar intenta tocarte; cambia el rol cada serie.', { eq: ['balon'], w: T(30), pr: 1 }],
  ['Carrera de relevos contra reloj', 'Compite contra tu mejor tiempo ida y vuelta 20 m, 4 veces, con descanso entre cada una.', { w: R(4), c: 30, imp: 2, rpe: 6 }],
  ['Juego del ladrón: robo de prendas', 'Trae 4 prendas desde 4 marcas de una en una a una meta, esquivando a un familiar defensor; cambia el rol.', { w: T(45), s: 3, rest: 75, rpe: 7 }]]);

fam('circuito_f', { p: 'fisico', sub: 'resistencia', m: 'burpee_suave', t: ['resistencia', 'circuito', 'fuerza', 'general'], space: 'medium', r0: 4, dr: 0.5, w: T(150), s: 3, rest: 90,
  pre: ['Calienta 5 minutos; prepara un espacio con 4 estaciones y un temporizador mental o de celular.'], post: ['Descansa 90 segundos entre rondas y cuida la técnica antes que la velocidad.'],
  cues: ['Técnica primero', 'Respira sin parar', 'Paso a paso'], mis: ['Perder la técnica por prisa', 'No descansar entre rondas'], qs: 'circuito peso corporal fútbol resistencia' }, [
  ['Circuito 1: sentadilla, plancha, talones, trepador', 'Cuatro estaciones de 30 segundos con 10 segundos para cambiar; 2 vueltas por ronda.', { w: T(150), s: 2 }],
  ['Circuito 2: zancadas, puente, flexión inclinada, dead bug', 'Cuatro estaciones de 30 segundos con 15 de cambio; técnica limpia.', { w: T(170), s: 2 }],
  ['Circuito 3: lazo, sentadilla, plancha, elevación de talones', 'Cuatro estaciones de 30 segundos (lazo suave, sin saltos altos) con 15 para cambiar; 2 rondas.', { eq: ['lazo'], w: T(180), s: 2, imp: 1, c: 40 }],
  ['Circuito 4: cinco estaciones de fuerza y core', 'Sentadilla, flexión, puente a un pie, plancha lateral y bird-dog, 30 segundos cada una; 2 rondas.', { w: T(200), s: 2 }],
  ['Circuito 5 con balón: toques, plancha, sentadilla y zancadas', 'Alterna 30 segundos de toques de suela con ejercicios de fuerza; 3 rondas.', { eq: ['balon'], w: T(180), s: 3 }],
  ['Circuito 6 de fútbol: conducción, sprint corto, core y equilibrio', 'Conduce 20 s, sprint 8 m, plancha 20 s y equilibrio 20 s; 3 rondas.', { eq: ['balon'], w: T(200), s: 3, rpe: 6, imp: 1, c: 30 }],
  ['Circuito 7: seis estaciones al 70%', 'Seis estaciones de 30 segundos (sentadilla, flexión, zancada, plancha, puente, trepador) con 15 de cambio; 2 rondas.', { w: T(270), s: 2, rpe: 6 }],
  ['Circuito 8: seis estaciones con tempo', 'Mismas estaciones con descenso lento de 3 segundos en cada repetición; 2 rondas con 90 s de descanso.', { w: T(270), s: 2, rpe: 7, rest: 90 }]]);

fam('fartlek', { p: 'fisico', sub: 'resistencia', m: 'carrera_progresiva', t: ['resistencia', 'fartlek', 'aerobico', 'juego'], space: 'large', imp: 1, r0: 3, dr: 0.8, w: T(480), s: 1, rest: 0, c: 90,
  pre: ['Elige un recorrido en la finca con 4 o 5 puntos de referencia (un árbol, un poste, una pared) y calienta 3 minutos.'], post: ['Termina caminando y bebe agua.'],
  cues: ['Juega con el ritmo', 'Respira controlado', 'Termina fresco'], mis: ['Acelerar demasiado desde el principio', 'No recuperar entre aceleraciones'], qs: 'fartlek explicación para jóvenes' }, [
  ['Fartlek suave de 8 minutos', 'Trota y acelera suave hasta el siguiente árbol, luego vuelve al trote; sin forzar.', { w: T(480) }],
  ['Fartlek de 10 minutos con cuatro aceleraciones', 'Trota 10 minutos y acelera al 75% en cuatro puntos de referencia.', { w: T(600), c: 100 }],
  ['Fartlek de 12 minutos con aceleraciones de 20 m', 'Cada 90 segundos acelera 20 metros al 80% y vuelve al trote.', { w: T(720), c: 110 }],
  ['Fartlek de 12 minutos con balón', 'Conduce el balón al trote y acelera con toques largos en los puntos de referencia.', { eq: ['balon'], w: T(720), c: 110, rpe: 6 }],
  ['Fartlek de 15 minutos al ritmo del juego', 'Combina trote, cambios de dirección y 6 aceleraciones de 10 m al 80%, como en un partido.', { w: T(900), c: 140, rpe: 7 }]]);

// ===================== MENTAL =====================
const M = (sub, m, t, extra = {}) => ({ p: 'mental', sub, m, t: ['mental', ...t], space: 'small', imp: 0, r0: 1, dr: 0.25, w: T(180), s: 1, rest: 0, ...extra });
const CUE_R = ['Respira por la nariz', 'Hombros sueltos', 'Sin prisa'];
const MIS_R = ['Respirar con el pecho y muy rápido', 'Forzar la respiración'];

fam('resp_cuadrada', M('respiracion', 'respiracion_sentado', ['respiracion', 'calma', 'pre_partido'], { cues: CUE_R, mis: MIS_R, qs: 'respiración cuadrada box breathing', disc: true,
  pre: ['Siéntate con la espalda recta, pies apoyados en el suelo y manos sobre las rodillas.'], post: ['Termina con una respiración normal y nota cómo se sienten el cuerpo y la mente.'] }), [
  ['Respiración cuadrada 4-4-4-4: tres ciclos', 'Inhala 4 segundos, sostén 4, exhala 4 y sostén 4 sin vacío; repite 3 ciclos.', { w: T(90) }],
  ['Respiración cuadrada 4-4-4-4: seis ciclos', 'Completa 6 ciclos de inhala-sostén-exhala-sostén contando 4 segundos cada fase.', { w: T(150) }],
  ['Respiración cuadrada con ojos cerrados', 'Cierra los ojos y realiza 6 ciclos; imagina un cuadrado que dibujas con la mirada.', { w: T(150) }],
  ['Respiración cuadrada de pie antes de entrar al campo', 'De pie, hombros sueltos, haz 4 ciclos de respiración cuadrada como parte de tu rutina antes de jugar.', { w: T(120) }],
  ['Respiración cuadrada con conteo y palabra clave', 'Haz 6 ciclos y al exhalar piensa tu palabra clave (calma, listo); termina con una sonrisa suave.', { w: T(180) }]]);

fam('resp_46', M('respiracion', 'respiracion_sentado', ['respiracion', 'calma', 'exhalacion_larga'], { cues: CUE_R, mis: MIS_R, qs: 'respiración 4-6 exhalación larga calma', disc: true,
  pre: ['Siéntate cómodo con la espalda recta y apoya una mano sobre el abdomen.'], post: ['Termina notando la pausa tranquila después de cada exhalación.'] }), [
  ['Respiración 4-6 sentado: dos minutos', 'Inhala por la nariz 4 segundos y exhala por la boca 6 segundos suave; repite durante 2 minutos.', { w: T(120) }],
  ['Respiración 4-6 acostado', 'Acostado boca arriba con las rodillas dobladas, repite inhalación de 4 y exhalación de 6 durante 3 minutos.', { w: T(180) }],
  ['Respiración 4-6 con mano en el abdomen', 'Siente el abdomen subir al inhalar y bajar al exhalar; 3 minutos con ritmo tranquilo.', { w: T(180) }],
  ['Respiración 4-6 caminando despacio', 'Camina lento coordinando 4 pasos al inhalar y 6 al exhalar durante 3 minutos.', { w: T(180), m: 'caminata' }],
  ['Respiración 4-6 durante el calentamiento', 'Mientras haces movilidad suave, sigue el ritmo 4-6 durante 3 minutos para llegar tranquilo al entrenamiento.', { w: T(180), m: 'caminata' }]]);

fam('resp_diafragma', M('respiracion', 'respiracion_sentado', ['respiracion', 'diafragma', 'relajacion'], { cues: ['El abdomen sube primero', 'Pecho casi quieto', 'Exhala despacio'], mis: ['Subir los hombros al inhalar', 'Respirar demasiado fuerte'], qs: 'respiración diafragmática cómo hacerla', disc: true,
  pre: ['Busca un lugar tranquilo y ponte cómodo; apoya una mano en el pecho y otra en el abdomen.'], post: ['Anota en una palabra cómo te sientes al terminar.'] }), [
  ['Respiración diafragmática con manos en pecho y abdomen', 'Inhala por la nariz dirigiendo el aire al abdomen sin mover el pecho; 5 respiraciones lentas, descansa y repite.', { w: T(150) }],
  ['Respiración diafragmática acostado con rodillas dobladas', 'Acuéstate y respira hacia el abdomen durante 4 minutos con ritmo cómodo.', { w: T(240) }],
  ['Respiración diafragmática sentado con la espalda recta', 'Sentado, haz 5 minutos de respiración abdominal con exhalaciones largas.', { w: T(300) }],
  ['Respiración diafragmática de pie', 'De pie, relajando hombros, respira hacia el abdomen durante 3 minutos; ideal antes de entrenar.', { w: T(180) }],
  ['Respiración diafragmática mientras trotas muy suave', 'Trota muy lento y respira profundo hacia el abdomen, sin acelerar; 4 minutos.', { w: T(240), m: 'trote' }]]);

fam('resp_suspiro', M('respiracion', 'respiracion_sentado', ['respiracion', 'calma', 'suspiro'], { cues: ['Dos entradas de aire cortas por la nariz', 'Exhala largo por la boca', 'Suéltate'], mis: ['Hacerlo muy rápido', 'Hiperventilar'], qs: 'suspiro fisiológico técnica', disc: true,
  pre: ['Párate o siéntate cómodo; hazlo suave, sin forzar.'], post: ['Después de cada ciclo, deja que tu respiración vuelva a su ritmo normal.'] }), [
  ['Suspiro fisiológico: tres ciclos', 'Inhala por la nariz, haz una segunda inhalación corta para llenar y exhala largo por la boca; 3 ciclos.', { w: T(60) }],
  ['Suspiro fisiológico: cinco ciclos', 'Repite 5 ciclos con pausa de 5 segundos entre cada uno.', { w: T(100) }],
  ['Suspiro fisiológico en el vestuario', 'Hazlo 3 veces antes de salir al campo para bajar la tensión; ojos suaves y hombros sueltos.', { w: T(60) }],
  ['Suspiro fisiológico entre series de ejercicio', 'Después de cada serie intensa, haz 2 ciclos para recuperar el ritmo y la calma.', { w: T(45) }]]);

fam('relaj_muscular', M('respiracion', 'respiracion_sentado', ['relajacion', 'tension', 'cuerpo'], { cues: ['Aprieta 5 segundos', 'Suelta y siente la diferencia', 'Respira mientras sueltas'], mis: ['Apretar con dolor', 'Aguantar la respiración'], qs: 'relajación muscular progresiva guía corta', disc: true,
  pre: ['Siéntate o acuéstate en un lugar tranquilo; aprieta cada zona 5 segundos y suéltala 10, sin dolor.'], post: ['Cierra con 3 respiraciones lentas notando el cuerpo flojo y tranquilo.'] }), [
  ['Relajación muscular: manos y antebrazos', 'Cierra los puños 5 segundos y suelta; repite 3 veces y siente la diferencia.', { w: T(120) }],
  ['Relajación muscular: brazos y hombros', 'Aprieta brazos y sube los hombros 5 segundos y suelta; 3 repeticiones.', { w: T(150) }],
  ['Relajación muscular: piernas y pies', 'Aprieta muslos, pantorrillas y dedos de los pies 5 segundos y suelta; 3 repeticiones por zona.', { w: T(180) }],
  ['Relajación muscular: cara y cuello', 'Arruga suavemente la cara 5 segundos y suelta, baja la mandíbula; 3 repeticiones.', { w: T(120) }],
  ['Relajación muscular de cuerpo completo en 8 minutos', 'Recorre manos, brazos, hombros, cara, abdomen, piernas y pies, apretando y soltando cada zona.', { w: T(480) }],
  ['Relajación muscular corta de 3 minutos antes de dormir', 'En la cama, aprieta y suelta piernas, abdomen y manos, y termina con respiración lenta.', { w: T(180) }]]);

fam('anclaje_54321', M('reset', 'respiracion_sentado', ['ansiedad', 'anclaje', 'presente', 'grounding'], { cues: ['Nombra en voz baja', 'Un sentido a la vez', 'Respira entre cada paso'], mis: ['Hacerlo con prisa', 'Sentirse mal por no sentirse mejor al instante'], qs: 'técnica 5-4-3-2-1 anclaje ansiedad', disc: true,
  pre: ['Busca un lugar donde estés seguro y cómodo; esto te ayuda a volver al presente.'], post: ['Termina con una respiración lenta y pregúntate: qué necesito ahora.'] }), [
  ['Anclaje 5-4-3-2-1 en casa', 'Nombra 5 cosas que ves, 4 que tocas, 3 que oyes, 2 que hueles y 1 que saboreas, con calma.', { w: T(150) }],
  ['Anclaje 5-4-3-2-1 en la cancha antes del calentamiento', 'En la cancha, repite los 5 sentidos mirando lo que te rodea: pasto, balón, aire, voces.', { w: T(150) }],
  ['Anclaje 5-4-3-2-1 en la banca', 'En la banca, haz la secuencia en silencio, enfocándote en el entorno y no en el marcador.', { w: T(120) }],
  ['Anclaje 5-4-3-2-1 versión silenciosa de 30 segundos', 'Reduce el ejercicio: 3 cosas que ves, 2 que oyes y 1 que sientes, para cuando necesites calmarte rápido.', { w: T(45) }]]);

fam('rutina_prepartido', M('enfoque', 'visualizacion_sentado', ['rutina', 'pre_partido', 'ansiedad', 'confianza'], { cues: ['Siempre el mismo orden', 'Tranquilo, no apurado', 'Una cosa a la vez'], mis: ['Saltarse pasos cuando estás nervioso', 'Cambiar la rutina el día del partido'], qs: 'rutina pre-partido futbolistas jóvenes ansiedad', disc: true,
  pre: ['Escribe tu rutina en un papel para repetirla igual cada partido; así tu mente sabe qué viene.'], post: ['Practica la rutina también en entrenamientos para que se vuelva automática.'] }), [
  ['Rutina la noche antes del partido', 'Prepara el equipo, hidratación y ropa, repasa tu plan en 3 frases y haz respiración 4-6 antes de dormir.', { w: T(300) }],
  ['Rutina de la mañana del partido', 'Desayuna algo que te caiga bien, estira 5 minutos, escucha música tranquila y repite tu palabra clave.', { w: T(420), m: 'caminata' }],
  ['Rutina una hora antes del partido', 'Revisa el equipo, camina 5 minutos, haz 3 suspiros fisiológicos y visualiza tu primer toque.', { w: T(420), m: 'caminata' }],
  ['Rutina 15 minutos antes de salir', 'Calienta, haz 4 ciclos de respiración cuadrada y repite una frase positiva.', { w: T(300) }],
  ['Rutina de 5 minutos justo antes del pitazo', 'Respira, ata tus botines con calma, toca el pasto y di tu palabra clave.', { w: T(240) }],
  ['Rutina de camino al partido', 'En el trayecto, respira 4-6, repasa 2 objetivos simples y piensa en disfrutar.', { w: T(240), m: 'caminata' }]]);

fam('palabra_clave', M('enfoque', 'visualizacion_sentado', ['palabra_clave', 'ancla', 'ansiedad', 'confianza'], { cues: ['Corta y tuya', 'Respira al decirla', 'Siempre la misma'], mis: ['Cambiarla cada día', 'Elegir una palabra negativa'], qs: 'palabra clave deportiva ancla mental', disc: true,
  pre: ['Escribe 3 palabras que te hagan sentir tranquilo y fuerte, por ejemplo calma, listo o confío.'], post: ['Repítela en voz baja cuando te sientas nervioso, sin forzarla.'] }), [
  ['Elegir tu palabra clave', 'De tu lista de 3 palabras, elige la que más te sirva y escríbela en tu cuaderno con un dibujo.', { w: T(180), m: 'escribir_diario' }],
  ['Unir la palabra clave a una respiración', 'Haz 5 respiraciones lentas y piensa la palabra en cada exhalación, tomando un gesto como apretar el pulgar.', { w: T(150) }],
  ['Usar la palabra clave después de un error', 'Tras un error en un entrenamiento, respira una vez, di tu palabra clave y pasa a la siguiente jugada.', { w: T(60), pr: 1, m: 'caminata' }],
  ['Usar la palabra clave en un momento de tensión', 'Cuando sientas nervios antes de un saque o un tiro importante, respira, di tu palabra y concéntrate en el siguiente toque.', { w: T(60), pr: 1, m: 'caminata' }]]);

// ----- Visualización -----
const VIS = (t, extra = {}) => M('visual', 'visualizacion_sentado', ['visualizacion', ...t], { cues: ['Usa todos los sentidos', 'Hazlo como si ocurriera ahora', 'Termina con un buen resultado'], mis: ['Distraerte con pensamientos', 'Imaginar solo el resultado, no el proceso'], disc: false, ...extra });
fam('vis_jugada', VIS(['jugada', 'tecnica'], { qs: 'visualización deportiva jugada fútbol', pre: ['Siéntate cómodo, cierra los ojos y haz 3 respiraciones lentas.'], post: ['Abre los ojos y anota en una frase qué viste y cómo te sentiste.'] }), [
  ['Visualizar un pase simple y limpio', 'Imagina recibir el balón, mirar a tu alrededor y dar un pase firme al pie de un compañero; repite 5 veces.', { w: T(150) }],
  ['Visualizar tu mejor jugada de ayer', 'Recuerda una jugada que te salió bien y revívela con detalle: el lugar, los sonidos, tu respiración.', { w: T(180) }],
  ['Visualizar una jugada típica de tu posición', 'Imagínate haciendo el movimiento más importante de tu posición, desde el desmarque hasta el pase o remate.', { w: T(180) }],
  ['Visualizar una jugada bajo presión', 'Imagina que un rival te presiona, tú escaneas, controlas y resuelves con calma; repite con distintos finales.', { w: T(210), pr: 1 }],
  ['Visualizar una jugada completa de ataque con remate', 'Imagina un ataque desde que recibes hasta el remate; ve cada paso a ritmo de juego.', { w: T(240), pr: 1 }],
  ['Visualizar cinco jugadas distintas en cinco minutos', 'Ensaya mentalmente cinco jugadas distintas (pase, control, regate, remate, defensa) con 1 minuto cada una.', { w: T(300), pr: 1 }]]);

fam('vis_partido', VIS(['partido', 'preparacion'], { qs: 'visualización partido de fútbol preparación mental', pre: ['Busca un lugar tranquilo, respira lento y cierra los ojos.'], post: ['Termina con 3 respiraciones y piensa en una cosa que harás bien mañana.'] }), [
  ['Visualizar los primeros cinco minutos de un partido', 'Imagina saludar, calentar y tus primeros tres toques con confianza.', { w: T(180) }],
  ['Visualizar la salida al campo', 'Imagina entrar al campo, escuchar el ambiente y respirar con calma; mira a tus compañeros.', { w: T(180) }],
  ['Visualizar tu primer toque', 'Imagina recibir el primer balón y controlarlo bien, repite 5 veces con distintos pases.', { w: T(150) }],
  ['Visualizar un partido completo en cinco minutos', 'Resume el partido en 5 escenas: inicio, una dificultad, una jugada buena, un error resuelto y el final.', { w: T(300), pr: 1 }],
  ['Visualizar un partido con imprevistos', 'Imagina un gol en contra, un árbitro que no ayuda y cómo respondes con respiración y una palabra clave.', { w: T(300), pr: 1 }],
  ['Visualizar un partido con ruido de tribuna', 'Pon sonidos de gente en tu cabeza y tu respiración tranquila; mantén tu foco en la pelota.', { w: T(300), pr: 1 }]]);

fam('vis_penal', VIS(['penal', 'presion'], { qs: 'visualización penal rutina futbolista', pre: ['Respira lento y recuerda que un penal es una rutina que puedes practicar.'], post: ['Escribe tu rutina en 3 pasos: respirar, elegir lado, golpear.'] }), [
  ['Visualizar un penal convertido', 'Imagina caminar al balón, respirar, elegir el lado y golpear con confianza viendo la red moverse.', { w: T(150) }],
  ['Visualizar tu rutina de penal paso a paso', 'Ensaya mentalmente: poner el balón, 3 pasos atrás, respirar, mirar el punto elegido y golpear.', { w: T(180) }],
  ['Visualizar un penal con ruido y presión', 'Imagina gente gritando y mantén tu rutina igual; repite 3 veces con distintos lados.', { w: T(210), pr: 1 }],
  ['Visualizar un penal fallado y cómo responder', 'Imagina que no entra, respiras, dices tu palabra clave y te preparas para la siguiente jugada.', { w: T(210), pr: 1 }],
  ['Visualizar y luego patear cinco penales reales', 'Visualiza 1 minuto y luego patea 5 penales al arco con tu rutina completa, sin importar el resultado.', { w: T(300), eq: ['balon', 'arco'], pr: 1, m: 'penal' }]]);

fam('vis_error_reset', VIS(['error', 'reset', 'recuperacion'], { disc: true, qs: 'visualización error reset futbolista', pre: ['Respira lento y recuerda que equivocarse es parte de jugar; esto es entrenar tu respuesta.'], post: ['Termina con una frase de apoyo para ti mismo.'] }), [
  ['Visualizar un error pequeño y soltarlo', 'Imagina perder un balón, respira una vez, di "siguiente" y corre a ayudar.', { w: T(150) }],
  ['Visualizar un error con respiración de reset', 'Imagina un pase fallado, inhala 4 y exhala 6, y vuelve a tu posición con calma.', { w: T(180) }],
  ['Visualizar un error con tu palabra clave', 'Tras el error, usa tu palabra clave y mira a tus compañeros; ¿qué harás en la siguiente jugada?', { w: T(180) }],
  ['Visualizar error y siguiente jugada buena', 'Imagina un error, tu reset y luego la siguiente jugada que haces bien; completa la secuencia.', { w: T(210) }],
  ['Visualizar un error del equipo y cómo animar', 'Imagina que un compañero falla; piensa cómo lo animas con una frase corta y sigues concentrado.', { w: T(180) }]]);

// ----- Confianza -----
const CONF = (t, extra = {}) => M('confianza', 'escribir_diario', ['confianza', ...t], { cues: ['Escribe a mano', 'Sé específico', 'Sin compararte con otros'], mis: ['Escribir solo cosas enormes', 'Criticarte mientras escribes'], disc: false, ...extra });
fam('conf_diario', CONF(['diario', 'victorias'], { qs: 'diario de victorias deportista cómo hacerlo', pre: ['Ten a mano un cuaderno y un lápiz, y un lugar tranquilo para escribir 5 minutos.'], post: ['Lee en voz alta lo que escribiste y cierra el cuaderno con una respiración.'] }), [
  ['Diario de victorias: tres cosas que salieron bien', 'Escribe 3 cosas de hoy que te salieron bien, aunque sean pequeñas.', { w: T(300) }],
  ['Diario de victorias con evidencia', 'Escribe una victoria y la evidencia: qué hiciste, cómo lo lograste y qué sentiste.', { w: T(300) }],
  ['Diario de victorias incluyendo esfuerzos', 'Anota un esfuerzo que hiciste aunque no saliera perfecto; el esfuerzo también es una victoria.', { w: T(300) }],
  ['Diario de victorias: revisión semanal', 'Lee las victorias de la semana, subraya las 3 más importantes y piensa qué quieres repetir.', { w: T(420) }],
  ['Diario de victorias: carta a tu yo del futuro', 'Escribe una carta corta a tu yo de dentro de un año, contándole lo que hoy has logrado.', { w: T(420) }]]);

fam('conf_logros', CONF(['logros', 'lista'], { qs: 'lista de logros deportista confianza', pre: ['Prepara una hoja en blanco; no importa el tamaño del logro, solo que sea tuyo.'], post: ['Pega la hoja en un lugar donde la veas cada día.'] }), [
  ['Lista de 10 logros en fútbol', 'Escribe 10 cosas que has logrado jugando al fútbol, desde aprender un truco hasta un gol.', { w: T(420) }],
  ['Lista de logros por año', 'Divide tu hoja por años y escribe 2 logros de cada uno; mira cuánto has avanzado.', { w: T(480) }],
  ['Lista de logros por habilidades', 'Escribe en tres columnas lo que has mejorado en técnica, físico y mente.', { w: T(480) }],
  ['Pared de logros', 'Elige tus 5 logros favoritos, dibújalos o escríbelos en tarjetas y pégalos en una pared de tu cuarto.', { w: T(600) }]]);

fam('conf_autoconv', CONF(['autoconversacion', 'dialogo_interno'], { disc: true, m: 'visualizacion_sentado', qs: 'autoconversación positiva deportista adolescentes', pre: ['Busca un lugar privado y ten a mano papel y lápiz; vas a escuchar cómo te hablas.'], post: ['Respira lento y elige una frase amable que quieras usar mañana.'] }), [
  ['Notar el pensamiento negativo y escribirlo', 'Recuerda un pensamiento duro que tuviste hoy y escríbelo sin juzgarlo.', { w: T(240) }],
  ['Cambiar "no puedo" por "todavía no"', 'Toma 3 frases tuyas que empiezan con "no puedo" y reescríbelas con "todavía no" más un siguiente paso.', { w: T(300) }],
  ['Hablarte como le hablarías a un amigo', 'Escribe lo que le dirías a un amigo en tu misma situación y léelo como si fuera para ti.', { w: T(300) }],
  ['Frases de apoyo para el partido', 'Crea 3 frases cortas y reales (por ejemplo "un toque a la vez") y apréndelas de memoria.', { w: T(300) }],
  ['Autoconversación en voz alta frente al espejo', 'Mira tus ojos en el espejo y repite tus 3 frases con voz tranquila, durante 3 minutos.', { w: T(240) }],
  ['Diálogo entre el crítico y el entrenador interno', 'Escribe lo que dice tu crítico y responde como un entrenador amable y claro que busca ayudarte.', { w: T(420) }]]);

fam('conf_valentia', CONF(['valentia', 'retos', 'ansiedad'], { disc: true, m: 'caminata', pr: 1, space: 'medium', qs: 'retos de valentía graduales adolescentes ansiedad', pre: ['Elige un reto pequeño que te dé un poco de nervios, nunca uno que te desborde; avanza escalón por escalón.'], post: ['Anota cómo te sentiste antes y después y felicítate por intentarlo.'] }), [
  ['Reto de valentía 1: saludar y presentarte', 'En el entrenamiento, saluda a alguien nuevo por su nombre y haz una pregunta corta.', { w: T(120) }],
  ['Reto de valentía 2: pedir el balón una vez', 'En el entrenamiento, pide el balón una vez en voz alta y recíbelo.', { w: T(120) }],
  ['Reto de valentía 3: pedir el balón tres veces', 'Pide el balón en voz alta tres veces durante el entrenamiento, con tono firme.', { w: T(120) }],
  ['Reto de valentía 4: probar una finta nueva', 'En un juego de práctica intenta una finta que estás aprendiendo, sin importar el resultado.', { w: T(120) }],
  ['Reto de valentía 5: intentar un pase arriesgado', 'Elige un momento seguro del entrenamiento para intentar un pase con riesgo y valora el intento.', { w: T(120) }],
  ['Reto de valentía 6: hablar con el entrenador', 'Prepara una pregunta o una necesidad y díselo con tus propias palabras al entrenador.', { w: T(180) }]]);

fam('conf_expo', CONF(['exposicion_gradual', 'ansiedad', 'miedo'], { disc: true, m: 'caminata', pr: 1, space: 'medium', qs: 'retos con público nervios adolescentes deporte', pre: ['Haz una lista de situaciones que te ponen nervioso y ordénalas de la más fácil a la más difícil; empieza por las fáciles.'], post: ['Anota cómo te sentiste antes y después; cada intento cuenta, aunque no salga perfecto, y puedes parar cuando quieras.'] }), [
  ['Retos con público 1: lista de situaciones que te ponen nervioso', 'Escribe 6 situaciones de fútbol que te ponen nervioso y ordénalas de la más fácil a la más difícil.', { w: T(420), m: 'escribir_diario', pr: 0 }],
  ['Retos con público 2: practicar delante de una persona', 'Haz tus toques o un ejercicio sencillo delante de un familiar de confianza durante 3 minutos.', { w: T(240) }],
  ['Retos con público 3: practicar delante de dos personas', 'Repite el ejercicio con dos personas mirando; nota tus nervios y respira.', { w: T(240) }],
  ['Retos con público 4: mostrar una habilidad a la familia', 'Muestra a tu familia un truco que sabes y recibe sus comentarios con calma.', { w: T(300) }],
  ['Retos con público 5: practicar con un vecino o amigo', 'Invita a un amigo a ver tu práctica de 5 minutos o juega un mini juego con él.', { w: T(300) }],
  ['Retos con público 6: jugar un partido amistoso corto', 'Juega un partido de 10 minutos con amigos, usando tu respiración y palabra clave si te pones nervioso.', { w: T(600) }]]);

fam('metas_sem', CONF(['metas', 'planificacion'], { m: 'escribir_diario', qs: 'metas semanales deportista SMART jóvenes', pre: ['Ten a mano papel y lápiz; piensa en metas pequeñas y alcanzables para esta semana.'], post: ['Pega las metas en un lugar visible y revisa el avance cada noche.'] }), [
  ['Metas semanales: una de técnica, una física y una mental', 'Escribe una meta pequeña para cada área con un día y una medida clara.', { w: T(300) }],
  ['Metas semanales: dividir cada meta en pasos', 'Toma una meta y divídela en 3 pasos fáciles con fechas.', { w: T(300) }],
  ['Metas semanales: elegir un indicador de proceso', 'Escribe qué harás cada día (por ejemplo 10 minutos de toques) en lugar de solo resultados.', { w: T(300) }],
  ['Metas semanales: revisión del domingo', 'Marca qué lograste, qué aprendiste y qué cambiarás la próxima semana, sin juzgarte.', { w: T(420) }],
  ['Metas semanales: celebrar el avance', 'Elige una forma sana de celebrar lo que cumpliste, como compartirlo con tu familia.', { w: T(240) }]]);

fam('gratitud_f', CONF(['gratitud', 'bienestar'], { m: 'escribir_diario', qs: 'diario de gratitud deportista', pre: ['Ten tu cuaderno cerca y respira un momento antes de escribir.'], post: ['Lee lo que escribiste y siente cómo cambia tu ánimo.'] }), [
  ['Gratitud: tres cosas buenas de hoy', 'Escribe 3 cosas por las que estás agradecido hoy, grandes o pequeñas.', { w: T(240) }],
  ['Gratitud: personas que te ayudan en el fútbol', 'Escribe a quiénes agradeces en tu camino futbolístico y por qué.', { w: T(300) }],
  ['Gratitud: lo que te da el fútbol', 'Anota 3 cosas que el fútbol te ha dado, como amigos, salud o diversión.', { w: T(300) }],
  ['Gratitud: mensaje de agradecimiento', 'Escribe o dile un mensaje corto de gracias a alguien que te apoya.', { w: T(300) }]]);

fam('cierre_dia', M('reset', 'escribir_diario', ['cierre', 'descanso', 'rutina_noche'], { cues: ['Breve y sincero', 'Sin tareas pendientes', 'Respira al terminar'], mis: ['Revisar el celular mientras lo haces', 'Escribir muy largo'], qs: 'rutina de cierre del día deportista sueño', disc: true,
  pre: ['Haz esto una hora antes de dormir, con luz tenue y sin pantallas.'], post: ['Respira lento 5 veces y deja el cuaderno cerrado hasta mañana.'] }), [
  ['Cierre del día: tres frases', 'Escribe 3 frases: algo que hiciste bien, algo que aprendiste y algo que harás mañana.', { w: T(240) }],
  ['Cierre del día: descargar preocupaciones', 'Anota tus preocupaciones del día y al lado una acción posible para mañana; luego cierra el cuaderno.', { w: T(300) }],
  ['Cierre del día: repaso del entrenamiento', 'Repasa mentalmente la sesión: una jugada buena y una a mejorar, y cómo lo harás distinto.', { w: T(300) }],
  ['Cierre del día: respiración y gratitud', 'Haz 5 respiraciones 4-6 y piensa en una cosa por la que agradeces; luego duerme tranquilo.', { w: T(240), m: 'respiracion_sentado' }]]);

fam('postpartido', M('reset', 'escribir_diario', ['postpartido', 'aprendizaje', 'reencuadre'], { cues: ['Hechos antes que juicios', 'Una cosa a mejorar', 'Termina con algo positivo'], mis: ['Repasar el partido solo en negativo', 'Compararte con compañeros'], qs: 'análisis postpartido mental futbolista joven', disc: true,
  pre: ['Espera a que pase la emoción fuerte (al menos 30 minutos) y toma agua antes de escribir.'], post: ['Cierra con una frase amable hacia ti mismo y un plan para el próximo entrenamiento.'] }), [
  ['Post partido: tres cosas buenas y una a mejorar', 'Anota 3 cosas buenas y 1 cosa concreta para mejorar en el siguiente partido.', { w: T(300) }],
  ['Post partido: describe tus emociones', 'Anota qué sentiste antes, durante y después del partido, y cómo lo manejaste.', { w: T(300) }],
  ['Post partido: lo que depende de ti', 'Divide en dos columnas lo que controlas (esfuerzo, actitud) y lo que no (árbitro, resultado).', { w: T(300) }],
  ['Post partido: una jugada para repasar', 'Elige una jugada y escribe qué viste, qué decidiste y qué harías diferente.', { w: T(360) }],
  ['Post partido: plan para el próximo entrenamiento', 'Elige una habilidad y un hábito mental a practicar, y escribe cuándo lo harás.', { w: T(300) }]]);

fam('enfoque_f', M('enfoque', 'escaneo_cabeza', ['enfoque', 'atencion', 'concentracion'], { eq: ['balon'], cues: ['Un solo punto de atención', 'Si te distraes, regresa sin culparte', 'Respira mientras miras'], mis: ['Querer concentrarte a la fuerza', 'Pensar en el resultado'], qs: 'ejercicios de enfoque atención deportistas', disc: false,
  pre: ['Busca un sitio tranquilo; la concentración se entrena igual que el cuerpo, poco a poco.'], post: ['Anota cuántas veces te distrajiste y vuelve a intentarlo mañana para mejorar.'] }), [
  ['Enfoque: mirar el balón durante un minuto', 'Coloca el balón en el suelo y míralo con atención un minuto, notando colores, textura y costuras.', { w: T(60), m: 'visualizacion_sentado', eq: ['balon'] }],
  ['Enfoque: cuenta de toques sin distraerte', 'Haz toques suaves contando en voz baja hasta 30 sin que tu mente vague; reinicia si pierdes la cuenta.', { w: T(180), m: 'toques_suela_sitio', eq: ['balon'] }],
  ['Enfoque: estrecho y amplio', 'Alterna mirar solo el balón y luego todo el campo cada 10 segundos mientras conduces despacio.', { w: T(180), m: 'escaneo_cabeza', eq: ['balon'] }],
  ['Enfoque: centrarse en el proceso', 'Antes de cada ejercicio, di en voz baja una instrucción clara (por ejemplo "interior, cabeza arriba") y hazlo.', { w: T(240), m: 'toques_interior_exterior', eq: ['balon'] }],
  ['Enfoque: manejar distracciones', 'Haz un ejercicio sencillo con un sonido de fondo y regresa a tu tarea cada vez que algo te distraiga.', { w: T(240), m: 'toques_suela_sitio', eq: ['balon'], pr: 1 }],
  ['Enfoque: una sola jugada a la vez', 'Divide un partido imaginario en jugadas; después de cada una, respira y vuelve a empezar de cero.', { w: T(300), m: 'visualizacion_sentado', eq: ['ninguno'], pr: 1 }]]);

fam('reencuadre_f', M('reset', 'escribir_diario', ['reencuadre', 'errores', 'cognitivo'], { cues: ['Pregunta qué aprendes', 'Sé específico', 'Habla como a un amigo'], mis: ['Culparte por todo', 'Negar el error'], qs: 'reencuadre de errores deportista adolescentes', disc: true,
  pre: ['Piensa en un error reciente que aún te molesta; mirarlo con calma ayuda a aprender de él.'], post: ['Respira lento y escribe una frase que resuma lo que aprendiste.'] }), [
  ['Reencuadre: qué pasó y qué sentí', 'Escribe con hechos qué ocurrió en el error y qué sentiste, sin adjetivos duros.', { w: T(300) }],
  ['Reencuadre: qué aprendo de esto', 'Escribe 2 cosas que este error te enseña y 1 cosa que harás igual la próxima vez.', { w: T(300) }],
  ['Reencuadre: error como información', 'Convierte "soy malo" en "mi pase fue largo, ajusto la fuerza"; escribe 3 ejemplos tuyos.', { w: T(300) }],
  ['Reencuadre: pregunta del entrenador amable', 'Pregúntate: qué le diría un buen entrenador a un jugador que cometió este error; escribe su respuesta.', { w: T(300) }],
  ['Reencuadre: error de hace un mes', 'Mira un error del pasado y nota cuánto has mejorado desde entonces; escribe tu progreso.', { w: T(360) }],
  ['Reencuadre: plan para la próxima oportunidad', 'Escribe cómo actuarás cuando la misma situación se repita, con 2 pasos claros.', { w: T(300) }]]);

fam('reset_ritual', M('reset', 'respiracion_sentado', ['reset', 'errores', 'concentracion', 'ansiedad'], { cues: ['Respirar, soltar, siguiente', 'Gesto físico corto', 'Mirada al frente'], mis: ['Quedarse pensando en el error', 'Hacerlo con prisa'], qs: 'reset mental ritual rápido deporte', disc: true,
  pre: ['Practica primero en entrenamientos tranquilos; el reset debe estar automático antes del partido.'], post: ['Repite el reset hasta que lo hagas sin pensarlo.'] }), [
  ['Reset de tres segundos: respira, suelta, siguiente', 'Tras un error, haz una respiración corta, suelta los hombros y di "siguiente"; repite 5 veces con errores imaginados.', { w: T(90) }],
  ['Reset con gesto: tocar el escudo o el pasto', 'Elige un gesto (tocar el escudo o el pasto) para marcar el cierre de una jugada y practícalo 10 veces.', { w: T(120), m: 'caminata' }],
  ['Reset con respiración 4-6', 'Haz una respiración 4-6 después de cada error en un ejercicio de toques y sigue.', { w: T(180), eq: ['balon'], m: 'toques_suela_sitio' }],
  ['Reset con palabra clave en un mini juego', 'En un mini juego, aplica tu reset al primer error y mide en cuántos segundos vuelves a concentrarte.', { w: T(240), eq: ['balon'], m: 'conduccion_trote', pr: 1 }],
  ['Reset en un partido real', 'Elige 3 momentos del partido (error, gol en contra, descanso) y usa tu ritual en cada uno; luego anota cómo te fue.', { w: T(300), m: 'caminata', pr: 1 }]]);

// ===================== PREP: CALENTAMIENTOS =====================
const P = (t, m, extra = {}) => ({ p: 'prep', sub: 'calent', m, t: ['calentamiento', ...t], space: 'medium', r0: 2, dr: 0.3, w: T(300), s: 1, rest: 0, ...extra });
fam('prep_ramp', P(['ramp', 'dinamico', 'prevencion'], 'trote', { imp: 1, c: 60, cues: ['De suave a más activo', 'Respira constante', 'Termina sintiéndote ágil'], mis: ['Empezar muy rápido', 'Saltarse la movilidad'], qs: 'calentamiento dinámico RAMP fútbol',
  pre: ['Marca un carril de 15 metros en la finca; el calentamiento tiene 3 fases: elevar el pulso, movilizar y activar.'], post: ['Termina con 2 aceleraciones progresivas al 70% y tu cuerpo estará listo.'] }), [
  ['Calentamiento RAMP de 5 minutos: básico', 'Haz 2 minutos de trote suave, 1 minuto de talones al glúteo y rodillas arriba, y 2 minutos de zancadas con giro.', { w: T(300) }],
  ['Calentamiento RAMP de 6 minutos con skipping', 'Trote suave 2 min, skipping A y B 2 min, zancadas caminando 1 min y 3 aceleraciones.', { w: T(360) }],
  ['Calentamiento RAMP de 7 minutos con pasos laterales', 'Trote 2 min, pasos laterales y cruzados 2 min, zancadas con giro 1 min, skipping 2 min.', { w: T(420) }],
  ['Calentamiento RAMP de 8 minutos con activación', 'Trote 2 min, movilidad de cadera y tobillo 2 min, puente y bird-dog 2 min, aceleraciones 2 min.', { w: T(480) }],
  ['Calentamiento RAMP de 9 minutos previo a velocidad', 'Trote 2 min, saltitos de pogo 1 min, skipping 2 min, 3 aceleraciones al 70%, 2 al 85% con descanso.', { w: T(540), imp: 2, c: 90 }],
  ['Calentamiento RAMP de 10 minutos completo', 'Fase de elevar el pulso (3 min), movilidad (3 min), activación (2 min) y potenciación suave (2 min).', { w: T(600), imp: 1, c: 100 }]]);

fam('prep_balon', P(['balon', 'control', 'tecnico'], 'toques_suela_sitio', { eq: ['balon'], imp: 1, c: 60, cues: ['Toques suaves y cabeza arriba', 'De suave a más rápido', 'Alterna pies'], mis: ['Empezar con pases fuertes', 'Mirar solo el balón'], qs: 'calentamiento con balón individual fútbol',
  pre: ['Con el balón a mano, ve con ritmo de caminata, luego trote y luego carrera suave.'], post: ['Termina con 2 aceleraciones cortas con el balón al pie.'] }), [
  ['Calentamiento con balón de 5 minutos: toques suaves caminando', 'Camina conduciendo con interior y exterior, y alterna pies; 5 minutos de ritmo calmado.', { w: T(300) }],
  ['Calentamiento con balón: suelas y V de interior-exterior', 'Alterna 1 minuto de toques de suela y 1 de V de interior-exterior, subiendo el ritmo poco a poco; 6 minutos.', { w: T(360), m: 'toques_interior_exterior' }],
  ['Calentamiento con balón y pases contra la pared', 'Pases cortos a la pared con 2 toques, cambiando de pie, durante 6 minutos con cabeza arriba.', { w: T(360), eq: ['balon', 'pared'], m: 'pase_pared' }],
  ['Calentamiento con balón: conducción y giros', 'Conduce y haz giros suaves con la suela y el exterior cada 5 toques; 6 minutos.', { w: T(360), m: 'conduccion_zigzag' }],
  ['Calentamiento con balón y aceleraciones cortas', 'Conduce al trote y acelera 8 m con el balón cada 40 segundos; 7 minutos.', { w: T(420), m: 'cambio_ritmo_conduccion' }],
  ['Calentamiento con balón antes del partido', 'Combina toques, pases a la pared, conducción con aceleración y un par de remates suaves; 8 minutos.', { w: T(480), eq: ['balon', 'pared'], m: 'conduccion_trote' }]]);

fam('prep_activ', P(['activacion', 'gluteo', 'core', 'prevencion'], 'puente_gluteo', { imp: 0, cues: ['Siente el músculo trabajando', 'Movimientos lentos', 'Respira normal'], mis: ['Hacerlos rápido', 'Arquear la espalda baja'], qs: 'activación de glúteo y core antes de entrenar',
  pre: ['Acuéstate sobre un tapete o pasto seco; el objetivo es encender los músculos, no cansarte.'], post: ['Termina con 10 sentadillas lentas y estarás listo para entrenar.'] }), [
  ['Activación de glúteo: puente y pausa', 'Haz 2 series de 10 puentes de glúteo con pausa de 2 segundos arriba; 4 minutos.', { w: T(240) }],
  ['Activación de core: bird-dog y dead bug', 'Alterna 8 repeticiones de bird-dog y 8 de dead bug por lado, lentas y controladas; 5 minutos.', { w: T(300), m: 'bird_dog' }],
  ['Activación lateral de cadera: pasos laterales en cuclillas', 'En media sentadilla, da 10 pasos laterales a cada lado sin que las rodillas se metan; 4 minutos.', { w: T(240), m: 'paso_lateral_banda' }],
  ['Activación de cadera: elevaciones laterales de pierna acostado', 'De lado, eleva la pierna de arriba 12 veces y cambia; 2 series, sin balancear el cuerpo.', { w: T(240), m: 'puente_gluteo' }],
  ['Activación completa de 6 minutos', 'Haz puente (10), bird-dog (6 por lado), plancha de 20 s y pasos laterales (8 por lado).', { w: T(360), m: 'plancha' }],
  ['Activación completa con equilibrio a un pie', 'Suma al circuito de activación 20 segundos de equilibrio a un pie por lado, en total 7 minutos.', { w: T(420), m: 'equilibrio_unipodal' }]]);

fam('prep_movi', P(['movilidad', 'zonas', 'articular'], 'circulos_cadera', { cues: ['Movimientos grandes y suaves', 'Nunca fuerces el rango', 'Respira durante el movimiento'], mis: ['Hacer rebotes bruscos', 'Ir demasiado rápido'], qs: 'movilidad por zonas calentamiento fútbol',
  pre: ['Haz cada zona 8 a 10 repeticiones por lado con movimientos lentos y suaves.'], post: ['Revisa cómo sientes esa zona y repite si aún está rígida.'] }), [
  ['Movilidad de tobillos: rodilla a la pared', 'Con el pie a 8 cm de la pared, lleva la rodilla a tocarla sin levantar el talón; 10 por lado.', { w: T(150), m: 'estiramiento_cuadriceps' }],
  ['Movilidad de cadera: círculos amplios', 'De pie, dibuja círculos grandes con la rodilla en ambos sentidos; 8 por pierna.', { w: T(150), m: 'circulos_cadera' }],
  ['Movilidad de cadera 90/90', 'Sentado con ambas piernas dobladas a 90 grados, gira las rodillas de un lado al otro suavemente; 10 repeticiones.', { w: T(180), m: 'movilidad_cadera_90_90' }],
  ['Movilidad de columna: gato y camello', 'En cuatro apoyos, redondea y arquea la espalda lentamente; 10 repeticiones.', { w: T(150), m: 'gato_camello' }],
  ['Movilidad torácica: rotación en cuatro apoyos', 'Con una mano detrás de la cabeza, abre el codo hacia el techo y regresa; 8 por lado.', { w: T(180), m: 'rotacion_toracica' }],
  ['Movilidad de hombros: círculos con brazos', 'De pie, haz círculos amplios con los brazos hacia adelante y atrás; 10 de cada uno.', { w: T(120), m: 'circulos_cadera' }],
  ['Movilidad de isquios: balanceo de pierna', 'Sujeto a una pared, balancea la pierna adelante y atrás con control; 10 por lado.', { w: T(150), m: 'balanceo_piernas' }],
  ['Movilidad por zonas completa de 8 minutos', 'Recorre tobillos, cadera, columna, tórax y hombros con 8 repeticiones lentas cada uno.', { w: T(480), m: 'circulos_cadera' }]]);

fam('prep_rapido', P(['rapido', 'dinamico', 'sin_tiempo'], 'trote', { imp: 1, c: 40, cues: ['Corto pero efectivo', 'Ritmo creciente', 'Respira fácil'], mis: ['Saltarse el calentamiento por falta de tiempo', 'Arrancar sin movilidad'], qs: 'calentamiento rápido de 5 minutos fútbol',
  pre: ['Para días con poco tiempo: 5 minutos bien hechos valen más que nada.'], post: ['Si tienes tiempo extra, agrega 2 aceleraciones al 70%.'] }), [
  ['Calentamiento exprés de 3 minutos', 'Trote 1 min, 10 sentadillas, 10 zancadas y 10 círculos de cadera por lado.', { w: T(180) }],
  ['Calentamiento exprés de 4 minutos con balón', 'Trote suave 1 min, toques 2 min y 3 aceleraciones cortas al 70% con el balón.', { w: T(240), eq: ['balon'], m: 'conduccion_trote' }],
  ['Calentamiento exprés de 5 minutos con activación', 'Trote 1 min, movilidad de cadera 1 min, puente 10 y bird-dog 8 por lado, y 2 aceleraciones.', { w: T(300) }],
  ['Calentamiento exprés de 5 minutos para sprint', 'Trote, skipping, talones al glúteo y 3 aceleraciones progresivas de 10 m.', { w: T(300), imp: 2, c: 60 }],
  ['Calentamiento exprés de 6 minutos para fuerza', 'Movilidad de cadera, sentadilla lenta, zancadas, plancha de 15 s y puente; 6 minutos sin saltos.', { w: T(360), imp: 0 }]]);

fam('prep_prepartido', P(['prepartido', 'partido', 'rutina'], 'trote', { imp: 1, c: 80, pr: 1, cues: ['Como en el partido, con calma', 'Termina con la mente despejada', 'Respira antes de empezar'], mis: ['Llegar apurado al calentamiento', 'Gastarse en el calentamiento'], qs: 'calentamiento antes del partido fútbol',
  pre: ['Llega 25 minutos antes al campo para calentar sin apuro y con tu rutina pre-partido.'], post: ['Termina 5 minutos antes del pitazo y toma agua; no te quedes frío.'] }), [
  ['Calentamiento prepartido en 10 minutos: dinámico y balón', 'Trote 3 min, movilidad 2 min, toques y pases 3 min y 2 aceleraciones.', { w: T(600) }],
  ['Calentamiento prepartido en 12 minutos: con activación', 'Trote 3 min, movilidad 3 min, activación de glúteo y core 3 min, aceleraciones 3 min.', { w: T(720) }],
  ['Calentamiento prepartido en 12 minutos con cambios de dirección', 'Trote 3 min, pasos laterales y zigzag suave 3 min, balón 3 min, 3 aceleraciones.', { w: T(720), eq: ['balon'] }],
  ['Calentamiento prepartido con remates y centros', 'Calienta 6 min y remata 6 balones suaves al arco, repasa tus primeros toques; 12 minutos.', { w: T(720), eq: ['balon', 'arco'], m: 'remate_colocado' }],
  ['Calentamiento prepartido con respiración y visualización', 'Calentamiento de 10 minutos y 2 minutos de respiración cuadrada y visualización de tu primer toque.', { w: T(720), m: 'visualizacion_sentado', imp: 1, c: 60 }]]);

// ===================== REC: RECUPERACIÓN =====================
const Rc = (t, m, extra = {}) => ({ p: 'rec', sub: 'rec', m, t: ['recuperacion', ...t], space: 'small', r0: 1, dr: 0.2, w: T(30), s: 2, rest: 10, ...extra });
fam('rec_estirar', Rc(['estiramiento', 'flexibilidad'], 'estiramiento_cuadriceps', { cues: ['Estira sin dolor, solo tensión suave', 'Respira lento', 'No rebotes'], mis: ['Rebotar al estirar', 'Forzar hasta dolor'], qs: 'estiramientos después de entrenar fútbol',
  pre: ['Haz estos estiramientos con el cuerpo ya tibio, después de entrenar o de caminar 3 minutos.'], post: ['Repite en el otro lado y sueltas con una exhalación larga.'] }), [
  ['Estiramiento de cuádriceps de pie', 'Sujeta el pie detrás, rodillas juntas y cadera adelante; 30 segundos por lado.', { w: T(30), m: 'estiramiento_cuadriceps' }],
  ['Estiramiento de isquiotibiales sentado', 'Sentado con una pierna estirada, inclínate desde la cadera con la espalda recta; 30 segundos por lado.', { w: T(30), m: 'estiramiento_isquios' }],
  ['Estiramiento de aductores sentado en mariposa', 'Sentado con las plantas de los pies juntas, deja que las rodillas bajen suavemente; 40 segundos.', { w: T(40), m: 'movilidad_cadera_90_90', s: 1 }],
  ['Estiramiento de glúteo: figura cuatro', 'Acostado, cruza un tobillo sobre la rodilla contraria y acerca la pierna al pecho; 30 segundos por lado.', { w: T(30), m: 'movilidad_cadera_90_90' }],
  ['Estiramiento de gemelos contra la pared', 'Con la pierna estirada atrás y el talón en el suelo, inclínate hacia la pared; 30 segundos por lado.', { w: T(30), m: 'estiramiento_isquios' }],
  ['Estiramiento de flexores de cadera en zancada', 'En media rodilla, empuja la cadera hacia adelante con la espalda recta; 30 segundos por lado.', { w: T(30), m: 'zancada_caminando' }],
  ['Estiramiento de espalda baja: postura del niño', 'De rodillas, siéntate sobre los talones y estira los brazos al frente; 40 segundos de respiración tranquila.', { w: T(40), m: 'gato_camello', s: 1 }],
  ['Estiramiento de pecho y hombros en la pared', 'Con el antebrazo apoyado en una pared, gira el cuerpo suavemente; 30 segundos por lado.', { w: T(30), m: 'rotacion_toracica' }]]);

fam('rec_movil', Rc(['movilidad', 'suave'], 'circulos_cadera', { w: T(180), s: 1, rest: 0, cues: ['Lento y fluido', 'Sin dolor', 'Respira normal'], mis: ['Ir rápido', 'Forzar el rango'], qs: 'rutina de movilidad suave recuperación fútbol',
  pre: ['Haz esto al terminar de entrenar o en un día libre, con ropa cómoda.'], post: ['Termina con 3 respiraciones profundas.'] }), [
  ['Movilidad suave de cadera y rodillas', 'Círculos de cadera, flexión suave de rodillas y balanceos de pierna; 3 minutos.', { w: T(180), m: 'circulos_cadera' }],
  ['Movilidad suave de columna: gato-camello y rotación', 'Alterna gato-camello (10) y rotación torácica (8 por lado); 4 minutos.', { w: T(240), m: 'gato_camello' }],
  ['Movilidad suave de tobillos y pies', 'Círculos de tobillo, flexión y extensión del pie y masaje suave de planta con la mano; 3 minutos.', { w: T(180), m: 'estiramiento_cuadriceps' }],
  ['Movilidad suave 90/90 de cadera', 'Alterna 90/90 de cadera con 10 repeticiones suaves por lado; 4 minutos.', { w: T(240), m: 'movilidad_cadera_90_90' }],
  ['Movilidad suave de hombros y cuello', 'Círculos de hombros, mirada a un lado y otro y estiramiento lateral del cuello sin tirar; 3 minutos.', { w: T(180), m: 'rotacion_toracica' }],
  ['Rutina de movilidad suave de 10 minutos', 'Cadera, columna, hombros y tobillos en secuencia, 2 minutos cada zona.', { w: T(600), m: 'circulos_cadera' }]]);

fam('rec_caminar', Rc(['caminata', 'activa', 'aerobico_suave'], 'caminata', { w: T(600), s: 1, rest: 0, space: 'large', imp: 1, c: 60, cues: ['Ritmo en que puedas hablar', 'Hombros relajados', 'Respira por la nariz'], mis: ['Caminar muy rápido', 'Mirar el celular todo el rato'], qs: 'caminata de recuperación fútbol',
  pre: ['Camina por pasto o camino plano de la finca, sin prisa.'], post: ['Termina con 3 respiraciones profundas y toma agua.'] }), [
  ['Caminata de recuperación de 10 minutos', 'Camina suave 10 minutos, brazos sueltos y respiración tranquila.', { w: T(600), c: 60 }],
  ['Caminata de recuperación de 15 minutos con respiración', 'Camina 15 minutos y respira 4 pasos al inhalar y 6 al exhalar; baja el pulso poco a poco.', { w: T(900), c: 90 }],
  ['Caminata descalzo en pasto', 'Camina descalzo sobre pasto parejo y sin objetos peligrosos 8 minutos, sintiendo el apoyo del pie.', { w: T(480), c: 50 }],
  ['Caminata de enfriamiento tras el partido', 'Tras el partido camina 8 minutos, hidrátate y revisa si sientes alguna molestia.', { w: T(480), c: 50 }]]);

fam('rec_botella', Rc(['foam', 'masaje', 'miofascial'], 'estiramiento_isquios', { w: T(30), s: 2, rest: 10, cues: ['Presión suave a moderada', 'Respira lento', 'Detente si duele'], mis: ['Rodar sobre huesos o articulaciones', 'Presionar demasiado fuerte'], qs: 'automasaje con botella rodillo casero fútbol',
  pre: ['Usa una botella plástica llena de agua firme, sin gastarla, y rueda sobre el músculo, no sobre articulaciones.'], post: ['Si hay dolor agudo o un punto muy sensible, para y consulta a un adulto o a un médico.'] }), [
  ['Automasaje de gemelos con botella', 'Sentado, apoya el gemelo sobre la botella y ruédalo despacio del tobillo a la rodilla; 30 segundos por pierna.', { w: T(30), m: 'estiramiento_isquios' }],
  ['Automasaje de cuádriceps con botella', 'Boca abajo, rueda el muslo frontal sobre la botella con presión suave; 30 segundos por pierna.', { w: T(30), m: 'estiramiento_cuadriceps' }],
  ['Automasaje de isquios con botella', 'Sentado con la botella bajo el muslo posterior, rueda lento; 30 segundos por pierna.', { w: T(30), m: 'estiramiento_isquios' }],
  ['Automasaje de glúteo con botella', 'Sentado en el suelo, apoya un glúteo sobre la botella y mueve la cadera suave; 30 segundos por lado.', { w: T(30), m: 'movilidad_cadera_90_90' }],
  ['Automasaje de planta del pie con botella', 'Sentado, rueda la planta del pie sobre la botella de talón a punta; 40 segundos por pie.', { w: T(40), m: 'estiramiento_cuadriceps' }],
  ['Automasaje de espalda alta con botella contra la pared', 'De pie, apoya la botella entre la pared y la espalda alta y baja un poco; 30 segundos suaves.', { w: T(30), m: 'rotacion_toracica' }]]);

fam('rec_resp', Rc(['respiracion', 'calma', 'parasimpatico'], 'respiracion_sentado', { w: T(180), s: 1, rest: 0, cues: ['Exhala más largo que inhalas', 'Cuerpo suelto', 'Sin forzar'], mis: ['Respirar demasiado fuerte', 'Hacerlo con prisa'], qs: 'respiración para recuperar después de entrenar',
  pre: ['Acuéstate con las piernas en alto contra una pared o siéntate cómodo después de entrenar.'], post: ['Siente el pulso bajar y el cuerpo más flojo y tranquilo.'] }), [
  ['Respiración de recuperación de 3 minutos', 'Inhala 4 segundos y exhala 6, con la mano en el abdomen, durante 3 minutos.', { w: T(180) }],
  ['Respiración con piernas en alto', 'Acuéstate con las piernas apoyadas en una pared o tronco bajo y respira 4-6 por 4 minutos.', { w: T(240) }],
  ['Respiración y escaneo corporal', 'Respira lento y recorre el cuerpo desde los pies hasta la cabeza soltando cada zona; 5 minutos.', { w: T(300) }],
  ['Respiración de recuperación después del partido', 'Termina con 5 minutos de respiración lenta mirando algo agradable, y toma agua.', { w: T(300) }]]);

fam('rec_sueno', Rc(['sueno', 'habito', 'descanso'], 'escribir_diario', { w: T(300), s: 1, rest: 0, cues: ['Siempre a la misma hora', 'Sin pantallas antes de dormir', 'Cuarto oscuro y tranquilo'], mis: ['Dormir tarde por celular', 'Cambiar el horario cada día'], qs: 'dormir bien deportistas adolescentes hábitos',
  pre: ['El sueño es parte del entrenamiento: durante la noche tu cuerpo se recupera y crece.'], post: ['Anota cuántas horas dormiste y cómo te sientes al despertar.'] }), [
  ['Micro-hábito de sueño: hora fija para acostarte', 'Elige una hora de acostarte y levantarte (8 a 10 horas de sueño) y anótala en tu cuaderno.', { w: T(120) }],
  ['Micro-hábito de sueño: apagar pantallas 30 minutos antes', 'Deja el celular fuera del cuarto 30 minutos antes de dormir y lee o respira.', { w: T(120) }],
  ['Micro-hábito de sueño: preparar el cuarto', 'Baja la luz, ventila, ordena tu ropa de mañana y deja agua cerca.', { w: T(300) }],
  ['Micro-hábito de sueño: ritual de 5 minutos', 'Estira suave, respira 4-6 y escribe 3 frases del día antes de dormir.', { w: T(300), m: 'respiracion_sentado' }],
  ['Micro-hábito de sueño: revisión semanal', 'Anota tus horas de sueño durante la semana y elige un ajuste para mejorar.', { w: T(240) }]]);

fam('rec_hidrat', Rc(['hidratacion', 'habito', 'nutricion'], 'escribir_diario', { w: T(120), s: 1, rest: 0, cues: ['Toma agua durante el día', 'Orina de color claro', 'Bebe antes de tener mucha sed'], mis: ['Tomar solo cuando sientes mucha sed', 'Beber mucho de golpe'], qs: 'hidratación deportistas jóvenes cuánta agua',
  pre: ['Ten una botella a la vista en tu espacio de entrenamiento y de estudio.'], post: ['Si te sientes mareado o con dolor de cabeza fuerte, avisa a un adulto.'] }), [
  ['Micro-hábito de hidratación: botella visible', 'Llena una botella al inicio del día y termínala antes de la noche.', { w: T(120) }],
  ['Micro-hábito de hidratación antes de entrenar', 'Toma un vaso de agua 30 minutos antes y bebe sorbos cada 15 minutos mientras entrenas.', { w: T(120) }],
  ['Micro-hábito de hidratación después de entrenar', 'Bebe agua en los primeros 15 minutos tras terminar, y come algo ligero.', { w: T(120) }],
  ['Micro-hábito de hidratación: revisa el color', 'Mira el color de tu orina al final del día: claro es bien; oscuro, toma más agua mañana.', { w: T(120) }]]);

// ===================== TEST =====================
const Ts = (t, m, extra = {}) => ({ p: 'test', sub: 'test', m, t: ['test', 'medicion', ...t], space: 'medium', r0: 3, dr: 0.5, w: R(3), s: 1, rest: 90, ...extra });
const TPRE = 'Calienta 5 minutos y descansa lo necesario entre intentos; anota la fecha y tu resultado en el cuaderno.';
PRE_ALT[TPRE] = [TPRE, 'Haz un calentamiento de 5 minutos, descansa entre intentos todo lo que necesites y apunta la fecha y tu resultado.', 'Calienta bien (5 minutos) y no tengas afán entre intentos; al terminar escribe la fecha y tu marca en el cuaderno.', 'Primero 5 minutos de calentamiento; entre intento e intento descansa a gusto, y anota la fecha y tu resultado.', 'Entra en calor 5 minutos, recupérate bien entre intentos y deja registrada la fecha y tu marca.', 'Calienta 5 minutos, tómate el descanso que pida el cuerpo entre intentos y guarda la fecha y el resultado en tu cuaderno.', 'Antes del test, 5 minutos de calentamiento; entre intentos descansa lo necesario y anota fecha y resultado.', 'Prepárate con 5 minutos de calentamiento; descansa entre intentos y registra la fecha con tu resultado.', 'Calentamiento de 5 minutos, descanso libre entre intentos y, al final, fecha y resultado anotados en el cuaderno.', 'Activa el cuerpo 5 minutos, descansa lo que haga falta entre intentos y escribe la fecha y tu marca.'];
fam('test_jueg', Ts(['control', 'coordinacion', 'jueguitos'], 'jueguitos_pie', { eq: ['balon'], space: 'small', w: R(3), s: 1, cues: ['Toques suaves', 'Mira el balón', 'Cuenta sin prisa'], mis: ['Pegarle fuerte', 'Rendirse tras fallar el primer intento'], qs: 'test jueguitos medir récord',
  pre: [TPRE], post: ['Cuenta solo los toques seguidos sin que el balón toque el suelo; anota el mejor de 3.'] }), [
  ['Test de jueguitos: mejor de 3 con los pies', 'Haz 3 intentos y anota el máximo de toques seguidos con los pies, alternando derecho e izquierdo.', {}],
  ['Test de jueguitos: pie derecho y pie izquierdo por separado', 'Haz 3 intentos con cada pie y compara tus resultados.', { w: R(6) }],
  ['Test de jueguitos con muslo y cabeza', 'Haz 3 intentos combinando pie, muslo y cabeza, y anota el mejor.', { m: 'jueguitos_muslo_cabeza', rpe: 5 }]]);

fam('test_sprint20', Ts(['velocidad', 'sprint', 'aceleracion'], 'sprint_salida', { space: 'large', imp: 2, c: 12, rest: 120, cues: ['Salida explosiva', 'Corre pasada la meta', 'Cuerpo inclinado'], mis: ['Frenar antes de la meta', 'No descansar entre intentos'], qs: 'test sprint 20 metros cómo medir tiempo',
  pre: [TPRE, 'Mide 20 metros y marca la salida y la meta con ropa o botellas; pide a un adulto que cronometre.'], post: ['Anota el mejor tiempo de los 3 intentos.'] }), [
  ['Test de sprint de 20 metros desde parado', 'Sal desde parado y corre 20 m al 100% de técnica, cronometrado por un adulto; 3 intentos.', {}],
  ['Test de sprint dividido: primeros 10 metros y total 20', 'Cronometra el paso por los 10 m y la llegada a 20 m para ver aceleración y velocidad.', { rpe: 6 }],
  ['Test de sprint de 20 metros con salida lateral', 'Parte de lado y corre 20 m; compara con el tiempo de la salida de frente.', { rpe: 6 }]]);

fam('test_vert', Ts(['salto', 'potencia', 'explosividad'], 'salto_vertical', { space: 'small', imp: 2, c: 3, w: R(3), cues: ['Brazos atrás y arriba', 'Salta recto', 'Cae suave'], mis: ['Salir caminando antes de saltar', 'Caer con las piernas rígidas'], qs: 'test salto vertical medir en casa pared tiza',
  pre: [TPRE, 'Marca la pared con tiza: alcanza el punto más alto de pie, salta y marca el punto más alto.'], post: ['Mide la diferencia entre ambas marcas y anota tu mejor intento.'] }), [
  ['Test de salto vertical con brazos', 'Salta con contramovimiento y brazos, marca la pared y anota la diferencia; 3 intentos.', {}],
  ['Test de salto vertical sin brazos (manos en cintura)', 'Salta con las manos en la cintura, marca la altura con un adulto observando; 3 intentos.', { rpe: 5 }],
  ['Test de salto vertical a un pie', 'Con una mano apoyada en la pared, salta con un pie y compara ambas piernas; 2 intentos por pierna.', { w: R(2, true), rpe: 6 }]]);

fam('test_plancha', Ts(['core', 'resistencia_muscular', 'plancha'], 'plancha', { space: 'small', w: T(60), s: 1, rest: 120, rpe: 6, cues: ['Cuerpo recto', 'Respira normal', 'Para si pierdes la forma'], mis: ['Subir o hundir las caderas', 'Contener la respiración'], qs: 'test de plancha tiempo cómo medir',
  pre: [TPRE], post: ['Detén el cronómetro cuando tu cadera se hunda o suba; no es una prueba de aguante a cualquier costo.'] }), [
  ['Test de plancha frontal sobre antebrazos', 'Mantén la plancha frontal hasta que pierdas la forma (tope 90 segundos) y anota el tiempo.', { w: T(90) }],
  ['Test de plancha lateral derecha e izquierda', 'Mide el tiempo en cada lado y compara; tope de 60 segundos por lado.', { w: T(60), m: 'plancha_lateral', s: 2, rest: 60 }],
  ['Test de plancha con toque de hombro', 'Cuenta cuántos toques de hombro alternos completas en 30 segundos con las caderas estables.', { w: T(30), m: 'plancha_hombros', rpe: 6 }]]);

fam('test_flex', Ts(['fuerza', 'pecho', 'flexion'], 'flexion', { space: 'small', w: T(30), s: 1, rest: 120, cues: ['Cuerpo recto', 'Pecho casi al suelo', 'Ritmo constante'], mis: ['Caderas caídas', 'Medias flexiones'], qs: 'test de flexiones cómo contar',
  pre: [TPRE], post: ['Cuenta solo las repeticiones con buena técnica y detente cuando la forma se rompa.'] }), [
  ['Test de flexiones en 30 segundos', 'Haz tantas flexiones con técnica limpia como puedas en 30 segundos y anota el número.', { w: T(30) }],
  ['Test de flexiones en rodillas en 30 segundos', 'Mismo protocolo apoyando las rodillas, útil si aún no haces completas.', { w: T(30), rpe: 5 }],
  ['Test de flexiones con tempo de 2 segundos', 'Baja en 2 segundos, sube en 1; cuenta cuántas haces con buena forma hasta 20.', { w: R(20), rpe: 6 }]]);

fam('test_5105', Ts(['agilidad', 'cambio_direccion', 'tiempo'], 'shuttle_cambio_direccion', { space: 'medium', imp: 2, c: 18, w: R(3), rest: 120, cues: ['Cadera baja al girar', 'Toca la marca', 'Sal con explosión'], mis: ['No tocar la marca', 'Girar con las piernas rígidas'], qs: 'test 5-10-5 pro agility medir tiempo',
  pre: [TPRE, 'Marca 3 líneas separadas 5 m; un adulto cronometra desde la salida hasta cruzar la línea inicial.'], post: ['Anota el mejor tiempo de los 3 intentos.'] }), [
  ['Test 5-10-5 con giro a la derecha primero', 'Empieza yendo a la derecha, toca línea de 5 m, luego 10 m a la izquierda y 5 m al centro; 3 intentos.', {}],
  ['Test 5-10-5 con giro a la izquierda primero', 'Repite en espejo hacia la izquierda para comparar el lado débil; 3 intentos.', { rpe: 5 }],
  ['Test 5-10-5 con balón conducido', 'Conduce el balón durante todo el recorrido y anota el tiempo; 2 intentos.', { eq: ['balon'], w: R(2), rpe: 6 }]]);

fam('test_largo', Ts(['salto', 'potencia', 'salto_largo'], 'salto_largo', { space: 'medium', imp: 2, c: 3, w: R(3), cues: ['Brazos atrás y adelante', 'Cae estable', 'Mide hasta el talón'], mis: ['Caerse hacia atrás', 'Medir desde el punto equivocado'], qs: 'test salto largo a pies juntos medir',
  pre: [TPRE, 'Marca una línea de salida y usa una cuerda o pasos para medir; el salto vale solo si te mantienes de pie.'], post: ['Mide desde la línea hasta el talón más cercano y anota el mejor de 3.'] }), [
  ['Test de salto largo a pies juntos', 'Salta con los dos pies, cae sin dar pasos y mide; 3 intentos.', {}],
  ['Test de salto largo con pausa de 3 segundos', 'Salta y mantente 3 segundos para validar el intento; 3 intentos.', { rpe: 5 }],
  ['Test de salto largo a un pie por pierna', 'Haz 2 saltos con cada pierna con caída estable y compara las distancias.', { w: R(2, true), rpe: 6 }]]);

fam('test_equilibrio', Ts(['equilibrio', 'prevencion', 'propiocepcion'], 'equilibrio_unipodal', { space: 'small', w: T(30), s: 2, rest: 30, imp: 0, cues: ['Mirada fija', 'Rodilla suave', 'Respira normal'], mis: ['Mirar al suelo moviendo la cabeza', 'Bloquear la rodilla'], qs: 'test de equilibrio a un pie',
  pre: [TPRE], post: ['Compara ambas piernas: una diferencia grande es una pista para trabajar más esa pierna.'] }), [
  ['Test de equilibrio a un pie con ojos abiertos', 'Mantén el equilibrio hasta 30 segundos por pierna y anota el tiempo.', { w: T(30) }],
  ['Test de equilibrio a un pie con ojos cerrados', 'Con una pared a tu lado por seguridad, mantén hasta 15 segundos por pierna con ojos cerrados.', { w: T(15), rpe: 5 }],
  ['Test de alcance en tres direcciones', 'Apoya un pie y con el otro toca lo más lejos que puedas adelante, atrás y al lado sin perder el equilibrio; compara las piernas.', { w: R(3, true), rpe: 5 }]]);

fam('test_aerobico', Ts(['resistencia', 'aerobico', 'pulso'], 'carrera_progresiva', { space: 'large', imp: 1, c: 100, w: T(360), s: 1, rest: 0, rpe: 6, cues: ['Ritmo parejo', 'No salgas rápido', 'Escucha tu respiración'], mis: ['Salir muy rápido y agotarse', 'No marcar el punto de inicio'], qs: 'test de 6 minutos de carrera resistencia',
  pre: [TPRE, 'Marca un circuito en la finca y pide a un adulto que cuente las vueltas.'], post: ['Camina 3 minutos después y toma agua; anota la distancia o las vueltas.'] }), [
  ['Test de 6 minutos: distancia recorrida', 'Corre o trota a ritmo parejo 6 minutos y anota la distancia o vueltas; no es una carrera, es una medición.', { w: T(360) }],
  ['Test de recuperación de pulso en 1 minuto', 'Después de 3 minutos de trote moderado, para y mide tus pulsaciones al instante y 1 minuto después.', { w: T(240), rpe: 5 }],
  ['Test de 15-15: repeticiones completadas con buena técnica', 'Haz bloques de 6 repeticiones 15-15 al 80% y cuenta cuántos bloques completas con buena técnica hasta 3.', { w: T(180), s: 3, rest: 90, rpe: 7 }]]);


// ---- Más equipo: banda elástica y conos/marcas ----
fam('banda_cadera', { p: 'fisico', sub: 'prevencion', m: 'paso_lateral_banda', t: ['prevencion', 'cadera', 'gluteo', 'banda'], eq: ['banda'], space: 'small', r0: 3, dr: 0.6, w: R(10, true), s: 3, rest: 40,
  pre: [CAL_F, 'Pon la banda elástica justo encima de las rodillas, con tensión suave y pies al ancho de los hombros.'], post: ['Termina con 30 segundos de respiración tranquila.'],
  cues: ['Rodillas hacia afuera', 'Tronco firme', 'Movimientos lentos'], mis: ['Dejar que las rodillas se cierren', 'Ir con prisa'], qs: 'ejercicios banda elástica cadera glúteo fútbol' }, [
  ['Banda: pasos laterales en media sentadilla', 'En media sentadilla, da 10 pasos laterales y vuelve; mantén la banda tensa todo el tiempo.', {}],
  ['Banda: puente de glúteo con rodillas afuera', 'Boca arriba, empuja la cadera arriba y las rodillas hacia afuera contra la banda; 10 repeticiones.', { m: 'puente_gluteo' }],
  ['Banda: sentadilla con rodillas alineadas', 'Sentadilla lenta empujando las rodillas contra la banda; baja en 3 segundos y sube firme.', { m: 'sentadilla' }],
  ['Banda: caminata monstruo', 'Camina hacia adelante con pasos anchos y pies separados, tensión constante; 10 pasos por lado.', {}],
  ['Banda: pasos laterales largos', 'Pasos laterales amplios en cuclillas con la banda en los tobillos; control y sin balanceo.', { rpe: 5 }],
  ['Banda: puente a un pie con banda', 'Puente de glúteo a un pie, banda sobre las rodillas, sostén 2 segundos arriba; 8 por lado.', { m: 'puente_isometrico', w: R(8, true), rpe: 6 }]]);

fam('conos_agilidad', { p: 'fisico', sub: 'agilidad', m: 'shuttle_cambio_direccion', t: ['agilidad', 'cambio_direccion', 'conos'], eq: ['conos'], space: 'medium', imp: 1, r0: 4, dr: 0.5, w: R(4), s: 4, rest: 45, c: 30,
  pre: [CAL_A, 'Marca los conos (o platos, botellas o piedras) sobre una superficie plana y sin resbalar.'], post: ['Camina de regreso entre pasadas para recuperar.'],
  cues: ['Baja la cadera al girar', 'Cabeza arriba', 'Pasos cortos al frenar'], mis: ['Frenar con las piernas rígidas', 'Girar sin bajar el cuerpo'], qs: 'ejercicios conos agilidad fútbol cambio de dirección' }, [
  ['Conos: carrera en línea y regreso', 'Pon dos conos a 5 metros; corre, toca el cono y vuelve; 4 pasadas con control.', { rpe: 4 }],
  ['Conos: zigzag a ritmo medio', 'Cuatro conos separados 2 metros; pasa entre ellos en zigzag sin tocarlos.', {}],
  ['Conos: T de agilidad suave', 'Conos en forma de T: frente 5 m, laterales 3 m; avanza, desplázate de lado y vuelve de espaldas.', {}],
  ['Conos: cuadrado con cuatro direcciones', 'Cuadrado de 4 m: adelante, lateral, atrás y lateral; sin cruzar los pies al principio.', { rpe: 5 }],
  ['Conos: reacción a la señal', 'Un compañero o tú mismo eliges el cono; sal rápido, toca y vuelve al centro.', { rpe: 6 }],
  ['Conos: zigzag veloz con cambio de ritmo', 'Seis conos, acelera en los tramos rectos y frena corto en cada giro.', { rpe: 7 }]]);

// Ajustes de animación (motion) donde la figura genérica no leía bien el ejercicio.
const MOTION_FIX = { resp_46_2: 'puente_gluteo', resp_diafragma_2: 'puente_gluteo', rec_resp_2: 'puente_gluteo', conf_autoconv_1: 'escribir_diario', prep_prepartido_5: 'trote', resist_cuerpo_2: 'mountain_climbers', resist_cuerpo_6: 'mountain_climbers', nordico_r_1: 'puente_gluteo', copenhague_s_2: 'puente_gluteo', bounding_1: 'zancada_caminando', cod_5105_1: 'caminata', cod_t_1: 'caminata', zigzag_marcas_1: 'caminata', prep_movi_6: 'rotacion_toracica', stepup_f_1: 'saltos_cajon_bajo', stepup_f_2: 'saltos_cajon_bajo', stepup_f_4: 'saltos_cajon_bajo', stepup_f_5: 'saltos_cajon_bajo', conf_valentia_2: 'hablar_comunicar', conf_valentia_3: 'hablar_comunicar' };
for (const e of LIB_FISICO) if (MOTION_FIX[e.id]) e.motion = MOTION_FIX[e.id];
