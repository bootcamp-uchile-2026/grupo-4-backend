const ZONA_HORARIA = 'America/Santiago';

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria de Chile. */
export const hoyISO = (ahora: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);

/**
 * Suma días hábiles (lunes a viernes) a una fecha y devuelve YYYY-MM-DD.
 * No considera feriados.
 */
export const sumarDiasHabiles = (desde: Date, dias: number): string => {
  const fecha = new Date(`${hoyISO(desde)}T12:00:00Z`);
  let pendientes = Math.max(0, Math.trunc(dias));
  while (pendientes > 0) {
    fecha.setUTCDate(fecha.getUTCDate() + 1);
    const diaSemana = fecha.getUTCDay();
    if (diaSemana !== 0 && diaSemana !== 6) pendientes--;
  }
  return fecha.toISOString().slice(0, 10);
};

/** "2026-12-22" → "Martes 22 de diciembre". */
export const formatearFechaLarga = (iso: string): string => {
  const partes = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).formatToParts(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
  const valor = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value ?? '';
  const diaSemana = valor('weekday');
  return `${diaSemana.charAt(0).toUpperCase()}${diaSemana.slice(1)} ${valor('day')} de ${valor('month')}`;
};
