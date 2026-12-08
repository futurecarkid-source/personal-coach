import { describe, expect, it } from 'vitest';
import { checkSource } from '../../scripts/check-boundaries';

describe('check-boundaries', () => {
  it('acepta código puro', () => {
    expect(checkSource('x.ts', "import { z } from './rng';\nexport const a = 1;")).toEqual([]);
  });
  it('rechaza imports de UI, Date.now y Math.random', () => {
    expect(checkSource('x.ts', "import React from 'react';")).toHaveLength(1);
    expect(checkSource('x.ts', 'const a = Date.now();')).toHaveLength(1);
    expect(checkSource('x.ts', 'const a = Math.random();')).toHaveLength(1);
    expect(checkSource('x.ts', 'const a = new Date();')).toHaveLength(1);
    expect(checkSource('x.ts', "import { x } from '../app/y';")).toHaveLength(1);
  });
  it('ignora comentarios', () => {
    expect(checkSource('x.ts', '// Math.random() prohibido\nexport const a = 1;')).toEqual([]);
  });
  it('permite new Date(argumento)', () => {
    expect(checkSource('x.ts', "const d = new Date('2026-01-01');")).toEqual([]);
  });
});
