// Biblioteca de ejercicios. Todo funciona SIN conos (marcas = botellas, ropa, piedras).
// pillar: prep | tecnico | tactico | fisico | mental | rec
// impact/contacts: carga de impacto (pliometría) para proteger articulaciones en crecimiento.
// pos: 'all' o lista de MC (volante mixto) | 10 | DC (delantero) | EX (extremo)
// Recortes de video: se registran con registerClip() (validado). q = búsqueda exacta en YouTube.
const X = (id, name, pillar, sub, tags, lvl, rpe, min, o = {}) => ({
  id, name, pillar, sub, tags, lvl, rpe, min,
  eq: o.eq || ['ninguno'], pos: o.pos || 'all', impact: o.impact || 0,
  contacts: o.contacts || 0, hard: !!o.hard, pressure: o.pressure || 0,
  sets: o.sets || 3, reps: o.reps || '30 s', how: o.how || '', rest: o.rest ?? null,
  q: o.q || name + ' ejercicio fútbol', req: null,
});
const B = ['balon'], BP = ['balon', 'pared'], BA = ['balon', 'arco'], L = ['lazo'];

export const EXERCISES = [
  // ---------- PREPARACIÓN / CALENTAMIENTO ----------
  X('wu_dinamico', 'Calentamiento dinámico (RAMP)', 'prep', 'calent', ['movilidad', 'prevencion'], 1, 3, 8, { sets: 1, reps: '8 min', how: 'Trote suave, talones al glúteo, rodillas arriba, zancadas con giro, skipping, 2 progresivos al 70%.', q: 'calentamiento dinámico fútbol RAMP' }),
  X('wu_balon', 'Calentamiento con balón', 'prep', 'calent', ['control', 'coordinacion'], 1, 3, 8, { eq: B, sets: 1, reps: '8 min', how: 'Toques suaves caminando, interior/exterior, suela, pases a ti mismo, aceleraciones cortas.', q: 'calentamiento con balón individual fútbol' }),
  X('mov_cadera', 'Movilidad de cadera y tobillo', 'prep', 'calent', ['movilidad', 'prevencion'], 1, 2, 6, { sets: 2, reps: '10 por lado', how: 'Círculos de cadera, 90/90, rodilla a pared para tobillo.', q: 'movilidad cadera tobillo futbolistas' }),
  X('act_gluteo', 'Activación de glúteo y core', 'prep', 'calent', ['prevencion', 'core'], 1, 3, 6, { sets: 2, reps: '12', how: 'Puente de glúteo y bird-dog (a cuatro apoyos, estira brazo y pierna contrarios); todo sin material.', q: 'activación glúteo core antes de entrenar' }),
  // ---------- TÉCNICA: DOMINIO ----------
  X('toques_suela', 'Toques de suela en sitio', 'tecnico', 'dominio', ['control', 'coordinacion', 'primer_toque'], 1, 4, 6, { eq: B, reps: '40 s', how: 'Suela adelante-atrás, lado a lado, cambio de pie. Cabeza arriba cada 5 toques.', q: 'toques de suela ejercicios balón en casa' }),
  X('toques_interior_exterior', 'Interior–exterior en V', 'tecnico', 'dominio', ['control', 'conduccion', 'cambio_ritmo'], 1, 4, 6, { eq: B, reps: '40 s', how: 'Mueve el balón en V con interior y exterior, ambos pies.', q: 'ejercicio V interior exterior balón' }),
  X('malabares_1', 'Malabares (juggling) nivel 1: pie y muslo', 'tecnico', 'dominio', ['control', 'primer_toque', 'coordinacion'], 1, 4, 8, { eq: B, reps: '8 intentos', how: 'Meta: 10 seguidos. Deja botar si hace falta y retoma.', q: 'cómo hacer jueguitos principiante' }),
  X('malabares_2', 'Malabares nivel 2: ambos pies + muslo + cabeza', 'tecnico', 'dominio', ['control', 'primer_toque', 'pie_debil', 'juego_aereo'], 3, 5, 8, { eq: B, reps: '8 intentos', how: 'Alterna pie derecho, izquierdo, muslo y cabeza. Meta: 30.', q: 'jueguitos avanzados fútbol trucos' }),
  X('malabares_3', 'Malabares nivel 3: movimiento y giros', 'tecnico', 'dominio', ['control', 'coordinacion', 'giro'], 4, 6, 8, { eq: B, reps: '6 intentos', how: 'Jueguitos desplazándote y con giro 360° sin que caiga.', q: 'jueguitos con giros y desplazamiento' }),
  X('conduccion_pie_debil', 'Conducción solo con pie débil', 'tecnico', 'dominio', ['conduccion', 'pie_debil', 'control'], 1, 5, 8, { eq: B, reps: '4 pasadas de 15 m', how: 'Ida y vuelta solo con tu pie menos hábil. Toques cortos, cabeza arriba.', q: 'mejorar pie débil ejercicios fútbol' }),
  X('control_pecho_muslo', 'Control de pecho y muslo (auto-lanzado)', 'tecnico', 'dominio', ['control', 'primer_toque', 'juego_aereo'], 2, 5, 8, { eq: B, reps: '15 reps', how: 'Lánzate el balón alto, amortigua con pecho/muslo y déjalo muerto a tus pies.', q: 'control de pecho y muslo ejercicio individual' }),
  X('control_orientado_pared', 'Control orientado con pared', 'tecnico', 'dominio', ['primer_toque', 'control', 'pared', 'giro'], 2, 6, 10, { eq: BP, reps: '40 s', pos: ['MC', '10', 'DC', 'EX'], how: 'Pasa a la pared, recibe y orienta el 1er toque hacia un lado marcado (botella) sin parar.', q: 'primer toque orientado contra la pared' }),
  X('recepcion_perfil', 'Recepción de perfil y escaneo', 'tecnico', 'dominio', ['primer_toque', 'escaneo', 'control'], 3, 5, 10, { eq: BP, reps: '40 s', pos: ['MC', '10'], how: 'Mira por encima del hombro antes de cada rebote; recibe con pie lejano de la pared.', q: 'recepción de perfil escanear antes de recibir' }),
  // ---------- TÉCNICA: REGATE ----------
  X('conduccion_zigzag', 'Conducción en zigzag (botellas)', 'tecnico', 'regate', ['conduccion', 'regate', 'cambio_ritmo'], 1, 5, 8, { eq: B, reps: '6 pasadas', how: '6 botellas a 1,5 m. Interior/exterior, cabeza arriba.', q: 'conducción zigzag conos ejercicio regate' }),
  X('croqueta', 'La croqueta (cambio de balón con interior)', 'tecnico', 'regate', ['regate', '1v1', 'finta', 'cambio_ritmo'], 2, 5, 8, { eq: B, pos: ['10', 'EX', 'MC', 'DC'], reps: '10 repeticiones', how: 'Arrastra el balón con interior hacia el otro pie y sal en diagonal.', q: 'cómo hacer la croqueta regate tutorial' }),
  X('elastico', 'Elástico (flip-flap)', 'tecnico', 'regate', ['regate', '1v1', 'finta', 'coordinacion'], 3, 6, 8, { eq: B, pos: ['EX', '10'], reps: '10 repeticiones', how: 'Exterior hacia afuera y vuelve con empeine/interior, pie de apoyo firme.', q: 'elástico tutorial paso a paso fútbol' }),
  X('ruleta', 'La ruleta / Marsella (giro con balón)', 'tecnico', 'regate', ['giro', 'regate', 'primer_toque'], 3, 6, 8, { eq: B, pos: ['MC', '10', 'EX'], reps: '8 repeticiones', how: 'Pisa el balón, gira 360° protegiéndolo con el cuerpo y sal.', q: 'ruleta marsella zidane tutorial' }),
  X('bicicleta', 'Bicicleta / paso por encima', 'tecnico', 'regate', ['regate', '1v1', 'finta', 'velocidad'], 2, 6, 8, { eq: B, pos: ['EX', 'DC', '10'], reps: '10 repeticiones', how: 'Pasa el pie por encima del balón y sal con el otro lado.', q: 'bicicleta regate paso por encima tutorial' }),
  X('cambio_ritmo_conduccion', 'Conducción con cambios de ritmo', 'tecnico', 'regate', ['cambio_ritmo', 'conduccion', 'velocidad', '1v1'], 2, 7, 8, { eq: B, hard: true, pos: ['EX', 'DC', '10'], reps: '6 pasadas de 15 m', how: 'Suave 5 m, explosivo 10 m, frena y corta. Recupera caminando.', q: 'conducción cambios de ritmo ejercicio' }),
  X('1v1_sombra', '1v1 contra tu sombra (regate sin rival)', 'tecnico', 'regate', ['1v1', 'regate', 'finta', 'confianza'], 2, 6, 10, { eq: B, pressure: 1, reps: '8 repeticiones', how: 'Imagina un defensa a 2 m. Finta, cambio y remate al arco. Usa un arquero imaginario.', q: '1 contra 1 regate entrenamiento individual' }),
  // ---------- TÉCNICA: PASE ----------
  X('pared_interior', 'Pases a la pared con interior', 'tecnico', 'pase', ['pase', 'pared', 'precision'], 1, 4, 8, { eq: BP, reps: '50 toques', how: 'Marca un cuadrado en la pared y pasa dentro. Alterna pies.', q: 'pases contra la pared ejercicio individual' }),
  X('pared_2_toques', 'Pared a 1–2 toques con cambio de pie', 'tecnico', 'pase', ['pase', 'pared', 'primer_toque', 'pie_debil'], 2, 5, 8, { eq: BP, reps: '40 s', how: 'Recibe con un pie, pasa con el otro, siempre dos toques.', q: 'pared dos toques ejercicio pie débil' }),
  X('pase_largo_cambio', 'Cambio de frente (pase largo al arco)', 'tecnico', 'pase', ['pase', 'precision', 'cambio_frente'], 3, 5, 8, { eq: BA, pos: ['MC', '10'], reps: '15 pases', how: 'Pases largos rasos y por aire a un blanco marcado.', q: 'pase largo cambio de frente técnica' }),
  X('centros', 'Centros al área desde banda', 'tecnico', 'pase', ['centro', 'precision', 'pase'], 2, 5, 8, { eq: BA, pos: ['EX'], reps: '15 centros', how: 'Conduce 10 m por banda y cruza raso al punto penal.', q: 'técnica de centros extremo' }),
  X('pase_pared_movimiento', 'Pared + desmarque (1–2 con la pared)', 'tecnico', 'pase', ['pared', 'desmarque', 'pase', 'decision'], 3, 6, 10, { eq: BP, pos: ['MC', '10', 'DC', 'EX'], reps: '40 s', how: 'Pasa y corre a recibir en el espacio como si fuera una pared de verdad.', q: 'pase y desmarque pared ejercicio' }),
  // ---------- TÉCNICA: REMATE ----------
  X('remate_precision', 'Remate de precisión al arco de 2×2', 'tecnico', 'remate', ['remate', 'precision', 'pie_debil'], 1, 4, 10, { eq: BA, reps: '10 repeticiones', how: 'Apunta a los rincones, cerca del poste. Alterna pies.', q: 'precisión de remate ejercicio individual' }),
  X('remate_primer_toque', 'Remate de primer toque (rebote)', 'tecnico', 'remate', ['remate', 'primer_toque', 'volea'], 3, 6, 10, { eq: ['balon', 'pared', 'arco'], pos: ['DC', '10', 'EX'], reps: '8 repeticiones', how: 'Rebota en la pared y remata sin parar el balón.', q: 'remate de primera ejercicio rebote' }),
  X('remate_colocado', 'Remate colocado de dentro hacia afuera', 'tecnico', 'remate', ['remate', 'precision', 'confianza'], 2, 5, 8, { eq: BA, reps: '8 repeticiones', how: 'Interior del pie al palo largo. Arquero imaginario te cubre un lado.', q: 'remate colocado palo largo tutorial' }),
  X('finta_tiro', 'Finta + remate', 'tecnico', 'remate', ['remate', 'finta', '1v1', 'giro'], 3, 6, 10, { eq: BA, pos: ['DC', '10', 'EX'], pressure: 1, reps: '8 repeticiones', how: 'Conduce, finta de tiro, cambio y remate.', q: 'finta y remate delantero ejercicio' }),
  X('volea_rebote', 'Voleas y medias voleas', 'tecnico', 'remate', ['volea', 'remate', 'coordinacion', 'juego_aereo'], 4, 6, 8, { eq: BA, pos: ['DC', '10'], reps: '6 repeticiones', how: 'Suéltate el balón y remata en el aire a un lado marcado.', q: 'cómo rematar de volea técnica' }),
  X('giro_recepcion_10', 'Recibir de espaldas y girar al remate (10/9)', 'tecnico', 'remate', ['giro', 'primer_toque', 'remate', 'escaneo'], 3, 6, 10, { eq: ['balon', 'pared', 'arco'], pos: ['10', 'DC'], reps: '8 repeticiones', how: 'De espaldas a la pared, rebote, giro con el primer toque y disparo.', q: 'recibir de espaldas y girar delantero' }),
  // ---------- TÁCTICA ----------
  X('tac_escaneo', 'Escaneo: mira antes de recibir', 'tactico', 'lectura', ['escaneo', 'decision', 'primer_toque'], 1, 3, 10, { eq: B, reps: '10 min', how: 'Cada pase/rebote: 2 miradas (una a cada lado) antes del toque. Cuenta cuántos hombros hiciste.', q: 'escaneo en fútbol Xavi Iniesta cómo mirar antes de recibir' }),
  X('tac_desmarque', 'Desmarque de ruptura y de apoyo', 'tactico', 'posicion', ['desmarque', 'posicion', 'decision'], 2, 5, 10, { pos: ['DC', '10', 'EX', 'MC'], reps: '2 min', how: 'Imagina un pase: corre por el espacio entre defensas (ruptura) o ven a recibir (apoyo). Rompe en el momento en que el balón sale.', q: 'desmarque de ruptura y apoyo explicación' }),
  X('tac_pos_mixto', 'Volante mixto: ocupar zonas y dar salida', 'tactico', 'posicion', ['posicion', 'decision', 'escaneo'], 2, 3, 10, { pos: ['MC'], reps: '10 min', how: 'Estudia: ofrecerte entre líneas, orientar el cuerpo hacia adelante, tocar rápido y moverte.', q: 'volante mixto funciones tácticas fútbol' }),
  X('tac_pos_10', 'Mediapunta/10: recibir entre líneas', 'tactico', 'posicion', ['posicion', 'escaneo', 'decision', 'desmarque'], 2, 3, 10, { pos: ['10'], reps: '10 min', how: 'Aprende la espalda del volante rival: recibe de perfil, gira o filtra el pase.', q: 'mediapunta recibir entre líneas movimientos' }),
  X('tac_extremo', 'Extremo: diagonal vs línea de fondo', 'tactico', 'posicion', ['posicion', '1v1', 'decision'], 2, 3, 10, { pos: ['EX'], reps: '10 min', how: 'Decide: perfil externo para cruzar o perfil interno para rematar. Una decisión por jugada.', q: 'extremo diagonal o fondo cuándo hacerlo' }),
  X('tac_delantero', 'Delantero: movimiento en el área', 'tactico', 'posicion', ['posicion', 'desmarque', 'remate'], 2, 3, 10, { pos: ['DC'], reps: '10 min', how: 'Ataca el primer poste, ataca el espacio y prueba la falsa carrera (arrancar y frenar para engañar). Mira goles y copia un movimiento.', q: 'delantero movimientos en el área' }),
  X('tac_video', 'Ver video táctico de tu posición (con tarea)', 'tactico', 'video', ['posicion', 'decision', 'escaneo'], 1, 2, 12, { sets: 1, reps: '12 min', how: 'Mira 1 video corto. Escribe 3 cosas que hizo el jugador sin balón. Mañana intentas 1.', q: 'análisis táctico jugador sin balón fútbol' }),
  X('tac_decision_color', 'Decisiones rápidas (color/dirección)', 'tactico', 'decision', ['decision', 'escaneo', 'agilidad'], 2, 5, 8, { eq: B, pressure: 1, reps: '30 s', how: 'Marca 3 puntos de colores (ropa). Al ver el color que nombras mentalmente, sal con el balón hacia él.', q: 'ejercicios de toma de decisiones fútbol individual' }),
  X('tac_pressing', 'Pressing: disparadores y distancia', 'tactico', 'lectura', ['presion', 'decision', 'velocidad'], 3, 5, 10, { reps: '2 min', pos: ['DC', '10', 'MC', 'EX'], how: 'Presión al primer toque malo o pase atrás. Practica la carrera curva para cortar el pase.', q: 'pressing disparadores carrera curva' }),
  X('tac_quiz', 'Quiz táctico de 3 preguntas', 'tactico', 'lectura', ['decision', 'posicion'], 1, 1, 5, { sets: 1, reps: '5 min', how: 'Situaciones de partido: ¿dónde te ubicas?', q: 'situaciones tácticas fútbol quiz' }),
  // ---------- FÍSICO: PLIOMETRÍA / VELOCIDAD / AGILIDAD ----------
  X('salto_lazo_basico', 'Salto de lazo básico', 'fisico', 'plyo', ['coordinacion', 'explosividad', 'resistencia'], 1, 5, 6, { eq: L, impact: 1, contacts: 100, sets: 4, reps: '30 s', how: 'Muñecas, rebote corto, aterrizaje en punta suave.', q: 'saltar la cuerda técnica fútbol' }),
  X('salto_lazo_doble', 'Lazo: dobles y cruces', 'fisico', 'plyo', ['coordinacion', 'explosividad', 'agilidad'], 3, 7, 6, { eq: L, impact: 2, contacts: 120, hard: true, sets: 4, reps: '20 s', rest: 60, how: 'Doble giro, cruces, alternando pies.', q: 'doble salto cuerda double under' }),
  X('salto_lazo_unipodal', 'Lazo a un pie', 'fisico', 'plyo', ['equilibrio', 'explosividad', 'prevencion'], 2, 6, 6, { eq: L, impact: 2, contacts: 80, sets: 4, reps: '15 s por pie', rest: 40, how: 'Rebote pequeño, rodilla alineada con el pie.', q: 'saltar cuerda un pie ejercicio tobillo' }),
  X('pogo', 'Pogo jumps (rebotes cortos)', 'fisico', 'plyo', ['explosividad', 'prevencion', 'velocidad'], 2, 5, 5, { impact: 2, contacts: 60, sets: 3, reps: '20 saltos', rest: 45, how: 'Rebote rápido, tobillo rígido, talones no tocan.', q: 'pogo jumps ejercicio pliometría' }),
  X('salto_vertical', 'Salto vertical con contramovimiento', 'fisico', 'plyo', ['salto', 'explosividad'], 2, 7, 6, { impact: 2, contacts: 40, hard: true, sets: 4, reps: '5 saltos', rest: 60, how: 'Brazos atrás, baja rápido y salta con buen impulso, sin buscar tu máximo. Aterriza suave y aguanta 2 s.', q: 'salto vertical técnica contramovimiento' }),
  X('salto_largo', 'Salto largo a pies juntos', 'fisico', 'plyo', ['explosividad', 'aceleracion', 'salto'], 2, 7, 6, { impact: 2, contacts: 30, hard: true, sets: 4, reps: '5 saltos', rest: 60, how: 'Mide con pasos. Aterrizaje estable 2 s.', q: 'salto largo sin impulso ejercicio' }),
  X('bounding', 'Zancadas saltadas (bounding)', 'fisico', 'plyo', ['explosividad', 'velocidad', 'aceleracion'], 3, 7, 7, { impact: 3, contacts: 40, hard: true, sets: 3, reps: '10 zancadas', rest: 90, how: 'Zancada larga y aérea, brazos opuestos.', q: 'bounding zancada saltada pliometría' }),
  X('patinador', 'Saltos de patinador (lateral)', 'fisico', 'plyo', ['agilidad', 'equilibrio', 'explosividad', 'prevencion'], 2, 6, 6, { impact: 2, contacts: 60, sets: 3, reps: '20 saltos', rest: 45, how: 'Salta lateral y aterriza con un pie, para 1 s.', q: 'saltos laterales patinador ejercicio' }),
  X('aterrizaje', 'Aterrizajes controlados (drop landing)', 'fisico', 'plyo', ['prevencion', 'equilibrio', 'salto'], 1, 3, 5, { impact: 1, contacts: 20, sets: 3, reps: '6 saltos', how: 'Baja de un escalón bajo, aterriza silencioso, rodillas alineadas.', q: 'aterrizaje controlado prevención lesiones rodilla' }),
  X('sprint_10', 'Sprints de 10 m (aceleración)', 'fisico', 'speed', ['aceleracion', 'velocidad'], 1, 7, 8, { hard: true, sets: 6, reps: '10 m', rest: 60, how: 'Salida baja en 3 puntos, empuja el suelo, 60 s descanso.', q: 'técnica aceleración 10 metros sprint' }),
  X('sprint_20', 'Sprints de 20 m con salidas variadas', 'fisico', 'speed', ['velocidad', 'aceleracion', 'agilidad'], 2, 8, 10, { hard: true, sets: 6, reps: '20 m', rest: 90, how: 'Sal desde tumbado, de pie, de lado. Descanso completo.', q: 'sprint 20 metros salidas ejercicio fútbol' }),
  X('shuttle_5_10_5', 'Agilidad 5-10-5 (botellas)', 'fisico', 'agility', ['agilidad', 'velocidad', 'cambio_ritmo'], 2, 7, 8, { hard: true, sets: 5, reps: '1 ronda', rest: 60, how: 'Tres marcas a 5 m. Toca y vuelve. Frena bajo.', q: 'agilidad 5-10-5 shuttle fútbol' }),
  X('cambio_dir_T', 'Prueba en T de cambio de dirección', 'fisico', 'agility', ['agilidad', 'cambio_ritmo', 'equilibrio'], 3, 7, 8, { hard: true, sets: 5, reps: '1 ronda', rest: 60, how: 'Cuatro botellas en T. Frontal, lateral, lateral, atrás.', q: 'prueba en T agilidad ejercicio' }),
  X('escalera_ritmo', 'Pies rápidos (escalera de líneas)', 'fisico', 'agility', ['coordinacion', 'agilidad', 'velocidad'], 1, 5, 6, { sets: 4, reps: '4 patrones', how: 'Dibuja líneas en la tierra o usa palos. Dentro-dentro-fuera, lateral, ickey.', q: 'escalera de agilidad ejercicios fútbol' }),
  X('sentadilla', 'Sentadilla con peso corporal', 'fisico', 'strength', ['fuerza', 'explosividad'], 1, 5, 6, { sets: 3, reps: '12 lentas', how: 'Baja 3 s, sube fuerte. Rodillas siguen la punta.', q: 'sentadilla peso corporal técnica' }),
  X('sentadilla_bulgara', 'Sentadilla búlgara (apoyo trasero)', 'fisico', 'strength', ['fuerza', 'equilibrio', 'prevencion'], 3, 7, 8, { sets: 3, reps: '8 por pierna', how: 'Pie trasero elevado, tronco recto.', q: 'sentadilla búlgara técnica sin peso' }),
  X('zancada', 'Zancada caminando', 'fisico', 'strength', ['fuerza', 'equilibrio'], 1, 5, 6, { sets: 3, reps: '10 por pierna', how: 'Pasos largos, rodilla delantera sobre el tobillo.', q: 'zancadas técnica correcta' }),
  X('puente_gluteo', 'Puente de glúteo a una pierna', 'fisico', 'strength', ['fuerza', 'prevencion', 'core'], 2, 5, 6, { sets: 3, reps: '10 por lado', how: 'Sube la cadera, pausa 2 s, baja lento.', q: 'puente de glúteo una pierna' }),
  X('nordic_regresion', 'Nórdico regresivo (isquios, suave)', 'fisico', 'strength', ['prevencion', 'fuerza'], 3, 6, 6, { sets: 3, reps: '5 lentas', how: 'Arrodillado con compañero o pie anclado. Baja lo más lento que puedas, empuja con las manos para ayudarte a subir.', q: 'curl nórdico isquiotibial prevención lesiones' }),
  X('gemelos', 'Elevación de gemelos a un pie', 'fisico', 'strength', ['prevencion', 'fuerza'], 1, 4, 5, { sets: 3, reps: '15 por pie', how: 'Sube lento, baja 3 s.', q: 'elevaciones de talones una pierna' }),
  X('flexiones', 'Flexiones', 'fisico', 'strength', ['fuerza', 'core'], 1, 5, 6, { sets: 3, reps: '10 limpias', how: 'Cuerpo recto; para antes de que la técnica se rompa. Si no puedes, apoya las rodillas.', q: 'flexiones técnica correcta' }),
  X('plancha', 'Plancha frontal y lateral', 'fisico', 'core', ['core', 'fuerza', 'prevencion'], 1, 5, 6, { sets: 3, reps: '30 s', how: 'Codos bajo hombros, glúteo apretado.', q: 'plancha abdominal técnica' }),
  X('dead_bug', 'Dead bug y bird-dog', 'fisico', 'core', ['core', 'prevencion', 'coordinacion'], 1, 3, 5, { sets: 3, reps: '10', how: 'Lumbar pegada al suelo, movimientos lentos.', q: 'dead bug bird dog ejercicio core' }),
  X('copenhagen', 'Aductores: Copenhague suave', 'fisico', 'core', ['prevencion', 'fuerza'], 3, 5, 5, { sets: 2, reps: '20 s', how: 'Plancha lateral con la pierna de arriba sobre un banco bajo.', q: 'plancha copenhague aductores' }),
  X('intervalos_30_30', 'Intervalos 30"–30" (resistencia)', 'fisico', 'endurance', ['resistencia', 'velocidad'], 2, 7, 12, { hard: true, sets: 8, reps: '30 s fuerte/30 s suave', how: 'Corre fuerte (80%) 30 s y trota 30 s.', q: 'intervalos 30-30 fútbol resistencia' }),
  X('tempo', 'Carrera continua suave (base aeróbica)', 'fisico', 'endurance', ['resistencia'], 1, 4, 15, { sets: 1, reps: '15 min', how: 'Ritmo en que puedas hablar.', q: 'base aeróbica fútbol carrera continua' }),
  // ---------- MENTAL ----------
  X('men_respiracion', 'Respiración cuadrada 4-4-4-4', 'mental', 'respiracion', ['respiracion', 'confianza'], 1, 1, 5, { sets: 1, reps: '5 min', how: 'Inhala 4, sostén 4, exhala 4, sostén 4. Hombros relajados.', q: 'respiración cuadrada ansiedad cómo hacerla' }),
  X('men_visualizacion', 'Visualización de tu mejor jugada', 'mental', 'visual', ['visualizacion', 'confianza'], 1, 1, 6, { sets: 1, reps: '6 min', how: 'Cierra los ojos, ve la jugada con detalles (sonido, césped, tu cuerpo). Termina con éxito.', q: 'visualización deportiva fútbol guía' }),
  X('men_diario', 'Diario de victorias del día', 'mental', 'confianza', ['confianza', 'resiliencia'], 1, 1, 4, { sets: 1, reps: '4 min', how: 'Escribe 3 cosas que hiciste bien hoy y 1 cosa que mejorarás.', q: 'diario de gratitud deportistas autoconfianza' }),
  X('men_autoconversacion', 'Autoconversación: de la crítica al plan', 'mental', 'confianza', ['confianza', 'enfoque'], 2, 1, 5, { sets: 1, reps: '5 min', how: 'Cambia "no puedo" por "todavía no, y esto es lo que hago".', q: 'autoconversación positiva deporte' }),
  X('men_reset_error', 'Ritual de reinicio tras un error', 'mental', 'reset', ['resiliencia', 'enfoque', 'confianza'], 2, 2, 5, { sets: 1, reps: '5 min', how: 'Error → exhala → palabra clave ("siguiente") → vuelve a la posición. Practícalo con el balón.', q: 'cómo olvidar un error en el partido rutina mental' }),
  X('men_valentia', 'Reto de valentía (pequeño riesgo)', 'mental', 'confianza', ['confianza', 'resiliencia', '1v1'], 3, 3, 6, { eq: B, sets: 1, reps: '10 intentos', pressure: 1, how: 'Intenta un regate difícil 10 veces seguidas sin importar si sale. Cuenta intentos, no aciertos.', q: 'ejercicios para ganar confianza en fútbol' }),
  X('men_pre_partido', 'Rutina de pre-partido', 'mental', 'enfoque', ['rutina', 'enfoque', 'confianza', 'respiracion'], 2, 1, 6, { sets: 1, reps: '6 min', how: 'Música, respiración, visualización, palabra clave del partido.', q: 'rutina mental antes del partido' }),
  X('men_enfoque_54321', 'Anclaje 5-4-3-2-1', 'mental', 'enfoque', ['enfoque', 'respiracion', 'resiliencia'], 1, 1, 4, { sets: 1, reps: '4 min', how: '5 cosas que ves, 4 que tocas, 3 que oyes, 2 que hueles, 1 que saboreas.', q: 'técnica 5 4 3 2 1 ansiedad' }),
  // ---------- RECUPERACIÓN ----------
  X('rec_estiramiento', 'Estiramientos suaves post-entreno', 'rec', 'rec', ['movilidad', 'prevencion'], 1, 2, 8, { sets: 1, reps: '8 min', how: 'Cuádriceps, isquios, gemelos, cadera, 30 s cada uno.', q: 'estiramientos después de entrenar fútbol' }),
  X('rec_caminata', 'Caminata + respiración', 'rec', 'rec', ['movilidad', 'respiracion'], 1, 2, 12, { sets: 1, reps: '12 min', how: 'Camina suave, respira por la nariz.', q: 'recuperación activa caminata' }),
  X('rec_movilidad', 'Movilidad completa (rutina de 10 min)', 'rec', 'rec', ['movilidad', 'prevencion'], 1, 2, 10, { sets: 1, reps: '10 min', how: 'Cadera, columna, hombros, tobillos.', q: 'rutina de movilidad 10 minutos deportistas' }),

  // ---------- EXTRA: técnica ----------
  X('toques_alternos', 'Toques rápidos alternos (pies veloces)', 'tecnico', 'dominio', ['coordinacion', 'control', 'velocidad'], 1, 5, 5, { eq: B, reps: '20 s', how: 'Toca la parte superior del balón alternando pies a buen ritmo, con el balón quieto.', q: 'toques rápidos alternos balón ejercicio' }),
  X('giro_cruyff', 'Giro Cruyff', 'tecnico', 'regate', ['giro', 'regate', 'finta', '1v1'], 3, 6, 8, { eq: B, reps: '10 repeticiones', pos: ['EX', '10', 'MC'], how: 'Finge pase o centro, arrastra el balón detrás de la pierna de apoyo y gira.', q: 'giro cruyff tutorial paso a paso' }),
  X('corte_interior', 'Corte hacia adentro y remate (extremo)', 'tecnico', 'remate', ['remate', 'regate', 'cambio_ritmo'], 2, 6, 8, { eq: BA, pos: ['EX'], reps: '8 repeticiones', how: 'Conduce por banda, corta hacia el centro con el exterior y remata al palo largo.', q: 'extremo corte hacia adentro y remate' }),
  X('penales', 'Penales: rutina de 4 pasos', 'tecnico', 'remate', ['remate', 'precision', 'confianza', 'rutina'], 2, 4, 8, { eq: BA, pressure: 1, reps: '10 penales', how: 'Respira, decide el lado antes de empezar, mira el balón, golpea con decisión. Anota cuántos entran.', q: 'cómo patear un penal técnica y mentalidad' }),
  X('tiro_libre', 'Tiro libre al arco', 'tecnico', 'remate', ['remate', 'precision', 'pase'], 3, 5, 8, { eq: BA, pos: ['10', 'MC'], reps: '10 tiros', how: 'Tres pasos atrás, apoyo firme, golpea con el empeine interior curvando.', q: 'tiro libre técnica empeine interior' }),
  X('cabeceo', 'Cabeceo auto-lanzado', 'tecnico', 'remate', ['juego_aereo', 'coordinacion', 'remate'], 2, 5, 6, { eq: B, pos: ['DC', 'MC'], reps: '10 repeticiones', how: 'Lanza el balón suave, cabecea con la frente, ojos abiertos, cuello firme. Si molesta el cuello, para.', q: 'técnica de cabeceo para jóvenes' }),
  X('pase_filtrado', 'Pase filtrado a un blanco', 'tecnico', 'pase', ['pase', 'precision', 'decision'], 3, 5, 8, { eq: BA, pos: ['10', 'MC'], reps: '15 pases', how: 'Coloca una botella como defensa y pasa entre dos marcas a otro blanco.', q: 'pase filtrado técnica mediapunta' }),
  // ---------- EXTRA: táctica ----------
  X('tac_transicion', 'Transiciones: ¿qué hago cuando pierdo o gano el balón?', 'tactico', 'lectura', ['decision', 'presion', 'posicion'], 2, 3, 8, { sets: 1, reps: '8 min', how: 'Mira 3 jugadas donde se pierde y se recupera el balón. ¿Quién reaccionó en 3 segundos?', q: 'transiciones fútbol cuando pierdes el balón' }),
  X('tac_espacios', 'Encontrar el espacio libre (imágenes)', 'tactico', 'decision', ['escaneo', 'desmarque', 'decision'], 1, 2, 8, { sets: 1, reps: '8 min', how: 'Pausa un video y señala: ¿dónde estaba el espacio? ¿quién lo vio primero?', q: 'cómo ver espacios libres en fútbol' }),
  X('tac_balon_parado', 'Balón parado: tu rol en córners y faltas', 'tactico', 'posicion', ['posicion', 'decision', 'juego_aereo'], 2, 2, 8, { sets: 1, reps: '8 min', how: 'Elige un equipo, mira 5 córners y copia el movimiento de un jugador.', q: 'jugadas de balón parado córners análisis' }),
  X('tac_comunicacion', 'Comunicación: pedirla y llamar', 'tactico', 'decision', ['decision', 'confianza', 'posicion'], 1, 2, 6, { sets: 1, reps: '6 min', how: 'Practica frases cortas: "mío", "hombre", "cambio", "tiempo". Dilas en voz alta mientras haces pared.', q: 'comunicación en fútbol hablar en la cancha' }),
  // ---------- EXTRA: físico ----------
  X('cuesta', 'Sprints en cuesta (terreno inclinado)', 'fisico', 'speed', ['aceleracion', 'fuerza', 'velocidad'], 2, 8, 10, { impact: 1, contacts: 30, hard: true, sets: 5, reps: '8–10 s', rest: 90, how: 'Sube fuerte, con buena técnica, y baja caminando. Terreno firme y calzado agarrado.', q: 'sprints en cuesta fútbol aceleración' }),
  X('saltos_tijera', 'Saltos de tijera (split jumps)', 'fisico', 'plyo', ['explosividad', 'fuerza', 'equilibrio'], 3, 7, 6, { impact: 2, contacts: 30, hard: true, sets: 3, reps: '6 por pierna', rest: 60, how: 'Zancada, salta y cambia de pierna en el aire. Aterriza suave.', q: 'saltos tijera split jump técnica' }),
  X('plancha_dinamica', 'Plancha con toques de hombro', 'fisico', 'core', ['core', 'coordinacion', 'fuerza'], 2, 5, 5, { sets: 3, reps: '20 toques', how: 'En plancha alta toca el hombro opuesto sin balancear caderas.', q: 'plancha toques de hombro técnica' }),
  X('trote_progresivo', 'Trote progresivo (3 ritmos)', 'fisico', 'endurance', ['resistencia', 'prevencion'], 1, 4, 12, { sets: 1, reps: '12 min', how: '4 min suave, 4 min medio, 4 min fuerte. Respira por la nariz el primer tramo.', q: 'trote progresivo fútbol resistencia' }),
  X('puente_isom', 'Puente isométrico a un pie', 'fisico', 'strength', ['prevencion', 'fuerza', 'core'], 1, 3, 5, { sets: 3, reps: '20 s por lado', how: 'Sostén la cadera alta sin que caiga.', q: 'puente glúteo isométrico' }),
  // ---------- EXTRA: mental ----------
  X('men_metas', 'Meta de la semana (máximo 3)', 'mental', 'enfoque', ['enfoque', 'rutina', 'confianza'], 1, 1, 5, { sets: 1, reps: '5 min', how: 'Escribe 3 metas medibles. Ej.: "20 jueguitos con el pie débil".', q: 'cómo poner metas en deporte SMART' }),
  X('men_activacion', 'Playlist de activación (3 canciones)', 'mental', 'enfoque', ['enfoque', 'rutina', 'confianza'], 1, 1, 6, { sets: 1, reps: '6 min', how: 'Elige 3 canciones que te den energía. Escúchalas antes de entrenar o jugar.', q: 'música para activarse antes de jugar' }),
  X('men_exposicion', 'Retos con público: practicar con alguien mirando', 'mental', 'confianza', ['confianza', 'resiliencia', 'rutina'], 3, 3, 8, { eq: B, pressure: 1, sets: 1, reps: '8 min', how: 'Haz tus jueguitos o tus penales con un familiar mirando. Sube la dificultad poco a poco, a tu ritmo.', q: 'cómo perder el miedo a equivocarse en público deportistas' }),
  X('men_partido_imaginado', 'Partido imaginado: tus 3 mejores acciones', 'mental', 'visual', ['visualizacion', 'confianza', 'decision'], 2, 1, 8, { sets: 1, reps: '8 min', how: 'Imagina el partido: dónde recibes, qué miras, tu mejor pase y tu mejor jugada.', q: 'visualización de partido de fútbol guiada' }),
  // ---------- PRUEBAS (cada 4 semanas) ----------
  X('test_jug', 'Prueba: jueguitos seguidos', 'test', 'test', ['control', 'coordinacion'], 1, 4, 5, { eq: B, sets: 3, reps: 'mejor de 3', how: 'Anota tu mejor marca.', q: 'récord jueguitos cómo contar' }),
  X('test_sprint', 'Prueba: sprint de 20 m', 'test', 'test', ['velocidad', 'aceleracion'], 1, 8, 6, { hard: true, sets: 3, reps: '3 intentos', how: 'Cronometra con un adulto. Calienta antes.', q: 'prueba sprint 20 metros medir tiempo' }),
  X('test_vj', 'Prueba: salto vertical', 'test', 'test', ['salto', 'explosividad'], 1, 7, 5, { impact: 1, contacts: 8, sets: 3, reps: '3 intentos', how: 'Marca la pared con tiza y mide el salto.', q: 'medir salto vertical en casa' }),
  X('test_plank', 'Prueba: plancha máxima', 'test', 'test', ['core', 'fuerza'], 1, 6, 4, { sets: 1, reps: '1 intento', how: 'Aguanta con buena postura y para cuando la cadera empiece a caer; no fuerces más.', q: 'prueba de plancha máxima técnica' }),
  X('test_push', 'Prueba: flexiones máximas', 'test', 'test', ['fuerza'], 1, 6, 4, { sets: 1, reps: '1 intento', how: 'Cuerpo recto, pecho cerca del piso. Para cuando la técnica se afloje; no fuerces más.', q: 'prueba flexiones máximas' }),
];

