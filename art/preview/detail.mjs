import { sheet, POSES } from './render.mjs';
const vb = process.argv[3] || '190 120 120 90';
await sheet({ a: POSES[process.argv[2] || 'de_pie'] }, '/tmp/claude-0/s/565772379342/scratchpad/detail.png', 1, { viewBox: vb, width: 480, dsf: 4 });
