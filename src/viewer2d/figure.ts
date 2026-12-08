// Piel A: figura ilustrada 2D (canvas). Siluetas de ancho variable (no cilindros), 3 tonos planos.
import { DEG, qRot, qSlerp, v3, type Quat, type Vec3 } from '../skeleton/math';
import { BODY, type BodyState, type Joint } from '../skeleton/skeleton';

export type Palette = {
  skin: [string, string, string]; // base, sombra, luz
  shirt: [string, string, string];
  shorts: [string, string, string];
  boots: [string, string, string];
  hair: string; gold: string; arrow: string; ball: [string, string];
};
export const PALETTE_DEFAULT: Palette = {
  skin: ['#C98F63', '#A26A45', '#DDA67C'],
  shirt: ['#16307A', '#0C1D52', '#2447A8'],
  shorts: ['#EEF1F8', '#C3CADF', '#FFFFFF'],
  boots: ['#0E1838', '#070D22', '#26356B'],
  hair: '#1B1511', gold: '#F2C230', arrow: 'rgba(75,115,240,0.55)', ball: ['#F7F8FC', '#5A6A93'],
};
export const SKIN_TONES: [string, string, string][] = [
  ['#F0C9A4', '#D2A47E', '#F8DAC0'], ['#DDA77B', '#B98259', '#EBBE98'],
  ['#C98F63', '#A26A45', '#DDA67C'], ['#8D5A3B', '#6B3F26', '#A67150'],
];

export type Cam = { yawDeg: number; pitchDeg: number; scale: number; ox: number; oy: number; follow: Vec3 };

type P2 = [number, number];
function mk(cam: Cam) {
  const cy = Math.cos(cam.yawDeg * DEG), sy = Math.sin(cam.yawDeg * DEG);
  const cp = Math.cos(cam.pitchDeg * DEG), sp = Math.sin(cam.pitchDeg * DEG);
  const dirv = (v: Vec3): { x: number; y: number; d: number } => {
    const x = v[0] * cy + v[2] * sy;
    const d = -v[0] * sy + v[2] * cy;
    return { x: x * cam.scale, y: -(v[1] * cp - d * sp) * cam.scale, d };
  };
  const proj = (p: Vec3): { x: number; y: number; d: number } => {
    const q = dirv(v3.sub(p, cam.follow));
    return { x: cam.ox + q.x, y: cam.oy + q.y, d: q.d };
  };
  return { proj, dirv };
}
type Mk = ReturnType<typeof mk>;


type Sample = { P: Vec3; L: Vec3; A: Vec3; a: number; bF: number; bB: number };
type Prof = [number, number, number, number][]; // t, a, bF, bB
function prof(p: Prof, t: number): [number, number, number] {
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]!, b = p[i + 1]!;
    if (t <= b[0]) {
      const s = (t - a[0]) / (b[0] - a[0] || 1), k = s * s * (3 - 2 * s);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
  }
  const l = p[p.length - 1]!;
  return [l[1], l[2], l[3]];
}
export const PROF = {
  // [t, semiancho lateral, fondo adelante, fondo atrás] en metros. Perfil atlético (no culturista).
  thigh: [[0, .118, .112, .118], [.2, .122, .124, .114], [.5, .108, .118, .09], [.82, .074, .076, .07], [1, .06, .058, .058]] as Prof,
  shin: [[0, .06, .058, .058], [.18, .072, .06, .086], [.38, .072, .056, .09], [.68, .05, .042, .056], [1, .036, .036, .038]] as Prof,
  upperArm: [[0, .082, .08, .076], [.16, .084, .082, .074], [.45, .066, .072, .064], [.85, .048, .048, .046], [1, .043, .043, .043]] as Prof,
  foreArm: [[0, .048, .048, .047], [.22, .057, .058, .05], [.7, .04, .038, .036], [1, .031, .029, .029]] as Prof,
  hand: [[0, .034, .022, .022], [.5, .039, .026, .026], [1, .026, .02, .02]] as Prof,
  torso: [[0, .17, .108, .12], [.12, .172, .108, .122], [.28, .152, .094, .09], [.5, .178, .11, .094], [.72, .206, .135, .1], [.86, .218, .124, .096], [.95, .19, .09, .085], [1, .1, .066, .066]] as Prof,
  neck: [[0, .068, .064, .062], [1, .056, .052, .054]] as Prof,
  boot: [[0, .04, .034, .034], [.3, .046, .05, .034], [.75, .048, .03, .03], [1, .034, .024, .024]] as Prof,
};

