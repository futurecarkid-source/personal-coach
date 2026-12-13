// Curación de data/videos.json (idempotente): seguridad de contenido (apto 14 años), idioma, etiquetas, ánimo y duplicados.
// Uso: node data/tools/curate.mjs   (luego: node data/tools/build_videos_data.mjs && node data/tools/validate.mjs)
// Cada vid eliminado queda registrado con su motivo en data/tools/curate_log.json.
import fs from 'node:fs';
const F = new URL('../videos.json', import.meta.url); const LOG = new URL('./curate_log.json', import.meta.url);
const d = JSON.parse(fs.readFileSync(F, 'utf8'));
const CFG = {"remove":{"tragedia_racismo_llanto":["sS315j2rZxM","aCpPXuj2PWk","A0OZN5nIBdM","hjchhrqRg_8","nRDyVQ-ZkFQ","_YwLbJ3BSVo"],"cotilleo_vida_privada_polemica":["ysQTecphrB4","vHPBQq54TkU","N12aUP3OE3I","TDUFXsMEZf4","Ev70K3phFZA","a9x_IyecySE","nPfFB8tHyxI","sGpj1MmT-NY","xwdS14VsbY4","d3uapT3CzdQ","otJVTUnyx48","RCrCLMhpROo","VT7TXeH2Rvw","uECL164rbgY","XsqmyG3eqJ4","CiY8bkxKYvQ","VU0YF4TSuIw","E2-4KiiDI0g","pJe8r3LMvuU","dIMzodizjng"],"burla_al_rival":["_97ludsPsOQ","_YOu_-c2BUM","SfaQxKKfC6E","9lEf85hMUmw","lSQ0I6paygY","94Sig_kJQcE"],"presion_toxica_o_para_padres":["mhrJ9JsYigI","czyHUzqU29c","Ftzm8X8JZZQ","TbL3Lx9vxG0","eniZyOv-sRE","a6bO0YMHZRQ","pcaFd4VNRdY","sy9zF-Mvy3E","zfEKRn671bQ","Q1cMrygeTww","tzWlRMbfGNI","16aKMM0uoc8","XAnwRBLjl_M","d0_dfsqFO-I","hNbAPNV96S8"],"dieta_suplemento_salud_dudosa":["Zmd1h3M7fCs","cKyBcWVVuv4","ulrYkkTRlV8","03r6U19_TyQ","LFLi9UrX_5s","uQW2xHRh-38"],"clickbait":["51pi3qBIkbQ","7nT3_w5gU1w","wj0Fu0NUks0","My2nS_PQK4g","Gn-ojgufWP8","e3ouejGJ6-Y","gRz3KJF8jHU","_EkgLRIMxUk","92LiaiVcdAA","XU_YOKzR_vQ","6Ah59Xt-rQc","KXUMHZR_FHQ","BMkoR-FaE3E","vRJec60bKO0","Tp-gcamZmLU","GIQ-wmcIZYM","Qy7O2KL92w8","8MKB0MXSP5g","YjEXry9p7aE","swhb_zCFKlI","suIv9jAC2LM","HjOuRjbOZN4","9T9-g_KgNEw","_HN1zSuxOAw","LegII79VtUM","gQamKskCVQI","th7Zm1Iur9Q","kDeP4XxuIFU","afJ6cURJVmY","SRC8TrRScg4","nzZc9zbyhJY","p9nPWXzDcxM"],"otro_deporte_o_fuera_de_tema":["HVWCMM7RFkg","TDYHtBR8-tI","ZAPKHRsYz-g","CcJiEUGGNn4","4UYWVusevRQ","rTBKrQZsHvw","refBLKnNQPc","YaqcIGeYKVs"],"idioma_no_es_ni_en":["pi566HdugTQ","LNYlO--h5_I","XGIP3LjgCek"],"duplicado":["6E21CZNEkWw","nyLGMBROHZM","DAUjtFhO0Yc","_NISYrq2-eA","rYoMr7nGToQ","mxSq7A0_qpg","gZDGKycfvfs","4pLFibcqZ3I","COVThKPDJKY","On2QtqdZ6XE"],"promo_contacto_con_extranos":["YGS4_j7QRVs","WIo5f-2d3-A","ZVOrmzVStgE","yCEqrS8zCAc","f2xaCJ9eU5E"]},"langEn":["IJXasSmjSuU","PA4U0FALtC8","mxPTj7zyz0E","WDwyOrBazXY","N6NQn15sWk4","DEDjdRFTBys","9UGrD9miQ0g","iN_AK6K0R0k","MAw6K-yDAqg","4OI5dWNjc6s","-2xPCko4418","0DM3-iW-4Ec","Lpz4PUPJ5kM","0N0dBRhk6qs","Go124FSOf4A","LnHogIY6eeg","gv1RTCHlMho","DNEkXl0zPO0","m05ikRys54c","KRp3Z2Dd9ZA","yi5tpuiIonk","WOvFedYtmls","Hk1UjbSOKrc","Rn01ef-zjnM","15m4QousKjk","YB7YrQ1qYlU","ukoiULhRyGI","QRGS3oKJPZI","8Lmtw6M1Vzw","OuUGlAGj-s4","3qy6vz06WnY","a52o1mIUBUU","8pE82MbrjQc","_6UQdPSXaPw","UMamk5iUT5w","YBm1rI4Wsko","FhAsXUUoKB0","bqVM7_NnAYg","zP10t4_KOrI"],"langEs":["cQgBKTpB07E","3noUc9Zl7Jg","gnrSS7DNihE","WHyO2CCgpbg","BuNNg0X4YoU","RbOjXObJqB8"],"moodAny":["QpJGi27KIhs","C4Zgyd8ePvg","wSd9gzMkm5U","h1Tjz5bsb-I","Ne-NKIiDnj8","GqeKOblFWVQ","7cVNwPAGeqk","bTa5jfh2dAo","CqVvAGIPeIU","X0B4rSQYeCw","vgBMtBfoFhA","iz2TFaW7CGA","xUXTQ8QXh1I","tZgDMDyEP4o","ZZGACeE3N-U","ZW9yqapF388","b3OUYqvIXFo","1rVW4L6m5NQ","z_Xc8kBBakY","HRBHtoc1yUY","VnqNxEHmjdE","IWjP_kIAg2Y","pMng6oKA0dc","RAxrg1G3_hs","0V_g1zNhbyA"]};
const log = { removidos: {}, exercise: {}, tags: 0, lang: 0, mood: 0, movidos: 0 };

