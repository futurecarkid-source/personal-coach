import brand from '../../brand/brand.json';

/** Único punto de lectura de la marca. Se edita `brand/brand.json`. */
export const BRAND = {
  appName: brand.appName,
  shortName: brand.shortName,
  tagline: brand.tagline,
  /** Texto a mostrar cuando el nombre sigue vacío. */
  displayName: brand.appName || 'Tu nombre aquí',
} as const;