function lim(j0: Joint, p1: Vec3, pr: Prof, n: number, t0 = 0, t1 = 1, k = 1): Sample[] {
  const L = qRot(j0.rot, [1, 0, 0]), A = qRot(j0.rot, [0, 0, 1]);
  return Array.from({ length: n }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / (n - 1);
    const [a, bF, bB] = prof(pr, t);
    return { P: v3.lerp(j0.pos, p1, t), L, A, a: a * k, bF: bF * k, bB: bB * k };
  });
}

function torsoSamples(b: BodyState, n = 14, s0 = 0, s1 = 1, k = 1): Sample[] {
  const pts = [b.hips.pos, b.spine.pos, b.chest.pos, b.neck.pos];
  const cr = (t: number): Vec3 => {
    const seg = Math.min(2, Math.floor(t * 3)), u = t * 3 - seg;
    const p0 = pts[Math.max(seg - 1, 0)]!, p1 = pts[seg]!, p2 = pts[seg + 1]!, p3 = pts[Math.min(seg + 2, 3)]!;
    const f = (a: number, bb: number, c: number, d: number) =>
      0.5 * (2 * bb + (-a + c) * u + (2 * a - 5 * bb + 4 * c - d) * u * u + (-a + 3 * bb - 3 * c + d) * u * u * u);
    return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])];
  };
  const rotAt = (t: number): Quat => {
    const rs = [b.hips.rot, b.spine.rot, b.chest.rot, b.chest.rot];
    const seg = Math.min(2, Math.floor(t * 3)), u = t * 3 - seg;
    return qSlerp(rs[seg]!, rs[seg + 1]!, u);
  };
  return Array.from({ length: n }, (_, i) => {
    const s = s0 + ((s1 - s0) * i) / (n - 1);
    const r = rotAt(s);
    const [a, bF, bB] = prof(PROF.torso, s);
    return { P: cr(s), L: qRot(r, [1, 0, 0]), A: qRot(r, [0, 0, 1]), a: a * k, bF: bF * k, bB: bB * k };
  });
}

function smoothClosed(ctx: CanvasRenderingContext2D, pts: P2[]) {
  const n = pts.length;
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]!, p1 = pts[i]!, p2 = pts[(i + 1) % n]!, p3 = pts[(i + 2) % n]!;
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

const LIGHT: P2 = [-0.62, -0.78]; // luz arriba-izquierda (en pantalla)

