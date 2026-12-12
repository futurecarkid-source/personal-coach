// Utilidades de interfaz. Todo texto de usuario/datos entra por textContent (nunca innerHTML) para evitar XSS.
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn); else if (k === 'html') el.innerHTML = v; else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v); else if (k in el && k !== 'list') try { el[k] = v; } catch { el.setAttribute(k, v); } else el.setAttribute(k, v); }
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(String(kid))); }
  return el;
}
export const iso = (d = new Date()) => d.toLocaleDateString('sv-SE'); // fecha local AAAA-MM-DD
export const fmtDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(s + 'T12:00:00').toLocaleDateString('es', o);
export const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let tt; export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }
export function sheet(build, { onClose } = {}) {
  const bg = h('div', { class: 'sheet-bg', on: { click: (e) => { if (e.target === bg) close(); } } }); const box = h('div', { class: 'sheet' }, h('div', { class: 'grab' }));
  const close = () => { bg.remove(); onClose && onClose(); }; box.append(build(close)); bg.append(box); $('#sheets').append(bg); return close;
}
export const ring = (pct, size = 120, stroke = 11, color = '#FF7A1A') => { const r = (size - stroke) / 2, c = 2 * Math.PI * r; return h('div', { class: 'ring', style: { width: size + 'px', height: size + 'px' }, html: `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="${stroke}"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, Math.max(0, pct)))}"/></svg>` }); };
export const setRing = (el, pct) => { const a = el.querySelector('.arc'); const c = +a.getAttribute('stroke-dasharray'); a.setAttribute('stroke-dashoffset', c * (1 - Math.min(1, Math.max(0, pct)))); };
export const PILLAR = { tecnico: ['Técnica', '⚽'], tactico: ['Táctica', '🧠'], fisico: ['Físico', '⚡'], mental: ['Mente', '🧘'], prep: ['Calentar', '🔥'], rec: ['Recuperar', '🌿'], test: ['Prueba', '📏'] };
export const pillTag = (p) => h('span', { class: 'pill ' + p }, (PILLAR[p] || [p])[0]);
const ICONS = { hoy: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', lib: '<path d="M4 5h6a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4zM20 5h-6a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h7z"/>', feed: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>', yo: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>' };
export const icon = (k) => h('span', { html: `<svg viewBox="0 0 24 24">${ICONS[k]}</svg>` });
