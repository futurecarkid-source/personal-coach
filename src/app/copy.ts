import dict from '../../knowledge/copy/es-CO.json';

export type CopyKey = keyof typeof dict;
/** Toda cadena de la interfaz sale de este diccionario (cero textos incrustados). */
export function t(key: CopyKey): string {
  return dict[key];
}
