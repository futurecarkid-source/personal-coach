// Pruebas del feed: diversidad (canal/jugador), casos raros de rankFeed y calidad/seguridad del contenido.
import assert from 'node:assert/strict';
import * as E from '../engine/index.js';
import { playerOf } from '../engine/feed.js';
import { FEDERICO } from './federico.js';
const { createState, generatePlan, rankFeed, feedEvent, rng, FEED_ALL, FEED_VIDEOS, FEED, VIDEOS_FEED } = E;
let fails = 0; const t = (n, f) => { try { f(); console.log('✔', n); } catch (e) { fails++; console.error('✘', n, '\n  ', e.message); process.exitCode = 1; } };
const mk = (seed = 5) => { const s = createState(FEDERICO, seed); generatePlan(s, { startDate: '2026-12-14' }); return s; };
const who = (i) => (i.who ? playerOf(i.who) || i.who : null);
const maxCount = (xs, key) => { const c = {}; for (const x of xs) { const k = key(x); if (k) c[k] = (c[k] || 0) + 1; } return Math.max(0, ...Object.values(c)); };

t('diversidad: top-50 con perfil de ejemplo no repite canal >3 ni jugador >5 (20 semillas)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = mk(seed); const top = rankFeed(s.model, s.profile, { n: 50, r: rng(seed) });
    assert.equal(top.length, 50); assert.ok(maxCount(top, (i) => i.author) <= 3, 'canal seed ' + seed); assert.ok(maxCount(top, who) <= 5, 'jugador seed ' + seed);
  }
});
t('diversidad: se mantiene aunque el usuario dé muchos "me gusta" a un solo jugador/etiqueta', () => {
  const s = mk(3); const fans = FEED_VIDEOS.filter((v) => v.who === 'Lionel Messi' || v.who === 'Messi'); assert.ok(fans.length > 10);
  for (const v of fans.slice(0, 40)) feedEvent(s.model, v, { type: 'like' }, 1);
  const top = rankFeed(s.model, s.profile, { n: 50, day: 2, r: rng(9) }); assert.ok(maxCount(top, (i) => i.author) <= 3); assert.ok(maxCount(top, who) <= 5);
  assert.ok(top.length === 50 && new Set(top.map((i) => i.id)).size === 50);
});
t('diversidad: nunca 3 del mismo tipo seguidos y mejor que el azar en canal consecutivo', () => {
  const s = mk(); const top = rankFeed(s.model, s.profile, { n: 100, r: rng(4) });
  for (let i = 2; i < top.length; i++) assert.ok(!(top[i].type === top[i - 1].type && top[i].type === top[i - 2].type), 'tipo en ' + i);
  for (let i = 1; i < top.length; i++) assert.ok(!(top[i].author && top[i].author === top[i - 1].author), 'canal seguido en ' + i);
});
t('feed grande: n=400 (lo que pide la app) devuelve 400 sin repetidos', () => {
  const s = mk(); const a = rankFeed(s.model, s.profile, { n: 400, r: rng(1) }); assert.equal(a.length, 400); assert.equal(new Set(a.map((i) => i.id)).size, 400);
  assert.equal(rankFeed(s.model, s.profile, { n: 99999, r: rng(1) }).length, 500);
});
t('rankFeed casos raros: modelo vacío, sin perfil, day enorme/NaN, boost vacío o raro, r constante', () => {
  const s = mk(); const base = { n: 12, r: rng(2) };
  for (const [m, p] of [[{}, s.profile], [{ aff: {}, n: {} }, s.profile], [undefined, undefined], [null, {}], [s.model, { weakTags: null, positions: null }]]) {
    const o = rankFeed(m, p, { ...base }); assert.equal(o.length, 12); assert.equal(new Set(o.map((i) => i.id)).size, 12);
  }
  for (const day of [1e9, -5, NaN, undefined, '7', Infinity]) assert.equal(rankFeed(s.model, s.profile, { ...base, day }).length, 12);
  for (const boost of [{}, null, undefined, 5, 'x', { calma: 'mucho', mentalidad: NaN, control: 2 }]) assert.equal(rankFeed(s.model, s.profile, { ...base, boost }).length, 12);
  for (const r of [() => 0, () => 0.999999, () => 0.5, 'no es función', null]) assert.equal(rankFeed(s.model, s.profile, { n: 30, r }).length, 30);
  for (const n of [0, -3, NaN, 'x', 1, 1.6]) { const o = rankFeed(s.model, s.profile, { n, r: rng(1) }); assert.ok(o.length >= 1 && o.length <= 10); }
});
t('rankFeed: todos ocultos / lista vacía / pocos elementos', () => {
  const s = mk(); assert.deepEqual(rankFeed(s.model, s.profile, { items: [] }), []); assert.deepEqual(rankFeed(s.model, s.profile, { items: null }), []);
  const hidden = new Set(FEED_ALL.map((x) => x.id)); assert.deepEqual(rankFeed(s.model, s.profile, { items: FEED_ALL.filter((x) => !hidden.has(x.id)) }), []);
  const few = FEED_ALL.slice(0, 3); assert.equal(rankFeed(s.model, s.profile, { n: 10, items: few, r: rng(1) }).length, 3);
  assert.equal(rankFeed(s.model, s.profile, { n: 5, items: [null, { id: 'x' }, ...few], r: rng(1) }).length, 3);
});
t('rankFeed: ánimo bajo prioriza contenido calmante y sigue variando', () => {
  const s = mk(); const top = rankFeed(s.model, s.profile, { n: 20, mood: 'low', r: rng(3) }); const ok = rankFeed(s.model, s.profile, { n: 20, mood: 'ok', r: rng(3) });
  const low = (xs) => xs.filter((i) => i.mood === 'low').length; assert.ok(low(top) >= 14 && low(top) > low(ok), `${low(top)} vs ${low(ok)}`);
  assert.ok(new Set(top.map((i) => i.type)).size >= 3);
});
t('rankFeed: la exploración aparece repartida, no solo al final', () => {
  const s = mk(); for (const v of FEED_ALL.filter((x) => x.tags.includes('regate')).slice(0, 30)) feedEvent(s.model, v, { type: 'like' }, 1);
  const top = rankFeed(s.model, s.profile, { n: 40, day: 2, r: rng(5) }); const fresh = (i) => i.tags.every((tg) => !(s.model.n['f_' + tg] > 0));
  assert.ok(top.slice(0, 20).some(fresh), 'sin exploración en la primera mitad');
});
t('contenido: sin temas prohibidos en títulos/descripciones de videos', () => {
  const BAD = /(apuesta|casino|\bbet\b|1xbet|racis|pelea|violen|esteroid|anabol|creatina|suplement|adelgaz|quemar grasa|no pain no gain|sin dolor no hay|ansiol[ií]tic|antidepres|f[aá]rmaco|medicament|suicid|burla a |burlar a |hormona|mejor dieta)/i;
  for (const v of FEED_VIDEOS) assert.ok(!BAD.test(v.title + ' ' + v.body), v.id + ' ' + v.title);
});
t('contenido: ids únicos, lang es/en, mood válido, etiquetas conocidas, mayoría en español', () => {
  assert.equal(new Set(FEED_VIDEOS.map((v) => v.vid)).size, FEED_VIDEOS.length);
  for (const v of FEED_VIDEOS) { assert.ok(['es', 'en'].includes(v.lang), v.id); assert.ok(['any', 'low'].includes(v.mood)); assert.ok(v.tags.length >= 1 && v.tags.length <= 4); }
  assert.ok(FEED_VIDEOS.filter((v) => v.lang === 'es').length / FEED_VIDEOS.length >= 0.7);
  const EN = /\b(the|how to|learn|training|skills)\b/i; assert.ok(FEED_VIDEOS.filter((v) => v.lang === 'es' && EN.test(v.title)).length <= 12, 'títulos en inglés marcados es');
});
t('contenido: balance de temas (técnica, táctica, mental, físico, nutrición/sueño, historias)', () => {
  const has = (re) => FEED_VIDEOS.filter((v) => re.test(v.title)).length;
  assert.ok(FEED_VIDEOS.filter((v) => v.tags.some((x) => ['control', 'regate', 'remate', 'pase', 'primer_toque'].includes(x))).length >= 300);
  assert.ok(FEED_VIDEOS.filter((v) => v.tags.some((x) => ['decision', 'posicion', 'escaneo', 'presion'].includes(x))).length >= 300);
  assert.ok(FEED_VIDEOS.filter((v) => v.tags.some((x) => ['confianza', 'resiliencia', 'respiracion', 'visualizacion'].includes(x))).length >= 200);
  assert.ok(FEED_VIDEOS.filter((v) => v.tags.some((x) => ['fuerza', 'velocidad', 'resistencia', 'movilidad', 'core'].includes(x))).length >= 100);
  assert.ok(has(/nutrici|comer|alimenta|hidrat|sue[ñn]o|dormir|descanso/i) >= 30); assert.ok(FEED_VIDEOS.filter((v) => v.type === 'historia').length >= 60);
  assert.ok(maxCount(FEED_VIDEOS, (v) => v.author) <= 40, 'un canal domina el catálogo');
});
t('textos: frases con autor traen fuente (documentada/atribuida); sin presión tóxica', () => {
  const frases = FEED.filter((i) => i.type === 'frase'); assert.ok(frases.length >= 30);
  for (const f of frases) if (f.who) assert.ok(['documentada', 'atribuida'].includes(f.src), f.id);
  const TOX = /(sin dolor|no pain|sufre ahora|entrena m[aá]s fuerte|obsesi[oó]n|pegan en la cara|ya vas tarde)/i; for (const i of FEED) assert.ok(!TOX.test(i.title + ' ' + i.body), i.id);
  assert.equal(new Set(FEED.map((i) => i.id)).size, FEED.length);
});
console.log(fails ? `\n${fails} FALLOS (feed)` : '\nTodas las pruebas del feed pasan');
