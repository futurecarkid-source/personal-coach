// Biblioteca técnica + táctica generada: familias x escalera de 8 peldaños (fácil -> difícil).
// Cada peldaño cambia pie/ritmo, presión (reloj/espacio), decisión (señal/escaneo/cuenta atrás) y juego (posición).
// Sin conos: marcas = botellas, ropa, piedras. Todo contacts=0 / impact=0.

const STAGES = ['aislado', 'aislado', 'aislado', 'presion', 'presion', 'decision', 'decision', 'juego'];
const PRESS = [0, 0, 0, 1, 1, 0, 0, 2];
const SPEED = [0.7, 0.7, 1, 1.3, 1.1, 1, 1, 1.2];
const RPE_ADD = [0, 0, 0, 1, 1, 1, 2, 2];
const LVL_ADD = [0, 0, 1, 1, 2, 2, 3, 3];
const POSN = { MC: 'volante mixto', 10: 'enganche (10)', DC: 'delantero', EX: 'extremo' };
const FOOT = ['con el pie derecho', 'con el pie izquierdo', 'alternando ambos pies'];
const RUNG_CUE = ['Lento y limpio: la calidad antes que la velocidad', 'Misma técnica que con el pie hábil', 'Cambia de pie sin parar el ritmo', 'Respira y mantén la técnica aunque vayas rápido', 'Cabeza arriba aunque el espacio sea pequeño', 'Mira primero, decide después', 'Escanea, cuenta y ejecuta', 'Hazlo con intención, como en el partido'];
const RUNG_MIS = ['Ir rápido y perder el control', 'Evitar el pie débil por miedo a fallar', 'Perder el ritmo al cambiar de pie', 'Sacrificar la técnica por la velocidad', 'Salir del cuadro por mirar solo el balón', 'Decidir tarde o cambiar de idea a mitad del gesto', 'Saltarse el escaneo previo', 'Forzar el gesto cuando no hay espacio'];
const T_CUE = ['Entiende la ruta antes de correrla', 'Cabeza arriba mientras te mueves', 'Llega justo a tiempo, ni antes ni después'];
const T_MIS = ['Caminar sin mirar alrededor', 'Trotar mirando solo al suelo', 'Salir demasiado pronto o tarde'];
const T_PHR = ['caminando', 'a trote suave', 'a ritmo de partido'];

const FAMS = [];
// F(fam, nombre, motion, sub, tags, setup, act, unidad, [decA, decB], juego, [cue1, cue2], [error], opts)
const F = (fam, nm, motion, sub, tags, setup, act, unit, dec, game, cues, mis, o = {}) => FAMS.push({ kind: 'b', pillar: 'tecnico', fam, nm, motion, sub, tags, setup, act, unit, dec, game, cues, mis, o });
// Campo táctico: mismo patrón, peldaños 1-3 = caminando / trote / ritmo de partido.
const TC = (fam, nm, motion, sub, tags, setup, act, unit, dec, game, cues, mis, o = {}) => FAMS.push({ kind: 't', pillar: 'tactico', fam, nm, motion, sub, tags, setup, act, unit, dec, game, cues, mis, o });
// Video / diario / quiz.
const V = (fam, nm, sub, tags, src, topic, quiz, mission, q, o = {}) => FAMS.push({ kind: 'v', pillar: 'tactico', fam, nm, sub, tags, src, topic, quiz, mission, q, o });

// =============== TOQUES / DOMINIO ===============
F('tq_suela', 'Toques de suela en sitio', 'toques_suela_sitio', 'dominio', ['control', 'coordinacion', 'primer_toque'],
  'Ubícate en pasto plano con el balón delante y dos botellas a 1 m a cada lado como referencia.',
  'Toca la parte superior del balón con la planta {p}, llevándolo adelante y atrás sin alejarlo más de medio paso.',
  'toques de suela limpios', ['haz toques de suela adelante-atrás', 'haz toques de suela de lado a lado'],
  'Imagina que recibes con un rival a tu espalda: toques cortos de suela para esconder el balón y levanta la cabeza cada 5 toques.',
  ['Apoya sobre la punta del pie de apoyo', 'Rodillas flexionadas y cabeza arriba'], ['Pisar el balón con el talón en vez de la planta'], { p8: ['MC'] });
F('tq_intext', 'Interior-exterior en V', 'toques_interior_exterior', 'dominio', ['control', 'conduccion', 'cambio_ritmo'],
  'Marca con dos botellas un pasillo de 1 m de ancho y pon el balón en el centro.',
  'Mueve el balón en forma de V entre el interior y el exterior del pie {p}, sin que salga del pasillo.',
  'V completas sin salir del pasillo', ['haz V rápidas con el pie más fuerte', 'haz V lentas y largas cambiando de pie'],
  'Simula un 1v1: la V de interior-exterior desequilibra al defensor imaginario y acaba con una salida de 3 pasos.',
  ['Toques cortos con el pie relajado', 'Mira al frente, no al balón'], ['Golpear en vez de acompañar el balón'], { p8: ['EX'] });
F('tq_pies_rapidos', 'Pies rápidos sobre el balón', 'toques_alternos', 'dominio', ['coordinacion', 'control', 'velocidad_pies'],
  'Pon el balón quieto en el pasto y párate a un paso, con los pies a la anchura de los hombros.',
  'Toca la parte alta del balón con la punta de cada pie, alternando rápido {p}, sin mover el balón de su sitio.',
  'toques alternos sin perder el balón', ['toques rápidos hacia delante', 'toques rápidos con pausa cada 6'],
  'Sobre el balón al borde del área, mueve los pies rápido para fijar al defensor imaginario y luego sal con un toque largo.',
  ['Peso en la punta de los pies', 'Hombros relajados'], ['Aplastar el balón y moverlo sin querer'], { p8: ['10'] });
F('tq_suela_lateral', 'Arrastre de suela lateral', 'toques_suela_sitio', 'dominio', ['control', 'regate', 'coordinacion'],
  'Marca dos botellas a 2 m de distancia en línea y pon el balón entre ellas.',
  'Arrastra el balón con la suela {p} de una botella a la otra y regresa sin levantar el pie del balón.',
  'viajes completos entre botellas', ['arrastra hacia la derecha y vuelve en exterior', 'arrastra hacia la izquierda y vuelve en interior'],
  'Arrastra de suela para protegerte de un rival que viene de frente y acaba con un pase imaginario a un compañero.',
  ['Suela suave, balón pegado', 'Cuerpo entre el rival y el balón'], ['Levantar el pie y perder contacto con el balón'], { p8: ['MC'] });
F('tq_suela_atras', 'Suela hacia atrás y recuperar', 'toques_suela_sitio', 'dominio', ['control', 'primer_toque'],
  'Coloca dos prendas separadas 3 m y párate frente al balón en medio.',
  'Retrocede el balón con la suela {p} dos pasos, gira y recupéralo con el interior para salir en dirección contraria.',
  'recuperaciones limpias', ['retrocede y sal por el pie contrario', 'retrocede y sal por el mismo pie'],
  'Un rival imaginario te presiona de frente: retrocede el balón con la suela y sal por el lado libre.',
  ['Arrastra, no empujes', 'Gira la cadera para salir'], ['Dar la espalda al balón sin controlarlo'], { p8: ['MC'] });
F('tq_exterior', 'Exterior-exterior en línea', 'toques_interior_exterior', 'dominio', ['control', 'conduccion', 'coordinacion'],
  'Marca una línea recta de 4 m con dos botellas en los extremos y pon el balón al inicio.',
  'Conduce el balón por la línea tocándolo solo con el exterior {p}, un toque por paso.',
  'viajes completos sin desviarte de la línea', ['usa solo el exterior del pie derecho', 'usa solo el exterior del pie izquierdo'],
  'Sales de una marca de un lateral rival: exterior-exterior para ganar 4 m y levantar la cabeza para ver el pase.',
  ['Puntera hacia abajo y adentro', 'Pasos cortos'], ['Girar el tobillo hacia afuera y perder el control'], { p8: ['EX'] });
F('tq_puntera', 'Toques de puntera alternos', 'toques_alternos', 'dominio', ['coordinacion', 'control', 'velocidad_pies'],
  'Pon el balón en el piso techado o pasto firme y sube un pie encima del balón.',
  'Toca el balón con la puntera de cada pie, alternando, mientras haces pequeños saltos de apoyo {p}.',
  'ciclos de 10 toques sin perder el balón', ['ritmo constante, un toque por segundo', 'ritmo rápido sin perder el balón'],
  'Mientras esperas un pase imaginario con el defensor encima, mantén los pies activos sobre el balón y gira al recibir.',
  ['Ligero en los apoyos', 'Mira al frente'], ['Subir demasiado los talones'], { p8: ['10'] });
F('tq_triangulo', 'Triángulo con ambos pies', 'toques_interior_exterior', 'dominio', ['control', 'coordinacion', 'pie_debil'],
  'Marca un triángulo de 1,5 m de lado con tres botellas y pon el balón en el centro.',
  'Mueve el balón a cada vértice con el interior {p} y regresa al centro; recorre los tres vértices seguidos.',
  'triángulos completos', ['recorre el triángulo con interior derecho', 'recorre el triángulo con interior izquierdo'],
  'Tu defensor imaginario te cierra por un lado: usa el triángulo para cambiar de vértice y salir por el lado abierto.',
  ['Toca cerca del vértice sin pasarte', 'Gira la cadera'], ['Pasarse del vértice y perder la forma'], { p8: ['MC', '10'] });
F('tq_cuadrado', 'Cuadrado de 1 m en cuatro direcciones', 'toques_suela_sitio', 'dominio', ['control', 'coordinacion'],
  'Marca un cuadrado de 1 m con 4 marcas (botellas o prendas) y pon el balón dentro.',
  'Sin salir del cuadrado, toca el balón adelante, atrás, a la derecha y a la izquierda con la suela y el interior {p}.',
  'vueltas completas de las cuatro direcciones', ['cambia de dirección cada 4 toques', 'cambia de dirección con cada toque'],
  'Estás encajonado en la línea lateral: gana espacio moviendo el balón en el cuadrado y sal en el instante en que el rival se mueve.',
  ['Toques pequeños', 'Balón siempre bajo control'], ['Dar un toque grande y salirte del cuadrado'], { p8: ['EX'] });
F('tq_ocho', 'Ochos entre dos botellas', 'conduccion_zigzag', 'dominio', ['control', 'conduccion', 'coordinacion'],
  'Pon dos botellas separadas 2 m y deja el balón entre ellas.',
  'Conduce el balón haciendo ochos alrededor de las dos botellas con toques de interior y exterior {p}.',
  'ochos completos', ['haz los ochos con interior y exterior', 'haz los ochos solo con el exterior'],
  'Usa los ochos como fintas encadenadas para salir de una zona con dos rivales cerca.',
  ['Cuerpo bajo en los giros', 'Toques cortos'], ['Abrir demasiado el giro y alejar el balón'], { p8: ['10'] });
F('tq_ciego', 'Toques con cabeza arriba y números', 'escaneo_cabeza', 'dominio', ['control', 'escaneo', 'primer_toque'],
  'Dibuja o coloca un papel con un número (1 a 3) en cada extremo de un espacio de 5 m y deja el balón en el centro.',
  'Haz toques cortos {p} mientras levantas la cabeza cada 3 toques y dices en voz alta el número que ves.',
  'números dichos sin perder el balón', ['levanta la cabeza en el toque 3', 'levanta la cabeza en el toque 2'],
  'Imagina que cada número es un compañero: mira, elige uno, nómbralo y haz el toque de salida hacia él.',
  ['Mira, toca, mira', 'No mires el balón en cada toque'], ['Mirar el balón todo el tiempo'], { p8: ['MC', '10'], sp: 'medium' });
