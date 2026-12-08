import { describe, expect, it } from 'vitest';
import { resolveBody, solveTwoBone, BODY } from '../../src/skeleton/skeleton';
import { compile } from '../../src/skeleton/pose';
import * as T from '../../src/skeleton/templates';
import { v3 } from '../../src/skeleton/math';

const scripts = {
  jumpingJack: T.jumpingJack(), squat: T.squat(), reverseLunge: T.reverseLunge(),
  plankFront: T.plankFront(), dribbleSlalom: T.dribbleSlalom(), wallPass: T.wallPass(),
};

describe('esqueleto canónico', () => {
  it('de pie mide ~1,75 m hasta la coronilla y los pies tocan el suelo', () => {
    const b = resolveBody({ legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0, 0] } });
    const top = b.head.pos[1] + 0.2;
    expect(top).toBeGreaterThan(1.7);
    expect(top).toBeLessThan(1.82);
    expect(Math.min(b.soles.L.heel[1], b.soles.R.toe[1])).toBeGreaterThan(-0.01);
  });
  it('IK de dos huesos conserva las longitudes de los huesos', () => {
    const r = solveTwoBone([0, 1, 0], [0.2, 0.3, 0.3], BODY.thigh, BODY.shin, [0, 0, 1]);
    expect(v3.len(v3.sub(r.mid, [0, 1, 0]))).toBeCloseTo(BODY.thigh, 5);
    expect(v3.len(v3.sub(r.end, r.mid))).toBeCloseTo(BODY.shin, 5);
  });
});

describe('plantillas de movimiento', () => {
  for (const [name, s] of Object.entries(scripts)) {
    it(`${name}: ninguna suela atraviesa el suelo (>-1 cm) en todo el ciclo`, () => {
      const f = compile(s);
      for (let i = 0; i < 60; i++) {
        const fr = f(i / 60);
        const b = resolveBody(fr.pose, fr.root);
        const low = Math.min(b.soles.L.heel[1], b.soles.L.toe[1], b.soles.R.heel[1], b.soles.R.toe[1]);
        expect(low, `u=${i / 60}`).toBeGreaterThan(-0.015);
      }
    });
    it(`${name}: el bucle cierra (cuadro 0 ≈ cuadro 1, relativo a la cadera)`, () => {
      const f = compile(s);
      const a = resolveBody(f(0).pose, f(0).root), z = resolveBody(f(0.9999).pose, f(0.9999).root);
      const rel = (b: typeof a, p: [number, number, number]) => v3.sub(p, [0, 0, s.rootMode === 'path' ? b.hips.pos[2] : 0]);
      expect(v3.len(v3.sub(rel(a, a.head.pos), rel(z, z.head.pos)))).toBeLessThan(0.05);
      expect(v3.len(v3.sub(rel(a, a.footL.pos), rel(z, z.footL.pos)))).toBeLessThan(0.05);
    });
  }
  it('sentadilla: los pies no patinan (apoyo fijo en todo el ciclo)', () => {
    const f = compile(scripts.squat);
    const ref = resolveBody(f(0).pose, f(0).root).footL.pos;
    for (let i = 0; i < 40; i++) {
      const b = resolveBody(f(i / 40).pose, f(i / 40).root);
      expect(v3.len(v3.sub(b.footL.pos, ref))).toBeLessThan(0.02);
    }
  });
});
