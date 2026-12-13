// node art/audit_mapping.mjs [--all]  ->  por cada motion: 8 ejercicios de engine/library.js que lo usan + desajustes sospechosos
// (id del ejercicio, motion actual, motion sugerido). Solo lectura: no toca engine/. Las reglas son heurísticas por nombre.
import { ALL } from '../engine/library.js';
import { MOTIONS } from './motions.js';
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const RUN = ['sprint_salida', 'shuttle_cambio_direccion', 'trote', 'carrera_progresiva', 'desmarque_carrera', 'pressing_carrera_curva', 'bounding', 'skipping', 'talones_gluteo'];
const JUMP = ['salto_vertical', 'salto_largo', 'salto_tijera', 'sentadilla_salto', 'tuck_jump_suave', 'saltos_cajon_bajo', 'aterrizaje_controlado', 'pogo', 'lazo_basico', 'lazo_doble', 'bounding', 'patinador_lateral', 'skater_hop_lento'];
const BALL = Object.keys(MOTIONS).slice(0, 37);
// [regex sobre el nombre normalizado, motions aceptables (null = cualquiera), sugerencia, condición extra opcional]
const RULES = [
  [/(respiracion|relajacion|diafragm).*acostad|piernas en alto/, ['puente_gluteo', 'dead_bug', 'puente_isometrico'], 'puente_gluteo'],
  [/(respiracion|anclaje|relajacion).*de pie|de pie.*(respiracion|anclaje)/, ['caminata', 'equilibrio_unipodal', 'circulos_cadera', 'hablar_comunicar'], 'caminata'],
  [/: a trote$|al trote$/, ['trote', 'conduccion_trote', 'carrera_progresiva', 'desmarque_carrera', 'shuttle_cambio_direccion', 'pressing_carrera_curva', 'control_orientado'], 'trote', (e) => e.motion === 'caminata'],
  [/a ritmo de partido$/, [...RUN, 'escaneo_cabeza', 'control_orientado', 'conduccion_trote', 'conduccion_zigzag', 'cambio_ritmo_conduccion', 'recepcion_giro', 'pase_pared', 'finta_cuerpo', 'toques_alternos', 'jueguitos_pie'], 'desmarque_carrera', (e) => e.motion === 'caminata'],
  [/caminando|caminata|caminar|pasos? lentos?/, ['caminata', 'zancada_caminando', 'escaneo_cabeza', 'hablar_comunicar', 'control_orientado', 'conduccion_trote', 'toques_suela_sitio', 'toques_interior_exterior', 'escribir_diario', 'ver_video'], 'caminata', (e) => RUN.includes(e.motion)],
  [/plancha lateral/, ['plancha_lateral', 'copenhague'], 'plancha_lateral'],
  [/copenhague/, ['copenhague'], 'copenhague'],
  [/nordic|nordico/, ['nordic'], 'nordic'],
  [/bulgara/, ['sentadilla_bulgara'], 'sentadilla_bulgara'],
  [/burpee/, ['burpee_suave'], 'burpee_suave'],
  [/cuerda|comba/, ['lazo_basico', 'lazo_doble'], 'lazo_basico'],
  [/\bpogo\b/, ['pogo', 'sprint_salida'], 'pogo'],
  [/skipping|rodillas altas/, ['skipping', 'sprint_salida', 'trote', 'escalera_pies', 'cuesta_sprint', 'carrera_progresiva', ...JUMP], 'skipping'],
  [/jumping jack|saltos de tijera/, ['jumping_jacks', 'salto_tijera'], 'jumping_jacks'],
  [/mountain|escalador/, ['mountain_climbers'], 'mountain_climbers'],
  [/gateo|oso/, ['bird_dog', 'mountain_climbers', 'gato_camello', 'plancha', 'plancha_hombros'], 'mountain_climbers', (e) => RUN.includes(e.motion)],
  [/dead bug|bicho muerto/, ['dead_bug', 'bird_dog'], 'dead_bug'],
  [/bird|perro de caza/, ['bird_dog', 'dead_bug', 'plancha', 'plancha_hombros'], 'bird_dog'],
  [/puente/, ['puente_gluteo', 'puente_isometrico'], 'puente_gluteo'],
  [/flexion(es)? de brazos|flexiones?\b|push.?up/, ['flexion', 'plancha_hombros', 'plancha'], 'flexion'],
  [/plancha(?! lateral)/, ['plancha', 'plancha_hombros', 'plancha_lateral', 'mountain_climbers', 'flexion', 'burpee_suave', 'sprint_salida', 'copenhague'], 'plancha', (e) => e.pillar === 'fisico' && !/aceleracion/.test(norm(e.name))],
  [/sentadilla.*pared|silla invisible/, ['sentadilla_pared', 'sentadilla'], 'sentadilla_pared'],
  [/sentadilla.*salto|salto.*sentadilla/, ['sentadilla_salto', 'tuck_jump_suave'], 'sentadilla_salto'],
  [/sentadilla(?! bulgara)/, ['sentadilla', 'sentadilla_salto', 'sentadilla_pared', 'sentadilla_bulgara', 'sprint_salida', 'paso_lateral_banda', 'salto_vertical'], 'sentadilla', (e) => e.pillar === 'fisico' || e.pillar === 'prep'],
  [/zancada/, ['zancada_caminando', 'salto_tijera', 'sentadilla_bulgara', 'bounding', 'sprint_salida', 'caminata'], 'zancada_caminando', (e) => e.pillar === 'fisico' && /zancadas?\b/.test(norm(e.name))],
  [/patinador|skater/, ['patinador_lateral', 'skater_hop_lento'], 'patinador_lateral'],
  [/talones? al gluteo|talones? a los gluteos/, ['talones_gluteo', 'estiramiento_cuadriceps'], 'talones_gluteo'],
  [/estiramiento.*cuadriceps|cuadriceps.*estir/, ['estiramiento_cuadriceps'], 'estiramiento_cuadriceps'],
  [/isquio/, ['estiramiento_isquios', 'nordic', 'puente_gluteo', 'puente_isometrico', 'balanceo_piernas', 'dead_bug'], 'estiramiento_isquios', (e) => /estir/.test(norm(e.name))],
  [/90.?90/, ['movilidad_cadera_90_90'], 'movilidad_cadera_90_90'],
  [/gato|camello/, ['gato_camello'], 'gato_camello'],
  [/rotacion toracica|apertura de libro/, ['rotacion_toracica'], 'rotacion_toracica'],
  [/equilibrio|unipodal|a un pie/, ['equilibrio_unipodal', 'elevacion_talones', 'balanceo_piernas', 'puente_isometrico', 'sentadilla_pared', 'sentadilla', 'sentadilla_bulgara', 'nordic', 'shuttle_cambio_direccion', 'sprint_salida', ...JUMP], (e) => e.pillar === 'fisico' || e.pillar === 'prep'],
  [/escalera/, ['escalera_pies'], 'escalera_pies'],
  [/cuesta|pendiente|colina/, ['cuesta_sprint'], 'cuesta_sprint'],
  [/aterriz|caida de/, ['aterrizaje_controlado', 'saltos_cajon_bajo', ...JUMP], 'aterrizaje_controlado'],
  [/cajon|\bescalon\b/, ['saltos_cajon_bajo', 'aterrizaje_controlado', 'elevacion_talones', 'flexion', 'sentadilla_bulgara'], 'saltos_cajon_bajo'],
  [/salto largo|salto horizontal/, ['salto_largo', 'bounding'], 'salto_largo'],
  [/salto vertical|salto con contramovimiento|cmj/, ['salto_vertical', 'sentadilla_salto', 'tuck_jump_suave'], 'salto_vertical'],
  [/respiracion|suspiro|diafragm/, ['respiracion_sentado', 'caminata', 'trote', 'visualizacion_sentado'], 'respiracion_sentado', (e) => BALL.includes(e.motion) || RUN.includes(e.motion) && !/trot|camin/.test(norm(e.name))],
  [/visualiza|imagina/, ['visualizacion_sentado'], 'visualizacion_sentado', (e) => e.pillar === 'mental' && !BALL.includes(e.motion) && e.motion !== 'visualizacion_sentado'],
  [/\bdiario\b|escribir|escribe|anota/, ['escribir_diario', 'ver_video'], 'escribir_diario', (e) => e.pillar === 'mental' && !['escribir_diario'].includes(e.motion)],
  [/(^| )video|vea? |quiz/, ['ver_video', 'escribir_diario'], 'ver_video', (e) => e.pillar === 'tactico' && /^video|ver video/.test(norm(e.name)) && !['ver_video', 'escribir_diario'].includes(e.motion)],
  [/tiro libre|falta directa/, ['tiro_libre', 'penal', 'remate_colocado', 'remate_empeine'], 'tiro_libre'],
  [/^penal|^penalti/, ['penal', 'visualizacion_sentado', 'respiracion_sentado'], 'penal', (e) => e.pillar === 'tecnico'],
  [/rabona/, ['rabona'], 'rabona'],
  [/cruyff/, ['cruyff', 'giro_cruyff_pared'], 'cruyff'],
  [/ruleta|marsella/, ['ruleta'], 'ruleta'],
  [/croqueta/, ['croqueta'], 'croqueta'],
  [/elastico|flip.?flap/, ['elastico'], 'elastico'],
  [/bicicleta|paso por encima|tijera/, ['bicicleta_paso', 'tijera_amague', 'salto_tijera'], 'bicicleta_paso', (e) => e.pillar === 'tecnico' && /bicicleta/.test(norm(e.name))],
  [/cabeceo|cabecear|cabezazo/, ['cabeceo', 'jueguitos_muslo_cabeza'], 'cabeceo', (e) => e.pillar === 'tecnico'],
  [/volea/, ['volea'], 'volea'],
  [/control de pecho|de pecho/, ['control_pecho'], 'control_pecho', (e) => e.pillar === 'tecnico'],
  [/control de muslo|de muslo/, ['control_muslo', 'jueguitos_muslo_cabeza'], 'control_muslo', (e) => e.pillar === 'tecnico'],
  [/jueguito|malabar/, ['jueguitos_pie', 'jueguitos_muslo_cabeza'], 'jueguitos_pie'],
  [/\bcentros?\b|centro al area/, ['centro', 'pase_largo', 'escaneo_cabeza'], 'centro', (e) => e.pillar === 'tecnico' && BALL.includes(e.motion) === false],
  [/pared.*(pase|rebote)|(pase|rebote).*pared/, ['pase_pared', 'control_dos_toques', 'giro_cruyff_pared', 'control_orientado', 'agi', 'sprint_salida', 'toques_alternos'], 'pase_pared', (e) => e.pillar === 'tecnico'],
  [/remate|disparo|tiro a puerta/, ['recepcion_giro', 'corte_interior', 'control_orientado', 'conduccion_trote', 'remate_empeine', 'remate_colocado', 'volea', 'cabeceo', 'tiro_libre', 'penal', 'rabona', 'centro', 'tijera_amague', 'visualizacion_sentado'], 'remate_empeine', (e) => e.pillar === 'tecnico'],
  [/conduccion|conducir|conduce/, [...BALL.filter((m) => /conduccion|corte|cambio_ritmo|zigzag|escaneo|control_orientado|finta|ruleta|croqueta|elastico|cruyff|bicicleta/.test(m)), 'shuttle_cambio_direccion', 'trote', 'carrera_progresiva', 'sprint_salida', 'desmarque_carrera', 'pressing_carrera_curva', 'cuesta_sprint'], 'conduccion_trote', (e) => e.pillar === 'tecnico' && !BALL.includes(e.motion)],
  [/pase largo|cambio de frente/, ['pase_largo', 'centro'], 'pase_largo', (e) => e.pillar === 'tecnico'],
  [/finta/, ['finta_cuerpo', 'tijera_amague', 'elastico', 'croqueta', 'cruyff', 'ruleta', 'bicicleta_paso', 'reaccion', 'sprint_salida'], 'finta_cuerpo', (e) => e.pillar === 'tecnico'],
];
const bad = [];
const PHYS = [...RUN, ...JUMP, 'cuesta_sprint', 'sentadilla', 'plancha', 'flexion', 'burpee_suave', 'mountain_climbers', 'jumping_jacks'];
const SEAT = ['escribir_diario', 'ver_video', 'visualizacion_sentado', 'respiracion_sentado'];
for (const e of ALL) {
  const n = norm(e.name);
  if (/^circuito/.test(n)) continue;
  let hit = false;
  for (const [re, ok, sug, cond] of RULES) {
    if (!re.test(n)) continue;
    if (cond && !cond(e)) continue;
    hit = true;
    if (!ok.includes(e.motion)) { bad.push({ id: e.id, name: e.name, pillar: e.pillar, motion: e.motion, sugerido: sug, regla: String(re) }); }
    break;
  }
  // reglas por pilar (si ninguna regla de nombre aplicó): mental con motion de esfuerzo físico, o físico/recuperación con motion sentado de escritorio
  if (!hit && e.pillar === 'mental' && PHYS.includes(e.motion) && !/trot|camin/.test(n)) bad.push({ id: e.id, name: e.name, pillar: e.pillar, motion: e.motion, sugerido: e.sub === 'respiracion' ? 'respiracion_sentado' : e.sub === 'visual' ? 'visualizacion_sentado' : 'escribir_diario' });
  if (!hit && (e.pillar === 'fisico' || e.pillar === 'prep') && SEAT.includes(e.motion)) bad.push({ id: e.id, name: e.name, pillar: e.pillar, motion: e.motion, sugerido: e.pillar === 'prep' ? 'trote' : '(revisar: ejercicio físico con motion sentado)' });
}
if (process.argv.includes('--all') || true) {
  const by = {};
  for (const e of ALL) (by[e.motion] ||= []).push(e);
  for (const [m, list] of Object.entries(by)) {
    const k = Math.min(8, list.length), pick = Array.from({ length: k }, (_, i) => list[Math.floor((i * list.length) / k)]);
    console.log(`\n## ${m} (${list.length} ejercicios)\n  ` + pick.map((e) => `${e.id}: ${e.name}`).join('\n  '));
  }
}
console.log(`\n=== DESAJUSTES SOSPECHOSOS (${bad.length}) === id | motion actual -> sugerido | nombre`);
for (const b of bad) console.log(`${b.id} | ${b.motion} -> ${b.sugerido} | ${b.name}`);
