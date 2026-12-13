// Feed de fútbol personalizado. Mismo motor: afinidad por etiquetas + frescura + exploración + comodín.
// Aviso: las frases marcadas src:'atribuida' son de circulación popular; verifica antes de citarlas como textuales.
import { clamp } from './recommender.js';
import { VIDEOS } from './videos_data.js';
const I = (id, type, tags, title, body, o = {}) => ({ id, type, tags, title, body, mood: o.mood || 'any', q: o.q || title, who: o.who || null, src: o.src || null, pos: o.pos || 'all' });
export const FEED = [
  I('q_jordan', 'frase', ['resiliencia', 'confianza'], 'He fallado más de 9.000 tiros…', 'Por eso tengo éxito. — Michael Jordan (anuncio Nike, 1997)', { who: 'Michael Jordan', src: 'documentada', mood: 'low' }),
  I('q_cr7', 'frase', ['confianza', 'resiliencia'], 'El talento sin trabajo no es nada', 'Idea que Cristiano Ronaldo repite en entrevistas sobre su disciplina.', { who: 'Cristiano Ronaldo', src: 'atribuida' }),
  I('q_messi', 'frase', ['resiliencia'], 'Comienzas a luchar por un sueño y luego llegan los obstáculos', 'Idea de Lionel Messi sobre insistir hasta lograrlo.', { who: 'Lionel Messi', src: 'atribuida' }),
  I('q_kobe', 'frase', ['enfoque'], 'Lo importante es el proceso', 'Disfruta el trabajo de cada día y el resultado llegará como consecuencia. Idea propia.'),
  I('l_scan', 'lección', ['escaneo', 'decision'], 'Los centrocampistas miran antes de recibir', 'Los mejores miran el campo unas 6 veces cada 10 s. Haz 2 miradas antes de cada toque.', { q: 'Xavi Iniesta escaneo mirar antes de recibir', pos: ['MC', '10'] }),
  I('l_10', 'lección', ['posicion', 'desmarque'], 'El 10 vive entre líneas', 'Recibe de perfil, protege con el cuerpo, gira o filtra. No te escondas detrás del volante rival.', { pos: ['10'], q: 'mediapunta recibir entre líneas' }),
  I('l_ext', 'lección', ['1v1', 'posicion'], 'El extremo decide en 2 segundos', 'Pregúntate: ¿cruce o diagonal? Mira defensa y arquero antes del 1v1.', { pos: ['EX'], q: 'extremo 1 contra 1 decisión' }),
  I('l_9', 'lección', ['desmarque', 'remate'], 'El delantero ataca el primer poste', 'Los goles se hacen por movimiento previo: falsa carrera, ataca el espacio, pasa por detrás.', { pos: ['DC'], q: 'delantero movimientos área primer poste' }),
  I('l_mix', 'lección', ['posicion', 'decision'], 'El volante mixto es el motor', 'Te ofreces, recibes de frente, pasas rápido y llegas al área. Sin balón también juegas.', { pos: ['MC'], q: 'volante mixto motor del equipo' }),
  I('l_magia', 'lección', ['confianza', 'regate'], 'Tu magia sí funciona en el partido', 'Usa un truco solo cuando haya espacio de 2 m y el defensa esté de frente. Una vez por partido, sin presión.', { q: 'cómo usar regates en el partido decisión' }),
  I('m_ansiedad', 'lección', ['respiracion', 'enfoque'], '4 respiraciones antes de salir', 'Inhala 4 s, sostén 4, exhala 6. Repite 4 veces. Baja pulso y ayuda a enfocarte.', { mood: 'low', q: 'respiración antes del partido ansiedad' }),
  I('m_error', 'lección', ['resiliencia', 'enfoque'], 'Después del error: "siguiente"', 'El error dura 3 segundos. Respira, di tu palabra y corre al espacio. Rutina > pensamiento.', { mood: 'low', q: 'cómo olvidar un error en el partido' }),
  I('m_visual', 'lección', ['visualizacion', 'confianza'], 'Ver la jugada antes de jugarla', 'Dedica 3 minutos a ver tu mejor jugada con todos los detalles. El cerebro entrena así.', { mood: 'low', q: 'visualización deportiva' }),
  I('h_pie', 'lección', ['pie_debil', 'control'], 'El pie débil se entrena, no se tiene', 'Con 10 min al día, 6 semanas cambian tu juego. Primero control, luego pase, luego remate.', { q: 'entrenar pie débil jugadores' }),
  I('h_explosivo', 'lección', ['explosividad', 'salto'], 'Explosividad segura a los 14', 'Pliometría de bajo volumen y buen aterrizaje. Calidad > cantidad: crecimiento sano.', { q: 'pliometría adolescentes fútbol segura' }),
  I('h_sueno', 'lección', ['prevencion', 'movilidad'], 'Dormir es entrenar', 'Duerme 8–10 h. La hormona de crecimiento y la recuperación pasan en el sueño profundo.', { q: 'sueño y rendimiento jóvenes deportistas' }),
  I('h_comida', 'lección', ['prevencion'], 'Comer para crecer y rendir', 'Proteína en cada comida, carbohidratos antes de entrenar y agua durante el día.', { q: 'alimentación futbolista adolescente' }),
  I('v_regates', 'video', ['regate', '1v1', 'finta'], 'Regates en espacio corto', 'Busca clips de croqueta, elástico y ruleta desde 3 ángulos y repítelos.', { q: 'regates en espacio corto fútbol tutorial' }),
  I('v_remate', 'video', ['remate', 'precision'], 'Remates de primera: análisis', 'Observa el pie de apoyo, la mirada y la postura en 5 goles de primera.', { q: 'análisis remate de primera técnica', pos: ['DC', '10', 'EX'] }),
  I('v_entrevistas', 'video', ['confianza', 'resiliencia'], 'Entrevistas de grandes: mentalidad', 'Busca entrevistas largas donde hablen de rutina, errores y presión.', { q: 'entrevista futbolista mentalidad entrenamiento' }),
  I('v_tactica', 'video', ['posicion', 'decision', 'presion'], 'Cómo presiona un equipo moderno', 'Mira un partido completo mirando solo a los jugadores sin balón durante 5 min.', { q: 'análisis táctico presión fútbol moderno' }),
  I('v_entreno', 'video', ['control', 'primer_toque'], 'Entrenamientos de élite en casa', 'Copia 1 ejercicio y súbelo a tu bitácora.', { q: 'entrenamiento individual con balón en casa nivel profesional' }),
  I('r_modric', 'historia', ['posicion', 'decision', 'resiliencia'], 'Modrić: el motor que nunca se rindió', 'Creció en guerra y fue Balón de Oro. Mira cómo mueve el cuerpo y mira antes de recibir.', { who: 'Luka Modrić', q: 'Modrić análisis de juego movimiento sin balón', pos: ['MC', '10'] }),
  I('r_kdb', 'historia', ['pase', 'decision'], 'De Bruyne: visión y pase', 'Observa cómo prepara el cuerpo antes de pasar y a quién mira.', { who: 'Kevin De Bruyne', q: 'De Bruyne análisis pase y visión', pos: ['MC', '10'] }),
  I('r_vini', 'historia', ['regate', '1v1', 'explosividad'], 'Vini Jr: 1v1 a máxima velocidad', 'Aprende su primer toque para dejar al defensa de espaldas.', { who: 'Vinícius Jr.', q: 'Vinicius Jr análisis regate 1v1', pos: ['EX'] }),
  I('r_cr7', 'historia', ['explosividad', 'enfoque', 'remate'], 'Cristiano: cuidado por el detalle', 'Preparación física, sueño y repetición. Mira su rutina de remate.', { who: 'Cristiano Ronaldo', q: 'Cristiano Ronaldo rutina entrenamiento', pos: ['DC', 'EX'] }),
  I('r_messi', 'historia', ['control', 'primer_toque', 'decision'], 'Messi: controla para decidir', 'Su primer toque ya es una decisión. Mira cómo orienta antes de cualquier regate.', { who: 'Lionel Messi', q: 'Messi análisis primer toque y movimiento', pos: ['10', 'EX', 'DC'] }),
];
// ---- Contenido escrito (frases, lecciones, micro-retos y datos). Solo fútbol, apto para 14 años. ----
// src:'documentada' = cita con fuente conocida; 'atribuida' = circulación popular (verifica antes de citar); sin autor = idea propia.
const X = (id, type, tags, title, body, o = {}) => I(id, type, tags.split(','), title, body, o);
const L = (pos) => (pos ? pos.split(',') : 'all');
const EXTRA = [
  // --- Frases ---
  ['qx_cruyff1', 'frase', 'decision,pase', 'Jugar fútbol es simple, pero jugar un fútbol simple es lo más difícil', 'Johan Cruyff.', { who: 'Johan Cruyff', src: 'atribuida' }],
  ['qx_cruyff2', 'frase', 'resiliencia,enfoque', 'Cada desventaja tiene su ventaja', 'Johan Cruyff. Busca qué te enseña cada situación difícil.', { who: 'Johan Cruyff', src: 'atribuida', mood: 'low' }],
  ['qx_jordan2', 'frase', 'resiliencia,confianza', 'Puedo aceptar el fracaso, todos fallamos. Lo que no acepto es no intentarlo', 'Michael Jordan.', { who: 'Michael Jordan', src: 'atribuida', mood: 'low' }],
  ['qx_jordan3', 'frase', 'decision,enfoque', 'El talento gana partidos, pero el trabajo en equipo y la inteligencia ganan campeonatos', 'Idea atribuida a Michael Jordan.', { who: 'Michael Jordan', src: 'atribuida' }],
  ['qx_messi2', 'frase', 'resiliencia,confianza', 'Tardé 17 años y 114 días en ser un éxito de la noche a la mañana', 'Atribuida a Lionel Messi sobre el trabajo invisible detrás del éxito.', { who: 'Lionel Messi', src: 'atribuida', mood: 'low' }],
  ['qx_pele', 'frase', 'rutina,resiliencia', 'El éxito no es un accidente: es trabajo, perseverancia y amor por lo que haces', 'Atribuida a Pelé.', { who: 'Pelé', src: 'atribuida' }],
  ['qx_kobe2', 'frase', 'rutina,enfoque', 'Si te enamoras del proceso, el resultado llega solo', 'Idea que Kobe Bryant defendía en sus entrevistas.', { who: 'Kobe Bryant', src: 'atribuida' }],
  ['qx_laotse', 'frase', 'rutina,resiliencia', 'Un viaje de mil millas empieza con un solo paso', 'Lao Tsé, Tao Te Ching.', { who: 'Lao Tsé', src: 'documentada', mood: 'low' }],
  ['qx_ali2', 'frase', 'resiliencia,enfoque', 'Lo que te hace campeón es lo que hay en tu interior: deseo, sueño, visión', 'Muhammad Ali.', { who: 'Muhammad Ali', src: 'atribuida' }],
  ['qx_modric', 'frase', 'resiliencia,confianza', 'Las dificultades de la niñez me hicieron más fuerte', 'Idea de Luka Modrić sobre cómo su infancia moldeó su carácter.', { who: 'Luka Modrić', src: 'atribuida', mood: 'low' }],
  ['qx_dur', 'frase', 'rutina,enfoque', 'Somos lo que hacemos cada día. La excelencia es un hábito', 'Del filósofo Will Durant, resumiendo a Aristóteles.', { who: 'Will Durant', src: 'atribuida' }],
  ['qx_n1', 'frase', 'resiliencia,confianza', 'El error no te define: lo que haces después, sí', 'Idea propia.', { mood: 'low' }],
  ['qx_n2', 'frase', 'rutina,enfoque', 'Pequeño y diario le gana a enorme y de vez en cuando', 'Idea propia.'],
  ['qx_n3', 'frase', 'confianza,enfoque', 'No compitas con los demás: compite con el jugador que eras ayer', 'Idea propia.', { mood: 'low' }],
  ['qx_n4', 'frase', 'decision,escaneo', 'El mejor pase empieza con una mirada', 'Idea propia.'],
  ['qx_n5', 'frase', 'respiracion,enfoque', 'Los nervios son energía: respira y conviértela en fuerza', 'Idea propia.', { mood: 'low' }],
  ['qx_n6', 'frase', 'confianza,resiliencia', 'Si te da miedo fallar, estás cerca de crecer', 'Idea propia.', { mood: 'low' }],
  ['qx_n7', 'frase', 'rutina,control', 'Cada toque cuenta: ninguno es “solo uno más”', 'Idea propia.'],
  ['qx_n8', 'frase', 'enfoque,resiliencia', 'Juega el siguiente balón, no el anterior', 'Idea propia.', { mood: 'low' }],
  ['qx_n9', 'frase', 'confianza,rutina', 'La confianza se construye en el entrenamiento que nadie ve', 'Idea propia.', { mood: 'low' }],
  ['qx_n10', 'frase', 'prevencion,rutina', 'Descansar también es entrenar', 'Idea propia.'],
  ['qx_n11', 'frase', 'resiliencia,confianza', 'Estar en el banco hoy es una oportunidad de prepararte mejor para mañana', 'Idea propia.', { mood: 'low' }],
  ['qx_n12', 'frase', 'enfoque,decision', 'Piensa rápido, pero antes mira', 'Idea propia.'],
  ['qx_n13', 'frase', 'confianza,regate', 'Atrévete a pedir el balón cuando más pesa', 'Idea propia.', { mood: 'low' }],
  ['qx_n14', 'frase', 'resiliencia,confianza', 'Perder te muestra qué entrenar. Ganar te muestra qué repetir', 'Idea propia.', { mood: 'low' }],
  // --- Lecciones tácticas por posición ---
  ['lx_mc1', 'lección', 'posicion,escaneo', 'Volante: ofrécete en el ángulo, no en la línea', 'Colócate en diagonal respecto al compañero con balón para que el pase tenga ángulo y el rival no lo corte.', { pos: L('MC'), q: 'volante ofrecerse ángulo de pase' }],
  ['lx_mc2', 'lección', 'posicion,decision', 'Volante: el tercer hombre', 'Si A pasa a B, C ya debe estar moviéndose. Anticipa el rebote del pase para llegar libre.', { pos: L('MC'), q: 'tercer hombre combinación fútbol' }],
  ['lx_mc3', 'lección', 'escaneo,primer_toque', 'Volante: decide antes de recibir', 'Mira, elige el pase y solo entonces controla hacia ese lado. El primer toque ya es la mitad de la jugada.', { pos: L('MC,10'), q: 'primer toque orientado volante' }],
  ['lx_mc4', 'lección', 'posicion,presion', 'Volante: cierra el pase interior', 'Al presionar, tapa la línea de pase hacia el centro y empuja al rival hacia la banda. Ahí se roba.', { pos: L('MC'), q: 'cómo presionar cerrando línea de pase' }],
  ['lx_mc5', 'lección', 'posicion,decision', 'Volante: equilibrio con el lateral', 'Cuando el lateral sube, tú cubres su espalda. Hablen: “subo / cubro”.', { pos: L('MC'), q: 'coberturas del volante mixto' }],
  ['lx_mc6', 'lección', 'pase,decision', 'Volante: pasa y muévete', 'Después de pasar no te quedes mirando. Busca otro espacio para volver a ser opción.', { pos: L('MC'), q: 'pasar y moverse fútbol' }],
  ['lx_mc7', 'lección', 'resistencia,posicion', 'Volante mixto: trabaja en las dos áreas', 'Llega al área rival sin descuidar tu zona. Mide los tiempos de tus carreras largas.', { pos: L('MC'), q: 'mediocampista llegada al área' }],
  ['lx_mc8', 'lección', 'giro,primer_toque', 'Gira con el pie lejano', 'Recibe con el pie más lejano del rival y gira en un toque. Practícalo con una pared.', { pos: L('MC,10'), q: 'recibir y girar con pie lejano' }],
  ['lx_mc9', 'lección', 'escaneo,posicion', 'Mira la espalda del rival', 'Antes de recibir, ubica dónde está el volante rival. Si está pegado, juega de primera.', { pos: L('MC'), q: 'escaneo del mediocentro' }],
  ['lx_mc10', 'lección', 'posicion,presion', 'Presión tras pérdida: 5 segundos', 'Al perder, el más cercano presiona de inmediato y los demás cierran pases. Los primeros 5 segundos deciden.', { q: 'presión tras pérdida 5 segundos' }],
  ['lx_10a', 'lección', 'posicion,desmarque', 'El 10: ocupa el espacio entre defensa y mediocampo', 'Colócate donde el volante rival no te ve a la vez que el central. Pide con la mano y recibe de perfil.', { pos: L('10'), q: 'mediapunta espacio entre líneas' }],
  ['lx_10b', 'lección', 'pase,decision', 'El 10: tres opciones antes de recibir', 'Ten claras: pase filtrado, pared o remate. Elige según la posición del central.', { pos: L('10'), q: 'mediapunta decisión pase filtrado' }],
  ['lx_10c', 'lección', 'giro,primer_toque', 'El 10: gira sin pensar', 'Recibe de espaldas, siente al rival con el brazo y gira hacia el lado libre. Tu primer toque es tu giro.', { pos: L('10'), q: 'mediapunta giro recibir de espaldas' }],
  ['lx_10d', 'lección', 'remate,precision', 'El 10: remata fuera del área también', 'Si te dejan espacio, patea a media distancia raso y al palo. Obliga al rival a salir.', { pos: L('10,MC'), q: 'remate media distancia técnica' }],
  ['lx_10e', 'lección', 'posicion,presion', 'El 10: tu defensa es presionar al pivote', 'Tu trabajo sin balón es molestar al volante rival para que no mire. Presiona con inteligencia.', { pos: L('10'), q: 'mediapunta presión al pivote' }],
  ['lx_10f', 'lección', 'pase,decision', 'El 10: el pase al espacio, no al pie', 'Pasa donde estará tu compañero en un segundo. Para eso necesitas mirar sus movimientos.', { pos: L('10'), q: 'pase al espacio filtrado' }],
  ['lx_10g', 'lección', 'desmarque,posicion', 'El 10: aparece por sorpresa', 'Cuando el delantero baja, sube tú. Cuando el delantero fija, rompe tú. Se turnan.', { pos: L('10,DC'), q: 'mediapunta y delantero combinación' }],
  ['lx_9a', 'lección', 'desmarque,remate', 'Delantero: la carrera primero, el remate después', 'Fíjate en el central, muévete a su espalda y ataca el espacio cuando el pase sale.', { pos: L('DC'), q: 'delantero desmarque a la espalda del central' }],
  ['lx_9b', 'lección', 'remate,precision', 'Delantero: al palo, no al guardameta', 'Apunta a la zona alejada del arquero. Un remate al palo con calma vale más que uno fuerte al centro.', { pos: L('DC'), q: 'definición delantero técnica' }],
  ['lx_9c', 'lección', 'posicion,control', 'Delantero: de espaldas, protege', 'Abre los brazos, apoya el cuerpo y toca de pared para que suban los compañeros.', { pos: L('DC'), q: 'delantero pivote protección del balón' }],
  ['lx_9d', 'lección', 'desmarque,decision', 'Delantero: la falsa carrera', 'Un paso hacia el balón, dos hacia el espacio. Cambia de ritmo para ganar al defensor.', { pos: L('DC'), q: 'delantero desmarque de ruptura falsa carrera' }],
  ['lx_9e', 'lección', 'remate,volea', 'Delantero: remata de primera', 'Cuando el balón llega bien, no lo controles si tienes ángulo: la primera es la mejor.', { pos: L('DC'), q: 'remate de primera delantero' }],
  ['lx_9f', 'lección', 'presion,posicion', 'Delantero: presiona primero', 'Corre en curva para cerrar el pase al central y empuja la salida hacia un lado.', { pos: L('DC'), q: 'delantero presión carrera curva' }],
  ['lx_9g', 'lección', 'juego_aereo,posicion', 'Cabecear: ataca la pelota', 'Salta ligeramente antes, usa la frente, mira el balón hasta tocarlo y mueve el cuerpo hacia el balón.', { pos: L('DC'), q: 'técnica de cabeceo' }],
  ['lx_ex1', 'lección', '1v1,regate', 'Extremo: ataca el pie de apoyo', 'Lleva el balón hacia el pie de apoyo del defensor: es el que le cuesta mover.', { pos: L('EX'), q: 'extremo 1 contra 1 pie de apoyo' }],
  ['lx_ex2', 'lección', 'centro,precision', 'Extremo: centra raso o al segundo palo', 'Elige según los movimientos: raso al punto de penal si hay delantero llegando, alto al segundo palo si no.', { pos: L('EX'), q: 'centros extremo técnica' }],
  ['lx_ex3', 'lección', 'velocidad,posicion', 'Extremo: abre el campo', 'Pisa la cal. Al abrir la cancha, el lateral rival se separa del central y aparece el espacio.', { pos: L('EX'), q: 'extremo ancho abrir la cancha' }],
  ['lx_ex4', 'lección', 'regate,decision', 'Extremo: cambia de ritmo, no solo de pierna', 'Frena un instante y acelera. El cambio de ritmo supera más defensores que muchas fintas.', { pos: L('EX'), q: 'cambio de ritmo regate extremo' }],
  ['lx_ex5', 'lección', 'remate,posicion', 'Extremo invertido: corta hacia adentro', 'Si juegas con tu perfil cambiado, recorta al medio y remata con tu pierna buena al segundo palo.', { pos: L('EX'), q: 'extremo invertido corte al centro remate' }],
  ['lx_ex6', 'lección', 'presion,posicion', 'Extremo: vuelve y ayuda', 'Cuando el rival tiene balón en tu banda, junto al lateral cierra el pase interior. Ese esfuerzo se nota.', { pos: L('EX'), q: 'extremo repliegue defensivo' }],
  ['lx_ex7', 'lección', 'pase,desmarque', 'Extremo: pared con el lateral', 'Pasa al lateral, corre al espacio y recibe de vuelta. Es la forma más simple de superar a un rival.', { pos: L('EX'), q: 'combinación extremo lateral pared' }],
  ['lx_g1', 'lección', 'escaneo,decision', 'Antes de cada recepción, hazte tres preguntas', '¿Dónde está el rival? ¿Quién está libre? ¿A qué lado giro? Se responde en un segundo si miras antes.', { q: 'escaneo antes de recibir tres preguntas' }],
  ['lx_g2', 'lección', 'posicion,decision', 'Juega en triángulos', 'Con tres jugadores en triángulo siempre hay una línea de pase libre. Búscalo en cada jugada.', { q: 'triángulos de pase fútbol' }],
  ['lx_g3', 'lección', 'decision,presion', 'Pasa de lado para abrir al rival', 'Si no hay espacio al frente, cambia el juego al otro lado. Mover al rival crea espacio.', { q: 'cambio de orientación fútbol' }],
  ['lx_g4', 'lección', 'posicion,decision', 'Juega entre líneas con un toque', 'Cuando recibes en medio de rivales, un toque rápido te quita presión: piensa antes, toca una vez.', { q: 'jugar a un toque entre líneas' }],
  ['lx_g5', 'lección', 'posicion,presion', 'Defender es anticipar', 'Mira el cuerpo del rival, no el balón. El cuerpo avisa a dónde va a pasar.', { q: 'cómo anticipar defender' }],
  ['lx_g6', 'lección', 'presion,decision', 'Presiona en equipo o no presiones', 'Si el compañero no cierra el pase, tu presión no sirve. Hablen y salgan juntos.', { q: 'presión coordinada en equipo' }],
  ['lx_g7', 'lección', 'posicion,decision', 'La pausa también es táctica', 'A veces lo mejor es parar el balón y bajar el ritmo para que el equipo se acomode.', { q: 'pausa en el fútbol táctica' }],
  ['lx_g8', 'lección', 'pase,precision', 'Pasa con el pie correcto', 'Pasa con el pie lejano al rival para protegerte, y apunta al pie lejano del compañero.', { q: 'pase al pie correcto' }],
  ['lx_g9', 'lección', 'decision,confianza', 'Habla: “hombre”, “solo”, “tiempo”', 'Una palabra clara evita un error. Informa a tu compañero lo que tú ves y él no.', { q: 'comunicación en el fútbol' }],
  ['lx_g10', 'lección', 'posicion,decision', 'Ocupa un carril, no una zona', 'Dos jugadores en el mismo carril se estorban. Reparte la cancha en carriles y ocúpalos distinto.', { q: 'juego de posición carriles' }],
  ['lx_g11', 'lección', 'control,primer_toque', 'El primer toque es el pase al espacio', 'Un buen control sale de tu cuerpo hacia donde quieres ir. Controla con intención.', { q: 'control orientado fútbol tutorial' }],
  ['lx_g12', 'lección', 'decision,posicion', 'Si el rival cierra, juega al tercer hombre', 'Cuando el pase directo está cubierto, busca al que está detrás: el pase en tres rompe líneas.', { q: 'tercer hombre fútbol táctica' }],
  ['lx_g13', 'lección', 'desmarque,decision', 'Pide el balón con la cabeza arriba', 'Un desmarque sin mirar es un desmarque sin pase. Mira al que tiene el balón antes de moverte.', { q: 'desmarque cómo pedir el balón' }],
  ['lx_g14', 'lección', 'posicion,presion', 'Cuando pierdas el balón, no mires: corre', 'Los tres primeros segundos tras la pérdida son tu mejor oportunidad de recuperar.', { q: 'transición defensiva fútbol' }],
  ['lx_g15', 'lección', 'posicion,decision', 'En espacios reducidos, el cuerpo es un escudo', 'Coloca el cuerpo entre el balón y el rival, el balón en el pie más lejano.', { q: 'fútbol en espacios reducidos protección' }],
  ['lx_g16', 'lección', 'regate,1v1', 'Primero la finta de cuerpo, luego el regate', 'El defensor mira tu cadera. Mueve el hombro y el torso antes de tocar el balón.', { q: 'finta de cuerpo fútbol tutorial' }],
  ['lx_g17', 'lección', 'control,regate', 'Conduce con el exterior para ir rápido, con el interior para proteger', 'Cada parte del pie tiene su función. Practica las dos.', { q: 'conducción exterior interior' }],
  ['lx_g18', 'lección', 'pase,precision', 'El pase tiene tres partes: pie de apoyo, contacto, seguimiento', 'El pie de apoyo apunta al objetivo, golpea el centro del balón y sigue el movimiento con la pierna.', { q: 'técnica de pase pie de apoyo' }],
  ['lx_g19', 'lección', 'remate,precision', 'Para rematar con fuerza, apoya al lado del balón', 'El pie de apoyo a un palmo del balón y apuntando al arco. Contacto con el empeine total.', { q: 'cómo patear fuerte técnica' }],
  ['lx_g20', 'lección', 'decision,escaneo', 'Mira dos pases adelante', 'No solo a quién vas a pasar, sino a quién pasará él. Piensa en jugadas, no en toques.', { q: 'visión de juego mediocampista' }],
  ['lx_g21', 'lección', 'velocidad,posicion', 'La velocidad de pensamiento gana a la de piernas', 'Si decides antes, llegas antes. Entrena escaneando y decidiendo rápido.', { q: 'velocidad de pensamiento fútbol' }],
  ['lx_g22', 'lección', 'posicion,decision', 'Cuando el equipo gana, reduce riesgos. Cuando pierde, asume más', 'Adapta tu juego al marcador y al tiempo. Es parte de la inteligencia táctica.', { q: 'gestión del partido táctica' }],
  ['lx_g23', 'lección', 'decision,posicion', 'El pase seguro también es un buen pase', 'No todo pase tiene que ser filtrado. Mantener la posesión cansa al rival.', { q: 'posesión de balón paciencia fútbol' }],
  ['lx_g24', 'lección', 'escaneo,posicion', 'Ubica tus referencias en la cancha', 'Cada jugador tiene referencias: líneas, círculo, área. Úsalas para ubicarte sin mirar el suelo.', { q: 'orientación espacial en el fútbol' }],
  ['lx_g25', 'lección', 'control,coordinacion', 'Entrena con los dos pies cada día', 'Dos minutos con el pie débil en cada sesión valen más que 20 minutos una vez por semana.', { q: 'entrenar pie débil cada día' }],
  // --- Cancha pequeña / futsal / formativo ---
  ['lx_s1', 'lección', 'control,regate', 'Cancha chica, toques cortos', 'En espacios pequeños gana quien tiene el control más corto: usa suela, interior y exterior sin alejar el balón.', { q: 'fútbol espacios reducidos técnica' }],
  ['lx_s2', 'lección', 'posicion,decision', 'Futsal te enseña a decidir rápido', 'Menos espacio, menos tiempo: practica futsal para mejorar el primer toque y el pase corto.', { q: 'futsal técnica individual' }],
  ['lx_s3', 'lección', 'pase,pared', 'La pared es tu mejor amiga en espacios cortos', 'Pasa y muévete: la pared supera a un rival sin driblar.', { q: 'pared en futsal' }],
  ['lx_s4', 'lección', 'regate,control', 'La suela para cambiar de dirección', 'Arrastra el balón con la suela para cambiar de sentido. Es la base de croquetas y giros.', { q: 'suela fútbol sala técnica' }],
  ['lx_s5', 'lección', 'posicion,decision', 'Juegos de 3 contra 3 enseñan más que mucha teoría', 'Más toques, más decisiones, más goles. Busca partidos reducidos con amigos.', { q: 'juego reducido 3 contra 3 fútbol formativo' }],
  ['lx_s6', 'lección', 'rutina,confianza', 'En la formación, el proceso importa más que el resultado', 'Un buen entrenador valora tu progreso y tu actitud. Pide feedback tras cada entreno.', { mood: 'low', q: 'fútbol formativo valores desarrollo' }],
  ['lx_s7', 'lección', 'control,regate', 'Entrena en espacios de 2x2 metros', 'Con una baldosa o un cuadrado de cinta ya practicas toques cortos, suelas y giros.', { q: 'entrenar fútbol en poco espacio' }],
  ['lx_s8', 'lección', 'agilidad,coordinacion', 'Pies rápidos, cabeza arriba', 'Mientras trabajas con el balón, levanta la mirada cada 3 toques. El escaneo se forma con repeticiones.', { q: 'escaneo mientras conduces' }],
  // --- Pruebas y fichajes ---
  ['lx_p1', 'lección', 'confianza,enfoque', 'En una prueba, muestra tu juego sencillo', 'Los ojeadores buscan decisiones inteligentes y constancia, no solo trucos. Haz lo básico muy bien.', { mood: 'low', q: 'cómo afrontar pruebas de fútbol consejos' }],
  ['lx_p2', 'lección', 'confianza,enfoque', 'Antes de la prueba: duerme, come y llega temprano', 'Cena ligera, hidratación y estiramientos. La preparación empieza el día anterior.', { mood: 'low', q: 'preparar prueba fútbol club' }],
  ['lx_p3', 'lección', 'decision,confianza', 'Habla durante la prueba', 'Comunicarse con compañeros muestra liderazgo. Aunque no te conozcan, pide balón, indica y anima.', { q: 'liderazgo y comunicación en cancha' }],
  ['lx_p4', 'lección', 'resiliencia,confianza', 'Si no quedas, tampoco termina tu camino', 'Muchos futbolistas fueron rechazados antes de triunfar. Pide recomendaciones y vuelve a intentarlo.', { mood: 'low', q: 'futbolistas rechazados en pruebas que triunfaron' }],
  ['lx_p5', 'lección', 'rutina,enfoque', 'Lleva un cuaderno de partidos', 'Anota qué hiciste bien y qué mejorar. En pruebas podrás explicar tu progreso con ejemplos.', { q: 'diario deportivo futbolista' }],
  ['lx_p6', 'lección', 'enfoque,confianza', 'Primer minuto de la prueba: toca el balón', 'Pide una pared fácil y gana confianza con tu primer pase. Después irás soltando.', { mood: 'low', q: 'nervios en prueba fútbol cómo empezar' }],
  ['lx_p7', 'lección', 'rutina,prevencion', 'Cuida tu equipamiento y puntualidad', 'Botas limpias, canilleras, ropa de repuesto y agua. Los detalles hablan de tu profesionalismo.', { q: 'qué llevar a una prueba de fútbol' }],
  ['lx_p8', 'lección', 'confianza,decision', 'Juega para el equipo en la prueba', 'Un pase al compañero libre dice más de ti que un tiro forzado. Los clubes buscan jugadores de equipo.', { q: 'cómo destacar en prueba de selección' }],
  // --- Mentalidad / ansiedad ---
  ['mx_1', 'lección', 'respiracion,enfoque', 'Respiración 4-4-6 antes de entrar', 'Inhala 4 segundos, sostén 4 y exhala 6. Hazlo cuatro veces para bajar el pulso.', { mood: 'low', q: 'respiración para calmar los nervios deportista' }],
  ['mx_2', 'lección', 'respiracion,confianza', 'Respira con el abdomen', 'Pon una mano en la panza: debe subir al inhalar. La respiración abdominal calma más que la rápida.', { mood: 'low', q: 'respiración diafragmática deportistas' }],
  ['mx_3', 'lección', 'enfoque,confianza', 'Una palabra clave', 'Elige una palabra: “calma”, “mira”, “siguiente”. Repítela cuando sientas nervios para volver al juego.', { mood: 'low', q: 'palabra clave psicología deportiva' }],
  ['mx_4', 'lección', 'visualizacion,confianza', 'Visualiza tres jugadas antes del partido', 'Imagina un control, un pase y un remate perfectos. Siente el balón, el sonido y la respiración.', { mood: 'low', q: 'visualización antes del partido' }],
  ['mx_5', 'lección', 'resiliencia,enfoque', 'La regla de los 3 segundos', 'Tras un error, respira, di “siguiente” y mueve el cuerpo. El resto del partido te necesita.', { mood: 'low', q: 'cómo manejar un error en el partido' }],
  ['mx_6', 'lección', 'confianza,enfoque', 'Los nervios significan que te importa', 'Sentirlos es normal. Aprende a convertirlos en atención y energía.', { mood: 'low', q: 'nervios antes de jugar es normal' }],
  ['mx_7', 'lección', 'confianza,resiliencia', 'Háblate como a un amigo', 'Si un amigo falla, le dices “tranquilo, a la siguiente”. Dítelo también a ti.', { mood: 'low', q: 'diálogo interno positivo deporte' }],
  ['mx_8', 'lección', 'enfoque,rutina', 'Rutina pre-partido de 10 minutos', 'Escucha música, estira, respira 4-4-6, visualiza y repasa tu palabra clave. Repite siempre el mismo orden.', { mood: 'low', q: 'rutina pre-partido futbolista' }],
  ['mx_9', 'lección', 'confianza,resiliencia', 'Compárate solo contigo', 'Anota una mejora cada semana: un control, un pase, un hábito. Eso es progreso real.', { mood: 'low', q: 'progreso personal deportistas jóvenes' }],
  ['mx_10', 'lección', 'enfoque,respiracion', 'Ancla tus pies al suelo', 'Cuando te sientas acelerado, siente tus botas, tus pies y tu respiración. Ancla el cuerpo para calmar la mente.', { mood: 'low', q: 'técnica de anclaje calmar nervios deportistas' }],
  ['mx_11', 'lección', 'confianza,resiliencia', 'Habla con alguien de confianza', 'Contarle a un entrenador, madre, padre o amigo lo que sientes lo hace más pequeño. No estás solo.', { mood: 'low', q: 'hablar de nervios con el entrenador' }],
  ['mx_12', 'lección', 'enfoque,rutina', 'Ritual de calma antes de un penal', 'Respira, mira la zona, elige y patea sin cambiar de idea. Decidir pronto quita nervios.', { mood: 'low', q: 'cómo cobrar un penal mentalidad' }],
  ['mx_13', 'lección', 'confianza,enfoque', 'Acostúmbrate poco a poco a la presión', 'Prueba con un poco de presión: un cronómetro o un reto con un amigo. Sube el nivel solo cuando te sientas cómodo.', { mood: 'low', q: 'entrenar bajo presión futbolista' }],
  ['mx_14', 'lección', 'resiliencia,confianza', 'Los errores son datos, no condenas', 'Anota qué pasó, qué aprendes y qué haces distinto. Luego suéltalo.', { mood: 'low', q: 'aprender de los errores deporte' }],
  ['mx_15', 'lección', 'confianza,enfoque', 'Tres cosas que hiciste bien hoy', 'Antes de dormir, anótalas. Entrenas al cerebro para ver el progreso.', { mood: 'low', q: 'diario de gratitud deportista' }],
  ['mx_16', 'lección', 'enfoque,respiracion', 'Foco en lo que controlas', 'No controlas el árbitro ni el clima, sí tu actitud, tu esfuerzo y tu siguiente jugada.', { mood: 'low', q: 'lo que puedes controlar psicología deportiva' }],
  ['mx_17', 'lección', 'confianza,resiliencia', 'Si te presionan, recuerda por qué juegas', 'Juegas porque te gusta. Vuelve al disfrute y la presión pesa menos.', { mood: 'low', q: 'presión en el fútbol juvenil disfrutar' }],
  ['mx_18', 'lección', 'resiliencia,confianza', 'Si no juegas, sigue aprendiendo', 'La oportunidad llega a quien está listo. Aprende del que juega, cuida tu descanso y mejora un detalle cada día.', { mood: 'low', q: 'qué hacer si estás en el banco' }],
  ['mx_19', 'lección', 'enfoque,rutina', 'Apaga el ruido antes del partido', 'Deja el móvil, evita comparar y concéntrate en tu rutina. Menos ruido, más foco.', { mood: 'low', q: 'concentración antes del partido' }],
  ['mx_20', 'lección', 'respiracion,confianza', 'Si te late fuerte el corazón, es normal', 'Es tu cuerpo preparándose. Exhala lento y mueve las piernas para soltar.', { mood: 'low', q: 'nervios corazón latiendo antes de jugar' }],
  // --- Físico / casa / alimentación / sueño ---
  ['hx_1', 'lección', 'rutina,prevencion', 'Calienta 10 minutos, siempre', 'Trote suave, movilidad de cadera, skipping y tres aceleraciones. Previene lesiones y mejora tu rendimiento.', { q: 'calentamiento dinámico fútbol juvenil' }],
  ['hx_2', 'lección', 'core,fuerza', 'Core de 8 minutos', 'Plancha 30 s, plancha lateral 20 s por lado, dead bug 10 reps. Repite 2 rondas, tres veces por semana.', { q: 'rutina core futbolistas' }],
  ['hx_3', 'lección', 'fuerza,prevencion', 'Sentadillas con buena técnica primero', 'Rodillas alineadas con los pies, pecho arriba, talones en el suelo. La técnica protege tus rodillas.', { q: 'sentadilla técnica correcta' }],
  ['hx_4', 'lección', 'agilidad,coordinacion', 'Escalera de agilidad en casa', 'Dibuja una escalera con cinta: dos pies por cuadro, laterales y saltos. Dos minutos antes del balón.', { q: 'escalera de agilidad en casa' }],
  ['hx_5', 'lección', 'resistencia,prevencion', 'Resistencia: intervalos cortos', '30 s rápido y 30 s lento, 8 veces. Mejora tu aguante sin pasar horas corriendo.', { q: 'intervalos para futbolistas juveniles' }],
  ['hx_6', 'lección', 'prevencion,movilidad', 'Estira al terminar', 'Cuádriceps, isquios, aductores y gemelos, 30 s por zona. Respira lento.', { q: 'estiramientos después del entrenamiento fútbol' }],
  ['hx_7', 'lección', 'rutina,prevencion', 'Duerme 8 a 10 horas', 'En la adolescencia dormir es parte del entrenamiento: recuperas músculos y memoria. Acuéstate a la misma hora.', { q: 'sueño deportistas adolescentes' }],
  ['hx_8', 'lección', 'rutina,prevencion', 'Proteína y color en cada comida', 'Huevo, pollo, legumbres, lácteos, frutas y verduras. Variedad, no dietas raras.', { q: 'alimentación para futbolistas adolescentes' }],
  ['hx_9', 'lección', 'rutina,prevencion', 'Hidrátate todo el día', 'Un vaso al despertar y botella en el entreno. Bebe a lo largo del día, sin esperar a tener mucha sed.', { q: 'hidratación futbolistas' }],
  ['hx_10', 'lección', 'rutina,prevencion', 'Antes del partido: carbohidratos fáciles', 'Arroz, pasta o pan 2–3 horas antes, y algo ligero como fruta si falta poco. Evita lo muy graso.', { q: 'qué comer antes de un partido' }],
  ['hx_11', 'lección', 'rutina,prevencion', 'Después del partido: come y descansa', 'En la hora siguiente toma proteína y carbohidratos, y duerme bien.', { q: 'recuperación después del partido alimentación' }],
  ['hx_12', 'lección', 'explosividad,salto', 'Saltos con buen aterrizaje', 'Aterriza suave, rodillas alineadas y cadera atrás. Mejor pocas repeticiones bien hechas.', { q: 'pliometría segura adolescentes' }],
  ['hx_13', 'lección', 'equilibrio,prevencion', 'Equilibrio a un pie, 30 s por lado', 'Ojos abiertos, luego cerrados. Fortalece tobillo y rodilla.', { q: 'equilibrio a un pie ejercicio tobillo' }],
  ['hx_14', 'lección', 'prevencion,fuerza', 'Isquios fuertes, menos lesiones', 'Puente de glúteo a una pierna y curl nórdico asistido, 2 series de 6 a 8.', { q: 'isquios prevención lesiones futbolistas' }],
  ['hx_15', 'lección', 'prevencion,movilidad', 'Cuando creces rápido, ajusta la carga', 'En los estirones puedes sentir molestias en rodilla y talón. Habla con tu entrenador y dosifica.', { q: 'cuidados en el crecimiento adolescente deportista' }],
  ['hx_16', 'lección', 'rutina,fuerza', 'Plan semanal sencillo', 'Lunes técnica, martes fuerza, miércoles descanso activo, jueves velocidad, viernes técnica, fin de semana partido.', { q: 'plan semanal futbolista juvenil' }],
  ['hx_17', 'lección', 'velocidad,aceleracion', 'Arranca desde posición baja', 'Inclina el cuerpo, pasos cortos y potentes los primeros 5 metros. Después estírate.', { q: 'técnica de arranque sprint' }],
  ['hx_18', 'lección', 'rutina,prevencion', 'Desayuna antes de entrenar', 'Si entrenas por la mañana, un desayuno ligero con carbohidratos y proteína te da energía.', { q: 'desayuno deportista adolescente' }],
  ['hx_19', 'lección', 'prevencion,movilidad', 'Escucha tu cuerpo', 'Dolor leve de cansancio es normal; dolor agudo o que no pasa, avisa a un adulto o a un médico.', { q: 'dolor muscular vs lesión futbolista joven' }],
  ['hx_20', 'lección', 'rutina,enfoque', 'Hidrátate y desconecta pantallas antes de dormir', 'Apaga pantallas 30 minutos antes. Dormirás mejor y rendirás más.', { q: 'dormir mejor deportistas' }],
  // --- Análisis de jugadas de jugadores top ---
  ['jx_1', 'historia', 'escaneo,pase', 'De Bruyne: ve el pase antes de recibir', 'Fíjate en cómo gira la cabeza mientras el balón viaja. Ya sabe a quién jugará.', { who: 'Kevin De Bruyne', pos: L('10,MC'), q: 'De Bruyne análisis visión de juego' }],
  ['jx_2', 'historia', 'escaneo,decision', 'Modrić: el pase con el exterior', 'Usa el exterior para ocultar su intención. Practica con pared: dos toques, exterior, exterior.', { who: 'Luka Modrić', pos: L('MC,10'), q: 'Modrić análisis pase exterior' }],
  ['jx_3', 'historia', 'primer_toque,decision', 'Pedri: recibe en movimiento', 'Nunca espera parado: se acerca, recibe de perfil y devuelve en un toque.', { who: 'Pedri', pos: L('MC,10'), q: 'Pedri análisis recibir de perfil' }],
  ['jx_4', 'historia', 'regate,1v1', 'Messi: el regate empieza con los hombros', 'El defensor lo ve venir y aun así no llega: engaña con el cuerpo y cambia de ritmo.', { who: 'Lionel Messi', pos: L('10,EX'), q: 'Messi análisis regate cuerpo' }],
  ['jx_5', 'historia', 'remate,rutina', 'Cristiano: entrena el remate con ambos pies', 'Repite cientos de remates de distintos ángulos. Su remate de cabeza y de volea viene del trabajo.', { who: 'Cristiano Ronaldo', pos: L('DC,EX'), q: 'Cristiano análisis remate técnica' }],
  ['jx_6', 'historia', 'posicion,decision', 'Bellingham: llega al área sin balón', 'Su gran habilidad es llegar al momento justo. Practica el desmarque desde segunda línea.', { who: 'Jude Bellingham', pos: L('MC,10'), q: 'Bellingham análisis llegada al área' }],
  ['jx_7', 'historia', 'regate,velocidad', 'Vinícius: el primer toque largo para ganar espacio', 'Empuja el balón en velocidad y supera al lateral con dos toques. Analiza su primer toque.', { who: 'Vinícius Jr.', pos: L('EX'), q: 'Vinicius Jr análisis conducción velocidad' }],
  ['jx_8', 'historia', 'remate,regate', 'Salah: corta hacia adentro y remata a segundo palo', 'Recibe abierto, recorta y busca el segundo palo. Practica ese gesto con conos.', { who: 'Mohamed Salah', pos: L('EX'), q: 'Salah análisis remate segundo palo' }],
  ['jx_9', 'historia', 'pase,precision', 'James: el pase con la zurda', 'Su control orientado y el pase largo a un toque vienen de repetir con pared y poco espacio.', { who: 'James Rodríguez', pos: L('10'), q: 'James Rodríguez análisis pase zurda' }],
  ['jx_10', 'historia', 'posicion,decision', 'Valderrama: el ritmo lento que ordena', 'Carlos Valderrama jugaba con pausa, miraba y pasaba al espacio. Un modelo de volante creativo.', { who: 'Carlos Valderrama', pos: L('10,MC'), q: 'Valderrama análisis juego pausa pase' }],
  ['jx_11', 'historia', 'control,escaneo', 'Iniesta: protege con el cuerpo y suelta de primera', 'Orienta el cuerpo para esconder el balón y suelta justo antes de la presión.', { who: 'Andrés Iniesta', pos: L('MC,10'), q: 'Iniesta análisis control protección' }],
  ['jx_12', 'historia', 'pase,decision', 'Xavi: el pase simple en el momento justo', 'Pasa rápido, mira el espacio y se mueve. El juego simple bien hecho es el mejor.', { who: 'Xavi Hernández', pos: L('MC'), q: 'Xavi análisis escaneo juego simple' }],
  ['jx_13', 'historia', 'presion,resistencia', 'Kanté: presión inteligente', 'No es solo correr: anticipa y cierra pases. Mira cómo corta líneas de pase.', { who: 'N\'Golo Kanté', pos: L('MC'), q: 'Kanté análisis recuperación posicionamiento' }],
  ['jx_14', 'historia', 'posicion,decision', 'Rodri: el pivote que da pausa', 'Se coloca para ser opción y decide cuándo acelerar o frenar. Mira sus controles orientados.', { who: 'Rodri', pos: L('MC'), q: 'Rodri análisis pivote posicionamiento' }],
  ['jx_15', 'historia', 'remate,desmarque', 'Haaland: ataca el espacio y remata de primera', 'Corre a la espalda del central y define con pocos toques. Fíjate en su arranque.', { who: 'Erling Haaland', pos: L('DC'), q: 'Haaland análisis desmarque definición' }],
  ['jx_16', 'historia', 'velocidad,regate', 'Mbappé: arranque de 5 metros', 'Su aceleración inicial es la clave. Entrena la salida de 5 metros con pasos cortos.', { who: 'Kylian Mbappé', pos: L('DC,EX'), q: 'Mbappé análisis aceleración' }],
  ['jx_17', 'historia', 'pase,decision', 'Kroos: el cambio de orientación', 'Controla, mira y cambia el juego con un pase largo y limpio. Practica el pase largo con empeine.', { who: 'Toni Kroos', pos: L('MC'), q: 'Kroos análisis pase largo' }],
  ['jx_18', 'historia', 'regate,confianza', 'Ronaldinho: sonríe y atrévete', 'Su juego era alegre y creativo. Prueba un regate nuevo en cada entrenamiento libre.', { who: 'Ronaldinho', pos: L('10,EX'), q: 'Ronaldinho análisis regates técnica' }],
  ['jx_19', 'historia', 'resiliencia,confianza', 'Luis Díaz: hambre de ser mejor', 'Dejó su pueblo para jugar al más alto nivel. Trabajo, humildad y velocidad.', { who: 'Luis Díaz', pos: L('EX'), q: 'Luis Díaz historia superación' }],
  ['jx_20', 'historia', 'regate,1v1', 'Yamal: el 1 contra 1 con calma', 'A su edad ya decide con calma. Observa cómo espera el movimiento del defensor.', { who: 'Lamine Yamal', pos: L('EX'), q: 'Lamine Yamal análisis 1 contra 1' }],
  ['jx_21', 'historia', 'posicion,decision', 'Odegaard: recibe y gira hacia adelante', 'Siempre prepara el cuerpo para recibir y mirar al frente. Mejora tu perfil al recibir.', { who: 'Martin Odegaard', pos: L('10'), q: 'Odegaard análisis recepción y giro' }],
  ['jx_22', 'historia', 'confianza,resiliencia', 'Messi: de niño pequeño a leyenda', 'Fue de los más bajos de su categoría y se hizo grande con técnica y trabajo.', { who: 'Lionel Messi', q: 'Messi historia de niño' }],
  ['jx_23', 'historia', 'resiliencia,rutina', 'Cristiano: constancia para mejorar', 'Dejó su casa a los 12 años y se entrenó cada día. Disciplina sobre talento.', { who: 'Cristiano Ronaldo', q: 'Cristiano historia disciplina' }],
  ['jx_24', 'historia', 'resiliencia,confianza', 'Modrić: de la guerra al Balón de Oro', 'Creció en un contexto de guerra, entrenó con perseverancia y llegó a lo más alto.', { who: 'Luka Modrić', q: 'Modrić historia de superación' }],
  ['jx_25', 'historia', 'resiliencia,confianza', 'Kanté: humildad y trabajo', 'Dio un salto enorme gracias a su esfuerzo y disciplina. Recuperar balones también es técnica.', { who: 'N\'Golo Kanté', pos: L('MC'), q: 'Kanté historia humildad' }],
  ['jx_26', 'historia', 'posicion,decision', 'Busquets: leer antes que correr', 'Se anticipa y ubica. Observa cómo se ofrece detrás de los rivales.', { who: 'Sergio Busquets', pos: L('MC'), q: 'Busquets análisis posicionamiento' }],
  ['jx_27', 'historia', 'pase,decision', 'Zidane: control y elegancia', 'Control con la suela, giro y pase. Entrena el giro con suela como Zidane.', { who: 'Zinedine Zidane', pos: L('10,MC'), q: 'Zidane análisis control suela giro' }],
  ['jx_28', 'historia', 'pase,decision', 'Riquelme: la pausa del enganche', 'Frena, protege y asiste. Aprende a esperar el momento del pase.', { who: 'Juan Román Riquelme', pos: L('10'), q: 'Riquelme análisis pausa enganche' }],
  ['jx_29', 'historia', 'regate,velocidad', 'Neymar: creatividad en espacio corto', 'Combina fintas y cambios de ritmo en pocos metros. Practica sus gestos lento y luego rápido.', { who: 'Neymar', pos: L('EX,10'), q: 'Neymar análisis regates' }],
  ['jx_30', 'historia', 'remate,decision', 'Lewandowski: el golpeo sin pensar', 'Posición del cuerpo, apoyo y pie de remate listos antes de que llegue el balón.', { who: 'Robert Lewandowski', pos: L('DC'), q: 'Lewandowski análisis remate técnica' }],
  ['jx_31', 'historia', 'pase,escaneo', 'Gavi: la intensidad con balón', 'Juega rápido y presiona sin parar. Aprende a pedir y soltar rápido.', { who: 'Gavi', pos: L('MC'), q: 'Gavi análisis intensidad presión' }],
  ['jx_32', 'historia', 'posicion,decision', 'Valverde: llegar con carrera larga', 'Cubre mucho campo y aparece por sorpresa. Entrena la resistencia y el timing de llegada.', { who: 'Federico Valverde', pos: L('MC'), q: 'Valverde análisis llegada carrera' }],
  ['jx_33', 'historia', 'remate,velocidad', 'Henry: el definir en 1 contra 1 con el portero', 'Calma y remate al palo lejano. Un gesto repetible en entrenamiento.', { who: 'Thierry Henry', pos: L('DC'), q: 'Henry análisis definición' }],
  ['jx_34', 'historia', 'control,regate', 'Maradona: el balón pegado al pie', 'Conducción con toques cortos y centro de gravedad bajo. Practica toques cortos con ambos pies.', { who: 'Diego Maradona', pos: L('10'), q: 'Maradona análisis conducción' }],
  ['jx_35', 'historia', 'regate,control', 'Cruyff: el giro que cambió el juego', 'Un solo gesto para cambiar de sentido: finge pasar y arrastra el balón por detrás de la pierna de apoyo.', { who: 'Johan Cruyff', q: 'giro Cruyff tutorial' }],
  // --- Micro-retos ---
  ['rx_1', 'reto', 'control,coordinacion', 'Reto: 50 toques alternos sin que caiga', 'Pie derecho, izquierdo, derecho. Si cae, vuelve a empezar. Anota tu récord.', { q: 'toques alternos ejercicio balón' }],
  ['rx_2', 'reto', 'primer_toque,pared', 'Reto: 30 controles contra pared a un toque', 'Pasa a la pared, controla y vuelve. Cuenta cuántos seguidos con buen primer toque.', { q: 'control y pase contra pared' }],
  ['rx_3', 'reto', 'regate,coordinacion', 'Reto: croquetas en 1 baldosa', 'Haz 10 croquetas seguidas en un espacio muy pequeño. Cambia de pierna.', { q: 'croqueta tutorial' }],
  ['rx_4', 'reto', 'pie_debil,control', 'Reto: 3 minutos solo con pie débil', 'Conduce, pasa y controla con el pie que menos usas. Cronómetro.', { q: 'mejorar pie débil ejercicios' }],
  ['rx_5', 'reto', 'escaneo,control', 'Reto: conduce y mira 3 veces por vuelta', 'Corre 15 m conduciendo y levanta la cabeza tres veces. Sube la velocidad.', { q: 'conducción cabeza arriba ejercicio' }],
  ['rx_6', 'reto', 'precision,pase', 'Reto: 5 pases a un blanco en la pared', 'Marca un círculo y apunta a pases de 5 m. Cuenta cuántos aciertos de 10.', { q: 'precisión de pase ejercicio individual' }],
  ['rx_7', 'reto', 'agilidad,coordinacion', 'Reto: escalera de pies 2 minutos', 'Dibuja una escalera y haz dos pies por cuadro, laterales y saltos. Respira por la nariz.', { q: 'escalera de agilidad ejercicios' }],
  ['rx_8', 'reto', 'explosividad,salto', 'Reto: 10 saltos verticales con buen aterrizaje', 'Cuenta cada salto. Aterriza suave y silencioso, rodillas alineadas.', { q: 'salto vertical técnica' }],
  ['rx_9', 'reto', 'core,fuerza', 'Reto: plancha 45 segundos', 'Cuerpo en línea recta, respira. Suma 5 segundos cada semana.', { q: 'plancha técnica correcta' }],
  ['rx_10', 'reto', 'giro,primer_toque', 'Reto: 10 giros Cruyff con cada pie', 'Hazlo lento y perfecto, luego rápido. Anota cuántos te salen limpios.', { q: 'giro Cruyff tutorial' }],
  ['rx_11', 'reto', 'control,coordinacion', 'Reto: jueguitos con pie, muslo y cabeza', 'Intenta 20 seguidos mezclando pie, muslo y cabeza. Si cae, vuelve a empezar.', { q: 'jueguitos tutorial principiantes' }],
  ['rx_12', 'reto', 'visualizacion,enfoque', 'Reto: 3 minutos de visualización', 'Cierra los ojos e imagina tu mejor jugada con todos los detalles.', { mood: 'low', q: 'visualización deportiva guiada' }],
  ['rx_13', 'reto', 'respiracion,enfoque', 'Reto: 4 respiraciones cuadradas', 'Inhala 4, sostén 4, exhala 4, sostén 4. Observa cómo cambia tu pulso.', { mood: 'low', q: 'respiración cuadrada deportistas' }],
  ['rx_14', 'reto', 'velocidad,aceleracion', 'Reto: 6 sprints de 10 metros', 'Descansa 40 segundos entre sprints. Arranca con pasos cortos.', { q: 'sprint técnica de salida' }],
  ['rx_15', 'reto', 'precision,remate', 'Reto: 10 tiros a un cuadrado de pared', 'Dibuja un cuadrado y patea con interior a 6 m. Cuenta cuántos aciertas.', { q: 'precisión de tiro ejercicio solo' }],
  ['rx_16', 'reto', 'control,regate', 'Reto: laberinto con zapatos', 'Pon 6 zapatos en zigzag y conduce sin tocarlos. Baja el tiempo cada día.', { q: 'conducción zigzag ejercicio' }],
  ['rx_17', 'reto', 'movilidad,prevencion', 'Reto: 5 minutos de movilidad de cadera', '90/90, círculos y zancadas. Hazlo sin prisa antes de dormir.', { q: 'movilidad cadera futbolistas' }],
  ['rx_18', 'reto', 'rutina,enfoque', 'Reto: diario de 3 líneas', 'Anota qué hiciste bien, qué mejorar y tu meta de mañana.', { q: 'diario deportivo futbolista' }],
  ['rx_19', 'reto', 'equilibrio,prevencion', 'Reto: equilibrio a un pie con los ojos cerrados', '20 segundos por lado, cerca de una pared por si pierdes el equilibrio. Después, con una mano tocando el balón.', { q: 'equilibrio propiocepción ejercicio' }],
  ['rx_20', 'reto', 'control,pase', 'Reto: 20 pases con interior a la pared', 'Alterna pierna derecha e izquierda. Control en dos toques máximo.', { q: 'pase interior contra pared' }],
  ['rx_21', 'reto', 'pase,decision', 'Reto: mira antes de cada pase', 'En tu próximo entreno, haz un chequeo visual antes de cada pase. Cuenta cuántas veces lo olvidaste.', { q: 'escaneo antes de pasar' }],
  ['rx_22', 'reto', 'regate,coordinacion', 'Reto: suelas en 30 s', 'Toques de suela alternos lo más rápido posible. Cuenta toques.', { q: 'toques de suela ejercicio' }],
  ['rx_23', 'reto', 'resistencia,rutina', 'Reto: 8 minutos continuos de conducción', 'Conduce el balón corriendo suave alrededor de tu cancha. Respira nasal.', { q: 'resistencia con balón' }],
  ['rx_24', 'reto', 'confianza,resiliencia', 'Reto: felicita a un compañero hoy', 'Una frase de ánimo genuina cambia el ambiente del equipo.', { mood: 'low', q: 'liderazgo positivo en el equipo' }],
  ['rx_25', 'reto', 'fuerza,prevencion', 'Reto: 3 series de sentadilla lenta', '10 repeticiones, 3 segundos bajando. Cuida la técnica.', { q: 'sentadilla técnica correcta' }],
  ['rx_26', 'reto', 'control,primer_toque', 'Reto: recibe con 5 superficies', 'Pie, muslo, pecho, exterior, suela. Controla un balón lanzado a ti con cada una.', { q: 'control con diferentes superficies' }],
  ['rx_27', 'reto', 'precision,pase', 'Reto: pase largo a un cono a 15 m', '10 intentos con empeine. Anota los aciertos.', { q: 'pase largo técnica empeine' }],
  ['rx_28', 'reto', 'regate,pie_debil', 'Reto: dribla 10 conos con el exterior del pie débil', 'Sin prisa. Controla antes de acelerar.', { q: 'conducción con pie débil conos' }],
  ['rx_29', 'reto', 'agilidad,velocidad', 'Reto: cambio de dirección en 5 pasos', 'Corre 5 m, frena, cambia y sal. Hazlo 6 veces.', { q: 'cambio de dirección ejercicio agilidad' }],
  ['rx_30', 'reto', 'enfoque,visualizacion', 'Reto: partido mental', 'Antes de dormir, repasa tu partido: tres cosas buenas, una por mejorar.', { mood: 'low', q: 'visualización del partido' }],
  // --- Datos curiosos ---
  ['dx_1', 'dato', 'escaneo,decision', 'Los mejores centrocampistas escanean más', 'Estudios de fútbol de élite muestran que los centrocampistas con más miradas antes de recibir toman mejores decisiones.', { q: 'escaneo centrocampistas estudio' }],
  ['dx_2', 'dato', 'resistencia,rutina', 'Un mediocampista corre unos 10-12 km por partido', 'Gran parte es a ritmo bajo; los sprints son pocos pero decisivos.', { pos: L('MC'), q: 'distancia que recorre un mediocampista' }],
  ['dx_3', 'dato', 'rutina,prevencion', 'Un balón de fútbol mide 68 a 70 cm de circunferencia', 'Ese es el tamaño reglamentario del balón nº 5, el que se usa en el fútbol profesional.', { q: 'tamaño balón de fútbol' }],
  ['dx_4', 'dato', 'rutina,confianza', 'Messi empezó a jugar en un club a los 5 años', 'Fue en un club de barrio de Rosario; a los 13 se fue a Barcelona.', { who: 'Lionel Messi', q: 'Messi infancia Newell\'s' }],
  ['dx_5', 'dato', 'rutina,confianza', 'Modrić ganó el Balón de Oro en 2018', 'Rompió la racha de 10 años de Messi y Cristiano, tras llevar a Croacia a la final del Mundial 2018.', { who: 'Luka Modrić', q: 'Modrić Balón de Oro 2018' }],
  ['dx_6', 'dato', 'rutina,prevencion', 'Los clubes de élite cuidan el sueño', 'Dormir bien es parte del plan de recuperación; en tu edad, entre 8 y 10 horas.', { q: 'sueño futbolistas profesionales' }],
  ['dx_7', 'dato', 'pase,decision', 'La España campeona del mundo en 2010 vivía de la posesión', 'Su juego se basaba en pases cortos, movimiento constante y presión tras pérdida.', { q: 'tiki taka España 2010' }],
  ['dx_8', 'dato', 'rutina,confianza', 'Valderrama jugó 3 Mundiales con Colombia', 'Fue figura de una generación que clasificó a Italia 1990, EE.UU. 1994 y Francia 1998.', { who: 'Carlos Valderrama', pos: L('10'), q: 'Valderrama Mundiales Colombia' }],
  ['dx_9', 'dato', 'rutina,confianza', 'James Rodríguez fue goleador del Mundial 2014', 'Marcó 6 goles con Colombia, incluida una gran volea frente a Uruguay.', { who: 'James Rodríguez', pos: L('10'), q: 'James Rodríguez Mundial 2014' }],
  ['dx_10', 'dato', 'control,regate', 'La croqueta es un recurso de cancha corta', 'Se hace en pocos centímetros y la usan jugadores de élite para cambiar de sentido.', { q: 'historia de la croqueta regate' }],
  ['dx_11', 'dato', 'rutina,explosividad', 'Un sprint de élite ronda los 35 km/h', 'Jugadores muy rápidos llegan a ese rango. Arrancar bien es clave.', { q: 'velocidad máxima futbolistas' }],
  ['dx_12', 'dato', 'rutina,prevencion', 'El calentamiento FIFA 11+ reduce lesiones', 'Es un programa de ejercicios de unos 20 minutos que baja el riesgo de lesión cuando se usa con regularidad.', { q: 'FIFA 11+ calentamiento' }],
  ['dx_13', 'dato', 'rutina,confianza', 'Cristiano Ronaldo ganó cinco Balones de Oro', 'Los ganó en 2008, 2013, 2014, 2016 y 2017.', { who: 'Cristiano Ronaldo', q: 'Cristiano Balones de Oro' }],
  ['dx_14', 'dato', 'rutina,confianza', 'Messi tiene ocho Balones de Oro', 'Es el récord histórico del premio, incluido el de 2023.', { who: 'Lionel Messi', q: 'Messi Balones de Oro' }],
  ['dx_15', 'dato', 'rutina,confianza', 'Iniesta marcó el gol de la final del Mundial 2010', 'Su gol en el minuto 116 le dio a España su primera Copa del Mundo.', { who: 'Andrés Iniesta', q: 'Iniesta gol final 2010' }],
  ['dx_16', 'dato', 'decision,posicion', 'El fútbol sala te obliga a decidir rápido', 'En espacio reducido cada jugador toca más veces el balón, por eso ayuda a mejorar la técnica.', { q: 'futsal toques por minuto' }],
  ['dx_17', 'dato', 'rutina,confianza', 'Pelé ganó tres Copas del Mundo', 'Fue campeón con Brasil en 1958, 1962 y 1970.', { who: 'Pelé', q: 'Pelé Mundiales' }],
  ['dx_18', 'dato', 'posicion,decision', 'El rondo es un ejercicio usado en los mejores clubes', 'Mejora el pase, el control y la presión tras pérdida en espacios reducidos.', { q: 'rondo ejercicio fútbol' }],
  ['dx_19', 'dato', 'rutina,confianza', 'Haaland marcó 36 goles en su primera temporada en la Premier', 'En 2022/23 con el Manchester City batió el récord de goles en una temporada.', { who: 'Erling Haaland', q: 'Haaland récord Premier' }],
  ['dx_20', 'dato', 'rutina,confianza', 'Kroos terminó su carrera con 6 Champions League', 'Ganó cinco con el Real Madrid y una con el Bayern Múnich.', { who: 'Toni Kroos', q: 'Kroos Champions' }],
  ['dx_21', 'dato', 'rutina,prevencion', 'Los profesionales también descansan', 'Alternan días de carga y de recuperación. La calidad importa más que la cantidad.', { q: 'rutina semanal futbolista profesional' }],
  ['dx_22', 'dato', 'rutina,prevencion', 'La deshidratación leve ya baja el rendimiento', 'Aun con un poco de sed, la concentración y la fuerza pueden bajar.', { q: 'hidratación rendimiento deportivo' }],
  ['dx_23', 'dato', 'rutina,confianza', 'Maradona ganó el Mundial 1986 con Argentina', 'Fue capitán y figura de su selección en México 86.', { who: 'Diego Maradona', q: 'Maradona Mundial 1986' }],
  ['dx_24', 'dato', 'rutina,confianza', 'Salah ha ganado varias veces la Bota de Oro de la Premier', 'Es uno de los extremos más goleadores de la historia reciente de la liga inglesa.', { who: 'Mohamed Salah', q: 'Salah Bota de Oro' }],
  ['dx_25', 'dato', 'decision,pase', 'De Bruyne ha sido de los máximos asistentes de la Premier', 'Su capacidad de asistir viene de leer espacios antes que los demás.', { who: 'Kevin De Bruyne', q: 'De Bruyne asistencias récord' }],
  ['dx_26', 'dato', 'rutina,confianza', 'Pedri ganó el Golden Boy en 2021', 'Es el premio para el mejor jugador sub-21 de Europa.', { who: 'Pedri', q: 'Pedri Golden Boy' }],
  ['dx_27', 'dato', 'rutina,confianza', 'Vinícius Jr. marcó en la final de la Champions 2022', 'Su gol dio la 14ª Copa de Europa al Real Madrid.', { who: 'Vinícius Jr.', q: 'Vinicius gol final Champions 2022' }],
  ['dx_28', 'dato', 'rutina,confianza', 'Lamine Yamal debutó en Primera con 15 años', 'Es de los jugadores más jóvenes en la historia del Barcelona.', { who: 'Lamine Yamal', q: 'Lamine Yamal debut' }],
  ['dx_29', 'dato', 'rutina,confianza', 'Bellingham ganó el Golden Boy 2023', 'A los 20 años ya era figura en el Real Madrid.', { who: 'Jude Bellingham', q: 'Bellingham Golden Boy' }],
].map(([id, type, tags, title, body, o]) => X(id, type, tags, title, body, o));
const EXTRA2 = [
  ['qx_n15', 'frase', 'enfoque,rutina', 'El talento abre la puerta; el hábito te mantiene dentro', 'Idea propia.'],
  ['qx_n16', 'frase', 'resiliencia,confianza', 'Los grandes también fueron principiantes', 'Idea propia.', { mood: 'low' }],
  ['qx_n17', 'frase', 'decision,pase', 'Un buen pase hace mejor a todo el equipo', 'Idea propia.'],
  ['qx_n18', 'frase', 'respiracion,confianza', 'Antes de competir: respira, sonríe, juega', 'Idea propia.', { mood: 'low' }],
  ['qx_n19', 'frase', 'rutina,control', 'Hoy repite lo básico mejor que ayer', 'Idea propia.'],
  ['qx_n20', 'frase', 'confianza,resiliencia', 'Tu valor no depende del resultado de un partido', 'Idea propia.', { mood: 'low' }],
  ['lx_h1', 'lección', 'posicion,decision', 'Volante: cuenta a los rivales cada 10 segundos', 'Saber cuántos rivales hay entre tú y el arco te dice si conviene girar, proteger o jugar de pared.', { pos: L('MC,10'), q: 'escaneo volante cuenta rivales' }],
  ['lx_h2', 'lección', 'presion,posicion', 'Presión: cierra primero, roba después', 'Acércate rápido y frena a dos metros para no ser regateado. Espera el mal control.', { q: 'cómo presionar sin ser superado' }],
  ['lx_h3', 'lección', 'control,regate', 'Cambia de ritmo, no de dirección', 'Conduce lento, mira, acelera de golpe. El rival se queda atrás.', { q: 'cambio de ritmo conducción' }],
  ['lx_h4', 'lección', 'posicion,decision', 'Espacio = tiempo', 'Cuanto más espacio tengas al recibir, más tiempo piensas. Busca zonas donde nadie te mira.', { q: 'cómo encontrar espacios fútbol' }],
  ['lx_h5', 'lección', 'pase,precision', 'Pasa con la intención correcta', 'Un pase fuerte al pie, uno suave al espacio. Decide qué necesita tu compañero.', { q: 'pase al pie o al espacio' }],
  ['lx_h6', 'lección', 'control,primer_toque', 'Domina el balón con la parte del pie que te pone en ventaja', 'Si recibes de espaldas al lado derecho, controla con el pie izquierdo hacia afuera para ganar ángulo.', { q: 'control orientado cuerpo' }],
  ['lx_h7', 'lección', 'remate,precision', 'La cabeza abajo en el remate', 'Mira el balón hasta que lo golpeas. Después levanta la cabeza.', { pos: L('DC,10'), q: 'técnica de remate mirada' }],
  ['lx_h8', 'lección', 'posicion,decision', 'Un lateral que sube necesita a un volante que cubra', 'Lee la jugada: si el lateral sube, baja el volante. Hablen antes.', { pos: L('MC'), q: 'coberturas laterales y volante' }],
  ['lx_h9', 'lección', 'rutina,confianza', 'Mira partidos con un solo objetivo', 'Hoy solo sigue a un jugador de tu posición: cómo se mueve sin balón. Anota tres ideas.', { q: 'cómo ver fútbol para aprender' }],
  ['lx_h10', 'lección', 'velocidad,posicion', 'El extremo y el delantero se turnan', 'Cuando el extremo ataca la espalda, el delantero baja a recibir. Intercambian roles.', { pos: L('EX,DC'), q: 'movimientos extremo y delantero' }],
  ['lx_h11', 'lección', 'enfoque,rutina', 'Antes de entrenar, elige una meta', 'Una sola: mejorar el primer toque, mirar más, hablar más. El foco hace que aprendas rápido.', { q: 'objetivo de entrenamiento individual' }],
  ['lx_h12', 'lección', 'confianza,enfoque', 'El entrenador no busca perfectos: busca gente que escuche', 'Mirar al entrenador, asentir y aplicar la corrección te hace destacar.', { mood: 'low', q: 'cómo ser un buen jugador de equipo' }],
  ['hx_21', 'lección', 'rutina,fuerza', 'Fuerza de piernas sin pesas', 'Sentadillas, zancadas y puentes de glúteo. 3 series de 10, dos días a la semana.', { q: 'fuerza de piernas sin pesas futbolistas' }],
  ['hx_22', 'lección', 'resistencia,rutina', 'Calienta con el balón, no solo corriendo', 'Pases, conducción suave y movilidad combinados te preparan para el juego real.', { q: 'calentamiento con balón' }],
  ['hx_23', 'lección', 'prevencion,rutina', 'Cambia de botas si te duelen los pies', 'Botas de tu talla, para el terreno que usas. Las botas incómodas causan lesiones.', { q: 'cómo elegir botas de fútbol' }],
  ['hx_24', 'lección', 'rutina,prevencion', 'Merienda inteligente', 'Fruta, yogur, frutos secos o un bocadillo. Mejor que dulces y refrescos para rendir en la tarde.', { q: 'merienda para deportistas jóvenes' }],
  ['rx_31', 'reto', 'control,pase', 'Reto: 15 toques sin pasar de 2 metros de ancho', 'Mantén el balón controlado en un cuadrado pequeño sin salir.', { q: 'control en espacio reducido ejercicio' }],
  ['rx_32', 'reto', 'precision,remate', 'Reto: 5 tiros al ángulo imaginario', 'Marca esquinas con cinta. 5 tiros a cada lado. Lleva la cuenta.', { q: 'precisión de remate ejercicio' }],
  ['rx_33', 'reto', 'agilidad,pie_debil', 'Reto: slalom con el pie débil', 'Conduce entre 6 objetos, ida y vuelta, solo con tu pie débil.', { q: 'slalom con balón ejercicio' }],
  ['rx_34', 'reto', 'respiracion,enfoque', 'Reto: respira 4-4-6 antes de cada serie', 'En todos tus ejercicios de hoy, respira antes de empezar la serie.', { mood: 'low', q: 'respiración antes del entrenamiento' }],
  ['rx_35', 'reto', 'enfoque,decision', 'Reto: sin mirar el balón', 'Haz 10 toques alternos mirando una pared. Sube la dificultad con pase y control.', { q: 'conducción sin mirar el balón' }],
  ['dx_31', 'dato', 'rutina,confianza', 'Zidane ganó el Balón de Oro en 1998', 'Ese año fue campeón del mundo con Francia y marcó dos goles de cabeza en la final.', { who: 'Zinedine Zidane', q: 'Zidane Balón de Oro 1998' }],
  ['dx_32', 'dato', 'rutina,confianza', 'Ronaldinho ganó el Mundial 2002 y el Balón de Oro 2005', 'Fue un jugador conocido por su sonrisa y su creatividad.', { who: 'Ronaldinho', q: 'Ronaldinho Balón de Oro 2005' }],
  ['dx_33', 'dato', 'rutina,confianza', 'Cuadrado llegó a jugar Mundiales con Colombia', 'Fue uno de los extremos colombianos más constantes de su generación.', { who: 'Juan Guillermo Cuadrado', pos: L('EX'), q: 'Cuadrado Colombia Mundial' }],
  ['dx_34', 'dato', 'rutina,prevencion', 'El calentamiento previo dura entre 10 y 20 minutos', 'Debe subir pulso, movilizar articulaciones y terminar con aceleraciones cortas.', { q: 'cuánto dura el calentamiento fútbol' }],
  ['dx_35', 'dato', 'decision,posicion', 'Un campo de fútbol 11 mide unos 105 x 68 metros', 'Son las medidas más comunes en estadios profesionales.', { q: 'medidas de un campo de fútbol' }],
].map(([id, type, tags, title, body, o]) => X(id, type, tags, title, body, o));
FEED.push(...EXTRA, ...EXTRA2);

