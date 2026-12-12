// Lista cerrada de movimientos (arquetipos). 'ball' = lo implementa el agente de técnica; 'body' = el de físico/mental.
export const MOTION_IDS = {
  // ---- BALÓN (owner: ball) ----
  toques_suela_sitio: 'toques de suela alternando pies, balón casi quieto', toques_interior_exterior: 'balón se mueve en V entre interior y exterior de ambos pies',
  toques_alternos: 'toques rápidos en la parte superior del balón alternando pies (pies veloces)', jueguitos_pie: 'jueguitos con pie derecho e izquierdo, balón sube y baja ~50cm',
  jueguitos_muslo_cabeza: 'jueguitos combinando muslo y cabeza', conduccion_trote: 'conducción trotando, toques cortos, cabeza arriba', conduccion_zigzag: 'conducción en zigzag cambiando de dirección con interior/exterior',
  croqueta: 'arrastre lateral con interior hacia el otro pie y salida en diagonal', elastico: 'elástico flip-flap: exterior hacia afuera y vuelve con empeine', ruleta: 'giro 360° pisando el balón (marsella)',
  bicicleta_paso: 'paso por encima del balón (bicicleta) y salida', cruyff: 'finta de pase y arrastre detrás de la pierna de apoyo con giro', corte_interior: 'conducción por banda y corte hacia adentro con exterior',
  cambio_ritmo_conduccion: 'conducción lenta y aceleración explosiva', finta_cuerpo: 'finta de hombros/cadera sin tocar el balón, luego salida', pase_pared: 'pase con interior a una pared y recibir el rebote',
  pase_largo: 'pase largo por aire/raso con empeine hacia un blanco lejano', control_pecho: 'control de pecho de un balón alto (amortiguar)', control_muslo: 'control de muslo de un balón alto',
  control_orientado: 'primer toque orientado hacia un lado, sin parar', recepcion_giro: 'recibir de espaldas y girar con el primer toque', remate_empeine: 'remate potente con empeine total tras carrera corta',
  remate_colocado: 'remate colocado con interior a un rincón', volea: 'volea: el balón cae y se golpea en el aire', cabeceo: 'cabeceo hacia adelante con la frente (balón colgado)', tiro_libre: 'tiro libre con carrera de 3 pasos y golpe con interior curvado',
  penal: 'rutina de penal: respiración, carrera corta, golpeo', centro: 'centro al área con empeine desde la banda', escaneo_cabeza: 'conducir o esperar el balón girando la cabeza a ambos lados (escaneo)',
  desmarque_carrera: 'carrera de desmarque: arranque, cambio de ritmo y frenada', pressing_carrera_curva: 'carrera curva de presión cerrando un pase', tijera_amague: 'amague de tiro y cambio de pie', rabona: 'pase/remate cruzando la pierna de apoyo',
  conduccion_pie_debil: 'conducción con un solo pie (el pie menos hábil)', control_dos_toques: 'control + pase a dos toques contra la pared alternando pies', giro_cruyff_pared: 'recepción + giro tipo Cruyff', hablar_comunicar: 'señalar con el brazo y gritar para pedir balón',
  // ---- CUERPO (owner: body) ----
  sprint_salida: 'salida explosiva de 3 apoyos y aceleración', trote: 'trote suave', skipping: 'skipping A (rodillas altas)', talones_gluteo: 'talones al glúteo trotando', zancada_caminando: 'zancada caminando con rodilla delantera sobre el tobillo',
  sentadilla: 'sentadilla con peso corporal', sentadilla_salto: 'sentadilla seguida de salto', salto_vertical: 'salto vertical con contramovimiento y aterrizaje suave', salto_largo: 'salto largo a pies juntos con brazos',
  bounding: 'zancadas saltadas largas y aéreas', patinador_lateral: 'salto lateral de patinador apoyando en un pie', pogo: 'rebotes cortos con tobillo rígido', lazo_basico: 'saltar la cuerda a ritmo', lazo_doble: 'salto de cuerda doble giro',
  shuttle_cambio_direccion: 'carrera corta, frenada y cambio de dirección', plancha: 'plancha frontal sobre antebrazos', plancha_lateral: 'plancha lateral', flexion: 'flexión de brazos completa', puente_gluteo: 'puente de glúteo con pausa arriba',
  dead_bug: 'dead bug: brazo y pierna opuestos alternando, boca arriba', bird_dog: 'bird-dog en cuadrupedia brazo y pierna opuestos', nordic: 'curl nórdico regresivo (descenso lento arrodillado)', elevacion_talones: 'elevación de talones a un pie',
  sentadilla_bulgara: 'sentadilla búlgara con pie trasero elevado', salto_tijera: 'salto de zancada alternando piernas en el aire', burpee_suave: 'burpee sin salto', escalera_pies: 'pies rápidos en escalera de agilidad', cuesta_sprint: 'sprint en cuesta inclinada',
  aterrizaje_controlado: 'caída de un escalón y aterrizaje silencioso', plancha_hombros: 'plancha alta tocando hombro opuesto', copenhague: 'plancha lateral con pierna superior sobre banco', puente_isometrico: 'puente a un pie sostenido',
  jumping_jacks: 'saltos de tijera abriendo piernas y brazos', mountain_climbers: 'escaladores en plancha alta', respiracion_sentado: 'sentado con espalda recta, respiración cuadrada (pecho y abdomen se mueven)', visualizacion_sentado: 'sentado con ojos cerrados, manos en rodillas',
  escribir_diario: 'sentado escribiendo en un cuaderno', estiramiento_cuadriceps: 'estiramiento de cuádriceps de pie', estiramiento_isquios: 'estiramiento de isquios sentado/de pie', movilidad_cadera_90_90: 'movilidad de cadera 90/90 sentado',
  caminata: 'caminata relajada', ver_video: 'sentado mirando el celular/pantalla', gato_camello: 'gato-camello en cuadrupedia', rotacion_toracica: 'rotación torácica en cuadrupedia', circulos_cadera: 'círculos de cadera de pie',
  equilibrio_unipodal: 'equilibrio a un pie con brazos libres', paso_lateral_banda: 'pasos laterales en cuclillas', skater_hop_lento: 'saltos laterales lentos con parada de 2 s', carrera_progresiva: 'carrera que aumenta de ritmo',
  tuck_jump_suave: 'salto con rodillas al pecho suave', saltos_cajon_bajo: 'salto sobre escalón bajo y descenso controlado', balanceo_piernas: 'balanceo de pierna adelante-atrás agarrado a pared', sentadilla_pared: 'sentadilla isométrica contra la pared',
};
export const BALL_IDS = Object.keys(MOTION_IDS).slice(0, 37); export const BODY_IDS = Object.keys(MOTION_IDS).slice(37);