F('tq_levantar', 'Levantar el balón con el empeine', 'jueguitos_pie', 'dominio', ['control', 'coordinacion', 'jueguitos'],
  'Pon el balón en el pasto liso y espacio libre alrededor de 2 m.',
  'Mete la punta del pie bajo el balón y levántalo con el empeine {p}, y atrápalo o pasa al primer jueguito.',
  'levantadas correctas', ['punta bajo el balón y sube suave', 'rueda el balón sobre el empeine y levántalo'],
  'Practica levantar el balón suelto del piso para controlarlo en una pelea por el rebote.',
  ['Empeine firme', 'Peso adelante'], ['Pegarle al balón demasiado fuerte'], { p8: ['DC'] });

// =============== JUEGUITOS ===============
F('jg_pie', 'Jueguitos de pie', 'jueguitos_pie', 'dominio', ['control', 'jueguitos', 'coordinacion'],
  'Busca un espacio de pasto libre de 3 m; el balón debe estar firme y sin barro.',
  'Mantén el balón en el aire con el empeine {p}, sin dejar que toque el suelo.',
  'jueguitos seguidos (tu récord)', ['sube el balón a la altura de la rodilla', 'dos toques con cada pie'],
  'Imagina que recibes un balón alto de un lateral: contrólalo con jueguitos hasta que tengas un pase libre.',
  ['Empeine plano', 'Balón a la altura de la cintura'], ['Pegar muy fuerte y perder el balón'], { r: 4, p8: ['10'] });
F('jg_muslo', 'Jueguitos de muslo', 'jueguitos_muslo_cabeza', 'dominio', ['control', 'jueguitos', 'primer_toque'],
  'Junta tu espacio de 3 m en pasto firme y sostén el balón en las manos a la altura del pecho.',
  'Suelta el balón y juégalo con el muslo {p} para que suba 50 cm; repítelo sin que toque el piso.',
  'toques de muslo seguidos', ['rodilla alta y muslo plano', 'combina muslo y pie'],
  'Imagina un balón que baja del aire en tu zona: amortigua con el muslo y deja el balón a tu pie.',
  ['Muslo horizontal al golpear', 'Ojos en el balón'], ['Golpear con la rodilla en vez del muslo'], { r: 4, p8: ['MC'] });
F('jg_cabeza', 'Jueguitos de cabeza suave', 'jueguitos_muslo_cabeza', 'dominio', ['juego_aereo', 'control', 'jueguitos'],
  'Usa un balón blando o semi-desinflado; ponte en pasto, de pie y con espacio libre alrededor.',
  'Lanza el balón suave hacia arriba con las manos y devuélvelo hacia arriba con la frente {p}; para en cuanto sientas cansancio.',
  'toques de frente controlados', ['mira el balón hasta el contacto', 'golpea con la frente, no con la coronilla'],
  'Imagina un balón colgado en tu zona: ajusta el cuerpo y deja un cabezazo suave de control.',
  ['Cuello firme', 'Ojos abiertos hasta el golpe'], ['Cerrar los ojos o golpear con la parte alta de la cabeza'], { b: 2, r: 3, np: true, reps: 6, sets: 2, w: 'r', p8: ['DC'] });
F('jg_giros', 'Jueguitos con giro', 'jueguitos_pie', 'dominio', ['control', 'jueguitos', 'giro'],
  'Pon un espacio libre de 3 m y calienta con 10 jueguitos simples.',
  'Haz jueguitos con el pie {p} y gira medio giro (180°) entre toques sin que el balón caiga.',
  'giros completos sin perder el balón', ['gira hacia el lado fuerte', 'gira hacia el lado contrario'],
  'Imagina que recibes de espaldas y giras: mantén el balón con jueguitos y gira para mirar al frente.',
  ['Gira los hombros primero', 'Apoyo ligero'], ['Mover los pies sin controlar el balón'], { b: 2, r: 5, p8: ['10'] });
F('jg_alternos', 'Jueguitos alternando pierna', 'jueguitos_pie', 'dominio', ['control', 'jueguitos', 'pie_debil'],
  'Busca un espacio de 3 m con pasto firme.',
  'Haz un toque de pie derecho y uno de pie izquierdo, de forma alterna, {p}, sin que el balón caiga.',
  'toques alternos seguidos', ['un toque por pie', 'dos toques por pie y alterna'],
  'Imagina un rebote suelto delante del área: haz tres toques alternos para ordenar el balón antes de rematar.',
  ['Pie flexible', 'Cuerpo equilibrado'], ['Cargar demasiado en el pie hábil'], { b: 2, r: 4, p8: ['DC'] });
F('jg_empeine_ext', 'Jueguitos de empeine y exterior', 'jueguitos_pie', 'dominio', ['control', 'jueguitos', 'coordinacion'],
  'Mantén un espacio de 3 m y calienta con jueguitos de empeine.',
  'Alterna un toque de empeine con un toque de exterior {p} para mantener el balón arriba.',
  'secuencias empeine-exterior seguidas', ['empeine para subir, exterior para ajustar', 'pausa un instante en el aire'],
  'Imagina que eres extremo: balón alto en la línea lateral, ajusta con exterior para cambiar de dirección.',
  ['Tobillo firme', 'Toques suaves'], ['Girar el tobillo hacia adentro'], { b: 2, r: 5, p8: ['EX'] });

// =============== CONDUCCIÓN ===============
F('cd_trote', 'Conducción a trote', 'conduccion_trote', 'dominio', ['conduccion', 'control', 'resistencia'],
  'Marca una línea de 15 m con dos botellas, una en cada extremo.',
  'Conduce el balón a trote de una botella a la otra con toques cortos {p}, y regresa.',
  'idas y vueltas sin perder el balón', ['conduce con el pie más fuerte', 'conduce con el pie débil'],
  'Imagina una transición: recuperas y conduces 15 m hasta el área rival mirando dónde está el pase.',
  ['Toques cortos y cerca del pie', 'Cabeza arriba cada 3 toques'], ['Dar toques largos y correr tras el balón'], { sp: 'medium', p8: ['MC'] });
F('cd_zigzag', 'Conducción en zigzag', 'conduccion_zigzag', 'dominio', ['conduccion', 'regate', 'coordinacion'],
  'Coloca 5 botellas o prendas en línea, separadas por 1,5 m.',
  'Conduce el balón en zigzag entre las botellas con interior y exterior {p}, y regresa por el mismo camino.',
  'recorridos completos sin tocar las marcas', ['cambia de pie en cada giro', 'exterior para salir, interior para cruzar'],
  'Imagina que cruzas una zona con defensores: el zigzag marca tus cambios de dirección hasta quedar libre.',
  ['Cuerpo bajo', 'Toca el balón justo antes de la marca'], ['Dar toques largos entre las marcas'], { sp: 'medium', p8: ['EX'] });
F('cd_ritmo', 'Conducción con cambios de ritmo', 'cambio_ritmo_conduccion', 'dominio', ['conduccion', 'cambio_ritmo', 'velocidad'],
  'Marca un carril de 12 m con tres marcas, una cada 4 m, y pon el balón al inicio.',
  'Conduce lento hasta la primera marca, acelera con 2 toques largos a la segunda y baja el ritmo en la tercera {p}.',
  'carriles completos con cambio de ritmo claro', ['lento, rápido, lento', 'el cambio de ritmo con un toque largo'],
  'Es una carrera hacia el área: conduces lento, miras el hueco y aceleras cuando el rival se descuida.',
  ['Frena con el cuerpo, acelera con el primer paso', 'Cabeza arriba al acelerar'], ['Acelerar sin ver el espacio'], { sp: 'medium', p8: ['EX'] });
F('cd_cabeza_arriba', 'Conducción con cabeza arriba', 'escaneo_cabeza', 'dominio', ['conduccion', 'escaneo', 'control'],
  'Pon en un extremo 3 prendas de distinto color en abanico y comienza a 8 m de ellas.',
  'Conduce hacia las prendas mirando al frente; cuando el entrenador imaginario diga un color tuyo, nómbralo sin parar {p}.',
  'colores nombrados correctamente', ['mira y nombra el color', 'hazlo sin mirar el balón dos toques seguidos'],
  'Conduces con la cabeza alta buscando un pase libre; decide nombrando el compañero que está solo.',
  ['Mira al frente, siente el balón', 'Toques suaves'], ['Mirar el balón cada paso'], { sp: 'medium', p8: ['MC', '10'] });
F('cd_pie_debil', 'Conducción solo con el pie débil', 'conduccion_pie_debil', 'dominio', ['conduccion', 'pie_debil', 'control'],
  'Marca una línea de 12 m con una botella al inicio y otra al final.',
  'Conduce el balón de una botella a la otra usando únicamente el pie débil: interior, exterior y suela {p}.',
  'recorridos sin usar el pie hábil', ['toques cortos y seguros', 'varía la superficie cada 3 toques'],
  'Estás en tu pierna mala y el rival te cierra el lado bueno: conduce con tu pie débil hasta quedar libre.',
  ['Confía en el pie débil', 'Toques cortos'], ['Cambiar al pie hábil por comodidad'], { sp: 'medium', p8: ['10'], pf: ['con el pie derecho (el débil si eres zurdo)', 'con el pie izquierdo (tu pie débil)', 'con el pie débil exclusivamente'] });
F('cd_exterior', 'Conducción con el exterior', 'conduccion_trote', 'dominio', ['conduccion', 'control', 'regate'],
  'Marca una línea de 10 m con botellas en los extremos.',
  'Conduce el balón solo con el exterior del pie {p}, con un toque cada paso.',
  'idas y vueltas solo con exterior', ['puntera hacia abajo', 'pasos cortos'],
  'Imagina que estás en la línea lateral: conduces con el exterior para proteger el balón del lateral.',
  ['Tobillo firme', 'Toque suave'], ['Empujar el balón demasiado lejos'], { sp: 'medium', p8: ['EX'] });
F('cd_frenada', 'Conducción con frenada de suela', 'cambio_ritmo_conduccion', 'dominio', ['conduccion', 'control', 'cambio_ritmo'],
  'Marca dos líneas separadas 8 m con prendas y pon el balón en la primera.',
  'Conduce rápido hasta la segunda línea, frena el balón con la suela {p} y arranca de nuevo en dirección contraria.',
  'frenadas limpias sin que el balón se escape', ['pisa el balón, no lo pateas', 'primer paso explosivo al salir'],
  'Imagina que un rival te sigue: frena de golpe para dejarlo pasar y sal a su espalda.',
  ['Frena con el cuerpo, no solo con el pie', 'Apoyo firme'], ['Pisar el balón con el talón'], { sp: 'medium', p8: ['EX'] });

// =============== REGATES Y FINTAS ===============
F('rg_croqueta', 'Croqueta', 'croqueta', 'regate', ['regate', '1v1', 'finta'],
  'Pon una botella a 3 m frente al balón como defensa.',
  'Conduce hacia la botella, arrastra el balón con el interior {p} hacia el otro pie y sal en diagonal a su costado.',
  'croquetas limpias con salida en diagonal', ['arrastra con el interior, no pateas', 'sal con un paso largo al lado'],
  'Eres 10 y un defensor te cierra de frente: croqueta para pasar entre líneas y levantar la cabeza.',
  ['Cadera abierta, balón pegado', 'Primer paso rápido'], ['Mirar el balón y no la botella'], { r: 5, p8: ['10'] });
F('rg_elastico', 'Elástico (flip-flap)', 'elastico', 'regate', ['regate', '1v1', 'finta'],
  'Pon una botella a 3 m y marca una línea de salida 1 m a su derecha.',
  'Empuja el balón hacia afuera con el exterior {p}, vuélvelo adentro con el empeine y salta al otro lado.',
  'elásticos completos sin perder el balón', ['exterior-afuera, interior-adentro', 'sin pausa entre los dos toques'],
  'Eres extremo con un lateral rival delante: elástico para cruzar rápido hacia adentro.',
  ['Muñeca relajada, tobillo firme', 'Mira la botella'], ['Hacer los dos toques separados'], { b: 2, r: 5, p8: ['EX'] });
