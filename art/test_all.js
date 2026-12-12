import assert from 'node:assert/strict';
import { MOTIONS, missingMotions, renderMotionFrame } from './motions.js';
import { ALL } from '../engine/library.js';
assert.deepEqual(missingMotions(), []);
for (const [id, m] of Object.entries(MOTIONS)) for (const t of [0, 0.25, 0.5, 0.75, 0.99]) { const svg = renderMotionFrame(m, t, {}); assert.ok(svg.startsWith('<svg') && !/NaN|undefined|Infinity/.test(svg), `${id}@${t}`); }
for (const e of ALL) assert.ok(MOTIONS[e.motion], `${e.id} sin motion ${e.motion}`);
console.log('✔ 90 animaciones renderizan sin NaN; los', ALL.length, 'ejercicios tienen animación');
