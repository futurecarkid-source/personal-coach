import fs from 'fs';
import { MOTION_IDS } from '../../art/motion_ids.js';
const d = JSON.parse(fs.readFileSync(new URL('../videos.json', import.meta.url)));
const re = /^[\w-]{11}$/; const seenF = new Set(); const seenE = new Set(); let bad = 0;
const chk = v => { if (!re.test(v.vid) || !(v.sec > 0) || !v.title || !v.author) { bad++; console.log('bad', v); } };
for (const [k, a] of Object.entries(d.exercise)) { if (!(k in MOTION_IDS) || a.length > 3) bad++; a.forEach(v => { chk(v); if (seenE.has(v.vid)) { bad++; console.log('dupE', v.vid); } seenE.add(v.vid); }); }
d.feed.forEach(v => { chk(v); if (seenF.has(v.vid) || seenE.has(v.vid)) { bad++; console.log('dup', v.vid); } seenF.add(v.vid); if (v.tags.length > 4) bad++; });
console.log({ exerciseIds: Object.keys(d.exercise).length, of: Object.keys(MOTION_IDS).length, exVideos: seenE.size, feed: d.feed.length, bad });
console.log('missing', Object.keys(MOTION_IDS).filter(k => !d.exercise[k]).join(','));
console.log('es feed', d.feed.filter(v => v.lang === 'es').length, 'low', d.feed.filter(v => v.mood === 'low').length);