F('rg_ruleta', 'Ruleta (marsella)', 'ruleta', 'regate', ['regate', '1v1', 'giro'],
  'Despeja un espacio de 3 m y pon una botella de defensor delante.',
  'Pisa el balón con la planta {p}, pivota 360° arrastrándolo y sal en la dirección contraria al giro.',
  'ruletas completas con salida limpia', ['pisa y gira sobre el pie de apoyo', 'sal con los dos primeros pasos rápidos'],
  'Protegiendo con la espalda, la ruleta te saca de la presión del defensor y abre línea de pase.',
  ['Gira la cadera primero', 'Pie de apoyo firme'], ['Alejar el balón al terminar el giro'], { b: 2, r: 5, p8: ['MC', '10'] });
F('rg_bicicleta', 'Bicicleta (paso por encima)', 'bicicleta_paso', 'regate', ['regate', '1v1', 'finta'],
  'Pon una botella a 3 m y deja 1,5 m de espacio a cada lado.',
  'Pasa el pie {p} por encima del balón de afuera hacia adentro y sal con el otro pie hacia el lado contrario.',
  'bicicletas completas con salida explosiva', ['paso grande y rápido', 'sal con el pie contrario'],
  'Eres extremo en carrera: bicicleta en la línea para engañar al lateral y quedar con su espalda libre.',
  ['Pasa el pie sin tocar el balón', 'Primer paso agresivo'], ['Tocar el balón con el pie de la finta'], { b: 2, r: 5, p8: ['EX'] });
F('rg_cruyff', 'Giro Cruyff', 'cruyff', 'regate', ['regate', 'giro', 'finta'],
  'Pon una botella a 3 m y marca la salida a 2 m a un lado.',
  'Finge pasar con el interior {p}, arrastra el balón detrás del pie de apoyo y gira para salir en dirección contraria.',
  'giros Cruyff completos', ['finge el golpeo', 'balón detrás del pie de apoyo y giro'],
  'Con un defensor encima de ti en la línea lateral, finge el pase y cambia de dirección con el Cruyff.',
  ['Amaga con el cuerpo, no solo con el pie', 'Gira la cadera completa'], ['No fingir el golpeo con convicción'], { b: 2, r: 5, p8: ['EX', '10'] });
F('rg_corte', 'Corte interior desde el costado', 'corte_interior', 'regate', ['regate', 'conduccion', 'remate'],
  'Marca una franja lateral de 15 m y una botella a 4 m del punto de giro como defensor.',
  'Conduce por la línea lateral, cierra hacia adentro con el exterior {p} cuando llegues a la botella y termina con un toque hacia el centro.',
  'cortes interiores completos', ['exterior para cortar, interior para salir', 'conduce rápido antes de cortar'],
  'Eres extremo de pierna cambiada: corte hacia adentro para tirar o filtrar un pase.',
  ['Cadera cerrada hacia el centro', 'Mira antes de cortar'], ['Cortar sin reducir el ritmo'], { sp: 'medium', r: 5, p8: ['EX'] });
F('rg_ritmo', 'Regate por cambio de ritmo', 'cambio_ritmo_conduccion', 'regate', ['regate', 'cambio_ritmo', '1v1'],
  'Pon una botella a 6 m del balón y otra de referencia a 2 m a su costado.',
  'Conduce lento hasta la botella, engañando al "defensor" con un paso corto, y arranca con un toque largo {p}.',
  'cambios de ritmo que rebasan la botella', ['lento para engañar, explosivo para salir', 'toque largo a espacio libre'],
  'Frente a un defensor retrocediendo, conduce lento, mira el espacio y acelera por fuera.',
  ['Cadera baja para salir', 'Primer toque largo'], ['Salir tarde y dar tiempo al defensor'], { sp: 'medium', r: 5, p8: ['EX', 'DC'] });
F('rg_finta_cuerpo', 'Finta de cuerpo', 'finta_cuerpo', 'regate', ['regate', 'finta', '1v1'],
  'Pon una botella a 2 m del balón como defensor.',
  'Inclina hombros y cadera hacia un lado como si fueras por ahí, y luego sal por el otro lado con un toque {p}.',
  'fintas de cuerpo con salida limpia', ['finge con el hombro y la mirada', 'sal rápido hacia el lado contrario'],
  'Eres delantero de espaldas al arco y el central te marca: finta de cuerpo y gira.',
  ['Hombros convincentes', 'Cadera baja'], ['Mover solo los pies y no el cuerpo'], { r: 5, p8: ['DC'] });
F('rg_tijera', 'Tijera y cambio de pie', 'tijera_amague', 'regate', ['regate', 'finta', 'remate'],
  'Pon una botella a 3 m, como defensor que intenta bloquear tu tiro.',
  'Conduce hacia la botella, amaga un tiro con el pie {p}, y cambia al otro pie para sacar el balón al lado.',
  'tijeras que dejan al defensor fuera', ['amague amplio del pie', 'cambio de pie sin pausa'],
  'Eres delantero en el borde del área: amague de tiro y cambio de pie para quitarte al defensor.',
  ['Amague creíble', 'Cadera orientada al hueco'], ['Amagar sin mirar al defensor'], { b: 2, r: 5, p8: ['DC', '10'] });
F('rg_rabona', 'Rabona y pase cruzado', 'rabona', 'regate', ['regate', 'pase', 'coordinacion'],
  'Pon un blanco (botella) a 6 m y un balón firme en el pasto o pared de rebote.',
  'Cruza el pie de golpeo por detrás del pie de apoyo {p} y envía el balón hacia el blanco con el empeine.',
  'rabonas controladas al blanco', ['pie de apoyo estable', 'golpea con el empeine de arriba'],
  'En la línea lateral, sin espacio para abrir el pie, la rabona te permite centrar con tu pie contrario.',
  ['Equilibrio primero', 'Mira el blanco'], ['Golpear con el pie de apoyo mal colocado'], { b: 2, r: 5, p8: ['EX'], eq: ['balon', 'pared'] });
F('rg_sombra', '1v1 contra la sombra', 'finta_cuerpo', 'regate', ['regate', '1v1', 'decision'],
  'Marca un carril de 6 m x 3 m con prendas y pon una botella al final como portería rival.',
  'Conduce hacia la botella, elige una finta {p} y supera a tu "sombra" (la botella) sin tocarla.',
  'defensas imaginarias superados', ['mira la botella, elige la finta', 'sal con un toque largo a su espalda'],
  'Visualiza un defensor real; finta, salto y remate al arco de 2x2 como cierre.',
  ['Decide antes de llegar', 'Velocidad en el último paso'], ['Dudar y frenar frente al defensor'], { sp: 'medium', r: 5, p8: ['EX', 'DC'] });
F('rg_proteccion', 'Protección del balón', 'finta_cuerpo', 'regate', ['control', '1v1', 'resistencia'],
  'Marca un cuadro de 3 m x 3 m con 4 prendas y deja el balón dentro.',
  'Mantén el balón dentro del cuadro con la suela y el interior {p}, interponiendo el cuerpo ante un rival imaginario.',
  'segundos con el balón sin salirse del cuadro', ['cuerpo entre el rival y el balón', 'brazos separados para ocupar espacio'],
  'Eres 10 y el defensor te aprieta de espaldas: protege el balón y descarga con el interior.',
  ['Cadera baja y ancha', 'Balón en el pie lejano'], ['Dar la espalda al balón sin mirar'], { b: 2, r: 5, p8: ['MC', '10'] });

// =============== CONTROL Y PRIMER TOQUE ===============
F('ct_pecho', 'Control de pecho', 'control_pecho', 'dominio', ['control', 'primer_toque', 'juego_aereo'],
  'Párate frente a una pared (o en pasto) y lanza el balón alto hacia delante con las manos.',
  'Amortigua el balón con el pecho {p}, retrocediendo el torso, y deja el balón caer a tus pies.',
  'controles de pecho dejados a los pies', ['pecho hacia afuera y luego atrás', 'ojos en el balón hasta el contacto'],
  'Imagina un pase largo del centro del campo: baja el balón con el pecho y avanza con un toque.',
  ['Sácalo al encuentro, luego amortigua', 'Brazos abiertos para equilibrio'], ['Recibir con los brazos y ganar falta'], { r: 4, eq: ['balon', 'pared'], p8: ['DC'] });
F('ct_muslo', 'Control de muslo', 'control_muslo', 'dominio', ['control', 'primer_toque'],
  'Lanza el balón alto a 3 m hacia delante con las manos; pon una prenda de referencia a 2 m.',
  'Recibe con el muslo {p} bajando la pierna para amortiguar, y deja el balón en el piso en tu zona.',
  'controles de muslo dejados cerca de la prenda', ['baja el muslo como un cojín', 'balón cae a tus pies'],
  'Imagina un pase bombeado a tu costado: controla de muslo y gira a la línea lateral.',
  ['Muslo horizontal', 'Pie de apoyo estable'], ['Dejar el muslo rígido y que rebote'], { r: 4, p8: ['MC'] });
F('ct_planta', 'Control de planta', 'control_orientado', 'dominio', ['control', 'primer_toque'],
  'Pon una prenda a 5 m y haz que el balón llegue rodando desde la pared o tu mano.',
  'Detén el balón con la planta {p}, déjalo quieto y empújalo con el interior hacia la prenda.',
  'controles de planta con pase a la prenda', ['punta arriba, talón abajo', 'amortigua al contacto'],
  'En un espacio reducido, controla de planta, escondiendo el balón del rival antes de pasarlo.',
  ['Pie adelantado, suave', 'No lo pises fuerte'], ['Pisar el balón con tacos bloqueados'], { eq: ['balon', 'pared'], p8: ['MC'] });
F('ct_orientado', 'Control orientado', 'control_orientado', 'dominio', ['control', 'primer_toque', 'orientado'],
  'Pon dos botellas a 3 m (una a cada lado de tu cuerpo) y un balón que te llegue de la pared.',
  'Recibe con el interior o exterior {p} dirigiendo el balón hacia una de las botellas con un solo toque.',
  'controles orientados que dejan el balón en la botella correcta', ['primer toque hacia el espacio', 'gira la cadera al recibir'],
  'Recibes en la línea lateral de espaldas al camino del balón: primer toque orientado hacia adelante, sin parar.',
  ['El primer toque es el que decide', 'Cuerpo abierto'], ['Parar el balón sin direccionarlo'], { eq: ['balon', 'pared'], r: 5, p8: ['10', 'EX'] });
F('ct_perfil', 'Control de perfil', 'control_orientado', 'dominio', ['control', 'primer_toque', 'escaneo'],
  'Párate de perfil a la pared a 4 m y pon una prenda a cada lado de tu cuerpo.',
  'Recibe el rebote de perfil, con el pie más alejado de la pared {p}, y controla hacia la prenda libre.',
  'controles de perfil con orientación correcta', ['perfil abierto, hombro hacia la presión', 'mira el espacio antes de recibir'],
  'Eres volante y recibes de perfil con rivales cerca: controla de perfil hacia el hueco y avanza.',
  ['Escanea antes de recibir', 'Pie lejano'], ['Recibir de frente y cerrar el cuerpo'], { eq: ['balon', 'pared'], r: 4, p8: ['MC', '10'] });
