// Endurecimiento: importación de datos no confiables, firma anti-corrupción, escape HTML y enlaces seguros.
// Nota honesta: es una app local; nadie puede impedir que su dueño edite su propio teléfono. Lo que sí hacemos es que
// los datos manipulados o corruptos NUNCA rompan la app ni salten los límites de seguridad (se re-validan y reconstruyen).
import { ALL as EXERCISES, byId, ALL_TAGS, LADDERS } from './library.js';
import { FEED_ALL as FEED } from './feed.js';
import { createState, generatePlan, makeItem, limits } from './planner.js';
import { verifyPlan } from './verify.js';
import { sanitizeAnswers, isIso } from './sanitize.js';
import { clamp } from './recommender.js';

const BAD = new Set(['__proto__', 'constructor', 'prototype']);
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"'`]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
export const safeSearchUrl = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(q ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 120));
export const embedUrl = (vid) => (/^[\w-]{11}$/.test(String(vid)) ? `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1&playsinline=1` : null);
export const watchUrl = (vid) => (/^[\w-]{11}$/.test(String(vid)) ? `https://www.youtube.com/watch?v=${vid}` : null);
export const safeEmbedUrl = (clip) => (clip && /^[\w-]{11}$/.test(clip.vid) && Number.isInteger(clip.start) && Number.isInteger(clip.end) && clip.end > clip.start
  ? `https://www.youtube-nocookie.com/embed/${clip.vid}?start=${clip.start}&end=${clip.end}&rel=0&modestbranding=1&playsinline=1` : null);
