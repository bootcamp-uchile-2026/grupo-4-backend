/**
 * Normaliza un texto para compararlo sin distinguir mayúsculas, tildes ni
 * espacios en los extremos ("  Ñuñoa " y "nunoa" son equivalentes).
 */
export const normalizarTexto = (valor: string): string =>
  valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