F('ct_espaldas', 'Control de espaldas', 'recepcion_giro', 'giro', ['control', 'giro', 'primer_toque'],
  'Colócate de espaldas a una pared a 4 m, con un balón que rebote hacia ti, y una prenda a 3 m detrás.',
  'Recibe el rebote de espaldas, protege el balón con el cuerpo {p} y devuélvelo con un toque a la pared o gira.',
  'controles de espalda protegidos', ['cuerpo entre el balón y el rival', 'apoya y gira'],
  'Eres delantero con el central en tu espalda: controla de espaldas y juega a un compañero libre.',
  ['Hombro pegado al defensor', 'Controla y apoya'], ['Perder el balón al girar sin protegerlo'], { eq: ['balon', 'pared'], b: 2, r: 5, p8: ['DC'] });
F('ct_empeine_bote', 'Control de empeine tras bote', 'control_muslo', 'dominio', ['control', 'primer_toque', 'coordinacion'],
  'Lanza el balón alto delante de ti con las manos para que bote una vez.',
  'Recibe el balón después del bote con el empeine {p}, amortiguando hacia abajo, y deja el balón a tus pies.',
  'controles de empeine tras bote', ['pie va al encuentro y baja', 'pie relajado'],
  'Imagina un pase largo que bota: controla de empeine y gira para avanzar.',
  ['Tobillo relajado', 'Pie baja al contactar'], ['Dejar el pie rígido y rebotar el balón'], { r: 4, b: 2, p8: ['EX'] });

// =============== GIROS Y RECEPCIÓN ===============
F('gr_cruyff_pared', 'Recepción con giro tipo Cruyff', 'giro_cruyff_pared', 'giro', ['giro', 'primer_toque', 'regate'],
  'Marca dos prendas a 3 m de una pared y párate frente a ella.',
  'Pasa a la pared, recibe el rebote, haz un giro Cruyff {p} y sal en dirección contraria.',
  'recepciones con giro limpias', ['recibe y gira en el mismo movimiento', 'cuerpo orientado al nuevo camino'],
  'Recibes de espaldas al arco: giro Cruyff en el primer toque y avanzas.',
  ['Gira con el balón, no esperes', 'Escanea antes de recibir'], ['Parar el balón antes de girar'], { eq: ['balon', 'pared'], b: 2, r: 5, p8: ['DC', '10'] });
F('gr_recibir_girar', 'Recibir y girar al frente', 'recepcion_giro', 'giro', ['giro', 'primer_toque', 'escaneo'],
  'Párate a 4 m de una pared con dos prendas a los costados y de espaldas a ella.',
  'Recibe el rebote de espaldas, controla al lado opuesto de la presión imaginaria {p} y gira para mirar al frente.',
  'giros recibidos al frente', ['escanea antes, gira con el primer toque', 'gira hacia el lado libre'],
  'Recibes entre líneas de espaldas: giro rápido para quedarte de cara al arco rival.',
  ['Mira por encima del hombro', 'Cuerpo bajo'], ['Girar sin ver dónde está el espacio'], { eq: ['balon', 'pared'], b: 2, r: 5, p8: ['10', 'DC'] });
F('gr_media_vuelta', 'Media vuelta con primer toque', 'recepcion_giro', 'giro', ['giro', 'primer_toque', 'orientado'],
  'Pon una botella a 3 m detrás de ti y una pared al frente a 5 m.',
  'Recibe de la pared, y en el primer toque haz media vuelta {p} para quedar de frente a la botella.',
  'medias vueltas que dejan el balón de frente', ['primer toque ya con giro', 'balón al lado libre'],
  'Eres volante y recibes con presión: media vuelta para quedar con campo abierto.',
  ['Giro con el pie de apoyo', 'Cabeza arriba'], ['Dar un toque de parada antes del giro'], { eq: ['balon', 'pared'], b: 2, r: 5, p8: ['MC'] });

// =============== PASE ===============
F('ps_interior', 'Pase de interior a la pared', 'pase_pared', 'pase', ['pase', 'precision', 'control'],
  'Párate a 4 m de una pared y marca un blanco de 50 cm con dos prendas.',
  'Pasa de interior {p} a un blanco de la pared y recibe el rebote con el interior sin parar.',
  'pases dentro del blanco', ['pie de apoyo al lado del balón', 'golpea la mitad del balón con el interior'],
  'Imagina un pase corto a un compañero que te pide el balón en los pies; pasa y muévete a recibir la devolución.',
  ['Tobillo firme', 'Mira el blanco'], ['Pegar con la puntera'], { eq: ['balon', 'pared'], w: 'r', reps: 12, r: 4, p8: ['MC'] });
F('ps_empeine', 'Pase de empeine', 'pase_largo', 'pase', ['pase', 'precision'],
  'Marca una portería-blanco de 2 m con dos botellas a 10 m de ti.',
  'Pasa de empeine total {p} al blanco, con carrera de 2 pasos y balón raso.',
  'pases al blanco', ['pie de apoyo a un lado', 'sigue el golpe con la pierna'],
  'Eres volante y diriges un pase de 10 m a un compañero en movimiento hacia el arco.',
  ['Tobillo bloqueado', 'Mira el blanco antes de golpear'], ['Golpear con la puntera'], { w: 'r', reps: 10, sp: 'medium', r: 4, p8: ['MC'] });
F('ps_largo', 'Pase largo al blanco', 'pase_largo', 'pase', ['pase', 'cambio_frente'],
  'Marca un blanco con una camiseta a 20 m y deja espacio para correr 3 pasos.',
  'Pasa largo con el empeine {p} para que el balón caiga cerca de la camiseta, tras 3 pasos de carrera.',
  'pases que caen a menos de 2 m del blanco', ['apoya al lado del balón', 'abre el pie para elevar'],
  'Un compañero rompe a la espalda de la defensa: manda el pase largo a su carrera.',
  ['Pie de apoyo firme', 'Seguir con la pierna'], ['Pegar abajo del balón y mandarlo muy arriba'], { w: 'r', reps: 8, sets: 3, sp: 'large', r: 5, b: 2, p8: ['MC', '10'] });
F('ps_filtrado', 'Pase filtrado entre dos marcas', 'pase_pared', 'pase', ['pase', 'precision', 'decision'],
  'Pon dos botellas a 1 m de separación a 8 m de ti, como la puerta de la defensa.',
  'Pasa raso con el interior {p} por el medio de las botellas, sin tocarlas.',
  'pases filtrados que cruzan la puerta', ['mira la puerta, no el balón', 'golpea con la parte plana del pie'],
  'Eres 10 y ves un hueco entre dos defensores: filtra el pase al espacio donde llega el delantero.',
  ['Pase con peso justo', 'Cuerpo orientado a la puerta'], ['Pasar demasiado fuerte'], { w: 'r', reps: 10, sp: 'medium', b: 2, r: 5, p8: ['10'] });
F('ps_pared12', 'Pared 1-2 con la pared real', 'pase_pared', 'pase', ['pase', 'desmarque', 'coordinacion'],
  'Párate a 4 m de una pared y marca una prenda a 3 m a un lado, para tu desmarque.',
  'Pasa a la pared {p}, acelera hacia la prenda para recibir el rebote y sigue conduciendo con un toque.',
  'paredes 1-2 completas con salida', ['pasa y sal enseguida', 'recibe en carrera'],
  'Eres volante y haces la pared con tu compañero para romper la presión y entrar al área.',
  ['Arranca al pasar', 'Recibe con el pie lejano'], ['Quedarte parado después del pase'], { eq: ['balon', 'pared'], w: 'r', reps: 12, b: 2, r: 5, p8: ['MC', '10'] });
F('ps_cambio_frente', 'Cambio de frente', 'pase_largo', 'pase', ['pase', 'cambio_frente', 'vision'],
  'Marca dos blancos con prendas a 15 m a izquierda y derecha.',
  'Conduce hacia el centro, mira ambos blancos y cambia el frente con un pase largo {p} a la prenda libre.',
  'cambios de frente al blanco correcto', ['mira el espacio libre, no el balón', 'golpea alto con el empeine'],
  'El rival se carga a un lado: eres MC y cambias el frente al extremo solo del otro lado.',
  ['Mira el campo', 'Apoyo y seguimiento'], ['Pasar a la zona más cargada'], { w: 'r', reps: 8, sets: 3, sp: 'large', b: 2, r: 5, p8: ['MC'] });
F('ps_escaneo', 'Pase tras escaneo', 'escaneo_cabeza', 'pase', ['pase', 'escaneo', 'decision'],
  'Pon tres prendas de colores a 6 m en abanico (rojo, azul, verde).',
  'Haz un toque, escanea las tres prendas {p}, elige una y pásala con el interior.',
  'pases tras escaneo al color elegido', ['mira antes de recibir y antes de pasar', 'pasa a la prenda más libre'],
  'Recibes con rivales cerca: escanea dos veces y elige el compañero libre.',
  ['Escanear antes del toque', 'Decidir con tiempo'], ['Elegir el pase sin mirar el campo'], { w: 'r', reps: 12, sp: 'medium', b: 2, r: 4, p8: ['MC', '10'] });
F('ps_control_pase', 'Control y pase a dos toques', 'control_dos_toques', 'pase', ['pase', 'control', 'primer_toque'],
  'Colócate a 3 m de una pared lisa con el balón.',
  'Pasa a la pared {p}, controla el rebote y vuelve a pasar en un máximo de dos toques.',
  'secuencias control-pase sin perder el ritmo', ['control orientado, pase rápido', 'pie alternado'],
  'Eres volante con poco tiempo: control y pase a dos toques para sacar el balón de la presión.',
  ['Primer toque a un lado', 'Pase con la parte plana'], ['Dar un toque de más y frenar el ritmo'], { eq: ['balon', 'pared'], w: 'r', reps: 14, r: 4, p8: ['MC'] });

// =============== REMATE ===============
const R = { eq: ['balon', 'arco'], w: 'r', reps: 8, sets: 3, rest: 45, sp: 'medium' };
F('rm_empeine', 'Remate de empeine', 'remate_empeine', 'remate', ['remate', 'precision', 'potencia'],
  'Pon el balón a 8 m del arco de 2x2 y deja 3 pasos de carrera.',
  'Corre 3 pasos y remata de empeine total {p} al arco, con el pie de apoyo al lado del balón.',
  'remates de empeine al arco', ['pie de apoyo al costado', 'golpea el centro del balón'],
  'Eres delantero en el borde del área con espacio: remate de empeine en el primer toque posible.',
  ['Ojos en el balón', 'Seguir con la pierna'], ['Echar el torso hacia atrás y mandarlo arriba'], { ...R, b: 2, r: 5, p8: ['DC'] });
F('rm_interior', 'Remate de interior', 'remate_colocado', 'remate', ['remate', 'precision'],
  'Pon el balón a 6 m del arco de 2x2 y marca los dos rincones con prendas.',
  'Remata raso con el interior {p} a la prenda de un rincón, sin potencia, buscando precisión.',
  'remates al rincón marcado', ['tobillo firme', 'golpea con la parte plana'],
  'Delante del portero imaginario, remata raso al palo largo con el interior.',
  ['Cuerpo sobre el balón', 'Mira el rincón'], ['Golpear con la puntera'], { ...R, r: 4, p8: ['DC', '10'] });
F('rm_colocado', 'Remate colocado a los rincones', 'remate_colocado', 'remate', ['remate', 'precision', 'decision'],
  'Pon el balón a 9 m del arco de 2x2 y marca ambos rincones con prendas de colores distintos.',
  'Remata de interior o empeine {p} al rincón que tú elijas antes de golpear, anunciándolo en voz alta.',
  'remates al rincón anunciado', ['decide y anuncia antes de golpear', 'sin cambiar de idea al final'],
  'Delante del portero, elige un rincón y remata mirando al balón.',
  ['Calidad antes que fuerza', 'Pie de apoyo estable'], ['Cambiar de rincón en el último segundo'], { ...R, b: 2, r: 5, p8: ['DC'] });
