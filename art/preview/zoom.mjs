import { sheet, POSES } from './render.mjs';
const names = (process.argv[2] || 'de_pie,trote,patada,sentadilla').split(',');
const sub = Object.fromEntries(names.map((n) => [n, POSES[n]]));
await sheet(sub, process.argv[3] || '/tmp/claude-0/s/565772379342/scratchpad/zoom.png', 2, {});