// cyrb53: huella rápida para detectar corrupción accidental (no es criptografía).
export function fingerprint(str, seed = 0) { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
const stable = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
export const seal = (state) => { const { _sig, ...rest } = state; return JSON.stringify({ ...rest, _sig: fingerprint(stable(rest), 7) }); };
const numMap = (src, keys, lo, hi) => { const out = {}; if (!src || typeof src !== 'object') return out; for (const k of Object.keys(src)) { if (BAD.has(k) || !keys.has(k)) continue; const v = +src[k]; if (Number.isFinite(v)) out[k] = clamp(v, lo, hi); } return out; };
const idSet = new Set(EXERCISES.map((e) => e.id)); const tagSet = new Set([...ALL_TAGS, ...FEED.flatMap((f) => f.tags), 'mentalidad', 'confianza']);
const feedIds = new Set(FEED.map((f) => f.id));
// Reconstruye el estado desde datos no confiables: nunca se confía en flags, límites, ni campos de los ejercicios.
export function importState(text) {
  try { return importStateUnsafe(text); } catch { return { ok: false, error: 'archivo dañado' }; } // nada que venga de fuera puede lanzar excepciones hacia la app
}
function importStateUnsafe(text) {
  if (typeof text !== 'string' || text.length > 2_000_000) return { ok: false, error: 'archivo inválido o demasiado grande' };
  let raw; try { raw = JSON.parse(text, (k, v) => (BAD.has(k) ? undefined : v)); } catch { return { ok: false, error: 'JSON inválido' }; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'estructura inválida' };
  const { _sig, ...rest } = raw; const intact = _sig === fingerprint(stable(rest), 7);
  const s = createState(raw.answers, Number.isInteger(raw.seed) ? raw.seed : 1);
  const m = raw.model && typeof raw.model === 'object' ? raw.model : {};
  s.model.aff = { ...s.model.aff, ...numMap(m.aff, tagSet, -1, 1) };
  s.model.lvl = { ...s.model.lvl, ...numMap(m.lvl, new Set(['tecnico', 'tactico', 'fisico', 'mental']), 1, 5) };
  s.model.seen = numMap(m.seen, idSet, 0, 500); s.model.last = numMap(m.last, idSet, 0, 4000); s.model.skips = numMap(m.skips, idSet, 0, 100); s.model.block = numMap(m.block, idSet, 0, 4000);
  s.model.skill = Object.create(null);
  if (m.skill && typeof m.skill === 'object') for (const f of Object.keys(m.skill)) { if (BAD.has(f) || !LADDERS.has(f)) continue; const k = m.skill[f] || {}; const top = LADDERS.get(f).at(-1).step || 8;
    s.model.skill[f] = { a: clamp(+k.a || 0, 0, 1e4), b: clamp(+k.b || 0, 0, 1e4), step: Number.isFinite(+k.step) ? clamp(Math.round(+k.step), 1, top) : null, last: clamp(Math.round(+k.last) || -1, -1, 4000), n: clamp(+k.n || 0, 0, 1e5) }; }
  s.model.N = clamp(Math.round(+m.N || 0), 0, 1e5);
  s.model.ret = Object.create(null); if (m.ret && typeof m.ret === 'object') for (const f of Object.keys(m.ret).slice(0, 400)) { if (BAD.has(f) || !LADDERS.has(f)) continue; const k = m.ret[f] || {}; s.model.ret[f] = { t: clamp(Math.round(+k.t) || 0, 0, 4000), S: clamp(+k.S || 2.5, 1, 90), n: clamp(Math.round(+k.n) || 0, 0, 500) }; }
  s.model.enj = Object.create(null); if (m.enj && typeof m.enj === 'object') for (const id of Object.keys(m.enj).slice(0, 2000)) { if (BAD.has(id) || !idSet.has(id)) continue; const k = m.enj[id] || {}; s.model.enj[id] = { a: clamp(+k.a || 0, 0, 50), b: clamp(+k.b || 0, 0, 50) }; }
  s.model.rpeBias = clamp(+m.rpeBias || 0, -4, 4); s.model.rpeN = clamp(Math.round(+m.rpeN) || 0, 0, 1000);
  if (raw.profile?.flags?.growthSpurt === true) s.profile.flags.growthSpurt = true; // estirón medido con la estatura: solo puede hacer el plan MÁS conservador
  const isoOr = (d) => (isIso(d) ? d : null);
  if (raw.srs && typeof raw.srs === 'object') { s.srs = {}; for (const id of Object.keys(raw.srs).slice(0, 200)) { if (BAD.has(id) || !/^[\w-]{1,40}$/.test(id)) continue; const c = raw.srs[id]; const due = isoOr(c?.due); if (!due) continue; s.srs[id] = { ease: clamp(+c.ease || 2.5, 1.3, 3), interval: clamp(Math.round(+c.interval) || 0, 0, 3650), reps: clamp(Math.round(+c.reps) || 0, 0, 1000), due }; } }
  if (Array.isArray(raw.matchLog)) s.matchLog = raw.matchLog.filter((x) => x && isIso(x.date)).slice(-200).map((x) => ({ date: x.date, confBefore: clamp(+x.confBefore || 5, 1, 10), confAfter: clamp(+x.confAfter || 5, 1, 10), enjoyed: clamp(Math.round(+x.enjoyed) || 3, 1, 5), minutes: clamp(+x.minutes || 0, 0, 120), ok: clamp(Math.round(+x.ok) || 0, 0, 50), total: clamp(Math.round(+x.total) || 0, 0, 50) }));
  if (raw.missionsDone && typeof raw.missionsDone === 'object') { s.missionsDone = {}; for (const k of Object.keys(raw.missionsDone).slice(0, 100)) { if (BAD.has(k)) continue; const v = clamp(Math.round(+raw.missionsDone[k]) || 0, 0, 1e4); if (v) s.missionsDone[k.slice(0, 200)] = v; } }
  const cks = raw.checkins && typeof raw.checkins === 'object' ? raw.checkins : {};
  for (const d of Object.keys(cks).filter(isIso).slice(-120)) s.checkins[d] = { energy: clamp(+cks[d]?.energy || 3, 1, 5), sleep: clamp(+cks[d]?.sleep || 8, 0, 14), mood: clamp(+cks[d]?.mood || 3, 1, 5), anxiety: clamp(+cks[d]?.anxiety || 0, 0, 10), pain: clamp(+cks[d]?.pain || 0, 0, 10) };
  s.history = (Array.isArray(raw.history) ? raw.history : []).filter((h) => h && isIso(h.date)).slice(-800).map((h) => ({ date: h.date, type: String(h.type).slice(0, 8), load: clamp(+h.load || 0, 0, 2000), minutes: clamp(+h.minutes || 0, 0, 200) }));
  s.matches = (Array.isArray(raw.matches) ? raw.matches : []).filter((x) => x && isIso(x.date)).slice(0, 60).map((x) => ({ date: x.date, kind: x.kind === 'prueba' ? 'prueba' : 'partido' }));
  const xp = clamp(Math.round(+raw.progress?.xp || 0), 0, 1e7); s.progress.xp = xp; s.progress.pb = numMap(raw.progress?.pb, idSet, 0, 1e4);
  if (raw.plan && isIso(raw.plan.startDate)) {
    const gw = clamp(raw.plan.weeks?.length || s.profile.preseasonWeeks, 1, 24);
    generatePlan(s, { startDate: raw.plan.startDate, weeks: gw }); // el plan se REGENERA con las reglas actuales
    const done = new Set((raw.plan.weeks || []).flatMap((w) => (w?.days || []).filter((d) => d?.session?.done === true && isIso(d.date)).map((d) => d.date)));
    for (const d of s.plan.weeks.flatMap((w) => w.days)) if (d.session && done.has(d.date)) d.session.done = true;
  }
  const v = s.plan ? verifyPlan(s) : { ok: true, errors: [] }; s.verify = v;
  return { ok: true, intact, state: s, notes: [...s.issues, ...(intact ? [] : ['firma distinta: datos editados o dañados; se re-validaron y limitaron'])] };
}
export function validClipItem(it) { return it && Object.hasOwn(byId, it.id) && it.sets >= 1 && it.sets <= 10; }