F('rm_volea', 'Volea al arco', 'volea', 'remate', ['remate', 'coordinacion', 'timing'],
  'Pon el arco a 6 m y párate con el balón en las manos.',
  'Suelta el balón y remata de volea {p} antes de que toque el pasto, apuntando al arco.',
  'voleas dentro del arco', ['pierna de golpeo flexionada', 'ojos en el balón hasta el contacto'],
  'Un centro llega a tu zona: remate de volea al palo largo.',
  ['Mira el balón', 'Pie extendido'], ['Golpear fuera del centro del balón'], { ...R, b: 2, r: 5, reps: 6, p8: ['DC'] });
F('rm_media_volea', 'Media volea', 'volea', 'remate', ['remate', 'coordinacion', 'timing'],
  'Pon el arco a 6 m y deja espacio para soltar el balón.',
  'Suelta el balón y remátalo justo después de que toque el pasto {p}, empujándolo al arco.',
  'medias voleas dentro del arco', ['golpea cuando sube', 'cuerpo sobre el balón'],
  'El balón cae tras un rebote en el área: media volea al arco.',
  ['Cabeza quieta', 'Golpe seco'], ['Golpear antes o después del bote'], { ...R, b: 2, r: 5, reps: 6, p8: ['DC', '10'] });
F('rm_primer_toque', 'Remate a primer toque', 'remate_empeine', 'remate', ['remate', 'primer_toque', 'velocidad'],
  'Pon el arco a 8 m y una pared a 5 m para lanzarte el balón.',
  'Pasa a la pared y remata de primer toque {p} el rebote sin controlar, hacia el arco.',
  'remates de primera al arco', ['no controles, golpea', 'cuerpo sobre el balón'],
  'Un compañero te devuelve el balón en el borde del área: remate de primera.',
  ['Prepara el cuerpo antes', 'Mira el arco'], ['Controlar antes de rematar'], { ...R, eq: ['balon', 'pared', 'arco'], b: 2, r: 5, p8: ['DC', '10'] });
F('rm_tras_regate', 'Remate tras regate', 'remate_empeine', 'remate', ['remate', 'regate', 'decision'],
  'Pon una botella a 3 m y el arco de 2x2 a 8 m detrás.',
  'Regatea la botella con la finta que elijas y remata de inmediato al arco {p}.',
  'regates seguidos de remate', ['regatea y mira el arco', 'remata antes de que se cierre el espacio'],
  'Eres delantero y superas al central: remate inmediato antes de que llegue la cobertura.',
  ['Primer toque hacia el arco', 'Golpe seguro'], ['Regatear demasiado y perder el ángulo'], { ...R, b: 2, r: 6, p8: ['DC', 'EX'] });
F('rm_pie_debil', 'Remate con pie débil', 'remate_colocado', 'remate', ['remate', 'pie_debil', 'precision'],
  'Pon el balón a 6 m del arco de 2x2 y marca los rincones con prendas.',
  'Remata de interior o empeine solo con el pie débil {p} al arco, sin buscar potencia.',
  'remates con el pie débil dentro del arco', ['confía en el pie débil', 'golpea suave y colocado'],
  'El balón te llega por el lado débil: remate rápido sin cambiar de pie.',
  ['Pie de apoyo firme', 'Sigue el golpe'], ['Cambiar al pie hábil por miedo'], { ...R, r: 4, p8: ['EX', 'DC'] });
F('rm_penal', 'Rutina de penal', 'penal', 'remate', ['remate', 'penal', 'mentalidad'],
  'Pon el balón a 9 m del arco de 2x2 y marca los dos rincones.',
  'Respira 3 veces, elige un rincón, corre 3 pasos y remata {p} al rincón elegido.',
  'penales dentro del arco', ['respira, elige, golpea', 'mira el rincón elegido'],
  'Imagina un penal en un partido de campeonato: misma rutina, mismo golpeo, mismo rincón.',
  ['Rutina siempre igual', 'Confianza en el golpe'], ['Cambiar de rincón mientras corres'], { ...R, r: 5, p8: ['DC', '10'] });
F('rm_tiro_libre', 'Tiro libre directo', 'tiro_libre', 'remate', ['remate', 'balon_parado', 'precision'],
  'Pon el balón a 12 m del arco de 2x2 y una botella a 4 m como barrera.',
  'Corre 3 pasos y golpea con el interior {p} para pasar la barrera y bajar al arco.',
  'tiros libres por encima de la barrera y al arco', ['apoya junto al balón', 'golpea abajo y sigue hacia arriba'],
  'Tienes un tiro libre cerca del área: elige el palo y golpea con confianza.',
  ['Mira la barrera y el arco', 'Golpe limpio'], ['Golpear sin carrera'], { ...R, sp: 'large', b: 2, r: 5, p8: ['10', 'EX'] });
F('rm_efecto', 'Remate con efecto', 'tiro_libre', 'remate', ['remate', 'precision', 'balon_parado'],
  'Pon el balón a 10 m del arco de 2x2 y una botella a 3 m a un lado como obstáculo.',
  'Golpea con el interior {p} el lado del balón para curvarlo alrededor de la botella y que entre al arco.',
  'remates con efecto dentro del arco', ['golpea el costado del balón', 'sigue la pierna hacia el lado'],
  'Desde el costado del área, curva el balón al palo largo.',
  ['Cuerpo abierto', 'Tobillo firme'], ['Golpear al centro y sin efecto'], { ...R, sp: 'large', b: 2, r: 5, p8: ['EX', '10'] });

// =============== CENTROS ===============
F('ce_banda', 'Centro desde el costado', 'centro', 'pase', ['centro', 'pase', 'precision'],
  'Marca una franja lateral con dos prendas, y pon un blanco (prenda) en el área a 15 m.',
  'Corre por la línea lateral con el balón y centra con el empeine {p} para que caiga cerca del blanco.',
  'centros que caen cerca del blanco', ['mira dónde está el compañero', 'golpea abajo y sigue hacia arriba'],
  'Como extremo, llegas a línea de fondo y centras al segundo palo.',
  ['Cuerpo abierto', 'Toque de preparación'], ['Centrar sin mirar el área'], { w: 'r', reps: 8, sp: 'large', b: 2, r: 5, p8: ['EX'] });
F('ce_rasante', 'Centro raso al punto penal', 'centro', 'pase', ['centro', 'pase', 'precision'],
  'Pon el balón a 10 m del blanco en una franja lateral de 15 m y una prenda de blanco.',
  'Corre y centra raso con el interior {p} para que el balón pase por delante de tu "portero imaginario" y llegue al blanco.',
  'centros rasos al blanco', ['pie de apoyo al costado', 'balón firme'],
  'Llegas al fondo y centras raso, atrás, para un compañero que entra al punto penal.',
  ['Mira el punto penal', 'Golpe seco'], ['Levantar el balón sin querer'], { w: 'r', reps: 8, sp: 'large', r: 5, p8: ['EX', '10'] });
F('ce_tras_regate', 'Centro tras regate', 'centro', 'pase', ['centro', 'regate', 'decision'],
  'Pon una botella a 3 m del balón y un blanco en el área a 15 m.',
  'Regatea la botella con una finta y centra con el empeine {p} al blanco antes de que se cierre la línea de pase.',
  'regates seguidos de centro al blanco', ['regatea y levanta la cabeza', 'centra con calma'],
  'Eres extremo y superas al lateral: centra al área con el cuerpo orientado.',
  ['Primer toque hacia adelante', 'Cabeza arriba'], ['Centrar sin superar al defensor'], { w: 'r', reps: 8, sp: 'large', b: 2, r: 5, p8: ['EX'] });

// =============== JUEGO AÉREO (balón blando, pressure 0) ===============
F('ae_cabeceo', 'Cabeceo suave de control', 'cabeceo', 'dominio', ['juego_aereo', 'control', 'coordinacion'],
  'Usa un balón blando o semi-desinflado y un espacio libre de 3 m, en pasto, de pie.',
  'Lanza el balón suave hacia arriba con las manos y cabecéalo hacia delante con la frente {p}, sin saltar.',
  'cabeceos suaves controlados', ['ojos abiertos hasta el contacto', 'contacta con la frente'],
  'Imagina un balón colgado: ajusta el cuerpo y haz un cabezazo suave de pase al compañero.',
  ['Cuello firme', 'Mira el balón'], ['Cerrar los ojos al golpear'], { b: 2, r: 3, np: true, w: 'r', reps: 6, sets: 2, rest: 60, p8: ['DC'] });
F('ae_cabeceo_pared', 'Cabeceo suave a la pared', 'cabeceo', 'dominio', ['juego_aereo', 'coordinacion', 'timing'],
  'Usa un balón blando frente a una pared a 3 m, con espacio libre.',
  'Lanza el balón suave con las manos y cabecéalo hacia la pared {p}; recógelo al rebotar.',
  'cabeceos suaves a la pared', ['golpea hacia delante y un poco arriba', 'ojos en el balón'],
  'Imagina un centro suave: cabecea hacia el compañero libre.',
  ['Cuello firme', 'Golpea con la frente'], ['Esperar el balón con el cuello flojo'], { b: 2, r: 3, np: true, eq: ['balon', 'pared'], w: 'r', reps: 6, sets: 2, rest: 60, p8: ['DC'] });

// =============== COORDINACIÓN ===============
F('co_lazo_escalera', 'Pies rápidos en escalera de lazo', 'escalera_pies', 'dominio', ['coordinacion', 'velocidad_pies'],
  'Tiende el lazo en el piso techado formando una línea de 4 m y marca 6 cuadros con tiza o prendas.',
  'Recorre la línea con pasos cortos y rápidos {p}, tocando el suelo sin pisar el lazo.',
  'pasadas limpias sin pisar el lazo', ['pasos cortos y rápidos', 'mira al frente'],
  'Imagina un cambio de dirección en carrera: pasos rápidos y sal con el balón.',
  ['Rodillas ligeras', 'Brazos activos'], ['Pisar el lazo por mirar el suelo'], { eq: ['lazo'], r: 4, p8: ['EX'] });
F('co_lazo_balon', 'Lazo y balón: pies y toques', 'lazo_basico', 'dominio', ['coordinacion', 'control'],
  'Pon el lazo recto en el piso y el balón al inicio.',
  'Conduce el balón junto al lazo con toques cortos {p} sin tocarlo, y regresa con pasos laterales.',
  'recorridos sin tocar el lazo', ['toques cortos', 'mira el lazo con visión periférica'],
  'En un pasillo estrecho, conduce el balón sin salir y levanta la cabeza para decidir.',
  ['Toque al lado del lazo', 'Cabeza arriba'], ['Mirar solo el balón y salirte'], { eq: ['balon', 'lazo'], r: 4, p8: ['MC'] });
F('co_ritmo_toques', 'Ritmo de toques con palmas', 'toques_alternos', 'dominio', ['coordinacion', 'ritmo', 'control'],
  'Párate frente al balón quieto y define un ritmo contando 1-2-3-4.',
  'Toca el balón alternando los pies y marcando el ritmo con palmas cada 4 toques {p}.',
  'compases de 4 toques con palmas', ['mantén el ritmo constante', 'palma y toque a la vez'],
  'Imagina que un compañero te habla y tú mantienes el control del balón sin dejar de mirar.',
  ['Respira y cuenta', 'Pies relajados'], ['Perder el ritmo cuando aplaudes'], { r: 4, p8: ['10'] });

// =============== TÁCTICO: LECTURA / POSICIÓN / DECISIÓN ===============
TC('tc_escaneo', 'Escaneo antes de recibir', 'escaneo_cabeza', 'lectura', ['escaneo', 'decision', 'vision'],
  'Marca 4 prendas de distinto color a 5 m alrededor de ti, como si fueran compañeros y rivales.',
  'Quédate en el centro y, antes de recibir un pase imaginario, gira la cabeza a ambos lados {p}; di en voz alta el color más libre.',
  'escaneos completos con color nombrado', ['mira por encima del hombro', 'dos escaneos antes del balón'],
  'Recibes en el mediocampo con presión: dos escaneos, color libre y primer toque hacia ese lado.',
  ['Mira antes de recibir', 'Mira de nuevo antes de pasar'], ['Mirar solo al balón'], { eq: ['balon'], p8: ['MC', '10'], sp: 'medium' });
