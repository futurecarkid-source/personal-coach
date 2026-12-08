// Hoja de contactos (solo desarrollo; no entra al build). Filas = ejercicios; columnas = 4 cuadros + 3 vistas.
import * as T from '../src/skeleton/templates';
import { fitCam, renderFrame, VIEW_YAW } from '../src/viewer2d/render';
import type { PoseScript } from '../src/skeleton/pose';

const scripts: [string, PoseScript][] = [
  ['Saltos de tijera', T.jumpingJack()], ['Sentadilla', T.squat()], ['Zancada inversa', T.reverseLunge()],
  ['Plancha frontal', T.plankFront()], ['Slalom con balón', T.dribbleSlalom()], ['Pase a la pared', T.wallPass()],
];
const params = new URLSearchParams(location.search);
const only = params.get('only');
const CW = 330, CH = 400, COLS = 7;
const rows = scripts.filter(([n]) => !only || n.toLowerCase().includes(only.toLowerCase()));
const canvas = document.getElementById('c') as HTMLCanvasElement;
canvas.width = CW * COLS; canvas.height = CH * rows.length;
const ctx = canvas.getContext('2d')!;
const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
bg.addColorStop(0, '#040919'); bg.addColorStop(1, '#0B1B45');
ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);

rows.forEach(([name, s], r) => {
  const cells: { u: number; yaw: number; label: string }[] = [
    ...[0, 0.25, 0.5, 0.75].map((u) => ({ u, yaw: VIEW_YAW[s.camera], label: `${name} · u=${u}` })),
    ...(['front', 'side', 'threeQuarter'] as const).map((v) => ({ u: 0.5, yaw: VIEW_YAW[v], label: `vista ${v}` })),
  ];
  cells.forEach((c, i) => {
    ctx.save();
    ctx.translate(i * CW, r * CH);
    ctx.beginPath(); ctx.rect(0, 0, CW, CH); ctx.clip();
    ctx.strokeStyle = 'rgba(143,168,247,.18)'; ctx.strokeRect(0.5, 0.5, CW - 1, CH - 1);
    const cam = fitCam(s, c.yaw, CW, CH)(c.u);
    renderFrame(ctx, s, c.u, cam);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '13px system-ui'; ctx.fillText(c.label, 10, 20);
    ctx.restore();
  });
});
(window as unknown as { __done: boolean }).__done = true;