type Tone = [string, string, string];
function drawTube(ctx: CanvasRenderingContext2D, m: Mk, S: Sample[], tone: Tone, opt: { capStart?: boolean; capEnd?: boolean; stroke?: boolean } = {}) {
  const pr = S.map((s) => m.proj(s.P));
  const first = pr[0]!, last = pr[pr.length - 1]!;
  let od: P2 = [last.x - first.x, last.y - first.y];
  if (Math.hypot(...od) < 1e-3) od = [0, 1];
  let flip = 1;
  {
    const pp: P2 = [-od[1], od[0]];
    flip = pp[0] * LIGHT[0] + pp[1] * LIGHT[1] >= 0 ? 1 : -1;
  }
  const L: P2[] = [], R: P2[] = [], C: P2[] = [], E: number[] = [], Sh: number[] = [];
  let prevPerp: P2 = [1, 0];
  S.forEach((s, i) => {
    const a = pr[Math.max(i - 1, 0)]!, b = pr[Math.min(i + 1, pr.length - 1)]!;
    let t: P2 = [b.x - a.x, b.y - a.y];
    const tl = Math.hypot(...t);
    let perp: P2;
    if (tl < 1e-3) perp = prevPerp; else { t = [t[0] / tl, t[1] / tl]; perp = [-t[1] * flip, t[0] * flip]; }
    prevPerp = perp;
    const dl = m.dirv(s.L), da = m.dirv(s.A);
    const pL = perp[0] * dl.x + perp[1] * dl.y, pA = perp[0] * da.x + perp[1] * da.y;
    const bm = (s.bF + s.bB) / 2;
    const ext = Math.hypot(s.a * pL, bm * pA);
    const shift = ((s.bF - s.bB) / 2) * pA;
    const p = pr[i]!;
    E.push(ext); Sh.push(shift);
    C.push([p.x, p.y]);
    L.push([p.x + perp[0] * (shift + ext), p.y + perp[1] * (shift + ext)]);
    R.push([p.x + perp[0] * (shift - ext), p.y + perp[1] * (shift - ext)]);
  });
  const n = S.length;
  const tEnd: P2 = [last.x - pr[n - 2]!.x, last.y - pr[n - 2]!.y];
  const tStart: P2 = [first.x - pr[1]!.x, first.y - pr[1]!.y];
  const nz = (v: P2): P2 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; };
  const te = nz(tEnd), ts = nz(tStart);
  const cap = (i: number, dir: P2, on: boolean): P2[] =>
    on ? [[C[i]![0] + dir[0] * E[i]! * 0.95, C[i]![1] + dir[1] * E[i]! * 0.95]] : [];
  const outline: P2[] = [...L];
  outline.push(...cap(n - 1, te, opt.capEnd !== false));
  outline.push(...[...R].reverse());
  outline.push(...cap(0, ts, opt.capStart !== false));

  ctx.save();
  ctx.beginPath(); smoothClosed(ctx, outline);
  ctx.fillStyle = tone[0]; ctx.fill();
  ctx.clip();
  // banda de luz (lado +perp) y de sombra (lado -perp)
  const band = (k0: number, k1: number, color: string) => {
    ctx.beginPath();
    const A: P2[] = [], B: P2[] = [];
    S.forEach((_, i) => {
      const c = C[i]!, l = L[i]!, e = E[i]!, sh = Sh[i]!;
      const dx = (l[0] - c[0]) / ((sh + e) || 1), dy = (l[1] - c[1]) / ((sh + e) || 1);
      A.push([c[0] + dx * (sh + e * k0), c[1] + dy * (sh + e * k0)]);
      B.push([c[0] + dx * (sh + e * k1), c[1] + dy * (sh + e * k1)]);
    });
    ctx.moveTo(A[0]![0], A[0]![1]);
    A.forEach((q) => ctx.lineTo(q[0], q[1]));
    [...B].reverse().forEach((q) => ctx.lineTo(q[0], q[1]));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  band(-1.4, -0.28, tone[1]);
  band(0.42, 1.4, tone[2]);
  ctx.restore();
  if (opt.stroke === true) {
    ctx.save(); ctx.beginPath(); smoothClosed(ctx, outline);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(4,9,25,0.32)'; ctx.stroke(); ctx.restore();
  }
}