// 1) Eliminaciones del feed por motivo.
const why = new Map(); for (const [m, a] of Object.entries(CFG.remove)) for (const v of a) why.set(v, m);
const before = d.feed.length; d.feed = d.feed.filter((x) => { const m = why.get(x.vid); if (m) { (log.removidos[m] ||= []).push(x.vid); return false; } return true; });

// 2) Videos de ejercicio fuera de tema, vulgares, de otro idioma o con consejos médicos (clave|subcadena del título).
const EXRM = [
  ['jueguitos_pie', 'videojuego'], ['jueguitos_pie', 'Crea tu videojuego'], ['jueguitos_pie', 'crear un videojuego'], ['jueguitos_pie', 'Crear Videojuegos'],
  ['remate_colocado', 'rizos'], ['control_orientado', 'FC 26'], ['centro', 'DEFENSA CENTRAL'], ['giro_cruyff_pared', 'saltar a la cuerda'],
  ['sentadilla_bulgara', 'J*&ER'], ['dead_bug', 'Sabe como é que'], ['salto_vertical', 'Como fazer'], ['salto_vertical', 'Oposiciones'],
  ['puente_gluteo', 'Suelo Pélvico'], ['gato_camello', 'Dolor lumbar'], ['gato_camello', 'aliviar tu dolor de espalda'],
  ['equilibrio_unipodal', 'Lobas'], ['visualizacion_sentado', 'COMBATE'], ['escribir_diario', 'redactar OBJETIVOS'],
  ['caminata', 'FALTA de FUERZA'], ['caminata', 'aliviar el dolor muscular'], ['salto_tijera', 'Lose Weight'], ['puente_isometrico', 'seguras'],
];
for (const [k, sub] of EXRM) { const a = d.exercise[k]; if (!a) continue; const i = a.findIndex((v) => (v.title + ' ' + v.author).toLowerCase().includes(sub.toLowerCase())); if (i >= 0) { (log.exercise[k] ||= []).push(a[i].vid); a.splice(i, 1); } }
// Reemplazo: los 3 videos de 'jueguitos_pie' eran de videojuegos. Se mueven 2 del feed (mismo tema) y se añade 1 verificado con oEmbed.
if (d.exercise.jueguitos_pie && !d.exercise.jueguitos_pie.length) {
  for (const vid of ['qcAjTOpaJPY', 'iMeX57K7UAY']) { const i = d.feed.findIndex((x) => x.vid === vid); if (i >= 0) { const [x] = d.feed.splice(i, 1); d.exercise.jueguitos_pie.push({ vid: x.vid, title: x.title, author: x.author, sec: x.sec, lang: x.lang }); log.movidos++; } }
  d.exercise.jueguitos_pie.push({ vid: '5lNpdw9lmGM', title: 'Como Hacer Más de 100 Jueguitos/Dominadas FÁCIL', author: 'Panchicho', sec: 441, lang: 'es' });
}