// Videos reales de YouTube convertidos en piezas del feed. `who`: jugador protagonista (si se detecta en el título), para diversificar.
const PLAYERS = [['Messi', /messi|leo messi/i], ['Cristiano Ronaldo', /cristiano|cr7|christiano/i], ['Ronaldinho', /ronaldinho/i], ['Modrić', /modri[cć]/i], ['De Bruyne', /de bruyne|kdb/i], ['Pedri', /pedri/i], ['James Rodríguez', /james rodr[ií]guez|\bjames\b/i], ['Kroos', /kroos/i], ['Zidane', /zidane/i], ['Xavi', /xavi/i], ['Iniesta', /iniesta/i], ['Neymar', /neymar/i], ['Vinícius Jr.', /vin[ií]cius|\bvini\b/i], ['Haaland', /haaland/i], ['Mbappé', /mbapp/i], ['Bellingham', /bellingham/i], ['Rodri', /\brodri\b/i], ['Casemiro', /casemiro/i], ['Kanté', /kant[eé]/i], ['Busquets', /busquets/i], ['Riquelme', /riquelme/i], ['Lewandowski', /lewandowski|lewandosky/i], ['Salah', /salah/i], ['Valderrama', /valderrama|\bpibe\b/i], ['Cruyff', /cruyff/i], ['Maradona', /maradona/i], ['Di María', /di mar[ií]a/i], ['Lamine Yamal', /yamal/i], ['Benzema', /benzema/i], ['Valverde', /valverde/i], ['Gavi', /\bgavi\b/i], ['Falcao', /falcao/i], ['Henry', /\bhenry\b/i], ['Odegaard', /[øo]degaard/i], ['Luis Díaz', /luis d[ií]az|lucho d[ií]az/i], ['Cuadrado', /cuadrado/i], ['Pelé', /pel[eé]\b/i], ['Ronaldo Nazário', /ronaldo (nazario|el fenomeno|fenómeno|phenomenon)/i]];
export const playerOf = (title) => { const t = String(title || ''); if (/ronaldo/i.test(t) && !/ronaldinho|nazario|fen[oó]meno|phenomenon/i.test(t) && !/cristiano|cr7|christiano/i.test(t)) return 'Cristiano Ronaldo'; for (const [n, re] of PLAYERS) if (re.test(t)) return n; return null; };
export const FEED_VIDEOS = VIDEOS.feed.map((v) => ({ ...v, q: v.title, who: playerOf(v.title) }));
export const FEED_ALL = [...FEED, ...FEED_VIDEOS];
export const videosFor = (motionId) => (Object.hasOwn(VIDEOS.exercise, motionId) ? VIDEOS.exercise[motionId] : []);
const WEIGHT = { like: 1, save: 1.5, view: 0.6, skip: -0.6, hide: -1.5 };
export function feedEvent(model, item, { type = 'view', fraction = 1 } = {}, day = 0) {
  if (!item || !Object.hasOwn(WEIGHT, type) || !FEED_ALL.some((f) => f.id === item.id)) return model;       // eventos inválidos se ignoran
  const rt = model.feedRate = model.feedRate?.day === day ? model.feedRate : { day, n: 0 };
  if (rt.n >= 300) return model; rt.n++;                                                                        // anti-spam: no se puede "envenenar" el modelo
  fraction = Number.isFinite(+fraction) ? +fraction : 0;
  const w = (WEIGHT[type] ?? 0) * (type === 'view' ? clamp(fraction, 0, 1) : 1);
  model.feedSeen = model.feedSeen || {}; model.feedSeen[item.id] = day;
  for (const t of item.tags) { const c = (model.n['f_' + t] = (model.n['f_' + t] || 0) + 1); const a = Math.max(0.12, 1 / (c + 2)); model.aff[t] = (model.aff[t] || 0) + a * (clamp(w, -1, 1) - (model.aff[t] || 0)); }
  return model;
}
// mood: 'low' si el check-in muestra ánimo bajo o ansiedad alta: priorizamos mensajes de calma y confianza.
export function explainFeed(model, profile, item) {
  const out = []; const liked = item.tags.filter((t) => ((model?.aff || {})[t] || 0) > 0.25); if (liked.length) out.push(`Porque te interesa ${liked[0].replace('_', ' ')}`);
  const w = (profile?.weakTags || []).find((x) => item.tags.includes(x.tag)); if (w) out.push(`Para mejorar tu ${w.tag.replace('_', ' ')}`);
  if (item.pos !== 'all' && Array.isArray(item.pos) && item.pos.includes(profile?.positions?.[0])) out.push(`Es de tu posición (${profile.positions[0]})`);
  return out.length ? out : ['Descubrimiento: algo nuevo para ti'];
}
// Reglas de diversidad (medibles en test/feed.test.js): en cualquier ventana de 50 resultados, un canal sale como máximo 3 veces y un jugador 5;
// no se repite canal en los 3 anteriores ni jugador en los 2 anteriores, ni 3 del mismo tipo seguidos.
const WHO = new Map();
const DIV = { window: 50, maxAuthor: 3, maxWho: 5, gapAuthor: 3, gapWho: 2, look: 120 };
export function rankFeed(model, profile, { n = 10, mood = 'ok', day = 0, r = Math.random, items = FEED_ALL, boost = {} } = {}) {
  const rnd = typeof r === 'function' ? r : Math.random; const aff = model?.aff || {}, cnt = model?.n || {}, seen = model?.feedSeen || {};
  const weak = Array.isArray(profile?.weakTags) ? profile.weakTags : [], posn = Array.isArray(profile?.posAll) ? profile.posAll.slice(0, 3) : Array.isArray(profile?.positions) ? profile.positions.slice(0, 2) : [];
  const bst = boost && typeof boost === 'object' ? boost : {}; day = Number.isFinite(+day) ? +day : 0;
  items = Array.isArray(items) ? items.filter((i) => i && Array.isArray(i.tags)) : []; n = clamp(Math.round(+n) || 10, 1, 500);
  if (!items.length) return [];
  const sc = items.map((it) => {
    const nt = it.tags.length || 1; const a = it.tags.reduce((s, t) => s + (aff[t] || 0), 0) / nt;
    const fresh = seen[it.id] == null ? 1 : clamp((day - seen[it.id]) / 10, 0, 1);
    const need = it.tags.reduce((s, t) => s + (weak.find((x) => x.tag === t)?.w || 0), 0);
    const pos = it.pos === 'all' || !Array.isArray(it.pos) ? 0.3 : it.pos.some((p) => posn.includes(p)) ? 0.8 : 0;
    const moodFit = mood === 'low' ? (it.mood === 'low' ? 0.9 : 0) : 0;
    const ctx = it.tags.reduce((m, t) => Math.max(m, +bst[t] || 0), 0);
    const lang = it.lang === 'en' ? -0.15 : 0;                                  // prioriza español; el inglés entra si gusta mucho
    return { it, s: 1.8 * a + 0.8 * fresh + 0.3 * Math.min(need, 1) + 0.6 * pos + moodFit + 0.9 * ctx + lang + rnd() * 0.12 };
  }).sort((a, b) => b.s - a.s);
  const nExploit = Math.round(n * 0.7), nExplore = Math.round(n * 0.2);
  const top = sc.slice(0, nExploit).map((x) => x.it);
  const explore = sc.slice(nExploit).filter((x) => !x.it.tags.some((t) => (cnt['f_' + t] || 0) > 0)).slice(0, nExplore).map((x) => x.it);
  // Exploración repartida (1 de cada 4), no apilada al final.
  const mixed = []; { const E = top.slice(), X = explore.slice(); while (E.length || X.length) mixed.push(((mixed.length % 4 === 3 && X.length) || !E.length) ? X.shift() : E.shift()); }
  const used = new Set(mixed); const rest = sc.map((x) => x.it).filter((i) => !used.has(i));
  const wild = []; for (let k = Math.max(0, n - mixed.length); k > 0 && rest.length; k--) wild.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]); // comodín
  const pool = [...mixed, ...wild, ...rest]; const out = [];
  const authorOf = (i) => i.author || null, whoOf = (i) => (i.who ? (WHO.get(i.who) ?? WHO.set(i.who, playerOf(i.who) || i.who).get(i.who)) : null);
  const cntIn = (key, v, from) => { let c = 0; for (let k = Math.max(0, from); k < out.length; k++) if (key(out[k]) === v) c++; return c; };
  const okAt = (c, level) => {
    const a = authorOf(c), w = whoOf(c), L = out.length;
    if (L >= 2 && out[L - 1].type === c.type && out[L - 2].type === c.type) return false;
    if (level >= 1) return true;
    if (a && cntIn(authorOf, a, L - DIV.window + 1) >= DIV.maxAuthor) return false;
    if (w && cntIn(whoOf, w, L - DIV.window + 1) >= DIV.maxWho) return false;
    if (a && cntIn(authorOf, a, L - DIV.gapAuthor) > 0) return false;
    if (w && cntIn(whoOf, w, L - DIV.gapWho) > 0) return false;
    return true;
  };
  const hard = (c) => { const a = authorOf(c), w = whoOf(c), L = out.length; return !((a && cntIn(authorOf, a, L - DIV.window + 1) >= DIV.maxAuthor) || (w && cntIn(whoOf, w, L - DIV.window + 1) >= DIV.maxWho)); };
  while (out.length < n && pool.length) {
    let k = -1; const lim = Math.min(pool.length, DIV.look);
    for (let i = 0; i < lim && k < 0; i++) if (okAt(pool[i], 0)) k = i;
    for (let i = 0; i < lim && k < 0; i++) if (hard(pool[i]) && okAt(pool[i], 1)) k = i;
    if (k < 0) k = 0;
    out.push(pool.splice(k, 1)[0]);
  }
  return out;
}