TC('tc_orientacion', 'Orientación del cuerpo al recibir', 'control_orientado', 'lectura', ['orientacion', 'primer_toque', 'escaneo'],
  'Marca un cuadrado de 6 m con 4 prendas y deja un balón en el centro.',
  'Colócate de perfil al balón, escanea, recibe el pase imaginario y orienta el cuerpo hacia el hueco {p}.',
  'recepciones con cuerpo abierto', ['perfil abierto hacia el campo', 'pie lejano para recibir'],
  'Eres 10 y recibes con rivales a la espalda: cuerpo abierto y primer toque hacia adelante.',
  ['Perfil abierto', 'Primer toque hacia el espacio'], ['Recibir de frente y cerrado'], { eq: ['balon', 'pared'], p8: ['10', 'MC'], sp: 'medium' });
TC('tc_desmarque_ruptura', 'Desmarque de ruptura', 'desmarque_carrera', 'posicion', ['desmarque', 'velocidad', 'lectura'],
  'Marca una línea de 15 m con tres prendas: salida, giro y llegada, como si fuera la defensa rival.',
  'Arranca {p} desde la prenda de salida, cambia de ritmo y rompe a la espalda de la línea cuando el "pasador" imaginario mire.',
  'rupturas bien cronometradas', ['espera el momento', 'cambia de ritmo al arrancar'],
  'Eres delantero y el pasador mira: ruptura a la espalda del central y llegada al pase.',
  ['Frena y acelera', 'Mira al pasador'], ['Romper demasiado pronto y quedar en fuera de juego'], { p8: ['DC', 'EX'], sp: 'large', eq: ['ninguno'] });
TC('tc_desmarque_apoyo', 'Desmarque de apoyo', 'desmarque_carrera', 'posicion', ['desmarque', 'lectura', 'pase'],
  'Marca una zona de 5 m x 5 m y pon una pared a 5 m como "compañero".',
  'Sal hacia la pared {p}, muéstrate para recibir un pase corto y devuélvelo en un toque.',
  'apoyos con devolución', ['ofrécete al pie', 'a un toque'],
  'Eres volante y te ofreces entre líneas para dar continuidad al juego.',
  ['Pide el balón con el cuerpo', 'Ofrece ángulo de pase'], ['Quedarte detrás de la marca imaginaria'], { eq: ['balon', 'pared'], p8: ['MC', '10'], sp: 'medium' });
TC('tc_pos_mc', 'Posicionamiento del volante mixto', 'caminata', 'posicion', ['posicion', 'lectura', 'escaneo'],
  'Dibuja una cancha reducida con prendas (20 x 10 m), marca tu posición base y dos referencias de rival.',
  'Recorre {p} los puntos de tu posición: base, apoyo, y cobertura, nombrando qué ves en cada zona.',
  'posiciones correctas nombradas', ['ocupa el centro, ofrece pase', 'sube y baja según el balón'],
  'Eres volante mixto: eliges entre cubrir, apoyar o llegar, según dónde esté el balón.',
  ['Mira dónde está el balón', 'Mantén la línea con tus compañeros'], ['Quedarte en el mismo sitio'], { p8: ['MC'], sp: 'medium' });
TC('tc_pos_10', 'Posicionamiento del 10', 'caminata', 'posicion', ['posicion', 'lectura', 'pase'],
  'Marca un rectángulo de 20 x 10 m y una zona "entre líneas" de 3 m de ancho.',
  'Ubícate {p} entre líneas rivales, escanea y ofrécete en el hueco libre para recibir un pase imaginario.',
  'ubicaciones libres entre líneas', ['busca el hueco entre líneas', 'cuerpo abierto'],
  'Eres 10: mueve tu posición según dónde esté la presión y recibe de cara.',
  ['Mira antes de ubicarte', 'Ofrécete donde no hay rival'], ['Ofrecerte pegado a un rival'], { p8: ['10'], sp: 'medium' });
TC('tc_pos_dc', 'Posicionamiento del delantero', 'desmarque_carrera', 'posicion', ['posicion', 'desmarque', 'remate'],
  'Marca un área reducida de 8 m x 8 m con prendas y un arco de 2x2 en el fondo.',
  'Muévete {p} dentro del área buscando el espacio entre los defensores imaginarios y ubícate para el remate.',
  'ubicaciones de remate válidas', ['busca el espacio, no al balón', 'llega al segundo palo'],
  'Eres delantero y llega un centro: ubícate entre los centrales y llega a rematar.',
  ['Atacar el espacio', 'Mira al balón y al defensor'], ['Quedarse quieto detrás del defensor'], { eq: ['balon', 'arco'], p8: ['DC'], sp: 'medium' });
TC('tc_pos_ex', 'Posicionamiento del extremo', 'desmarque_carrera', 'posicion', ['posicion', 'desmarque', 'centro'],
  'Marca una franja lateral de 20 m con prendas cada 5 m y una línea de fondo.',
  'Muévete {p} por la línea lateral: abierto para recibir, cerrado para cortar, y fondo para centrar.',
  'movimientos de línea lateral bien ejecutados', ['abre para recibir', 'cierra para cortar'],
  'Eres extremo: lee si el lateral te deja la línea lateral o te cierra, y elige el movimiento.',
  ['Amplitud y profundidad', 'Mira al lateral'], ['Quedarte pegado a la línea sin opciones'], { p8: ['EX'], sp: 'large' });
TC('tc_trans_of', 'Transición defensa a ataque', 'conduccion_trote', 'decision', ['transicion', 'decision', 'velocidad'],
  'Marca un carril de 20 m con una prenda a 5 m (recuperación) y otra a 20 m (meta).',
  'Recupera un balón imaginario en la primera prenda y sal {p} hacia la meta eligiendo pase o conducción.',
  'transiciones con decisión rápida', ['primera mirada hacia adelante', 'elige el pase vertical'],
  'Recuperas en tu campo: si hay espacio, conduce; si hay compañero libre, pasa.',
  ['Mira antes de moverte', 'Vertical si hay opción'], ['Conducir sin mirar'], { eq: ['balon'], p8: ['MC'], sp: 'large' });
TC('tc_trans_def', 'Transición ataque a defensa', 'pressing_carrera_curva', 'decision', ['transicion', 'presion', 'decision'],
  'Marca un carril de 15 m con una prenda en cada extremo y el balón en una.',
  'Pierde el balón en la primera prenda y repliégate {p} hasta la segunda, cerrando el pase.',
  'repliegues correctos', ['presiona al balón o tapa el pase', 'repliega por dentro'],
  'Pierdes el balón en campo rival: decide entre presionar a la salida o replegar a línea.',
  ['Reacciona al instante', 'Cierra el pase interior'], ['Quedarte lamentando la pérdida'], { p8: ['MC', '10'], sp: 'large' });
TC('tc_pressing', 'Disparadores de pressing', 'pressing_carrera_curva', 'decision', ['presion', 'decision', 'lectura'],
  'Marca dos prendas a 8 m una de otra y un balón imaginario en el medio.',
  'Presiona {p} en curva hacia la prenda cuando veas el disparador: control malo, pase atrás o balón alto.',
  'presiones iniciadas con disparador', ['sal en curva, cierra el pase', 'presiona solo con disparador'],
  'El central rival controla mal: sal a presionar cerrando la línea de pase.',
  ['Cierra primero el pase', 'Dos pasos y decide'], ['Presionar sin disparador'], { eq: ['ninguno'], p8: ['DC', 'EX'], sp: 'medium' });
TC('tc_balon_parado', 'Balón parado: córner y tiro libre', 'penal', 'posicion', ['balon_parado', 'posicion', 'decision'],
  'Marca el punto de córner con una prenda, el primer palo con otra y el punto penal con otra.',
  'Colócate {p} para recibir o rematar: primer palo, punto penal, segundo palo; cuenta tus pasos de ataque.',
  'ataques al balón bien cronometrados', ['mira el balón y el defensor', 'arranca en el último momento'],
  'Eres rematador en un córner: elige tu posición, arranca tarde y ataca el balón.',
  ['Arranca tarde', 'Mira el balón'], ['Arrancar pronto y quedar bloqueado'], { eq: ['balon'], p8: ['DC', '10'], sp: 'medium' });
TC('tc_comunicacion', 'Comunicación en campo', 'hablar_comunicar', 'lectura', ['comunicacion', 'liderazgo', 'escaneo'],
  'Pon tres prendas como compañeros a 5, 8 y 10 m, y camina entre ellas.',
  'Camina {p} entre las prendas y di en voz alta una orden clara y corta: "hombre", "tuya", "gira", "al pie", "al espacio".',
  'órdenes claras y a tiempo', ['voz fuerte, palabra corta', 'señala con el brazo'],
  'Pide el balón al compañero libre y avisa de la presión que viene por detrás.',
  ['Habla antes de recibir', 'Palabras cortas'], ['Hablar demasiado tarde'], { eq: ['ninguno'], p8: ['MC', '10'], sp: 'medium' });
TC('tc_espacios', 'Lectura de espacios libres', 'escaneo_cabeza', 'lectura', ['lectura', 'escaneo', 'espacio'],
  'Marca un cuadro de 10 m con prendas y pon dos botellas como defensores.',
  'Muévete {p} dentro del cuadro hacia el espacio libre más grande y detente cuando lo encuentres.',
  'espacios libres encontrados a tiempo', ['mira dónde no hay rival', 'muévete antes de recibir'],
  'Eres 10 y detectas el hueco entre dos defensores antes de recibir.',
  ['Busca el espacio, no el balón', 'Escanea constante'], ['Moverte hacia donde ya hay rival'], { eq: ['ninguno'], p8: ['10', 'DC'], sp: 'medium' });
TC('tc_decision_senal', 'Decisión con señal visual', 'escaneo_cabeza', 'decision', ['decision', 'escaneo', 'reaccion'],
  'Pon cuatro prendas de colores en los extremos de un cuadro de 8 m y párate al centro con el balón.',
  'Mira alrededor {p}; cuando oigas un color en voz alta (o una tarjeta en tu mano) pasa raso hacia esa prenda.',
  'decisiones correctas a la señal', ['mira, decide, pasa', 'cuerpo orientado al color'],
  'Eres volante con cuatro opciones: elige rápido el pase correcto según quién esté libre.',
  ['Decide antes de que llegue el balón', 'Pasa con confianza'], ['Dudar y volver a mirar'], { eq: ['balon'], p8: ['MC', '10'], sp: 'medium' });
TC('tc_mision', 'Misión de partido', 'caminata', 'decision', ['mentalidad', 'decision', 'lectura'],
  'Define una misión concreta y corta (p. ej. "tres escaneos por jugada") y escríbela en un papel.',
  'Camina {p} por la cancha imaginando situaciones y practica tu misión en voz alta.',
  'ensayos de la misión del día', ['mi misión es simple', 'repito la misión en cada pausa'],
  'En el próximo partido cuenta cuántas veces cumpliste tu misión y escríbelo.',
  ['Una sola misión', 'Concreta y medible'], ['Poner demasiadas misiones'], { eq: ['ninguno'], p8: ['MC', '10', 'DC', 'EX'], sp: 'medium' });

// =============== TÁCTICO: VIDEO / QUIZ / DIARIO ===============
V('tv_mc', 'Video: volante mixto', 'video', ['video', 'posicion', 'escaneo'],
  'un volante mixto de élite (Modric, Kroos, Pedri)', 'su posición base y cuántas veces mira antes de recibir',
  '¿Dónde se ubicó el volante cuando recibió y por qué?', 'cuenta cuántas veces escaneas antes de recibir en el primer tiempo', 'volante mixto escaneo posicionamiento análisis fútbol', { pos: ['MC'] });
