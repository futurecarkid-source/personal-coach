// Dibuja un cuadro de un PoseScript en un canvas 2D (encuadre automático).
import { v3, type Vec3 } from '../skeleton/math';
import { compile, type PoseScript } from '../skeleton/pose';
import { resolveBody, type BodyState } from '../skeleton/skeleton';
import { drawFigure, PALETTE_DEFAULT, type Cam, type Palette } from './figure';

export const VIEW_YAW = { front: 0, side: 90, threeQuarter: 38, top: 0 } as const;

function keyPoints(b: BodyState): Vec3[] {
  return [b.head.pos, [b.head.pos[0], b.head.pos[1] + 0.2, b.head.pos[2]], b.neck.pos, b.hips.pos, b.handL.pos, b.handR.pos, b.handTip.L, b.handTip.R,
    b.footL.pos, b.footR.pos, b.soles.L.toe, b.soles.R.toe, b.soles.L.heel, b.soles.R.heel, b.lowerLegL.pos, b.lowerLegR.pos, b.lowerArmL.pos, b.lowerArmR.pos];
}

export function bodyAt(script: PoseScript, u: number): { body: BodyState; ball?: Vec3 } {
  const fr = compile(script)(u);
  const body = resolveBody(fr.pose, fr.root);
  return fr.ball ? { body, ball: fr.ball } : { body };
}

export function fitCam(script: PoseScript, yawDeg: number, w: number, h: number): (u: number) => Cam {
  const pitch = 8;
  const frame = compile(script);
  const path = script.rootMode === 'path';
  const base: Cam = { yawDeg, pitchDeg: pitch, scale: 1, ox: 0, oy: 0, follow: [0, 0, 0] };
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const N = 24;
  const proj = (p: Vec3, follow: Vec3) => {
    const c = Math.cos((yawDeg * Math.PI) / 180), s = Math.sin((yawDeg * Math.PI) / 180);
    const q = v3.sub(p, follow);
    const x = q[0] * c + q[2] * s, d = -q[0] * s + q[2] * c;
    const cp = Math.cos((pitch * Math.PI) / 180), sp = Math.sin((pitch * Math.PI) / 180);
    return [x, -(q[1] * cp - d * sp)] as const;
  };
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const fr = frame(u);
    const b = resolveBody(fr.pose, fr.root);
    const follow: Vec3 = path ? [0, 0, b.hips.pos[2]] : [0, 0, 0];
    const pts = [...keyPoints(b), [b.hips.pos[0], 0, b.hips.pos[2]] as Vec3];
    const bodyPts = [...pts];
    if (fr.ball && Math.hypot(fr.ball[0] - b.hips.pos[0], fr.ball[2] - b.hips.pos[2]) < 1.0) pts.push(fr.ball);
    void bodyPts;
    for (const p of pts) { const [x, y] = proj(p, follow); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  for (const pr of script.props ?? []) if (!path && pr.type !== 'wall' && pr.type !== 'goal') { const [x, y] = proj(pr.pos, [0, 0, 0]); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y - (pr.size?.[1] ?? 0.3)); maxY = Math.max(maxY, y); }
  if (path) { minX -= 0.5; maxX += 0.8; }
  if (script.trail && !path) { maxX += 0.55; }
  const bw = maxX - minX, bh = maxY - minY;
  const scale = Math.min((w * 0.9) / bw, (h * 0.8) / bh);
  const ox = w / 2 - ((minX + maxX) / 2) * scale, oy = h * 0.52 - ((minY + maxY) / 2) * scale;
  return (u: number) => {
    const fr = frame(u);
    const hp = resolveBody(fr.pose, fr.root).hips.pos;
    return { ...base, scale, ox, oy, follow: path ? [0, 0, hp[2]] : [0, 0, 0] };
  };
}

export function renderFrame(ctx: CanvasRenderingContext2D, script: PoseScript, u: number, cam: Cam, palette: Palette = PALETTE_DEFAULT) {
  const { body, ball } = bodyAt(script, u);
  const path = script.rootMode === 'path';
  let trail: Vec3[] | undefined;
  if (script.trail && !path) {
    trail = [];
    for (let i = 0; i <= 20; i++) {
      const uu = (i / 20) * 0.5;
      const t = bodyAt(script, uu);
      const pick = script.trail === 'ball' ? t.ball : script.trail === 'hips' ? t.body.hips.pos : script.trail === 'handL' ? t.body.handTip.L : script.trail === 'handR' ? t.body.handTip.R : script.trail === 'footL' ? t.body.footL.pos : script.trail === 'footR' ? t.body.footR.pos : t.body.head.pos;
      if (pick) trail.push(pick);
    }
  }
  const props = (script.props ?? []).flatMap((p) => {
    if (!path || p.type !== 'cone') return [p];
    const hp = bodyAt(script, u).body.hips.pos[2];
    return [-2, -1, 0, 1, 2].map((k) => ({ ...p, pos: [p.pos[0], p.pos[1], p.pos[2] + k * 2.8 + Math.round((hp - p.pos[2]) / 2.8) * 2.8] as Vec3 }));
  });
  drawFigure(ctx, body, cam, { palette, props, ...(ball ? { ball } : {}), ...(trail ? { trail } : {}) });
}