// ---------- Pasos, claves y errores propios por pilar (antes eran dos frases genéricas iguales para todos) ----------
const DISC = 'Esto es apoyo para entrenar la mente y no reemplaza a un psicólogo ni a un médico; si la ansiedad es fuerte o dura varios días, cuéntaselo a un adulto de confianza o a un profesional.';
const ANX = new Set(['men_respiracion', 'men_enfoque_54321', 'men_reset_error', 'men_valentia', 'men_exposicion', 'men_pre_partido', 'men_autoconversacion']);
const REST_OF = (e) => e.rest ?? (e.rpe >= 7 ? 40 : 20);
function enrich(e) {
  const how = (e.how || '').split(/(?<=\.)\s+/).filter((x) => x.length >= 8); const multi = e.sets > 1; const rest = REST_OF(e);
  const useBall = e.eq.includes('balon'), wall = e.eq.includes('pared'), goal = e.eq.includes('arco');
  let head, tail, cues, mis;
  if (e.pillar === 'tecnico') {
    head = wall ? 'Busca una pared lisa con espacio libre delante y deja el balón a tus pies.' : goal ? ['Deja el balón listo y marca el arco (el arquito o dos botellas) con espacio libre alrededor.', 'Pon el arquito (o dos botellas) y el balón a unos pasos, con espacio libre alrededor.'][e.id.length % 2] : useBall ? ['Elige un espacio libre y plano y deja el balón a tus pies.', 'Busca un tramo de piso o pasto parejo y ten el balón listo a tus pies.', 'Despeja un espacio donde no tropieces y pon el balón delante de ti.', 'Con espacio libre alrededor y el balón a mano, ubícate en un suelo plano.'][[...e.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4] : 'Elige un espacio libre y plano.';
    tail = multi ? `Haz ${e.sets} series con ${rest} s de descanso; empieza lento y sube el ritmo cuando te salga limpio.` : 'Hazlo sin prisa y sube el ritmo solo cuando te salga limpio.';
    cues = ['Primero limpio, después rápido', 'Cabeza arriba cuando puedas']; mis = ['Hacerlo con prisa y mala técnica'];
  } else if (e.pillar === 'fisico') {
    head = e.impact >= 1 ? 'Calienta unos minutos y busca un piso firme y plano; aterriza siempre suave, con las rodillas dobladas.' : ['Calienta unos minutos antes y busca un piso firme donde no resbales.', 'Entra en calor primero y elige un piso firme, sin agua ni tierra suelta.', 'Haz un par de minutos de calentamiento y usa un suelo parejo que no resbale.', 'Calienta antes de empezar y ubícate donde el piso esté firme y seco.'][e.id.length % 4];
    tail = multi ? `Haz ${e.sets} series con ${rest} s de descanso; para si sientes dolor (no el cansancio normal del esfuerzo).` : 'Para si sientes dolor (no el cansancio normal del esfuerzo).';
    cues = ['Técnica antes que velocidad', e.impact >= 1 ? 'Aterriza suave y en silencio' : 'Respira y mantén la espalda recta']; mis = [e.impact >= 1 ? 'Caer con las piernas rígidas' : 'Sacrificar la técnica para hacer más repeticiones'];
  } else if (e.pillar === 'mental') {
    head = useBall ? 'Busca un espacio tranquilo con tu balón cerca.' : 'Busca un lugar tranquilo donde nadie te interrumpa.';
    tail = 'Hazlo sin prisa: no hay respuestas malas, lo importante es practicar.';
    cues = ['Sin prisa, a tu ritmo', 'Respira con calma']; mis = ['Querer hacerlo perfecto'];
  } else if (e.pillar === 'tactico') {
    head = useBall ? 'Busca un espacio libre y deja el balón a mano.' : e.sub === 'video' || /video|clip|quiz|pregunta/i.test(e.how || '') ? 'Ten a mano el celular y una libreta para anotar.' : 'Busca un espacio libre para moverte con calma.';
    tail = multi ? `Repite ${e.sets} rondas y anota lo que notaste en cada una.` : 'Al terminar, anota en una frase lo más útil que viste.';
    cues = ['Mira antes de decidir', 'Una idea clara a la vez']; mis = ['Decidir sin mirar alrededor'];
  } else if (e.pillar === 'test') {
    head = 'Calienta bien 5 minutos antes del intento y marca el lugar de la prueba.';
    tail = 'Anota la fecha y tu resultado; si algo te duele, para y avisa a un adulto.';
    cues = ['Calienta antes de medir', 'Misma técnica en cada intento']; mis = ['Empezar sin calentar'];
  } else {
    head = e.pillar === 'prep' ? 'Hazlo con ropa cómoda y espacio libre alrededor.' : 'Ponte ropa cómoda y hazlo sin prisa.';
    tail = e.pillar === 'prep' ? 'Sube la intensidad poco a poco y para si algo molesta.' : 'Todo suave, sin dolor y respirando con calma.';
    cues = ['Suave y sin dolor', 'Respira con calma']; mis = ['Forzar el estiramiento o el movimiento'];
  }
  const steps = [head, ...how, tail]; if (ANX.has(e.id)) steps.push(DISC);
  return { steps: steps.slice(0, 7), cues, mistakes: mis };
}
for (const e of EXERCISES) Object.assign(e, enrich(e));
const REQ = { malabares_2: 'malabares_1', malabares_3: 'malabares_2', elastico: 'croqueta', ruleta: 'croqueta', giro_cruyff: 'croqueta', volea_rebote: 'remate_primer_toque', bounding: 'salto_largo', salto_lazo_doble: 'salto_lazo_basico', nordic_regresion: 'puente_gluteo', sentadilla_bulgara: 'sentadilla', saltos_tijera: 'zancada', pase_filtrado: 'pared_interior', recepcion_perfil: 'control_orientado_pared' };
for (const e of EXERCISES) e.req = REQ[e.id] || null;
const deepFreeze = (o) => { Object.freeze(o); for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v); return o; };
deepFreeze(EXERCISES);
export const byId = Object.freeze(Object.fromEntries(EXERCISES.map((e) => [e.id, e])));
export const ALL_TAGS = Object.freeze([...new Set(EXERCISES.flatMap((e) => e.tags))]);
// Recortes de video validados (solo IDs de 11 caracteres de YouTube y tiempos razonables).
const CLIPS = {};
export function registerClip(id, { vid, start = 0, end }) {
  if (!Object.hasOwn(byId, id) || !/^[\w-]{11}$/.test(vid) || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end - start > 180) return false;
  CLIPS[id] = Object.freeze({ vid, start, end }); return true;
}
export const clipFor = (id) => (Object.hasOwn(CLIPS, id) ? CLIPS[id] : null);