V('tv_10', 'Video: el 10 entre líneas', 'video', ['video', 'posicion', 'pase'],
  'un 10 de élite (Messi, De Bruyne, Odegaard)', 'cómo recibe entre líneas y orienta el cuerpo',
  '¿Entre qué dos líneas recibió el 10 y qué hizo con el primer toque?', 'recibe entre líneas de cara al menos 3 veces en el partido', 'mediapunta entre líneas análisis recepción fútbol', { pos: ['10'] });
V('tv_dc', 'Video: el delantero y el espacio', 'video', ['video', 'posicion', 'desmarque'],
  'un delantero de élite (Haaland, Lewandowski, Mbappé)', 'cómo ataca el espacio entre los centrales y su momento de ruptura',
  '¿Cuándo arrancó el delantero y qué defensor lo perdió de vista?', 'haz tres rupturas a la espalda del central en el partido', 'delantero desmarque ruptura análisis fútbol', { pos: ['DC'] });
V('tv_ex', 'Video: el extremo en 1v1', 'video', ['video', 'posicion', 'regate'],
  'un extremo de élite (Vinícius Jr., Salah, Yamal)', 'cómo ubica su cuerpo antes del 1v1 y qué lado elige',
  '¿Qué lado eligió el extremo para el 1v1 y por qué?', 'intenta dos 1v1 con una decisión consciente en el partido', 'extremo 1v1 análisis lectura fútbol', { pos: ['EX'] });
V('tv_general', 'Video: lectura de juego general', 'video', ['video', 'lectura', 'decision'],
  'un partido profesional (resumen de 3 min)', 'dónde está el espacio libre en cada jugada',
  '¿Cuál era la mejor opción de pase y por qué?', 'identifica en el partido al menos 3 espacios libres antes de que llegue el balón', 'lectura de juego fútbol análisis espacios', {});
V('tv_pressing', 'Video: pressing y recuperación', 'video', ['video', 'presion', 'decision'],
  'un equipo que presiona alto (Liverpool, Manchester City)', 'quién inicia el pressing y qué pase cierra',
  '¿Qué disparador activó el pressing?', 'cuenta cuántas veces cierras el pase interior al presionar', 'pressing alto análisis fútbol disparador', {});

// ======================= GENERADOR =======================
const j = (a) => a.join(' ');
// Variaciones de redacción deterministas (hash por familia) para que las 8 etapas no suenen a plantilla.
const hsh = (str) => { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; };
const pickV = (arr, key) => arr[hsh(key) % arr.length];
// Clase del ejercicio: cambia la restricción de la etapa 5 y el cierre de la etapa 8 para que tengan sentido (no es lo mismo un pase largo que un toque de suela).
const klass = (f) => (f.kind === 't' ? 'tc' : /^ps_|^ce_/.test(f.fam) ? 'ps' : /^rm_/.test(f.fam) ? 'rm' : /^jg_/.test(f.fam) ? 'jg' : /^ae_/.test(f.fam) ? 'ae' : 'base');
// Familias donde "con el pie derecho/izquierdo" no tiene sentido (cabeza, pecho, cuerpo, pie débil): etiquetas y arranques propios.
const NF = {
  jg_cabeza: { pf: ['a media altura', 'a la altura de la frente', 'variando la altura'], lead: ['Empieza con el balón lanzado a media altura, muy suave.', 'Sube un poco el lanzamiento, hasta la altura de la frente, siempre suave.', 'Alterna lanzamientos medios y un poco más altos, sin forzar el cuello.'], unit: 'toques' },
  ae_cabeceo: { pf: ['a media altura', 'a la altura de la frente', 'variando la altura'], lead: ['Empieza con el balón lanzado a media altura, muy suave.', 'Sube un poco el lanzamiento, hasta la altura de la frente, siempre suave.', 'Alterna lanzamientos medios y un poco más altos, sin forzar el cuello.'] },
  ae_cabeceo_pared: { pf: ['a media altura', 'a la altura de la frente', 'variando la altura'], lead: ['Empieza con el balón lanzado a media altura, muy suave.', 'Sube un poco el lanzamiento, hasta la altura de la frente, siempre suave.', 'Alterna lanzamientos medios y un poco más altos, sin forzar el cuello.'] },
  ct_pecho: { pf: ['balón desde tu derecha', 'balón desde tu izquierda', 'alternando lados'], lead: ['Empieza recibiendo el balón lanzado desde tu derecha.', 'Ahora recibe el balón lanzado desde tu izquierda.', 'Alterna los lados de lanzamiento sin avisar.'] },
  ct_muslo: { pf: ['muslo derecho', 'muslo izquierdo', 'alternando ambos muslos'], lead: ['Empieza recibiendo con el muslo derecho.', 'Ahora recibe con el muslo izquierdo.', 'Alterna ambos muslos.'] },
  jg_muslo: { pf: ['muslo derecho', 'muslo izquierdo', 'alternando ambos muslos'], lead: ['Empieza con el muslo derecho.', 'Ahora con el muslo izquierdo.', 'Alterna ambos muslos.'] },
  rg_finta_cuerpo: { pf: ['saliendo a la derecha', 'saliendo a la izquierda', 'alternando lados'], lead: ['Empieza saliendo siempre hacia tu derecha.', 'Ahora sal siempre hacia tu izquierda.', 'Alterna el lado de salida.'] },
  rg_proteccion: { pf: ['protegiendo hacia la derecha', 'protegiendo hacia la izquierda', 'alternando lados'], lead: ['Empieza protegiendo el balón hacia tu derecha.', 'Ahora protégelo hacia tu izquierda.', 'Alterna el lado de protección.'] },
  rg_sombra: { pf: ['saliendo a la derecha', 'saliendo a la izquierda', 'alternando lados'], lead: ['Empieza saliendo siempre hacia tu derecha.', 'Ahora sal siempre hacia tu izquierda.', 'Alterna el lado de salida.'] },
  cd_pie_debil: { pf: ['', 'más fluido', 'alternando con el pie hábil'], lead: ['Usa solo tu pie débil (el izquierdo si eres diestro, el derecho si eres zurdo).', 'Sigue solo con el pie débil, ahora con toques más seguidos.', 'Alterna el pie débil y el hábil, cuidando que el débil se vea igual de limpio.'] },
  rm_pie_debil: { pf: ['', 'más fluido', 'alternando con el pie hábil'], lead: ['Remata solo con tu pie débil (el izquierdo si eres diestro, el derecho si eres zurdo).', 'Sigue solo con el pie débil, ahora con más control del rincón.', 'Alterna el pie débil y el hábil, cuidando que el débil se vea igual de limpio.'] },
};
const R5 = {
  base: { l: 'espacio de 2 m con restricción', a: 'Reduce el espacio a un cuadro de 2 m con 4 botellas o prendas y limita cada acción a 2 toques como máximo.', b: 'Cada salida del cuadro o toque extra cuenta como fallo; termina la serie a los 3 fallos.' },
  jg: { l: 'dentro de un cuadro de 2 m', a: 'Marca un cuadro de 2 m con 4 botellas o prendas y mantén el balón en el aire sin que salga de él.', b: 'Si el balón cae o sale del cuadro, empieza a contar otra vez; anota tu mejor racha de la serie.' },
  ps: { l: 'blanco reducido', a: 'Achica el blanco a la mitad (acerca las botellas o dibuja un cuadro más pequeño) y juega a máximo 2 toques por acción.', b: 'Cada pase que no entre en el blanco cuenta como fallo; termina la serie a los 3 fallos.' },
  rm: { l: 'blanco reducido', a: 'Achica la portería a la mitad con las botellas o apunta solo a los dos rincones, y prepárate con máximo 2 toques antes de cada tiro.', b: 'Cada tiro fuera del blanco cuenta como fallo; termina la serie a los 3 fallos.' },
  ae: { l: 'blanco reducido', a: 'Achica el blanco: marca un punto de 1 m de ancho a 2 m de ti y apunta el cabezazo ahí, con un lanzamiento muy suave.', b: 'Cada cabezazo fuera del punto cuenta como fallo; termina a los 3 fallos y para si notas molestia en el cuello.' },
  tc: { l: 'con límite de tiempo', a: 'Pon un límite de tiempo: cada recorrido o decisión debe resolverse en menos de 8 segundos, medidos con el celular.', b: 'Si te pasas del tiempo o dudas, cuenta un fallo; termina la serie a los 3 fallos.' },
};
const R8 = {
  base: ['Trabaja en un pasillo de 10 m, como si un rival te marcara, sin pausas entre repeticiones, y elige tú el momento.', 'Imagina un rival pegado a ti y juega en un pasillo de 10 m; encadena las repeticiones sin pausa y decide tú cuándo actuar.', 'Usa un pasillo de 10 m y repite sin parar, como si el rival no te dejara respirar; tú eliges el momento de la acción.'],
  jg: ['Mantén el balón en el aire mientras avanzas despacio por un pasillo de 10 m, como si un rival te rondara; si cae, retoma sin parar.'],
  ps: ['Imagina un rival que te cierra una línea de pase: cambia de ángulo en cada repetición y elige tú el momento de soltar el balón.'],
  rm: ['Imagina un defensor y un portero: engáñalos con un gesto antes de cada tiro y elige tú el momento de rematar.'],
  ae: ['Imagina un balón que llega en el partido: ajusta el cuerpo, elige el momento del golpe y suspende la serie si notas molestia.'],
  tc: ['Repite el recorrido sin pausas entre repeticiones, como si el partido no se detuviera, y decide tú el momento de cada acción.'],
};
const ONE1 = ['Hazlo lento: primero limpio y después rápido. Cuenta tus {u}.', 'Empieza despacio y cuida cada gesto; cuando salga limpio, sube el ritmo y cuenta tus {u}.', 'Primero calidad y luego velocidad: cuenta tus {u} en cada serie.'];
const ONE2 = ['Si este lado te cuesta más, ve a la mitad de velocidad y busca precisión antes que cantidad.', 'Aquí manda la precisión, no la velocidad: ve despacio, sobre todo si este lado te cuesta más.', 'Baja el ritmo a la mitad y cuida la técnica, aunque sea menos cómodo que el otro lado.'];
const ONE3 = ['Sin pausas y a ritmo medio, sin perder el control.', 'Sin detenerte y a ritmo medio, cuidando el control.', 'De forma seguida, a ritmo medio, sin dejar que se pierda la técnica.'];
const LEAD = ['Empieza con el pie derecho.', 'Ahora con el pie izquierdo.', 'Alterna ambos pies.'];
const LEAD_ALT = ['Empieza el primer toque con el pie derecho.', 'Ahora empieza con el pie izquierdo.', 'Alterna cuál pie empieza, sin pausas.'];
const R6B = ['No repitas dos veces seguidas el mismo lado y cambia la regla en cada serie.', 'Alterna los lados al azar y, al empezar cada serie, invierte la regla (botella por prenda).', 'Que no sea predecible: cambia de lado a cada repetición y varía la regla entre series.'];
const R7B = ['En el cero elige con la regla de la botella ({a}) y la prenda ({b}) y ejecútalo sin dudar.', 'Cuando llegues a cero, decide según la regla (botella: {a}; prenda: {b}) y hazlo sin dudar.', 'Al decir cero, aplica la regla de las marcas (botella = {a}; prenda = {b}) y actúa de inmediato.'];
function techRung(f, r) {
  const o = f.o, i = r - 1, t = f.kind === 't';
  const NFC = f.kind === 'b' ? NF[f.fam] : null, pf = NFC?.pf || o.pf || FOOT;
  const phr = t ? T_PHR[Math.min(i, 2)] : (i === 0 ? pf[0] : i === 1 ? pf[1] : pf[2]);
  let act = t ? f.act.replace('{p}', i < 3 ? phr : T_PHR[2]) : f.act.replace(/\s*\{p\}/, '');
  if (!t && i >= 3 && !NFC && f.act.includes('{p}') && !/alterna/i.test(act)) act += ' Alterna ambos pies.';
  const sets = (o.sets || 3) + (r >= 6 ? 1 : 0), rest = o.rest || (r >= 6 ? 45 : 40);
  const st = [f.setup, act];
  const [da, db] = f.dec;
  const K = klass(f), fk = f.fam;
  const lead = NFC ? NFC.lead[i] : /alterna/i.test(f.act) ? LEAD_ALT[i] : LEAD[i];
  const unit = NFC?.unit || f.unit;
  const one = i === 0 ? (t ? 'Hazlo despacio y comprueba en voz alta qué ves en cada punto antes de avanzar.' : lead + ' ' + pickV(ONE1, fk).replace('{u}', unit))
    : i === 1 ? (t ? 'Pasa a trote suave el mismo recorrido, manteniendo la cabeza arriba.' : lead + ' ' + pickV(ONE2, fk))
    : i === 2 ? (t ? 'Sube al ritmo de partido y exígete llegar justo a tiempo al punto.' : lead + ' ' + pickV(ONE3, fk)) : null;
  if (one) st.push(one);
  const wm = o.w === 'r';
  if (r === 4) st.push(wm ? 'Cronometra cada serie con el celular y mide cuánto tardas en completar las repeticiones.' : 'Pon un cronómetro de 30 s en el celular y cuenta tus ' + f.unit + '.', wm ? 'En la serie siguiente intenta tardar menos sin perder la técnica y anota tu mejor tiempo.' : 'Repite intentando superar tu marca; si fallas, sigue sin parar y anota el mejor intento.');
  if (r === 5) st.push(o.r5 || R5[K].a, o.r5 ? 'Cada salida del cuadro o toque extra cuenta como fallo; termina la serie a los 3 fallos.' : R5[K].b);
  if (r === 6) st.push('Deja una botella a un lado y una prenda al otro, a 4 m. Antes de cada repetición levanta la cabeza y decide: botella = ' + da + '; prenda = ' + db + '.', pickV(R6B, fk));
  if (r === 7) st.push('Antes de cada repetición haz un escaneo completo (hombro izquierdo y derecho) y una cuenta atrás en voz alta de 3 a 1.', pickV(R7B, fk).replace('{a}', da).replace('{b}', db));
  if (r === 8) st.push(f.game, pickV(R8[K], fk));
  const wmode = o.w === 'r';
  let work;
  if (wmode) { const base = o.reps || 10; work = { mode: 'reps', reps: Math.max(4, base + (r === 3 ? 2 : r >= 6 ? -2 : 0)) }; }
  else work = { mode: 'time', sec: r === 4 ? 30 : r >= 8 ? 60 : r >= 6 ? 45 : (o.sec || 40) };
  const wsec = work.mode === 'time' ? work.sec : work.reps * 6;
  st.push('Completa ' + sets + ' series de ' + (work.mode === 'time' ? work.sec + ' s' : work.reps + ' repeticiones') + ' con ' + rest + ' s de descanso.');
  const pos = r === 8 && o.p8 ? o.p8 : (o.pos || 'all');
  const posLabel = r === 8 ? (Array.isArray(pos) && pos.length === 1 ? ' de ' + POSN[pos[0]] : ' de partido') : '';
  const labels = [t ? 'caminando la ruta' : (pf[0] ? pf[0] + ', ' : '') + 'ritmo lento', t ? 'a trote' : pf[1] + ', ritmo lento', t ? 'a ritmo de partido' : pf[2] + ', ritmo medio', wm ? 'contrarreloj' : 'contrarreloj de 30 s', o.r5 ? 'espacio reducido con restricción' : R5[K].l, 'con señal visual', 'escaneo y cuenta atrás', 'situación' + posLabel];
  const cue5 = { jg: 'Mantén el balón controlado dentro del cuadro', ps: 'Apunta al centro del blanco, no al borde', rm: 'Elige el rincón antes de golpear', ae: 'Mira el punto y golpea suave', tc: 'Decide rápido, pero sin correr a ciegas' }[K];
  const mis5 = { jg: 'Salir del cuadro por mirar solo el balón', ps: 'Querer meterla justo en el borde y fallar', rm: 'Rematar sin elegir antes el rincón', ae: 'Golpear fuerte por apurarte', tc: 'Apurarse y decidir sin mirar' }[K];
  const rc = NFC ? { 1: 'Misma técnica de este lado que del otro', 2: 'Cambia de lado sin parar el ritmo' } : {}, rm_ = NFC ? { 1: 'Evitar este lado por miedo a fallar', 2: 'Perder el ritmo al cambiar de lado' } : {};
  const cues = [f.cues[0], f.cues[1], t && i < 3 ? T_CUE[i] : i === 4 && cue5 ? cue5 : rc[i] || RUNG_CUE[i]];
  const mis = [f.mis[0], t && i < 3 ? T_MIS[i] : i === 4 && mis5 ? mis5 : rm_[i] || RUNG_MIS[i]];
  const rb = o.r || (t ? 3 : 4);
  return { st, work, rest, sets, wsec, pos, labels: labels[i], cues, mis, rb, motionOpts: { side: i === 0 ? 'R' : i === 1 ? 'L' : 'both', speed: SPEED[i] } };
}
function videoRung(f, r) {
  const o = f.o, i = r - 1, T = f.topic, S = f.src;
  const S_ = [
    ['Abre un video corto (2 a 3 min) de ' + S + ' en tu celular.', 'Míralo completo una vez, fijándote en ' + T + '.', 'Al terminar di en voz alta una cosa concreta que viste sobre ' + T + '.'],
    ['Vuelve a ver el video y pausa 3 veces justo antes de la jugada clave.', 'En cada pausa predice qué hará el jugador con ' + T + ' antes de reanudar.', 'Cuenta cuántas veces acertaste tu predicción.'],
    ['Ve un video de ' + S + ' de 3 min.', 'Escribe en tu diario 3 observaciones sobre ' + T + '.', 'Escribe 1 cosa concreta que copiarás en tu próximo entrenamiento.'],
    ['Mira un clip de ' + S + ' y pon un reloj de 60 s al terminar.', 'Responde en voz alta o por escrito: ' + f.quiz, 'Revisa el clip y marca si acertaste o qué te faltó.'],
    ['Busca dos clips de jugadores distintos haciendo lo mismo (' + T + ').', 'Pausa en el momento de decidir y escribe qué hizo cada uno diferente.', 'Elige cuál decisión fue mejor y explica por qué en 2 frases.'],
    ['Pausa un clip de ' + S + ' justo antes de la acción y mira bien el campo.', 'Escribe 3 opciones posibles y elige la mejor.', 'Reanuda y compara con lo que hizo el jugador; anota si tu opción era mejor, igual o peor.'],
    ['Piensa en tu próximo partido y en tu posición.', 'Escribe un plan en 3 líneas: dónde te colocarás, qué mirarás y qué harás respecto a ' + T + '.', 'Cierra los ojos 30 s e imagina esa jugada completa.'],
    ['Misión de partido: ' + f.mission + '.', 'Durante el partido o entrenamiento, cuenta cuántas veces lo lograste.', 'Al terminar escribe en tu diario: cuántas veces, qué salió bien y qué ajustarás.'],
  ][i];
  const lab = ['mira y nombra', 'pausa y predice', 'anota 3 observaciones', 'quiz de 60 s', 'compara dos jugadores', 'elige la mejor opción', 'plan para tu próximo partido', 'misión de partido y diario'][i];
  const mot = ['ver_video', 'ver_video', 'escribir_diario', 'ver_video', 'ver_video', 'ver_video', 'escribir_diario', 'escribir_diario'][i];
  const sec = [300, 360, 360, 300, 420, 420, 300, 240][i];
  return { st: [...S_, 'Haz 1 serie de ' + (sec / 60) + ' min sin distraerte con otras cosas.'], work: { mode: 'time', sec }, rest: 0, sets: 1, wsec: sec, pos: o.pos || 'all', labels: lab, cues: ['Mira con intención', 'Una idea clara por video', ['Pregúntate dónde está el espacio', 'Anticipa antes de que pase', 'Apunta lo que vas a copiar', 'Responde sin trampa', 'Compara con criterio', 'Decide antes de ver la solución', 'Plan simple y concreto', 'Registra números, no sensaciones'][i]], mis: ['Ver el video sin una pregunta previa', ['Mirar solo al balón', 'Pausar sin predecir', 'Escribir cosas vagas', 'Responder de memoria sin revisar', 'Copiar sin entender el porqué', 'Elegir el pase más vistoso, no el mejor', 'Planear demasiadas cosas', 'No contar ni registrar nada'][i]], rb: 1, motion: mot, motionOpts: { speed: 1 } };
}

