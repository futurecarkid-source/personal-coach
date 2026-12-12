// Repaso espaciado (SM-2 simplificado) para tarjetas de táctica y mentalidad: lo que repasas justo antes de olvidarlo se queda.
import { clamp } from './recommender.js';
const DAY = 86400000, add = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const CARDS = [
  { id: 'c_scan1', tag: 'escaneo', q: '¿Cuándo es mejor mirar a tu alrededor?', opts: ['Después de recibir el balón', 'Antes de que el balón llegue', 'Solo cuando te presionan'], a: 1, why: 'Mirar antes te da información para decidir con el primer toque.' },
  { id: 'c_scan2', tag: 'escaneo', q: '¿Cuántas miradas son un buen mínimo antes de recibir?', opts: ['Ninguna: miras el balón', 'Dos: una a cada lado', 'Diez'], a: 1, why: 'Dos miradas rápidas (hombro a hombro) te dan el mapa del entorno.' },
  { id: 'c_orient', tag: 'primer_toque', q: 'Recibes con un rival en tu espalda derecha. ¿Hacia dónde orientas el primer toque?', opts: ['Hacia el rival', 'Hacia el lado contrario al rival', 'Lo paras muerto'], a: 1, why: 'Se orienta lejos del peligro y hacia el espacio libre.' },
  { id: 'c_10a', tag: 'posicion', q: 'Como 10, ¿dónde buscas recibir?', opts: ['Entre las líneas rivales, de perfil', 'Pegado a la línea de fondo', 'Detrás de tus defensas'], a: 0, why: 'Entre líneas el rival tiene que decidir quién te marca.' },
  { id: 'c_ext1', tag: 'posicion', q: 'Eres extremo y tienes defensa de frente a 2 m con espacio atrás. ¿Qué haces?', opts: ['Regatear siempre', 'Mirar su apoyo y decidir: cruce o diagonal', 'Pasar atrás siempre'], a: 1, why: 'Ver el cuerpo del defensa antes decide el 1v1.' },
  { id: 'c_9a', tag: 'desmarque', q: 'Delantero: el balón sale del volante. ¿Cuándo arrancas la carrera?', opts: ['Cuando ya llegó el balón', 'Justo cuando el pasador levanta la cabeza', 'Nunca, esperas parado'], a: 1, why: 'Arrancar al gesto del pasador te hace aparecer a la espalda sin ser visto.' },
  { id: 'c_mc1', tag: 'posicion', q: 'Volante mixto sin balón. ¿Qué haces?', opts: ['Esperar quieto', 'Moverte para ofrecer una línea de pase y cubrir espacios', 'Irte al área siempre'], a: 1, why: 'Sin balón también juegas: ofreces, ocupas y equilibras.' },
  { id: 'c_press', tag: 'presion', q: '¿Cuál es un buen "disparador" para presionar?', opts: ['Un pase hacia atrás o un mal control', 'El rival tiene el balón', 'Cuando te lo piden'], a: 0, why: 'Se presiona en el momento de mayor debilidad del rival.' },
  { id: 'c_trans', tag: 'decision', q: 'Pierdes el balón. ¿Qué haces primero?', opts: ['Discutir con el árbitro', 'Reaccionar a presionar o recuperar posición en 3 s', 'Caminar'], a: 1, why: 'Los 3 primeros segundos tras perderlo definen el partido.' },
  { id: 'c_dec1', tag: 'decision', q: 'Tienes el balón. Hay un compañero libre a 8 m y un rival a 2 m. ¿Qué es mejor?', opts: ['Regatear al rival', 'Pasar al compañero libre', 'Tirar de lejos'], a: 1, why: 'Elegir la opción de menor riesgo y mayor ventaja es una decisión de crack.' },
  { id: 'c_dec2', tag: 'decision', q: '¿Cuándo usas tu truco/regate más difícil?', opts: ['En tu área', 'Con espacio de 2 m y el defensa de frente, en zona de ataque', 'En cada jugada'], a: 1, why: 'Usarlo donde no cuesta un gol si falla da confianza y rendimiento.' },
  { id: 'c_body', tag: 'primer_toque', q: '¿Con qué pie conviene recibir de perfil?', opts: ['El más cercano al rival', 'El más lejano al rival', 'Da igual'], a: 1, why: 'Con el pie lejano proteges el balón con el cuerpo.' },
  { id: 'c_set', tag: 'posicion', q: 'En un córner a favor, ¿qué haces antes de que lo cobren?', opts: ['Mirar el balón', 'Fijar tu zona y leer la marca rival', 'Hablar con el árbitro'], a: 1, why: 'Atacar un espacio previsto mejora el remate.' },
  { id: 'c_mind1', tag: 'resiliencia', q: 'Fallaste un pase. ¿Cuál es una mejor reacción?', opts: ['Respirar, decir "siguiente" y volver a posición', 'Quedarte pensando en el error', 'Pedir el balón menos'], a: 0, why: 'La rutina de reinicio te devuelve al presente en 3 segundos.' },
  { id: 'c_mind2', tag: 'confianza', q: '¿Qué dice más sobre tu progreso?', opts: ['Si hoy no fallaste ninguna', 'Si intentaste lo difícil y aprendiste algo', 'Si metiste un gol'], a: 1, why: 'Contar intentos valientes crea confianza duradera.' },
  { id: 'c_mind3', tag: 'respiracion', q: '¿Qué respiración ayuda a calmarte antes del partido?', opts: ['Rápida y corta', 'Inhalar 4 s y exhalar más largo (p. ej. 6 s)', 'Aguantar el aire'], a: 1, why: 'Exhalar largo activa el sistema que calma el cuerpo.' },
  { id: 'c_phys1', tag: 'prevencion', q: '¿Qué hace un buen calentamiento?', opts: ['Estirar sin moverte', 'Subir pulso, movilizar y activar músculos antes de correr fuerte', 'Saltarlo si hay prisa'], a: 1, why: 'Reduce lesiones y mejora el rendimiento.' },
  { id: 'c_phys2', tag: 'prevencion', q: 'Al aterrizar de un salto, ¿qué debes cuidar?', opts: ['Rodillas hacia adentro', 'Rodillas alineadas con los pies y aterrizaje suave', 'Aterrizar con las piernas rectas'], a: 1, why: 'Rodillas alineadas protegen ligamentos.' },
  { id: 'c_phys3', tag: 'movilidad', q: '¿Cuándo crece más tu cuerpo?', opts: ['Mientras entrenas', 'Mientras duermes y descansas', 'Mientras comes golosinas'], a: 1, why: 'Dormir 8–10 h permite recuperar y crecer.' },
  { id: 'c_ctrl', tag: 'control', q: 'Para que el control de pecho sea suave debes…', opts: ['Tensar el pecho', 'Retirar el pecho al contacto para amortiguar', 'Saltar'], a: 1, why: 'Amortiguar quita velocidad al balón.' },
  { id: 'c_pase1', tag: 'pase', q: 'Para que el pase raso llegue preciso, ¿dónde apuntas con el pie de apoyo?', opts: ['A cualquier lado', 'Hacia el objetivo', 'Hacia atrás'], a: 1, why: 'El pie de apoyo dirige el pase.' },
  { id: 'c_shot1', tag: 'remate', q: 'Para rematar con precisión, ¿qué es clave?', opts: ['Golpear lo más fuerte posible siempre', 'Apoyo firme, cuerpo sobre el balón y mirada al balón', 'Cerrar los ojos'], a: 1, why: 'La técnica antes que la potencia.' },
  { id: 'c_1v1', tag: '1v1', q: 'En el 1v1, ¿qué observas del defensa?', opts: ['Su cara', 'Su pie de apoyo y su peso corporal', 'El color de sus guayos'], a: 1, why: 'El peso del defensa te dice a qué lado no puede reaccionar.' },
  { id: 'c_foot', tag: 'pie_debil', q: '¿Cómo se mejora el pie débil más rápido?', opts: ['Evitarlo', 'Entrenarlo todos los días en primer toque y pases cortos', 'Solo en remates fuertes'], a: 1, why: 'La repetición frecuente y suave crea control.' },
  { id: 'c_pres', tag: 'resiliencia', q: 'Estás nervioso antes de jugar. ¿Qué ayuda?', opts: ['Ignorarlo', 'Aceptarlo, respirar y usar tu rutina', 'Cancelar el partido'], a: 1, why: 'Los nervios son energía: se canalizan con rutina.' },
  { id: 'c_vision', tag: 'visualizacion', q: '¿Para qué sirve visualizar tu jugada?', opts: ['Para nada', 'Para que el cerebro practique la decisión y el gesto', 'Para dormirte'], a: 1, why: 'Imaginar con detalle activa circuitos similares a hacer el gesto.' },
  { id: 'c_voz', tag: 'decision', q: 'Pides el balón. ¿Qué es lo más útil decir?', opts: ['Un grito vacío', 'Una palabra corta: "mío", "hombre", "atrás"', 'Un discurso'], a: 1, why: 'Comunicación corta, clara y a tiempo.' },
  { id: 'c_press2', tag: 'presion', q: '¿Qué carrera usas para cerrar un pase mientras presionas?', opts: ['Recta', 'Curva, cubriendo la línea de pase', 'Caminata'], a: 1, why: 'La carrera curva bloquea el pase y orilla al rival.' },
  { id: 'c_late', tag: 'resistencia', q: '¿Qué ayuda más a llegar bien al minuto 70?', opts: ['Dormir mal y entrenar más', 'Base aeróbica, buena hidratación y dormir', 'No comer antes'], a: 1, why: 'La resistencia se construye con base, sueño y comida.' },
  { id: 'c_space', tag: 'escaneo', q: '¿Qué es "ver el espacio libre"?', opts: ['Mirar a los hinchas', 'Detectar dónde no hay rivales para recibir o conducir', 'Mirar el cielo'], a: 1, why: 'Los jugadores de élite lo detectan antes que los demás.' },
];
export function srsState(state) { return (state.srs ??= {}); }
export function review(state, id, quality, date) {
  if (!CARDS.some((c) => c.id === id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null; const q = clamp(Math.round(+quality), 0, 5); const s = srsState(state);
  const c = Object.hasOwn(s, id) ? s[id] : { ease: 2.5, interval: 0, reps: 0, due: date };
  if (q < 3) { c.reps = 0; c.interval = 1; } else { c.interval = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.interval * c.ease); c.reps++; }
  c.ease = clamp(c.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), 1.3, 3); c.due = add(date, c.interval); s[id] = c; return c;
}
// Tarjetas de hoy: vencidas primero, luego nuevas relacionadas con tus puntos débiles.
export function dueCards(state, date, n = 3) {
  const s = srsState(state); const weak = new Set(state.profile.weakTags.map((w) => w.tag));
  const due = CARDS.filter((c) => Object.hasOwn(s, c.id) && s[c.id].due <= date).sort((a, b) => s[a.id].due.localeCompare(s[b.id].due));
  const fresh = CARDS.filter((c) => !Object.hasOwn(s, c.id)).sort((a, b) => (weak.has(b.tag) ? 1 : 0) - (weak.has(a.tag) ? 1 : 0));
  return [...due, ...fresh].slice(0, n);
}
