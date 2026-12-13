// Música mientras entrenas: reproductor embebido de Spotify (la voz de Yo+ suena encima y solo dice lo mínimo).
import { h, sheet, toast } from './ui.js';
const KEY = 'yomas.music';
const RE = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(playlist|album|track|artist|show)\/([A-Za-z0-9]{10,30})(?:[?#].*)?$/;
export const parseSpotify = (u) => { const m = RE.exec(String(u || '').trim()); return m ? { kind: m[1], id: m[2] } : null; };
export const embedSrc = (p) => `https://open.spotify.com/embed/${p.kind}/${p.id}?utm_source=generator&theme=0`;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
let host = null; // el iframe vive fuera del reproductor para no cortar la música al cambiar de ejercicio
function mount(p) { if (!host) { host = h('div', { style: { position: 'fixed', left: '12px', right: '12px', bottom: '12px', zIndex: 80, borderRadius: '16px', overflow: 'hidden', display: 'none' } }); document.body.append(host); }
  host.replaceChildren(); if (!p) return; const f = h('iframe', { src: embedSrc(p), width: '100%', height: p.kind === 'track' ? '80' : '152', allow: 'autoplay; encrypted-media', loading: 'lazy', style: { border: '0', display: 'block' }, title: 'Spotify' }); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin'); host.append(f); }
export function musicSheet() {
  const cur = load(); const inp = h('input', { type: 'url', placeholder: 'Pega un link de Spotify (playlist, álbum, canción)', value: cur ? `https://open.spotify.com/${cur.kind}/${cur.id}` : '' });
  sheet((close) => h('div', {}, h('h2', {}, '🎵 Música'), h('p', { class: 'small mut' }, 'Pega el link de tu playlist de Spotify. Yo+ solo dice "3, 2, 1", el siguiente ejercicio y frases cortas, así que la música se escucha.'), inp, h('div', { style: { height: '10px' } }),
    h('div', { class: 'row wrap' }, h('button', { class: 'btn pri sp', on: { click: () => { const p = parseSpotify(inp.value); if (!p) return toast('Ese link no es de Spotify'); localStorage.setItem(KEY, JSON.stringify(p)); mount(p); host.style.display = 'block'; host.style.bottom = '12px'; toast('Listo: dale play abajo ▶'); close(); } } }, 'Usar'), cur ? h('button', { class: 'btn sp', on: { click: () => { localStorage.removeItem(KEY); mount(null); host && (host.style.display = 'none'); close(); } } }, 'Quitar') : null),
    h('p', { class: 'small mut', style: { marginTop: '14px' } }, 'Con cuenta de Spotify iniciada suena completa; sin cuenta, 30 segundos. También puedes abrir la app de Spotify, poner tu música y volver: Yo+ no la interrumpe.'), h('a', { class: 'small', style: { color: '#FF9A4D' }, href: 'https://open.spotify.com/search/entrenamiento', target: '_blank', rel: 'noopener noreferrer' }, 'Buscar playlists de entrenamiento')));
}
export function restoreMusic() { const p = load(); if (p) { mount(p); host.style.display = 'none'; } }
export function showMusic(v) { if (host && load()) host.style.display = v ? 'block' : 'none'; }
