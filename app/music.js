// Música mientras entrenas: reproductor embebido de Spotify (la voz de Yo+ suena encima y solo dice lo mínimo).
import { h, ic, sheet, toast } from './ui.js';
const KEY = 'yomas.music';
const RE = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(playlist|album|track|artist|show)\/([A-Za-z0-9]{10,30})(?:[?#].*)?$/;
export const parseSpotify = (u) => { const m = RE.exec(String(u || '').trim()); return m ? { kind: m[1], id: m[2] } : null; };
export const embedSrc = (p) => `https://open.spotify.com/embed/${p.kind}/${p.id}?utm_source=generator&theme=0`;
const load = () => { try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); return p && typeof p.id === 'string' && /^[A-Za-z0-9]{10,30}$/.test(p.id) && ['playlist', 'album', 'track', 'artist', 'show'].includes(p.kind) ? p : null; } catch { return null; } };
const sizeVar = (on) => document.body.style.setProperty('--music-h', on ? (host?.firstChild?.getAttribute('height') | 0) + 22 + 'px' : '0px');
let host = null; // el iframe vive fuera del reproductor para no cortar la música al cambiar de ejercicio
function mount(p) { if (!host) { host = h('div', { style: { position: 'fixed', left: '12px', right: '12px', bottom: '12px', zIndex: 80, borderRadius: '16px', overflow: 'hidden', display: 'none' } }); document.body.append(host); }
  host.replaceChildren(); if (!p) return; const f = h('iframe', { src: embedSrc(p), width: '100%', height: p.kind === 'track' ? '80' : '152', allow: 'autoplay; encrypted-media', loading: 'lazy', style: { border: '0', display: 'block' }, title: 'Spotify' }); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin'); host.append(f); }
export function musicSheet() {
  const cur = load(); const inp = h('input', { type: 'url', placeholder: 'Link de Spotify', value: cur ? `https://open.spotify.com/${cur.kind}/${cur.id}` : '' });
  sheet((close) => h('div', {}, h('h2', {}, 'Música'), h('p', { class: 'small mut' }, 'Pega un link de Spotify.'), inp, h('div', { style: { height: '10px' } }),
    h('div', { class: 'row wrap' }, h('button', { class: 'btn pri sp', on: { click: () => { const p = parseSpotify(inp.value); if (!p) return toast('Ese link no es de Spotify'); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { toast('No pude guardar la música'); } mount(p); const inPlayer = !!document.querySelector('.player'); showMusic(inPlayer); toast(inPlayer ? 'Listo: dale play en el reproductor de abajo' : 'Listo: sonará cuando empieces tu sesión'); close(); } } }, 'Usar'), cur ? h('button', { class: 'btn sp', on: { click: () => { try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } mount(null); sizeVar(false); host && (host.style.display = 'none'); close(); } } }, 'Quitar') : null),
    h('p', { class: 'small mut', style: { marginTop: '14px' } }, 'Con tu cuenta suena completa. También puedes usar la app de Spotify aparte.'), h('a', { class: 'small lnk', style: { color: '#FF9A4D' }, href: 'https://open.spotify.com/search/entrenamiento', target: '_blank', rel: 'noopener noreferrer' }, 'Buscar playlists')));
}
export function restoreMusic() { const p = load(); if (p) { mount(p); host.style.display = 'none'; } }
export function showMusic(v) { if (!host) return; const on = !!v && !!load(); host.style.display = on ? 'block' : 'none'; sizeVar(on); }