function disc(ctx: CanvasRenderingContext2D, m: Mk, p: Vec3, r: number, tone: Tone, scale: number) {
  const q = m.proj(p);
  ctx.beginPath(); ctx.arc(q.x, q.y, r * scale, 0, Math.PI * 2); ctx.fillStyle = tone[0]; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.arc(q.x + r * scale * 0.7, q.y + r * scale * 0.8, r * scale * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = tone[1]; ctx.globalAlpha = 0.55; ctx.fill(); ctx.restore();
}

export type DrawOpts = { palette: Palette; ball?: Vec3; props?: { type: string; pos: Vec3; size?: Vec3 }[]; trail?: Vec3[]; airHeight?: number; muscles?: string[] };

export function drawFigure(ctx: CanvasRenderingContext2D, b: BodyState, cam: Cam, o: DrawOpts) {
  const m = mk(cam);
  const pal = o.palette;
  const sc = cam.scale;

  // --- suelo y sombra ---
  const gx = (b.soles.L.heel[0] + b.soles.R.heel[0] + b.soles.L.toe[0] + b.soles.R.toe[0]) / 4;
  const gz = (b.soles.L.heel[2] + b.soles.R.heel[2] + b.soles.L.toe[2] + b.soles.R.toe[2]) / 4;
  const g = m.proj([gx, 0, gz]);
  const lowest = Math.min(b.soles.L.heel[1], b.soles.R.heel[1], b.soles.L.toe[1], b.soles.R.toe[1]);
  const air = Math.max(0, lowest);
  const shR = 0.42 * sc * (1 - Math.min(air, 0.5) * 0.7);
  const grd = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, shR * 2.2);
  grd.addColorStop(0, 'rgba(75,115,240,0.22)'); grd.addColorStop(1, 'rgba(75,115,240,0)');
  ctx.fillStyle = grd; ctx.beginPath(); ctx.ellipse(g.x, g.y, shR * 2.2, shR * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(2,6,22,${0.5 - Math.min(air, 0.5) * 0.5})`;
  ctx.beginPath(); ctx.ellipse(g.x, g.y, shR, shR * Math.max(0.16, Math.sin(Math.max(cam.pitchDeg, 6) * DEG) * 1.9), 0, 0, Math.PI * 2); ctx.fill();

  // --- utilería ---
  for (const p of o.props ?? []) {
    const q = m.proj(p.pos);
    if (p.type === 'cone') {
      ctx.fillStyle = '#FF8A00'; ctx.beginPath(); ctx.moveTo(q.x - 0.07 * sc, q.y); ctx.lineTo(q.x + 0.07 * sc, q.y); ctx.lineTo(q.x, q.y - 0.2 * sc); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(2,6,22,.35)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.09 * sc, 0.025 * sc, 0, 0, 7); ctx.fill();
    } else if (p.type === 'wall') {
      const h = (p.size?.[1] ?? 2.2) * sc, w = (p.size?.[0] ?? 3) * sc;
      const grad = ctx.createLinearGradient(0, q.y - h, 0, q.y);
      grad.addColorStop(0, 'rgba(143,168,247,.10)'); grad.addColorStop(1, 'rgba(143,168,247,.32)');
      ctx.fillStyle = grad; ctx.fillRect(q.x - (cam.yawDeg > 45 ? 0.04 * sc : w / 2), q.y - h, cam.yawDeg > 45 ? 0.08 * sc : w, h);
      ctx.strokeStyle = 'rgba(143,168,247,.55)'; ctx.lineWidth = 2;
      ctx.strokeRect(q.x - (cam.yawDeg > 45 ? 0.04 * sc : w / 2), q.y - h, cam.yawDeg > 45 ? 0.08 * sc : w, h);
    } else if (p.type === 'goal') {
      const w = (p.size?.[0] ?? 3) * sc, h = (p.size?.[1] ?? 2) * sc;
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.strokeRect(q.x - w / 2, q.y - h, w, h);
    }
  }

  // --- flecha de movimiento (trayectoria del punto principal, mitad del ciclo) ---
  const drawTrail = () => {
    const tr = o.trail;
    if (!tr || tr.length < 3) return;
    const pts = tr.map((p) => m.proj(p));
    const off = 0.42 * sc;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = pal.arrow; ctx.fillStyle = pal.arrow; ctx.lineWidth = 0.075 * sc;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x + off, p.y) : ctx.moveTo(p.x + off, p.y))); ctx.stroke();
    const e = pts[pts.length - 1]!, s = pts[pts.length - 2]!;
    const ang = Math.atan2(e.y - s.y, e.x - s.x), hl = 0.22 * sc;
    ctx.beginPath();
    ctx.moveTo(e.x + off + Math.cos(ang) * hl * 0.9, e.y + Math.sin(ang) * hl * 0.9);
    ctx.lineTo(e.x + off + Math.cos(ang + 2.5) * hl, e.y + Math.sin(ang + 2.5) * hl);
    ctx.lineTo(e.x + off + Math.cos(ang - 2.5) * hl, e.y + Math.sin(ang - 2.5) * hl);
    ctx.closePath(); ctx.fill(); ctx.restore();
  };
  drawTrail();

  // --- piezas con profundidad ---
  const dep = (p: Vec3) => m.proj(p).d;
  type Part = { d: number; draw: () => void };
  const parts: Part[] = [];

  const footFrameTube = (side: 'L' | 'R') => {
    const f = side === 'L' ? b.footL : b.footR;
    const so = b.soles[side];
    const up = qRot(f.rot, [0, 1, 0]), L = qRot(f.rot, [1, 0, 0]);
    const heel = v3.add(so.heel, v3.scale(up, 0.035)), toe = v3.add(so.toe, v3.scale(up, 0.03));
    return Array.from({ length: 6 }, (_, i) => {
      const t = i / 5; const [a, bF, bB] = prof(PROF.boot, t);
      return { P: v3.lerp(heel, toe, t), L, A: up, a, bF, bB } as Sample;
    });
  };

  const legPart = (side: 'L' | 'R') => {
    const ul = side === 'L' ? b.upperLegL : b.upperLegR, ll = side === 'L' ? b.lowerLegL : b.lowerLegR;
    const ft = side === 'L' ? b.footL : b.footR;
    parts.push({
      d: (dep(ul.pos) + dep(ft.pos)) / 2 - 0.001,
      draw: () => {
        drawTube(ctx, m, lim(ll, ft.pos, PROF.shin, 8), pal.skin);
        disc(ctx, m, ll.pos, 0.066, pal.skin, sc);
        drawTube(ctx, m, footFrameTube(side), pal.boots);
        drawTube(ctx, m, lim(ul, ll.pos, PROF.thigh, 8), pal.skin);
        // short: parte alta del muslo
        drawTube(ctx, m, lim(ul, ll.pos, PROF.thigh, 6, 0, 0.6, 1.08), pal.shorts, { capEnd: false });
        const hem = lim(ul, ll.pos, PROF.thigh, 2, 0.6, 0.6, 1.08)[0]!;
        const hp = m.proj(hem.P);
        ctx.save(); ctx.strokeStyle = pal.gold; ctx.lineWidth = Math.max(2, 0.014 * sc); ctx.lineCap = 'round';
        const dl = m.dirv(hem.L); const w = Math.hypot(hem.a * dl.x, hem.a * dl.y) * 0.8;
        const ax = m.dirv(v3.sub(ll.pos, ul.pos)); const al = Math.hypot(ax.x, ax.y) || 1;
        const px = -ax.y / al, py = ax.x / al;
        ctx.beginPath(); ctx.moveTo(hp.x - px * w, hp.y - py * w); ctx.lineTo(hp.x + px * w, hp.y + py * w); ctx.stroke(); ctx.restore();
      },
    });
  };
  const armPart = (side: 'L' | 'R') => {
    const ua = side === 'L' ? b.upperArmL : b.upperArmR, la = side === 'L' ? b.lowerArmL : b.lowerArmR;
    const h = side === 'L' ? b.handL : b.handR;
    parts.push({
      d: (dep(ua.pos) + dep(h.pos)) / 2,
      draw: () => {
        drawTube(ctx, m, lim(la, h.pos, PROF.foreArm, 7), pal.skin);
        drawTube(ctx, m, lim(h, b.handTip[side], PROF.hand, 5), pal.skin);
        disc(ctx, m, la.pos, 0.047, pal.skin, sc);
        drawTube(ctx, m, lim(ua, la.pos, PROF.upperArm, 8), pal.skin);
        disc(ctx, m, ua.pos, 0.086, pal.skin, sc);
      },
    });
  };
  legPart('L'); legPart('R'); armPart('L'); armPart('R');

  const torsoD = dep(b.chest.pos);
  parts.push({
    d: torsoD,
    draw: () => {
      drawTube(ctx, m, lim(b.neck, b.head.pos, PROF.neck, 4), pal.skin);
      drawTube(ctx, m, torsoSamples(b), pal.skin);
      drawTube(ctx, m, torsoSamples(b, 12, 0.22, 1, 1.03), pal.shirt, { capStart: false, capEnd: false });
      drawTube(ctx, m, torsoSamples(b, 8, 0, 0.3, 1.06), pal.shorts, { capStart: true, capEnd: false });
      // ribete dorado del cuello
      const nk = torsoSamples(b, 2, 0.97, 0.97, 1.03)[0]!;
      const q = m.proj(nk.P); const dl = m.dirv(nk.L);
      ctx.save(); ctx.strokeStyle = pal.gold; ctx.lineWidth = Math.max(2, 0.016 * sc); ctx.lineCap = 'round';
      const w = Math.hypot(dl.x, dl.y) * 0.075; ctx.beginPath(); ctx.moveTo(q.x - w, q.y + 2); ctx.lineTo(q.x + w, q.y + 2); ctx.stroke(); ctx.restore();
    },
  });
  parts.push({
    d: torsoD + 0.0005,
    draw: () => {
      // cabeza: cráneo + mandíbula + cabello (sin facciones)
      const up = qRot(b.head.rot, [0, 1, 0]);
      const hc = v3.add(b.head.pos, v3.scale(up, 0.095));
      const q = m.proj(hc);
      const yw = cam.yawDeg * DEG, cyw = Math.abs(Math.cos(yw)), syw = Math.abs(Math.sin(yw));
      const rx = Math.hypot(0.074 * cyw, 0.094 * syw) * sc, ry = 0.106 * sc * Math.cos(cam.pitchDeg * DEG * 0.5);
      const du = m.dirv(up);
      const rot = Math.atan2(du.x, -du.y);
      const fw = m.dirv(qRot(b.head.rot, [0, 0, 1])).x / sc; // hacia dónde mira (pantalla)
      const ell = (cx: number, cy: number, a: number, bb: number) => { ctx.beginPath(); ctx.ellipse(cx, cy, a, bb, rot, 0, Math.PI * 2); };
      const sx = Math.cos(rot), sy2 = Math.sin(rot);
      const at = (dx: number, dy: number): [number, number] => [q.x + dx * sx - dy * sy2, q.y + dx * sy2 + dy * sx];
      ell(q.x, q.y, rx, ry); ctx.fillStyle = pal.skin[0]; ctx.fill();
      const [jx, jy] = at(fw * rx * 0.18, ry * 0.45);
      ell(jx, jy, rx * 0.84, ry * 0.62); ctx.fill();
      ctx.save(); ell(q.x, q.y, rx, ry); ctx.clip();
      const [shx, shy] = at(rx * 0.55, ry * 0.3);
      ell(shx, shy, rx * 0.9, ry * 1.1); ctx.fillStyle = pal.skin[1]; ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
      const [hx, hy] = at(-fw * rx * 0.34, -ry * 0.5);
      ell(hx, hy, rx * 1.1, ry * 0.88); ctx.fillStyle = pal.hair; ctx.fill();
      ctx.restore();
    },
  });

  parts.sort((a, c) => a.d - c.d);
  parts.forEach((p) => p.draw());

  // --- balón ---
  if (o.ball) {
    const q = m.proj(o.ball), r = BODY.ballR * sc;
    const gb = m.proj([o.ball[0], 0, o.ball[2]]);
    ctx.fillStyle = 'rgba(2,6,22,.45)'; ctx.beginPath(); ctx.ellipse(gb.x, gb.y, r * 0.95, r * 0.28, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = pal.ball[0]; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = pal.ball[1];
    const pent = (cx: number, cy: number, rr: number, a0: number) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = a0 + (i * 2 * Math.PI) / 5; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    pent(q.x, q.y, r * 0.38, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + Math.PI / 5; pent(q.x + Math.cos(a) * r * 1.02, q.y + Math.sin(a) * r * 1.02, r * 0.34, a + Math.PI); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(4,9,25,.5)'; ctx.stroke();
  }
}
