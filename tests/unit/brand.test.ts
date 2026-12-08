import { describe, expect, it } from 'vitest';
import brand from '../../brand/brand.json';
import { BRAND } from '../../src/brand/brand.config';

describe('marca', () => {
  it('el nombre queda vacío a propósito y la UI muestra marcador', () => {
    expect(brand.appName).toBe('');
    expect(BRAND.displayName).toBe('Tu nombre aquí');
  });
});
