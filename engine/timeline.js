// Línea de tiempo de una sesión para el temporizador y la VOZ ("5, 4, 3, 2, 1", "mitad", "siguiente ejercicio…").
// Cada segmento: { kind:'intro'|'work'|'rest'|'move'|'outro', exId, set, of, dur, manual?, say:[{at, text}] }  (at = segundo dentro del segmento; negativo = antes del final)
const SEC_PER_REP = 3;
export function parseWork(it) {
  if (it.work) return it.work.mode === 'time' ? { sec: it.work.sec, manual: false, half: true } : { sec: Math.max(8, Math.round(it.work.reps * (it.work.perSide ? 2 : 1) * SEC_PER_REP)), manual: true, reps: it.work.reps, perSide: !!it.work.perSide, half: !!it.work.perSide };
  const r = String(it.reps || ''); const m = r.match(/(\d+)\s*(min|s)\b/i);
  if (m) return { sec: m[2].toLowerCase() === 'min' ? +m[1] * 60 : +m[1], manual: false, half: /por (lado|pie|pierna)/i.test(r) };
  const n = (r.match(/(\d+)/) || [])[1]; return { sec: Math.max(15, (n ? +n : 8) * SEC_PER_REP * (/por (lado|pie|pierna)/i.test(r) ? 2 : 1)), manual: true, reps: n ? +n : null, perSide: /por (lado|pie|pierna)/i.test(r), half: /por (lado|pie|pierna)/i.test(r) };
}
const countdown = (n = 5) => Array.from({ length: n }, (_, i) => ({ at: -(n - i), text: String(n - i) }));
export function buildTimeline(session, { restDefault = 20, moveSec = 10 } = {}) {
  const segs = []; const items = session.items || [];
  segs.push({ kind: 'intro', dur: 8, say: [{ at: 0, text: `${session.title}. Hoy son ${items.length} ejercicios, unos ${session.minutes} minutos. Respira y vamos.` }] });
  items.forEach((it, i) => {
    const w = parseWork(it); const sets = it.sets || 1; const rest = Math.max(0, it.rest ?? (it.rpe >= 7 ? 40 : restDefault)); const first = (it.steps && it.steps[0]) || it.how || '';
    segs.push({ kind: 'move', exId: it.id, dur: moveSec, say: [{ at: 0, text: `Ejercicio ${i + 1} de ${items.length}: ${it.name}. ${first}` }, ...countdown(3)] });
    for (let s = 1; s <= sets; s++) {
      const say = [{ at: 0, text: sets > 1 ? `Serie ${s} de ${sets}. ¡Ya!` : '¡Ya!' }];
      if (w.sec >= 20) say.push({ at: Math.round(w.sec / 2), text: w.half && w.perSide ? 'Cambia de lado' : 'Vas por la mitad. Sigue así.' });
      if (w.sec >= 15 && !w.manual) say.push(...countdown(5), { at: -0.1, text: 'Tiempo' });
      if (w.manual) say.push({ at: -3, text: 'Cuando termines, toca listo.' });
      segs.push({ kind: 'work', exId: it.id, set: s, of: sets, dur: w.sec, manual: w.manual, reps: w.reps ?? null, say });
      if (s < sets && rest > 0) segs.push({ kind: 'rest', exId: it.id, set: s, dur: rest, say: [{ at: 0, text: `Descansa ${rest} segundos.` }, ...(rest >= 10 ? countdown(5).map((c, k) => (k === 0 ? { at: c.at, text: 'Prepárate. 5' } : c)) : [])] });
    }
    if (i < items.length - 1) segs.push({ kind: 'rest', exId: it.id, dur: Math.max(10, rest), say: [{ at: 0, text: `Bien. Siguiente ejercicio: ${items[i + 1].name}.` }, ...countdown(3)] });
  });
  segs.push({ kind: 'outro', dur: 6, say: [{ at: 0, text: 'Sesión terminada. ¡Buen trabajo! Cuéntame cómo te fue.' }] });
  return { segments: segs, totalSeconds: segs.reduce((s, x) => s + x.dur, 0) };
}
// Expande a eventos absolutos para un motor de voz simple: [{t, text}] en segundos desde el inicio.
export function voiceEvents(timeline) { const ev = []; let t = 0; for (const s of timeline.segments) { for (const c of s.say) ev.push({ t: +(t + (c.at >= 0 ? c.at : s.dur + c.at)).toFixed(2), text: c.text, seg: timeline.segments.indexOf(s) }); t += s.dur; } return ev.sort((a, b) => a.t - b.t); }