export const LIB_TECNICO = [];
for (const f of FAMS) {
  const n = 8;
  for (let r = 1; r <= n; r++) {
    const i = r - 1;
    const g = f.kind === 'v' ? videoRung(f, r) : techRung(f, r);
    const o = f.o;
    const vid = f.kind === 'v';
    const rpe = vid ? Math.min(3, [1, 1, 1, 2, 2, 2, 2, 3][i]) : Math.min(7, Math.max(2, g.rb + RPE_ADD[i]));
    const lvl = Math.min(5, (vid ? 1 : (o.b || 1)) + LVL_ADD[i]);
    const noP = !!o.np || vid;
    const pressure = noP ? 0 : PRESS[i];
    LIB_TECNICO.push({
      id: 't_' + f.fam + '_' + r, fam: f.fam, step: r, stage: STAGES[i],
      name: f.nm + ': ' + g.labels, pillar: f.pillar, sub: f.sub, tags: [...f.tags, f.pillar === 'tactico' && !vid ? 'campo' : (vid ? 'video' : 'balon')].filter((x, k, a) => a.indexOf(x) === k),
      lvl, rpe, min: Math.max(2, Math.min(30, Math.ceil((g.sets * (g.wsec + g.rest)) / 60) + 2)), sets: g.sets, work: g.work, rest: g.rest,
      eq: vid ? ['ninguno'] : (o.eq || ['balon']), space: vid ? 'small' : (o.sp || 'small'), pos: g.pos, impact: 0, contacts: 0, hard: r >= 7, pressure,
      motion: vid ? g.motion : f.motion, motionOpts: g.motionOpts, steps: g.st, cues: g.cues, mistakes: g.mis,
      regress: r > 1 ? 't_' + f.fam + '_' + (r - 1) : null, progress: r < n ? 't_' + f.fam + '_' + (r + 1) : null,
      q: vid ? f.q : (f.q || f.nm + ' ejercicio fútbol tutorial'),
    });
  }
}

// Ajustes de animación (motion) por etapa: caminando -> caminata, trote -> trote, ritmo de partido -> desmarque.
const MOTION_FIX = {};
for (const f of ['tc_desmarque_ruptura', 'tc_desmarque_apoyo', 'tc_pos_dc', 'tc_pos_ex', 'tc_trans_def', 'tc_pressing']) MOTION_FIX['t_' + f + '_1'] = 'caminata';
for (const f of ['tc_pos_mc', 'tc_pos_10', 'tc_mision']) { MOTION_FIX['t_' + f + '_2'] = 'trote'; MOTION_FIX['t_' + f + '_3'] = 'desmarque_carrera'; }
for (let r = 1; r <= 8; r++) { MOTION_FIX['t_co_lazo_balon_' + r] = 'toques_alternos'; MOTION_FIX['t_ps_filtrado_' + r] = 'pase_largo'; }
for (const e of LIB_TECNICO) if (MOTION_FIX[e.id]) e.motion = MOTION_FIX[e.id];
