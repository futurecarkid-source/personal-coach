// Voz en español (SpeechSynthesis) y pitidos de cuenta atrás (WebAudio). Todo opcional y a prueba de fallos.
let mode = 'guia', on = true, rate = 1.02, voice = null, ac = null;
const pick = () => { const vs = speechSynthesis.getVoices?.() || []; voice = vs.find((v) => /^es[-_](CO|MX|US|419)/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang)) || null; };
if ('speechSynthesis' in window) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const voice_ = { get mode() { return mode; }, setMode(m) { mode = ['guia', 'full', 'beeps', 'off'].includes(m) ? m : 'guia'; on = mode !== 'off'; if (!on) this.cancel(); }, get on() { return on; }, set(v) { on = !!v; if (!on) this.cancel(); }, setRate(r) { rate = Math.min(1.3, Math.max(0.8, +r || 1)); },
  say(text) { if (!on || mode === 'beeps' || !('speechSynthesis' in window) || !text) return; const u = new SpeechSynthesisUtterance(String(text).slice(0, 240)); u.lang = voice?.lang || 'es-ES'; if (voice) u.voice = voice; u.rate = rate; u.pitch = 1; speechSynthesis.speak(u); },
  cancel() { try { speechSynthesis.cancel(); } catch { /* sin voz */ } },
  beep(freq = 880, ms = 90) { if (!on) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq; g.gain.value = 0.07; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000); } catch { /* sin audio */ } } };
