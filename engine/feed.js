// Feed de fútbol personalizado. Mismo motor: afinidad por etiquetas + frescura + exploración + comodín.
// Aviso: las frases marcadas src:'atribuida' son de circulación popular; verifica antes de citarlas como textuales.
import { clamp } from './recommender.js';
import { VIDEOS } from './videos_data.js';
const I = (id, type, tags, title, body, o = {}) => ({ id, type, tags, title, body, mood: o.mood || 'any', q: o.q || title, who: o.who || null, src: o.src || null, pos: o.pos || 'all' });
export const FEED = [
  I('q_jordan', 'frase', ['resiliencia', 'confianza'], 'He fallado más de 9.000 tiros…', 'Por eso tengo éxito. — Michael Jordan (anuncio Nike, 1997)', { who: 'Michael Jordan', src: 'documentada', mood: 'low' }),
  I('q_tyson', 'frase', ['resiliencia', 'enfoque'], 'Todos tienen un plan hasta que les pegan en la cara', 'Se trata de cómo respondes. — Mike Tyson (2012)', { who: 'Mike Tyson', src: 'documentada', mood: 'low' }),
  I('q_ali', 'frase', ['resiliencia', 'confianza'], 'No te rindas. Sufre ahora y vive como campeón', 'Muhammad Ali, de su filosofía de entrenamiento.', { who: 'Muhammad Ali', src: 'atribuida', mood: 'low' }),
  I('q_cr7', 'frase', ['confianza', 'resiliencia'], 'El talento sin trabajo no es nada', 'Idea que Cristiano Ronaldo repite en entrevistas sobre su disciplina.', { who: 'Cristiano Ronaldo', src: 'atribuida' }),
  I('q_messi', 'frase', ['resiliencia'], 'Comienzas a luchar por un sueño y luego llegan los obstáculos', 'Idea de Lionel Messi sobre insistir hasta lograrlo.', { who: 'Lionel Messi', src: 'atribuida' }),
  I('q_kobe', 'frase', ['enfoque'], 'Lo importante es el proceso', 'Kobe Bryant defendía obsesionarse con el trabajo diario.', { who: 'Kobe Bryant', src: 'atribuida' }),
  I('l_scan', 'lección', ['escaneo', 'decision'], 'El secreto de los centrocampistas: mirar antes de recibir', 'Los mejores miran el campo 5–6 veces cada 10 s. Haz 2 miradas antes de cada toque.', { q: 'Xavi Iniesta escaneo mirar antes de recibir', pos: ['MC', '10'] }),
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
  I('r_cr7', 'historia', ['explosividad', 'enfoque', 'remate'], 'Cristiano: obsesión por el detalle', 'Preparación física, sueño y repetición. Mira su rutina de remate.', { who: 'Cristiano Ronaldo', q: 'Cristiano Ronaldo rutina entrenamiento', pos: ['DC', 'EX'] }),
  I('r_messi', 'historia', ['control', 'primer_toque', 'decision'], 'Messi: controla para decidir', 'Su primer toque ya es una decisión. Mira cómo orienta antes de cualquier regate.', { who: 'Lionel Messi', q: 'Messi análisis primer toque y movimiento', pos: ['10', 'EX', 'DC'] }),
];
// Videos reales de YouTube (233) convertidos en piezas del feed.
export const FEED_VIDEOS = VIDEOS.feed.map((v) => ({ ...v, q: v.title }));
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
  const out = []; const liked = item.tags.filter((t) => (model.aff[t] || 0) > 0.25); if (liked.length) out.push(`Porque te interesa ${liked[0].replace('_', ' ')}`);
  const w = profile.weakTags.find((x) => item.tags.includes(x.tag)); if (w) out.push(`Para mejorar tu ${w.tag.replace('_', ' ')}`);
  if (item.pos !== 'all' && item.pos.includes(profile.positions[0])) out.push(`Es de tu posición (${profile.positions[0]})`);
  return out.length ? out : ['Descubrimiento: algo nuevo para ti'];
}
export function rankFeed(model, profile, { n = 10, mood = 'ok', day = 0, r = Math.random, items = FEED_ALL } = {}) {
  const seen = model.feedSeen || {}; n = clamp(Math.round(+n) || 10, 1, 30);
  const sc = items.map((it) => {
    const aff = it.tags.reduce((s, t) => s + (model.aff[t] || 0), 0) / it.tags.length;
    const fresh = seen[it.id] == null ? 1 : clamp((day - seen[it.id]) / 10, 0, 1);
    const need = it.tags.reduce((s, t) => s + (profile.weakTags.find((x) => x.tag === t)?.w || 0), 0);
    const pos = it.pos === 'all' ? 0.3 : it.pos.some((p) => profile.positions.slice(0, 2).includes(p)) ? 0.8 : 0;
    const moodFit = mood === 'low' ? (it.mood === 'low' ? 0.9 : 0) : 0;
    return { it, s: 1.8 * aff + 0.8 * fresh + 0.3 * Math.min(need, 1) + 0.6 * pos + moodFit + r() * 0.12 };
  }).sort((a, b) => b.s - a.s);
  const nExploit = Math.round(n * 0.7), nExplore = Math.round(n * 0.2);
  const out = sc.slice(0, nExploit).map((x) => x.it);
  const pool = sc.slice(nExploit);
  const explore = pool.filter((x) => !x.it.tags.some((t) => (model.n['f_' + t] || 0) > 0)).slice(0, nExplore).map((x) => x.it);
  out.push(...explore);
  const rest = sc.map((x) => x.it).filter((i) => !out.includes(i));
  while (out.length < n && rest.length) out.push(rest.splice(Math.floor(r() * rest.length), 1)[0]); // comodín
  // Evita 3 del mismo tipo seguidos.
  for (let i = 2; i < out.length; i++) if (out[i].type === out[i - 1].type && out[i].type === out[i - 2].type) { const j = out.findIndex((x, k) => k > i && x.type !== out[i].type); if (j > 0) [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
