// Guiones de poses (lenguaje anatómico) -> cuadros. Puro. Ver prompt §8.6.
import { ease, v3, type EaseName, type Vec3 } from './math';
import type { PoseParams, RootParams } from './skeleton';

export type BallKey = { t: number; pos: Vec3; arc?: number; ease?: EaseName };
export type PropSpec = { id?: string; type: 'cone' | 'hurdle' | 'step' | 'chair' | 'wall' | 'goal' | 'ladder' | 'line' | 'ring' | 'towel'; pos: Vec3; size?: Vec3; rotYDeg?: number };
export type PoseKey = {
  t: number; ease?: EaseName; pose: PoseParams; root?: RootParams; airborne?: boolean;
  phase?: { labelEs: string; cueEs?: string };
};
export type PoseScript = {
  id: string; loop: boolean; rootMode: 'inPlace' | 'path'; durationMs: number;
  camera: 'front' | 'side' | 'threeQuarter' | 'top'; keys: PoseKey[];
  ball?: BallKey[]; props?: PropSpec[]; highlight?: string[];
  /** Punto que dibuja la flecha de movimiento principal. */
  trail?: 'hips' | 'handL' | 'handR' | 'footL' | 'footR' | 'head' | 'ball';
};

// Referencias al balón dentro de un guion: footTo: ['ball', ox, oy, oz] se resuelve al compilar.
export type BallRef = ['ball', number, number, number];

const isNum = (x: unknown): x is number => typeof x === 'number';

function lerpAny(a: unknown, b: unknown, t: number): unknown {
  if (isNum(a) && isNum(b)) return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((x, i) => lerpAny(x, b[i], t));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out: Record<string, unknown> = {};
    const ka = a as Record<string, unknown>, kb = b as Record<string, unknown>;
    for (const k of new Set([...Object.keys(ka), ...Object.keys(kb)])) {
      const va = ka[k], vb = kb[k];
      // Un número omitido en una clave es neutro (0): no hereda el valor de la otra.
      if (k in ka && k in kb) out[k] = lerpAny(va, vb, t);
      else if (isNum(va ?? vb)) out[k] = lerpAny(va ?? 0, vb ?? 0, t);
      else out[k] = k in ka ? va : vb;
    }
    return out;
  }
  return t < 0.5 ? a : b;
}

export function sampleBall(track: BallKey[] | undefined, u: number): Vec3 | undefined {
  if (!track || track.length === 0) return undefined;
  const ks = [...track].sort((a, b) => a.t - b.t);
  const first = ks[0]!, last = ks[ks.length - 1]!;
  if (u <= first.t) return first.pos;
  if (u >= last.t) return last.pos;
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i]!, b = ks[i + 1]!;
    if (u >= a.t && u <= b.t) {
      const s = ease[a.ease ?? 'linear']((u - a.t) / (b.t - a.t || 1));
      const p = v3.lerp(a.pos, b.pos, s);
      return [p[0], p[1] + (a.arc ?? 0) * 4 * s * (1 - s), p[2]];
    }
  }
  return last.pos;
}

/** Sustituye ['ball', ox,oy,oz] (en footTo/reachTo) por la posición del balón en el instante de la clave. */
function resolveBallRefs(script: PoseScript): PoseKey[] {
  return script.keys.map((k) => {
    const b = sampleBall(script.ball, k.t);
    const walk = (o: unknown): unknown => {
      if (Array.isArray(o)) {
        if (o[0] === 'ball' && b) return [b[0] + (o[1] as number), b[1] - 0.11 + (o[2] as number), b[2] + (o[3] as number)];
        return o.map(walk);
      }
      if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([kk, vv]) => [kk, walk(vv)]));
      return o;
    };
    return walk(k) as PoseKey;
  });
}

export type Frame = {
  pose: PoseParams; root: RootParams; airborne: boolean; ball?: Vec3;
  phase?: { labelEs: string; cueEs?: string };
};

export function compile(script: PoseScript): (u: number) => Frame {
  const keys = resolveBallRefs(script).sort((a, b) => a.t - b.t);
  if (script.loop && keys[keys.length - 1]!.t < 1) keys.push({ ...keys[0]!, t: 1 });
  return (uIn: number): Frame => {
    const u = script.loop ? ((uIn % 1) + 1) % 1 : Math.min(Math.max(uIn, 0), 1);
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1]!.t) i++;
    const a = keys[i]!, b = keys[Math.min(i + 1, keys.length - 1)]!;
    const span = b.t - a.t || 1;
    const s = ease[a.ease ?? 'easeInOut'](Math.min(Math.max((u - a.t) / span, 0), 1));
    const near = s < 0.5 ? a : b;
    const f: Frame = {
      pose: lerpAny(a.pose, b.pose, s) as PoseParams,
      root: lerpAny(a.root ?? {}, b.root ?? {}, s) as RootParams,
      airborne: (a.airborne ?? false) && (b.airborne ?? false),
    };
    const ball = sampleBall(script.ball, u);
    if (ball) f.ball = ball;
    if (near.phase) f.phase = near.phase;
    return f;
  };
}