// 3) Idioma (es/en/pt): heurística + correcciones manuales verificadas.
const EN = /\b(the|how|to|and|with|your|you|play|like|best|training|drills|skills|first|touch|why|what|learn|become|midfield\w*|goals|this|that|is|of|for|tutorial|exercise|squat|jump|stretch|plank|bridge)\b/gi;
const ES = /\b(el|la|los|las|de|del|cómo|como|para|con|que|qué|una|un|en|por|y|tu|mejor|fútbol|futbol|ejercicios?|entrevista|historia|hacer|con)\b/gi;
const setLang = (x, l) => { if (x.lang !== l) { x.lang = l; log.lang++; } };
const enSet = new Set(CFG.langEn), esSet = new Set(CFG.langEs);
for (const x of d.feed) { if (enSet.has(x.vid)) setLang(x, 'en'); else if (esSet.has(x.vid)) setLang(x, 'es'); }
for (const a of Object.values(d.exercise)) for (const v of a) { const e = (v.title.match(EN) || []).length, s = (v.title.match(ES) || []).length; if (e >= 3 && e > s) setLang(v, 'en'); }

// 4) Etiquetas: quita las físicas sin apoyo en el título (en historia/entrevista/mentalidad/táctica) y añade las evidentes.
const SUP = { velocidad: /velocid|sprint|speed|rápid|rapid|carrera|acelera|reacci|fast/i, aceleracion: /acelera|sprint|explos|arranque|carrera/i, agilidad: /agilidad|escalera|coordin|cambio.*direcc|agility|footwork/i, explosividad: /explos|pliom|potencia|salto|sprint|power/i, salto: /salto|plio|saltar|jump/i, fuerza: /fuerza|pesas|gym|gimnasio|sentadilla|strength|potencia|pliom|workout|excentr|core|físic|fisic/i, core: /core|abdom|\babs\b|plancha/i, resistencia: /resisten|aerob|cardio|endurance|fondo|pretemp|físic|fisic|box to box/i, movilidad: /movilidad|estir|flexib|stretch|yoga|cadera|calent/i, prevencion: /lesi|prevenc|calent|recuper|isquio|rodilla|tobillo|descanso|sue[ñn]o|nutri|hidrat|com(er|ida)|aliment|propiocep|injur|esguince|estir|crecimiento/i, equilibrio: /equilibr|propiocep|estabil|balance|tobillo|rodilla/i, coordinacion: /coordin|escalera|agilidad|ritmo|footwork|equilibr|toques|dominad|balón|balon|control/i, giro: /gira|giro|espalda|turn|orienta|perfil/i, volea: /volea|volley/i, pie_debil: /pie (d[eé]bil|malo|no dominante)|pierna (d[eé]bil|mala|izquierda)|dos pies|weak foot/i };
const SOFT = new Set(['historia', 'entrevista', 'mentalidad', 'tactica']); const DEF = { historia: ['resiliencia', 'confianza'], entrevista: ['decision', 'posicion'], mentalidad: ['confianza', 'enfoque'], tactica: ['decision', 'posicion'] };
const FORCE_DROP = { giro: ['yxx'] };
for (const x of d.feed) {
  const t0 = x.tags.join();
  if (SOFT.has(x.type)) { x.tags = x.tags.filter((t) => !SUP[t] || SUP[t].test(x.title)); if (!x.tags.length) x.tags = DEF[x.type].slice(); }
  const ADD = [['respiracion', /respir|meditaci/i], ['visualizacion', /visualiz|vizualiz/i], ['core', /\bcore\b|abdominal/i], ['juego_aereo', /cabece|cabezazo|duelos a[eé]reos/i], ['pie_debil', /pie (d[eé]bil|malo|no dominante)|pierna (mala|d[eé]bil)/i], ['volea', /\bvolea/i], ['equilibrio', /equilibr|propiocep/i]];
  for (const [tag, re] of ADD) if (re.test(x.title) && !x.tags.includes(tag) && x.tags.length < 4 && x.type !== 'historia') x.tags.push(tag);
  if (x.tags.join() !== t0) log.tags++;
}
// Correcciones puntuales verificadas a mano (ejercicios de control/pase mal etiquetados con giro o pie_debil).
const FIX = [[/^3 EJERCICIOS CLAVE de CONTROL y PASE con BUSQUETS/, (x) => x.tags = ['pase', 'primer_toque']], [/^Enlace de pases \(perfiles/, (x) => x.tags = ['pase', 'primer_toque']], [/^Ejercicio de transiciones, velocidad con centro/, (x) => x.tags = ['centro', 'remate', 'velocidad']], [/JUEGO DE POSICIÓN PARA FILTRAR PASES/, (x) => x.tags = ['pase', 'posicion', 'decision']], [/^60 ejercicios de ruedas de pases/, (x) => x.tags = ['pase', 'primer_toque']],
  [/^💪 MEJORA TU RESISTENCIA y COORDINACIÓN/, (x) => x.tags = ['resistencia', 'coordinacion']], [/^Entrenamiento Tecnico de futbol control y pase/, (x) => x.tags = ['control', 'pase']], [/^Ejercicios de futbol en pareja/, (x) => x.tags = ['pase', 'control']], [/^Mejora tu TECNICA individual con un COMPAÑERO/, (x) => x.tags = ['control', 'pase', 'regate']], [/^Valderrama: Cabeza Fría/, (x) => x.tags = ['confianza', 'enfoque']]];
for (const x of d.feed) for (const [re, f] of FIX) if (re.test(x.title)) { const t0 = x.tags.join(); f(x); if (x.tags.join() !== t0) log.tags++; }

// 5) Ánimo bajo ('low'): solo contenido calmante. Discursos de éxito/disciplina y entrevistas generales pasan a 'any'.
const anySet = new Set(CFG.moodAny);
for (const x of d.feed) {
  let m = x.mood;
  if (anySet.has(x.vid)) m = 'any';
  if (x.type === 'entrevista' && m === 'low' && !/mentalidad|charla|consejos|inspira|mindset/i.test(x.title)) m = 'any';
  if (/ESTR[EÉ]S en competencia|P[ÁA]NICO con el bal[óo]n/i.test(x.title)) m = 'low';
  if (m !== x.mood) { x.mood = m; log.mood++; }
}
// 6) Ids únicos entre feed y ejercicios.
const ex = new Set(Object.values(d.exercise).flat().map((v) => v.vid)); d.feed = d.feed.filter((x) => !ex.has(x.vid));
d.generated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(F, JSON.stringify(d, null, 1) + '\n'); log.feedAntes = before; log.feedDespues = d.feed.length;
fs.writeFileSync(LOG, JSON.stringify(log, null, 1) + '\n');
console.log('feed', before, '->', d.feed.length, '| tags', log.tags, 'lang', log.lang, 'mood', log.mood, 'movidos', log.movidos, '| ejercicio quitados', Object.values(log.exercise).flat().length);
console.log(Object.fromEntries(Object.entries(log.removidos).map(([k, a]) => [k, a.length])));
